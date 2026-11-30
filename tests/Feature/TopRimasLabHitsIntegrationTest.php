<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use App\Models\PrivateNoteFolder;
use App\Models\PrivateNote;

class TopRimasLabHitsIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_usuario_logado_cria_pasta_e_salva_letra_no_labhits(): void
    {
        $user = User::factory()->create();

        // 1. Criar pasta no LabHits via TopRimas
        $responseFolder = $this->actingAs($user)->postJson('/ferramentas/top-rimas/labhits/criar-pasta', [
            'name' => 'Composições 2026',
        ]);

        $responseFolder->assertStatus(200);
        $responseFolder->assertJson([
            'success' => true,
            'message' => 'Pasta criada com sucesso no LabHits!'
        ]);

        $folderId = $responseFolder->json('folder.id');
        $this->assertDatabaseHas('private_note_folders', [
            'id' => $folderId,
            'user_id' => $user->id,
            'name' => 'Composições 2026',
        ]);

        // 2. Salvar letra dentro da pasta criada
        $responseSave = $this->actingAs($user)->postJson('/ferramentas/top-rimas/labhits/salvar', [
            'title' => 'Refrão da Canção',
            'content' => "Olho no espelho e vejo o ginásio\nLembro das tardes naquele palácio",
            'folder_id' => $folderId,
        ]);

        $responseSave->assertStatus(200);
        $responseSave->assertJson([
            'success' => true,
            'message' => 'Letra salva com sucesso no LabHits!'
        ]);

        $this->assertDatabaseHas('private_notes', [
            'user_id' => $user->id,
            'folder_id' => $folderId,
            'title' => 'Refrão da Canção',
            'content' => "Olho no espelho e vejo o ginásio\nLembro das tardes naquele palácio",
        ]);
    }

    public function test_usuario_salva_criando_pasta_inline(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->postJson('/ferramentas/top-rimas/labhits/salvar', [
            'content' => "Verso número um\nVerso número dois",
            'new_folder_name' => 'Sertanejo Acústico',
        ]);

        $response->assertStatus(200);
        $response->assertJson(['success' => true]);

        $this->assertDatabaseHas('private_note_folders', [
            'user_id' => $user->id,
            'name' => 'Sertanejo Acústico',
        ]);

        $this->assertDatabaseHas('private_notes', [
            'user_id' => $user->id,
            'content' => "Verso número um\nVerso número dois",
        ]);
    }

    public function test_usuario_logado_atualiza_mesma_nota_ao_continuar_editando(): void
    {
        $user = User::factory()->create();

        // 1. Primeiro salvamento (cria nota)
        $resCreate = $this->actingAs($user)->postJson('/ferramentas/top-rimas/labhits/salvar', [
            'title' => 'Minha Letra Original',
            'content' => 'Primeira estrofe da canção',
        ]);

        $resCreate->assertStatus(200);
        $noteId = $resCreate->json('note_id');
        $this->assertNotNull($noteId);
        $this->assertEquals(1, PrivateNote::where('user_id', $user->id)->count());

        // 2. Continua editando e salva na mesma nota (note_id presente)
        $resUpdate = $this->actingAs($user)->postJson('/ferramentas/top-rimas/labhits/salvar', [
            'note_id' => $noteId,
            'title' => 'Minha Letra Original',
            'content' => "Primeira estrofe da canção\nSegunda estrofe adicionada",
        ]);

        $resUpdate->assertStatus(200);
        $resUpdate->assertJson([
            'success' => true,
            'note_id' => $noteId,
            'is_update' => true,
        ]);

        // Garante que NÃO duplicou o arquivo e apenas atualizou o conteúdo
        $this->assertEquals(1, PrivateNote::where('user_id', $user->id)->count());
        $this->assertDatabaseHas('private_notes', [
            'id' => $noteId,
            'content' => "Primeira estrofe da canção\nSegunda estrofe adicionada",
        ]);
    }

    public function test_usuario_nao_logado_recebe_401_ao_tentar_salvar_no_labhits(): void
    {
        $response = $this->postJson('/ferramentas/top-rimas/labhits/salvar', [
            'content' => 'Teste sem auth'
        ]);

        $response->assertStatus(401);
    }
}
