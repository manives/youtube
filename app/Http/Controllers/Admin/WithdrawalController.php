<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\LedgerJournalEntry;
use App\Notifications\WithdrawalSettledNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class WithdrawalController extends Controller
{
    /**
     * Lista todos os saques solicitados pelos compositores.
     */
    public function index(Request $request)
    {
        $query = WalletTransaction::with(['wallet.user', 'journalEntry.financialEvent'])
            ->where('debit_credit_type', 'debit')
            ->where('transaction_type', 'withdrawal_requested')
            ->whereDoesntHave('journalEntry.financialEvent', function ($q) {
                $q->whereIn('payload->status', ['settled', 'rejected']);
            })
            ->whereNull('deleted_at');


        if ($request->filled('q')) {
            $search = $request->q;
            $query->where(function ($sub) use ($search) {
                $sub->where('id', $search)
                    ->orWhereHas('wallet.user', function ($u) use ($search) {
                        $u->where('name', 'like', "%{$search}%")
                          ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        $transactions = $query->orderBy('created_at', 'desc')->paginate(20);

        // Enriquecer com dados do payload (banco, chave pix) e info do compositor
        $transactions->getCollection()->transform(function ($txn) {
            $event   = $txn->journalEntry?->financialEvent;
            $payload = $event ? $event->payload : [];

            $user = $txn->wallet?->user;

            $txn->bank_name     = $payload['bank_name']    ?? $user?->bank_name    ?? 'Transferência';
            $txn->bank_account  = $payload['bank_account'] ?? $user?->bank_account ?? $user?->pix_key ?? 'Conta Cadastrada';
            $txn->kyc_score     = $user?->kyc_score ?? 0;
            $txn->kyc_classification = $user?->kyc_classification ?? 'LOW_CONFIDENCE';
            $txn->photo_url     = $user?->photo_url;
            $txn->proof_url     = isset($payload['proof_path']) ? route('admin.financeiro.saques.comprovante', $txn->id) : null;

            return $txn;
        });

        return Inertia::render('Admin/Financial/WithdrawalsManagement', [
            'transactions' => $transactions,
            'filters'      => $request->only('q'),
        ]);
    }

    /**
     * Faz upload do comprovante de transferência para um saque.
     */
    public function uploadProof(Request $request, $id)
    {
        $request->validate([
            'proof' => 'required|file|mimes:jpg,jpeg,png,pdf|max:10240',
        ]);

        $txn = WalletTransaction::with(['journalEntry.financialEvent'])
            ->where('debit_credit_type', 'debit')
            ->where('transaction_type', 'withdrawal_requested')
            ->findOrFail($id);

        $event = $txn->journalEntry?->financialEvent;

        if (!$event) {
            return response()->json(['success' => false, 'message' => 'Evento financeiro não encontrado.'], 404);
        }

        $payload = $event->payload ?? [];

        // Apaga o comprovante anterior, se existir (em private ou public)
        if (isset($payload['proof_path'])) {
            if (Storage::disk('local')->exists($payload['proof_path'])) {
                Storage::disk('local')->delete($payload['proof_path']);
            }
            if (Storage::disk('public')->exists($payload['proof_path'])) {
                Storage::disk('public')->delete($payload['proof_path']);
            }
        }

        $path = $request->file('proof')->store("saques/comprovantes/{$id}", 'local');

        $payload['proof_path'] = $path;
        $payload['proof_uploaded_at'] = now()->toDateTimeString();
        
        $event->payload = $payload;
        $event->save();

        return response()->json([
            'success'   => true,
            'proof_url' => route('admin.financeiro.saques.comprovante', $id),
        ]);
    }

    /**
     * Visualiza / baixa o comprovante de transferência bancária com autenticação admin restrita.
     */
    public function viewProof(Request $request, $id)
    {
        $user = Auth::user();
        if (!$user || (!$user->hasRole(['super-admin', 'admin', 'operacional']) && !$user->hasPermission('dashboard.access'))) {
            abort(403, 'Acesso não autorizado ao comprovante.');
        }

        $txn = WalletTransaction::with(['journalEntry.financialEvent'])->findOrFail($id);
        $event = $txn->journalEntry?->financialEvent;
        $payload = $event ? $event->payload : [];
        $proofPath = $payload['proof_path'] ?? null;

        if (!$proofPath) {
            abort(404, 'Comprovante não encontrado.');
        }

        $cleanPath = str_replace(['../', '..\\'], '', $proofPath);
        $candidates = [
            storage_path('app/private/' . $cleanPath),
            storage_path('app/public/' . $cleanPath),
            storage_path('app/' . $cleanPath),
        ];

        $resolvedPath = null;
        foreach ($candidates as $cand) {
            if (file_exists($cand) && is_readable($cand)) {
                $resolvedPath = $cand;
                break;
            }
        }

        if (!$resolvedPath) {
            abort(404, 'Arquivo físico do comprovante não encontrado.');
        }

        /** @var \App\Services\Security\EncryptedDocumentService $encService */
        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        return $encService->streamFileResponse($resolvedPath, $request, basename($cleanPath), 'inline');
    }

    /**
     * Dá baixa no saque: marca como liquidado, envia notificação interna + e-mail com comprovante.
     */
    public function darBaixa(Request $request, $id)
    {
        $txn = WalletTransaction::with(['wallet.user', 'journalEntry.financialEvent'])
            ->where('debit_credit_type', 'debit')
            ->where('transaction_type', 'withdrawal_requested')
            ->findOrFail($id);

        $event = $txn->journalEntry?->financialEvent;
        $payload = $event ? $event->payload : [];
        $proofPath = $payload['proof_path'] ?? null;

        if (isset($payload['status']) && in_array($payload['status'], ['settled', 'rejected'])) {
            return response()->json([
                'success' => false,
                'message' => 'Esta solicitação de saque já foi processada anteriormente (' . ($payload['status'] === 'settled' ? 'Efetivada' : 'Recusada') . ').',
            ], 422);
        }

        if (!$proofPath) {

            return response()->json([
                'success' => false,
                'message' => 'Anexe o comprovante de transferência antes de dar baixa.',
            ], 422);
        }

        if ($txn->wallet?->user && $txn->wallet->user->kyc_score < 90) {
            return response()->json([
                'success' => false,
                'message' => 'O compositor não possui o Score KYC mínimo (90 pontos) para a Efetivação de Saque.',
            ], 422);
        }

        return DB::transaction(function () use ($txn, $event, $payload, $proofPath) {
            $wallet = Wallet::where('id', $txn->wallet_id)->lockForUpdate()->first();
            $user   = $txn->wallet?->user;

            $bankName    = $payload['bank_name']    ?? $user?->bank_name    ?? 'Transferência';
            $bankAccount = $payload['bank_account'] ?? $user?->bank_account ?? $user?->pix_key ?? 'Conta Cadastrada';
            $amount      = (float) $txn->amount;

            // 1. Cria o evento de liquidação
            $settledEvent = FinancialEvent::create([
                'event_type'      => 'withdrawal_settled',
                'idempotency_key' => 'withdrawal_settled_' . $txn->id,
                'correlation_id'  => (string) \Illuminate\Support\Str::uuid(),
                'ip_address'      => request()->ip() ?? '127.0.0.1',
                'user_agent'      => request()->userAgent() ?? 'Admin',
                'payload'         => [
                    'original_txn_id' => $txn->id,
                    'amount'          => $amount,
                    'wallet_id'       => $wallet->id,
                    'settled_by'      => auth()->id(),
                    'bank_name'       => $bankName,
                    'bank_account'    => $bankAccount,
                    'proof_path'      => $proofPath,
                ],
            ]);

            // 2. Cria o journal entry de liquidação
            $nextSeq = (LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
            $journal = LedgerJournalEntry::create([
                'journal_uuid'       => (string) \Illuminate\Support\Str::uuid(),
                'financial_event_id' => $settledEvent->id,
                'journal_sequence'   => $nextSeq,
                'source_event_type'  => 'withdrawal_settled',
                'journal_type'       => 'withdrawal_settled',
                'status'             => 'committed',
                'description'        => "Liquidação de saque aprovada pelo admin (comprovante anexado). TXN original: #{$txn->id}",
                'total_debit'        => $amount,
                'total_credit'       => $amount,
                'settled_at'         => now(),
            ]);

            // 3. Cria wallet transaction de liquidação no ledger
            $latestTx  = WalletTransaction::where('wallet_id', $wallet->id)->lockForUpdate()->latest('ledger_sequence')->first();
            $nextTxSeq = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
            $prevHash  = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);
            $amtStr    = number_format($amount, 8, '.', '');
            $hash      = hash('sha256', implode(':', [$wallet->id, $nextTxSeq, $amtStr, $prevHash]));

            WalletTransaction::create([
                'transaction_uuid'        => (string) \Illuminate\Support\Str::uuid(),
                'wallet_id'               => $wallet->id,
                'ledger_journal_entry_id' => $journal->id,
                'created_by_event_id'     => $settledEvent->id,
                'ledger_sequence'         => $nextTxSeq,
                'ledger_account'          => 'AUTHOR_PAYABLE',
                'transaction_type'        => 'withdrawal_settled',
                'debit_credit_type'       => 'debit',
                'amount'                  => $amtStr,
                'balance_after'           => number_format((float) $wallet->blocked_balance - $amount, 8, '.', ''),
                'ledger_hash'             => $hash,
                'previous_ledger_hash'    => $prevHash,
            ]);

            // 4. Atualiza saldo bloqueado da carteira
            $wallet->blocked_balance = number_format((float) $wallet->blocked_balance - $amount, 8, '.', '');
            $wallet->save();

            // 5. Marca o evento original como liquidado
            $payload['status'] = 'settled';
            $payload['settled_at'] = now()->toDateTimeString();
            $event->payload = $payload;
            $event->save();

            // 6. Envia notificação interna e e-mail com comprovante
            if ($user) {
                try {
                    $user->notify(new WithdrawalSettledNotification(
                        amount: $amount,
                        bankName: $bankName,
                        bankAccount: $bankAccount,
                        proofPath: $proofPath,
                    ));

                    \App\Services\NotificationService::notify(
                        $user,
                        'withdrawal.settled',
                        'Saque Efetivado! 💸',
                        'Seu saque de R$ ' . number_format($amount, 2, ',', '.') . ' foi processado e efetivado.',
                        'Financeiro',
                        'high',
                        [
                            'buttons' => [
                                ['label' => 'Meus Saques', 'url' => '/minha-conta/saques', 'primary' => true]
                            ]
                        ]
                    );
                } catch (\Exception $e) {
                    Log::warning("Falha ao enviar notificação de saque efetivado para user #{$user->id}: " . $e->getMessage());
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Saque efetivado com sucesso! Compositor notificado por e-mail.',
            ]);
        });
    }

    /**
     * Rejeita / cancela a solicitação de saque, estorna o saldo para a carteira e notifica em todos os canais com o motivo detalhado.
     */
    public function rejeitarSaque(Request $request, $id)
    {
        $request->validate([
            'reason' => 'required|string|min:5|max:1000',
        ], [
            'reason.required' => 'Informe o motivo detalhado da recusa do saque.',
            'reason.min' => 'O motivo deve conter ao menos 5 caracteres.',
        ]);

        $txn = WalletTransaction::with(['wallet.user', 'journalEntry.financialEvent'])
            ->where('debit_credit_type', 'debit')
            ->where('transaction_type', 'withdrawal_requested')
            ->findOrFail($id);

        $event = $txn->journalEntry?->financialEvent;
        $payload = $event ? $event->payload : [];

        if (isset($payload['status']) && in_array($payload['status'], ['settled', 'rejected'])) {
            return response()->json([
                'success' => false,
                'message' => 'Esta solicitação de saque já foi processada anteriormente (' . ($payload['status'] === 'settled' ? 'Efetivada' : 'Recusada') . ').',
            ], 422);
        }

        return DB::transaction(function () use ($request, $txn, $event, $payload) {
            $wallet = Wallet::where('id', $txn->wallet_id)->lockForUpdate()->first();
            $user   = $txn->wallet?->user;

            $bankName    = $payload['bank_name']    ?? $user?->bank_name    ?? 'Transferência';
            $bankAccount = $payload['bank_account'] ?? $user?->bank_account ?? $user?->pix_key ?? 'Conta Cadastrada';
            $amount      = (float) $txn->amount;
            $reason      = trim($request->reason);
            $now         = now();
            $rejectedAt  = $now->format('d/m/Y H:i:s');
            $amountFormatted = 'R$ ' . number_format($amount, 2, ',', '.');

            // 1. Cria o evento financeiro de recusa/cancelamento
            $rejectedEvent = FinancialEvent::create([
                'event_type'      => 'withdrawal_rejected',
                'idempotency_key' => 'withdrawal_rejected_' . $txn->id . '_' . (string) \Illuminate\Support\Str::uuid(),
                'correlation_id'  => (string) \Illuminate\Support\Str::uuid(),
                'ip_address'      => request()->ip() ?? '127.0.0.1',
                'user_agent'      => request()->userAgent() ?? 'Admin',
                'payload'         => [
                    'original_txn_id' => $txn->id,
                    'amount'          => $amount,
                    'wallet_id'       => $wallet->id,
                    'rejected_by'     => auth()->id(),
                    'reason'          => $reason,
                    'bank_name'       => $bankName,
                    'bank_account'    => $bankAccount,
                    'rejected_at'     => $rejectedAt,
                ],
            ]);


            // 2. Cria o journal entry de estorno
            $nextSeq = (LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
            $journal = LedgerJournalEntry::create([
                'journal_uuid'       => (string) \Illuminate\Support\Str::uuid(),
                'financial_event_id' => $rejectedEvent->id,
                'journal_sequence'   => $nextSeq,
                'source_event_type'  => 'withdrawal_rejected',
                'journal_type'       => 'withdrawal_reversal',
                'status'             => 'committed',
                'description'        => "Estorno de saque recusado pelo admin. Motivo: {$reason}. TXN original: #{$txn->id}",
                'total_debit'        => $amount,
                'total_credit'       => $amount,
                'settled_at'         => $now,
            ]);

            // 3. Cria a transação de crédito (estorno) no ledger
            $latestTx  = WalletTransaction::where('wallet_id', $wallet->id)->lockForUpdate()->latest('ledger_sequence')->first();
            $nextTxSeq = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
            $prevHash  = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);
            $amtStr    = number_format($amount, 8, '.', '');
            $hash      = hash('sha256', implode(':', [$wallet->id, $nextTxSeq, $amtStr, $prevHash]));

            WalletTransaction::create([
                'transaction_uuid'        => (string) \Illuminate\Support\Str::uuid(),
                'wallet_id'               => $wallet->id,
                'ledger_journal_entry_id' => $journal->id,
                'created_by_event_id'     => $rejectedEvent->id,
                'ledger_sequence'         => $nextTxSeq,
                'ledger_account'          => 'AUTHOR_PAYABLE',
                'transaction_type'        => 'withdrawal_rejected',
                'debit_credit_type'       => 'credit',
                'amount'                  => $amtStr,
                'balance_after'           => number_format((float) $wallet->available_balance + $amount, 8, '.', ''),
                'ledger_hash'             => $hash,
                'previous_ledger_hash'    => $prevHash,
            ]);

            // 4. Devolve o saldo bloqueado para o saldo disponível
            $wallet->blocked_balance = (string) max(0, (float) $wallet->blocked_balance - $amount);
            $wallet->available_balance = (string) ((float) $wallet->available_balance + $amount);
            $wallet->save();

            // 5. Marca o evento original como rejeitado
            $payload['status'] = 'rejected';
            $payload['rejected_at'] = $now->toDateTimeString();
            $payload['rejection_reason'] = $reason;
            $payload['rejected_by'] = auth()->id();
            $event->payload = $payload;
            $event->save();

            // 6. Notifica o solicitante em TODOS OS CANAIS
            if ($user) {
                try {
                    // 6.1 Sino Interno / Caixa de Entrada da Plataforma
                    \App\Models\PlatformNotification::create([
                        'uuid' => (string) \Illuminate\Support\Str::uuid(),
                        'type' => 'withdrawal_rejected',
                        'category' => 'Financeiro',
                        'priority' => 'high',
                        'title' => "Solicitação de Saque Recusada: {$amountFormatted}",
                        'message' => "Seu pedido de saque no valor de {$amountFormatted} não pôde ser processado. Motivo: {$reason}. O saldo de {$amountFormatted} foi estornado para sua Carteira Digital.",
                        'short_message' => "Saque de {$amountFormatted} recusado",
                        'sender_id' => auth()->id(),
                        'receiver_id' => $user->id,
                        'role_slug' => null, // Visível em qualquer perfil
                        'action_url' => '/dashboard/extrato',
                        'action_data' => [
                            'amount' => $amount,
                            'reason' => $reason,
                            'bank_name' => $bankName,
                            'bank_account' => $bankAccount,
                            'buttons' => [
                                ['label' => 'Acessar Carteira', 'url' => '/dashboard/extrato', 'primary' => true]
                            ]
                        ],
                        'status' => 'unread',
                        'is_read' => false,
                        'is_archived' => false,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);

                    // 6.2 E-mail Oficial com Motivo Detalhado
                    $user->notify(new \App\Notifications\WithdrawalRejectedNotification(
                        amount: $amount,
                        reason: $reason,
                        bankName: $bankName,
                        bankAccount: $bankAccount,
                        rejectedAt: $rejectedAt
                    ));

                    // 6.3 Web Push Nativo no Navegador
                    if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('wallet_verified')) {
                        $user->notify(new \App\Notifications\WebPushNotification(
                            title: "⚠️ Saque Não Aprovado: {$amountFormatted}",
                            body: "Motivo: " . \Illuminate\Support\Str::limit($reason, 65) . " - Saldo estornado para sua carteira.",
                            url: '/escritorio-virtual/notificacoes',
                            type: 'wallet_verified',
                            category: 'Financeiro',
                            priority: 'high'
                        ));
                    }
                } catch (\Exception $e) {
                    Log::warning("Falha ao enviar notificações de saque recusado para user #{$user->id}: " . $e->getMessage());
                }
            }

            return response()->json([
                'success' => true,
                'message' => "Saque recusado com sucesso! O valor de {$amountFormatted} foi estornado para a carteira e o compositor foi notificado em todos os canais.",
            ]);
        });
    }
}

