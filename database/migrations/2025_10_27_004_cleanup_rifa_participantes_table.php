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
        if (config('database.default') === 'sqlite' || \Illuminate\Support\Facades\DB::getDriverName() === 'sqlite') {
            return;
        }

        Schema::table('rifa_participantes', function (Blueprint $table) {
            // Remover campos que agora estão na tabela participantes
            $table->dropColumn('nome');
            $table->dropColumn('email');
            $table->dropColumn('telefone');
            $table->dropColumn('cpf');
            $table->dropColumn('foto');
            $table->dropColumn('senha');
            $table->dropColumn('ativo');
            $table->dropColumn('tipo');
            $table->dropColumn('token_recuperacao');
            $table->dropColumn('token_expiracao');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifa_participantes', function (Blueprint $table) {
            // Recriar campos (sem os dados originais)
            $table->string('nome')->nullable();
            $table->string('email')->nullable();
            $table->string('telefone')->nullable();
            $table->string('cpf', 14)->nullable();
            $table->string('foto')->nullable();
            $table->string('senha')->nullable();
            $table->boolean('ativo')->default(true);
            $table->enum('tipo', ['usuario_plataforma', 'participante_externo'])->default('participante_externo');
            $table->string('token_recuperacao')->nullable();
            $table->timestamp('token_expiracao')->nullable();
        });
    }
};

