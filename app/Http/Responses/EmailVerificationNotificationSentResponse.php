<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\EmailVerificationNotificationSentResponse as EmailVerificationNotificationSentResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

/** Hasil tombol "Kirim ulang email verifikasi": sukses, atau pemberitahuan jujur bila email gagal terkirim. */
class EmailVerificationNotificationSentResponse implements EmailVerificationNotificationSentResponseContract
{
    /**
     * @param  Request  $request
     */
    public function toResponse($request): Response
    {
        if ($request->wantsJson()) {
            return new JsonResponse('', 202);
        }

        if ($request->session()->has('mail_failed')) {
            return back()->with('warning', 'Email verifikasi belum bisa dikirim. Coba lagi beberapa saat lagi.');
        }

        return back()->with('status', Fortify::VERIFICATION_LINK_SENT);
    }
}
