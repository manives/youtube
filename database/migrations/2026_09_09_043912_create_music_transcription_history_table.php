<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('music_transcription_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('music_track_id')->constrained('music_tracks')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('assemblyai_transcript_id')->nullable()->index();
            $table->longText('transcript_text');
            $table->json('transcript_data');                      // segmentos com timestamps
            $table->json('params_used')->nullable();              // modelo, word_boost, prompt
            $table->string('speech_model_used')->nullable();      // ex: universal-3-5-pro
            $table->float('confidence_avg')->nullable();          // 0.0–1.0
            $table->unsignedInteger('word_count')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('music_transcription_history');
    }
};
