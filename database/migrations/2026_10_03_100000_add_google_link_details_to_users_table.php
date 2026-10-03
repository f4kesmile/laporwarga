<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Email akun Google yang tertaut, ditampilkan di Pengaturan
            $table->string('google_email')->nullable()->after('google_id');
            // True bila password hanya angka acak buatan sistem (akun yang dibuat lewat Google)
            $table->boolean('password_is_random')->default(false)->after('password');
        });

        // Akun yang sudah tertaut Google sebelum kolom ini ada dianggap belum punya password sendiri.
        // Pemiliknya cukup membuat password di Pengaturan → Profil untuk bisa memutuskan Google.
        DB::table('users')->whereNotNull('google_id')->update(['password_is_random' => true]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['google_email', 'password_is_random']);
        });
    }
};
