<?php

namespace App\Http\Controllers;

use App\Models\PublicationCampaign;
use App\Models\PublicationDispatch;
use App\Models\SocialConnection;
use App\Services\ZernioService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SocialConnectionController extends Controller
{
    /**
     * Tela dedicada "Minhas Redes Sociais" (Conexões & Publicação).
     * GET /escritorio-virtual/redes-sociais
     */
    public function index(Request $request, ZernioService $zernio)
    {
        $user = $request->user();
        if (!$user) {
            return redirect()->route('login');
        }

        if (!$user->hasRole('super-admin') && !$user->hasRole('admin')) {
            abort(403, 'Acesso exclusivo para administradores e super administradores.');
        }

        // Auto-sincronizar contas da Zernio caso haja novas autorizações ou alterações
        if ($zernio->isConfigured()) {
            try {
                $activeRole = session('active_role') ?? $request->cookie('active_role') ?? $user->activeRoles()->first()?->slug ?? 'superadmin';
                $zernio->handleOAuthCallback($user, [], $activeRole);
            } catch (\Throwable $e) {
                Log::warning('Auto-sincronização Zernio no index falhou silenciosamente: ' . $e->getMessage());
            }
        }

        $connections = SocialConnection::where('user_id', $user->id)
            ->where('status', '!=', 'revoked')
            ->orderBy('created_at', 'desc')
            ->get();

        $connectionIds = $connections->pluck('id');
        $dispatches = PublicationDispatch::with([
            'campaign:id,title,caption,media_urls,created_at',
            'connection:id,platform,profile_handle,profile_avatar_url'
        ])
            ->whereIn('connection_id', $connectionIds)
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return \Inertia\Inertia::render('DashboardV2/Social/Index', [
            'socialConnections' => $connections,
            'dispatches'        => $dispatches,
        ]);
    }

    /**
     * Lista as contas conectadas do usuário logado.
     * GET /api/social-connections/me
     */
    public function me(Request $request, ZernioService $zernio)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['message' => 'Não autenticado'], 401);
        }

        $hasConnections = SocialConnection::where('user_id', $user->id)->exists();
        $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

        // Sincroniza apenas para o dono da integração ou administradores
        if ($zernio->isConfigured() && ($isAdmin || $hasConnections)) {
            try {
                $activeRole = session('active_role') ?? $request->cookie('active_role') ?? $user->activeRoles()->first()?->slug ?? 'compositor';
                $zernio->handleOAuthCallback($user, [], $activeRole);
            } catch (\Throwable $e) {
                Log::warning('Auto-sincronização Zernio no me() falhou: ' . $e->getMessage());
            }
        }

        $connections = SocialConnection::where('user_id', $user->id)
            ->where('status', '!=', 'revoked')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'connections' => $connections,
        ]);
    }

    /**
     * Retorna a URL de autorização da Zernio.
     * POST /api/social-connections/connect
     */
    public function connect(Request $request, ZernioService $zernio)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['message' => 'Não autenticado'], 401);
        }

        $platform = (string) $request->input('platform', 'instagram');
        $allowedPlatforms = ['instagram', 'tiktok', 'facebook', 'twitter', 'youtube', 'linkedin', 'threads', 'pinterest'];
        if (!in_array($platform, $allowedPlatforms, true)) {
            $platform = 'instagram';
        }

        $returnTo = (string) $request->input('return_to', '/escritorio');

        if (!$zernio->isConfigured()) {
            return response()->json([
                'message' => 'O serviço de integração com redes sociais ainda não foi configurado no servidor (ZERNIO_API_KEY ausente no .env). Por favor, informe ao suporte.',
            ], 500);
        }

        // URL absoluta de callback do nosso app
        $redirectUrl = route('social-connections.callback', [
            'return_to' => $returnTo,
            'platform'  => $platform,
        ]);

        try {
            $result = $zernio->generateConnectUrl($user, $redirectUrl, $platform);

            return response()->json([
                'authUrl'   => $result['authUrl'],
                'state'     => $result['state'],
                'platform'  => $platform,
                'profileId' => $result['profileId'],
            ]);
        } catch (\Throwable $e) {
            Log::error('Erro ao conectar rede social Zernio: ' . $e->getMessage(), [
                'user_id'  => $user->id,
                'platform' => $platform,
            ]);

            $rawMsg = $e->getMessage();
            if (str_contains($rawMsg, 'Add a payment method to connect more than 2 accounts')) {
                $friendlyMsg = 'Você atingiu o limite de 2 contas conectadas permitido no plano da plataforma (Zernio). Para conectar uma nova rede social, desconecte uma das contas ativas no painel ou adicione uma forma de pagamento na Zernio.';
            } else {
                $friendlyMsg = 'Não foi possível gerar a autorização da Plataforma: ' . $rawMsg;
            }

            return response()->json([
                'message' => $friendlyMsg,
            ], 500);
        }
    }

    /**
     * Processa o retorno do OAuth e redireciona de volta ao painel do usuário.
     * GET /api/social-connections/callback
     */
    public function callback(Request $request, ZernioService $zernio)
    {
        $user = $request->user();
        $returnTo = $request->input('return_to', '/escritorio');

        if (!$user) {
            return redirect()->route('login');
        }

        // Se a plataforma ou Zernio reportou erro
        if ($request->filled('error')) {
            $errorDesc = $request->input('error_description', $request->input('error'));
            Log::warning('Zernio OAuth callback error: ' . $errorDesc);
            return redirect($returnTo)->with('error', 'Falha ao autorizar rede social: ' . $errorDesc);
        }

        $activeRole = session('active_role') ?? $request->cookie('active_role') ?? $user->activeRoles()->first()?->slug ?? 'compositor';
        if ($activeRole === 'super-admin') {
            $activeRole = 'superadmin';
        }

        try {
            $syncedConnections = $zernio->handleOAuthCallback($user, $request->all(), $activeRole);

            $totalRearmed = 0;
            foreach ($syncedConnections as $syncedConn) {
                if ($syncedConn instanceof SocialConnection) {
                    $stats = $this->rearmScheduledPublicationsForConnection($syncedConn, $zernio);
                    $totalRearmed += $stats['rearmed_count'];
                }
            }

            $successMsg = 'Rede social conectada com sucesso!';
            if ($totalRearmed > 0) {
                $successMsg .= " {$totalRearmed} publicação(ões) agendada(s) reativada(s).";
            }

            return redirect($returnTo)->with('success', $successMsg);
        } catch (\Throwable $e) {
            Log::error('Erro ao sincronizar callback OAuth Zernio: ' . $e->getMessage());
            return redirect($returnTo)->with('error', 'Erro ao finalizar conexão social: ' . $e->getMessage());
        }
    }

    /**
     * Alterna auto_publish_enabled (true/false).
     * Se desativado, cancela imediatamente qualquer publication_dispatches com status queued.
     * PATCH /api/social-connections/:id/toggle
     */
    public function toggle(Request $request, $id, ZernioService $zernio)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['message' => 'Não autenticado'], 401);
        }

        $connection = SocialConnection::where('id', $id)
            ->where(function ($q) use ($user) {
                if (!$user->hasRole('admin') && !$user->hasRole('super-admin')) {
                    $q->where('user_id', $user->id);
                }
            })
            ->firstOrFail();

        $newState = $request->has('auto_publish_enabled')
            ? filter_var($request->input('auto_publish_enabled'), FILTER_VALIDATE_BOOLEAN)
            : !$connection->auto_publish_enabled;

        $connection->auto_publish_enabled = $newState;
        $connection->save();

        $cancelledCount = 0;
        $rearmedCount = 0;

        if (!$newState) {
            // Cancelar imediatamente qualquer publication_dispatches com status queued dessa conexão
            $queuedDispatches = PublicationDispatch::where('connection_id', $connection->id)
                ->where('status', 'queued')
                ->get();

            foreach ($queuedDispatches as $dispatch) {
                $dispatch->update([
                    'status'        => 'cancelled_by_user',
                    'error_message' => 'Publicação automática desativada pelo usuário.',
                ]);
                $cancelledCount++;

                if ($dispatch->zernio_post_id) {
                    $zernio->cancelPost($dispatch->zernio_post_id);
                }
            }
        } else {
            // Reativar publicações agendadas futuras que ainda não expiraram
            $stats = $this->rearmScheduledPublicationsForConnection($connection, $zernio);
            $rearmedCount = $stats['rearmed_count'];
        }

        $message = $newState
            ? ($rearmedCount > 0 
                ? "Publicação automatizada ativada com sucesso! {$rearmedCount} publicação(ões) agendada(s) reativada(s)."
                : 'Publicação automatizada ativada com sucesso!')
            : "Publicação automatizada pausada. {$cancelledCount} envio(s) pendente(s) cancelado(s).";

        return response()->json([
            'success'              => true,
            'connection'           => $connection,
            'cancelled_dispatches' => $cancelledCount,
            'rearmed_dispatches'   => $rearmedCount,
            'message'              => $message,
        ]);
    }

    /**
     * Revoga a conexão na Zernio, marca status = 'revoked', preenche revoked_at e cancela envios queued.
     * DELETE /api/social-connections/:id
     */
    public function destroy(Request $request, $id, ZernioService $zernio)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['message' => 'Não autenticado'], 401);
        }

        $connection = SocialConnection::where('id', $id)
            ->where(function ($q) use ($user) {
                if (!$user->hasRole('admin') && !$user->hasRole('super-admin')) {
                    $q->where('user_id', $user->id);
                }
            })
            ->firstOrFail();

        // 1. Desconectar na Zernio
        if ($connection->zernio_account_id) {
            $zernio->disconnectAccount($connection->zernio_account_id);
        }

        // 2. Atualizar registro local
        $connection->update([
            'status'               => 'revoked',
            'auto_publish_enabled' => false,
            'revoked_at'           => now(),
        ]);

        // 3. Cancelar todos os envios queued pendentes dessa conexão
        $queuedDispatches = PublicationDispatch::where('connection_id', $connection->id)
            ->where('status', 'queued')
            ->get();

        $cancelledCount = 0;
        foreach ($queuedDispatches as $dispatch) {
            $dispatch->update([
                'status'        => 'cancelled_by_user',
                'error_message' => 'Conta desconectada pelo usuário.',
            ]);
            $cancelledCount++;

            if ($dispatch->zernio_post_id) {
                $zernio->cancelPost($dispatch->zernio_post_id);
            }
        }

        return response()->json([
            'success'              => true,
            'cancelled_dispatches' => $cancelledCount,
            'message'              => 'Conta de rede social desconectada com sucesso.',
        ]);
    }

    /**
     * Reativa e reagenda na Zernio as publicações agendadas futuras (que ainda não expiraram)
     * quando uma conta é reconectada ou quando a publicação automática é reativada.
     *
     * Regras:
     * 1. Publicações cuja data agendada (scheduled_for) AINDA NÃO EXPIROU (scheduled_for > now()) são reagendadas na Zernio e voltam para status 'queued'.
     * 2. Publicações cuja data agendada JÁ EXPIROU (scheduled_for <= now()) permanecem canceladas com mensagem de que a data expirou durante o período desconectado.
     * 3. Campanhas ativas no futuro criadas enquanto a conta esteve desconectada que tenham como alvo o usuário/papel também são agendadas.
     *
     * @param SocialConnection $connection
     * @param ZernioService $zernio
     * @return array ['rearmed_count' => int, 'expired_count' => int]
     */
    public function rearmScheduledPublicationsForConnection(SocialConnection $connection, ZernioService $zernio): array
    {
        $rearmedCount = 0;
        $expiredCount = 0;

        // Se a conta não estiver ativa ou com publicação automática desabilitada, nada a rearmar
        if ($connection->status !== 'active' || !$connection->auto_publish_enabled || !$connection->zernio_account_id) {
            return ['rearmed_count' => 0, 'expired_count' => 0];
        }

        // 1. Localizar dispatches existentes associados a este usuário e plataforma que estejam cancelados ou com falha
        $existingDispatches = PublicationDispatch::with('campaign')
            ->where(function ($q) use ($connection) {
                $q->where('connection_id', $connection->id)
                  ->orWhereHas('connection', function ($cq) use ($connection) {
                      $cq->where('user_id', $connection->user_id)
                         ->where('platform', $connection->platform);
                  });
            })
            ->whereIn('status', ['cancelled_by_user', 'failed'])
            ->get();

        foreach ($existingDispatches as $dispatch) {
            $campaign = $dispatch->campaign;
            if (!$campaign || !$campaign->scheduled_for) {
                continue;
            }

            // Se a data agendada já expirou no passado
            if ($campaign->scheduled_for->isPast()) {
                $dispatch->update([
                    'error_message' => 'Data agendada expirou enquanto a conta esteve desconectada.',
                ]);
                $expiredCount++;
                continue;
            }

            // A data ainda é futura: reagendar na Zernio!
            try {
                $personalizedCaption = self::interpolateCaption($campaign->caption, $connection);

                $postData = [
                    'caption'      => $personalizedCaption,
                    'platforms'    => [
                        [
                            'platform'  => $connection->platform,
                            'accountId' => $connection->zernio_account_id,
                        ]
                    ],
                    'mediaUrls'    => $campaign->media_urls ?? [],
                    'scheduledFor' => $campaign->scheduled_for,
                ];

                $zernioResult = $zernio->publishPost($postData);
                $zernioPostId = $zernioResult['post']['_id'] 
                    ?? $zernioResult['data']['post']['_id'] 
                    ?? $zernioResult['_id'] 
                    ?? null;

                $dispatch->update([
                    'connection_id'  => $connection->id,
                    'zernio_post_id' => $zernioPostId,
                    'status'         => 'queued',
                    'error_message'  => null,
                ]);

                if ($campaign->status !== 'scheduled') {
                    $campaign->update(['status' => 'scheduled']);
                }

                $rearmedCount++;
            } catch (\Throwable $e) {
                Log::error("Erro ao reagendar post Zernio para conexão #{$connection->id} na campanha #{$campaign->id}: " . $e->getMessage());
                $dispatch->update([
                    'connection_id'  => $connection->id,
                    'status'         => 'failed',
                    'error_message'  => 'Erro ao reagendar: ' . $e->getMessage(),
                ]);
            }
        }

        // 2. Incluir em campanhas agendadas futuras criadas enquanto a conta estava desconectada
        $handledCampaignIds = $existingDispatches->pluck('campaign_id')->all();

        $futureCampaigns = PublicationCampaign::where('scheduled_for', '>', now())
            ->whereIn('status', ['scheduled', 'processing', 'partial_failure'])
            ->whereNotIn('id', $handledCampaignIds)
            ->whereDoesntHave('dispatches', function ($q) use ($connection) {
                $q->where('connection_id', $connection->id);
            })
            ->get();

        foreach ($futureCampaigns as $campaign) {
            $isEligible = false;

            if ($campaign->target_type === 'all_authorized') {
                $isEligible = true;
            } elseif ($campaign->target_type === 'by_roles') {
                $roles = (array) ($campaign->target_roles ?? []);
                $expandedRoles = [];
                foreach ($roles as $r) {
                    $expandedRoles[] = $r;
                    if ($r === 'superadmin') $expandedRoles[] = 'super-admin';
                    if ($r === 'super-admin') $expandedRoles[] = 'superadmin';
                }
                if (in_array($connection->user_role, $expandedRoles, true)) {
                    $isEligible = true;
                }
            }

            if ($isEligible) {
                try {
                    $personalizedCaption = self::interpolateCaption($campaign->caption, $connection);

                    $postData = [
                        'caption'      => $personalizedCaption,
                        'platforms'    => [
                            [
                                'platform'  => $connection->platform,
                                'accountId' => $connection->zernio_account_id,
                            ]
                        ],
                        'mediaUrls'    => $campaign->media_urls ?? [],
                        'scheduledFor' => $campaign->scheduled_for,
                    ];

                    $zernioResult = $zernio->publishPost($postData);
                    $zernioPostId = $zernioResult['post']['_id'] 
                        ?? $zernioResult['data']['post']['_id'] 
                        ?? $zernioResult['_id'] 
                        ?? null;

                    PublicationDispatch::create([
                        'campaign_id'   => $campaign->id,
                        'connection_id' => $connection->id,
                        'zernio_post_id'=> $zernioPostId,
                        'status'        => 'queued',
                    ]);

                    $rearmedCount++;
                } catch (\Throwable $e) {
                    Log::error("Erro ao incluir conexão #{$connection->id} na campanha futura #{$campaign->id}: " . $e->getMessage());
                }
            }
        }

        return [
            'rearmed_count' => $rearmedCount,
            'expired_count' => $expiredCount,
        ];
    }

    /**
     * Interpolação de variáveis dinâmicas na legenda.
     */
    public static function interpolateCaption(string $caption, SocialConnection $conn): string
    {
        $userName = $conn->user ? ($conn->user->name ?: 'Compositor') : 'Compositor';
        $userHandle = $conn->profile_handle ?: '@usuario';
        $artistico = $conn->user?->artistico ?: $userName;

        return str_replace(
            ['{{nome}}', '{{handle}}', '{{usuario}}', '{{artistico}}', '{{plataforma}}'],
            [$userName, $userHandle, $userHandle, $artistico, ucfirst($conn->platform)],
            $caption
        );
    }

    /**
     * Confirma que a postagem foi excluída manualmente no aplicativo da rede social.
     * POST /api/social-connections/dispatches/{id}/confirm-manual-deletion
     */
    public function confirmManualDeletion(Request $request, $id)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['message' => 'Não autenticado'], 401);
        }

        $dispatch = PublicationDispatch::with(['connection', 'campaign'])->findOrFail($id);

        $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');
        if (!$isAdmin && $dispatch->connection?->user_id !== $user->id) {
            return response()->json(['message' => 'Não autorizado para alterar este disparo.'], 403);
        }

        $dispatch->update([
            'status'                       => 'unpublished',
            'manual_deletion_confirmed_at' => now(),
            'error_message'                => 'Exclusão manual confirmada no aplicativo pelo ' . ($isAdmin ? 'administrador' : 'usuário') . '.',
        ]);

        // Recalcular status da campanha
        $campaign = $dispatch->campaign;
        if ($campaign) {
            $freshDispatches = $campaign->dispatches()->get();
            $hasManualRequired = $freshDispatches->where('status', 'manual_deletion_required')->isNotEmpty();
            $hasActivePublished = $freshDispatches->where('status', 'published')->isNotEmpty();
            $hasQueued = $freshDispatches->where('status', 'queued')->isNotEmpty();

            if (!$hasManualRequired && !$hasActivePublished && !$hasQueued) {
                if ($freshDispatches->where('status', 'unpublished')->isNotEmpty()) {
                    $campaign->update(['status' => 'unpublished']);
                } elseif ($freshDispatches->where('status', 'cancelled_by_user')->isNotEmpty()) {
                    $campaign->update(['status' => 'cancelled']);
                }
            }
        }

        return response()->json([
            'success'  => true,
            'message'  => 'Exclusão manual confirmada com sucesso! O registro foi atualizado.',
            'dispatch' => $dispatch->fresh(['connection', 'campaign']),
        ]);
    }

    /**
     * Valida um identificador (@handle ou URL) para uma rede social suportada pela Zernio.
     * POST /api/social/validate-handle
     */
    public function validateHandle(Request $request)
    {
        $platform = (string) $request->input('platform', 'instagram');
        $handle = (string) $request->input('handle', '');

        $result = \App\Services\SocialPlatformService::validateHandle($platform, $handle);

        return response()->json($result);
    }

    /**
     * Retorna a lista completa de todas as redes sociais suportadas pela Zernio com regras.
     * GET /api/social/supported-platforms
     */
    public function supportedPlatforms()
    {
        return response()->json([
            'success'   => true,
            'platforms' => array_values(\App\Services\SocialPlatformService::getSupportedPlatforms()),
        ]);
    }
}
