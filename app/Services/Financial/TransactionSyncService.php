<?php

namespace App\Services\Financial;

use App\Models\Financial\FinancialTransaction;
use App\Models\Financial\FinancialTransactionItem;
use App\Models\Financial\Wallet;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Str;
use Carbon\Carbon;

class TransactionSyncService
{
    /**
     * Sincroniza ou cria uma FinancialTransaction a partir de um Payment do PagBank
     */
    public function syncFromPayment(Payment $payment): FinancialTransaction
    {
        $existing = FinancialTransaction::where('order_id', $payment->order_id)
            ->orWhere('payment_id', $payment->id)
            ->first();

        $paidAt = $payment->paid_at;
        $cancellationDays = 7;
        $deadline = $paidAt ? $paidAt->copy()->addDays($cancellationDays)->endOfDay() : null;

        // Extrai o charge_id se existir nos dados do pagamento
        $chargeId = null;
        if (!empty($payment->payment_data['charges'][0]['id'])) {
            $chargeId = $payment->payment_data['charges'][0]['id'];
        }

        // Recupera o comprador
        $buyerId = $payment->user_id ?? 1;

        // Monta o snapshot financeiro do split caso não exista
        $splitSnapshot = $this->buildSplitSnapshot($payment);

        $status = 'PENDING';
        if (in_array(strtoupper($payment->status), ['PAID', 'COMPLETED', 'AUTHORIZED', 'AVAILABLE', 'APPROVED'])) {
            $status = 'PAID';
        } elseif (in_array(strtoupper($payment->status), ['REFUNDED'])) {
            $status = 'REFUNDED';
        } elseif (in_array(strtoupper($payment->status), ['CANCELED', 'CANCELLED', 'DECLINED'])) {
            $status = 'CANCELED';
        }

        $type = 'LICENSING';
        if ($payment->payment_type === 'credit_purchase' || str_starts_with((string)$payment->reference_id, 'CREDIT-')) {
            $type = 'CREDIT_PURCHASE';
        }

        $txData = [
            'uuid' => $existing ? $existing->uuid : (string) Str::uuid(),
            'order_id' => $payment->order_id ?: ('ORD-' . $payment->id),
            'payment_id' => $payment->id,
            'buyer_id' => $buyerId,
            'type' => $type,
            'status' => $status,
            'payment_status' => $payment->status,
            'amount' => (float) $payment->amount,
            'currency' => 'BRL',
            'payment_method' => strtoupper($payment->payment_type ?? 'PIX'),
            'gateway' => 'pagbank',
            'gateway_transaction_id' => $payment->reference_id,
            'gateway_charge_id' => $chargeId,
            'cancellation_window_days' => $cancellationDays,
            'cancellation_deadline' => $existing && $existing->cancellation_deadline ? $existing->cancellation_deadline : $deadline,
            'paid_at' => $paidAt,
            'financial_split_snapshot' => $existing && $existing->financial_split_snapshot ? $existing->financial_split_snapshot : $splitSnapshot,
            'metadata' => [
                'customer_name' => $payment->customer_name,
                'customer_email' => $payment->customer_email,
                'coupon_id' => $payment->coupon_id,
                'discount' => $payment->valor_desconto_aplicado,
            ],
            'created_at' => $payment->created_at ?? now(),
            'updated_at' => $payment->updated_at ?? now(),
        ];

        if ($existing) {
            $existing->update($txData);
            $transaction = $existing;
        } else {
            $transaction = new FinancialTransaction($txData);
            if ($payment->created_at) {
                $transaction->created_at = $payment->created_at;
            }
            if ($payment->updated_at) {
                $transaction->updated_at = $payment->updated_at;
            }
            $transaction->save();

            // Cria itens da transação a partir dos contratos
            $contratos = $payment->contratos;
            if ($contratos->isNotEmpty()) {
                foreach ($contratos as $c) {
                    FinancialTransactionItem::create([
                        'uuid' => (string) Str::uuid(),
                        'financial_transaction_id' => $transaction->id,
                        'item_type' => 'licensing',
                        'description' => "Licenciamento: " . ($c->titulo ?: 'Obra Musical'),
                        'quantity' => 1,
                        'unit_amount' => (float)$payment->amount,
                        'total_amount' => (float)$payment->amount,
                        'contract_id' => $c->id,
                        'music_id' => null,
                        'licensing_type' => $c->tipo_liberacao ?: 'padrao',
                    ]);
                }
            } else {
                FinancialTransactionItem::create([
                    'uuid' => (string) Str::uuid(),
                    'financial_transaction_id' => $transaction->id,
                    'item_type' => $type === 'CREDIT_PURCHASE' ? 'credit_package' : 'general',
                    'description' => $type === 'CREDIT_PURCHASE' ? 'Pacote de Créditos' : 'Aquisição de Serviço',
                    'quantity' => 1,
                    'unit_amount' => (float)$payment->amount,
                    'total_amount' => (float)$payment->amount,
                ]);
            }
        }

        return $transaction;
    }

    /**
     * Constrói snapshot do split da transação
     */
    private function buildSplitSnapshot(Payment $payment): array
    {
        $total = (float) $payment->amount;
        $platformFee = round($total * 0.10, 2); // 10% padrão
        $promoterFee = round($total * 0.10, 2); // 10% padrão
        $composerFee = round($total - $platformFee - $promoterFee, 2);

        // Busca compositores do contrato se existirem
        $composerDetails = [];
        $contrato = $payment->contratos->first();
        if ($contrato && !empty($contrato->dados_adicionais['cedentes'])) {
            $cedentes = $contrato->dados_adicionais['cedentes'];
            foreach ($cedentes as $ced) {
                $share = (float)($ced['percentual'] ?? 100.0);
                $cAmount = round($composerFee * ($share / 100.0), 2);
                $composerDetails[] = [
                    'user_id' => $ced['user_id'] ?? null,
                    'name' => $ced['nome'] ?? 'Compositor',
                    'share_percent' => $share,
                    'amount' => $cAmount,
                ];
            }
        }

        return [
            'gross_amount' => $total,
            'platform_amount' => $platformFee,
            'composer_amount' => $composerFee,
            'promoter_amount' => $promoterFee,
            'composer_details' => $composerDetails,
            'currency' => 'BRL',
            'created_at' => now()->toIso8601String(),
        ];
    }
}
