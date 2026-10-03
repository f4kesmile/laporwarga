<?php

namespace Tests\Feature;

use App\Jobs\ClassifyReport;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Bus;
use Tests\TestCase;

/** Verifikasi email wajib sebelum membuat laporan, dan pendaftaran tahan terhadap SMTP yang rusak. */
class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    /** Meniru server SMTP yang tidak bisa dihubungi (misalnya port diblokir hosting). */
    private function unreachableMailServer(): void
    {
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 1,
            'mail.mailers.smtp.timeout' => 1,
        ]);
    }

    private function validReport(): array
    {
        return ['title' => 'Lampu jalan mati', 'content' => 'Lampu jalan di depan balai warga mati sejak tiga hari lalu.'];
    }

    public function test_registration_still_succeeds_when_the_mail_server_is_unreachable(): void
    {
        $this->unreachableMailServer();

        $this->post('/register', [
            'name' => 'Budi Santoso',
            'email' => 'budi@contoh.test',
            'password' => 'Rahasia123',
            'password_confirmation' => 'Rahasia123',
        ])
            ->assertRedirect(route('verification.notice'))
            ->assertSessionHas('warning');

        $user = User::where('email', 'budi@contoh.test')->firstOrFail();
        $this->assertAuthenticatedAs($user);
        $this->assertFalse($user->hasVerifiedEmail());
    }

    public function test_resending_the_link_reports_honestly_when_the_mail_server_is_unreachable(): void
    {
        $this->unreachableMailServer();

        $this->actingAs(User::factory()->unverified()->create())
            ->post(route('verification.send'))
            ->assertSessionHas('warning')
            ->assertSessionMissing('status');
    }

    public function test_unverified_citizen_must_verify_before_creating_a_report(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)->get(route('reports.create'))
            ->assertRedirect(route('verification.notice'))
            ->assertSessionHas('warning');

        $this->actingAs($user)->post(route('reports.store'), $this->validReport())
            ->assertRedirect(route('verification.notice'));

        $this->assertDatabaseCount('reports', 0);
    }

    public function test_unverified_citizen_can_still_browse_their_own_tickets(): void
    {
        $this->actingAs(User::factory()->unverified()->create())->get(route('reports.index'))->assertOk();
    }

    public function test_verified_citizen_can_create_a_report(): void
    {
        $this->seedCategories();
        Bus::fake([ClassifyReport::class]);

        $user = User::factory()->create();

        $this->actingAs($user)->get(route('reports.create'))->assertOk();
        $this->actingAs($user)->post(route('reports.store'), $this->validReport())->assertRedirect();

        $this->assertDatabaseCount('reports', 1);
    }

    public function test_citizens_are_limited_to_ten_new_reports_per_hour(): void
    {
        $this->seedCategories();
        Bus::fake([ClassifyReport::class]);

        $user = User::factory()->create();

        for ($i = 0; $i < 10; $i++) {
            $this->actingAs($user)->post(route('reports.store'), $this->validReport())->assertRedirect();
        }

        $this->actingAs($user)->post(route('reports.store'), $this->validReport())->assertStatus(429);
        $this->assertDatabaseCount('reports', 10);
    }
}
