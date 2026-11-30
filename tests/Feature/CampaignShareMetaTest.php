<?php

namespace Tests\Feature;

use App\Models\CampaignArt;
use App\Models\ComposerLandpage;
use App\Models\MusicTrack;
use App\Models\PromotionCampaign;
use App\Models\User;
use App\Services\CampaignShareService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CampaignShareMetaTest extends TestCase
{
    use RefreshDatabase;

    protected User $owner;
    protected User $otherUser;
    protected ComposerLandpage $landpage;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');

        $this->owner = User::factory()->create([
            'name'           => 'Nethone Carvalho',
            'nome_artistico' => 'Nethone Carvalho',
            'email'          => 'nethone_share@test.com',
        ]);

        $this->otherUser = User::factory()->create([
            'name'  => 'Outro Compositor',
            'email' => 'outro_share@test.com',
        ]);

        $role = DB::table('roles')->where('slug', 'compositor')->first();
        $roleId = $role ? $role->id : DB::table('roles')->insertGetId([
            'name'       => 'Compositor',
            'slug'       => 'compositor',
            'active'     => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        foreach ([$this->owner, $this->otherUser] as $user) {
            DB::table('user_role')->insert([
                'user_id'    => $user->id,
                'role_id'    => $roleId,
                'active'     => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $this->landpage = ComposerLandpage::create([
            'user_id'      => $this->owner->id,
            'slug'         => 'nethonecarvalho',
            'is_published' => true,
        ]);
    }

    protected function createFakePngInPublicStorage(string $relativePath, int $width = 1024, int $height = 1024): string
    {
        $absPath = Storage::disk('public')->path($relativePath);
        $dir = dirname($absPath);
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }

        $img = imagecreatetruecolor($width, $height);
        $bg = imagecolorallocate($img, 79, 58, 246);
        imagefill($img, 0, 0, $bg);
        imagepng($img, $absPath);
        imagedestroy($img);

        return $absPath;
    }

    protected function createTrack(array $overrides = []): MusicTrack
    {
        $coverRel = 'music-covers/test_cover_' . uniqid() . '.png';
        $this->createFakePngInPublicStorage($coverRel, 800, 800);

        return MusicTrack::create(array_merge([
            'title'       => 'Trava De Segurança',
            'uploaded_by' => $this->owner->id,
            'composers'   => [
                ['id' => $this->owner->id, 'name' => 'Nethone Carvalho', 'share' => 100],
            ],
            'cover_image' => $coverRel,
            'is_active'   => true,
            'status'      => 'published',
            'metadata'    => [
                'topmidia' => [
                    'format_states' => [
                        '1:1' => [
                            'titlePosition' => 'top-left',
                            'titleScale'    => 1.1,
                            'showLogo'      => true,
                        ],
                    ],
                    'updated_at' => '2026-11-27T18:00:00Z',
                ],
            ],
        ], $overrides));
    }

    public function test_whatsapp_bot_receives_generated_campaign_art_even_when_campaign_is_paused(): void
    {
        $artRel = 'campaign-arts/art_RQT6H4_test.png';
        $this->createFakePngInPublicStorage($artRel, 1024, 1024);
        $artUrl = asset('storage/' . $artRel);

        $campaign = PromotionCampaign::create([
            'owner_type'        => 'COMPOSER',
            'owner_id'          => $this->owner->id,
            'title'             => 'Fábrica de Sucessos',
            'target_type'       => 'GENRES',
            'campaign_type'     => 'genres',
            'target_id'         => 'nethonecarvalho',
            'destination'       => 'Instagram',
            'campaign_code'     => 'RQT6H4',
            'public_url'        => asset('/p/nethonecarvalho/RQT6H4'),
            'generated_art_url' => $artUrl,
            'status'            => 'paused',
        ]);

        CampaignArt::create([
            'campaign_id'  => $campaign->id,
            'art_url'      => $artUrl,
            'aspect_ratio' => '1:1',
        ]);

        $response = $this->withHeaders([
            'User-Agent' => 'WhatsApp/2.23.20.0',
        ])->get('/p/nethonecarvalho/RQT6H4');

        $response->assertStatus(200);
        $html = $response->getContent();

        $this->assertStringContainsString('campaign-arts/shares/art_RQT6H4_test.jpg', $html);
        $this->assertStringContainsString('Nethone Carvalho — Vitrine Musical | Compositor.top', $html);
        $this->assertStringContainsString('Agora o meu repertório tá na compositor.top. E o seu hit, só está esperando você!', $html);
        $this->assertStringContainsString('property="og:image:type"         content="image/jpeg"', $html);
        $this->assertStringContainsString('property="og:image:width"        content="800"', $html);
        $this->assertStringContainsString('property="og:image:height"       content="800"', $html);

        // Garante que o arquivo otimizado gerado é <= 280KB
        $sharePath = Storage::disk('public')->path('campaign-arts/shares/art_RQT6H4_test.jpg');
        $this->assertFileExists($sharePath);
        $this->assertLessThanOrEqual(280000, filesize($sharePath));
    }

    public function test_song_campaign_without_generated_art_uses_topmidia_1x1_image_and_song_text(): void
    {
        $track = $this->createTrack();

        $campaign = PromotionCampaign::create([
            'owner_type'       => 'COMPOSER',
            'owner_id'         => $this->owner->id,
            'title'            => 'Lançamento Trava',
            'target_type'      => 'SONG',
            'campaign_type'    => 'song',
            'target_id'        => 'nethonecarvalho',
            'featured_song_id' => $track->id,
            'destination'      => 'WhatsApp',
            'campaign_code'    => 'SONG11',
            'public_url'       => asset('/p/nethonecarvalho/SONG11'),
            'status'           => 'active',
        ]);

        // Envia a imagem 1:1 renderizada do TopMídia via endpoint da campanha
        $fakeUpload = UploadedFile::fake()->image('topmidia_1x1.jpg', 1080, 1080);

        $uploadRes = $this->actingAs($this->owner)
            ->post("/escritorio-virtual/campanhas/{$campaign->id}/topmidia-share-image", [
                'image' => $fakeUpload,
            ]);

        $uploadRes->assertStatus(200)
            ->assertJson(['success' => true]);

        // Garante que metadata['topmidia'] original foi preservado junto com topmidia_rendered_images
        $track->refresh();
        $meta = $track->metadata;
        $this->assertArrayHasKey('topmidia', $meta);
        $this->assertArrayHasKey('topmidia_rendered_images', $meta);
        $this->assertArrayHasKey((string) $this->owner->id, $meta['topmidia_rendered_images']['1:1']);

        // Verifica o retorno OG para o crawler do WhatsApp
        $botRes = $this->withHeaders([
            'User-Agent' => 'WhatsApp/2.23.20.0',
        ])->get('/p/nethonecarvalho/SONG11');

        $botRes->assertStatus(200);
        $html = $botRes->getContent();

        $this->assertStringContainsString("topmidia-images/{$track->id}/1-1_{$this->owner->id}.jpg", $html);
        $this->assertStringContainsString('Trava De Segurança — Nethone Carvalho | Compositor.top', $html);
        $this->assertStringContainsString('O seu hit espera por você! Ouça na minha vitrine virtual a música, Trava De Segurança.', $html);
    }

    public function test_song_campaign_with_generated_art_prefers_generated_art_over_topmidia_1x1(): void
    {
        $track = $this->createTrack();
        $topmidiaSource = $this->createFakePngInPublicStorage('temp/topmidia_src.png', 1080, 1080);
        app(CampaignShareService::class)->saveTopMidia1x1Image($track, $topmidiaSource, $this->owner->id);

        $artRel = 'campaign-arts/art_PRIORITY_test.png';
        $this->createFakePngInPublicStorage($artRel, 1024, 1024);

        PromotionCampaign::create([
            'owner_type'        => 'COMPOSER',
            'owner_id'          => $this->owner->id,
            'title'             => 'Campanha Com Arte',
            'target_type'       => 'SONG',
            'campaign_type'     => 'song',
            'target_id'         => 'nethonecarvalho',
            'featured_song_id'  => $track->id,
            'destination'       => 'Instagram',
            'campaign_code'     => 'PRIO99',
            'public_url'        => asset('/p/nethonecarvalho/PRIO99'),
            'generated_art_url' => asset('storage/' . $artRel),
            'status'            => 'active',
        ]);

        $botRes = $this->withHeaders([
            'User-Agent' => 'WhatsApp/2.23.20.0',
        ])->get('/p/nethonecarvalho/PRIO99');

        $botRes->assertStatus(200);
        $html = $botRes->getContent();

        $this->assertStringContainsString('campaign-arts/shares/art_PRIORITY_test.jpg', $html);
        $this->assertStringNotContainsString("topmidia-images/{$track->id}", $html);
    }

    public function test_song_campaign_without_art_or_topmidia_image_falls_back_to_square_1x1_song_cover(): void
    {
        $wideCoverRel = 'music-covers/wide_cover_' . uniqid() . '.png';
        $this->createFakePngInPublicStorage($wideCoverRel, 1200, 675);

        $track = $this->createTrack([
            'cover_image' => $wideCoverRel,
            'metadata'    => null,
        ]);

        PromotionCampaign::create([
            'owner_type'       => 'COMPOSER',
            'owner_id'         => $this->owner->id,
            'title'            => 'Campanha Fallback Capa',
            'target_type'      => 'SONG',
            'campaign_type'    => 'song',
            'target_id'        => 'nethonecarvalho',
            'featured_song_id' => $track->id,
            'destination'      => 'WhatsApp',
            'campaign_code'    => 'FALL22',
            'public_url'       => asset('/p/nethonecarvalho/FALL22'),
            'status'           => 'active',
        ]);

        $botRes = $this->withHeaders([
            'User-Agent' => 'WhatsApp/2.23.20.0',
        ])->get('/p/nethonecarvalho/FALL22');

        $botRes->assertStatus(200);

        // Garante que NoCacheMiddleware não sobrescreve Cache-Control com no-store/private para bots sociais
        $cacheControl = strtolower((string) $botRes->headers->get('Cache-Control', ''));
        $this->assertStringContainsString('public', $cacheControl);
        $this->assertStringNotContainsString('no-store', $cacheControl);

        $html = $botRes->getContent();
        $expectedRel = \App\Services\ImageBrandingService::computeSquareShareRelativePath($wideCoverRel);

        $this->assertStringContainsString($expectedRel, $html);
        $this->assertStringContainsString('property="og:image:width"        content="600"', $html);
        $this->assertStringContainsString('property="og:image:height"       content="600"', $html);
        $this->assertStringContainsString('Trava De Segurança — Nethone Carvalho | Compositor.top', $html);

        // Verifica que o arquivo gerado em disco é estritamente quadrado 1:1 (600x600) e <= 280KB
        $absSquare = Storage::disk('public')->path($expectedRel);
        $this->assertFileExists($absSquare);
        $info = getimagesize($absSquare);
        $this->assertSame(600, $info[0]);
        $this->assertSame(600, $info[1]);
        $this->assertLessThanOrEqual(280000, filesize($absSquare));
    }

    public function test_legacy_slug_campaign_url_still_resolves_whatsapp_og_tags(): void
    {
        $artRel = 'campaign-arts/art_LEGACY_test.png';
        $this->createFakePngInPublicStorage($artRel, 900, 900);

        PromotionCampaign::create([
            'owner_type'        => 'COMPOSER',
            'owner_id'          => $this->owner->id,
            'title'             => 'Campanha Legada',
            'target_type'       => 'PROFILE',
            'campaign_type'     => 'vitrine',
            'target_id'         => 'nethone-carvalho-' . $this->owner->id,
            'destination'       => 'Instagram',
            'campaign_code'     => 'LEG123',
            'public_url'        => asset("/p/nethone-carvalho-{$this->owner->id}/LEG123"),
            'generated_art_url' => asset('storage/' . $artRel),
            'status'            => 'active',
        ]);

        $botRes = $this->withHeaders([
            'User-Agent' => 'WhatsApp/2.23.20.0',
        ])->get("/p/nethone-carvalho-{$this->owner->id}/LEG123");

        $botRes->assertStatus(200);
        $this->assertStringContainsString('campaign-arts/shares/art_LEGACY_test.jpg', $botRes->getContent());
    }

    public function test_upload_topmidia_share_image_forbids_other_users_and_non_song_campaigns(): void
    {
        $track = $this->createTrack();

        $songCampaign = PromotionCampaign::create([
            'owner_type'       => 'COMPOSER',
            'owner_id'         => $this->owner->id,
            'title'            => 'Campanha Música',
            'target_type'      => 'SONG',
            'campaign_type'    => 'song',
            'target_id'        => 'nethonecarvalho',
            'featured_song_id' => $track->id,
            'destination'      => 'WhatsApp',
            'campaign_code'    => 'AUTH11',
            'public_url'       => asset('/p/nethonecarvalho/AUTH11'),
            'status'           => 'active',
        ]);

        $vitrineCampaign = PromotionCampaign::create([
            'owner_type'    => 'COMPOSER',
            'owner_id'      => $this->owner->id,
            'title'         => 'Campanha Vitrine',
            'target_type'   => 'PROFILE',
            'campaign_type' => 'vitrine',
            'target_id'     => 'nethonecarvalho',
            'destination'   => 'WhatsApp',
            'campaign_code' => 'VITR11',
            'public_url'    => asset('/p/nethonecarvalho/VITR11'),
            'status'        => 'active',
        ]);

        // Outro usuário não pode enviar imagem para a campanha do dono
        $this->actingAs($this->otherUser)
            ->postJson("/escritorio-virtual/campanhas/{$songCampaign->id}/topmidia-share-image", [
                'image' => UploadedFile::fake()->image('hack.jpg', 600, 600),
            ])
            ->assertStatus(404);

        // Campanha sem música em destaque retorna 422
        $this->actingAs($this->owner)
            ->postJson("/escritorio-virtual/campanhas/{$vitrineCampaign->id}/topmidia-share-image", [
                'image' => UploadedFile::fake()->image('vitrine.jpg', 600, 600),
            ])
            ->assertStatus(422);
    }

    public function test_campaign_dashboard_enrichment_marks_song_without_art_as_needing_topmidia_render(): void
    {
        $track = $this->createTrack();

        $campaign = PromotionCampaign::create([
            'owner_type'       => 'COMPOSER',
            'owner_id'         => $this->owner->id,
            'title'            => 'Campanha Sem Arte',
            'target_type'      => 'SONG',
            'campaign_type'    => 'song',
            'target_id'        => 'nethonecarvalho',
            'featured_song_id' => $track->id,
            'destination'      => 'WhatsApp',
            'campaign_code'    => 'ENR100',
            'public_url'       => asset('/p/nethonecarvalho/ENR100'),
            'status'           => 'active',
        ]);

        $campaign->load(['featuredSong.category', 'arts']);
        $service = app(CampaignShareService::class);
        $service->enrichCampaignsForDashboard(collect([$campaign]), $this->owner);

        $this->assertTrue($campaign->needs_topmidia_share_render);
        $this->assertNull($campaign->topmidia_share_image_url);
        $this->assertTrue($campaign->featuredSong->has_topmidia_image_assets);
        $this->assertNotEmpty($campaign->featuredSong->enriched_composers);

        // Após salvar a imagem 1:1 do TopMídia, não precisa mais renderizar e retorna a URL
        $tmpImg = $this->createFakePngInPublicStorage('temp/tm_rendered.png', 1080, 1080);
        $service->saveTopMidia1x1Image($track, $tmpImg, $this->owner->id);

        $campaign->refresh()->load(['featuredSong.category', 'arts']);
        $service->enrichCampaignsForDashboard(collect([$campaign]), $this->owner);

        $this->assertFalse($campaign->needs_topmidia_share_render);
        $this->assertStringContainsString("topmidia-images/{$track->id}/1-1_{$this->owner->id}.jpg", $campaign->topmidia_share_image_url);
    }

    public function test_admin_can_list_targets_and_save_all_4_promoter_images_and_promoter_campaign_uses_1x1_exclusively(): void
    {
        $admin = User::factory()->create([
            'name'  => 'Admin TopMidia',
            'email' => 'admin_tm_promoter@test.com',
        ]);
        $promoter = User::factory()->create([
            'name'           => 'Promoter Oficial',
            'nome_artistico' => 'Promoter Oficial',
            'email'          => 'promoter_tm_share@test.com',
        ]);

        $adminRole = DB::table('roles')->where('slug', 'admin')->first();
        $adminRoleId = $adminRole ? $adminRole->id : DB::table('roles')->insertGetId([
            'name'       => 'Admin',
            'slug'       => 'admin',
            'active'     => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $promoterRole = DB::table('roles')->where('slug', 'promoter')->first();
        $promoterRoleId = $promoterRole ? $promoterRole->id : DB::table('roles')->insertGetId([
            'name'       => 'Promoter',
            'slug'       => 'promoter',
            'active'     => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('user_role')->insert([
            ['user_id' => $admin->id, 'role_id' => $adminRoleId, 'active' => 1, 'created_at' => now(), 'updated_at' => now()],
            ['user_id' => $promoter->id, 'role_id' => $promoterRoleId, 'active' => 1, 'created_at' => now(), 'updated_at' => now()],
        ]);

        $promoterLandpage = ComposerLandpage::create([
            'user_id'      => $promoter->id,
            'slug'         => 'promoteroficial',
            'is_published' => true,
        ]);

        $track = $this->createTrack();
        $service = app(CampaignShareService::class);

        // Salva imagem 1:1 do compositor primeiro — Promoter NUNCA deve receber a imagem do compositor
        $composerImg = $this->createFakePngInPublicStorage('temp/composer_only.png', 1080, 1080);
        $service->saveTopMidia1x1Image($track, $composerImg, $this->owner->id);

        $promoterCampaign = PromotionCampaign::create([
            'owner_type'       => 'PROMOTER',
            'owner_id'         => $promoter->id,
            'title'            => 'Divulgação Promoter',
            'target_type'      => 'SONG',
            'campaign_type'    => 'song',
            'target_id'        => 'promoteroficial',
            'featured_song_id' => $track->id,
            'destination'      => 'WhatsApp',
            'campaign_code'    => 'PROM11',
            'public_url'       => asset('/p/promoteroficial/PROM11'),
            'status'           => 'active',
        ]);

        // Antes de gerar as imagens de Promoter: campanha do Promoter NÃO vaza imagem do compositor
        $promoterCampaign->load(['featuredSong.category', 'arts']);
        $service->enrichCampaignsForDashboard(collect([$promoterCampaign]), $promoter, 'promoter');
        $this->assertTrue($promoterCampaign->use_promoter_topmidia_image);
        $this->assertNull($promoterCampaign->topmidia_share_image_url);
        $this->assertTrue($promoterCampaign->needs_topmidia_share_render);

        // Não-admin é bloqueado nos endpoints em lote de imagens de promoter
        $this->actingAs($promoter)
            ->withSession(['active_role' => 'promoter'])
            ->getJson('/escritorio-virtual/topmidia/promoter-images-targets')
            ->assertStatus(403);

        $this->actingAs($promoter)
            ->withSession(['active_role' => 'promoter'])
            ->postJson("/escritorio-virtual/topmidia/save-promoter-images/{$track->id}", [
                'image_1_1' => UploadedFile::fake()->image('p1x1.jpg', 1080, 1080),
            ])
            ->assertStatus(403);

        // Admin lista alvos para geração em massa
        $targetsRes = $this->actingAs($admin)
            ->withSession(['active_role' => 'admin'])
            ->getJson('/escritorio-virtual/topmidia/promoter-images-targets');

        $targetsRes->assertStatus(200)
            ->assertJson(['success' => true, 'total' => 1, 'missing_count' => 1]);

        // Admin salva todas as 4 resoluções exclusivas para Promoter
        $saveRes = $this->actingAs($admin)
            ->withSession(['active_role' => 'admin'])
            ->post("/escritorio-virtual/topmidia/save-promoter-images/{$track->id}", [
                'image_1_1'  => UploadedFile::fake()->image('p_1_1.jpg', 1080, 1080),
                'image_4_5'  => UploadedFile::fake()->image('p_4_5.jpg', 1080, 1350),
                'image_9_16' => UploadedFile::fake()->image('p_9_16.jpg', 1080, 1920),
                'image_16_9' => UploadedFile::fake()->image('p_16_9.jpg', 1920, 1080),
            ]);

        $saveRes->assertStatus(200)
            ->assertJson([
                'success'             => true,
                'track_id'            => $track->id,
                'has_promoter_images' => true,
            ]);

        $track->refresh();
        $this->assertTrue($service->trackHasCompletePromoterImages($track));
        $this->assertFileExists(Storage::disk('public')->path("topmidia-images/{$track->id}/1-1_promoter.jpg"));
        $this->assertFileExists(Storage::disk('public')->path("topmidia-images/{$track->id}/4-5_promoter.jpg"));
        $this->assertFileExists(Storage::disk('public')->path("topmidia-images/{$track->id}/9-16_promoter.jpg"));
        $this->assertFileExists(Storage::disk('public')->path("topmidia-images/{$track->id}/16-9_promoter.jpg"));

        // Agora o dashboard do Promoter traz imediatamente a imagem 1:1 exclusiva do Promoter
        $promoterCampaign->refresh()->load(['featuredSong.category', 'arts']);
        $service->enrichCampaignsForDashboard(collect([$promoterCampaign]), $promoter, 'promoter');
        $this->assertTrue($promoterCampaign->use_promoter_topmidia_image);
        $this->assertFalse($promoterCampaign->needs_topmidia_share_render);
        $this->assertStringContainsString("topmidia-images/{$track->id}/1-1_promoter.jpg", $promoterCampaign->topmidia_share_image_url);

        // E o Open Graph / WhatsApp do link do Promoter entrega EXCLUSIVAMENTE 1-1_promoter.jpg
        $botRes = $this->withHeaders([
            'User-Agent' => 'WhatsApp/2.23.20.0',
        ])->get('/p/promoteroficial/PROM11');

        $botRes->assertStatus(200);
        $html = $botRes->getContent();
        $this->assertStringContainsString("topmidia-images/{$track->id}/1-1_promoter.jpg", $html);
        $this->assertStringNotContainsString("topmidia-images/{$track->id}/1-1_{$this->owner->id}.jpg", $html);

        // Enquanto isso, a campanha do compositor continua trazendo a imagem 1:1 do compositor
        $composerCampaign = PromotionCampaign::create([
            'owner_type'       => 'COMPOSER',
            'owner_id'         => $this->owner->id,
            'title'            => 'Divulgação Compositor',
            'target_type'      => 'SONG',
            'campaign_type'    => 'song',
            'target_id'        => 'nethonecarvalho',
            'featured_song_id' => $track->id,
            'destination'      => 'WhatsApp',
            'campaign_code'    => 'COMP11',
            'public_url'       => asset('/p/nethonecarvalho/COMP11'),
            'status'           => 'active',
        ]);

        $composerCampaign->load(['featuredSong.category', 'arts']);
        $service->enrichCampaignsForDashboard(collect([$composerCampaign]), $this->owner, 'compositor');
        $this->assertFalse($composerCampaign->use_promoter_topmidia_image);
        $this->assertStringContainsString("topmidia-images/{$track->id}/1-1_{$this->owner->id}.jpg", $composerCampaign->topmidia_share_image_url);
    }
}
