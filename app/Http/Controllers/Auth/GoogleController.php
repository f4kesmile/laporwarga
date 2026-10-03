<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as GoogleUser;
use Laravel\Socialite\Facades\Socialite;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirect;
use Throwable;

/**
 * Masuk dengan Google dan menghubungkan akun Google dari Pengaturan.
 *
 * Aturan keamanan: akun yang sudah punya email terverifikasi TIDAK pernah ditautkan otomatis hanya
 * karena emailnya sama. Pemiliknya harus masuk dulu dengan cara lama lalu menghubungkan Google sendiri.
 * Alur OAuth memakai parameter `state` (mode stateful Socialite), jangan diganti ke stateless().
 */
class GoogleController extends Controller
{
    /** Kunci sesi: id pengguna yang sedang menghubungkan akun Google dari Pengaturan. */
    private const LINK_SESSION_KEY = 'google_link_user_id';

    public function redirect(Request $request): SymfonyRedirect
    {
        abort_unless(self::enabled(), 404);

        $request->session()->forget(self::LINK_SESSION_KEY);

        return $this->toGoogle();
    }

    /** Menghubungkan Google ke akun yang sedang masuk (rute ini wajib konfirmasi password). */
    public function connect(Request $request): SymfonyRedirect
    {
        abort_unless(self::enabled(), 404);

        $request->session()->put(self::LINK_SESSION_KEY, $request->user()->id);

        return $this->toGoogle();
    }

    public function callback(Request $request): RedirectResponse
    {
        abort_unless(self::enabled(), 404);

        // Niat menghubungkan hanya berlaku untuk pengguna yang sama dan hanya sekali pakai
        $pendingUserId = (int) $request->session()->pull(self::LINK_SESSION_KEY);
        $linking = Auth::check() && $pendingUserId === (int) Auth::id();

        if (Auth::check() && ! $linking) {
            return to_route('dashboard');
        }

        try {
            $google = Socialite::driver('google')->user();
        } catch (Throwable) {
            return $linking
                ? to_route('security.edit')->with('warning', 'Menghubungkan Google dibatalkan atau gagal. Coba lagi.')
                : to_route('login')->withErrors(['email' => 'Login dengan Google dibatalkan atau gagal. Coba lagi.']);
        }

        // Email dianggap terbukti hanya bila Google sendiri menyatakannya terverifikasi
        if (! ($google->user['verified_email'] ?? false)) {
            $message = 'Email akun Google Anda belum terverifikasi oleh Google.';

            return $linking
                ? to_route('security.edit')->with('warning', $message)
                : to_route('login')->withErrors(['email' => $message]);
        }

        return $linking ? $this->link($request->user(), $google) : $this->signIn($request, $google);
    }

    /** Memutuskan Google dari akun (rute ini wajib konfirmasi password). */
    public function disconnect(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user->hasGoogleLinked()) {
            return back();
        }

        if (! $user->canUnlinkGoogle()) {
            return back()->with('warning', 'Buat password dulu di Pengaturan → Profil. Tanpa itu Anda tidak punya cara lain untuk masuk.');
        }

        $user->forceFill(['google_id' => null, 'google_email' => null, 'avatar' => null])->save();

        return back()->with('success', 'Akun Google diputuskan. Masuk dengan email dan password Anda.');
    }

    public static function enabled(): bool
    {
        return filled(config('services.google.client_id')) && filled(config('services.google.client_secret'));
    }

    private function toGoogle(): SymfonyRedirect
    {
        // Selalu tampilkan pilihan akun agar pengguna tidak otomatis memakai akun Google yang salah
        return Socialite::driver('google')->with(['prompt' => 'select_account'])->redirect();
    }

    /** Pengguna sudah masuk dan membuktikan memiliki akun Google ini lewat OAuth. */
    private function link(User $user, GoogleUser $google): RedirectResponse
    {
        if (User::where('google_id', $google->getId())->whereKeyNot($user->id)->exists()) {
            return to_route('security.edit')->with('warning', 'Akun Google ini sudah terhubung ke akun LaporWarga lain.');
        }

        $user->forceFill([
            'google_id' => $google->getId(),
            'google_email' => $google->getEmail(),
            'avatar' => $user->avatar ?? $google->getAvatar(),
        ])->save();

        return to_route('security.edit')->with('success', 'Akun Google berhasil dihubungkan. Sekarang Anda bisa masuk dengan Google.');
    }

    private function signIn(Request $request, GoogleUser $google): RedirectResponse
    {
        $user = User::where('google_id', $google->getId())->first();

        if (! $user) {
            $existing = User::where(DB::raw('lower(email)'), Str::lower($google->getEmail()))->first();

            if ($existing?->hasVerifiedEmail()) {
                // Jangan ditautkan otomatis: pemilik akun harus masuk dulu lalu menghubungkan sendiri
                return to_route('login')->withErrors([
                    'email' => "Email {$google->getEmail()} sudah terdaftar dengan password. Masuk dengan email dan password Anda, lalu hubungkan Google di Pengaturan → Keamanan.",
                ]);
            }

            $user = $existing ? $this->claimUnverifiedAccount($existing, $google) : $this->register($google);
        }

        $user->forceFill(['avatar' => $google->getAvatar() ?? $user->avatar])->save();

        Auth::login($user, remember: true);
        $request->session()->regenerate();

        return redirect()->intended(route('dashboard'));
    }

    private function register(GoogleUser $google): User
    {
        return User::forceCreate([
            'name' => $google->getName() ?: Str::before($google->getEmail(), '@'),
            'email' => Str::lower($google->getEmail()),
            'google_id' => $google->getId(),
            'google_email' => $google->getEmail(),
            'avatar' => $google->getAvatar(),
            'role' => UserRole::Warga,
            // Kolom password wajib terisi. Diisi acak (tak diketahui siapa pun); pengguna bisa membuat
            // password sendiri di Pengaturan → Profil.
            'password' => Str::password(32),
            'password_is_random' => true,
            'email_verified_at' => now(),
        ]);
    }

    /**
     * Akun dengan email yang belum terverifikasi bisa saja dibuat orang lain memakai email ini.
     * Google membuktikan pemilik email yang sebenarnya, jadi semua cara masuk lama dicabut
     * (password, sesi "ingat saya", verifikasi dua langkah, passkey) sebelum akun diserahkan.
     */
    private function claimUnverifiedAccount(User $user, GoogleUser $google): User
    {
        $user->passkeys()->delete();

        $user->forceFill([
            'password' => Str::password(32),
            'password_is_random' => true,
            'remember_token' => Str::random(60),
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
            'google_id' => $google->getId(),
            'google_email' => $google->getEmail(),
            'email_verified_at' => now(),
        ])->save();

        return $user;
    }
}
