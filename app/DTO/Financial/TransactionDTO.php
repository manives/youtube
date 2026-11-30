<?php

namespace App\DTO\Financial;

use App\Enums\Financial\LedgerAccountType;

final class TransactionDTO
{
    public readonly string $walletId;
    public readonly LedgerAccountType $ledgerAccount;
    public readonly string $transactionType;
    public readonly string $debitCreditType; // 'debit' or 'credit'
    public readonly string $amount; // string representativa via Money VO
    public readonly ?string $reversalOfTransactionId;
    public readonly ?array $metadata;

    public function __construct(
        string|int $walletId,
        LedgerAccountType $ledgerAccount,
        string $transactionType,
        string $debitCreditType,
        string $amount,
        ?string $reversalOfTransactionId = null,
        ?array $metadata = null
    ) {
        $this->walletId = (string) $walletId;
        $this->ledgerAccount = $ledgerAccount;
        $this->transactionType = $transactionType;
        $this->debitCreditType = $debitCreditType;
        $this->amount = $amount;
        $this->reversalOfTransactionId = $reversalOfTransactionId;
        $this->metadata = $metadata;
    }
}
