<?php

namespace App\Services\Financial;

use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Models\Financial\FinancialIncident;
use App\ValueObjects\Financial\Money;
use App\Enums\Financial\LedgerAccountType;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class WalletProjectionIntegrityService
{
    /**
     * Compara o saldo em cache da carteira contra a soma algébrica real do ledger imutável.
     * Se houver divergências, registra o incidente crítico físico e dispara o job de correção automática.
     */
    public function validate(Wallet $wallet): bool
    {
        $availableAccounts = [
            LedgerAccountType::USER_AVAILABLE->value,
            LedgerAccountType::PLATFORM_REVENUE->value,
            LedgerAccountType::GATEWAY_CLEARING->value,
            LedgerAccountType::CHARGEBACK_RESERVE->value,
            LedgerAccountType::REFUND_RESERVE->value,
            LedgerAccountType::PLATFORM_NET_REVENUE->value,
            LedgerAccountType::PROMOTER_COMMISSION_PAYABLE->value,
            LedgerAccountType::TAX_PAYABLE->value,
            LedgerAccountType::OPERATIONAL_RESERVE->value,
            LedgerAccountType::CHARITY_PAYABLE->value,
        ];

        // 1. Calcula o saldo algébrico puro somando os créditos e subtraindo os débitos em contas disponíveis
        $totals = WalletTransaction::where('wallet_id', $wallet->id)
            ->whereIn('ledger_account', $availableAccounts)
            ->select('debit_credit_type', DB::raw('SUM(amount) as total'))
            ->groupBy('debit_credit_type')
            ->pluck('total', 'debit_credit_type')
            ->toArray();

        $credits = new Money($totals['credit'] ?? '0.00000000');
        $debits = new Money($totals['debit'] ?? '0.00000000');
        
        // Saldo real = créditos - débitos
        $actualLedgerBalance = $credits->subtract($debits);

        // 2. Compara o saldo real do ledger contra o cache disponível da carteira via bccomp
        $cacheBalance = new Money($wallet->available_balance);

        if ($actualLedgerBalance->compare($cacheBalance) !== 0) {
            
            // Registra um incidente contábil de prioridade crítica imediato
            FinancialIncident::create([
                'severity' => 'critical',
                'correlation_id' => (string) Str::uuid(),
                'incident_type' => 'wallet_projection_drift',
                'payload' => [
                    'wallet_id' => $wallet->id,
                    'cache_balance' => $cacheBalance->getAmount(),
                    'ledger_balance' => $actualLedgerBalance->getAmount(),
                    'message' => 'Accounting balance mismatch detected between wallet cache and actual ledger.'
                ]
            ]);

            // Retorna falso indicando que a integridade foi corrompida e precisa de Rebuild
            return false;
        }

        return true;
    }
}
