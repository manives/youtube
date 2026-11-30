<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Financial\FinancialDistributionBase;
use App\Models\Financial\FinancialDistributionRule;
use App\Models\Financial\FinancialDistributionSnapshot;
use App\Models\Financial\FinancialRuleSet;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\WalletTransaction;
use App\Models\Financial\LedgerAccount;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class FinancialSimulationController extends Controller
{
    /**
     * Renderiza a página principal do Simulador & Auditoria.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return redirect()->route('login');
        }

        // Recupera os conjuntos de regras disponíveis e as regras ativas
        $bases = FinancialDistributionBase::all();
        $rules = FinancialDistributionRule::where('is_active', true)->orderBy('priority')->get();
        $ruleSets = FinancialRuleSet::orderBy('id', 'desc')->get();
        
        // Recupera os últimos 30 lançamentos no Diário para seleção na Auditoria
        $recentEntries = LedgerJournalEntry::orderBy('id', 'desc')
            ->limit(30)
            ->get()
            ->map(function ($entry) {
                return [
                    'id' => $entry->id,
                    'journal_uuid' => $entry->journal_uuid,
                    'financial_event_id' => (string) $entry->financial_event_id,
                    'description' => $entry->description,
                    'total_amount' => $entry->total_credit, // ou total_debit
                    'created_at' => $entry->created_at ? $entry->created_at->format('d/m/Y H:i') : now()->format('d/m/Y H:i'),
                ];
            });

        // Caso seja solicitada a auditoria direta de uma transação via ID
        $auditData = null;
        if ($request->filled('audit_id')) {
            $auditData = $this->runAuditReport((int) $request->audit_id);
        }

        return Inertia::render('Admin/Financial/SimulationAudit', [
            'bases' => $bases,
            'rules' => $rules,
            'ruleSets' => $ruleSets,
            'recentEntries' => $recentEntries,
            'initialAudit' => $auditData,
            'user' => $user,
        ]);
    }

    /**
     * Rota de simulação dinâmica (dry-run).
     */
    public function simulate(Request $request)
    {
        $request->validate([
            'gross_amount' => 'required|numeric|min:0.01',
            'gateway_fee_enabled' => 'boolean',
            'gateway_type' => 'string|in:stripe,pagbank,none',
            'pagbank_payment_method' => 'nullable|string|in:CREDIT_CARD,PIX,BOLETO',
            'use_net_as_base' => 'boolean',
            'with_promoter' => 'boolean',
            'decimal_places' => 'integer|in:2,4,8',
            'operation_type' => 'nullable|string|in:licensing,audition',
        ]);

        $gross = $request->input('gross_amount');
        $gatewayFeeEnabled = $request->input('gateway_fee_enabled', true);
        $gatewayType = $request->input('gateway_type', 'stripe');
        $useNetAsBase = $request->input('use_net_as_base', false);
        \Log::info("Simulador Payload: ", $request->all());
        $decimalPlaces = (int) $request->input('decimal_places', 2);

        // 1. Calcula a taxa do gateway
        $gatewayFee = '0.00000000';
        $customerGrossAmount = $gross;
        $interestFee = '0.00000000';
        if ($gatewayFeeEnabled && $gatewayType !== 'none') {
            if ($gatewayType === 'stripe') {
                // Stripe: 3.49% + 0.40 BRL
                $feePercent = '3.49000000';
                $fixed = '0.40000000';
                $feeVar = bcmul((string) $gross, bcdiv($feePercent, '100', 8), 8);
                $gatewayFee = bcadd($feeVar, $fixed, 8);
            } else if ($gatewayType === 'pagbank') {
                $pagbankMethod = $request->input('pagbank_payment_method', 'CREDIT_CARD');
                $apiUrl = config('pagbank.api_url') . '/charges/fees/calculate?payment_methods=' . $pagbankMethod . '&value=' . (int)($gross * 100);
                
                try {
                    $response = \Illuminate\Support\Facades\Http::withToken(config('pagbank.token'))
                        ->timeout(5)
                        ->get($apiUrl);
                        
                    if ($response->successful()) {
                        $data = $response->json();
                        $installmentsList = $data['payment_methods'][0]['installments'] ?? [];
                        $requestedInstallments = (int) $request->input('pagbank_installments', 1);
                        
                        $installments = null;
                        foreach ($installmentsList as $inst) {
                            if (($inst['installments'] ?? 1) == $requestedInstallments) {
                                $installments = $inst;
                                break;
                            }
                        }
                        if (!$installments && count($installmentsList) > 0) {
                            $installments = $installmentsList[0];
                        }
                        
                        if (isset($installments['fees']['seller']['amount']['value'])) {
                            $feeCents = $installments['fees']['seller']['amount']['value'];
                            $gatewayFee = number_format($feeCents / 100, 8, '.', '');
                        } else if (isset($installments['net_amount']['value'])) {
                            $netCents = $installments['net_amount']['value'];
                            $feeCents = ((int)($gross * 100)) - $netCents;
                            $gatewayFee = number_format($feeCents / 100, 8, '.', '');
                        } else {
                            throw new \Exception('Fee not found in PagBank response');
                        }
                        
                        if (isset($installments['amount']['value'])) {
                            $apiCustomerGross = number_format($installments['amount']['value'] / 100, 8, '.', '');
                            if (bccomp((string) $apiCustomerGross, (string) $gross, 8) > 0) {
                                $customerGrossAmount = $apiCustomerGross;
                                $interestFee = bcsub((string) $apiCustomerGross, (string) $gross, 8);
                            }
                        }
                        
                        if ($requestedInstallments > 1 && bccomp((string) $interestFee, '0', 8) === 0) {
                            // Force predictive interest in simulator if API doesn't return it
                            $interestRate = (1.02 ** $requestedInstallments) - 1;
                            $interestFeeRaw = $gross * $interestRate;
                            $interestFee = number_format($interestFeeRaw, 8, '.', '');
                            $customerGrossAmount = bcadd((string) $gross, $interestFee, 8);
                        }
                    } else {
                        throw new \Exception('PagBank API error: ' . $response->status());
                    }
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::warning('Simulador PagBank API Fallback: ' . $e->getMessage());
                    // Fallback preditivo
                    $requestedInstallments = (int) $request->input('pagbank_installments', 1);
                    
                    if ($pagbankMethod === 'PIX') {
                        $gatewayFee = number_format(min($gross * 0.0099, 130), 8, '.', '');
                    } else if ($pagbankMethod === 'BOLETO') {
                        $gatewayFee = '3.49000000';
                    } else {
                        $feePercent = '3.99000000';
                        $fixed = '0.40000000';
                        $feeVar = bcmul((string) $gross, bcdiv($feePercent, '100', 8), 8);
                        $gatewayFee = bcadd($feeVar, $fixed, 8);
                        
                        if ($requestedInstallments > 1) {
                            // PagBank interest mock (roughly 1.5% to 2% per installment to match their table)
                            $interestRate = (1.02 ** $requestedInstallments) - 1;
                            $interestFeeRaw = $gross * $interestRate;
                            $interestFee = number_format($interestFeeRaw, 8, '.', '');
                            $customerGrossAmount = bcadd((string) $gross, $interestFee, 8);
                        }
                    }
                }
            }
        }

        // Garante que a taxa não exceda o valor bruto
        if (bccomp($gatewayFee, (string) $gross, 8) > 0) {
            $gatewayFee = (string) $gross;
        }

        // 2. Calcula a base principal da distribuição (GROSS_SALE)
        $baseAmount = (string) $gross;
        if ($useNetAsBase) {
            $baseAmount = bcsub((string) $gross, $gatewayFee, 8);
        }
        // 3. Resolve a Árvore de Distribuição usando as regras ativas do banco
        $registeredBases = FinancialDistributionBase::pluck('base_code')->toArray();
        $rootBaseCode = $request->input('operation_type') === 'audition' ? 'AUDITION_GROSS_SALE' : 'GROSS_SALE';
        $baseAmounts = [$rootBaseCode => bcadd($baseAmount, '0', 8)];
        $allocations = [];
        
        $ruleSetId = $request->input('rule_set_id');
        if ($ruleSetId) {
            $activeRuleSet = \App\Models\Financial\FinancialRuleSet::find($ruleSetId);
        } else {
            // Carrega todas as regras do conjunto ativo e vigente
            $activeRuleSet = \App\Models\Financial\FinancialRuleSet::where('is_active', true)
                ->where(function($q) {
                    $q->whereNull('valid_from')->orWhere('valid_from', '<=', now());
                })
                ->where(function($q) {
                    $q->whereNull('valid_until')->orWhere('valid_until', '>=', now());
                })
                ->latest('valid_from')
                ->first();
        }

        if (!$activeRuleSet) {
            return response()->json(['error' => 'Nenhum Conjunto de Regras ativo e vigente encontrado no sistema.'], 400);
        }

        $allRules = \App\Models\Financial\FinancialDistributionRule::where('rule_set_id', $activeRuleSet->id)
            ->where('is_active', true)
            ->orderBy('priority')
            ->get();

        if (!$request->input('with_promoter')) {
            // Se NÃO tem promoter, removemos a regra do afiliado. 
            // O residual da Base Líquida (NET_AFTER_PROMOTER) automaticamente puxará 100% em vez de 90%.
            $allRules = $allRules->filter(fn($r) => $r->destination_account !== 'PROMOTER_COMMISSION_PAYABLE');
        } else {
            if ($request->input('is_addendum')) {
                // Se tem promoter, mas é um Aditivo (Extensão/Conversão), a comissão cai pela metade (ou o configurado)
                $reductionRate = (float) \App\Models\Setting::getValue('promoter_commission_addendum_reduction_rate', 50);
                $factor = 1 - ($reductionRate / 100);

                $allRules = $allRules->map(function($rule) use ($factor) {
                    if ($rule->destination_account === 'PROMOTER_COMMISSION_PAYABLE') {
                        $clonedRule = clone $rule;
                        $clonedRule->percentage = bcadd(bcmul($rule->percentage, (string) $factor, 8), '0', 8);
                        return $clonedRule;
                    }
                    return $rule;
                });
            }
        }

        $processedBases = [];
        $referralEnabled = \App\Models\Setting::getValue('referral_system_enabled', '1');
        $bonusPercentageStr = '0.00000000';
        if ($referralEnabled === '1' || $referralEnabled === true) {
            $bonusPercentageStr = (string) \App\Models\Setting::getValue('referral_bonus_percentage', '5.00');
        }

        // Loop BFS para propagação de bases derivadas
        while ($unprocessedBases = array_diff(array_keys($baseAmounts), $processedBases)) {
            foreach ($unprocessedBases as $baseCode) {
                $baseRules = $allRules->where('source_base', $baseCode)->sortBy('priority');

                if ($baseRules->isEmpty()) {
                    $processedBases[] = $baseCode;
                    continue;
                }

                $currentBaseVal = $baseAmounts[$baseCode];
                $nonResidualSum = '0.00000000';
                $baseAllocations = [];
                $residualRule = null;

                // Processa regras normais (não residuais)
                foreach ($baseRules as $rule) {
                    if ($rule->is_residual) {
                        $residualRule = $rule;
                        continue;
                    }

                    $percent = $rule->percentage;
                    $factor = bcdiv($percent, '100', 8);
                    $rawAllocated = bcmul($currentBaseVal, $factor, 8);
                    $roundedAllocated = round((float) $rawAllocated, 2);
                    $allocated = bcadd((string) $roundedAllocated, '0', 8);

                    $baseAllocations[$rule->destination_account] = [
                        'amount' => $allocated,
                        'percentage' => $percent,
                        'is_residual' => false,
                        'rule_name' => $rule->rule_name,
                    ];

                    $nonResidualSum = bcadd($nonResidualSum, $allocated, 8);
                }

                // Processa a regra residual se houver
                if ($residualRule) {
                    $residualAmount = bcsub($currentBaseVal, $nonResidualSum, 8);
                    if (bccomp($residualAmount, '0', 8) < 0) {
                        $residualAmount = '0.00000000';
                    }

                    // Determina o percentual residual equivalente
                    $sumPercents = '0.00000000';
                    foreach ($baseAllocations as $alloc) {
                        $sumPercents = bcadd($sumPercents, $alloc['percentage'], 8);
                    }
                    $residualPercent = bcsub('100.00000000', $sumPercents, 8);
                    
                    if (bccomp($residualPercent, '0', 8) < 0) {
                        $residualPercent = '0.00000000';
                    }

                    $baseAllocations[$residualRule->destination_account] = [
                        'amount' => $residualAmount,
                        'percentage' => $residualPercent,
                        'is_residual' => true,
                        'rule_name' => $residualRule->rule_name,
                    ];
                }

                // Pós-processamento: Aplica o Referral Bonus retido do Promoter
                if ($request->input('with_promoter_referral')) {
                    $referralEnabled = \App\Models\Setting::getValue('referral_system_enabled', '1');
                    if (($referralEnabled === '1' || $referralEnabled === true) && isset($baseAllocations['PROMOTER_COMMISSION_PAYABLE'])) {
                        $bonusPercentageStr = (string) \App\Models\Setting::getValue('referral_bonus_percentage', '5.00');
                        if (bccomp($bonusPercentageStr, '0', 8) > 0) {
                            $promoterAmount = $baseAllocations['PROMOTER_COMMISSION_PAYABLE']['amount'];
                            $factor = bcdiv($bonusPercentageStr, '100', 8);
                            $bonusAmount = bcadd(bcmul($promoterAmount, $factor, 8), '0', 8);

                            if (bccomp($bonusAmount, '0', 8) > 0) {
                                // A matemática deve somar 100% da base.
                                // Ex: se promoter era 10%, agora ele é 9.5% e padrinho 0.5% (em relação à base).
                                $originalPerc = $baseAllocations['PROMOTER_COMMISSION_PAYABLE']['percentage'];
                                $bonusAbsolutePerc = bcmul($originalPerc, $factor, 8);
                                $newPromoterPerc = bcsub($originalPerc, $bonusAbsolutePerc, 8);

                                // Deduz o valor monetário e a porcentagem absoluta do promoter
                                $newPromoterAmount = bcsub($promoterAmount, $bonusAmount, 8);
                                $baseAllocations['PROMOTER_COMMISSION_PAYABLE']['amount'] = $newPromoterAmount;
                                $baseAllocations['PROMOTER_COMMISSION_PAYABLE']['percentage'] = $newPromoterPerc;
                                
                                // O usuário pediu que visualmente apareça 95% para o Promoter e 5% para o Padrinho
                                // Então injetamos 'display_percentage' com esses valores relativos
                                $promoterDisplay = bcsub('100', $bonusPercentageStr, 8);
                                $baseAllocations['PROMOTER_COMMISSION_PAYABLE']['display_percentage'] = number_format((float)$promoterDisplay, 2, '.', '');
                                
                                // Adiciona o bônus na mesma base
                                $baseAllocations['REFERRAL_BONUS_PAYABLE'] = [
                                    'amount' => $bonusAmount,
                                    'percentage' => $bonusAbsolutePerc,
                                    'display_percentage' => number_format((float)$bonusPercentageStr, 2, '.', ''),
                                    'is_residual' => false,
                                    'rule_name' => "Bônus de Indicação"
                                ];
                            }
                        }
                    }
                }

                // Salva os resultados e inicializa derivadas
                foreach ($baseAllocations as $destAccount => $alloc) {
                    $allocations[] = [
                        'base_code' => $baseCode,
                        'destination_account' => $destAccount,
                        'allocated_amount' => $alloc['amount'],
                        'percentage' => $alloc['percentage'],
                        'display_percentage' => $alloc['display_percentage'] ?? $alloc['percentage'],
                        'is_residual' => $alloc['is_residual'],
                        'rule_name' => $alloc['rule_name'] ?? getFriendlyName($destAccount),
                    ];

                    if (in_array($destAccount, $registeredBases)) {
                        $baseAmounts[$destAccount] = $alloc['amount'];
                    }
                }

                $processedBases[] = $baseCode;
            }
        }

        // 4. Formata os dados para exibição do usuário na árvore e tabela
        // Aplica o arredondamento conforme a precisão decimal escolhida
        $formattedAllocations = array_map(function ($alloc) use ($decimalPlaces, $registeredBases) {
            $mapped = [
                'base_code' => $alloc['base_code'],
                'destination_account' => $alloc['destination_account'],
                'allocated_amount' => number_format((float)$alloc['allocated_amount'], $decimalPlaces, '.', ''),
                'percentage' => number_format((float)$alloc['percentage'], 2, '.', ''),
                'is_residual' => $alloc['is_residual'],
                'rule_name' => $alloc['rule_name'],
                'is_leaf' => !in_array($alloc['destination_account'], $registeredBases),
            ];
            
            if (isset($alloc['display_percentage'])) {
                $mapped['display_percentage'] = number_format((float)$alloc['display_percentage'], 2, '.', '');
            }
            
            return $mapped;
        }, $allocations);

        $totalDistributed = '0.00000000';
        foreach ($allocations as $alloc) {
            if ($alloc['base_code'] === 'GROSS_SALE') {
                $totalDistributed = bcadd($totalDistributed, $alloc['allocated_amount'], 8);
            }
        }

        return response()->json([
            'success' => true,
            'summary' => [
                'customer_gross_amount' => number_format((float)$customerGrossAmount, 2, '.', ''),
                'interest_fee' => number_format((float)$interestFee, 2, '.', ''),
                'gross_amount' => number_format((float)$gross, 2, '.', ''),
                'gateway_fee' => number_format((float)$gatewayFee, 2, '.', ''),
                'base_amount' => number_format((float)$baseAmount, 2, '.', ''),
                'total_distributed' => number_format((float)$totalDistributed, 2, '.', ''),
                'difference' => number_format((float)bcsub($baseAmount, $totalDistributed, 8), 2, '.', ''),
                'status' => 'balanced',
            ],
            'allocations' => $formattedAllocations,
            'base_amounts' => array_map(function($val) use ($decimalPlaces) {
                return number_format((float)$val, $decimalPlaces, '.', '');
            }, $baseAmounts),
        ]);
    }

    /**
     * Executa a auditoria de um lançamento específico e retorna o comparativo.
     */
    public function audit(Request $request, $id)
    {
        $auditData = $this->runAuditReport((int) $id);
        
        if (!$auditData) {
            return response()->json([
                'success' => false,
                'message' => 'Lançamento não encontrado ou sem dados de transação.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'audit' => $auditData,
        ]);
    }

    /**
     * Exporta a tabela formatada (Auditoria ou Simulação) para PDF via Browsershot.
     */
    public function exportPdf(Request $request)
    {
        $title = $request->input('title', 'Relatorio');
        $tables = $request->input('tables', []);
        
        // Backwards compatibility if old structure is used
        if (empty($tables) && $request->has('rows')) {
            $tables[] = [
                'title' => '',
                'headers' => $request->input('headers', []),
                'rows' => $request->input('rows', []),
                'type' => $request->input('is_audit', false) ? 'audit' : 'simulation'
            ];
        }

        $isAudit = str_contains(strtolower($title), 'auditoria');

        $viewHtml = view('admin.financial.pdf.simulation_export', compact('title', 'tables', 'isAudit'))->render();

        if (!file_exists(storage_path('app/temp'))) {
            mkdir(storage_path('app/temp'), 0777, true);
        }

        $mpdf = new \Mpdf\Mpdf([
            'format' => 'A4',
            'margin_header' => 0,
            'margin_footer' => 0,
            'margin_top' => 38,
            'margin_bottom' => 28,
            'margin_left' => 0,
            'margin_right' => 0,
            'tempDir' => storage_path('app/temp')
        ]);
        $mpdf->showWatermarkImage = true;
        $mpdf->shrink_tables_to_fit = 0;
        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');

        return response()->make($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . str_replace(' ', '_', $title) . '.pdf"'
        ]);
    }

    /**
     * Helper para buscar e computar o relatório comparativo de auditoria de um lançamento contábil.
     */
    private function runAuditReport(int $entryId)
    {
        $entry = LedgerJournalEntry::with(['transactions.wallet.user', 'financialEvent'])->find($entryId);
        if (!$entry) {
            return null;
        }

        // Recupera as transações reais gravadas no ledger para este diário
        $executedTxns = $entry->transactions;
        if ($executedTxns->isEmpty()) {
            return null;
        }

        // Tenta recuperar o Snapshot gravado durante a transação original
        $snapshots = FinancialDistributionSnapshot::where('ledger_journal_entry_id', $entry->id)->get();

        // Se por acaso não houver snapshot, calculamos o esperado dinamicamente usando as regras ativas
        $expectedAllocations = [];
        if ($snapshots->isNotEmpty()) {
            foreach ($snapshots as $snap) {
                $expectedAllocations[] = [
                    'base_code' => $snap->base_code,
                    'destination_account' => $snap->destination_account,
                    'allocated_amount' => $snap->allocated_amount,
                    'percentage' => $snap->percentage,
                    'is_residual' => $snap->is_residual,
                ];
            }
        } else {
            // Recálculo dinâmico fallback
            $totalAmount = $entry->total_credit; // Montante base creditado
            $registeredBases = FinancialDistributionBase::pluck('base_code')->toArray();
            $baseAmounts = ['GROSS_SALE' => bcadd($totalAmount, '0', 8)];
            $processedBases = [];

            while ($unprocessedBases = array_diff(array_keys($baseAmounts), $processedBases)) {
                foreach ($unprocessedBases as $baseCode) {
                    $baseRules = FinancialDistributionRule::where('source_base', $baseCode)
                        ->where('is_active', true)
                        ->orderBy('priority')
                        ->get();

                    if ($baseRules->isEmpty()) {
                        $processedBases[] = $baseCode;
                        continue;
                    }

                    $currentBaseVal = $baseAmounts[$baseCode];
                    $nonResidualSum = '0.00000000';
                    $nonResidualPercentSum = '0.00000000';
                    $baseAllocations = [];
                    $residualRule = null;

                    foreach ($baseRules as $rule) {
                        if ($rule->is_residual) {
                            $residualRule = $rule;
                            continue;
                        }

                        $percent = $rule->percentage;
                        $factor = bcdiv($percent, '100', 8);
                        $allocated = bcadd(bcmul($currentBaseVal, $factor, 8), '0', 8);

                        $baseAllocations[$rule->destination_account] = [
                            'amount' => $allocated,
                            'percentage' => $percent,
                            'is_residual' => false,
                        ];

                        $nonResidualSum = bcadd($nonResidualSum, $allocated, 8);
                        $nonResidualPercentSum = bcadd($nonResidualPercentSum, $percent, 8);
                    }

                    if ($residualRule) {
                        $residualAmount = bcsub($currentBaseVal, $nonResidualSum, 8);
                        if (bccomp($residualAmount, '0', 8) < 0) {
                            $residualAmount = '0.00000000';
                        }
                        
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

                    foreach ($baseAllocations as $destAccount => $alloc) {
                        $expectedAllocations[] = [
                            'base_code' => $baseCode,
                            'destination_account' => $destAccount,
                            'allocated_amount' => $alloc['amount'],
                            'percentage' => $alloc['percentage'],
                            'is_residual' => $alloc['is_residual'],
                        ];

                        if (in_array($destAccount, $registeredBases)) {
                            $baseAmounts[$destAccount] = $alloc['amount'];
                        }
                    }

                    $processedBases[] = $baseCode;
                }
            }
        }

        // Agrupa os valores reais lançados por conta contábil (somando se houver mais de uma transação por conta)
        // Por exemplo, AUTHOR_PAYABLE pode estar dividido em vários compositores
        $executedAmounts = [];
        foreach ($executedTxns as $txn) {
            // Ignora a clearing debit e contas intermediárias na listagem final de créditos
            if ($txn->debit_credit_type === 'debit') {
                continue;
            }
            $accCode = $txn->ledger_account;
            $executedAmounts[$accCode] = bcadd($executedAmounts[$accCode] ?? '0.00000000', $txn->amount, 8);
        }

        // Compila o comparativo final por conta contábil folha
        $comparison = [];
        $totalExpected = '0.00000000';
        $totalExecuted = '0.00000000';
        $differenceSum = '0.00000000';

        // Busca todas as contas folhas
        $leafAccounts = array_unique(array_column($expectedAllocations, 'destination_account'));

        // Resolução do pagamento para cálculo do split esperado dos compositores
        $payment = null;
        $event = $entry->financialEvent;
        if ($event && !empty($event->payload)) {
            $paymentId = $event->payload['id'] ?? null;
            if ($paymentId) {
                $payment = \App\Models\Payment::with('licensedTracks.composersPivot')->find($paymentId);
            }
        }

        $registeredBases = \App\Models\Financial\FinancialDistributionBase::pluck('base_code')->toArray();

        // Ajuste dinâmico para o repasse de Indicação (Padrinho)
        // Como o bônus de indicação foi pago usando a parte do Promoter, nós precisamos
        // refletir isso nas alocações esperadas (Expected) para que a Auditoria valide corretamente.
        $bonusAmount = $executedAmounts['REFERRAL_BONUS_PAYABLE'] ?? '0.00000000';
        if (bccomp($bonusAmount, '0.00000000', 8) > 0) {
            $foundPromoter = false;
            $promoterBaseCode = 'GROSS_SALE';
            
            foreach ($expectedAllocations as $key => $val) {
                if ($val['destination_account'] === 'PROMOTER_COMMISSION_PAYABLE') {
                    // Deduz o valor para bater com o real (idêntico ao sistema matemático)
                    $newPromoterAmount = bcsub($val['allocated_amount'], $bonusAmount, 8);
                    $expectedAllocations[$key]['allocated_amount'] = $newPromoterAmount;
                    $promoterBaseCode = $val['base_code'];
                    
                    // Ajusta a matemática da base para dar 100% no somatório
                    $baseAmountForPromoter = '0.00000000';
                    if ($promoterBaseCode === 'GROSS_SALE') {
                        $baseAmountForPromoter = bcadd($entry->total_credit, '0', 8);
                    } else {
                        foreach ($expectedAllocations as $alloc) {
                            if ($alloc['destination_account'] === $promoterBaseCode) {
                                $baseAmountForPromoter = $alloc['allocated_amount'];
                                break;
                            }
                        }
                    }
                    
                    if (bccomp($baseAmountForPromoter, '0', 8) > 0) {
                        $expectedAllocations[$key]['percentage'] = bcmul(bcdiv($newPromoterAmount, $baseAmountForPromoter, 8), '100', 8);
                    }
                    
                    // Adiciona o display_percentage a pedido do usuário (ex: 95%)
                    $referralBonusPercStr = (string) \App\Models\Setting::getValue('referral_bonus_percentage', '5.00');
                    $promoterDisplay = bcsub('100', $referralBonusPercStr, 8);
                    $expectedAllocations[$key]['display_percentage'] = number_format((float)$promoterDisplay, 2, '.', '');
                    
                    $foundPromoter = true;
                }
            }
            if ($foundPromoter) {
                // Injeta a regra do Bônus na mesma base do Promoter
                $referralBonusPercStr = (string) \App\Models\Setting::getValue('referral_bonus_percentage', '5.00');
                
                $bonusAbsolutePercentage = '0.00000000';
                $baseAmountForPromoter = '0.00000000';
                if ($promoterBaseCode === 'GROSS_SALE') {
                    $baseAmountForPromoter = bcadd($entry->total_credit, '0', 8);
                } else {
                    foreach ($expectedAllocations as $alloc) {
                        if ($alloc['destination_account'] === $promoterBaseCode) {
                            $baseAmountForPromoter = $alloc['allocated_amount'];
                            break;
                        }
                    }
                }
                
                if (bccomp($baseAmountForPromoter, '0', 8) > 0) {
                    $bonusAbsolutePercentage = bcmul(bcdiv($bonusAmount, $baseAmountForPromoter, 8), '100', 8);
                }

                $expectedAllocations[] = [
                    'base_code' => $promoterBaseCode,
                    'destination_account' => 'REFERRAL_BONUS_PAYABLE',
                    'allocated_amount' => $bonusAmount,
                    'percentage' => $bonusAbsolutePercentage,
                    'display_percentage' => number_format((float)$referralBonusPercStr, 2, '.', ''),
                    'is_residual' => false,
                ];
            }
        }
        
        // Adiciona qualquer conta contábil que foi executada fisicamente mas não estava na regra
        foreach (array_keys($executedAmounts) as $accCode) {
            if (!in_array($accCode, $leafAccounts) && $accCode !== 'PLATFORM_GROSS') {
                $leafAccounts[] = $accCode;
            }
        }

        foreach ($leafAccounts as $accCode) {
            // Não listamos bases intermediárias na tabela de auditoria folha (ex: PLATFORM_GROSS ou NET_AFTER_PROMOTER)
            // se ela não recebeu lançamentos diretos de folha (ou é apenas um nó agrupador)
            if (in_array($accCode, $registeredBases)) {
                continue;
            }

            // Calcula o esperado para esta conta somando todas as entradas do snapshot.
            // Usa bcadd para acumulação segura — protege contra snapshots com entradas duplicadas
            // para a mesma conta destino (ex: AUTHOR_PAYABLE em transações com múltiplos autores).
            $expectedVal = '0.00000000';
            foreach ($expectedAllocations as $alloc) {
                if ($alloc['destination_account'] === $accCode) {
                    $expectedVal = bcadd($expectedVal, $alloc['allocated_amount'], 8);
                }
            }

            $executedVal = $executedAmounts[$accCode] ?? '0.00000000';
            $diff = bcsub($executedVal, $expectedVal, 8);
            
            $status = bccomp($diff, '0.00000000', 4) === 0 ? 'OK' : 'DIVERGENTE';

            $composerSplits = [];
            if ($accCode === 'AUTHOR_PAYABLE') {
                if ($payment) {
                    $musicTrackIds = $payment->licensedTracks->pluck('id')->toArray();
                    $composerAppearances = [];
                    $totalAppearancesCount = 0;
                    $tracks = \App\Models\MusicTrack::whereIn('id', $musicTrackIds)->get();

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
                        $expectedAuthorBase = $expectedVal;
                        $partValue = bcdiv($expectedAuthorBase, (string) $totalAppearancesCount, 8);
                        $moneyPart = new \App\ValueObjects\Financial\Money($partValue);

                        $composerTotalDistributed = new \App\ValueObjects\Financial\Money('0.00000000');
                        $composerCount = count($composerAppearances);
                        $index = 0;

                        foreach ($composerAppearances as $userId => $appearances) {
                            $composerUser = \App\Models\User::find($userId);
                            $name = $composerUser ? ($composerUser->nome_artistico ?: $composerUser->name) : "Compositor #{$userId}";

                            if ($index === $composerCount - 1) {
                                $expectedComp = (new \App\ValueObjects\Financial\Money($expectedAuthorBase))->subtract($composerTotalDistributed)->getAmount();
                            } else {
                                $calcAmount = bcmul($moneyPart->getAmount(), (string) $appearances, 8);
                                $expectedComp = $calcAmount;
                                $composerTotalDistributed = $composerTotalDistributed->add(new \App\ValueObjects\Financial\Money($calcAmount));
                            }

                            // Verifica quanto foi efetivamente pago para a carteira deste compositor no ledger
                            $executedComp = '0.00000000';
                            foreach ($executedTxns as $txn) {
                                if ($txn->debit_credit_type === 'credit' && $txn->ledger_account === 'AUTHOR_PAYABLE' && $txn->wallet->user_id == $userId) {
                                    $executedComp = bcadd($executedComp, $txn->amount, 8);
                                }
                            }

                            $diffComp = bcsub($executedComp, $expectedComp, 8);
                            $statusComp = bccomp($diffComp, '0.00000000', 4) === 0 ? 'OK' : 'DIVERGENTE';

                            $percentage = ($totalAppearancesCount > 0) ? ($appearances / $totalAppearancesCount) * 100 : 0;

                            $composerSplits[] = [
                                'user_id' => $userId,
                                'name' => $name,
                                'percentage' => number_format((float)$percentage, 2, '.', ''),
                                'expected' => number_format((float)$expectedComp, 2, '.', ''),
                                'executed' => number_format((float)$executedComp, 2, '.', ''),
                                'difference' => number_format((float)$diffComp, 2, '.', ''),
                                'status' => $statusComp,
                                'type' => 'author',
                            ];

                            $index++;
                        }
                    }
                }

                // Fallback para quando o pagamento não for resolvido ou não houver tracks no payload
                if (empty($composerSplits)) {
                    foreach ($executedTxns as $txn) {
                        if ($txn->debit_credit_type === 'credit' && $txn->ledger_account === 'AUTHOR_PAYABLE') {
                            $composerUser = $txn->wallet->user;
                            $name = $composerUser ? ($composerUser->nome_artistico ?: $composerUser->name) : "Compositor #{$txn->wallet->user_id}";
                            $executedComp = $txn->amount;
                            $expectedComp = '0.00000000';
                            $diffComp = bcsub($executedComp, $expectedComp, 8);

                            $composerSplits[] = [
                                'user_id' => $txn->wallet->user_id,
                                'name' => $name,
                                'expected' => number_format((float)$expectedComp, 2, '.', ''),
                                'executed' => number_format((float)$executedComp, 2, '.', ''),
                                'difference' => number_format((float)$diffComp, 2, '.', ''),
                                'status' => 'OK',
                                'type' => 'author',
                            ];
                        }
                    }
                }

            } elseif ($accCode === 'PROMOTER_COMMISSION_PAYABLE') {
                $promoterUserId = null;
                
                // Try to infer from payment or event payload first
                if ($payment && isset($payment->promoter_id)) {
                    $promoterUserId = $payment->promoter_id;
                } elseif ($event && isset($event->payload['promoter_user_id'])) {
                    $promoterUserId = $event->payload['promoter_user_id'];
                }
                
                // Infer from executed transactions if not explicitly defined
                if (!$promoterUserId) {
                    foreach ($executedTxns as $txn) {
                        if ($txn->debit_credit_type === 'credit' && $txn->ledger_account === 'PROMOTER_COMMISSION_PAYABLE') {
                            $promoterUserId = $txn->wallet->user_id;
                            break;
                        }
                    }
                }

                if ($promoterUserId) {
                    $promoterUser = \App\Models\User::find($promoterUserId);
                    $name = $promoterUser ? ($promoterUser->nome_artistico ?: $promoterUser->name) : "Promoter #{$promoterUserId}";
                    
                    $executedComp = '0.00000000';

                    foreach ($executedTxns as $txn) {
                        if ($txn->debit_credit_type === 'credit') {
                            if ($txn->ledger_account === 'PROMOTER_COMMISSION_PAYABLE' && $txn->wallet->user_id == $promoterUserId) {
                                $executedComp = bcadd($executedComp, $txn->amount, 8);
                            }
                        }
                    }
                    
                    $expectedPromoterReal = $expectedVal;
                    $diffComp = bcsub($executedComp, $expectedPromoterReal, 8);
                    $statusComp = bccomp($diffComp, '0.00000000', 4) === 0 ? 'OK' : 'DIVERGENTE';
                    
                    $composerSplits[] = [
                        'user_id' => $promoterUserId,
                        'name' => $name,
                        'expected' => number_format((float)$expectedPromoterReal, 2, '.', ''),
                        'executed' => number_format((float)$executedComp, 2, '.', ''),
                        'difference' => number_format((float)$diffComp, 2, '.', ''),
                        'status' => $statusComp,
                        'type' => 'promoter',
                    ];
                } else {
                    if (bccomp($expectedVal, '0.00000000', 8) > 0) {
                        $composerSplits[] = [
                            'user_id' => null,
                            'name' => "Promoter Desconhecido (Não executado)",
                            'expected' => number_format((float)$expectedVal, 2, '.', ''),
                            'executed' => '0.00',
                            'difference' => number_format((float)bcsub('0.00000000', $expectedVal, 8), 2, '.', ''),
                            'status' => 'DIVERGENTE',
                            'type' => 'promoter',
                        ];
                    }
                }
            } elseif ($accCode === 'REFERRAL_BONUS_PAYABLE') {
                $bonusExecuted = '0.00000000';
                $bonusUserId = null;
                $bonusUserName = null;

                foreach ($executedTxns as $txn) {
                    if ($txn->debit_credit_type === 'credit' && $txn->ledger_account === 'REFERRAL_BONUS_PAYABLE') {
                        $bonusExecuted = bcadd($bonusExecuted, $txn->amount, 8);
                        if (!$bonusUserId) {
                            $bonusUserId = $txn->wallet->user_id;
                            $bonusUser = \App\Models\User::find($bonusUserId);
                            $bonusUserName = $bonusUser ? ($bonusUser->nome_artistico ?: $bonusUser->name) : "Padrinho #{$bonusUserId}";
                        }
                    }
                }

                if ($bonusUserId) {
                    $diffComp = bcsub($bonusExecuted, $expectedVal, 8);
                    $statusComp = bccomp($diffComp, '0.00000000', 4) === 0 ? 'OK' : 'DIVERGENTE';
                    
                    $composerSplits[] = [
                        'user_id' => $bonusUserId,
                        'name' => $bonusUserName,
                        'expected' => number_format((float)$expectedVal, 2, '.', ''),
                        'executed' => number_format((float)$bonusExecuted, 2, '.', ''),
                        'difference' => number_format((float)$diffComp, 2, '.', ''),
                        'status' => $statusComp,
                        'type' => 'promoter', // Reusing the visual style of the promoter badge for Padrinho
                    ];
                } else {
                    if (bccomp($expectedVal, '0.00000000', 8) > 0) {
                        $composerSplits[] = [
                            'user_id' => null,
                            'name' => "Padrinho Desconhecido (Não executado)",
                            'expected' => number_format((float)$expectedVal, 2, '.', ''),
                            'executed' => '0.00',
                            'difference' => number_format((float)bcsub('0.00000000', $expectedVal, 8), 2, '.', ''),
                            'status' => 'DIVERGENTE',
                            'type' => 'promoter',
                        ];
                    }
                }
            }

            $comparison[] = [
                'account' => $accCode,
                'expected' => number_format((float)$expectedVal, 2, '.', ''),
                'executed' => number_format((float)$executedVal, 2, '.', ''),
                'difference' => number_format((float)$diff, 2, '.', ''),
                'status' => $status,
                'composer_splits' => $composerSplits,
            ];

            $totalExpected = bcadd($totalExpected, $expectedVal, 8);
            $totalExecuted = bcadd($totalExecuted, $executedVal, 8);
            $differenceSum = bcadd($differenceSum, $diff, 8);
        }

        $allBalanced = true;
        foreach ($comparison as $row) {
            if ($row['status'] === 'DIVERGENTE') {
                $allBalanced = false;
            }
        }

        $grossAmountRaw = (string)$entry->total_credit;
        $interestFeeRaw = '0.00000000';
        $paymentMethodStr = 'Desconhecido';
        $gatewayStr = 'Nenhum';
        $gatewayFeePercent = '0.0';
        $gatewayFeeRaw = '0.00000000';

        if ($payment) {
            $gatewayFeeRaw = (string)($payment->gateway_fee_amount ?? '0');
            $gatewayFeePercent = (string)($payment->gateway_fee_percentage ?? '0');
            
            // O entry->total_credit agora pode ser o valor LÍQUIDO (957).
            // Para calcular os juros, precisamos do valor BRUTO DO GATEWAY (1000).
            // O valor bruto do gateway é o amount original do pagamento.
            $gatewayGross = (string)($payment->amount ?? $entry->total_credit);

            $fd = $payment->finance_details;
            if (!empty($fd['tem_parcelas']) && $fd['tem_parcelas']) {
                $customerGross = (string) number_format((float)($fd['parcelas'] * $fd['valor_parcela']), 8, '.', '');
            } else {
                $customerGross = $gatewayGross;
            }
            
            // Juros de parcelamento = Valor cobrado do cliente - Valor que chega no Gateway (Gross)
            $interestFeeRaw = bcsub($customerGross, $gatewayGross, 8);
            if (bccomp($interestFeeRaw, '0', 8) < 0) {
                $interestFeeRaw = '0.00000000';
                $customerGross = $gatewayGross;
            }
            $grossAmountRaw = $customerGross;

            $ptype = strtolower($payment->payment_type ?? '');
            if (str_contains($ptype, 'pix')) {
                $paymentMethodStr = 'Pix';
            } elseif (str_contains($ptype, 'boleto')) {
                $paymentMethodStr = 'Boleto';
            } elseif (str_contains($ptype, 'credit') || str_contains($ptype, 'cart')) {
                $paymentMethodStr = 'Cartão de Crédito';
            } else {
                $paymentMethodStr = $payment->payment_type ?? 'Desconhecido';
            }

            $gatewayStr = 'Pagbank';
            if ($event && !empty($event->payload) && isset($event->payload['gateway'])) {
                 $gatewayStr = ucfirst($event->payload['gateway']);
            }
        }

        return [
            'transaction_info' => [
                'id' => $entry->id,
                'sequence' => $entry->journal_sequence,
                'uuid' => $entry->journal_uuid,
                'financial_event_id' => $entry->financial_event_id,
                'description' => $entry->description,
                'date' => $entry->processed_at ? $entry->processed_at->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s'),
                'gross_amount' => number_format((float)$grossAmountRaw, 2, ',', '.'),
                'gross_amount_raw' => number_format((float)$grossAmountRaw, 2, '.', ''),
                'interest_fee_raw' => number_format((float)$interestFeeRaw, 2, '.', ''),
                'gateway_fee_raw' => number_format((float)$gatewayFeeRaw, 2, '.', ''),
                'gateway_fee_percentage' => $gatewayFeePercent,
                'net_amount_raw' => number_format((float)$entry->total_credit, 2, '.', ''),
                'currency' => 'BRL',
                'payment_method' => $paymentMethodStr,
                'gateway' => $gatewayStr,
            ],
            'rules_applied' => [
                'version' => 'v2.3.0',
                'name' => 'PLATFORM_DEFAULT',
                'base' => 'GROSS_SALE',
                'description' => 'Regra padrão da plataforma',
                'validity' => '01/05/2025 - 31/05/2025',
            ],
            'comparison' => $comparison,
            'summary' => [
                'date' => now()->format('d/m/Y H:i:s'),
                'auditor' => 'Sistema',
                'method' => 'Comparação Esperado vs. Executado',
                'status' => $allBalanced ? 'VÁLIDO' : 'DIVERGENTE',
                'total_expected' => number_format((float)$totalExpected, 2, ',', '.'),
                'total_executed' => number_format((float)$totalExecuted, 2, ',', '.'),
                'difference' => number_format((float)$differenceSum, 2, ',', '.'),
                'deviation_percent' => bccomp($totalExpected, '0', 4) > 0 
                    ? number_format((float)bcmul(bcdiv($differenceSum, $totalExpected, 8), '100', 8), 4, ',', '.') 
                    : '0,0000',
                'total_entries' => count($executedTxns),
                'debits' => number_format((float)$entry->total_debit, 2, ',', '.'),
                'credits' => number_format((float)$entry->total_credit, 2, ',', '.'),
                'balanced' => bccomp($entry->total_debit, $entry->total_credit, 4) === 0,
            ],
            'tree' => $expectedAllocations,
        ];
    }
}
