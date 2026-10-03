<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Mencegah akun dengan email palsu membanjiri laporan: pengguna harus memverifikasi email
 * lebih dulu. Menggantikan alias bawaan "verified" agar pengguna mendapat penjelasan.
 */
class RequireVerifiedEmail
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user instanceof MustVerifyEmail && ! $user->hasVerifiedEmail()) {
            if ($request->expectsJson()) {
                abort(403, 'Email Anda belum diverifikasi.');
            }

            return to_route('verification.notice')->with('warning', 'Verifikasi email Anda dulu sebelum membuat laporan.');
        }

        return $next($request);
    }
}
