<?php

use App\Http\Controllers\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Auth\GoogleController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Route;
use Symfony\Component\HttpFoundation\Response;

Route::get('/', LandingController::class)->name('home');
Route::inertia('/offline', 'offline')->name('offline'); // halaman cadangan PWA saat tanpa koneksi

// FITUR MIGRASI RENDER JANGKA PANJANG (Diaktifkan via .env MIGRATION_ENABLED=true)
if (config('app.migration_enabled')) {
    Route::get('/setup-db-rahasia', function (Request $request) {
        $validToken = config('app.migration_token');

        abort_if(
            empty($validToken) || $request->string('token')->toString() !== $validToken,
            Response::HTTP_NOT_FOUND,
            'Not Found'
        );

        $withSeed = $request->boolean('seed');

        Artisan::call('migrate', [
            '--force' => true,
            '--seed' => $withSeed,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => $withSeed ? 'Database migrated and seeded!' : 'Database migrated successfully!',
        ]);
    });
}

// Login / daftar dengan Google. Rute login, daftar, lupa password, 2FA, dan passkey disediakan Fortify.
Route::get('/auth/google/redirect', [GoogleController::class, 'redirect'])->middleware('guest')->name('google.redirect');
// Callback dipakai untuk masuk (tamu) dan untuk menghubungkan akun (sudah masuk), jadi tanpa middleware guest
Route::get('/auth/google/callback', [GoogleController::class, 'callback'])->name('google.callback');

Route::middleware('auth')->group(function () {
    Route::get('/dashboard', fn () => request()->user()->isAdmin()
        ? to_route('admin.dashboard')
        : to_route('reports.index'))->name('dashboard');

    // Hubungkan / putuskan Google dari Pengaturan → Keamanan (wajib konfirmasi password)
    Route::get('/auth/google/connect', [GoogleController::class, 'connect'])->middleware('password.confirm')->name('google.connect');
    Route::delete('/auth/google', [GoogleController::class, 'disconnect'])->middleware('password.confirm')->name('google.disconnect');

    // /laporan, /laporan/buat, /laporan/{report}, /laporan/{report}/ubah
    Route::resource('laporan', ReportController::class)
        ->parameters(['laporan' => 'report'])
        ->names('reports');

    Route::get('/notifikasi', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifikasi/{id}', [NotificationController::class, 'show'])->name('notifications.show');
    Route::post('/notifikasi/baca-semua', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');

    Route::redirect('/pengaturan', '/pengaturan/profil');
    Route::get('/pengaturan/profil', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::delete('/pengaturan/profil', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::get('/pengaturan/keamanan', [SecurityController::class, 'edit'])
        ->middleware('password.confirm')
        ->name('security.edit');

    Route::middleware('admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', AdminDashboardController::class)->name('dashboard');
        Route::get('/laporan', [AdminReportController::class, 'index'])->name('reports.index');
        Route::get('/laporan/ekspor', [AdminReportController::class, 'export'])->name('reports.export');
        Route::get('/laporan/{report}', [AdminReportController::class, 'show'])->name('reports.show');
        Route::put('/laporan/{report}', [AdminReportController::class, 'update'])->name('reports.update');
        Route::post('/laporan/{report}/analisis-ulang', [AdminReportController::class, 'reanalyze'])->name('reports.reanalyze');

        Route::resource('kategori', AdminCategoryController::class)
            ->only(['index', 'store', 'update', 'destroy'])
            ->parameters(['kategori' => 'category'])
            ->names('categories');
        Route::resource('pengguna', AdminUserController::class)
            ->only(['index', 'store', 'update', 'destroy'])
            ->parameters(['pengguna' => 'user'])
            ->names('users');
    });
});
