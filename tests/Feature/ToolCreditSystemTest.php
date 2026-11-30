<?php

namespace Tests\Feature;

use App\Models\SubscriptionFeature;
use App\Models\SubscriptionPlan;
use App\Models\Transaction;
use App\Models\User;
use App\Models\UserFeatureCredit;
use App\Models\UserSubscription;
use App\Services\ToolCreditService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ToolCreditSystemTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\SubscriptionSystemSeeder::class);
    }

    /**
     * Teste 1: Usuário sem assinatura ativa consulta ferramenta e inicia com 0 créditos, sem lançamentos.
     */
    public function test_unsubscribed_user_initializes_with_zero_credits_and_no_transactions(): void
    {
        $user = User::factory()->create(['credits' => 0]);

        $response = $this->actingAs($user)->getJson('/api/tool-credits/topmidia');

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'data' => [
                'feature' => [
                    'slug' => 'topmidia',
                    'price_per_credit' => 0.50,
                    'action_cost' => 1,
                ],
                'credits' => 0,
            ],
        ]);

        $this->assertDatabaseHas('user_feature_credits', [
            'user_id' => $user->id,
            'feature_slug' => 'topmidia',
            'credits' => 0,
        ]);

        $this->assertDatabaseMissing('transactions', [
            'user_id' => $user->id,
            'category' => 'tool_credit',
        ]);
    }

    /**
     * Teste 2: Usuário com assinatura ativa inicializa os créditos específicos da ferramenta a partir do plano.
     */
    public function test_subscribed_user_initializes_credits_from_active_plan(): void
    {
        $user = User::factory()->create(['credits' => 100]);
        $plan = SubscriptionPlan::where('slug', 'plano-profissional')->first();

        $sub = UserSubscription::create([
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'status' => 'active',
            'billing_cycle' => 'monthly',
            'payment_method' => 'credit_card',
            'price' => 79.90,
            'credits_allocated' => 100,
            'current_cycle_start' => now(),
            'current_cycle_ends_at' => now()->addDays(30),
            'plan_snapshot' => [
                'plan_id' => $plan->id,
                'name' => $plan->name,
                'features' => [
                    [
                        'slug' => 'topmidia',
                        'credits' => 40,
                    ],
                ],
            ],
        ]);

        $user->update(['active_subscription_id' => $sub->id]);

        $response = $this->actingAs($user)->getJson('/api/tool-credits/topmidia');

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'data' => [
                'credits' => 40,
            ],
        ]);

        $this->assertDatabaseHas('user_feature_credits', [
            'user_id' => $user->id,
            'feature_slug' => 'topmidia',
            'credits' => 40,
        ]);

        $this->assertDatabaseHas('transactions', [
            'user_id' => $user->id,
            'type' => 'credit',
            'category' => 'tool_credit',
            'amount' => 40,
        ]);
    }

    /**
     * Teste 3: Extrato traz todas as interações e saldo remanescente ao final após recarga e uso.
     */
    public function test_tool_statement_returns_interactions_and_remaining_balance(): void
    {
        $user = User::factory()->create();

        // 1. Recarrega 20 créditos
        $service = app(ToolCreditService::class);
        $service->recharge($user, 'topmidia', 20, 'pix');

        // 2. Simula uma interação (débito de 1 crédito)
        $service->deduct($user, 'topmidia', 1, 'Geração de imagem 1:1 - Música Teste', ['track_id' => 1]);

        $response = $this->actingAs($user)->getJson('/api/tool-credits/topmidia/statement');

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'data' => [
                'remaining_balance' => 19,
                'total_credited' => 20,
                'total_debited' => 1,
            ],
        ]);

        $transactions = $response->json('data.transactions');
        $this->assertCount(2, $transactions);
        $this->assertEquals('Saída', $transactions[0]['type_label']);
        $this->assertEquals(1, $transactions[0]['amount']);
        $this->assertEquals('Entrada', $transactions[1]['type_label']);
        $this->assertEquals(20, $transactions[1]['amount']);
    }

    /**
     * Teste 4: Recarga cria nova entrada e atualiza o saldo total específico da ferramenta.
     */
    public function test_tool_recharge_records_new_entry_and_updates_specific_balance(): void
    {
        $user = User::factory()->create();

        // Recarga de 30 créditos para o TopMídia (30 * 0.50 = R$ 15,00)
        $response = $this->actingAs($user)->postJson('/api/tool-credits/topmidia/recharge', [
            'credits' => 30,
            'payment_method' => 'pix',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'data' => [
                'new_balance' => 30,
                'credits_added' => 30,
                'amount_paid' => 15.00,
            ],
        ]);

        // Verifica atualização no banco de dados do saldo específico
        $this->assertDatabaseHas('user_feature_credits', [
            'user_id' => $user->id,
            'feature_slug' => 'topmidia',
            'credits' => 30,
        ]);

        // Verifica o registro da nova entrada no extrato
        $this->assertDatabaseHas('transactions', [
            'user_id' => $user->id,
            'type' => 'credit',
            'category' => 'tool_recharge',
            'amount' => 30,
        ]);

        // Consulta extrato e confirma que a nova entrada consta e o saldo remanescente é 30
        $statementResponse = $this->actingAs($user)->getJson('/api/tool-credits/topmidia/statement');
        $statementResponse->assertJson([
            'success' => true,
            'data' => [
                'remaining_balance' => 30,
            ],
        ]);
    }

    /**
     * Teste 5: Consulta resumo consolidado de créditos de todas as ferramentas (/api/tool-credits).
     */
    public function test_get_all_tool_credits_returns_list_of_all_14_features_and_balances(): void
    {
        $user = User::factory()->create(['credits' => 0]);

        $response = $this->actingAs($user)->getJson('/api/tool-credits');

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'data' => [
                'total_credits' => 0,
            ],
        ]);

        $tools = $response->json('data.tools');
        $this->assertCount(14, $tools);

        // Verifica que cada ferramenta possui nome, slug, custo por crédito e saldo 0
        $topmidia = collect($tools)->firstWhere('slug', 'topmidia');
        $this->assertNotNull($topmidia);
        $this->assertEquals(0, $topmidia['credits']);
        $this->assertEquals(0.50, $topmidia['price_per_credit']);
        $this->assertEquals(1, $topmidia['action_cost']);
    }

    /**
     * Teste 6: ToolCreditService::deduct debita automaticamente action_cost da ferramenta quando credits é null.
     */
    public function test_tool_credit_service_deducts_action_cost_when_credits_is_null(): void
    {
        $user = User::factory()->create(['credits' => 10]);
        $feature = SubscriptionFeature::where('slug', 'topmidia')->first();
        $feature->update(['action_cost' => 3]);

        UserFeatureCredit::create([
            'user_id' => $user->id,
            'feature_slug' => 'topmidia',
            'credits' => 10,
        ]);

        $service = app(ToolCreditService::class);
        $result = $service->deduct($user, 'topmidia', null, 'Ação de teste com custo padrão');

        $this->assertTrue($result['success']);
        $this->assertEquals(3, $result['deducted']);
        $this->assertEquals(7, $result['new_balance']);
        $this->assertEquals(7, UserFeatureCredit::where('user_id', $user->id)->where('feature_slug', 'topmidia')->value('credits'));
    }
}
