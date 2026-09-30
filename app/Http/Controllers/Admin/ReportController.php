<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateReportRequest;
use App\Http\Resources\ReportResource;
use App\Jobs\ClassifyReport;
use App\Models\Category;
use App\Models\Report;
use App\Notifications\ReportUpdated;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Pengelolaan semua laporan oleh admin kelurahan. */
class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $this->filters($request);

        $reports = Report::with(['user', 'category'])
            ->filter($filters)
            ->orderByUrgency()
            ->latest()
            ->paginate(10)
            ->withQueryString(); // filter tetap terbawa saat pindah halaman

        return Inertia::render('admin/reports/index', [
            'reports' => ReportResource::collection($reports),
            'filters' => (object) $filters,
            'categories' => Category::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function show(Report $report): Response
    {
        $report->load(['user', 'category', 'responses.user', 'statusHistories.user']);

        return Inertia::render('admin/reports/show', [
            'report' => new ReportResource($report),
            'categories' => Category::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function update(UpdateReportRequest $request, Report $report): RedirectResponse
    {
        $data = $request->validated();

        $statusChanged = DB::transaction(function () use ($request, $report, $data) {
            // Koreksi manual admin jika AI keliru
            $report->forceFill([
                'category_id' => $data['category_id'] ?? $report->category_id,
                'urgency' => $data['urgency'] ?? $report->urgency,
            ])->save();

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
            fputcsv($out, ['ID', 'Tanggal', 'Judul', 'Pelapor', 'Lokasi', 'Kategori', 'Urgensi', 'Status', 'Ringkasan AI', 'Selesai pada']);

            Report::with(['user', 'category'])
                ->filter($filters)
                ->orderByUrgency()
                ->latest()
                ->lazy()
                ->each(fn (Report $report) => fputcsv($out, [
                    $report->id,
                    $report->created_at->format('Y-m-d H:i'),
                    $report->title,
                    $report->user->name,
                    $report->location,
                    $report->category?->name ?? 'Belum dianalisis',
                    $report->urgency?->label() ?? '-',
                    $report->status->label(),
                    $report->ai_summary,
                    $report->resolved_at?->format('Y-m-d H:i'),
                ]));

            fclose($out);
        }, 'laporan-warga-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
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
        ]);
    }
}
