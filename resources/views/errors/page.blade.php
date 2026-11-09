@php
    // Cadangan statis (tanpa React): dipakai bila halaman galat aplikasi tidak bisa dimuat.
    $code = isset($exception) && method_exists($exception, 'getStatusCode') ? $exception->getStatusCode() : (int) ($status ?? 500);
    $copy = [
        401 => ['Masuk dulu, ya', 'Halaman ini hanya untuk akun yang sudah masuk. Silakan masuk lalu coba lagi.'],
        403 => ['Halaman ini tidak bisa dibuka', 'Akun Anda tidak punya izin untuk membuka halaman ini.'],
        404 => ['Halaman tidak ditemukan', 'Halaman yang Anda cari tidak ada, atau sudah dihapus. Periksa alamatnya, atau kembali ke beranda.'],
        405 => ['Cara membuka halaman ini salah', 'Halaman ini tidak bisa dibuka dengan cara tadi. Kembali ke beranda lalu buka dari menu.'],
        408 => ['Waktu habis', 'Permintaan terlalu lama diproses. Periksa koneksi internet Anda lalu coba lagi.'],
        413 => ['Berkas terlalu besar', 'Ukuran berkas melebihi batas. Kecilkan fotonya lalu unggah lagi.'],
        419 => ['Sesi berakhir', 'Halaman ini sudah terlalu lama terbuka. Muat ulang halaman lalu coba lagi.'],
        429 => ['Pelan-pelan dulu', 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.'],
        500 => ['Sedang ada gangguan', 'Terjadi kesalahan di server kami, bukan kesalahan Anda. Coba lagi beberapa saat lagi.'],
        502 => ['Server sedang sibuk', 'Server belum bisa menjawab. Coba lagi beberapa saat lagi.'],
        503 => ['Sedang diperbarui', 'Aplikasi sedang diperbarui. Silakan kembali beberapa saat lagi.'],
        504 => ['Server terlalu lama menjawab', 'Permintaan Anda belum selesai diproses. Coba lagi beberapa saat lagi.'],
    ];
    [$title, $body] = $copy[$code] ?? $copy[500];
    $name = config('app.name', 'Lapor Warga');
@endphp
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow">
    <meta name="color-scheme" content="light dark">
    <title>{{ $code }} · {{ $title }} - {{ $name }}</title>
    <style>
        :root { --bg: #fff; --ink: #0c0c0d; --mute: #5f5f66; --line: #e4e4e7; }
        @media (prefers-color-scheme: dark) { :root { --bg: #000; --ink: #fff; --mute: #a1a1aa; --line: #27272a; } }
        * { box-sizing: border-box; }
        html, body { margin: 0; min-height: 100%; background: var(--bg); color: var(--ink); font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; -webkit-font-smoothing: antialiased; }
        .page { min-height: 100dvh; display: flex; flex-direction: column; padding: 20px clamp(16px, 4vw, 40px); }
        header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--line); padding-bottom: 20px; font-size: 16px; font-weight: 600; letter-spacing: -0.02em; }
        header span { font: 12px ui-monospace, 'SFMono-Regular', Menlo, monospace; color: var(--mute); font-weight: 400; letter-spacing: 0; }
        header a { color: inherit; text-decoration: none; }
        main { flex: 1; display: flex; flex-direction: column; justify-content: center; max-width: 1400px; width: 100%; margin: 0 auto; padding: 48px 0; }
        .code { margin: 0; font-size: clamp(120px, 30vw, 420px); line-height: 0.85; font-weight: 300; letter-spacing: -0.06em; }
        .grid { display: grid; gap: 32px; border-top: 1px solid var(--line); margin-top: 40px; padding-top: 32px; }
        @media (min-width: 1024px) { .grid { grid-template-columns: 1fr 0.8fr; } }
        h1 { margin: 0; font-size: clamp(30px, 4.6vw, 64px); line-height: 1.02; font-weight: 400; letter-spacing: -0.04em; }
        p { margin: 0; max-width: 46ch; font-size: 18px; line-height: 1.6; color: var(--mute); }
        .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; margin-top: 32px; }
        .btn { display: inline-flex; height: 48px; align-items: center; padding: 0 28px; border-radius: 999px; background: var(--ink); color: var(--bg); font-size: 15px; font-weight: 500; text-decoration: none; }
        .link { color: var(--ink); font-size: 15px; text-decoration: underline; text-underline-offset: 6px; text-decoration-color: var(--line); background: none; border: 0; padding: 0; cursor: pointer; font-family: inherit; }
        .link:hover { text-decoration-color: var(--ink); }
    </style>
</head>
<body>
    <div class="page">
        <header>
            <a href="{{ url('/') }}">{{ $name }}</a>
            <span>Kode galat {{ $code }}</span>
        </header>
        <main id="konten">
            <p class="code" aria-hidden="true">{{ $code }}</p>
            <div class="grid">
                <h1>{{ $title }}</h1>
                <div>
                    <p>{{ $body }}</p>
                    <div class="actions">
                        <a class="btn" href="{{ url('/') }}">Ke beranda</a>
                        <button class="link" type="button" onclick="history.length > 1 ? history.back() : location.assign('/')">Kembali</button>
                    </div>
                </div>
            </div>
        </main>
    </div>
</body>
</html>
