<?php

namespace App\Notifications;

use App\Models\Report;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;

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
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $mail = (new MailMessage)
            ->subject($this->title().': '.$this->report->title)
            ->greeting('Halo, '.$notifiable->name)
            ->line($this->body());

        if ($this->message) {
            $mail->line('Tanggapan petugas: "'.Str::limit($this->message, 300).'"');
        }

        return $mail
            ->action('Lihat laporan', route('reports.show', $this->report))
            ->salutation('Salam, Tim LaporWarga');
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
