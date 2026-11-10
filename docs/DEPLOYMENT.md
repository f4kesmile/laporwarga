# Panduan Deploy: Vercel + Neon

Dokumen ini menjelaskan cara menjalankan LaporWarga di internet memakai layanan berpaket gratis:

| Komponen | Layanan | Keterangan |
| --- | --- | --- |
| Aplikasi (PHP + aset) | [Vercel](https://vercel.com) (Hobby) | Laravel berjalan sebagai fungsi serverless lewat runtime komunitas `vercel-php` |
| Database | [Neon](https://neon.com) (Free) | PostgreSQL serverless |
| Foto laporan | [Supabase Storage](https://supabase.com) atau [Cloudflare R2](https://developers.cloudflare.com/r2/) | Penyimpanan berkas kompatibel S3 |
| AI | [Google AI Studio](https://aistudio.google.com/apikey) | Kunci Gemini API |

```
Browser ──► Vercel ──► aset statis (public/build, ikon, service worker)
               └─────► api/index.php (Laravel) ──► Neon (PostgreSQL)
                                              ├─► Supabase Storage / R2 (foto)
                                              └─► Gemini API (klasifikasi)
```

## Sebelum mulai: batasan hosting serverless

- **Tidak ada penyimpanan permanen.** Berkas yang ditulis ke server hilang setelah request selesai. Karena itu foto laporan disimpan di layanan S3 (`MEDIA_DISK=s3`), serta sesi dan cache disimpan di database.
- **Tidak ada queue worker.** Klasifikasi AI dijalankan di akhir request yang sama (`afterResponse`). Batas waktu fungsi diatur 60 detik di `vercel.json`; AI dibatasi 15 detik (`AI_TIMEOUT`).
- **Paket Hobby Vercel** hanya untuk penggunaan pribadi/non-komersial. Cocok untuk proyek kuliah dan demo.
- **Neon Free** menidurkan database saat tidak dipakai. Request pertama setelah lama tidak diakses bisa terasa sedikit lebih lambat.

## 1. Siapkan database Neon

1. Daftar di [neon.com](https://neon.com), lalu buat project baru. Pilih region **AWS Asia Pacific (Singapore)** agar dekat dengan Indonesia.
2. Buka **Connect**. Neon menampilkan dua alamat host:
   - **Pooled** (ada `-pooler` di nama host). Dipakai aplikasi.
   - **Direct** (tanpa `-pooler`; matikan opsi *Connection pooling* untuk melihatnya). Dipakai migration.
3. Catat host, nama database (bawaan `neondb`), username, dan password.

Laravel 13 mendukung pola ini secara bawaan: aplikasi memakai koneksi pooled, sedangkan migration otomatis memakai koneksi direct (`DB_POOLED` + `DB_DIRECT_HOST` di `config/database.php`).

### Isi database dari komputer lokal

Buat file `.env.production` di folder proyek (sudah diabaikan Git). Salin `.env`, lalu ubah bagian berikut:

```env
APP_ENV=production
APP_DEBUG=false

DB_CONNECTION=pgsql
DB_HOST=ep-xxxx-pooler.ap-southeast-1.aws.neon.tech
DB_PORT=5432
DB_DATABASE=neondb
DB_USERNAME=neondb_owner
DB_PASSWORD=isi-password-neon
DB_SSLMODE=require
DB_POOLED=true
DB_DIRECT_HOST=ep-xxxx.ap-southeast-1.aws.neon.tech
```

Aktifkan ekstensi PostgreSQL di PHP lokal. Di Laragon: **Menu → PHP → Extensions →** centang `pdo_pgsql` dan `pgsql`. Setelah itu jalankan:

```bash
php artisan migrate --env=production --force
php artisan db:seed --class=CategorySeeder --env=production --force
php artisan app:create-admin --env=production
```

Perintah pertama membuat tabel, perintah kedua mengisi 6 kategori, dan perintah ketiga membuat akun admin dengan password pilihan Anda. Di production, password wajib minimal 8 karakter, berisi huruf besar-kecil dan angka, serta tidak termasuk daftar password yang pernah bocor.

> Jangan jalankan `php artisan db:seed` tanpa `--class` di production. Seeder lengkap membuat akun demo berpassword `password`.

## 2. Siapkan penyimpanan foto

Pilih salah satu.

### Opsi A: Supabase Storage (tanpa kartu kredit)

1. Buat project di [supabase.com](https://supabase.com), pilih region Singapore.
2. **Storage → New bucket**: nama `laporwarga`, aktifkan **Public bucket**.
3. **Project Settings → Storage → S3 Connection**: salin *Endpoint* dan *Region*, lalu buat **access key** baru.
4. Nilai environment:

```env
MEDIA_DISK=s3
AWS_ACCESS_KEY_ID=access-key-id
AWS_SECRET_ACCESS_KEY=secret-access-key
AWS_DEFAULT_REGION=ap-southeast-1
AWS_BUCKET=laporwarga
AWS_ENDPOINT=https://<project-ref>.supabase.co/storage/v1/s3
AWS_USE_PATH_STYLE_ENDPOINT=true
AWS_URL=https://<project-ref>.supabase.co/storage/v1/object/public/laporwarga
```

### Opsi B: Cloudflare R2

1. Di dasbor Cloudflare buka **R2** (perlu verifikasi metode pembayaran; kuota gratis 10 GB), lalu buat bucket `laporwarga`.
2. **Settings → Public access**: aktifkan *R2.dev subdomain* atau hubungkan domain sendiri.
3. **Manage R2 API Tokens**: buat token dengan izin *Object Read & Write*.
4. Nilai environment:

```env
MEDIA_DISK=s3
AWS_ACCESS_KEY_ID=access-key-id
AWS_SECRET_ACCESS_KEY=secret-access-key
AWS_DEFAULT_REGION=auto
AWS_BUCKET=laporwarga
AWS_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
AWS_USE_PATH_STYLE_ENDPOINT=true
AWS_URL=https://pub-xxxx.r2.dev
```

## 3. Unggah kode ke GitHub

Pastikan berkas berikut ikut ter-commit karena dipakai Vercel:

| Berkas | Fungsi |
| --- | --- |
| `vercel.json` | Runtime PHP, perintah build, pengalihan semua URL ke Laravel, dan path cache ke `/tmp` |
| `api/index.php` | Titik masuk fungsi: meneruskan request ke `public/index.php` |
| `.vercelignore` | Mengecualikan `vendor`, `node_modules`, `.env`, dan hasil build lokal |

## 4. Buat project di Vercel

1. Masuk ke [vercel.com](https://vercel.com) dengan akun GitHub, lalu **Add New → Project** dan pilih repo LaporWarga.
2. **Framework Preset**: *Other*. Perintah build dan folder output sudah diatur oleh `vercel.json`.
3. Buka **Environment Variables** dan isi variabel berikut. Variabel path cache, log, sesi, dan `MEDIA_DISK` sudah ada di `vercel.json`, jadi tidak perlu diisi lagi.

| Variabel | Contoh / cara mendapatkan |
| --- | --- |
| `APP_NAME` | `LaporWarga` |
| `APP_KEY` | Hasil `php artisan key:generate --show` di komputer lokal |
| `APP_URL` | `https://laporwarga.vercel.app` (sesuaikan dengan domain Vercel) |
| `APP_LOCALE` | `id` |
| `DB_CONNECTION` … `DB_DIRECT_HOST` | Sama dengan `.env.production` pada langkah 1 |
| `AWS_*` | Sesuai langkah 2 |
| `GEMINI_API_KEY` | Kunci dari Google AI Studio |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opsional, lihat langkah 6 |
| `GOOGLE_REDIRECT_URI` | `https://laporwarga.vercel.app/auth/google/callback` |
| `MAIL_*` | Wajib agar verifikasi email berjalan, lihat langkah 7 |

4. Klik **Deploy**. Vercel memasang paket npm, menjalankan `npm run build`, lalu memasang paket Composer untuk fungsi PHP.

## 5. Periksa hasil deploy

- [ ] Landing page terbuka dan statistik tampil (koneksi Neon berhasil).
- [ ] Masuk dengan akun admin yang dibuat di langkah 1.
- [ ] Buat akun warga baru, kirim laporan dengan foto. Foto tampil (penyimpanan S3 berhasil).
- [ ] Beberapa detik kemudian kategori dan urgensi terisi (Gemini berhasil).
- [ ] Admin mengubah status laporan, lalu warga melihat notifikasinya.

## 6. Login Google (opsional)

Di [Google Cloud Console](https://console.cloud.google.com/apis/credentials), buka OAuth Client, lalu tambahkan alamat situs Anda (contoh Vercel: `https://laporwarga.vercel.app`, contoh Render: `https://laporwarga.onrender.com`):

- **Authorized JavaScript origins**: `https://alamat-situs-anda`
- **Authorized redirect URIs**: `https://alamat-situs-anda/auth/google/callback`

Isi variabel berikut di hosting, lalu deploy ulang:

```env
GOOGLE_CLIENT_ID=isi-dari-google
GOOGLE_CLIENT_SECRET=isi-dari-google
GOOGLE_REDIRECT_URI=https://alamat-situs-anda/auth/google/callback
```

Tombol "Masuk/Daftar dengan Google" hanya muncul bila `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` terisi.

Cara kerjanya:

| Situasi saat memilih "Masuk dengan Google" | Hasil |
| --- | --- |
| Akun Google ini sudah tertaut ke akun LaporWarga | Langsung masuk |
| Email belum pernah terdaftar | Akun warga baru, email langsung terverifikasi (Google yang memastikan), bisa langsung membuat laporan |
| Email sama dengan akun lama yang **sudah terverifikasi** | **Ditolak.** Tidak ditautkan otomatis. Pemilik masuk dengan email dan password, lalu menghubungkan Google di **Pengaturan → Keamanan** |
| Email sama dengan akun lama yang **belum terverifikasi** | Akun diserahkan ke pemilik email (terbukti lewat Google). Password, sesi, 2FA, dan passkey lama dicabut |
| Email Google belum diverifikasi oleh Google | Ditolak |

Pengaman lainnya:

- Menghubungkan dan memutuskan Google memerlukan **konfirmasi password** terlebih dulu.
- Alur OAuth memakai parameter `state` (mode stateful Socialite) yang mencegah penyerang menautkan akun korban ke akun Google miliknya. **Jangan diubah ke `stateless()`.**
- Satu akun Google hanya bisa tertaut ke satu akun LaporWarga.
- Akun yang dibuat lewat Google tidak punya password sendiri. Mereka bisa membuatnya di **Pengaturan → Profil**; selama belum, Google tidak bisa diputuskan (supaya tidak terkunci).
- Verifikasi dua langkah (2FA) aplikasi tidak diminta saat masuk lewat Google, karena Google punya perlindungan sendiri.

## 7. Email dan verifikasi akun

Warga wajib memverifikasi email sebelum bisa membuat laporan, jadi pengiriman email harus berfungsi di production. Tanpa pengaturan, email hanya ditulis ke log dan tidak pernah sampai ke warga.

> **Jika email gagal terkirim, pendaftaran tetap berhasil.** Pengguna melihat peringatan "email verifikasi belum bisa dikirim" dan bisa menekan *Kirim ulang*. Penyebabnya dicatat di log aplikasi.

### Batasan hosting gratis

| Hosting | Batasan email |
| --- | --- |
| **Render (paket gratis)** | Port SMTP **25, 465, dan 587 diblokir**. Gmail SMTP dan konfigurasi SMTP standar tidak akan terhubung. Pakai **port 2525** atau layanan berbasis API. |
| Vercel (Hobby) | SMTP biasa umumnya bisa dipakai. |

### Pilihan A: Mailtrap Sandbox (untuk menguji)

Email **tidak** sampai ke kotak masuk sungguhan, tetapi tertangkap di inbox Mailtrap yang bisa dibuka lewat web. Cocok untuk memastikan alur verifikasi berjalan dan untuk demo.

1. Daftar di [mailtrap.io](https://mailtrap.io), lalu buka **Email Testing → Inboxes → SMTP Settings**.
2. Isi variabel berikut:

```env
MAIL_MAILER=smtp
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=isi-dari-mailtrap
MAIL_PASSWORD=isi-dari-mailtrap
MAIL_FROM_ADDRESS=noreply@laporwarga.test
MAIL_FROM_NAME=LaporWarga
```

### Pilihan B: Brevo (email sungguhan, gratis 300/hari)

1. Daftar di [brevo.com](https://www.brevo.com), lalu verifikasi **alamat pengirim** di menu *Senders, Domains & Dedicated IPs*.
2. Buka **SMTP & API** dan buat SMTP key.
3. Isi variabel berikut (perhatikan port **2525**):

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp-relay.brevo.com
MAIL_PORT=2525
MAIL_USERNAME=login-smtp-brevo
MAIL_PASSWORD=smtp-key-brevo
MAIL_FROM_ADDRESS=alamat-pengirim-yang-sudah-diverifikasi
MAIL_FROM_NAME=LaporWarga
```

Email dari pengirim tanpa domain sendiri sering masuk folder spam. Minta warga mengecek folder spam, atau gunakan domain sendiri.

### Menguji pengaturan email

Isi `.env.production` di komputer lokal dengan pengaturan di atas, lalu kirim email uji:

```bash
php artisan app:test-mail alamat-anda@gmail.com --env=production
```

Perintah ini menampilkan berhasil atau gagal beserta penyebabnya. Cara ini memastikan **username dan password sudah benar**. Untuk memastikan Render bisa mengirim, daftarkan akun uji di situs yang sudah di-deploy: jika gagal, muncul peringatan di halaman verifikasi dan penyebabnya tercatat di **Render → Logs**.

Setelah mengubah environment variable di Render, lakukan *Manual Deploy* agar nilai baru dipakai. `APP_URL` harus berupa alamat `https://` situs Anda karena tautan verifikasi dibuat dari alamat itu.

## 8. Wilayah, peta, petugas, dan notifikasi HP

Fitur ini perlu beberapa langkah setelah migration dijalankan.

**1. Atur wilayah dari dashboard (tanpa mengubah `.env`).** Masuk sebagai admin, buka **Wilayah**, lalu isi nama kelurahan/desa, titik pusat peta (ketuk peta), dan batas waktu penanganan (SLA). Satu instalasi untuk satu wilayah; untuk desa lain, pasang instalasi terpisah dengan database sendiri. Kolom `region_id` di database sudah menyiapkan satu sistem untuk banyak wilayah kelak.

**2. Isi fasilitas penting.** Di halaman Wilayah tekan **Ambil dari OpenStreetMap** (sekolah, puskesmas, pasar, tempat ibadah dalam radius 3 km, dapat diubah lewat `OVERPASS_RADIUS`), lalu tambahkan yang belum ada secara manual. Skor prioritas memakai data ini.

**3. Buat akun petugas dan lurah.** Di menu **Pengguna**, buat akun dengan peran *Petugas lapangan* dan *Lurah / pimpinan*. Admin menugaskan laporan dari halaman detail laporan.

**4. Pekerjaan berkala.** Skor dan SLA dihitung ulang setiap 30 menit. Di Vercel/Render gratis tidak ada penjadwal, jadi pekerjaan itu berjalan otomatis ketika admin, lurah, atau petugas membuka papan. Bila ada penjadwal, jalankan `php artisan schedule:run` tiap menit.

**5. Push notification (opsional).** Buat kunci sekali dari komputer lokal:

```bash
php artisan webpush:vapid --show
```

Salin `VAPID_PUBLIC_KEY` dan `VAPID_PRIVATE_KEY` ke environment variable hosting, tambahkan `VAPID_SUBJECT=mailto:email-kelurahan@contoh.go.id`, lalu deploy ulang. Warga mengaktifkannya di **Pengaturan → Profil → Notifikasi di HP**. Di iPhone, aplikasi harus dipasang ke Layar Utama lebih dulu.

**6. Ubin peta.** Bawaannya ubin vektor OpenFreeMap (tanpa kunci) dengan cadangan OpenStreetMap. Untuk trafik besar, daftar ke penyedia ubin (MapTiler, Stadia, dsb.) dan isi `VITE_MAP_STYLE_URL` (gaya vektor, opsional `VITE_MAP_STYLE_DARK_URL` untuk mode gelap) atau `VITE_MAP_TILE_URL` dan `VITE_MAP_ATTRIBUTION` (ubin gambar) sebelum `npm run build`.

## 9. Pembaruan berikutnya

Setiap `git push` ke branch utama memicu deploy ulang otomatis. Jika ada migration baru, jalankan dari komputer lokal:

```bash
php artisan migrate --env=production --force
```

## Mengatasi masalah

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| `500` dengan log `No application encryption key` | `APP_KEY` belum diisi | Isi `APP_KEY` di Vercel, lalu *Redeploy*. |
| `could not find driver` | Ekstensi PostgreSQL belum aktif (lokal) | Aktifkan `pdo_pgsql` di Laragon. |
| `SQLSTATE[08006] ... SSL` | Koneksi tanpa SSL | Pastikan `DB_SSLMODE=require`. |
| Migration macet atau gagal | Migration lewat host pooled | Isi `DB_DIRECT_HOST` dengan host tanpa `-pooler`. |
| `Vite manifest not found` | Hasil build tidak ikut ke fungsi PHP | Jalankan `npm run build` lokal, hapus `/public/build` dari `.gitignore` dan `.vercelignore`, lalu commit folder `public/build`. |
| Foto gagal diunggah atau tidak tampil | Kredensial/URL S3 salah atau bucket tidak publik | Periksa `AWS_ENDPOINT`, `AWS_URL`, dan pengaturan public bucket. |
| Tautan atau aset memakai `http://` | `APP_URL` salah | Isi `APP_URL` dengan alamat `https://` dari Vercel. |
| Laporan "Belum dianalisis" | `GEMINI_API_KEY` kosong atau kuota habis | Periksa kunci, lalu tekan **Analisis ulang** di halaman admin. |
| Daftar berhasil tetapi email verifikasi tidak datang | SMTP salah atau port diblokir (Render gratis memblokir 25/465/587) | Pakai port 2525, lihat langkah 7. Penyebab pastinya ada di log. |
| `419 Page Expired` terus-menerus | Tabel `sessions` belum ada | Jalankan migration ke Neon (langkah 1). |

Log aplikasi bisa dilihat di Vercel: **Project → Logs**. Laravel menulis log ke `stderr` (`LOG_CHANNEL=stderr`).

## Alternatif hosting

Laravel paling nyaman dijalankan di server yang punya penyimpanan permanen dan queue worker. Bila batasan serverless terasa mengganggu, pertimbangkan [Laravel Cloud](https://cloud.laravel.com) atau layanan berbasis Docker seperti [Render](https://render.com). Neon tetap bisa dipakai sebagai database di layanan mana pun.
