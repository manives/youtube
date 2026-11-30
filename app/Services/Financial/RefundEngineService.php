<?php

namespace App\Services\Financial;

use App\Contracts\PaymentGatewayInterface;
use App\Models\Financial\FinancialTransaction;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\Refund;
use App\Models\Financial\Wallet;
use App\Models\Contrato;
use App\Models\User;
use App\Services\PaymentGateways\PagBankGateway;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;

class RefundEngineService
{
    private RefundPolicyEngine $policyEngine;
    private RefundLedgerService $refundLedgerService;
    private PaymentGatewayInterface $gateway;
    private HoldEngineService $holdEngine;

    public function __construct(
        RefundPolicyEngine $policyEngine,
        RefundLedgerService $refundLedgerService,
        PagBankGateway $gateway,
        HoldEngineService $holdEngine
    ) {
        $this->policyEngine = $policyEngine;
        $this->refundLedgerService = $refundLedgerService;
        $this->gateway = $gateway;
        $this->holdEngine = $holdEngine;
    }

    /**
     * Valida e executa a solicitação completa de estorno financeiro.
     *
     * @param int $transactionId ID da transação financeira
     * @param float $requestedAmount Valor solicitado para estorno
     * @param string $reasonCode Código do motivo (CUSTOMER_REQUEST, CONTRACT_CANCELLATION, etc.)
     * @param string|null $reasonDescription Descrição detalhada do motivo
     * @param User $actor Usuário solicitante/administrador
     * @param string $policyType Política de absorção do estorno
     * @param string|null $ip IP do solicitante
     * @param string|null $userAgent User-Agent do solicitante
     * @return Refund
     */
    public function requestRefund(
        int $transactionId,
        float $requestedAmount,
        string $reasonCode,
        ?string $reasonDescription,
        User $actor,
        string $policyType = 'PROPORTIONAL',
        ?string $ip = '127.0.0.1',
        ?string $userAgent = 'System'
    ): Refund {
        // Validação obrigatória da descrição para OTHER
        if ($reasonCode === 'OTHER' && empty(trim($reasonDescription ?? ''))) {
            throw new InvalidArgumentException("A justificativa é obrigatória quando o motivo selecionado for 'Outro'.");
        }

        // 1. Abertura de Transação Atômica no Banco de Dados com Pessimistic Lock
        return DB::transaction(function () use (
            $transactionId,
            $requestedAmount,
            $reasonCode,
            $reasonDescription,
            $actor,
            $policyType,
            $ip,
            $userAgent
        ) {
            // Lock na linha da transação para proteger concorrência
            $transaction = FinancialTransaction::where('id', $transactionId)
                ->lockForUpdate()
                ->firstOrFail();

            // 2. Validação da Janela de 7 Dias para Licenciamentos
            if ($transaction->type === 'LICENSING') {
                if (!$transaction->is_cancellation_window_open) {
                    throw new RuntimeException("O prazo de 7 dias para solicitação de cancelamento/estorno deste licenciamento já encerrou.");
                }
            }

            // 3. Validação do Valor Disponível (Prevenção de Over-Refund)
            $available = $transaction->available_refund_amount;
            if ($requestedAmount <= 0) {
                throw new InvalidArgumentException("O valor do estorno deve ser maior que zero.");
            }

            if ($requestedAmount > ($available + 0.0001)) {
                throw new RuntimeException(sprintf(
                    "O valor solicitado (R$ %.2f) excede o saldo disponível para estorno (R$ %.2f).",
                    $requestedAmount,
                    $available
                ));
            }

            // 4. Bloqueio de Estorno Simultâneo já em processamento
            $hasInFlight = Refund::where('financial_transaction_id', $transaction->id)
                ->whereIn('status', ['REQUESTED', 'UNDER_REVIEW', 'APPROVED', 'PROCESSING'])
                ->lockForUpdate()
                ->exists();

            if ($hasInFlight) {
                throw new RuntimeException("Já existe um processo de estorno em andamento para esta transação.");
            }

            // 5. Cálculo do Impacto no Split Interno via Snapshot
            $reversalImpact = $this->policyEngine->calculateSplitReversal($transaction, $requestedAmount, $policyType);

            // 6. Geração da Chave de Idempotência em Dois Níveis
            $refundUuid = (string) Str::uuid();
            $idempotencyKey = "REFUND:{$transaction->id}:" . number_format($requestedAmount, 2, '.', '') . ":{$refundUuid}";

            // 7. Registro do Evento Financeiro Imutável (financial_events)
            $financialEvent = FinancialEvent::create([
                'event_type' => 'refund_requested',
                'idempotency_key' => $idempotencyKey,
                'correlation_id' => $refundUuid,
                'payload' => [
                    'transaction_id' => $transaction->id,
                    'order_id' => $transaction->order_id,
                    'requested_amount' => $requestedAmount,
                    'reason_code' => $reasonCode,
                    'reason_description' => $reasonDescription,
                    'policy_type' => $policyType,
                    'split_impact' => $reversalImpact,
                    'actor_id' => $actor->id,
                ],
                'ip_address' => $ip ?? '127.0.0.1',
                'user_agent' => $userAgent ?? 'System',
                'schema_version' => 1,
            ]);

            // 8. Criação da Entidade Física de Refund
            $refundType = abs($requestedAmount - $transaction->amount) < 0.01 ? 'FULL' : 'PARTIAL';

            $refund = Refund::create([
                'uuid' => $refundUuid,
                'financial_transaction_id' => $transaction->id,
                'order_id' => $transaction->order_id,
                'payment_id' => $transaction->payment_id,
                'gateway' => $transaction->gateway ?? 'pagbank',
                'gateway_transaction_id' => $transaction->gateway_transaction_id,
                'gateway_charge_id' => $transaction->gateway_charge_id,
                'refund_type' => $refundType,
                'requested_amount' => $requestedAmount,
                'approved_amount' => $requestedAmount,
                'currency' => $transaction->currency ?? 'BRL',
                'reason_code' => $reasonCode,
                'reason_description' => $reasonDescription,
                'status' => 'APPROVED', // Aprovado pelo operador
                'requested_by' => $actor->id,
                'approved_by' => $actor->id,
                'requested_at' => now(),
                'approved_at' => now(),
                'idempotency_key' => $idempotencyKey,
                'policy_type' => $policyType,
                'split_reversal_snapshot' => $reversalImpact,
                'metadata' => [
                    'ip' => $ip,
                    'user_agent' => $userAgent,
                ]
            ]);

            // 9. Atualização da Transação & Contrato se aplicável
            $transaction->update([
                'cancellation_requested_at' => $transaction->cancellation_requested_at ?? now(),
                'cancellation_status' => 'REQUESTED',
            ]);

            // Se a transação estiver ligada a contratos de licenciamento, atualiza para CANCELLATION_REQUESTED
            Contrato::where('pagamento_id', $transaction->payment_id)
                ->orWhere('order_id', $transaction->order_id)
                ->update([
                    'cancellation_refund_id' => $refund->id,
                    'cancellation_status' => 'CANCELLATION_REQUESTED',
                    'cancellation_requested_at' => now(),
                ]);

            // 10. Financial Hold: Criação de Reserva Temporária para Proteger Fundos dos Participantes
            $composerBreakdown = $reversalImpact['composers_breakdown'] ?? [];
            foreach ($composerBreakdown as $c) {
                if (!empty($c['wallet_id']) && (float)($c['amount'] ?? 0) > 0) {
                    $this->holdEngine->createHold(
                        $c['wallet_id'],
                        (string)$c['amount'],
                        "Reserva para Estorno Refund ID: {$refund->id}",
                        now()->addDays(30)->toIso8601String()
                    );
                }
            }

            // 11. Disparo para o Gateway (PagBank)
            // Se houver charge_id, solicita o estorno externo sem split
            $chargeId = $transaction->gateway_charge_id;
            if (!$chargeId && $transaction->payment && !empty($transaction->payment->payment_data['charges'][0]['id'])) {
                $chargeId = $transaction->payment->payment_data['charges'][0]['id'];
            }

            if ($chargeId) {
                $refund->update(['status' => 'PROCESSING', 'processed_at' => now()]);

                $gatewayResult = $this->gateway->createRefund(
                    $chargeId,
                    $requestedAmount,
                    $idempotencyKey,
                    $reasonDescription ?: $reasonCode
                );

                if ($gatewayResult['success']) {
                    $refund->update([
                        'gateway_refund_id' => $gatewayResult['refund_id'] ?? null,
                        'processed_amount' => $requestedAmount,
                    ]);

                    // 12. Execução da Reversão no Ledger Interno
                    $this->refundLedgerService->recordRefundReversal($refund, $financialEvent->id);

                    // 13. Conclusão do Cancelamento do Licenciamento
                    $this->finalizeCancellation($transaction, $refund);

                } else {
                    Log::error('[RefundEngineService] Falha no estorno do gateway PagBank', [
                        'refund_id' => $refund->id,
                        'gateway_result' => $gatewayResult
                    ]);

                    $refund->update([
                        'status' => 'FAILED',
                        'failure_code' => $gatewayResult['error_code'] ?? 'GATEWAY_ERROR',
                        'failure_message' => $gatewayResult['error_message'] ?? 'Falha ao processar estorno no gateway.',
                    ]);

                    throw new RuntimeException("O gateway de pagamento recusou o estorno: " . ($gatewayResult['error_message'] ?? 'Erro desconhecido.'));
                }
            } else {
                // Transação manual / interna / sem charge externa: reverte diretamente no Ledger
                $refund->update(['status' => 'PROCESSING', 'processed_at' => now()]);
                $this->refundLedgerService->recordRefundReversal($refund, $financialEvent->id);
                $this->finalizeCancellation($transaction, $refund);
            }

            return $refund;
        });
    }

