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
        Schema::create('rifa_compras', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('rifa_id');
            $table->foreignId('participante_id')->constrained('rifa_participantes')->onDelete('cascade');
            $table->foreignId('payment_id')->constrained('payments')->onDelete('cascade');
            $table->json('numeros'); // Array dos números comprados
            $table->decimal('valor_total', 10, 2);
            $table->enum('status', ['pendente', 'pago', 'cancelado', 'reembolsado'])->default('pendente');
            $table->datetime('reservado_ate')->nullable(); // Tempo limite para pagamento
            $table->text('observacoes')->nullable();
            $table->timestamps();
            
            $table->index(['rifa_id', 'status']);
            $table->index(['participante_id', 'status']);
            $table->index('reservado_ate');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifa_compras');
    }
};