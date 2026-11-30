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
        Schema::create('pagamentos', function (Blueprint $table) {
            $table->id();
            $table->string('order_id')->unique()->nullable()->comment('ID da ordem no gateway de pagamento');
            $table->string('reference')->unique()->comment('Código de referência do pagamento');
            $table->enum('type', ['pix', 'credit_card'])->comment('Tipo de pagamento');
            $table->decimal('amount', 10, 2)->comment('Valor do pagamento');
            $table->string('status')->default('WAITING_PAYMENT')->comment('Status do pagamento');
            $table->string('customer_name')->comment('Nome do cliente');
            $table->string('customer_email')->comment('Email do cliente');
            $table->string('customer_cpf')->comment('CPF do cliente');
            $table->timestamp('expires_at')->nullable()->comment('Data de expiração do pagamento');
            $table->json('response_data')->nullable()->comment('Dados de resposta do gateway');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pagamentos');
    }
};
