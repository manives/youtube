<?php

namespace Tests\Feature;

use App\Models\PrivateNote;
use App\Models\PrivateNoteAttachment;
use App\Models\PrivateNoteShare;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PrivateNoteSharingTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_share_note_with_edit_and_readonly_permissions()
    {
        $owner = User::factory()->create();
        $userEditor = User::factory()->create(['name' => 'Editor User']);
        $userViewer = User::factory()->create(['name' => 'Viewer User']);

        $note = PrivateNote::create([
            'user_id' => $owner->id,
            'role_slug' => 'compositor',
            'title' => 'Nota de Teste',
            'content' => 'Conteúdo original',
            'color' => 'white',
        ]);

        // 1. Owner shares with userEditor allowing edit
        $response = $this->actingAs($owner)->post(route('dashboard.private-notes.share', $note), [
            'user_id' => $userEditor->id,
            'can_edit' => true,
        ]);
        $response->assertSessionHas('success');
        $this->assertDatabaseHas('private_note_shares', [
            'private_note_id' => $note->id,
            'user_id' => $userEditor->id,
            'can_edit' => true,
        ]);

        // 2. Owner shares with userViewer with "não permitir editar"
        $response = $this->actingAs($owner)->post(route('dashboard.private-notes.share', $note), [
            'user_id' => $userViewer->id,
            'nao_permitir_editar' => true,
        ]);
        $response->assertSessionHas('success');
        $this->assertDatabaseHas('private_note_shares', [
            'private_note_id' => $note->id,
            'user_id' => $userViewer->id,
            'can_edit' => false,
        ]);

        // 3. userEditor can update content
        $response = $this->actingAs($userEditor)->put(route('dashboard.private-notes.update', $note), [
            'title' => 'Título alterado pelo Editor',
            'content' => 'Conteúdo editado',
        ]);
        $response->assertSessionHasNoErrors();
        $this->assertEquals('Título alterado pelo Editor', $note->fresh()->title);

        // 4. userViewer cannot update (should get 403)
        $response = $this->actingAs($userViewer)->put(route('dashboard.private-notes.update', $note), [
            'title' => 'Tentativa de alteração',
            'content' => 'Não deve funcionar',
        ]);
        $response->assertStatus(403);
        $this->assertEquals('Título alterado pelo Editor', $note->fresh()->title);

        // 4b. Editor cannot delete attachments (only edit text)
        $attachment = PrivateNoteAttachment::create([
            'private_note_id' => $note->id,
            'file_name' => 'documento.pdf',
            'file_path' => 'note_attachments/' . $note->id . '/documento.pdf',
            'file_type' => 'application/pdf',
            'file_size' => 1024,
        ]);

        $response = $this->actingAs($userEditor)->delete(route('dashboard.private-notes.attachments.destroy', $attachment));
        $response->assertStatus(403);
        $this->assertDatabaseHas('private_note_attachments', ['id' => $attachment->id]);

        // Owner can delete attachment
        $response = $this->actingAs($owner)->delete(route('dashboard.private-notes.attachments.destroy', $attachment));
        $response->assertSessionHas('success');
        $this->assertDatabaseMissing('private_note_attachments', ['id' => $attachment->id]);

        // 5. Neither recipient can delete the note (should get 403)
        $response = $this->actingAs($userEditor)->delete(route('dashboard.private-notes.destroy', $note));
        $response->assertStatus(403);
        $this->assertNull($note->fresh()->deleted_at);

        $response = $this->actingAs($userViewer)->delete(route('dashboard.private-notes.destroy', $note));
        $response->assertStatus(403);
        $this->assertNull($note->fresh()->deleted_at);

        // 6. Recipient cannot leave or unshare the note (should get 403)
        $response = $this->actingAs($userViewer)->post(route('dashboard.private-notes.leave', $note));
        $response->assertStatus(403);
        $this->assertDatabaseHas('private_note_shares', [
            'private_note_id' => $note->id,
            'user_id' => $userViewer->id,
        ]);

        $response = $this->actingAs($userViewer)->delete(route('dashboard.private-notes.unshare', [
            'privateNote' => $note->id,
            'user' => $userViewer->id,
        ]));
        $response->assertStatus(403);
        $this->assertDatabaseHas('private_note_shares', [
            'private_note_id' => $note->id,
            'user_id' => $userViewer->id,
        ]);

        // 7. Only the owner who shared can remove the user from sharing
        $response = $this->actingAs($owner)->delete(route('dashboard.private-notes.unshare', [
            'privateNote' => $note->id,
            'user' => $userViewer->id,
        ]));
        $response->assertSessionHas('success');
        $this->assertDatabaseMissing('private_note_shares', [
            'private_note_id' => $note->id,
            'user_id' => $userViewer->id,
        ]);

        // 8. Owner can delete the note
        $response = $this->actingAs($owner)->delete(route('dashboard.private-notes.destroy', $note));
        $response->assertSessionHas('success');
        $this->assertNotNull($note->fresh()->deleted_at);
    }

    public function test_user_search_endpoint_returns_filtered_users()
    {
        $owner = User::factory()->create();
        $targetUser = User::factory()->create([
            'name' => 'Roberto Carlos Especial',
            'email' => 'roberto@especial.com',
        ]);

        $response = $this->actingAs($owner)->getJson(route('dashboard.private-notes.users.search', ['q' => 'Roberto']));
        $response->assertStatus(200);
        $response->assertJsonFragment([
            'id' => $targetUser->id,
            'name' => 'Roberto Carlos Especial',
        ]);
    }

    public function test_owner_can_share_and_unshare_via_json_api()
    {
        $owner = User::factory()->create();
        $user1 = User::factory()->create(['name' => 'Compositor Um']);
        $user2 = User::factory()->create(['name' => 'Compositor Dois']);

        $note = PrivateNote::create([
            'user_id' => $owner->id,
            'role_slug' => 'compositor',
            'title' => 'Nota Compartilhada Múltipla',
            'content' => 'Conteúdo de parceria',
            'color' => 'white',
        ]);

        // Compartilhar com user1 via JSON
        $response = $this->actingAs($owner)->postJson(route('dashboard.private-notes.share', $note), [
            'user_id' => $user1->id,
            'can_edit' => true,
        ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonCount(1, 'shares');
        $this->assertEquals($user1->id, $response->json('shares.0.user.id'));

        // Compartilhar com user2 via JSON (múltiplos compositores)
        $response2 = $this->actingAs($owner)->postJson(route('dashboard.private-notes.share', $note), [
            'user_id' => $user2->id,
            'nao_permitir_editar' => true,
        ]);

        $response2->assertOk();
        $response2->assertJsonCount(2, 'shares');

        // Remover user1 via JSON
        $responseRemove = $this->actingAs($owner)->deleteJson(route('dashboard.private-notes.unshare', [
            'privateNote' => $note->id,
            'user' => $user1->id,
        ]));

        $responseRemove->assertOk();
        $responseRemove->assertJsonCount(1, 'shares');
        $this->assertEquals($user2->id, $responseRemove->json('shares.0.user.id'));
    }

    public function test_shared_note_is_placed_inside_the_creators_folder_for_recipient()
    {
        $owner = User::factory()->create();
        $recipient = User::factory()->create();

        $folder = \App\Models\PrivateNoteFolder::create([
            'user_id' => $owner->id,
            'name' => 'Pasta Criador',
            'role_slug' => 'compositor',
            'color' => 'white',
        ]);

        $note = PrivateNote::create([
            'user_id' => $owner->id,
            'folder_id' => $folder->id,
            'role_slug' => 'compositor',
            'title' => 'Nota na Pasta',
            'content' => 'Conteúdo compartilhado',
            'color' => 'white',
        ]);

        // Compartilha a nota com o destinatário
        \App\Models\PrivateNoteShare::create([
            'private_note_id' => $note->id,
            'user_id' => $recipient->id,
            'shared_by' => $owner->id,
            'can_edit' => true,
        ]);

        // Destinatário acessa o dashboard de anotações
        $response = $this->actingAs($recipient)->get(route('dashboard.private-notes.index'));
        $response->assertOk();

        $pageProps = $response->original->getData()['page']['props'];

        // A pasta do criador deve estar presente em 'folders' para o destinatário
        $recipientFolders = collect($pageProps['folders']);
        $sharedFolder = $recipientFolders->firstWhere('id', $folder->id);

        $this->assertNotNull($sharedFolder, 'A pasta do criador deve aparecer para o usuário compartilhado.');
        $this->assertFalse($sharedFolder['is_owner'], 'is_owner deve ser false para pasta compartilhada.');
        $this->assertTrue($sharedFolder['is_shared'], 'is_shared deve ser true.');

        // A nota deve estar dentro de 'notes' desta pasta
        $folderNotes = collect($sharedFolder['notes']);
        $this->assertTrue($folderNotes->contains('id', $note->id), 'A nota compartilhada deve estar dentro da pasta.');

        // A nota compartilhada que pertence à pasta NÃO deve estar em rootNotes
        $rootNotes = collect($pageProps['rootNotes']);
        $this->assertFalse($rootNotes->contains('id', $note->id), 'A nota que tem pasta não deve ser exibida na raiz solta.');
    }

    public function test_folder_pinning_and_ordering()
    {
        $user = User::factory()->create();

        $folderA = \App\Models\PrivateNoteFolder::create([
            'user_id' => $user->id,
            'name' => 'A - Pasta Normal',
            'role_slug' => 'compositor',
            'is_pinned' => false,
        ]);

        $folderZ = \App\Models\PrivateNoteFolder::create([
            'user_id' => $user->id,
            'name' => 'Z - Pasta Fixada',
            'role_slug' => 'compositor',
            'is_pinned' => false,
        ]);

        // Fixa a pasta Z
        $response = $this->actingAs($user)->post(route('dashboard.private-notes.folders.toggle-pin', $folderZ));
        $response->assertSessionHas('success');
        $this->assertTrue($folderZ->fresh()->is_pinned);

        // Acessa a listagem e confere ordenação (fixada primeiro)
        $response = $this->actingAs($user)->get(route('dashboard.private-notes.index'));
        $response->assertOk();

        $folders = $response->original->getData()['page']['props']['folders'];
        $this->assertEquals($folderZ->id, $folders[0]['id'], 'Pasta fixada deve vir no topo/início.');
        $this->assertEquals($folderA->id, $folders[1]['id']);

        // Desafixa a pasta Z
        $this->actingAs($user)->post(route('dashboard.private-notes.folders.toggle-pin', $folderZ));
        $this->assertFalse($folderZ->fresh()->is_pinned);
    }

    public function test_admin_can_link_folder_and_note_to_project()
    {
        $admin = User::factory()->create();

        $project = \App\Models\Project::create([
            'name' => 'Projeto Especial Hits',
            'slug' => 'especial-hits',
            'active' => true,
        ]);

        // Admin cria pasta vinculada ao projeto
        $response = $this->actingAs($admin)
            ->withSession(['active_role' => 'admin'])
            ->post(route('dashboard.private-notes.folders.store'), [
                'name' => 'Pasta do Projeto',
                'project_id' => $project->id,
                'is_pinned' => true,
            ]);
        $response->assertSessionHas('success');

        $folder = \App\Models\PrivateNoteFolder::where('name', 'Pasta do Projeto')->first();
        $this->assertNotNull($folder);
        $this->assertEquals($project->id, $folder->project_id);
        $this->assertTrue($folder->is_pinned);

        // Admin cria nota vinculada ao projeto
        $responseNote = $this->actingAs($admin)
            ->withSession(['active_role' => 'admin'])
            ->post(route('dashboard.private-notes.store'), [
                'title' => 'Nota do Projeto',
                'content' => 'Letra do projeto especial',
                'project_id' => $project->id,
                'folder_id' => $folder->id,
            ]);
        $responseNote->assertSessionHasNoErrors();

        $note = PrivateNote::where('title', 'Nota do Projeto')->first();
        $this->assertNotNull($note);
        $this->assertEquals($project->id, $note->project_id);
    }
}
