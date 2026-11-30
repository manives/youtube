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
        Schema::create('contratos', function (Blueprint $table) {
            $table->id();
            $table->string('titulo')->comment('Título da música/obra');
            $table->string('cedente_nome')->comment('Nome do cedente');
            $table->string('artista_nome')->comment('Nome do artista');
            $table->string('tipo_liberacao')->comment('Tipo de liberação');
            $table->decimal('percentual', 5, 2)->comment('Percentual da obra cedido');
            $table->integer('vigencia')->comment('Vigência da liberação em meses');
            $table->string('arquivo')->comment('Nome do arquivo do contrato');
            $table->foreignId('pagamento_id')->nullable()->constrained('pagamentos')->onDelete('set null')->comment('ID do pagamento associado');
            $table->json('dados_adicionais')->nullable()->comment('Dados adicionais do contrato');
            $table->boolean('is_demo')->default(false)->comment('Indica se é um contrato de demonstração');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('contratos');
    }
};
