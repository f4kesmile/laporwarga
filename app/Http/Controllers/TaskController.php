<?php

namespace App\Http\Controllers;

use App\Enums\ReportStatus;
use App\Http\Resources\ReportResource;
use App\Models\Report;
use App\Notifications\ReportEvent;
use App\Notifications\ReportUpdated;
use App\Services\ReportMaintenance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman kerja petugas lapangan: hanya laporan yang ditugaskan kepadanya.
 * Menyelesaikan tugas wajib disertai catatan dan foto bukti penanganan.
 */
class TaskController extends Controller
{
    public function index(Request $request): Response
    {
        defer(fn () => app(ReportMaintenance::class)->runIfDue());

        $user = $request->user();

        $filters = $request->validate([
            'per_page' => ['nullable', 'integer', Rule::in([10, 25, 50])],
            'sort' => ['nullable', Rule::in(['tanggal', 'judul'])],
            'dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $openQuery = fn () => $user->assignedReports()->open();

        $recent = $user->assignedReports()
            ->where('status', ReportStatus::Selesai)
            ->where('resolved_at', '>=', now()->subDays(14))
            ->with(['category', 'user'])
            ->latest('resolved_at')
            ->limit(10)
            ->get();

        return Inertia::render('tasks/index', [
            // Daftar tugas terbuka dimuat setelah halaman tampil; urutan bawaan: batas waktu terdekat dulu
            'open' => Inertia::defer(fn () => ReportResource::collection(
                $openQuery()
                    ->with(['category', 'user'])
                    ->when(
                        $filters['sort'] ?? null,
                        fn ($query, string $sort) => $query->sortedBy($sort, $filters['dir'] ?? 'desc'),
                        fn ($query) => $query->orderByRaw('due_at IS NULL')->orderBy('due_at'),
                    )
                    ->paginate((int) ($filters['per_page'] ?? 10))
                    ->withQueryString(),
            )),
            'filters' => (object) $filters,
            'recent' => ReportResource::collection($recent),
            'stats' => [
                'open' => $openQuery()->count(),
                'overdue' => $openQuery()->whereNotNull('due_at')->where('due_at', '<', now())->count(),
                'awaiting' => $recent->filter(fn (Report $report) => $report->awaitingConfirmation())->count(),
                'done_month' => $user->assignedReports()
                    ->where('status', ReportStatus::Selesai)
                    ->where('resolved_at', '>=', now()->startOfMonth())
                    ->count(),
            ],
        ]);
    }

    public function show(Request $request, Report $report): Response
    {
        $this->authorize('view', $report);

        $report->load(['user', 'category', 'assignee', 'responses.user', 'statusHistories.user'])->loadCount('supporters');

        return Inertia::render('tasks/show', [
            'report' => new ReportResource($report),
        ]);
    }

    public function update(Request $request, Report $report): RedirectResponse
    {
        $this->authorize('work', $report);

        $data = $request->validate([
            'action' => ['required', 'in:progress,selesai'],
            'note' => ['required', 'string', 'min:5', 'max:1000'],
            'photo' => ['exclude_unless:action,selesai', 'required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ], [
            'note.required' => 'Tulis catatan singkat tentang yang sudah dikerjakan.',
            'note.min' => 'Catatan terlalu singkat (minimal 5 karakter).',
            'photo.required' => 'Unggah foto sesudah penanganan sebagai bukti.',
            'photo.image' => 'Berkas harus berupa foto (JPG, PNG, atau WebP).',
            'photo.max' => 'Ukuran foto maksimal 4 MB.',
        ]);

        if ($data['action'] === 'progress') {
            $report->responses()->create(['user_id' => $request->user()->id, 'message' => $data['note']]);
            $report->user->notify(new ReportUpdated($report, false, $data['note']));

            return back()->with('success', 'Catatan terkirim ke pelapor.');
        }

        $path = $request->file('photo')->store('resolved', Report::photoDisk());

        $report->markHandled($data['note'], $path, $request->user());
        $report->user->notify(ReportEvent::handled($report->refresh()));

        return to_route('tasks.index')->with('success', 'Tugas selesai. Pelapor diminta mengonfirmasi hasilnya.');
    }
}
