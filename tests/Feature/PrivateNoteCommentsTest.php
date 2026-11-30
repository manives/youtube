<?php

namespace Tests\Feature;

use App\Models\PrivateNote;
use App\Models\PrivateNoteComment;
use App\Models\PrivateNoteShare;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PrivateNoteCommentsTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_and_collaborator_can_post_and_view_comments_on_shared_note()
    {
        $owner = User::factory()->create();
        $collaborator = User::factory()->create();

        $note = PrivateNote::create([
            'user_id' => $owner->id,
            'title' => 'Minha Letra Colaborativa',
            'content' => 'Verso 1...',
            'role_slug' => 'compositor',
        ]);

        // Share with collaborator
        PrivateNoteShare::create([
            'private_note_id' => $note->id,
            'user_id' => $collaborator->id,
            'shared_by' => $owner->id,
            'can_edit' => true,
        ]);

        // 1. Collaborator posts a comment
        $response = $this->actingAs($collaborator)
            ->postJson(route('dashboard.private-notes.comments.store', $note->id), [
                'content' => 'Amei o refrão! Que tal mudar a rima no final?',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'comment' => [
                    'content' => 'Amei o refrão! Que tal mudar a rima no final?',
                    'user_id' => $collaborator->id,
                ],
            ]);

        $this->assertDatabaseHas('private_note_comments', [
            'private_note_id' => $note->id,
            'user_id' => $collaborator->id,
            'content' => 'Amei o refrão! Que tal mudar a rima no final?',
        ]);

        // 2. Owner replies to comment
        $ownerResponse = $this->actingAs($owner)
            ->postJson(route('dashboard.private-notes.comments.store', $note->id), [
                'content' => 'Boa sugestão! Já ajustei a letra.',
            ]);

        $ownerResponse->assertStatus(200);

        // 3. Both can fetch comments
        $listResponse = $this->actingAs($collaborator)
            ->getJson(route('dashboard.private-notes.comments.index', $note->id));

        $listResponse->assertStatus(200)
            ->assertJsonCount(2, 'comments');
    }

    public function test_user_without_access_cannot_comment_or_view_comments()
    {
        $owner = User::factory()->create();
        $stranger = User::factory()->create();

        $note = PrivateNote::create([
            'user_id' => $owner->id,
            'title' => 'Nota Secreta',
            'content' => 'Privado',
            'role_slug' => 'compositor',
        ]);

        $this->actingAs($stranger)
            ->postJson(route('dashboard.private-notes.comments.store', $note->id), [
                'content' => 'Tentando invadir',
            ])
            ->assertStatus(403);

        $this->actingAs($stranger)
            ->getJson(route('dashboard.private-notes.comments.index', $note->id))
            ->assertStatus(403);
    }

    public function test_user_can_delete_own_comment_and_owner_can_delete_any_comment()
    {
        $owner = User::factory()->create();
        $collaborator = User::factory()->create();

        $note = PrivateNote::create([
            'user_id' => $owner->id,
            'title' => 'Nota Compartilhada',
            'role_slug' => 'compositor',
        ]);

        PrivateNoteShare::create([
            'private_note_id' => $note->id,
            'user_id' => $collaborator->id,
            'shared_by' => $owner->id,
            'can_edit' => false,
        ]);

        $collaboratorComment = PrivateNoteComment::create([
            'private_note_id' => $note->id,
            'user_id' => $collaborator->id,
            'content' => 'Comentário do colaborador',
        ]);

        $ownerComment = PrivateNoteComment::create([
            'private_note_id' => $note->id,
            'user_id' => $owner->id,
            'content' => 'Comentário do autor',
        ]);

        // Collaborator cannot delete owner's comment
        $this->actingAs($collaborator)
            ->deleteJson(route('dashboard.private-notes.comments.destroy', $ownerComment->id))
            ->assertStatus(403);

        // Collaborator can delete their own comment
        $this->actingAs($collaborator)
            ->deleteJson(route('dashboard.private-notes.comments.destroy', $collaboratorComment->id))
            ->assertStatus(200);

        $this->assertDatabaseMissing('private_note_comments', [
            'id' => $collaboratorComment->id,
        ]);

        // Owner can delete comments on their note
        $anotherComment = PrivateNoteComment::create([
            'private_note_id' => $note->id,
            'user_id' => $collaborator->id,
            'content' => 'Outro comentário',
        ]);

        $this->actingAs($owner)
            ->deleteJson(route('dashboard.private-notes.comments.destroy', $anotherComment->id))
            ->assertStatus(200);

        $this->assertDatabaseMissing('private_note_comments', [
            'id' => $anotherComment->id,
        ]);
    }

    public function test_user_can_post_audio_comment_and_it_stores_file_and_duration()
    {
        \Illuminate\Support\Facades\Storage::fake('public');

        $owner = User::factory()->create();
        $collaborator = User::factory()->create();

        $note = PrivateNote::create([
            'user_id' => $owner->id,
            'title' => 'Nota Musical',
            'role_slug' => 'compositor',
        ]);

        PrivateNoteShare::create([
            'private_note_id' => $note->id,
            'user_id' => $collaborator->id,
            'shared_by' => $owner->id,
            'can_edit' => true,
        ]);

        $audioFile = \Illuminate\Http\UploadedFile::fake()->create('audio_gravacao.webm', 100, 'audio/webm');

        $response = $this->actingAs($collaborator)
            ->postJson(route('dashboard.private-notes.comments.store', $note->id), [
                'content' => 'Ouça esta melodia',
                'audio' => $audioFile,
                'audio_duration' => 15,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'comment' => [
                    'content' => 'Ouça esta melodia',
                    'audio_duration' => 15,
                ],
            ]);

        $comment = PrivateNoteComment::where('private_note_id', $note->id)->first();
        $this->assertNotNull($comment->audio_path);
        $this->assertEquals(15, $comment->audio_duration);
        $this->assertStringContainsString('/storage/', $comment->audio_url);

        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($comment->audio_path);

        // Test deletion cleans up audio file
        $this->actingAs($collaborator)
            ->deleteJson(route('dashboard.private-notes.comments.destroy', $comment->id))
            ->assertStatus(200);

        \Illuminate\Support\Facades\Storage::disk('public')->assertMissing($comment->audio_path);
    }

    public function test_user_can_post_image_comment_and_it_stores_file()
    {
        \Illuminate\Support\Facades\Storage::fake('public');

        $owner = User::factory()->create();
        $collaborator = User::factory()->create();

        $note = PrivateNote::create([
            'user_id' => $owner->id,
            'title' => 'Nota com Imagem',
            'role_slug' => 'compositor',
        ]);

        PrivateNoteShare::create([
            'private_note_id' => $note->id,
            'user_id' => $collaborator->id,
            'shared_by' => $owner->id,
            'can_edit' => true,
        ]);

        $imageFile = \Illuminate\Http\UploadedFile::fake()->image('diagrama.png');

        $response = $this->actingAs($collaborator)
            ->postJson(route('dashboard.private-notes.comments.store', $note->id), [
                'content' => 'Veja esse rascunho de capa',
                'image' => $imageFile,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'comment' => [
                    'content' => 'Veja esse rascunho de capa',
                ],
            ]);

        $comment = PrivateNoteComment::where('private_note_id', $note->id)->first();
        $this->assertNotNull($comment->image_path);
        $this->assertStringContainsString('/storage/', $comment->image_url);

        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($comment->image_path);

        // Test deletion cleans up image file
        $this->actingAs($collaborator)
            ->deleteJson(route('dashboard.private-notes.comments.destroy', $comment->id))
            ->assertStatus(200);

        \Illuminate\Support\Facades\Storage::disk('public')->assertMissing($comment->image_path);
    }

    public function test_recursive_folder_unread_chat_badges()
    {
        $owner = User::factory()->create();
        $collaborator = User::factory()->create();

        // Pasta 1 (raiz)
        $pasta1 = \App\Models\PrivateNoteFolder::create([
            'user_id' => $owner->id,
            'name' => 'Pasta 1',
            'role_slug' => 'compositor',
            'parent_id' => null,
        ]);

        // Pasta 2 (dentro da Pasta 1)
        $pasta2 = \App\Models\PrivateNoteFolder::create([
            'user_id' => $owner->id,
            'name' => 'Pasta 2',
            'role_slug' => 'compositor',
            'parent_id' => $pasta1->id,
        ]);

        // Pasta 3 (dentro da Pasta 2)
        $pasta3 = \App\Models\PrivateNoteFolder::create([
            'user_id' => $owner->id,
            'name' => 'Pasta 3',
            'role_slug' => 'compositor',
            'parent_id' => $pasta2->id,
        ]);

        // Nota na Pasta 2
        $noteInPasta2 = PrivateNote::create([
            'user_id' => $owner->id,
            'folder_id' => $pasta2->id,
            'title' => 'Nota Pasta 2',
            'role_slug' => 'compositor',
        ]);
        PrivateNoteShare::create([
            'private_note_id' => $noteInPasta2->id,
            'user_id' => $collaborator->id,
            'shared_by' => $owner->id,
            'can_edit' => true,
        ]);

        // Nota na Pasta 3
        $noteInPasta3 = PrivateNote::create([
            'user_id' => $owner->id,
            'folder_id' => $pasta3->id,
            'title' => 'Nota Pasta 3',
            'role_slug' => 'compositor',
        ]);
        PrivateNoteShare::create([
            'private_note_id' => $noteInPasta3->id,
            'user_id' => $collaborator->id,
            'shared_by' => $owner->id,
            'can_edit' => true,
        ]);

        // Colaborador envia 5 comentários na nota da Pasta 2
        for ($i = 1; $i <= 5; $i++) {
            PrivateNoteComment::create([
                'private_note_id' => $noteInPasta2->id,
                'user_id' => $collaborator->id,
                'content' => "Mensagem {$i} na Pasta 2",
            ]);
        }

        // Colaborador envia 3 comentários na nota da Pasta 3
        for ($i = 1; $i <= 3; $i++) {
            PrivateNoteComment::create([
                'private_note_id' => $noteInPasta3->id,
                'user_id' => $collaborator->id,
                'content' => "Mensagem {$i} na Pasta 3",
            ]);
        }

        // Owner acessa a listagem inicial
        $response = $this->actingAs($owner)->get(route('dashboard.private-notes.index'));
        $response->assertStatus(200);

        $folders = $response->viewData('page')['props']['folders'];
        $folderMap = collect($folders)->keyBy('id');

        // Pasta 3 tem 3 não lidas
        $this->assertEquals(3, $folderMap[$pasta3->id]['unread_comments_count']);
        // Pasta 2 tem 5 (diretas) + 3 (da Pasta 3) = 8
        $this->assertEquals(8, $folderMap[$pasta2->id]['unread_comments_count']);
        // Pasta 1 tem 0 (diretas) + 8 (da Pasta 2) = 8
        $this->assertEquals(8, $folderMap[$pasta1->id]['unread_comments_count']);

        // Badge global do LabHits (compartilhado na sidebar via Inertia props)
        $this->assertEquals(8, PrivateNoteComment::getUnreadCountForUser($owner));
        $this->assertEquals(8, $response->viewData('page')['props']['labhits_unread_comments_count']);

        // Colaborador acessa e não deve ter mensagens não lidas geradas por si mesmo
        $collabResponse = $this->actingAs($collaborator)->get(route('dashboard.private-notes.index'));
        $collabResponse->assertStatus(200);
        $this->assertEquals(0, PrivateNoteComment::getUnreadCountForUser($collaborator));
        $this->assertEquals(0, $collabResponse->viewData('page')['props']['labhits_unread_comments_count']);
        $collabFolders = $collabResponse->viewData('page')['props']['folders'];
        foreach ($collabFolders as $cf) {
            $this->assertEquals(0, $cf['unread_comments_count'] ?? 0);
        }

        // Owner abre o chat da nota na Pasta 3
        $this->actingAs($owner)->getJson(route('dashboard.private-notes.comments.index', $noteInPasta3->id));

        // Reavalia contagens
        $updatedResponse = $this->actingAs($owner)->get(route('dashboard.private-notes.index'));
        $updatedFolders = collect($updatedResponse->viewData('page')['props']['folders'])->keyBy('id');

        // Pasta 3 agora tem 0
        $this->assertEquals(0, $updatedFolders[$pasta3->id]['unread_comments_count']);
        // Pasta 2 agora tem 5
        $this->assertEquals(5, $updatedFolders[$pasta2->id]['unread_comments_count']);
        // Pasta 1 agora tem 5
        $this->assertEquals(5, $updatedFolders[$pasta1->id]['unread_comments_count']);

        // Badge global do LabHits agora tem 5
        $this->assertEquals(5, PrivateNoteComment::getUnreadCountForUser($owner));
        $this->assertEquals(5, $updatedResponse->viewData('page')['props']['labhits_unread_comments_count']);
    }
}
