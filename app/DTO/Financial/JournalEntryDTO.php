<?php

namespace App\DTO\Financial;

final class JournalEntryDTO
{
    public readonly string $financialEventId;
    public readonly string $sourceEventType; // e.g., webhook, admin_adjustment
    public readonly string $journalType; // e.g., payment_split, chargeback
    public readonly ?string $description;
    /**
     * @var TransactionDTO[]
     */
    public readonly array $transactions;

    /**
     * JournalEntryDTO constructor.
     *
     * @param string $financialEventId
     * @param string $sourceEventType
     * @param string $journalType
     * @param string|null $description
     * @param TransactionDTO[] $transactions
     */
    public function __construct(
        string|int $financialEventId,
        string $sourceEventType,
        string $journalType,
        ?string $description,
        array $transactions
    ) {
        $this->financialEventId = (string) $financialEventId;
        $this->sourceEventType = $sourceEventType;
        $this->journalType = $journalType;
        $this->description = $description;
        $this->transactions = $transactions;
    }
}
