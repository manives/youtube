<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Services\Linguistica\PhoneticEngineService;

class TopRimasAntonymsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $engine = app(PhoneticEngineService::class);

        // Lemas
        $palavras = [
            'gostar' => 'verbo',
            'odiar' => 'verbo',
            'desgostar' => 'verbo',
            'detestar' => 'verbo',
            'desamar' => 'verbo',
            'desprezar' => 'verbo',
            'repudiar' => 'verbo',
            'desagradar' => 'verbo',
            'descontentar' => 'verbo',
            'amar' => 'verbo',
            'adorar' => 'verbo',
        ];

        $lemasMap = [];
        foreach ($palavras as $termo => $pos) {
            $id = DB::table('lex_lemas')->insertGetId([
                'termo' => $termo,
                'pos' => $pos,
                'regiao' => 'Geral',
                'is_coloquial' => false,
            ]);
            $lemasMap[$termo] = $id;

            DB::table('lex_flexoes')->insert([
                'lema_id' => $id,
                'termo_flexionado' => $termo,
                'termo_limpo' => $engine->limparTermo($termo),
                'fonetica_rima' => $engine->extrairRima($termo),
                'fonetica_toante' => $engine->extrairRimaToante($termo),
                'silabas_qtd' => $engine->contarSilabasPoeticas($termo),
                'info_gramatical' => 'infinitivo',
            ]);
        }

        // Relações de antônimos para gostar
        $antonimosGostar = ['odiar', 'desgostar', 'detestar', 'desamar', 'desprezar', 'repudiar', 'desagradar', 'descontentar'];
        foreach ($antonimosGostar as $ant) {
            DB::table('lex_relacoes_semanticas')->insert([
                'lema_origem_id' => $lemasMap['gostar'],
                'lema_destino_id' => $lemasMap[$ant],
                'tipo_relacao' => 'antonimo',
            ]);
            DB::table('lex_relacoes_semanticas')->insert([
                'lema_origem_id' => $lemasMap[$ant],
                'lema_destino_id' => $lemasMap['gostar'],
                'tipo_relacao' => 'antonimo',
            ]);
        }

        // Relações de antônimos para odiar (incluindo amar, adorar)
        foreach (['amar', 'adorar'] as $pos) {
            DB::table('lex_relacoes_semanticas')->insert([
                'lema_origem_id' => $lemasMap['odiar'],
                'lema_destino_id' => $lemasMap[$pos],
                'tipo_relacao' => 'antonimo',
            ]);
            DB::table('lex_relacoes_semanticas')->insert([
                'lema_origem_id' => $lemasMap[$pos],
                'lema_destino_id' => $lemasMap['odiar'],
                'tipo_relacao' => 'antonimo',
            ]);
        }
    }

    /**
     * Testa busca de antônimos com rima perfeita para o termo 'gostar'.
     */
    public function test_busca_antonimos_com_rima_perfeita_para_gostar(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=gostar&modo=perfeita&tipo=antonimos');

        $response->assertStatus(200);

        $data = $response->json();

        $this->assertGreaterThan(0, $data['meta']['total'], 'Deveria retornar antônimos rimados para gostar');
        
        $palavras = array_column($data['resultados'], 'palavra');

        // Sentimentos contrários terminados em -ar rimando com gostar
        $this->assertContains('odiar', $palavras, "Deveria conter 'odiar'");
        $this->assertContains('desgostar', $palavras, "Deveria conter 'desgostar'");
        $this->assertContains('detestar', $palavras, "Deveria conter 'detestar'");
        $this->assertContains('desamar', $palavras, "Deveria conter 'desamar'");
        $this->assertContains('desprezar', $palavras, "Deveria conter 'desprezar'");
        $this->assertContains('repudiar', $palavras, "Deveria conter 'repudiar'");
        $this->assertContains('desagradar', $palavras, "Deveria conter 'desagradar'");
        $this->assertContains('descontentar', $palavras, "Deveria conter 'descontentar'");
    }

    /**
     * Testa busca de antônimos bidirecionais para o termo 'odiar'.
     */
    public function test_busca_antonimos_com_rima_perfeita_para_odiar(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=odiar&modo=perfeita&tipo=antonimos');

        $response->assertStatus(200);

        $data = $response->json();

        $this->assertGreaterThan(0, $data['meta']['total']);
        
        $palavras = array_column($data['resultados'], 'palavra');

        $this->assertContains('gostar', $palavras, "Deveria conter 'gostar'");
        $this->assertContains('amar', $palavras, "Deveria conter 'amar'");
    }

    /**
     * Testa busca de antônimos com rima toante para 'gostar'.
     */
    public function test_busca_antonimos_com_rima_toante_para_gostar(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=gostar&modo=toante&tipo=antonimos');

        $response->assertStatus(200);

        $data = $response->json();

        $this->assertGreaterThan(0, $data['meta']['total']);
    }

    /**
     * Testa endpoint de conversão de sílabas gramaticais, poéticas e restauração normal.
     */
    public function test_conversao_de_silabas_endpoint(): void
    {
        // 1. Gramatical
        $resGram = $this->postJson('/api/v1/top-rimas/metrica/converter', [
            'texto' => 'amor bola casaco',
            'modo' => 'gramatical'
        ]);
        $resGram->assertStatus(200);
        $this->assertEquals('a-mor bo-la ca-sa-co', $resGram->json('texto_convertido'));

        // 2. Poética
        $resPoet = $this->postJson('/api/v1/top-rimas/metrica/converter', [
            'texto' => 'amor bola casaco',
            'modo' => 'poetica'
        ]);
        $resPoet->assertStatus(200);
        $poetLimpo = str_replace("\u{200B}", '', $resPoet->json('texto_convertido'));
        $this->assertEquals('A / mor / bo / la / ca / sa / (co)', $poetLimpo);

        // Exemplo Gemini
        $resGemini = $this->postJson('/api/v1/top-rimas/metrica/converter', [
            'texto' => 'ela aprende fácil a amar',
            'modo' => 'poetica'
        ]);
        $resGemini->assertStatus(200);
        $geminiLimpo = str_replace("\u{200B}", '', $resGemini->json('texto_convertido'));
        $this->assertEquals('E / la_a / pren / de / fá / cil / a_a / mar', $geminiLimpo);

        // 3. Normal
        $resNorm = $this->postJson('/api/v1/top-rimas/metrica/converter', [
            'texto' => $resPoet->json('texto_convertido'),
            'modo' => 'normal'
        ]);
        $resNorm->assertStatus(200);
        $this->assertEquals('Amor bola casaco', $resNorm->json('texto_convertido'));
    }
}
