<?php

namespace App\Services;

use App\Enums\Urgency;
use App\Models\Category;
use App\Models\Facility;
use App\Models\Region;
use App\Models\Report;
use App\Support\Geo;
use Carbon\CarbonInterface;

/**
 * Skor prioritas 0-100 yang bisa dijelaskan. AI hanya menilai dampak (4 sub-nilai 0-3);
 * pembobotan dan penjumlahan dilakukan di sini dengan rumus tetap, sehingga hasilnya dapat diperiksa.
 *
 *   Dampak             maks 60  keselamatan 40%, warga terdampak 25%, kondisi memburuk 20%, kelompok rentan 15%
 *                               (ancaman keselamatan penuh = minimal 45)
 *   Laporan serupa     maks 15  4 poin per laporan sejenis dalam 150 m / 14 hari, 2 poin per dukungan warga
 *   Umur vs SLA        maks 10  naik linear sampai batas SLA (tingkat sementara dari komponen lain)
 *   Fasilitas+kategori maks 15  titik penting dalam 150 m (maks 10) + bobot kategori (maks 5)
 *
 * Tingkat: skor >= 50 tinggi, >= 22 sedang, selebihnya rendah. Koreksi manual admin mengunci tingkatnya.
 */
class PriorityScorer
{
    public const RADIUS_METERS = 150;

    private const SIMILAR_DAYS = 14;

    public const HIGH = 50;

    public const MEDIUM = 22;

    /** Bobot sub-nilai dampak (jumlahnya 1). */
    private const IMPACT_WEIGHTS = ['keselamatan' => 0.40, 'terdampak' => 0.25, 'memburuk' => 0.20, 'rentan' => 0.15];

    /** Poin dampak bila AI hanya memberi tingkat urgensi (tanpa sub-nilai). */
    private const URGENCY_POINTS = ['tinggi' => 52, 'sedang' => 30, 'rendah' => 10];

    /**
     * Hitung skor beserta rinciannya tanpa menyimpan.
     *
     * @return array{score: int, level: string, parts: array<string, int>, detail: array<string, mixed>, reasons: list<string>, impact: array<string, mixed>|null}
     */
    public function score(Report $report): array
    {
        $region = Region::current();
        $reasons = [];

        // 1. Dampak
        [$impact, $impactPoints, $impactSource, $impactToStore] = $this->impact($report);

        if ($impactSource === 'ai' && ! empty($impact['alasan'])) {
            $reasons[] = $impact['alasan'];
        }

        // 2. Laporan serupa
        $similar = 0;
        $supports = $report->exists ? $report->supporters()->count() : 0;

        if ($report->hasCoordinates() && $report->category_id) {
            $similar = Report::nearby($report->latitude, $report->longitude, self::RADIUS_METERS, $report->category_id, $report->id, self::SIMILAR_DAYS)->count();
        }

        $similarPoints = min(15, $similar * 4 + $supports * 2);

        if ($similar > 0) {
            $reasons[] = "{$similar} laporan serupa dalam radius ".self::RADIUS_METERS.' m';
        }
        if ($supports > 0) {
            $reasons[] = "{$supports} warga menyatakan mengalami hal yang sama";
        }

        // 3. Fasilitas penting dan bobot kategori
        $facility = $this->nearestFacility($report, $region);
        $categoryWeight = $report->category_id ? (int) Category::whereKey($report->category_id)->value('priority_weight') : 0;
        $facilityPoints = min(15, ($facility['weight'] ?? 0) + min(5, $categoryWeight));

        if ($facility) {
            $reasons[] = "Dekat {$facility['type_label']}: {$facility['name']} (".round($facility['distance']).' m)';
        }

        // 4. Umur terhadap SLA, memakai tingkat sementara dari tiga komponen di atas
        $preliminary = $impactPoints + $similarPoints + $facilityPoints;
        $baseLevel = $preliminary >= 45 ? Urgency::Tinggi : ($preliminary >= 22 ? Urgency::Sedang : Urgency::Rendah);
        $slaHours = $region->slaHours($baseLevel);
        $ageHours = $report->created_at instanceof CarbonInterface ? (int) max(0, $report->created_at->diffInHours(now())) : 0;
        $agePoints = (int) round(10 * min(1, $ageHours / max(1, $slaHours)));

        if ($agePoints >= 5) {
            $reasons[] = "Sudah menunggu {$ageHours} jam dari batas {$slaHours} jam";
        }

        $total = max(0, min(100, $impactPoints + $similarPoints + $agePoints + $facilityPoints));
        $level = $total >= self::HIGH ? Urgency::Tinggi : ($total >= self::MEDIUM ? Urgency::Sedang : Urgency::Rendah);

        // Koreksi admin mengunci tingkat; skor ditarik ke rentang tingkat itu agar tetap konsisten
        if ($report->urgency_locked && $report->urgency) {
            $level = $report->urgency;
            $total = match ($level) {
                Urgency::Tinggi => max($total, self::HIGH),
                Urgency::Sedang => max(self::MEDIUM, min($total, self::HIGH - 1)),
                Urgency::Rendah => min($total, self::MEDIUM - 1),
            };
            array_unshift($reasons, 'Tingkat urgensi dikoreksi oleh admin');
        }

        return [
            'score' => $total,
            'level' => $level->value,
            'parts' => [
                'dampak' => $impactPoints,
                'serupa' => $similarPoints,
                'umur' => $agePoints,
                'fasilitas' => $facilityPoints,
            ],
            'detail' => [
                'impact_source' => $impactSource,
                'similar_reports' => $similar,
                'supports' => $supports,
                'age_hours' => $ageHours,
                'sla_hours' => $slaHours,
                'facility' => $facility,
                'category_weight' => $categoryWeight,
            ],
            'reasons' => array_values($reasons),
            'impact' => $impactToStore,
        ];
    }

