<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::table('settings')->insert([
            'system' => 'financial',
            'key' => 'default_withdrawal_retention_days',
            'value' => '0',
            'description' => 'Período padrão de carência de saque adicional (em dias) aplicado a novos cadastros de compositores e promoters que não possuem uma configuração de retenção de saque explícita em seu perfil.',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('settings')
            ->where('system', 'financial')
            ->where('key', 'default_withdrawal_retention_days')
            ->delete();
    }
};
