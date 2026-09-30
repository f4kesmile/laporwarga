<?php

namespace App\Http\Controllers;

use App\Enums\ReportStatus;
use App\Models\Category;
use App\Models\Report;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

/** Halaman depan publik dengan statistik agregat (tanpa data pribadi warga). */
class LandingController extends Controller
{
    public function __invoke(): Response
    {
        $stats = Cache::remember('landing.stats', now()->addMinutes(5), function () {
            $total = Report::count();
            $resolved = Report::where('status', ReportStatus::Selesai)->count();

            return [
                'total' => $total,
                'resolved' => $resolved,
                'in_progress' => Report::where('status', ReportStatus::Diproses)->count(),
                'resolved_rate' => $total > 0 ? (int) round($resolved / $total * 100) : 0,
                // Simpan array biasa: cache Laravel 13 menolak unserialize objek (Collection)
                'categories' => Category::withCount('reports')->orderBy('id')->get()
                    ->map(fn (Category $category) => ['name' => $category->name, 'total' => $category->reports_count])
                    ->all(),
            ];
        });

        return Inertia::render('welcome', ['stats' => $stats]);
    }
}
