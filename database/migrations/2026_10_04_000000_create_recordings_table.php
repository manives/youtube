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
        Schema::create('recordings', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->unsignedBigInteger('user_id');
            $table->string('file_name');
            $table->string('original_file_name')->nullable();
            $table->text('storage_path');
            $table->string('mime_type')->default('audio/webm');
            $table->unsignedBigInteger('file_size')->default(0);
            $table->decimal('duration', 10, 2)->default(0.00);
            $table->string('status')->default('ready'); // uploading, ready, failed
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'created_at']);
            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('recordings');
    }
};
