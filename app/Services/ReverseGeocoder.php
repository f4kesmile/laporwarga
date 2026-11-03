<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Mencari nama jalan/tempat terdekat dari sebuah titik lewat Nominatim (OpenStreetMap),
 * supaya kolom "Patokan alamat" bisa terisi otomatis sesuai pin yang dipilih warga.
 * Hasil di-cache per titik (dibulatkan ±11 m) agar kebijakan pemakaian Nominatim terhormat.
 */
class ReverseGeocoder
{
    public function lookup(float $latitude, float $longitude): ?string
    {
        $lat = round($latitude, 4);
        $lng = round($longitude, 4);

        $key = "geocode.{$lat}.{$lng}";

        if ($cached = Cache::get($key)) {
            return $cached;
        }

        // Kegagalan atau titik tanpa nama tidak di-cache, supaya layanan yang pulih langsung terpakai
        $address = $this->fetch($lat, $lng);
        $address !== null && Cache::put($key, $address, now()->addDays(30));

        return $address;
    }

    private function fetch(float $lat, float $lng): ?string
    {
        try {
            $response = Http::timeout(8)
                ->withUserAgent('LaporWarga/1.0 (sistem pengaduan warga; pencarian alamat)')
                ->acceptJson()
                ->get(config('services.nominatim.url').'/reverse', [
                    'format' => 'jsonv2',
                    'lat' => $lat,
                    'lon' => $lng,
                    'zoom' => 18,
                    'addressdetails' => 1,
                    'accept-language' => 'id',
                ]);
        } catch (Throwable) {
            return null;
        }

        if ($response->failed() || $response->json('error')) {
            return null;
        }

        $address = $response->json('address') ?? [];
        $road = $address['road'] ?? $address['pedestrian'] ?? $address['footway'] ?? $address['path'] ?? null;
        $area = $address['neighbourhood'] ?? $address['suburb'] ?? $address['village'] ?? $address['quarter'] ?? null;
        $place = $response->json('name');

        // Nama tempat (mis. sekolah, warung) hanya dipakai bila berbeda dari nama jalan
        $parts = array_values(array_unique(array_filter([
            $place && $place !== $road && $place !== $area ? $place : null,
            $road,
            $road ? null : $area,
        ])));

        return $parts === [] ? null : mb_substr(implode(', ', $parts), 0, 150);
    }
}
