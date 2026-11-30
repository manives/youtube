<?php

namespace Tests\Feature;

use App\Models\LexLema;
use App\Services\Linguistica\LexicoOnlineEnrichmentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TopRimasEnrichmentTest extends TestCase
{
    use RefreshDatabase;
    public function test_identifies_fallback_definition(): void
    {
        $service = app(LexicoOnlineEnrichmentService::class);

        $this->assertTrue($service->isFallbackDefinition(null));
        $this->assertTrue($service->isFallbackDefinition(''));
        $this->assertTrue($service->isFallbackDefinition('   '));
        $this->assertTrue($service->isFallbackDefinition('Vocábulo da língua portuguesa pertencente à classe dos substantivos, empregado na métrica lírica...'));
        $this->assertTrue($service->isFallbackDefinition('Vocábulo do léxico da língua portuguesa.'));

        $this->assertFalse($service->isFallbackDefinition('Órgão reprodutor dos vegetais fanerogâmicos.'));
        $this->assertFalse($service->isFallbackDefinition('Deleitar-se com alguma coisa; achar bom; aprovar.'));
    }

    public function test_detalhes_lema_returns_rich_definitions_and_grouped_synonyms(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/lema/flor/detalhes?palavra=flor');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('flor', $data['termo']);
        $this->assertNotEmpty($data['definicoes']);
        $this->assertIsArray($data['sinonimos_grupos']);
        $this->assertNotEmpty($data['sinonimos_grupos']);

        // Verifica que o primeiro grupo de flor possui contexto e sinônimos
        $primeiroGrupo = $data['sinonimos_grupos'][0];
        $this->assertArrayHasKey('contexto', $primeiroGrupo);
        $this->assertArrayHasKey('sinonimos', $primeiroGrupo);
        $this->assertNotEmpty($primeiroGrupo['sinonimos']);

        // Verifica persistência no banco
        $lemaDb = LexLema::where('termo', 'flor')->first();
        $this->assertNotNull($lemaDb);
        $this->assertTrue((bool)$lemaDb->is_enriquecido);
        $this->assertNotNull($lemaDb->sinonimos_grupos);
        $this->assertStringNotContainsString('Vocábulo da língua portuguesa pertencente', $lemaDb->definicao);
    }

    public function test_cached_lookup_serves_directly_from_database(): void
    {
        // Cria um lema previamente enriquecido no banco
        $lema = LexLema::create([
            'termo' => 'flor',
            'pos' => 'substantivo',
            'definicao' => "Órgão reprodutor dos vegetais fanerogâmicos.\nPlanta de flores.",
            'etimologia' => 'Lat. flos, floris',
            'sinonimos_grupos' => [
                [
                    'contexto' => 'Que tem muita beleza e encanto',
                    'sinonimos' => ['beleza', 'formosura', 'encanto']
                ]
            ],
            'antonimos_grupos' => [],
            'is_enriquecido' => true,
        ]);

        $response = $this->getJson('/api/v1/top-rimas/lema/' . $lema->id . '/detalhes');
        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('flor', $data['termo']);
        $this->assertCount(2, $data['definicoes']);
        $this->assertCount(1, $data['sinonimos_grupos']);
        $this->assertEquals('Que tem muita beleza e encanto', $data['sinonimos_grupos'][0]['contexto']);
    }
}
