<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Payment;
use App\Models\Financial\FinancialTransaction;
use App\Models\Financial\FinancialTransactionItem;
use App\Models\Financial\Refund;
use App\Models\Financial\Wallet;
use App\Models\Contrato;
use App\Services\Financial\RefundEngineService;
use App\Services\Financial\RefundPolicyEngine;
use App\Services\Financial\TransactionSyncService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use RuntimeException;
use InvalidArgumentException;

class RefundEngineTest extends TestCase
{
    protected User $admin;
    protected User $composer;
    protected User $buyer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::firstOrCreate(
            ['email' => 'admin_test@compositor.top'],
            ['name' => 'Admin Teste', 'password' => bcrypt('password')]
        );

        $this->composer = User::firstOrCreate(
            ['email' => 'composer_test@compositor.top'],
            ['name' => 'Compositor Teste', 'password' => bcrypt('password')]
        );

        $this->buyer = User::firstOrCreate(
            ['email' => 'buyer_test@compositor.top'],
            ['name' => 'Comprador Teste', 'password' => bcrypt('password')]
        );

        // Garante criação de wallets sistêmicas e de usuários
        Wallet::firstOrCreate(['user_id' => 1], ['available_balance' => 0, 'pending_balance' => 0, 'blocked_balance' => 0]);
        Wallet::firstOrCreate(['user_id' => 2], ['available_balance' => 0, 'pending_balance' => 0, 'blocked_balance' => 0]);
        Wallet::firstOrCreate(['user_id' => $this->composer->id], ['available_balance' => 0, 'pending_balance' => 0, 'blocked_balance' => 0]);
    }

    /**
     * Helper para criar uma transação de teste
     */
    protected function createTestTransaction(float $amount = 1000.00, int $daysAgo = 2): FinancialTransaction
    {
        $paidAt = now()->subDays($daysAgo);
        $deadline = $paidAt->copy()->addDays(7)->endOfDay();

        $tx = FinancialTransaction::create([
            'uuid' => (string) Str::uuid(),
            'order_id' => 'ORD-TEST-' . Str::random(8),
            'buyer_id' => $this->buyer->id,
            'type' => 'LICENSING',
            'status' => 'PAID',
            'payment_status' => 'PAID',
            'amount' => $amount,
            'currency' => 'BRL',
            'payment_method' => 'PIX',
            'gateway' => 'pagbank',
            'gateway_charge_id' => 'CHAR_TEST_' . Str::random(12),
            'cancellation_window_days' => 7,
            'cancellation_deadline' => $deadline,
            'cancellation_status' => 'OPEN',
            'paid_at' => $paidAt,
            'financial_split_snapshot' => [
                'gross_amount' => $amount,
                'platform_amount' => round($amount * 0.10, 2),
                'composer_amount' => round($amount * 0.80, 2),
                'promoter_amount' => round($amount * 0.10, 2),
                'composer_details' => [
                    [
                        'user_id' => $this->composer->id,
                        'name' => $this->composer->name,
                        'share_percent' => 100.0,
                        'amount' => round($amount * 0.80, 2)
                    ]
                ]
            ]
        ]);

        return $tx;
    }

    /**
     * Teste 1: Estorno Total dentro da janela de 7 dias
     */
    public function test_full_refund_within_7_days()
    {
        $tx = $this->createTestTransaction(1000.00, 3); // 3 dias atrás
        $refundEngine = app(RefundEngineService::class);

        $refund = $refundEngine->requestRefund(
            $tx->id,
            1000.00,
            'CONTRACT_CANCELLATION',
            'Cancelamento pelo comprador',
            $this->admin
        );

        $this->assertEquals('SUCCEEDED', $refund->status);
        $this->assertEquals(1000.00, $refund->requested_amount);
        $this->assertNotNull($refund->reversal_journal_entry_id);

        $tx->refresh();
        $this->assertEquals('REFUNDED', $tx->status);
        $this->assertEquals(0.0, $tx->available_refund_amount);
    }

    /**
     * Teste 2: Estorno Parcial dentro de 7 dias
     */
    public function test_partial_refund_within_7_days()
    {
        $tx = $this->createTestTransaction(1000.00, 2);
        $refundEngine = app(RefundEngineService::class);

        $refund = $refundEngine->requestRefund(
            $tx->id,
            400.00,
            'INCORRECT_AMOUNT',
            'Ajuste parcial solicitado',
            $this->admin
        );

        $this->assertEquals('SUCCEEDED', $refund->status);
        $this->assertEquals('PARTIAL', $refund->refund_type);
        $this->assertEquals(400.00, $refund->requested_amount);

        $tx->refresh();
        $this->assertEquals('PARTIALLY_REFUNDED', $tx->status);
        $this->assertEquals(600.00, $tx->available_refund_amount);
    }

    /**
     * Teste 3: Tentativa de estorno após os 7 dias (Bloqueio)
     */
    public function test_refund_attempt_after_7_days_is_blocked()
    {
        $tx = $this->createTestTransaction(1000.00, 10); // 10 dias atrás
        $refundEngine = app(RefundEngineService::class);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('prazo de 7 dias para solicitação de cancelamento/estorno deste licenciamento já encerrou');

        $refundEngine->requestRefund(
            $tx->id,
            1000.00,
            'CONTRACT_CANCELLATION',
            'Tentativa tardia',
            $this->admin
        );
    }

    /**
     * Teste 4: Tentativa de estorno acima do valor disponível (Bloqueio Over-Refund)
     */
    public function test_refund_exceeding_available_amount_is_blocked()
    {
        $tx = $this->createTestTransaction(500.00, 1);
        $refundEngine = app(RefundEngineService::class);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('excede o saldo disponível para estorno');

        $refundEngine->requestRefund(
            $tx->id,
            600.00,
            'CUSTOMER_REQUEST',
            'Valor acima do total',
            $this->admin
        );
    }

    /**
     * Teste 5: Dois estornos parciais consecutivos
     */
    public function test_two_consecutive_partial_refunds()
    {
        $tx = $this->createTestTransaction(1000.00, 1);
        $refundEngine = app(RefundEngineService::class);

        // Primeiro estorno: R$ 300
        $ref1 = $refundEngine->requestRefund($tx->id, 300.00, 'CUSTOMER_REQUEST', 'Primeiro parcial', $this->admin);
        $this->assertEquals(300.00, $ref1->requested_amount);

        $tx->refresh();
        $this->assertEquals(700.00, $tx->available_refund_amount);

        // Segundo estorno: R$ 200
        $ref2 = $refundEngine->requestRefund($tx->id, 200.00, 'CUSTOMER_REQUEST', 'Segundo parcial', $this->admin);
        $this->assertEquals(200.00, $ref2->requested_amount);

        $tx->refresh();
        $this->assertEquals(500.00, $tx->available_refund_amount);
        $this->assertEquals(500.00, $tx->total_refunded_amount);
    }

    /**
     * Teste 6: Reversão correta do Split no Ledger
     */
    public function test_split_reversal_calculation_and_ledger()
    {
        $tx = $this->createTestTransaction(1000.00, 2);
        $policyEngine = app(RefundPolicyEngine::class);

        $impact = $policyEngine->calculateSplitReversal($tx, 500.00, 'PROPORTIONAL');

        $this->assertEquals(50.00, $impact['platform_reversal']);
        $this->assertEquals(400.00, $impact['composer_reversal']);
        $this->assertEquals(50.00, $impact['promoter_reversal']);
    }
}
