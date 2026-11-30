<?php

namespace Tests\Unit;

use Tests\TestCase;
use App\Services\Linguistica\PhoneticEngineService;

class PhoneticEngineServiceTest extends TestCase
{
    protected PhoneticEngineService $engine;

    protected function setUp(): void
    {
        parent::setUp();
        $this->engine = new PhoneticEngineService();
    }

    public function test_limpa_termo_remove_acentos_e_pontuacao(): void
    {
        $this->assertEquals('coracao', $this->engine->limparTermo('Coração!'));
        $this->assertEquals('saude', $this->engine->limparTermo('SAÚDE'));
        $this->assertEquals('ate', $this->engine->limparTermo('até...'));
    }

    public function test_extrai_rima_perfeita(): void
    {
        // Oxítonas
        $this->assertEquals('ÃO', $this->engine->extrairRima('coração'));
        $this->assertEquals('ÃO', $this->engine->extrairRima('canção'));
        $this->assertEquals('AR', $this->engine->extrairRima('amar'));
        $this->assertEquals('AR', $this->engine->extrairRima('falar'));
        $this->assertEquals('AR', $this->engine->extrairRima('gostar'));
        $this->assertEquals('AR', $this->engine->extrairRima('odiar'));
        $this->assertEquals('AR', $this->engine->extrairRima('criar'));
        $this->assertEquals('AR', $this->engine->extrairRima('recuar'));
        $this->assertEquals('AR', $this->engine->extrairRima('desgostar'));

        // Paroxítonas
        $this->assertEquals('EITO', $this->engine->extrairRima('peito'));
        $this->assertEquals('ADE', $this->engine->extrairRima('saudade'));
        $this->assertEquals('ADE', $this->engine->extrairRima('cidade'));

        // S intervocálico tem som de Z
        $this->assertEquals('AZA', $this->engine->extrairRima('casa'));
        $this->assertEquals('AZA', $this->engine->extrairRima('asa'));

        // Z final tem som de S
        $this->assertEquals('US', $this->engine->extrairRima('luz'));
        $this->assertEquals('US', $this->engine->extrairRima('cruz'));

        // Formas verbais com final -am unificadas com -ão
        $this->assertEquals('ANTÃO', $this->engine->extrairRima('cantam'));
    }

    public function test_extrai_rima_toante_asonante(): void
    {
        // Exemplo da especificação: peito e vejo -> EI_O
        $this->assertEquals('EI_O', $this->engine->extrairRimaToante('peito'));
        $this->assertEquals('EI_O', $this->engine->extrairRimaToante('vejo'));
        $this->assertEquals('EI_O', $this->engine->extrairRimaToante('beijo'));

        // Outros padrões vocálicos
        $this->assertEquals('A_A', $this->engine->extrairRimaToante('casa'));
        $this->assertEquals('A_A', $this->engine->extrairRimaToante('asa'));
        $this->assertEquals('U', $this->engine->extrairRimaToante('luz'));
        $this->assertEquals('U', $this->engine->extrairRimaToante('cruz'));
    }

    public function test_contagem_silabas_poeticas(): void
    {
        $this->assertEquals(1, $this->engine->contarSilabasPoeticas('sol'));
        $this->assertEquals(1, $this->engine->contarSilabasPoeticas('luz'));
        $this->assertEquals(1, $this->engine->contarSilabasPoeticas('cruz'));
        $this->assertEquals(2, $this->engine->contarSilabasPoeticas('amor'));
        $this->assertEquals(2, $this->engine->contarSilabasPoeticas('canção'));
        $this->assertEquals(2, $this->engine->contarSilabasPoeticas('gostar'));
        $this->assertEquals(2, $this->engine->contarSilabasPoeticas('criar'));
        $this->assertEquals(3, $this->engine->contarSilabasPoeticas('odiar'));
        $this->assertEquals(3, $this->engine->contarSilabasPoeticas('recuar'));
        $this->assertEquals(3, $this->engine->contarSilabasPoeticas('coração'));
        $this->assertEquals(3, $this->engine->contarSilabasPoeticas('saudade'));
        $this->assertEquals(5, $this->engine->contarSilabasPoeticas('felicidade'));
    }

    public function test_analise_de_verso_com_sinalefa(): void
    {
        // "Minha terra tem palmeiras" -> Redondilha maior (7 sílabas poéticas)
        $resultado = $this->engine->analisarVerso('Minha terra tem palmeiras');
        $this->assertGreaterThanOrEqual(6, $resultado['silabas_metricas']);
        $this->assertLessThanOrEqual(8, $resultado['silabas_metricas']);
    }

    public function test_separacao_silabica_gramatical_e_poetica(): void
    {
        $texto = 'amor bola casaco';

        // 1. Gramatical
        $gram = $this->engine->separarTextoPorSilabas($texto);
        $this->assertEquals('a-mor bo-la ca-sa-co', $gram);

        // 2. Poética (notação clássica de escansão lírica com barras, sinalefas e átonas pós-tônica entre parênteses)
        $poet = $this->engine->separarTextoPorSilabasPoeticas($texto);
        $poetLimpo = str_replace("\u{200B}", '', $poet);
        $this->assertEquals('A / mor / bo / la / ca / sa / (co)', $poetLimpo);

        // Exemplo canônico do Gemini e da métrica literária em português
        $poetGemini = str_replace("\u{200B}", '', $this->engine->separarTextoPorSilabasPoeticas('ela aprende fácil a amar'));
        $this->assertEquals('E / la_a / pren / de / fá / cil / a_a / mar', $poetGemini);

        // 3. Voltar à grafia normal
        $restaurado = $this->engine->restaurarGrafiaNormal($poet);
        $this->assertEquals('Amor bola casaco', $restaurado);

        $restauradoGemini = $this->engine->restaurarGrafiaNormal($this->engine->separarTextoPorSilabasPoeticas('ela aprende fácil a amar'));
        $this->assertEquals('Ela aprende fácil a amar', $restauradoGemini);

        $restauradoGram = $this->engine->restaurarGrafiaNormal($gram);
        $this->assertEquals($texto, $restauradoGram);
    }
}
