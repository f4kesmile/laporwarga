# Analisis Sistem — LaporWarga: Sistem Pengaduan Warga Berbasis AI

Sep 29, 2026 · @Adhim Awalul Khakim

## 1. Latar Belakang & Identifikasi Masalah

Warga di tingkat kelurahan/desa belum punya saluran pengaduan yang tercatat dan bisa dipantau. Laporan masih disampaikan lisan ke RT/RW, lewat grup WhatsApp, atau datang langsung ke kantor kelurahan.

Masalah yang muncul dari cara tersebut:

- **Laporan tidak tercatat.** Pesan di grup WhatsApp tenggelam, tidak ada arsip, dan sulit direkap untuk laporan bulanan.
- **Warga tidak tahu status laporannya.** Tidak ada informasi apakah laporan sudah dibaca, sedang ditangani, atau selesai.
- **Petugas memilah laporan secara manual.** Admin harus membaca satu per satu untuk menentukan kategori (jalan, sampah, air, listrik, keamanan) dan mana yang mendesak.
- **Laporan mendesak bisa terlambat ditangani** karena tercampur dengan laporan biasa.

**Solusi yang dibangun:** aplikasi web **LaporWarga**. Setiap laporan diperlakukan seperti **karcis antrean bernomor** (contoh: LW-0013). Warga menulis laporan dengan bahasa sehari-hari, lalu fitur AI (Natural Language Processing, Google Gemini) otomatis menentukan **kategori**, **tingkat urgensi**, dan **ringkasan singkat**. Petugas kelurahan melihat laporan pada **papan panggilan** yang diurutkan dari yang paling mendesak, sedangkan warga bisa memantau posisi dan status karcisnya kapan saja.

## 2. Tujuan & Ruang Lingkup

Tujuan sistem adalah membuat pengaduan warga tercatat, bisa dipantau statusnya, dan otomatis terpilah oleh AI.

**Termasuk dalam lingkup:**

- Registrasi dan login warga & admin, termasuk lupa password, verifikasi email, verifikasi dua langkah (2FA), passkey (sidik jari/Face ID), dan login dengan Google.
- Warga membuat, melihat, mengedit (selama status masih "Menunggu"), dan menghapus laporan, termasuk unggah foto.
- Klasifikasi AI: kategori, urgensi (rendah/sedang/tinggi), dan ringkasan satu kalimat, berjalan di latar belakang.
- Admin melihat semua laporan, memfilter, mengubah status, mengoreksi hasil AI, memberi tanggapan, menganalisis ulang, dan mengekspor CSV.
- Dashboard admin ("papan panggilan") dengan statistik dan grafik.
- Notifikasi di aplikasi dan email saat status berubah atau ada tanggapan.
- Kelola kategori dan akun pengguna langsung dari panel admin (satu tampilan dengan pengelolaan laporan).
- Aplikasi dapat dipasang di HP (PWA), draf laporan tersimpan saat offline, mode terang & gelap.

**Di luar lingkup:** aplikasi mobile native, notifikasi SMS/WhatsApp, dan integrasi dengan sistem pemerintah daerah.

## 3. Analisis Kebutuhan Pengguna (User Requirements)

Sistem punya dua aktor: **Warga** (pelapor) dan **Admin** (petugas kelurahan).

| Kode  | Aktor | Kebutuhan pengguna (user story)                                                                       |
| ----- | ----- | ----------------------------------------------------------------------------------------------------- |
| UR-01 | Warga | Saya ingin mendaftar akun dan login agar laporan saya tercatat atas nama saya.                        |
| UR-02 | Warga | Saya ingin menulis laporan dengan bahasa bebas tanpa harus memilih kategori sendiri.                  |
| UR-03 | Warga | Saya ingin melihat daftar laporan saya beserta statusnya.                                             |
| UR-04 | Warga | Saya ingin mengedit atau menghapus laporan yang belum diproses.                                       |
| UR-05 | Warga | Saya ingin membaca tanggapan petugas atas laporan saya.                                               |
| UR-06 | Admin | Saya ingin melihat laporan yang sudah otomatis dikategorikan dan diurutkan dari yang paling mendesak. |
| UR-07 | Admin | Saya ingin memfilter laporan berdasarkan kategori dan status.                                         |
| UR-08 | Admin | Saya ingin mengubah status laporan dan menulis tanggapan.                                             |
| UR-09 | Admin | Saya ingin melihat rekap jumlah laporan per status dan kategori.                                      |
| UR-10 | Warga | Saya ingin tahu berapa laporan lain yang akan ditangani lebih dulu daripada laporan saya.             |
| UR-11 | Warga | Saya ingin diberi tahu (notifikasi/email) saat laporan saya ditanggapi atau statusnya berubah.        |
| UR-12 | Warga | Saya ingin akun saya aman (2FA/passkey) dan bisa login cepat dengan Google.                           |
| UR-13 | Admin | Saya ingin mengoreksi kategori/urgensi bila AI keliru dan mengunduh rekap laporan.                    |
| UR-14 | Admin | Saya ingin mengelola daftar kategori dan akun pengguna.                                               |

