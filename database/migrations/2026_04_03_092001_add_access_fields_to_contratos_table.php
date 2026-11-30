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
        Schema::table('contratos', function (Blueprint $table) {
            // CPF do artista/responsável (criptografado)
            $table->text('artista_cpf')->nullable()->after('artista_nome');
            
            // Token de acesso público (UUID)
            $table->string('acesso_token', 64)->nullable()->unique()->after('arquivo');
            
            // Controle de tentativas e bloqueio (LGPD/Segurança)
            $table->integer('acesso_tentativas')->default(0)->after('acesso_token');
            $table->timestamp('bloqueado_ate')->nullable()->after('acesso_tentativas');
            
            // TTL opcional para o link
            $table->timestamp('token_expiracao')->nullable()->after('bloqueado_ate');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contratos', function (Blueprint $table) {
            $table->dropColumn([
                'artista_cpf',
                'acesso_token',
                'acesso_tentativas',
                'bloqueado_ate',
                'token_expiracao'
            ]);
        });
    }
};
