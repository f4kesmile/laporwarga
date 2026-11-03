<?php

namespace App\Http\Controllers;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Http\Requests\ReportRequest;
use App\Http\Resources\ReportResource;
use App\Jobs\ClassifyReport;
use App\Models\Category;
use App\Models\Report;
use App\Models\User;
use App\Notifications\ReportEvent;
use App\Services\PriorityScorer;
use App\Services\ReverseGeocoder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Support\Facades\Notification;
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
            new Middleware('verified', only: ['create', 'store', 'support']),
            new Middleware('throttle:reports', only: ['store']),
            new Middleware('throttle:60,60', only: ['similar']),
            new Middleware('throttle:30,60', only: ['support']),
        ];
    }

    public function index(Request $request): Response|RedirectResponse
    {
        if ($request->user()->isStaff()) {
            return to_route($request->user()->staffHome());
        }

        $filters = $request->validate([
            'status' => ['nullable', Rule::enum(ReportStatus::class)],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', Rule::in([10, 25, 50])],
            'sort' => ['nullable', Rule::in(['tanggal', 'judul'])],
            'dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $user = $request->user();

        $counts = $request->user()->reports()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $latest = $request->user()->reports()->latest()->orderByDesc('id')->first();

        return Inertia::render('reports/index', [
            // Daftar dimuat setelah halaman tampil (kerangka muncul dulu); hitungan status langsung ada
            'reports' => Inertia::defer(fn () => ReportResource::collection(
                $user->reports()
                    ->with(['category', 'assignee'])
                    ->filter($filters)
                    ->when(
                        $filters['sort'] ?? null,
                        fn ($query, string $sort) => $query->sortedBy($sort, $filters['dir'] ?? 'desc'),
                        fn ($query) => $query->latest(),
                    )
                    ->paginate((int) ($filters['per_page'] ?? 10))
                    ->withQueryString(),
            )),
            'counts' => $counts,
            'filters' => (object) $filters,
            'queueAhead' => $latest?->status === ReportStatus::Menunggu ? $this->queueAhead($latest) : null,
            'awaitingConfirmation' => $request->user()->reports()
                ->where('status', ReportStatus::Selesai)
                ->whereNull('citizen_confirmation')
                ->whereNotNull('resolved_at')
                ->count(),
        ]);
    }

    /**
     * Jumlah karcis "Menunggu" yang akan dipanggil lebih dulu daripada karcis ini
     * (urutan papan petugas: skor prioritas tertinggi, lalu yang paling lama menunggu).
     */
    private function queueAhead(Report $report): int
    {
        $rank = "COALESCE(priority_score, CASE urgency WHEN 'tinggi' THEN 80 WHEN 'sedang' THEN 50 WHEN 'rendah' THEN 20 ELSE -1 END)";
        $myRank = $report->priority_score ?? match ($report->urgency?->value) {
            'tinggi' => 80,
            'sedang' => 50,
            'rendah' => 20,
            default => -1,
        };

        return Report::where('status', ReportStatus::Menunggu)
            ->whereKeyNot($report->id)
            ->where(function ($query) use ($rank, $myRank, $report) {
                $query->whereRaw("{$rank} > ?", [$myRank])
                    ->orWhere(fn ($query) => $query->whereRaw("{$rank} = ?", [$myRank])->where('created_at', '<', $report->created_at));
            })
            ->count();
    }

    public function create(Request $request): Response|RedirectResponse
    {
        if ($request->user()->isStaff()) {
            return to_route($request->user()->staffHome())->with('warning', 'Laporan dibuat oleh warga. Sebagai petugas, Anda menindaklanjutinya di sini.');
        }

        $this->authorize('create', Report::class);

        return Inertia::render('reports/create');
    }

    public function store(ReportRequest $request): RedirectResponse
    {
        $this->authorize('create', Report::class);

        $data = $request->safe()->only(['title', 'content', 'location', 'latitude', 'longitude', 'location_source']);

        if (! isset($data['latitude'])) {
            unset($data['latitude'], $data['longitude']);
            $data['location_source'] = filled($data['location'] ?? null) ? 'teks' : null;
        }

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
        if ($request->user()->isStaff()) {
            return $request->user()->isPetugas()
                ? to_route('tasks.show', $report)
                : to_route('admin.reports.show', $report);
        }

        $this->authorize('view', $report);

        $report->load(['category', 'assignee', 'responses.user', 'statusHistories.user'])->loadCount('supporters');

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

        $data = $request->safe()->only(['title', 'content', 'location', 'latitude', 'longitude', 'location_source']);

        if (! isset($data['latitude'])) {
            $data['latitude'] = null;
            $data['longitude'] = null;
            $data['location_source'] = filled($data['location'] ?? null) ? 'teks' : null;
        }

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

    /** Nama jalan/tempat di sekitar pin dari OpenStreetMap, untuk mengisi "Patokan alamat" otomatis. */
    public function address(Request $request, ReverseGeocoder $geocoder): JsonResponse
    {
        $coordinates = $request->validate([
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
        ]);

        return response()->json([
            'address' => $geocoder->lookup((float) $coordinates['latitude'], (float) $coordinates['longitude']),
        ]);
    }

    /**
     * Laporan terbuka milik warga lain di sekitar titik, supaya warga bisa mendukung laporan yang sama
     * alih-alih membuat laporan ganda.
     */
    public function similar(Request $request): JsonResponse
    {
        $coordinates = $request->validate([
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $user = $request->user();

        $reports = Report::nearby((float) $coordinates['latitude'], (float) $coordinates['longitude'], PriorityScorer::RADIUS_METERS)
            ->reject(fn (Report $report) => $report->user_id === $user->id)
            ->take(5);

        $supported = $reports->isEmpty()
            ? []
            : $user->supportedReports()->whereIn('reports.id', $reports->modelKeys())->pluck('reports.id')->all();

        $categories = Category::whereIn('id', $reports->pluck('category_id')->filter())->pluck('name', 'id');

        // Judul dan isi laporan warga lain sengaja tidak dikirim (bisa memuat data pribadi); cukup kategori, jarak, dan umur
        return response()->json([
            'data' => $reports->map(fn (Report $report) => [
                'id' => $report->id,
                'category' => $categories[$report->category_id] ?? null,
                'status' => $report->status->value,
                'distance' => (int) round($report->distance),
                'supports_count' => $report->supporters_count,
                'created_at' => $report->created_at->toIso8601String(),
                'supported' => in_array($report->id, $supported, true),
            ])->values(),
        ]);
    }

    public function support(Request $request, Report $report): RedirectResponse
    {
        $this->authorize('support', $report);

        $request->user()->supportedReports()->syncWithoutDetaching([$report->id]);

        app(PriorityScorer::class)->apply($report->refresh());

        return back()->with('success', 'Terima kasih. Dukungan Anda menaikkan prioritas laporan ini.');
    }

    public function unsupport(Request $request, Report $report): RedirectResponse
    {
        $request->user()->supportedReports()->detach($report->id);

        if ($report->isOpen()) {
            app(PriorityScorer::class)->apply($report->refresh());
        }

        return back()->with('success', 'Dukungan dibatalkan.');
    }

    /** Warga menjawab apakah masalah yang dilaporkan benar-benar sudah beres. */
    public function confirm(Request $request, Report $report): RedirectResponse
    {
        $this->authorize('confirm', $report);

        $data = $request->validate([
            'resolved' => ['required', 'boolean'],
            'comment' => ['nullable', 'string', 'max:500'],
        ]);

        $report->confirmByCitizen((bool) $data['resolved'], $request->user(), $data['comment'] ?? null);

        if (! $data['resolved']) {
            $recipients = User::whereIn('role', [UserRole::Admin])->get();

            if ($report->assigned_to && ($assignee = User::find($report->assigned_to))) {
                $recipients->push($assignee);
            }

            Notification::send($recipients, ReportEvent::reopened($report));

            return back()->with('warning', 'Terima kasih. Laporan dibuka kembali dan petugas diberi tahu.');
        }

        return back()->with('success', 'Terima kasih sudah mengonfirmasi. Laporan ditutup.');
    }
}
