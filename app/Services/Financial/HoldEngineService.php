<?php

namespace App\Services\Financial;

use App\DTO\Financial\JournalEntryDTO;
use App\DTO\Financial\TransactionDTO;
use App\Enums\Financial\LedgerAccountType;
use App\ValueObjects\Financial\Money;
use App\Models\Financial\FinancialHold;
use App\Models\Financial\Wallet;
use Illuminate\Support\Facades\DB;

class HoldEngineService
{
    private LedgerService $ledgerService;

    public function __construct(LedgerService $ledgerService)
    {
        $this->ledgerService = $ledgerService;
    }

    /**
     * Registra uma quarentena/retenção temporária de saldo (ex: 30 dias para cartão).
     *
     * @param string|int $walletId ID da carteira.
     * @param string $amount Valor a reter.
     * @param string $reason Motivo do hold.
     * @param string $expiresAt Data/Hora de expiração (ISO 8601 ou Carbon).
     * @return FinancialHold
     */
    public function createHold(
        string|int $walletId,
        string $amount,
        string $reason,
        string $expiresAt
    ): FinancialHold {
        return FinancialHold::create([
            'wallet_id' => $walletId,
            'amount' => (string) (new Money($amount)),
            'reserve_reason' => $reason,
            'expires_at' => $expiresAt,
            'released_at' => null,
        ]);
    }

    /**
     * Libera imediatamente uma retenção específica, transferindo do saldo pendente para o disponível.
     *
     * @param string|int $holdId ID do hold.
     * @param string|int $financialEventId ID do evento financeiro que disparou a liberação.
     * @return void
     */
    public function releaseHold(string|int $holdId, string|int $financialEventId): void
    {
        DB::transaction(function () use ($holdId, $financialEventId) {
            $hold = FinancialHold::where('id', $holdId)
                ->whereNull('released_at')
                ->lockForUpdate()
                ->firstOrFail();

            $amountString = (string) (new Money($hold->amount));

            // Executa a transação contábil no ledger:
            // DEBIT USER_PENDING
            // CREDIT USER_AVAILABLE
            $dto = new JournalEntryDTO(
                $financialEventId,
                'scheduler',
                'hold_release',
                "Liberacao de quarentena. Hold ID: {$hold->id}. Motivo: {$hold->reserve_reason}",
                [
                    new TransactionDTO(
                        $hold->wallet_id,
                        LedgerAccountType::USER_PENDING,
                        'hold_release',
                        'debit',
                        $amountString
                    ),
                    new TransactionDTO(
                        $hold->wallet_id,
                        LedgerAccountType::USER_AVAILABLE,
                        'hold_release',
                        'credit',
                        $amountString
                    ),
                ]
            );

            $this->ledgerService->record($dto);

            // Marca o hold como liberado
            $hold->update([
                'released_at' => now(),
            ]);
        });
    }

    /**
     * Varre e libera automaticamente todas as quarentenas que já expiraram.
     *
     * @param string|int $financialEventId ID do evento de scheduler.
     * @return int Quantidade de holds liberados.
     */
    public function releaseExpiredHolds(string|int $financialEventId): int
    {
        return DB::transaction(function () use ($financialEventId) {
            $expiredHolds = FinancialHold::with('wallet.user')
                ->whereNull('released_at')
                ->where('expires_at', '<=', now())
                ->lockForUpdate()
                ->get();

            $count = 0;
            foreach ($expiredHolds as $hold) {
                // Trava de Conformidade: Só libera o saldo se o usuário tiver pelo menos 30 pontos no KYC
                if ($hold->wallet && $hold->wallet->user && $hold->wallet->user->kyc_score < 30) {
                    continue;
                }

                $this->releaseHold($hold->id, $financialEventId);
                $count++;
            }

            return $count;
        });
    }
}
