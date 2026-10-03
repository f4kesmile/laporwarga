<?php

namespace App\Http\Controllers;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Http\Requests\ReportRequest;
use App\Http\Resources\ReportResource;
use App\Jobs\ClassifyReport;
use App\Models\Report;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller implements HasMiddleware
{
    /**
     * @return array<int, Middleware>
     */
    public static function middleware(): array
    {
        return [
            new Middleware('verified', only: ['create', 'store']),
            new Middleware('throttle:reports', only: ['store']),
        ];
    }

    public function index(Request $request): Response|RedirectResponse
    {
        if ($request->user()->isAdmin()) {
            return to_route('admin.reports.index');
        }

        $filters = $request->validate([
            'status' => ['nullable', Rule::enum(ReportStatus::class)],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $reports = $request->user()->reports()
            ->with('category')
            ->filter($filters)
            ->latest()
            ->paginate(10)
            ->withQueryString();

        $counts = $request->user()->reports()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $latest = $request->user()->reports()->latest()->orderByDesc('id')->first();

        return Inertia::render('reports/index', [
            'reports' => ReportResource::collection($reports),
            'counts' => $counts,
            'filters' => (object) $filters,
            'queueAhead' => $latest?->status === ReportStatus::Menunggu ? $this->queueAhead($latest) : null,
        ]);
    }

    /**
     * Jumlah karcis "Menunggu" yang akan dipanggil lebih dulu daripada karcis ini
     * (urutan papan petugas: urgensi tertinggi, lalu yang paling lama menunggu).
     */
    private function queueAhead(Report $report): int
    {
        $rank = "CASE urgency WHEN 'tinggi' THEN 1 WHEN 'sedang' THEN 2 WHEN 'rendah' THEN 3 ELSE 4 END";
        $myRank = $report->urgency?->rank() ?? 4;

        return Report::where('status', ReportStatus::Menunggu)
            ->whereKeyNot($report->id)
            ->where(function ($query) use ($rank, $myRank, $report) {
                $query->whereRaw("{$rank} < ?", [$myRank])
                    ->orWhere(fn ($query) => $query->whereRaw("{$rank} = ?", [$myRank])->where('created_at', '<', $report->created_at));
            })
            ->count();
    }

    public function create(Request $request): Response|RedirectResponse
    {
        if ($request->user()->isAdmin()) {
            return to_route('admin.reports.index')->with('warning', 'Laporan dibuat oleh warga. Sebagai petugas, Anda menindaklanjutinya di sini.');
        }

        $this->authorize('create', Report::class);

        return Inertia::render('reports/create');
    }

    public function store(ReportRequest $request): RedirectResponse
    {
        $this->authorize('create', Report::class);

        $data = $request->safe()->only(['title', 'content', 'location']);

        if ($request->hasFile('photo')) {
            $data['photo'] = $request->file('photo')->store('reports', Report::photoDisk());
        }

        $report = $request->user()->reports()->create($data);

        ClassifyReport::dispatch($report, notifyAdmins: true)->afterResponse();

        return to_route('reports.show', $report)
            ->with('success', 'Laporan terkirim. AI sedang menganalisis kategorinya.');
    }

    public function show(Request $request, Report $report): Response|RedirectResponse
    {
        if ($request->user()->isAdmin()) {
            return to_route('admin.reports.show', $report);
        }

        $this->authorize('view', $report);

        $report->load(['category', 'responses.user', 'statusHistories.user']);

        return Inertia::render('reports/show', [
            'report' => new ReportResource($report),
        ]);
    }

    public function edit(Report $report): Response
    {
        $this->authorize('update', $report);

        return Inertia::render('reports/edit', [
            'report' => new ReportResource($report),
        ]);
    }

    public function update(ReportRequest $request, Report $report): RedirectResponse
    {
        $this->authorize('update', $report);

        $data = $request->safe()->only(['title', 'content', 'location']);

        if ($request->hasFile('photo') || $request->boolean('remove_photo')) {
            if ($report->photo) {
                Storage::disk(Report::photoDisk())->delete($report->photo);
            }
            $data['photo'] = $request->file('photo')?->store('reports', Report::photoDisk());
        }

        $report->update($data + ['ai_status' => AiStatus::Pending]);

        ClassifyReport::dispatch($report)->afterResponse();

        return to_route('reports.show', $report)->with('success', 'Laporan berhasil diperbarui.');
    }

    public function destroy(Report $report): RedirectResponse
    {
        $this->authorize('delete', $report);

        $report->delete();

        return to_route('reports.index')->with('success', 'Laporan berhasil dihapus.');
    }
}
