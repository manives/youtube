<?php

namespace App\Services\Financial;

use App\DTO\Financial\JournalEntryDTO;
use App\DTO\Financial\TransactionDTO;
use App\Enums\Financial\LedgerAccountType;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\Refund;
use App\Models\Financial\Wallet;
use App\ValueObjects\Financial\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class RefundLedgerService
{
    private LedgerService $ledgerService;

    public function __construct(LedgerService $ledgerService)
    {
        $this->ledgerService = $ledgerService;
    }

    /**
     * Registra a reversão contábil do estorno em partidas dobradas no Ledger imutável.
     *
     * @param Refund $refund
     * @param int|string $financialEventId
     * @return LedgerJournalEntry
     */
    public function recordRefundReversal(Refund $refund, int|string $financialEventId): LedgerJournalEntry
    {
        return DB::transaction(function () use ($refund, $financialEventId) {
            $impact = $refund->split_reversal_snapshot ?? [];
            $refundAmount = new Money(number_format((float)$refund->requested_amount, 2, '.', ''));

            // 1. Conta Clearing / Reversão do Gateway
            // A carteira do usuário sistêmico ID 1 atua como GATEWAY_CLEARING
            $clearingWallet = Wallet::firstOrCreate(
                ['user_id' => 1],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                ]
            );

            // A carteira do usuário sistêmico ID 2 atua como PLATFORM_NET_REVENUE / PLATFORM_REVENUE
            $platformWallet = Wallet::firstOrCreate(
                ['user_id' => 2],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                ]
            );

            $transactions = [];

            // Perna 1: Crédito na conta de Reserva de Estorno / Gateway Clearing para devolver ao cliente
            $transactions[] = new TransactionDTO(
                $clearingWallet->id,
                LedgerAccountType::GATEWAY_CLEARING,
                'refund_reversal',
                'credit',
                $refundAmount->getAmount(),
                null,
                ['refund_id' => $refund->id, 'order_id' => $refund->order_id]
            );

            // Perna 2: Débito da Receita da Plataforma
            $platformAmountVal = (float)($impact['platform_reversal'] ?? 0.0);
            if ($platformAmountVal > 0) {
                $platformMoney = new Money(number_format($platformAmountVal, 2, '.', ''));
                $transactions[] = new TransactionDTO(
                    $platformWallet->id,
                    LedgerAccountType::PLATFORM_NET_REVENUE,
                    'refund_reversal',
                    'debit',
                    $platformMoney->getAmount(),
                    null,
                    ['refund_id' => $refund->id, 'entity' => 'platform']
                );
            }

            // Perna 3 & 4: Reversão dos Compositores, Promotores e Beneficiários
            // Busca os lançamentos originais do split no Ledger para essa transação/pagamento
            $transaction = $refund->transaction;
            $originalJournalEntry = null;
            if ($transaction) {
                if ($transaction->ledger_journal_entry_id) {
                    $originalJournalEntry = LedgerJournalEntry::find($transaction->ledger_journal_entry_id);
                }
                if (!$originalJournalEntry && $transaction->payment_id) {
                    $originalJournalEntry = LedgerJournalEntry::where('journal_type', 'hierarchical_split')
                        ->where('description', 'like', "%Pagamento #{$transaction->payment_id}%")
                        ->orWhere('description', 'like', "%{$transaction->gateway_transaction_id}%")
                        ->first();
                }
            }

            if ($originalJournalEntry && $originalJournalEntry->transactions->isNotEmpty()) {
                // Reverte cada lançamento de crédito original proporcionalmente
                $origTransactions = $originalJournalEntry->transactions->where('debit_credit_type', 'credit');
                $ratio = (float)$refund->requested_amount / max((float)($transaction->amount ?? $originalJournalEntry->total_debit), 0.01);

                foreach ($origTransactions as $origTx) {
                    $origAmount = (float)$origTx->amount;
                    $reversalAmt = round($origAmount * $ratio, 2);
                    if ($reversalAmt <= 0) continue;

                    $txWallet = Wallet::find($origTx->wallet_id) ?: $platformWallet;
                    $pendingMoney = new Money($txWallet->pending_balance);
                    $revMoney = new Money(number_format($reversalAmt, 2, '.', ''));

                    // Debita exatamente da mesma conta contábil que recebeu o crédito original
                    $accountEnum = LedgerAccountType::tryFrom($origTx->ledger_account) ?? LedgerAccountType::AUTHOR_PAYABLE;

                    $transactions[] = new TransactionDTO(
                        $txWallet->id,
                        $accountEnum,
                        'refund_reversal',
                        'debit',
                        $revMoney->getAmount(),
                        $origTx->id,
                        [
                            'refund_id' => $refund->id,
                            'original_transaction_id' => $origTx->id,
                            'wallet_id' => $txWallet->id,
                            'user_id' => $txWallet->user_id,
                            'account' => $origTx->ledger_account
                        ]
                    );
                }
            } else {
                // Fallback para o composerBreakdown do snapshot
                $composerBreakdown = $impact['composers_breakdown'] ?? [];
                if (!empty($composerBreakdown)) {
                    foreach ($composerBreakdown as $c) {
                        $cAmount = (float)($c['amount'] ?? 0.0);
                        if ($cAmount <= 0) continue;

                        $cMoney = new Money(number_format($cAmount, 2, '.', ''));
                        $cWallet = null;
                        if (!empty($c['wallet_id'])) {
                            $cWallet = Wallet::find($c['wallet_id']);
                        } elseif (!empty($c['user_id'])) {
                            $cWallet = Wallet::firstOrCreate(['user_id' => $c['user_id']]);
                        }

                        if (!$cWallet) {
                            $cWallet = $platformWallet;
                        }

                        $pendingMoney = new Money($cWallet->pending_balance);
                        $accountType = $pendingMoney->compare($cMoney) >= 0
                            ? LedgerAccountType::USER_PENDING
                            : LedgerAccountType::USER_AVAILABLE;

                        $transactions[] = new TransactionDTO(
                            $cWallet->id,
                            $accountType,
                            'refund_reversal',
                            'debit',
                            $cMoney->getAmount(),
                            null,
                            ['refund_id' => $refund->id, 'user_id' => $cWallet->user_id, 'entity' => 'composer']
                        );
                    }
                } else {
                    $composerAmountVal = (float)($impact['composer_reversal'] ?? 0.0);
                    if ($composerAmountVal > 0) {
                        $cMoney = new Money(number_format($composerAmountVal, 2, '.', ''));
                        $transactions[] = new TransactionDTO(
                            $platformWallet->id,
                            LedgerAccountType::AUTHOR_PAYABLE,
                            'refund_reversal',
                            'debit',
                            $cMoney->getAmount(),
                            null,
                            ['refund_id' => $refund->id, 'entity' => 'author_payable']
                        );
                    }
                }

                // Débito do Promoter (se houver)
                $promoterAmountVal = (float)($impact['promoter_reversal'] ?? 0.0);
                if ($promoterAmountVal > 0) {
                    $pMoney = new Money(number_format($promoterAmountVal, 2, '.', ''));
                    $transactions[] = new TransactionDTO(
                        $platformWallet->id,
                        LedgerAccountType::PROMOTER_COMMISSION_PAYABLE,
                        'refund_reversal',
                        'debit',
                        $pMoney->getAmount(),
                        null,
                        ['refund_id' => $refund->id, 'entity' => 'promoter']
                    );
                }
            }

            // Ajusta o total de débitos para coincidir com o total de créditos (garantindo paridade exata)
            $totalDebit = '0.00000000';
            foreach ($transactions as $t) {
                if ($t->debitCreditType === 'debit') {
                    $totalDebit = bcadd($totalDebit, $t->amount, 8);
                }
            }

            $creditAmount = $refundAmount->getAmount();
            $diff = bcsub($creditAmount, $totalDebit, 8);

            if (bccomp($diff, '0.00000000', 8) !== 0) {
                // Ajusta a diferença de centavos na conta da plataforma
                $transactions[] = new TransactionDTO(
                    $platformWallet->id,
                    LedgerAccountType::PLATFORM_NET_REVENUE,
                    'refund_reversal_adjustment',
                    bccomp($diff, '0.00000000', 8) > 0 ? 'debit' : 'credit',
                    abs((float)$diff),
                    null,
                    ['refund_id' => $refund->id, 'note' => 'Rounding discrepancy resolution']
                );
            }

            $dto = new JournalEntryDTO(
                $financialEventId,
                'refund_engine',
                'refund_reversal',
                "Reversao financeira de estorno. Refund ID: {$refund->id}. Pedido: {$refund->order_id}",
                $transactions
            );

            $journal = $this->ledgerService->record($dto);

            $refund->update([
                'reversal_journal_entry_id' => $journal->id,
                'status' => 'SUCCEEDED',
                'completed_at' => now(),
            ]);

            Log::info('[RefundLedgerService] Reversão contábil concluída no Ledger com sucesso', [
                'refund_id' => $refund->id,
                'journal_id' => $journal->id,
                'amount' => $refund->requested_amount
            ]);

            return $journal;
        });
    }
}
