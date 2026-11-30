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
        Schema::create('karaoke_scores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('music_track_id')->constrained('music_tracks')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->unsignedTinyInteger('score')->default(0); // 0 a 100
            $table->decimal('rhythm_score', 5, 2)->default(0.00); // 0 a 100
            $table->decimal('pitch_score', 5, 2)->default(0.00); // 0 a 100
            $table->json('details')->nullable(); // Estatísticas da sessão de canto
            $table->timestamps();

            $table->index(['music_track_id', 'score']);
            $table->index(['user_id', 'score']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('karaoke_scores');
    }
};