## 4. Kebutuhan Fungsional & Non-Fungsional

### Kebutuhan fungsional

| Kode | Fungsi                                                                                                                                                                     | Aktor        | Status  |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------- |
| F-01 | Registrasi, login, logout, lupa password, verifikasi email                                                                                                                 | Warga, Admin | Selesai |
| F-02 | Pembatasan akses berdasarkan peran (middleware + Policy); petugas yang membuka halaman warga diarahkan ke halaman admin padanannya                                         | Sistem       | Selesai |
| F-03 | CRUD laporan milik sendiri (ubah/hapus hanya saat "Menunggu")                                                                                                              | Warga        | Selesai |
| F-04 | Unggah foto pendukung (JPG/PNG/WEBP, maks. 2 MB) dengan pratinjau                                                                                                          | Warga        | Selesai |
| F-05 | Klasifikasi AI: kategori, urgensi, ringkasan (Gemini, di latar belakang)                                                                                                   | Sistem       | Selesai |
| F-06 | Daftar semua laporan + filter kategori/status/urgensi/status AI + urut urgensi                                                                                             | Admin        | Selesai |
| F-07 | Ubah status (Menunggu, Diproses, Selesai, Ditolak), koreksi AI, beri tanggapan                                                                                             | Admin        | Selesai |
| F-08 | Dashboard statistik (komposisi status, tren 30 hari, per kategori, per urgensi)                                                                                            | Admin        | Selesai |
| F-09 | Tombol "Analisis ulang" AI                                                                                                                                                 | Admin        | Selesai |
| F-10 | Riwayat perubahan status (timeline) pada setiap laporan                                                                                                                    | Warga, Admin | Selesai |
| F-11 | Notifikasi di aplikasi + email saat status berubah/ditanggapi; notifikasi laporan baru ke admin                                                                            | Sistem       | Selesai |
| F-12 | Posisi antrean: jumlah karcis lebih mendesak di depan laporan warga                                                                                                        | Warga        | Selesai |
| F-13 | Ekspor laporan (sesuai filter) ke CSV                                                                                                                                      | Admin        | Selesai |
| F-14 | Kelola kategori (tambah/ubah/hapus; laporan dari kategori yang dihapus dipindah ke "Lainnya") dan akun pengguna (cari, saring per peran, tambah/ubah/hapus) di panel admin | Admin        | Selesai |
| F-15 | Keamanan akun: 2FA (kode autentikator), passkey, login Google                                                                                                              | Warga, Admin | Selesai |
| F-16 | PWA: dapat dipasang di HP, halaman offline, draf laporan tersimpan otomatis                                                                                                | Warga        | Selesai |
| F-17 | Mode terang/gelap (ikuti sistem atau pilih manual)                                                                                                                         | Semua        | Selesai |

### Kebutuhan non-fungsional

| Kode  | Aspek           | Ketentuan                                                                                                                                                                                                                                                                                                     |
| ----- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NF-01 | Usability       | Form laporan cukup 2 isian wajib (judul, isi); bahasa antarmuka Indonesia; huruf Atkinson Hyperlegible yang dirancang untuk pembaca berpenglihatan rendah; kolom isian setinggi 48 px; tombol mata untuk menampilkan/menyembunyikan password; pesan kesalahan berbahasa Indonesia yang menjelaskan alasannya. |
| NF-02 | Responsivitas   | Tampilan menyesuaikan HP (≥ 360 px), tablet, dan desktop (Tailwind CSS v4). Di HP tersedia tab bar bawah berisi tiga menu (Karcis saya, **Buat laporan** di tengah, Notifikasi); profil dibuka dari avatar di pojok kanan atas.                                                                               |
| NF-03 | Keamanan        | Password di-hash (bcrypt), proteksi CSRF, sesi berbasis cookie httpOnly, pembatasan percobaan login (5×/menit), 2FA & passkey, otorisasi per laporan dengan Policy, API key AI di file .env.                                                                                                                  |
| NF-04 | Keandalan       | Jika API AI gagal atau lebih dari 15 detik, laporan tetap tersimpan dengan status "Belum dianalisis" dan bisa dianalisis ulang.                                                                                                                                                                               |
| NF-05 | Kinerja         | Daftar laporan dipaginasi 10 data per halaman; grafik dashboard dimuat setelah halaman tampil (deferred props); klasifikasi AI dijalankan setelah respons terkirim.                                                                                                                                           |
| NF-06 | Maintainability | Pola MVC; logika AI di kelas Service (`AiClassifier`) + Job (`ClassifyReport`); enum PHP untuk status/urgensi; 60 tes otomatis (PHPUnit).                                                                                                                                                                     |
| NF-07 | Aksesibilitas   | Target WCAG 2.1 AA di kedua tema: status tidak hanya dibedakan warna (ada bentuk tanda + teks), fokus keyboard terlihat, menghormati pengaturan "kurangi gerakan".                                                                                                                                            |

