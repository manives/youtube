<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use App\Models\Role;
use App\Models\Payment;
use App\Models\MusicTrack;
use App\Models\ComposerLandpage;
use App\Services\ContractService;

class ContractServicePromoterTest extends TestCase
{
    use RefreshDatabase;

    public function test_no_promoter_commission_when_payment_has_no_promoter_link(): void
    {
        $uploader = User::factory()->create();
        $landpage = ComposerLandpage::create([
            'user_id' => $uploader->id,
            'slug' => 'uploader-landpage',
            'is_published' => true,
        ]);

        $track = MusicTrack::create([
            'title' => 'Musica Teste Sem Promoter',
            'uploaded_by' => $uploader->id,
            'is_active' => true,
        ]);

        $payment = Payment::create([
            'user_id' => $uploader->id,
            'reference_id' => 'REF-' . \Illuminate\Support\Str::uuid(),
            'payment_type' => 'PIX',
            'amount' => 100.00,
            'status' => 'paid',
            'landpage_id' => null,
            'landpage_slug' => null,
        ]);

        $service = app(ContractService::class);
        $resolved = $service->resolvePromoterUserId($payment, [['id' => $track->id]]);

        // Não deve comissionar o uploader como promoter
        $this->assertNull($resolved);
    }

    public function test_no_promoter_commission_when_promoter_role_is_inactive(): void
    {
        $user = User::factory()->create();
        $promoterRole = Role::firstOrCreate(['slug' => 'promoter'], ['name' => 'Promoter', 'active' => 1]);

        // Atribui papel com active = 0 (desabilitado)
        $user->roles()->attach($promoterRole->id, ['active' => 0]);

        $landpage = ComposerLandpage::create([
            'user_id' => $user->id,
            'slug' => 'user-inactive-promoter',
            'is_published' => true,
        ]);

        $payment = Payment::create([
            'user_id' => $user->id,
            'reference_id' => 'REF-' . \Illuminate\Support\Str::uuid(),
            'payment_type' => 'PIX',
            'amount' => 100.00,
            'status' => 'paid',
            'landpage_id' => $landpage->id,
            'landpage_slug' => $landpage->slug,
        ]);

        $service = app(ContractService::class);
        $resolved = $service->resolvePromoterUserId($payment);

        // Como o perfil de promoter está inativo, não comissiona
        $this->assertNull($resolved);
    }

    public function test_promoter_commission_applied_when_promoter_role_is_active(): void
    {
        $user = User::factory()->create();
        $promoterRole = Role::firstOrCreate(['slug' => 'promoter'], ['name' => 'Promoter', 'active' => 1]);

        // Atribui papel com active = 1 (habilitado)
        $user->roles()->attach($promoterRole->id, ['active' => 1]);

        $landpage = ComposerLandpage::create([
            'user_id' => $user->id,
            'slug' => 'valid-promoter-landpage',
            'is_published' => true,
        ]);

        $payment = Payment::create([
            'user_id' => $user->id,
            'reference_id' => 'REF-' . \Illuminate\Support\Str::uuid(),
            'payment_type' => 'PIX',
            'amount' => 100.00,
            'status' => 'paid',
            'landpage_id' => $landpage->id,
            'landpage_slug' => $landpage->slug,
        ]);

        $service = app(ContractService::class);
        $resolved = $service->resolvePromoterUserId($payment);

        $this->assertEquals($user->id, $resolved);
    }
}