    /**
     * Hitung dan simpan skor, rincian, serta urgensi laporan.
     * Dengan $cascade, laporan sejenis di sekitar ikut dihitung ulang (jumlah "serupa" mereka bertambah).
     */
    public function apply(Report $report, bool $cascade = false): void
    {
        $result = $this->score($report);
        $breakdown = $report->priority_breakdown ?? [];

        if ($result['impact'] !== null) {
            $breakdown['impact'] = $result['impact'];
        }

        $report->forceFill([
            'priority_score' => $result['score'],
            'priority_breakdown' => [
                ...$breakdown,
                'parts' => $result['parts'],
                'detail' => $result['detail'],
                'reasons' => $result['reasons'],
                'level' => $result['level'],
            ],
            'priority_scored_at' => now(),
            'urgency' => $result['level'],
        ])->save();

        if ($cascade && $report->hasCoordinates() && $report->category_id) {
            Report::nearby($report->latitude, $report->longitude, self::RADIUS_METERS, $report->category_id, $report->id, self::SIMILAR_DAYS)
                ->each(fn (Report $neighbour) => $this->apply($neighbour));
        }
    }

    /** Hitung ulang semua laporan terbuka yang sudah dianalisis AI. Mengembalikan jumlah yang diperbarui. */
    public function refreshOpen(): int
    {
        $count = 0;

        Report::open()->where('ai_status', 'done')->lazyById(100)->each(function (Report $report) use (&$count) {
            $this->apply($report);
            $count++;
        });

        return $count;
    }

    /**
     * @return array{0: array<string, mixed>|null, 1: int, 2: string, 3: array<string, mixed>|null}
     *                                                                                              sub-nilai, poin dampak, sumber (ai|urgensi|netral), isi yang perlu disimpan
     */
    private function impact(Report $report): array
    {
        $stored = $report->priority_breakdown['impact'] ?? null;

        if (is_array($stored) && isset($stored['keselamatan'])) {
            $values = [];
            $points = 0.0;

            foreach (self::IMPACT_WEIGHTS as $key => $weight) {
                $values[$key] = max(0, min(3, (int) ($stored[$key] ?? 0)));
                $points += $weight * $values[$key] / 3;
            }

            $total = (int) round(60 * $points);

            // Ancaman keselamatan penuh selalu berbobot besar, apa pun sub-nilai lainnya
            if ($values['keselamatan'] === 3) {
                $total = max($total, 45);
            }

            return [[...$values, 'alasan' => $stored['alasan'] ?? null], $total, 'ai', null];
        }

        // Tanpa sub-nilai (jawaban AI hanya berisi tingkat, atau urgensi dikoreksi manual): pakai tingkat tersimpan
        $level = Urgency::tryFrom((string) ($stored['level'] ?? '')) ?? $report->urgency;

        if ($level === null) {
            return [null, 20, 'netral', null];
        }

        return [null, self::URGENCY_POINTS[$level->value], 'urgensi', ['source' => 'urgensi', 'level' => $level->value]];
    }

    /**
     * @return array{name: string, type: string, type_label: string, weight: int, distance: float}|null
     */
    private function nearestFacility(Report $report, Region $region): ?array
    {
        if (! $report->hasCoordinates()) {
            return null;
        }

        $box = Geo::box($report->latitude, $report->longitude, self::RADIUS_METERS);

        return Facility::query()
            ->where('region_id', $region->id)
            ->whereBetween('latitude', [$box['minLat'], $box['maxLat']])
            ->whereBetween('longitude', [$box['minLng'], $box['maxLng']])
            ->get()
            ->map(fn (Facility $facility) => [
                'name' => $facility->name,
                'type' => $facility->type->value,
                'type_label' => mb_strtolower($facility->type->label()),
                'weight' => $facility->type->weight(),
                'distance' => Geo::distance($report->latitude, $report->longitude, $facility->latitude, $facility->longitude),
            ])
            ->filter(fn (array $item) => $item['distance'] <= self::RADIUS_METERS)
            ->sortByDesc('weight')
            ->first();
    }
}
