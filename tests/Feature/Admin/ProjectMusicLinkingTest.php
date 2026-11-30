<?php

namespace Tests\Feature\Admin;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Project;
use App\Models\MusicTrack;
use App\Models\PrivateNote;

class ProjectMusicLinkingTest extends TestCase
{
    use RefreshDatabase;

    private function createSuperAdminUser(): User
    {
        $user = User::factory()->create();

        $roleId = DB::table('roles')->where('slug', 'super-admin')->value('id');
        if (!$roleId) {
            $roleId = DB::table('roles')->insertGetId([
                'name' => 'Super Admin',
                'slug' => 'super-admin',
                'active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        DB::table('user_role')->insert([
            'user_id' => $user->id,
            'role_id' => $roleId,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    public function test_admin_can_attach_and_detach_published_produced_music_track(): void
    {
        $admin = $this->createSuperAdminUser();

        $project = Project::create([
            'name' => 'Projeto Especial',
            'slug' => 'projeto-especial',
            'active' => true,
        ]);

        $track = MusicTrack::create([
            'title' => 'Minha Música Produzida',
            'track_type' => 'produzida',
            'status' => 'published',
            'is_active' => true,
            'uploaded_by' => $admin->id,
        ]);

        $this->assertNull($track->project_id);

        // 1. Vincular
        $response = $this->actingAs($admin)
            ->postJson(route('admin.project-settings.attach-track', $project->id), [
                'track_id' => $track->id,
            ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'message' => 'Música vinculada ao projeto com sucesso!',
            ]);

        $this->assertEquals($project->id, $track->fresh()->project_id);

        // 2. Desvincular
        $detachResponse = $this->actingAs($admin)
            ->postJson(route('admin.project-settings.detach-track', $project->id), [
                'track_id' => $track->id,
            ]);

        $detachResponse->assertOk()
            ->assertJson([
                'success' => true,
                'message' => 'Música desvinculada do projeto com sucesso!',
            ]);

        $this->assertNull($track->fresh()->project_id);
    }

    public function test_unpublished_or_draft_tracks_cannot_be_listed_or_attached(): void
    {
        $admin = $this->createSuperAdminUser();

        $project = Project::create([
            'name' => 'Projeto Vitrine Restrita',
            'slug' => 'projeto-vitrine-restrita',
            'active' => true,
        ]);

        // Música em rascunho / não publicada em vitrine
        $draftTrack = MusicTrack::create([
            'title' => 'Música Rascunho Não Publicada',
            'track_type' => 'produzida',
            'status' => 'draft',
            'is_active' => false,
            'uploaded_by' => $admin->id,
        ]);

        // Música formalmente publicada
        $publishedTrack = MusicTrack::create([
            'title' => 'Música Publicada na Vitrine',
            'track_type' => 'produzida',
            'status' => 'published',
            'is_active' => true,
            'uploaded_by' => $admin->id,
        ]);

        // 1. Busca não deve retornar música em rascunho
        $searchResponse = $this->actingAs($admin)
            ->getJson(route('admin.project-settings.search-tracks', [
                'project' => $project->id,
                'search' => 'Não Publicada',
            ]));

        $searchResponse->assertOk();
        $this->assertCount(0, $searchResponse->json('tracks'));

        // 2. Tentativa de vincular faixa em rascunho deve ser recusada
        $attachResponse = $this->actingAs($admin)
            ->postJson(route('admin.project-settings.attach-track', $project->id), [
                'track_id' => $draftTrack->id,
            ]);

        $attachResponse->assertStatus(404); // Pois o query usa published()

        // 3. Mas a faixa publicada pode ser buscada normalmente
        $searchPublished = $this->actingAs($admin)
            ->getJson(route('admin.project-settings.search-tracks', [
                'project' => $project->id,
                'search' => 'Vitrine',
            ]));

        $searchPublished->assertOk();
        $this->assertCount(1, $searchPublished->json('tracks'));
        $this->assertEquals('Música Publicada na Vitrine', $searchPublished->json('tracks.0.title'));
    }

    public function test_admin_can_search_available_produced_tracks(): void
    {
        $admin = $this->createSuperAdminUser();

        $project = Project::create([
            'name' => 'Projeto Festival',
            'slug' => 'projeto-festival',
            'active' => true,
        ]);

        MusicTrack::create([
            'title' => 'Vadiagem de Verão',
            'track_type' => 'produzida',
            'status' => 'published',
            'is_active' => true,
            'uploaded_by' => $admin->id,
        ]);

        MusicTrack::create([
            'title' => 'Outra Balada',
            'track_type' => 'produzida',
            'status' => 'published',
            'is_active' => true,
            'uploaded_by' => $admin->id,
        ]);

        $response = $this->actingAs($admin)
            ->getJson(route('admin.project-settings.search-tracks', [
                'project' => $project->id,
                'search' => 'Vadiagem',
            ]));

        $response->assertOk()
            ->assertJson([
                'success' => true,
            ]);

        $tracks = $response->json('tracks');
        $this->assertCount(1, $tracks);
        $this->assertEquals('Vadiagem de Verão', $tracks[0]['title']);
    }

    public function test_admin_can_attach_and_detach_labhits_private_note(): void
    {
        $admin = $this->createSuperAdminUser();

        $project = Project::create([
            'name' => 'Projeto Composição Lab',
            'slug' => 'projeto-composicao-lab',
            'active' => true,
        ]);

        // Notas do LabHits NÃO precisam estar publicadas para serem listadas e vinculadas
        $note = PrivateNote::create([
            'user_id' => $admin->id,
            'role_slug' => 'compositor',
            'title' => 'Rascunho de Carnaval',
            'content' => 'Fui ao mar buscar laranjas...',
            'color' => '#6366f1',
        ]);

        $this->assertNull($note->project_id);

        // 1. Vincular nota ao fluxo do projeto
        $response = $this->actingAs($admin)
            ->postJson(route('admin.project-settings.attach-note', $project->id), [
                'note_id' => $note->id,
            ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'message' => 'Nota do LabHits vinculada ao projeto com sucesso!',
            ]);

        $this->assertEquals($project->id, $note->fresh()->project_id);

        // 2. Desvincular nota
        $detachResponse = $this->actingAs($admin)
            ->postJson(route('admin.project-settings.detach-note', $project->id), [
                'note_id' => $note->id,
            ]);

        $detachResponse->assertOk()
            ->assertJson([
                'success' => true,
                'message' => 'Nota desvinculada do projeto com sucesso!',
            ]);

        $this->assertNull($note->fresh()->project_id);
    }

    public function test_admin_can_search_available_labhits_notes(): void
    {
        $admin = $this->createSuperAdminUser();

        $project = Project::create([
            'name' => 'Projeto Sons da Bahia',
            'slug' => 'projeto-sons-da-bahia',
            'active' => true,
        ]);

        PrivateNote::create([
            'user_id' => $admin->id,
            'role_slug' => 'compositor',
            'title' => 'História de Pescador',
            'content' => 'Letra sobre o mar e o vento',
            'color' => '#fbbf24',
        ]);

        PrivateNote::create([
            'user_id' => $admin->id,
            'role_slug' => 'compositor',
            'title' => 'Balada Sertaneja',
            'content' => 'Voz e violão romântico',
            'color' => '#ec4899',
        ]);

        $response = $this->actingAs($admin)
            ->getJson(route('admin.project-settings.search-notes', [
                'project' => $project->id,
                'search' => 'Pescador',
            ]));

        $response->assertOk()
            ->assertJson([
                'success' => true,
            ]);

        $notes = $response->json('notes');
        $this->assertCount(1, $notes);
        $this->assertEquals('História de Pescador', $notes[0]['title']);
    }

    public function test_project_edit_page_loads_with_linked_tracks_and_notes(): void
    {
        $admin = $this->createSuperAdminUser();

        $project = Project::create([
            'name' => 'Projeto Vitrine',
            'slug' => 'projeto-vitrine',
            'active' => true,
        ]);

        MusicTrack::create([
            'title' => 'Faixa Integrada',
            'track_type' => 'produzida',
            'status' => 'published',
            'is_active' => true,
            'project_id' => $project->id,
            'uploaded_by' => $admin->id,
        ]);

        PrivateNote::create([
            'user_id' => $admin->id,
            'role_slug' => 'compositor',
            'title' => 'Letra em Produção',
            'content' => 'Versos em produção...',
            'project_id' => $project->id,
        ]);

        $response = $this->actingAs($admin)
            ->get(route('admin.project-settings.edit', $project->id));

        $response->assertOk();
    }
}
