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
            $table->foreignId('cupom_id')->nullable()->constrained('cupons')->onDelete('set null');
            $table->decimal('valor_desconto_aplicado', 8, 2)->nullable()->default(0.00);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['cupom_id']);
            $table->dropColumn('cupom_id');
            $table->dropColumn('valor_desconto_aplicado');
        });
    }
};
