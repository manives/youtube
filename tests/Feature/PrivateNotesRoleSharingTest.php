<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use App\Models\Role;
use App\Models\PrivateNote;
use App\Models\PrivateNoteFolder;
use Inertia\Testing\AssertableInertia as Assert;

class PrivateNotesRoleSharingTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_and_super_admin_profiles_share_private_notes_and_folders(): void
    {
        $user = User::factory()->create();

        $adminRole = Role::create([
            'name' => 'Administrador',
            'slug' => 'admin',
            'active' => true,
            'is_system' => true,
        ]);

        $superAdminRole = Role::create([
            'name' => 'Super Administrador',
            'slug' => 'super-admin',
            'active' => true,
            'is_system' => true,
        ]);

        $composerRole = Role::create([
            'name' => 'Compositor',
            'slug' => 'compositor',
            'active' => true,
            'is_system' => true,
        ]);

        $user->roles()->attach($adminRole->id, ['active' => true]);
        $user->roles()->attach($superAdminRole->id, ['active' => true]);
        $user->roles()->attach($composerRole->id, ['active' => true]);

        // 1. Criar pasta e nota sob a role 'admin'
        $adminFolder = PrivateNoteFolder::create([
            'user_id' => $user->id,
            'name' => 'Pasta Administrativa',
            'role_slug' => 'admin',
        ]);

        $adminNote = PrivateNote::create([
            'user_id' => $user->id,
            'title' => 'Nota de Gestão Criada em Admin',
            'content' => 'Conteúdo confidencial da administração',
            'role_slug' => 'admin',
            'is_important' => true,
        ]);

        // 2. Acessar como super-admin e verificar se a nota e a pasta aparecem
        $responseSuper = $this->actingAs($user)
            ->withSession(['active_role' => 'super-admin'])
            ->get(route('dashboard.private-notes.index'));

        $responseSuper->assertOk();
        $responseSuper->assertInertia(fn (Assert $page) => $page
            ->component('DashboardV2/PrivateNotes/Index')
            ->has('rootNotes', 1)
            ->where('rootNotes.0.title', 'Nota de Gestão Criada em Admin')
            ->has('folders', 1)
            ->where('folders.0.name', 'Pasta Administrativa')
        );

        // 3. Acessar como admin e verificar se a nota e a pasta aparecem
        $responseAdmin = $this->actingAs($user)
            ->withSession(['active_role' => 'admin'])
            ->get(route('dashboard.private-notes.index'));

        $responseAdmin->assertOk();
        $responseAdmin->assertInertia(fn (Assert $page) => $page
            ->component('DashboardV2/PrivateNotes/Index')
            ->has('rootNotes', 1)
            ->where('rootNotes.0.title', 'Nota de Gestão Criada em Admin')
            ->has('folders', 1)
            ->where('folders.0.name', 'Pasta Administrativa')
        );

        // 4. Acessar como compositor e verificar que as notas administrativas NÃO aparecem
        $responseComposer = $this->actingAs($user)
            ->withSession(['active_role' => 'compositor'])
            ->get(route('dashboard.private-notes.index'));

        $responseComposer->assertOk();
        $responseComposer->assertInertia(fn (Assert $page) => $page
            ->component('DashboardV2/PrivateNotes/Index')
            ->has('rootNotes', 0)
            ->has('folders', 0)
        );

        // 5. Testar API de importantes compartilhado entre admin e super-admin
        $importantSuper = $this->actingAs($user)
            ->withSession(['active_role' => 'super-admin'])
            ->getJson(route('dashboard.private-notes.important'));

        $importantSuper->assertOk();
        $importantSuper->assertJsonCount(1, 'notes');
        $this->assertEquals('Nota de Gestão Criada em Admin', $importantSuper->json('notes.0.title'));

        // 6. Criar uma nova nota enquanto está em super-admin e verificar que o admin tem acesso
        $this->actingAs($user)
            ->withSession(['active_role' => 'super-admin'])
            ->post(route('dashboard.private-notes.store'), [
                'title' => 'Nota Criada no Perfil Super Admin',
                'content' => 'Teste de criação em super admin',
            ]);

        $responseAdminAfterStore = $this->actingAs($user)
            ->withSession(['active_role' => 'admin'])
            ->get(route('dashboard.private-notes.index'));

        $responseAdminAfterStore->assertOk();
        $responseAdminAfterStore->assertInertia(fn (Assert $page) => $page
            ->component('DashboardV2/PrivateNotes/Index')
            ->has('rootNotes', 2)
        );
    }
}
