<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Services\Linguistica\PhoneticEngineService;
use App\Models\LexExpressao;

class TopRimasExpressoesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::connection()->getDriverName() === 'sqlite') {
            DB::connection()->getPdo()->sqliteCreateFunction('SUBSTRING_INDEX', function ($string, $delimiter, $count) {
                $parts = explode($delimiter, $string);
                if ($count > 0) {
                    return implode($delimiter, array_slice($parts, 0, $count));
                }
                return implode($delimiter, array_slice($parts, $count));
            });
        }

        $engine = app(PhoneticEngineService::class);

        // Inserir palavras simples
        $palavras = ['dentes', 'mentes', 'parentes', 'valentes', 'quentes', 'tempo', 'vento', 'fogo'];
        foreach ($palavras as $termo) {
            $lemaId = DB::table('lex_lemas')->insertGetId([
                'termo' => $termo,
                'pos' => 'substantivo',
                'regiao' => 'Geral',
                'is_coloquial' => false,
            ]);

            DB::table('lex_flexoes')->insert([
                'lema_id' => $lemaId,
                'termo_flexionado' => $termo,
                'termo_limpo' => $engine->limparTermo($termo),
                'fonetica_rima' => $engine->extrairRima($termo),
                'fonetica_aproximada' => $engine->extrairRimaAproximada($termo),
                'fonetica_toante' => $engine->extrairRimaToante($termo),
                'silabas_qtd' => $engine->contarSilabasPoeticas($termo),
                'info_gramatical' => 'plural',
            ]);
        }

        // Inserir expressões de teste
        $expressoes = [
            [
                'expressao' => 'dar com a língua nos dentes',
                'tipo' => 'idiomatica',
                'regiao' => 'Geral',
                'significado' => 'Falar o que não deve, revelar segredo.',
                'exemplo_uso' => 'Ele deu com a língua nos dentes antes da hora.',
            ],
            [
                'expressao' => 'de dentes quentes',
                'tipo' => 'giria',
                'regiao' => 'Nordeste',
                'significado' => 'Em primeira mão, recém-feito, fervendo de novidade.',
                'exemplo_uso' => 'Soube do babado de dentes quentes.',
            ],
            [
                'expressao' => 'no calor do momento',
                'tipo' => 'locucao',
                'regiao' => 'Geral',
                'significado' => 'Sem pensar, no auge da emoção.',
                'exemplo_uso' => 'Falou besteira no calor do momento.',
            ],
            [
                'expressao' => 'jogar a favor do vento',
                'tipo' => 'proverbio',
                'regiao' => 'Geral',
                'significado' => 'Agir de acordo com a conveniência.',
                'exemplo_uso' => 'Ele sabe como jogar a favor do vento.',
            ],
        ];

        foreach ($expressoes as $exp) {
            $tokens = preg_split('/\s+/', trim($exp['expressao']));
            $palavraFinal = end($tokens);
            $palavraFinalLimpa = preg_replace('/[^\p{L}\p{N}]/u', '', $palavraFinal);

            LexExpressao::create([
                'expressao' => $exp['expressao'],
                'expressao_limpa' => $engine->limparTermo($exp['expressao']),
                'palavra_final' => $palavraFinalLimpa,
                'fonetica_rima' => $engine->extrairRima($palavraFinalLimpa),
                'fonetica_aproximada' => $engine->extrairRimaAproximada($palavraFinalLimpa),
                'fonetica_toante' => $engine->extrairRimaToante($palavraFinalLimpa),
                'silabas_qtd' => $engine->contarSilabasPoeticas($exp['expressao']),
                'significado' => $exp['significado'],
                'exemplo_uso' => $exp['exemplo_uso'],
                'tipo' => $exp['tipo'],
                'regiao' => $exp['regiao'],
            ]);
        }
    }

    /**
     * Teste: Busca padrão por palavra não deve misturar expressões a menos que solicitado.
     */
    public function test_busca_padrao_palavra_retorna_apenas_palavras(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=dentes&busca_modo=palavra');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('palavra', $data['meta']['busca_modo']);
        $this->assertGreaterThan(0, $data['meta']['total_palavras']);
        $this->assertEquals(0, $data['meta']['total_expressoes']);

        foreach ($data['resultados'] as $item) {
            $this->assertEquals(0, $item['is_expressao']);
        }
    }

    /**
     * Teste: Busca no modo 'expressao' retorna apenas expressões rimadas.
     */
    public function test_busca_modo_expressao_retorna_apenas_expressoes(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=dentes&busca_modo=expressao');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('expressao', $data['meta']['busca_modo']);
        $this->assertGreaterThanOrEqual(2, $data['meta']['total_expressoes']);
        $this->assertEquals(0, $data['meta']['total_palavras']);

        $palavrasRetornadas = collect($data['resultados'])->pluck('palavra')->toArray();
        $this->assertContains('dar com a língua nos dentes', $palavrasRetornadas);
        $this->assertContains('de dentes quentes', $palavrasRetornadas);

        foreach ($data['resultados'] as $item) {
            $this->assertEquals(1, $item['is_expressao']);
            $this->assertNotEmpty($item['significado']);
        }
    }

    /**
     * Teste: Busca com modo toante encontra expressões com rima toante/asonante.
     */
    public function test_busca_modo_toante_com_expressoes(): void
    {
        // "tempo" e "momento" compartilham a terminação toante nasal "e-o"
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=tempo&modo=toante&busca_modo=expressao');

        $response->assertStatus(200);
        $data = $response->json();

        $palavrasRetornadas = collect($data['resultados'])->pluck('palavra')->toArray();
        $this->assertContains('no calor do momento', $palavrasRetornadas);
        $this->assertContains('jogar a favor do vento', $palavrasRetornadas);
    }

    /**
     * Teste: Busca no modo 'tudo' retorna tanto palavras quanto expressões unificadas.
     */
    public function test_busca_modo_tudo_retorna_palavras_e_expressoes(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=dentes&busca_modo=tudo');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('tudo', $data['meta']['busca_modo']);
        $this->assertGreaterThan(0, $data['meta']['total_palavras']);
        $this->assertGreaterThan(0, $data['meta']['total_expressoes']);

        $expressoes = collect($data['resultados'])->where('is_expressao', 1);
        $palavras = collect($data['resultados'])->where('is_expressao', 0);

        $this->assertNotEmpty($expressoes);
        $this->assertNotEmpty($palavras);
    }

    /**
     * Teste: Filtro por tipo de expressão (gíria, idiomatica, proverbio, etc).
     */
    public function test_filtro_por_tipo_expressao(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=dentes&busca_modo=expressao&tipo_expressao=giria');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertCount(1, $data['resultados']);
        $this->assertEquals('de dentes quentes', $data['resultados'][0]['palavra']);
        $this->assertEquals('giria', $data['resultados'][0]['tipo']);
    }

    /**
     * Teste: Filtro por região de expressão.
     */
    public function test_filtro_por_regiao_expressao(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=dentes&busca_modo=expressao&regiao=Nordeste');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertCount(1, $data['resultados']);
        $this->assertEquals('de dentes quentes', $data['resultados'][0]['palavra']);
        $this->assertEquals('Nordeste', $data['resultados'][0]['regiao']);
    }

    /**
     * Teste: Endpoint de detalhes da expressão retorna dados e significado limpo.
     */
    public function test_detalhes_expressao_retorna_dados(): void
    {
        $expressao = LexExpressao::where('expressao', 'dar com a língua nos dentes')->first();

        $response = $this->getJson("/api/v1/top-rimas/expressao/{$expressao->id}/detalhes");

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertEquals('dar com a língua nos dentes', $data['expressao']);
        $this->assertEquals('dentes', $data['palavra_final']);
        $this->assertNotEmpty($data['significado']);
        $this->assertNotEmpty($data['exemplo_uso']);
        $this->assertTrue($data['is_enriquecido']);
    }
}
