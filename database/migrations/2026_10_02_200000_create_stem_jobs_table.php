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
        Schema::create('stem_jobs', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->unsignedBigInteger('music_id')->nullable();
            $table->string('original_filename');
            $table->text('original_path');
            $table->text('audio_url')->nullable();
            $table->string('status')->default('pending'); // pending, downloading, processing, uploading, completed, failed
            $table->unsignedInteger('progress')->default(0);
            $table->string('status_message')->nullable();
            $table->string('worker_id')->nullable();
            $table->string('model')->default('htdemucs');
            $table->text('stems_path')->nullable();
            $table->json('stems')->nullable();
            $table->text('zip_path')->nullable();
            $table->text('zip_url')->nullable();
            $table->text('error_message')->nullable();
            $table->unsignedInteger('attempts')->default(0);
            $table->unsignedInteger('max_attempts')->default(3);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index('user_id');
            $table->index('music_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('stem_jobs');
    }
};
