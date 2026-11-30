<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Role;

class ProfileSwitchRoleTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_switch_role_and_is_redirected_to_dashboard(): void
    {
        // 1. Create a user
        $user = User::factory()->create();

        // 2. Create roles
        $role1 = Role::create([
            'name' => 'Composer',
            'slug' => 'composer',
            'active' => true,
            'is_system' => true
        ]);

        $role2 = Role::create([
            'name' => 'Artist',
            'slug' => 'artist',
            'active' => true,
            'is_system' => true
        ]);

        // 3. Attach roles to user
        $user->roles()->attach($role1->id, ['active' => true]);
        $user->roles()->attach($role2->id, ['active' => true]);

        // 4. Request switch role
        $response = $this->actingAs($user)
            ->post(route('profile.switch-role'), [
                'role' => 'artist'
            ]);

        // 5. Assert redirect to dashboard route instead of back()
        $response->assertRedirect(route('escritorio-virtual'));
        $response->assertSessionHas('success', 'Perfil alterado com sucesso!');
        $this->assertEquals('artist', session('active_role'));
    }

    public function test_user_cannot_switch_to_non_assigned_role(): void
    {
        $user = User::factory()->create();

        $role = Role::create([
            'name' => 'Composer',
            'slug' => 'composer',
            'active' => true,
            'is_system' => true
        ]);

        // We do not attach it to the user

        $response = $this->actingAs($user)
            ->from('/previous-url')
            ->post(route('profile.switch-role'), [
                'role' => 'composer'
            ]);

        $response->assertRedirect('/previous-url');
        $response->assertSessionHas('error', 'Você não possui permissão para acessar este perfil.');
    }
}
