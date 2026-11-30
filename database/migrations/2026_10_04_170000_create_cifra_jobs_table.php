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
        Schema::create('cifra_jobs', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->unsignedBigInteger('track_id')->nullable();
            $table->string('title')->nullable();
            $table->string('original_filename');
            $table->text('original_path')->nullable();
            $table->text('audio_url')->nullable();
            $table->text('subtitle_path')->nullable();
            $table->longText('subtitle_text')->nullable();
            $table->boolean('auto_transcribe')->default(true);
            $table->string('mode')->default('accurate');
            $table->string('display_mode')->default('simple');
            $table->string('forced_key')->nullable();
            $table->string('job_type')->default('analyze'); // 'analyze' | 'harmonize'
            $table->json('melody_notes')->nullable();
            $table->float('bpm')->nullable();
            $table->string('status')->default('pending'); // pending, downloading, processing, uploading, completed, failed
            $table->unsignedInteger('progress')->default(0);
            $table->string('status_message')->nullable();
            $table->string('worker_id')->nullable();
            $table->text('output_dir')->nullable();
            $table->longText('result_data')->nullable();
            $table->longText('transcription_data')->nullable();
            $table->text('error_message')->nullable();
            $table->unsignedInteger('attempts')->default(0);
            $table->unsignedInteger('max_attempts')->default(3);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index('user_id');
            $table->index('track_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('cifra_jobs');
    }
};
