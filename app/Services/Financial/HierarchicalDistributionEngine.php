<?php

namespace App\Services\Financial;

use App\DTO\Financial\JournalEntryDTO;
use App\DTO\Financial\TransactionDTO;
use App\Models\Financial\FinancialDistributionBase;
use App\Models\Financial\FinancialDistributionRule;
use App\Models\Financial\FinancialDistributionSnapshot;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\Wallet;
use App\ValueObjects\Financial\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class HierarchicalDistributionEngine
{
    private LedgerService $ledgerService;

    public function __construct(LedgerService $ledgerService)
    {
        $this->ledgerService = $ledgerService;
    }

    /**
     * Processa a venda bruta utilizando a Árvore de Distribuição de Bases Explícitas.
     *
     * @param string|int $financialEventId ID do evento financeiro original.
     * @param string $totalAmount Valor bruto total da venda (ex: "100.00").
     * @param array $musicTrackIds IDs das músicas para divisão de royalties de autores (opcional).
     * @param array $legalData Dados extras contendo informações de promoter, IP, etc.
     * @return LedgerJournalEntry
     */
    public function distribute(
        string|int $financialEventId,
        string $totalAmount,
        array $musicTrackIds = [],
        array $legalData = []
    ): ?LedgerJournalEntry {
        return DB::transaction(function () use ($financialEventId, $totalAmount, $musicTrackIds, $legalData) {
            
            // 1. Proteção de Idempotência (antecipada): impede qualquer cálculo ou gravação duplicada
            $alreadyProcessed = \App\Models\Financial\LedgerJournalEntry::where('financial_event_id', $financialEventId)
                ->where('journal_type', 'hierarchical_split')
                ->exists();

            if ($alreadyProcessed) {
                \Illuminate\Support\Facades\Log::info("Distribuição financeira ignorada: O evento {$financialEventId} já foi processado anteriormente (Idempotência).");
                return null;
            }

            // 2. Registra o aceite contratual / snapshot de integridade
            $contractText = $legalData['contract_text'] ?? 'Termo de Distribuicao Hierarquica Compositor.top';
            $contractHash = hash('sha256', $contractText);
            
            DB::table('legal_acceptance_snapshots')->insert([
                'acceptance_uuid' => (string) Str::uuid(),
                'contract_hash' => $contractHash,
                'document_version' => $legalData['document_version'] ?? '3.2',
                'ip_address' => $legalData['ip'] ?? '127.0.0.1',
                'user_agent' => $legalData['user_agent'] ?? 'System',
                'accepted_at' => now(),
            ]);

            // 3. Resolve a Árvore de Distribuição de Bases Explícitas
            $registeredBases = FinancialDistributionBase::pluck('base_code')->toArray();
            
            $startBase = !empty($legalData['is_audition']) ? 'AUDITION_GROSS_SALE' : 'GROSS_SALE';
            $baseAmounts = [$startBase => bcadd($totalAmount, '0', 8)];
            $allocations = [];
            $processedBases = [];

            // Determina qual RuleSet usar:
            // 1) Se explicitamente passado em legalData['rule_set_id']
            // 2) Se for fatura (is_invoice ou target_context == 'invoice_settlement'), busca PLATFORM_CHECKOUT
            // 3) Caso contrário, busca o rule set ativo padrão
            $ruleSetId = $legalData['rule_set_id'] ?? null;
            if (!$ruleSetId && (!empty($legalData['is_invoice']) || ($legalData['target_context'] ?? '') === 'invoice_settlement')) {
                $checkoutSet = \App\Models\Financial\FinancialRuleSet::where('name', 'PLATFORM_CHECKOUT')->first();
                if ($checkoutSet) {
                    $ruleSetId = $checkoutSet->id;
                }
            }

            if (!$ruleSetId) {
                $activeRuleSet = \App\Models\Financial\FinancialRuleSet::where('is_active', true)
                    ->where(function($q) {
                        $q->whereNull('valid_from')->orWhere('valid_from', '<=', now());
                    })
                    ->where(function($q) {
                        $q->whereNull('valid_until')->orWhere('valid_until', '>=', now());
                    })
                    ->latest('valid_from')
                    ->first();
                $ruleSetId = $activeRuleSet?->id;
            }

            while ($unprocessedBases = array_diff(array_keys($baseAmounts), $processedBases)) {
                foreach ($unprocessedBases as $baseCode) {
                    
                    // Busca todas as regras ativas associadas à base e ao conjunto correspondente
                    $baseRulesQuery = FinancialDistributionRule::where('source_base', $baseCode)
                        ->where('is_active', true);

                    if ($ruleSetId) {
                        $baseRulesQuery->where('rule_set_id', $ruleSetId);
                    }

                    $baseRules = $baseRulesQuery->orderBy('priority')->get();
                        
                    // Se a venda não tem promoter vinculado, removemos a regra de comissão de promoter
                    // O percentual que seria dele automaticamente cairá no Residual (geralmente Plataforma)
                    if (!isset($legalData['promoter_user_id'])) {
                        $baseRules = $baseRules->filter(function($rule) {
                            return $rule->destination_account !== 'PROMOTER_COMMISSION_PAYABLE';
                        });
                    }

                    // Se for um aditivo (Extensão ou Conversão Exclusiva), reduz a comissão do promoter com base nas configurações
                    if (!empty($legalData['is_addendum'])) {
                        $reductionRate = (float) \App\Models\Setting::getValue('promoter_commission_addendum_reduction_rate', 50);
                        $factor = 1 - ($reductionRate / 100);

                        $baseRules = $baseRules->map(function($rule) use ($factor) {
                            if ($rule->destination_account === 'PROMOTER_COMMISSION_PAYABLE') {
                                // Clona para evitar modificação persistente indesejada na instância original
                                $clonedRule = clone $rule;
                                $clonedRule->percentage = bcadd(bcmul($rule->percentage, (string) $factor, 8), '0', 8);
                                return $clonedRule;
                            }
                            return $rule;
                        });
                    }
                    
                    if ($baseRules->isEmpty()) {
                        $processedBases[] = $baseCode;
                        continue;
                    }
                    
                    // Validações obrigatórias
                    $this->validateBaseRules($baseCode, $baseRules);
                    
                    $baseAmount = $baseAmounts[$baseCode];
                    $nonResidualSum = '0.00000000';
                    $nonResidualPercentSum = '0.00000000';
                    $baseAllocations = [];
                    $residualRule = null;

                    // Aritmética String-Safe: Processa regras não residuais
                    foreach ($baseRules as $rule) {
                        if ($rule->is_residual) {
                            $residualRule = $rule;
                            continue;
                        }

                        $percent = $rule->percentage;
                        $factor = bcdiv($percent, '100', 8);
                        
                        // Calcula o valor exato com 8 casas
                        $rawAllocated = bcmul($baseAmount, $factor, 8);
                        
                        // Força o arredondamento para 2 casas decimais (moeda real) para evitar "centavo fantasma"
                        $roundedAllocated = round((float) $rawAllocated, 2);
                        $allocated = bcadd((string) $roundedAllocated, '0', 8);
                        
                        $baseAllocations[$rule->destination_account] = [
                            'amount' => $allocated,
                            'percentage' => $percent,
                            'is_residual' => false,
                        ];

                        $nonResidualSum = bcadd($nonResidualSum, $allocated, 8);
                        $nonResidualPercentSum = bcadd($nonResidualPercentSum, $percent, 8);
                    }

                    // Aritmética String-Safe: Processa a única regra residual da base
                    if ($residualRule) {
                        $residualAmount = bcsub($baseAmount, $nonResidualSum, 8);
                        if (bccomp($residualAmount, '0', 8) < 0) {
                            $residualAmount = '0.00000000';
                        }

                        // Calcula percentual residual para fins de snapshot informativo
                        $residualPercent = bcsub('100.00000000', $nonResidualPercentSum, 8);
                        if (bccomp($residualPercent, '0', 8) < 0) {
                            $residualPercent = '0.00000000';
                        }

                        $baseAllocations[$residualRule->destination_account] = [
                            'amount' => $residualAmount,
                            'percentage' => $residualPercent,
                            'is_residual' => true,
                        ];
                    }

                    // Registra os resultados calculados e propaga as bases derivadas
                    foreach ($baseAllocations as $destAccount => $alloc) {
                        $allocations[] = [
                            'base_code' => $baseCode,
                            'destination_account' => $destAccount,
                            'allocated_amount' => $alloc['amount'],
                            'percentage' => $alloc['percentage'],
                            'is_residual' => $alloc['is_residual'],
                        ];

                        // Se a conta de destino for também uma base na árvore, inicializa o valor dela!
                        if (in_array($destAccount, $registeredBases)) {
                            $baseAmounts[$destAccount] = $alloc['amount'];
                        }
                    }

                    $processedBases[] = $baseCode;
                }
            }

            // 4. Monta as transações do Ledger Contábil (Wallet transactions)
            $transactions = [];

            $platformWallet = Wallet::firstOrCreate(['user_id' => 2]);
            $clearingWallet = Wallet::firstOrCreate(['user_id' => 1]);

            // Perna 1: Gateway Clearing (DEBIT bruto total)
            $transactions[] = new TransactionDTO(
                $clearingWallet->id,
                \App\Enums\Financial\LedgerAccountType::GATEWAY_CLEARING,
                'sale_payout',
                'debit',
                $totalAmount
            );

            // Perna 2: Distribuição dos Autores (AUTHOR_PAYABLE) dividida por aparições
            $authorAmount = '0.00000000';
            foreach ($allocations as $alloc) {
                if ($alloc['destination_account'] === 'AUTHOR_PAYABLE') {
                    $authorAmount = $alloc['allocated_amount'];
                }
            }

            if (bccomp($authorAmount, '0', 8) > 0 && !empty($musicTrackIds)) {
                
                $composerAppearances = [];
                $totalAppearancesCount = 0;

                $tracks = \App\Models\MusicTrack::whereIn('id', $musicTrackIds)->get();
                $musicNames = $tracks->pluck('title')->implode(', ');

                foreach ($tracks as $track) {
                    $composersList = $track->composers ?? [];
                    if (empty($composersList)) {
                        $composersList = $track->composersPivot()->pluck('users.id')->map(function($id) {
                            return ['id' => $id];
                        })->toArray();
                    }

                    foreach ($composersList as $composer) {
                        $userId = $composer['id'] ?? null;
                        if ($userId) {
                            $composerAppearances[$userId] = ($composerAppearances[$userId] ?? 0) + 1;
                            $totalAppearancesCount++;
                        }
                    }
                }

                if ($totalAppearancesCount > 0) {
                    $partValue = bcdiv($authorAmount, (string) $totalAppearancesCount, 8);
                    $moneyPart = new Money($partValue);

                    $composerTotalDistributed = new Money('0.00000000');
                    $composerCount = count($composerAppearances);
                    $index = 0;

                    foreach ($composerAppearances as $userId => $appearances) {
                        $wallet = Wallet::firstOrCreate(
                            ['user_id' => $userId],
                            [
                                'available_balance' => '0.00000000',
                                'pending_balance' => '0.00000000',
                                'blocked_balance' => '0.00000000',
                            ]
                        );

                        if ($index === $composerCount - 1) {
                            $composerAmount = (new Money($authorAmount))->subtract($composerTotalDistributed);
                        } else {
                            $calcAmount = bcmul($moneyPart->getAmount(), (string) $appearances, 8);
                            $composerAmount = new Money($calcAmount);
                            $composerTotalDistributed = $composerTotalDistributed->add($composerAmount);
                        }

                        $transactions[] = new TransactionDTO(
                            $wallet->id,
                            \App\Enums\Financial\LedgerAccountType::AUTHOR_PAYABLE,
                            'sale_payout',
                            'credit',
                            $composerAmount->getAmount()
                        );

                        $composerUser = \App\Models\User::find($userId);
                        if ($composerUser && bccomp($composerAmount->getAmount(), '0', 8) > 0) {
                            try {
                                if (!empty($legalData['is_invoice'])) {
                                    \App\Services\NotificationService::notifyInvoiceRemuneration(
                                        $composerUser,
                                        (float) $composerAmount->getAmount(),
                                        $legalData['invoice_description'] ?? 'Prestação de Serviços',
                                        $legalData['invoice_number'] ?? '',
                                        $legalData['music_track_title'] ?? ($musicNames ?? ''),
                                        $legalData['payer_name'] ?? ''
                                    );
                                } else {
                                    $isAuditionMail = !empty($legalData['is_audition']);
                                    \App\Services\NotificationService::notifyComposerCommission(
                                        $composerUser,
                                        (float) $composerAmount->getAmount(),
                                        $musicNames ?? '',
                                        $isAuditionMail
                                    );
                                }
                            } catch (\Exception $e) {
                                \Illuminate\Support\Facades\Log::error("Erro ao disparar notificações de royalties para compositor: " . $e->getMessage());
                            }
                        }


                        $index++;
                    }
                } else {
                    $targetUserIds = [];
                    if (!empty($legalData['creator_user_ids']) && is_array($legalData['creator_user_ids'])) {
                        $targetUserIds = array_values(array_filter($legalData['creator_user_ids']));
                    } elseif (!empty($legalData['creator_user_id'])) {
                        $targetUserIds = [$legalData['creator_user_id']];
                    } elseif (!empty($legalData['simulation_user_id'])) {
                        $targetUserIds = [$legalData['simulation_user_id']];
                    }

                    if (!empty($targetUserIds)) {
                        $countTargets = count($targetUserIds);
                        $partVal = bcdiv($authorAmount, (string) $countTargets, 8);
                        $distributedTargetSum = '0.00000000';

                        foreach ($targetUserIds as $idx => $tUserId) {
                            $tWallet = Wallet::firstOrCreate(
                                ['user_id' => $tUserId],
                                [
                                    'available_balance' => '0.00000000',
                                    'pending_balance' => '0.00000000',
                                    'blocked_balance' => '0.00000000',
                                ]
                            );

                            if ($idx === $countTargets - 1) {
                                $tAmount = bcsub($authorAmount, $distributedTargetSum, 8);
                            } else {
                                $tAmount = $partVal;
                                $distributedTargetSum = bcadd($distributedTargetSum, $tAmount, 8);
                            }

                            $transactions[] = new TransactionDTO(
                                $tWallet->id,
                                \App\Enums\Financial\LedgerAccountType::AUTHOR_PAYABLE,
                                'sale_payout',
                                'credit',
                                $tAmount
                            );

                            $tUser = \App\Models\User::find($tUserId);
                            if ($tUser && bccomp($tAmount, '0', 8) > 0) {
                                try {
                                    if (!empty($legalData['is_invoice'])) {
                                        \App\Services\NotificationService::notifyInvoiceRemuneration(
                                            $tUser,
                                            (float) $tAmount,
                                            $legalData['invoice_description'] ?? ($musicNames ?: 'Prestação de Serviços'),
                                            $legalData['invoice_number'] ?? '',
                                            $legalData['music_track_title'] ?? '',
                                            $legalData['payer_name'] ?? ''
                                        );
                                    } else {
                                        \App\Services\NotificationService::notifyComposerCommission(
                                            $tUser,
                                            (float) $tAmount,
                                            $musicNames ?: 'Quitação de Cobrança / Fatura',
                                            false
                                        );
                                    }
                                } catch (\Throwable $e) {
                                    \Illuminate\Support\Facades\Log::warning("Erro ao notificar criador da fatura: " . $e->getMessage());
                                }
                            }
                        }
                    } else {
                        $transactions[] = new TransactionDTO(
                            $platformWallet->id,
                            \App\Enums\Financial\LedgerAccountType::AUTHOR_PAYABLE,
                            'sale_payout',
                            'credit',
                            $authorAmount
                        );
                    }
                }
            } elseif (bccomp($authorAmount, '0', 8) > 0) {
                $targetUserIds = [];
                if (!empty($legalData['creator_user_ids']) && is_array($legalData['creator_user_ids'])) {
                    $targetUserIds = array_values(array_filter($legalData['creator_user_ids']));
                } elseif (!empty($legalData['creator_user_id'])) {
                    $targetUserIds = [$legalData['creator_user_id']];
                } elseif (!empty($legalData['simulation_user_id'])) {
                    $targetUserIds = [$legalData['simulation_user_id']];
                }

                if (!empty($targetUserIds)) {
                    $countTargets = count($targetUserIds);
                    $partVal = bcdiv($authorAmount, (string) $countTargets, 8);
                    $distributedTargetSum = '0.00000000';

                    foreach ($targetUserIds as $idx => $tUserId) {
                        $tWallet = Wallet::firstOrCreate(
                            ['user_id' => $tUserId],
                            [
                                'available_balance' => '0.00000000',
                                'pending_balance' => '0.00000000',
                                'blocked_balance' => '0.00000000',
                            ]
                        );

                        if ($idx === $countTargets - 1) {
                            $tAmount = bcsub($authorAmount, $distributedTargetSum, 8);
                        } else {
                            $tAmount = $partVal;
                            $distributedTargetSum = bcadd($distributedTargetSum, $tAmount, 8);
                        }

                        $transactions[] = new TransactionDTO(
                            $tWallet->id,
                            \App\Enums\Financial\LedgerAccountType::AUTHOR_PAYABLE,
                            'sale_payout',
                            'credit',
                            $tAmount
                        );

                        $tUser = \App\Models\User::find($tUserId);
                        if ($tUser && bccomp($tAmount, '0', 8) > 0) {
                            try {
                                if (!empty($legalData['is_invoice'])) {
                                    \App\Services\NotificationService::notifyInvoiceRemuneration(
                                        $tUser,
                                        (float) $tAmount,
                                        $legalData['invoice_description'] ?? 'Prestação de Serviços',
                                        $legalData['invoice_number'] ?? '',
                                        $legalData['music_track_title'] ?? '',
                                        $legalData['payer_name'] ?? ''
                                    );
                                } else {
                                    \App\Services\NotificationService::notifyComposerCommission(
                                        $tUser,
                                        (float) $tAmount,
                                        'Quitação de Cobrança / Fatura',
                                        false
                                    );
                                }
                            } catch (\Throwable $e) {
                                \Illuminate\Support\Facades\Log::warning("Erro ao notificar criador da fatura: " . $e->getMessage());
                            }
                        }
                    }
                } else {
                    $transactions[] = new TransactionDTO(
                        $platformWallet->id,
                        \App\Enums\Financial\LedgerAccountType::AUTHOR_PAYABLE,
                        'sale_payout',
                        'credit',
                        $authorAmount
                    );
                }
            }

            // Perna 2b: Distribuição da Prestação de Serviços (SERVICE_PROVIDER_PAYABLE) repassada ao criador da cobrança/fatura
            $serviceAmount = '0.00000000';
            foreach ($allocations as $alloc) {
                if ($alloc['destination_account'] === 'SERVICE_PROVIDER_PAYABLE') {
                    $serviceAmount = $alloc['allocated_amount'];
                }
            }

            if (bccomp($serviceAmount, '0', 8) > 0) {
                $targetUserIds = [];
                if (!empty($legalData['creator_user_ids']) && is_array($legalData['creator_user_ids'])) {
                    $targetUserIds = array_values(array_filter($legalData['creator_user_ids']));
                } elseif (!empty($legalData['creator_user_id'])) {
                    $targetUserIds = [$legalData['creator_user_id']];
                } elseif (!empty($legalData['simulation_user_id'])) {
                    $targetUserIds = [$legalData['simulation_user_id']];
                }

                if (!empty($targetUserIds)) {
                    $countTargets = count($targetUserIds);
                    $partVal = bcdiv($serviceAmount, (string) $countTargets, 8);
                    $distributedTargetSum = '0.00000000';

                    foreach ($targetUserIds as $idx => $tUserId) {
                        $tWallet = Wallet::firstOrCreate(
                            ['user_id' => $tUserId],
                            [
                                'available_balance' => '0.00000000',
                                'pending_balance' => '0.00000000',
                                'blocked_balance' => '0.00000000',
                            ]
                        );

                        if ($idx === $countTargets - 1) {
                            $tAmount = bcsub($serviceAmount, $distributedTargetSum, 8);
                        } else {
                            $tAmount = $partVal;
                            $distributedTargetSum = bcadd($distributedTargetSum, $tAmount, 8);
                        }

                        $transactions[] = new TransactionDTO(
                            $tWallet->id,
                            \App\Enums\Financial\LedgerAccountType::SERVICE_PROVIDER_PAYABLE,
                            'sale_payout',
                            'credit',
                            $tAmount
                        );

                        $tUser = \App\Models\User::find($tUserId);
                        if ($tUser && bccomp($tAmount, '0', 8) > 0) {
                            try {
                                \App\Services\NotificationService::notifyInvoiceRemuneration(
                                    $tUser,
                                    (float) $tAmount,
                                    $legalData['invoice_description'] ?? 'Remuneração por Serviços Prestados',
                                    $legalData['invoice_number'] ?? '',
                                    $legalData['music_track_title'] ?? '',
                                    $legalData['payer_name'] ?? ''
                                );
                            } catch (\Throwable $e) {
                                \Illuminate\Support\Facades\Log::warning("Erro ao notificar prestador do serviço: " . $e->getMessage());
                            }
                        }
                    }
                } else {
                    $transactions[] = new TransactionDTO(
                        $platformWallet->id,
                        \App\Enums\Financial\LedgerAccountType::SERVICE_PROVIDER_PAYABLE,
                        'sale_payout',
                        'credit',
                        $serviceAmount
                    );
                }
            }

            // Perna 3: Outras Contas de Destino Folhas (Platform Net, Promoter, Tax, Reserves, Charity)
            foreach ($allocations as $alloc) {
                $account = $alloc['destination_account'];
                $amount = $alloc['allocated_amount'];

                // Ignora contas intermediárias, AUTHOR_PAYABLE e SERVICE_PROVIDER_PAYABLE (tratados acima)
                if ($account === 'AUTHOR_PAYABLE' || $account === 'SERVICE_PROVIDER_PAYABLE' || in_array($account, $registeredBases)) {
                    continue;
                }

                $wallet = $platformWallet; // Padrão corporativo

                if ($account === 'PROMOTER_COMMISSION_PAYABLE' && isset($legalData['promoter_user_id'])) {
                    $promoterUserId = $legalData['promoter_user_id'];
                    $wallet = Wallet::with('user')->firstOrCreate(['user_id' => $promoterUserId]);
                    
                    $promoterUser = \App\Models\User::find($promoterUserId);
                    $isAuditionMail = !empty($legalData['is_audition']);
                    
                    // Lógica de Indicação (Referral Bonus)
                    $referralEnabled = \App\Models\Setting::getValue('referral_system_enabled', '1');
                    if ($referralEnabled === '1' || $referralEnabled === true) {
                        $referral = \App\Models\Referral::where('referred_user_id', $promoterUserId)->first();
                        
                        if ($referral) {
                            $validityMonths = (int) \App\Models\Setting::getValue('referral_validity_months', 12);
                            // Validar se não expirou (A validade conta a partir do momento em que o registro de referral foi criado)
                            if ($referral->created_at && $referral->created_at->diffInMonths(now()) <= $validityMonths) {
                                $referrer = \App\Models\User::find($referral->referrer_id);
                                // Verificar se o padrinho existe e se é compositor
                                if ($referrer && $referrer->hasRole('compositor')) {
                                    $bonusPercentage = (string) \App\Models\Setting::getValue('referral_bonus_percentage', '5.00');
                                    $factor = bcdiv($bonusPercentage, '100', 8);
                                    $bonusAmount = bcmul($amount, $factor, 8);
                                    
                                    if (bccomp($bonusAmount, '0', 8) > 0) {
                                        // Deduz do Promoter
                                        $amount = bcsub($amount, $bonusAmount, 8);
                                        
                                        // Credita para o Padrinho (Referrer)
                                        $referrerWallet = Wallet::firstOrCreate(['user_id' => $referrer->id]);
                                        $transactions[] = new TransactionDTO(
                                            $referrerWallet->id,
                                            \App\Enums\Financial\LedgerAccountType::REFERRAL_BONUS_PAYABLE,
                                            'sale_payout',
                                            'credit',
                                            $bonusAmount
                                        );

                                        // Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Padrinho
                                        try {
                                            $referredName = $promoterUser ? ($promoterUser->nome_artistico ?: $promoterUser->name) : 'Seu afiliado';
                                            \App\Services\NotificationService::notifyReferralBonus($referrer, (float) $bonusAmount, $referredName);
                                        } catch (\Exception $e) {
                                            \Illuminate\Support\Facades\Log::warning("Erro ao disparar notificações de bônus de indicação: " . $e->getMessage());
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Promoter com a comissão líquida final
                    if ($promoterUser && bccomp($amount, '0', 8) > 0) {
                        try {
                            \App\Services\NotificationService::notifyPromoterCommission(
                                $promoterUser,
                                (float) $amount,
                                $isAuditionMail
                            );
                        } catch (\Exception $e) {
                            \Illuminate\Support\Facades\Log::error("Erro ao disparar notificações de comissão para promoter: " . $e->getMessage());
                        }
                    }
                }



                if (bccomp($amount, '0', 8) > 0) {
                    $transactions[] = new TransactionDTO(
                        $wallet->id,
                        \App\Enums\Financial\LedgerAccountType::from($account),
                        'sale_payout',
                        'credit',
                        $amount
                    );
                }
            }

            // 4. Monta e grava o Journal contábil e a auditoria
            $dto = new JournalEntryDTO(
                $financialEventId,
                'webhook',
                'hierarchical_split',
                "Venda Hierárquica V3.2. Contrato Hash: {$contractHash}",
                $transactions
            );

            $journal = $this->ledgerService->record($dto);

            // 5. Salva o Snapshot imutável da árvore de distribuição para auditorias permanentes
            // Usa firstOrCreate como segunda camada de proteção contra snapshots duplicados
            foreach ($allocations as $alloc) {
                FinancialDistributionSnapshot::firstOrCreate(
                    [
                        'ledger_journal_entry_id' => $journal->id,
                        'base_code' => $alloc['base_code'],
                        'destination_account' => $alloc['destination_account'],
                    ],
                    [
                        'allocated_amount' => $alloc['allocated_amount'],
                        'percentage' => $alloc['percentage'],
                        'is_residual' => $alloc['is_residual'],
                    ]
                );
            }

            return $journal;
        });
    }

    /**
     * Executa as validações obrigatórias sobre as regras de uma base.
     */
    private function validateBaseRules(string $baseCode, $rules): void
    {
        $hasResidual = false;
        $residualCount = 0;
        $totalPercentage = '0.00000000';

        foreach ($rules as $rule) {
            
            // 5. Percentuais negativos são proibidos
            if (bccomp($rule->percentage, '0', 8) < 0) {
                throw new \InvalidArgumentException("Regra {$rule->rule_name}: Percentual negativo é proibido.");
            }

            // 6. Percentuais acima de 100% são proibidos
            if (bccomp($rule->percentage, '100.00000000', 8) > 0) {
                throw new \InvalidArgumentException("Regra {$rule->rule_name}: Percentual acima de 100% é proibido.");
            }

            if ($rule->is_residual) {
                $hasResidual = true;
                $residualCount++;
            } else {
                $totalPercentage = bcadd($totalPercentage, $rule->percentage, 8);
            }

            // 3. Toda regra deve apontar para uma conta existente em ledger_accounts
            $accountExists = DB::table('ledger_accounts')->where('code', $rule->destination_account)->exists();
            if (!$accountExists) {
                throw new \InvalidArgumentException("Regra {$rule->rule_name} aponta para conta inexistente: {$rule->destination_account}");
            }
        }

        // 1. Somatório das regras não residuais não pode ultrapassar 100%
        if (bccomp($totalPercentage, '100.00000000', 8) > 0) {
            throw new \InvalidArgumentException("A soma das porcentagens não residuais para a base {$baseCode} excede 100%.");
        }

        // 2. Somente uma regra residual por base financeira
        if ($residualCount > 1) {
            throw new \InvalidArgumentException("Mais de uma regra residual definida para a base {$baseCode}.");
        }

        // 4. Toda base deve possuir pelo menos uma conta residual
        if (!$hasResidual) {
            throw new \InvalidArgumentException("Nenhuma regra residual definida para a base {$baseCode}.");
        }
    }
}