## 5. Arsitektur Sistem & Alur Integrasi AI

**Teknologi yang dipakai:**

| Lapisan     | Teknologi                                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| Backend     | Laravel 13 (PHP 8.5), Eloquent ORM, MySQL                                                                         |
| Frontend    | React 19 + TypeScript, dihubungkan ke Laravel dengan **Inertia.js v3** (tanpa REST API terpisah), Tailwind CSS v4 |
| Autentikasi | Laravel Fortify (login, 2FA, passkey, verifikasi email), Laravel Socialite (Google)                               |
| Panel admin | Halaman React yang sama untuk papan panggilan, laporan, kategori, dan pengguna (satu tampilan, satu menu)         |
| AI          | Google Gemini API dengan _structured output_ (JSON schema)                                                        |
| Lain-lain   | Recharts (grafik), Motion (animasi), vite-plugin-pwa (PWA), Ziggy (rute di JavaScript)                            |

Aplikasi tetap memakai pola **MVC**: Controller Laravel mengambil data lewat Model (Eloquent), lalu mengirimkannya ke **View** berupa halaman React melalui `Inertia::render()`. Seluruh komunikasi dengan AI dipisah ke kelas `AiClassifier` agar Controller tetap ringkas dan penyedia AI mudah diganti.

Alur saat warga mengirim laporan:

1. Warga mengisi form lalu menekan **Kirim laporan** (`POST /laporan`).
2. Middleware `auth` memastikan pengguna sudah login; `ReportRequest` memvalidasi input; `ReportPolicy` memastikan hanya warga yang boleh membuat laporan.
3. `ReportController@store` menyimpan laporan (`ai_status = pending`, `status = menunggu`) dan mencatat riwayat status pertama.
4. Job `ClassifyReport` dijadwalkan **setelah respons terkirim**, sehingga warga langsung diarahkan ke halaman karcisnya tanpa menunggu AI.
5. `AiClassifier` mengirim teks laporan + daftar kategori (beserta deskripsinya) ke Gemini dengan **JSON schema** yang membatasi jawaban hanya pada kategori dan urgensi yang valid.
6. Jawaban berisi `kategori`, `urgensi`, `ringkasan` disimpan (`ai_status = done`). Jika gagal atau lebih dari 15 detik, `ai_status = failed` dan laporan tetap tersimpan.
7. Admin menerima notifikasi "Laporan baru" (atau "Laporan mendesak" jika urgensi tinggi).
8. Halaman karcis warga memeriksa ulang data tiap 2,5 detik selama AI bekerja (_polling_), lalu menampilkan hasilnya otomatis.

Alur saat admin menindaklanjuti: admin membuka laporan dari papan panggilan → mengubah status / mengoreksi kategori & urgensi / menulis tanggapan → sistem mencatat riwayat status, menyimpan tanggapan, lalu mengirim notifikasi di aplikasi dan email ke warga.

## 6. Rancangan Database & Relasi Eloquent

Database MySQL dengan 5 tabel utama ditambah tabel pendukung (notifikasi, passkey, sesi, antrean job).

