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
        // Atualizar valores padrão para padrões sem costura
        DB::table('rifas')->whereNull('sbt_background_repeat')->update([
            'sbt_background_repeat' => 'repeat'
        ]);
        
        DB::table('rifas')->whereNull('sbt_background_position')->update([
            'sbt_background_position' => '0 0'
        ]);
        
        // Atualizar também registros existentes que podem ter valores inadequados
        DB::table('rifas')->where('sbt_background_repeat', 'no-repeat')->update([
            'sbt_background_repeat' => 'repeat'
        ]);
        
        DB::table('rifas')->where('sbt_background_position', 'center')->update([
            'sbt_background_position' => '0 0'
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Reverter para valores anteriores
        DB::table('rifas')->where('sbt_background_repeat', 'repeat')->update([
            'sbt_background_repeat' => 'no-repeat'
        ]);
        
        DB::table('rifas')->where('sbt_background_position', '0 0')->update([
            'sbt_background_position' => 'center'
        ]);
    }
};