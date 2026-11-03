<?php

namespace App\Http\Controllers;

use App\Services\PublicStats;
use Inertia\Inertia;
use Inertia\Response;

/** Halaman depan publik dengan statistik agregat (tanpa data pribadi warga). */
class LandingController extends Controller
{
    public function __invoke(PublicStats $stats): Response
    {
        return Inertia::render('welcome', ['stats' => $stats->snapshot()]);
    }
}
