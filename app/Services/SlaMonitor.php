<?php

namespace App\Services;

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Report;
use App\Models\User;
use App\Notifications\ReportEvent;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Notification;

/**
 * Memantau batas waktu (SLA) laporan yang sedang ditangani.
 * Di 75% waktu: peringatan ke petugas dan admin. Saat lewat batas: eskalasi ke admin dan lurah.
 */
class SlaMonitor
{
    private const WARNING_FRACTION = 0.75;

    /** @return array{warned: int, escalated: int} */
    public function run(): array
    {
        $warned = 0;
        $escalated = 0;

        Report::query()
            ->where('status', ReportStatus::Diproses)
            ->whereNotNull('due_at')
            ->whereNotNull('assigned_at')
            ->whereNull('escalated_at')
            ->lazyById(100)
            ->each(function (Report $report) use (&$warned, &$escalated) {
                $total = $report->assigned_at->diffInSeconds($report->due_at);
                $elapsed = $report->assigned_at->diffInSeconds(now());

                if (now()->greaterThanOrEqualTo($report->due_at)) {
                    $report->forceFill(['escalated_at' => now()])->saveQuietly();
                    Notification::send($this->recipients($report, withLurah: true), ReportEvent::slaBreach($report));
                    $escalated++;
                } elseif ($report->warned_at === null && $total > 0 && $elapsed / $total >= self::WARNING_FRACTION) {
                    $report->forceFill(['warned_at' => now()])->saveQuietly();
                    Notification::send($this->recipients($report, withLurah: false), ReportEvent::slaWarning($report));
                    $warned++;
                }
            });

        return ['warned' => $warned, 'escalated' => $escalated];
    }

    /**
     * Admin (dan lurah bila eskalasi), ditambah petugas yang ditugaskan.
     *
     * @return Collection<int, User>
     */
    private function recipients(Report $report, bool $withLurah): Collection
    {
        $roles = $withLurah ? [UserRole::Admin, UserRole::Lurah] : [UserRole::Admin];
        $users = User::whereIn('role', $roles)->get();

        $assignee = $report->assigned_to ? User::find($report->assigned_to) : null;

        return $assignee ? $users->push($assignee) : $users;
    }
}
