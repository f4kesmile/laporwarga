<?php

use App\Http\Controllers\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\MapController as AdminMapController;
use App\Http\Controllers\Admin\RegionController as AdminRegionController;
use App\Http\Controllers\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Auth\GoogleController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PublicMapController;
use App\Http\Controllers\PushSubscriptionController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Controllers\TaskController;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Http\Request;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Route;
use Illuminate\View\Middleware\ShareErrorsFromSession;
use Symfony\Component\HttpFoundation\Response;

Route::get('/', LandingController::class)->name('home');
Route::inertia('/offline', 'offline')->name('offline'); // halaman cadangan PWA saat tanpa koneksi

// Peta transparansi: sebaran laporan per kotak ±275 m, terbuka untuk umum
Route::get('/peta', [PublicMapController::class, 'index'])->name('map');
Route::get('/peta/data', [PublicMapController::class, 'data'])->name('map.data');

// SEO: robots.txt dan sitemap dibuat dinamis agar memakai alamat situs yang sebenarnya.
// Keduanya dilayani tanpa sesi, cookie, dan Inertia: respons ringan yang bisa di-cache Cloudflare,
// jadi perayap mesin pencari tetap dapat membacanya walau server gratis sedang "tidur".
$crawlerFile = [
    EncryptCookies::class,
    AddQueuedCookiesToResponse::class,
    StartSession::class,
    ShareErrorsFromSession::class,
    PreventRequestForgery::class,
    HandleInertiaRequests::class,
];

Route::get('/robots.txt', function () {
    $lines = [
        'User-agent: *',
        'Allow: /',
        ...array_map(fn (string $path) => "Disallow: {$path}", ['/admin', '/laporan', '/tugas', '/notifikasi', '/pengaturan', '/dashboard', '/peta/data', '/auth/', '/user/', '/offline']),
        '',
        'Sitemap: '.url('/sitemap.xml'),
    ];

    return response(implode('
', $lines).'
', 200, ['Content-Type' => 'text/plain; charset=UTF-8', 'Cache-Control' => 'public, max-age=3600']);
})->withoutMiddleware($crawlerFile)->name('robots');

Route::get('/sitemap.xml', function () {
    $today = now()->toDateString();

    return response()->view('sitemap', ['urls' => [
        ['loc' => url('/'), 'lastmod' => $today, 'changefreq' => 'weekly', 'priority' => '1.0'],
        ['loc' => url('/peta'), 'lastmod' => $today, 'changefreq' => 'daily', 'priority' => '0.8'],
    ]], 200, ['Content-Type' => 'application/xml; charset=UTF-8', 'Cache-Control' => 'public, max-age=3600']);
})->withoutMiddleware($crawlerFile)->name('sitemap');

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
    // Tiap peran punya halaman utamanya sendiri
    Route::get('/dashboard', function () {
        $user = request()->user();

        return match (true) {
            $user->canOverview() => to_route('admin.dashboard'),
            $user->isPetugas() => to_route('tasks.index'),
            default => to_route('reports.index'),
        };
    })->name('dashboard');

    // Hubungkan / putuskan Google dari Pengaturan → Keamanan (wajib konfirmasi password)
    Route::get('/auth/google/connect', [GoogleController::class, 'connect'])->middleware('password.confirm')->name('google.connect');
    Route::delete('/auth/google', [GoogleController::class, 'disconnect'])->middleware('password.confirm')->name('google.disconnect');

    // Laporan serupa di sekitar titik, dukungan warga, dan konfirmasi hasil penanganan
    Route::get('/laporan/serupa', [ReportController::class, 'similar'])->middleware('throttle:60,1')->name('reports.similar');
    Route::get('/laporan/alamat', [ReportController::class, 'address'])->middleware('throttle:30,1')->name('reports.address');
    Route::post('/laporan/{report}/dukung', [ReportController::class, 'support'])->name('reports.support');
    Route::delete('/laporan/{report}/dukung', [ReportController::class, 'unsupport'])->name('reports.unsupport');
    Route::post('/laporan/{report}/konfirmasi', [ReportController::class, 'confirm'])->name('reports.confirm');

    // /laporan, /laporan/buat, /laporan/{report}, /laporan/{report}/ubah
    Route::resource('laporan', ReportController::class)
        ->parameters(['laporan' => 'report'])
        ->names('reports');

    // Petugas lapangan: tugas yang ditugaskan kepadanya
    Route::middleware('role:petugas')->prefix('tugas')->name('tasks.')->group(function () {
        Route::get('/', [TaskController::class, 'index'])->name('index');
        Route::get('/{report}', [TaskController::class, 'show'])->name('show');
        Route::post('/{report}', [TaskController::class, 'update'])->name('update');
    });

    Route::get('/notifikasi', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifikasi/{id}', [NotificationController::class, 'show'])->name('notifications.show');
    Route::post('/notifikasi/baca-semua', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');

    // Langganan push notification perangkat ini
    Route::post('/push', [PushSubscriptionController::class, 'store'])->name('push.store');
    Route::delete('/push', [PushSubscriptionController::class, 'destroy'])->name('push.destroy');

    Route::redirect('/pengaturan', '/pengaturan/profil');
    Route::get('/pengaturan/profil', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::delete('/pengaturan/profil', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::get('/pengaturan/keamanan', [SecurityController::class, 'edit'])
        ->middleware('password.confirm')
        ->name('security.edit');

    // Admin dan lurah: melihat papan, semua laporan, dan peta (lurah hanya membaca)
    Route::middleware('role:admin,lurah')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', AdminDashboardController::class)->name('dashboard');
        Route::get('/peta', AdminMapController::class)->name('map');
        Route::get('/laporan', [AdminReportController::class, 'index'])->name('reports.index');
        Route::get('/laporan/ekspor', [AdminReportController::class, 'export'])->name('reports.export');
        Route::get('/laporan/{report}', [AdminReportController::class, 'show'])->name('reports.show');
    });

    // Hanya admin: mengubah data, menugaskan, dan mengatur wilayah
    Route::middleware('admin')->prefix('admin')->name('admin.')->group(function () {
        Route::put('/laporan/{report}', [AdminReportController::class, 'update'])->name('reports.update');
        Route::put('/laporan/{report}/penugasan', [AdminReportController::class, 'assign'])->name('reports.assign');
        Route::post('/laporan/{report}/analisis-ulang', [AdminReportController::class, 'reanalyze'])->name('reports.reanalyze');

        Route::get('/wilayah', [AdminRegionController::class, 'edit'])->name('region.edit');
        Route::put('/wilayah', [AdminRegionController::class, 'update'])->name('region.update');
        Route::get('/wilayah/daftar', [AdminRegionController::class, 'options'])->middleware('throttle:60,1')->name('region.options');
        Route::get('/wilayah/titik', [AdminRegionController::class, 'locate'])->middleware('throttle:30,1')->name('region.locate');
        Route::post('/wilayah/fasilitas', [AdminRegionController::class, 'storeFacility'])->name('region.facilities.store');
        Route::post('/wilayah/fasilitas/sinkron', [AdminRegionController::class, 'syncFacilities'])->middleware('throttle:6,1')->name('region.facilities.sync');
        Route::delete('/wilayah/fasilitas/{facility}', [AdminRegionController::class, 'destroyFacility'])->name('region.facilities.destroy');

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
