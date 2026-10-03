<?php

namespace App\Providers;

use Carbon\Carbon;
use Illuminate\Support\Facades\App;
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
        Route::resourceVerbs(['create' => 'buat', 'edit' => 'ubah']);

        Carbon::setLocale(config('app.locale'));
        JsonResource::withoutWrapping();

        // Saat development, tangkap N+1 query & atribut yang salah ketik lebih awal
        Model::preventLazyLoading(! App::isProduction());
        Model::preventSilentlyDiscardingAttributes(! App::isProduction());

        // Minimal 8 karakter; di production wajib huruf besar-kecil, angka, dan tidak pernah bocor
        Password::defaults(fn () => App::isProduction()
            ? Password::min(8)->mixedCase()->numbers()->uncompromised()
            : Password::min(8));

        Vite::prefetch(concurrency: 3);
    }
}
