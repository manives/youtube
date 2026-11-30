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
        Schema::create('search_log_tracks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('search_log_id')->constrained('search_logs')->onDelete('cascade');
            $table->foreignId('music_track_id')->constrained('music_tracks')->onDelete('cascade');
            
            // To easily find tracks for a search or searches for a track
            $table->index(['search_log_id', 'music_track_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('search_log_tracks');
    }
};
