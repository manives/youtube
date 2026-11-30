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
        Schema::create('rifa_participantes', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('rifa_id');
            $table->foreignId('user_id')->nullable()->constrained()->onDelete('set null'); // Usuário da plataforma
            $table->string('nome'); // Nome do participante
            $table->string('email');
            $table->string('telefone');
            $table->string('cpf', 14)->nullable();
            $table->enum('tipo', ['usuario_plataforma', 'participante_externo'])->default('participante_externo');
            $table->string('senha')->nullable(); // Senha específica para login na rifa
            $table->boolean('ativo')->default(true);
            $table->datetime('ultimo_acesso')->nullable();
            $table->timestamps();
            
            $table->index(['rifa_id', 'email']);
            $table->index(['rifa_id', 'telefone']);
            $table->index(['rifa_id', 'tipo']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifa_participantes');
    }
};