<?php

namespace Tests\Feature;

use App\Models\MusicTrack;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DraftMusicRestrictionInToolsTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminUser(): User
    {
        $user = User::factory()->create();

        $adminRole = DB::table('roles')->where('slug', 'admin')->first();
        if (!$adminRole) {
            $adminRoleId = DB::table('roles')->insertGetId([
                'name' => 'Admin',
                'slug' => 'admin',
                'active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $adminRoleId = $adminRole->id;
        }

        DB::table('user_role')->insert([
            'user_id' => $user->id,
            'role_id' => $adminRoleId,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    /**
     * Teste 1: Músicas em rascunho não são listadas e não podem ser manipuladas no TopMídia.
     */
    public function test_draft_tracks_are_not_displayed_or_manipulated_in_topmidia(): void
    {
        $user = $this->createAdminUser();

        $published = MusicTrack::create([
            'title'        => 'Música Publicada TopMídia',
            'uploaded_by'  => $user->id,
            'status'       => 'published',
            'is_active'    => true,
            'audio_file'   => 'audio/pub.mp3',
        ]);

        $draft = MusicTrack::create([
            'title'        => 'Música Rascunho TopMídia',
            'uploaded_by'  => $user->id,
            'status'       => 'draft',
            'is_active'    => true,
            'audio_file'   => 'audio/draft.mp3',
        ]);

        // 1. Não aparece na listagem do TopMídia
        $response = $this->actingAs($user)->get('/escritorio-virtual/topmidia');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('DashboardV2/TopMidia/Index')
            ->has('musicas.data', 1)
            ->where('musicas.data.0.id', $published->id)
        );

        // 2. Não pode salvar configurações de imagem
        $saveRes = $this->actingAs($user)->postJson("/escritorio-virtual/topmidia/save-settings/{$draft->id}", [
            'format_states' => ['1:1' => []],
        ]);
        $saveRes->assertStatus(422);
        $saveRes->assertJson(['success' => false]);

        // 3. Não pode enfileirar vídeo
        $videoRes = $this->actingAs($user)->postJson("/escritorio-virtual/topmidia/queue-job/{$draft->id}", [
            'format' => '1:1',
        ]);
        $videoRes->assertStatus(422);
        $videoRes->assertJson(['success' => false]);
    }

    /**
     * Teste 2: Músicas em rascunho não aparecem nem podem ser manipuladas no Separador de Stems.
     */
    public function test_draft_tracks_are_excluded_from_separador_stems(): void
    {
        $user = $this->createAdminUser();

        $published = MusicTrack::create([
            'title'        => 'Stems Publicada',
            'uploaded_by'  => $user->id,
            'status'       => 'published',
            'is_active'    => true,
            'audio_file'   => 'audio/stems_pub.mp3',
        ]);

        $draft = MusicTrack::create([
            'title'        => 'Stems Rascunho',
            'uploaded_by'  => $user->id,
            'status'       => 'draft',
            'is_active'    => true,
            'audio_file'   => 'audio/stems_draft.mp3',
        ]);

        // 1. Listagem no index do Separador de Stems
        $response = $this->actingAs($user)->get('/ferramentas/separador-stems');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Ferramentas/SeparadorStems')
            ->has('userMusics', 1)
            ->where('userMusics.0.id', $published->id)
        );

        // 2. Bloqueio ao tentar criar job a partir de música em rascunho
        $postRes = $this->actingAs($user)->postJson('/ferramentas/separador-stems/from-track', [
            'track_id' => $draft->id,
        ]);
        $postRes->assertStatus(422);
        $postRes->assertJson(['success' => false]);
    }

    /**
     * Teste 3: Músicas em rascunho não aparecem nem podem ser manipuladas no Gerador de Cifras.
     */
    public function test_draft_tracks_are_excluded_from_gerador_cifra(): void
    {
        $user = $this->createAdminUser();

        $published = MusicTrack::create([
            'title'        => 'Cifra Publicada',
            'uploaded_by'  => $user->id,
            'status'       => 'published',
            'is_active'    => true,
            'audio_file'   => 'audio/cifra_pub.mp3',
        ]);

        $draft = MusicTrack::create([
            'title'        => 'Cifra Rascunho',
            'uploaded_by'  => $user->id,
            'status'       => 'draft',
            'is_active'    => true,
            'audio_file'   => 'audio/cifra_draft.mp3',
        ]);

        // 1. Listagem no Gerador de Cifra
        $response = $this->actingAs($user)->get('/ferramentas/gerador-cifra');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Ferramentas/GeradorCifra')
            ->has('userMusics', 1)
            ->where('userMusics.0.id', $published->id)
        );

        // 2. Bloqueio ao tentar gerar cifras para rascunho
        $postRes = $this->actingAs($user)->postJson('/ferramentas/gerador-cifra/analyze', [
            'track_id' => $draft->id,
        ]);
        $postRes->assertStatus(422);
        $postRes->assertJson(['success' => false]);
    }

    /**
     * Teste 4: Músicas em rascunho não aparecem no catálogo do Sacadeiro.
     */
    public function test_draft_tracks_are_excluded_from_sacadeiro_catalog(): void
    {
        $user = User::factory()->create();

        $published = MusicTrack::create([
            'title'        => 'Sacadeiro Publicada',
            'uploaded_by'  => $user->id,
            'status'       => 'published',
            'is_active'    => true,
            'lyrics'       => 'Letra publicada',
        ]);

        $draft = MusicTrack::create([
            'title'        => 'Sacadeiro Rascunho',
            'uploaded_by'  => $user->id,
            'status'       => 'draft',
            'is_active'    => true,
            'lyrics'       => 'Letra rascunho',
        ]);

        $response = $this->actingAs($user)->get('/sacadeiro');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('DashboardV2/Sacadeiro/Index')
            ->has('catalog', 1)
            ->where('catalog.0.id', $published->id)
            ->where('stats.obras_registradas', 1)
        );
    }
}
