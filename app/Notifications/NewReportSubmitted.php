<?php

namespace App\Notifications;

use App\Enums\Urgency;
use App\Models\Report;
use App\Support\Push;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushMessage;

/** Memberi tahu admin bahwa ada laporan baru (sesudah dianalisis AI). */
class NewReportSubmitted extends Notification
{
    public function __construct(public Report $report) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', ...Push::channels($notifiable)];
    }

    public function toWebPush(object $notifiable, mixed $notification = null): WebPushMessage
    {
        $data = $this->toArray($notifiable);

        return Push::message($data['title'], $data['body'], $data['url'], 'laporan-baru');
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