    /**
     * Finaliza o cancelamento dos contratos e status da transação
     */
    private function finalizeCancellation(FinancialTransaction $transaction, Refund $refund): void
    {
        $newTotalRefunded = $transaction->total_refunded_amount;
        $isFull = abs($newTotalRefunded - $transaction->amount) < 0.01;

        $transaction->update([
            'status' => $isFull ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
            'payment_status' => $isFull ? 'REFUNDED' : 'PAID',
            'cancellation_status' => 'CANCELLED',
        ]);

        if ($transaction->payment) {
            $transaction->payment->update([
                'status' => $isFull ? 'REFUNDED' : $transaction->payment->status
            ]);
        }

        // Atualiza contratos jurídicos mantendo o histórico
        Contrato::where('pagamento_id', $transaction->payment_id)
            ->orWhere('order_id', $transaction->order_id)
            ->update([
                'cancellation_status' => 'CANCELLED',
                'cancelled_at' => now(),
            ]);

        Log::info('[RefundEngineService] Cancelamento e estorno finalizados com sucesso', [
            'transaction_id' => $transaction->id,
            'refund_id' => $refund->id,
            'is_full' => $isFull
        ]);

        // Dispara notificações nos 3 níveis (E-mail, Sininho e Push) para os beneficiários
        $this->dispatchRefundNotifications($transaction, $refund);
    }

