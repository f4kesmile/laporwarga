<?php

namespace App\Http\Controllers;

use App\Services\PublicStats;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;

/** Peta transparansi: sebaran laporan per kotak ±275 m dan wilayah yang paling sering bermasalah. */
class PublicMapController extends Controller
{
    public function index(PublicStats $stats): Response
    {
        return Inertia::render('map', ['stats' => $stats->snapshot()]);
    }

    public function data(PublicStats $stats): JsonResponse
    {
        return response()->json($stats->snapshot());
    }
}
