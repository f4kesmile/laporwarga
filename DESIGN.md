---
name: LaporWarga
description: Layanan pengaduan kelurahan/desa. Editorial, minimalis, dan berwarna secara bermakna; setiap laporan adalah karcis bernotch yang dipanggil sesuai prioritas.
colors:
  paper: "#ffffff"
  paper-2: "#f6f6f3"
  paper-3: "#ecece7"
  ink: "#0c0c0d"
  ink-2: "#3b3b41"
  mute: "#66666e"
  line: "#ebebe6"
  line-strong: "#d3d3cc"
  coral: "#d93d25"
  sun: "#ffbf1f"
  mint: "#0f9d6e"
  azure: "#2b6cf6"
  lilac: "#7a5af0"
  blush: "#ef4f8a"
  teal: "#0b8f8a"
  amoled-bg: "#000000"
  amoled-surface: "#0b0b0c"
typography:
  display:
    fontFamily: "Instrument Serif, ui-serif, Georgia, serif"
    fontSize: "84px"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Plus Jakarta Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  numeral:
    fontFamily: "Geist Mono Variable, ui-monospace, monospace"
    fontSize: "15px"
    fontWeight: 700
rounded:
  control: "16px"
  card: "22px"
  photo: "36px"
  pill: "999px"
---

# Design System: LaporWarga

## Overview

**Creative North Star: "Karcis Antrean, Edisi Editorial"**

LaporWarga terasa seperti majalah layanan publik, bukan dasbor korporat. Halaman bernapas: judul besar berhuruf serif tipis, banyak ruang kosong, garis rambut sebagai pemisah, dan foto lingkungan nyata yang ditempatkan dengan sengaja. Latarnya putih cerah, atau hitam AMOLED murni di mode gelap.

Tidak ada satu warna yang mendominasi. Aksi utama berwarna tinta (hitam di terang, putih di gelap), sehingga warna dapat dipakai untuk **makna**: enam rona (coral, sun, mint, azure, lilac, blush) menandai status, urgensi, kategori, dan blok bagian halaman yang bergantian. Setiap laporan berbentuk **karcis sungguhan**: kupon berwarna kategori di sisi kiri, garis sobek putus-putus, takik setengah lingkaran yang benar-benar memotong tepinya, nomor tegak, dan kode batang.

## Colors

- **Tinta** (`ink`): teks, aksi utama (tombol kapsul), nomor karcis. Mode gelap membalik menjadi putih hangat.
- **Coral**: urgensi tinggi, galat, terlambat, "Ditolak". Bukan hiasan.
- **Sun** (kuning): status "Menunggu", urgensi sedang, sorotan satu kata pada judul hero, angka papan panggilan, tombol ajakan penutup.
- **Mint**: "Selesai", konfirmasi warga, bukti "Sesudah", peta kawasan yang selesai.
- **Azure**: "Diproses", rel status, titik fasilitas, fokus keyboard.
- **Lilac**: kategori listrik, AI sedang menganalisis, passkey.
- **Blush**: kategori keamanan, titik dekoratif.
- **Kategori**: tiap kategori punya warna tetap (`k1`..`k8`) yang dipakai di kupon karcis, lencana, dan daftar.
- **Blok bagian**: beranda memakai latar bergantian (putih, abu hangat, mint lembut, kuning lembut), bukan satu warna merek.

Warna tidak pernah satu-satunya petunjuk: status memakai bentuk tanda, urgensi memakai batang sinyal, SLA memakai ikon dan kata.

## Typography

- **Instrument Serif**: hanya untuk judul besar dan angka besar (hero, bagian, halaman). Reguler 400, miring untuk penekanan satu kata.
- **Plus Jakarta Sans** (variabel): seluruh antarmuka dan isi. 16px untuk isi, tebal 600-700 untuk label dan judul kecil.
- **Geist Mono**: nomor karcis, jumlah, skor, tanggal, dan cap status.

Judul ber-`text-wrap: balance`, pelacakan rapat; tidak ada teks di bawah 12px.

## Layout & Shape

- Warga: kolom 1024px, bilah atas kaca tipis, navigasi bawah berbentuk **kapsul melayang** di HP dengan penanda aktif yang bergeser.
- Staf: sidebar dengan penanda aktif berbentuk kapsul yang bergeser.
- Publik: **navbar kapsul melayang** yang mengecil saat digulir, penanda hover mengikuti kursor, tautan aktif sesuai bagian, dan laci menu di HP.
- Sudut: kontrol 16px, kartu 22px, foto 36px, tombol dan lencana kapsul penuh.
- Daftar kategori berupa baris editorial dengan foto yang berganti saat disorot, bukan kartu seragam; langkah cara kerja berupa angka serif besar berwarna, bukan kartu ikon.

## Motion

Satu pustaka: Motion (penerus Framer Motion). Komponen Magic UI dipakai untuk BlurFade, NumberTicker, dan Marquee.
- Masuk halaman: kabur-ke-tajam dan naik (`blur 8px`, `y 14px`).
- Beranda: judul bertahap, garis bawah digambar, kata contoh berputar, foto berparalaks, angka menghitung naik, karcis contoh mengambang.
- Daftar laporan masuk bertahap; cap status "mendarat" dengan pegas; navigasi memakai `layoutId`.
- Semua animasi menghormati `prefers-reduced-motion`.

## Components

- **Tombol**: kapsul, 40/44/56px; primer berwarna tinta, `color` (kuning) untuk satu ajakan di halaman pemasaran, `outline`, `ghost`, `danger`.
- **Komponen HeroUI v3** (berbasis React Aria): Dropdown menu akun, Popover notifikasi, Drawer menu HP, Accordion pertanyaan, Tabs dan Switch di peta admin. Memberi navigasi keyboard, fokus terkunci, dan peran ARIA yang benar.
- **Ikon**: Phosphor Icons, bobot reguler; tidak ada ikon di dalam kotak berwarna.
- **Peta**: Leaflet + OpenStreetMap, ubin diredam warnanya (dibalik di mode gelap); pin koral, lingkaran kawasan berwarna jumlah laporan.

## Do's and Don'ts

### Do
- Pakai warna untuk makna dan biarkan sisanya tenang.
- Pakai foto nyata dan cantumkan lisensinya (`public/images/landing/CREDITS.md`).
- Sediakan tautan lompat, fokus terlihat (cincin azure 2px), dan sasaran sentuh besar.
- Tampilkan angka sungguhan dari database.

### Don't
- Jangan memakai kartu ikon (ikon di kotak berwarna di atas judul dan teks) atau grid kartu seragam sebagai struktur halaman.
- Jangan menjadikan satu warna sebagai merek tunggal; jangan teks gradien.
- Jangan menaruh label kecil di atas judul atau menomori bagian tanpa urutan nyata.
- Jangan memakai kaca selain navbar, bilah atas, dan navigasi bawah.
