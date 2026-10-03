# LaporWarga

**Sistem pengaduan warga berbasis AI.** Warga melapor dengan bahasa sehari-hari, AI memilah kategori dan urgensinya, lalu petugas kelurahan menindaklanjuti mulai dari yang paling mendesak.

![Laravel 13](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Inertia v3](https://img.shields.io/badge/Inertia-v3-9553E9)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-99_passing-2E7D32)

![Landing page LaporWarga](docs/images/landing.jpg)

## Latar belakang

Di banyak kelurahan, pengaduan warga masih disampaikan lewat grup WhatsApp atau lisan ke RT/RW. Laporan tidak tercatat, warga tidak tahu statusnya, dan petugas harus memilah semuanya secara manual.

LaporWarga memperlakukan setiap laporan seperti **karcis antrean bernomor** (misalnya `LW-0013`). Warga cukup menulis judul dan ceritanya. Google Gemini lalu menentukan kategori, tingkat urgensi, dan ringkasan. Petugas melihat laporan di papan panggilan yang diurutkan dari yang paling mendesak.

## Fitur

**Warga**
- Daftar dan masuk dengan email, Google, passkey (sidik jari/Face ID), serta verifikasi dua langkah (2FA); akun Google dihubungkan dari Pengaturan dan tidak pernah ditautkan otomatis karena emailnya sama
- Membuat laporan dengan foto; draf tersimpan otomatis di perangkat
- Memantau status, riwayat, posisi antrean, dan tanggapan petugas
- Notifikasi di aplikasi dan email bertema LaporWarga (verifikasi, reset password, status laporan) saat laporan ditanggapi
- Wajib verifikasi email sebelum membuat laporan, dengan batas 10 laporan per jam untuk mencegah spam
- Bisa dipasang di HP (PWA), mendukung mode terang dan gelap

**Petugas (admin)**
- Papan panggilan: antrean mendesak, statistik, dan grafik 30 hari
- Daftar semua laporan dengan filter, pencarian, dan ekspor CSV
- Tindak lanjut: ubah status, koreksi hasil AI, templat balasan, analisis ulang
- Kelola kategori dan akun pengguna

**AI**
- Klasifikasi kategori, urgensi, dan ringkasan dengan Gemini *structured output* (JSON schema)
- Berjalan setelah respons terkirim, jadi warga tidak menunggu
- Laporan tetap tersimpan jika AI gagal, dan bisa dianalisis ulang

<table>
  <tr>
    <td><img src="docs/images/warga-index-m.jpg" alt="Karcis saya" width="220"></td>
    <td><img src="docs/images/warga-create-m.jpg" alt="Buat laporan" width="220"></td>
    <td><img src="docs/images/warga-show-m.jpg" alt="Detail karcis" width="220"></td>
  </tr>
</table>

![Papan panggilan admin](docs/images/admin-dashboard.jpg)

## Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Backend | Laravel 13, PHP 8.3+, Eloquent ORM |
| Frontend | React 19, TypeScript, Inertia.js v3, Tailwind CSS v4, Vite |
| Autentikasi | Laravel Fortify (2FA, passkey, verifikasi email), Laravel Socialite (Google) |
| AI | Google Gemini API |
| Database | MySQL (lokal), PostgreSQL / Neon (production) |
| Lainnya | Recharts, Motion, vite-plugin-pwa, Ziggy |

## Memulai

### Prasyarat
- PHP 8.3+ dengan ekstensi `zip`, `pdo_mysql` (dan `pdo_pgsql` untuk Neon)
- Composer 2
- Node.js 20+
- MySQL 8 (misalnya lewat [Laragon](https://laragon.org))

### Instalasi

```bash
git clone <url-repo> laporwarga
cd laporwarga
composer install
npm install
cp .env.example .env
php artisan key:generate
```

Buat database `laporwarga` di MySQL, lalu isi `GEMINI_API_KEY` di `.env` (buat gratis di [Google AI Studio](https://aistudio.google.com/apikey)).

```bash
php artisan migrate --seed
php artisan storage:link
npm run build
php artisan serve
```

Buka `http://localhost:8000`. Untuk pengembangan, jalankan `npm run dev` bersama `php artisan serve` agar perubahan tampilan langsung terlihat.

### Akun demo

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@demo.test` | `password` |
| Warga | `warga@demo.test` | `password` |

Akun demo hanya untuk lingkungan lokal. Di production, buat admin dengan `php artisan app:create-admin`.

## Konfigurasi

| Variabel | Keterangan |
| --- | --- |
| `GEMINI_API_KEY` | Kunci Gemini. Tanpa ini laporan berstatus "Belum dianalisis". |
| `GEMINI_MODEL` | Model Gemini, bawaan `gemini-flash-latest`. |
| `AI_TIMEOUT` | Batas tunggu jawaban AI dalam detik, bawaan `15`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opsional, mengaktifkan login Google. |
| `MEDIA_DISK` | Penyimpanan foto: `public` (lokal) atau `s3` (Supabase Storage / Cloudflare R2). |
| `MAIL_MAILER` | Bawaan `log`: email hanya ditulis ke `storage/logs/laravel.log`. Lihat *Email saat development* dan, untuk production, [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) (Render gratis memblokir port SMTP 25/465/587). |

### Email saat development

Warga yang baru mendaftar diarahkan ke halaman **Cek email Anda**. Dengan `MAIL_MAILER=log`, email tidak masuk ke kotak masuk sungguhan, jadi halaman itu menampilkan tombol **Buka tautan verifikasi** yang hanya muncul di lingkungan lokal (`APP_ENV=local`). Di production tombol itu tidak pernah tampil.

Untuk mencoba email sungguhan, pakai kotak masuk uji seperti [Mailtrap](https://mailtrap.io) (gratis) dan isi `.env`:

```env
MAIL_MAILER=smtp
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=isi-dari-mailtrap
MAIL_PASSWORD=isi-dari-mailtrap
MAIL_FROM_ADDRESS=noreply@laporwarga.test
```

Setelah mengubah `.env`, jalankan `php artisan config:clear`. Untuk memastikan pengaturan email benar:

```bash
php artisan app:test-mail alamat-anda@gmail.com
```

### Template email

Semua email memakai satu tema (logo, kartu putih, tombol ungu, teks berbahasa Indonesia):

| Berkas | Isi |
| --- | --- |
| `resources/views/vendor/mail/html/themes/default.css` | Warna dan tipografi email |
| `resources/views/vendor/mail/html/header.blade.php`, `message.blade.php` | Kepala (logo) dan kaki halaman |
| `resources/views/vendor/notifications/email.blade.php` | Kerangka email verifikasi dan reset password |
| `resources/views/mail/report-updated.blade.php` | Email status laporan (kartu karcis + tanggapan petugas) |
| `resources/views/mail/test.blade.php` | Email uji dari `php artisan app:test-mail` |

Logo dimuat dari `APP_URL`, jadi pastikan `APP_URL` di production berisi alamat situs yang benar.

## Pengujian

```bash
php artisan test
```

99 tes fitur mencakup autentikasi, aturan password, verifikasi email, login Google, CRUD dan hak akses laporan, klasifikasi AI (dengan `Http::fake`), tindak lanjut admin, kelola kategori dan pengguna, serta ekspor CSV. Tes berjalan di SQLite (bawaan) dan juga lulus di PostgreSQL.

## Struktur proyek

```
app/
├── Enums/            Status, urgensi, status AI, peran
├── Http/Controllers/ Controller warga, Admin/, Auth/, Settings/
├── Http/Requests/    Validasi form
├── Jobs/             ClassifyReport: menjalankan AI di latar belakang
├── Models/           User, Report, Category, ReportResponse, ReportStatusHistory
├── Notifications/    Notifikasi ke warga dan admin
├── Policies/         ReportPolicy: aturan hak akses laporan
└── Services/         AiClassifier: integrasi Gemini
resources/js/
├── pages/            Halaman React (View)
├── components/       Komponen tampilan
└── layouts/          Kerangka halaman warga, admin, autentikasi
routes/web.php        Semua rute aplikasi
tests/Feature/        Tes otomatis
```

## Deploy

Panduan lengkap deploy ke **Vercel** dengan database **Neon** ada di [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Dokumentasi

- `Analisis Sistem - LaporWarga Sistem Pengaduan Warga Berbasis AI.docx`: analisis kebutuhan dan rancangan sistem
- `Panduan Teknis LaporWarga.docx`: tutorial, routing, dan penjelasan kode
- `Mockup UI LaporWarga.pdf`: rancangan antarmuka
- `DESIGN.md`: sistem desain "Karcis Antrean"

## Penulis

**Adhim Awalul Khakim**, proyek mata kuliah Pemrograman Framework, 2026.
