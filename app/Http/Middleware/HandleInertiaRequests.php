<?php

namespace App\Http\Middleware;

use App\Enums\AiStatus;
use App\Enums\FacilityType;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Enums\UserRole;
use App\Http\Controllers\Auth\GoogleController;
use App\Models\Region;
use App\Support\PasswordPolicy;
use App\Support\Push;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'appName' => config('app.name'),
            'region' => fn () => Region::current()->toPublicArray(),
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
                    'google_linked' => $user->hasGoogleLinked(),
                    'has_password' => ! $user->password_is_random,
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
                'status' => fn () => $request->session()->get('status'),
            ],
            'push' => Inertia::once(fn () => [
                'publicKey' => Push::enabled() ? config('webpush.vapid.public_key') : null,
            ]),
            'features' => Inertia::once(fn () => [
                'google' => GoogleController::enabled(),
            ]),
            'passwordPolicy' => Inertia::once(fn () => PasswordPolicy::toArray()),
            'enums' => Inertia::once(fn () => [
                'statuses' => ReportStatus::options(),
                'urgencies' => Urgency::options(),
                'aiStatuses' => AiStatus::options(),
                'roles' => UserRole::options(),
                'facilityTypes' => FacilityType::options(),
            ]),
        ];
    }
}
