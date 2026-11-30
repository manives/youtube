<?php

namespace App\Services\Financial;

use App\DTO\Financial\JournalEntryDTO;
use App\Exceptions\Financial\LedgerOutOfBalanceException;
use App\ValueObjects\Financial\Money;

class JournalValidatorService
{
    /**
     * Valida a paridade absoluta de soma zero de um Journal Entry.
     * Toda transação de partidas dobradas deve possuir soma de créditos igual à soma de débitos.
     */
    public function validate(JournalEntryDTO $journal): bool
    {
        $totalDebit = new Money("0.00000000");
        $totalCredit = new Money("0.00000000");

        foreach ($journal->transactions as $transaction) {
            $amount = new Money($transaction->amount);
            
            if ($transaction->debitCreditType === 'debit') {
                $totalDebit = $totalDebit->add($amount);
            } elseif ($transaction->debitCreditType === 'credit') {
                $totalCredit = $totalCredit->add($amount);
            }
        }

        // Comparação de 8 casas decimais (bccomp retornará 0 se forem iguais)
        if ($totalDebit->compare($totalCredit) !== 0) {
            throw new LedgerOutOfBalanceException(
                sprintf(
                    "Ledger out of balance. Total Debit: %s BRL. Total Credit: %s BRL. Discrepancy detected.",
                    $totalDebit->getAmount(),
                    $totalCredit->getAmount()
                )
            );
        }

        return true;
    }
}
