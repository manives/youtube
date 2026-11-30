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
        Schema::create('video_generations', function (Blueprint $table) {
            $table->id();
            $table->string('browser_id'); // Identificador único do navegador
            $table->string('user_agent')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('music_name')->nullable(); // Nome da música
            $table->string('phone')->nullable(); // Telefone de contato
            $table->timestamps();
            
            // Índice para browser_id (apenas uma vez, com nome customizado)
            $table->index('browser_id', 'idx_video_generations_browser_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('video_generations');
    }
};
