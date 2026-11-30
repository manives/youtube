<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('video_projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('youtube_channel_id')->nullable()->constrained('youtube_channels')->onDelete('set null');
            $table->string('title');
            $table->string('topic');
            $table->string('niche')->nullable();
            $table->enum('format', ['longform', 'short'])->default('longform');
            $table->unsignedInteger('target_duration_sec')->default(600);
            $table->string('voice_id')->nullable();
            $table->string('bgm_style')->nullable();
            $table->enum('status', [
                'draft',
                'generating_script',
                'generating_assets',
                'ready_to_render',
                'rendering',
                'rendered',
                'publishing',
                'published',
                'failed',
            ])->default('draft');
            $table->json('seo_metadata')->nullable(); // title, description, tags, chapters, made_for_kids, contains_synthetic_media
            $table->longText('error_message')->nullable();
            $table->timestamps();

            $table->index('user_id');
            $table->index('youtube_channel_id');
            $table->index('status');
            $table->index('format');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('video_projects');
    }
};
