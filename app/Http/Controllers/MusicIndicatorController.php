<?php

namespace App\Http\Controllers;

use App\Models\MusicTrack;
use App\Models\MusicIndicator;
use App\Models\MusicIndicatorUnlock;
use App\Models\Setting;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class MusicIndicatorController extends Controller
{
    /**
     * Verifica o status e se o usuário já desbloqueou
     */
    public function checkStatus($musicId)
    {
        $user = Auth::user();
        $music = MusicTrack::findOrFail($musicId);
        
        $indicator = MusicIndicator::where('music_track_id', $musicId)->first();
        
        if (!$indicator) {
            return response()->json([
                'status' => 'not_found',
                'message' => 'Análise ainda não iniciada para esta obra.'
            ]);
        }

        $isUnlocked = $indicator->isUnlockedBy($user->id);
        $cost = (int) Setting::getValue('indicator_unlock_cost', 10);
        $reanalyzeCost = (int) Setting::getValue('indicator_reanalyze_cost', $cost);

        return response()->json([
            'status' => $indicator->status,
            'is_unlocked' => $isUnlocked,
            'cost' => $cost,
            'reanalyze_cost' => $reanalyzeCost,
            'user_credits' => $user->credits
        ]);
    }

    /**
     * Realiza o desbloqueio da análise consumindo créditos
     */
    public function unlock($musicId)
    {
        $user = Auth::user();
        $music = MusicTrack::findOrFail($musicId);
        $indicator = MusicIndicator::where('music_track_id', $musicId)->first();

        if (!$indicator || $indicator->status !== 'completed') {
            return response()->json([
                'success' => false,
                'message' => 'A análise ainda não está pronta para desbloqueio.'
            ], 400);
        }

        if ($indicator->isUnlockedBy($user->id)) {
            return response()->json([
                'success' => true,
                'message' => 'Análise já está desbloqueada.'
            ]);
        }

        $cost = (int) Setting::getValue('indicator_unlock_cost', 10);

        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'message' => "Saldo insuficiente. Você precisa de {$cost} créditos para ver os indicadores desta obra."
            ], 402);
        }

        try {
            DB::beginTransaction();

            // Deduzir créditos
            $user->decrement('credits', $cost);

            // Registrar Transação
            Transaction::create([
                'user_id' => $user->id,
                'type' => 'debit',
                'category' => 'indicator_unlock',
                'amount' => $cost,
                'description' => "Desbloqueio de indicadores: " . $music->title,
                'metadata' => [
                    'music_track_id' => $music->id,
                    'indicator_id' => $indicator->id
                ]
            ]);

            // Registrar Desbloqueio
            MusicIndicatorUnlock::create([
                'user_id' => $user->id,
                'music_indicator_id' => $indicator->id
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Análise desbloqueada com sucesso!',
                'result' => $indicator->result
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("[MusicIndicatorController] Erro no desbloqueio.", ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar o desbloqueio.'
            ], 500);
        }
    }

    /**
     * Obtém os resultados se já estiver desbloqueado
     */
    public function getData($musicId)
    {
        $user = Auth::user();
        $indicator = MusicIndicator::where('music_track_id', $musicId)->firstOrFail();

        if (!$indicator->isUnlockedBy($user->id)) {
            return response()->json([
                'success' => false,
                'message' => 'Você ainda não desbloqueou esta análise.'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'result' => $indicator->result
        ]);
    }

    /**
     * Força o reinício da análise consumindo créditos parametrizados
     */
    public function reanalyze($musicId)
    {
        $user = Auth::user();
        $music = MusicTrack::findOrFail($musicId);

        $cost = (int) Setting::getValue('indicator_reanalyze_cost', Setting::getValue('indicator_unlock_cost', 10));

        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'message' => "Saldo insuficiente. Você precisa de {$cost} créditos para re-analisar esta obra."
            ], 402);
        }

        try {
            DB::beginTransaction();

            // Deduzir créditos
            $user->decrement('credits', $cost);

            // Registrar Transação
            Transaction::create([
                'user_id' => $user->id,
                'type' => 'debit',
                'category' => 'indicator_reanalyze',
                'amount' => $cost,
                'description' => "Re-análise de indicadores: " . $music->title,
                'metadata' => [
                    'music_track_id' => $music->id
                ]
            ]);

            // Atualizar status do indicador para pending
            MusicIndicator::updateOrCreate(
                ['music_track_id' => $musicId],
                [
                    'status' => 'pending',
                    'result' => null,
                    'error' => null
                ]
            );

            DB::commit();

            // Disparar o Job novamente
            \App\Jobs\AnalyzeMusicIndicators::dispatch($music);

            return response()->json([
                'success' => true,
                'message' => 'Análise reiniciada com sucesso.',
                'user_credits' => $user->fresh()->credits
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("[MusicIndicatorController] Erro na re-análise.", ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar a re-análise.'
            ], 500);
        }
    }
}
