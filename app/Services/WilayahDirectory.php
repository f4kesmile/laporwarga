<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Daftar wilayah administratif Indonesia (provinsi → kabupaten/kota → kecamatan → desa/kelurahan)
 * dan pencari titik pusatnya lewat OpenStreetMap (Nominatim). Dipakai di Pengaturan Wilayah supaya
 * admin cukup memilih wilayah, bukan mengetik nama dan koordinat satu per satu.
 */
class WilayahDirectory
{
    private const LEVELS = ['provinces', 'regencies', 'districts', 'villages'];

    /**
     * @return list<array{id: string, name: string}>
     */
    public function list(string $level, ?string $parent): array
    {
        abort_unless(in_array($level, self::LEVELS, true), 404);
        abort_if($level !== 'provinces' && ! preg_match('/^\d{2,10}$/', (string) $parent), 422, 'Pilih wilayah di atasnya dulu.');

        $path = $level === 'provinces' ? 'provinces' : "{$level}/{$parent}";

        // Daftar wilayah jarang berubah: simpan 30 hari. Kegagalan tidak disimpan.
        $items = Cache::get("wilayah.{$path}");

        if ($items === null) {
            $segment = match ($level) {
                'regencies' => "regencies/{$parent}",
                'districts' => "districts/{$parent}",
                'villages' => "villages/{$parent}",
                default => 'provinces',
            };

            $response = Http::timeout(15)->acceptJson()->get(config('services.wilayah.url')."/{$segment}.json");
            abort_if($response->failed(), 503, 'Daftar wilayah belum bisa dimuat. Coba lagi sebentar lagi.');

            $items = collect($response->json())
                ->map(fn (array $row) => ['id' => (string) $row['id'], 'name' => $this->title($row['name'])])
                ->values()
                ->all();

            Cache::put("wilayah.{$path}", $items, now()->addDays(30));
        }

        return $items;
    }

    /**
     * Cari titik tengah desa/kelurahan di OpenStreetMap; bila tidak ada, mundur ke kecamatan lalu kabupaten.
     *
     * @return array{latitude: float, longitude: float, level: string}|null
     */
    public function locate(string $village, string $district, string $regency, string $province): ?array
    {
        $plainRegency = trim(preg_replace('/^(kabupaten|kota)\s+/i', '', $regency));

        $attempts = [
            ['desa', "{$village}, {$plainRegency}"],
            ['desa', "{$village}, {$district}, {$plainRegency}"],
            ['kecamatan', "{$district}, {$plainRegency}"],
            ['kabupaten', "{$regency}, {$province}"],
        ];

        foreach ($attempts as [$level, $query]) {
            $key = 'wilayah.locate.'.md5(mb_strtolower($query.'|'.$province));
            $hit = Cache::get($key) ?? $this->search($query, $province);

            if ($hit) {
                Cache::put($key, $hit, now()->addDays(30));

                return $hit + ['level' => $level];
            }
        }

        return null;
    }

    /**
     * @return array{latitude: float, longitude: float}|null
     */
    private function search(string $query, string $province): ?array
    {
        try {
            $response = Http::timeout(10)
                ->withUserAgent('LaporWarga/1.0 (sistem pengaduan warga; pencarian wilayah)')
                ->acceptJson()
                ->get(config('services.nominatim.url').'/search', [
                    'format' => 'jsonv2',
                    'q' => $query,
                    'countrycodes' => 'id',
                    'limit' => 5,
                    'accept-language' => 'id',
                ]);
        } catch (Throwable) {
            return null;
        }

        if ($response->failed()) {
            return null;
        }

        // Pilih hasil yang benar-benar berada di provinsi yang dipilih (nama desa sering kembar)
        $match = collect($response->json())->first(fn (array $row) => stripos($row['display_name'] ?? '', $province) !== false);

        return $match ? ['latitude' => round((float) $match['lat'], 7), 'longitude' => round((float) $match['lon'], 7)] : null;
    }

    private function title(string $name): string
    {
        return mb_convert_case(mb_strtolower($name), MB_CASE_TITLE, 'UTF-8');
    }
}
