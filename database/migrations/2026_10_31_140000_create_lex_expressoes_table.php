<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('lex_expressoes', function (Blueprint $table) {
            $table->id();
            $table->string('expressao', 200)->unique();
            $table->string('expressao_limpa', 200);      // Normalizada sem acentos para busca rápida
            $table->string('palavra_final', 60);         // Último token que carrega o fecho da rima
            $table->string('fonetica_rima', 50);        // Chave sonora consoante da última palavra
            $table->string('fonetica_aproximada', 50)->nullable(); // Chave sonora aproximada
            $table->string('fonetica_toante', 30)->nullable(); // Chave sonora toante/asonante
            $table->unsignedTinyInteger('silabas_qtd');  // Métrica poética total da expressão
            $table->text('significado')->nullable();     // Explicação semântica da locução
            $table->text('exemplo_uso')->nullable();      // Frase de exemplo aplicada
            $table->enum('tipo', ['idiomatica', 'giria', 'proverbio', 'locucao'])->default('idiomatica');
            $table->string('regiao', 50)->default('Geral'); // "Nordeste", "Sudeste", "Bahia", etc.
            
            // Índices de alta performance
            $table->index('fonetica_rima');
            $table->index('fonetica_aproximada');
            $table->index('fonetica_toante');
            $table->index('palavra_final');
            $table->index(['fonetica_rima', 'tipo']);
            $table->index(['fonetica_rima', 'regiao']);
        });
    }

    public function down(): void {
        Schema::dropIfExists('lex_expressoes');
    }
};
