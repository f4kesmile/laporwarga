<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            // Lokasi di peta (dibulatkan saat ditampilkan ke publik)
            $table->decimal('latitude', 10, 7)->nullable()->after('location');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            $table->string('location_source', 10)->nullable()->after('longitude'); // gps | pin | exif | teks

            // Skor prioritas 0-100 beserta rinciannya (dampak, serupa, umur, fasilitas)
            $table->unsignedTinyInteger('priority_score')->nullable()->after('urgency');
            $table->json('priority_breakdown')->nullable()->after('priority_score');
            $table->timestamp('priority_scored_at')->nullable()->after('priority_breakdown');
            $table->boolean('urgency_locked')->default(false)->after('priority_scored_at'); // dikoreksi manual oleh admin

            // Penugasan petugas lapangan dan SLA
            $table->foreignId('assigned_to')->nullable()->after('status')->constrained('users')->nullOnDelete();
            $table->timestamp('assigned_at')->nullable()->after('assigned_to');
            $table->timestamp('due_at')->nullable()->after('assigned_at');
            $table->timestamp('warned_at')->nullable()->after('due_at');
            $table->timestamp('escalated_at')->nullable()->after('warned_at');

            // Bukti penanganan dan konfirmasi warga
            $table->text('resolution_note')->nullable()->after('escalated_at');
            $table->string('resolution_photo')->nullable()->after('resolution_note');
            $table->string('citizen_confirmation', 10)->nullable()->after('resolution_photo'); // beres | belum
            $table->timestamp('confirmed_at')->nullable()->after('citizen_confirmation');
            $table->unsignedSmallInteger('reopened_count')->default(0)->after('confirmed_at');

            $table->index(['status', 'priority_score']);
            $table->index(['latitude', 'longitude']);
            $table->index('due_at');
        });

        Schema::table('categories', function (Blueprint $table) {
            // Bobot 0-5 untuk skor prioritas (listrik/air berbahaya lebih berat daripada saran umum)
            $table->unsignedTinyInteger('priority_weight')->default(0)->after('description');
        });
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn('priority_weight');
        });

        Schema::table('reports', function (Blueprint $table) {
            $table->dropIndex(['status', 'priority_score']);
            $table->dropIndex(['latitude', 'longitude']);
            $table->dropIndex(['due_at']);
            $table->dropConstrainedForeignId('assigned_to');
            $table->dropColumn([
                'latitude', 'longitude', 'location_source',
                'priority_score', 'priority_breakdown', 'priority_scored_at', 'urgency_locked',
                'assigned_at', 'due_at', 'warned_at', 'escalated_at',
                'resolution_note', 'resolution_photo', 'citizen_confirmation', 'confirmed_at', 'reopened_count',
            ]);
        });
    }
};
