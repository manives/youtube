<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('youtube_channels', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('channel_id')->unique(); // ID do canal do YouTube
            $table->string('channel_title');
            $table->string('thumbnail_url')->nullable();
            $table->longText('access_token')->nullable(); // criptografado
            $table->longText('refresh_token')->nullable(); // criptografado
            $table->timestamp('token_expires_at')->nullable();
            $table->string('default_language')->default('pt-BR');
            $table->string('default_category_id')->nullable();
            $table->enum('default_privacy', ['private', 'unlisted', 'public'])->default('private');
            $table->timestamps();

            $table->index('user_id');
            $table->index('channel_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('youtube_channels');
    }
};
