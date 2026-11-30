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
        Schema::create('topmidia_video_jobs', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->unsignedBigInteger('track_id');
            $table->unsignedBigInteger('user_id')->nullable();
            $table->string('composer_id')->default('principal');
            $table->string('format')->default('9:16');
            $table->unsignedInteger('duration')->default(15);
            $table->string('status')->default('pending'); // pending, processing, completed, failed
            $table->longText('settings')->nullable(); // JSON com todas as configurações do vídeo
            $table->text('output_url')->nullable();
            $table->text('output_path')->nullable();
            $table->string('worker_id')->nullable();
            $table->text('error_message')->nullable();
            $table->unsignedInteger('attempts')->default(0);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index('track_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('topmidia_video_jobs');
    }
};
