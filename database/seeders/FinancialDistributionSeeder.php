<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class FinancialDistributionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        // 1. Cadastra Contas no Plano de Contas Físico (ledger_accounts)
        $accounts = [
            [
                'code' => 'GATEWAY_CLEARING',
                'name' => 'Gateway Clearing Account',
                'type' => 'asset',
                'nature' => 'debit',
                'description' => 'Conta clearing transitória para liquidação bruta de adquirentes',
            ],
            [
                'code' => 'AUTHOR_PAYABLE',
                'name' => 'Authors Royalties Payable',
                'type' => 'liability',
                'nature' => 'credit',
                'description' => 'Saldo global provisionado e disponível para repasse aos compositores',
            ],
            [
                'code' => 'PLATFORM_GROSS',
                'name' => 'Platform Gross Intermediation Revenue',
                'type' => 'revenue',
                'nature' => 'credit',
                'description' => 'Receita bruta corporativa de corretagem da plataforma (20% base)',
            ],
            [
                'code' => 'PROMOTER_COMMISSION_PAYABLE',
                'name' => 'Promoters Commission Payable',
                'type' => 'liability',
                'nature' => 'credit',
                'description' => 'Comissão de agenciamento de promotores/managers',
            ],
            [
                'code' => 'TAX_PAYABLE',
                'name' => 'Taxes and Duties Payable',
                'type' => 'liability',
                'nature' => 'credit',
                'description' => 'Provisão de impostos corporativos incidentes sobre serviços',
            ],
            [
                'code' => 'CHARGEBACK_RESERVE',
                'name' => 'Chargeback Reserve Fund',
                'type' => 'asset',
                'nature' => 'debit',
                'description' => 'Fundo reserva de prevenção a chargebacks e disputas de cartões',
            ],
            [
                'code' => 'OPERATIONAL_RESERVE',
                'name' => 'Platform Operational Reserve',
                'type' => 'equity',
                'nature' => 'credit',
                'description' => 'Fundo de contingência operacional e infraestrutura corporativa',
            ],
            [
                'code' => 'CHARITY_PAYABLE',
                'name' => 'Charity ESG Fund',
                'type' => 'liability',
                'nature' => 'credit',
                'description' => 'Provisão de doações e fomento cultural social (ESG)',
            ],
            [
                'code' => 'PLATFORM_NET_REVENUE',
                'name' => 'Platform Net Revenue',
                'type' => 'revenue',
                'nature' => 'credit',
                'description' => 'Receita líquida real final da plataforma (Residual automático)',
            ],
            [
                'code' => 'PLATFORM_REVENUE',
                'name' => 'Platform Revenue',
                'type' => 'revenue',
                'nature' => 'credit',
                'description' => 'Platform Revenue Account',
            ],
            [
                'code' => 'USER_AVAILABLE',
                'name' => 'User Available Balance',
                'type' => 'equity',
                'nature' => 'credit',
                'description' => 'Saldo disponível de usuários da plataforma',
            ],
            [
                'code' => 'USER_PENDING',
                'name' => 'User Pending Balance',
                'type' => 'equity',
                'nature' => 'credit',
                'description' => 'Saldo pendente de liberação de usuários da plataforma',
            ],
            [
                'code' => 'USER_BLOCKED',
                'name' => 'User Blocked Balance',
                'type' => 'equity',
                'nature' => 'credit',
                'description' => 'Saldo bloqueado (quarentena judicial/compliance) de usuários',
            ],
            [
                'code' => 'WITHDRAWAL_HOLD',
                'name' => 'Withdrawal Hold Balance',
                'type' => 'liability',
                'nature' => 'credit',
                'description' => 'Provisão temporária retida para transferências de saques solicitados',
            ],
            [
                'code' => 'REFUND_RESERVE',
                'name' => 'Refund Reserve Fund',
                'type' => 'asset',
                'nature' => 'debit',
                'description' => 'Fundo de reserva para estornos e reembolsos',
            ],
            [
                'code' => 'NET_AFTER_PROMOTER',
                'name' => 'Net After Promoter Base',
                'type' => 'asset',
                'nature' => 'debit',
                'description' => 'Conta clearing transitória pós-comissão de afiliado',
            ],
            [
                'code' => 'REFERRAL_BONUS_PAYABLE',
                'name' => 'Referral Sponsor Bonus Payable',
                'type' => 'liability',
                'nature' => 'credit',
                'description' => 'Repasse de bônus de indicação para o padrinho (sponsor) de um promoter',
            ],
        ];

        foreach ($accounts as $acc) {
            DB::table('ledger_accounts')->updateOrInsert(
                ['code' => $acc['code']],
                array_merge($acc, ['created_at' => now()])
            );
        }

        // 2. Cadastra as Bases Financeiras (financial_distribution_bases)
        $bases = [
            [
                'base_code' => 'GROSS_SALE',
                'name' => 'Gross Sale Base',
                'description' => 'Valor bruto total da venda (100% base inicial)',
            ],
            [
                'base_code' => 'AUTHOR_GROSS',
                'name' => 'Author Gross Share Base',
                'description' => 'Valor total bruto repassado para a coautoria dos compositores',
            ],
            [
                'base_code' => 'PLATFORM_GROSS',
                'name' => 'Platform Gross Share Base',
                'description' => 'Valor bruto corporativo retido pela plataforma para intermediar a transação',
            ],
        ];

        foreach ($bases as $base) {
            DB::table('financial_distribution_bases')->updateOrInsert(
                ['base_code' => $base['base_code']],
                $base
            );
        }

        // 2.5 Cadastra o Conjunto de Regras Inicial
        $ruleSet = DB::table('financial_rule_sets')->where('version', 'v1.0.0')->first();
        if (!$ruleSet) {
            $ruleSetId = DB::table('financial_rule_sets')->insertGetId([
                'name' => 'PLATFORM_DEFAULT',
                'version' => 'v1.0.0',
                'description' => 'Regra padrão inicial da plataforma (Promoter no Bruto, Split no Líquido)',
                'valid_from' => now()->startOfYear(),
                'valid_until' => now()->addYears(10),
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $ruleSetId = $ruleSet->id;
        }

        // Adiciona a base NET_AFTER_PROMOTER que não existia na seed original
        DB::table('financial_distribution_bases')->updateOrInsert(
            ['base_code' => 'NET_AFTER_PROMOTER'],
            [
                'name' => 'Net After Promoter Base',
                'description' => 'Valor líquido após a comissão do afiliado',
            ]
        );

        // 3. Cadastra as Regras Hierárquicas (financial_distribution_rules)
        $rules = [
            // Camada 1: Derivados da GROSS_SALE (100%)
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Comissão de Agenciamento de Promoters/Afiliados',
                'source_base' => 'GROSS_SALE',
                'destination_account' => 'PROMOTER_COMMISSION_PAYABLE',
                'percentage' => '10.00000000',
                'priority' => 1,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Base Líquida (Pós-Promoter)',
                'source_base' => 'GROSS_SALE',
                'destination_account' => 'NET_AFTER_PROMOTER',
                'percentage' => '0.00000000',
                'priority' => 2,
                'is_residual' => true,
                'is_active' => true,
            ],

            // Camada 2: Derivados da NET_AFTER_PROMOTER (Residual)
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Distribuição de Direitos Autorais (Autores)',
                'source_base' => 'NET_AFTER_PROMOTER',
                'destination_account' => 'AUTHOR_PAYABLE',
                'percentage' => '80.00000000',
                'priority' => 1,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Taxa de Intermediação Corporativa (Plataforma)',
                'source_base' => 'NET_AFTER_PROMOTER',
                'destination_account' => 'PLATFORM_GROSS', 
                'percentage' => '0.00000000',
                'priority' => 2,
                'is_residual' => true, 
                'is_active' => true,
            ],

            // Camada 3: Derivados da PLATFORM_GROSS
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Provisão de Impostos de Intermediação',
                'source_base' => 'PLATFORM_GROSS',
                'destination_account' => 'TAX_PAYABLE',
                'percentage' => '10.00000000',
                'priority' => 1,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Fundo Reserva para Chargebacks',
                'source_base' => 'PLATFORM_GROSS',
                'destination_account' => 'CHARGEBACK_RESERVE',
                'percentage' => '3.00000000',
                'priority' => 2,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Provisão de Custos Operacionais',
                'source_base' => 'PLATFORM_GROSS',
                'destination_account' => 'OPERATIONAL_RESERVE',
                'percentage' => '2.00000000',
                'priority' => 3,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Doações Sociais e ESG (Charity)',
                'source_base' => 'PLATFORM_GROSS',
                'destination_account' => 'CHARITY_PAYABLE',
                'percentage' => '5.00000000',
                'priority' => 4,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => (string) Str::uuid(),
                'rule_name' => 'Receita Líquida Real da Plataforma',
                'source_base' => 'PLATFORM_GROSS',
                'destination_account' => 'PLATFORM_NET_REVENUE',
                'percentage' => '0.00000000', // Preenchido automaticamente via residual
                'priority' => 5,
                'is_residual' => true,
                'is_active' => true,
            ],
        ];

        foreach ($rules as $rule) {
            DB::table('financial_distribution_rules')->updateOrInsert(
                [
                    'source_base' => $rule['source_base'],
                    'destination_account' => $rule['destination_account'],
                ],
                array_merge($rule, ['rule_set_id' => $ruleSetId])
            );
        }
    }
}
