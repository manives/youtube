<?php

namespace App\Services\Financial;

use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Models\Financial\WalletProjectionSnapshot;
use App\ValueObjects\Financial\Money;
use App\Enums\Financial\LedgerAccountType;
use Illuminate\Support\Facades\DB;

class WalletRebuilderService
{
    /**
     * Reconstrói as projeções em cache (saldo) da carteira virtual a partir do ledger contábil.
     * Garante o travamento pessimista para evitar interferências durante o processo de auditoria/reconstrução.
     */
    public function rebuild(int $walletId): Wallet
    {
        return DB::transaction(function () use ($walletId) {
            
            // 1. Lock pessimista da carteira
            $wallet = Wallet::where('id', $walletId)->lockForUpdate()->firstOrFail();

            // 2. Calcula as somas algébricas do Ledger para cada tipo de conta
            $available = $this->calculateAccountBalanceAlgebraically($wallet->id, [
                LedgerAccountType::USER_AVAILABLE,
                LedgerAccountType::PLATFORM_REVENUE,
                LedgerAccountType::GATEWAY_CLEARING,
                LedgerAccountType::CHARGEBACK_RESERVE,
                LedgerAccountType::REFUND_RESERVE,
                LedgerAccountType::PLATFORM_NET_REVENUE,
                LedgerAccountType::TAX_PAYABLE,
                LedgerAccountType::OPERATIONAL_RESERVE,
                LedgerAccountType::CHARITY_PAYABLE,
            ]);
            $pending = $this->calculateAccountBalanceAlgebraically($wallet->id, [
                LedgerAccountType::USER_PENDING,
                LedgerAccountType::AUTHOR_PAYABLE,
                LedgerAccountType::SERVICE_PROVIDER_PAYABLE,
                LedgerAccountType::PROMOTER_COMMISSION_PAYABLE,
                LedgerAccountType::REFERRAL_BONUS_PAYABLE,
            ]);
            $blocked = $this->calculateAccountBalanceAlgebraically($wallet->id, [
                LedgerAccountType::USER_BLOCKED,
            ]);
            
            // Saldo total formal do ledger = disponível + pendente + bloqueado
            $accounting = $available->add($pending)->add($blocked);

            // 3. Atualiza os saldos e incrementa a versão da projeção da carteira
            $wallet->available_balance = $available->getAmount();
            $wallet->pending_balance = $pending->getAmount();
            $wallet->blocked_balance = $blocked->getAmount();
            $wallet->accounting_balance = $accounting->getAmount();
            $wallet->balance_version += 1;
            $wallet->save();

            // 4. Cria um Snapshot incremental contábil para acelerar futuros rebuilds [H]
            $latestTx = WalletTransaction::where('wallet_id', $wallet->id)->latest('ledger_sequence')->first();
            $ledgerSequence = $latestTx ? $latestTx->ledger_sequence : 0;

            WalletProjectionSnapshot::create([
                'wallet_id' => $wallet->id,
                'balance_version' => $wallet->balance_version,
                'ledger_sequence' => $ledgerSequence,
                'available_balance' => $wallet->available_balance,
                'pending_balance' => $wallet->pending_balance,
                'blocked_balance' => $wallet->blocked_balance,
                'accounting_balance' => $wallet->accounting_balance,
            ]);

            return $wallet;
        });
    }

    /**
     * Calcula algébricamente o saldo do ledger para contas específicas.
     */
    private function calculateAccountBalanceAlgebraically(int $walletId, LedgerAccountType|array $accounts): Money
    {
        $accountValues = is_array($accounts) 
            ? array_map(fn($acc) => $acc->value, $accounts) 
            : [$accounts->value];

        $totals = WalletTransaction::where('wallet_id', $walletId)
            ->whereIn('ledger_account', $accountValues)
            ->select('debit_credit_type', DB::raw('SUM(amount) as total'))
            ->groupBy('debit_credit_type')
            ->pluck('total', 'debit_credit_type')
            ->toArray();

        $credits = new Money((string) ($totals['credit'] ?? '0.00000000'));
        $debits = new Money((string) ($totals['debit'] ?? '0.00000000'));

        return $credits->subtract($debits);
    }
}
