<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Auth\GoogleController;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Features;

/**
 * Halaman keamanan: ganti password, autentikasi dua faktor (2FA), dan passkey.
 * Dilindungi middleware password.confirm sehingga aksi sensitif perlu konfirmasi password.
 */
class SecurityController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('settings/security', [
            'twoFactorEnabled' => $user->hasEnabledTwoFactorAuthentication(),
            'twoFactorPending' => $user->two_factor_secret !== null && $user->two_factor_confirmed_at === null,
            'google' => [
                'enabled' => GoogleController::enabled(),
                'linked' => $user->hasGoogleLinked(),
                'email' => $user->google_email,
                'canDisconnect' => $user->canUnlinkGoogle(),
            ],
            'passkeysEnabled' => Features::enabled(Features::passkeys()),
            'passkeys' => $user->passkeys()->latest()->get()->map(fn ($passkey) => [
                'id' => $passkey->id,
                'name' => $passkey->name,
                'created_at' => $passkey->created_at?->toIso8601String(),
                'last_used_at' => $passkey->last_used_at?->toIso8601String(),
            ]),
        ]);
    }
}
