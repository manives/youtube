<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\LexLema;
use App\Models\LexFlexao;
use App\Models\LexExpressao;
use Database\Seeders\ClassesFechadasSeeder;

class TopRimasFontesClassesFechadasTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Teste: O Seeder de Classes Fechadas popula preposições, conjunções, pronomes e advérbios com rima.
     */
    public function test_seeder_classes_fechadas_popula_banco(): void
    {
        $this->seed(ClassesFechadasSeeder::class);

        // Preposições
        $prep = LexLema::where('termo', 'sobre')->where('pos', 'preposicao')->first();
        $this->assertNotNull($prep);
        $flexaoPrep = LexFlexao::where('lema_id', $prep->id)->first();
        $this->assertNotNull($flexaoPrep);
        $this->assertEquals('OBRE', $flexaoPrep->fonetica_rima);

        // Conjunções
        $conj = LexLema::where('termo', 'embora')->where('pos', 'conjuncao')->first();
        $this->assertNotNull($conj);
        $flexaoConj = LexFlexao::where('lema_id', $conj->id)->first();
        $this->assertNotNull($flexaoConj);
        $this->assertEquals('ORA', $flexaoConj->fonetica_rima);

        // Pronomes
        $pron = LexLema::where('termo', 'comigo')->where('pos', 'pronome')->first();
        $this->assertNotNull($pron);
        $flexaoPron = LexFlexao::where('lema_id', $pron->id)->first();
        $this->assertNotNull($flexaoPron);
        $this->assertEquals('IGO', $flexaoPron->fonetica_rima);

        // Advérbios
        $adv = LexLema::where('termo', 'rapidamente')->where('pos', 'adverbio')->first();
        $this->assertNotNull($adv);
        $flexaoAdv = LexFlexao::where('lema_id', $adv->id)->first();
        $this->assertNotNull($flexaoAdv);
        $this->assertEquals('ENTE', $flexaoAdv->fonetica_rima);

        // Locuções PARSEME-PT
        $loc = LexExpressao::where('expressao', 'à medida que')->first();
        $this->assertNotNull($loc);
        $this->assertEquals('locucao', $loc->tipo);
        $this->assertEquals('UE', $loc->fonetica_rima);
    }

    /**
     * Teste: Execução do comando lexico:ingest-fontes.
     */
    public function test_comando_lexico_ingest_fontes_nativas(): void
    {
        $this->artisan('lexico:ingest-fontes', ['--source' => 'classes_fechadas'])
            ->assertSuccessful();

        $this->assertDatabaseHas('lex_lemas', ['termo' => 'contudo', 'pos' => 'conjuncao']);
        $this->assertDatabaseHas('lex_lemas', ['termo' => 'calmamente', 'pos' => 'adverbio']);
        $this->assertDatabaseHas('lex_expressoes', ['expressao' => 'de repente']);
    }

    /**
     * Teste: Processamento de arquivo simulado no formato DELAF.
     */
    public function test_processamento_arquivo_formato_delaf(): void
    {
        $delafContent = implode("\n", [
            'embora,embora.CONJ',
            'rapidamente,rapidamente.ADV',
            'comigo,eu.PRO+Pers+1s',
            'sobre,sobre.PREP',
        ]);

        $tmpFile = tempnam(sys_get_temp_dir(), 'delaf_test_');
        file_put_contents($tmpFile, $delafContent);

        $this->artisan('lexico:ingest-fontes', [
            '--file' => $tmpFile,
            '--type' => 'delaf',
        ])->assertSuccessful();

        unlink($tmpFile);

        $this->assertDatabaseHas('lex_lemas', ['termo' => 'embora', 'pos' => 'conjuncao']);
        $this->assertDatabaseHas('lex_lemas', ['termo' => 'rapidamente', 'pos' => 'adverbio']);
        $this->assertDatabaseHas('lex_lemas', ['termo' => 'eu', 'pos' => 'pronome']);
        $this->assertDatabaseHas('lex_flexoes', ['termo_flexionado' => 'comigo']);
    }

    /**
     * Teste: Processamento de arquivo simulado no formato Kaikki JSONL.
     */
    public function test_processamento_arquivo_formato_kaikki_jsonl(): void
    {
        $kaikkiLines = [
            json_encode([
                'word' => 'todavia',
                'pos' => 'conj',
                'senses' => [
                    ['glosses' => ['Conjunção coordenativa adversativa.']]
                ]
            ]),
            json_encode([
                'word' => 'docemente',
                'pos' => 'adv',
                'senses' => [
                    ['glosses' => ['De maneira doce ou afetuosa.']]
                ]
            ]),
        ];

        $tmpFile = tempnam(sys_get_temp_dir(), 'kaikki_test_');
        file_put_contents($tmpFile, implode("\n", $kaikkiLines));

        $this->artisan('lexico:ingest-fontes', [
            '--file' => $tmpFile,
            '--type' => 'kaikki',
        ])->assertSuccessful();

        unlink($tmpFile);

        $this->assertDatabaseHas('lex_lemas', ['termo' => 'todavia', 'pos' => 'conjuncao']);
        $this->assertDatabaseHas('lex_lemas', ['termo' => 'docemente', 'pos' => 'adverbio']);
        $this->assertDatabaseHas('lex_flexoes', ['termo_flexionado' => 'docemente', 'fonetica_rima' => 'ENTE']);
    }
}
