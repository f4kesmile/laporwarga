# LaporWarga — Sistem Pengaduan Warga Berbasis AI

Aplikasi Laravel untuk tugas Pemrograman Framework. Warga mengirim laporan dengan bahasa
sehari-hari, lalu AI (Gemini API) otomatis menentukan **kategori**, **tingkat urgensi**, dan
**ringkasan** laporan. Admin kelurahan mengelola status dan memberi tanggapan.

Teknologi: Laravel 12/13 · Blade · Tailwind CSS (CDN, tanpa npm) · MySQL · Gemini API.

---

## 1. Yang perlu disiapkan

- PHP 8.2 atau lebih baru dan Composer (paling mudah pakai **Laragon** atau **XAMPP**)
- MySQL (sudah ada di Laragon/XAMPP)
- API key Gemini gratis: buka https://aistudio.google.com/apikey lalu klik *Create API key*

## 2. Instalasi (±10 menit)

```bash
# 1. Buat proyek Laravel baru
composer create-project laravel/laravel laporwarga
cd laporwarga
```

2. **Salin semua isi folder zip ini ke dalam folder `laporwarga`**. Jika ditanya, pilih
   *Replace/Timpa*. File bawaan Laravel yang memang sengaja ditimpa:
   `bootstrap/app.php`, `routes/web.php`, `app/Models/User.php`,
   `database/factories/UserFactory.php`, `database/seeders/DatabaseSeeder.php`.

3. Buat database kosong bernama `laporwarga` di phpMyAdmin / HeidiSQL.

4. Ubah file `.env`:

```env
APP_NAME=LaporWarga
APP_LOCALE=id
APP_FAKER_LOCALE=id_ID

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=laporwarga
DB_USERNAME=root
DB_PASSWORD=

GEMINI_API_KEY=isi_api_key_kamu_di_sini
GEMINI_MODEL=gemini-3.5-flash
AI_TIMEOUT=15
```

> Tidak mau repot MySQL? Biarkan `DB_CONNECTION=sqlite` (bawaan Laravel). Aplikasi ini
> berjalan di MySQL maupun SQLite.

```bash
# 5. Buat tabel + isi data contoh
php artisan migrate:fresh --seed

# 6. Supaya foto laporan bisa ditampilkan
php artisan storage:link

# 7. Jalankan
php artisan serve
```

Buka http://127.0.0.1:8000

| Peran | Email | Password |
| --- | --- | --- |
| Admin | admin@demo.test | password |
| Warga | warga@demo.test | password |

## 3. Cara mencoba fitur AI

1. Login sebagai warga, klik **Buat laporan baru**.
2. Tulis misalnya: *"Kabel listrik PLN menjuntai rendah di depan rumah no. 12, anak-anak sering main di situ."*
3. Kirim. Halaman detail akan menampilkan kategori (Listrik & Penerangan), urgensi (Tinggi), dan ringkasan dari AI.
4. Login sebagai admin: laporan tadi muncul paling atas karena urgensinya tinggi.

Jika hasil AI "Belum dianalisis", buka `storage/logs/laravel.log` untuk melihat penyebabnya
(biasanya API key salah, nama model berubah, atau tidak ada internet). Nama model terbaru bisa
dicek di https://ai.google.dev/gemini-api/docs/models lalu ganti `GEMINI_MODEL` di `.env`.
Setelah mengubah `.env`, jalankan `php artisan config:clear`.

## 4. Peta kode (untuk presentasi)

| Bagian MVC | File | Fungsi |
| --- | --- | --- |
| Route | `routes/web.php` | Daftar URL, grup `auth` dan `admin` |
| Middleware | `app/Http/Middleware/EnsureUserIsAdmin.php` | Menolak non-admin dari `/admin/*` |
| Controller | `app/Http/Controllers/Auth/AuthController.php` | Login, register, logout |
| Controller | `app/Http/Controllers/ReportController.php` | CRUD laporan milik warga |
| Controller | `app/Http/Controllers/Admin/ReportController.php` | Daftar + filter, ubah status, tanggapan, analisis ulang |
| Service (AI) | `app/Services/AiClassifier.php` | Kirim teks ke Gemini, terima JSON, simpan hasil |
| Model | `app/Models/*.php` | `User`, `Category`, `Report`, `ReportResponse` + relasi Eloquent |
| Migration | `database/migrations/2026_09_29_*` | Struktur tabel |
| Seeder/Factory | `database/seeders`, `database/factories` | Akun demo, 6 kategori, 20 laporan contoh |
| View | `resources/views/**` | Blade + Tailwind, sesuai mockup |

Relasi Eloquent:

- `User` hasMany `Report` — `Report` belongsTo `User`
- `Category` hasMany `Report` — `Report` belongsTo `Category`
- `Report` hasMany `ReportResponse` — `ReportResponse` belongsTo `Report` dan `User`

Alur fitur AI (`ReportController@store`):

1. Validasi input → simpan laporan (`ai_status = pending`)
2. `AiClassifier::classify()` mengirim prompt + daftar kategori ke Gemini lewat `Http::post()`
3. Gemini menjawab JSON `{"kategori", "urgensi", "ringkasan"}`
4. Service memvalidasi JSON, mencocokkan nama kategori ke `category_id`, lalu `update()` laporan
5. Jika gagal/timeout → `ai_status = failed`, laporan tetap aman, admin bisa klik **Analisis ulang**

## 5. Checklist progres 50% (sebelum UTS)

- [ ] Login, register, logout berjalan
- [ ] Middleware admin menolak warga yang membuka `/admin/laporan`
- [ ] Warga bisa tambah, lihat, edit, hapus laporan (+ upload foto)
- [ ] Admin bisa melihat semua laporan, memfilter, mengubah status, memberi tanggapan
- [ ] Migration + seeder berjalan tanpa error (`php artisan migrate:fresh --seed`)

Fitur AI sudah ikut di kode ini. Jika ingin bertahap sesuai jadwal, fitur AI bisa
ditunjukkan setelah UTS; tanpa API key aplikasi tetap berjalan (hasil AI tampil
"Belum dianalisis").
