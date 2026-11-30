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
        Schema::table('users', function (Blueprint $table) {
            // Fase 1 - Dados Pessoais
            $table->string('nome_completo')->nullable();
            $table->string('nome_artistico')->nullable();
            $table->string('cpf', 14)->nullable()->unique();
            $table->string('rg', 20)->nullable();
            $table->string('org_expeditor', 10)->nullable();
            $table->date('data_nascimento')->nullable();
            $table->string('nacionalidade', 50)->nullable();
            
            // Fase 2 - Endereço
            $table->string('cep', 9)->nullable();
            $table->string('logradouro', 255)->nullable();
            $table->string('numero', 20)->nullable();
            $table->string('complemento', 100)->nullable();
            $table->string('bairro', 100)->nullable();
            $table->string('cidade', 100)->nullable();
            $table->string('estado', 2)->nullable();
            
            // Fase 3 - Contato
            $table->string('whatsapp', 20)->nullable();
            $table->string('redes_sociais', 255)->nullable();
            
            // Campos de controle
            $table->boolean('dados_completos')->default(false);
            $table->timestamp('dados_atualizados_em')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Fase 1 - Dados Pessoais
            $table->dropColumn([
                'nome_completo',
                'nome_artistico', 
                'cpf',
                'rg',
                'org_expeditor',
                'data_nascimento',
                'nacionalidade'
            ]);
            
            // Fase 2 - Endereço
            $table->dropColumn([
                'cep',
                'logradouro',
                'numero',
                'complemento',
                'bairro',
                'cidade',
                'estado'
            ]);
            
            // Fase 3 - Contato
            $table->dropColumn([
                'whatsapp',
                'redes_sociais'
            ]);
            
            // Campos de controle
            $table->dropColumn([
                'dados_completos',
                'dados_atualizados_em'
            ]);
        });
    }
};
