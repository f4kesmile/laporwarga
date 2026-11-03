<?php

/*
 * Nilai bawaan wilayah layanan. Dipakai saat aplikasi pertama kali dipasang dan oleh
 * `php artisan app:demo-data`. Setelah itu admin mengubahnya dari menu Admin → Wilayah.
 *
 * Cukup isi REGION_* di .env untuk memindahkan aplikasi ke kelurahan/desa lain:
 * nama, titik pusat peta (klik kanan di Google Maps → salin koordinat), dan batas waktu penanganan.
 */
return [
    'name' => env('REGION_NAME', 'Kelurahan Contoh'),
    'type' => env('REGION_TYPE', 'kelurahan'), // kelurahan | desa
    'district' => env('REGION_DISTRICT'),      // kecamatan
    'city' => env('REGION_CITY'),              // kota / kabupaten
    'province' => env('REGION_PROVINCE'),
    'latitude' => (float) env('REGION_LATITUDE', -6.2),
    'longitude' => (float) env('REGION_LONGITUDE', 106.8166667),
    'zoom' => (int) env('REGION_ZOOM', 15),

    // Batas waktu penanganan (jam) sejak laporan ditugaskan
    'sla' => [
        'tinggi' => (int) env('REGION_SLA_TINGGI', 24),
        'sedang' => (int) env('REGION_SLA_SEDANG', 72),
        'rendah' => (int) env('REGION_SLA_RENDAH', 168),
    ],

    // Jumlah laporan contoh yang dibuat `app:demo-data` (bisa diubah dengan --reports=)
    'demo_reports' => (int) env('DEMO_REPORTS', 48),
];
