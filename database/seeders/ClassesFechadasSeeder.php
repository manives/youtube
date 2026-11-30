<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use App\Models\LexLema;
use App\Models\LexFlexao;
use App\Models\LexExpressao;
use App\Services\Linguistica\PhoneticEngineService;
use App\Services\Linguistica\ClassesFechadasSeedData;
use App\Services\Linguistica\AdverbiosSeedData;

class ClassesFechadasSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        /** @var PhoneticEngineService $engine */
        $engine = app(PhoneticEngineService::class);

        // 1. Ingestão de Classes Fechadas (Preposições, Conjunções, Pronomes)
        $termosFechados = ClassesFechadasSeedData::getClassesFechadas();
        $this->command?->info("Catalogando " . count($termosFechados) . " termos de classes fechadas (preposições, conjunções e pronomes)...");

        foreach ($termosFechados as $item) {
            $termo = trim($item['termo']);
            $termoLimpo = $engine->limparTermo($termo);

            /** @var LexLema $lema */
            $lema = LexLema::updateOrCreate(
                ['termo' => $termo],
                [
                    'pos' => $item['pos'],
                    'regiao' => 'Geral',
                    'is_coloquial' => false,
                    'definicao' => $item['definicao'],
                ]
            );

            LexFlexao::updateOrCreate(
                [
                    'lema_id' => $lema->id,
                    'termo_flexionado' => $termo,
                ],
                [
                    'termo_limpo' => $termoLimpo,
                    'fonetica_rima' => $engine->extrairRima($termo),
                    'fonetica_aproximada' => $engine->extrairRimaAproximada($termo),
                    'fonetica_toante' => $engine->extrairRimaToante($termo),
                    'silabas_qtd' => $engine->contarSilabasPoeticas($termo),
                    'info_gramatical' => $item['info_gramatical'],
                ]
            );
        }

        // 2. Ingestão de Advérbios
        $adverbios = AdverbiosSeedData::getAdverbios();
        $this->command?->info("Catalogando " . count($adverbios) . " advérbios canônicos com métrica e rimas...");

        foreach ($adverbios as $adv) {
            $termo = trim($adv['termo']);
            $termoLimpo = $engine->limparTermo($termo);

            /** @var LexLema $lema */
            $lema = LexLema::updateOrCreate(
                ['termo' => $termo],
                [
                    'pos' => 'adverbio',
                    'regiao' => 'Geral',
                    'is_coloquial' => false,
                    'definicao' => $adv['definicao'],
                ]
            );

            LexFlexao::updateOrCreate(
                [
                    'lema_id' => $lema->id,
                    'termo_flexionado' => $termo,
                ],
                [
                    'termo_limpo' => $termoLimpo,
                    'fonetica_rima' => $engine->extrairRima($termo),
                    'fonetica_aproximada' => $engine->extrairRimaAproximada($termo),
                    'fonetica_toante' => $engine->extrairRimaToante($termo),
                    'silabas_qtd' => $engine->contarSilabasPoeticas($termo),
                    'info_gramatical' => $adv['info_gramatical'],
                ]
            );
        }

        // 3. Ingestão de Locuções Prepositivas, Conjuntivas e Adverbiais (PARSEME-PT)
        $locucoes = ClassesFechadasSeedData::getLocucoesParseme();
        $this->command?->info("Catalogando " . count($locucoes) . " locuções do corpus PARSEME-PT em lex_expressoes...");

        foreach ($locucoes as $loc) {
            $expressao = trim($loc['expressao']);
            $expressaoLimpa = $engine->limparTermo($expressao);

            $tokens = preg_split('/\s+/', $expressao);
            $palavraFinal = end($tokens);
            $palavraFinalLimpa = preg_replace('/[^\p{L}\p{N}]/u', '', $palavraFinal);

            LexExpressao::updateOrCreate(
                ['expressao' => $expressao],
                [
                    'expressao_limpa' => $expressaoLimpa,
                    'palavra_final' => $palavraFinalLimpa,
                    'fonetica_rima' => $engine->extrairRima($palavraFinalLimpa),
                    'fonetica_aproximada' => $engine->extrairRimaAproximada($palavraFinalLimpa),
                    'fonetica_toante' => $engine->extrairRimaToante($palavraFinalLimpa),
                    'silabas_qtd' => $engine->contarSilabasPoeticas($expressao),
                    'significado' => $loc['significado'],
                    'exemplo_uso' => $loc['exemplo_uso'],
                    'tipo' => $loc['tipo'],
                    'regiao' => $loc['regiao'],
                ]
            );
        }

        $this->command?->info("✅ Ingestão de classes fechadas, advérbios e locuções concluída com sucesso!");
    }
}
