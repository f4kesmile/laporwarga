# LaporWarga

**Sistem pengaduan warga berbasis AI untuk kelurahan dan desa.** Warga melapor dari HP lengkap dengan pin lokasi, AI memilah kategori dan skor prioritasnya, petugas lapangan ditugaskan dengan batas waktu, lalu warga sendiri yang memastikan masalahnya beres.

![Laravel 13](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Inertia v3](https://img.shields.io/badge/Inertia-v3-9553E9)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-177_passing-2E7D32)

![Landing page LaporWarga](docs/images/landing.jpg)

## Latar belakang

Di banyak kelurahan, pengaduan warga masih disampaikan lewat grup WhatsApp atau lisan ke RT/RW. Laporan tidak tercatat, warga tidak tahu statusnya, dan petugas harus memilah semuanya secara manual.

LaporWarga memperlakukan setiap laporan seperti **karcis antrean bernomor** (misalnya `LW-0013`). Warga cukup menulis judul dan ceritanya, lalu menandai lokasi di peta. Google Gemini menilai kategori, dampak, dan ringkasan; sistem menghitung **skor prioritas 0-100** yang bisa dijelaskan. Admin menugaskan petugas, petugas menunjukkan foto hasil kerjanya, dan laporan baru ditutup setelah warga mengonfirmasi.

## Fitur

**Warga**
- Daftar dan masuk dengan email, Google, passkey (sidik jari/Face ID), serta verifikasi dua langkah (2FA); akun Google dihubungkan dari Pengaturan dan tidak pernah ditautkan otomatis karena emailnya sama
- Membuat laporan dengan **pin lokasi** (GPS, ketuk peta, atau lokasi dari foto); foto otomatis dikecilkan; draf tersimpan otomatis di perangkat
- Melihat **laporan serupa di sekitar** dan menekan "Saya juga mengalami" alih-alih membuat laporan ganda
- Memantau status, petugas yang menangani, batas waktu, dan **foto sebelum/sesudah**; menjawab "sudah beres" atau "belum beres" (membuka laporan kembali)
- Notifikasi di aplikasi, email bertema LaporWarga, dan **push notification** ke HP
- Wajib verifikasi email sebelum melapor, dengan batas 10 laporan per jam untuk mencegah spam
- Bisa dipasang di HP (PWA), mendukung mode terang dan gelap AMOLED

**Publik**
- Beranda dengan angka layanan sungguhan dan foto lingkungan
- **Peta transparansi** per kawasan (±275 m) dan peringkat titik paling sering bermasalah, tanpa identitas pelapor

**Petugas lapangan**
- Daftar "Tugas saya" ramah HP dengan batas waktu, kontak pelapor, dan rute ke lokasi
- Mengirim kabar perkembangan atau menandai selesai dengan catatan dan foto bukti

**Lurah / pimpinan**
- Papan, peta, dan daftar laporan dalam mode baca; menerima eskalasi bila SLA terlewati

**Admin**
- Papan panggilan terurut skor prioritas, statistik, dan grafik 30 hari
- Penugasan petugas, SLA per urgensi (peringatan di 75%, eskalasi di 100%), koreksi hasil AI, templat balasan, analisis ulang
- Peta kerja (per laporan dan per kawasan), kelola kategori (dengan bobot prioritas), pengguna dengan empat peran, ekspor CSV
- **Pengaturan wilayah** dari dashboard: nama kelurahan/desa, titik pusat peta, SLA, dan fasilitas penting (OpenStreetMap + manual)

**AI dan skor prioritas**
- Gemini *structured output* menilai empat sub-nilai dampak (keselamatan, warga terdampak, kondisi memburuk, kelompok rentan) beserta alasannya
- Skor dihitung dengan rumus tetap: dampak (maks 60) + laporan serupa (15) + umur terhadap SLA (10) + fasilitas dan kategori (15); tingkat tinggi >= 50, sedang >= 22
- Rincian skor dan alasannya tampil di halaman admin, jadi keputusan bisa dijelaskan
- Berjalan setelah respons terkirim; laporan tetap tersimpan bila AI gagal dan bisa dianalisis ulang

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
| Frontend | React 19, TypeScript, Inertia.js v3, Tailwind CSS v4, Vite, HeroUI v3 (komponen aksesibel), Motion (Framer Motion), Magic UI, Phosphor Icons, Leaflet |
| Autentikasi | Laravel Fortify (2FA, passkey, verifikasi email), Laravel Socialite (Google) |
| AI | Google Gemini API |
| Database | MySQL (lokal), PostgreSQL / Neon (production) |
| Lainnya | Recharts, vite-plugin-pwa, Ziggy, Web Push |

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

### Data demo dan wilayah dari `.env`

Cukup isi `REGION_*` di `.env` (nama, kota, titik pusat peta, SLA), lalu buat data contoh di sekitar wilayah itu:

```bash
php artisan app:demo-data --fresh              # kosongkan database lalu isi data contoh
php artisan app:demo-data --fresh --reports=80  # jumlah laporan contoh sesuai selera
```

Perintah ini membuat akun demo (di bawah), petugas, lurah, fasilitas penting, dan laporan bertitik yang tersebar di sekitar `REGION_LATITUDE`/`REGION_LONGITUDE`. Untuk fasilitas nyata, jalankan `php artisan app:sync-facilities` atau tombol **Ambil dari OpenStreetMap** di Admin → Wilayah. Setelah aplikasi dipakai, wilayah diubah dari menu Admin → Wilayah.

### Akun demo

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@demo.test` | `password` |
| Lurah | `lurah@demo.test` | `password` |
| Petugas lapangan | `petugas@demo.test` | `password` |
| Warga | `warga@demo.test` | `password` |

Akun demo hanya untuk lingkungan lokal. Di production, buat admin dengan `php artisan app:create-admin`, lalu buka **Admin → Wilayah** untuk mengisi nama kelurahan/desa, titik pusat peta, dan batas waktu penanganan.

## Konfigurasi

| Variabel | Keterangan |
| --- | --- |
| `GEMINI_API_KEY` | Kunci Gemini. Tanpa ini laporan berstatus "Belum dianalisis". |
| `GEMINI_MODEL` | Model Gemini, bawaan `gemini-3.5-flash-lite`. |
| `AI_TIMEOUT` | Batas tunggu jawaban AI dalam detik, bawaan `15`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opsional, mengaktifkan login Google. |
| `MEDIA_DISK` | Penyimpanan foto: `public` (lokal) atau `s3` (Supabase Storage / Cloudflare R2). |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Opsional, mengaktifkan push notification. Buat dengan `php artisan webpush:vapid`. |
| `VITE_MAP_TILE_URL`, `VITE_MAP_ATTRIBUTION` | Opsional, penyedia ubin peta sendiri (bawaan: server OpenStreetMap standar untuk pemakaian ringan). Dibaca saat `npm run build`. |
| `OVERPASS_URL`, `OVERPASS_RADIUS` | Opsional, sumber data fasilitas OpenStreetMap dan radius (meter) dari titik pusat. |
| `MAIL_MAILER` | Bawaan `log`: email hanya ditulis ke `storage/logs/laravel.log`. Lihat *Email saat development* dan, untuk production, [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) (Render gratis memblokir port SMTP 25/465/587). |

### Pekerjaan berkala (skor dan SLA)

Umur laporan memengaruhi skor, dan SLA harus dipantau. Jalankan penjadwal Laravel (`* * * * * php artisan schedule:run`) atau panggil manual:

```bash
php artisan app:maintain-reports   # hitung ulang skor + peringatan/eskalasi SLA
php artisan app:sync-facilities    # ambil sekolah, puskesmas, pasar, tempat ibadah dari OpenStreetMap
```

Di hosting tanpa penjadwal (misalnya Render gratis), pekerjaan ini otomatis berjalan setiap 30 menit saat admin, lurah, atau petugas membuka papan.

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

177 tes fitur mencakup autentikasi, verifikasi email, login Google, CRUD dan hak akses laporan, klasifikasi AI dan skor prioritas (dengan `Http::fake`), penugasan petugas, SLA, konfirmasi warga, lokasi dan peta, pengaturan wilayah, sinkronisasi OpenStreetMap, push notification, kelola kategori dan pengguna, serta ekspor CSV. Tes berjalan di SQLite (bawaan).

## Struktur proyek

```
app/
├── Enums/            Status, urgensi, status AI, peran
├── Http/Controllers/ Controller warga, Admin/, Auth/, Settings/
├── Http/Requests/    Validasi form
├── Jobs/             ClassifyReport: menjalankan AI di latar belakang
├── Models/           User, Report, Region, Facility, Category, ReportResponse, ReportStatusHistory
├── Notifications/    ReportUpdated, ReportEvent (penugasan, SLA, selesai), NewReportSubmitted
├── Policies/         ReportPolicy: hak akses warga, petugas, lurah, admin
└── Services/         AiClassifier, PriorityScorer, SlaMonitor, ReportMaintenance, PublicStats, FacilitySync
resources/js/
├── pages/            Halaman React (View): beranda, peta, warga, tasks/, admin/
├── components/       Komponen tampilan, termasuk map/ (Leaflet)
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
- `DESIGN.md`: sistem desain "Karcis Antrean di Loket Kota"
- `PRODUCT.md`: pengguna, tujuan, dan prinsip produk
- `public/images/landing/CREDITS.md`: kredit foto ilustrasi (Unsplash)

## Penulis

**Adhim Awalul Khakim**, proyek mata kuliah Pemrograman Framework, 2026.
