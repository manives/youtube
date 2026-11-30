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
        if (config('database.default') === 'sqlite' || DB::getDriverName() === 'sqlite') {
            return;
        }

        // Primeiro, atualizar valores inválidos para valores numéricos válidos
        DB::table('rifas')->where('sbt_background_size', 'cover')->update([
            'sbt_background_size' => '600'
        ]);
        
        DB::table('rifas')->where('sbt_background_size', 'contain')->update([
            'sbt_background_size' => '600'
        ]);
        
        DB::table('rifas')->where('sbt_background_size', 'auto')->update([
            'sbt_background_size' => '600'
        ]);
        
        // Converter valores que não são números para 600
        DB::table('rifas')->whereRaw('sbt_background_size NOT REGEXP "^[0-9]+$"')->update([
            'sbt_background_size' => '600'
        ]);
        
        // Garantir que valores estejam dentro do range 200-1000
        DB::table('rifas')->whereRaw('CAST(sbt_background_size AS UNSIGNED) < 200')->update([
            'sbt_background_size' => '200'
        ]);
        
        DB::table('rifas')->whereRaw('CAST(sbt_background_size AS UNSIGNED) > 1000')->update([
            'sbt_background_size' => '1000'
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Reverter para valores originais se necessário
        DB::table('rifas')->where('sbt_background_size', '600')->update([
            'sbt_background_size' => 'cover'
        ]);
    }
};