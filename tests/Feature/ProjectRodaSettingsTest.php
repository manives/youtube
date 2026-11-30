<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectRodaSettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function createAdminUser(): User
    {
        $superAdminRole = Role::firstOrCreate(
            ['slug' => 'super-admin'],
            ['name' => 'Super Admin', 'active' => true]
        );
        $user = User::factory()->create();
        $user->assignRole($superAdminRole);
        return $user;
    }

    public function test_can_save_roda_composicao_settings_in_project(): void
    {
        $user = $this->createAdminUser();
        $melodista = User::factory()->create(['name' => 'Melodista Teste']);
        $gerente = User::factory()->create(['name' => 'Gerente Roda Teste']);

        $project = Project::create([
            'name' => 'Projeto Hitmaker',
            'slug' => 'projeto-hitmaker-' . uniqid(),
            'active' => true,
        ]);

        $response = $this->actingAs($user)->putJson("/admin/project-settings/{$project->id}", [
            'name' => $project->name,
            'slug' => $project->slug,
            'roda_duracao' => '02:30',
            'roda_custo_participacao' => 15,
            'roda_custo_guia' => 350.00,
            'roda_melodista_id' => $melodista->id,
            'roda_gerente_id' => $gerente->id,
        ]);

        $response->assertStatus(200);
        $response->assertJson(['success' => true]);

        $this->assertDatabaseHas('projects', [
            'id' => $project->id,
            'roda_duracao' => '02:30',
            'roda_duracao_minutos' => 150,
            'roda_custo_participacao' => 15.00,
            'roda_custo_guia' => 350.00,
            'roda_melodista_id' => $melodista->id,
            'roda_gerente_id' => $gerente->id,
        ]);
    }

    public function test_zero_cost_is_accepted_as_free_roda(): void
    {
        $user = $this->createAdminUser();

        $project = Project::create([
            'name' => 'Projeto Gratuito',
            'slug' => 'projeto-gratuito-' . uniqid(),
            'active' => true,
        ]);

        $response = $this->actingAs($user)->putJson("/admin/project-settings/{$project->id}", [
            'name' => $project->name,
            'slug' => $project->slug,
            'roda_duracao' => '01:00',
            'roda_custo_participacao' => 0,
            'roda_custo_guia' => 0,
        ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('projects', [
            'id' => $project->id,
            'roda_duracao' => '01:00',
            'roda_custo_participacao' => 0.00,
            'roda_custo_guia' => 0.00,
            'roda_duracao_minutos' => 60,
        ]);
    }

    public function test_rejects_duration_exceeding_three_hours(): void
    {
        $user = $this->createAdminUser();

        $project = Project::create([
            'name' => 'Projeto Limite',
            'slug' => 'projeto-limite-' . uniqid(),
            'active' => true,
        ]);

        $response = $this->actingAs($user)->putJson("/admin/project-settings/{$project->id}", [
            'name' => $project->name,
            'slug' => $project->slug,
            'roda_duracao' => '04:00',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['roda_duracao']);
    }
}
