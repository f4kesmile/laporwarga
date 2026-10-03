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
| `GEMINI_MODEL` | `gemini-flash-latest` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opsional, lihat langkah 6 |
| `GOOGLE_REDIRECT_URI` | `https://laporwarga.vercel.app/auth/google/callback` |
| `MAIL_*` | Opsional, lihat langkah 7 |

4. Klik **Deploy**. Vercel memasang paket npm, menjalankan `npm run build`, lalu memasang paket Composer untuk fungsi PHP.

## 5. Periksa hasil deploy

- [ ] Landing page terbuka dan statistik tampil (koneksi Neon berhasil).
- [ ] Masuk dengan akun admin yang dibuat di langkah 1.
- [ ] Buat akun warga baru, kirim laporan dengan foto. Foto tampil (penyimpanan S3 berhasil).
- [ ] Beberapa detik kemudian kategori dan urgensi terisi (Gemini berhasil).
- [ ] Admin mengubah status laporan, lalu warga melihat notifikasinya.

## 6. Login Google (opsional)

Di [Google Cloud Console](https://console.cloud.google.com/apis/credentials), buka OAuth Client, lalu tambahkan:

- **Authorized JavaScript origins**: `https://laporwarga.vercel.app`
- **Authorized redirect URIs**: `https://laporwarga.vercel.app/auth/google/callback`

## 7. Email (opsional)

Tanpa pengaturan, email notifikasi hanya ditulis ke log. Untuk mengirim sungguhan, gunakan SMTP, misalnya [Resend](https://resend.com) (paket gratis):

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.resend.com
MAIL_PORT=587
MAIL_USERNAME=resend
MAIL_PASSWORD=api-key-resend
MAIL_FROM_ADDRESS=noreply@domain-anda.com
MAIL_FROM_NAME=LaporWarga
```

## 8. Pembaruan berikutnya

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
| `419 Page Expired` terus-menerus | Tabel `sessions` belum ada | Jalankan migration ke Neon (langkah 1). |

Log aplikasi bisa dilihat di Vercel: **Project → Logs**. Laravel menulis log ke `stderr` (`LOG_CHANNEL=stderr`).

## Alternatif hosting

Laravel paling nyaman dijalankan di server yang punya penyimpanan permanen dan queue worker. Bila batasan serverless terasa mengganggu, pertimbangkan [Laravel Cloud](https://cloud.laravel.com) atau layanan berbasis Docker seperti [Render](https://render.com). Neon tetap bisa dipakai sebagai database di layanan mana pun.
