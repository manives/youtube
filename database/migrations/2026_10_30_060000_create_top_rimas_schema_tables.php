<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        // 1. Lemas Canônicos (Dicionário Aberto + Gírias / Regionalismos)
        Schema::create('lex_lemas', function (Blueprint $table) {
            $table->id();
            $table->string('termo', 100)->unique();
            $table->string('pos', 30)->nullable(); // Substantivo, verbo, adjetivo...
            $table->string('regiao', 50)->nullable(); // Ex: "Nordeste", "Geral", "Centro-Oeste"
            $table->boolean('is_coloquial')->default(false); // Gírias e expressões regionais
            $table->mediumText('definicao')->nullable();
            $table->text('etimologia')->nullable();
            
            $table->index('termo');
            $table->index('regiao');
            $table->index('is_coloquial');
        });

        // 2. Formas Flexionadas, Rimas e Métrica
        Schema::create('lex_flexoes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lema_id')->constrained('lex_lemas')->cascadeOnDelete();
            $table->string('termo_flexionado', 100);
            $table->string('termo_limpo', 100);          // Minúsculo, sem acentos nem ç
            $table->string('fonetica_rima', 50);         // Rima perfeita (vogal tônica até o fim)
            $table->string('fonetica_toante', 30)->nullable(); // Rima asonante (esqueleto vocálico)
            $table->unsignedTinyInteger('silabas_qtd');   // Contagem poética
            $table->string('info_gramatical', 80)->nullable(); // Tempo verbal, plural, etc.

            // Índices de alta performance (< 10ms)
            $table->index('termo_limpo');
            $table->index('fonetica_rima');
            $table->index('fonetica_toante');
            $table->index(['fonetica_rima', 'silabas_qtd']);
            $table->index(['lema_id', 'fonetica_rima']);
            $table->unique(['lema_id', 'termo_flexionado'], 'uk_lema_flexao');
        });

        // 3. Grafo de Relações Semânticas (OpenWordNet-PT)
        Schema::create('lex_relacoes_semanticas', function (Blueprint $table) {
            $table->foreignId('lema_origem_id')->constrained('lex_lemas')->cascadeOnDelete();
            $table->foreignId('lema_destino_id')->constrained('lex_lemas')->cascadeOnDelete();
            $table->enum('tipo_relacao', ['sinonimo', 'antonimo']);

            $table->primary(['lema_origem_id', 'lema_destino_id', 'tipo_relacao'], 'pk_lex_relacoes');
            $table->index(['lema_origem_id', 'tipo_relacao'], 'idx_lex_rel_origem');
        });
    }

    public function down(): void {
        Schema::dropIfExists('lex_relacoes_semanticas');
        Schema::dropIfExists('lex_flexoes');
        Schema::dropIfExists('lex_lemas');
    }
};
