<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Socialite\Contracts\Provider;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as GoogleUser;
use Mockery;
use Tests\TestCase;

/**
 * Masuk dengan Google dan menghubungkan Google dari Pengaturan.
 * Aturan utama: akun yang sudah terverifikasi tidak pernah ditautkan otomatis karena emailnya sama.
 */
class GoogleLoginTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.google.client_id' => 'id-uji', 'services.google.client_secret' => 'rahasia-uji']);
    }

    /** Meniru jawaban Google tanpa memanggil layanan sungguhan. */
    private function googleReturns(string $email, bool $emailVerified = true, string $googleId = 'g-123'): void
    {
        $profile = (new GoogleUser)->map(['id' => $googleId, 'name' => 'Siti Aminah', 'email' => $email, 'avatar' => 'https://contoh.test/foto.jpg']);
        $profile->user = ['verified_email' => $emailVerified];

        $provider = Mockery::mock(Provider::class);
        $provider->shouldReceive('user')->andReturn($profile);

        Socialite::shouldReceive('driver')->with('google')->andReturn($provider);
    }

    /** Sesi yang baru saja mengonfirmasi password (syarat menghubungkan/memutuskan Google). */
    private function confirmed(): array
    {
        return ['auth.password_confirmed_at' => time()];
    }

    // ---------- Masuk / daftar ----------

    public function test_new_google_user_is_registered_verified_and_can_report_right_away(): void
    {
        $this->googleReturns('Siti@Gmail.test');

        $this->get(route('google.callback'))->assertRedirect(route('dashboard'));

        $user = User::where('email', 'siti@gmail.test')->firstOrFail();

        $this->assertAuthenticatedAs($user);
        $this->assertSame(UserRole::Warga, $user->role);
        $this->assertTrue($user->hasVerifiedEmail());
        $this->assertSame('g-123', $user->google_id);
        $this->assertTrue($user->password_is_random);

        $this->get(route('reports.create'))->assertOk();
    }

    public function test_google_account_with_an_unverified_email_is_rejected(): void
    {
        $this->googleReturns('siti@gmail.test', emailVerified: false);

        $this->get(route('google.callback'))->assertRedirect(route('login'))->assertSessionHasErrors('email');

        $this->assertGuest();
        $this->assertDatabaseCount('users', 0);
    }

    public function test_verified_account_with_the_same_email_is_never_linked_automatically(): void
    {
        $user = User::factory()->create(['email' => 'siti@gmail.test']);
        $hash = $user->password;

        $this->googleReturns('siti@gmail.test');

        $this->get(route('google.callback'))
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors(['email' => 'Email siti@gmail.test sudah terdaftar dengan password. Masuk dengan email dan password Anda, lalu hubungkan Google di Pengaturan → Keamanan.']);

        $this->assertGuest();
        $user->refresh();
        $this->assertNull($user->google_id);
        $this->assertSame($hash, $user->password);
        $this->assertDatabaseCount('users', 1);
    }

    public function test_email_comparison_ignores_letter_case(): void
    {
        User::factory()->create(['email' => 'Siti@Gmail.test']);

        $this->googleReturns('siti@gmail.test');

        $this->get(route('google.callback'))->assertSessionHasErrors('email');

        $this->assertDatabaseCount('users', 1);
    }

    public function test_unverified_account_with_the_same_email_is_claimed_and_the_creators_access_is_revoked(): void
    {
        $user = User::factory()->unverified()->create([
            'email' => 'siti@gmail.test',
            'password' => 'PasswordPembuat1',
            'remember_token' => 'token-lama',
            'two_factor_secret' => 'rahasia-2fa',
            'two_factor_confirmed_at' => now(),
        ]);

        $this->googleReturns('siti@gmail.test');

        $this->get(route('google.callback'))->assertRedirect(route('dashboard'));

        $user->refresh();
        $this->assertAuthenticatedAs($user);
        $this->assertTrue($user->hasVerifiedEmail());
        $this->assertSame('g-123', $user->google_id);
        $this->assertFalse(Hash::check('PasswordPembuat1', $user->password));
        $this->assertTrue($user->password_is_random);
        $this->assertNotSame('token-lama', $user->remember_token);
        $this->assertNull($user->two_factor_secret);
        $this->assertNull($user->two_factor_confirmed_at);
    }

    public function test_linked_account_signs_in_with_google_even_if_the_account_email_differs(): void
    {
        $user = User::factory()->create(['email' => 'siti@kantor.test', 'google_id' => 'g-123']);

        $this->googleReturns('siti.pribadi@gmail.test');

        $this->get(route('google.callback'))->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($user);
        $this->assertDatabaseCount('users', 1);
    }

    // ---------- Menghubungkan dari Pengaturan ----------

    public function test_signed_in_user_can_link_their_google_account(): void
    {
        $user = User::factory()->create(['email' => 'siti@kantor.test']);
        $this->googleReturns('siti.pribadi@gmail.test');

        $this->actingAs($user)->withSession(['google_link_user_id' => $user->id])
            ->get(route('google.callback'))
            ->assertRedirect(route('security.edit'))
            ->assertSessionHas('success');

        $user->refresh();
        $this->assertSame('g-123', $user->google_id);
        $this->assertSame('siti.pribadi@gmail.test', $user->google_email);
        $this->assertFalse($user->password_is_random);
    }

    public function test_a_google_account_cannot_be_linked_to_two_users(): void
    {
        User::factory()->create(['google_id' => 'g-123']);
        $user = User::factory()->create();
        $this->googleReturns('siti@gmail.test');

        $this->actingAs($user)->withSession(['google_link_user_id' => $user->id])
            ->get(route('google.callback'))
            ->assertRedirect(route('security.edit'))
            ->assertSessionHas('warning');

        $this->assertNull($user->refresh()->google_id);
    }

    public function test_link_request_for_another_user_is_ignored(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        Socialite::shouldReceive('driver')->never();

        $this->actingAs($user)->withSession(['google_link_user_id' => $other->id])
            ->get(route('google.callback'))
            ->assertRedirect(route('dashboard'));

        $this->assertNull($user->refresh()->google_id);
        $this->assertNull($other->refresh()->google_id);
    }

    public function test_signed_in_user_arriving_at_the_callback_without_asking_to_link_is_not_linked(): void
    {
        $user = User::factory()->create();

        Socialite::shouldReceive('driver')->never();

        $this->actingAs($user)->get(route('google.callback'))->assertRedirect(route('dashboard'));

        $this->assertNull($user->refresh()->google_id);
    }

    public function test_connecting_requires_a_recent_password_confirmation(): void
    {
        $user = User::factory()->create();

        $this->get(route('google.connect'))->assertRedirect(route('login'));
        $this->actingAs($user)->get(route('google.connect'))->assertRedirect(route('password.confirm'));
    }

    public function test_connecting_remembers_who_asked_and_redirects_to_google(): void
    {
        $user = User::factory()->create();

        $provider = Mockery::mock(Provider::class);
        $provider->shouldReceive('with')->with(['prompt' => 'select_account'])->andReturnSelf();
        $provider->shouldReceive('redirect')->andReturn(redirect('https://accounts.google.com/o/oauth2/auth'));
        Socialite::shouldReceive('driver')->with('google')->andReturn($provider);

        $this->actingAs($user)->withSession($this->confirmed())
            ->get(route('google.connect'))
            ->assertRedirect('https://accounts.google.com/o/oauth2/auth')
            ->assertSessionHas('google_link_user_id', $user->id);
    }

    // ---------- Memutuskan ----------

    public function test_disconnecting_requires_a_recent_password_confirmation(): void
    {
        $user = User::factory()->create(['google_id' => 'g-123']);

        $this->actingAs($user)->delete(route('google.disconnect'))->assertRedirect(route('password.confirm'));

        $this->assertSame('g-123', $user->refresh()->google_id);
    }

    public function test_user_with_their_own_password_can_disconnect_google(): void
    {
        $user = User::factory()->create(['google_id' => 'g-123', 'google_email' => 'siti@gmail.test', 'avatar' => 'https://contoh.test/foto.jpg']);

        $this->actingAs($user)->withSession($this->confirmed())
            ->delete(route('google.disconnect'))
            ->assertSessionHas('success');

        $user->refresh();
        $this->assertNull($user->google_id);
        $this->assertNull($user->google_email);
        $this->assertNull($user->avatar);
    }

    public function test_google_only_user_cannot_disconnect_until_they_create_a_password(): void
    {
        $user = User::factory()->create(['google_id' => 'g-123', 'password_is_random' => true]);

        $this->actingAs($user)->withSession($this->confirmed())
            ->delete(route('google.disconnect'))
            ->assertSessionHas('warning');

        $this->assertSame('g-123', $user->refresh()->google_id);
    }

    // ---------- Password akun Google ----------

    public function test_changing_the_password_marks_it_as_the_users_own(): void
    {
        $user = User::factory()->create(['password_is_random' => true]);

        $user->update(['password' => 'RahasiaBaru123']);

        $this->assertFalse($user->refresh()->password_is_random);
    }

    public function test_google_user_can_create_a_password_without_a_current_one(): void
    {
        $user = User::factory()->create(['password_is_random' => true, 'google_id' => 'g-123']);

        $this->actingAs($user)->put('/user/password', ['password' => 'RahasiaBaru123', 'password_confirmation' => 'RahasiaBaru123'])
            ->assertSessionHasNoErrors();

        $user->refresh();
        $this->assertTrue(Hash::check('RahasiaBaru123', $user->password));
        $this->assertFalse($user->password_is_random);
        $this->assertTrue($user->canUnlinkGoogle());
    }

    public function test_user_with_a_password_must_still_provide_the_current_one(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->put('/user/password', ['password' => 'RahasiaBaru123', 'password_confirmation' => 'RahasiaBaru123'])
            ->assertSessionHasErrors('current_password', errorBag: 'updatePassword');
    }

    // ---------- Halaman Keamanan ----------

    public function test_security_page_shows_the_google_link_state(): void
    {
        $user = User::factory()->create(['google_id' => 'g-123', 'google_email' => 'siti@gmail.test']);

        $this->actingAs($user)->withSession($this->confirmed())->get(route('security.edit'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('google.enabled', true)
                ->where('google.linked', true)
                ->where('google.email', 'siti@gmail.test')
                ->where('google.canDisconnect', true));
    }

    public function test_google_routes_are_hidden_when_google_is_not_configured(): void
    {
        config(['services.google.client_id' => null]);

        $this->get(route('google.redirect'))->assertNotFound();
        $this->get(route('google.callback'))->assertNotFound();
    }
}
