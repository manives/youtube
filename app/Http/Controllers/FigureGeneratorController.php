<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\FigureGeneration;
use App\Models\Setting;
use App\Models\Transaction;
use App\Jobs\ProcessFigureGeneration;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Illuminate\Support\Str;

class FigureGeneratorController extends Controller
{
    /**
     * Exibe a interface do Gerador de Figuras
     */
    public function index(Request $request)
    {
        $user = auth()->user();
        if (!$user) {
            return redirect()->route('hitmaker.auth.login');
        }

        // Histórico de gerações
        $history = FigureGeneration::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get();

        // Parâmetros dinâmicos do gerador
        $maxLevels = (int) Setting::getValue('figure_generator_max_levels', 5);
        $costPerLevel = (int) Setting::getValue('figure_generator_cost_per_level', 1);

        // ─── DASHBOARD V2 RENDERING ───
        if (config('app.dashboard_version', 'v2') === 'v2') {
            $stats = [
                'obras_registradas' => \App\Models\MusicTrack::where('uploaded_by', $user->id)->count(),
                'saldoCreditos' => $user->credits ?? 0,
            ];
            return Inertia::render('DashboardV2/FigureGenerator/Index', compact('user', 'history', 'maxLevels', 'costPerLevel', 'stats'));
        }

        return redirect()->route('escritorio-virtual');
    }

    /**
     * Inicia a geração de figuras (Assíncrono)
     */
    public function generate(Request $request)
    {
        $maxLevels = (int) Setting::getValue('figure_generator_max_levels', 5);
        $costPerLevel = (int) Setting::getValue('figure_generator_cost_per_level', 1);

        $request->validate([
            'text' => 'required|string|min:2|max:500',
            'sophistication' => 'required|integer|min:1|max:' . $maxLevels,
            'language_style' => 'nullable|string|in:popular,poetic'
        ]);

        // Validação de segurança contra Prompt Injection
        $safetyCheck = \App\Services\PromptSafetyValidator::validate($request->text);
        if (!$safetyCheck['is_safe']) {
            return response()->json([
                'success' => false,
                'message' => $safetyCheck['reason']
            ], 422);
        }

        try {
            $user = auth()->user();
            
            // Cálculo do Custo Escalonado
            $cost = $request->sophistication * $costPerLevel;

            // Verificação de Créditos
            if ($user->credits < $cost) {
                return response()->json([
                    'success' => false,
                    'message' => "Saldo insuficiente. Você precisa de pelo menos {$cost} crédito(s)."
                ], 402);
            }

            // Cria o registro
            $generation = FigureGeneration::create([
                'user_id' => $user->id,
                'input_text' => $request->text,
                'sophistication' => $request->sophistication,
                'language_style' => $request->language_style ?? 'poetic',
                'status' => 'pending'
            ]);

            // Dedução de créditos
            $user->decrement('credits', $cost);

            Transaction::create([
                'user_id' => $user->id,
                'type' => 'debit',
                'category' => 'figure_generator',
                'amount' => $cost,
                'description' => "Aprimorar: " . Str::limit($request->text, 30),
                'metadata' => [
                    'generation_id' => $generation->id,
                ],
            ]);

            // Despacha o Job
            ProcessFigureGeneration::dispatch($generation);

            return response()->json([
                'success' => true,
                'generation_id' => $generation->id,
                'message' => 'Geração iniciada com sucesso.'
            ]);

        } catch (\Exception $e) {
            Log::error('[FigureGenerator] Erro ao iniciar geração: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar sua solicitação.'
            ], 500);
        }
    }

    /**
     * Verifica o status de uma geração
     */
    public function checkStatus($id)
    {
        $generation = FigureGeneration::where('user_id', auth()->id())->findOrFail($id);

        $variations = $generation->variations;
        
        // Se a IA retornar {"variations": [...]}, extraímos apenas o array
        if (is_array($variations) && isset($variations['variations'])) {
            $variations = $variations['variations'];
        }

        return response()->json([
            'success' => true,
            'status' => $generation->status,
            'input_text' => $generation->input_text,
            'variations' => $variations,
            'error' => $generation->error
        ]);
    }

    /**
     * Remove um item do histórico
     */
    public function destroy($id)
    {
        $generation = FigureGeneration::where('user_id', auth()->id())->findOrFail($id);
        $generation->delete();

        return response()->json([
            'success' => true,
            'message' => 'Histórico removido.'
        ]);
    }
}
