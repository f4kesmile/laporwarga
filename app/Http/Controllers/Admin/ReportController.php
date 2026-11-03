<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateReportRequest;
use App\Http\Resources\ReportResource;
use App\Jobs\ClassifyReport;
use App\Models\Category;
use App\Models\Report;
use App\Models\User;
use App\Notifications\ReportEvent;
use App\Notifications\ReportUpdated;
use App\Services\PriorityScorer;
use App\Services\ReportMaintenance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        defer(fn () => app(ReportMaintenance::class)->runIfDue());

        $filters = $this->filters($request);

        $perPage = (int) ($filters['per_page'] ?? 10);

        return Inertia::render('admin/reports/index', [
            // Daftar dimuat setelah halaman tampil (kerangka muncul lebih dulu), lalu dimuat ulang saat filter berubah
            'reports' => Inertia::defer(fn () => ReportResource::collection(
                Report::with(['user', 'category', 'assignee'])
                    ->filter($filters)
                    ->sortedBy($filters['sort'] ?? null, $filters['dir'] ?? 'desc')
                    ->paginate($perPage)
                    ->withQueryString(),
            )),
            'filters' => (object) $filters,
            'categories' => Category::orderBy('name')->get(['id', 'name']),
            'assignees' => $this->assignees(),
        ]);
    }

    public function show(Report $report): Response
    {
        $report->load(['user', 'category', 'assignee', 'responses.user', 'statusHistories.user'])->loadCount('supporters');

        return Inertia::render('admin/reports/show', [
            'report' => new ReportResource($report),
            'categories' => Category::orderBy('name')->get(['id', 'name']),
            'assignees' => $this->assignees(),
        ]);
    }

    public function update(UpdateReportRequest $request, Report $report): RedirectResponse
    {
        $data = $request->validated();

        $statusChanged = DB::transaction(function () use ($request, $report, $data) {
            $urgency = isset($data['urgency']) ? Urgency::from($data['urgency']) : $report->urgency;
            $urgencyChanged = $urgency !== $report->urgency;

            // Koreksi manual admin jika AI keliru; tingkat yang dikoreksi tidak ditimpa perhitungan ulang
            $report->forceFill([
                'category_id' => $data['category_id'] ?? $report->category_id,
                'urgency' => $urgency,
                'urgency_locked' => $urgencyChanged ? true : $report->urgency_locked,
            ])->save();

            if ($urgencyChanged || ($data['category_id'] ?? null) !== null) {
                app(PriorityScorer::class)->apply($report);
                $report->syncDueAt();
            }

            $changed = $report->transitionTo(ReportStatus::from($data['status']), $request->user());

            if (filled($data['message'] ?? null)) {
                $report->responses()->create([
                    'user_id' => $request->user()->id,
                    'message' => $data['message'],
                ]);
            }

            return $changed;
        });

        if ($statusChanged || filled($data['message'] ?? null)) {
            $report->user->notify(new ReportUpdated($report, $statusChanged, $data['message'] ?? null));
        }

        return back()->with('success', 'Perubahan tersimpan dan warga sudah diberi tahu.');
    }

    /** Tugaskan laporan ke petugas lapangan; jam SLA mulai berjalan. */
    public function assign(Request $request, Report $report): RedirectResponse
    {
        $this->authorize('manage', $report);

        if (! $report->isOpen()) {
            return back()->with('warning', 'Laporan ini sudah selesai atau ditolak, jadi tidak bisa ditugaskan lagi.');
        }

        $data = $request->validate([
            'assigned_to' => ['required', Rule::exists('users', 'id')->where('role', UserRole::Petugas->value)],
        ], [
            'assigned_to.required' => 'Pilih petugas yang akan menangani.',
            'assigned_to.exists' => 'Petugas tidak ditemukan.',
        ]);

        $petugas = User::findOrFail($data['assigned_to']);

        DB::transaction(fn () => $report->assignTo($petugas, $request->user()));

        $petugas->notify(ReportEvent::assigned($report->refresh()));
        $report->user->notify(new ReportUpdated($report, true, "Laporan Anda ditangani oleh {$petugas->name}."));

        return back()->with('success', "Laporan ditugaskan kepada {$petugas->name}.");
    }

    public function reanalyze(Report $report): RedirectResponse
    {
        $this->authorize('manage', $report);

        $report->forceFill(['ai_status' => AiStatus::Pending])->save();
        ClassifyReport::dispatch($report)->afterResponse();

        return back()->with('success', 'Analisis ulang dimulai. Hasil akan muncul dalam beberapa detik.');
    }

    /** Unduh laporan (sesuai filter aktif) sebagai CSV untuk rekap bulanan. */
    public function export(Request $request): StreamedResponse
    {
        $filters = $this->filters($request);

        return response()->streamDownload(function () use ($filters) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // BOM agar Excel membaca UTF-8
            fputcsv($out, ['ID', 'Tanggal', 'Judul', 'Pelapor', 'Lokasi', 'Latitude', 'Longitude', 'Kategori', 'Urgensi', 'Skor prioritas', 'Status', 'Petugas', 'Batas waktu', 'Ringkasan AI', 'Selesai pada']);

            Report::with(['user', 'category', 'assignee'])
                ->filter($filters)
                ->orderByPriority()
                ->latest()
                ->lazy()
                ->each(fn (Report $report) => fputcsv($out, [
                    $report->id,
                    $report->created_at->format('Y-m-d H:i'),
                    $report->title,
                    $report->user->name,
                    $report->location,
                    $report->latitude,
                    $report->longitude,
                    $report->category?->name ?? 'Belum dianalisis',
                    $report->urgency?->label() ?? '-',
                    $report->priority_score ?? '-',
                    $report->status->label(),
                    $report->assignee?->name ?? '-',
                    $report->due_at?->format('Y-m-d H:i'),
                    $report->ai_summary,
                    $report->resolved_at?->format('Y-m-d H:i'),
                ]));

            fclose($out);
        }, 'laporan-warga-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Petugas lapangan beserta beban tugas yang sedang berjalan.
     *
     * @return Collection<int, array{id: int, name: string, open: int}>
     */
    private function assignees(): Collection
    {
        return User::where('role', UserRole::Petugas)
            ->withCount(['assignedReports as open_count' => fn ($query) => $query->open()])
            ->orderBy('name')
            ->get()
            ->map(fn (User $user) => ['id' => $user->id, 'name' => $user->name, 'open' => $user->open_count]);
    }

    /**
     * @return array<string, mixed>
     */
    private function filters(Request $request): array
    {
        return $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'integer', 'exists:categories,id'],
            'status' => ['nullable', Rule::enum(ReportStatus::class)],
            'urgency' => ['nullable', Rule::enum(Urgency::class)],
            'ai_status' => ['nullable', Rule::enum(AiStatus::class)],
            'assignee' => ['nullable', 'integer', 'exists:users,id'],
            'overdue' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', Rule::in([10, 25, 50, 100])],
            'sort' => ['nullable', Rule::in(['tanggal', 'judul', 'status', 'urgensi'])],
            'dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);
    }
}
