<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminCouponManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (!\Illuminate\Support\Facades\Schema::hasTable('pagamentos')) {
            \Illuminate\Support\Facades\Schema::create('pagamentos', function ($table) {
                $table->id();
                $table->timestamps();
            });
        }

        if (\Illuminate\Support\Facades\Schema::hasTable('coupons') && !\Illuminate\Support\Facades\Schema::hasColumn('coupons', 'deleted_at')) {
            \Illuminate\Support\Facades\Schema::table('coupons', function ($table) {
                $table->softDeletes();
            });
        }
    }

    private function createAdminUser(): User
    {
        $role = Role::firstOrCreate(['slug' => 'admin'], ['name' => 'Administrador']);
        $user = User::factory()->create();
        $user->roles()->syncWithoutDetaching([$role->id]);
        return $user;
    }

    public function test_unauthenticated_user_cannot_access_coupon_admin()
    {
        $response = $this->get(route('admin.cupons.index'));
        $response->assertRedirect(route('login'));
    }

    public function test_non_admin_user_cannot_access_coupon_admin()
    {
        $user = User::factory()->create();
        $response = $this->actingAs($user)->get(route('admin.cupons.index'));
        $response->assertStatus(403);
    }

    public function test_admin_can_access_coupon_admin_index()
    {
        $admin = $this->createAdminUser();

        Coupon::create([
            'codigo' => 'CTTEST01-1',
            'percentual_desconto' => 20,
            'valor_desconto' => 0,
            'ativo' => true,
        ]);

        $response = $this->actingAs($admin)->get(route('admin.cupons.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Coupons/Index')
            ->has('coupons.data', 1)
            ->has('kpis')
            ->where('kpis.total', 1)
            ->where('kpis.ativos', 1)
        );
    }

    public function test_admin_can_filter_and_search_coupons()
    {
        $admin = $this->createAdminUser();

        Coupon::create([
            'codigo' => 'CTSEARCH-A',
            'percentual_desconto' => 10,
            'valor_desconto' => 0,
            'ativo' => true,
        ]);

        Coupon::create([
            'codigo' => 'CTOTHER1-B',
            'percentual_desconto' => 50,
            'valor_desconto' => 0,
            'ativo' => false,
        ]);

        // Search by code
        $response = $this->actingAs($admin)->get(route('admin.cupons.index', ['search' => 'CTSEARCH']));
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->has('coupons.data', 1)
            ->where('coupons.data.0.codigo', 'CTSEARCH-A')
        );

        // Filter by status=inactive
        $responseInactive = $this->actingAs($admin)->get(route('admin.cupons.index', ['status' => 'inactive']));
        $responseInactive->assertStatus(200);
        $responseInactive->assertInertia(fn (Assert $page) => $page
            ->has('coupons.data', 1)
            ->where('coupons.data.0.codigo', 'CTOTHER1-B')
        );
    }

    public function test_admin_can_generate_batch_coupons()
    {
        $admin = $this->createAdminUser();

        $response = $this->actingAs($admin)->post(route('admin.cupons.generate-batch'), [
            'quantidade' => 5,
            'tipo' => 'percentual',
            'percentual' => 15,
            'data_validade' => now()->addDays(30)->toDateString(),
        ]);

        $response->assertRedirect(route('admin.cupons.index'));
        $response->assertSessionHas('success');

        $this->assertEquals(5, Coupon::where('percentual_desconto', 15)->count());
        $sample = Coupon::where('percentual_desconto', 15)->first();
        $this->assertTrue($sample->ativo);
        $this->assertStringStartsWith('CT', $sample->codigo);
    }

    public function test_admin_can_inactivate_and_activate_single_coupon()
    {
        $admin = $this->createAdminUser();

        $coupon = Coupon::create([
            'codigo' => 'CTTEST02-2',
            'percentual_desconto' => 10,
            'valor_desconto' => 0,
            'ativo' => true,
        ]);

        // Inativar
        $this->actingAs($admin)->post(route('admin.cupons.toggle', $coupon->id));
        $this->assertFalse($coupon->fresh()->ativo);

        // Reativar
        $this->actingAs($admin)->post(route('admin.cupons.toggle', $coupon->id));
        $this->assertTrue($coupon->fresh()->ativo);
    }

    public function test_admin_can_batch_inactivate_and_activate_coupons()
    {
        $admin = $this->createAdminUser();

        $c1 = Coupon::create(['codigo' => 'CTBAT01-1', 'valor_desconto' => 10, 'ativo' => true]);
        $c2 = Coupon::create(['codigo' => 'CTBAT02-2', 'valor_desconto' => 10, 'ativo' => true]);

        // Inativar lote
        $response = $this->actingAs($admin)->post(route('admin.cupons.batch-inactivate'), [
            'ids' => [$c1->id, $c2->id],
        ]);
        $response->assertSessionHas('success');
        $this->assertFalse($c1->fresh()->ativo);
        $this->assertFalse($c2->fresh()->ativo);

        // Ativar lote
        $responseActivate = $this->actingAs($admin)->post(route('admin.cupons.batch-activate'), [
            'ids' => [$c1->id, $c2->id],
        ]);
        $responseActivate->assertSessionHas('success');
        $this->assertTrue($c1->fresh()->ativo);
        $this->assertTrue($c2->fresh()->ativo);
    }

    public function test_admin_cannot_toggle_used_coupon()
    {
        $admin = $this->createAdminUser();

        $coupon = Coupon::create([
            'codigo' => 'CTUSED01-1',
            'percentual_desconto' => 10,
            'valor_desconto' => 0,
            'ativo' => false,
            'utilizado_em' => now(),
        ]);

        $response = $this->actingAs($admin)->post(route('admin.cupons.toggle', $coupon->id));
        $response->assertSessionHas('error');
        $this->assertFalse($coupon->fresh()->ativo);
    }

    public function test_admin_can_delete_unused_coupon_and_cannot_delete_used_coupon()
    {
        $admin = $this->createAdminUser();

        $unused = Coupon::create([
            'codigo' => 'CTDEL001-1',
            'percentual_desconto' => 10,
            'ativo' => true,
        ]);

        $used = Coupon::create([
            'codigo' => 'CTDEL002-2',
            'percentual_desconto' => 10,
            'ativo' => false,
            'utilizado_em' => now(),
        ]);

        // Excluir não utilizado: sucesso
        $res1 = $this->actingAs($admin)->delete(route('admin.cupons.destroy', $unused->id));
        $res1->assertSessionHas('success');
        $this->assertNull(Coupon::find($unused->id));

        // Tentar excluir utilizado: erro
        $res2 = $this->actingAs($admin)->delete(route('admin.cupons.destroy', $used->id));
        $res2->assertSessionHas('error');
        $this->assertNotNull(Coupon::find($used->id));
    }
}
