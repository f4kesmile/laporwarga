<?php

namespace App\Notifications;

use App\Enums\Urgency;
use App\Models\Report;
use Illuminate\Notifications\Notification;

/** Memberi tahu admin bahwa ada laporan baru (sesudah dianalisis AI). */
class NewReportSubmitted extends Notification
{
    public function __construct(public Report $report) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $urgent = $this->report->urgency === Urgency::Tinggi;

        return [
            'kind' => $urgent ? 'urgent' : 'new_report',
            'title' => $urgent ? 'Laporan mendesak masuk' : 'Laporan baru masuk',
            'body' => "{$this->report->title} — dari {$this->report->user->name}",
            'report_id' => $this->report->id,
            'url' => route('admin.reports.show', $this->report, absolute: false),
        ];
    }
}