| Tabel                   | Kolom penting                                                                                                                                                    | Relasi Eloquent                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| users                   | id, name, email, password, role (warga/admin), phone, google_id, avatar, kolom 2FA                                                                               | hasMany(Report), hasMany(ReportResponse), hasMany(Passkey)                                  |
| categories              | id, name, slug, description (petunjuk untuk AI)                                                                                                                  | hasMany(Report)                                                                             |
| reports                 | id, user_id, category_id (nullable), title, content, location, photo, urgency (nullable), ai_summary, ai_status, ai_analyzed_at, status, resolved_at, timestamps | belongsTo(User), belongsTo(Category), hasMany(ReportResponse), hasMany(ReportStatusHistory) |
| report_responses        | id, report_id, user_id, message, timestamps                                                                                                                      | belongsTo(Report), belongsTo(User)                                                          |
| report_status_histories | id, report_id, user_id (nullable), from_status, to_status, timestamps                                                                                            | belongsTo(Report), belongsTo(User)                                                          |
| notifications           | id (uuid), notifiable, data (JSON), read_at                                                                                                                      | bawaan Laravel (Notifiable)                                                                 |
| passkeys                | id, user_id, name, credential, last_used_at                                                                                                                      | belongsTo(User)                                                                             |

Status, urgensi, dan status AI disimpan sebagai **PHP Enum** (`ReportStatus`, `Urgency`, `AiStatus`, `UserRole`), sehingga label bahasa Indonesia dan aturan warnanya berasal dari satu tempat.

Data awal diisi lewat **Seeder**: 1 akun admin (`admin@demo.test`), 1 akun warga demo (`warga@demo.test`), 8 warga lain, 6 kategori beserta deskripsinya, dan 40 laporan contoh lengkap dengan riwayat status, tanggapan petugas, dan notifikasi. Semua akun demo memakai password `password`.

## 7. Rancangan Antarmuka

Desain antarmuka memakai konsep **"Karcis Antrean"**: setiap laporan tampil sebagai karcis bernomor dengan garis sobek dan cap stempel status. Konsep ini dipilih agar warga langsung paham bahwa laporannya **punya nomor dan tempat dalam antrean**, seperti di puskesmas, bank, atau Samsat.

- **Warna:** ungu `#5B32E0` sebagai identitas (hanya untuk cap status dan satu tombol utama per layar), koral untuk yang mendesak, hijau untuk yang selesai.
- **Huruf:** Atkinson Hyperlegible, dirancang Braille Institute untuk keterbacaan tinggi.
- **Mode gelap:** meniru papan panggilan antrean dengan nomor ungu yang menyala.
- **Status dibedakan bentuk:** cincin (Menunggu), setengah (Diproses), penuh bercentang (Selesai), silang (Ditolak).

Halaman utama: landing page, masuk/daftar, Karcis saya, Buat/Ubah laporan, Detail karcis, Notifikasi, Pengaturan (profil & keamanan), Papan panggilan (admin), Semua laporan (admin), Detail & tindak lanjut (admin), Kategori (admin), Pengguna (admin).

## 8. Pengujian

Pengujian otomatis memakai PHPUnit (60 tes, semua lulus), mencakup:

- autentikasi (daftar, login, pembatasan percobaan, pengalihan sesuai peran);
- CRUD laporan dan aturan kepemilikan;
- validasi foto maks. 2 MB;
- klasifikasi AI dengan API tiruan (berhasil, gagal, kategori tak dikenal, tanpa API key);
- tindak lanjut admin dan notifikasi;
- ekspor CSV;
- hak akses (warga tidak bisa membuka halaman admin; petugas diarahkan dari halaman warga);
- kelola kategori (nama unik, kategori "Lainnya" tidak bisa dihapus, laporan dipindah saat kategori dihapus) dan kelola pengguna (pencarian, filter peran, password tidak berubah bila dikosongkan, admin tidak bisa menghapus/menurunkan akunnya sendiri);
- posisi antrean.

## 9. Target Progres & Rencana Pengerjaan

| Minggu | Kegiatan                                                         | Keluaran                      | Status      |
| ------ | ---------------------------------------------------------------- | ----------------------------- | ----------- |
| 4      | Menentukan topik, menyusun analisis kebutuhan                    | Dokumen analisis              | Selesai     |
| 5      | Membuat wireframe/mockup semua halaman                           | Mockup UI                     | Selesai     |
| 6      | Setup proyek Laravel, migration, seeder, auth                    | Login/register berjalan       | Selesai     |
| 7      | CRUD laporan warga + kelola laporan admin                        | Progres ≥ 50%, demo UTS       | Selesai     |
| 9–11   | Integrasi API AI (kategori, urgensi, ringkasan)                  | Klasifikasi otomatis berjalan | Selesai     |
| 12–13  | Dashboard statistik, filter, notifikasi, perbaikan tampilan      | Aplikasi lengkap              | Selesai     |
| 14     | Pengujian otomatis, perapian kode, penyempurnaan kemudahan pakai | 60 tes lulus                  | Selesai     |
| 15     | Pengumpulan akhir & demo 1-on-1                                  | Presentasi                    | Dijadwalkan |
