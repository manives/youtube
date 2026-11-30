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
        Schema::create('rifa_galerias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rifa_id')->constrained('rifas')->onDelete('cascade');
            $table->enum('tipo', ['produto', 'problema']); // produto = galeria do prêmio, problema = galeria do problema que será solucionado
            $table->string('arquivo'); // caminho do arquivo
            $table->string('tipo_arquivo'); // imagem ou video
            $table->string('titulo')->nullable(); // título opcional
            $table->text('descricao')->nullable(); // descrição opcional
            $table->integer('ordem')->default(0); // ordem de exibição
            $table->boolean('ativo')->default(true); // se está ativo
            $table->timestamps();
            
            $table->index(['rifa_id', 'tipo', 'ativo']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifa_galerias');
    }
};