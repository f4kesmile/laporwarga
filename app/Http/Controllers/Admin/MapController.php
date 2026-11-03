<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ReportStatus;
use App\Http\Controllers\Controller;
use App\Models\Facility;
use App\Models\Region;
use App\Models\Report;
use App\Services\PublicStats;
use Inertia\Inertia;
use Inertia\Response;

/** Peta kerja untuk admin dan lurah: setiap laporan sebagai titik, ditambah fasilitas penting dan titik rawan. */
class MapController extends Controller
{
    public function __invoke(PublicStats $stats): Response
    {
        $region = Region::current();

        $reports = Report::query()
            ->with('category:id,name')
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->where(fn ($query) => $query
                ->whereIn('status', [ReportStatus::Menunggu, ReportStatus::Diproses])
                ->orWhere('resolved_at', '>=', now()->subDays(30)))
            ->orderByPriority()
            ->limit(500)
            ->get()
            ->map(fn (Report $report) => [
                'id' => $report->id,
                'ticket' => $report->ticketNumber(),
                'title' => $report->title,
                'lat' => $report->latitude,
                'lng' => $report->longitude,
                'status' => $report->status->value,
                'urgency' => $report->urgency?->value,
                'score' => $report->priority_score,
                'category' => $report->category?->name,
                'overdue' => $report->isOverdue(),
                'url' => route('admin.reports.show', $report, absolute: false),
            ]);

        return Inertia::render('admin/map', [
            'reports' => $reports,
            'facilities' => Facility::where('region_id', $region->id)->get(['id', 'name', 'type', 'latitude', 'longitude'])
                ->map(fn (Facility $facility) => [
                    'id' => $facility->id,
                    'name' => $facility->name,
                    'type' => $facility->type->value,
                    'lat' => $facility->latitude,
                    'lng' => $facility->longitude,
                ]),
            'stats' => $stats->snapshot(),
        ]);
    }
}
