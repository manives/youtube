<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('licenciamento_aceites', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('payment_id');
            $table->unsignedBigInteger('perfil_id')->nullable();
            $table->string('tipo', 30); // 'responsavel' ou 'artista'
            $table->string('nome')->nullable();
            $table->string('documento')->nullable();
            $table->string('email')->nullable();
            $table->string('token', 64)->unique();
            $table->string('status', 30)->default('pending'); // 'pending', 'accepted', 'rejected', 'auto_accepted'
            $table->text('motivo_recusa')->nullable();
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('rejected_at')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->string('hash_aceite', 64)->nullable();
            $table->timestamp('token_invalidated_at')->nullable();
            $table->timestamp('notified_at')->nullable();
            $table->timestamp('licenciante_notified_at')->nullable();
            $table->timestamps();

            $table->foreign('payment_id')->references('id')->on('payments')->onDelete('cascade');
            $table->foreign('perfil_id')->references('id')->on('liberacao_perfis')->onDelete('set null');
            $table->index(['payment_id', 'tipo']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('licenciamento_aceites');
    }
};
