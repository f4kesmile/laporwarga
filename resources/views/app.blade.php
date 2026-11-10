@php
    // Hanya landing dan peta publik yang boleh diindeks mesin pencari; akun, formulir, admin, dan halaman galat tidak.
    $indexable = request()->is('/') || request()->is('peta');
    // Halaman galat bisa dirender saat database bermasalah: jangan sampai membuat galat baru
    try {
        $region = \App\Models\Region::current();
    } catch (\Throwable) {
        $region = (object) ['name' => config('region.name', ''), 'district' => null, 'city' => null, 'province' => null];
    }
    $siteName = config('app.name', 'Lapor Warga');
    $place = collect([$region->district, $region->city, $region->province])->filter()->implode(', ');
    $description = "{$siteName} {$region->name}: laporkan jalan rusak, lampu mati, sampah, dan masalah lingkungan lain dari HP. Petugas turun ke lokasi dan warga memantau penanganannya sampai tuntas.";
    $canonical = url(request()->is('/') ? '/' : request()->path());
    $ogImage = asset('images/og-image.jpg');
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
    <meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">
    <meta name="color-scheme" content="light dark">

    {{-- Terapkan tema sebelum halaman digambar agar tidak berkedip --}}
    <script>
        (function () {
            try {
                var saved = localStorage.getItem('laporwarga:theme');
                var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
                document.documentElement.classList.toggle('dark', dark);
            } catch (e) {}
        })();
    </script>

    {{-- SEO: judul dan deskripsi bawaan; tiap halaman publik menimpanya lewat <Seo> (React) --}}
    <title inertia>{{ $siteName }}</title>
    <meta name="description" content="{{ $description }}" data-inertia="description">
    <meta name="robots" content="{{ $indexable ? 'index,follow,max-image-preview:large' : 'noindex,nofollow' }}">
    @if ($indexable)
        <link rel="canonical" href="{{ $canonical }}">
    @endif
    <meta name="author" content="{{ $siteName }}">
    <meta name="application-name" content="{{ $siteName }}">
    <meta name="apple-mobile-web-app-title" content="{{ $siteName }}">

    {{-- Open Graph dan Twitter: pratinjau saat tautan dibagikan --}}
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="{{ $siteName }}">
    <meta property="og:locale" content="id_ID">
    <meta property="og:url" content="{{ $canonical }}">
    <meta property="og:title" content="{{ $siteName }} {{ $region->name }}" data-inertia="og:title">
    <meta property="og:description" content="{{ $description }}" data-inertia="og:description">
    <meta property="og:image" content="{{ $ogImage }}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Desa di lembah gunung dengan tulisan: Ada yang rusak? Laporkan.">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $siteName }} {{ $region->name }}" data-inertia="twitter:title">
    <meta name="twitter:description" content="{{ $description }}" data-inertia="twitter:description">
    <meta name="twitter:image" content="{{ $ogImage }}">

    {{-- Data terstruktur (schema.org): layanan pemerintah untuk wilayah ini --}}
    @if (request()->is('/'))
        <script type="application/ld+json">
            {!! json_encode([
                '@context' => 'https://schema.org',
                '@graph' => [
                    [
                        '@type' => 'WebSite',
                        '@id' => url('/').'#website',
                        'url' => url('/'),
                        'name' => $siteName,
                        'inLanguage' => 'id-ID',
                    ],
                    [
                        '@type' => 'GovernmentService',
                        '@id' => url('/').'#layanan',
                        'name' => "Layanan pengaduan warga {$region->name}",
                        'serviceType' => 'Pengaduan masyarakat',
                        'url' => url('/'),
                        'description' => $description,
                        'areaServed' => array_filter([
                            '@type' => 'AdministrativeArea',
                            'name' => $region->name,
                            'containedInPlace' => $place !== '' ? ['@type' => 'AdministrativeArea', 'name' => $place] : null,
                        ]),
                        'availableChannel' => ['@type' => 'ServiceChannel', 'serviceUrl' => url('/'), 'availableLanguage' => 'id'],
                        'isAccessibleForFree' => true,
                    ],
                ],
            ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) !!}
        </script>
    @endif

    {{-- PWA --}}
    <link rel="manifest" href="/build/manifest.webmanifest">
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any">
    <link rel="icon" href="/icons/icon-192.png" type="image/png" sizes="192x192">
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="default">

    @routes
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx'])
    @inertiaHead
</head>
<body>
    @inertia
</body>
</html>
