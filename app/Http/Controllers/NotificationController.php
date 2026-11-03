<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'show' => ['nullable', Rule::in(['unread'])],
            'per_page' => ['nullable', 'integer', Rule::in([10, 25, 50])],
            'dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);
        $user = $request->user();

        return Inertia::render('notifications/index', [
            // Daftar dimuat setelah halaman tampil; jumlah semua dan belum dibaca langsung ada
            'items' => Inertia::defer(function () use ($filters, $user) {
                $query = ($filters['show'] ?? null) === 'unread' ? $user->unreadNotifications() : $user->notifications();

                return $query
                    ->orderBy('created_at', $filters['dir'] ?? 'desc')
                    ->paginate((int) ($filters['per_page'] ?? 10))
                    ->withQueryString()
                    ->through(fn (DatabaseNotification $notification) => [
                        'id' => $notification->id,
                        'data' => $notification->data,
                        'read' => $notification->read_at !== null,
                        'created_at' => $notification->created_at->toIso8601String(),
                    ]);
            }),
            'filters' => (object) $filters,
            'counts' => ['all' => $user->notifications()->count(), 'unread' => $user->unreadNotifications()->count()],
        ]);
    }

    /** Tandai dibaca lalu buka laporan yang dimaksud. */
    public function show(Request $request, string $id): RedirectResponse
    {
        $notification = $request->user()->notifications()->findOrFail($id);
        $notification->markAsRead();

        return redirect($notification->data['url'] ?? route('dashboard'));
    }

    public function markAllRead(Request $request): RedirectResponse
    {
        $request->user()->unreadNotifications->markAsRead();

        return back()->with('success', 'Semua notifikasi ditandai sudah dibaca.');
    }
}
