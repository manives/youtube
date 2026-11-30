<?php

namespace App\Http\Controllers\Admin\Financial;

use App\Http\Controllers\Controller;
use App\Models\Financial\FinancialTransaction;
use App\Models\Financial\Refund;
use App\Models\Payment;
use App\Services\Financial\RefundEngineService;
use App\Services\Financial\RefundPolicyEngine;
use App\Services\Financial\TransactionSyncService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Log;

class TransactionManagementController extends Controller
{
    private RefundEngineService $refundEngine;
    private RefundPolicyEngine $policyEngine;
    private TransactionSyncService $syncService;

    public function __construct(
        RefundEngineService $refundEngine,
        RefundPolicyEngine $policyEngine,
        TransactionSyncService $syncService
    ) {
        $this->refundEngine = $refundEngine;
        $this->policyEngine = $policyEngine;
        $this->syncService = $syncService;
    }

    /**
     * Listagem centralizada de todas as transações financeiras com filtros avançados.
     */
    public function index(Request $request)
    {
        // 1. Sincroniza pagamentos recentes que ainda não estejam em financial_transactions
        $unsyncedPayments = Payment::doesntHave('financialTransaction')
            ->whereNotNull('order_id')
            ->latest()
            ->take(50)
            ->get();

        foreach ($unsyncedPayments as $p) {
            try {
                $this->syncService->syncFromPayment($p);
            } catch (\Throwable $e) {
                Log::warning('Erro ao sincronizar pagamento: ' . $e->getMessage());
            }
        }

        $query = FinancialTransaction::with(['buyer', 'items.contract', 'items.musicTrack', 'refunds']);

        // Filtro por ID ou UUID ou Order ID
        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('order_id', 'like', "%{$search}%")
                  ->orWhere('uuid', 'like', "%{$search}%")
                  ->orWhere('id', $search)
                  ->orWhereHas('buyer', function ($bq) use ($search) {
                      $bq->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  })
                  ->orWhereHas('items', function ($iq) use ($search) {
                      $iq->where('description', 'like', "%{$search}%");
                  });
            });
        }

        // Filtro por Comprador
        if ($request->filled('buyer_id')) {
            $query->where('buyer_id', $request->buyer_id);
        }

        // Filtro por Tipo
        if ($request->filled('type') && $request->type !== 'all') {
            $query->where('type', $request->type);
        }

        // Filtro por Método de Pagamento
        if ($request->filled('payment_method') && $request->payment_method !== 'all') {
            $query->where('payment_method', $request->payment_method);
        }

        // Filtro por Status de Pagamento / Status da Transação
        if ($request->filled('payment_status') && $request->payment_status !== 'all') {
            $statusVal = $request->payment_status;
            if ($statusVal === 'REFUNDED') {
                $query->where(function ($q) {
                    $q->where('payment_status', 'REFUNDED')
                      ->orWhere('status', 'REFUNDED');
                });
            } elseif ($statusVal === 'PARTIALLY_REFUNDED') {
                $query->where(function ($q) {
                    $q->where('payment_status', 'PARTIALLY_REFUNDED')
                      ->orWhere('status', 'PARTIALLY_REFUNDED');
                });
            } else {
                $query->where(function ($q) use ($statusVal) {
                    $q->where('payment_status', $statusVal)
                      ->orWhere('status', $statusVal);
                });
            }
        }

        // Filtro por Status da Transação específico
        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        // Filtro por Período
        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }

        // Filtro Rápido: Somente Estornos Disponíveis
        if ($request->boolean('only_available_refunds')) {
            $query->whereIn('payment_status', ['PAID', 'AUTHORIZED', 'AVAILABLE', 'APPROVED'])
                  ->whereIn('status', ['PAID', 'PARTIALLY_REFUNDED'])
                  ->where(function ($q) {
                      $q->whereNull('cancellation_deadline')
                        ->orWhere('cancellation_deadline', '>=', now());
                  });
        }

        // Ordenação
        $sortField = $request->input('sort_by', 'created_at');
        $sortDir = $request->input('sort_dir', 'desc');
        $query->orderBy($sortField, $sortDir);

        $transactions = $query->paginate($request->input('per_page', 15))->withQueryString();

        // Resumo / Estatísticas rápidas do topo
        $stats = [
            'total_volume' => (float) FinancialTransaction::whereIn('payment_status', ['PAID', 'APPROVED'])->sum('amount'),
            'total_refunded' => (float) Refund::whereIn('status', ['SUCCEEDED', 'RECONCILED'])->sum('requested_amount'),
            'count_total' => FinancialTransaction::count(),
            'count_available_refunds' => FinancialTransaction::whereIn('payment_status', ['PAID', 'APPROVED'])
                ->where(function($q) {
                    $q->whereNull('cancellation_deadline')->orWhere('cancellation_deadline', '>=', now());
                })->count(),
        ];

        return Inertia::render('Admin/Financial/Transactions/Index', [
            'transactions' => $transactions,
            'filters' => $request->all(),
            'stats' => $stats,
        ]);
    }

    /**
     * Detalhes de uma transação específica.
     */
    public function show(int $id)
    {
        $transaction = FinancialTransaction::with([
            'buyer',
            'payment',
            'items.contract',
            'items.musicTrack',
            'refunds.requester',
            'refunds.approver',
            'journalEntry.transactions.wallet.user'
        ])->findOrFail($id);

        return Inertia::render('Admin/Financial/Transactions/Show', [
            'transaction' => $transaction,
        ]);
    }

    /**
     * Simula o impacto do estorno na distribuição interna antes da confirmação.
     */
    public function simulateRefund(Request $request, int $id)
    {
        $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'policy_type' => 'nullable|string|in:PROPORTIONAL,PLATFORM_ABSORBS,COMPOSER_ABSORBS,PROMOTER_ABSORBS,CUSTOM'
        ]);

        $transaction = FinancialTransaction::findOrFail($id);
        $amount = (float) $request->amount;
        $policyType = $request->input('policy_type', 'PROPORTIONAL');

        try {
            $impact = $this->policyEngine->calculateSplitReversal($transaction, $amount, $policyType);

            return response()->json([
                'success' => true,
                'simulation' => $impact
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);
        }
    }

    /**
     * Executa a solicitação de estorno da transação.
     */
    public function requestRefund(Request $request, int $id)
    {
        $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'reason_code' => 'required|string',
            'reason_description' => 'nullable|string',
            'policy_type' => 'nullable|string|in:PROPORTIONAL,PLATFORM_ABSORBS,COMPOSER_ABSORBS,PROMOTER_ABSORBS,CUSTOM',
        ]);

        $actor = $request->user();

        try {
            $refund = $this->refundEngine->requestRefund(
                $id,
                (float)$request->amount,
                $request->reason_code,
                $request->reason_description,
                $actor,
                $request->input('policy_type', 'PROPORTIONAL'),
                $request->ip(),
                $request->userAgent()
            );

            return response()->json([
                'success' => true,
                'message' => 'Estorno solicitado e processado com sucesso!',
                'refund' => $refund
            ]);
        } catch (\Throwable $e) {
            Log::error('[TransactionManagementController] Erro ao solicitar estorno: ' . $e->getMessage(), [
                'transaction_id' => $id,
                'request_data' => $request->all(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);
        }
    }
}
