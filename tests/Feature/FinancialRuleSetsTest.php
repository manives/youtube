<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Financial\FinancialRuleSet;
use App\Models\Financial\FinancialDistributionRule;
use App\Models\Financial\FinancialDistributionBase;
use App\Models\Financial\LedgerAccount;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Foundation\Testing\RefreshDatabase;

class FinancialRuleSetsTest extends TestCase
{
    use RefreshDatabase;
    private function getOrCreateAdminUser(): User
    {
        $user = User::factory()->create();

        $adminRole = DB::table('roles')->where('slug', 'super-admin')->first();
        if (!$adminRole) {
            $adminRoleId = DB::table('roles')->insertGetId([
                'name' => 'Super Admin',
                'slug' => 'super-admin',
                'active' => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $adminRoleId = $adminRole->id;
        }

        DB::table('user_role')->insert([
            'user_id' => $user->id,
            'role_id' => $adminRoleId,
            'active' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    public function test_can_view_rule_sets_index_listing()
    {
        $admin = $this->getOrCreateAdminUser();

        $response = $this->actingAs($admin)->get(route('admin.financial.rules.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => 
            $page->component('Admin/Financial/RuleSets/Index')
                ->has('ruleSets')
        );
    }

    public function test_can_view_edit_rule_set_page()
    {
        $admin = $this->getOrCreateAdminUser();

        $ruleSet = FinancialRuleSet::create([
            'name' => 'Test Set For Edit',
            'version' => 'v_test_' . Str::random(6),
            'is_active' => false,
        ]);

        $response = $this->actingAs($admin)->get(route('admin.financial.rules.edit', $ruleSet->id));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => 
            $page->component('Admin/Financial/RuleSets/Edit')
                ->has('initialRuleSet')
                ->where('initialRuleSet.id', $ruleSet->id)
        );
    }

    public function test_can_duplicate_rule_set_and_its_rules()
    {
        $admin = $this->getOrCreateAdminUser();

        // Cria base e conta se não existirem
        FinancialDistributionBase::firstOrCreate(
            ['base_code' => 'GROSS_SALE'],
            ['name' => 'Gross Sale', 'description' => 'Test Base']
        );
        LedgerAccount::firstOrCreate(
            ['code' => 'PLATFORM_REVENUE'],
            ['name' => 'Platform Revenue', 'type' => 'revenue', 'nature' => 'credit']
        );

        $sourceSet = FinancialRuleSet::create([
            'name' => 'Source Rule Set',
            'version' => 'v_src_' . Str::random(6),
            'description' => 'Source description',
            'is_active' => true,
        ]);

        FinancialDistributionRule::create([
            'rule_set_id' => $sourceSet->id,
            'rule_uuid' => (string) Str::uuid(),
            'rule_name' => 'Original Rule 1',
            'source_base' => 'GROSS_SALE',
            'destination_account' => 'PLATFORM_REVENUE',
            'percentage' => 10.5,
            'is_residual' => false,
            'priority' => 1,
            'is_active' => true,
        ]);

        FinancialDistributionRule::create([
            'rule_set_id' => $sourceSet->id,
            'rule_uuid' => (string) Str::uuid(),
            'rule_name' => 'Original Residual Rule',
            'source_base' => 'GROSS_SALE',
            'destination_account' => 'PLATFORM_REVENUE',
            'percentage' => 0,
            'is_residual' => true,
            'priority' => 2,
            'is_active' => true,
        ]);

        $dupName = 'Cloned Set Name';
        $dupVersion = 'v_clone_' . Str::random(6);

        $response = $this->actingAs($admin)->post(route('admin.financial.rules.duplicate', $sourceSet->id), [
            'name' => $dupName,
            'version' => $dupVersion,
        ]);

        $duplicatedSet = FinancialRuleSet::where('version', $dupVersion)->first();
        $this->assertNotNull($duplicatedSet);
        $this->assertEquals($dupName, $duplicatedSet->name);
        $this->assertFalse($duplicatedSet->is_active, 'Duplicated set should be inactive by default');

        // Verifica se as regras foram duplicadas
        $clonedRules = FinancialDistributionRule::where('rule_set_id', $duplicatedSet->id)->get();
        $this->assertCount(2, $clonedRules);
        $this->assertTrue($clonedRules->contains('rule_name', 'Original Rule 1'));
        $this->assertTrue($clonedRules->contains('is_residual', true));

        // Deve redirecionar para a tela de edição do conjunto duplicado
        $response->assertRedirect(route('admin.financial.rules.edit', $duplicatedSet->id));
    }

    public function test_cannot_delete_active_rule_set()
    {
        $admin = $this->getOrCreateAdminUser();

        $activeSet = FinancialRuleSet::create([
            'name' => 'Active Set Not Deletable',
            'version' => 'v_act_' . Str::random(6),
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->delete(route('admin.financial.rules.destroy', $activeSet->id));

        $this->assertDatabaseHas('financial_rule_sets', [
            'id' => $activeSet->id,
            'deleted_at' => null,
        ]);
    }

    public function test_can_delete_inactive_rule_set()
    {
        $admin = $this->getOrCreateAdminUser();

        $inactiveSet = FinancialRuleSet::create([
            'name' => 'Inactive Set Deletable',
            'version' => 'v_inact_' . Str::random(6),
            'is_active' => false,
        ]);

        $response = $this->actingAs($admin)->delete(route('admin.financial.rules.destroy', $inactiveSet->id));

        $this->assertSoftDeleted('financial_rule_sets', [
            'id' => $inactiveSet->id,
        ]);
    }

    public function test_can_duplicate_without_custom_name_and_version()
    {
        $admin = $this->getOrCreateAdminUser();

        $sourceSet = FinancialRuleSet::create([
            'name' => 'Auto Clone Source',
            'version' => 'v_aut_' . Str::random(4),
            'is_active' => false,
        ]);

        $response = $this->actingAs($admin)->post(route('admin.financial.rules.duplicate', $sourceSet->id), []);

        $cloned = FinancialRuleSet::where('name', $sourceSet->name . ' (Cópia)')->first();
        $this->assertNotNull($cloned);
        $this->assertStringContainsString('-copia', $cloned->version);
        $response->assertRedirect(route('admin.financial.rules.edit', $cloned->id));
    }

    public function test_can_create_new_rule_set_and_redirect_to_edit()
    {
        $admin = $this->getOrCreateAdminUser();

        $version = 'v_new_' . Str::random(6);
        $response = $this->actingAs($admin)->post(route('admin.financial.rules.store'), [
            'name' => 'New Brand Set',
            'version' => $version,
            'description' => 'Brand new set',
            'is_active' => false,
        ]);

        $newSet = FinancialRuleSet::where('version', $version)->first();
        $this->assertNotNull($newSet);
        $response->assertRedirect(route('admin.financial.rules.edit', $newSet->id));
    }

    public function test_can_save_rules_tree_for_rule_set()
    {
        $admin = $this->getOrCreateAdminUser();

        FinancialDistributionBase::firstOrCreate(
            ['base_code' => 'GROSS_SALE'],
            ['name' => 'Gross Sale', 'description' => 'Test Base']
        );
        LedgerAccount::firstOrCreate(
            ['code' => 'PLATFORM_REVENUE'],
            ['name' => 'Platform Revenue', 'type' => 'revenue', 'nature' => 'credit']
        );

        $ruleSet = FinancialRuleSet::create([
            'name' => 'Rule Tree Test Set',
            'version' => 'v_tree_' . Str::random(6),
            'is_active' => false,
        ]);

        $response = $this->actingAs($admin)->put(route('admin.financial.rules.save_rules', $ruleSet->id), [
            'rules' => [
                [
                    'rule_name' => 'Taxa de Teste',
                    'source_base' => 'GROSS_SALE',
                    'destination_account' => 'PLATFORM_REVENUE',
                    'percentage' => 15.00,
                    'is_residual' => false,
                    'priority' => 1,
                ]
            ]
        ]);

        $this->assertDatabaseHas('financial_distribution_rules', [
            'rule_set_id' => $ruleSet->id,
            'rule_name' => 'Taxa de Teste',
            'percentage' => 15.00,
        ]);
    }
}
