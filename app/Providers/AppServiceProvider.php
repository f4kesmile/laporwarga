<?php

namespace App\Providers;

use App\Models\Region;
use App\Support\PasswordPolicy;
use Carbon\Carbon;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Wilayah yang sedang dilayani, dihitung sekali per request (lihat Region::resolve)
        $this->app->scoped(Region::CONTAINER_KEY, fn () => Region::resolve());
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Route::resourceVerbs(['create' => 'buat', 'edit' => 'ubah']);

        Carbon::setLocale(config('app.locale'));
        JsonResource::withoutWrapping();

        // Saat development, tangkap N+1 query & atribut yang salah ketik lebih awal
        Model::preventLazyLoading(! App::isProduction());
        Model::preventSilentlyDiscardingAttributes(! App::isProduction());

        Password::defaults(fn () => PasswordPolicy::rule());

        // Batas anti-spam: maksimal 10 laporan baru per jam untuk setiap akun
        RateLimiter::for('reports', fn (Request $request) => Limit::perHour(10)->by($request->user()?->id ?: $request->ip()));

        $this->configureAuthMails();

        Vite::prefetch(concurrency: 3);
    }

    /** Teks email verifikasi dan reset password (bawaan Laravel berbahasa Inggris). */
    private function configureAuthMails(): void
    {
        VerifyEmail::toMailUsing(fn (object $notifiable, string $url) => (new MailMessage)
            ->subject('Verifikasi email Anda · '.config('app.name'))
            ->greeting("Halo, {$notifiable->name}")
            ->line('Terima kasih sudah mendaftar di '.config('app.name').'. Tekan tombol di bawah untuk memastikan email ini milik Anda.')
            ->line('Setelah terverifikasi, Anda bisa membuat laporan dan menerima pemberitahuan setiap kali status laporan Anda berubah.')
            ->action('Verifikasi email', $url)
            ->line('Tautan ini berlaku '.config('auth.verification.expire', 60).' menit. Jika Anda tidak merasa mendaftar, abaikan email ini; tidak perlu melakukan apa pun.'));

        ResetPassword::toMailUsing(fn (object $notifiable, string $token) => (new MailMessage)
            ->subject('Atur ulang password · '.config('app.name'))
            ->greeting("Halo, {$notifiable->name}")
            ->line('Kami menerima permintaan untuk mengatur ulang password akun Anda. Tekan tombol di bawah untuk membuat password baru.')
            ->action('Buat password baru', url(route('password.reset', [
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ], false)))
            ->line('Tautan ini berlaku '.config('auth.passwords.'.config('auth.defaults.passwords').'.expire').' menit. Jika Anda tidak meminta pengaturan ulang password, abaikan email ini; password Anda tetap aman.'));
    }
}
