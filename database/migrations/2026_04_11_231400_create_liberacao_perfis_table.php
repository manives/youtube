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
        Schema::create('liberacao_perfis', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('tipo'); // artista, responsavel, cedente
            $table->string('nome');
            $table->longText('payload')->comment('JSON blob criptografado com dados do perfil');
            $table->timestamps();

            // Índices para busca rápida
            $table->index(['user_id', 'tipo']);
            $table->index('nome');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('liberacao_perfis');
    }
};
