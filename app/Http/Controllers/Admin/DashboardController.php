<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Http\Controllers\Controller;
use App\Http\Resources\ReportResource;
use App\Models\Category;
use App\Models\Report;
use App\Models\ReportStatusHistory;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Dashboard statistik laporan untuk admin kelurahan (F-08). */
class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $byStatus = Report::selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');

        $resolved = Report::whereNotNull('resolved_at')->get(['created_at', 'resolved_at']);
        $avgHours = $resolved->isEmpty()
            ? null
            : round($resolved->avg(fn (Report $report) => $report->created_at->diffInMinutes($report->resolved_at)) / 60, 1);

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'total' => (int) $byStatus->sum(),
                'by_status' => $byStatus,
                'ai_failed' => Report::where('ai_status', AiStatus::Failed)->count(),
                'urgent_open' => Report::where('urgency', Urgency::Tinggi)
                    ->whereIn('status', [ReportStatus::Menunggu, ReportStatus::Diproses])
                    ->count(),
                'avg_resolution_hours' => $avgHours,
                'this_week' => Report::where('created_at', '>=', now()->startOfWeek())->count(),
            ],
            'urgentQueue' => ReportResource::collection(
                Report::with(['user', 'category'])
                    ->whereIn('status', [ReportStatus::Menunggu, ReportStatus::Diproses])
                    ->orderByUrgency()
                    ->oldest()
                    ->limit(5)
                    ->get()
            ),
            'activity' => ReportStatusHistory::with(['report:id,title', 'user:id,name'])
                ->latest()
                ->orderByDesc('id')
                ->limit(6)
                ->get()
                ->map(fn (ReportStatusHistory $history) => [
                    'id' => $history->id,
                    'report_id' => $history->report_id,
                    'report_title' => $history->report?->title,
                    'from' => $history->from_status?->value,
                    'to' => $history->to_status->value,
                    'actor' => $history->user?->name,
                    'created_at' => $history->created_at->toIso8601String(),
                ]),
            // Grafik dimuat setelah halaman tampil (deferred props)
            'byCategory' => Inertia::defer(fn () => $this->byCategory(), 'charts'),
            'byUrgency' => Inertia::defer(fn () => $this->byUrgency(), 'charts'),
            'trend' => Inertia::defer(fn () => $this->trend(), 'charts'),
        ]);
    }

    /**
     * @return array<int, array{name: string, total: int}>
     */
    private function byCategory(): array
    {
        $rows = Category::withCount('reports')->orderByDesc('reports_count')->get()
            ->map(fn (Category $category) => ['name' => $category->name, 'total' => $category->reports_count]);

        $uncategorized = Report::whereNull('category_id')->count();

        if ($uncategorized > 0) {
            $rows->push(['name' => 'Belum dianalisis', 'total' => $uncategorized]);
        }

        return $rows->values()->all();
    }

    /**
     * @return array<int, array{urgency: string, total: int}>
     */
    private function byUrgency(): array
    {
        $counts = Report::selectRaw('urgency, COUNT(*) as total')->groupBy('urgency')->pluck('total', 'urgency');

        return collect(Urgency::cases())
            ->map(fn (Urgency $urgency) => ['urgency' => $urgency->value, 'total' => (int) ($counts[$urgency->value] ?? 0)])
            ->push(['urgency' => 'none', 'total' => (int) ($counts[''] ?? 0)])
            ->all();
    }

    /**
     * Jumlah laporan masuk & selesai per hari, 30 hari terakhir.
     *
     * @return array<int, array{date: string, masuk: int, selesai: int}>
     */
    private function trend(): array
    {
        $from = now()->subDays(29)->startOfDay();

        $created = Report::where('created_at', '>=', $from)
            ->select(DB::raw('DATE(created_at) as day'), DB::raw('COUNT(*) as total'))
            ->groupBy('day')
            ->pluck('total', 'day');

        $resolved = Report::where('resolved_at', '>=', $from)
            ->select(DB::raw('DATE(resolved_at) as day'), DB::raw('COUNT(*) as total'))
            ->groupBy('day')
            ->pluck('total', 'day');

        return collect(CarbonPeriod::create($from, now()->startOfDay()))
            ->map(fn ($date) => [
                'date' => $date->toDateString(),
                'masuk' => (int) ($created[$date->toDateString()] ?? 0),
                'selesai' => (int) ($resolved[$date->toDateString()] ?? 0),
            ])
            ->all();
    }
}
