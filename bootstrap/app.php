<?php

use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\RequireVerifiedEmail;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'admin' => EnsureUserIsAdmin::class,
            'role' => EnsureUserHasRole::class,
            'verified' => RequireVerifiedEmail::class,
        ]);

        // Di hosting seperti Vercel atau Render, request datang lewat proxy: baca skema HTTPS dari header proxy
        $middleware->trustProxies(at: '*');

        // Tamu diarahkan ke login, user yang sudah login diarahkan ke dashboard sesuai peran
        $middleware->redirectGuestsTo(fn () => route('login'));
        $middleware->redirectUsersTo(fn () => route('dashboard'));
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Halaman error bergaya aplikasi (React) alih-alih halaman bawaan Laravel
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request) {
            $status = $response->getStatusCode();

            if ($status === 419) {
                return back()->with('warning', 'Sesi Anda kedaluwarsa. Silakan coba lagi.');
            }

            $handled = [403, 404, 405, 408, 413, 429, 502, 503, 504];

            if (! app()->hasDebugModeEnabled()) {
                $handled[] = 500;
            }

            if (in_array($status, $handled, true)) {
                return Inertia::render('error', [
                    'status' => $status,
                    // Pesan bawaan Laravel berbahasa Inggris tidak ditampilkan ke pengguna
                    'message' => $status === 403 && ! in_array($exception->getMessage(), ['', 'This action is unauthorized.', 'Forbidden'], true)
                        ? $exception->getMessage()
                        : null,
                ])->toResponse($request)->setStatusCode($status);
            }

            return $response;
        });
    })->create();
