<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media_assets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('video_project_id')->constrained('video_projects')->onDelete('cascade');
            $table->foreignId('video_scene_id')->nullable()->constrained('video_scenes')->onDelete('cascade');
            $table->enum('type', [
                'tts_audio',
                'bgm_audio',
                'sfx_audio',
                'scene_image',
                'scene_clip',
                'subtitle_srt',
                'thumbnail',
                'final_video',
            ]);
            $table->string('storage_disk');
            $table->string('storage_path');
            $table->string('content_hash')->index(); // SHA-256 para idempotência
            $table->string('provider')->nullable();
            $table->unsignedInteger('duration_ms')->nullable();
            $table->bigInteger('file_size_bytes')->nullable();
            $table->json('meta_json')->nullable();
            $table->timestamps();

            $table->index('video_project_id');
            $table->index('video_scene_id');
            $table->index('type');
            $table->unique(['video_project_id', 'type', 'content_hash']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media_assets');
    }
};
