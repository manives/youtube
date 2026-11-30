<?php

namespace App\Http\Controllers\Webhook;

use App\Http\Controllers\Controller;
use App\Models\PublicationCampaign;
use App\Models\PublicationDispatch;
use App\Models\SocialConnection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ZernioWebhookController extends Controller
{
    /**
     * Recebe eventos de Webhook enviados pela Zernio.
     * POST /api/webhooks/zernio
     */
    public function handle(Request $request)
    {
        $event = $request->header('X-Zernio-Event') 
            ?? $request->input('event') 
            ?? $request->input('type') 
            ?? '';

        $payload = $request->all();

        Log::info("Zernio Webhook recebido [{$event}]:", [
            'event'   => $event,
            'eventId' => $request->header('X-Zernio-Event-Id'),
        ]);

        try {
            switch ($event) {
                case 'post.published':
                case 'post.platform.published':
                    $this->handlePostPublished($payload);
                    break;

                case 'post.failed':
                case 'post.platform.failed':
                    $this->handlePostFailed($payload);
                    break;

                case 'post.cancelled':
                    $this->handlePostCancelled($payload);
                    break;

                case 'account.disconnected':
                case 'account.restricted':
                    $this->handleAccountDisconnected($payload);
                    break;

                case 'account.connected':
                    $this->handleAccountConnected($payload);
                    break;

                case 'account.recovered':
                    $this->handleAccountRecovered($payload);
                    break;

                default:
                    Log::info("Zernio Webhook evento não tratado: {$event}");
                    break;
            }
        } catch (\Throwable $e) {
            Log::error("Erro processando webhook Zernio [{$event}]: " . $e->getMessage());
        }

        return response()->json(['received' => true]);
    }

    protected function handlePostPublished(array $payload)
    {
        $postId = $payload['post']['_id'] 
            ?? $payload['postId'] 
            ?? $payload['data']['post']['_id'] 
            ?? null;

        if (!$postId) return;

        $dispatches = PublicationDispatch::where('zernio_post_id', $postId)->get();
        foreach ($dispatches as $dispatch) {
            $dispatch->update([
                'status'       => 'published',
                'published_at' => now(),
            ]);
            $this->updateCampaignStatus($dispatch->campaign_id);
        }
    }

    protected function handlePostFailed(array $payload)
    {
        $postId = $payload['post']['_id'] 
            ?? $payload['postId'] 
            ?? $payload['data']['post']['_id'] 
            ?? null;

        if (!$postId) return;

        $errorMessage = $payload['error'] 
            ?? $payload['reason'] 
            ?? $payload['platform']['error'] 
            ?? 'Publicação falhou no destino social.';

        $dispatches = PublicationDispatch::where('zernio_post_id', $postId)->get();
        foreach ($dispatches as $dispatch) {
            $dispatch->update([
                'status'        => 'failed',
                'error_message' => is_string($errorMessage) ? $errorMessage : json_encode($errorMessage),
            ]);
            $this->updateCampaignStatus($dispatch->campaign_id);
        }
    }

    protected function handlePostCancelled(array $payload)
    {
        $postId = $payload['post']['_id'] 
            ?? $payload['postId'] 
            ?? null;

        if (!$postId) return;

        $dispatches = PublicationDispatch::where('zernio_post_id', $postId)->get();
        foreach ($dispatches as $dispatch) {
            $dispatch->update([
                'status'        => 'cancelled_by_user',
                'error_message' => 'Postagem cancelada na Plataforma.',
            ]);
            $this->updateCampaignStatus($dispatch->campaign_id);
        }
    }

    protected function handleAccountDisconnected(array $payload)
    {
        $accountId = $payload['account']['_id'] 
            ?? $payload['accountId'] 
            ?? null;

        if (!$accountId) return;

        $connections = SocialConnection::where('zernio_account_id', $accountId)->get();
        foreach ($connections as $conn) {
            $conn->update([
                'status'               => 'expired_token',
                'auto_publish_enabled' => false,
            ]);

            // Cancelar envios queued pendentes
            PublicationDispatch::where('connection_id', $conn->id)
                ->where('status', 'queued')
                ->update([
                    'status'        => 'cancelled_by_user',
                    'error_message' => 'Token expirado ou conta desconectada da Plataforma.',
                ]);
        }
    }

    protected function handleAccountRecovered(array $payload)
    {
        $accountId = $payload['account']['_id'] 
            ?? $payload['accountId'] 
            ?? null;

        if (!$accountId) return;

        $connections = SocialConnection::where('zernio_account_id', $accountId)
            ->where('status', 'expired_token')
            ->get();

        $zernio = app(\App\Services\ZernioService::class);
        $socialController = app(\App\Http\Controllers\SocialConnectionController::class);

        foreach ($connections as $conn) {
            $conn->update([
                'status'               => 'active',
                'auto_publish_enabled' => true,
            ]);

            $socialController->rearmScheduledPublicationsForConnection($conn, $zernio);
        }
    }

    protected function handleAccountConnected(array $payload)
    {
        $profileId = $payload['profileId'] 
            ?? $payload['data']['profileId'] 
            ?? $payload['account']['profileId'] 
            ?? null;

        if (!$profileId) return;

        $conn = SocialConnection::where('zernio_profile_id', $profileId)->first();
        $user = $conn ? $conn->user : null;

        if (!$user) {
            $extId = $payload['externalId'] ?? $payload['data']['externalId'] ?? null;
            if ($extId && str_starts_with($extId, 'user_')) {
                $userId = (int) substr($extId, 5);
                $user = \App\Models\User::find($userId);
            }
        }

        if ($user) {
            $zernio = app(\App\Services\ZernioService::class);
            $role = $user->activeRoles()->first()?->slug ?? 'compositor';
            $zernio->handleOAuthCallback($user, [], $role);
            Log::info("Zernio Webhook: conta sincronizada via account.connected para o usuário #{$user->id}");
        }
    }

    protected function updateCampaignStatus(int $campaignId)
    {
        $campaign = PublicationCampaign::with('dispatches')->find($campaignId);
        if (!$campaign) return;

        $metrics = $campaign->metrics;
        if ($metrics['queued'] > 0) {
            return; // Ainda tem envios na fila
        }

        if ($metrics['failed'] === 0) {
            $campaign->update(['status' => 'completed']);
        } elseif ($metrics['published'] > 0) {
            $campaign->update(['status' => 'partial_failure']);
        } else {
            $campaign->update(['status' => 'failed']);
        }
    }
}
