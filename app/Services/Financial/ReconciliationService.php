<?php

namespace App\Services\Financial;

use App\Models\Financial\Wallet;
use App\Models\Financial\FinancialIncident;
use App\ValueObjects\Financial\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ReconciliationService
{
    private WalletRebuilderService $rebuilderService;

    public function __construct(WalletRebuilderService $rebuilderService)
    {
        $this->rebuilderService = $rebuilderService;
    }

    /**
     * Executa a auditoria de reconciliação contábil em todas as carteiras.
     * Cruza os saldos das carteiras virtuais com a soma algébrica das transações do ledger imutável.
     *
     * @param string|int $correlationId ID de correlação administrativa/sistema.
     * @return array Resumo contendo estatísticas do processamento da reconciliação.
     */
    public function runContabilAudit(string|int $correlationId): array
    {
        return DB::transaction(function () use ($correlationId) {
            
            $wallets = Wallet::lockForUpdate()->get();

            $totalLedger = new Money('0.00000000');
            $totalCached = new Money('0.00000000');
            $driftCount = 0;
            $processedCount = 0;

            foreach ($wallets as $wallet) {
                // 1. Calcula a soma algébrica real do ledger (soma de todas as contas da carteira)
                $rawBalance = DB::table('wallet_transactions')
                    ->where('wallet_id', $wallet->id)
                    ->selectRaw("SUM(CASE WHEN debit_credit_type = 'credit' THEN amount ELSE -amount END) as total")
                    ->value('total') ?? '0.00000000';

                $ledgerBalance = new Money($rawBalance);
                $cachedBalance = new Money($wallet->accounting_balance);

                $totalLedger = $totalLedger->add($ledgerBalance);
                $totalCached = $totalCached->add($cachedBalance);

                // 2. Compara saldos com bccomp
                if ($ledgerBalance->compare($cachedBalance) !== 0) {
                    $driftCount++;

                    // A. Registra o incidente contábil de severidade alta
                    FinancialIncident::create([
                        'correlation_id' => (string) $correlationId,
                        'incident_type' => 'wallet_projection_drift',
                        'severity' => 'high',
                        'payload' => [
                            'wallet_id' => $wallet->id,
                            'cache_available' => $wallet->available_balance,
                            'cache_pending' => $wallet->pending_balance,
                            'cache_blocked' => $wallet->blocked_balance,
                            'cache_accounting' => $wallet->accounting_balance,
                            'ledger_algebraic' => $ledgerBalance->getAmount(),
                            'delta' => bcsub($ledgerBalance->getAmount(), $wallet->accounting_balance, 8),
                        ],
                    ]);

                    // B. Força a reconstrução imediata da projeção da carteira
                    $this->rebuilderService->rebuild($wallet->id);
                }

                $processedCount++;
            }

            // 3. Calcula o Delta Geral da plataforma
            $delta = $totalLedger->subtract($totalCached);

            // 4. Registra o snapshot histórico de reconciliação contábil
            DB::table('reconciliation_snapshots')->insert([
                'snapshot_uuid' => (string) Str::uuid(),
                'ledger_total' => $totalLedger->getAmount(),
                'gateway_total' => $totalCached->getAmount(), // saldo total cacheado
                'delta' => $delta->getAmount(),
                'snapshot_date' => now()->toDateString(),
                'created_at' => now(),
            ]);

            return [
                'processed_wallets' => $processedCount,
                'drifts_detected' => $driftCount,
                'ledger_total_volume' => $totalLedger->getAmount(),
                'delta_volume' => $delta->getAmount(),
            ];
        });
    }

    /**
     * Reconcilia transações locais de vendas com relatórios de liquidação de gateways.
     */
    public function reconcileGatewayTransactions(
        string $gatewayName,
        array $gatewayTransactions,
        string|int $correlationId
    ): array {
        $reconciledCount = 0;
        $unmatchedCount = 0;

        foreach ($gatewayTransactions as $tx) {
            $externalId = $tx['external_id'];
            $amount = new Money($tx['amount']);

            // Verifica se a transação correspondente existe em logs de webhook
            $exists = DB::table('gateway_webhook_logs')
                ->where('gateway_name', $gatewayName)
                ->where('external_event_id', $externalId)
                ->exists();

            if ($exists) {
                $reconciledCount++;
            } else {
                $unmatchedCount++;

                // Registra incidente de descompasso de gateway
                FinancialIncident::create([
                    'severity' => 'medium',
                    'correlation_id' => (string) $correlationId,
                    'incident_type' => 'gateway_unmatched_transaction',
                    'payload' => [
                        'gateway' => $gatewayName,
                        'external_event_id' => $externalId,
                        'amount' => $amount->getAmount(),
                    ],
                ]);
            }
        }

        return [
            'reconciled' => $reconciledCount,
            'unmatched' => $unmatchedCount,
        ];
    }
}
