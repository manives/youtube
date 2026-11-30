<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AuditionFinancialRulesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        // 0. Cadastra a Conta Transitória de Audição no Plano de Contas Físico (ledger_accounts)
        $accounts = [
            [
                'code' => 'AUDITION_NET_AFTER_PROMOTER',
                'name' => 'Audition Net After Promoter Base',
                'type' => 'asset',
                'nature' => 'debit',
                'description' => 'Conta clearing transitória pós-comissão de afiliado para audições',
            ],
        ];

        foreach ($accounts as $acc) {
            DB::table('ledger_accounts')->updateOrInsert(
                ['code' => $acc['code']],
                array_merge($acc, ['created_at' => now()])
            );
        }

        // 1. Cadastra as Bases Financeiras de Audição
        $bases = [
            [
                'base_code' => 'AUDITION_GROSS_SALE',
                'name' => 'Audition Gross Sale Base',
                'description' => 'Valor bruto total da audição (100% base inicial)',
            ],
            [
                'base_code' => 'AUDITION_NET_AFTER_PROMOTER',
                'name' => 'Audition Net After Promoter Base',
                'description' => 'Valor líquido da audição após a comissão do afiliado',
            ],
        ];

        foreach ($bases as $base) {
            DB::table('financial_distribution_bases')->updateOrInsert(
                ['base_code' => $base['base_code']],
                $base
            );
        }

        // 2. Cadastra as Regras Hierárquicas de Audição
        $rules = [
            // Camada 1: Derivados da AUDITION_GROSS_SALE (100%)
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Comissão de Agenciamento de Promoters/Afiliados (Audição)',
                'source_base' => 'AUDITION_GROSS_SALE',
                'destination_account' => 'PROMOTER_COMMISSION_PAYABLE',
                'percentage' => '10.00000000',
                'priority' => 1,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Base Líquida de Audição (Pós-Promoter)',
                'source_base' => 'AUDITION_GROSS_SALE',
                'destination_account' => 'AUDITION_NET_AFTER_PROMOTER',
                'percentage' => '0.00000000',
                'priority' => 2,
                'is_residual' => true,
                'is_active' => true,
            ],

            // Camada 2: Derivados da AUDITION_NET_AFTER_PROMOTER (Residual)
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Distribuição de Direitos Autorais de Audição (Autores - 20%)',
                'source_base' => 'AUDITION_NET_AFTER_PROMOTER',
                'destination_account' => 'AUTHOR_PAYABLE',
                'percentage' => '20.00000000',
                'priority' => 1,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Taxa de Intermediação de Audição (Plataforma - Residual)',
                'source_base' => 'AUDITION_NET_AFTER_PROMOTER',
                'destination_account' => 'PLATFORM_GROSS', 
                'percentage' => '0.00000000',
                'priority' => 2,
                'is_residual' => true, 
                'is_active' => true,
            ]
        ];

        foreach ($rules as $rule) {
            DB::table('financial_distribution_rules')->updateOrInsert(
                [
                    'source_base' => $rule['source_base'],
                    'destination_account' => $rule['destination_account']
                ],
                $rule
            );
        }
    }
}
