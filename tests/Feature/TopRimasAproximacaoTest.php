<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Services\Linguistica\PhoneticEngineService;

class TopRimasAproximacaoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $engine = app(PhoneticEngineService::class);

        $palavras = [
            'palácio' => 'substantivo',
            'ginásio' => 'substantivo',
            'macio' => 'adjetivo',
            'potássio' => 'substantivo',
            'casa' => 'substantivo',
            'massa' => 'substantivo',
            'vida' => 'substantivo',
            'fita' => 'substantivo',
        ];

        foreach ($palavras as $termo => $pos) {
            $id = DB::table('lex_lemas')->insertGetId([
                'termo' => $termo,
                'pos' => $pos,
                'regiao' => 'Geral',
                'is_coloquial' => false,
            ]);

            DB::table('lex_flexoes')->insert([
                'lema_id' => $id,
                'termo_flexionado' => $termo,
                'termo_limpo' => $engine->limparTermo($termo),
                'fonetica_rima' => $engine->extrairRima($termo),
                'fonetica_aproximada' => $engine->extrairRimaAproximada($termo),
                'fonetica_toante' => $engine->extrairRimaToante($termo),
                'silabas_qtd' => $engine->contarSilabasPoeticas($termo),
                'info_gramatical' => 'forma canônica',
            ]);
        }
    }

    /**
     * Testa se na rima perfeita, palácio NÃO retorna ginásio (diferença fonética s vs z).
     */
    public function test_palacio_nao_retorna_ginasio_em_rima_perfeita(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=palácio&modo=perfeita');
        $response->assertStatus(200);

        $palavras = array_column($response->json('resultados'), 'palavra');
        $this->assertContains('macio', $palavras);
        $this->assertContains('potássio', $palavras);
        $this->assertNotContains('ginásio', $palavras);
    }

    /**
     * Testa se no novo modo APROXIMAÇÃO, palácio possibilita rima com ginásio.
     */
    public function test_palacio_retorna_ginasio_em_rima_por_aproximacao(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=palácio&modo=aproximada');
        $response->assertStatus(200);

        $palavras = array_column($response->json('resultados'), 'palavra');
        $this->assertContains('ginásio', $palavras, "Aproximação deve possibilitar 'ginásio' para 'palácio'");
        $this->assertContains('macio', $palavras);
        $this->assertContains('potássio', $palavras);
    }

    /**
     * Testa a simetria: ginásio no modo aproximação também retorna palácio.
     */
    public function test_ginasio_retorna_palacio_em_rima_por_aproximacao(): void
    {
        $response = $this->getJson('/api/v1/top-rimas/buscar?termo=ginásio&modo=aproximada');
        $response->assertStatus(200);

        $palavras = array_column($response->json('resultados'), 'palavra');
        $this->assertContains('palácio', $palavras, "Aproximação deve possibilitar 'palácio' para 'ginásio'");
    }

    /**
     * Testa rimas adicionais por aproximação como casa com massa, e vida com fita.
     */
    public function test_outras_rimas_por_consoante_aproximada(): void
    {
        $responseCasa = $this->getJson('/api/v1/top-rimas/buscar?termo=casa&modo=aproximada');
        $responseCasa->assertStatus(200);
        $palavrasCasa = array_column($responseCasa->json('resultados'), 'palavra');
        $this->assertContains('massa', $palavrasCasa);

        $responseVida = $this->getJson('/api/v1/top-rimas/buscar?termo=vida&modo=aproximada');
        $responseVida->assertStatus(200);
        $palavrasVida = array_column($responseVida->json('resultados'), 'palavra');
        $this->assertContains('fita', $palavrasVida);
    }
}
