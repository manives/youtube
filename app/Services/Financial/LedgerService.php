<?php

namespace App\Services\Financial;

use App\DTO\Financial\JournalEntryDTO;
use App\Models\Financial\Wallet;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\WalletTransaction;
use App\ValueObjects\Financial\Money;
use App\Enums\Financial\JournalStatus;
use App\Enums\Financial\LedgerAccountType;
use App\Exceptions\Financial\LedgerOutOfBalanceException;
use App\Exceptions\Financial\WalletFrozenException;
use App\Exceptions\Financial\InsufficientFundsException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class LedgerService
{
    private JournalValidatorService $validator;
    private JournalStateMachineService $stateMachine;

    public function __construct(
        JournalValidatorService $validator,
        JournalStateMachineService $stateMachine
    ) {
        $this->validator = $validator;
        $this->stateMachine = $stateMachine;
    }

    /**
     * Registra atômicamente um lote de lançamentos contábeis em partidas dobradas (Journal Entry).
     * Abre uma transação atômica com até 3 retentativas automáticas em caso de deadlocks.
     */
    public function record(JournalEntryDTO $dto): LedgerJournalEntry
    {
        // 1. Validação imediata de paridade contábil (soma-zero) em memória antes do banco
        $this->validator->validate($dto);

        // 2. Transação atômica com retry inteligente para concorrência (deadlocks) [33]
        return DB::transaction(function () use ($dto) {
            
            // A. Lock pessimista ordenado para evitar deadlocks cíclicos [34]
            // Coleta todas as wallets impactadas e as ordena sequencialmente
            $walletIds = collect($dto->transactions)
                ->map(fn($t) => (int)$t->walletId)
                ->unique()
                ->sort()
                ->toArray();

            $wallets = [];
            foreach ($walletIds as $walletId) {
                // Executa lock pessimista com timeout implícito [34]
                $wallets[$walletId] = Wallet::where('id', $walletId)
                    ->lockForUpdate()
                    ->firstOrFail();

                // Verifica se a carteira está congelada para depósitos ou saques
                if (!$wallets[$walletId]->can_receive && $dto->journalType !== 'reversal') {
                    throw new WalletFrozenException(
                        sprintf("Wallet ID %d is frozen and cannot receive credits.", $walletId)
                    );
                }
            }

            // B. Geração atômica da sequência global contábil do Journal [E]
            // No MVP, utilizamos a concorrência de bloqueio de tabela auxiliar do MySQL
            $latestJournal = LedgerJournalEntry::lockForUpdate()->latest('journal_sequence')->first();
            $nextJournalSequence = $latestJournal ? $latestJournal->journal_sequence + 1 : 1;

            // C. Persistência do Agrupador contábil Journal Entry
            $journal = LedgerJournalEntry::create([
                'journal_uuid' => (string) Str::uuid(),
                'financial_event_id' => $dto->financialEventId,
                'journal_sequence' => $nextJournalSequence,
                'source_event_type' => $dto->sourceEventType,
                'journal_type' => $dto->journalType,
                'status' => JournalStatus::PENDING->value,
                'description' => $dto->description,
                'total_debit' => $dto->transactions[0]->amount, // total_debit calculado no validador
                'total_credit' => $dto->transactions[0]->amount,
                'processed_at' => now(),
            ]);

            // D. Transiciona estado do Journal de pending para processing
            $this->stateMachine->transition($journal->status, 'processing');
            $journal->update(['status' => JournalStatus::PROCESSING->value]);

            // E. Processamento individual de cada perna da transação (partida dobrada)
            foreach ($dto->transactions as $transaction) {
                $wallet = $wallets[(int)$transaction->walletId];
                
                // Calcula a próxima sequence sequencial linear única por wallet [3]
                $latestTx = WalletTransaction::where('wallet_id', $wallet->id)
                    ->lockForUpdate()
                    ->latest('ledger_sequence')
                    ->first();
                    
                $nextSequence = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
                $previousHash = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);

                // Geração da chave criptográfica Hash-Chain contábil [103] [C]
                $amountString = (string) (new Money($transaction->amount));
                $ledgerHash = hash('sha256', implode(':', [
                    $wallet->id,
                    $nextSequence,
                    $amountString,
                    $previousHash
                ]));

                // Persiste o lançamento contábil append-only no ledger [49]
                $walletTransaction = WalletTransaction::create([
                    'transaction_uuid' => (string) Str::uuid(),
                    'wallet_id' => $wallet->id,
                    'ledger_journal_entry_id' => $journal->id,
                    'created_by_event_id' => $dto->financialEventId,
                    'reversal_of_transaction_id' => $transaction->reversalOfTransactionId,
                    'ledger_sequence' => $nextSequence,
                    'ledger_account' => $transaction->ledgerAccount->value,
                    'transaction_type' => $transaction->transactionType,
                    'debit_credit_type' => $transaction->debitCreditType,
                    'amount' => $amountString,
                    'balance_after' => null, // balance_after opcional cache visual [B]
                    'ledger_hash' => $ledgerHash,
                    'previous_ledger_hash' => $previousHash,
                    'metadata' => $transaction->metadata,
                ]);

                // F. Atualiza atômicamente as Projeções/Cache do saldo da carteira [1] [106]
                $this->updateWalletCacheProjection($wallet, $transaction);
            }

            // G. Conclui com sucesso a máquina de estados contábil
            $this->stateMachine->transition($journal->status, 'committed');
            $journal->update([
                'status' => JournalStatus::COMMITTED->value,
                'settled_at' => now(),
            ]);

            return $journal;

        }, 3); // 3 tentativas em caso de deadlocks concorrentes [33]
    }

    /**
     * Atualiza as colunas de projeção em cache do saldo das wallets com base nas regras contábeis.
     */
    private function updateWalletCacheProjection(Wallet $wallet, $transaction): void
    {
        $amount = new Money($transaction->amount);
        $available = new Money($wallet->available_balance);
        $pending = new Money($wallet->pending_balance);
        $blocked = new Money($wallet->blocked_balance);
        $accounting = new Money($wallet->accounting_balance);

        // Aplica o crédito ou débito na respectiva conta do Plano de Contas
        switch ($transaction->ledgerAccount) {
            case LedgerAccountType::USER_AVAILABLE:
                if ($transaction->debitCreditType === 'credit') {
                    $wallet->available_balance = $available->add($amount)->getAmount();
                    $wallet->accounting_balance = $accounting->add($amount)->getAmount();
                } else {
                    // Permite saldo negativo controlado em caso de chargeback, estorno ou reversão [13] [38]
                    $isDisputeOrReversal = in_array($transaction->transactionType, ['chargeback', 'reversal', 'refund_reversal', 'refund_reversal_adjustment']);
                    if ($available->compare($amount) < 0 && !$isDisputeOrReversal) {
                        throw new InsufficientFundsException("Insufficient funds in available wallet.");
                    }
                    $wallet->available_balance = $available->subtract($amount)->getAmount();
                    $wallet->accounting_balance = $accounting->subtract($amount)->getAmount();
                }
                break;

            case LedgerAccountType::USER_PENDING:
            case LedgerAccountType::AUTHOR_PAYABLE:
            case LedgerAccountType::SERVICE_PROVIDER_PAYABLE:
            case LedgerAccountType::PROMOTER_COMMISSION_PAYABLE:
            case LedgerAccountType::REFERRAL_BONUS_PAYABLE:
                if ($transaction->debitCreditType === 'credit') {
                    $wallet->pending_balance = $pending->add($amount)->getAmount();
                    $wallet->accounting_balance = $accounting->add($amount)->getAmount();
                } else {
                    $wallet->pending_balance = $pending->subtract($amount)->getAmount();
                    $wallet->accounting_balance = $accounting->subtract($amount)->getAmount();
                }
                break;

            case LedgerAccountType::USER_BLOCKED:
                if ($transaction->debitCreditType === 'credit') {
                    $wallet->blocked_balance = $blocked->add($amount)->getAmount();
                    $wallet->accounting_balance = $accounting->add($amount)->getAmount();
                } else {
                    $wallet->blocked_balance = $blocked->subtract($amount)->getAmount();
                    $wallet->accounting_balance = $accounting->subtract($amount)->getAmount();
                }
                break;

            case LedgerAccountType::PLATFORM_REVENUE:
            case LedgerAccountType::GATEWAY_CLEARING:
            case LedgerAccountType::CHARGEBACK_RESERVE:
            case LedgerAccountType::REFUND_RESERVE:
            case LedgerAccountType::PLATFORM_NET_REVENUE:
            case LedgerAccountType::TAX_PAYABLE:
            case LedgerAccountType::OPERATIONAL_RESERVE:
            case LedgerAccountType::CHARITY_PAYABLE:
                if ($transaction->debitCreditType === 'credit') {
                    $wallet->available_balance = $available->add($amount)->getAmount();
                    $wallet->accounting_balance = $accounting->add($amount)->getAmount();
                } else {
                    $wallet->available_balance = $available->subtract($amount)->getAmount();
                    $wallet->accounting_balance = $accounting->subtract($amount)->getAmount();
                }
                break;
        }

        // Incrementa a versão do cache de saldo da carteira para auditoria de drift [105]
        $wallet->balance_version += 1;
        $wallet->save();
    }
}
