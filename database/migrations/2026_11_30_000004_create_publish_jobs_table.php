<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('publish_jobs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('video_project_id')->constrained('video_projects')->onDelete('cascade');
            $table->foreignId('youtube_channel_id')->constrained('youtube_channels')->onDelete('cascade');
            $table->string('youtube_video_id')->nullable();
            $table->string('youtube_url')->nullable();
            $table->timestamp('scheduled_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->enum('privacy_status', ['private', 'unlisted', 'public'])->default('private');
            $table->enum('status', ['queued', 'uploading', 'processing_youtube', 'completed', 'failed'])->default('queued');
            $table->unsignedInteger('quota_cost')->default(1600);
            $table->longText('error_log')->nullable();
            $table->timestamps();

            $table->index('video_project_id');
            $table->index('youtube_channel_id');
            $table->index('status');
            $table->unique('youtube_video_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('publish_jobs');
    }
};
