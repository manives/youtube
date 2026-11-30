<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Financial\Wallet;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\WalletTransaction;
use App\Services\Financial\LedgerService;
use App\Services\Financial\SplitEngineService;
use App\Services\Financial\HoldEngineService;
use App\Services\Financial\ChargebackEngineService;
use App\Services\Financial\KycPipelineService;
use App\Services\Financial\ReconciliationService;
use App\Enums\Financial\LedgerAccountType;
use App\ValueObjects\Financial\Money;

class FinancialEngineV3Test extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        
        // Mock do Redis para evitar conexões físicas durante testes
        Redis::shouldReceive('exists')->andReturn(false);
        Redis::shouldReceive('setex')->andReturn(true);

        // Limpa tabelas contábeis de teste antes do início
        DB::table('ledger_accounts')->delete();
        
        // Registra as contas do Plano de Contas exigidas
        $accounts = [
            ['code' => 'PLATFORM_REVENUE', 'name' => 'Platform Revenue', 'type' => 'revenue', 'nature' => 'credit'],
            ['code' => 'USER_AVAILABLE', 'name' => 'User Available', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'USER_PENDING', 'name' => 'User Pending', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'USER_BLOCKED', 'name' => 'User Blocked', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'WITHDRAWAL_HOLD', 'name' => 'Withdrawal Hold', 'type' => 'asset', 'nature' => 'debit'],
            ['code' => 'CHARGEBACK_RESERVE', 'name' => 'Chargeback Reserve', 'type' => 'asset', 'nature' => 'debit'],
            ['code' => 'GATEWAY_CLEARING', 'name' => 'Gateway Clearing', 'type' => 'asset', 'nature' => 'debit'],
            ['code' => 'REFUND_RESERVE', 'name' => 'Refund Reserve', 'type' => 'asset', 'nature' => 'debit'],
        ];

        foreach ($accounts as $acc) {
            DB::table('ledger_accounts')->insert(array_merge($acc, ['created_at' => now()]));
        }
    }

    /**
     * Auxiliar de asserção monetária precisa com BCMath.
     */
    private function assertMoneyEquals(string $expected, $actual): void
    {
        $this->assertEquals(0, bccomp($expected, (string)$actual, 8), "Failed asserting that actual '{$actual}' matches expected '{$expected}' using BCMath.");
    }

    /**
     * Testa o motor de Splits Contratuais (Sprint 4).
     */
    public function test_sale_split_distributes_funds_correctly_without_floats(): void
    {
        // Cria usuários e carteiras virtuais
        $buyer = User::factory()->create(['id' => 1]); // Sistêmico clearing
        $platform = User::factory()->create(['id' => 2]); // Plataforma
        $composerA = User::factory()->create();
        $composerB = User::factory()->create();

        $walletClearing = Wallet::create(['user_id' => $buyer->id]);
        $walletPlatform = Wallet::create(['user_id' => $platform->id]);
        $walletA = Wallet::create(['user_id' => $composerA->id]);
        $walletB = Wallet::create(['user_id' => $composerB->id]);

        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_sale_123',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $splitService = app(SplitEngineService::class);

        // Processa split: total 100.00, platform fee 10% (10.00), e compositores A/B dividindo 50% cada (45.00 cada)
        $journal = $splitService->processSaleSplit(
            $event->id,
            '100.00000000',
            '10.00000000',
            [
                ['wallet_id' => $walletA->id, 'percent' => '50.00000000'],
                ['wallet_id' => $walletB->id, 'percent' => '50.00000000'],
            ],
            [
                'contract_text' => 'Contrato Digital Compositor.top Versao 3.3',
                'document_version' => '3.3',
                'ip' => '127.0.0.1',
                'user_agent' => 'PHPUnit',
            ]
        );

        $this->assertNotNull($journal);
        $this->assertEquals('committed', $journal->status);

        // Valida saldos cacheados das wallets pós-split
        $walletA->refresh();
        $walletB->refresh();
        $walletPlatform->refresh();

        $this->assertMoneyEquals('45.00000000', $walletA->pending_balance);
        $this->assertMoneyEquals('45.00000000', $walletB->pending_balance);
        $this->assertMoneyEquals('10.00000000', $walletPlatform->accounting_balance);
    }

    /**
     * Testa o HoldEngineService para retenções e expiração (Sprint 4).
     */
    public function test_hold_creation_and_auto_release_to_available_balance(): void
    {
        $user = User::factory()->create();
        $wallet = Wallet::create([
            'user_id' => $user->id,
            'pending_balance' => '100.00000000', // Saldo inicial provisionado
            'available_balance' => '0.00000000',
            'accounting_balance' => '100.00000000',
        ]);

        $event = FinancialEvent::create([
            'event_type' => 'cron',
            'idempotency_key' => 'idemp_cron_999',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $holdService = app(HoldEngineService::class);

        // Cria uma retenção
        $hold = $holdService->createHold($wallet->id, '40.00000000', 'credit_card_hold', now()->subMinutes(10)->toIso8601String());
        
        $this->assertNotNull($hold);
        $this->assertNull($hold->released_at);

        // Executa a liberação de holds expirados
        $releasedCount = $holdService->releaseExpiredHolds($event->id);

        $this->assertEquals(1, $releasedCount);

        $wallet->refresh();
        // O saldo de 40.00000000 deve ter transitado de pending para available!
        $this->assertMoneyEquals('60.00000000', $wallet->pending_balance);
        $this->assertMoneyEquals('40.00000000', $wallet->available_balance);
    }

    /**
     * Testa o estorno e saldo negativo no ChargebackEngineService (Sprint 4).
     */
    public function test_chargeback_reverses_proportional_allocations_and_allows_negative_balance(): void
    {
        // Cria cenário contábil original
        $buyer = User::factory()->create(['id' => 1]);
        $platform = User::factory()->create(['id' => 2]);
        $composer = User::factory()->create();

        $walletClearing = Wallet::create(['user_id' => $buyer->id]);
        $walletPlatform = Wallet::create(['user_id' => $platform->id]);
        $wallet = Wallet::create([
            'user_id' => $composer->id,
            'available_balance' => '40.00000000', // Já liberado e sacado metade dele
            'pending_balance' => '0.00000000',
        ]);

        // Cria o evento financeiro
        $event = FinancialEvent::create([
            'event_type' => 'chargeback',
            'idempotency_key' => 'idemp_cb_555',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        // Simula o split anterior gravando no diário
        $journal = LedgerJournalEntry::create([
            'journal_uuid' => \Illuminate\Support\Str::uuid(),
            'financial_event_id' => $event->id,
            'journal_sequence' => 1,
            'source_event_type' => 'webhook',
            'journal_type' => 'payment_split',
            'status' => 'committed',
            'total_debit' => '100.00000000',
            'total_credit' => '100.00000000',
        ]);

        // Simula o lançamento de crédito do compositor original no ledger
        $tx = WalletTransaction::create([
            'transaction_uuid' => \Illuminate\Support\Str::uuid(),
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $journal->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => 1,
            'ledger_account' => 'USER_PENDING',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '90.00000000',
            'ledger_hash' => hash('sha256', 'mock_hash'),
        ]);

        $chargebackService = app(ChargebackEngineService::class);

        // Executa o chargeback (estorna os 90.00 do compositor)
        // Como ele só tem 40.00 de disponível (e 0 pending), sua conta de disponível deve ir para -50.00!
        $cbJournal = $chargebackService->processChargeback(
            (string) \Illuminate\Support\Str::uuid(),
            'gw_case_9988',
            'fraud_chargeback',
            '90.00000000',
            $journal->id,
            $event->id
        );

        $this->assertNotNull($cbJournal);
        $wallet->refresh();

        // O saldo disponível foi debitado em 90.00, resultando em -50.00
        $this->assertMoneyEquals('-50.00000000', $wallet->available_balance);
    }

    /**
     * Testa a esteira KYC Modular (Sprint 5).
     */
    public function test_kyc_pipeline_handles_validations_and_wallet_permissions(): void
    {
        $user = User::factory()->create();
        $wallet = Wallet::create([
            'user_id' => $user->id,
            'can_withdraw' => true,
        ]);

        $kycService = app(KycPipelineService::class);

        // 1. Caso com sucesso total (Risco LOW)
        $res = $kycService->execute(
            $user->id,
            'rg',
            '/path/front.jpg',
            '/path/back.jpg',
            '/path/selfie.jpg',
            '12345678901',
            [
                'mock_document_valid' => true,
                'mock_cpf_receita_valid' => true,
                'mock_pix_ownership_valid' => true,
                'mock_aml_flagged' => false,
                'face_match_score' => 95.0,
            ]
        );

        $this->assertEquals('approved', $res['status']);
        $this->assertEquals('low', $res['risk_level']);
        
        $wallet->refresh();
        $this->assertTrue($wallet->can_withdraw);

        // 2. Caso com falha de titularidade de PIX (Risco MEDIUM)
        $resMedium = $kycService->execute(
            $user->id,
            'rg',
            '/path/front.jpg',
            '/path/back.jpg',
            '/path/selfie.jpg',
            '99999999999',
            [
                'mock_document_valid' => true,
                'mock_cpf_receita_valid' => true,
                'mock_pix_ownership_valid' => false,
                'mock_aml_flagged' => false,
                'face_match_score' => 95.0,
            ]
        );

        $this->assertEquals('rejected', $resMedium['status']);
        $this->assertEquals('medium', $resMedium['risk_level']);

        // 3. Caso crítico com bandeira AML (Risco CRITICAL)
        $resCritical = $kycService->execute(
            $user->id,
            'rg',
            '/path/front.jpg',
            '/path/back.jpg',
            '/path/selfie.jpg',
            '12345678901',
            [
                'mock_document_valid' => true,
                'mock_cpf_receita_valid' => true,
                'mock_pix_ownership_valid' => true,
                'mock_aml_flagged' => true,
                'face_match_score' => 95.0,
            ]
        );

        $this->assertEquals('rejected', $resCritical['status']);
        $this->assertEquals('critical', $resCritical['risk_level']);

        $wallet->refresh();
        // Permissões completamente revogadas
        $this->assertFalse($wallet->can_withdraw);
        $this->assertFalse($wallet->can_receive);
    }

    /**
     * Testa o ReconciliationService para auditoria contábil periódica (Sprint 5).
     */
    public function test_reconciliation_service_detects_drifts_and_triggers_automatic_rebuilds(): void
    {
        $user = User::factory()->create();
        $wallet = Wallet::create([
            'user_id' => $user->id,
            'available_balance' => '200.00000000', // Cache corrompido (Drift forçado)
            'pending_balance' => '0.00000000',
            'accounting_balance' => '200.00000000',
        ]);

        $event = FinancialEvent::create([
            'event_type' => 'cron',
            'idempotency_key' => 'idemp_recon_111',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        // Insere transações no ledger que totalizam 150.00 (verdade contábil)
        $journal = LedgerJournalEntry::create([
            'journal_uuid' => \Illuminate\Support\Str::uuid(),
            'financial_event_id' => $event->id,
            'journal_sequence' => 1,
            'source_event_type' => 'webhook',
            'journal_type' => 'payment_split',
            'status' => 'committed',
            'total_debit' => '150.00000000',
            'total_credit' => '150.00000000',
        ]);

        WalletTransaction::create([
            'transaction_uuid' => \Illuminate\Support\Str::uuid(),
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $journal->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => 1,
            'ledger_account' => 'USER_AVAILABLE',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '150.00000000',
            'ledger_hash' => hash('sha256', 'mock_hash_recon'),
        ]);

        $reconciliationService = app(ReconciliationService::class);

        // Executa a auditoria contábil
        $res = $reconciliationService->runContabilAudit($event->correlation_id);

        $this->assertEquals(1, $res['processed_wallets']);
        $this->assertEquals(1, $res['drifts_detected']);

        // A carteira deve ter sido reconstruída automaticamente para o valor real do ledger de 150.00!
        $wallet->refresh();
        $this->assertMoneyEquals('150.00000000', $wallet->available_balance);
    }

    /**
     * Testa se as configurações financeiras são lidas dinamicamente do banco de dados (tabela settings).
     */
    public function test_financial_settings_are_loaded_dynamically_from_database(): void
    {
        // Limpa cache do Laravel
        \Illuminate\Support\Facades\Cache::flush();

        // Povoa a configuração de pontuação mínima de KYC com 99.0
        DB::table('settings')->insert([
            'system' => 'financial',
            'key' => 'kyc_min_face_match_score',
            'value' => '99.0',
            'description' => 'Score mínimo de KYC customizado',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Carrega o config atualizado dinamicamente
        $minScoreConfig = (float) \App\Models\Setting::getValue('kyc_min_face_match_score', 85.0, 'financial');
        $this->assertEquals(99.0, $minScoreConfig);

        // Executa o KYC pipeline com score de 92.5 (que passaria com o default de 85.0, mas deve falhar com 99.0)
        $user = User::factory()->create();
        $wallet = Wallet::create([
            'user_id' => $user->id,
            'can_withdraw' => true,
        ]);

        $kycService = app(KycPipelineService::class);
        $res = $kycService->execute(
            $user->id,
            'rg',
            '/path/front.jpg',
            '/path/back.jpg',
            '/path/selfie.jpg',
            '12345678901',
            [
                'mock_document_valid' => true,
                'mock_cpf_receita_valid' => true,
                'mock_pix_ownership_valid' => true,
                'mock_aml_flagged' => false,
                'face_match_score' => 92.5, // menor que 99.0, maior que 85.0
            ]
        );

        // O pipeline deve ter rejeitado o KYC pois o score de 92.5 < 99.0
        $this->assertEquals('rejected', $res['status']);
        $this->assertEquals('high', $res['risk_level']);
    }

    /**
     * Testa se o SplitEngineService lê a taxa de intermediação de comissão (platform_fee_percent) dinamicamente do banco de dados (settings).
     */
    public function test_sale_split_uses_dynamic_platform_fee_percent_from_database(): void
    {
        // Limpa cache
        \Illuminate\Support\Facades\Cache::flush();

        // Povoa o split percent com 20% no banco de dados
        DB::table('settings')->insert([
            'system' => 'financial',
            'key' => 'platform_fee_percent',
            'value' => '20.00',
            'description' => 'Percentual de split customizado de teste',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $buyer = User::factory()->create();
        $platform = User::factory()->create(['id' => 2]); // Usuário corporativo plataforma
        $composer = User::factory()->create();

        $walletClearing = Wallet::create(['user_id' => $buyer->id]);
        $walletPlatform = Wallet::create(['user_id' => $platform->id]);
        $walletComposer = Wallet::create(['user_id' => $composer->id]);

        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_dynamic_split_1',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $splitService = app(SplitEngineService::class);

        // Processa split passando null no fee percent (deve ler 20.00 do banco!)
        // Total de 100.00 -> Plataforma com 20% = 20.00, Compositor com 80% = 80.00
        $journal = $splitService->processSaleSplit(
            $event->id,
            '100.00000000',
            null, // null forçado para acionar dynamic setting
            [
                ['wallet_id' => $walletComposer->id, 'percent' => '100.00000000'],
            ],
            [
                'contract_text' => 'Contrato de Teste de Split Dinamico',
                'document_version' => '1.0',
            ]
        );

        $this->assertNotNull($journal);
        $this->assertEquals('committed', $journal->status);

        $walletPlatform->refresh();
        $walletComposer->refresh();

        // Verifica se a plataforma recebeu 20.00 (indicando que leu 20.00% da settings)
        $this->assertMoneyEquals('20.00000000', $walletPlatform->accounting_balance);
        // E o compositor recebeu 80.00
        $this->assertMoneyEquals('80.00000000', $walletComposer->pending_balance);
    }

    /**
     * Testa se o split de vendas de pacotes distribui as comissões corretamente por aparições.
     */
    public function test_package_sale_split_calculates_shares_based_on_composer_appearances(): void
    {
        // Limpa cache do Laravel
        \Illuminate\Support\Facades\Cache::flush();

        // Insere split percent padrão de 10% no banco
        DB::table('settings')->insert([
            'system' => 'financial',
            'key' => 'platform_fee_percent',
            'value' => '10.00',
            'description' => '10% de intermediacao',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $buyer = User::factory()->create();
        $platform = User::factory()->create(['id' => 2]);
        $composerA = User::factory()->create();
        $composerB = User::factory()->create();
        $composerC = User::factory()->create();

        $walletClearing = Wallet::create(['user_id' => $buyer->id]);
        $walletPlatform = Wallet::create(['user_id' => $platform->id]);
        $walletA = Wallet::create(['user_id' => $composerA->id]);
        $walletB = Wallet::create(['user_id' => $composerB->id]);
        $walletC = Wallet::create(['user_id' => $composerC->id]);

        // Cria as músicas simulando o pacote
        // Música 1: Compositor A e Compositor B
        $track1 = \App\Models\MusicTrack::create([
            'title' => 'Musica 1',
            'is_active' => true,
            'uploaded_by' => $composerA->id,
            'composers' => [
                ['id' => $composerA->id, 'share' => 50.00, 'role' => 'Compositor'],
                ['id' => $composerB->id, 'share' => 50.00, 'role' => 'Compositor'],
            ]
        ]);

        // Música 2: Compositor A e Compositor C
        $track2 = \App\Models\MusicTrack::create([
            'title' => 'Musica 2',
            'is_active' => true,
            'uploaded_by' => $composerA->id,
            'composers' => [
                ['id' => $composerA->id, 'share' => 50.00, 'role' => 'Compositor'],
                ['id' => $composerC->id, 'share' => 50.00, 'role' => 'Compositor'],
            ]
        ]);

        // Música 3: Apenas Compositor A
        $track3 = \App\Models\MusicTrack::create([
            'title' => 'Musica 3',
            'is_active' => true,
            'uploaded_by' => $composerA->id,
            'composers' => [
                ['id' => $composerA->id, 'share' => 100.00, 'role' => 'Compositor'],
            ]
        ]);

        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_package_split_1',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $splitService = app(SplitEngineService::class);

        // Venda total bruta: R$ 300,00
        // Plataforma retém 10% = R$ 30,00. Restante para compositores = R$ 270,00.
        // Total de aparições: A (3), B (1), C (1) = 5 aparições.
        // Parte de cada aparição = R$ 270,00 / 5 = R$ 54,00.
        // Compositor A: 3 * 54.00 = R$ 162,00.
        // Compositor B: 1 * 54.00 = R$ 54,00.
        // Compositor C: 1 * 54.00 = R$ 54,00.
        $journal = $splitService->processPackageSaleSplit(
            $event->id,
            '300.00000000',
            [$track1->id, $track2->id, $track3->id],
            [
                'contract_text' => 'Contrato de Venda de Combo de Musicas',
                'document_version' => '1.0'
            ]
        );

        $this->assertNotNull($journal);
        $this->assertEquals('committed', $journal->status);

        $walletPlatform->refresh();
        $walletA->refresh();
        $walletB->refresh();
        $walletC->refresh();

        // Asserções contábeis exatas via BCMath
        $this->assertMoneyEquals('30.00000000', $walletPlatform->accounting_balance);
        $this->assertMoneyEquals('162.00000000', $walletA->pending_balance);
        $this->assertMoneyEquals('54.00000000', $walletB->pending_balance);
        $this->assertMoneyEquals('54.00000000', $walletC->pending_balance);
    }

    /**
     * Testa se o motor de distribuição hierárquica calcula e distribui as cotas exatamente conforme a árvore de bases explícitas.
     */
    public function test_hierarchical_distribution_engine_computes_exact_shares(): void
    {
        $this->seed(\Database\Seeders\FinancialDistributionSeeder::class);

        $buyer = User::factory()->create(['id' => 1]);
        $platform = User::factory()->create(['id' => 2]);
        $promoter = User::factory()->create();
        $composerA = User::factory()->create();
        $composerB = User::factory()->create();

        $walletClearing = Wallet::create(['user_id' => $buyer->id]);
        $walletPlatform = Wallet::create(['user_id' => $platform->id]);
        $walletPromoter = Wallet::create(['user_id' => $promoter->id]);
        $walletA = Wallet::create(['user_id' => $composerA->id]);
        $walletB = Wallet::create(['user_id' => $composerB->id]);

        $track1 = \App\Models\MusicTrack::create([
            'title' => 'Track 1 Hierarquico',
            'is_active' => true,
            'uploaded_by' => $composerA->id,
            'composers' => [
                ['id' => $composerA->id, 'share' => 50.00, 'role' => 'Compositor'],
                ['id' => $composerB->id, 'share' => 50.00, 'role' => 'Compositor'],
            ]
        ]);

        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_h_123',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $engine = app(\App\Services\Financial\HierarchicalDistributionEngine::class);

        // Venda de R$ 100,00
        $journal = $engine->distribute($event->id, '100.00000000', [$track1->id], [
            'promoter_user_id' => $promoter->id,
            'contract_text' => 'Contrato de Teste Hierarquico V3.2',
        ]);

        $this->assertNotNull($journal);
        $this->assertEquals('committed', $journal->status);

        $walletA->refresh();
        $walletB->refresh();
        $walletPromoter->refresh();
        $walletPlatform->refresh();

        // Asserções da árvore em bases explícitas:
        // AUTHOR_PAYABLE = 80.00 (dividido 50/50 entre os dois autores)
        $this->assertMoneyEquals('40.00000000', $walletA->pending_balance);
        $this->assertMoneyEquals('40.00000000', $walletB->pending_balance);

        // PROMOTER_COMMISSION_PAYABLE = 25% de 20.00 = 5.00
        $this->assertMoneyEquals('5.00000000', $walletPromoter->accounting_balance);

        // PLATFORM SISTÊMICO: TAX (2.00) + CB (0.60) + OP (0.40) + CHARITY (1.00) + NET (11.00) = 15.00
        $this->assertMoneyEquals('15.00000000', $walletPlatform->accounting_balance);
    }

    /**
     * Testa se as 6 validações obrigatórias da árvore de distribuição são aplicadas rigorosamente.
     */
    public function test_hierarchical_distribution_enforces_mandatory_validations(): void
    {
        $this->seed(\Database\Seeders\FinancialDistributionSeeder::class);

        $engine = app(\App\Services\Financial\HierarchicalDistributionEngine::class);
        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_h_error',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        // Validação 1: Soma de não residuais excede 100%
        DB::table('financial_distribution_rules')->where('rule_name', 'Comissão de Agenciamento de Promoters')->update([
            'percentage' => '95.00000000' // 95% + 10% + 3% + 2% + 5% = 115% > 100%
        ]);

        $this->expectException(\InvalidArgumentException::class);
        $this->expectExceptionMessage('A soma das porcentagens não residuais para a base PLATFORM_GROSS excede 100%');
        
        $engine->distribute($event->id, '100.00000000', []);
    }

    /**
     * Testa se o snapshot contendo o estado imutável calculado de toda a árvore de distribuição é persistido pós-venda.
     */
    public function test_hierarchical_distribution_stores_immutable_snapshots(): void
    {
        $this->seed(\Database\Seeders\FinancialDistributionSeeder::class);

        $buyer = User::factory()->create(['id' => 1]);
        $platform = User::factory()->create(['id' => 2]);
        $walletClearing = Wallet::create(['user_id' => $buyer->id]);
        $walletPlatform = Wallet::create(['user_id' => $platform->id]);

        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_h_snapshot',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $engine = app(\App\Services\Financial\HierarchicalDistributionEngine::class);
        
        $journal = $engine->distribute($event->id, '100.00000000', []);

        $this->assertNotNull($journal);

        // Verifica a quantidade de snapshots gravados no banco para esta transação
        $snapshotsCount = DB::table('financial_distribution_snapshots')
            ->where('ledger_journal_entry_id', $journal->id)
            ->count();

        // Camada 1 (2 regras) + Camada 2 (6 regras) = 8 snapshots gravados!
        $this->assertEquals(8, $snapshotsCount);

        // Valida se o valor calculado da regra residual PLATFORM_NET_REVENUE está correto (11.00)
        $netRevenueSnapshot = DB::table('financial_distribution_snapshots')
            ->where('ledger_journal_entry_id', $journal->id)
            ->where('destination_account', 'PLATFORM_NET_REVENUE')
            ->first();

        $this->assertNotNull($netRevenueSnapshot);
        $this->assertEquals(0, bccomp('11.00000000', $netRevenueSnapshot->allocated_amount, 8));
        $this->assertTrue((bool)$netRevenueSnapshot->is_residual);
    }
}
