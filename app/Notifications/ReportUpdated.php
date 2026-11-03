<?php

namespace App\Notifications;

use App\Models\Report;
use App\Support\Push;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;
use NotificationChannels\WebPush\WebPushMessage;

/** Memberi tahu warga bahwa status laporannya berubah atau ada tanggapan petugas. */
class ReportUpdated extends Notification
{
    public function __construct(
        public Report $report,
        public bool $statusChanged,
        public ?string $message = null,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail', ...Push::channels($notifiable)];
    }

    public function toWebPush(object $notifiable, mixed $notification = null): WebPushMessage
    {
        return Push::message($this->title(), $this->body(), route('reports.show', $this->report, absolute: false), "laporan-{$this->report->id}");
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("{$this->title()} · {$this->report->ticketNumber()}")
            ->markdown('mail.report-updated', [
                'name' => $notifiable->name,
                'intro' => $this->body(),
                'ticket' => $this->report->ticketNumber(),
                'title' => $this->report->title,
                'status' => $this->report->status->label(),
                'response' => $this->message ? Str::limit($this->message, 500) : null,
                'url' => route('reports.show', $this->report),
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'kind' => $this->statusChanged ? 'status' : 'response',
            'title' => $this->title(),
            'body' => $this->body(),
            'report_id' => $this->report->id,
            'url' => route('reports.show', $this->report, absolute: false),
        ];
    }

    private function title(): string
    {
        return $this->statusChanged ? 'Status laporan diperbarui' : 'Tanggapan baru dari petugas';
    }

    private function body(): string
    {
        return $this->statusChanged
            ? "Laporan \"{$this->report->title}\" sekarang berstatus {$this->report->status->label()}."
            : "Petugas menanggapi laporan \"{$this->report->title}\".";
    }
}
