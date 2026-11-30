<?php

namespace App\Http\Controllers;

use App\Models\CreditPayment;
use App\Models\Payment;
use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Models\MusicTrack;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Inertia\Inertia;

class PaymentHistoryController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return redirect()->route('login');
        }

        // Permite que administradores visualizem o extrato de outros usuários
        if ($user->hasRole('admin') && $request->filled('user_id')) {
            $targetUser = \App\Models\User::find($request->user_id);
            if ($targetUser) {
                $user = $targetUser;
            }
        }

        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        $producerRoles = ['produtor', 'produtor-musical', 'produtor_musical', 'producer', 'cantor', 'interprete', 'artista', 'adquirente', 'comprador', 'user'];

        if ($activeRole && in_array($activeRole, $producerRoles)) {
            $isCompositor = false;
        } elseif ($activeRole && in_array($activeRole, ['compositor', 'promoter', 'padrinho'])) {
            $isCompositor = true;
        } else {
            $isCompositor = ($user->hasRole('promoter') || $user->hasRole('compositor')) 
                && !$user->hasRole('produtor') 
                && !$user->hasRole('produtor-musical');
        }

        $canViewAcquisitions = !$isCompositor;

        // Compositores não realizam aquisições de licenciamento na plataforma.
        // Se um compositor tentar acessar a aba aquisicoes diretamente, redireciona para o extrato contábil.
        if (!$canViewAcquisitions && $request->query('tab') === 'aquisicoes') {
            return redirect()->route('minha-conta.pagamentos', $request->except('tab'));
        }

        // Data inicial padrão: obter a data do último lançamento e recuar 1 mês para sempre trazer movimentações
        if (!$request->filled('start_date') || !$request->filled('end_date')) {
            $wallet = Wallet::where('user_id', $user->id)->first();
            $lastTxDate = $wallet ? WalletTransaction::where('wallet_id', $wallet->id)->max('created_at') : null;
            if (!$lastTxDate) {
                $lastTxDate = Payment::where('user_id', $user->id)->max('created_at');
            }

            if ($lastTxDate) {
                $lastCarbon = \Carbon\Carbon::parse($lastTxDate);
                $calculatedStartDate = $lastCarbon->copy()->subMonthNoOverflow()->format('Y-m-d');
                $calculatedEndDate = max(now(), $lastCarbon)->format('Y-m-d');
            } else {
                $calculatedStartDate = now()->subMonthNoOverflow()->format('Y-m-d');
                $calculatedEndDate = now()->format('Y-m-d');
            }

            if (!$request->filled('start_date')) {
                $request->merge(['start_date' => $calculatedStartDate]);
            }
            if (!$request->filled('end_date')) {
                $request->merge(['end_date' => $calculatedEndDate]);
            }
        }

        // 1. Estatísticas de aquisições de licenciamento (como comprador/adquirente)
        $totalInvestido = 0;
        $ativos = 0;
        $expirados = 0;
        $allPayments = collect();
        $aquisicoes = collect();

        if ($canViewAcquisitions) {
            $allPayments = \App\Models\Payment::where('user_id', $user->id)
                ->whereIn('status', ['PAID', 'paid'])
                ->with('contratos')
                ->get();
            
            foreach ($allPayments as $p) {
                $fd = $p->finance_details;
                $temParcelas = $fd['tem_parcelas'] ?? false;
                $valorParcela = $fd['valor_parcela'] ?? 0;
                $parcelas = $fd['parcelas'] ?? 1;
                $investimentoTotal = $fd['investimento_total'] ?? (float)$p->amount;
                $totalInvestido += $temParcelas ? ($valorParcela * $parcelas) : $investimentoTotal;
            }

            $now = now();
            foreach ($allPayments as $p) {
                $durationMonths = 12; // padrão 12 meses
                $firstContract = $p->contratos->first();
                if ($firstContract) {
                    $durationMonths = (int) ($firstContract->vigencia ?? 12);
                }
                
                if ($durationMonths > 0) {
                    $baseDate = $p->paid_at ?? $p->created_at;
                    if ($baseDate) {
                        $expirationDate = $baseDate->copy()->addMonths($durationMonths);
                        if ($expirationDate->isAfter($now)) {
                            $ativos++;
                        } else {
                            $expirados++;
                        }
                    } else {
                        $ativos++;
                    }
                } else {
                    $ativos++;
                }
            }

            // 2. Aquisições de licenças do comprador
            $aquisicoes = $this->buildBuyerAcquisitions($user, $request);
        }

        // Listagem de compositores para os filtros de extrato e cobranças
        $compositores = \App\Models\User::activeCompositor()
            ->get(['id', 'name', 'nome_artistico'])
            ->map(fn($u) => [
                'id' => $u->id,
                'name' => $u->nome_artistico ?: $u->name,
            ])
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        // 3. Carteira contábil unificada (para compositores, produtores musicais e todos os perfis)
        $wallet = Wallet::firstOrCreate(
            ['user_id' => $user->id],
            [
                'available_balance' => '0.00000000',
                'pending_balance' => '0.00000000',
                'blocked_balance' => '0.00000000',
                'accounting_balance' => '0.00000000',
                'optimistic_version' => 0,
                'balance_version' => 0,
            ]
        );

        if (bccomp($wallet->available_balance, '0.00000000', 8) < 0) {
            $wallet->available_balance = '0.00000000';
            $wallet->save();
        }

        // Sincroniza compensações a receber de faturas criadas pelo usuário para parceiros
        app(\App\Services\Financial\InvoiceService::class)->syncBeneficiaryCompensationsForUser($user);

        // Processa compensações automáticas de faturas condicionadas com receitas liberadas na conta do usuário
        app(\App\Services\Financial\InvoiceService::class)->settleCompensatedChargesForUser($user);

        // IDs de cobranças de faturas que já foram quitadas/compensadas
        $settledPartnerChargeIds = \App\Models\Financial\InvoiceCharge::where('status', 'paid')->pluck('id')->toArray();
        $hasServiceProviderTx = WalletTransaction::where('wallet_id', $wallet->id)
            ->where('ledger_account', 'SERVICE_PROVIDER_PAYABLE')
            ->exists();
        $chargesSettledViaPaymentIds = $hasServiceProviderTx 
            ? \App\Models\Financial\InvoiceCharge::where('status', 'paid')
                ->whereNotNull('metadata->settled_via_payment_id')
                ->pluck('id')
                ->toArray()
            : [];

        // Calcula a soma histórica líquida de créditos recebidos (apenas créditos efetivados/quitados e com carência liberada)
        // Exclui transferências contábeis internas (como split_release, withdrawal_settled e reversal_adjustment) para não duplicar valores
        // Exclui também previsões de faturas que foram pagas via checkout se houver transação real do split (SERVICE_PROVIDER_PAYABLE)
        $totalCredit = (float) WalletTransaction::where('wallet_id', $wallet->id)
            ->where('debit_credit_type', 'credit')
            ->whereNotIn('transaction_type', ['split_release', 'withdrawal_settled', 'reversal_adjustment'])
            ->where(function($q) use ($settledPartnerChargeIds, $chargesSettledViaPaymentIds) {
                $q->where(function($sub) use ($chargesSettledViaPaymentIds) {
                    $sub->where('transaction_type', '!=', 'invoice_partner_compensation');
                })
                ->orWhere(function($sub) use ($settledPartnerChargeIds, $chargesSettledViaPaymentIds) {
                    $sub->where('transaction_type', 'invoice_partner_compensation')
                        ->whereNotIn('metadata->partner_charge_id', $chargesSettledViaPaymentIds)
                        ->where(function($nested) use ($settledPartnerChargeIds) {
                            $nested->where('metadata->status', 'paid')
                                   ->orWhereIn('metadata->partner_charge_id', $settledPartnerChargeIds);
                        });
                });
            })
            ->sum('amount');
        $totalDebit = (float) WalletTransaction::where('wallet_id', $wallet->id)
            ->where('debit_credit_type', 'debit')
            ->where('transaction_type', 'refund_reversal')
            ->sum('amount');
        $totalSettledCredit = max(0, $totalCredit - (float) $wallet->pending_balance);
        $totalRecebido = max(0, $totalSettledCredit - $totalDebit);

        $futureChargesTotal = (float) app(\App\Services\Financial\InvoiceService::class)->getUserFutureChargesTotal($user->id);

        $entries = $this->buildEntries($wallet, $request);

        // Calcula a soma de débitos e compensações com status 'A Compensar'
        $effectiveChargesSum = (float) \App\Models\Financial\InvoiceCharge::where('user_id', $user->id)
            ->where('status', 'effective')
            ->sum('amount');

        $pendingPartnerCompensationsSum = (float) WalletTransaction::where('wallet_id', $wallet->id)
            ->where('transaction_type', 'invoice_partner_compensation')
            ->where(function($q) use ($settledPartnerChargeIds) {
                $q->where(function($sub) {
                    $sub->whereNull('metadata->status')
                        ->orWhere('metadata->status', '!=', 'paid');
                })->whereNotIn('metadata->partner_charge_id', $settledPartnerChargeIds);
            })
            ->sum('amount');

        $aCompensarFromEntries = $entries->where('status', 'A_COMPENSAR')->sum(function($entry) {
            return abs($entry['net_amount'] ?? $entry['amount'] ?? 0);
        });

        $aCompensarTotal = max(($effectiveChargesSum + $pendingPartnerCompensationsSum), (float) $aCompensarFromEntries);

        $stats = [
            'saldo_disponivel'        => max(0, (float) $wallet->available_balance),
            'a_compensar'             => (float) $aCompensarTotal,
            'em_processamento'        => (float) $wallet->pending_balance,
            'saques_solicitados'      => (float) $wallet->blocked_balance,
            'cobrancas_futuras'       => (float) $futureChargesTotal,
            'total_recebido'          => (float) $totalRecebido,
            'obras_registradas'       => MusicTrack::where('uploaded_by', $user->id)->count(),
            'saldoCreditos'           => $user->credits ?? 0,
            // Estatísticas de comprador/adquirente
            'total_investido'         => (float) $totalInvestido,
            'licenciamentos_ativos'   => (int) $ativos,
            'licenciamentos_expirados'=> (int) $expirados,
            'total_licenciamentos'    => (int) $allPayments->count(),
        ];

        // Coleta as cobranças do usuário para a aba de Faturas & Cobranças Futuras
        $chargesQuery = \App\Models\Financial\InvoiceCharge::where('user_id', $user->id)
            ->with(['invoice.musicTrack', 'invoice.creator']);

        if ($request->filled('charge_status') && $request->charge_status !== 'all') {
            if ($request->charge_status === 'future') {
                $chargesQuery->whereIn('status', ['pending', 'awaiting_event']);
            } elseif ($request->charge_status === 'effective') {
                $chargesQuery->where('status', 'effective');
            } elseif ($request->charge_status === 'paid') {
                $chargesQuery->where('status', 'paid');
            } elseif ($request->charge_status === 'awaiting_licensing') {
                $chargesQuery->whereIn('status', ['pending', 'awaiting_event'])
                    ->whereHas('invoice', fn($q) => $q->where('trigger_event', 'LICENCIAMENTO_DA_OBRA'));
            } else {
                $chargesQuery->where('status', $request->charge_status);
            }
        }

        if ($request->filled('charge_music_id') && $request->charge_music_id !== 'all') {
            $chargesQuery->whereHas('invoice', fn($q) => $q->where('music_track_id', $request->charge_music_id));
        }

        if ($request->filled('charge_service_type') && $request->charge_service_type !== 'all') {
            $chargesQuery->whereHas('invoice', fn($q) => $q->where('service_type', $request->charge_service_type));
        }

        $invoiceService = app(\App\Services\Financial\InvoiceService::class);

        $userCharges = $chargesQuery->orderBy('created_at', 'desc')->get()->map(function($c) use ($invoiceService) {
            $inv = $c->invoice;
            $triggerLabel = match ($inv?->billing_moment) {
                'already_paid' => 'Já Quitada (Ajuste)',
                'immediate' => 'Imediata (Débito em conta)',
                'future_date' => 'Data Futura' . ($inv->due_date ? ' (' . \Carbon\Carbon::parse($inv->due_date)->format('d/m/Y') . ')' : ''),
                default => ($inv?->trigger_event === 'LICENCIAMENTO_DA_OBRA' ? 'Licenciamento da obra' : ($inv?->trigger_event ?: 'Condicionada')),
            };

            $overdueInfo = $invoiceService->calculateOverdueForCharge($c);

            return [
                'id' => $c->id,
                'invoice_id' => $c->invoice_id,
                'invoice_number' => $inv?->invoice_number,
                'description' => $inv?->description,
                'service_type' => $inv?->service_type,
                'service_type_label' => $inv?->service_type_label,
                'music_id' => $inv?->music_track_id,
                'music_title' => $inv?->musicTrack?->title ?? $c->metadata['music_title'] ?? '—',
                'my_amount' => (float) $c->amount,
                'total_invoice_amount' => (float) ($inv?->total_amount ?? $c->amount),
                'status' => $c->status,
                'status_label' => $c->status_label,
                'due_date' => $overdueInfo['due_date'],
                'due_date_formatted' => $overdueInfo['due_date_formatted'],
                'is_overdue' => $overdueInfo['is_overdue'],
                'days_overdue' => $overdueInfo['days_overdue'],
                'late_fee_rate' => $overdueInfo['late_fee_rate'],
                'late_fee_amount' => $overdueInfo['late_fee_amount'],
                'daily_interest_rate' => $overdueInfo['daily_interest_rate'],
                'daily_interest_amount' => $overdueInfo['daily_interest_amount'],
                'total_overdue_charges' => $overdueInfo['total_overdue_charges'],
                'total_amount_corrected' => $overdueInfo['total_amount'],
                'trigger_event' => $inv?->trigger_event,
                'trigger_event_label' => $triggerLabel,
                'billing_moment' => $inv?->billing_moment,
                'billing_moment_label' => $inv?->billing_moment_label,
                'created_at' => $c->created_at ? $c->created_at->format('d/m/Y H:i') : '—',
                'event_triggered_at' => $c->event_triggered_at ? $c->event_triggered_at->format('d/m/Y H:i') : null,
                'wallet_transaction_id' => $c->wallet_transaction_id,
                'creator_name' => $inv?->creator?->name ?? 'Administração',
                'is_compensated' => ($c->status === 'paid' && (($c->metadata['settled_via'] ?? '') === 'catalog_revenue_compensation')),
                'settled_via' => $c->metadata['settled_via'] ?? null,
                'settled_at' => $c->metadata['settled_at'] ?? null,
            ];
        });

        $perPage   = 20;
        $page      = max(1, (int) $request->query('page', 1));
        $paginated = new LengthAwarePaginator(
            $entries->forPage($page, $perPage)->values(),
            $entries->count(),
            $perPage,
            $page,
            ['path' => $request->url(), 'query' => $request->query()]
        );
        return Inertia::render('DashboardV2/Pagamentos/Index', [
            'user'                  => $user,
            'pagamentos'            => $paginated,
            'aquisicoes'            => $aquisicoes,
            'stats'                 => $stats,
            'active_role'           => $activeRole,
            'can_view_acquisitions' => $canViewAcquisitions,
            'compositores'          => $compositores,
            'cobrancas'             => $userCharges ?? [],
            'chargeFilters'  => $request->only(['charge_status', 'charge_music_id', 'charge_service_type']),
            'currentFilters' => $request->only([
                'start_date', 
                'end_date', 
                'category', 
                'status', 
                'music_title', 
                'license_id', 
                'transaction_id', 
                'payment_method',
                'user_id'
            ]),
        ]);
    }

    /**
     * Dados do comprovante para exibição no modal (mantido para compatibilidade com outras telas).
     */
    public function receipt(Request $request, string $source, int $id)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autenticado'], 401);
        }

        if ($source === 'payment') {
            $payment = Payment::forUser($user)->findOrFail($id);

            if (Payment::isLicenseReleaseReference($payment->reference_id) && !$payment->isLuckyUnlock()) {
                return response()->json([
                    'success'  => false,
                    'redirect' => '/escritorio-virtual/licenciamentos/' . $payment->id,
                ], 422);
            }

            return response()->json([
                'success' => true,
                'receipt' => $this->formatPaymentReceipt($payment),
            ]);
        }

        if ($source === 'credit_payment') {
            $cp = CreditPayment::where('user_id', $user->id)->findOrFail($id);

            return response()->json([
                'success' => true,
                'receipt' => $this->formatCreditReceipt($cp),
            ]);
        }

        return response()->json(['success' => false, 'message' => 'Origem inválida'], 404);
    }

    private function formatPaymentReceipt(Payment $payment): array
    {
        $finance = $payment->finance_details;
        $paidAt  = $payment->paid_at ?? $payment->created_at;

        return [
            'type'              => 'payment',
            'title'             => 'Comprovante de Transação',
            'subtitle'          => $payment->payment_category_label,
            'category'          => $payment->payment_category,
            'status'            => in_array($payment->status, ['PAID', 'paid']) ? 'PAID' : $payment->status,
            'status_label'      => $payment->payment_status_label,
            'amount'            => (float) $payment->amount,
            'payment_method'    => strtolower($payment->payment_type) === 'pix' ? 'PIX' : (strtolower($payment->payment_type) === 'credit_card' ? 'Cartão de Crédito' : (strtolower($payment->payment_type) === 'credits' ? 'Créditos' : (strtolower($payment->payment_type) === 'free' ? 'Saldo Cortesia' : '—'))),
            'installments'      => (int) ($payment->installments ?? 1),
            'installment_value' => $payment->installment_value_cents
                ? (float) $payment->installment_value_cents / 100
                : null,
            'customer_name'     => $payment->receipt_customer_name ?? $payment->masked_customer_name,
            'reference_id'      => $payment->document_id,
            'order_id'          => $payment->order_id ? (mb_substr($payment->order_id, 0, 12) . '…') : null,
            'landpage_slug'     => $payment->landpage_slug,
            'paid_at'           => $paidAt->format('d/m/Y H:i'),
            'created_at'        => $payment->created_at->format('d/m/Y H:i'),
            'verification_hash' => $payment->verification_hash
                ? mb_substr($payment->verification_hash, 0, 16) . '…'
                : null,
            'discounts'         => [
                'roleta'      => (float) ($finance['desconto_roleta'] ?? 0),
                'progressivo' => (float) ($finance['desconto_progressivo'] ?? 0),
                'cupom'       => (float) ($finance['desconto_cupom'] ?? 0),
            ],
            'valor_base'        => (float) ($finance['valor_base'] ?? $payment->amount),
            'pdf_url'           => $payment->order_id && Payment::isLicenseReleaseReference($payment->reference_id)
                ? '/comprovante-licenciamento/' . $payment->order_id
                : null,
        ];
    }

    private function formatCreditReceipt(CreditPayment $cp): array
    {
        $paidAt = $cp->paid_at ?? $cp->created_at;

        return [
            'type'           => 'credit_payment',
            'title'          => 'Comprovante de Transação',
            'subtitle'       => 'Compra de Créditos',
            'category'       => 'credits',
            'status'         => $cp->status,
            'status_label'   => $cp->status === 'PAID' ? 'Pago' : 'Aguardando',
            'amount'         => (float) $cp->amount,
            'payment_method' => 'Cartão de Crédito / PIX',
            'installments'   => 1,
            'customer_name'  => auth()->user()?->name,
            'reference_id'   => $cp->reference_id,
            'order_id'       => $cp->order_id ? (mb_substr($cp->order_id, 0, 12) . '…') : null,
            'credits'          => (int) $cp->credits,
            'paid_at'          => $paidAt->format('d/m/Y H:i'),
            'created_at'       => $cp->created_at->format('d/m/Y H:i'),
            'valor_base'       => (float) $cp->amount,
            'discounts'        => ['roleta' => 0, 'progressivo' => 0, 'cupom' => 0],
        ];
    }

    private function buildEntries(Wallet $wallet, Request $request)
    {
        $start = $request->start_date . ' 00:00:00';
        $end   = $request->end_date . ' 23:59:59';
        
        $retentionDays = $wallet->user->withdrawal_retention_days ?? \App\Models\Setting::getValue('default_withdrawal_retention_days', 0, 'financial');

        // Coleta as cobranças do usuário para mapeamento contábil preciso de status (A Compensar / Quitado)
        $userCharges = \App\Models\Financial\InvoiceCharge::with(['invoice.creator', 'invoice.musicTrack'])
            ->where('user_id', $wallet->user_id)
            ->get()
            ->keyBy('id');

        // Carrega todas as transações da carteira do compositor
        $query = WalletTransaction::where('wallet_id', $wallet->id)
            ->with(['journalEntry.financialEvent'])
            ->whereBetween('created_at', [$start, $end]);

        // Filtro por ID de transação contábil
        if ($request->filled('transaction_id')) {
            $query->where('transaction_uuid', 'like', '%' . $request->transaction_id . '%');
        }

        $transactions = $query->orderBy('created_at', 'desc')->get();

        // Coleta os IDs de faturas associadas a transações para busca em lote sem N+1
        $invoiceIds = $transactions->map(fn($t) => $t->metadata['invoice_id'] ?? null)->filter()->unique()->toArray();
        $invoicesById = !empty($invoiceIds)
            ? \App\Models\Financial\Invoice::with(['creator', 'musicTrack'])->whereIn('id', $invoiceIds)->get()->keyBy('id')
            : collect();

        $entries = collect();
        $groupedEntries = [];
        $processedCombos = [];

        // Identifica quais repasses contidos na listagem já foram liberados manualmente
        $txnIds = $transactions->pluck('id')->toArray();
        $releasedTxnIds = \App\Models\Financial\FinancialEvent::where('event_type', 'split_release')
            ->whereIn('idempotency_key', collect($txnIds)->map(fn($id) => 'release_tx_' . $id)->toArray())
            ->pluck('idempotency_key')
            ->map(fn($key) => (int) str_replace('release_tx_', '', $key))
            ->toArray();

        // Coleta os IDs de pagamentos associados de todas as transações para buscar em lote (evita N+1 queries)
        $paymentIds = [];
        foreach ($transactions as $txn) {
            if ($txn->transaction_type === 'split_release') {
                continue;
            }
            $event = $txn->journalEntry?->financialEvent;
            $payload = $event ? $event->payload : [];
            $paymentId = $payload['id'] ?? null;
            if ($paymentId) {
                $paymentIds[] = $paymentId;
            }
        }
        $paymentIds = array_unique(array_filter($paymentIds));

        $payments = collect();
        if (!empty($paymentIds)) {
            $payments = Payment::with('licensedTracks')->whereIn('id', $paymentIds)->get()->keyBy('id');
        }

        // Mapeia vínculos autorizados de editoras do compositor para cálculo de split e status de quitação
        $acceptedPublishers = \App\Models\Publisher::where('user_id', $wallet->user_id)
            ->where('status', 'accepted')
            ->where('is_active', true)
            ->with('publisherMusicTracks')
            ->get();

        $defaultFullCatalogPub = null;
        $composerTrackPublisherMap = [];
        foreach ($acceptedPublishers as $pub) {
            if ($pub->is_full_catalog && !$defaultFullCatalogPub) {
                $defaultFullCatalogPub = [
                    'id' => $pub->id,
                    'name' => $pub->name,
                    'share' => (float) ($pub->default_share ?? 50.00),
                ];
            }
            foreach ($pub->publisherMusicTracks as $pmt) {
                if (($pmt->status ?: 'accepted') === 'accepted') {
                    $composerTrackPublisherMap[$pmt->music_track_id] = [
                        'id' => $pub->id,
                        'name' => $pub->name,
                        'share' => (float) ($pmt->publisher_share ?? $pub->default_share ?? 50.00),
                    ];
                }
            }
        }

        $publisherSettlementsByPayment = \App\Models\PublisherLicenseSettlement::where('composer_user_id', $wallet->user_id)
            ->where('status', 'settled')
            ->with('publisher')
            ->get()
            ->groupBy('payment_id');

        // Identifica IDs de pagamentos que já possuem repasse de split (SERVICE_PROVIDER_PAYABLE) nesta carteira
        $existingCheckoutPaymentIds = $transactions
            ->where('ledger_account', 'SERVICE_PROVIDER_PAYABLE')
            ->map(function($t) {
                return $t->journalEntry?->financialEvent?->payload['id'] ?? null;
            })
            ->filter()
            ->unique()
            ->toArray();

        foreach ($transactions as $txn) {
            // Oculta transações contábeis internas (liberação manual, liquidação de saque e ajustes de reclassificação técnica)
            if (in_array($txn->transaction_type, ['split_release', 'withdrawal_settled', 'reversal_adjustment'])) {
                continue;
            }

            // Se for lançamento de compensação de parceiro cuja cobrança já foi liquidada via checkout externo,
            // e a transação contábil do split (SERVICE_PROVIDER_PAYABLE) está presente nesta carteira,
            // ela já representa a quitação no extrato. Ocultamos a previsão inicial para evitar duplicidade.
            if ($txn->transaction_type === 'invoice_partner_compensation') {
                $partnerChargeId = $txn->metadata['partner_charge_id'] ?? null;
                $partnerCharge = $partnerChargeId ? ($userCharges->get($partnerChargeId) ?? \App\Models\Financial\InvoiceCharge::find($partnerChargeId)) : null;
                $settledPaymentId = $partnerCharge?->metadata['settled_via_payment_id'] ?? null;

                if ($settledPaymentId && in_array($settledPaymentId, $existingCheckoutPaymentIds)) {
                    continue;
                }
            }

            $event   = $txn->journalEntry?->financialEvent;
            if ($event && in_array($event->event_type, ['accounting_reclassification', 'accounting_reversal_of_journal_4'])) {
                continue;
            }
            $payload = $event ? $event->payload : [];
            $eventId = $event->id ?? null;

            // Filtro para evitar exibir a mesma transação duplicada se houver bug de duplicação no ledger
            $comboKey = $eventId . '_' . $txn->ledger_account;
            if ($eventId && in_array($comboKey, $processedCombos)) {
                continue;
            }
            if ($eventId) {
                $processedCombos[] = $comboKey;
            }
            
            // Tenta encontrar o pagamento associado no banco
            $paymentId = $payload['id'] ?? null;
            $payment = $paymentId ? $payments->get($paymentId) : null;
            // --- FILTRO: Exclui cortesia do extrato financeiro ---
            $pType = strtolower($payment ? $payment->payment_type : ($payload['payment_type'] ?? ''));
            if (in_array($pType, ['free'])) {
                continue;
            }

            // --- FILTRO: Meio de Pagamento ---
            if ($request->filled('payment_method') && $request->payment_method !== 'all') {
                $pMethod = $payment ? $payment->payment_type : ($payload['payment_type'] ?? null);
                if (strtolower($pMethod) !== strtolower($request->payment_method)) {
                    continue;
                }
            }

            // --- FILTRO: ID Licença / Pedido ---
            if ($request->filled('license_id')) {
                $orderId = $payment ? $payment->order_id : ($payload['order_id'] ?? null);
                if (stripos($orderId, $request->license_id) === false) {
                    continue;
                }
            }

            // --- FILTRO: Nome da Música ---
            if ($request->filled('music_title')) {
                $tracksTitles = [];
                if ($payment) {
                    $tracksTitles = $payment->licensedTracks->pluck('title')->toArray();
                } elseif (isset($payload['track_details'])) {
                    $tracksTitles = collect($payload['track_details'])->pluck('title')->toArray();
                }
                
                $matched = false;
                foreach ($tracksTitles as $title) {
                    if (stripos($title, $request->music_title) !== false) {
                        $matched = true;
                        break;
                    }
                }
                if (!$matched) {
                    continue;
                }
            }

            // --- FILTRO: Categoria do Lançamento ---
            if ($request->filled('category') && $request->category !== 'all') {
                if ($request->category === 'referral_bonus') {
                    if ($txn->ledger_account !== 'REFERRAL_BONUS_PAYABLE') {
                        continue;
                    }
                } else {
                    $category = $payment ? $payment->payment_category : ($payload['payment_category'] ?? null);
                    if ($category !== $request->category) {
                        continue;
                    }
                }
            }

            // --- Cálculo de Valores ---
            $netAmount   = (float) $txn->amount;
            $grossAmount = $payment ? (float) $payment->amount : $netAmount / 0.8;
            $gatewayFee  = $payment ? (float) ($payment->gateway_fee_amount ?? 0) : 0;
            $baseForSplit = $payment ? (float) ($payment->net_amount ?? $payment->amount) : $grossAmount;
            $platformFee = $baseForSplit - $netAmount;

            $paidAt      = $payment ? ($payment->paid_at ?? $payment->created_at) : $txn->created_at;
            $txnRetention = $txn->metadata['withdrawal_retention_days'] ?? $retentionDays;
            $releaseDate = $paidAt->copy()->addDays(7 + $txnRetention);

            // --- Determinação do Status Financeiro ---
            $status = 'EM_PROCESSAMENTO';
            if ($txn->transaction_type === 'refund_reversal') {
                $status = 'ESTORNADO';
            } elseif ($txn->transaction_type === 'invoice_charge_refund') {
                $status = 'ESTORNADO';
            } elseif ($payment && in_array(strtolower($payment->status), ['cancelled', 'cancelado'])) {
                $status = 'CANCELADO';
            } elseif ($payment && in_array(strtolower($payment->status), ['refunded', 'reembolsado'])) {
                $status = 'REEMBOLSADO';
            } else {
                if ($txn->debit_credit_type === 'debit') {
                    if ($txn->transaction_type === 'credit_purchase_with_balance') {
                        $status = 'PAGO';
                    } elseif ($txn->transaction_type === 'invoice_charge' || str_starts_with($txn->transaction_type, 'invoice_')) {
                        $chargeId = $txn->metadata['charge_id'] ?? null;
                        $charge = $chargeId ? ($userCharges->get($chargeId) ?? \App\Models\Financial\InvoiceCharge::find($chargeId)) : null;
                        if ($charge) {
                            if ($charge->status === 'paid') {
                                $settledVia = $charge->metadata['settled_via'] ?? null;
                                $status = ($settledVia === 'catalog_revenue_compensation') ? 'COMPENSADA' : 'PAGO';
                            } elseif (in_array(strtolower($charge->status), ['canceled', 'cancelled'])) {
                                $status = 'CANCELADO';
                            } elseif (in_array(strtolower($charge->status), ['refunded', 'estornado'])) {
                                $status = 'ESTORNADO';
                            } else {
                                $status = 'A_COMPENSAR';
                            }
                        } else {
                            $status = 'A_COMPENSAR';
                        }
                    } else {
                        $isSettled = ($payload['status'] ?? '') === 'settled';
                        $status = $isSettled ? 'PAGO' : 'SAQUE_SOLICITADO';
                    }
                } else {
                    if ($txn->transaction_type === 'invoice_partner_compensation') {
                        $partnerChargeId = $txn->metadata['partner_charge_id'] ?? null;
                        $partnerCharge = $partnerChargeId ? ($userCharges->get($partnerChargeId) ?? \App\Models\Financial\InvoiceCharge::find($partnerChargeId)) : null;
                        $metaStatus = $txn->metadata['status'] ?? null;
                        if ($metaStatus === 'paid' || ($partnerCharge && $partnerCharge->status === 'paid')) {
                            $status = 'LIBERADO';
                        } elseif ($partnerCharge && in_array(strtolower($partnerCharge->status), ['canceled', 'cancelled'])) {
                            $status = 'CANCELADO';
                        } elseif ($partnerCharge && in_array(strtolower($partnerCharge->status), ['refunded', 'estornado'])) {
                            $status = 'ESTORNADO';
                        } else {
                            $status = 'A_COMPENSAR';
                        }
                    } else {
                        $isReleased = in_array($txn->id, $releasedTxnIds);
                        $isDirectlyAvailable = in_array($txn->ledger_account, [
                            'USER_AVAILABLE',
                            'PLATFORM_REVENUE',
                            'PLATFORM_NET_REVENUE',
                            'CHARITY_PAYABLE',
                            'OPERATIONAL_RESERVE',
                            'TAX_PAYABLE',
                            'REFUND_RESERVE',
                            'CHARGEBACK_RESERVE',
                            'GATEWAY_CLEARING'
                        ]);

                        if ($isReleased || $isDirectlyAvailable || now()->greaterThanOrEqualTo($releaseDate)) {
                            $status = 'LIBERADO';
                        } else {
                            $status = 'EM_PROCESSAMENTO';
                        }
                    }
                }
            }

            // --- FILTRO: Status Financeiro ---
            if ($request->filled('status') && $request->status !== 'all') {
                if (strtolower($request->status) !== strtolower($status)) {
                    continue;
                }
            }

            // Dados adicionais de compradores e tracks
            $buyerName  = $payment ? ($payment->receipt_customer_name ?? $payment->masked_customer_name) : ($payload['customer_name'] ?? '—');
            $buyerEmail = $payment ? $payment->customer_email : ($payload['customer_email'] ?? '—');
            
            $isInvoiceSettlement = false;
            $partnerArtisticName = null;
            $partnerName = null;
            $partnerPhoto = null;
            $partnerChargeId = null;
            $invoiceMusicTitle = null;

            if (
                ($payment && (($payment->response_data['target_context'] ?? '') === 'invoice_settlement' || str_starts_with($payment->reference_id ?? '', 'FATURA-') || str_starts_with($payment->reference_id ?? '', 'INVOICE-')))
                || ($event && $event->event_type === 'invoice_checkout_settlement')
                || ($txn->ledger_account === 'SERVICE_PROVIDER_PAYABLE')
            ) {
                $isInvoiceSettlement = true;
                $chargeIds = $payment?->response_data['charge_ids'] ?? [];
                if (!empty($chargeIds)) {
                    $partnerChargeId = $chargeIds[0];
                    $c = \App\Models\Financial\InvoiceCharge::with(['invoice.musicTrack', 'user'])->find($chargeIds[0]);
                    if ($c) {
                        $invoiceMusicTitle = $c->invoice?->musicTrack?->title;
                        $partnerArtisticName = $c->user?->nome_artistico ?: ($c->user?->name ?: $payment?->customer_name);
                        $partnerName = $c->user?->name ?: $payment?->customer_name;
                        $partnerPhoto = $c->user?->profile_photo_url;
                        $serviceType = $c->invoice?->service_type ?? 'producao_musical';
                        $invoiceId = $c->invoice_id;
                        $invoiceNumber = $c->invoice?->invoice_number;
                    }
                }
                if (!$partnerArtisticName && $payment?->user_id) {
                    $u = \App\Models\User::find($payment->user_id);
                    $partnerArtisticName = $u?->nome_artistico ?: ($u?->name ?: $payment?->customer_name);
                    $partnerName = $u?->name ?: $payment?->customer_name;
                    $partnerPhoto = $u?->profile_photo_url;
                }
                $buyerName = $partnerArtisticName ?: ($payment?->customer_name ?? 'Parceiro');
            }

            if ($txn->transaction_type === 'invoice_partner_compensation') {
                $partnerName = $txn->metadata['partner_artistic_name'] ?: ($txn->metadata['partner_name'] ?: 'Parceiro');
                $buyerName = $partnerName;
                $buyerEmail = $txn->metadata['partner_email'] ?? '—';
            }

            $tracksList = [];
            if ($payment) {
                $tracksList = $payment->licensedTracks->pluck('title')->toArray();
            } elseif (isset($payload['track_details'])) {
                $tracksList = collect($payload['track_details'])->pluck('title')->toArray();
            }
            $musicTitle = count($tracksList) > 0 ? implode(', ', $tracksList) : 'Música do Compositor';
            if (!empty($txn->metadata['music_title'])) {
                $musicTitle = $txn->metadata['music_title'];
            }
            if ($isInvoiceSettlement && !empty($invoiceMusicTitle)) {
                $musicTitle = $invoiceMusicTitle;
            }
            $orderId    = $payment ? $payment->order_id : ($payload['order_id'] ?? ($txn->metadata['invoice_number'] ?? '—'));
            $refId      = $payment ? $payment->reference_id : ($payload['reference_id'] ?? '');
            $isAudition = str_starts_with($refId, 'AUDITION');

            
            $pType       = strtolower($payment ? $payment->payment_type : ($payload['payment_type'] ?? '—'));
            if ($pType === 'pix') {
                $methodLabel = 'PIX';
            } elseif ($pType === 'credit_card') {
                $methodLabel = 'Cartão de Crédito';
            } elseif ($pType === 'credits') {
                $methodLabel = 'Créditos';
            } elseif ($pType === 'free') {
                $methodLabel = 'Saldo Cortesia';
            } elseif ($txn->transaction_type === 'invoice_charge') {
                $methodLabel = 'Saldo em Conta';
            } else {
                $methodLabel = '—';
            }

            $isInvoiceCharge = ($txn->debit_credit_type === 'debit' && ($txn->transaction_type === 'invoice_charge' || str_starts_with($txn->transaction_type, 'invoice_')));
            $chargeId = $txn->metadata['charge_id'] ?? null;
            $charge = $chargeId ? ($userCharges->get($chargeId) ?? \App\Models\Financial\InvoiceCharge::find($chargeId)) : null;
            $invoiceId = $txn->metadata['invoice_id'] ?? ($charge?->invoice_id);
            $invoice = $charge?->invoice ?? ($invoiceId ? $invoicesById->get($invoiceId) : null);
            $creator = $invoice?->creator;
            if (!$creator && !empty($invoice?->created_by)) {
                $creator = \App\Models\User::find($invoice->created_by);
            } elseif (!$creator && !empty($txn->metadata['creator_id'])) {
                $creator = \App\Models\User::find($txn->metadata['creator_id']);
            }

            $invoiceCreatorArtisticName = $creator?->nome_artistico ?: ($creator?->display_name ?: ($txn->metadata['creator_artistic_name'] ?? null));
            $invoiceCreatorName = $invoiceCreatorArtisticName ?: ($creator?->name ?: ($txn->metadata['creator_name'] ?? 'Beneficiário'));
            $invoiceCreatorPhoto = $creator?->profile_photo_url ?? ($creator?->avatar ?? ($txn->metadata['creator_photo'] ?? null));
            $invoiceNumber = $txn->metadata['invoice_number'] ?? ($invoice?->invoice_number);
            $serviceType = $txn->metadata['service_type'] ?? ($invoice?->service_type);
            $serviceTypeLabel = match ($serviceType) {
                'producao_musical' => 'Produção Musical',
                'producao_guia' => 'Produção de Guia Musical',
                'producao_completa' => 'Produção Musical Completa',
                'arranjo' => 'Arranjo Musical',
                'mixagem_masterizacao' => 'Mixagem e Masterização',
                'edicao' => 'Edição',
                'outros' => 'Outros Serviços',
                default => ($serviceType ? ucfirst(str_replace('_', ' ', $serviceType)) : 'Produção Musical'),
            };

            $bankName = null;
            $bankAccount = null;
            if ($txn->debit_credit_type === 'debit') {
                if ($txn->transaction_type === 'credit_purchase_with_balance') {
                    $bankName = 'Recarga via Saldo';
                    $bankAccount = ($payload['credits'] ?? 'N/A') . ' Créditos adicionados';
                } elseif ($txn->transaction_type === 'refund_reversal') {
                    $bankName = 'Estorno de Venda';
                    $bankAccount = 'Reversão de Licenciamento';
                } elseif ($isInvoiceCharge) {
                    $bankName = $invoiceNumber ? ('Fatura #' . $invoiceNumber) : 'Cobrança';
                    $bankAccount = $txn->metadata['description'] ?? 'Cobrança de Fatura';
                } else {
                    $bankName = $payload['bank_name'] ?? 'Transferência';
                    $bankAccount = $payload['bank_account'] ?? 'Conta Cadastrada';
                }
            }

            $baseDesc = '';
            if ($txn->transaction_type === 'credit_purchase_with_balance') {
                $baseDesc = 'Compra de Créditos';
            } elseif ($txn->transaction_type === 'refund_reversal') {
                $baseDesc = 'Estorno de Licenciamento';
            } elseif ($txn->transaction_type === 'invoice_charge') {
                $baseDesc = $txn->metadata['description'] ?? 'Cobrança de Fatura';
            } elseif ($txn->transaction_type === 'invoice_charge_refund') {
                $baseDesc = 'Estorno de Fatura';
            } elseif ($txn->transaction_type === 'invoice_partner_compensation') {
                $partnerName = !empty($txn->metadata['partner_artistic_name']) 
                    ? $txn->metadata['partner_artistic_name'] 
                    : (!empty($txn->metadata['partner_name']) ? $txn->metadata['partner_name'] : 'Parceiro');
                $baseDesc = "Produção Musical — Parte de {$partnerName}";
            } else {
                if ($txn->debit_credit_type === 'credit') {
                    if ($txn->ledger_account === 'PROMOTER_COMMISSION_PAYABLE') {
                        $baseDesc = 'Comissão de Venda';
                    } elseif ($txn->ledger_account === 'REFERRAL_BONUS_PAYABLE') {
                        $baseDesc = 'Bônus de Indicação';
                    } elseif ($txn->ledger_account === 'SERVICE_PROVIDER_PAYABLE' || $isInvoiceSettlement) {
                        $nameForDesc = $partnerArtisticName ?: ($buyerName ?: 'Parceiro');
                        $baseDesc = "Produção Musical — Parte de {$nameForDesc}";
                    } else {
                        $baseDesc = 'Direitos Autorais';
                    }
                } else {
                    $baseDesc = $status === 'PAGO' ? 'Saque Concluído' : 'Saque Solicitado';
                }
            }

            // Define chave de agrupamento: por evento financeiro (venda única) + conta ledger para não agrupar bônus com direitos
            // Lançamentos de compensação de parceiro ('invoice_partner_compensation') e quitações de fatura são mantidos individuais
            // para permitir exibição separada e rastreabilidade independente de cada parceiro.
            $groupKey = ($eventId && $txn->transaction_type !== 'invoice_partner_compensation' && !$isInvoiceSettlement) 
                ? 'event_'.$eventId.'_'.$txn->ledger_account 
                : 'txn_'.$txn->id;

            if (!isset($groupedEntries[$groupKey])) {
                $groupedEntries[$groupKey] = [
                    'id'                 => $txn->id,
                    'uuid'               => $txn->transaction_uuid,
                    'hora'               => $txn->created_at->format('H:i'),
                    'created_at'         => $txn->created_at->toIso8601String(),
                    'descriptions'       => [],
                    'music_title'        => $musicTitle,
                    'license_code'       => $orderId,
                    'status'             => $status,
                    'release_date'       => in_array($status, ['LIBERADO', 'COMPENSADA', 'PAGO']) ? 'Disponível para saque' : ($status === 'A_COMPENSAR' ? 'A compensar' : $releaseDate->format('d/m/Y')),
                    'release_date_iso'   => in_array($status, ['LIBERADO', 'COMPENSADA', 'PAGO', 'A_COMPENSAR']) ? null : $releaseDate->toIso8601String(),
                    'release_days_left'  => in_array($status, ['LIBERADO', 'COMPENSADA', 'PAGO', 'A_COMPENSAR']) ? 0 : ($releaseDate->diffInDays(now(), false) < 0 ? abs($releaseDate->diffInDays(now(), false)) : 0),
                    'amount'             => 0,
                    'buyer_name'         => $buyerName,
                    'buyer_email'        => $buyerEmail,
                    'payment_method'     => $methodLabel,
                    'gross_amount'       => $grossAmount,
                    'gateway_fee'        => $gatewayFee ?? 0,
                    'platform_fee'       => $platformFee,
                    'net_amount'         => 0,
                    'transaction_id'     => $txn->transaction_uuid,
                    'is_audition'        => $isAudition,
                    'license_id'         => $payment ? $payment->id : '—',
                    'type'               => $txn->debit_credit_type,
                    'bank_name'          => $bankName,
                    'bank_account'       => $bankAccount,
                    'balance_after'      => max(0, (float) $txn->balance_after),
                    'contract_file'      => $payment && $payment->contratos->first() ? $payment->contratos->first()->arquivo : null,
                    'acesso_token'       => $payment && $payment->contratos->first() ? $payment->contratos->first()->acesso_token : null,
                    'verification_url'   => $payment && $payment->verification_token ? '/validar-licenciamento/' . $payment->verification_token : null,
                    'partner_name'       => $partnerName ?? ($txn->metadata['partner_name'] ?? null),
                    'partner_artistic_name' => $partnerArtisticName ?? ($txn->metadata['partner_artistic_name'] ?? null),
                    'partner_photo'      => $partnerPhoto ?? ($txn->metadata['partner_photo'] ?? null),
                    'partner_charge_id'  => $partnerChargeId ?? ($txn->metadata['partner_charge_id'] ?? null),
                    'is_partner_compensation' => ($txn->transaction_type === 'invoice_partner_compensation' || $isInvoiceSettlement),
                    'is_invoice_charge'       => $isInvoiceCharge,
                    'is_invoice_settlement'   => $isInvoiceSettlement,
                    'is_compensated'          => ($status === 'COMPENSADA'),
                    'charge_settled_via'      => $charge?->metadata['settled_via'] ?? null,
                    'charge_settled_at'       => $charge?->metadata['settled_at'] ?? null,
                    'charge_status'           => $charge?->status ?? null,
                    'invoice_number'          => $invoiceNumber,
                    'invoice_id'              => $invoiceId,
                    'charge_id'               => $chargeId,
                    'service_type'            => $serviceType,
                    'service_type_label'      => $serviceTypeLabel,
                    'creator_id'              => $creator?->id,
                    'creator_name'            => $invoiceCreatorName,
                    'creator_artistic_name'   => $invoiceCreatorArtisticName,
                    'creator_photo'           => $invoiceCreatorPhoto,
                    'is_withdrawal'           => ($txn->debit_credit_type === 'debit' && !$isInvoiceCharge && $txn->transaction_type !== 'credit_purchase_with_balance' && $txn->transaction_type !== 'refund_reversal' && $txn->transaction_type !== 'invoice_charge_refund'),
                    'is_credit_purchase'      => ($txn->transaction_type === 'credit_purchase_with_balance'),
                ];
            }

            $groupedEntries[$groupKey]['amount'] += $netAmount;
            $groupedEntries[$groupKey]['net_amount'] += $netAmount;
            $groupedEntries[$groupKey]['descriptions'][] = $baseDesc;
        }

        // Processa as descrições finais agrupadas
        foreach ($groupedEntries as $group) {
            $descList = array_unique($group['descriptions']);
            $finalDesc = 'Licenciamento Musical';
            if (!empty($group['is_partner_compensation'])) {
                $finalDesc = reset($descList) ?: 'Produção Musical';
            } elseif (!empty($group['is_invoice_charge'])) {
                $finalDesc = reset($descList) ?: 'Cobrança de Fatura';
            } elseif (!empty($group['is_invoice_settlement'])) {
                $finalDesc = reset($descList) ?: 'Produção Musical';
            } elseif (in_array('Estorno de Licenciamento', $descList)) {
                $finalDesc = 'Estorno de Licenciamento';
            } elseif (in_array('Estorno de Fatura', $descList)) {
                $finalDesc = 'Estorno de Fatura';
            } elseif (in_array('Compra de Créditos', $descList)) {
                $finalDesc = 'Compra de Créditos';
            } elseif (collect($descList)->contains(fn($d) => str_contains($d, 'Fatura') || str_contains($d, 'Cobrança') || str_contains($d, 'Produção') || str_contains($d, 'Guia'))) {
                $finalDesc = collect($descList)->first(fn($d) => str_contains($d, 'Fatura') || str_contains($d, 'Cobrança') || str_contains($d, 'Produção') || str_contains($d, 'Guia'));
            } elseif (count($descList) > 0 && !in_array('Saque Concluído', $descList) && !in_array('Saque Solicitado', $descList)) {
                if (!empty($group['is_audition']) && in_array('Comissão de Venda', $descList)) {
                    $finalDesc = 'Licenciamento para Audição (Comissão)';
                } else {
                    $finalDesc = 'Licenciamento Musical (' . implode(' + ', $descList) . ')';
                }
            } elseif (in_array('Saque Concluído', $descList)) {
                $finalDesc = 'Saque Concluído';
            } elseif (in_array('Saque Solicitado', $descList)) {
                $finalDesc = 'Saque Solicitado';
            } elseif (in_array('Compra de Créditos', $descList)) {
                $finalDesc = 'Compra de Créditos';
            }

            $group['description'] = $finalDesc;
            unset($group['descriptions']);

            // Calcula divisão de percentual com a Editora e verifica se foi quitado pela Editora
            // Somente transações com status LIBERADO podem ter repasse quitado junto à editora.
            $groupPaymentId = is_numeric($group['license_id'] ?? null) ? (int) $group['license_id'] : null;
            $groupPayment = $groupPaymentId ? $payments->get($groupPaymentId) : null;
            $pubInfo = null;
            $validSettlement = null;

            if ($groupPayment && $group['type'] === 'credit' && empty($group['is_partner_compensation']) && empty($group['is_invoice_settlement']) && empty($group['is_credit_purchase'])) {
                $matchedTrackId = null;
                foreach ($groupPayment->licensedTracks as $lt) {
                    if (isset($composerTrackPublisherMap[$lt->id])) {
                        $pubInfo = $composerTrackPublisherMap[$lt->id];
                        $matchedTrackId = (int) $lt->id;
                        break;
                    }
                }
                if (!$pubInfo && $defaultFullCatalogPub) {
                    $pubInfo = $defaultFullCatalogPub;
                    $matchedTrackId = (int) ($groupPayment->licensedTracks->first()?->id ?? 0);
                }

                $paymentSettlements = $groupPaymentId ? ($publisherSettlementsByPayment->get($groupPaymentId) ?? collect()) : collect();
                $validSettlement = $paymentSettlements->first(function ($s) use ($groupPayment, $matchedTrackId, $pubInfo) {
                    if ($groupPayment->created_at && $s->settled_at && $s->settled_at->lt($groupPayment->created_at)) {
                        return false;
                    }
                    if ($pubInfo && $s->publisher_id && (int) $s->publisher_id !== (int) $pubInfo['id']) {
                        return false;
                    }
                    if ($matchedTrackId && $s->music_track_id && (int) $s->music_track_id !== $matchedTrackId) {
                        return false;
                    }
                    return true;
                });
            }

            $canBeSettled = ($group['status'] ?? '') === 'LIBERADO';
            $effectiveSettlement = $canBeSettled ? $validSettlement : null;

            if ($pubInfo || $effectiveSettlement) {
                $pubShare = $effectiveSettlement ? (float) $effectiveSettlement->publisher_share : (float) ($pubInfo['share'] ?? 0);
                $compShare = round(100 - $pubShare, 2);
                $baseReceived = (float) ($group['net_amount'] ?? 0);
                $pubAmount = round($baseReceived * ($pubShare / 100), 2);
                $compFinalAmount = round($baseReceived - $pubAmount, 2);

                $group['has_publisher_split'] = true;
                $group['publisher_name'] = $pubInfo['name'] ?? ($effectiveSettlement?->publisher?->name ?? 'Editora Vinculada');
                $group['publisher_share'] = $pubShare;
                $group['composer_share'] = $compShare;
                $group['publisher_amount'] = $pubAmount;
                $group['composer_amount_after_publisher'] = $compFinalAmount;
                $group['is_publisher_settled'] = (bool) $effectiveSettlement;
                $group['publisher_settled_at'] = $effectiveSettlement?->settled_at?->format('d/m/Y H:i');
            } else {
                $group['has_publisher_split'] = false;
                $group['is_publisher_settled'] = false;
            }

            $entries->push($group);
        }

        return $entries;
    }

    /**
     * Renderiza a página dedicada ao gerenciamento de saques do compositor.
     */
    public function saques(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return redirect()->route('login');
        }

        // Bloqueio de segurança se score do KYC for inferior a 70 pontos
        if ($user->kyc_score < 70) {
            return redirect()->route('dashboard.kyc.index')
                ->with('error', 'Sua verificação de identidade (KYC) ainda não está completa. Para liberar repasses/saques, finalize seu KYC.');
        }

        $wallet = Wallet::firstOrCreate(
            ['user_id' => $user->id],
            [
                'available_balance' => '0.00000000',
                'pending_balance' => '0.00000000',
                'blocked_balance' => '0.00000000',
                'accounting_balance' => '0.00000000',
                'optimistic_version' => 0,
                'balance_version' => 0,
            ]
        );

        $totalRecebido = WalletTransaction::where('wallet_id', $wallet->id)
            ->where('debit_credit_type', 'credit')
            ->where('ledger_account', 'AUTHOR_PAYABLE')
            ->sum('amount');

        $stats = [
            'saldo_disponivel'   => max(0, (float) $wallet->available_balance),
            'saques_solicitados' => (float) $wallet->blocked_balance,
            'total_recebido'     => (float) $totalRecebido,
        ];

        // Busca o histórico de saques realizados pelo compositor (débitos da carteira)
        $withdrawals = WalletTransaction::where('wallet_id', $wallet->id)
            ->with(['journalEntry.financialEvent'])
            ->where('debit_credit_type', 'debit')
            ->where('transaction_type', 'withdrawal_requested')
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get()
            ->map(function($txn) use ($user) {
                $event = $txn->journalEntry?->financialEvent;
                $payload = $event ? $event->payload : [];
                $isSettled = ($payload['status'] ?? '') === 'settled';
                
                $status = $isSettled ? 'PAGO' : 'SAQUE_SOLICITADO';
                
                $bankName = $payload['bank_name'] ?? $user->bank_name ?? 'Transferência';
                $bankAccount = $payload['bank_account'] ?? $user->bank_account ?? $user->pix_key ?? 'Conta Cadastrada';

                return [
                    'id' => $txn->id,
                    'amount' => (float) $txn->amount,
                    'status' => $status,
                    'created_at' => $txn->created_at->format('d/m/Y'),
                    'bank_name' => $bankName,
                    'bank_account' => $bankAccount,
                ];
            });

        $minWithdrawal = (float) \App\Models\Setting::getValue('kyc_min_withdrawal', 50.00, 'financial');
        $analysisTimeMinutes = (int) \App\Models\Setting::getValue('withdrawal_analysis_time_minutes', 4320, 'financial');

        return Inertia::render('DashboardV2/Saque/Index', [
            'user' => $user,
            'stats' => $stats,
            'withdrawals' => $withdrawals,
            'minWithdrawal' => $minWithdrawal,
            'analysisTimeMinutes' => $analysisTimeMinutes,
        ]);
    }

    /**
     * Processa a solicitação de saque de royalties.
     */
    public function solicitarSaque(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado'], 401);
        }

        if ($user->kyc_score < 70) {
            return response()->json(['success' => false, 'message' => 'Score KYC insuficiente para realizar saques.'], 403);
        }

        $minWithdrawal = (float) \App\Models\Setting::getValue('kyc_min_withdrawal', 50.00, 'financial');

        $request->validate([
            'amount' => 'required|numeric|min:' . $minWithdrawal,
            'bank_name' => 'nullable|string',
            'bank_account' => 'nullable|string',
        ]);

        $amount = (float) $request->amount;

        $wallet = Wallet::where('user_id', $user->id)->first();
        if (!$wallet || (float) $wallet->available_balance < $amount) {
            return response()->json(['success' => false, 'message' => 'Saldo insuficiente para realizar este saque.'], 422);
        }

        return \Illuminate\Support\Facades\DB::transaction(function () use ($wallet, $user, $amount, $request) {
            // Lock de segurança para atualizar o saldo
            $wallet = Wallet::where('id', $wallet->id)->lockForUpdate()->first();

            if ((float) $wallet->available_balance < $amount) {
                return response()->json(['success' => false, 'message' => 'Saldo insuficiente para realizar este saque.'], 422);
            }

            // Cria o evento financeiro correspondente
            $event = \App\Models\Financial\FinancialEvent::create([
                'event_type' => 'withdrawal_request',
                'idempotency_key' => 'withdrawal_req_' . (string) \Illuminate\Support\Str::uuid(),
                'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'System',
                'payload' => [
                    'amount' => $amount,
                    'bank_name' => $request->bank_name ?? $user->bank_name ?? 'Transferência',
                    'bank_account' => $request->bank_account ?? $user->bank_account ?? $user->pix_key ?? 'Conta Cadastrada',
                ],
            ]);

            // Cria a entrada de Journal
            $nextSequence = (\App\Models\Financial\LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
            $journal = \App\Models\Financial\LedgerJournalEntry::create([
                'journal_uuid' => (string) \Illuminate\Support\Str::uuid(),
                'financial_event_id' => $event->id,
                'journal_sequence' => $nextSequence,
                'source_event_type' => 'withdrawal_request',
                'journal_type' => 'withdrawal',
                'status' => 'committed',
                'description' => 'Solicitação de saque de royalties realizada pelo compositor ' . $user->name,
                'total_debit' => $amount,
                'total_credit' => $amount,
                'settled_at' => now(),
            ]);

            // Atualiza os saldos da carteira
            $wallet->available_balance = (string) ((float) $wallet->available_balance - $amount);
            $wallet->blocked_balance = (string) ((float) $wallet->blocked_balance + $amount);
            $wallet->save();

            // Calcula o hash de integridade e sequência da WalletTransaction
            $latestTx = WalletTransaction::where('wallet_id', $wallet->id)
                ->lockForUpdate()
                ->latest('ledger_sequence')
                ->first();
                
            $nextTxSequence = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
            $previousHash = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);
            $amountString = number_format($amount, 8, '.', '');

            $ledgerHash = hash('sha256', implode(':', [
                $wallet->id,
                $nextTxSequence,
                $amountString,
                $previousHash
            ]));

            // Cria a transação de débito no ledger
            WalletTransaction::create([
                'transaction_uuid' => (string) \Illuminate\Support\Str::uuid(),
                'wallet_id' => $wallet->id,
                'ledger_journal_entry_id' => $journal->id,
                'created_by_event_id' => $event->id,
                'ledger_sequence' => $nextTxSequence,
                'ledger_account' => 'AUTHOR_PAYABLE',
                'transaction_type' => 'withdrawal_requested',
                'debit_credit_type' => 'debit',
                'amount' => $amountString,
                'balance_after' => $wallet->available_balance,
                'ledger_hash' => $ledgerHash,
                'previous_ledger_hash' => $previousHash,
            ]);

            $bankName = $request->bank_name ?? $user->bank_name ?? 'Transferência';
            $bankAccount = $request->bank_account ?? $user->bank_account ?? $user->pix_key ?? 'Conta Cadastrada';
            $amountFormatted = 'R$ ' . number_format($amount, 2, ',', '.');
            $userDisplayName = $user->nome_artistico ?: $user->name;
            $now = now();
            $requestedAt = $now->format('d/m/Y H:i:s');

            // =========================================================================
            // 👤 1. CANAIS DO SOLICITANTE (Usuário / Compositor) - 3 Notificações
            // =========================================================================
            try {
                // 1.1 Sino Interno / Caixa de Entrada da Plataforma
                \App\Models\PlatformNotification::create([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'type' => 'withdrawal_requested',
                    'category' => 'Financeiro',
                    'priority' => 'high',
                    'title' => "Solicitação de Saque em Análise: {$amountFormatted}",
                    'message' => "Recebemos sua solicitação de saque de {$amountFormatted} para a conta/PIX {$bankAccount} ({$bankName}). O valor já está reservado e em análise pela equipe financeira.",
                    'short_message' => "Saque de {$amountFormatted} em análise",
                    'sender_id' => null,
                    'receiver_id' => $user->id,
                    'role_slug' => null, // Visível em qualquer perfil ativo
                    'action_url' => '/dashboard/extrato',
                    'action_data' => [
                        'amount' => $amount,
                        'bank_name' => $bankName,
                        'bank_account' => $bankAccount,
                    ],
                    'status' => 'unread',
                    'is_read' => false,
                    'is_archived' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                // 1.2 E-mail de Confirmação ao Solicitante
                $user->notify(new \App\Notifications\WithdrawalRequestedNotification(
                    amount: $amount,
                    bankName: $bankName,
                    bankAccount: $bankAccount
                ));

                // 1.3 Web Push Nativo no Navegador ao Solicitante (se ativo)
                if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('wallet_verified')) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: "⏳ Saque em Análise: {$amountFormatted}",
                        body: "Recebemos sua solicitação de saque via {$bankName}. Fique atento às atualizações!",
                        url: '/escritorio-virtual/notificacoes',
                        type: 'wallet_verified',
                        category: 'Financeiro',
                        priority: 'high'
                    ));
                }
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::warning("Falha ao enviar notificações de saque ao solicitante #{$user->id}: " . $e->getMessage());
            }

            // =========================================================================
            // 🛡️ 2. CANAIS DA ADMINISTRAÇÃO (Admins & Super-Admins) - 3 Notificações
            // =========================================================================
            try {
                $admins = \App\Models\User::whereHas('roles', function ($q) {
                    $q->whereIn('slug', ['admin', 'super-admin']);
                })->get();

                foreach ($admins as $admin) {
                    // 2.1 Sino Interno / Caixa de Entrada da Plataforma
                    \App\Models\PlatformNotification::create([
                        'uuid' => (string) \Illuminate\Support\Str::uuid(),
                        'type' => 'withdrawal_requested',
                        'category' => 'Financeiro',
                        'priority' => 'high',
                        'title' => "Nova Solicitação de Saque: {$amountFormatted}",
                        'message' => "O usuário {$userDisplayName} solicitou um saque de {$amountFormatted} via {$bankName}. Acesse a gestão de saques para analisar.",
                        'short_message' => "Saque de {$amountFormatted} por {$userDisplayName}",
                        'sender_id' => $user->id,
                        'receiver_id' => $admin->id,
                        'role_slug' => 'admin',
                        'action_url' => '/admin/financeiro/saques',
                        'action_data' => [
                            'user_id' => $user->id,
                            'amount' => $amount,
                            'bank_name' => $bankName,
                            'bank_account' => $bankAccount,
                        ],
                        'status' => 'unread',
                        'is_read' => false,
                        'is_archived' => false,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);

                    // 2.2 E-mail Administrativo Oficial
                    $admin->notify(new \App\Notifications\AdminWithdrawalRequestedNotification(
                        requester: $user,
                        amount: $amount,
                        bankName: $bankName,
                        bankAccount: $bankAccount,
                        requestedAt: $requestedAt
                    ));

                    // 2.3 Web Push Nativo no Navegador para Administradores (se ativo)
                    if ($admin->pushSubscriptions()->active()->exists() && $admin->wantsNotification('wallet_verified')) {
                        $admin->notify(new \App\Notifications\WebPushNotification(
                            title: "💸 Nova Solicitação de Saque: {$amountFormatted}",
                            body: "{$userDisplayName} solicitou um saque de {$amountFormatted} via {$bankName}.",
                            url: '/admin/financeiro/saques',
                            type: 'wallet_verified',
                            category: 'Financeiro',
                            priority: 'high'
                        ));
                    }
                }
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::warning("Falha ao enviar notificações administrativas de saque: " . $e->getMessage());
            }



            return response()->json([
                'success' => true,
                'message' => 'Saque solicitado com sucesso!',
                'available_balance' => (float) $wallet->available_balance,
                'blocked_balance' => (float) $wallet->blocked_balance,
            ]);
        });
    }

    /**
     * Monta o histórico de movimentações e licenças adquiridas pelo usuário como comprador.
     */
    private function buildBuyerAcquisitions(\App\Models\User $user, Request $request): \Illuminate\Support\Collection
    {
        $query = \App\Models\Payment::where('user_id', $user->id)
            ->with(['contratos', 'licensedTracks']);

        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('created_at', [$request->start_date . ' 00:00:00', $request->end_date . ' 23:59:59']);
        }
        if ($request->filled('payment_method') && $request->payment_method !== 'all') {
            $query->where('payment_type', $request->payment_method);
        }
        if ($request->filled('category') && $request->category !== 'all') {
            if ($request->category === 'audicao' || $request->category === 'audition') {
                $query->whereIn('status', ['PAID', 'paid'])
                      ->where('reference_id', 'like', 'AUDITION-%');
            } elseif ($request->category === 'compra') {
                $query->whereIn('status', ['PAID', 'paid'])
                      ->where('reference_id', 'not like', 'EXTENSAO-%')
                      ->where('reference_id', 'not like', 'EXCLUSIVIDADE-%')
                      ->where('reference_id', 'not like', 'AUDITION-%');
            } elseif ($request->category === 'renovacao') {
                $query->whereIn('status', ['PAID', 'paid'])
                      ->where('reference_id', 'like', 'EXTENSAO-%');
            } elseif ($request->category === 'upgrade') {
                $query->whereIn('status', ['PAID', 'paid'])
                      ->where('reference_id', 'like', 'EXCLUSIVIDADE-%');
            } elseif ($request->category === 'reembolso' || $request->category === 'estorno') {
                $query->whereIn('status', ['REEMBOLSADO', 'reimbursed']);
            } elseif ($request->category === 'cancelamento') {
                $query->whereIn('status', ['CANCELADO', 'cancelled']);
            }
        }
        if ($request->filled('user_id') && $request->user_id !== 'all') {
            $compUser = \App\Models\User::find($request->user_id);
            if ($compUser) {
                $query->whereHas('contratos', function($q) use ($compUser) {
                    $q->where('cedente_email_hash', hash('sha256', strtolower(trim($compUser->email))));
                });
            }
        }

        $rawPayments = $query->orderBy('created_at', 'desc')->get();
        $buyerEntries = collect();

        foreach ($rawPayments as $p) {
            $firstContract = $p->contratos->first();
            $refId = (string)($p->reference_id ?? '');
            $isAudition = str_starts_with($refId, 'AUDITION-') || $p->payment_category === 'audition';
            $isLuckyUnlock = str_starts_with($refId, 'RLI-') || $p->payment_category === 'lucky_unlock';

            // Agrupar títulos das músicas e compositores
            $tracks = $p->licensedTracks ? $p->licensedTracks->unique('id') : collect();
            if ($isAudition && $tracks->isEmpty()) {
                $auditionId = str_replace('AUDITION-', '', $refId);
                $audition = \App\Models\Audition::with('items.music.composersPivot')->find($auditionId);
                if ($audition) {
                    $musicTitle = $audition->items->map(fn($it) => $it->music?->title)->filter()->implode(', ') ?: 'Pasta de Audição';
                    $composerName = $audition->items->flatMap(fn($it) => $it->music?->composersPivot ?? collect())->map(fn($u) => $u->nome_artistico ?: $u->name)->unique()->filter()->implode(', ') ?: '—';
                    $composers = $audition->items->flatMap(fn($it) => $it->music?->composersPivot ?? collect())->map(fn($u) => $u->nome_artistico ?: $u->name)->unique()->filter()->values()->toArray();
                } else {
                    $musicTitle = 'Audição de Hits';
                    $composerName = '—';
                    $composers = [];
                }
            } else {
                $trackTitles = $tracks->pluck('title')->filter()->implode(', ');
                $musicTitle = (!empty($trackTitles) ? $trackTitles : null)
                    ?? ($firstContract ? $firstContract->titulo : null) 
                    ?? ($isAudition ? 'Audição de Hits' : 'Licenciamento');
                
                $firstDados = [];
                if ($firstContract) {
                    try {
                        $firstDados = is_array($firstContract->dados_adicionais) ? $firstContract->dados_adicionais : [];
                    } catch (\Throwable $e) {
                        $firstDados = [];
                    }
                }

                $composerName = $p->contratos->pluck('cedente_nome')->filter()->unique()->implode(', ');
                if (empty($composerName)) {
                    $composerName = $firstDados['cedente']['artistico'] ?? $firstDados['cedente']['nome'] ?? ($firstContract ? $firstContract->cedente_nome : null) ?? '—';
                }

                $composers = $p->contratos->map(function($c) {
                    try {
                        $d = is_array($c->dados_adicionais) ? $c->dados_adicionais : [];
                        return $d['cedente']['artistico'] ?? $d['cedente']['nome'] ?? $c->cedente_nome;
                    } catch (\Throwable $e) {
                        return $c->cedente_nome;
                    }
                })->unique()->filter()->values()->toArray();
            }

            if ($isAudition) {
                $type = 'Compra de Audição';
                if ($p->status === 'REEMBOLSADO' || $p->status === 'reimbursed') {
                    $type = 'Reembolso';
                } elseif ($p->status === 'CANCELADO' || $p->status === 'cancelled') {
                    $type = 'Cancelamento';
                }
            } else {
                $type = 'Compra de Licenciamento';
                if ($p->status === 'REEMBOLSADO' || $p->status === 'reimbursed') {
                    $type = 'Reembolso';
                } elseif ($p->status === 'CANCELADO' || $p->status === 'cancelled') {
                    $type = 'Cancelamento';
                } elseif (str_starts_with($refId, 'EXTENSAO-')) {
                    $type = 'Renovação';
                } elseif (str_starts_with($refId, 'EXCLUSIVIDADE-')) {
                    $type = 'Upgrade de Licença';
                }
            }

            $fd = $p->finance_details ?? [];
            $valorBase = $fd['valor_base'] ?? (float)$p->amount;
            $descontoTotal = $fd['desconto_total'] ?? 0;
            $investimentoTotal = $fd['investimento_total'] ?? (float)$p->amount;
            $temParcelas = $fd['tem_parcelas'] ?? false;
            $valorParcela = $fd['valor_parcela'] ?? $investimentoTotal;
            $parcelas = $fd['parcelas'] ?? 1;
            $totalPago = $temParcelas ? ($valorParcela * $parcelas) : $investimentoTotal;
            $juros = $temParcelas ? max(0, $totalPago - $investimentoTotal) : 0;

            $licenseCode = $isAudition
                ? ($p->document_id ?? ('OP-' . $p->id))
                : ($firstContract ? 'LIC-' . ($firstContract->created_at ? $firstContract->created_at->format('Y') : date('Y')) . '-' . str_pad($firstContract->id, 6, '0', STR_PAD_LEFT) : ($p->document_id ?? ('LIC-' . $p->id)));

            $licenseType = $isAudition
                ? 'Audição Completa'
                : ($firstContract ? ($firstContract->tipo_liberacao === 'exclusiva' ? 'Licença Exclusiva' : 'Licença Simples') : 'Licença Simples');

            $vigencia = $isAudition
                ? 'Acesso Liberado'
                : ($firstContract ? ($firstContract->vigencia ? $firstContract->vigencia . ' meses' : '—') : '—');

            $dateExpiration = $isAudition
                ? 'Vitalício'
                : ($firstContract && (int)$firstContract->vigencia > 0 && $firstContract->created_at ? $firstContract->created_at->copy()->addMonths((int)$firstContract->vigencia)->format('d/m/Y') : 'Vitalício');

            $receiptPreviewUrl = $p->order_id ? route('licensing.preview', $p->order_id) : null;
            $receiptDownloadUrl = $p->order_id ? route('licensing.download', $p->order_id) : null;
            
            $termsPreviewUrl = ($isAudition && $p->order_id)
                ? route('audition.terms.preview', $p->order_id)
                : null;
            $termsDownloadUrl = ($isAudition && $p->order_id)
                ? route('audition.terms.download', $p->order_id)
                : null;

            $contractUrl = $isAudition
                ? $termsPreviewUrl
                : "/escritorio-virtual/licenciamentos/{$p->id}#contratos";

            $paidOrCreatedAt = $p->paid_at ?? $p->created_at;
            $datePayment = $paidOrCreatedAt ? $paidOrCreatedAt->format('d/m/Y H:i') : '—';
            $dateAcquisition = $p->created_at ? $p->created_at->format('d/m/Y') : '—';

            $buyerEntries->push((object)[
                'id' => $p->id,
                'created_at' => $p->created_at ? $p->created_at->toIso8601String() : now()->toIso8601String(),
                'type_label' => $type,
                'category' => $isAudition ? 'audition' : ($isLuckyUnlock ? 'lucky_unlock' : 'licensing'),
                'is_audition' => $isAudition,
                'type' => ($p->status === 'REEMBOLSADO' || $p->status === 'reimbursed') ? 'credit' : 'debit', 
                'music_title' => $musicTitle,
                'composer_name' => $composerName,
                'composers' => $composers,
                'payment_method' => $p->payment_type,
                'amount' => (float)$totalPago,
                'status' => $p->status,
                'status_label' => $p->payment_status_label,
                'status_color' => $p->status === 'PAID' || $p->status === 'paid' ? 'success' : (($p->status === 'REEMBOLSADO' || $p->status === 'reimbursed') ? 'danger' : 'warning'),
                
                'license_code' => $licenseCode,
                'license_type' => $licenseType,
                'rights_holder' => $p->receipt_customer_name ?? $p->masked_customer_name ?? '—',
                'vigencia' => $vigencia,
                'date_acquisition' => $dateAcquisition,
                'date_expiration' => $dateExpiration,
                
                'value_bruto' => (float)$valorBase,
                'descounts' => (float)$descontoTotal,
                'taxes' => (float)$juros,
                'value_paid' => (float)$totalPago,
                'transaction_id' => $p->order_id,
                'date_payment' => $datePayment,
                
                'contract_file' => $firstContract ? $firstContract->arquivo : null,
                'acesso_token' => $firstContract ? $firstContract->acesso_token : null,
                'verification_url' => $p->verification_token ? '/validar-licenciamento/' . $p->verification_token : null,
                'receipt_preview_url' => $receiptPreviewUrl,
                'receipt_download_url' => $receiptDownloadUrl,
                'terms_preview_url' => $termsPreviewUrl,
                'terms_download_url' => $termsDownloadUrl,
                'contract_url' => $contractUrl,
            ]);
        }

        return $buyerEntries;
    }
}

