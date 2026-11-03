<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Symfony\Component\HttpFoundation\Response;

/**
 * Setelah login, kembalikan pengguna ke halaman yang tadi ingin dibuka,
 * kecuali halaman itu area admin sementara pengguna bukan admin.
 */
class LoginResponse implements LoginResponseContract
{
    /**
     * @param  Request  $request
     */
    public function toResponse($request): Response
    {
        if ($request->wantsJson()) {
            return new JsonResponse(['two_factor' => false]);
        }

        $intended = (string) $request->session()->get('url.intended', '');
        $path = '/'.ltrim((string) parse_url($intended, PHP_URL_PATH), '/');
        $user = $request->user();

        // Tujuan semula hanya dipakai bila sesuai peran: area admin untuk admin/lurah, /tugas untuk petugas
        $blocked = (str_starts_with($path, '/admin') && ! $user->canOverview())
            || (str_starts_with($path, '/tugas') && ! $user->isPetugas());

        if ($blocked) {
            $request->session()->forget('url.intended');
        }

        return redirect()->intended(route('dashboard'));
    }
}
