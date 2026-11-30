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
        \DB::table('settings')->updateOrInsert(
            ['key' => 'figure_generator_max_levels'],
            [
                'system' => 'figure_generator',
                'value' => '5',
                'description' => 'Número máximo de níveis de sofisticação (régua) do gerador de figuras.',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );

        \DB::table('settings')->updateOrInsert(
            ['key' => 'figure_generator_cost_per_level'],
            [
                'system' => 'figure_generator',
                'value' => '1',
                'description' => 'Custo em créditos por cada nível de sofisticação escolhido.',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        \DB::table('settings')->whereIn('key', ['figure_generator_max_levels', 'figure_generator_cost_per_level'])->delete();
    }
};
