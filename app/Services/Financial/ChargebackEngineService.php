<?php

namespace App\Services\Financial;

use App\DTO\Financial\JournalEntryDTO;
use App\DTO\Financial\TransactionDTO;
use App\Enums\Financial\LedgerAccountType;
use App\ValueObjects\Financial\Money;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\WalletTransaction;
use App\Models\Financial\Wallet;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ChargebackEngineService
{
    private LedgerService $ledgerService;

    public function __construct(LedgerService $ledgerService)
    {
        $this->ledgerService = $ledgerService;
    }

    /**
     * Processa a contestação de um pagamento (Chargeback), executando a reversão
     * proporcional de créditos em partidas dobradas.
     *
     * @param string $chargebackUuid UUID público do chargeback.
     * @param string $gatewayCaseId ID do caso no gateway parceiro.
     * @param string $disputeReason Motivo da contestação.
     * @param string $disputedAmount Valor contestado.
     * @param string|int $originalJournalId ID do Journal Entry original do split de vendas.
     * @param string|int $financialEventId ID do evento financeiro.
     * @return LedgerJournalEntry
     */
    public function processChargeback(
        string $chargebackUuid,
        string $gatewayCaseId,
        string $disputeReason,
        string $disputedAmount,
        string|int $originalJournalId,
        string|int $financialEventId
    ): LedgerJournalEntry {
        return DB::transaction(function () use (
            $chargebackUuid,
            $gatewayCaseId,
            $disputeReason,
            $disputedAmount,
            $originalJournalId,
            $financialEventId
        ) {
            // 1. Obtém as transações de crédito do split original
            $originalTransactions = WalletTransaction::where('ledger_journal_entry_id', $originalJournalId)
                ->where('debit_credit_type', 'credit')
                ->get();

            $moneyDisputed = new Money($disputedAmount);

            // 2. Cria o caso físico de chargeback no banco
            DB::table('chargeback_cases')->insert([
                'chargeback_uuid' => $chargebackUuid,
                'ledger_journal_entry_id' => $originalJournalId,
                'gateway_case_id' => $gatewayCaseId,
                'dispute_reason' => $disputeReason,
                'disputed_amount' => $moneyDisputed->getAmount(),
                'status' => 'opened',
                'created_at' => now(),
            ]);

            $reversalTransactions = [];

            // A perna de CREDIT correspondente para compensar o estorno na conta de reserva de chargeback
            $clearingWallet = Wallet::firstOrCreate(
                ['user_id' => 1],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                ]
            );

            // Credita a conta de reservas de chargeback/gateway clearing
            $reversalTransactions[] = new TransactionDTO(
                $clearingWallet->id,
                LedgerAccountType::CHARGEBACK_RESERVE,
                'chargeback',
                'credit',
                $moneyDisputed->getAmount()
            );

            // 3. Estorna proporcionalmente cada perna creditada no split original
            foreach ($originalTransactions as $origTx) {
                $wallet = Wallet::findOrFail($origTx->wallet_id);
                $pending = new Money($wallet->pending_balance);
                $origAmount = new Money($origTx->amount);

                // Determina de qual conta contábil do usuário reter os fundos.
                // Se a transação original foi para pending e ainda há saldo pendente suficiente, debita pending.
                // Caso contrário, debita available (que pode ir para saldo negativo controlado).
                $accountType = LedgerAccountType::USER_AVAILABLE;
                if ($origTx->ledger_account === LedgerAccountType::USER_PENDING->value && $pending->compare($origAmount) >= 0) {
                    $accountType = LedgerAccountType::USER_PENDING;
                }

                $reversalTransactions[] = new TransactionDTO(
                    $wallet->id,
                    $accountType,
                    'chargeback',
                    'debit',
                    $origAmount->getAmount(),
                    $origTx->id // Referencia a transação estornada
                );
            }

            // 4. Grava a transação contábil de reversão no ledger
            $dto = new JournalEntryDTO(
                $financialEventId,
                'webhook',
                'reversal',
                "Estorno proporcional por contestacao (Chargeback). Caso ID: {$gatewayCaseId}",
                $reversalTransactions
            );

            return $this->ledgerService->record($dto);
        });
    }
}
