<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ComposerToolsAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function createComposerUser(): User
    {
        $role = Role::firstOrCreate(
            ['slug' => 'compositor'],
            ['name' => 'Compositor', 'active' => true, 'is_system' => true]
        );
        $user = User::factory()->create();
        $user->roles()->attach($role->id, ['active' => true]);

        return $user;
    }

    public function test_composer_can_access_all_platform_tools(): void
    {
        $composer = $this->createComposerUser();

        $routes = [
            '/escritorio-virtual/topmidia',
            '/ferramentas/separador-stems',
            '/ferramentas/gerador-cifra',
            '/ferramentas/criador-melodias',
            '/ferramentas/detector-clipping',
            '/ferramentas/afinador',
            '/ferramentas/metronomo',
            '/ferramentas/top-rimas',
            '/ferramentas/gravador-audio',
            '/ferramentas/analisador-musical',
            '/escritorio-virtual/sacadeiro',
            '/ferramentas/formatar',
        ];

        foreach ($routes as $route) {
            $response = $this->actingAs($composer)
                ->withSession(['active_role' => 'compositor'])
                ->get($route);

            $this->assertNotEquals(
                403,
                $response->status(),
                "Compositor was forbidden (403) from accessing route: {$route}"
            );
            $this->assertNotEquals(
                401,
                $response->status(),
                "Compositor was unauthorized (401) from accessing route: {$route}"
            );
        }
    }
}
