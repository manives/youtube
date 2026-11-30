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
            // Remover a foreign key atual
            $table->dropForeign(['cupom_id']);
            
            // Renomear a coluna
            $table->renameColumn('cupom_id', 'coupon_id');
        });

        // Adicionar a nova foreign key após a renomeação
        Schema::table('payments', function (Blueprint $table) {
            $table->foreign('coupon_id')->references('id')->on('coupons')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // Remover a nova foreign key
            $table->dropForeign(['coupon_id']);
            
            // Renomear a coluna de volta
            $table->renameColumn('coupon_id', 'cupom_id');
        });

        // Adicionar a foreign key original após a renomeação
        Schema::table('payments', function (Blueprint $table) {
            $table->foreign('cupom_id')->references('id')->on('cupons')->onDelete('set null');
        });
    }
};
