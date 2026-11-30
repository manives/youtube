<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\PricingRule;

class PricingRulesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. REGRA PADRÃO (FALLBACK) - Progressiva
        PricingRule::updateOrCreate(
            ['type' => 'progressive', 'priority' => 0],
            [
                'name' => 'Preço Progressivo (Padrão)',
                'is_active' => true,
                'config' => [
                    'basePrice' => 1000,
                    'discountFactor' => 0.85 // 15% de desconto acumulado por item
                ]
            ]
        );

        // 2. REGRA PROMOCIONAL - Bundle (Leve 3, Pague 2)
        PricingRule::updateOrCreate(
            ['type' => 'bundle', 'priority' => 10],
            [
                'name' => 'Promoção Verão: Leve 3, Pague 2',
                'is_active' => true,
                'conditions' => [
                    'minItems' => 3
                ],
                'config' => [
                    'buy' => 2,
                    'get' => 3,
                    'unitPrice' => 1000
                ],
                'start_at' => now(),
                'end_at' => now()->addMonths(1)
            ]
        );

        // 3. REGRA UNITÁRIA - Incentivo (Pague 1, Leve 2)
        PricingRule::updateOrCreate(
            ['type' => 'unit_incentive', 'priority' => 5],
            [
                'name' => 'Incentivo de Entrada',
                'is_active' => true,
                'conditions' => [
                    'maxItems' => 1
                ],
                'config' => [
                    'unitPrice' => 1000
                ]
            ]
        );

        // 4. REGRA PRIMEIRA COMPRA - 25% OFF
        PricingRule::updateOrCreate(
            ['type' => 'first_purchase_discount', 'priority' => 20],
            [
                'name' => 'Bem-vindo! 25% de desconto na primeira compra',
                'is_active' => true,
                'conditions' => [
                    'firstPurchase' => true
                ],
                'config' => [
                    'discountPercent' => 25,
                    'unitPrice' => 1000
                ]
            ]
        );

        // 5. REGRA POR GÊNERO - Sertanejo em Oferta
        PricingRule::updateOrCreate(
            ['type' => 'genre_rule', 'priority' => 15],
            [
                'name' => 'Mês do Sertanejo: 30% OFF',
                'is_active' => true,
                'conditions' => [
                    'genre' => 'Sertanejo'
                ],
                'config' => [
                    'discountPercent' => 30,
                    'unitPrice' => 1000
                ]
            ]
        );
    }
}
