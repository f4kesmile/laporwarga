# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (PWA)

## Users

- **Warga (pelapor)**: penduduk kelurahan/desa dari segala usia, melapor dari HP, sering di lokasi kejadian. Tugas: melapor cepat dengan bahasa sehari-hari, menandai lokasi, lalu memastikan masalahnya benar-benar beres.
- **Petugas lapangan**: menerima penugasan di HP, menuju lokasi, mengunggah foto sesudah penanganan. Hanya melihat tugas miliknya.
- **Lurah / pimpinan**: memantau papan, peta, dan keterlambatan; menerima eskalasi saat batas waktu terlewati. Akses baca saja.
- **Admin**: memilah laporan, menugaskan petugas, mengoreksi hasil AI, serta mengelola kategori, pengguna, dan pengaturan wilayah.

## Product Purpose

Mengganti pengaduan yang tercecer di grup WhatsApp atau lisan ke RT/RW dengan kanal tercatat yang menutup siklusnya: lapor, dipilah AI, ditugaskan dengan batas waktu, ditangani dengan bukti foto, dan dikonfirmasi warga. Berhasil bila setiap laporan tercatat, yang paling mendesak ditangani lebih dulu, warga bisa melihat statusnya, dan kawasan yang sering bermasalah terlihat di peta.

## Positioning

- Satu aplikasi, banyak wilayah: nama, titik pusat peta, dan batas waktu diatur admin dari dashboard (bukan `.env`); struktur `regions` menyiapkan satu sistem untuk banyak desa kelak.
- Skor prioritas 0-100 yang bisa dijelaskan: AI menilai dampak (keselamatan, warga terdampak, kondisi memburuk, kelompok rentan); sistem menambah laporan serupa di sekitar, umur terhadap SLA, kedekatan fasilitas penting, dan bobot kategori dengan rumus tetap.
- Transparan ke publik: statistik dan peta per kawasan ±275 m tanpa identitas pelapor.

## Operating Context

- Alur warga: daftar (email, Google, passkey) → verifikasi email → buat laporan (judul + cerita; pin lokasi, foto opsional) → lihat laporan serupa di dekatnya dan dukung bila sama → pantau status → konfirmasi "sudah beres" atau "belum beres".
- Alur admin: papan panggilan → daftar laporan terurut skor → tugaskan petugas → pantau SLA (peringatan 75%, eskalasi 100% ke admin dan lurah) → ekspor CSV.
- Alur petugas: notifikasi (aplikasi, email, push) → buka tugas → kabar perkembangan atau tandai selesai dengan catatan dan foto bukti.
- Fasilitas penting diambil dari OpenStreetMap lalu dilengkapi manual oleh admin.
- Dapat dipasang sebagai PWA; draf laporan tersimpan di perangkat.
- Bahasa antarmuka: Indonesia.

## Capabilities and Constraints

- Stack: Laravel 13, Inertia v3 + React 19 + TypeScript, Tailwind v4, Leaflet, Fortify, Socialite, Gemini, MySQL/PostgreSQL.
- Domain: status Menunggu / Diproses / Selesai / Ditolak; urgensi diturunkan dari skor (>= 50 tinggi, >= 22 sedang); enam kategori bawaan, dapat ditambah admin.
- Peran: warga, petugas, lurah, admin.
- Ubin peta vektor OpenFreeMap (cadangan OpenStreetMap) untuk trafik ringan; penyedia lain lewat `VITE_MAP_STYLE_URL` atau `VITE_MAP_TILE_URL`.

## Brand Commitments

- Nama: **LaporWarga**; wilayah mengikuti pengaturan admin.
- Suara: ramah, singkat, jelas; tanpa istilah birokratis.
- Identitas visual: putih cerah / hitam AMOLED, biru layanan publik dengan teal dan kuning; foto lingkungan nyata; bentuk karcis tetap menjadi ciri khas.
- Persyaratan pengguna: tidak terlihat seperti buatan AI generik; kaca hanya secukupnya; mode terang dan gelap; responsif HP-tablet-desktop; huruf sans yang terbaca.

## Evidence on Hand

- Data demo hanya untuk lokal (seeder: 14 akun termasuk petugas dan lurah, 40 laporan bertitik, 6 fasilitas contoh).
- Foto ilustrasi dari Unsplash berlisensi bebas.
- Tidak ada testimoni, logo mitra, atau statistik karangan; angka di beranda dan peta berasal dari database.

## Product Principles

1. Melapor harus terasa ringan di HP: dua isian wajib, kategori tidak dipilih warga.
2. Siklus harus tertutup: laporan baru "selesai" bila warga yang menyatakan beres.
3. Yang mendesak lebih dulu, dan alasannya bisa dijelaskan.
4. AI membantu, manusia memutuskan: admin dapat mengoreksi kategori dan urgensi; kegagalan AI tidak menghilangkan laporan.
5. Data pribadi dijaga: halaman publik hanya memuat agregat dengan lokasi dikaburkan.

## Accessibility & Inclusion

Target WCAG 2.1 AA. Teks nyaman dibaca warga lanjut usia, sasaran sentuh besar, kontras kuat di kedua tema, makna tidak bergantung pada warna, gerak dihormati `prefers-reduced-motion`, peta punya alternatif teks (daftar titik paling sering bermasalah).

## Project Context

Proyek mata kuliah (demo ke dosen) yang dirancang agar bisa dipakai kelurahan atau desa sungguhan.
