<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\SubscriptionPlan;
use App\Models\UserSubscription;
use App\Models\ConsentVersion;
use Illuminate\Foundation\Testing\RefreshDatabase;

class FreePlanRegistrationAndTermsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\SubscriptionSystemSeeder::class);
        $this->seed(\Database\Seeders\UpdateGeneralTermsToV3Seeder::class);
    }

    public function test_registered_user_automatically_becomes_free_plan_subscriber(): void
    {
        $user = User::factory()->create();
        $sub = $user->assignDefaultFreePlan();

        $this->assertNotNull($sub);
        $this->assertEquals('Gratuito', $sub->plan->name);
        $this->assertEquals('active', $sub->status);
        $this->assertEquals('free', $sub->payment_method);
        $this->assertEquals(0, (float)$sub->price);
        $this->assertEquals($sub->id, $user->fresh()->active_subscription_id);
    }

    public function test_terms_of_use_contains_free_plan_automatic_subscription_clause(): void
    {
        $version = ConsentVersion::where('legal_template_id', 6)
            ->whereNotNull('published_at')
            ->orderByDesc('version')
            ->first();

        $this->assertNotNull($version, 'ConsentVersion para Termos Gerais de Uso deve existir');
        $this->assertStringContainsString('Plano Gratuito', $version->content_html);
        $this->assertStringContainsString('Ades&atilde;o Autom&aacute;tica ao Plano Gratuito no Cadastro', $version->content_html);
    }
}
