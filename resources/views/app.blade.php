<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="description" content="LaporWarga — laporkan masalah di lingkunganmu. AI memilah kategori dan urgensi, petugas kelurahan menindaklanjuti.">
    <meta name="theme-color" content="#f4f3f8" media="(prefers-color-scheme: light)">
    <meta name="theme-color" content="#0f0d18" media="(prefers-color-scheme: dark)">
    <meta name="color-scheme" content="light dark">

    {{-- Terapkan tema sebelum halaman digambar agar tidak berkedip --}}
    <script>
        (function () {
            try {
                var saved = localStorage.getItem('laporwarga:theme') || 'system';
                var dark = saved === 'dark' || (saved === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                document.documentElement.classList.toggle('dark', dark);
            } catch (e) {}
        })();
    </script>

    {{-- PWA --}}
    <link rel="manifest" href="/build/manifest.webmanifest">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="default">

    <title inertia>{{ config('app.name', 'LaporWarga') }}</title>

    @routes
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx'])
    @inertiaHead
</head>
<body>
    @inertia
</body>
</html>
