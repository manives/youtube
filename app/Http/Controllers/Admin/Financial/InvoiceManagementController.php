<?php

namespace App\Http\Controllers\Admin\Financial;

use App\Http\Controllers\Controller;
use App\Models\Financial\Invoice;
use App\Models\MusicTrack;
use App\Models\User;
use App\Services\Financial\InvoiceService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class InvoiceManagementController extends Controller
{
    protected InvoiceService $invoiceService;

    public function __construct(InvoiceService $invoiceService)
    {
        $this->invoiceService = $invoiceService;
    }

    /**
     * Listagem administrativa de faturas e cobranças.
     */
    public function index(Request $request)
    {
        $this->invoiceService->authorizeCreator($request->user());

        $query = Invoice::with(['creator', 'musicTrack', 'charges.user']);

        // Filtro: Status
        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        // Filtro: Obra
        if ($request->filled('music_track_id') && $request->music_track_id !== 'all') {
            $query->where('music_track_id', $request->music_track_id);
        }

        // Filtro: Usuário (cobrado ou criador)
        if ($request->filled('user_id') && $request->user_id !== 'all') {
            $userId = (int) $request->user_id;
            $query->where(function ($q) use ($userId) {
                $q->where('created_by', $userId)
                  ->orWhereHas('charges', fn($c) => $c->where('user_id', $userId));
            });
        }

        // Filtro: Período
        if ($request->filled('start_date')) {
            $query->whereDate('issue_date', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->whereDate('issue_date', '<=', $request->end_date);
        }

        // Filtro: Tipo de serviço
        if ($request->filled('service_type') && $request->service_type !== 'all') {
            $query->where('service_type', $request->service_type);
        }

        // Filtro: Evento de cobrança
        if ($request->filled('trigger_event') && $request->trigger_event !== 'all') {
            $query->where('trigger_event', $request->trigger_event);
        }

        // Estatísticas dinâmicas que refletem a filtragem aplicada
        $statsBaseQuery = Invoice::query();
        if ($request->filled('music_track_id') && $request->music_track_id !== 'all') {
            $statsBaseQuery->where('music_track_id', $request->music_track_id);
        }
        if ($request->filled('user_id') && $request->user_id !== 'all') {
            $userId = (int) $request->user_id;
            $statsBaseQuery->where(function ($q) use ($userId) {
                $q->where('created_by', $userId)
                  ->orWhereHas('charges', fn($c) => $c->where('user_id', $userId));
            });
        }
        if ($request->filled('start_date')) {
            $statsBaseQuery->whereDate('issue_date', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $statsBaseQuery->whereDate('issue_date', '<=', $request->end_date);
        }
        if ($request->filled('service_type') && $request->service_type !== 'all') {
            $statsBaseQuery->where('service_type', $request->service_type);
        }
        if ($request->filled('trigger_event') && $request->trigger_event !== 'all') {
            $statsBaseQuery->where('trigger_event', $request->trigger_event);
        }

        $filteredRecordsQuery = clone $statsBaseQuery;
        if ($request->filled('status') && $request->status !== 'all') {
            $filteredRecordsQuery->where('status', $request->status);
        }

        $stats = [
            'total_faturas' => (int) $filteredRecordsQuery->count(),
            'total_valor' => (float) $filteredRecordsQuery->sum('total_amount'),
            'aguardando_evento_count' => (int) (clone $statsBaseQuery)->whereIn('status', ['awaiting_event', 'pending'])->count(),
            'aguardando_evento_valor' => (float) (clone $statsBaseQuery)->whereIn('status', ['awaiting_event', 'pending'])->sum('total_amount'),
            'efetivadas_count' => (int) (clone $statsBaseQuery)->where('status', 'effective')->count(),
            'efetivadas_valor' => (float) (clone $statsBaseQuery)->where('status', 'effective')->sum('total_amount'),
            'quitadas_count' => (int) (clone $statsBaseQuery)->where('status', 'paid')->count(),
            'quitadas_valor' => (float) (clone $statsBaseQuery)->where('status', 'paid')->sum('total_amount'),
            'canceladas_count' => (int) (clone $statsBaseQuery)->whereIn('status', ['canceled', 'refunded'])->count(),
        ];

        $perPage = max(10, min(100, (int) $request->query('per_page', 15)));
        $invoices = $query->orderBy('id', 'desc')->paginate($perPage)->withQueryString();

        // Obras disponíveis para seleção
        $musicTracks = MusicTrack::active()
            ->with(['composersPivot', 'uploader', 'category', 'project'])
            ->orderBy('title')
            ->get([
                'id', 
                'title', 
                'uploaded_by', 
                'composers', 
                'partners', 
                'category_id', 
                'project_id', 
                'cover_image', 
                'audio_file', 
                'file_path'
            ])
            ->map(function ($track) {
                $composerIds = $this->invoiceService->getAllComposerIdsForTrack($track);
                $trackComposers = User::whereIn('id', $composerIds)->get(['id', 'name', 'nome_artistico', 'email', 'profile_photo'])->map(fn($u) => [
                    'id' => $u->id,
                    'name' => $u->nome_artistico ?: $u->name,
                    'email' => $u->email,
                    'photo' => $u->photo_url ?? null,
                ])->values()->all();

                return [
                    'id' => $track->id,
                    'title' => $track->title,
                    'composers_count' => count($composerIds),
                    'composers' => $trackComposers,
                    'cover_image_url' => $track->cover_image_url,
                    'audio_url' => $track->audio_file_url ?? $track->file_url,
                    'genre' => $track->category?->name,
                    'project_name' => $track->project?->name,
                ];
            });

        // Compositores para filtro/seleção
        $composers = User::activeCompositor()
            ->get(['id', 'name', 'nome_artistico', 'email', 'profile_photo'])
            ->map(fn($u) => [
                'id' => $u->id,
                'name' => $u->nome_artistico ?: $u->name,
                'email' => $u->email,
                'photo' => $u->photo_url ?? null,
            ])
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        return Inertia::render('Admin/Financial/Invoices/Index', [
            'invoices' => $invoices,
            'stats' => $stats,
            'musicTracks' => $musicTracks,
            'composers' => $composers,
            'filters' => $request->only([
                'status',
                'music_track_id',
                'user_id',
                'start_date',
                'end_date',
                'service_type',
                'trigger_event',
            ]),
        ]);
    }

    /**
     * Pré-visualização do rateio determinístico antes da emissão.
     */
    public function previewSplit(Request $request)
    {
        $this->invoiceService->authorizeCreator($request->user());

        $request->validate([
            'total_amount' => 'required|numeric|min:0.01',
            'music_track_id' => 'nullable|exists:music_tracks,id',
            'target_user_ids' => 'nullable|array',
            'target_user_ids.*' => 'exists:users,id',
        ]);

        $creator = $request->user();
        $totalAmount = (string) $request->total_amount;

        $eligibleUserIds = [];
        $excludedCreator = null;

        if (!empty($request->target_user_ids)) {
            $eligibleUserIds = collect($request->target_user_ids)->map(fn($id) => (int)$id)->unique()->values()->toArray();
            if ($request->filled('music_track_id')) {
                $track = MusicTrack::with(['composersPivot', 'uploader'])->find($request->music_track_id);
                if ($track) {
                    $allComposerIds = $this->invoiceService->getAllComposerIdsForTrack($track);
                    if (in_array($creator->id, $allComposerIds) && !in_array($creator->id, $eligibleUserIds)) {
                        $excludedCreator = [
                            'id' => $creator->id,
                            'name' => $creator->nome_artistico ?: $creator->name,
                            'amount' => '0.00',
                            'reason' => 'Solicitante da produção (excluído da cobrança)',
                        ];
                    }
                }
            }
        } elseif ($request->filled('music_track_id')) {
            $track = MusicTrack::with(['composersPivot', 'uploader'])->findOrFail($request->music_track_id);
            $allComposerIds = $this->invoiceService->getAllComposerIdsForTrack($track);

            $eligibleUserIds = $this->invoiceService->resolveEligibleComposersForTrack($track, $creator);

            if (in_array($creator->id, $allComposerIds)) {
                $excludedCreator = [
                    'id' => $creator->id,
                    'name' => $creator->nome_artistico ?: $creator->name,
                    'amount' => '0.00',
                    'reason' => 'Solicitante da produção (excluído da cobrança)',
                ];
            }
        }

        if (empty($eligibleUserIds)) {
            return response()->json([
                'success' => false,
                'message' => 'Nenhum compositor elegível encontrado para receber a cobrança desta fatura após a exclusão do solicitante.',
            ], 422);
        }

        $splits = $this->invoiceService->calculateDeterministicSplit($totalAmount, $eligibleUserIds);
        $simulation = $this->invoiceService->simulatePayoutForSplits($totalAmount, $eligibleUserIds, $splits);

        $users = User::whereIn('id', array_keys($splits))->get()->keyBy('id');

        $splitBreakdown = [];
        foreach ($splits as $userId => $amount) {
            $u = $users->get($userId);
            $quotaSim = $simulation['quota_simulations'][$userId] ?? null;
            $splitBreakdown[] = [
                'user_id' => $userId,
                'name' => $u ? ($u->nome_artistico ?: $u->name) : "Compositor #{$userId}",
                'email' => $u?->email,
                'photo' => $u?->photo_url ?? null,
                'amount' => (float) $amount,
                'amount_formatted' => 'R$ ' . number_format((float)$amount, 2, ',', '.'),
                'simulation' => $quotaSim,
            ];
        }

        return response()->json([
            'success' => true,
            'total_amount' => (float) $totalAmount,
            'total_amount_formatted' => 'R$ ' . number_format((float)$totalAmount, 2, ',', '.'),
            'splits' => $splitBreakdown,
            'excluded_creator' => $excludedCreator,
            'payout_simulation' => $simulation,
        ]);
    }

    /**
     * Armazena uma nova fatura.
     */
    public function store(Request $request)
    {
        $this->invoiceService->authorizeCreator($request->user());

        $validated = $request->validate([
            'description' => 'required|string|max:255',
            'service_type' => 'required|string|max:50',
            'total_amount' => 'required|numeric|min:0.01',
            'billing_moment' => 'required|in:immediate,event_conditioned,future_date,already_paid',
            'due_date' => 'nullable|required_if:billing_moment,future_date|date|after:today',
            'daily_interest_rate' => 'nullable|numeric|min:0',
            'late_fee_rate' => 'nullable|numeric|min:0',
            'trigger_event' => 'nullable|string|max:50',
            'music_track_id' => 'nullable|exists:music_tracks,id',
            'target_user_ids' => 'nullable|array',
            'target_user_ids.*' => 'exists:users,id',
            'issue_date' => 'nullable|date',
            'notes' => 'nullable|string',
        ]);

        try {
            $invoice = $this->invoiceService->createInvoice($validated, $request->user());

            return redirect()->back()->with('success', "Fatura #{$invoice->invoice_number} criada com sucesso!");
        } catch (\Throwable $e) {
            return redirect()->back()->with('error', 'Erro ao criar fatura: ' . $e->getMessage());
        }
    }

    /**
     * Detalhes de uma fatura com cobranças, logs e lançamentos contábeis.
     */
    public function show($id)
    {
        $invoice = Invoice::with([
            'creator',
            'musicTrack.project',
            'musicTrack.category',
            'charges.user',
            'charges.walletTransaction',
            'auditLogs.user',
        ])->findOrFail($id);

        $splits = [];
        foreach ($invoice->charges as $c) {
            $splits[$c->user_id] = (string) $c->amount;
        }
        $simulation = $this->invoiceService->simulatePayoutForSplits($invoice->total_amount, array_keys($splits), $splits);
        $invoiceData = $invoice->toArray();
        $invoiceData['payout_simulation'] = $simulation;

        return response()->json([
            'success' => true,
            'invoice' => $invoiceData,
        ]);
    }

    /**
     * Cancela ou estorna uma fatura.
     */
    public function cancel(Request $request, $id)
    {
        $this->invoiceService->authorizeCreator($request->user());

        $request->validate([
            'reason' => 'required|string|max:255',
        ]);

        $invoice = Invoice::findOrFail($id);

        try {
            $this->invoiceService->cancelInvoice($invoice, $request->user(), $request->reason);

            $actionWord = $invoice->status === 'effective' ? 'estornada' : 'cancelada';
            return redirect()->back()->with('success', "Fatura #{$invoice->invoice_number} {$actionWord} com sucesso!");
        } catch (\Throwable $e) {
            return redirect()->back()->with('error', 'Erro ao cancelar fatura: ' . $e->getMessage());
        }
    }

    /**
     * Efetivação manual de uma fatura pendente/aguardando evento.
     */
    public function effectuate(Request $request, $id)
    {
        $this->invoiceService->authorizeCreator($request->user());

        $invoice = Invoice::findOrFail($id);

        try {
            $this->invoiceService->effectuateInvoice($invoice, 'Efetivação manual solicitada pelo administrador', [
                'admin_id' => $request->user()->id,
                'admin_name' => $request->user()->name,
            ]);

            return redirect()->back()->with('success', "Fatura #{$invoice->invoice_number} efetivada com sucesso no livro-caixa!");
        } catch (\Throwable $e) {
            return redirect()->back()->with('error', 'Erro ao efetivar fatura: ' . $e->getMessage());
        }
    }
}
