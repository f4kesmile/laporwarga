<?php

namespace Database\Seeders;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Models\Report;
use App\Models\ReportStatusHistory;
use App\Models\User;
use App\Notifications\ReportUpdated;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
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

    public function run(): void
    {
        $this->call(CategorySeeder::class);

        // Akun demo (password semuanya: password)
        $admin = User::factory()->admin()->create([
            'name' => 'Admin Kelurahan',
            'email' => 'admin@demo.test',
            'phone' => '081200000001',
        ]);

        $wargaDemo = User::factory()->create([
            'name' => 'Siti Aminah',
            'email' => 'warga@demo.test',
            'phone' => '081234567890',
        ]);

        $warga = User::factory(8)->create()->push($wargaDemo);

        // 36 laporan yang sudah dianalisis + 3 gagal + 1 masih dianalisis
        $reports = Report::factory(36)->recycle($warga)->create()
            ->merge(Report::factory(3)->unanalyzed()->recycle($warga)->create())
            ->merge(Report::factory(1)->unanalyzed(AiStatus::Pending)->recycle($warga)->create());

        foreach ($reports as $report) {
            $this->simulateHistory($report, $admin);
        }
    }

    /**
     * Mundurkan tanggal laporan lalu jalankan alur status seperti di dunia nyata.
     */
    private function simulateHistory(Report $report, User $admin): void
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

        foreach ($steps as $step) {
            $cursor = $cursor->copy()->addMinutes(fake()->numberBetween(90, 60 * 24 * 4));

            if ($cursor->isFuture()) {
                break;
            }

            $from = $report->status;
            $report->forceFill([
                'status' => $step,
                'resolved_at' => $step === ReportStatus::Selesai ? $cursor : null,
                'updated_at' => $cursor,
            ])->saveQuietly();

            $report->statusHistories()->forceCreate([
                'user_id' => $admin->id,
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
    }
}
