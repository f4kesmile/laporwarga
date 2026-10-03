<?php

namespace App\Http\Responses;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

/**
 * Setelah daftar, pengguna sudah masuk. Bila emailnya belum terverifikasi, arahkan ke halaman
 * "Cek email Anda" supaya jelas bahwa tautan verifikasi sudah dikirim.
 */
class RegisterResponse implements RegisterResponseContract
{
    /**
     * @param  Request  $request
     */
    public function toResponse($request): Response
    {
        if ($request->wantsJson()) {
            return new JsonResponse('', 201);
        }

        $user = $request->user();

        if ($user instanceof MustVerifyEmail && ! $user->hasVerifiedEmail()) {
            return redirect()->route('verification.notice')->with(
                $request->session()->has('mail_failed') ? 'warning' : 'success',
                $request->session()->has('mail_failed')
                    ? 'Akun berhasil dibuat, tetapi email verifikasi belum bisa dikirim. Tekan "Kirim ulang email verifikasi" beberapa saat lagi.'
                    : 'Akun berhasil dibuat. Tautan verifikasi sudah dikirim ke email Anda.',
            );
        }

        return redirect()->intended(Fortify::redirects('register'));
    }
}
