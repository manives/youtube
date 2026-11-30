<?php

namespace Tests\Feature;

use App\Models\PublicationCampaign;
use App\Models\SocialConnection;
use App\Models\User;
use App\Services\SocialPlatformService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SocialPlatformValidationTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Testa se o SocialPlatformService lista todas as plataformas suportadas pela Zernio.
     */
    public function test_service_lists_all_zernio_supported_platforms(): void
    {
        $platforms = SocialPlatformService::getSupportedPlatforms();

        $this->assertArrayHasKey('instagram', $platforms);
        $this->assertArrayHasKey('tiktok', $platforms);
        $this->assertArrayHasKey('youtube', $platforms);
        $this->assertArrayHasKey('twitter', $platforms);
        $this->assertArrayHasKey('facebook', $platforms);
        $this->assertArrayHasKey('threads', $platforms);
        $this->assertArrayHasKey('linkedin', $platforms);
        $this->assertArrayHasKey('pinterest', $platforms);
        $this->assertArrayHasKey('bluesky', $platforms);
        $this->assertArrayHasKey('reddit', $platforms);
        $this->assertArrayHasKey('snapchat', $platforms);
        $this->assertArrayHasKey('googlebusiness', $platforms);
        $this->assertArrayHasKey('telegram', $platforms);
        $this->assertArrayHasKey('discord', $platforms);

        $this->assertCount(14, $platforms);
    }

    /**
     * Testa as regras de validação e limpeza de URLs de perfis.
     */
    public function test_handle_validation_and_url_extraction(): void
    {
        // 1. Instagram válido a partir de URL
        $resInsta = SocialPlatformService::validateHandle('instagram', 'https://www.instagram.com/nethonecarvalho/');
        $this->assertTrue($resInsta['valid']);
        $this->assertEquals('@nethonecarvalho', $resInsta['handle']);
        $this->assertEquals('https://www.instagram.com/nethonecarvalho', $resInsta['url']);

        // 2. Instagram inválido (ponto consecutivo)
        $resInstaInvalid = SocialPlatformService::validateHandle('instagram', '@usuario..invalido');
        $this->assertFalse($resInstaInvalid['valid']);
        $this->assertNotNull($resInstaInvalid['error']);

        // 3. X (Twitter) válido
        $resTwitter = SocialPlatformService::validateHandle('twitter', '@nethone');
        $this->assertTrue($resTwitter['valid']);
        $this->assertEquals('@nethone', $resTwitter['handle']);

        // 4. X (Twitter) inválido (mais de 15 caracteres)
        $resTwitterInvalid = SocialPlatformService::validateHandle('twitter', '@um_nome_de_usuario_muito_longo_demais');
        $this->assertFalse($resTwitterInvalid['valid']);

        // 5. TikTok válido
        $resTikTok = SocialPlatformService::validateHandle('tiktok', 'https://tiktok.com/@hitmaker_oficial');
        $this->assertTrue($resTikTok['valid']);
        $this->assertEquals('@hitmaker_oficial', $resTikTok['handle']);

        // 6. YouTube válido
        $resYt = SocialPlatformService::validateHandle('youtube', '@canalhitmaker');
        $this->assertTrue($resYt['valid']);
        $this->assertEquals('@canalhitmaker', $resYt['handle']);
    }

    /**
     * Testa os endpoints de API de validação e listagem de plataformas.
     */
    public function test_api_endpoints_for_social_platforms(): void
    {
        $user = User::factory()->create();

        // 1. Listar plataformas suportadas
        $responseList = $this->actingAs($user)->getJson('/api/social/supported-platforms');
        $responseList->assertOk();
        $responseList->assertJsonStructure(['success', 'platforms']);
        $this->assertGreaterThanOrEqual(12, count($responseList->json('platforms')));

        // 2. Validar handle válido via API
        $responseVal = $this->actingAs($user)->postJson('/api/social/validate-handle', [
            'platform' => 'instagram',
            'handle'   => 'https://instagram.com/compositortop',
        ]);
        $responseVal->assertOk();
        $responseVal->assertJson([
            'valid'  => true,
            'handle' => '@compositortop',
        ]);

        // 3. Validar handle inválido via API
        $responseValInv = $this->actingAs($user)->postJson('/api/social/validate-handle', [
            'platform' => 'twitter',
            'handle'   => 'usuario.com.pontos.invalidos',
        ]);
        $responseValInv->assertOk();
        $responseValInv->assertJson([
            'valid' => false,
        ]);
    }

    /**
     * Testa o salvamento de redes sociais no perfil do usuário via endpoint do dashboard.
     */
    public function test_user_can_save_multiple_social_networks(): void
    {
        $user = User::factory()->create([
            'cpf'             => '52998224725',
            'data_nascimento' => '1990-01-01',
            'nacionalidade'   => 'Brasileira',
            'cep'             => '40000000',
            'logradouro'      => 'Rua das Flores',
            'numero'          => '100',
            'bairro'          => 'Centro',
            'cidade'          => 'Salvador',
            'estado'          => 'BA',
            'whatsapp'        => '71988885555',
            'phone'           => '71988885555',
        ]);

        $updatePayload = [
            'name'           => $user->name,
            'nome_artistico' => 'MC Compositor',
            'cpf'            => '529.982.247-25',
            'data_nascimento'=> '1990-01-01',
            'nacionalidade'  => 'Brasileira',
            'cep'            => '40000-000',
            'logradouro'     => 'Rua das Flores',
            'numero'         => '100',
            'bairro'         => 'Centro',
            'cidade'         => 'Salvador',
            'estado'         => 'BA',
            'whatsapp'       => '71988885555',
            'redes_sociais'  => [
                'instagram' => 'https://instagram.com/compositor_insta',
                'tiktok'    => '@compositor_tt',
                'twitter'   => '@compositor_x',
                'youtube'   => '@compositor_yt',
                'threads'   => '@compositor_threads',
            ],
        ];

        $response = $this->actingAs($user)->postJson('/escritorio-virtual/profile/update', $updatePayload);
        $response->assertOk();
        $response->assertJson(['success' => true]);

        $user->refresh();

        // Verifica os accessors do modelo User
        $this->assertIsArray($user->redes_sociais_array);
        $this->assertEquals('@compositor_insta', $user->getSocialHandle('instagram'));
        $this->assertEquals('@compositor_insta', $user->instagram);
        $this->assertEquals('@compositor_tt', $user->getSocialHandle('tiktok'));
        $this->assertEquals('@compositor_x', $user->getSocialHandle('twitter'));
        $this->assertEquals('@compositor_yt', $user->getSocialHandle('youtube'));
        $this->assertEquals('@compositor_threads', $user->getSocialHandle('threads'));

        // Formatação textual para contratos
        $this->assertStringContainsString('Instagram: @compositor_insta', $user->redes_sociais_formatted);
        $this->assertStringContainsString('TikTok: @compositor_tt', $user->redes_sociais_formatted);
    }

    /**
     * Testa rejeição com 422 quando usuário envia rede social com formato inválido.
     */
    public function test_profile_update_fails_with_invalid_social_network_handle(): void
    {
        $user = User::factory()->create([
            'cpf'             => '45698712328',
            'data_nascimento' => '1990-01-01',
            'nacionalidade'   => 'Brasileira',
            'cep'             => '40000000',
            'logradouro'      => 'Rua das Flores',
            'numero'          => '100',
            'bairro'          => 'Centro',
            'cidade'          => 'Salvador',
            'estado'          => 'BA',
            'whatsapp'        => '71988885555',
        ]);

        $updatePayload = [
            'name'           => $user->name,
            'nome_artistico' => 'MC Compositor',
            'cpf'            => '456.987.123-28',
            'data_nascimento'=> '1990-01-01',
            'nacionalidade'  => 'Brasileira',
            'cep'            => '40000-000',
            'logradouro'     => 'Rua das Flores',
            'numero'         => '100',
            'bairro'         => 'Centro',
            'cidade'         => 'Salvador',
            'estado'         => 'BA',
            'whatsapp'       => '71988885555',
            'redes_sociais'  => [
                'twitter' => '@usuario_invalido_com_mais_de_quinze_caracteres',
            ],
        ];

        $response = $this->actingAs($user)->postJson('/escritorio-virtual/profile/update', $updatePayload);
        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['redes_sociais.twitter']);
    }
}
