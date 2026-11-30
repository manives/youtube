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
        // Add the referral settings
        DB::table('settings')->insert([
            [
                'system' => 'financial',
                'key' => 'referral_system_enabled',
                'value' => '1',
                'description' => 'Ativa ou desativa a bonificação para padrinhos de promoters (0 ou 1).',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'system' => 'financial',
                'key' => 'referral_bonus_percentage',
                'value' => '5.00',
                'description' => 'Percentual da comissão do promoter que será repassado ao seu padrinho (ex: 5.00).',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'system' => 'financial',
                'key' => 'referral_validity_months',
                'value' => '12',
                'description' => 'Validade do bônus de indicação em meses (a partir da data de cadastro da indicação).',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('settings')
            ->whereIn('key', [
                'referral_system_enabled',
                'referral_bonus_percentage',
                'referral_validity_months'
            ])
            ->delete();
    }
};
