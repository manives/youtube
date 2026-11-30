<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Financial\WalletTransaction;
use App\Models\Financial\FinancialEvent;
use App\Services\Financial\LedgerService;
use App\Services\Financial\WalletRebuilderService;
use App\DTO\Financial\JournalEntryDTO;
use App\DTO\Financial\TransactionDTO;
use App\Enums\Financial\LedgerAccountType;
use App\ValueObjects\Financial\Money;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class PayoutReleaseController extends Controller
{
    /**
     * Lista todos os repasses pendentes de efetivação.
     */
    public function index(Request $request)
    {
        $query = WalletTransaction::whereIn('ledger_account', ['AUTHOR_PAYABLE', 'PROMOTER_COMMISSION_PAYABLE', 'REFERRAL_BONUS_PAYABLE'])
            ->where('debit_credit_type', 'credit')
            ->whereHas('journalEntry', function ($q) {
                $q->where('journal_type', 'hierarchical_split');
            })
            ->whereNotExists(function ($q) {
                $q->select(DB::raw(1))
                    ->from('financial_events')
                    ->whereRaw('financial_events.idempotency_key = CONCAT("release_tx_", wallet_transactions.id)');
            })
            ->whereNotExists(function ($q) {
                $q->select(DB::raw(1))
                    ->from('wallet_transactions as rev')
                    ->whereRaw('rev.reversal_of_transaction_id = wallet_transactions.id');
            });

        // Filtro de busca geral
        if ($request->filled('q')) {
            $search = $request->q;
            $query->where(function ($sub) use ($search) {
                $sub->where('id', $search)
                    ->orWhereHas('wallet.user', function ($u) use ($search) {
                        $u->where('name', 'like', "%{$search}%")
                          ->orWhere('email', 'like', "%{$search}%")
                          ->orWhere('nome_artistico', 'like', "%{$search}%");
                    });
            });
        }

        // Filtro de Datas
        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }

        // Filtro de Categoria
        if ($request->filled('category') && $request->category !== 'all') {
            if ($request->category === 'referral_bonus') {
                $query->where('ledger_account', 'REFERRAL_BONUS_PAYABLE');
            } elseif ($request->category === 'license') {
                $query->where('ledger_account', 'AUTHOR_PAYABLE');
            } elseif ($request->category === 'audition' || $request->category === 'lucky_unlock') {
                // Not supported natively in this view unless we do a complex whereHas on journalEntry, 
                // but let's just ensure we return empty if it doesn't match the valid accounts
                $query->where('ledger_account', 'NONE'); 
            } elseif ($request->category === 'credits') {
                // Credits are not split here.
                $query->where('ledger_account', 'NONE');
            } elseif ($request->category === 'other') {
                $query->whereNotIn('ledger_account', ['AUTHOR_PAYABLE', 'REFERRAL_BONUS_PAYABLE']);
            }
        }

        $transactions = $query->with(['wallet.user', 'journalEntry.financialEvent'])
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        // Enriquecer as transações com dados do licenciamento e músicas
        $transactions->getCollection()->transform(function ($txn) {
            $musicTitles = [];
            $paymentId = null;
            $paymentRef = null;
            $event = $txn->journalEntry?->financialEvent;
            
            if ($event) {
                if (preg_match('/idemp_payment_(\d+)/', $event->idempotency_key, $matches)) {
                    $paymentId = $matches[1];
                    $payment = \App\Models\Payment::with('licensedTracks')->find($paymentId);
                    if ($payment) {
                        $paymentRef = $payment->reference_id;
                        $musicTitles = $payment->licensedTracks->pluck('title')->toArray();
                    }
                }
            }
            
            $txn->music_titles = $musicTitles;
            $txn->payment_id = $paymentId;
            $txn->payment_ref = $paymentRef;
            return $txn;
        });

        return Inertia::render('Admin/Financial/PayoutsRelease', [
            'transactions' => $transactions,
            'filters' => $request->only('q'),
        ]);
    }

    /**
     * Efetiva um repasse contábil movendo de AUTHOR_PAYABLE para USER_AVAILABLE.
     */
    public function release(Request $request, $id)
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $transaction = WalletTransaction::with('wallet.user')->whereIn('ledger_account', ['AUTHOR_PAYABLE', 'PROMOTER_COMMISSION_PAYABLE', 'REFERRAL_BONUS_PAYABLE'])
            ->where('debit_credit_type', 'credit')
            ->findOrFail($id);

        try {
            $this->processRelease($transaction);

            $user = $transaction->wallet->user;
            if ($user) {
                $user->notify(new \App\Notifications\PayoutsReleasedNotification(collect([$transaction]), (float) $transaction->amount));

                \App\Services\NotificationService::notify(
                    $user,
                    'payouts.released',
                    'Saldo Liberado! 🚀',
                    "1 transação foi liberada. Total de R$ " . number_format($transaction->amount, 2, ',', '.') . " disponível em carteira.",
                    'Financeiro',
                    'high',
                    [
                        'buttons' => [
                            ['label' => 'Extrato', 'url' => '/dashboard/extrato', 'primary' => true]
                        ]
                    ]
                );
            }

            return redirect()->back()->with('success', 'Recurso financeiro efetivado com sucesso na carteira!');
        } catch (\Exception $e) {
            Log::error("Erro ao efetivar recurso #{$id}: " . $e->getMessage());
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    public function batchRelease(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'integer|exists:wallet_transactions,id',
            'password' => ['required', 'current_password'],
        ]);

        $transactions = WalletTransaction::with('wallet.user')->whereIn('ledger_account', ['AUTHOR_PAYABLE', 'PROMOTER_COMMISSION_PAYABLE', 'REFERRAL_BONUS_PAYABLE'])
            ->where('debit_credit_type', 'credit')
            ->whereIn('id', $request->ids)
            ->get();

        $successCount = 0;
        $errors = [];
        $successfulTransactions = collect();

        foreach ($transactions as $transaction) {
            try {
                $this->processRelease($transaction);
                $successfulTransactions->push($transaction);
                $successCount++;
            } catch (\Exception $e) {
                Log::error("Erro ao efetivar recurso lote #{$transaction->id}: " . $e->getMessage());
                $errors[] = "Transação #{$transaction->id}: " . $e->getMessage();
            }
        }

        // Notificar os usuários agrupando por usuário
        $groupedByUser = $successfulTransactions->groupBy(function($txn) {
            return $txn->wallet->user_id;
        });

        foreach ($groupedByUser as $userId => $userTxns) {
            $user = $userTxns->first()->wallet->user;
            if ($user) {
                $totalAmount = $userTxns->sum('amount');
                $count = $userTxns->count();
                $user->notify(new \App\Notifications\PayoutsReleasedNotification($userTxns, (float) $totalAmount));

                \App\Services\NotificationService::notify(
                    $user,
                    'payouts.released',
                    'Saldo Liberado! 🚀',
                    "{$count} " . ($count == 1 ? 'transação foi liberada' : 'transações foram liberadas') . ". Total de R$ " . number_format($totalAmount, 2, ',', '.') . " disponível em carteira.",
                    'Financeiro',
                    'high',
                    [
                        'buttons' => [
                            ['label' => 'Extrato', 'url' => '/dashboard/extrato', 'primary' => true]
                        ]
                    ]
                );
            }
        }

        if (count($errors) > 0) {
            return redirect()->back()->with('error', "{$successCount} efetivados. Falhas: " . implode(', ', $errors));
        }

        return redirect()->back()->with('success', "{$successCount} recursos efetivados com sucesso em lote!");
    }

    private function processRelease($transaction)
    {
        $idempotencyKey = 'release_tx_' . $transaction->id;
        $alreadyReleased = FinancialEvent::where('idempotency_key', $idempotencyKey)->exists();
        if ($alreadyReleased) {
            throw new \Exception('Este recurso já foi efetivado anteriormente.');
        }

        // Trava de Conformidade: Bloqueia a efetivação manual se o KYC for menor que 30
        if ($transaction->wallet && $transaction->wallet->user && $transaction->wallet->user->kyc_score < 30) {
            throw new \Exception("Usuário não possui o Score de KYC mínimo (30 pontos) para receber repasses.");
        }

        DB::transaction(function () use ($transaction, $idempotencyKey) {
            // 1. Registrar Evento Financeiro da Liberação
            $event = FinancialEvent::create([
                'event_type' => 'split_release',
                'idempotency_key' => $idempotencyKey,
                'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
                'payload' => [
                    'original_transaction_id' => $transaction->id,
                    'released_amount' => $transaction->amount,
                    'wallet_id' => $transaction->wallet_id,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'System',
            ]);

            // 2. Criar JournalEntryDTO
            $amountString = (string) (new Money($transaction->amount));
            
            $dto = new JournalEntryDTO(
                $event->id,
                'admin',
                'split_release',
                "Efetivacao manual de recurso de licenciamento. Transacao original: #{$transaction->id}",
                [
                    new TransactionDTO(
                        $transaction->wallet_id,
                        LedgerAccountType::from($transaction->ledger_account),
                        'split_release',
                        'debit',
                        $amountString
                    ),
                    new TransactionDTO(
                        $transaction->wallet_id,
                        LedgerAccountType::USER_AVAILABLE,
                        'split_release',
                        'credit',
                        $amountString
                    ),
                ]
            );

            // 3. Gravar no diário contábil (Ledger)
            $ledgerService = app(LedgerService::class);
            $ledgerService->record($dto);

            // 4. Recalcular e reconstruir saldo da Wallet
            $rebuilder = app(WalletRebuilderService::class);
            $rebuilder->rebuild($transaction->wallet_id);

            // 5. Se o usuário possuir faturas condicionadas com débitos a compensar, processa a quitação contábil imediata
            if ($transaction->wallet && $transaction->wallet->user) {
                app(\App\Services\Financial\InvoiceService::class)->settleCompensatedChargesForUser($transaction->wallet->user);
            }
        });
    }
}
