<?php

namespace App\Services\Financial;

use App\Models\Financial\FinancialTransaction;
use InvalidArgumentException;

class RefundPolicyEngine
{
    /**
     * Calcula o impacto do estorno na divisão interna (split)
     *
     * @param FinancialTransaction $transaction Transação original
     * @param float $refundAmount Valor a ser estornado
     * @param string $policyType Tipo da política de absorção (PROPORTIONAL, PLATFORM_ABSORBS, COMPOSER_ABSORBS, PROMOTER_ABSORBS)
     * @return array Detalhamento do impacto em cada entidade
     */
    public function calculateSplitReversal(
        FinancialTransaction $transaction,
        float $refundAmount,
        string $policyType = 'PROPORTIONAL'
    ): array {
        $totalOriginal = (float) $transaction->amount;
        if ($totalOriginal <= 0) {
            throw new InvalidArgumentException("O valor original da transação deve ser positivo.");
        }

        if ($refundAmount <= 0 || $refundAmount > $transaction->available_refund_amount + 0.0001) {
            throw new InvalidArgumentException("O valor de estorno solicitado excede o valor disponível.");
        }

        // Snapshot original do split persistido
        $splitSnapshot = $transaction->financial_split_snapshot ?? [];

        $origPlatform = (float) ($splitSnapshot['platform_amount'] ?? ($totalOriginal * 0.10));
        $origComposer = (float) ($splitSnapshot['composer_amount'] ?? ($totalOriginal * 0.80));
        $origPromoter = (float) ($splitSnapshot['promoter_amount'] ?? ($totalOriginal * 0.10));

        $composerSplits = $splitSnapshot['composer_details'] ?? [];

        // Fator proporcional
        $ratio = $refundAmount / $totalOriginal;

        $platformReversal = 0.0;
        $composerReversal = 0.0;
        $promoterReversal = 0.0;
        $composerBreakdown = [];

        switch ($policyType) {
            case 'PLATFORM_ABSORBS':
                $platformReversal = $refundAmount;
                break;

            case 'COMPOSER_ABSORBS':
                $composerReversal = $refundAmount;
                // Divide entre os compositores se houver mais de um
                if (!empty($composerSplits)) {
                    foreach ($composerSplits as $c) {
                        $share = (float)($c['share_percent'] ?? 100.0) / 100.0;
                        $cRev = round($refundAmount * $share, 2);
                        $composerBreakdown[] = [
                            'user_id' => $c['user_id'] ?? null,
                            'wallet_id' => $c['wallet_id'] ?? null,
                            'name' => $c['name'] ?? 'Compositor',
                            'amount' => $cRev
                        ];
                    }
                }
                break;

            case 'PROMOTER_ABSORBS':
                $promoterReversal = $refundAmount;
                break;

            case 'PROPORTIONAL':
            default:
                $platformReversal = round($origPlatform * $ratio, 2);
                $composerReversal = round($origComposer * $ratio, 2);
                $promoterReversal = round($origPromoter * $ratio, 2);

                // Ajuste de arredondamento de centavos
                $sum = $platformReversal + $composerReversal + $promoterReversal;
                $diff = round($refundAmount - $sum, 2);
                if ($diff != 0) {
                    $platformReversal = round($platformReversal + $diff, 2);
                }

                if (!empty($composerSplits)) {
                    foreach ($composerSplits as $c) {
                        $share = (float)($c['share_percent'] ?? 100.0) / 100.0;
                        $cRev = round($composerReversal * $share, 2);
                        $composerBreakdown[] = [
                            'user_id' => $c['user_id'] ?? null,
                            'wallet_id' => $c['wallet_id'] ?? null,
                            'name' => $c['name'] ?? 'Compositor',
                            'amount' => $cRev
                        ];
                    }
                }
                break;
        }

        return [
            'policy_type' => $policyType,
            'refund_amount' => $refundAmount,
            'platform_reversal' => $platformReversal,
            'composer_reversal' => $composerReversal,
            'promoter_reversal' => $promoterReversal,
            'composers_breakdown' => $composerBreakdown,
            'original_split' => [
                'platform' => $origPlatform,
                'composer' => $origComposer,
                'promoter' => $origPromoter,
            ]
        ];
    }
}
