<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Services\AIService;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class SacadeiroController extends Controller
{
    private $aiService;

    public function __construct(AIService $aiService)
    {
        $this->aiService = $aiService;
    }

    /**
     * Exibe a interface do Sacadeiro
     */
    public function index(Request $request)
    {
        $user = auth()->user();
        if (!$user) {
            return redirect()->route('hitmaker.auth.login');
        }

        // Histórico de análises
        $history = \App\Models\SacadeiroAnalysis::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get();

        $viewMode = $request->get('v', 'sacadeiro');

        // Custo da análise parametrizado
        $cost = (int) \App\Models\Setting::getValue('sacadeiro_analysis_cost', 1);

        // Catálogo de músicas para importação rápida (excluindo rascunhos)
        $catalog = \App\Models\MusicTrack::notDraft()
            ->where('uploaded_by', $user->id)
            ->select('id', 'title', 'lyrics')
            ->orderBy('title', 'asc')
            ->get();

        // ─── DASHBOARD V2 RENDERING ───
        if (config('app.dashboard_version', 'v2') === 'v2') {
            $stats = [
                'obras_registradas' => \App\Models\MusicTrack::notDraft()->where('uploaded_by', $user->id)->count(),
                'saldoCreditos' => $user->credits ?? 0,
            ];
            return Inertia::render('DashboardV2/Sacadeiro/Index', compact('user', 'history', 'cost', 'stats', 'catalog'));
        }

        return view('sacadeiro.index', compact('user', 'viewMode', 'history', 'cost'));
    }

    /**
     * Processa a análise da letra (Assíncrono)
     */
    public function analyze(Request $request)
    {
        $request->validate([
            'lyrics' => 'required|string|min:20|max:10000',
        ]);

        // Validação de segurança contra Prompt Injection
        $safetyCheck = \App\Services\PromptSafetyValidator::validate($request->lyrics);
        if (!$safetyCheck['is_safe']) {
            return response()->json([
                'success' => false,
                'message' => $safetyCheck['reason']
            ], 422);
        }

        try {
            $user = auth()->user();
            $cost = (int) \App\Models\Setting::getValue('sacadeiro_analysis_cost', 1);

            // Monetization Gating (Custo parametrizado)
            if ($user->credits < $cost) {
                return response()->json([
                    'success' => false,
                    'message' => "Saldo insuficiente. Você precisa de pelo menos {$cost} crédito(s) para realizar esta análise."
                ], 402);
            }

            // Cria o registro da análise
            $analysis = \App\Models\SacadeiroAnalysis::create([
                'user_id' => $user->id,
                'lyrics' => $request->lyrics,
                'status' => 'pending'
            ]);

            // Deduz o crédito e registra a transação
            $user->decrement('credits', $cost);

            \App\Models\Transaction::create([
                'user_id' => $user->id,
                'type' => 'debit',
                'category' => 'sacadeiro',
                'amount' => $cost,
                'description' => "Análise de Sacada: " . \Illuminate\Support\Str::limit($request->lyrics, 30),
                'metadata' => [
                    'analysis_id' => $analysis->id,
                ],
            ]);

            // Despacha o Job para processamento em segundo plano
            \App\Jobs\ProcessSacadeiroAnalysis::dispatch($analysis);

            return response()->json([
                'success' => true,
                'analysis_id' => $analysis->id,
                'message' => 'Análise iniciada em segundo plano.'
            ]);

        } catch (\Exception $e) {
            Log::error('[Sacadeiro] Erro ao iniciar análise: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar sua solicitação.'
            ], 500);
        }
    }

    /**
     * Verifica o status de uma análise específica
     */
    public function checkStatus($id)
    {
        $analysis = \App\Models\SacadeiroAnalysis::where('user_id', auth()->id())->findOrFail($id);

        return response()->json([
            'success' => true,
            'status' => $analysis->status,
            'lyrics' => $analysis->lyrics,
            'result' => $analysis->result,
            'error' => $analysis->error
        ]);
    }
}
