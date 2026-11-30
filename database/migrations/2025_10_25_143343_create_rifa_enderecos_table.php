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
        Schema::create('rifa_enderecos', function (Blueprint $table) {
            $table->id();
            
            // Relacionamentos
            $table->unsignedBigInteger('rifa_id');
            $table->unsignedBigInteger('participante_id');
            
            // Dados do endereço
            $table->string('cep', 9);
            $table->string('logradouro', 255);
            $table->string('numero', 20);
            $table->string('complemento', 255)->nullable();
            $table->string('bairro', 255);
            $table->string('cidade', 255);
            $table->string('uf', 2);
            $table->text('referencia')->nullable();
            
            // Controle
            $table->boolean('principal')->default(true); // Se é o endereço principal do participante
            $table->boolean('ativo')->default(true);
            
            $table->timestamps();
            
            // Foreign keys
            $table->foreign('rifa_id')->references('id')->on('rifas')->onDelete('cascade');
            $table->foreign('participante_id')->references('id')->on('rifa_participantes')->onDelete('cascade');
            
            // Indexes
            $table->index(['rifa_id', 'participante_id']);
            $table->index(['participante_id', 'principal']);
            $table->index('ativo');
            
            // Unique constraint: apenas um endereço principal por participante por rifa
            $table->unique(['rifa_id', 'participante_id', 'principal'], 'unique_principal_endereco');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifa_enderecos');
    }
};
