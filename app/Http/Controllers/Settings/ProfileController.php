<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman profil. Penyimpanan profil & password ditangani Fortify
 * (PUT /user/profile-information dan PUT /user/password).
 */
class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => ! $request->user()->hasVerifiedEmail(),
            'reportCount' => $request->user()->reports()->count(),
        ]);
    }

    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ], [], ['password' => 'password']);

        $user = $request->user();

        Auth::logout();
        $user->reports->each->delete(); // hapus foto laporan dari storage
        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return to_route('home')->with('success', 'Akun Anda sudah dihapus.');
    }
}
