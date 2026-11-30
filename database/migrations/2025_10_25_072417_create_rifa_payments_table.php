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
        Schema::create('rifa_payments', function (Blueprint $table) {
            $table->id();
            $table->string('reference_id')->unique();
            $table->string('order_id')->nullable();
            $table->string('customer_name');
            $table->string('customer_email');
            $table->string('customer_cpf');
            $table->decimal('amount', 10, 2);
            $table->string('payment_type')->default('pix');
            $table->string('status')->default('PENDING');
            $table->json('payment_data')->nullable();
            $table->string('qr_code_image')->nullable();
            $table->text('qr_code')->nullable();
            $table->timestamp('expiration_date')->nullable();
            $table->timestamp('paid_at')->nullable();
            
            // Relacionamentos
            $table->unsignedBigInteger('rifa_id');
            $table->unsignedBigInteger('participante_id');
            $table->json('numeros_selecionados'); // Array dos números comprados
            
            // Endereço de entrega
            $table->json('endereco_entrega')->nullable();
            
            $table->timestamps();
            
            // Foreign keys
            $table->foreign('rifa_id')->references('id')->on('rifas')->onDelete('cascade');
            $table->foreign('participante_id')->references('id')->on('rifa_participantes')->onDelete('cascade');
            
            // Indexes
            $table->index(['rifa_id', 'participante_id']);
            $table->index('status');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifa_payments');
    }
};
