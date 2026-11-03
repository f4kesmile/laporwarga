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

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', Rule::enum(UserRole::class)],
            'per_page' => ['nullable', 'integer', Rule::in([10, 25, 50, 100])],
            'sort' => ['nullable', Rule::in(['nama', 'peran', 'laporan', 'bergabung'])],
            'dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);
        $direction = ($filters['dir'] ?? 'desc') === 'asc' ? 'asc' : 'desc';

        return Inertia::render('admin/users/index', [
            // Daftar dimuat setelah halaman tampil (kerangka muncul dulu); hitungan peran langsung ada
            'users' => Inertia::defer(fn () => User::withCount('reports')
                        ->when($filters['search'] ?? null, fn ($query, string $search) => $query->where(fn ($q) => $q
                            ->whereLike('name', "%{$search}%")
                            ->orWhereLike('email', "%{$search}%")
                            ->orWhereLike('phone', "%{$search}%")))
                        ->when($filters['role'] ?? null, fn ($query, string $role) => $query->where('role', $role))
                        ->when(
                            $filters['sort'] ?? null,
                            fn ($query, string $sort) => match ($sort) {
                                'nama' => $query->orderBy('name', $direction),
                                'peran' => $query->orderBy('role', $direction)->orderBy('name'),
                                'laporan' => $query->orderBy('reports_count', $direction),
                                default => $query->orderBy('created_at', $direction),
                            },
                            fn ($query) => $query->latest(),
                        )
                        ->paginate((int) ($filters['per_page'] ?? 10))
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
                        ])),
            'filters' => (object) $filters,
            'counts' => [
                'all' => User::count(),
                'warga' => User::where('role', UserRole::Warga)->count(),
                'petugas' => User::where('role', UserRole::Petugas)->count(),
                'lurah' => User::where('role', UserRole::Lurah)->count(),
                'admin' => User::where('role', UserRole::Admin)->count(),
            ],
        ]);
    }

    public function store(UserRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $user = User::create(Arr::except($data, 'email_verified'));
        $user->forceFill(['email_verified_at' => ($data['email_verified'] ?? true) ? now() : null])->save();

        return back()->with('success', "Akun {$user->name} dibuat.");
    }

    public function update(UserRequest $request, User $user): RedirectResponse
    {
        $data = $request->validated();

        if ($user->is($request->user())) {
            unset($data['role']);
        }

        // Petugas yang masih memegang tugas terbuka tidak boleh diganti perannya sebelum tugasnya dialihkan
        if (isset($data['role']) && $user->isPetugas() && $data['role'] !== $user->role->value && $user->assignedReports()->open()->exists()) {
            return back()->with('warning', "{$user->name} masih memegang tugas yang belum selesai. Alihkan tugasnya ke petugas lain dulu.");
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

        if ($user->isPetugas() && $user->assignedReports()->open()->exists()) {
            return back()->with('warning', "{$user->name} masih memegang tugas yang belum selesai. Alihkan tugasnya ke petugas lain dulu.");
        }

        $user->delete();

        return back()->with('success', "Akun {$user->name} dihapus.");
    }
}
