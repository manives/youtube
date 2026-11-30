<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            if (!Schema::hasColumn('music_tracks', 'preview_files')) {
                $table->json('preview_files')->nullable()->after('chorus_settings');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            if (Schema::hasColumn('music_tracks', 'preview_files')) {
                $table->dropColumn('preview_files');
            }
        });
    }
};
