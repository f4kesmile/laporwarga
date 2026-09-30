<?php

namespace App\Http\Middleware;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Http\Controllers\Auth\GoogleController;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'appName' => config('app.name'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role->value,
                    'avatar' => $user->avatar,
                    'initials' => $user->initials,
                    'email_verified' => $user->hasVerifiedEmail(),
                    'google_linked' => $user->google_id !== null,
                ] : null,
            ],
            'notifications' => fn () => $user ? [
                'unread' => $user->unreadNotifications()->count(),
                'latest' => $user->notifications()->limit(6)->get()->map(fn (DatabaseNotification $notification) => [
                    'id' => $notification->id,
                    'data' => $notification->data,
                    'read' => $notification->read_at !== null,
                    'created_at' => $notification->created_at->toIso8601String(),
                ]),
            ] : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'warning' => fn () => $request->session()->get('warning'),
                'status' => fn () => $request->session()->get('status'), // pesan bawaan Fortify
            ],
            'features' => Inertia::once(fn () => [
                'google' => GoogleController::enabled(),
            ]),
            // Label enum dikirim sekali dan dipakai ulang di seluruh halaman
            'enums' => Inertia::once(fn () => [
                'statuses' => ReportStatus::options(),
                'urgencies' => Urgency::options(),
                'aiStatuses' => AiStatus::options(),
            ]),
        ];
    }
}
