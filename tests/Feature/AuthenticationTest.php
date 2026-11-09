<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** Registrasi, login, logout, dan pengalihan berdasarkan peran (F-01). */
class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_page_renders(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('auth/login')->where('canRegister', true));
    }

    public function test_citizen_can_register_and_is_always_a_warga(): void
    {
        Notification::fake();

        $this->post('/register', [
            'name' => 'Budi Santoso',
            'email' => 'budi@contoh.test',
            'phone' => '081234567890',
            'password' => 'Rahasia123',
            'password_confirmation' => 'Rahasia123',
            'role' => 'admin', // upaya menyusupkan peran admin harus diabaikan
        ])->assertRedirect(route('verification.notice'));

        $user = User::where('email', 'budi@contoh.test')->firstOrFail();

        Notification::assertSentTo($user, VerifyEmail::class);

        $this->assertAuthenticatedAs($user);
        $this->assertSame(UserRole::Warga, $user->role);
        $this->assertSame('081234567890', $user->phone);
        $this->assertNotSame('Rahasia123', $user->password); // tersimpan sebagai hash
    }

    public function test_email_is_stored_in_lowercase_so_login_works_on_case_sensitive_databases(): void
    {
        Notification::fake();

        $this->post('/register', [
            'name' => '  Siti Aminah ',
            'email' => '  Siti.Aminah@Contoh.TEST ',
            'password' => 'Rahasia123',
            'password_confirmation' => 'Rahasia123',
        ])->assertRedirect(route('verification.notice'));

        $user = User::where('email', 'siti.aminah@contoh.test')->firstOrFail();
        $this->assertSame('Siti Aminah', $user->name);

        auth()->logout();

        // Login dengan huruf besar tetap berhasil karena Fortify menurunkan huruf email
        $this->post('/login', ['email' => 'SITI.AMINAH@contoh.test', 'password' => 'Rahasia123'])->assertRedirect();
        $this->assertAuthenticatedAs($user);
    }

    public function test_registering_the_same_email_with_different_case_is_rejected(): void
    {
        User::factory()->create(['email' => 'warga@contoh.test']);

        $this->post('/register', [
            'name' => 'Warga Kembar',
            'email' => 'WARGA@Contoh.Test',
            'password' => 'Rahasia123',
            'password_confirmation' => 'Rahasia123',
        ])->assertSessionHasErrors('email');
    }

    /**
     * @return array<string, array{0: string, 1: string}>
     */
    public static function weakPasswords(): array
    {
        return [
            'kurang dari 8 karakter' => ['Abc123', 'minimal 8 karakter'],
            'tanpa huruf besar' => ['rahasia123', 'huruf besar'],
            'tanpa huruf kecil' => ['RAHASIA123', 'huruf kecil'],
            'tanpa angka' => ['RahasiaSaya', 'angka'],
        ];
    }

    #[DataProvider('weakPasswords')]
    public function test_registration_rejects_weak_passwords_with_a_clear_message(string $password, string $expected): void
    {
        $response = $this->post('/register', [
            'name' => 'Budi',
            'email' => 'budi@contoh.test',
            'password' => $password,
            'password_confirmation' => $password,
        ]);

        $response->assertSessionHasErrors('password');
        $this->assertStringContainsString($expected, session('errors')->first('password'));
        $this->assertGuest();
    }

    public function test_password_policy_is_shared_so_pages_can_show_the_requirements(): void
    {
        $this->get('/register')->assertInertia(fn (Assert $page) => $page
            ->where('passwordPolicy.min', 8)
            ->where('passwordPolicy.mixedCase', true)
            ->where('passwordPolicy.numbers', true));
    }

    public function test_clicking_the_verification_link_verifies_the_email(): void
    {
        $user = User::factory()->unverified()->create();
        $url = URL::temporarySignedRoute('verification.verify', now()->addHour(), ['id' => $user->id, 'hash' => sha1($user->email)]);

        $this->actingAs($user)->get($url)->assertRedirect(route('dashboard'))->assertSessionHas('success');

        $this->assertTrue($user->refresh()->hasVerifiedEmail());
    }

    public function test_verification_page_offers_the_link_only_in_local_development_with_the_log_mailer(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)->get('/email/verify')
            ->assertInertia(fn (Assert $page) => $page->component('auth/verify-email')->where('devVerifyUrl', null));

        $this->app['env'] = 'local';
        config(['mail.default' => 'log']);

        $this->actingAs($user)->get('/email/verify')
            ->assertInertia(fn (Assert $page) => $page->where('devVerifyUrl', fn ($url) => str_contains($url, "/email/verify/{$user->id}/")));
    }

    public function test_registration_rejects_invalid_phone_number(): void
    {
        $this->post('/register', [
            'name' => 'Budi',
            'email' => 'budi@contoh.test',
            'phone' => '12345',
            'password' => 'Rahasia123',
            'password_confirmation' => 'Rahasia123',
        ])->assertSessionHasErrors('phone');

        $this->assertGuest();
    }

    public function test_warga_is_redirected_to_their_reports_after_login(): void
    {
        $user = User::factory()->create();

        $this->post('/login', ['email' => $user->email, 'password' => 'password'])
            ->assertRedirect('/dashboard');

        $this->get('/dashboard')->assertRedirect(route('reports.index'));
    }

    public function test_warga_is_not_sent_to_a_previously_requested_admin_page(): void
    {
        $user = User::factory()->create();

        $this->get('/admin')->assertRedirect('/login'); // URL tujuan tersimpan di sesi

        $this->post('/login', ['email' => $user->email, 'password' => 'password'])
            ->assertRedirect(route('dashboard'));
    }

    public function test_admin_returns_to_the_admin_page_they_requested(): void
    {
        $admin = User::factory()->admin()->create();

        $this->get('/admin/laporan');

        $this->post('/login', ['email' => $admin->email, 'password' => 'password'])
            ->assertRedirect('/admin/laporan');
    }

    public function test_admin_is_redirected_to_admin_dashboard(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->get('/dashboard')->assertRedirect(route('admin.dashboard'));
    }

    public function test_wrong_password_is_rejected(): void
    {
        $user = User::factory()->create();

        $this->post('/login', ['email' => $user->email, 'password' => 'salah'])
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_login_is_rate_limited_after_five_attempts(): void
    {
        $user = User::factory()->create();

        foreach (range(1, 5) as $attempt) {
            $this->post('/login', ['email' => $user->email, 'password' => 'salah']);
        }

        $this->post('/login', ['email' => $user->email, 'password' => 'salah'])->assertStatus(429);
    }

    public function test_user_can_logout(): void
    {
        $this->actingAs(User::factory()->create())->post('/logout')->assertRedirect('/');

        $this->assertGuest();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/laporan')->assertRedirect('/login');
        $this->get('/admin')->assertRedirect('/login');
    }
}
