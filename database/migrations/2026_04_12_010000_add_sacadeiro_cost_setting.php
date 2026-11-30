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
        DB::table('settings')->updateOrInsert(
            ['key' => 'sacadeiro_analysis_cost', 'system' => 'hitmaker'],
            [
                'value' => '2',
                'description' => 'Custo em créditos para realizar uma análise de sacada no Sacadeiro',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );

        // Limpar cache para garantir que o novo valor seja lido
        cache()->forget('setting_hitmaker_sacadeiro_analysis_cost');
        cache()->forget('setting_sacadeiro_analysis_cost');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('settings')->where('key', 'sacadeiro_analysis_cost')->delete();
    }
};
