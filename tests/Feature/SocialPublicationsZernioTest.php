<?php

namespace Tests\Feature;

use App\Models\MusicTrack;
use App\Models\PublicationCampaign;
use App\Models\PublicationDispatch;
use App\Models\Role;
use App\Models\SocialConnection;
use App\Models\User;
use App\Services\ZernioService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SocialPublicationsZernioTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;
    protected User $compositorUser;
    protected User $promoterUser;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Criar ou obter usuário Admin
        $this->adminUser = User::factory()->create([
            'name'  => 'Administrador Teste',
            'email' => 'admin_test_' . uniqid() . '@example.com',
        ]);
        $adminRole = Role::firstOrCreate(['slug' => 'admin'], ['name' => 'Administrador', 'active' => true]);
        $this->adminUser->roles()->syncWithoutDetaching([$adminRole->id => ['active' => true]]);

        // 2. Criar ou obter usuário Compositor
        $this->compositorUser = User::factory()->create([
            'name'  => 'Compositor Teste',
            'email' => 'compositor_test_' . uniqid() . '@example.com',
        ]);
        $compositorRole = Role::firstOrCreate(['slug' => 'compositor'], ['name' => 'Compositor', 'active' => true]);
        $this->compositorUser->roles()->syncWithoutDetaching([$compositorRole->id => ['active' => true]]);

        // 3. Criar ou obter usuário Promoter
        $this->promoterUser = User::factory()->create([
            'name'  => 'Promoter Teste',
            'email' => 'promoter_test_' . uniqid() . '@example.com',
        ]);
        $promoterRole = Role::firstOrCreate(['slug' => 'promoter'], ['name' => 'Promoter', 'active' => true]);
        $this->promoterUser->roles()->syncWithoutDetaching([$promoterRole->id => ['active' => true]]);
    }

    /**
     * Teste 1: Listagem de conexões sociais do usuário autenticado.
     */
    public function test_user_can_list_own_social_connections(): void
    {
        $conn = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_123',
            'platform'             => 'instagram',
            'profile_handle'       => '@compositor_top',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $response = $this->actingAs($this->compositorUser)
            ->getJson('/api/social-connections/me');

        $response->assertStatus(200)
            ->assertJsonFragment([
                'id'             => $conn->id,
                'profile_handle' => '@compositor_top',
                'platform'       => 'instagram',
            ]);
    }

    /**
     * Teste 2: Toggle de publicação automatizada pausa e cancela envios pendentes (queued).
     */
    public function test_toggle_auto_publish_cancels_queued_dispatches_when_disabled(): void
    {
        $conn = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_toggle_1',
            'platform'             => 'instagram',
            'profile_handle'       => '@compositor_toggle',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $campaign = PublicationCampaign::create([
            'created_by'    => $this->adminUser->id,
            'title'         => 'Campanha Teste Toggle',
            'caption'       => 'Legenda teste',
            'target_type'   => 'all_authorized',
            'scheduled_for' => now()->addDays(2),
            'status'        => 'scheduled',
        ]);

        $dispatch = PublicationDispatch::create([
            'campaign_id'   => $campaign->id,
            'connection_id' => $conn->id,
            'status'        => 'queued',
        ]);

        // Mock Zernio cancelPost
        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('cancelPost')->andReturn(true);
        });

        // Alternar para desativado
        $response = $this->actingAs($this->compositorUser)
            ->patchJson("/api/social-connections/{$conn->id}/toggle", [
                'auto_publish_enabled' => false,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success'              => true,
                'cancelled_dispatches' => 1,
            ]);

        $this->assertFalse($conn->fresh()->auto_publish_enabled);
        $this->assertEquals('cancelled_by_user', $dispatch->fresh()->status);
    }

    /**
     * Teste 3: Desconexão da conta social revoga status e cancela envios pendentes.
     */
    public function test_destroy_connection_revokes_and_cancels_queued_dispatches(): void
    {
        $conn = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_del_1',
            'platform'             => 'tiktok',
            'profile_handle'       => '@compositor_tiktok',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $campaign = PublicationCampaign::create([
            'created_by'    => $this->adminUser->id,
            'title'         => 'Campanha Teste Delete',
            'caption'       => 'Legenda',
            'target_type'   => 'all_authorized',
            'scheduled_for' => now()->addDays(1),
            'status'        => 'scheduled',
        ]);

        $dispatch = PublicationDispatch::create([
            'campaign_id'   => $campaign->id,
            'connection_id' => $conn->id,
            'status'        => 'queued',
        ]);

        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('disconnectAccount')->once()->andReturn(true);
            $mock->shouldReceive('cancelPost')->andReturn(true);
        });

        $response = $this->actingAs($this->compositorUser)
            ->deleteJson("/api/social-connections/{$conn->id}");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ]);

        $connFresh = $conn->fresh();
        $this->assertEquals('revoked', $connFresh->status);
        $this->assertFalse($connFresh->auto_publish_enabled);
        $this->assertNotNull($connFresh->revoked_at);
        $this->assertEquals('cancelled_by_user', $dispatch->fresh()->status);
    }

    /**
     * Teste 4: Admin endpoints bloqueiam usuários normais (RBAC).
     */
    public function test_non_admin_cannot_create_campaign(): void
    {
        $response = $this->actingAs($this->compositorUser)
            ->postJson('/api/admin/publications', [
                'title'       => 'Tentativa Não Autorizada',
                'caption'     => 'Texto',
                'target_type' => 'all_authorized',
            ]);

        $response->assertStatus(403);
    }

    /**
     * Teste 5: Admin cria campanha e dispara publicação via Zernio.
     */
    public function test_admin_can_create_campaign_and_dispatch(): void
    {
        // Criar conexões elegíveis (active & auto_publish_enabled)
        $conn1 = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_admin_1',
            'platform'             => 'instagram',
            'profile_handle'       => '@comp_1',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $conn2 = SocialConnection::create([
            'user_id'              => $this->promoterUser->id,
            'user_role'            => 'promoter',
            'zernio_account_id'    => 'zacc_admin_2',
            'platform'             => 'tiktok',
            'profile_handle'       => '@prom_1',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        // Conta inativa (não deve ser incluída)
        SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_admin_inactive',
            'platform'             => 'facebook',
            'profile_handle'       => '@comp_inactive',
            'auto_publish_enabled' => false,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('publishPost')
                ->twice()
                ->andReturn([
                    'post' => [
                        '_id'    => 'zpost_9999',
                        'status' => 'published',
                    ],
                ]);
        });

        $response = $this->actingAs($this->adminUser)
            ->postJson('/api/admin/publications', [
                'title'       => 'Lançamento Oficial',
                'caption'     => 'Ouça agora a nova música de {{nome}} ({{handle}})!',
                'media_urls'  => ['https://exemplo.com/capa.jpg'],
                'target_type' => 'all_authorized',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ]);

        $campaign = PublicationCampaign::where('title', 'Lançamento Oficial')->first();
        $this->assertNotNull($campaign);
        $this->assertEquals(2, $campaign->dispatches()->count());
        $this->assertEquals(2, $campaign->dispatches()->where('status', 'published')->count());
        $this->assertEquals('completed', $campaign->status);
    }

    /**
     * Teste 6: Webhook da Zernio atualiza status de publicação e detecta desconexão.
     */
    public function test_zernio_webhook_updates_dispatch_and_account(): void
    {
        $conn = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_webhook_1',
            'platform'             => 'instagram',
            'profile_handle'       => '@webhook_user',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $campaign = PublicationCampaign::create([
            'created_by'    => $this->adminUser->id,
            'title'         => 'Campanha Webhook Teste',
            'caption'       => 'Legenda Webhook',
            'target_type'   => 'all_authorized',
            'status'        => 'scheduled',
        ]);

        $dispatch = PublicationDispatch::create([
            'campaign_id'    => $campaign->id,
            'connection_id'  => $conn->id,
            'zernio_post_id' => 'zpost_webhook_abc',
            'status'         => 'queued',
        ]);

        // 1. Simular evento post.published
        $webhookResponse = $this->postJson('/api/webhooks/zernio', [
            'event' => 'post.published',
            'post'  => [
                '_id' => 'zpost_webhook_abc',
            ],
        ], [
            'X-Zernio-Event' => 'post.published',
        ]);

        $webhookResponse->assertStatus(200);
        $this->assertEquals('published', $dispatch->fresh()->status);
        $this->assertNotNull($dispatch->fresh()->published_at);

        // 2. Simular evento account.disconnected
        $disconnectResponse = $this->postJson('/api/webhooks/zernio', [
            'event'   => 'account.disconnected',
            'account' => [
                '_id' => 'zacc_webhook_1',
            ],
        ], [
            'X-Zernio-Event' => 'account.disconnected',
        ]);

        $disconnectResponse->assertStatus(200);
        $this->assertEquals('expired_token', $conn->fresh()->status);
        $this->assertFalse($conn->fresh()->auto_publish_enabled);
    }

    /**
     * Teste 7: Geração de URL de autorização OAuth na Zernio.
     */
    public function test_connect_generates_zernio_auth_url(): void
    {
        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('generateConnectUrl')
                ->once()
                ->andReturn([
                    'authUrl'   => 'https://instagram.com/oauth/authorize?client_id=123',
                    'state'     => 'test_state_123',
                    'profileId' => 'prof_123',
                    'platform'  => 'instagram',
                ]);
        });

        $response = $this->actingAs($this->compositorUser)
            ->postJson('/api/social-connections/connect', [
                'platform' => 'instagram',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'authUrl' => 'https://instagram.com/oauth/authorize?client_id=123',
                'state'   => 'test_state_123',
            ]);
    }

    /**
     * Teste 8: Filtro por papéis (target_type = by_roles) e substituição de variáveis dinâmicas.
     */
    public function test_admin_campaign_targeting_by_roles_and_variable_interpolation(): void
    {
        // Conexão Compositor
        $connComp = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_var_comp',
            'platform'             => 'instagram',
            'profile_handle'       => '@compositor_top_oficial',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        // Conexão Promoter (não deve receber)
        SocialConnection::create([
            'user_id'              => $this->promoterUser->id,
            'user_role'            => 'promoter',
            'zernio_account_id'    => 'zacc_var_prom',
            'platform'             => 'tiktok',
            'profile_handle'       => '@promoter_oficial',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $capturedPayload = null;
        $this->mock(ZernioService::class, function ($mock) use (&$capturedPayload) {
            $mock->shouldReceive('publishPost')
                ->once()
                ->andReturnUsing(function ($data) use (&$capturedPayload) {
                    $capturedPayload = $data;
                    return [
                        'post' => [
                            '_id'    => 'zpost_var_123',
                            'status' => 'published',
                        ],
                    ];
                });
        });

        $response = $this->actingAs($this->adminUser)
            ->postJson('/api/admin/publications', [
                'title'        => 'Campanha por Papel',
                'caption'      => 'Atenção fãs de {{nome}}! Sigam {{handle}} no {{plataforma}}!',
                'target_type'  => 'by_roles',
                'target_roles' => ['compositor'],
            ]);

        $response->assertStatus(200);

        $this->assertNotNull($capturedPayload);
        $this->assertStringContainsString($this->compositorUser->name, $capturedPayload['caption']);
        $this->assertStringContainsString('@compositor_top_oficial', $capturedPayload['caption']);
        $this->assertStringContainsString('Instagram', $capturedPayload['caption']);
    }

    /**
     * Teste 9: Reprocessamento de falhas em campanhas.
     */
    public function test_admin_can_retry_failed_dispatches(): void
    {
        $conn = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_retry_1',
            'platform'             => 'instagram',
            'profile_handle'       => '@comp_retry',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $campaign = PublicationCampaign::create([
            'created_by'  => $this->adminUser->id,
            'title'       => 'Campanha com Falha',
            'caption'     => 'Texto',
            'target_type' => 'all_authorized',
            'status'      => 'partial_failure',
        ]);

        $dispatch = PublicationDispatch::create([
            'campaign_id'   => $campaign->id,
            'connection_id' => $conn->id,
            'status'        => 'failed',
            'error_message' => 'Erro de conexão anterior',
        ]);

        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('publishPost')
                ->once()
                ->andReturn([
                    'post' => [
                        '_id'    => 'zpost_retry_ok',
                        'status' => 'published',
                    ],
                ]);
        });

        $response = $this->actingAs($this->adminUser)
            ->postJson("/api/admin/publications/{$campaign->id}/retry");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ]);

        $this->assertEquals('published', $dispatch->fresh()->status);
        $this->assertNull($dispatch->fresh()->error_message);
        $this->assertEquals('completed', $campaign->fresh()->status);
    }

    /**
     * Teste 10: Acesso à tela dedicada /escritorio-virtual/redes-sociais (restrita a admins).
     */
    public function test_user_can_access_dedicated_social_page(): void
    {
        // Admin acessa com sucesso
        $responseAdmin = $this->actingAs($this->adminUser)
            ->get('/escritorio-virtual/redes-sociais');
        $responseAdmin->assertStatus(200);

        // Não-admin é bloqueado
        $responseCompositor = $this->actingAs($this->compositorUser)
            ->get('/escritorio-virtual/redes-sociais');
        $responseCompositor->assertStatus(403);
    }

    /**
     * Teste 11: Ao reconectar a conta, publicações agendadas futuras são rearmadas na Zernio,
     * enquanto as cuja data já expirou permanecem canceladas.
     */
    public function test_reconnecting_account_rearms_future_scheduled_posts_and_ignores_expired(): void
    {
        $conn = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_rearm_1',
            'platform'             => 'instagram',
            'profile_handle'       => '@compositor_rearm',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        // Campanha 1: Agendada para o futuro (+3 dias)
        $futureCampaign = PublicationCampaign::create([
            'created_by'    => $this->adminUser->id,
            'title'         => 'Campanha Futura',
            'caption'       => 'Olá {{nome}} no {{plataforma}}',
            'target_type'   => 'all_authorized',
            'scheduled_for' => now()->addDays(3),
            'status'        => 'scheduled',
        ]);

        $futureDispatch = PublicationDispatch::create([
            'campaign_id'    => $futureCampaign->id,
            'connection_id'  => $conn->id,
            'zernio_post_id' => 'zpost_future_old',
            'status'         => 'queued',
        ]);

        // Campanha 2: Agendada no passado (expirada -2 dias)
        $expiredCampaign = PublicationCampaign::create([
            'created_by'    => $this->adminUser->id,
            'title'         => 'Campanha Expirada',
            'caption'       => 'Promoção antiga',
            'target_type'   => 'all_authorized',
            'scheduled_for' => now()->subDays(2),
            'status'        => 'partial_failure',
        ]);

        $expiredDispatch = PublicationDispatch::create([
            'campaign_id'    => $expiredCampaign->id,
            'connection_id'  => $conn->id,
            'zernio_post_id' => 'zpost_expired',
            'status'         => 'cancelled_by_user',
            'error_message'  => 'Conta desconectada pelo usuário.',
        ]);

        // 1. Usuário desconecta a conta
        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('disconnectAccount')->andReturn(true);
            $mock->shouldReceive('cancelPost')->with('zpost_future_old')->once()->andReturn(true);
        });

        $this->actingAs($this->compositorUser)
            ->deleteJson("/api/social-connections/{$conn->id}");

        $this->assertEquals('revoked', $conn->fresh()->status);
        $this->assertEquals('cancelled_by_user', $futureDispatch->fresh()->status);

        // 2. Mock Zernio OAuth callback retornando a conta ativa e publicPost para reagendar a futura
        $this->mock(ZernioService::class, function ($mock) use ($conn) {
            $freshConn = $conn->fresh();
            $freshConn->update(['status' => 'active', 'auto_publish_enabled' => true, 'revoked_at' => null]);

            $mock->shouldReceive('handleOAuthCallback')->once()->andReturn([
                $freshConn,
            ]);
            $mock->shouldReceive('publishPost')
                ->once()
                ->withArgs(function ($data) use ($conn) {
                    return $data['platforms'][0]['accountId'] === $conn->zernio_account_id
                        && !empty($data['scheduledFor']);
                })
                ->andReturn([
                    'post' => [
                        '_id' => 'zpost_rearmed_ok',
                    ],
                ]);
        });

        // 3. Usuário conclui o retorno do OAuth reconectando a conta
        $response = $this->actingAs($this->compositorUser)
            ->get('/api/social-connections/callback');

        $response->assertRedirect('/escritorio');
        $response->assertSessionHas('success');

        // A publicação futura deve estar rearmada e queued com o novo ID Zernio
        $this->assertEquals('queued', $futureDispatch->fresh()->status);
        $this->assertEquals('zpost_rearmed_ok', $futureDispatch->fresh()->zernio_post_id);
        $this->assertNull($futureDispatch->fresh()->error_message);

        // A publicação expirada NÃO deve ser rearmada (permanece cancelled_by_user)
        $this->assertEquals('cancelled_by_user', $expiredDispatch->fresh()->status);
        $this->assertStringContainsString('expirou', $expiredDispatch->fresh()->error_message);
    }

    /**
     * Teste 12: Ao reativar a publicação automatizada (toggle on), agendamentos futuros são rearmados.
     */
    public function test_toggle_auto_publish_on_rearms_future_scheduled_posts(): void
    {
        $conn = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_toggle_rearm',
            'platform'             => 'facebook',
            'profile_handle'       => '@compositor_fb',
            'auto_publish_enabled' => false,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $futureCampaign = PublicationCampaign::create([
            'created_by'    => $this->adminUser->id,
            'title'         => 'Campanha Toggle On',
            'caption'       => 'Post futuro',
            'target_type'   => 'all_authorized',
            'scheduled_for' => now()->addDays(5),
            'status'        => 'scheduled',
        ]);

        $dispatch = PublicationDispatch::create([
            'campaign_id'   => $futureCampaign->id,
            'connection_id' => $conn->id,
            'status'        => 'cancelled_by_user',
            'error_message' => 'Publicação automática desativada pelo usuário.',
        ]);

        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('publishPost')
                ->once()
                ->andReturn([
                    'post' => [
                        '_id' => 'zpost_toggle_rearmed',
                    ],
                ]);
        });

        // Alternar toggle para true (reativar)
        $response = $this->actingAs($this->compositorUser)
            ->patchJson("/api/social-connections/{$conn->id}/toggle", [
                'auto_publish_enabled' => true,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success'            => true,
                'rearmed_dispatches' => 1,
            ]);

        $this->assertTrue($conn->fresh()->auto_publish_enabled);
        $this->assertEquals('queued', $dispatch->fresh()->status);
        $this->assertEquals('zpost_toggle_rearmed', $dispatch->fresh()->zernio_post_id);
    }

    /**
     * Teste: Admin pode consultar assets do TopMídia (vídeos e imagens) para publicações.
     */
    public function test_admin_can_fetch_topmidia_assets(): void
    {
        $track = MusicTrack::create([
            'title'       => 'Música com TopMídia',
            'uploaded_by' => $this->compositorUser->id,
            'cover_image' => 'music-covers/test_cover.jpg',
            'metadata'    => [
                'topmidia' => [
                    'custom_title'  => 'Música com TopMídia',
                    'format_states' => [
                        '1:1'  => ['titleScale' => 1.0],
                        '9:16' => ['titleScale' => 1.2],
                    ],
                ],
                'topmidia_videos' => [
                    (string) $this->compositorUser->id => [
                        '1:1' => [
                            15 => [
                                'url'        => 'http://localhost/storage/topmidia_videos/test/comp_1_1-1_15s.mp4',
                                'path'       => 'topmidia_videos/test/comp_1_1-1_15s.mp4',
                                'created_at' => now()->toIso8601String(),
                            ],
                        ],
                    ],
                ],
            ],
        ]);

        $response = $this->actingAs($this->adminUser)
            ->getJson('/api/admin/publications/topmidia-assets');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ]);

        $data = $response->json();
        $this->assertNotEmpty($data['tracks']);

        $found = collect($data['tracks'])->firstWhere('id', $track->id);
        $this->assertNotNull($found);
        $this->assertEquals('Música com TopMídia', $found['title']);
        $this->assertTrue($found['has_video_assets']);
        $this->assertTrue($found['has_image_assets']);
        $this->assertCount(1, $found['videos']);
        $this->assertEquals('1:1', $found['videos'][0]['format']);
        $this->assertEquals(15, $found['videos'][0]['duration']);
        $this->assertNotEmpty($found['composer_ids']);
        $this->assertNotEmpty($found['composers_handles']);
        $this->assertNotNull($found['videos'][0]['composer_handle']);
    }

    /**
     * Teste: Filtro por tipo de mídia em topmidia-assets (apenas vídeo ou apenas imagem).
     */
    public function test_admin_can_filter_topmidia_assets_by_type(): void
    {
        // Música apenas com capa (imagem)
        MusicTrack::create([
            'title'       => 'Música Apenas Imagem',
            'uploaded_by' => $this->compositorUser->id,
            'cover_image' => 'music-covers/cover_only.jpg',
            'metadata'    => [],
        ]);

        // Consulta filtrando apenas vídeo
        $videoRes = $this->actingAs($this->adminUser)
            ->getJson('/api/admin/publications/topmidia-assets?media_type=video');

        $videoRes->assertStatus(200);
        $videoTracks = $videoRes->json('tracks');
        foreach ($videoTracks as $vt) {
            $this->assertTrue($vt['has_video_assets']);
        }

        // Consulta filtrando apenas imagem
        $imageRes = $this->actingAs($this->adminUser)
            ->getJson('/api/admin/publications/topmidia-assets?media_type=image');

        $imageRes->assertStatus(200);
        $imageTracks = $imageRes->json('tracks');
        foreach ($imageTracks as $it) {
            $this->assertTrue($it['has_image_assets']);
        }
    }

    /**
     * Teste: Não-admin não pode acessar a API de assets do TopMídia da administração.
     */
    public function test_non_admin_cannot_access_topmidia_assets(): void
    {
        $response = $this->actingAs($this->compositorUser)
            ->getJson('/api/admin/publications/topmidia-assets');

        // Middleware admin deve bloquear com 403 Forbidden
        $response->assertStatus(403);
    }

    /**
     * Teste: Publicação com mídia do TopMídia marca handles dos compositores para notificação.
     */
    public function test_topmidia_video_publication_tags_composer_handles(): void
    {
        $this->compositorUser->update([
            'redes_sociais' => '@nethonecarvalho',
        ]);

        $conn = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_topmidia_video',
            'platform'             => 'instagram',
            'profile_handle'       => '@nethonecarvalho',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $capturedPayload = null;
        $this->mock(ZernioService::class, function ($mock) use (&$capturedPayload) {
            $mock->shouldReceive('publishPost')
                ->once()
                ->andReturnUsing(function ($data) use (&$capturedPayload) {
                    $capturedPayload = $data;
                    return [
                        'post' => [
                            '_id'    => 'zpost_topmidia_video_1',
                            'status' => 'published',
                        ],
                    ];
                });
        });

        $phrase = 'Só esse trechinho do refrão já veio pesado demais! 🔥🎶 Marca nos comentários o artista que tem tudo a ver com esse hit! 👇';
        $captionWithHandle = "{$phrase}\n\n@nethonecarvalho";

        $response = $this->actingAs($this->adminUser)
            ->postJson('/api/admin/publications', [
                'title'        => 'Publicação TopMídia Vídeo',
                'caption'      => $captionWithHandle,
                'media_urls'   => ['http://localhost/storage/topmidia_videos/test/comp_1_1-1_15s.mp4'],
                'target_type'  => 'all_authorized',
                'composer_ids' => [$this->compositorUser->id],
            ]);

        $response->assertStatus(200);
        $this->assertNotNull($capturedPayload);
        $this->assertStringContainsString('@nethonecarvalho', $capturedPayload['caption']);
        $this->assertStringContainsString('Só esse trechinho do refrão já veio pesado demais', $capturedPayload['caption']);
    }

    /**
     * Teste: Admin pode despublicar campanha inteira das redes sociais via Zernio.
     */
    public function test_admin_can_unpublish_campaign_and_remove_from_social_networks(): void
    {
        $conn1 = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_unpub_1',
            'platform'             => 'instagram',
            'profile_handle'       => '@compositor_unpub1',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $conn2 = SocialConnection::create([
            'user_id'              => $this->promoterUser->id,
            'user_role'            => 'promoter',
            'zernio_account_id'    => 'zacc_unpub_2',
            'platform'             => 'facebook',
            'profile_handle'       => '@promoter_unpub2',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $campaign = PublicationCampaign::create([
            'created_by' => $this->adminUser->id,
            'title'      => 'Campanha Para Despublicar',
            'caption'    => 'Post de teste para remoção',
            'status'     => 'completed',
        ]);

        $dispatch1 = PublicationDispatch::create([
            'campaign_id'    => $campaign->id,
            'connection_id'  => $conn1->id,
            'zernio_post_id' => 'zpost_live_1',
            'status'         => 'published',
            'published_at'   => now(),
        ]);

        $dispatch2 = PublicationDispatch::create([
            'campaign_id'    => $campaign->id,
            'connection_id'  => $conn2->id,
            'zernio_post_id' => 'zpost_live_2',
            'status'         => 'published',
            'published_at'   => now(),
        ]);

        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('unpublishPost')
                ->with('zpost_live_1', \Mockery::any())
                ->once()
                ->andReturn(['success' => true]);

            $mock->shouldReceive('unpublishPost')
                ->with('zpost_live_2', \Mockery::any())
                ->once()
                ->andReturn(['success' => true]);
        });

        $response = $this->actingAs($this->adminUser)
            ->postJson("/api/admin/publications/{$campaign->id}/unpublish");

        $response->assertStatus(200)
            ->assertJson([
                'success'           => true,
                'unpublished_count' => 2,
            ]);

        $this->assertEquals('unpublished', $dispatch1->fresh()->status);
        $this->assertEquals('unpublished', $dispatch2->fresh()->status);
        $this->assertEquals('unpublished', $campaign->fresh()->status);
    }

    /**
     * Teste: Admin pode despublicar um dispatch individual de uma campanha.
     */
    public function test_admin_can_unpublish_single_dispatch_of_campaign(): void
    {
        $conn1 = SocialConnection::create([
            'user_id'              => $this->compositorUser->id,
            'user_role'            => 'compositor',
            'zernio_account_id'    => 'zacc_single_1',
            'platform'             => 'instagram',
            'profile_handle'       => '@single_1',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $conn2 = SocialConnection::create([
            'user_id'              => $this->promoterUser->id,
            'user_role'            => 'promoter',
            'zernio_account_id'    => 'zacc_single_2',
            'platform'             => 'facebook',
            'profile_handle'       => '@single_2',
            'auto_publish_enabled' => true,
            'status'               => 'active',
            'connected_at'         => now(),
        ]);

        $campaign = PublicationCampaign::create([
            'created_by' => $this->adminUser->id,
            'title'      => 'Campanha Dispatch Individual',
            'caption'    => 'Teste',
            'status'     => 'completed',
        ]);

        $dispatch1 = PublicationDispatch::create([
            'campaign_id'    => $campaign->id,
            'connection_id'  => $conn1->id,
            'zernio_post_id' => 'zpost_single_1',
            'status'         => 'published',
            'published_at'   => now(),
        ]);

        $dispatch2 = PublicationDispatch::create([
            'campaign_id'    => $campaign->id,
            'connection_id'  => $conn2->id,
            'zernio_post_id' => 'zpost_single_2',
            'status'         => 'published',
            'published_at'   => now(),
        ]);

        $this->mock(ZernioService::class, function ($mock) {
            $mock->shouldReceive('unpublishPost')
                ->with('zpost_single_1', \Mockery::any())
                ->once()
                ->andReturn(['success' => true]);
        });

        $response = $this->actingAs($this->adminUser)
            ->postJson("/api/admin/publications/{$campaign->id}/unpublish", [
                'dispatch_id' => $dispatch1->id,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success'           => true,
                'unpublished_count' => 1,
            ]);

        $this->assertEquals('unpublished', $dispatch1->fresh()->status);
        $this->assertEquals('published', $dispatch2->fresh()->status);
    }

    /**
     * Teste: Não-admin é bloqueado ao tentar despublicar campanha.
     */
    public function test_non_admin_cannot_unpublish_campaign(): void
    {
        $campaign = PublicationCampaign::create([
            'created_by' => $this->adminUser->id,
            'title'      => 'Campanha Bloqueada Não Admin',
            'caption'    => 'Teste',
            'status'     => 'completed',
        ]);

        $response = $this->actingAs($this->compositorUser)
            ->postJson("/api/admin/publications/{$campaign->id}/unpublish");

        $response->assertStatus(403);
    }

    /**
     * Teste: Admins e Super Admins podem acessar a tela da Central de Publicações.
     */
    public function test_admins_and_super_admins_can_access_central_de_publicacoes_page(): void
    {
        // 1. Admin acessa com sucesso
        $adminResponse = $this->actingAs($this->adminUser)
            ->get('/admin/publicacoes');
        $adminResponse->assertStatus(200);

        // 2. Super Admin acessa com sucesso
        $superAdminUser = User::factory()->create([
            'name'  => 'Super Admin Teste',
            'email' => 'superadmin_test_' . uniqid() . '@example.com',
        ]);
        $superAdminRole = Role::firstOrCreate(['slug' => 'super-admin'], ['name' => 'Super Administrador', 'active' => true]);
        $superAdminUser->roles()->syncWithoutDetaching([$superAdminRole->id => ['active' => true]]);

        $superAdminResponse = $this->actingAs($superAdminUser)
            ->get('/admin/publicacoes');
        $superAdminResponse->assertStatus(200);
    }

    /**
     * Teste: Usuários sem papel admin ou super-admin são bloqueados ao acessar a Central de Publicações.
     */
    public function test_non_admins_cannot_access_central_de_publicacoes_page(): void
    {
        // 1. Compositor é bloqueado
        $compositorResponse = $this->actingAs($this->compositorUser)
            ->get('/admin/publicacoes');
        $compositorResponse->assertStatus(403);

        // 2. Usuário com papel operacional é bloqueado
        $operacionalUser = User::factory()->create([
            'name'  => 'Operacional Teste',
            'email' => 'operacional_test_' . uniqid() . '@example.com',
        ]);
        $operacionalRole = Role::firstOrCreate(['slug' => 'operacional'], ['name' => 'Operacional', 'active' => true]);
        $operacionalUser->roles()->syncWithoutDetaching([$operacionalRole->id => ['active' => true]]);

        $operacionalResponse = $this->actingAs($operacionalUser)
            ->get('/admin/publicacoes');
        $operacionalResponse->assertStatus(403);
    }
}
