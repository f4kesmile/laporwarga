<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        // Deskripsi ikut dikirim ke AI sebagai petunjuk klasifikasi
        $categories = [
            'jalan-infrastruktur' => ['Jalan & Infrastruktur', 'Jalan rusak/berlubang, jembatan, trotoar, fasilitas umum yang rusak.'],
            'kebersihan-sampah' => ['Kebersihan & Sampah', 'Sampah menumpuk, TPS, kebersihan lingkungan, bau tidak sedap.'],
            'air-drainase' => ['Air & Drainase', 'Selokan tersumbat, banjir, genangan, air bersih/PDAM.'],
            'listrik-penerangan' => ['Listrik & Penerangan', 'Lampu jalan mati, kabel menjuntai, gangguan listrik.'],
            'keamanan-ketertiban' => ['Keamanan & Ketertiban', 'Pencurian, parkir liar, keributan, hewan liar, gangguan ketertiban.'],
            'lainnya' => ['Lainnya', 'Laporan yang tidak termasuk kategori lain, termasuk saran dan usulan umum.'],
        ];

        foreach ($categories as $slug => [$name, $description]) {
            Category::updateOrCreate(['slug' => $slug], ['name' => $name, 'description' => $description]);
        }
    }
}
