<?php

namespace Database\Seeders;

use App\Enums\AiStatus;
use App\Enums\FacilityType;
use App\Enums\ReportStatus;
use App\Models\Facility;
use App\Models\Region;
use App\Models\Report;
use App\Models\ReportStatusHistory;
use App\Models\User;
use App\Notifications\ReportUpdated;
use App\Services\PriorityScorer;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    private const RESPONSES = [
        ReportStatus::Diproses->value => [
            'Laporan sudah diteruskan ke dinas terkait. Tim akan meninjau lokasi minggu ini.',
            'Terima kasih laporannya. Petugas kebersihan dijadwalkan datang dalam 2 hari.',
            'Sudah kami koordinasikan dengan Ketua RT setempat untuk ditindaklanjuti.',
        ],
        ReportStatus::Selesai->value => [
            'Perbaikan sudah selesai dikerjakan. Terima kasih atas partisipasinya.',
            'Sudah ditangani oleh petugas. Silakan laporkan lagi bila masalah muncul kembali.',
        ],
        ReportStatus::Ditolak->value => [
            'Lokasi berada di luar wilayah kelurahan kami. Silakan lapor ke kelurahan terkait.',
        ],
    ];

    /** Titik penting contoh di sekitar pusat wilayah: [nama, jenis, selisih lat, selisih lng]. */
    private const FACILITIES = [
        ['SD Negeri 3', FacilityType::Sekolah, 0.0040, -0.0030],
        ['SMP Negeri 1', FacilityType::Sekolah, -0.0060, 0.0050],
        ['Puskesmas Kelurahan', FacilityType::Kesehatan, 0.0020, 0.0060],
        ['Pasar Rakyat', FacilityType::Pasar, -0.0030, -0.0050],
        ['Masjid Al-Ikhlas', FacilityType::Ibadah, 0.0070, 0.0010],
        ['Kantor Kelurahan', FacilityType::Kantor, 0.0000, 0.0000],
    ];

    public function run(): void
    {
        $this->call(CategorySeeder::class);

        // Akun demo (password semuanya: password)
        $admin = User::factory()->admin()->create([
            'name' => 'Admin Kelurahan',
            'email' => 'admin@demo.test',
            'phone' => '081200000001',
        ]);

        User::factory()->lurah()->create([
            'name' => 'Bapak Lurah',
            'email' => 'lurah@demo.test',
            'phone' => '081200000002',
        ]);

        $petugas = collect([
            ['Budi Santoso', 'petugas@demo.test', '081200000011'],
            ['Dewi Lestari', 'petugas2@demo.test', '081200000012'],
            ['Agus Pratama', 'petugas3@demo.test', '081200000013'],
        ])->map(fn (array $row) => User::factory()->petugas()->create([
            'name' => $row[0],
            'email' => $row[1],
            'phone' => $row[2],
        ]));

        $wargaDemo = User::factory()->create([
            'name' => 'Siti Aminah',
            'email' => 'warga@demo.test',
            'phone' => '081234567890',
        ]);

        $warga = User::factory(8)->create()->push($wargaDemo);

        $this->seedFacilities();

        // Sebagian besar sudah dianalisis; beberapa gagal dan satu masih menunggu AI
        $total = max(10, (int) config('region.demo_reports', 48));
        $failed = max(1, intdiv($total, 14));

        $reports = Report::factory($total - $failed - 1)->recycle($warga)->create()
            ->merge(Report::factory($failed)->unanalyzed()->recycle($warga)->create())
            ->merge(Report::factory(1)->unanalyzed(AiStatus::Pending)->recycle($warga)->create());

        foreach ($reports as $report) {
            $this->simulateHistory($report, $admin, $petugas);
        }

        $this->seedSupports($reports, $warga);

        // Hitung skor sesungguhnya (laporan serupa, fasilitas, umur) untuk semua laporan yang sudah dianalisis
        $scorer = app(PriorityScorer::class);
        Report::where('ai_status', AiStatus::Done)->each(fn (Report $report) => $scorer->apply($report));
    }

    private function seedFacilities(): void
    {
        $region = Region::current();

        foreach (self::FACILITIES as [$name, $type, $dLat, $dLng]) {
            Facility::create([
                'region_id' => $region->id,
                'name' => $name,
                'type' => $type,
                'latitude' => $region->latitude + $dLat,
                'longitude' => $region->longitude + $dLng,
                'source' => 'manual',
            ]);
        }
    }

    /** Beberapa warga menyatakan mengalami masalah yang sama pada laporan yang masih terbuka. */
    private function seedSupports(Collection $reports, Collection $warga): void
    {
        $reports->filter(fn (Report $report) => $report->fresh()->isOpen())->take(10)->each(function (Report $report) use ($warga) {
            $supporters = $warga->where('id', '!=', $report->user_id)->shuffle()->take(fake()->numberBetween(0, 3));
            $report->supporters()->syncWithoutDetaching($supporters->pluck('id'));
        });
    }

    /**
     * Mundurkan tanggal laporan lalu jalankan alur status seperti di dunia nyata.
     *
     * @param  Collection<int, User>  $petugas
     */
    private function simulateHistory(Report $report, User $admin, Collection $petugas): void
    {
        $createdAt = Carbon::now()->subMinutes(fake()->numberBetween(60, 60 * 24 * 40));
        $report->forceFill([
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
            'ai_analyzed_at' => $report->ai_analyzed_at ? $createdAt->copy()->addSeconds(4) : null,
        ])->saveQuietly();
        ReportStatusHistory::where('report_id', $report->id)->update(['created_at' => $createdAt, 'updated_at' => $createdAt]);

        if ($report->category_id === null) {
            return; // belum dianalisis AI: tetap menunggu
        }

        $target = fake()->randomElement(['menunggu', 'menunggu', 'diproses', 'diproses', 'selesai', 'selesai', 'selesai', 'ditolak']);
        $cursor = $createdAt->copy();

        $steps = match ($target) {
            'diproses' => [ReportStatus::Diproses],
            'selesai' => [ReportStatus::Diproses, ReportStatus::Selesai],
            'ditolak' => [ReportStatus::Ditolak],
            default => [],
        };

        $assignee = $petugas->random();
        $region = Region::current();

        foreach ($steps as $step) {
            $cursor = $cursor->copy()->addMinutes(fake()->numberBetween(90, 60 * 24 * 4));

            if ($cursor->isFuture()) {
                break;
            }

            $from = $report->status;
            $attributes = [
                'status' => $step,
                'resolved_at' => $step === ReportStatus::Selesai ? $cursor : null,
                'updated_at' => $cursor,
            ];

            if ($step === ReportStatus::Diproses) {
                $attributes += [
                    'assigned_to' => $assignee->id,
                    'assigned_at' => $cursor,
                    'due_at' => $cursor->copy()->addHours($region->slaHours($report->urgency)),
                ];
            }

            if ($step === ReportStatus::Selesai) {
                $attributes += [
                    'resolution_note' => 'Sudah dikerjakan di lokasi dan dicek kembali. Kondisi aman.',
                    'citizen_confirmation' => fake()->boolean(70) ? 'beres' : null,
                    'confirmed_at' => $cursor->copy()->addHours(fake()->numberBetween(2, 30)),
                ];
            }

            $report->forceFill($attributes)->saveQuietly();

            $report->statusHistories()->forceCreate([
                'user_id' => $step === ReportStatus::Selesai ? $assignee->id : $admin->id,
                'from_status' => $from,
                'to_status' => $step,
                'created_at' => $cursor,
                'updated_at' => $cursor,
            ]);

            $message = fake()->randomElement(self::RESPONSES[$step->value]);

            $report->responses()->forceCreate([
                'user_id' => $admin->id,
                'message' => $message,
                'created_at' => $cursor,
                'updated_at' => $cursor,
            ]);

            // Notifikasi di kotak masuk pelapor, seperti yang terjadi saat admin menanggapi
            $report->user->notifications()->create([
                'id' => (string) Str::uuid(),
                'type' => ReportUpdated::class,
                'data' => (new ReportUpdated($report, true, $message))->toArray($report->user),
                'read_at' => fake()->boolean(60) ? $cursor : null,
                'created_at' => $cursor,
                'updated_at' => $cursor,
            ]);
        }

        // Konfirmasi warga hanya berarti bila laporan benar-benar selesai
        if ($report->status !== ReportStatus::Selesai) {
            $report->forceFill(['citizen_confirmation' => null, 'confirmed_at' => null])->saveQuietly();
        }
    }
}
