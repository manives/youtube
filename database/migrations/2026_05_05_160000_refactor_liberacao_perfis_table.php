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
        Schema::table('liberacao_perfis', function (Blueprint $table) {
            // Dados de Identificação
            $table->string('tipo_pessoa', 2)->default('PF')->after('tipo');
            $table->string('nome_artistico')->nullable()->after('nome');
            $table->string('razao_social')->nullable()->after('nome_artistico');
            $table->string('nome_fantasia')->nullable()->after('razao_social');
            $table->string('cpf', 14)->nullable()->after('nome_fantasia');
            $table->string('cnpj', 18)->nullable()->after('cpf');
            $table->string('rg', 20)->nullable()->after('cnpj');
            $table->string('org_expeditor', 10)->nullable()->after('rg');
            $table->date('data_nascimento')->nullable()->after('org_expeditor');
            
            // Dados de Contato
            $table->string('email')->nullable()->after('data_nascimento');
            $table->string('phone', 20)->nullable()->after('email');
            
            // Endereço
            $table->string('cep', 9)->nullable()->after('phone');
            $table->string('logradouro')->nullable()->after('cep');
            $table->string('numero', 20)->nullable()->after('logradouro');
            $table->string('complemento')->nullable()->after('numero');
            $table->string('bairro', 100)->nullable()->after('complemento');
            $table->string('cidade', 100)->nullable()->after('bairro');
            $table->string('estado', 2)->nullable()->after('cidade');

            // Tornar payload opcional para transição
            $table->longText('payload')->nullable()->change();

            // Índices para busca
            $table->index('cpf');
            $table->index('cnpj');
            $table->index('email');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('liberacao_perfis', function (Blueprint $table) {
            $table->dropColumn([
                'tipo_pessoa',
                'nome_artistico',
                'razao_social',
                'nome_fantasia',
                'cpf',
                'cnpj',
                'rg',
                'org_expeditor',
                'data_nascimento',
                'email',
                'phone',
                'cep',
                'logradouro',
                'numero',
                'complemento',
                'bairro',
                'cidade',
                'estado'
            ]);
            $table->longText('payload')->nullable(false)->change();
        });
    }
};
