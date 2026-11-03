<?php

namespace Database\Factories;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Models\Category;
use App\Models\Region;
use App\Models\Report;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Membuat laporan contoh yang realistis untuk demo.
 * Setiap contoh sudah berisi kategori dan urgensi yang sesuai,
 * seolah-olah sudah dianalisis AI.
 *
 * @extends Factory<Report>
 */
class ReportFactory extends Factory
{
    /** @var array<int, array{0: string, 1: string, 2: string, 3: string, 4: string}> */
    private const SAMPLES = [
        ['jalan-infrastruktur', 'tinggi', 'Jalan berlubang di depan SD Negeri 3',
            'Lubang di jalan depan SD Negeri 3 makin lebar sejak musim hujan, diameternya kira-kira satu meter. Pagi tadi ada pengendara motor yang jatuh. Anak-anak juga lewat situ setiap hari.',
            'Lubang besar di depan sekolah sudah menyebabkan kecelakaan motor dan membahayakan siswa.'],
        ['jalan-infrastruktur', 'sedang', 'Jembatan kecil di gang retak',
            'Pagar jembatan kecil di ujung gang sudah retak dan goyang kalau dipegang. Takut ada anak yang bersandar lalu jatuh ke kali.',
            'Pagar jembatan gang retak dan perlu diperbaiki sebelum membahayakan warga.'],
        ['jalan-infrastruktur', 'rendah', 'Cat zebra cross depan pasar pudar',
            'Garis zebra cross di depan pasar sudah hampir tidak kelihatan. Mungkin bisa dicat ulang.',
            'Warga meminta pengecatan ulang zebra cross di depan pasar yang sudah pudar.'],
        ['kebersihan-sampah', 'sedang', 'Sampah menumpuk di pinggir sungai',
            'Sudah seminggu sampah menumpuk di bantaran sungai dan mulai bau. Belum ada petugas yang mengangkut.',
            'Tumpukan sampah di bantaran sungai belum diangkut selama seminggu dan menimbulkan bau.'],
        ['kebersihan-sampah', 'rendah', 'Usul penambahan tempat sampah di taman',
            'Tempat sampah di taman hanya satu, sering penuh saat akhir pekan. Mohon ditambah.',
            'Warga mengusulkan penambahan tempat sampah di taman karena sering penuh.'],
        ['air-drainase', 'tinggi', 'Saluran air meluap ke rumah warga',
            'Setiap hujan deras, selokan meluap dan air masuk ke rumah. Selokan tersumbat sampah dan lumpur. Sudah tiga rumah terendam semalam.',
            'Selokan tersumbat sehingga air meluap dan merendam rumah warga setiap hujan deras.'],
        ['air-drainase', 'sedang', 'Air PDAM keruh tiga hari',
            'Air dari PDAM di blok C keruh kecokelatan sejak tiga hari lalu. Tidak bisa dipakai masak.',
            'Air PDAM di blok C keruh selama tiga hari sehingga tidak layak dipakai.'],
        ['listrik-penerangan', 'sedang', 'Lampu jalan mati di Gang Melati',
            'Lampu jalan di Gang Melati mati sejak dua minggu lalu. Malam hari jadi gelap dan rawan.',
            'Lampu jalan Gang Melati mati dua minggu sehingga gang gelap dan rawan di malam hari.'],
        ['listrik-penerangan', 'tinggi', 'Kabel listrik menjuntai rendah',
            'Ada kabel listrik yang putus dan menjuntai sampai setinggi kepala di dekat pos ronda. Sangat berbahaya kalau hujan.',
            'Kabel listrik putus menjuntai rendah di dekat pos ronda dan berisiko menyetrum warga.'],
        ['keamanan-ketertiban', 'sedang', 'Anjing liar berkeliaran di dekat pasar',
            'Ada beberapa anjing liar yang sering mengejar anak-anak di sekitar pasar.',
            'Anjing liar di sekitar pasar sering mengejar anak-anak.'],
        ['keamanan-ketertiban', 'rendah', 'Parkir liar di depan balai warga',
            'Banyak motor parkir sembarangan di depan balai warga sehingga jalan menyempit.',
            'Parkir liar di depan balai warga membuat jalan menyempit.'],
        ['lainnya', 'rendah', 'Usul jadwal senam pagi di lapangan',
            'Bagaimana kalau lapangan RW dipakai untuk senam pagi setiap Minggu? Banyak ibu-ibu yang berminat.',
            'Warga mengusulkan kegiatan senam pagi rutin di lapangan RW setiap Minggu.'],
    ];

    private const STREETS = ['Jl. Mawar', 'Jl. Kenanga', 'Gang Melati', 'Jl. Flamboyan', 'Jl. Anggrek', 'Bantaran sungai', 'Jl. Cempaka'];

    public function definition(): array
    {
        [$slug, $urgency, $title, $content, $summary] = fake()->randomElement(self::SAMPLES);
        $region = Region::current();

        return [
            'user_id' => User::factory(),
            'category_id' => fn () => Category::where('slug', $slug)->value('id'),
            'title' => $title,
            'content' => $content,
            'location' => fake()->randomElement(self::STREETS).' RT '.fake()->numberBetween(1, 9).'/RW '.fake()->numberBetween(1, 5),
            'latitude' => round($region->latitude + fake()->randomFloat(5, -0.012, 0.012), 7),
            'longitude' => round($region->longitude + fake()->randomFloat(5, -0.012, 0.012), 7),
            'location_source' => 'pin',
            'photo' => null,
            'urgency' => $urgency,
            // Skor awal tetap per tingkat (tes urutan antrean jadi stabil); seeder menghitung skor sungguhan lewat PriorityScorer
            'priority_score' => fn (array $attributes) => match ($attributes['urgency'] instanceof Urgency ? $attributes['urgency']->value : $attributes['urgency']) {
                'tinggi' => 70,
                'sedang' => 40,
                'rendah' => 15,
                default => null,
            },
            'ai_summary' => $summary,
            'ai_status' => AiStatus::Done,
            'ai_analyzed_at' => now(),
            'status' => ReportStatus::Menunggu,
        ];
    }

    /** Laporan yang belum/gagal dianalisis AI. */
    public function unanalyzed(AiStatus $status = AiStatus::Failed): static
    {
        return $this->state(fn () => [
            'category_id' => null,
            'urgency' => null,
            'priority_score' => null,
            'ai_summary' => null,
            'ai_status' => $status,
            'ai_analyzed_at' => $status === AiStatus::Pending ? null : now(),
        ]);
    }
}
