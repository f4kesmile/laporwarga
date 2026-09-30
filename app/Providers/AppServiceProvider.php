<?php

namespace App\Providers;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Resources\Json\JsonResource;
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
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // URL resource berbahasa Indonesia: /laporan/buat, /laporan/{id}/ubah
        Route::resourceVerbs(['create' => 'buat', 'edit' => 'ubah']);

        Carbon::setLocale(config('app.locale'));

        // Props Inertia berisi objek langsung, bukan dibungkus { data: ... }
        JsonResource::withoutWrapping();

        // Saat development, tangkap N+1 query & atribut yang salah ketik lebih awal
        Model::preventLazyLoading(! $this->app->isProduction());
        Model::preventSilentlyDiscardingAttributes(! $this->app->isProduction());

        // Minimal 8 karakter; di production wajib huruf besar-kecil, angka, dan tidak pernah bocor
        Password::defaults(fn () => $this->app->isProduction()
            ? Password::min(8)->mixedCase()->numbers()->uncompromised()
            : Password::min(8));

        Vite::prefetch(concurrency: 3);
    }
}
