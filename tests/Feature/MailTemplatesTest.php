<?php

namespace Tests\Feature;

use App\Enums\ReportStatus;
use App\Mail\TestMail;
use App\Models\Report;
use App\Models\User;
use App\Notifications\ReportUpdated;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Tests\TestCase;

/** Template email: berbahasa Indonesia, memakai tema LaporWarga, dan memuat tautan aksi. */
class MailTemplatesTest extends TestCase
{
    private function citizen(): User
    {
        $user = new User(['name' => 'Siti Aminah', 'email' => 'siti@contoh.test']);
        $user->id = 7;

        return $user;
    }

    private function report(): Report
    {
        $report = new Report;
        $report->forceFill(['title' => 'Lampu jalan mati di Gang Melati', 'status' => ReportStatus::Diproses]);
        $report->id = 13;

        return $report;
    }

    public function test_ticket_number_matches_the_one_shown_in_the_app(): void
    {
        $this->assertSame('LW-0013', $this->report()->ticketNumber());
    }

    public function test_verification_email_is_in_indonesian_and_has_the_action_button(): void
    {
        $mail = (new VerifyEmail)->toMail($this->citizen());
        $html = (string) $mail->render();

        $this->assertStringContainsString('Verifikasi email Anda', $mail->subject);
        $this->assertStringContainsString('Halo, Siti Aminah', $html);
        $this->assertStringContainsString('Verifikasi email', $html);
        $this->assertStringContainsString('/email/verify/7/', $html);
        $this->assertStringContainsString('tidak bisa diklik', $html);
        $this->assertStringNotContainsString('Hello', $html);
        $this->assertStringNotContainsString('Regards', $html);
    }

    public function test_password_reset_email_is_in_indonesian_and_links_to_the_reset_page(): void
    {
        $html = (string) (new ResetPassword('token-rahasia'))->toMail($this->citizen())->render();

        $this->assertStringContainsString('Buat password baru', $html);
        $this->assertStringContainsString('/reset-password/token-rahasia', $html);
        $this->assertStringContainsString('abaikan email ini', $html);
    }

    public function test_report_update_email_shows_the_ticket_status_and_the_officer_response(): void
    {
        $mail = (new ReportUpdated($this->report(), statusChanged: false, message: 'Petugas datang besok pagi.'))->toMail($this->citizen());
        $html = (string) $mail->render();

        $this->assertStringContainsString('LW-0013', $mail->subject);
        $this->assertStringContainsString('LW-0013', $html);
        $this->assertStringContainsString('Lampu jalan mati di Gang Melati', $html);
        $this->assertStringContainsString('Diproses', $html);
        $this->assertStringContainsString('Tanggapan dari petugas', $html);
        $this->assertStringContainsString('Petugas datang besok pagi.', $html);
        $this->assertStringContainsString('/laporan/13', $html);
    }

    public function test_status_email_without_a_response_omits_the_response_block(): void
    {
        $html = (string) (new ReportUpdated($this->report(), statusChanged: true))->toMail($this->citizen())->render();

        $this->assertStringContainsString('berstatus Diproses', $html);
        $this->assertStringNotContainsString('Tanggapan dari petugas', $html);
    }

    public function test_test_email_renders_with_the_brand_template(): void
    {
        $html = (new TestMail)->render();

        $this->assertStringContainsString('Pengaturan email berfungsi', $html);
        $this->assertStringContainsString('layanan pengaduan warga kelurahan', $html);
    }
}
