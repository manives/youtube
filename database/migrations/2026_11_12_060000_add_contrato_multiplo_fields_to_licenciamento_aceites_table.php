<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('licenciamento_aceites', function (Blueprint $table) {
            $table->unsignedInteger('contrato_numero')->default(1)->nullable()->after('token_invalidated_at');
            $table->unsignedInteger('total_contratos')->default(1)->nullable()->after('contrato_numero');
        });
    }

    public function down(): void
    {
        Schema::table('licenciamento_aceites', function (Blueprint $table) {
            $table->dropColumn(['contrato_numero', 'total_contratos']);
        });
    }
};
