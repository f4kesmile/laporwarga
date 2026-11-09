<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Kotak "Ingat saya" pada halaman masuk: cookie jangka panjang hanya diberikan bila dicentang. */
class RememberMeTest extends TestCase
{
    use RefreshDatabase;

    private function cookieNames($response): array
    {
        return array_map(fn ($cookie) => $cookie->getName(), $response->headers->getCookies());
    }

    public function test_checked_remember_issues_a_long_lived_cookie_and_stores_a_token(): void
    {
        $user = User::factory()->create(['password' => 'Rahasia123']);

        $response = $this->post('/login', ['email' => $user->email, 'password' => 'Rahasia123', 'remember' => true]);

        $response->assertRedirect();
        $recaller = collect($response->headers->getCookies())->first(fn ($c) => str_starts_with($c->getName(), 'remember_web_'));

        $this->assertNotNull($recaller, 'cookie remember_web_* tidak diset');
        $this->assertGreaterThan(time() + 86400 * 300, $recaller->getExpiresTime());
        $this->assertNotEmpty($user->fresh()->remember_token);
    }

    public function test_unchecked_remember_issues_no_long_lived_cookie(): void
    {
        $user = User::factory()->create(['password' => 'Rahasia123']);

        $response = $this->post('/login', ['email' => $user->email, 'password' => 'Rahasia123', 'remember' => false]);

        $this->assertEmpty(array_filter($this->cookieNames($response), fn ($n) => str_starts_with($n, 'remember_web_')));
    }

    public function test_remember_cookie_restores_the_session_after_it_is_lost(): void
    {
        $user = User::factory()->create(['password' => 'Rahasia123']);

        $login = $this->post('/login', ['email' => $user->email, 'password' => 'Rahasia123', 'remember' => true]);
        $recaller = collect($login->headers->getCookies())->first(fn ($c) => str_starts_with($c->getName(), 'remember_web_'));

        // Sesi hilang (kedaluwarsa/browser ditutup), hanya cookie ingat-saya yang tersisa
        $this->flushSession();
        auth()->forgetGuards();

        $this->withUnencryptedCookie($recaller->getName(), $recaller->getValue())->get('/dashboard')->assertRedirect();
        $this->assertAuthenticatedAs($user);
    }
}
