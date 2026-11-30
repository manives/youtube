<?php

namespace Tests\Feature;

use App\Models\ConsentVersion;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EditoraContractPreviewTest extends TestCase
{
    use RefreshDatabase;

    protected User $editoraUser;

    protected function setUp(): void
    {
        parent::setUp();

        $role = Role::firstOrCreate(
            ['slug' => 'editora'],
            ['name' => 'Editora', 'description' => 'Perfil Editora', 'active' => true]
        );

        $this->editoraUser = User::factory()->create([
            'email' => 'editora.teste@compositortop.com',
            'name' => 'Editora Som & Letra',
            'editora_logo_path' => null,
            'editora_watermark_path' => null,
        ]);

        $this->editoraUser->roles()->attach($role->id);
    }

    public function test_preview_returns_white_background_without_platform_wave_decorations()
    {
        $this->actingAs($this->editoraUser);

        $response = $this->postJson(route('editora.contracts.preview'), [
            'content_html' => '<p>Cláusula 1: Cessão de direitos autorais para a editora.</p>',
            'title' => 'Contrato Exclusivo de Teste',
        ]);

        $response->assertStatus(200);
        $response->assertJson(['success' => true]);

        $html = $response->json('html');

        // Background deve ser estritamente branco sem textura de papel moeda
        $this->assertStringContainsString('background-color: #ffffff !important', $html);
        $this->assertStringContainsString('background-image: none !important', $html);
        $this->assertStringNotContainsString('textura-papel.png', $html);

        // Não deve conter background no topo nem no rodapé (sem as ondas padrão da plataforma)
        $this->assertStringNotContainsString('cabecalho.svg', $html);
        $this->assertStringNotContainsString('rodape.svg', $html);
        $this->assertStringNotContainsString('timbragem.svg', $html);

        // Deve conter o conteúdo contratual
        $this->assertStringContainsString('Cláusula 1: Cessão de direitos autorais', $html);
    }

    public function test_preview_renders_custom_logo_data_url_dynamically()
    {
        $this->actingAs($this->editoraUser);

        $dummyLogoData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

        $response = $this->postJson(route('editora.contracts.preview'), [
            'content_html' => '<p>Contrato com logo personalizada.</p>',
            'custom_logo_data' => $dummyLogoData,
        ]);

        $response->assertStatus(200);
        $html = $response->json('html');

        // A logo da editora deve ser injetada diretamente
        $this->assertStringContainsString($dummyLogoData, $html);
        $this->assertStringNotContainsString('cabecalho.svg', $html);
    }

    public function test_preview_renders_custom_watermark_data_url_dynamically()
    {
        $this->actingAs($this->editoraUser);

        $dummyWatermarkData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

        $response = $this->postJson(route('editora.contracts.preview'), [
            'content_html' => '<p>Contrato com marca d\'água personalizada.</p>',
            'custom_watermark_data' => $dummyWatermarkData,
        ]);

        $response->assertStatus(200);
        $html = $response->json('html');

        // A marca d'água deve ser injetada e a padrão não deve existir
        $this->assertStringContainsString($dummyWatermarkData, $html);
        $this->assertStringNotContainsString('timbragem.svg', $html);
    }

    public function test_preview_handles_removal_of_logo_and_watermark()
    {
        $this->actingAs($this->editoraUser);

        $response = $this->postJson(route('editora.contracts.preview'), [
            'content_html' => '<p>Contrato sem logo e sem marca d\'água.</p>',
            'remove_custom_logo' => true,
            'remove_custom_watermark' => true,
        ]);

        $response->assertStatus(200);
        $html = $response->json('html');

        $this->assertStringNotContainsString('cabecalho.svg', $html);
        $this->assertStringNotContainsString('rodape.svg', $html);
        $this->assertStringNotContainsString('timbragem.svg', $html);
        $this->assertStringNotContainsString('<div class="watermark-overlay">', $html);
    }

    public function test_preview_handles_empty_content_gracefully_with_clean_placeholder()
    {
        $this->actingAs($this->editoraUser);

        $response = $this->postJson(route('editora.contracts.preview'), [
            'content_html' => '',
            'title' => 'Novo Contrato em Branco',
        ]);

        $response->assertStatus(200);
        $html = $response->json('html');

        $this->assertStringContainsString('Nenhum Conteúdo Contratual Inserido', $html);
        $this->assertStringNotContainsString('textura-papel.png', $html);
    }

    public function test_preview_renders_watermark_with_diagonal_orientation_and_custom_opacity()
    {
        $this->actingAs($this->editoraUser);

        $dummyWatermarkData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

        $response = $this->postJson(route('editora.contracts.preview'), [
            'content_html' => '<p>Contrato com marca d\'água diagonal a 15%.</p>',
            'custom_watermark_data' => $dummyWatermarkData,
            'custom_watermark_orientation' => 'diagonal',
            'custom_watermark_opacity' => 15,
        ]);

        $response->assertStatus(200);
        $html = $response->json('html');

        $this->assertStringContainsString('is-diagonal', $html);
        $this->assertStringContainsString('opacity: 0.15;', $html);
        $this->assertStringContainsString($dummyWatermarkData, $html);
    }

    public function test_preview_renders_watermark_with_horizontal_orientation_and_custom_opacity()
    {
        $this->actingAs($this->editoraUser);

        $dummyWatermarkData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

        $response = $this->postJson(route('editora.contracts.preview'), [
            'content_html' => '<p>Contrato com marca d\'água horizontal a 20%.</p>',
            'custom_watermark_data' => $dummyWatermarkData,
            'custom_watermark_orientation' => 'horizontal',
            'custom_watermark_opacity' => 20,
        ]);

        $response->assertStatus(200);
        $html = $response->json('html');

        $this->assertStringContainsString('is-horizontal', $html);
        $this->assertStringContainsString('opacity: 0.2;', $html);
        $this->assertStringContainsString($dummyWatermarkData, $html);
    }

    public function test_preview_pdf_returns_valid_pdf_stream_with_white_background_view()
    {
        $this->actingAs($this->editoraUser);

        $version = ConsentVersion::create([
            'user_id' => $this->editoraUser->id,
            'owner_type' => 'editora',
            'type' => 'contrato',
            'title' => 'Contrato de Edição V1',
            'version' => '99.0',
            'content_html' => '<h1>Contrato de Edição</h1><p>Cláusula 1: Do Objeto.</p>',
            'is_v2_enabled' => true,
        ]);

        $response = $this->get(route('editora.contracts.preview-pdf', $version->id));

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'application/pdf');
    }

    public function test_editora_can_create_contract_with_same_title_as_platform_without_unique_constraint_violation()
    {
        $this->actingAs($this->editoraUser);

        // 1. Simular que a plataforma já possui este contrato em v1.0
        ConsentVersion::create([
            'owner_type' => 'plataforma',
            'user_id' => null,
            'type' => 'contrato',
            'title' => 'Contrato de Licenciamento Musical (Completo)',
            'version' => '1.0',
            'content_html' => '<p>Contrato da Plataforma</p>',
            'published_at' => now(),
            'is_global' => false,
            'is_v2_enabled' => true,
        ]);

        // 2. Editora cria contrato com exatamente o mesmo título e inicia em v1.0
        $response = $this->post(route('editora.contracts.store'), [
            'title' => 'Contrato de Licenciamento Musical (Completo)',
            'content_html' => '<div class="legal-contract-container"><p>Contrato da Editora</p></div>',
            'action' => 'publish',
            'is_v2_enabled' => true,
        ]);

        $response->assertSessionHasNoErrors();
        $response->assertRedirect(route('editora.contracts.index'));

        // 3. Validar que ambos coexistem sem erro de chave única
        $editoraDoc = ConsentVersion::where('owner_type', 'editora')
            ->where('user_id', $this->editoraUser->id)
            ->where('title', 'Contrato de Licenciamento Musical (Completo)')
            ->first();

        $this->assertNotNull($editoraDoc);
        $this->assertEquals('1.0', $editoraDoc->version);
        $this->assertEquals('editora', $editoraDoc->owner_type);
        $this->assertEquals($this->editoraUser->id, $editoraDoc->user_id);

        // 4. Se a editora publicar uma nova versão maior, incrementa para 2.0
        $responseMajor = $this->post(route('editora.contracts.store'), [
            'id' => $editoraDoc->id,
            'title' => 'Contrato de Licenciamento Musical (Completo)',
            'content_html' => '<div class="legal-contract-container"><p>Contrato da Editora V2</p></div>',
            'action' => 'publish',
            'is_v2_enabled' => true,
        ]);

        $responseMajor->assertSessionHasNoErrors();

        $editoraDocV2 = ConsentVersion::where('owner_type', 'editora')
            ->where('user_id', $this->editoraUser->id)
            ->where('title', 'Contrato de Licenciamento Musical (Completo)')
            ->orderByDesc('id')
            ->first();

        $this->assertNotNull($editoraDocV2);
        $this->assertEquals('2.0', $editoraDocV2->version);
    }

    public function test_editora_signature_displays_editora_razao_and_cnpj_in_signer_box_and_platform_in_infrastructure_box()
    {
        $this->editoraUser->update([
            'razao_social' => 'Sonora Music',
            'nome_fantasia' => 'sonora',
            'cnpj' => '85.805.320/0001-71',
            'email' => 'editora@sonoramusic.com.br',
            'logradouro' => 'Av. Paulista',
            'numero' => '1500',
            'bairro' => 'Bela Vista',
            'cidade' => 'São Paulo',
            'estado' => 'SP',
        ]);

        $this->actingAs($this->editoraUser);

        foreach (['{{assinatura_autorizante}}', '{{assinatura_plataforma}}', '{{assinatura_editora}}'] as $tag) {
            $response = $this->postJson(route('editora.contracts.preview'), [
                'content_html' => "<p>Cláusula final.</p><p>{$tag}</p>",
                'title' => 'Contrato com Assinatura da Editora',
            ]);

            $response->assertStatus(200);
            $html = $response->json('html');

            // Área verde: dados da Editora (Razão Social + CNPJ)
            $this->assertStringContainsString('Documento assinado eletronicamente por', $html);
            $this->assertStringContainsString('Sonora Music', $html);
            $this->assertStringContainsString('(EDITORA) (CNPJ: 85.805.320/0001-71)', $html);
            $this->assertStringNotContainsString('(AUTORIZANTE)', $html);

            // Área amarela: infraestrutura sempre operada pela Plataforma (Compositor.Top)
            $this->assertStringContainsString('Infraestrutura de assinatura operada por', $html);
            $this->assertStringContainsString('<strong>COMPOSITOR.TOP</strong>', $html);
            $this->assertStringContainsString('CNPJ: 52.279.912/0001-50', $html);
            $this->assertStringContainsString('E-mail: contato@compositor.top', $html);
            $this->assertStringNotContainsString('E-mail: editora@sonoramusic.com.br', $html);
        }
    }

    public function test_editora_statement_timbrado_signature_displays_editora_signer_and_platform_infrastructure()
    {
        $this->editoraUser->update([
            'razao_social' => 'Sonora Music',
            'cnpj' => '85.805.320/0001-71',
            'email' => 'editora@sonoramusic.com.br',
        ]);

        $composer = User::factory()->create([
            'name' => 'Compositor Vinculado',
            'cpf' => '111.222.333-44',
        ]);

        $publisher = \App\Models\Publisher::create([
            'user_id' => $composer->id,
            'publisher_user_id' => $this->editoraUser->id,
            'name' => 'sonora',
            'email' => 'editora@sonoramusic.com.br',
            'document' => '85.805.320/0001-71',
            'is_active' => true,
            'status' => 'accepted',
            'default_share' => 20.00,
        ]);

        $statement = \App\Models\PublisherStatement::create([
            'publisher_id' => $publisher->id,
            'user_id' => $composer->id,
            'period_start' => now()->subMonth(),
            'period_end' => now(),
            'total_tracks' => 1,
            'total_licenses' => 1,
            'total_addendums' => 0,
            'total_gross_amount' => 255.92,
            'sent_to_email' => 'editora@sonoramusic.com.br',
            'sent_at' => now(),
            'statement_payload' => ['statement_code' => 'PUB-TEST-001'],
        ]);

        $this->actingAs($this->editoraUser);
        $response = $this->get(route('editora.extratos.timbrado', $statement->id));
        $response->assertStatus(200);

        $html = $response->getContent();
        $this->assertStringContainsString('Sonora Music', $html);
        $this->assertStringContainsString('(EDITORA) (CNPJ: 85.805.320/0001-71)', $html);
        $this->assertStringContainsString('<strong>COMPOSITOR.TOP</strong>', $html);
        $this->assertStringContainsString('CNPJ: 52.279.912/0001-50', $html);
    }

    public function test_dynamic_preview_pdf_generates_valid_pdf_binary_with_branding_and_orientation()
    {
        $this->actingAs($this->editoraUser);

        $dummyPngBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAADklEQVQIW2NkQAKrVq36zwjjgzhhYWGMYAEYB8RmROaABADeOQ8CXl/xfgAAAABJRU5ErkJggg==';

        $response = $this->post(route('editora.contracts.preview-pdf.dynamic'), [
            'title' => 'Contrato de Licenciamento Musical (Completo)',
            'version' => '2.0',
            'content_html' => '<h1>Contrato de Licenciamento</h1><p>Cláusula 1: Objeto do contrato com {{razao_social_editora}}.</p><p>{{assinatura_editora}}</p>',
            'custom_logo_data' => $dummyPngBase64,
            'custom_watermark_data' => $dummyPngBase64,
            'custom_watermark_orientation' => 'diagonal',
            'custom_watermark_opacity' => 12,
        ]);

        $response->assertStatus(200);
        $response->assertHeader('content-type', 'application/pdf');
        $this->assertStringStartsWith('%PDF-', $response->getContent());
    }

    public function test_saved_preview_pdf_supports_inline_and_download_dispositions()
    {
        $this->actingAs($this->editoraUser);

        $version = ConsentVersion::create([
            'user_id' => $this->editoraUser->id,
            'owner_type' => 'editora',
            'type' => 'contrato',
            'title' => 'Contrato de Licenciamento Musical (Completo)',
            'version' => '2.0',
            'content_html' => '<h1>Contrato</h1><p>Cláusula 1.</p>',
            'is_v2_enabled' => true,
            'published_at' => now(),
        ]);

        $inlineResponse = $this->get(route('editora.contracts.preview-pdf', $version->id));
        $inlineResponse->assertStatus(200);
        $inlineResponse->assertHeader('content-type', 'application/pdf');
        $this->assertStringContainsString('inline;', (string) $inlineResponse->headers->get('content-disposition'));
        $this->assertStringStartsWith('%PDF-', $inlineResponse->getContent());

        $downloadResponse = $this->get(route('editora.contracts.preview-pdf', ['id' => $version->id, 'download' => 1]));
        $downloadResponse->assertStatus(200);
        $downloadResponse->assertHeader('content-type', 'application/pdf');
        $this->assertStringContainsString('attachment;', (string) $downloadResponse->headers->get('content-disposition'));
        $this->assertStringStartsWith('%PDF-', $downloadResponse->getContent());
    }

    public function test_editora_addendum_and_terms_templates_adapted_with_editora_credentials()
    {
        $this->actingAs($this->editoraUser);

        $tpl = \App\Models\LegalTemplate::where('context_key', 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES')->first();
        if (!$tpl) {
            $tpl = \App\Models\LegalTemplate::create([
                'title' => 'Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
                'slug' => 'termo-aditivo-de-prorrogacao-de-vigencia-de-licenciamento-simples-' . uniqid(),
                'type' => 'contrato',
                'owner_type' => 'plataforma',
                'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES',
                'content' => '<h1>TERMO ADITIVO DE PRORROGAÇÃO</h1><section><p>Vínculo contratual</p></section>',
                'version' => '1.0',
                'is_active' => true,
            ]);
        }

        // Testar carregamento do template de aditivo simples na tela create da editora
        $response = $this->get(route('editora.contracts.create', ['template_id' => $tpl->id]));
        $response->assertStatus(200);
        $pageProps = $response->viewData('page')['props'];
        $this->assertNotNull($pageProps['template']);
        $this->assertStringContainsString('IDENTIFICAÇÃO DO CEDENTE (EDITORA)', $pageProps['template']['content']);
        $this->assertStringContainsString('{{assinatura_autorizante}}', $pageProps['template']['content']);

        // Testar pré-visualização PDF do Aditivo
        $version = ConsentVersion::create([
            'user_id' => $this->editoraUser->id,
            'owner_type' => 'editora',
            'type' => 'contrato',
            'title' => 'Termo Aditivo de Prorrogação de Vigência de Licenciamento Simples',
            'version' => '1.0',
            'content_html' => '<div class="legal-contract-container"><h1>TERMO ADITIVO</h1><p>Cedente: {{cedente_nome}}</p><section>{{assinatura_autorizante}}</section></div>',
            'is_v2_enabled' => true,
            'published_at' => now(),
            'context_key' => 'TERMO_ADITIVO_DE_PRORROGACAO_DE_VIGENCIA_DE_LICENCIAMENTO_SIMPLES',
        ]);

        $previewResponse = $this->get(route('editora.contracts.preview-pdf', $version->id));
        $previewResponse->assertStatus(200);
        $previewResponse->assertHeader('content-type', 'application/pdf');
        $this->assertStringStartsWith('%PDF-', $previewResponse->getContent());
    }
}
