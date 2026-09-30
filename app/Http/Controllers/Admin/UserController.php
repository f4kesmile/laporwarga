<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UserRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** Kelola akun warga dan petugas dari panel admin. */
class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', Rule::enum(UserRole::class)],
        ]);

        $users = User::withCount('reports')
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")))
            ->when($filters['role'] ?? null, fn ($query, string $role) => $query->where('role', $role))
            ->latest()
            ->paginate(12)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role->value,
                'avatar' => $user->avatar,
                'initials' => $user->initials,
                'email_verified' => $user->hasVerifiedEmail(),
                'two_factor' => $user->two_factor_confirmed_at !== null,
                'google_linked' => $user->google_id !== null,
                'reports_count' => $user->reports_count,
                'created_at' => $user->created_at->toIso8601String(),
                'is_self' => $user->is($request->user()),
            ]);

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'filters' => (object) $filters,
            'counts' => [
                'all' => User::count(),
                'warga' => User::where('role', UserRole::Warga)->count(),
                'admin' => User::where('role', UserRole::Admin)->count(),
            ],
        ]);
    }

    public function store(UserRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $user = User::create(Arr::except($data, 'email_verified'));
        // Akun yang dibuat petugas dianggap sudah terverifikasi kecuali dicentang sebaliknya.
        $user->forceFill(['email_verified_at' => ($data['email_verified'] ?? true) ? now() : null])->save();

        return back()->with('success', "Akun {$user->name} dibuat.");
    }

    public function update(UserRequest $request, User $user): RedirectResponse
    {
        $data = $request->validated();

        if ($user->is($request->user())) {
            unset($data['role']); // admin tidak bisa menurunkan perannya sendiri
        }
        if (blank($data['password'] ?? null)) {
            unset($data['password']);
        }

        $user->fill(Arr::except($data, 'email_verified'));
        if (array_key_exists('email_verified', $data)) {
            $user->email_verified_at = $data['email_verified'] ? ($user->email_verified_at ?? now()) : null;
        }
        $user->save();

        return back()->with('success', 'Perubahan akun tersimpan.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($user->is($request->user())) {
            return back()->with('warning', 'Anda tidak bisa menghapus akun sendiri dari sini.');
        }

        $user->delete();

        return back()->with('success', "Akun {$user->name} dihapus.");
    }
}
