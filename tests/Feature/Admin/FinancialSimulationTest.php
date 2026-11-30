<?php

namespace Tests\Feature\Admin;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Financial\LedgerJournalEntry;

class FinancialSimulationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Limpa e inicializa tabelas necessárias
        DB::table('ledger_accounts')->delete();
        DB::table('financial_distribution_bases')->delete();
        DB::table('financial_distribution_rules')->delete();

        // 1. Cria Ledger Accounts
        $accounts = [
            ['code' => 'GATEWAY_CLEARING', 'name' => 'Gateway Clearing Account', 'type' => 'asset', 'nature' => 'debit'],
            ['code' => 'AUTHOR_PAYABLE', 'name' => 'Authors Royalties Payable', 'type' => 'liability', 'nature' => 'credit'],
            ['code' => 'PLATFORM_GROSS', 'name' => 'Platform Gross Intermediation Revenue', 'type' => 'revenue', 'nature' => 'credit'],
            ['code' => 'PROMOTER_COMMISSION_PAYABLE', 'name' => 'Promoters Commission Payable', 'type' => 'liability', 'nature' => 'credit'],
            ['code' => 'TAX_PAYABLE', 'name' => 'Taxes and Duties Payable', 'type' => 'liability', 'nature' => 'credit'],
            ['code' => 'CHARGEBACK_RESERVE', 'name' => 'Chargeback Reserve Fund', 'type' => 'asset', 'nature' => 'debit'],
            ['code' => 'OPERATIONAL_RESERVE', 'name' => 'Platform Operational Reserve', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'CHARITY_PAYABLE', 'name' => 'Charity ESG Fund', 'type' => 'liability', 'nature' => 'credit'],
            ['code' => 'PLATFORM_NET_REVENUE', 'name' => 'Platform Net Revenue', 'type' => 'revenue', 'nature' => 'credit'],
        ];

        foreach ($accounts as $acc) {
            DB::table('ledger_accounts')->insert(array_merge($acc, ['created_at' => now()]));
        }

        // 2. Cria Bases Financeiras
        $bases = [
            ['base_code' => 'GROSS_SALE', 'name' => 'Gross Sale Base', 'description' => 'Valor bruto total da venda (100% base inicial)'],
            ['base_code' => 'AUTHOR_GROSS', 'name' => 'Author Gross Share Base', 'description' => 'Valor total bruto repassado para a coautoria dos compositores'],
            ['base_code' => 'PLATFORM_GROSS', 'name' => 'Platform Gross Share Base', 'description' => 'Valor bruto corporativo retido pela plataforma para intermediar a transação'],
        ];

        foreach ($bases as $base) {
            DB::table('financial_distribution_bases')->insert($base);
        }

        // 3. Cadastra Regras Contratuais Básicas
        $rules = [
            [
                'rule_uuid' => 'rule-1-auth',
                'rule_name' => 'Royalties Autores',
                'source_base' => 'GROSS_SALE',
                'destination_account' => 'AUTHOR_PAYABLE',
                'percentage' => '80.00000000',
                'priority' => 1,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => 'rule-2-platform-gross',
                'rule_name' => 'Plataforma Gross',
                'source_base' => 'GROSS_SALE',
                'destination_account' => 'PLATFORM_GROSS',
                'percentage' => '20.00000000',
                'priority' => 2,
                'is_residual' => true,
                'is_active' => true,
            ],
            [
                'rule_uuid' => 'rule-3-tax',
                'rule_name' => 'Tributação',
                'source_base' => 'PLATFORM_GROSS',
                'destination_account' => 'TAX_PAYABLE',
                'percentage' => '10.00000000',
                'priority' => 1,
                'is_residual' => false,
                'is_active' => true,
            ],
            [
                'rule_uuid' => 'rule-4-platform-net',
                'rule_name' => 'Plataforma Net Residual',
                'source_base' => 'PLATFORM_GROSS',
                'destination_account' => 'PLATFORM_NET_REVENUE',
                'percentage' => '0.00000000',
                'priority' => 2,
                'is_residual' => true,
                'is_active' => true,
            ],
        ];

        foreach ($rules as $rule) {
            DB::table('financial_distribution_rules')->insert($rule);
        }

        // Cria usuários e carteiras sistêmicas exigidas para evitar colisões de ID e violar chaves estrangeiras
        DB::table('users')->insert([
            [
                'id' => 1,
                'name' => 'Gateway Clearing User',
                'email' => 'clearing@compositortop.local',
                'password' => bcrypt('password'),
                'name_normalizado' => 'gateway clearing user',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => 2,
                'name' => 'Platform Corporate User',
                'email' => 'platform@compositortop.local',
                'password' => bcrypt('password'),
                'name_normalizado' => 'platform corporate user',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ]);

        DB::table('wallets')->insert([
            [
                'user_id' => 1,
                'available_balance' => '0.00000000',
                'pending_balance' => '0.00000000',
                'blocked_balance' => '0.00000000',
            ],
            [
                'user_id' => 2,
                'available_balance' => '0.00000000',
                'pending_balance' => '0.00000000',
                'blocked_balance' => '0.00000000',
            ]
        ]);
    }

    /**
     * Auxiliar de criação de usuário administrador para bypass de middleware.
     */
    private function createAdminUser(): User
    {
        $user = User::factory()->create(['id' => 999]);

        // Cria o papel admin
        $adminRoleId = DB::table('roles')->insertGetId([
            'name' => 'Admin',
            'slug' => 'admin',
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Vincula a role de admin ao usuário
        DB::table('user_role')->insert([
            'user_id' => $user->id,
            'role_id' => $adminRoleId,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    /**
     * Garante que usuários não autenticados são bloqueados.
     */
    public function test_guest_user_cannot_access_financial_simulation(): void
    {
        $response = $this->get(route('admin.financeiro.simulador-auditoria.index'));
        $response->assertRedirect('/login');
    }

    /**
     * Garante que usuários normais (não-administradores) são barrados.
     */
    public function test_regular_user_cannot_access_financial_simulation(): void
    {
        $regularUser = User::factory()->create();

        $response = $this->actingAs($regularUser)->get(route('admin.financeiro.simulador-auditoria.index'));
        $response->assertStatus(403);
    }

    /**
     * Garante que administradores conseguem carregar a view do Simulador.
     */
    public function test_admin_user_can_access_financial_simulation_dashboard(): void
    {
        $admin = $this->createAdminUser();

        $response = $this->actingAs($admin)->get(route('admin.financeiro.simulador-auditoria.index'));
        $response->assertStatus(200);
    }

    /**
     * Testa o motor do Simulador (dry-run) via requisição POST.
     */
    public function test_simulator_returns_correct_mathematical_allocations_dry_run(): void
    {
        $admin = $this->createAdminUser();

        $response = $this->actingAs($admin)->postJson(route('admin.financeiro.simulador-auditoria.simulate'), [
            'gross_amount' => '100.00',
            'gateway_fee_enabled' => true,
            'gateway_type' => 'stripe',
            'use_net_as_base' => false,
            'decimal_places' => 2
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('summary.gross_amount', '100.00')
            ->assertJsonPath('summary.gateway_fee', '3.89') // Stripe: 3.49% of 100 + 0.40 = 3.89
            ->assertJsonPath('summary.base_amount', '100.00'); // gross is base since use_net_as_base is false

        // Verifica os valores na árvore simulada
        $allocations = $response->json('allocations');
        
        // 80% de 100.00 = 80.00
        $authorAlloc = collect($allocations)->firstWhere('destination_account', 'AUTHOR_PAYABLE');
        $this->assertEquals('80.00', $authorAlloc['allocated_amount']);

        // 20% residual de 100.00 = 20.00
        $platformGrossAlloc = collect($allocations)->firstWhere('destination_account', 'PLATFORM_GROSS');
        $this->assertEquals('20.00', $platformGrossAlloc['allocated_amount']);
    }

    /**
     * Testa a simulação considerando o valor líquido após gateway como base de cálculo.
     */
    public function test_simulator_uses_net_as_base_correctly_when_toggled(): void
    {
        $admin = $this->createAdminUser();

        $response = $this->actingAs($admin)->postJson(route('admin.financeiro.simulador-auditoria.simulate'), [
            'gross_amount' => '100.00',
            'gateway_fee_enabled' => true,
            'gateway_type' => 'stripe',
            'use_net_as_base' => true,
            'decimal_places' => 2
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('summary.base_amount', '96.11'); // Base is gross (100.00) - Stripe fee (3.89) = 96.11

        $allocations = $response->json('allocations');
        
        // 80% de 96.11 = 76.888 = 76.89
        $authorAlloc = collect($allocations)->firstWhere('destination_account', 'AUTHOR_PAYABLE');
        $this->assertEquals('76.89', $authorAlloc['allocated_amount']);
    }

    /**
     * Testa o endpoint de Auditoria profunda comparativa.
     */
    public function test_auditor_calculates_precision_comparison_from_ledger_journal_entry(): void
    {
        $admin = $this->createAdminUser();

        // Cria o evento financeiro exigido pela chave estrangeira
        $event = \App\Models\Financial\FinancialEvent::create([
            'id' => 99,
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_test_99',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        // 1. Cria um lançamento no diário (LedgerJournalEntry)
        $entry = LedgerJournalEntry::create([
            'journal_uuid' => 'test-uuid-journal-1',
            'financial_event_id' => $event->id,
            'journal_sequence' => 10,
            'source_event_type' => 'webhook',
            'journal_type' => 'payment_split',
            'status' => 'committed',
            'total_debit' => '100.00000000',
            'total_credit' => '100.00000000',
        ]);

        // 2. Busca as carteiras pré-semeadas das partes
        $buyerWallet = DB::table('wallets')->where('user_id', 1)->value('id');
        $platformWallet = DB::table('wallets')->where('user_id', 2)->value('id');

        // 3. Registra as transações executadas reais no ledger
        // Perna 1: Débito Clearing
        DB::table('wallet_transactions')->insert([
            'transaction_uuid' => 'txn-uuid-debit',
            'wallet_id' => $buyerWallet,
            'ledger_journal_entry_id' => $entry->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => 1,
            'ledger_hash' => 'hash-debit-123',
            'ledger_account' => 'GATEWAY_CLEARING',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'debit',
            'amount' => '100.00000000',
            'balance_after' => '0.00000000',
            'created_at' => now(),
        ]);

        // Perna 2: Crédito Autor (Fiel à regra: 80.00)
        DB::table('wallet_transactions')->insert([
            'transaction_uuid' => 'txn-uuid-author',
            'wallet_id' => $platformWallet,
            'ledger_journal_entry_id' => $entry->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => 2,
            'ledger_hash' => 'hash-author-456',
            'ledger_account' => 'AUTHOR_PAYABLE',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '80.00000000',
            'balance_after' => '80.00000000',
            'created_at' => now(),
        ]);

        // Perna 3: Crédito Platform Net (Fiel à regra: 20.00)
        DB::table('wallet_transactions')->insert([
            'transaction_uuid' => 'txn-uuid-net',
            'wallet_id' => $platformWallet,
            'ledger_journal_entry_id' => $entry->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => 3,
            'ledger_hash' => 'hash-net-789',
            'ledger_account' => 'PLATFORM_NET_REVENUE',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '18.00000000', // DIVERGENTE PROPOSITADAMENTE! Esperado era 18.00 (deveria ser 18.00 se tax = 2.00, mas no esperado tax é 2.00 e platform_net é 18.00. Esperado total splits: Author 80, Tax 2.00, Net 18.00).
            'balance_after' => '18.00000000',
            'created_at' => now(),
        ]);

        DB::table('wallet_transactions')->insert([
            'transaction_uuid' => 'txn-uuid-tax',
            'wallet_id' => $platformWallet,
            'ledger_journal_entry_id' => $entry->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => 4,
            'ledger_hash' => 'hash-tax-012',
            'ledger_account' => 'TAX_PAYABLE',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '2.00000000', // Tax: 10% de 20% = 2.00
            'balance_after' => '2.00000000',
            'created_at' => now(),
        ]);

        // 4. Executa a requisição de auditoria
        $response = $this->actingAs($admin)->getJson(route('admin.financeiro.simulador-auditoria.audit', $entry->id));

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('audit.summary.status', 'VÁLIDO'); // Esperado e executado batem 100% (80.00, 18.00, 2.00)
    }
}
