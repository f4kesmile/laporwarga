<?php

namespace App\Support;

/** Perhitungan jarak sederhana di permukaan bumi. */
class Geo
{
    private const EARTH_RADIUS_M = 6371000;

    /** Jarak dua titik dalam meter (haversine). */
    public static function distance(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return 2 * self::EARTH_RADIUS_M * asin(min(1, sqrt($a)));
    }

    /**
     * Kotak pembatas di sekitar titik, untuk menyaring di SQL sebelum jarak dihitung presisi.
     *
     * @return array{minLat: float, maxLat: float, minLng: float, maxLng: float}
     */
    public static function box(float $lat, float $lng, float $meters): array
    {
        $dLat = rad2deg($meters / self::EARTH_RADIUS_M);
        $dLng = rad2deg($meters / (self::EARTH_RADIUS_M * max(0.01, cos(deg2rad($lat)))));

        return [
            'minLat' => $lat - $dLat,
            'maxLat' => $lat + $dLat,
            'minLng' => $lng - $dLng,
            'maxLng' => $lng + $dLng,
        ];
    }

    /** Titik dibulatkan ke ~110 m agar lokasi persis rumah warga tidak tampil di peta publik. */
    public static function blur(float $value, int $decimals = 3): float
    {
        return round($value, $decimals);
    }
}
