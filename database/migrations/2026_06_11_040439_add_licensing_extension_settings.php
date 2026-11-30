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
            [
                'system' => 'licensing',
                'key' => 'licensing_extension_name',
                'value' => 'Estender Licenciamento',
                'description' => 'Nome do produto de extensão de licenciamento',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'system' => 'licensing',
                'key' => 'licensing_extension_prices',
                'value' => json_encode(['3' => 50000, '6' => 70000, '9' => 90000, '12' => 100000]),
                'description' => 'Preços em centavos para extensão em meses',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'system' => 'licensing',
                'key' => 'licensing_exclusivity_name',
                'value' => 'Conversão de Exclusividade',
                'description' => 'Nome do produto de conversão em exclusividade',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'system' => 'licensing',
                'key' => 'licensing_exclusivity_price',
                'value' => '1000000',
                'description' => 'Preço em centavos para conversão de exclusividade',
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
        DB::table('settings')->where('system', 'licensing')->whereIn('key', [
            'licensing_extension_name',
            'licensing_extension_prices',
            'licensing_exclusivity_name',
            'licensing_exclusivity_price',
        ])->delete();
    }
};
