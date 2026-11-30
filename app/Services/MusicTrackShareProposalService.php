<?php

namespace App\Services;

use App\Models\MusicTrack;
use App\Models\MusicTrackChangeLog;
use App\Models\MusicTrackShareProposal;
use App\Models\MusicTrackShareProposalApproval;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class MusicTrackShareProposalService
{
    /**
     * Cria uma nova proposta de partilha de percentuais para aprovação conjunta.
     *
     * Regras:
     *  - Todos os participantes com conta (uploader + coautores atuais + novos coautores propostos)
     *    recebem um registro de aprovação com status 'pending'.
     *  - O próprio solicitante também inicia com status 'pending' (ele precisa dar seu aceite formal na proposta).
     *  - Se o solicitante for o único participante com conta na obra inteira, aprova e aplica imediatamente.
     */
    public function createProposal(MusicTrack $music, array $proposedComposers, User $requester): MusicTrackShareProposal
    {
        // 1. Validar soma dos percentuais (deve somar 100%)
        $totalShare = 0.0;
        foreach ($proposedComposers as $c) {
            $totalShare += (float)($c['share'] ?? 0);
        }

        if (abs($totalShare - 100.0) > 0.05) {
            throw new \Exception("A soma dos percentuais propostos deve ser exatamente 100,00%. Total atual: " . number_format($totalShare, 2, ',', '.') . "%.");
        }

        DB::beginTransaction();
        try {
            // Cancelar propostas pendentes anteriores desta mesma música
            MusicTrackShareProposal::where('music_track_id', $music->id)
                ->where('status', 'pending')
                ->update(['status' => 'cancelled']);

            $originalShares = is_string($music->composers)
                ? json_decode($music->composers, true)
                : ($music->composers ?? []);

            $proposal = MusicTrackShareProposal::create([
                'music_track_id'   => $music->id,
                'requested_by'     => $requester->id,
                'status'           => 'pending',
                'original_shares'  => $originalShares,
                'proposed_shares'  => $proposedComposers,
            ]);

            // ------------------------------------------------------------------
            // Identificar todos os participantes com conta (uploader + atuais + propostos)
            // ------------------------------------------------------------------
            $participantUserIds = collect();

            if ($music->uploaded_by) {
                $participantUserIds->push((int)$music->uploaded_by);
            }

            foreach ((array)$originalShares as $orig) {
                if (is_array($orig) && !empty($orig['id'])) {
                    $participantUserIds->push((int)$orig['id']);
                }
            }

            foreach ((array)$proposedComposers as $prop) {
                if (is_array($prop) && !empty($prop['id'])) {
                    $participantUserIds->push((int)$prop['id']);
                }
            }

            // Pivot relacional
            $pivotIds = $music->composersPivot()->pluck('users.id')->map(fn($id) => (int)$id);
            $uniqueUserIds = $participantUserIds->merge($pivotIds)->unique()->filter()->values();

            // Garantir que o próprio solicitante esteja na lista
            if (!$uniqueUserIds->contains($requester->id)) {
                $uniqueUserIds->push($requester->id);
            }

            // ------------------------------------------------------------------
            // Criar registros de aprovação para CADA participante.
            // Todos iniciam com status 'pending' (incluindo o solicitante).
            // ------------------------------------------------------------------
            foreach ($uniqueUserIds as $uId) {
                MusicTrackShareProposalApproval::create([
                    'proposal_id'  => $proposal->id,
                    'user_id'      => $uId,
                    'status'       => 'pending',   // Todos iniciam PENDENTES
                    'notes'        => null,
                    'responded_at' => null,
                ]);
            }

            // Registrar Log no histórico particular da música
            $requesterName = $requester->nome_artistico ?: $requester->name;
            MusicTrackChangeLog::create([
                'music_track_id' => $music->id,
                'user_id'        => $requester->id,
                'area'           => 'autorias',
                'action'         => 'proposal_created',
                'title'          => 'Solicitação de Alteração de Percentuais',
                'description'    => "Proposta de nova partilha de percentuais enviada por {$requesterName} aguardando aprovação conjunta de todos os participantes.",
                'old_values'     => ['composers' => $originalShares],
                'new_values'     => ['composers' => $proposedComposers],
            ]);

            // Se o solicitante for o único participante com conta na plataforma, aprova e aplica imediatamente
            if ($uniqueUserIds->count() <= 1) {
                $this->applyApprovedProposal($proposal);
            } else {
                // Disparar notificações nos 3 canais para todos os envolvidos
                try {
                    NotificationService::notifyShareProposalCreated($music, $proposal);
                } catch (\Throwable $e) {
                    Log::warning("Erro ao notificar criação de proposta de percentuais para música #{$music->id}: " . $e->getMessage());
                }
            }

            DB::commit();

            return $proposal->fresh(['requester', 'approvals.user']);
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Registra a resposta (aprovação ou rejeição com motivo) de um participante na proposta.
     */
    public function respondProposal(MusicTrackShareProposal $proposal, User $user, string $decision, ?string $reason = null): MusicTrackShareProposal
    {
        if ($proposal->status !== 'pending') {
            throw new \Exception("Esta proposta já foi finalizada ou cancelada.");
        }

        $approval = MusicTrackShareProposalApproval::where('proposal_id', $proposal->id)
            ->where('user_id', $user->id)
            ->first();

        if (!$approval) {
            throw new \Exception("Você não está registrado como participante com direito a voto nesta proposta.");
        }

        if (!in_array($decision, ['approved', 'rejected'])) {
            throw new \Exception("Decisão inválida. Escolha entre aprovar ou rejeitar.");
        }

        if ($decision === 'rejected' && empty(trim($reason ?? ''))) {
            throw new \Exception("Por favor, informe o motivo da rejeição da proposta.");
        }

        DB::beginTransaction();
        try {
            $approval->update([
                'status' => $decision,
                'notes' => $reason,
                'responded_at' => now(),
            ]);

            $music = $proposal->music;
            $userName = $user->nome_artistico ?: $user->name;

            if ($decision === 'rejected') {
                // Rejeição cancela a proposta imediatamente e preserva os percentuais anteriores
                $proposal->update([
                    'status' => 'rejected',
                    'rejected_by' => $user->id,
                    'rejection_reason' => $reason,
                ]);

                // Registrar Log da rejeição
                MusicTrackChangeLog::create([
                    'music_track_id' => $music->id,
                    'user_id' => $user->id,
                    'area' => 'autorias',
                    'action' => 'proposal_rejected',
                    'title' => 'Proposta de Percentuais Recusada',
                    'description' => "Proposta de alteração de percentuais recusada por {$userName}. Motivo: \"{$reason}\". A configuração anterior permanece vigente.",
                    'old_values' => ['composers' => $proposal->original_shares],
                    'new_values' => ['rejection_reason' => $reason, 'rejected_by' => $user->id],
                ]);

                DB::commit();

                // Notificar nos 3 canais
                try {
                    NotificationService::notifyShareProposalResolved($music, $proposal, 'rejected', $user, $reason);
                } catch (\Throwable $e) {
                    Log::warning("Erro ao notificar rejeição de proposta #{$proposal->id}: " . $e->getMessage());
                }

                return $proposal->fresh(['requester', 'rejectedBy', 'approvals.user']);
            }

            // Se aprovado, checar se todos os participantes aprovaram
            $allApprovals = $proposal->approvals()->get();
            $allApproved = $allApprovals->every(fn($a) => $a->status === 'approved');

            if ($allApproved) {
                $this->applyApprovedProposal($proposal);
            }

            DB::commit();

            return $proposal->fresh(['requester', 'rejectedBy', 'approvals.user']);
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Aplica efetivamente a proposta aprovada na música e atualiza o histórico e a pivot relacional.
     */
    private function applyApprovedProposal(MusicTrackShareProposal $proposal): void
    {
        $music = $proposal->music;
        $proposedShares = $proposal->proposed_shares;

        // Atualizar o JSON de compositores na música
        $music->update([
            'composers' => $proposedShares,
        ]);

        // Sincronizar tabela pivot relacional de compositores (music_track_composers)
        $syncData = [];
        foreach ($proposedShares as $c) {
            if (is_array($c) && !empty($c['id'])) {
                $syncData[(int)$c['id']] = [
                    'share' => (float)($c['share'] ?? 0),
                    'role' => $c['role'] ?? 'Compositor',
                ];
            }
        }
        $music->composersPivot()->sync($syncData);

        $proposal->update([
            'status' => 'approved',
            'applied_at' => now(),
        ]);

        // Registrar Log no histórico
        MusicTrackChangeLog::create([
            'music_track_id' => $music->id,
            'user_id' => $proposal->requested_by,
            'area' => 'autorias',
            'action' => 'proposal_applied',
            'title' => 'Nova Partilha de Percentuais Efetivada',
            'description' => "Aprovação conjunta concluída com sucesso! Os novos percentuais de direitos autorais foram registrados e entraram em vigor.",
            'old_values' => ['composers' => $proposal->original_shares],
            'new_values' => ['composers' => $proposedShares],
        ]);

        // Disparar notificações nos 3 canais de sucesso
        try {
            NotificationService::notifyShareProposalResolved($music, $proposal, 'approved');
        } catch (\Throwable $e) {
            Log::warning("Erro ao notificar aprovação de proposta #{$proposal->id}: " . $e->getMessage());
        }
    }
}
