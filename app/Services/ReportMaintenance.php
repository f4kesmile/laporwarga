<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;

/**
 * Pekerjaan berkala: menghitung ulang skor prioritas (umur laporan berubah seiring waktu) dan memantau SLA.
 * Dijalankan terjadwal (php artisan schedule:run) dan, sebagai cadangan di hosting tanpa scheduler,
 * secara malas setiap 30 menit saat petugas membuka papan.
 */
class ReportMaintenance
{
    private const LOCK_KEY = 'maintenance.reports';

    public function __construct(
        private readonly PriorityScorer $scorer,
        private readonly SlaMonitor $sla,
    ) {}

    /** @return array{rescored: int, warned: int, escalated: int} */
    public function run(): array
    {
        $rescored = $this->scorer->refreshOpen();

        return ['rescored' => $rescored, ...$this->sla->run()];
    }

    /** Jalankan hanya bila sudah lewat 30 menit sejak terakhir. */
    public function runIfDue(): void
    {
        if (Cache::add(self::LOCK_KEY, now()->toIso8601String(), now()->addMinutes(30))) {
            $this->run();
        }
    }
}
