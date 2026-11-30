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
        Schema::table('payments', function (Blueprint $table) {
            $table->decimal('gateway_fee_amount', 10, 2)->nullable()->after('amount');
            $table->decimal('gateway_fee_percentage', 5, 2)->nullable()->after('gateway_fee_amount');
            $table->decimal('net_amount', 10, 2)->nullable()->after('gateway_fee_percentage');
        });
        
        Schema::table('credit_payments', function (Blueprint $table) {
            $table->decimal('gateway_fee_amount', 10, 2)->nullable()->after('amount');
            $table->decimal('gateway_fee_percentage', 5, 2)->nullable()->after('gateway_fee_amount');
            $table->decimal('net_amount', 10, 2)->nullable()->after('gateway_fee_percentage');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['gateway_fee_amount', 'gateway_fee_percentage', 'net_amount']);
        });
        
        Schema::table('credit_payments', function (Blueprint $table) {
            $table->dropColumn(['gateway_fee_amount', 'gateway_fee_percentage', 'net_amount']);
        });
    }
};
