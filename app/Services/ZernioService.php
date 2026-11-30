<?php

namespace App\Services;

use App\Models\SocialConnection;
use App\Models\User;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ZernioService
{
    protected string $apiKey;
    protected string $baseUrl;

    public function __construct()
    {
        $this->apiKey = (string) config('services.zernio.api_key', env('ZERNIO_API_KEY', ''));
        $this->baseUrl = rtrim((string) config('services.zernio.base_url', 'https://zernio.com/api/v1'), '/');
    }

    /**
     * Verifica se a chave de API da Zernio está devidamente configurada.
     */
    public function isConfigured(): bool
    {
        return !empty($this->apiKey);
    }

    /**
     * Instância do cliente HTTP configurado com Bearer Token.
     */
    protected function client(): PendingRequest
    {
        return Http::withToken($this->apiKey)
            ->baseUrl($this->baseUrl)
            ->acceptJson()
            ->timeout(20);
    }

    /**
     * Obtém ou cria o perfil na Zernio para isolar/organizar as contas do usuário.
     */
    public function getOrCreateProfile(User $user): array
    {
        // 0. Se o usuário já tiver um zernio_profile_id salvo em qualquer conexão anterior
        $existingProfileId = SocialConnection::where('user_id', $user->id)
            ->whereNotNull('zernio_profile_id')
            ->value('zernio_profile_id');

        if ($existingProfileId) {
            try {
                $profileRes = $this->client()->get("/profiles/{$existingProfileId}");
                if ($profileRes->successful() && $profileRes->json('profile')) {
                    return $profileRes->json('profile');
                }
                return ['_id' => $existingProfileId, 'name' => $user->name];
            } catch (\Throwable $e) {
                Log::warning("Erro ao buscar profile existente {$existingProfileId}: " . $e->getMessage());
            }
        }

        $externalId = 'user_' . $user->id;

        try {
            // 1. Tentar encontrar exclusivamente pelo externalId deste usuário
            $res = $this->client()->get('/profiles', ['externalId' => $externalId]);
            if ($res->successful() && !empty($res->json('profiles'))) {
                foreach ($res->json('profiles') as $p) {
                    if (($p['externalId'] ?? null) === $externalId) {
                        return $p;
                    }
                }
            }

            // 2. Criar novo perfil exclusivo para este usuário
            $createRes = $this->client()->post('/profiles', [
                'name'       => $user->name ?: ('Usuário #' . $user->id),
                'externalId' => $externalId,
            ]);

            if ($createRes->successful() && $createRes->json('profile')) {
                return $createRes->json('profile');
            }

            // 3. Se deu conflito 409 (já existe), recuperar ID
            if ($createRes->status() === 409 && $createRes->json('details.existingProfileId')) {
                $existingId = $createRes->json('details.existingProfileId');
                $profileRes = $this->client()->get("/profiles/{$existingId}");
                if ($profileRes->successful() && $profileRes->json('profile')) {
                    return $profileRes->json('profile');
                }
                return ['_id' => $existingId, 'name' => $user->name];
            }
        } catch (\Throwable $e) {
            Log::error('Erro ao obter/criar profile na Zernio: ' . $e->getMessage(), [
                'user_id' => $user->id,
            ]);
        }

        return ['_id' => null];
    }

    /**
     * Inicia o fluxo OAuth da Zernio gerando a URL de autorização.
     */
    public function generateConnectUrl(User $user, string $redirectUrl, string $platform = 'instagram'): array
    {
        if (!$this->isConfigured()) {
            throw new \RuntimeException('A chave de API da Zernio (ZERNIO_API_KEY) não está configurada no ambiente (.env).');
        }

        $profile = $this->getOrCreateProfile($user);
        $profileId = $profile['_id'] ?? null;

        $queryParams = [
            'redirect_url' => $redirectUrl,
        ];

        if ($profileId) {
            $queryParams['profileId'] = $profileId;
        }

        $endpoint = "/connect/{$platform}";
        $response = $this->client()->get($endpoint, $queryParams);

        if (!$response->successful()) {
            Log::error("Zernio generateConnectUrl falhou ({$response->status()}): " . $response->body(), [
                'user_id'   => $user->id,
                'platform'  => $platform,
                'profileId' => $profileId,
            ]);
            throw new \RuntimeException('Não foi possível gerar o link de conexão da rede social na Plataforma: ' . ($response->json('error') ?? $response->body()));
        }

        $data = $response->json();

        return [
            'authUrl'   => $data['authUrl'] ?? null,
            'state'     => $data['state'] ?? null,
            'profileId' => $profileId,
            'platform'  => $platform,
        ];
    }

    /**
     * Processa o retorno do OAuth e salva/atualiza a conexão localmente.
     */
    public function handleOAuthCallback(User $user, array $params = [], ?string $activeRole = null): array
    {
        $profile = $this->getOrCreateProfile($user);
        $profileId = $profile['_id'] ?? null;

        // Se veio code & state manual para concluir
        if (!empty($params['code']) && !empty($params['state']) && !empty($params['platform'])) {
            try {
                $this->client()->post("/connect/{$params['platform']}", [
                    'code'      => $params['code'],
                    'state'     => $params['state'],
                    'profileId' => $profileId,
                ]);
            } catch (\Throwable $e) {
                Log::warning('Zernio manual complete warning: ' . $e->getMessage());
            }
        }

        // Buscar contas conectadas na Zernio exclusivamente para esse profileId
        if (empty($profileId)) {
            return [];
        }

        $accountsRes = $this->client()->get('/accounts', ['profileId' => $profileId]);
        if (!$accountsRes->successful()) {
            return [];
        }

        $accounts = $accountsRes->json('accounts') ?? [];
        $synced = [];

        $roleToSave = $activeRole ?: ($user->roles()->first()?->slug ?? 'compositor');
        // Normalizar caso seja super-admin
        if ($roleToSave === 'super-admin') {
            $roleToSave = 'superadmin';
        }

        $existingConnections = SocialConnection::where('user_id', $user->id)->get();
        $remoteAccountIds = [];

        foreach ($accounts as $acc) {
            $accountId = $acc['_id'] ?? $acc['id'] ?? null;
            if (!$accountId) {
                continue;
            }

            $remoteAccountIds[] = $accountId;
            $rawHandle = $acc['username'] ?? $acc['displayName'] ?? ($user->name ?: 'usuario');
            $handle = str_starts_with($rawHandle, '@') ? $rawHandle : '@' . $rawHandle;

            $existing = $existingConnections->firstWhere('zernio_account_id', $accountId);

            $data = [
                'user_role'          => $roleToSave,
                'zernio_profile_id'  => $profileId,
                'platform'           => $acc['platform'] ?? 'instagram',
                'profile_handle'     => $handle,
                'profile_avatar_url' => $acc['profilePicture'] ?? null,
                'status'             => 'active',
                'revoked_at'         => null,
            ];

            if (!$existing) {
                $conn = SocialConnection::create(array_merge($data, [
                    'user_id'              => $user->id,
                    'zernio_account_id'    => $accountId,
                    'auto_publish_enabled' => true,
                    'connected_at'         => now(),
                ]));
            } else {
                $conn = $existing;
                $conn->update($data);
            }

            $synced[] = $conn;
        }

        // Se há contas remotas retornadas, revogar conexões locais ativas que não estão mais na Zernio
        if (!empty($remoteAccountIds)) {
            foreach ($existingConnections as $localConn) {
                if ($localConn->status === 'active' && !in_array($localConn->zernio_account_id, $remoteAccountIds, true)) {
                    $localConn->update([
                        'status'               => 'revoked',
                        'auto_publish_enabled' => false,
                        'revoked_at'           => now(),
                    ]);
                }
            }
        }

        return $synced;
    }

    /**
     * Revoga a conexão da conta na Zernio.
     */
    public function disconnectAccount(string $zernioAccountId): bool
    {
        try {
            $response = $this->client()->delete("/accounts/{$zernioAccountId}");
            if ($response->successful() || $response->status() === 404) {
                return true;
            }

            Log::warning("Zernio disconnectAccount status {$response->status()}: " . $response->body());
            return false;
        } catch (\Throwable $e) {
            Log::error('Erro ao desconectar conta na Zernio: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Dispara ou agenda uma publicação na Zernio.
     */
    public function publishPost(array $data): array
    {
        $caption = (string) ($data['caption'] ?? $data['content'] ?? '');
        $payload = [
            'content' => $caption,
        ];

        // Agendamento ou publicação imediata
        if (!empty($data['scheduledFor'])) {
            $scheduled = $data['scheduledFor'];
            $payload['scheduledFor'] = is_string($scheduled) ? $scheduled : (method_exists($scheduled, 'toIso8601String') ? $scheduled->toIso8601String() : date('c', strtotime($scheduled)));
            $payload['publishNow'] = false;
        } else {
            $payload['publishNow'] = true;
        }

        // Plataformas / contas alvo
        if (!empty($data['platforms']) && is_array($data['platforms'])) {
            $payload['platforms'] = $data['platforms'];
        } elseif (!empty($data['accountIds'])) {
            $accountIds = (array) $data['accountIds'];
            $connections = SocialConnection::whereIn('zernio_account_id', $accountIds)->get();

            $platforms = [];
            foreach ($accountIds as $accId) {
                $conn = $connections->firstWhere('zernio_account_id', $accId);
                $platforms[] = [
                    'platform'  => $conn ? $conn->platform : 'instagram',
                    'accountId' => $accId,
                ];
            }
            $payload['platforms'] = $platforms;
        }

        // Mídias
        if (!empty($data['mediaUrls']) && is_array($data['mediaUrls'])) {
            $mediaItems = [];
            foreach ($data['mediaUrls'] as $url) {
                if (!is_string($url) || trim($url) === '') {
                    continue;
                }
                $cleanUrl = $this->ensurePublicMediaUrl(trim($url));
                $ext = strtolower(pathinfo(parse_url($cleanUrl, PHP_URL_PATH) ?? '', PATHINFO_EXTENSION));
                $type = in_array($ext, ['mp4', 'mov', 'avi', 'webm', 'm4v']) ? 'video' : 'image';
                $mediaItems[] = [
                    'type' => $type,
                    'url'  => $cleanUrl,
                ];
            }
            if (!empty($mediaItems)) {
                $payload['mediaItems'] = $mediaItems;
            }
        }

        $response = $this->client()->post('/posts', $payload);

        if (!$response->successful()) {
            $errorMsg = $response->json('error') ?? $response->json('message') ?? $response->body();
            Log::error("Zernio publishPost falhou ({$response->status()}): " . $response->body(), [
                'payload' => $payload,
            ]);
            throw new \RuntimeException('Erro ao publicar pela Plataforma: ' . $errorMsg);
        }

        return $response->json();
    }

    /**
     * Consulta os detalhes de um post na Zernio (incluindo status nas plataformas e platformPostUrl).
     */
    public function getPost(string $postId): ?array
    {
        try {
            $response = $this->client()->get("/posts/{$postId}");
            if ($response->successful()) {
                return $response->json('post') ?? $response->json();
            }
            return null;
        } catch (\Throwable $e) {
            Log::warning("Erro ao consultar post Zernio {$postId}: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Cancela um post agendado na Zernio caso ainda não tenha sido publicado.
     */
    public function cancelPost(string $postId): bool
    {
        try {
            $res = $this->client()->delete("/posts/{$postId}");
            return $res->successful() || $res->status() === 404;
        } catch (\Throwable $e) {
            Log::warning("Erro ao cancelar post Zernio {$postId}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Remove / despublica um post já publicado nas redes sociais via Zernio API.
     * Caso o post ainda não tenha sido publicado (ex: agendado ou pendente), efetua o cancelamento.
     */
    public function unpublishPost(string $postId, ?string $platform = null): array
    {
        try {
            $payload = [];
            if ($platform) {
                $payload['platform'] = $platform;
            }

            $response = $this->client()->post("/posts/{$postId}/unpublish", $payload);
            if ($response->successful()) {
                return [
                    'success' => true,
                    'status'  => 'unpublished',
                    'data'    => $response->json(),
                ];
            }

            // Se retornar 400/404 ou erro informando que o post ainda não foi publicado, tenta cancelar via delete
            if ($response->status() === 404 || str_contains(strtolower($response->body()), 'not published') || str_contains(strtolower($response->body()), 'cannot be deleted')) {
                $cancelSuccess = $this->cancelPost($postId);
                return [
                    'success' => $cancelSuccess,
                    'status'  => $cancelSuccess ? 'cancelled' : 'failed',
                    'message' => 'Post cancelado via exclusão de agendamento.',
                ];
            }

            Log::error("Zernio unpublishPost falhou ({$response->status()}): " . $response->body(), [
                'postId'   => $postId,
                'platform' => $platform,
            ]);

            return [
                'success' => false,
                'error'   => $response->json('error') ?? $response->json('message') ?? $response->body(),
            ];
        } catch (\Throwable $e) {
            Log::error("Exceção ao despublicar post Zernio {$postId}: " . $e->getMessage());
            return [
                'success' => false,
                'error'   => $e->getMessage(),
            ];
        }
    }

    /**
     * Lista contas registradas na Zernio.
     */
    public function listAccounts(?string $profileId = null): array
    {
        $params = [];
        if ($profileId) {
            $params['profileId'] = $profileId;
        }
        $res = $this->client()->get('/accounts', $params);
        return $res->json('accounts') ?? [];
    }

    /**
     * Resolve um array de URLs de mídia, fazendo upload para o CDN da Zernio
     * caso sejam arquivos locais (localhost, 127.0.0.1, .local, etc).
     */
    public function resolveMediaUrls(array $urls): array
    {
        $resolved = [];
        foreach ($urls as $url) {
            if (!is_string($url) || trim($url) === '') {
                continue;
            }
            $resolved[] = $this->ensurePublicMediaUrl(trim($url));
        }
        return $resolved;
    }

    /**
     * Garante que uma URL de mídia seja publicamente acessível para as redes sociais.
     * Se for uma URL local (ex: localhost, 127.0.0.1, .local) ou caminho relativo,
     * faz o upload automático via presigned URL para o Cloudflare R2 / CDN da Zernio.
     */
    public function ensurePublicMediaUrl(string $url): string
    {
        $host = parse_url($url, PHP_URL_HOST);
        $isLocalHost = false;

        if (!$host) {
            $isLocalHost = true;
        } else {
            $hostLower = strtolower($host);
            if (
                $hostLower === 'localhost' ||
                $hostLower === '127.0.0.1' ||
                str_ends_with($hostLower, '.local') ||
                str_ends_with($hostLower, '.test') ||
                str_ends_with($hostLower, '.internal')
            ) {
                $isLocalHost = true;
            } elseif (filter_var($host, FILTER_VALIDATE_IP) !== false) {
                // Se for IP privado
                if (filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                    $isLocalHost = true;
                }
            }
        }

        if (!$isLocalHost) {
            return $url;
        }

        // Tentar localizar o arquivo no disco local
        $path = parse_url($url, PHP_URL_PATH) ?? '';
        $filePath = null;

        if (str_starts_with($path, '/storage/')) {
            $relativeStorage = substr($path, strlen('/storage/'));
            if (\Illuminate\Support\Facades\Storage::disk('public')->exists($relativeStorage)) {
                $filePath = \Illuminate\Support\Facades\Storage::disk('public')->path($relativeStorage);
            }
        }

        if (!$filePath) {
            $cleanRelative = ltrim($path, '/');
            if (file_exists(public_path($cleanRelative))) {
                $filePath = public_path($cleanRelative);
            } elseif (file_exists(storage_path('app/public/' . $cleanRelative))) {
                $filePath = storage_path('app/public/' . $cleanRelative);
            }
        }

        if (!$filePath || !file_exists($filePath)) {
            Log::warning("ensurePublicMediaUrl: Arquivo local não encontrado para URL {$url}");
            return $url;
        }

        // Fazer upload para a Zernio
        $uploadedUrl = $this->uploadMediaFile($filePath);
        return $uploadedUrl ?: $url;
    }

    /**
     * Faz upload de um arquivo local para o CDN da Zernio usando Presigned URL.
     */
    public function uploadMediaFile(string $localFilePath): ?string
    {
        try {
            $filename = basename($localFilePath);
            $mimeType = mime_content_type($localFilePath) ?: 'application/octet-stream';

            // 1. Obter presigned URL da Zernio
            $presignRes = $this->client()->post('/media/presign', [
                'filename'    => $filename,
                'contentType' => $mimeType,
            ]);

            if (!$presignRes->successful()) {
                Log::error('Erro ao gerar presigned URL na Zernio: ' . $presignRes->body());
                return null;
            }

            $uploadUrl = $presignRes->json('uploadUrl');
            $publicUrl = $presignRes->json('publicUrl');

            if (!$uploadUrl || !$publicUrl) {
                Log::error('Zernio presign response inválida: ' . $presignRes->body());
                return null;
            }

            // 2. Enviar binário diretamente via PUT (sem token Zernio no header)
            $fileContent = file_get_contents($localFilePath);
            $putRes = Http::withHeaders([
                'Content-Type' => $mimeType,
            ])->withBody($fileContent, $mimeType)
              ->timeout(60)
              ->put($uploadUrl);

            if (!$putRes->successful()) {
                Log::error("Zernio upload PUT falhou ({$putRes->status()}): " . $putRes->body());
                return null;
            }

            Log::info("Mídia local enviada com sucesso para CDN Zernio: {$publicUrl}");
            return $publicUrl;
        } catch (\Throwable $e) {
            Log::error('Exceção ao fazer upload de mídia para Zernio: ' . $e->getMessage());
            return null;
        }
    }
}
