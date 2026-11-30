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
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->string('reference_id')->unique();
            $table->string('order_id')->nullable();
            $table->string('customer_name');
            $table->string('customer_email');
            $table->string('customer_cpf');
            $table->decimal('amount', 10, 2);
            $table->string('payment_type');
            $table->string('status')->default('PENDING');
            $table->json('payment_data')->nullable();
            $table->string('qr_code_image')->nullable();
            $table->text('qr_code')->nullable();
            $table->timestamp('expiration_date')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
