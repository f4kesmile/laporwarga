<?php

namespace App\Services;

use App\Enums\FacilityType;
use App\Models\Facility;
use App\Models\Region;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Mengambil titik penting di sekitar pusat wilayah dari OpenStreetMap (Overpass API).
 * Titik yang ditambahkan manual oleh admin tidak pernah diubah atau dihapus oleh sinkronisasi.
 */
class FacilitySync
{
    /** Tag amenity OpenStreetMap -> jenis fasilitas. */
    private const AMENITY = [
        'school' => FacilityType::Sekolah,
        'kindergarten' => FacilityType::Sekolah,
        'college' => FacilityType::Sekolah,
        'university' => FacilityType::Sekolah,
        'hospital' => FacilityType::Kesehatan,
        'clinic' => FacilityType::Kesehatan,
        'doctors' => FacilityType::Kesehatan,
        'pharmacy' => FacilityType::Kesehatan,
        'marketplace' => FacilityType::Pasar,
        'place_of_worship' => FacilityType::Ibadah,
        'townhall' => FacilityType::Kantor,
        'police' => FacilityType::Kantor,
        'community_centre' => FacilityType::Kantor,
    ];

    /**
     * @return array{created: int, updated: int, removed: int}
     */
    public function sync(Region $region): array
    {
        $elements = $this->fetch($region);

        $seen = [];
        $created = 0;
        $updated = 0;

        foreach ($elements as $element) {
            $type = self::AMENITY[$element['tags']['amenity'] ?? ''] ?? null;
            $lat = $element['lat'] ?? $element['center']['lat'] ?? null;
            $lng = $element['lon'] ?? $element['center']['lon'] ?? null;

            if ($type === null || $lat === null || $lng === null) {
                continue;
            }

            $osmId = $element['type'].'/'.$element['id'];
            $seen[] = $osmId;

            $facility = Facility::updateOrCreate(
                ['region_id' => $region->id, 'osm_id' => $osmId],
                [
                    'name' => mb_substr($element['tags']['name'] ?? $element['tags']['name:id'] ?? $type->label(), 0, 150),
                    'type' => $type,
                    'latitude' => $lat,
                    'longitude' => $lng,
                    'source' => 'osm',
                ],
            );

            $facility->wasRecentlyCreated ? $created++ : $updated++;
        }

        // Titik OSM yang tidak ada di hasil terbaru dibersihkan (termasuk sisa dari titik pusat lama)
        $removed = Facility::where('region_id', $region->id)->where('source', 'osm')->whereNotIn('osm_id', $seen)->delete();

        return ['created' => $created, 'updated' => $updated, 'removed' => $removed];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function fetch(Region $region): array
    {
        $radius = config('services.overpass.radius');
        $amenities = implode('|', array_keys(self::AMENITY));

        $query = sprintf(
            '[out:json][timeout:25];nwr["amenity"~"^(%s)$"](around:%d,%F,%F);out center 600;',
            $amenities,
            $radius,
            $region->latitude,
            $region->longitude,
        );

        // Server Overpass publik kadang sibuk (502/504): coba server cadangan sebelum menyerah
        $servers = array_values(array_unique(array_filter([config('services.overpass.url'), ...config('services.overpass.fallbacks')])));
        $status = null;

        foreach ($servers as $url) {
            try {
                $response = Http::asForm()
                    ->timeout(40)
                    ->withUserAgent('LaporWarga/1.0 (sistem pengaduan warga; sinkronisasi fasilitas)')
                    ->post($url, ['data' => $query]);
            } catch (ConnectionException) {
                continue;
            }

            if ($response->successful()) {
                return $response->json('elements') ?? [];
            }

            $status = $response->status();
        }

        throw new RuntimeException('Layanan OpenStreetMap tidak merespons'.($status ? " (HTTP {$status})" : '').'. Coba lagi beberapa menit lagi.');
    }
}
