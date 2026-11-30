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
        Schema::create('rifas', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique(); // Ex: ajudandobelinha
            $table->string('titulo');
            $table->text('descricao')->nullable();
            $table->string('premio');
            $table->decimal('valor_numero', 10, 2);
            $table->integer('total_numeros'); // Ex: 1000 números (000 a 999)
            $table->integer('numeros_disponiveis');
            $table->datetime('data_inicio');
            $table->datetime('data_fim');
            $table->datetime('data_sorteio');
            $table->string('concurso_loteria'); // Concurso da Loteria Federal
            $table->enum('status', ['rascunho', 'ativa', 'pausada', 'finalizada', 'sorteada'])->default('rascunho');
            $table->string('imagem_premio')->nullable();
            $table->text('regras')->nullable();
            $table->text('configuracoes')->nullable(); // JSON para configurações específicas
            $table->timestamps();
            
            $table->index(['slug', 'status']);
            $table->index('data_sorteio');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifas');
    }
};