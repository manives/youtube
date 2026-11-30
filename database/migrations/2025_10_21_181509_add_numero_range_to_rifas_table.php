<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('rifas', function (Blueprint $table) {
            $table->integer('numero_inicio')->default(0)->after('total_numeros');
            $table->integer('numero_fim')->nullable()->after('numero_inicio');
        });
        
        // Atualizar rifas existentes para usar range padrão
        DB::table('rifas')->update([
            'numero_inicio' => 0,
            'numero_fim' => DB::raw('total_numeros - 1')
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifas', function (Blueprint $table) {
            $table->dropColumn(['numero_inicio', 'numero_fim']);
        });
    }
};