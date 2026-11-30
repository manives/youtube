<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Role;
use App\Models\Referral;
use App\Models\ComposerLandpage;
use App\Models\TrackPlay;
use Illuminate\Foundation\Testing\RefreshDatabase;

class PromotersDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_promoters_dashboard()
    {
        $response = $this->get('/escritorio-virtual/minhas-indicacoes');
        $response->assertRedirect('/login');
    }

    public function test_composer_can_access_dashboard_and_fetch_promoter_metrics()
    {
        $compositorRole = Role::create([
            'name' => 'Compositor',
            'slug' => 'compositor',
            'active' => true,
            'is_system' => true,
        ]);

        $promoterRole = Role::create([
            'name' => 'Promoter',
            'slug' => 'promoter',
            'active' => true,
            'is_system' => true,
        ]);

        $composer = User::factory()->create([
            'name' => 'Compositor Teste',
            'nome_artistico' => 'CompArt'
        ]);
        $composer->roles()->attach($compositorRole->id, ['active' => true]);

        $promoter = User::factory()->create([
            'name' => 'Promoter Teste',
            'nome_artistico' => 'PromArt',
            'document_status' => 'APPROVED',
        ]);
        $promoter->roles()->attach($promoterRole->id, ['active' => true]);

        // Referral linking composer -> promoter
        Referral::create([
            'referrer_id' => $composer->id,
            'referred_user_id' => $promoter->id,
            'referred_name' => $promoter->name,
            'referred_email' => $promoter->email,
        ]);

        // Landpage
        ComposerLandpage::create([
            'user_id' => $promoter->id,
            'slug' => 'promoter-teste',
            'is_published' => true
        ]);

        // Access dashboard page
        $response = $this->actingAs($composer)->get('/escritorio-virtual/minhas-indicacoes');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('DashboardV2/MyReferrals/Index'));

        // Access data endpoint
        $dataResponse = $this->actingAs($composer)->getJson('/escritorio-virtual/minhas-indicacoes/data?granularity=mes');
        $dataResponse->assertStatus(200);
        $dataResponse->assertJsonPath('kpis.promoters_total', 1);
        $dataResponse->assertJsonStructure([
            'kpis' => [
                'promoters_total',
                'promoters_new',
                'total_visitas',
                'total_licenciamentos',
                'commissions_total',
            ],
            'chart_data',
            'series' => ['dia', 'semana', 'mes'],
            'promoters_list',
        ]);

        $promoters = $dataResponse->json('promoters_list');
        $this->assertCount(1, $promoters);
        $this->assertEquals($promoter->id, $promoters[0]['id']);
        $this->assertEquals('PromArt', $promoters[0]['promoter_name']);
        $this->assertArrayHasKey('percentual_cadastro', $promoters[0]);
        $this->assertArrayHasKey('fase_atual', $promoters[0]);
        $this->assertEquals('APPROVED', $promoters[0]['kyc']['status']);
        $this->assertEquals('Verificado', $promoters[0]['kyc']['label']);
    }

    public function test_promoter_filter_isolates_data()
    {
        $compositorRole = Role::create([
            'name' => 'Compositor',
            'slug' => 'compositor',
            'active' => true,
            'is_system' => true,
        ]);

        $promoterRole = Role::create([
            'name' => 'Promoter',
            'slug' => 'promoter',
            'active' => true,
            'is_system' => true,
        ]);

        $composer = User::factory()->create();
        $composer->roles()->attach($compositorRole->id, ['active' => true]);

        $promoter1 = User::factory()->create();
        $promoter1->roles()->attach($promoterRole->id, ['active' => true]);

        $promoter2 = User::factory()->create();
        $promoter2->roles()->attach($promoterRole->id, ['active' => true]);

        Referral::create(['referrer_id' => $composer->id, 'referred_user_id' => $promoter1->id]);
        Referral::create(['referrer_id' => $composer->id, 'referred_user_id' => $promoter2->id]);

        $response = $this->actingAs($composer)->getJson('/escritorio-virtual/minhas-indicacoes/data?promoter_id=' . $promoter1->id);
        $response->assertStatus(200);
        $response->assertJsonPath('kpis.promoters_total', 2);
        $response->assertJsonPath('selected_promoter.id', $promoter1->id);
    }
}
