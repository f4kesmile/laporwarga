<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Wilayah layanan (kelurahan/desa). Satu instalasi memakai satu wilayah aktif; kolom region_id
 * sudah disiapkan agar kelak satu sistem bisa melayani banyak desa tanpa migrasi data besar.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('regions', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('slug', 120)->unique();
            $table->string('type', 20)->default('kelurahan'); // kelurahan | desa
            $table->string('district', 100)->nullable();     // kecamatan
            $table->string('city', 100)->nullable();         // kota / kabupaten
            $table->string('province', 100)->nullable();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->unsignedTinyInteger('zoom')->default(15);

            // Batas waktu penanganan (jam) sejak laporan ditugaskan
            $table->unsignedSmallInteger('sla_tinggi_hours')->default(24);
            $table->unsignedSmallInteger('sla_sedang_hours')->default(72);
            $table->unsignedSmallInteger('sla_rendah_hours')->default(168);

            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('region_id')->nullable()->after('role')->constrained()->nullOnDelete();
        });

        Schema::table('reports', function (Blueprint $table) {
            $table->foreignId('region_id')->nullable()->after('user_id')->constrained()->nullOnDelete();
        });

        // Data lama dimasukkan ke wilayah bawaan; nama dan titiknya diatur admin dari menu Wilayah.
        $name = config('region.name', 'Kelurahan Contoh');

        $regionId = DB::table('regions')->insertGetId([
            'name' => $name,
            'slug' => Str::slug($name),
            'type' => config('region.type', 'kelurahan'),
            'district' => config('region.district'),
            'city' => config('region.city'),
            'province' => config('region.province'),
            'latitude' => config('region.latitude', -6.2),
            'longitude' => config('region.longitude', 106.8166667),
            'zoom' => config('region.zoom', 15),
            'sla_tinggi_hours' => config('region.sla.tinggi', 24),
            'sla_sedang_hours' => config('region.sla.sedang', 72),
            'sla_rendah_hours' => config('region.sla.rendah', 168),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('users')->update(['region_id' => $regionId]);
        DB::table('reports')->update(['region_id' => $regionId]);
    }

    public function down(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropConstrainedForeignId('region_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('region_id');
        });

        Schema::dropIfExists('regions');
    }
};
