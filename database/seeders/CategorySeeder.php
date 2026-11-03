<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        // Deskripsi ikut dikirim ke AI sebagai petunjuk klasifikasi
        // Bobot (0-5) menambah skor prioritas: kabel listrik dan banjir lebih berbahaya daripada saran umum
        $categories = [
            'jalan-infrastruktur' => ['Jalan & Infrastruktur', 'Jalan rusak/berlubang, jembatan, trotoar, fasilitas umum yang rusak.', 4],
            'kebersihan-sampah' => ['Kebersihan & Sampah', 'Sampah menumpuk, TPS, kebersihan lingkungan, bau tidak sedap.', 2],
            'air-drainase' => ['Air & Drainase', 'Selokan tersumbat, banjir, genangan, air bersih/PDAM.', 4],
            'listrik-penerangan' => ['Listrik & Penerangan', 'Lampu jalan mati, kabel menjuntai, gangguan listrik.', 5],
            'keamanan-ketertiban' => ['Keamanan & Ketertiban', 'Pencurian, parkir liar, keributan, hewan liar, gangguan ketertiban.', 3],
            'lainnya' => ['Lainnya', 'Laporan yang tidak termasuk kategori lain, termasuk saran dan usulan umum.', 0],
        ];

        foreach ($categories as $slug => [$name, $description, $weight]) {
            Category::updateOrCreate(['slug' => $slug], ['name' => $name, 'description' => $description, 'priority_weight' => $weight]);
        }
    }
}
