<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\MusicTrackShareProposal;
use App\Services\MusicTrackShareProposalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class MusicTrackShareProposalController extends Controller
{
    protected MusicTrackShareProposalService $proposalService;

    public function __construct(MusicTrackShareProposalService $proposalService)
    {
        $this->proposalService = $proposalService;
    }

    /**
     * Cria uma nova solicitação de alteração de percentuais/compositores.
     */
    public function store(Request $request, MusicTrack $music)
    {
        $this->authorizeAccess($music);

        $request->validate([
            'composers' => 'required|array|min:1',
            'composers.*.name' => 'required|string',
            'composers.*.share' => 'required|numeric|min:0.01|max:100',
        ]);

        try {
            $user = Auth::user();
            $proposal = $this->proposalService->createProposal($music, $request->composers, $user);

            return response()->json([
                'success' => true,
                'message' => 'Proposta de alteração de percentuais enviada com sucesso! Os demais participantes foram notificados para aprovação.',
                'proposal' => $proposal,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Registra o voto (aprovação ou rejeição com motivo) do participante autenticado.
     */
    public function respond(Request $request, MusicTrackShareProposal $proposal)
    {
        $request->validate([
            'decision' => 'required|in:approved,rejected',
            'reason' => 'nullable|string|max:1000',
        ]);

        if ($request->decision === 'rejected' && empty(trim($request->reason ?? ''))) {
            return response()->json([
                'success' => false,
                'message' => 'Ao rejeitar uma proposta, é obrigatório informar o motivo da recusa.',
            ], 422);
        }

        try {
            $user = Auth::user();
            $updatedProposal = $this->proposalService->respondProposal(
                $proposal,
                $user,
                $request->decision,
                $request->reason
            );

            $msg = $request->decision === 'approved'
                ? ($updatedProposal->status === 'approved' ? 'Proposta aprovada por todos os participantes e percentuais aplicados com sucesso!' : 'Seu aceite foi registrado com sucesso! Aguardando os demais participantes.')
                : 'Proposta recusada com sucesso. A configuração anterior de percentuais permanece em vigor.';

            return response()->json([
                'success' => true,
                'message' => $msg,
                'proposal' => $updatedProposal,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Valida acesso do usuário à música da proposta.
     */
    private function authorizeAccess(MusicTrack $music): void
    {
        $user = Auth::user();
        if (!$user) {
            abort(401);
        }

        if (in_array($user->role ?? '', ['admin', 'super-admin']) || (method_exists($user, 'hasRole') && $user->hasRole('admin'))) {
            return;
        }

        $isUploader = ($music->uploaded_by === $user->id);
        $isComposer = $music->composersPivot()->where('users.id', $user->id)->exists();

        if (is_array($music->composers)) {
            foreach ($music->composers as $c) {
                if (is_array($c) && !empty($c['id']) && (int)$c['id'] === $user->id) {
                    $isComposer = true;
                    break;
                }
            }
        }

        if (!$isUploader && !$isComposer) {
            abort(403, 'Você não tem permissão para gerenciar percentuais desta obra.');
        }
    }
}
