<?php

namespace Tests\Feature;

use App\Models\PromotionCampaign;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CampaignBulkDeleteTest extends TestCase
{
    use RefreshDatabase;

    protected User $owner;
    protected User $otherUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->owner = User::factory()->create([
            'name'  => 'Compositor Dono',
            'email' => 'owner_camp@test.com',
        ]);

        $this->otherUser = User::factory()->create([
            'name'  => 'Outro Compositor',
            'email' => 'other_camp@test.com',
        ]);

        $role = DB::table('roles')->where('slug', 'compositor')->first();
        if (!$role) {
            $roleId = DB::table('roles')->insertGetId([
                'name'       => 'Compositor',
                'slug'       => 'compositor',
                'active'     => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $roleId = $role->id;
        }

        foreach ([$this->owner, $this->otherUser] as $user) {
            DB::table('user_role')->insert([
                'user_id'    => $user->id,
                'role_id'    => $roleId,
                'active'     => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    protected function createCampaign(User $user, array $overrides = []): PromotionCampaign
    {
        $code = $overrides['campaign_code'] ?? PromotionCampaign::generateUniqueCode(6);

        return PromotionCampaign::create(array_merge([
            'owner_type'     => 'COMPOSER',
            'owner_id'       => $user->id,
            'title'          => 'Campanha Teste ' . $code,
            'target_type'    => 'PROFILE',
            'campaign_type'  => 'vitrine',
            'target_id'      => 'compositor-slug',
            'destination'    => 'Instagram',
            'campaign_code'  => $code,
            'public_url'     => 'https://compositor.top/p/compositor-slug/' . $code,
            'status'         => 'active',
            'views_count'    => 0,
            'plays_count'    => 0,
            'leads_count'    => 0,
            'licenses_count' => 0,
        ], $overrides));
    }

    public function test_single_delete_moves_campaign_with_views_and_plays_to_trash(): void
    {
        $campaign = $this->createCampaign($this->owner, [
            'title'       => 'Campanha Com Acessos',
            'views_count' => 12,
            'plays_count' => 30,
            'leads_count' => 2,
        ]);

        $response = $this->actingAs($this->owner)
            ->from('/escritorio-virtual/campanhas')
            ->delete("/escritorio-virtual/campanhas/{$campaign->id}");

        $response->assertRedirect('/escritorio-virtual/campanhas');
        $response->assertSessionHas('success');

        $this->assertSoftDeleted('promotion_campaigns', ['id' => $campaign->id]);

        $trashed = PromotionCampaign::withTrashed()->find($campaign->id);
        $this->assertSame('paused', $trashed->status);
    }

    public function test_bulk_delete_moves_selected_campaigns_to_trash_and_keeps_unselected(): void
    {
        $c1 = $this->createCampaign($this->owner, ['title' => 'Campanha 1', 'views_count' => 5]);
        $c2 = $this->createCampaign($this->owner, ['title' => 'Campanha 2', 'plays_count' => 15]);
        $c3 = $this->createCampaign($this->owner, ['title' => 'Campanha 3 (Manter)']);

        $response = $this->actingAs($this->owner)
            ->from('/escritorio-virtual/campanhas')
            ->post('/escritorio-virtual/campanhas/bulk-delete', [
                'ids' => [$c1->id, $c2->id],
            ]);

        $response->assertRedirect('/escritorio-virtual/campanhas');
        $response->assertSessionHas('success');

        $this->assertSoftDeleted('promotion_campaigns', ['id' => $c1->id]);
        $this->assertSoftDeleted('promotion_campaigns', ['id' => $c2->id]);
        $this->assertDatabaseHas('promotion_campaigns', [
            'id'         => $c3->id,
            'deleted_at' => null,
            'status'     => 'active',
        ]);

        $this->assertSame('paused', PromotionCampaign::withTrashed()->find($c1->id)->status);
        $this->assertSame('paused', PromotionCampaign::withTrashed()->find($c2->id)->status);
    }

    public function test_user_cannot_bulk_delete_another_users_campaigns(): void
    {
        $ownCampaign = $this->createCampaign($this->owner, ['title' => 'Minha Campanha']);
        $foreignCampaign = $this->createCampaign($this->otherUser, ['title' => 'Campanha de Terceiro']);

        $response = $this->actingAs($this->owner)
            ->from('/escritorio-virtual/campanhas')
            ->post('/escritorio-virtual/campanhas/bulk-delete', [
                'ids' => [$ownCampaign->id, $foreignCampaign->id],
            ]);

        $response->assertRedirect('/escritorio-virtual/campanhas');
        $this->assertSoftDeleted('promotion_campaigns', ['id' => $ownCampaign->id]);
        $this->assertDatabaseHas('promotion_campaigns', [
            'id'         => $foreignCampaign->id,
            'deleted_at' => null,
            'status'     => 'active',
        ]);
    }

    public function test_bulk_delete_requires_at_least_one_id(): void
    {
        $response = $this->actingAs($this->owner)
            ->from('/escritorio-virtual/campanhas')
            ->post('/escritorio-virtual/campanhas/bulk-delete', [
                'ids' => [],
            ]);

        $response->assertSessionHasErrors('ids');
    }

    public function test_permanent_bulk_delete_hard_deletes_only_owned_trashed_campaigns(): void
    {
        $trashed1 = $this->createCampaign($this->owner, ['title' => 'Lixeira 1']);
        $trashed2 = $this->createCampaign($this->owner, ['title' => 'Lixeira 2']);
        $activeOwn = $this->createCampaign($this->owner, ['title' => 'Ativa Propria']);
        $trashedForeign = $this->createCampaign($this->otherUser, ['title' => 'Lixeira Outro']);

        $trashed1->delete();
        $trashed2->delete();
        $trashedForeign->delete();

        $response = $this->actingAs($this->owner)
            ->post('/escritorio-virtual/campanhas/bulk-delete', [
                'ids'       => [$trashed1->id, $trashed2->id, $activeOwn->id, $trashedForeign->id],
                'permanent' => true,
            ]);

        $response->assertRedirect(route('escritorio-virtual.campanhas.index', ['status' => 'trashed']));
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('promotion_campaigns', ['id' => $trashed1->id]);
        $this->assertDatabaseMissing('promotion_campaigns', ['id' => $trashed2->id]);
        // Active campaign must NOT be force-deleted by permanent trash cleanup
        $this->assertDatabaseHas('promotion_campaigns', ['id' => $activeOwn->id, 'deleted_at' => null]);
        // Other user's trashed campaign must NOT be deleted
        $this->assertSoftDeleted('promotion_campaigns', ['id' => $trashedForeign->id]);
    }

    public function test_single_permanent_delete_from_trash_hard_deletes_campaign(): void
    {
        $trashed = $this->createCampaign($this->owner, ['title' => 'Para Apagar Definitivamente']);
        $trashed->delete();

        $response = $this->actingAs($this->owner)
            ->delete("/escritorio-virtual/campanhas/{$trashed->id}", [
                'permanent' => true,
            ]);

        $response->assertRedirect(route('escritorio-virtual.campanhas.index', ['status' => 'trashed']));
        $response->assertSessionHas('success');
        $this->assertDatabaseMissing('promotion_campaigns', ['id' => $trashed->id]);
    }

    public function test_bulk_restore_restores_selected_trashed_campaigns(): void
    {
        $c1 = $this->createCampaign($this->owner, ['title' => 'Restaurar 1', 'status' => 'paused']);
        $c2 = $this->createCampaign($this->owner, ['title' => 'Restaurar 2', 'status' => 'paused']);
        $c3 = $this->createCampaign($this->owner, ['title' => 'Manter na Lixeira', 'status' => 'paused']);

        $c1->delete();
        $c2->delete();
        $c3->delete();

        $response = $this->actingAs($this->owner)
            ->post('/escritorio-virtual/campanhas/bulk-restore', [
                'ids' => [$c1->id, $c2->id],
            ]);

        $response->assertRedirect(route('escritorio-virtual.campanhas.index', ['status' => 'trashed']));
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('promotion_campaigns', [
            'id'         => $c1->id,
            'deleted_at' => null,
            'status'     => 'active',
        ]);
        $this->assertDatabaseHas('promotion_campaigns', [
            'id'         => $c2->id,
            'deleted_at' => null,
            'status'     => 'active',
        ]);
        $this->assertSoftDeleted('promotion_campaigns', ['id' => $c3->id]);
    }
}
