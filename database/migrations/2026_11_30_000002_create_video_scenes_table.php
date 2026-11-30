<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('video_scenes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('video_project_id')->constrained('video_projects')->onDelete('cascade');
            $table->unsignedInteger('order_index');
            $table->string('chapter_title')->nullable();
            $table->longText('narration_text');
            $table->longText('visual_prompt')->nullable();
            $table->enum('transition_type', ['cut', 'crossfade', 'zoom_in', 'zoom_out'])->default('zoom_in');
            $table->string('sfx_cue')->nullable();
            $table->unsignedInteger('duration_ms')->nullable();
            $table->enum('status', ['pending', 'processing', 'completed', 'failed'])->default('pending');
            $table->timestamps();

            $table->index('video_project_id');
            $table->index('order_index');
            $table->index('status');
            $table->unique(['video_project_id', 'order_index']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('video_scenes');
    }
};
