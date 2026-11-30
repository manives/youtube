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
        Schema::create('rifa_resultados', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('rifa_id');
            $table->string('numero_sorteado', 10); // Número sorteado pela Loteria Federal
            $table->foreignId('participante_id')->nullable()->constrained('rifa_participantes')->onDelete('set null');
            $table->datetime('sorteado_em');
            $table->string('concurso_loteria'); // Concurso da Loteria Federal usado
            $table->json('dados_loteria'); // Dados completos do resultado da loteria
            $table->string('hash_verificacao'); // Hash para verificação
            $table->text('observacoes')->nullable();
            $table->timestamps();
            
            $table->index(['rifa_id', 'numero_sorteado']);
            $table->index('concurso_loteria');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifa_resultados');
    }
};