    /**
     * Notifica comprador, compositores e promotores nos 3 níveis
     */
    private function dispatchRefundNotifications(FinancialTransaction $transaction, Refund $refund): void
    {
        try {
            $splitReversal = $refund->split_reversal_snapshot ?? [];
            $productDesc = $transaction->items?->first()?->description ?? ($transaction->type === 'LICENSING' ? 'Licença Musical' : 'Aquisição');
            $reason = $refund->reason_description ?: $refund->reason_code;

            // 1. Notificar Comprador
            if ($transaction->buyer) {
                \App\Services\NotificationService::notifyRefundProcessed(
                    $transaction->buyer,
                    'buyer',
                    (float) $refund->requested_amount,
                    $transaction->order_id,
                    $productDesc,
                    $reason
                );
            }

            // 2. Notificar Compositores envolvidos no Split
            $composerReversals = $splitReversal['composer_reversals'] ?? [];
            foreach ($composerReversals as $cRev) {
                $userId = $cRev['user_id'] ?? null;
                $revAmount = (float) ($cRev['amount'] ?? 0);
                if ($userId && $revAmount > 0) {
                    $composer = User::find($userId);
                    if ($composer) {
                        \App\Services\NotificationService::notifyRefundProcessed(
                            $composer,
                            'composer',
                            $revAmount,
                            $transaction->order_id,
                            $productDesc,
                            $reason
                        );
                    }
                }
            }

            // 3. Notificar Promoter se houver comissão revertida
            $promoterReversal = (float) ($splitReversal['promoter_reversal'] ?? 0);
            if ($promoterReversal > 0 && $transaction->promoter_id) {
                $promoter = User::find($transaction->promoter_id);
                if ($promoter) {
                    \App\Services\NotificationService::notifyRefundProcessed(
                        $promoter,
                        'promoter',
                        $promoterReversal,
                        $transaction->order_id,
                        $productDesc,
                        $reason
                    );
                }
            }
        } catch (\Throwable $e) {
            Log::error('[RefundEngineService] Erro ao disparar notificações de estorno: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
        }
    }
}
