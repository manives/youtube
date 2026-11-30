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
        Schema::create('credit_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('order_id')->unique()->nullable(); // PagBank Order ID
            $table->string('reference_id')->unique(); // Our internal reference
            $table->decimal('amount', 10, 2);
            $table->integer('credits');
            $table->enum('status', ['PENDING', 'PAID', 'CANCELLED', 'EXPIRED'])->default('PENDING');
            $table->timestamp('paid_at')->nullable();
            $table->json('payment_data')->nullable(); // Raw response from PagBank
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('credit_payments');
    }
};
