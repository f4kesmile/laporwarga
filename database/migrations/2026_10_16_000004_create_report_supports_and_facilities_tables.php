<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // "Saya juga mengalami": warga lain mendukung laporan yang sudah ada
        Schema::create('report_supports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('report_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['report_id', 'user_id']);
        });

        // Titik penting di sekitar laporan (sekolah, puskesmas, pasar, ...) untuk skor prioritas
        Schema::create('facilities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('region_id')->constrained()->cascadeOnDelete();
            $table->string('name', 150);
            $table->string('type', 20); // sekolah | kesehatan | pasar | ibadah | kantor | lainnya
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->string('source', 10)->default('manual'); // manual | osm
            $table->string('osm_id', 30)->nullable();
            $table->timestamps();

            $table->unique(['region_id', 'osm_id']);
            $table->index(['latitude', 'longitude']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('facilities');
        Schema::dropIfExists('report_supports');
    }
};
