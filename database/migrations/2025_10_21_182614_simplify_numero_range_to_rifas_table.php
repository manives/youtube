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
        // Adicionar campo tipo_range
        Schema::table('rifas', function (Blueprint $table) {
            $table->string('tipo_range', 10)->default('000-999')->after('total_numeros');
        });
        
        // Atualizar rifas existentes baseado no numero_inicio e numero_fim
        DB::table('rifas')->where('numero_inicio', 0)->where('numero_fim', 99)->update([
            'tipo_range' => '00-99'
        ]);
        
        DB::table('rifas')->where('numero_inicio', 0)->where('numero_fim', 999)->update([
            'tipo_range' => '000-999'
        ]);
        
        DB::table('rifas')->where('numero_inicio', 0)->where('numero_fim', 9999)->update([
            'tipo_range' => '0000-9999'
        ]);
        
        // Para outras combinações, usar padrão 000-999
        DB::table('rifas')->whereNull('tipo_range')->update([
            'tipo_range' => '000-999'
        ]);
        
        // Remover campos antigos
        Schema::table('rifas', function (Blueprint $table) {
            $table->dropColumn(['numero_inicio', 'numero_fim']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Adicionar campos antigos de volta
        Schema::table('rifas', function (Blueprint $table) {
            $table->integer('numero_inicio')->default(0)->after('total_numeros');
            $table->integer('numero_fim')->nullable()->after('numero_inicio');
        });
        
        // Atualizar valores baseado no tipo_range
        DB::table('rifas')->where('tipo_range', '00-99')->update([
            'numero_inicio' => 0,
            'numero_fim' => 99
        ]);
        
        DB::table('rifas')->where('tipo_range', '000-999')->update([
            'numero_inicio' => 0,
            'numero_fim' => 999
        ]);
        
        DB::table('rifas')->where('tipo_range', '0000-9999')->update([
            'numero_inicio' => 0,
            'numero_fim' => 9999
        ]);
        
        // Remover campo tipo_range
        Schema::table('rifas', function (Blueprint $table) {
            $table->dropColumn('tipo_range');
        });
    }
};