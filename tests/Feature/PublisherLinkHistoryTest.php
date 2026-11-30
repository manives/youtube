<?php

namespace Tests\Feature;

use App\Models\MusicTrack;
use App\Models\Publisher;
use App\Models\PublisherLinkHistory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublisherLinkHistoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_shows_zero_linked_tracks_when_no_active_publisher()
    {
        $composer = User::factory()->create();

        // 3 obras cadastradas pelo compositor, sem nenhum vínculo com editora
        for ($i = 1; $i <= 3; $i++) {
            MusicTrack::create([
                'title' => "Música {$i}",
                'uploaded_by' => $composer->id,
                'status' => 'approved',
            ]);
        }

        $response = $this->actingAs($composer)->get(route('dashboard.editoras.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Editoras/Index')
            ->where('stats.linked_tracks', 0)
            ->where('stats.total_tracks', 3)
            ->where('stats.unlinked_tracks', 3)
            ->has('linkHistories')
        );
    }

    public function test_link_history_contains_tracks_and_shares()
    {
        $composer = User::factory()->create();
        $editoraUser = User::factory()->create(['name' => 'Editora Alpha']);

        $track1 = MusicTrack::create([
            'title' => 'Música Histórica 1',
            'uploaded_by' => $composer->id,
            'status' => 'approved',
        ]);
        $track2 = MusicTrack::create([
            'title' => 'Música Histórica 2',
            'uploaded_by' => $composer->id,
            'status' => 'approved',
        ]);

        PublisherLinkHistory::create([
            'publisher_id' => 10,
            'publisher_user_id' => $editoraUser->id,
            'composer_user_id' => $composer->id,
            'link_type' => 'tracks',
            'default_share' => 50.00,
            'is_full_catalog' => false,
            'track_count' => 2,
            'tracks_snapshot' => [
                [
                    'id' => $track1->id,
                    'title' => 'Música Histórica 1',
                    'genre' => 'Sertanejo',
                    'publisher_share' => 50.00,
                    'composer_share' => 50.00,
                ],
                [
                    'id' => $track2->id,
                    'title' => 'Música Histórica 2',
                    'genre' => 'Pagode',
                    'publisher_share' => 40.00,
                    'composer_share' => 60.00,
                ],
            ],
            'unlinked_at' => now(),
            'unlinked_by_role' => 'compositor',
        ]);

        $response = $this->actingAs($composer)->get(route('dashboard.editoras.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Editoras/Index')
            ->has('linkHistories', 1)
            ->where('linkHistories.0.tracks.0.title', 'Música Histórica 1')
            ->where('linkHistories.0.tracks.0.publisher_share', fn ($val) => (float)$val === 50.0)
            ->where('linkHistories.0.tracks.0.composer_share', fn ($val) => (float)$val === 50.0)
            ->where('linkHistories.0.tracks.1.title', 'Música Histórica 2')
            ->where('linkHistories.0.tracks.1.publisher_share', fn ($val) => (float)$val === 40.0)
            ->where('linkHistories.0.tracks.1.composer_share', fn ($val) => (float)$val === 60.0)
        );
    }

    public function test_pending_publisher_request_does_not_appear_in_publishers_tab_until_accepted()
    {
        $composer = User::factory()->create();
        $editoraUser = User::factory()->create(['name' => 'Sonora Editora']);

        // Criar uma solicitação de vínculo de editora com status pendente
        $publisher = Publisher::create([
            'user_id' => $composer->id,
            'publisher_user_id' => $editoraUser->id,
            'name' => 'Sonora',
            'email' => 'editora@compositor.top',
            'status' => 'pending',
            'requested_by_editora' => true,
            'default_share' => 50.00,
            'is_full_catalog' => false,
            'is_active' => false,
        ]);

        // 1. Enquanto estiver pendente: não deve estar em publishers (Minhas Editoras), mas deve estar em pendingCatalogRequests (Solicitações)
        $response = $this->actingAs($composer)->get(route('dashboard.editoras.index'));
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Editoras/Index')
            ->has('publishers', 0)
            ->has('pendingCatalogRequests', 1)
            ->where('pendingCatalogRequests.0.name', 'Sonora')
            ->where('stats.total_publishers', 0)
            ->where('stats.pending_requests', 1)
        );

        // 2. Quando o compositor aceita a solicitação de vínculo
        $responseAccept = $this->actingAs($composer)->post(route('dashboard.editoras.respond', $publisher), [
            'action' => 'accept',
        ]);
        $responseAccept->assertSessionHas('success');

        // 3. Após o vínculo estabelecido: deve aparecer em publishers (Minhas Editoras) e sumir das solicitações pendentes
        $responseAfter = $this->actingAs($composer)->get(route('dashboard.editoras.index'));
        $responseAfter->assertStatus(200);
        $responseAfter->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Editoras/Index')
            ->has('publishers', 1)
            ->where('publishers.0.name', 'Sonora')
            ->where('publishers.0.status', 'accepted')
            ->has('pendingCatalogRequests', 0)
            ->where('stats.total_publishers', 1)
            ->where('stats.pending_requests', 0)
        );
    }

    public function test_pending_track_request_does_not_appear_in_linked_tracks_until_accepted()
    {
        $composer = User::factory()->create();
        $editoraUser = User::factory()->create(['name' => 'Sonora Editora']);

        // Editora aceita, mas com vínculo por obras específicas
        $publisher = Publisher::create([
            'user_id' => $composer->id,
            'publisher_user_id' => $editoraUser->id,
            'name' => 'Sonora',
            'email' => 'editora@compositor.top',
            'status' => 'accepted',
            'default_share' => 20.00,
            'is_full_catalog' => false,
            'is_active' => true,
        ]);

        $track = MusicTrack::create([
            'title' => 'Trava De Segurança',
            'uploaded_by' => $composer->id,
            'status' => 'approved',
        ]);

        // Solicitação de vínculo de obra pendente
        $trackLink = \App\Models\PublisherMusicTrack::create([
            'publisher_id' => $publisher->id,
            'music_track_id' => $track->id,
            'user_id' => $composer->id,
            'publisher_share' => 20.00,
            'status' => 'pending',
            'assigned_at' => now(),
        ]);

        // 1. Enquanto a obra estiver com status pending:
        // - Deve estar em pendingTrackRequests
        // - stats.linked_tracks deve ser 0
        // - na lista de musicTracks, não deve estar com link_status accepted
        $response = $this->actingAs($composer)->get(route('dashboard.editoras.index'));
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Editoras/Index')
            ->has('pendingTrackRequests', 1)
            ->where('pendingTrackRequests.0.music_title', 'Trava De Segurança')
            ->where('stats.linked_tracks', 0)
            ->where('musicTracks.0.publisher_id', null)
            ->where('musicTracks.0.link_status', null)
        );

        // 2. Compositor autoriza a obra
        $responseAccept = $this->actingAs($composer)->post(route('dashboard.editoras.track-requests.respond', $trackLink), [
            'action' => 'accept',
        ]);
        $responseAccept->assertSessionHas('success');

        // 3. Após autorizar a obra:
        // - pendingTrackRequests deve zerar
        // - stats.linked_tracks deve ser 1
        // - musicTracks deve ter publisher_id e link_status accepted
        $responseAfter = $this->actingAs($composer)->get(route('dashboard.editoras.index'));
        $responseAfter->assertStatus(200);
        $responseAfter->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Editoras/Index')
            ->has('pendingTrackRequests', 0)
            ->where('stats.linked_tracks', 1)
            ->where('musicTracks.0.publisher_id', $publisher->id)
            ->where('musicTracks.0.link_status', 'accepted')
        );
    }

    public function test_batch_respond_track_requests_accepts_all_selected()
    {
        $composer = User::factory()->create();
        $editoraUser = User::factory()->create(['name' => 'Sonora Editora']);

        $publisher = Publisher::create([
            'user_id' => $composer->id,
            'publisher_user_id' => $editoraUser->id,
            'name' => 'Sonora',
            'email' => 'editora@compositor.top',
            'status' => 'accepted',
            'default_share' => 20.00,
            'is_full_catalog' => false,
            'is_active' => true,
        ]);

        $track1 = MusicTrack::create([
            'title' => 'Obra 1',
            'uploaded_by' => $composer->id,
            'status' => 'approved',
        ]);
        $track2 = MusicTrack::create([
            'title' => 'Obra 2',
            'uploaded_by' => $composer->id,
            'status' => 'approved',
        ]);

        $link1 = \App\Models\PublisherMusicTrack::create([
            'publisher_id' => $publisher->id,
            'music_track_id' => $track1->id,
            'user_id' => $composer->id,
            'publisher_share' => 20.00,
            'status' => 'pending',
            'assigned_at' => now(),
        ]);
        $link2 = \App\Models\PublisherMusicTrack::create([
            'publisher_id' => $publisher->id,
            'music_track_id' => $track2->id,
            'user_id' => $composer->id,
            'publisher_share' => 20.00,
            'status' => 'pending',
            'assigned_at' => now(),
        ]);

        // Autoriza em lote
        $response = $this->actingAs($composer)->post(route('dashboard.editoras.batch-respond'), [
            'action' => 'accept',
            'track_request_ids' => [$link1->id, $link2->id],
        ]);

        $response->assertSessionHas('success');

        // Ambos os vínculos devem estar accepted
        $this->assertEquals('accepted', $link1->fresh()->status);
        $this->assertEquals('accepted', $link2->fresh()->status);

        // Ao carregar a página: linked_tracks deve ser 2 e pendingTrackRequests deve ser 0
        $responseIndex = $this->actingAs($composer)->get(route('dashboard.editoras.index'));
        $responseIndex->assertStatus(200);
        $responseIndex->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Editoras/Index')
            ->has('pendingTrackRequests', 0)
            ->where('stats.linked_tracks', 2)
        );
    }
}
