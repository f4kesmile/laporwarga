<?php

namespace App\Notifications;

use App\Models\Report;
use App\Models\User;
use App\Support\Push;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;
use NotificationChannels\WebPush\WebPushMessage;

/**
 * Pemberitahuan alur penanganan: penugasan, peringatan SLA, SLA terlewati, laporan selesai
 * (menunggu konfirmasi warga), dan laporan dibuka kembali. Satu kelas, beda "jenis".
 */
class ReportEvent extends Notification
{
    public const ASSIGNED = 'assigned';

    public const SLA_WARNING = 'sla_warning';

    public const SLA_BREACH = 'sla_breach';

    public const HANDLED = 'handled';

    public const REOPENED = 'reopened';

    private function __construct(public Report $report, public string $kind) {}

    public static function assigned(Report $report): self
    {
        return new self($report, self::ASSIGNED);
    }

    public static function slaWarning(Report $report): self
    {
        return new self($report, self::SLA_WARNING);
    }

    public static function slaBreach(Report $report): self
    {
        return new self($report, self::SLA_BREACH);
    }

    public static function handled(Report $report): self
    {
        return new self($report, self::HANDLED);
    }

    public static function reopened(Report $report): self
    {
        return new self($report, self::REOPENED);
    }

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        $channels = ['database'];

        if (in_array($this->kind, [self::ASSIGNED, self::HANDLED, self::SLA_BREACH], true)) {
            $channels[] = 'mail';
        }

        return [...$channels, ...Push::channels($notifiable)];
    }

    public function toWebPush(object $notifiable, mixed $notification = null): WebPushMessage
    {
        return Push::message($this->title(), $this->body(), $this->url($notifiable), "laporan-{$this->report->id}");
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
                'response' => $this->report->resolution_note && $this->kind === self::HANDLED
                    ? Str::limit($this->report->resolution_note, 500)
                    : null,
                'url' => url($this->url($notifiable)),
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'kind' => $this->kind,
            'title' => $this->title(),
            'body' => $this->body(),
            'report_id' => $this->report->id,
            'url' => $this->url($notifiable),
        ];
    }

    private function url(object $notifiable): string
    {
        /** @var User $notifiable */
        if ($notifiable->isPetugas()) {
            return route('tasks.show', $this->report, absolute: false);
        }

        if ($notifiable->isStaff()) {
            return route('admin.reports.show', $this->report, absolute: false);
        }

        return route('reports.show', $this->report, absolute: false);
    }

    private function title(): string
    {
        return match ($this->kind) {
            self::ASSIGNED => 'Tugas baru untuk Anda',
            self::SLA_WARNING => 'Batas waktu penanganan hampir habis',
            self::SLA_BREACH => 'Batas waktu penanganan terlewati',
            self::HANDLED => 'Laporan Anda sudah ditangani',
            self::REOPENED => 'Laporan dibuka kembali oleh warga',
            default => 'Pembaruan laporan',
        };
    }

    private function body(): string
    {
        $ticket = $this->report->ticketNumber();
        $title = $this->report->title;

        return match ($this->kind) {
            self::ASSIGNED => "{$ticket} \"{$title}\" ditugaskan kepada Anda. Batas penanganan: {$this->dueLabel()}.",
            self::SLA_WARNING => "{$ticket} \"{$title}\" mendekati batas waktu ({$this->dueLabel()}).",
            self::SLA_BREACH => "{$ticket} \"{$title}\" melewati batas waktu penanganan ({$this->dueLabel()}).",
            self::HANDLED => "Petugas menyatakan \"{$title}\" sudah ditangani. Mohon cek dan konfirmasi apakah masalahnya sudah beres.",
            self::REOPENED => "Warga menyatakan {$ticket} \"{$title}\" belum beres. Laporan kembali diproses.",
            default => $title,
        };
    }

    private function dueLabel(): string
    {
        return $this->report->due_at?->timezone('Asia/Jakarta')->translatedFormat('j M Y, H.i').' WIB' ?? '-';
    }
}
