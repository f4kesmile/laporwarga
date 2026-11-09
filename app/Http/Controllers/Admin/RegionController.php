<?php

namespace App\Http\Controllers\Admin;

use App\Enums\FacilityType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RegionRequest;
use App\Models\Facility;
use App\Models\Region;
use App\Services\FacilitySync;
use App\Services\WilayahDirectory;
use App\Support\Geo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * Pengaturan wilayah layanan: nama, titik pusat peta, batas waktu SLA, dan daftar fasilitas penting.
 * Dikelola dari dashboard, jadi satu aplikasi yang sama bisa dipakai kelurahan atau desa mana pun.
 */
class RegionController extends Controller
{
    public function edit(): Response
    {
        $region = Region::current();

        return Inertia::render('admin/region', [
            'region' => [
                'id' => $region->id,
                'name' => $region->name,
                'type' => $region->type,
                'district' => $region->district,
                'city' => $region->city,
                'province' => $region->province,
                'latitude' => $region->latitude,
                'longitude' => $region->longitude,
                'zoom' => $region->zoom,
                'sla_tinggi_hours' => $region->sla_tinggi_hours,
                'sla_sedang_hours' => $region->sla_sedang_hours,
                'sla_rendah_hours' => $region->sla_rendah_hours,
            ],
            'facilities' => Facility::where('region_id', $region->id)
                ->orderBy('type')
                ->orderBy('name')
                ->get()
                ->map(fn (Facility $facility) => [
                    'id' => $facility->id,
                    'name' => $facility->name,
                    'type' => $facility->type->value,
                    'latitude' => $facility->latitude,
                    'longitude' => $facility->longitude,
                    'source' => $facility->source,
                ]),
            'facilityTypes' => FacilityType::options(),
        ]);
    }

    /** Daftar pilihan wilayah bertingkat (provinsi, kabupaten/kota, kecamatan, desa/kelurahan). */
    public function options(Request $request, WilayahDirectory $directory): JsonResponse
    {
        $data = $request->validate([
            'level' => ['required', Rule::in(['provinces', 'regencies', 'districts', 'villages'])],
            'parent' => ['nullable', 'string', 'max:10'],
        ]);

        return response()->json(['data' => $directory->list($data['level'], $data['parent'] ?? null)]);
    }

    /** Titik pusat desa/kelurahan terpilih dari OpenStreetMap. */
    public function locate(Request $request, WilayahDirectory $directory): JsonResponse
    {
        $data = $request->validate([
            'village' => ['required', 'string', 'max:100'],
            'district' => ['required', 'string', 'max:100'],
            'regency' => ['required', 'string', 'max:100'],
            'province' => ['required', 'string', 'max:100'],
        ]);

        return response()->json($directory->locate($data['village'], $data['district'], $data['regency'], $data['province']));
    }

    public function update(RegionRequest $request, FacilitySync $sync): RedirectResponse
    {
        $region = Region::current();
        $region->fill($request->validated());
        $moved = $region->isDirty(['latitude', 'longitude']);

        // Fasilitas dari OpenStreetMap melekat pada titik pusat lama; bila titik pindah, data itu tidak berlaku lagi
        if ($moved) {
            $far = Geo::distance((float) $region->getOriginal('latitude'), (float) $region->getOriginal('longitude'), (float) $region->latitude, (float) $region->longitude) > 15_000;

            // Pindah ke wilayah lain (>15 km): semua fasilitas lama tidak relevan; pindah dekat: hanya data OSM yang diganti
            Facility::where('region_id', $region->id)->when(! $far, fn ($query) => $query->where('source', 'osm'))->delete();
        }

        $region->save();

        Cache::forget("public.stats.{$region->id}");

        // Titik pusat baru: fasilitas penting di sekitarnya langsung diambil dari OpenStreetMap
        if ($moved) {
            try {
                $result = $sync->sync($region);

                return back()->with('success', "Pengaturan wilayah tersimpan. {$result['created']} fasilitas di sekitar wilayah diambil dari OpenStreetMap.");
            } catch (Throwable $e) {
                report($e);

                return back()->with('warning', 'Pengaturan tersimpan, tetapi fasilitas dari OpenStreetMap belum bisa diambil. Coba tombol "Ambil dari OpenStreetMap" nanti.');
            }
        }

        return back()->with('success', 'Pengaturan wilayah tersimpan.');
    }

    public function storeFacility(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:150'],
            'type' => ['required', Rule::enum(FacilityType::class)],
            'latitude' => ['required', 'numeric', 'between:-11,6.5'],
            'longitude' => ['required', 'numeric', 'between:94,141.5'],
        ], [
            'latitude.required' => 'Tandai titik fasilitas di peta.',
            'latitude.between' => 'Titik fasilitas harus berada di wilayah Indonesia.',
            'longitude.between' => 'Titik fasilitas harus berada di wilayah Indonesia.',
        ]);

        Facility::create($data + ['region_id' => Region::current()->id, 'source' => 'manual']);

        return back()->with('success', 'Fasilitas ditambahkan.');
    }

    public function destroyFacility(Facility $facility): RedirectResponse
    {
        abort_unless($facility->region_id === Region::current()->id, 404);

        $facility->delete();

        return back()->with('success', 'Fasilitas dihapus.');
    }

    /** Ambil sekolah, fasilitas kesehatan, pasar, dan tempat ibadah dari OpenStreetMap. */
    public function syncFacilities(FacilitySync $sync): RedirectResponse
    {
        try {
            $result = $sync->sync(Region::current());
        } catch (Throwable $e) {
            report($e);

            return back()->with('warning', 'Gagal mengambil data dari OpenStreetMap: '.$e->getMessage());
        }

        $total = $result['created'] + $result['updated'];

        return back()->with(
            $total > 0 ? 'success' : 'warning',
            $total > 0
                ? "{$result['created']} fasilitas baru dan {$result['updated']} diperbarui dari OpenStreetMap."
                : 'OpenStreetMap tidak menemukan fasilitas di sekitar titik pusat. Periksa titik pusat wilayah atau tambahkan manual.',
        );
    }
}
