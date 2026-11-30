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
        Schema::create('rifa_numeros', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('rifa_id');
            $table->string('numero', 10); // Ex: "001", "123", "999"
            $table->enum('status', ['disponivel', 'reservado', 'vendido'])->default('disponivel');
            $table->datetime('reservado_ate')->nullable();
            $table->unsignedBigInteger('participante_id')->nullable();
            $table->datetime('comprado_em')->nullable();
            $table->foreignId('payment_id')->nullable()->constrained('payments')->onDelete('set null');
            $table->timestamps();
            
            $table->unique(['rifa_id', 'numero']);
            $table->index(['rifa_id', 'status']);
            $table->index('reservado_ate');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifa_numeros');
    }
};