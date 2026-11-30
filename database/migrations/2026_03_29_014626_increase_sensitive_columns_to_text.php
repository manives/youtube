<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Aumenta colunas de dados sensíveis para TEXT para acomodar o texto cifrado (AES-256).
     * O texto cifrado é sempre maior que o original (base64 do bloco AES).
     */
    public function up(): void
    {
        // Tabela users
        Schema::table('users', function (Blueprint $table) {
            $table->text('cpf')->nullable()->change();
            $table->text('rg')->nullable()->change();
            $table->text('org_expeditor')->nullable()->change();
            $table->text('data_nascimento')->nullable()->change();
            $table->text('phone')->nullable()->change();
            $table->text('whatsapp')->nullable()->change();
            $table->text('cep')->nullable()->change();
            $table->text('logradouro')->nullable()->change();
            $table->text('numero')->nullable()->change();
            $table->text('complemento')->nullable()->change();
            $table->text('bairro')->nullable()->change();
            $table->text('cidade')->nullable()->change();
        });

        // Tabela payments
        Schema::table('payments', function (Blueprint $table) {
            $table->text('customer_cpf')->nullable()->change();
            $table->text('customer_name')->nullable()->change();
            $table->text('customer_email')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('cpf', 20)->nullable()->change();
            $table->string('rg', 20)->nullable()->change();
            $table->string('org_expeditor', 100)->nullable()->change();
            $table->string('data_nascimento', 20)->nullable()->change();
            $table->string('phone', 30)->nullable()->change();
            $table->string('whatsapp', 30)->nullable()->change();
            $table->string('cep', 10)->nullable()->change();
            $table->string('logradouro', 255)->nullable()->change();
            $table->string('numero', 20)->nullable()->change();
            $table->string('complemento', 100)->nullable()->change();
            $table->string('bairro', 100)->nullable()->change();
            $table->string('cidade', 100)->nullable()->change();
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->string('customer_cpf', 20)->nullable()->change();
            $table->string('customer_name', 255)->nullable()->change();
            $table->string('customer_email', 255)->nullable()->change();
        });
    }
};
