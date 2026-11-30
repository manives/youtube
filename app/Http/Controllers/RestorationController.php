<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\VideoGeneration;
use App\Models\Contrato;
use App\Models\Transaction;
use App\Models\Setting;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class RestorationController extends Controller
{
    /**
     * Restore a soft-deleted video for a fee.
     */
    public function restoreVideo(Request $request, $id)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'error' => 'Not authenticated'], 401);
            }

            $video = VideoGeneration::withTrashed()->findOrFail($id);

            if ($video->user_id !== $user->id) {
                return response()->json(['success' => false, 'error' => 'Permission denied'], 403);
            }

            if (!$video->trashed()) {
                return response()->json(['success' => false, 'error' => 'Video is already active'], 400);
            }

            $cost = (int) Setting::getValue('restoration_cost', 1);

            if ($user->credits < $cost) {
                return response()->json(['success' => false, 'error' => 'Saldo insuficiente para restauração (Necessário: ' . $cost . ')'], 402);
            }

            DB::transaction(function () use ($user, $video, $cost) {
                $user->decrement('credits', $cost);

                Transaction::create([
                    'user_id' => $user->id,
                    'type' => 'debit',
                    'category' => 'restoration',
                    'amount' => $cost,
                    'description' => "Restauração de vídeo: " . ($video->music_name ?? 'Vídeo Expirado'),
                    'metadata' => [
                        'video_id' => $video->id,
                        'system' => 'hitmaker'
                    ]
                ]);

                $video->restore();
            });

            return response()->json([
                'success' => true,
                'message' => 'Vídeo restaurado com sucesso!',
                'credits' => $user->credits
            ]);

        } catch (\Exception $e) {
            Log::error('Video restoration failed', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json(['success' => false, 'error' => 'Falha ao restaurar vídeo'], 500);
        }
    }

    /**
     * Restore a soft-deleted contract for a fee.
     */
    public function restoreContract(Request $request, $id)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'error' => 'Not authenticated'], 401);
            }

            $contrato = Contrato::withTrashed()->findOrFail($id);

            // Access check: contracts are linked to user's email via payments
            $pagamento = $contrato->pagamento;
            if (!$pagamento || $pagamento->customer_email !== $user->email) {
                return response()->json(['success' => false, 'error' => 'Permission denied'], 403);
            }

            if (!$contrato->trashed()) {
                return response()->json(['success' => false, 'error' => 'Contrato is already active'], 400);
            }

            $cost = (int) Setting::getValue('restoration_cost', 1);

            if ($user->credits < $cost) {
                return response()->json(['success' => false, 'error' => 'Saldo insuficiente para restauração (Necessário: ' . $cost . ')'], 402);
            }

            DB::transaction(function () use ($user, $contrato, $cost) {
                $user->decrement('credits', $cost);

                Transaction::create([
                    'user_id' => $user->id,
                    'type' => 'debit',
                    'category' => 'restoration',
                    'amount' => $cost,
                    'description' => "Restauração de contrato: " . ($contrato->titulo ?? 'Contrato Expirado'),
                    'metadata' => [
                        'contract_id' => $contrato->id,
                        'system' => 'liberafacil'
                    ]
                ]);

                $contrato->restore();
            });

            return response()->json([
                'success' => true,
                'message' => 'Contrato restaurado com sucesso!',
                'credits' => $user->credits
            ]);

        } catch (\Exception $e) {
            Log::error('Contract restoration failed', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json(['success' => false, 'error' => 'Falha ao restaurar contrato'], 500);
        }
    }
}
