<?php

namespace App\Http\Controllers\Webhook;

use App\Http\Controllers\Controller;
use App\Models\Financial\FinancialTransaction;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\Refund;
use App\Models\Contrato;
use App\Services\Financial\RefundLedgerService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PagBankRefundWebhookController extends Controller
{
    private RefundLedgerService $refundLedgerService;

    public function __construct(RefundLedgerService $refundLedgerService)
    {
        $this->refundLedgerService = $refundLedgerService;
    }

    /**
     * Webhook receptor de notificações do PagBank para estornos e cancelamentos.
     */
    public function handle(Request $request)
    {
        $payload = $request->all();
        $rawContent = $request->getContent();

        Log::info('[PagBankRefundWebhook] Webhook de estorno recebido do PagBank', [
            'payload' => $payload,
            'ip' => $request->ip()
        ]);

        if (empty($payload)) {
            return response()->json(['message' => 'Empty payload'], 400);
        }

        // Identifica charge e status no payload do PagBank
        $charge = $payload['charges'][0] ?? ($payload['charge'] ?? ($payload['data'] ?? []));
        $chargeId = $charge['id'] ?? ($payload['id'] ?? null);
        $chargeStatus = strtoupper($charge['status'] ?? ($payload['status'] ?? ''));

        if (!$chargeId) {
            return response()->json(['message' => 'Charge ID missing'], 200);
        }

        try {
            DB::transaction(function () use ($chargeId, $chargeStatus, $payload, $request, $rawContent) {
                // 1. Localiza a transação correspondente
                $transaction = FinancialTransaction::where('gateway_charge_id', $chargeId)
                    ->orWhere('order_id', $payload['id'] ?? '')
                    ->lockForUpdate()
                    ->first();

                if (!$transaction) {
                    Log::warning("[PagBankRefundWebhook] Nenhuma transação encontrada para charge {$chargeId}");
                    return;
                }

                // 2. Registro do Webhook Event Imutável
                $eventIdempotency = "WEBHOOK:PAGBANK:{$chargeId}:" . hash('sha256', $rawContent);
                
                $financialEvent = FinancialEvent::firstOrCreate(
                    ['idempotency_key' => $eventIdempotency],
                    [
                        'event_type' => 'refund_webhook_received',
                        'correlation_id' => (string) Str::uuid(),
                        'payload' => $payload,
                        'ip_address' => $request->ip(),
                        'user_agent' => $request->userAgent() ?? 'PagBank Webhook',
                        'schema_version' => 1,
                    ]
                );

                // 3. Processamento de Estorno Concluído / Cancelado
                if (in_array($chargeStatus, ['CANCELED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED'])) {
                    // Localiza o Refund associado
                    $refund = Refund::where('financial_transaction_id', $transaction->id)
                        ->whereIn('status', ['REQUESTED', 'APPROVED', 'PROCESSING'])
                        ->latest()
                        ->lockForUpdate()
                        ->first();

                    if ($refund) {
                        $refund->update([
                            'status' => 'SUCCEEDED',
                            'completed_at' => now(),
                        ]);

                        // Se ainda não gerou a reversão no ledger, gera agora
                        if (!$refund->reversal_journal_entry_id) {
                            $this->refundLedgerService->recordRefundReversal($refund, $financialEvent->id);
                        }
                    }

                    // Atualiza status da transação e dos contratos
                    $transaction->update([
                        'status' => 'REFUNDED',
                        'payment_status' => 'REFUNDED',
                        'cancellation_status' => 'CANCELLED',
                    ]);

                    Contrato::where('pagamento_id', $transaction->payment_id)
                        ->orWhere('order_id', $transaction->order_id)
                        ->update([
                            'cancellation_status' => 'CANCELLED',
                            'cancelled_at' => now(),
                        ]);

                    Log::info("[PagBankRefundWebhook] Transação e estorno {$transaction->id} reconciliados com sucesso via Webhook.");
                }
            });

            return response()->json(['success' => true]);

        } catch (\Throwable $e) {
            Log::error('[PagBankRefundWebhook] Erro no processamento do webhook: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
