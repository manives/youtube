<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Payment;
use App\Models\Financial\FinancialTransaction;
use App\Models\Financial\Refund;
use App\Models\Financial\Wallet;
use App\Services\Financial\RefundEngineService;
use App\Services\Financial\RefundPolicyEngine;
use Illuminate\Support\Str;
use RuntimeException;
use InvalidArgumentException;

class ExtendedRefundScenariosTest extends TestCase
{
    protected User $admin;
    protected User $composer;
    protected User $buyer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::firstOrCreate(
            ['email' => 'admin_ext@compositor.top'],
            ['name' => 'Admin Extended', 'password' => bcrypt('password'), 'role' => 'admin', 'profile' => 'admin']
        );
        $adminRole = \App\Models\Role::firstOrCreate(['slug' => 'admin'], ['name' => 'Administrador']);
        if (!$this->admin->roles()->where('role_id', $adminRole->id)->exists()) {
            $this->admin->roles()->attach($adminRole->id, ['active' => true]);
        }

        $this->composer = User::firstOrCreate(
            ['email' => 'composer_ext@compositor.top'],
            ['name' => 'Compositor Extended', 'password' => bcrypt('password')]
        );

        $this->buyer = User::firstOrCreate(
            ['email' => 'buyer_ext@compositor.top'],
            ['name' => 'Comprador Extended', 'password' => bcrypt('password')]
        );

        Wallet::firstOrCreate(['user_id' => 1], ['available_balance' => 0, 'pending_balance' => 0, 'blocked_balance' => 0]);
        Wallet::firstOrCreate(['user_id' => 2], ['available_balance' => 0, 'pending_balance' => 0, 'blocked_balance' => 0]);
        Wallet::firstOrCreate(['user_id' => $this->composer->id], ['available_balance' => 0, 'pending_balance' => 0, 'blocked_balance' => 0]);
    }

    protected function createTx(float $amount = 800.00, int $daysAgo = 1): FinancialTransaction
    {
        $paidAt = now()->subDays($daysAgo);
        return FinancialTransaction::create([
            'uuid' => (string) Str::uuid(),
            'order_id' => 'ORD-EXT-' . Str::random(8),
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
            'cancellation_deadline' => $paidAt->copy()->addDays(7)->endOfDay(),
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
    }

    /**
     * Teste: Estorno com motivo OTHER exige justificativa
     */
    public function test_reason_other_requires_description()
    {
        $tx = $this->createTx(500.00);
        $refundEngine = app(RefundEngineService::class);

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage("A justificativa é obrigatória quando o motivo selecionado for 'Outro'");

        $refundEngine->requestRefund(
            $tx->id,
            200.00,
            'OTHER',
            '', // Descrição vazia
            $this->admin
        );
    }

    /**
     * Teste: Transação sem charge_id externo processa reversão interna sem falha
     */
    public function test_transaction_without_gateway_charge_id_processes_internally()
    {
        $tx = $this->createTx(300.00);
        $tx->update(['gateway_charge_id' => null]);

        $refundEngine = app(RefundEngineService::class);
        $refund = $refundEngine->requestRefund(
            $tx->id,
            300.00,
            'CUSTOMER_REQUEST',
            'Estorno manual interno',
            $this->admin
        );

        $this->assertEquals('SUCCEEDED', $refund->status);
        $this->assertNotNull($refund->reversal_journal_entry_id);
    }

    /**
     * Teste: Webhook receptor de estorno PagBank
     */
    public function test_pagbank_refund_webhook_endpoint()
    {
        $tx = $this->createTx(1000.00);
        $chargeId = $tx->gateway_charge_id;

        $response = $this->postJson('/api/webhooks/pagbank/refunds', [
            'id' => $tx->order_id,
            'charges' => [
                [
                    'id' => $chargeId,
                    'status' => 'REFUNDED'
                ]
            ]
        ]);

        $response->assertStatus(200);
        $response->assertJson(['success' => true]);

        $tx->refresh();
        $this->assertEquals('REFUNDED', $tx->status);
    }

    /**
     * Teste: Simulação de estorno via Endpoint API
     */
    public function test_simulate_refund_api_endpoint()
    {
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);
        $tx = $this->createTx(1000.00);

        $response = $this->actingAs($this->admin)->postJson("/admin/financeiro/transacoes/{$tx->id}/refund/simulate", [
            'amount' => 400.00,
            'policy_type' => 'PROPORTIONAL'
        ]);

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'success',
            'simulation' => [
                'policy_type',
                'refund_amount',
                'platform_reversal',
                'composer_reversal',
                'promoter_reversal',
            ]
        ]);
    }
}
