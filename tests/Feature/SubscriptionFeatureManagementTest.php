<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\SubscriptionFeature;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SubscriptionFeatureManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $regularUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(\Database\Seeders\SubscriptionSystemSeeder::class);
        $this->seed(\Database\Seeders\UpdateGeneralTermsToV3Seeder::class);

        $adminRole = Role::firstOrCreate(['slug' => 'admin'], ['name' => 'Administrador']);
        $compositorRole = Role::firstOrCreate(['slug' => 'compositor'], ['name' => 'Compositor']);

        $this->admin = User::factory()->create();
        $this->admin->roles()->sync([$adminRole->id]);

        $this->regularUser = User::factory()->create();
        $this->regularUser->roles()->sync([$compositorRole->id]);
    }

    /**
     * Teste: Apenas administradores podem acessar a listagem de ferramentas e custos.
     */
    public function test_non_admin_cannot_access_subscription_features(): void
    {
        $response = $this->actingAs($this->regularUser)->get('/admin/subscription-features');
        $response->assertStatus(403);
    }

    /**
     * Teste: Administrador acessa a listagem com sucesso.
     */
    public function test_admin_can_access_subscription_features_index(): void
    {
        $response = $this->actingAs($this->admin)->get('/admin/subscription-features');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Admin/SubscriptionFeatures/Index')
            ->has('features')
            ->has('kpis')
            ->has('filters')
        );
    }

    /**
     * Teste: Administrador cadastra nova ferramenta com custo por crédito.
     */
    public function test_admin_can_create_new_feature(): void
    {
        $data = [
            'name' => 'Masterizador IA Avançado',
            'slug' => 'masterizador-ia',
            'description' => 'Masterização automática de áudio com inteligência artificial.',
            'icon' => 'fas fa-sliders',
            'price_per_credit' => 1.75,
            'action_cost' => 2,
            'min_credits' => 5,
            'max_credits' => 100,
            'default_credits' => 15,
            'order' => 15,
            'active' => true,
        ];

        $response = $this->actingAs($this->admin)->post('/admin/subscription-features', $data);
        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('subscription_features', [
            'slug' => 'masterizador-ia',
            'name' => 'Masterizador IA Avançado',
            'price_per_credit' => 1.75,
            'action_cost' => 2,
            'default_credits' => 15,
            'active' => true,
        ]);
    }

    /**
     * Teste: Nova ferramenta criada sem especificar action_cost assume padrão 1 crédito.
     */
    public function test_new_feature_defaults_to_one_credit_action_cost(): void
    {
        $data = [
            'name' => 'Auto Equalizador IA',
            'slug' => 'auto-equalizador-ia',
            'price_per_credit' => 1.20,
        ];

        $response = $this->actingAs($this->admin)->post('/admin/subscription-features', $data);
        $response->assertRedirect();

        $this->assertDatabaseHas('subscription_features', [
            'slug' => 'auto-equalizador-ia',
            'action_cost' => 1,
        ]);
    }

    /**
     * Teste: Administrador atualiza custo por crédito e dados da ferramenta.
     */
    public function test_admin_can_update_feature(): void
    {
        $feature = SubscriptionFeature::where('slug', 'topmidia')->first();

        $updateData = [
            'name' => 'TopMídia — Videoclipes 4K IA',
            'slug' => 'topmidia',
            'description' => 'Renderização em altíssima qualidade 4K.',
            'icon' => 'fas fa-film',
            'price_per_credit' => 0.95,
            'action_cost' => 3,
            'min_credits' => 0,
            'max_credits' => 600,
            'default_credits' => 25,
            'order' => 1,
            'active' => true,
        ];

        $response = $this->actingAs($this->admin)->put("/admin/subscription-features/{$feature->id}", $updateData);
        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('subscription_features', [
            'id' => $feature->id,
            'name' => 'TopMídia — Videoclipes 4K IA',
            'price_per_credit' => 0.95,
            'action_cost' => 3,
        ]);
    }

    /**
     * Teste: Administrador ativa/desativa uma ferramenta.
     */
    public function test_admin_can_toggle_feature_active_status(): void
    {
        $feature = SubscriptionFeature::where('slug', 'topmidia')->first();
        $this->assertTrue((bool)$feature->active);

        $response = $this->actingAs($this->admin)->post("/admin/subscription-features/{$feature->id}/toggle");
        $response->assertRedirect();

        $this->assertFalse((bool)$feature->fresh()->active);
    }

    /**
     * Teste: Administrador exclui uma ferramenta.
     */
    public function test_admin_can_delete_feature(): void
    {
        $feature = SubscriptionFeature::create([
            'name' => 'Ferramenta Temporária',
            'slug' => 'ferramenta-temporaria',
            'description' => 'Teste de exclusão',
            'icon' => 'fas fa-trash',
            'price_per_credit' => 0.10,
            'min_credits' => 0,
            'max_credits' => 10,
            'default_credits' => 1,
            'order' => 99,
            'active' => true,
        ]);

        $response = $this->actingAs($this->admin)->delete("/admin/subscription-features/{$feature->id}");
        $response->assertRedirect();

        $this->assertDatabaseMissing('subscription_features', [
            'id' => $feature->id,
        ]);
    }

    /**
     * Teste: Administrador reordena ferramentas.
     */
    public function test_admin_can_reorder_features(): void
    {
        $feat1 = SubscriptionFeature::first();
        $feat2 = SubscriptionFeature::skip(1)->first();

        $response = $this->actingAs($this->admin)->post('/admin/subscription-features/reorder', [
            'orders' => [
                ['id' => $feat1->id, 'order' => 10],
                ['id' => $feat2->id, 'order' => 20],
            ],
        ]);

        $response->assertRedirect();
        $this->assertEquals(10, $feat1->fresh()->order);
        $this->assertEquals(20, $feat2->fresh()->order);
    }
}
