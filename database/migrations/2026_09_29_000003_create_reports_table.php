<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // Kategori diisi oleh AI, jadi boleh kosong dulu
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 150);
            $table->text('content');
            $table->string('location', 150)->nullable();
            $table->string('photo')->nullable();

            // Hasil analisis AI
            $table->enum('urgency', ['rendah', 'sedang', 'tinggi'])->nullable();
            $table->string('ai_summary', 255)->nullable();
            $table->enum('ai_status', ['pending', 'done', 'failed'])->default('pending');

            // Status tindak lanjut oleh admin
            $table->enum('status', ['menunggu', 'diproses', 'selesai', 'ditolak'])->default('menunggu');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
