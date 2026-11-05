<?php

namespace App\Services;

use App\Enums\ReportStatus;
use App\Models\Category;
use App\Models\Facility;
use App\Models\Region;
use App\Models\Report;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

/**
 * Angka dan peta agregat untuk halaman publik. Tidak memuat data pribadi warga: titik laporan
 * dikelompokkan ke kotak ±275 m, jadi lokasi rumah tidak bisa ditebak dari peta.
 */
class PublicStats
{
    /** Ukuran kotak pengelompokan dalam derajat (≈ 275 m). */
    private const CELL = 0.0025;

    private const WINDOW_DAYS = 90;

    /**
     * @return array<string, mixed>
     */
    public function snapshot(): array
    {
        $region = Region::current();

        return Cache::remember("public.stats.{$region->id}", now()->addMinutes(5), fn () => $this->build($region));
    }

    /**
     * @return array<string, mixed>
     */
    private function build(Region $region): array
    {
        $total = Report::count();
        $resolved = Report::where('status', ReportStatus::Selesai)->count();

        $durations = Report::whereNotNull('resolved_at')
            ->where('resolved_at', '>=', now()->subDays(self::WINDOW_DAYS))
            ->get(['created_at', 'resolved_at']);

        $avgHours = $durations->isEmpty()
            ? null
            : round($durations->avg(fn (Report $report) => $report->created_at->diffInMinutes($report->resolved_at)) / 60, 1);

        $cells = $this->cells();

        return [
            'total' => $total,
            'resolved' => $resolved,
            'in_progress' => Report::where('status', ReportStatus::Diproses)->count(),
            'waiting' => Report::where('status', ReportStatus::Menunggu)->count(),
            'resolved_rate' => $total > 0 ? (int) round($resolved / $total * 100) : 0,
            'avg_resolution_hours' => $avgHours,
            'this_month' => Report::where('created_at', '>=', now()->startOfMonth())->count(),
            'categories' => Category::withCount('reports')->orderBy('id')->get()
                ->map(fn (Category $category) => ['id' => $category->id, 'name' => $category->name, 'total' => $category->reports_count])
                ->all(),
            'cells' => $cells->values()->all(),
            // Fasilitas penting (sekolah, puskesmas, dst.) adalah data peta terbuka, bukan data warga
            'facilities' => Facility::where('region_id', $region->id)->get(['id', 'name', 'type', 'latitude', 'longitude'])
                ->map(fn (Facility $facility) => [
                    'id' => $facility->id,
                    'name' => $facility->name,
                    'type' => $facility->type->value,
                    'lat' => $facility->latitude,
                    'lng' => $facility->longitude,
                ])
                ->values()
                ->all(),
            'hotspots' => $cells->sortByDesc('total')->take(5)->map(fn (array $cell) => $this->withStreet($cell))->values()->all(),
            'region' => $region->toPublicArray(),
        ];
    }

    /**
     * Laporan 90 hari terakhir yang punya koordinat, dikelompokkan per kotak.
     *
     * @return Collection<int, array<string, mixed>>
     */
    private function cells(): Collection
    {
        $categories = Category::pluck('name', 'id');

        return Report::query()
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->where('created_at', '>=', now()->subDays(self::WINDOW_DAYS))
            ->get(['latitude', 'longitude', 'category_id', 'status', 'location'])
            ->groupBy(fn (Report $report) => round($report->latitude / self::CELL).':'.round($report->longitude / self::CELL))
            ->map(function (Collection $group, string $key) use ($categories) {
                [$latIndex, $lngIndex] = array_map('floatval', explode(':', $key));
                $total = $group->count();

                $topCategory = $group->pluck('category_id')->filter()->countBy()->sortDesc()->keys()->first();
                $label = $total >= 2 ? $this->label($group) : null;

                return [
                    'lat' => round($latIndex * self::CELL, 5),
                    'lng' => round($lngIndex * self::CELL, 5),
                    'total' => $total,
                    'open' => $group->filter(fn (Report $report) => in_array($report->status, [ReportStatus::Menunggu, ReportStatus::Diproses], true))->count(),
                    'resolved' => $group->where('status', ReportStatus::Selesai)->count(),
                    'category' => $topCategory ? ($categories[$topCategory] ?? null) : null,
                    'label' => $label,
                ];
            })
            ->values();
    }

    /** Nama jalan yang paling sering disebut di kotak itu (tanpa RT/RW). */
    private function label(Collection $group): ?string
    {
        $counts = $group->pluck('location')
            ->filter()
            ->map(fn (string $location) => trim((string) preg_replace('/[\s,]*(RT|RW)\b.*$/i', '', $location)))
            ->filter()
            ->countBy()
            ->sortDesc();

        // Teks lokasi diketik bebas oleh warga: hanya nama yang disebut minimal dua laporan yang boleh tampil publik
        $name = $counts->keys()->first();

        return $name !== null && $counts->first() >= 2 ? $name : null;
    }

    /**
     * Kawasan tanpa nama dari laporan diberi nama jalan terdekat dari OpenStreetMap. Yang dicari adalah
     * pusat kotak (±275 m), bukan titik laporan, sehingga tidak membuka lokasi pelapor.
     *
     * @param  array<string, mixed>  $cell
     * @return array<string, mixed>
     */
    private function withStreet(array $cell): array
    {
        if ($cell['label'] === null) {
            $cell['label'] = app(ReverseGeocoder::class)->lookup((float) $cell['lat'], (float) $cell['lng']);
        }

        return $cell;
    }
}
