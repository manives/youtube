<?php

namespace Tests\Feature;

use App\Models\MusicCategory;
use App\Models\MusicTrack;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TopMidiaMediaFilterTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;
    protected MusicCategory $category;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::factory()->create([
            'email' => 'admin_topmidia@test.com',
            'name'  => 'Admin TopMidia',
        ]);

        $adminRole = DB::table('roles')->where('slug', 'admin')->first();
        if (!$adminRole) {
            $adminRoleId = DB::table('roles')->insertGetId([
                'name'       => 'Admin',
                'slug'       => 'admin',
                'active'     => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $adminRoleId = $adminRole->id;
        }

        DB::table('user_role')->insert([
            'user_id'    => $this->adminUser->id,
            'role_id'    => $adminRoleId,
            'active'     => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->category = MusicCategory::firstOrCreate(
            ['slug' => 'sertanejo'],
            ['name' => 'Sertanejo', 'is_active' => true]
        );
    }

    public function test_can_view_topmidia_index_with_media_stats(): void
    {
        // Track with both images and videos
        MusicTrack::create([
            'title'       => 'Música Completa',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => [
                'topmidia'        => ['format_states' => ['1:1' => ['titlePosition' => 'bottom']]],
                'topmidia_videos' => ['comp_1' => ['1:1' => ['15s' => ['url' => 'http://example.com/video.mp4']]]],
            ],
        ]);

        // Track with only images (no videos)
        MusicTrack::create([
            'title'       => 'Música Sem Vídeo',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => [
                'topmidia' => ['format_states' => ['1:1' => ['titlePosition' => 'bottom']]],
            ],
        ]);

        // Track with neither images nor videos
        MusicTrack::create([
            'title'       => 'Música Sem Mídia',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => null,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->get(route('topmidia.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('DashboardV2/TopMidia/Index')
                ->has('mediaStats')
                ->where('mediaStats.total', 3)
                ->where('mediaStats.missing_images', 1)
                ->where('mediaStats.missing_videos', 2)
                ->where('mediaStats.missing_any', 2)
                ->where('mediaStats.missing_both', 1)
                ->where('mediaStats.complete', 1)
        );
    }

    public function test_can_filter_tracks_missing_images(): void
    {
        MusicTrack::create([
            'title'       => 'Com Imagem',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => [
                'topmidia' => ['format_states' => ['1:1' => ['titlePosition' => 'bottom']]],
            ],
        ]);

        MusicTrack::create([
            'title'       => 'Sem Imagem',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => null,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->get(route('topmidia.index', ['media_status' => 'missing_images']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('DashboardV2/TopMidia/Index')
                ->where('musicas.total', 1)
                ->where('musicas.data.0.title', 'Sem Imagem')
                ->where('musicas.data.0.has_image_assets', false)
        );
    }

    public function test_can_filter_tracks_missing_videos(): void
    {
        MusicTrack::create([
            'title'       => 'Com Vídeo',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => [
                'topmidia_videos' => ['comp_1' => ['1:1' => ['15s' => ['url' => 'http://example.com/v.mp4']]]],
            ],
        ]);

        MusicTrack::create([
            'title'       => 'Sem Vídeo',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => null,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->get(route('topmidia.index', ['media_status' => 'missing_videos']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('DashboardV2/TopMidia/Index')
                ->where('musicas.total', 1)
                ->where('musicas.data.0.title', 'Sem Vídeo')
                ->where('musicas.data.0.has_video_assets', false)
        );
    }

    public function test_can_filter_tracks_complete(): void
    {
        MusicTrack::create([
            'title'       => 'Música 100% Pronta',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => [
                'topmidia'        => ['format_states' => ['1:1' => ['titlePosition' => 'bottom']]],
                'topmidia_videos' => ['comp_1' => ['1:1' => ['15s' => ['url' => 'http://example.com/v.mp4']]]],
            ],
        ]);

        MusicTrack::create([
            'title'       => 'Música Incompleta',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'metadata'    => [
                'topmidia' => ['format_states' => ['1:1' => ['titlePosition' => 'bottom']]],
            ],
        ]);

        $response = $this->actingAs($this->adminUser)
            ->get(route('topmidia.index', ['media_status' => 'complete']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('DashboardV2/TopMidia/Index')
                ->where('musicas.total', 1)
                ->where('musicas.data.0.title', 'Música 100% Pronta')
                ->where('musicas.data.0.has_image_assets', true)
                ->where('musicas.data.0.has_video_assets', true)
        );
    }

    protected function createPromoterUser(): User
    {
        $promoter = User::factory()->create([
            'email' => 'promoter@test.com',
            'name'  => 'Promoter Teste',
        ]);

        $role = DB::table('roles')->where('slug', 'promoter')->first();
        if (!$role) {
            $roleId = DB::table('roles')->insertGetId([
                'name'       => 'Promoter',
                'slug'       => 'promoter',
                'active'     => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $roleId = $role->id;
        }

        DB::table('user_role')->insert([
            'user_id'    => $promoter->id,
            'role_id'    => $roleId,
            'active'     => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $promoter;
    }

    public function test_promoter_can_view_topmidia_menu_item(): void
    {
        $promoter = $this->createPromoterUser();

        $response = $this->actingAs($promoter)
            ->withSession(['active_role' => 'promoter'])
            ->get(route('topmidia.index'));

        $response->assertStatus(200);
        $response->assertInertia(function ($page) {
            $page->component('DashboardV2/TopMidia/Index');
            $menus = $page->toArray()['props']['menus'] ?? [];
            $hasTopMidia = false;
            foreach ($menus as $group) {
                if (!empty($group['children'])) {
                    foreach ($group['children'] as $child) {
                        if (($child['url'] ?? '') === '/escritorio-virtual/topmidia') {
                            $hasTopMidia = true;
                            break 2;
                        }
                    }
                }
            }
            $this->assertTrue($hasTopMidia, 'TopMídia menu item was not found in menus shared props for promoter');
        });
    }

    public function test_promoter_only_sees_tracks_with_promoter_ok_or_in_processing(): void
    {
        $promoter = $this->createPromoterUser();

        $completePromoterVideos = [
            'promoter' => [
                '1:1'  => [15 => ['url' => 'https://compositor.top/storage/p_1x1.mp4']],
                '4:5'  => [15 => ['url' => 'https://compositor.top/storage/p_4x5.mp4']],
                '9:16' => [15 => ['url' => 'https://compositor.top/storage/p_9x16.mp4']],
                '16:9' => [15 => ['url' => 'https://compositor.top/storage/p_16x9.mp4']],
            ],
        ];
        $completeImages = [
            'format_states' => ['1:1' => ['titleScale' => 1.0]],
        ];

        // 1. Música com Promoter OK (imagens + 4 vídeos promoter) -> DEVE aparecer
        $promoterOkTrack = MusicTrack::create([
            'title'       => 'Música Promoter OK',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'metadata'    => [
                'topmidia'        => $completeImages,
                'topmidia_videos' => $completePromoterVideos,
            ],
        ]);

        // 2. Música com imagens apenas (sem vídeos promoter) -> NÃO deve aparecer
        MusicTrack::create([
            'title'       => 'Música Só Imagens',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'metadata'    => [
                'topmidia' => $completeImages,
            ],
        ]);

        // 3. Música com 4 vídeos promoter apenas (sem imagens) -> NÃO deve ter Promoter OK e NÃO deve aparecer
        MusicTrack::create([
            'title'       => 'Música Só Vídeos Sem Imagens',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'metadata'    => [
                'topmidia_videos' => $completePromoterVideos,
            ],
        ]);

        // 4. Música em processamento de vídeos promoter -> DEVE aparecer com status de geração
        $processingTrack = MusicTrack::create([
            'title'       => 'Música Em Processamento Promoter',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'metadata'    => [
                'topmidia' => $completeImages,
            ],
        ]);

        \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $processingTrack->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => 'promoter',
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'processing',
            'started_at'  => now(),
        ]);

        // 5. Música em rascunho -> NÃO deve aparecer
        MusicTrack::create([
            'title'       => 'Música Rascunho',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'draft',
            'is_active'   => true,
            'metadata'    => [
                'topmidia'        => $completeImages,
                'topmidia_videos' => $completePromoterVideos,
            ],
        ]);

        $response = $this->actingAs($promoter)
            ->withSession(['active_role' => 'promoter'])
            ->get(route('topmidia.index'));

        $response->assertStatus(200);
        $response->assertInertia(function ($page) use ($promoterOkTrack, $processingTrack) {
            $page->component('DashboardV2/TopMidia/Index')
                ->where('isAdmin', false)
                ->where('isPromoter', true)
                ->where('activePromoterQueueCount', 1)
                ->where('musicas.total', 2);

            $data = collect($page->toArray()['props']['musicas']['data'])->keyBy('id');
            $this->assertTrue($data->has($promoterOkTrack->id));
            $this->assertTrue((bool) $data[$promoterOkTrack->id]['has_promoter_ok']);
            $this->assertTrue($data->has($processingTrack->id));
            $this->assertTrue((bool) $data[$processingTrack->id]['has_promoter_job_in_progress']);
            $this->assertFalse((bool) $data[$processingTrack->id]['has_promoter_ok']);
        });
    }

    public function test_multi_role_admin_switching_to_promoter_sees_promoter_view_only(): void
    {
        // Admin que também possui papel promoter e troca active_role para promoter
        $promoterRole = DB::table('roles')->where('slug', 'promoter')->first();
        if (!$promoterRole) {
            $promoterRoleId = DB::table('roles')->insertGetId([
                'name'       => 'Promoter',
                'slug'       => 'promoter',
                'active'     => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $promoterRoleId = $promoterRole->id;
        }

        DB::table('user_role')->updateOrInsert(
            ['user_id' => $this->adminUser->id, 'role_id' => $promoterRoleId],
            ['active' => 1, 'created_at' => now(), 'updated_at' => now()]
        );

        // Música publicada SEM mídias promoter não deve aparecer quando o admin entra como promoter
        MusicTrack::create([
            'title'       => 'Música Sem Promoter OK',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'metadata'    => null,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'promoter'])
            ->get(route('topmidia.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('DashboardV2/TopMidia/Index')
                ->where('isAdmin', false)
                ->where('isPromoter', true)
                ->where('musicas.total', 0)
        );
    }

    public function test_promoter_can_queue_promoter_video(): void
    {
        $promoter = $this->createPromoterUser();

        $track = MusicTrack::create([
            'title'       => 'Música Obra para Promoter',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'audio_file'  => 'audio/test.mp3',
        ]);

        $response = $this->actingAs($promoter)
            ->withSession(['active_role' => 'promoter'])
            ->postJson(route('topmidia.queue-promoter', $track));

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
        ]);

        $this->assertDatabaseHas('topmidia_video_jobs', [
            'track_id'    => $track->id,
            'composer_id' => 'promoter',
            'user_id'     => $promoter->id,
        ]);
    }

    public function test_user_without_permission_cannot_access_topmidia(): void
    {
        $cantor = User::factory()->create([
            'email' => 'cantor@test.com',
            'name'  => 'Cantor Teste',
        ]);

        $role = DB::table('roles')->where('slug', 'cantor')->first();
        if (!$role) {
            $roleId = DB::table('roles')->insertGetId([
                'name'       => 'Cantor',
                'slug'       => 'cantor',
                'active'     => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $roleId = $role->id;
        }

        DB::table('user_role')->insert([
            'user_id'    => $cantor->id,
            'role_id'    => $roleId,
            'active'     => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($cantor)
            ->withSession(['active_role' => 'cantor'])
            ->get(route('topmidia.index'));

        $response->assertStatus(403);
    }

    public function test_promoter_video_inherits_composer_aesthetics_chorus_start_and_disables_equalizer(): void
    {
        $track = MusicTrack::create([
            'title'           => 'Corpo Sem Dono',
            'uploaded_by'     => $this->adminUser->id,
            'category_id'     => $this->category->id,
            'status'          => 'published',
            'is_active'       => true,
            'audio_file'      => 'audio/corpo_sem_dono.mp3',
            'cover_image'     => 'covers/corpo_sem_dono.jpg',
            'lyrics'          => "Lembra do pensamento\nCorpo sem dono na noite",
            'chorus_settings' => [
                'prod' => ['start' => 45, 'end' => 75],
            ],
        ]);

        // Simula um job concluído do compositor no formato 1:1 com toda a estética personalizada
        \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => '99',
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'completed',
            'settings'    => [
                'format'                   => '1:1',
                'title'                    => 'Corpo Sem Dono',
                'custom_subtitle'          => 'UMA CANÇÃO • SERTANEJO SOFRÊNCIA',
                'genre'                    => 'Sertanejo Sofrência',
                'cover_url'                => 'https://compositor.top/storage/covers/corpo_sem_dono.jpg',
                'audio_url'                => 'https://compositor.top/storage/audio/corpo_sem_dono.mp3',
                'audio_start_time'         => 45,
                'duration'                 => 15,
                'logo_align'               => 'center',
                'title_position'           => 'center',
                'theme'                    => ['primary' => '#a855f7', 'glow' => '#c084fc', 'accent' => '#ec4899'],
                'show_progress_bar'        => true,
                'progress_bar_orientation' => 'horizontal',
                'progress_direction'       => 'crescente',
                'show_equalizer'           => true, // Mesmo se compositor tivesse equalizer, promoter deve manter apenas barra de progresso
                'show_lyrics'              => true,
                'custom_positions'         => [
                    'logo'        => ['x' => 378, 'y' => 60],
                    'title'       => ['x' => 270, 'y' => 150],
                    'progressBar' => ['x' => 189, 'y' => 980],
                    'lyrics'      => ['x' => 540, 'y' => 760],
                ],
                'composers' => [
                    ['id' => 99, 'name' => 'Nethone Carvalho', 'avatar' => 'https://compositor.top/foto.jpg', 'profile_url' => 'https://compositor.top/p/nethone'],
                ],
            ],
        ]);

        $response = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.queue-promoter', $track));

        $response->assertStatus(200)->assertJson(['success' => true]);

        $promoterJob = \App\Models\TopmidiaVideoJob::where('track_id', $track->id)
            ->where('composer_id', 'promoter')
            ->where('format', '1:1')
            ->firstOrFail();

        $settings = $promoterJob->settings;
        $this->assertEquals('Corpo Sem Dono', $settings['title']);
        $this->assertEquals('UMA CANÇÃO • SERTANEJO SOFRÊNCIA', $settings['custom_subtitle']);
        $this->assertEquals('https://compositor.top/storage/covers/corpo_sem_dono.jpg', $settings['cover_url']);
        $this->assertEquals(45, $settings['audio_start_time']);
        $this->assertEquals(15, $promoterJob->duration);
        $this->assertEquals(15, $settings['duration']);
        $this->assertEquals('center', $settings['logo_align']);
        $this->assertEquals('center', $settings['title_position']);
        $this->assertEquals(['x' => 189, 'y' => 980], $settings['custom_positions']['progressBar']);
        $this->assertEquals('#a855f7', $settings['theme']['primary']);
        $this->assertTrue($settings['show_progress_bar']);
        $this->assertFalse($settings['show_equalizer']);
        $this->assertTrue($settings['show_lyrics']);
        $this->assertTrue($settings['is_promoter']);
        $this->assertTrue($settings['hide_composer_photo']);
        $this->assertTrue($settings['hide_composer_url']);
        $this->assertSame([], $settings['composers']);
    }

    public function test_promoter_video_falls_back_to_video_format_states_and_chorus_when_no_composer_job_exists(): void
    {
        $track = MusicTrack::create([
            'title'           => 'Amor de Cicatriz',
            'uploaded_by'     => $this->adminUser->id,
            'category_id'     => $this->category->id,
            'status'          => 'published',
            'is_active'       => true,
            'audio_file'      => 'audio/amor.mp3',
            'cover_image'     => 'covers/amor.jpg',
            'lyrics'          => "Linha 1 do refrao\nLinha 2 do refrao",
            'chorus_settings' => [
                'prod' => ['start' => 38.5, 'end' => 68.5],
            ],
            'metadata' => [
                'topmidia_video_settings' => [
                    'custom_subtitle'     => 'UMA CANÇÃO • SERTANEJO ROMÂNTICO',
                    'video_format_states' => [
                        '9:16' => [
                            'logoAlign'              => 'center',
                            'titlePosition'          => 'center',
                            'titleScale'             => 0.9,
                            'showProgressBar'        => true,
                            'progressBarOrientation' => 'horizontal',
                            'progressDirection'      => 'crescente',
                            'showEqualizer'          => true,
                            'customPositions'        => [
                                'progressBar' => ['x' => 180, 'y' => 1720],
                            ],
                            'theme' => ['primary' => '#ec4899', 'glow' => '#f472b6'],
                        ],
                    ],
                ],
            ],
        ]);

        $response = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.queue-promoter', $track));

        $response->assertStatus(200)->assertJson(['success' => true]);

        $job916 = \App\Models\TopmidiaVideoJob::where('track_id', $track->id)
            ->where('composer_id', 'promoter')
            ->where('format', '9:16')
            ->firstOrFail();

        $s = $job916->settings;
        $this->assertEquals('Amor de Cicatriz', $s['title']);
        $this->assertEquals('UMA CANÇÃO • SERTANEJO ROMÂNTICO', $s['custom_subtitle']);
        $this->assertStringContainsString('covers/amor.jpg', $s['cover_url']);
        $this->assertEquals(38.5, $s['audio_start_time']);
        $this->assertEquals(15, $s['duration']);
        $this->assertEquals('center', $s['logo_align']);
        $this->assertEquals('center', $s['title_position']);
        $this->assertEquals(['x' => 180, 'y' => 1720], $s['custom_positions']['progressBar']);
        $this->assertEquals('#ec4899', $s['theme']['primary']);
        $this->assertTrue($s['show_progress_bar']);
        $this->assertFalse($s['show_equalizer']);
        $this->assertSame([], $s['composers']);
        $this->assertNotEmpty($s['timed_lyrics']);
    }

    public function test_video_queue_count_is_exact_for_two_composers_plus_promoter_and_deduplicates_active_jobs(): void
    {
        $composer1 = User::factory()->create([
            'name'           => 'Néthone Carvalho',
            'nome_artistico' => 'Néthone Carvalho',
        ]);
        $composer2 = User::factory()->create([
            'name'           => 'Jéssica Jardim',
            'nome_artistico' => 'Jéssica Jardim',
        ]);

        $track = MusicTrack::create([
            'title'       => 'Corpo Sem Dono',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'audio_file'  => 'audio/corpo_sem_dono.mp3',
            'composers'   => [
                ['id' => $composer1->id, 'name' => 'Néthone Carvalho'],
                ['id' => $composer2->id, 'name' => 'Jéssica Jardim'],
            ],
        ]);

        // Adiciona créditos para a geração de vídeos no teste
        app(\App\Services\ToolCreditService::class)->addCredits($this->adminUser, 'topmidia', 100, 'Test credits');

        // 1) Solicita geração em lote para 2 compositores (4 resoluções cada = 8 vídeos)
        // Inclui propositalmente um compositor duplicado e uma entrada 'promoter' para validar deduplicação/sanitização
        $batchPayload = [
            'all_formats' => true,
            'formats'     => ['1:1', '4:5', '9:16', '16:9', '1:1'],
            'duration'    => 15,
            'batch'       => true,
            'settings'    => [
                'composers' => [
                    ['id' => $composer1->id, 'name' => 'Néthone Carvalho'],
                    ['id' => $composer2->id, 'name' => 'Jéssica Jardim'],
                    ['id' => $composer1->id, 'name' => 'Néthone Carvalho'],
                    ['id' => 'promoter', 'name' => 'Promoter'],
                ],
            ],
        ];

        $composerRes = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.queue-job', $track), $batchPayload);

        $composerRes->assertStatus(200)->assertJson([
            'success'            => true,
            'jobs_count'         => 8,
            'active_queue_count' => 8,
        ]);
        $this->assertCount(8, $composerRes->json('jobs'));
        $this->assertEquals(8, \App\Models\TopmidiaVideoJob::whereIn('status', ['pending', 'processing'])->count());

        // 2) Re-submeter o mesmo lote enquanto jobs estão pendentes não deve duplicar na fila
        $composerRes2 = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.queue-job', $track), $batchPayload);

        $composerRes2->assertStatus(200)->assertJson([
            'success'            => true,
            'jobs_count'         => 8,
            'active_queue_count' => 8,
        ]);
        $this->assertEquals(8, \App\Models\TopmidiaVideoJob::whereIn('status', ['pending', 'processing'])->count());

        // 3) Solicita os 4 vídeos para promoter -> total exato deve ser 8 + 4 = 12
        $promoterRes = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.queue-promoter', $track));

        $promoterRes->assertStatus(200)->assertJson([
            'success'            => true,
            'jobs_count'         => 4,
            'active_queue_count' => 12,
        ]);
        $this->assertEquals(12, \App\Models\TopmidiaVideoJob::whereIn('status', ['pending', 'processing'])->count());

        // 4) Re-solicitar promoter não aumenta além de 12
        $promoterRes2 = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.queue-promoter', $track));

        $promoterRes2->assertStatus(200)->assertJson([
            'success'            => true,
            'jobs_count'         => 4,
            'active_queue_count' => 12,
        ]);

        // 5) Página principal e endpoint de monitoramento devem refletir exatamente 12
        $indexRes = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->get(route('topmidia.index'));

        $indexRes->assertStatus(200);
        $indexRes->assertInertia(fn ($page) =>
            $page->component('DashboardV2/TopMidia/Index')
                ->where('activeQueueCount', 12)
                ->where('musicas.data.0.has_video_job_in_progress', true)
                ->where('musicas.data.0.has_promoter_job_in_progress', true)
        );

        // 6) Quando 1 vídeo é concluído, contagem cai exatamente para 11 (nunca 15)
        $firstJob = \App\Models\TopmidiaVideoJob::where('track_id', $track->id)->firstOrFail();
        $firstJob->update(['status' => 'completed', 'completed_at' => now()]);

        $monitoringRes = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->getJson(route('topmidia.queue-monitoring'));

        $monitoringRes->assertStatus(200)->assertJson([
            'success'            => true,
            'active_queue_count' => 11,
            'stats'              => [
                'pending'    => 11,
                'processing' => 0,
                'completed'  => 1,
            ],
        ]);
    }

    public function test_promoter_only_queue_does_not_flag_composer_video_rendering_and_recovers_stale_jobs(): void
    {
        $track = MusicTrack::create([
            'title'       => 'Faixa Apenas Promoter',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'audio_file'  => 'audio/promoter_only.mp3',
        ]);

        $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.queue-promoter', $track))
            ->assertStatus(200)
            ->assertJson(['active_queue_count' => 4]);

        // Simula um job travado há 20 min com 3 tentativas (deve ser marcado como failed e sair da contagem ativa)
        \App\Models\TopmidiaVideoJob::create([
            'track_id'   => $track->id,
            'user_id'    => $this->adminUser->id,
            'composer_id'=> '999',
            'format'     => '1:1',
            'duration'   => 15,
            'status'     => 'processing',
            'attempts'   => 3,
            'started_at' => now()->subMinutes(20),
            'settings'   => [],
        ]);

        $indexRes = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->get(route('topmidia.index'));

        $indexRes->assertStatus(200);
        $indexRes->assertInertia(fn ($page) =>
            $page->component('DashboardV2/TopMidia/Index')
                ->where('activeQueueCount', 4)
                ->where('musicas.data.0.has_video_job_in_progress', false)
                ->where('musicas.data.0.has_promoter_job_in_progress', true)
        );
    }

    public function test_admin_can_cancel_processing_job_and_worker_heartbeat_receives_cancel_signal(): void
    {
        $track = MusicTrack::create([
            'title'       => 'Música Cancelamento',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
        ]);

        $job = \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => 'promoter',
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'processing',
            'started_at'  => now(),
        ]);

        $response = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.cancel-job', $job));

        $response->assertStatus(200)
            ->assertJson([
                'success'        => true,
                'was_processing' => true,
            ]);

        $this->assertDatabaseMissing('topmidia_video_jobs', ['id' => $job->id]);

        // Worker local consulta heartbeat e deve receber cancelled: true imediatamente
        $secret = config('services.topmidia.worker_secret', env('TOPMIDIA_WORKER_SECRET', 'compositortop_worker_secret_2026'));
        $hbRes = $this->withHeaders(['X-Worker-Secret' => $secret])
            ->postJson('/api/topmidia/heartbeat', [
                'worker_id' => 'worker-test',
                'job_id'    => $job->id,
                'progress'  => 40,
            ]);

        $hbRes->assertStatus(200)
            ->assertJson([
                'success'   => true,
                'cancelled' => true,
            ]);
    }

    public function test_admin_can_cancel_all_active_jobs_in_bulk(): void
    {
        $track = MusicTrack::create([
            'title'       => 'Música Lote Cancelar',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
        ]);

        $processingJob = \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => '99',
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'processing',
            'started_at'  => now(),
        ]);
        \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => '99',
            'format'      => '4:5',
            'duration'    => 15,
            'status'      => 'pending',
        ]);
        $completedJob = \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => 'promoter',
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'completed',
        ]);

        $res = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->postJson(route('topmidia.cancel-active-jobs'));

        $res->assertStatus(200)
            ->assertJson([
                'success'         => true,
                'cancelled_count' => 2,
            ]);

        $this->assertDatabaseMissing('topmidia_video_jobs', ['id' => $processingJob->id]);
        $this->assertDatabaseHas('topmidia_video_jobs', ['id' => $completedJob->id]);
    }

    public function test_admin_can_delete_completed_video_and_removes_file_and_metadata(): void
    {
        \Illuminate\Support\Facades\Storage::fake('public');

        $track = MusicTrack::create([
            'title'       => 'Música Excluir Vídeo',
            'uploaded_by' => $this->adminUser->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
        ]);

        $path = "topmidia_videos/{$track->id}/comp_promoter_1-1_15s.mp4";
        \Illuminate\Support\Facades\Storage::disk('public')->put($path, 'fake-mp4-bytes');

        $track->metadata = [
            'topmidia_videos' => [
                'promoter' => [
                    '1:1' => [
                        15 => [
                            'url'  => "https://compositor.top/storage/{$path}",
                            'path' => $path,
                        ],
                    ],
                ],
            ],
        ];
        $track->save();

        $job = \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => 'promoter',
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'completed',
            'output_path' => $path,
            'output_url'  => "https://compositor.top/storage/{$path}",
        ]);

        $res = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->deleteJson(route('topmidia.delete-job', $job));

        $res->assertStatus(200)
            ->assertJson([
                'success' => true,
                'action'  => 'deleted',
            ]);

        \Illuminate\Support\Facades\Storage::disk('public')->assertMissing($path);
        $this->assertDatabaseMissing('topmidia_video_jobs', ['id' => $job->id]);

        $track->refresh();
        $meta = is_string($track->metadata) ? json_decode($track->metadata, true) : ($track->metadata ?? []);
        $this->assertArrayNotHasKey('topmidia_videos', $meta);
    }

    public function test_deleting_video_for_one_composer_does_not_delete_videos_of_other_composers_or_promoter(): void
    {
        \Illuminate\Support\Facades\Storage::fake('public');

        $composer1 = User::factory()->create(['name' => 'Fa Mendes']);
        $composer2 = User::factory()->create(['name' => 'Néthone Carvalho']);
        $composer3 = User::factory()->create(['name' => 'Tony Neto']);

        $track = MusicTrack::create([
            'title'       => 'Trava De Segurança',
            'uploaded_by' => $composer2->id,
            'category_id' => $this->category->id,
            'status'      => 'published',
            'is_active'   => true,
            'composers'   => [
                ['id' => $composer1->id, 'name' => 'Fa Mendes'],
                ['id' => $composer2->id, 'name' => 'Néthone Carvalho'],
                ['id' => $composer3->id, 'name' => 'Tony Neto'],
            ],
        ]);

        $pathComp1 = "topmidia_videos/{$track->id}/comp_{$composer1->id}_1-1_15s.mp4";
        $pathComp2 = "topmidia_videos/{$track->id}/comp_{$composer2->id}_1-1_15s.mp4";
        $pathComp3 = "topmidia_videos/{$track->id}/comp_{$composer3->id}_1-1_15s.mp4";
        $pathPromoter = "topmidia_videos/{$track->id}/comp_promoter_1-1_15s.mp4";

        \Illuminate\Support\Facades\Storage::disk('public')->put($pathComp1, 'bytes-fa-mendes');
        \Illuminate\Support\Facades\Storage::disk('public')->put($pathComp2, 'bytes-nethone');
        \Illuminate\Support\Facades\Storage::disk('public')->put($pathComp3, 'bytes-tony');
        \Illuminate\Support\Facades\Storage::disk('public')->put($pathPromoter, 'bytes-promoter');

        $track->metadata = [
            'topmidia_videos' => [
                (string)$composer1->id => [
                    '1:1' => [15 => ['url' => "storage/{$pathComp1}", 'path' => $pathComp1]],
                ],
                (string)$composer2->id => [
                    '1:1' => [15 => ['url' => "storage/{$pathComp2}", 'path' => $pathComp2]],
                ],
                (string)$composer3->id => [
                    '1:1' => [15 => ['url' => "storage/{$pathComp3}", 'path' => $pathComp3]],
                ],
                'promoter' => [
                    '1:1' => [15 => ['url' => "storage/{$pathPromoter}", 'path' => $pathPromoter]],
                ],
            ],
        ];
        $track->save();

        $job1 = \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => (string)$composer1->id,
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'completed',
            'output_path' => $pathComp1,
            'output_url'  => "storage/{$pathComp1}",
        ]);

        $job2 = \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => (string)$composer2->id,
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'completed',
            'output_path' => $pathComp2,
            'output_url'  => "storage/{$pathComp2}",
        ]);

        $job3 = \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => (string)$composer3->id,
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'completed',
            'output_path' => $pathComp3,
            'output_url'  => "storage/{$pathComp3}",
        ]);

        $jobPromoter = \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $track->id,
            'user_id'     => $this->adminUser->id,
            'composer_id' => 'promoter',
            'format'      => '1:1',
            'duration'    => 15,
            'status'      => 'completed',
            'output_path' => $pathPromoter,
            'output_url'  => "storage/{$pathPromoter}",
        ]);

        // Exclui APENAS o job do compositor 1 (Fa Mendes)
        $res = $this->actingAs($this->adminUser)
            ->withSession(['active_role' => 'admin'])
            ->deleteJson(route('topmidia.delete-job', $job1));

        $res->assertStatus(200)->assertJson(['success' => true]);

        // 1. O arquivo e o job do compositor 1 DEVEM ter sido excluídos
        \Illuminate\Support\Facades\Storage::disk('public')->assertMissing($pathComp1);
        $this->assertDatabaseMissing('topmidia_video_jobs', ['id' => $job1->id]);

        // 2. Os arquivos e jobs dos compositores 2, 3 e Promoter DEVEM PERMANECER INTACTOS
        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($pathComp2);
        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($pathComp3);
        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($pathPromoter);

        $this->assertDatabaseHas('topmidia_video_jobs', ['id' => $job2->id]);
        $this->assertDatabaseHas('topmidia_video_jobs', ['id' => $job3->id]);
        $this->assertDatabaseHas('topmidia_video_jobs', ['id' => $jobPromoter->id]);

        // 3. Os metadados de vídeo dos compositores 2, 3 e promoter continuam salvos na música
        $track->refresh();
        $meta = is_string($track->metadata) ? json_decode($track->metadata, true) : ($track->metadata ?? []);

        $this->assertArrayNotHasKey((string)$composer1->id, $meta['topmidia_videos'] ?? []);
        $this->assertArrayHasKey((string)$composer2->id, $meta['topmidia_videos'] ?? []);
        $this->assertArrayHasKey((string)$composer3->id, $meta['topmidia_videos'] ?? []);
        $this->assertArrayHasKey('promoter', $meta['topmidia_videos'] ?? []);
    }
}
