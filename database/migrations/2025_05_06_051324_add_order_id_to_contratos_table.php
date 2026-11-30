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
        Schema::table('contratos', function (Blueprint $table) {
            $table->string('order_id')->nullable()->after('pagamento_id');
            
            // Tornar pagamento_id nullable para permitir que seja nulo
            // quando o pagamento é feito através do modelo Payment
            $table->foreignId('pagamento_id')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contratos', function (Blueprint $table) {
            $table->dropColumn('order_id');
            // Reverter pagamento_id para não nulo se necessário
        });
    }
};
