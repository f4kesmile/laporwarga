<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // PostgreSQL (Neon) memakai varchar + CHECK constraint untuk enum; constraint lama harus diganti eksplisit
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');
            DB::statement("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('warga', 'petugas', 'lurah', 'admin'))");

            return;
        }

        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['warga', 'petugas', 'lurah', 'admin'])->default('warga')->change();
        });
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');
            DB::statement("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('warga', 'admin'))");

            return;
        }

        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['warga', 'admin'])->default('warga')->change();
        });
    }
};
