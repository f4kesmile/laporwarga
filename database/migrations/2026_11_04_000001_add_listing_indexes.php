<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Indeks untuk daftar data yang disaring, diurutkan, dan dicari (laporan dan pengguna).
 *
 * - Indeks b-tree biasa mempercepat penyaringan dan pengurutan di semua database.
 * - PostgreSQL (produksi/Neon): indeks trigram GIN membuat pencarian "mengandung kata" (ILIKE '%kata%')
 *   memakai indeks, bukan memindai seluruh tabel. Bila ekstensi pg_trgm tidak boleh dipasang, dilewati.
 */
return new class extends Migration
{
    public function up(): void
    {
        $this->index('reports', ['status', 'created_at'], 'reports_status_created_idx');
        $this->index('reports', ['urgency'], 'reports_urgency_idx');
        $this->index('reports', ['assigned_to', 'status'], 'reports_assignee_status_idx');
        $this->index('reports', ['due_at'], 'reports_due_at_idx');
        $this->index('reports', ['priority_score'], 'reports_priority_score_idx');
        $this->index('reports', ['created_at'], 'reports_created_at_idx');
        $this->index('users', ['role', 'created_at'], 'users_role_created_idx');
        $this->index('users', ['name'], 'users_name_idx');

        if (DB::getDriverName() === 'pgsql') {
            try {
                DB::statement('CREATE EXTENSION IF NOT EXISTS pg_trgm');
                DB::statement('CREATE INDEX IF NOT EXISTS reports_title_trgm_idx ON reports USING gin (title gin_trgm_ops)');
                DB::statement('CREATE INDEX IF NOT EXISTS reports_location_trgm_idx ON reports USING gin (location gin_trgm_ops)');
                DB::statement('CREATE INDEX IF NOT EXISTS users_name_trgm_idx ON users USING gin (name gin_trgm_ops)');
                DB::statement('CREATE INDEX IF NOT EXISTS users_email_trgm_idx ON users USING gin (email gin_trgm_ops)');
            } catch (Throwable) {
                // pg_trgm tidak tersedia: pencarian tetap jalan, hanya tanpa indeks trigram
            }
        }
    }

    public function down(): void
    {
        foreach (['reports' => ['reports_status_created_idx', 'reports_urgency_idx', 'reports_assignee_status_idx', 'reports_due_at_idx', 'reports_priority_score_idx', 'reports_created_at_idx'], 'users' => ['users_role_created_idx', 'users_name_idx']] as $table => $names) {
            Schema::table($table, function ($blueprint) use ($names, $table) {
                foreach ($names as $name) {
                    if (Schema::hasIndex($table, $name)) {
                        $blueprint->dropIndex($name);
                    }
                }
            });
        }

        if (DB::getDriverName() === 'pgsql') {
            foreach (['reports_title_trgm_idx', 'reports_location_trgm_idx', 'users_name_trgm_idx', 'users_email_trgm_idx'] as $name) {
                DB::statement("DROP INDEX IF EXISTS {$name}");
            }
        }
    }

    /** @param  list<string>  $columns */
    private function index(string $table, array $columns, string $name): void
    {
        if (Schema::hasIndex($table, $name)) {
            return;
        }

        Schema::table($table, fn ($blueprint) => $blueprint->index($columns, $name));
    }
};
