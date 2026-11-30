<?php

namespace Tests\Feature;

use App\Models\ConsentVersion;
use App\Models\Role;
use App\Models\SubscriptionFeature;
use App\Models\SubscriptionPlan;
use App\Models\TermAcceptance;
use App\Models\User;
use App\Models\UserSubscription;
use App\Services\PagBankSubscriptionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class SubscriptionSystemTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Garante que o seeder de assinaturas e termos v3 rodou
        $this->seed(\Database\Seeders\SubscriptionSystemSeeder::class);
        $this->seed(\Database\Seeders\UpdateGeneralTermsToV3Seeder::class);
    }

    /**
     * Teste 1: Vitrine de Planos exibe os planos ativos e recursos.
     */
    public function test_showcase_loads_active_plans_and_features(): void
    {
        $response = $this->get('/planos');
        $response->assertStatus(200);

        $this->assertDatabaseHas('subscription_plans', [
            'slug' => 'plano-profissional',
            'active' => true,
        ]);

        $this->assertDatabaseHas('subscription_plans', [
            'slug' => 'plano-personalizado',
            'is_custom' => true,
        ]);
    }

    /**
     * Teste 2: Cálculo em tempo real de plano personalizado.
     */
    public function test_calculate_custom_plan_pricing_in_real_time(): void
    {
        $user = User::factory()->create();
        $topmidia = SubscriptionFeature::where('slug', 'topmidia')->first();
        $stems = SubscriptionFeature::where('slug', 'separador-stems')->first();

        $response = $this->actingAs($user)->postJson('/api/subscriptions/calculate-custom', [
            'feature_credits' => [
                $topmidia->id => 30, // 30 * 0.50 = 15.00
                $stems->id => 20,    // 20 * 1.50 = 30.00
            ],
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'data' => [
                'total_credits' => 50,
                'total_price' => 45.00,
            ],
        ]);
    }

    /**
     * Teste 3: Checkout exige aceite dos termos e grava evidência em TermAcceptance com snapshot.
     */
    public function test_checkout_records_legal_evidence_and_activates_card_subscription(): void
    {
        $user = User::factory()->create([
            'credits' => 10,
            'cpf' => '12345678909',
        ]);

        $plan = SubscriptionPlan::where('slug', 'plano-profissional')->first();

        $response = $this->actingAs($user)->postJson('/api/subscriptions/process', [
            'plan_id' => $plan->id,
            'payment_method' => 'credit_card',
            'accepted_terms' => true,
            'plan_snapshot' => [
                'plan_id' => $plan->id,
                'name' => $plan->name,
                'price' => (float)$plan->price,
                'total_credits' => (int)$plan->total_credits,
                'features' => $plan->features,
            ],
            'card_data' => [
                'number' => '4111111111111111',
                'name' => 'JOAO TESTE',
                'expiry' => '12/30',
                'cvv' => '123',
                'cpf' => '12345678909',
            ],
        ]);

        $response->assertStatus(200);
        $response->assertJson(['success' => true]);

        // Verifica evidência jurídica registrada em TermAcceptance
        $this->assertDatabaseHas('term_acceptances', [
            'user_id' => $user->id,
            'document_type' => 'subscription_terms',
            'document_version' => '3.0',
        ]);

        $termAcceptance = TermAcceptance::where('user_id', $user->id)->latest()->first();
        $this->assertNotNull($termAcceptance);
        $this->assertEquals($plan->id, $termAcceptance->metadata['plan_id']);
        $this->assertEquals('subscription_checkout', $termAcceptance->metadata['context']);

        // Verifica se a assinatura foi ativada
        $this->assertDatabaseHas('user_subscriptions', [
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'status' => 'active',
            'payment_method' => 'credit_card',
        ]);

        // Verifica se os créditos foram liberados e a validade de 30 dias foi atribuída
        $user->refresh();
        $this->assertEquals(110, $user->credits); // 10 anteriores + 100 do plano
        $this->assertNotNull($user->credits_expires_at);
        $this->assertTrue($user->credits_expires_at->isFuture());
    }

    /**
     * Teste 4: Upgrade soma créditos restantes aos novos e estende a validade por +30 dias.
     */
    public function test_upgrade_sums_remaining_credits_and_extends_validity_by_30_days(): void
    {
        $user = User::factory()->create([
            'credits' => 45,
            'credits_expires_at' => now()->addDays(10), // Vencia em 10 dias
        ]);

        $basicPlan = SubscriptionPlan::where('slug', 'plano-basico')->first();
        $sub = UserSubscription::create([
            'user_id' => $user->id,
            'plan_id' => $basicPlan->id,
            'plan_snapshot' => ['price' => 29.90, 'total_credits' => 35],
            'status' => 'active',
            'payment_method' => 'credit_card',
            'price' => 29.90,
            'credits_allocated' => 35,
            'current_cycle_start' => now()->subDays(20),
            'current_cycle_ends_at' => now()->addDays(10),
            'pagbank_subscription_id' => 'SUBS_OLD_123',
            'auto_renew' => true,
        ]);
        $user->update(['active_subscription_id' => $sub->id]);

        $proPlan = SubscriptionPlan::where('slug', 'plano-profissional')->first();

        $response = $this->actingAs($user)->postJson('/api/subscriptions/process', [
            'plan_id' => $proPlan->id,
            'payment_method' => 'credit_card',
            'accepted_terms' => true,
            'is_upgrade' => true,
            'plan_snapshot' => [
                'plan_id' => $proPlan->id,
                'name' => $proPlan->name,
                'price' => (float)$proPlan->price,
                'total_credits' => (int)$proPlan->total_credits,
                'features' => $proPlan->features,
            ],
            'card_data' => [
                'number' => '4111111111111111',
                'name' => 'JOAO UPGRADE',
                'expiry' => '12/30',
                'cvv' => '123',
            ],
        ]);

        $response->assertStatus(200);

        $user->refresh();
        // 45 créditos restantes somados aos 100 do novo plano = 145
        $this->assertEquals(145, $user->credits);

        // Nova validade para todos os créditos: +30 dias a partir de hoje
        $this->assertGreaterThan(now()->addDays(28), $user->credits_expires_at);

        // Assinatura antiga marcada como cancelada
        $sub->refresh();
        $this->assertEquals('canceled', $sub->status);

        // Nova assinatura ativa
        $this->assertEquals($proPlan->id, $user->activeSubscription->plan_id);
    }

    /**
     * Teste 5: Downgrade é agendado para o final do ciclo preservando o plano e créditos atuais.
     */
    public function test_downgrade_is_scheduled_for_next_renewal_preserving_current_cycle(): void
    {
        $user = User::factory()->create(['credits' => 80]);
        $proPlan = SubscriptionPlan::where('slug', 'plano-profissional')->first();
        $basicPlan = SubscriptionPlan::where('slug', 'plano-basico')->first();

        $sub = UserSubscription::create([
            'user_id' => $user->id,
            'plan_id' => $proPlan->id,
            'plan_snapshot' => ['price' => 55.00, 'total_credits' => 100],
            'status' => 'active',
            'payment_method' => 'credit_card',
            'price' => 55.00,
            'credits_allocated' => 100,
            'current_cycle_start' => now()->subDays(10),
            'current_cycle_ends_at' => now()->addDays(20),
            'auto_renew' => true,
        ]);
        $user->update(['active_subscription_id' => $sub->id]);

        $response = $this->actingAs($user)->postJson('/api/subscriptions/downgrade', [
            'new_plan_id' => $basicPlan->id,
        ]);

        $response->assertStatus(200);

        $sub->refresh();
        $this->assertEquals('scheduled_downgrade', $sub->status);
        $this->assertEquals($basicPlan->id, $sub->next_plan_id);
        $this->assertEquals($proPlan->id, $sub->plan_id); // Mantém o plano atual

        // Créditos continuam intactos durante o ciclo
        $user->refresh();
        $this->assertEquals(80, $user->credits);
    }

    /**
     * Teste 6: Troca de Pagamento de Cartão para Pix cancela cobrança recorrente no PagBank.
     */
    public function test_change_payment_from_card_to_pix_cancels_pagbank_recurrence(): void
    {
        $user = User::factory()->create();
        $plan = SubscriptionPlan::where('slug', 'plano-profissional')->first();

        $sub = UserSubscription::create([
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'plan_snapshot' => ['price' => 55.00, 'total_credits' => 100],
            'status' => 'active',
            'payment_method' => 'credit_card',
            'price' => 55.00,
            'credits_allocated' => 100,
            'current_cycle_start' => now()->subDays(5),
            'current_cycle_ends_at' => now()->addDays(25),
            'pagbank_subscription_id' => 'SUBS_TEST_123',
            'auto_renew' => true,
        ]);
        $user->update(['active_subscription_id' => $sub->id]);

        $response = $this->actingAs($user)->postJson('/api/subscriptions/change-payment', [
            'payment_method' => 'pix',
        ]);

        $response->assertStatus(200);

        $sub->refresh();
        $this->assertEquals('pix', $sub->payment_method);
        $this->assertFalse($sub->auto_renew);
        $this->assertNull($sub->pagbank_subscription_id);

        // Ciclo vigente e créditos permanecem até os 30 dias
        $this->assertTrue($sub->current_cycle_ends_at->isFuture());
    }

    /**
     * Teste 7: Cancelamento de Assinatura interrompe cobrança futura e mantém acesso até os 30 dias.
     */
    public function test_cancel_subscription_stops_auto_renew_and_maintains_access_until_cycle_end(): void
    {
        $user = User::factory()->create(['credits' => 60]);
        $plan = SubscriptionPlan::where('slug', 'plano-profissional')->first();

        $sub = UserSubscription::create([
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'plan_snapshot' => ['price' => 55.00, 'total_credits' => 100],
            'status' => 'active',
            'payment_method' => 'credit_card',
            'price' => 55.00,
            'credits_allocated' => 100,
            'current_cycle_start' => now()->subDays(10),
            'current_cycle_ends_at' => now()->addDays(20),
            'pagbank_subscription_id' => 'SUBS_CANCEL_123',
            'auto_renew' => true,
        ]);
        $user->update(['active_subscription_id' => $sub->id]);

        $response = $this->actingAs($user)->postJson('/api/subscriptions/cancel', [
            'reason' => 'Motivo de teste',
        ]);

        $response->assertStatus(200);

        $sub->refresh();
        $this->assertEquals('canceled', $sub->status);
        $this->assertFalse($sub->auto_renew);
        $this->assertNotNull($sub->canceled_at);

        // Créditos continuam disponíveis até a expiração
        $user->refresh();
        $this->assertEquals(60, $user->credits);
    }

    /**
     * Teste 8: Validade dos Créditos - expira para usuários comuns e NÃO expira para administradores.
     */
    public function test_credit_expiration_rules_for_regular_users_vs_admins(): void
    {
        // 1. Usuário comum com créditos vencidos
        $regularUser = User::factory()->create([
            'credits' => 50,
            'credits_expires_at' => now()->subHours(2), // Vencido há 2h
        ]);

        // 2. Administrador com créditos
        $adminUser = User::factory()->create([
            'credits' => 100,
            'credits_expires_at' => now()->subHours(2),
        ]);
        $adminRole = Role::firstOrCreate(['name' => 'admin', 'slug' => 'admin', 'guard_name' => 'web']);
        $adminUser->roles()->attach($adminRole->id);

        $this->assertTrue($adminUser->isAdmin());
        $this->assertFalse($regularUser->isAdmin());

        // Executa o comando de verificação de expiração
        Artisan::call('subscriptions:check-expirations');

        $regularUser->refresh();
        $adminUser->refresh();

        // Usuário comum teve créditos expirados
        $this->assertEquals(0, $regularUser->credits);
        $this->assertNull($regularUser->credits_expires_at);

        // Administrador NÃO teve créditos expirados
        $this->assertEquals(100, $adminUser->credits);
    }

    /**
     * Teste 9: Administradores e superadministradores não possuem plano definido,
     * enquanto compositores possuem o plano assinado ou o plano gratuito por padrão.
     */
    public function test_subscribed_plan_for_composers_and_admins(): void
    {
        // 1. Administrador não tem plano definido
        $adminUser = User::factory()->create();
        $adminRole = Role::firstOrCreate(['name' => 'admin', 'slug' => 'admin', 'guard_name' => 'web']);
        $adminUser->roles()->attach($adminRole->id);

        $this->assertNull($adminUser->getSubscribedPlan('admin'));
        $this->assertNull($adminUser->getSubscribedPlan());

        // 2. Usuário compositor comum tem o plano gratuito como padrão
        $composerUser = User::factory()->create();
        $composerRole = Role::firstOrCreate(['name' => 'compositor', 'slug' => 'compositor', 'guard_name' => 'web']);
        $composerUser->roles()->attach($composerRole->id);

        $defaultPlan = $composerUser->getSubscribedPlan('compositor');
        $this->assertNotNull($defaultPlan);
        $this->assertArrayHasKey('features', $defaultPlan);
        $this->assertNotEmpty($defaultPlan['features']);
        // Cada feature possui descrição e valor unitário
        $this->assertArrayHasKey('description', $defaultPlan['features'][0]);
        $this->assertArrayHasKey('price_per_credit', $defaultPlan['features'][0]);

        // 3. Usuário com assinatura ativa recebe os detalhes do plano contratado
        $plan = SubscriptionPlan::where('slug', 'plano-profissional')->first();
        $subscription = UserSubscription::create([
            'user_id' => $composerUser->id,
            'plan_id' => $plan->id,
            'plan_snapshot' => $plan->toArray(),
            'status' => 'active',
            'billing_cycle' => 'monthly',
            'payment_method' => 'credit_card',
            'price' => $plan->price,
            'credits_allocated' => $plan->total_credits,
            'current_cycle_start' => now(),
            'current_cycle_ends_at' => now()->addDays(30),
            'auto_renew' => true,
        ]);
        $composerUser->update(['active_subscription_id' => $subscription->id]);

        $activePlan = $composerUser->getSubscribedPlan('compositor');
        $this->assertNotNull($activePlan);
        $this->assertEquals($plan->name, $activePlan['name']);
        $this->assertEquals('active', $activePlan['subscription_status']);
    }
}
