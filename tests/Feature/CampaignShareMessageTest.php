<?php

namespace Tests\Feature;

use App\Models\PromotionCampaign;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CampaignShareMessageTest extends TestCase
{
    use RefreshDatabase;

    protected User $owner;
    protected User $otherUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->owner = User::factory()->create([
            'name'  => 'Compositor Mensagem',
            'email' => 'owner_msg@test.com',
        ]);

        $this->otherUser = User::factory()->create([
            'name'  => 'Outro Usuario',
            'email' => 'other_msg@test.com',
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
            'owner_type'    => 'COMPOSER',
            'owner_id'      => $user->id,
            'title'         => 'Campanha Msg ' . $code,
            'target_type'   => 'PROFILE',
            'campaign_type' => 'genres',
            'target_id'     => 'compositor-msg',
            'destination'   => 'Instagram',
            'campaign_code' => $code,
            'public_url'    => 'https://compositor.top/p/compositor-msg/' . $code,
            'status'        => 'active',
        ], $overrides));
    }

    public function test_owner_can_persist_custom_share_message_without_urls(): void
    {
        $campaign = $this->createCampaign($this->owner);

        $message = "Escute agora minha seleção exclusiva. Com certeza vai estourar!\nFicou ótimo. Show de bola! Confira já:";

        $response = $this->actingAs($this->owner)
            ->postJson("/escritorio-virtual/campanhas/{$campaign->id}/share-message", [
                'share_message' => $message,
            ]);

        $response->assertOk()
            ->assertJson([
                'success'       => true,
                'share_message' => $message,
            ]);

        $this->assertDatabaseHas('promotion_campaigns', [
            'id'            => $campaign->id,
            'share_message' => $message,
        ]);
    }

    public function test_blocks_all_url_and_domain_patterns_with_validation_error(): void
    {
        $campaign = $this->createCampaign($this->owner);

        $forbiddenMessages = [
            'Veja em https://meusite.com/abc',
            'Confira http://exemplo.com.br agora',
            'Siga em www.instagram.com/meuusuario',
            'Acesse compositor.top para ouvir',
            'Escute no instagram.com/artista',
            'Clique em bit.ly/xyz123',
            'Chama no wa.me/5571999999999',
            'Entre em meusite . com hoje',
            'Teste local localhost:8000/p/teste',
            'Servidor 192.168.0.1 liberado',
            'Email mailto:contato@teste.com',
            'Canal t.me/meucanal',
            'Assista youtu.be/abc123',
            'Link linktr.ee/cantor',
            'Veja exemplo.qualquer/caminho',
        ];

        foreach ($forbiddenMessages as $badMsg) {
            $response = $this->actingAs($this->owner)
                ->postJson("/escritorio-virtual/campanhas/{$campaign->id}/share-message", [
                    'share_message' => $badMsg,
                ]);

            $response->assertStatus(422)
                ->assertJsonPath('success', false)
                ->assertJsonPath('errors.share_message.0', PromotionCampaign::URL_FORBIDDEN_MESSAGE);
        }

        $this->assertNull($campaign->fresh()->share_message);
    }

    public function test_normal_portuguese_text_and_handles_do_not_trigger_false_positives(): void
    {
        $validMessages = [
            'Escute agora. Com certeza vai gostar!',
            'Ficou incrível. Top demais, show de bola!',
            'Siga @nethonecarvalho e ouça as músicas novas!',
            'Lançamento especial: 1.500 visualizações em 24h! Confira no link abaixo:',
            'Aboio, Gospel e Pagode Baiano na minha Vitrine Oficial:',
        ];

        foreach ($validMessages as $msg) {
            $this->assertFalse(
                PromotionCampaign::containsUrl($msg),
                "Falso positivo detectado para a mensagem válida: {$msg}"
            );
        }
    }

    public function test_other_user_cannot_update_campaign_share_message(): void
    {
        $campaign = $this->createCampaign($this->owner);

        $response = $this->actingAs($this->otherUser)
            ->postJson("/escritorio-virtual/campanhas/{$campaign->id}/share-message", [
                'share_message' => 'Tentativa indevida',
            ]);

        $response->assertNotFound();
        $this->assertNull($campaign->fresh()->share_message);
    }

    public function test_clearing_share_message_resets_to_null(): void
    {
        $campaign = $this->createCampaign($this->owner, [
            'share_message' => 'Mensagem antiga',
        ]);

        $response = $this->actingAs($this->owner)
            ->postJson("/escritorio-virtual/campanhas/{$campaign->id}/share-message", [
                'share_message' => '   ',
            ]);

        $response->assertOk()
            ->assertJson([
                'success'       => true,
                'share_message' => null,
            ]);

        $this->assertNull($campaign->fresh()->share_message);
    }

    public function test_duplicating_campaign_preserves_custom_share_message(): void
    {
        $campaign = $this->createCampaign($this->owner, [
            'share_message' => 'Minha mensagem personalizada para redes sociais!',
        ]);

        $response = $this->actingAs($this->owner)
            ->post("/escritorio-virtual/campanhas/{$campaign->id}/duplicate");

        $response->assertRedirect();

        $copy = PromotionCampaign::where('owner_id', $this->owner->id)
            ->where('id', '!=', $campaign->id)
            ->first();

        $this->assertNotNull($copy);
        $this->assertSame('Minha mensagem personalizada para redes sociais!', $copy->share_message);
    }
}
