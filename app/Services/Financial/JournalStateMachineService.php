<?php

namespace App\Services\Financial;

use App\Exceptions\Financial\InvalidJournalTransitionException;

final class JournalStateMachineService
{
    private const TRANSITIONS = [
        'pending' => ['processing', 'failed'],
        'processing' => ['committed', 'failed'],
        'committed' => ['reversed'],
        'failed' => [],
        'reversed' => []
    ];

    /**
     * Valida e transiciona o status de um Journal Entry.
     */
    public function transition(string $currentStatus, string $newStatus): void
    {
        if (!in_array($newStatus, self::TRANSITIONS[$currentStatus] ?? [])) {
            throw new InvalidJournalTransitionException(
                sprintf("Transition from status '%s' to '%s' is not allowed.", $currentStatus, $newStatus)
            );
        }
    }
}
