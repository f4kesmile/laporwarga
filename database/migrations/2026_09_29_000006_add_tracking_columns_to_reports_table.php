<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->timestamp('ai_analyzed_at')->nullable()->after('ai_status');
            $table->timestamp('resolved_at')->nullable()->after('status');

            // Dipakai oleh filter & dashboard admin
            $table->index('status');
            $table->index('urgency');
        });
    }

    public function down(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropIndex(['urgency']);
            $table->dropColumn(['ai_analyzed_at', 'resolved_at']);
        });
    }
};
