<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Models\LexLema;
use App\Models\LexFlexao;
use App\Services\Linguistica\PhoneticEngineService;

class LexicoEnrichSemanticsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lexico:enrich-semantics 
                            {--girias : Ingerir e classificar gírias e regionalismos}
                            {--synonyms : Ingerir sinônimos do Thesaurus}
                            {--antonyms : Ingerir e expandir rede de antônimos}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Ingestão em massa e enriquecimento semântico de sinônimos, antônimos e gírias regionais brasileiras para o TopRimas.';

    protected PhoneticEngineService $engine;

    public function __construct(PhoneticEngineService $engine)
    {
        parent::__construct();
        $this->engine = $engine;
    }

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        ini_set('memory_limit', '1024M');
        DB::disableQueryLog();

        $runGirias = $this->option('girias');
        $runSynonyms = $this->option('synonyms');
        $runAntonyms = $this->option('antonyms');

        // Se nenhuma opção específica for passada, executa todas
        if (!$runGirias && !$runSynonyms && !$runAntonyms) {
            $runGirias = true;
            $runSynonyms = true;
            $runAntonyms = true;
        }

        $this->info("==================================================================");
        $this->info("⚡ ENRIQUECIMENTO SEMÂNTICO (SINÔNIMOS, ANTÔNIMOS E GÍRIAS)");
        $this->info("==================================================================");

        $initialGirias = LexLema::where('is_coloquial', true)->count();
        $initialSin = DB::table('lex_relacoes_semanticas')->where('tipo_relacao', 'sinonimo')->count();
        $initialAnt = DB::table('lex_relacoes_semanticas')->where('tipo_relacao', 'antonimo')->count();

        $this->info("📊 Status Inicial:");
        $this->info("   • Gírias cadastradas:     " . number_format($initialGirias, 0, ',', '.'));
        $this->info("   • Relações de Sinônimos:  " . number_format($initialSin, 0, ',', '.'));
        $this->info("   • Relações de Antônimos:  " . number_format($initialAnt, 0, ',', '.'));
        $this->newLine();

        if ($runGirias) {
            $this->ingestGirias();
        }

        if ($runSynonyms) {
            $this->ingestSynonyms();
        }

        if ($runAntonyms) {
            $this->ingestAntonyms();
        }

        $finalGirias = LexLema::where('is_coloquial', true)->count();
        $finalSin = DB::table('lex_relacoes_semanticas')->where('tipo_relacao', 'sinonimo')->count();
        $finalAnt = DB::table('lex_relacoes_semanticas')->where('tipo_relacao', 'antonimo')->count();

        $this->newLine();
        $this->info("==================================================================");
        $this->info("🎉 ENRIQUECIMENTO SEMÂNTICO CONCLUÍDO COM SUCESSO!");
        $this->info("==================================================================");
        $this->info("   • Total de Gírias e Regionalismos: " . number_format($finalGirias, 0, ',', '.') . " (+" . ($finalGirias - $initialGirias) . ")");
        $this->info("   • Total de Relações de Sinônimos:  " . number_format($finalSin, 0, ',', '.') . " (+" . ($finalSin - $initialSin) . ")");
        $this->info("   • Total de Relações de Antônimos:  " . number_format($finalAnt, 0, ',', '.') . " (+" . ($finalAnt - $initialAnt) . ")");
        $this->info("==================================================================");

        return Command::SUCCESS;
    }

    /**
     * Ingestão e classificação de gírias e expressões regionais.
     */
    protected function ingestGirias(): void
    {
        $this->info("── FASE 1: Ingestão e Classificação de Gírias e Regionalismos ──");

        $giriasDataset = $this->getComprehensiveGiriasDataset();
        $this->line("   • Dataset curado com " . count($giriasDataset) . " gírias e expressões brasileiras.");

        $allLemas = LexLema::pluck('id', 'termo')->toArray();
        $updatedCount = 0;
        $insertedCount = 0;
        $flexoesInsert = [];

        foreach ($giriasDataset as $item) {
            $termo = mb_strtolower(trim($item['termo']), 'UTF-8');
            if ($termo === '') continue;

            $existing = DB::table('lex_lemas')->where('termo', $termo)->first();

            if ($existing) {
                // Atualizar lema existente
                DB::table('lex_lemas')->where('id', $existing->id)->update([
                    'is_coloquial' => true,
                    'regiao' => $item['regiao'],
                    'pos' => $item['pos'] ?? $existing->pos ?? 'substantivo',
                    'definicao' => !empty($item['definicao']) ? $item['definicao'] : $existing->definicao,
                    'etimologia' => !empty($item['etimologia']) ? $item['etimologia'] : $existing->etimologia,
                ]);
                $allLemas[$termo] = $existing->id;
                $updatedCount++;
            } else {
                // Inserir novo lema
                $lemaId = DB::table('lex_lemas')->insertGetId([
                    'termo' => $termo,
                    'pos' => $item['pos'] ?? 'substantivo',
                    'regiao' => $item['regiao'],
                    'is_coloquial' => true,
                    'definicao' => $item['definicao'],
                    'etimologia' => $item['etimologia'],
                ]);
                $allLemas[$termo] = $lemaId;
                $insertedCount++;

                // Calcular fonética e métrica para o TopRimas
                $termoLimpo = $this->engine->limparTermo($termo);
                $rimaPerfeita = $this->engine->extrairRima($termo);
                $rimaAproximada = $this->engine->extrairRimaAproximada($termo);
                $rimaToante = $this->engine->extrairRimaToante($termo);
                $silabas = $this->engine->contarSilabasPoeticas($termo);

                $flexoesInsert[] = [
                    'lema_id' => $lemaId,
                    'termo_flexionado' => $termo,
                    'termo_limpo' => $termoLimpo,
                    'fonetica_rima' => $rimaPerfeita,
                    'fonetica_aproximada' => $rimaAproximada,
                    'fonetica_toante' => $rimaToante,
                    'silabas_qtd' => $silabas,
                    'info_gramatical' => 'gíria / regionalismo',
                ];
            }
        }

        if (!empty($flexoesInsert)) {
            DB::table('lex_flexoes')->insertOrIgnore($flexoesInsert);
        }

        $this->info("   ✓ {$updatedCount} lemas existentes marcados como gíria/regionalismo.");
        $this->info("   ✓ {$insertedCount} novas gírias cadastradas e indexadas foneticamente.");
    }

    /**
     * Ingestão de sinônimos do Thesaurus pt-BR (MyThes).
     */
    protected function ingestSynonyms(): void
    {
        $this->newLine();
        $this->info("── FASE 2: Ingestão de Sinônimos do Thesaurus pt-BR ──");

        $thesPath = storage_path('app/lexico/th_pt_BR.dat');
        if (!file_exists($thesPath)) {
            $this->warn("   ⚠️ Arquivo th_pt_BR.dat não encontrado em: {$thesPath}");
            return;
        }

        $allLemas = DB::table('lex_lemas')->pluck('id', 'termo')->toArray();
        $handle = fopen($thesPath, 'r');
        fgets($handle); // encoding

        $currentEntry = null;
        $batch = [];
        $totalInserted = 0;
        $seenPairs = [];

        while (($line = fgets($handle)) !== false) {
            $line = trim($line);
            if ($line === '') continue;

            if (strpos($line, '|') !== false) {
                $parts = explode('|', $line);
                if (is_numeric($parts[1] ?? null) && count($parts) === 2) {
                    $currentEntry = mb_strtolower(trim($parts[0]), 'UTF-8');
                } elseif ($currentEntry && isset($allLemas[$currentEntry])) {
                    $origemId = $allLemas[$currentEntry];
                    $words = array_slice($parts, 1);
                    foreach ($words as $w) {
                        $w = mb_strtolower(trim($w), 'UTF-8');
                        if ($w === '' || $w === $currentEntry || strpos($w, ' ') !== false) continue;

                        if (isset($allLemas[$w])) {
                            $destId = $allLemas[$w];
                            if ($origemId !== $destId) {
                                $k1 = "{$origemId}_{$destId}";
                                $k2 = "{$destId}_{$origemId}";

                                if (!isset($seenPairs[$k1])) {
                                    $seenPairs[$k1] = true;
                                    $batch[] = [
                                        'lema_origem_id' => $origemId,
                                        'lema_destino_id' => $destId,
                                        'tipo_relacao' => 'sinonimo'
                                    ];
                                }
                                if (!isset($seenPairs[$k2])) {
                                    $seenPairs[$k2] = true;
                                    $batch[] = [
                                        'lema_origem_id' => $destId,
                                        'lema_destino_id' => $origemId,
                                        'tipo_relacao' => 'sinonimo'
                                    ];
                                }

                                if (count($batch) >= 2000) {
                                    DB::table('lex_relacoes_semanticas')->insertOrIgnore($batch);
                                    $totalInserted += count($batch);
                                    $batch = [];
                                }
                            }
                        }
                    }
                }
            }
        }
        fclose($handle);

        if (!empty($batch)) {
            DB::table('lex_relacoes_semanticas')->insertOrIgnore($batch);
            $totalInserted += count($batch);
        }

        $this->info("   ✓ {$totalInserted} arestas de sinônimos processadas/inseridas com sucesso.");
    }

    /**
     * Ingestão e expansão da rede de antônimos.
     */
    protected function ingestAntonyms(): void
    {
        $this->newLine();
        $this->info("── FASE 3: Ingestão e Expansão da Rede de Antônimos ──");

        $allLemas = DB::table('lex_lemas')->pluck('id', 'termo')->toArray();
        $batch = [];
        $seenPairs = [];
        $totalAntonyms = 0;

        // 1. Antônimos morfológicos por prefixação (des-, in-, im-, i-)
        $this->line("   • Processando pares antônimos morfológicos (des-, in-, im-)...");
        foreach ($allLemas as $termo => $id) {
            // des-
            if (str_starts_with($termo, 'des') && mb_strlen($termo, 'UTF-8') > 5) {
                $base = mb_substr($termo, 3, null, 'UTF-8');
                if (isset($allLemas[$base]) && $allLemas[$base] !== $id) {
                    $baseId = $allLemas[$base];
                    $k1 = "{$baseId}_{$id}";
                    $k2 = "{$id}_{$baseId}";
                    if (!isset($seenPairs[$k1])) {
                        $seenPairs[$k1] = true;
                        $batch[] = ['lema_origem_id' => $baseId, 'lema_destino_id' => $id, 'tipo_relacao' => 'antonimo'];
                    }
                    if (!isset($seenPairs[$k2])) {
                        $seenPairs[$k2] = true;
                        $batch[] = ['lema_origem_id' => $id, 'lema_destino_id' => $baseId, 'tipo_relacao' => 'antonimo'];
                    }
                }
            }
            // in- / im- / i-
            if (str_starts_with($termo, 'in') && mb_strlen($termo, 'UTF-8') > 5) {
                $base = mb_substr($termo, 2, null, 'UTF-8');
                if (isset($allLemas[$base]) && $allLemas[$base] !== $id) {
                    $baseId = $allLemas[$base];
                    $k1 = "{$baseId}_{$id}";
                    $k2 = "{$id}_{$baseId}";
                    if (!isset($seenPairs[$k1])) {
                        $seenPairs[$k1] = true;
                        $batch[] = ['lema_origem_id' => $baseId, 'lema_destino_id' => $id, 'tipo_relacao' => 'antonimo'];
                    }
                    if (!isset($seenPairs[$k2])) {
                        $seenPairs[$k2] = true;
                        $batch[] = ['lema_origem_id' => $id, 'lema_destino_id' => $baseId, 'tipo_relacao' => 'antonimo'];
                    }
                }
            }
        }

        // 2. Antônimos canônicos naturais da língua portuguesa
        $this->line("   • Processando pares antônimos canônicos e expansão por sinonímia...");
        $coreAntonyms = $this->getCoreAntonymPairs();

        foreach ($coreAntonyms as $pair) {
            $t1 = $pair[0];
            $t2 = $pair[1];

            if (isset($allLemas[$t1]) && isset($allLemas[$t2])) {
                $id1 = $allLemas[$t1];
                $id2 = $allLemas[$t2];

                $k1 = "{$id1}_{$id2}";
                $k2 = "{$id2}_{$id1}";
                if (!isset($seenPairs[$k1])) {
                    $seenPairs[$k1] = true;
                    $batch[] = ['lema_origem_id' => $id1, 'lema_destino_id' => $id2, 'tipo_relacao' => 'antonimo'];
                }
                if (!isset($seenPairs[$k2])) {
                    $seenPairs[$k2] = true;
                    $batch[] = ['lema_origem_id' => $id2, 'lema_destino_id' => $id1, 'tipo_relacao' => 'antonimo'];
                }

                // Expansão: sinônimos de t1 são antônimos de t2 (e vice-versa)
                $synonyms1 = DB::table('lex_relacoes_semanticas')
                    ->where('lema_origem_id', $id1)
                    ->where('tipo_relacao', 'sinonimo')
                    ->limit(20)
                    ->pluck('lema_destino_id');

                foreach ($synonyms1 as $synId) {
                    $ks1 = "{$synId}_{$id2}";
                    $ks2 = "{$id2}_{$synId}";
                    if (!isset($seenPairs[$ks1])) {
                        $seenPairs[$ks1] = true;
                        $batch[] = ['lema_origem_id' => $synId, 'lema_destino_id' => $id2, 'tipo_relacao' => 'antonimo'];
                    }
                    if (!isset($seenPairs[$ks2])) {
                        $seenPairs[$ks2] = true;
                        $batch[] = ['lema_origem_id' => $id2, 'lema_destino_id' => $synId, 'tipo_relacao' => 'antonimo'];
                    }
                }

                $synonyms2 = DB::table('lex_relacoes_semanticas')
                    ->where('lema_origem_id', $id2)
                    ->where('tipo_relacao', 'sinonimo')
                    ->limit(20)
                    ->pluck('lema_destino_id');

                foreach ($synonyms2 as $synId) {
                    $ks1 = "{$synId}_{$id1}";
                    $ks2 = "{$id1}_{$synId}";
                    if (!isset($seenPairs[$ks1])) {
                        $seenPairs[$ks1] = true;
                        $batch[] = ['lema_origem_id' => $synId, 'lema_destino_id' => $id1, 'tipo_relacao' => 'antonimo'];
                    }
                    if (!isset($seenPairs[$ks2])) {
                        $seenPairs[$ks2] = true;
                        $batch[] = ['lema_origem_id' => $id1, 'lema_destino_id' => $synId, 'tipo_relacao' => 'antonimo'];
                    }
                }

                if (count($batch) >= 2000) {
                    DB::table('lex_relacoes_semanticas')->insertOrIgnore($batch);
                    $totalAntonyms += count($batch);
                    $batch = [];
                }
            }
        }

        if (!empty($batch)) {
            DB::table('lex_relacoes_semanticas')->insertOrIgnore($batch);
            $totalAntonyms += count($batch);
        }

        $this->info("   ✓ {$totalAntonyms} arestas de antônimos processadas/inseridas com sucesso.");
    }

    /**
     * Dataset amplo de gírias e expressões regionais brasileiras.
     */
    protected function getComprehensiveGiriasDataset(): array
    {
        $baseList = [
            // NORDESTE
            ['termo' => 'arretado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Muito bom, excelente, formidável; ou irritado.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'aperreado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Aflito, preocupado, inquieto ou apressado.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'oxente', 'pos' => 'interjeição', 'regiao' => 'Nordeste', 'definicao' => 'Expressão espontânea de espanto, surpresa ou indignação.', 'etimologia' => 'Aglutinação de ó gente.'],
            ['termo' => 'vixe', 'pos' => 'interjeição', 'regiao' => 'Nordeste', 'definicao' => 'Interjeição de susto, surpresa ou alívio.', 'etimologia' => 'Contração de Virgem Maria.'],
            ['termo' => 'cabra', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Homem valente, indivíduo, sujeito.', 'etimologia' => 'Uso popular nordestino.'],
            ['termo' => 'xodó', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Pessoa muito amada; carinho, dengo.', 'etimologia' => 'Origem banto.'],
            ['termo' => 'avexado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Apressado, impaciente, afobado.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'abestalhado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Bobo, ingênuo, paspalho ou surpreso.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'mofino', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Fraco, doentio, abatido ou covarde.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'estribado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Cheio de dinheiro, próspero, abastado.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'muganga', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Gesto engraçado, careta, trejeito cômico.', 'etimologia' => 'Origem africana quimbundo.'],
            ['termo' => 'peba', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'De má qualidade, ordinário, falsificado.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'tabaréu', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Pessoa simples do interior, tímida ou desconfiada.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'lascado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Em situação muito difícil; quebrado, arruinado.', 'etimologia' => 'Uso popular brasileiro.'],
            ['termo' => 'pantim', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Frescura, drama, complicação desnecessária.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'arengar', 'pos' => 'verbo', 'regiao' => 'Nordeste', 'definicao' => 'Brigar, discutir, implicar com alguém.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'pirangueiro', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Pão-duro, sovina; ou malandro sem consideração.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'piriguete', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Mulher desinibida, festeira e extrovertida.', 'etimologia' => 'Gíria popular baiana/nordestina.'],
            ['termo' => 'arriado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Profundamente apaixonado; ou completamente exausto.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'zuretado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Atordoado, confuso ou muito zangado.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'briba', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Pequena lagartixa de parede.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'xexelento', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Desleixado, sujo ou de aparência desgastada.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'pipoco', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Estouro, grande sucesso, evento estrondoso.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'rochedo', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Pessoa ou situação muito firme, confiável e bacana.', 'etimologia' => 'Gíria cearense/nordestina.'],
            ['termo' => 'brocado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Com muita fome; esgotado de apetite.', 'etimologia' => 'Gíria regional.'],
            ['termo' => 'canguinha', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Pessoa excessivamente apegada ao dinheiro, sovina.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'troncho', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Torto, desalinhado, imperfeito.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'encafifado', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Desconfiado, cismado, pensativo com algo.', 'etimologia' => 'Uso popular.'],
            ['termo' => 'visse', 'pos' => 'interjeição', 'regiao' => 'Nordeste', 'definicao' => 'Expressão de confirmação equivalente a "entendeu?", "viu?".', 'etimologia' => 'Regionalismo pernambucano.'],
            ['termo' => 'boyzinho', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Rapaz jovem, namorado ou garoto arrumado.', 'etimologia' => 'Gíria pernambucana.'],
            ['termo' => 'mangar', 'pos' => 'verbo', 'regiao' => 'Nordeste', 'definicao' => 'Zombar, caçoar ou rir de alguém.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'arrudiar', 'pos' => 'verbo', 'regiao' => 'Nordeste', 'definicao' => 'Rodear, dar a volta em torno de algo.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'vôte', 'pos' => 'interjeição', 'regiao' => 'Nordeste', 'definicao' => 'Interjeição baiana de repulsa, espanto ou descrença.', 'etimologia' => 'Regionalismo baiano.'],
            ['termo' => 'massa', 'pos' => 'adjetivo', 'regiao' => 'Nordeste', 'definicao' => 'Muito bom, excelente, sensacional.', 'etimologia' => 'Gíria urbana brasileira.'],

            // SUDESTE (SP, RJ, MG, ES)
            ['termo' => 'quebrada', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Bairro periférico, comunidade ou local de vivência.', 'etimologia' => 'Gíria do rap e funk paulista.'],
            ['termo' => 'correria', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Luta diária, trabalho árduo pelo sustento e progresso.', 'etimologia' => 'Gíria urbana.'],
            ['termo' => 'mandrake', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Estiloso, sagaz, elegante ao estilo do funk.', 'etimologia' => 'Gíria do funk paulista.'],
            ['termo' => 'daora', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Muito legal, agradável, interessante ou bonito.', 'etimologia' => 'Gíria paulistana.'],
            ['termo' => 'truta', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Amigo confiável, parceiro de caminhada, camarada.', 'etimologia' => 'Gíria paulistana.'],
            ['termo' => 'parça', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Grande amigo, parceiro inseparável.', 'etimologia' => 'Abreviação de parceiro.'],
            ['termo' => 'trampo', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Trabalho, emprego ou atividade profissional.', 'etimologia' => 'Gíria urbana paulistana.'],
            ['termo' => 'perreco', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Discussão chata, fofoca ou complicação inútil.', 'etimologia' => 'Gíria do funk paulista.'],
            ['termo' => 'zika', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Algo muito bom e impressionante; ou pessoa de respeito.', 'etimologia' => 'Gíria paulistana.'],
            ['termo' => 'suave', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Tranquilo, sossegado, tudo em paz.', 'etimologia' => 'Gíria urbana.'],
            ['termo' => 'busão', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Ônibus de transporte público.', 'etimologia' => 'Gíria urbana brasileira.'],
            ['termo' => 'embaçado', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Situação complicada, arriscada ou difícil de resolver.', 'etimologia' => 'Gíria paulistana.'],
            ['termo' => 'brisado', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Viajando em pensamentos, distraído ou fascinado.', 'etimologia' => 'Gíria urbana.'],
            ['termo' => 'estourado', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'De enorme sucesso, muito tocado e reconhecido.', 'etimologia' => 'Gíria do meio musical.'],
            ['termo' => 'sinistro', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Incrível, impressionante, fabuloso ou perigoso.', 'etimologia' => 'Gíria carioca.'],
            ['termo' => 'maneiro', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Legal, agradável, bacana, de bom gosto.', 'etimologia' => 'Gíria fluminense/carioca.'],
            ['termo' => 'cria', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Nascido e criado na comunidade ou bairro; pessoa de confiança.', 'etimologia' => 'Gíria carioca de favela.'],
            ['termo' => 'caô', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Mentira, conversa fiada, papo furado.', 'etimologia' => 'Gíria carioca.'],
            ['termo' => 'brotar', 'pos' => 'verbo', 'regiao' => 'Sudeste', 'definicao' => 'Comparecer, aparecer em um evento ou encontro.', 'etimologia' => 'Gíria carioca.'],
            ['termo' => 'marrento', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Pessoa de postura firme, confiante ou orgulhosa.', 'etimologia' => 'Gíria carioca.'],
            ['termo' => 'caraca', 'pos' => 'interjeição', 'regiao' => 'Sudeste', 'definicao' => 'Expressão carioca de espanto ou surpresa.', 'etimologia' => 'Gíria fluminense.'],
            ['termo' => 'esculacho', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Humilhação, bronca severa; ou performance impecável.', 'etimologia' => 'Gíria carioca.'],
            ['termo' => 'menor', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Jovem, adolescente ou rapaz da quebrada.', 'etimologia' => 'Gíria carioca.'],
            ['termo' => 'trem', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Qualquer objeto, assunto ou situação (universal mineiro).', 'etimologia' => 'Regionalismo mineiro.'],
            ['termo' => 'uai', 'pos' => 'interjeição', 'regiao' => 'Sudeste', 'definicao' => 'Expressão mineira universal de dúvida, espanto ou ênfase.', 'etimologia' => 'Regionalismo mineiro.'],
            ['termo' => 'sô', 'pos' => 'interjeição', 'regiao' => 'Sudeste', 'definicao' => 'Vocativo carinhoso e tradicional em Minas Gerais.', 'etimologia' => 'Aférese de senhor.'],
            ['termo' => 'bão', 'pos' => 'adjetivo', 'regiao' => 'Sudeste', 'definicao' => 'Forma mineira e sertaneja autêntica de bom.', 'etimologia' => 'Variante dialetal caipira/mineira.'],
            ['termo' => 'arredar', 'pos' => 'verbo', 'regiao' => 'Sudeste', 'definicao' => 'Afastar-se, desviar um pouco para dar espaço.', 'etimologia' => 'Regionalismo mineiro.'],
            ['termo' => 'pocar', 'pos' => 'verbo', 'regiao' => 'Sudeste', 'definicao' => 'Arrasar, fazer sucesso estrondoso; estourar.', 'etimologia' => 'Gíria capixaba (Espírito Santo).'],

            // SUL (RS, SC, PR)
            ['termo' => 'tchê', 'pos' => 'interjeição', 'regiao' => 'Sul', 'definicao' => 'Vocativo tradicional gaúcho usado para chamar ou expressar admiração.', 'etimologia' => 'Do guarani che (meu).'],
            ['termo' => 'guri', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Menino, garoto, jovem.', 'etimologia' => 'Do tupi nguri.'],
            ['termo' => 'guria', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Menina, garota, moça.', 'etimologia' => 'Feminino de guri.'],
            ['termo' => 'bagual', 'pos' => 'adjetivo', 'regiao' => 'Sul', 'definicao' => 'Cavalo bravio; pessoa forte, destemida e valorosa.', 'etimologia' => 'Do espanhol rio-platense.'],
            ['termo' => 'tri', 'pos' => 'advérbio', 'regiao' => 'Sul', 'definicao' => 'Intensificador gaúcho equivalente a "muito" (ex: tri legal).', 'etimologia' => 'Gíria porto-alegrense/gaúcha.'],
            ['termo' => 'cusco', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Cachorro pequeno, cãozinho companheiro de lida.', 'etimologia' => 'Do quíchua quscu.'],
            ['termo' => 'peleia', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Luta, combate, disputa difícil ou desafio superado.', 'etimologia' => 'Regionalismo gaúcho.'],
            ['termo' => 'prenda', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Mulher gaúcha; companheira valorosa.', 'etimologia' => 'Tradição gauchesca.'],
            ['termo' => 'vivente', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Pessoa, ser humano, criatura vivente.', 'etimologia' => 'Regionalismo sulista.'],
            ['termo' => 'baita', 'pos' => 'adjetivo', 'regiao' => 'Sul', 'definicao' => 'Muito grande, enorme, formidável.', 'etimologia' => 'Regionalismo gaúcho/sulista.'],
            ['termo' => 'chinelagem', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Atitude deselegante, grosseria ou coisa malfeita.', 'etimologia' => 'Gíria sulista.'],
            ['termo' => 'piá', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Menino, rapaz jovem (típico no Paraná e Santa Catarina).', 'etimologia' => 'Do tupi piá (coração, filhote).'],
            ['termo' => 'magrão', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Sujeito, rapaz, camarada na gíria sulista.', 'etimologia' => 'Gíria gaúcha.'],
            ['termo' => 'fandango', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Baile típico gaúcho com música e dança tradicional.', 'etimologia' => 'Cultura gauchesca.'],
            ['termo' => 'gaudério', 'pos' => 'substantivo', 'regiao' => 'Sul', 'definicao' => 'Homem do campo livre e apegado aos costumes da tradição.', 'etimologia' => 'Regionalismo gaúcho.'],

            // NORTE (PA, AM, AC, RO, RR, AP, TO)
            ['termo' => 'égua', 'pos' => 'interjeição', 'regiao' => 'Norte', 'definicao' => 'Expressão universal nortista de espanto, admiração ou indignação.', 'etimologia' => 'Regionalismo nortista.'],
            ['termo' => 'carimbó', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Dança e ritmo musical paraense tradicional vibrante.', 'etimologia' => 'Do tupi curimbó.'],
            ['termo' => 'maninho', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Amigo próximo, irmão camarada no falar nortista.', 'etimologia' => 'Diminutivo de mano.'],
            ['termo' => 'curumim', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Menino indígena, criança alegre do Norte.', 'etimologia' => 'Do tupi kurumi.'],
            ['termo' => 'carapanã', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Mosquito ou pernilongo na Amazônia.', 'etimologia' => 'Do tupi carapanã.'],
            ['termo' => 'borimbora', 'pos' => 'interjeição', 'regiao' => 'Norte', 'definicao' => 'Vamos embora, apresse-se.', 'etimologia' => 'Regionalismo nortista.'],
            ['termo' => 'pavulagem', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Vaidade, exibicionismo alegre, ostentação inocente.', 'etimologia' => 'Regionalismo paraense.'],
            ['termo' => 'chibé', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Mistura de farinha d’água com água; comida tradicional.', 'etimologia' => 'Do tupi.'],
            ['termo' => 'banzeiro', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Onda formada nos rios amazônicos pela passagem de barcos.', 'etimologia' => 'Regionalismo amazônico.'],
            ['termo' => 'pororoca', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Encontro estrondoso das águas do rio com o mar.', 'etimologia' => 'Do tupi poro\'roka.'],
            ['termo' => 'tacacá', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Caldo quente paraense servido na cuia com tucupi e jambu.', 'etimologia' => 'Origem indígena.'],
            ['termo' => 'jambu', 'pos' => 'substantivo', 'regiao' => 'Norte', 'definicao' => 'Erva amazônica que adormece levemente os lábios na culinária.', 'etimologia' => 'Do tupi yambú.'],

            // CENTRO-OESTE (GO, MT, MS, DF)
            ['termo' => 'moagem', 'pos' => 'substantivo', 'regiao' => 'Centro-Oeste', 'definicao' => 'Frescura, enrolação ou drama desnecessário.', 'etimologia' => 'Gíria goiana e sertaneja.'],
            ['termo' => 'bruto', 'pos' => 'adjetivo', 'regiao' => 'Centro-Oeste', 'definicao' => 'Pessoa autêntica da lida rural, forte e determinada.', 'etimologia' => 'Uso popular sertanejo.'],
            ['termo' => 'curica', 'pos' => 'substantivo', 'regiao' => 'Centro-Oeste', 'definicao' => 'Menina pequena, garota ou ave típica.', 'etimologia' => 'Regionalismo do Centro-Oeste.'],
            ['termo' => 'tereré', 'pos' => 'substantivo', 'regiao' => 'Centro-Oeste', 'definicao' => 'Bebida fria tradicional feita com erva-mate e água gelada.', 'etimologia' => 'Do guarani.'],
            ['termo' => 'pequi', 'pos' => 'substantivo', 'regiao' => 'Centro-Oeste', 'definicao' => 'Fruto típico do cerrado de sabor e aroma marcantes.', 'etimologia' => 'Do tupi py-qui.'],
            ['termo' => 'modão', 'pos' => 'substantivo', 'regiao' => 'Centro-Oeste', 'definicao' => 'Música sertaneja clássica e emotiva tocada na viola caipira.', 'etimologia' => 'Termo musical sertanejo.'],
            ['termo' => 'comitiva', 'pos' => 'substantivo', 'regiao' => 'Centro-Oeste', 'definicao' => 'Grupo de peões que conduz o gado pelas estradas boiadeiras.', 'etimologia' => 'Tradição pantaneira e goiana.'],

            // MÚSICA, FUNK, TRAP, COMPOSIÇÃO E CULTURA POPULAR
            ['termo' => 'flow', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Fluidez e ritmo com que as rimas se encaixam na batida.', 'etimologia' => 'Termo do hip-hop / rap internacional.'],
            ['termo' => 'beat', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Batida rítmica que dá base instrumental à canção.', 'etimologia' => 'Termo da produção musical.'],
            ['termo' => 'punchline', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Verso de impacto que encerra uma rima com inteligência ou golpe verbal.', 'etimologia' => 'Termo da poesia do hip-hop.'],
            ['termo' => 'drip', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Estilo impecável, elegância marcante nas roupas e postura.', 'etimologia' => 'Gíria da cultura trap.'],
            ['termo' => 'placo', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Montante de dinheiro em cédulas; fartura financeira.', 'etimologia' => 'Gíria do funk ostentação.'],
            ['termo' => 'suingue', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Balanço rítmico envolvente característico da música brasileira.', 'etimologia' => 'Do inglês swing.'],
            ['termo' => 'sofrência', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Estilo lírico de dor de amor, saudade e paixão na música popular.', 'etimologia' => 'Fusão de sofrimento com carência.'],
            ['termo' => 'piseiro', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Vertente animada do forró marcada pelo teclado e passos marcados.', 'etimologia' => 'Derivado de pisada.'],
            ['termo' => 'arrocha', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Gênero musical e dança sensual e romântica nascida na Bahia.', 'etimologia' => 'Regionalismo baiano.'],
            ['termo' => 'brega', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Estilo musical romântico e popular de grande apelo emotivo.', 'etimologia' => 'Cultura musical brasileira.'],
            ['termo' => 'batidão', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Batida forte e contagiante do funk ou forró eletrônico.', 'etimologia' => 'Gíria musical urbana.'],
            ['termo' => 'furdunço', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Festa animada, agitação alegre ou grande confusão festiva.', 'etimologia' => 'Uso popular brasileiro.'],
            ['termo' => 'muvuca', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Aglomeração barulhenta e animada de pessoas; confusão alegre.', 'etimologia' => 'Gíria popular.'],
            ['termo' => 'fofoca', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Comentário ou notícia indiscreta sobre a vida alheia.', 'etimologia' => 'Origem banto.'],
            ['termo' => 'fuxico', 'pos' => 'substantivo', 'regiao' => 'Nordeste', 'definicao' => 'Mexerico, intriga ou pequena fofoca; também artefato de costura.', 'etimologia' => 'Regionalismo nordestino.'],
            ['termo' => 'migué', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Desculpa esfarrapada, fingimento para enganar ou escapar de algo.', 'etimologia' => 'Gíria brasileira.'],
            ['termo' => 'perrengue', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Aperto financeiro, situação embaraçosa ou dificuldade temporária.', 'etimologia' => 'Gíria brasileira.'],
            ['termo' => 'grana', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Dinheiro, recursos financeiros.', 'etimologia' => 'Gíria popular urbana.'],
            ['termo' => 'bufunfa', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Dinheiro em grande quantidade.', 'etimologia' => 'Gíria popular.'],
            ['termo' => 'tutu', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Dinheiro (na gíria popular); ou prato típico de feijão.', 'etimologia' => 'Uso popular.'],
            ['termo' => 'cascalho', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Dinheiro miúdo ou recursos monetários.', 'etimologia' => 'Gíria urbana.'],
            ['termo' => 'zoeira', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Brincadeira, gozação divertida entre amigos.', 'etimologia' => 'Gíria brasileira.'],
            ['termo' => 'rolê', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Passeio, volta com amigos ou diversão noturna.', 'etimologia' => 'Gíria paulistana.'],
            ['termo' => 'breja', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Cerveja gelada compartilhada entre amigos.', 'etimologia' => 'Aférese de cerveja.'],
            ['termo' => 'boteco', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Pequeno bar popular de petiscos, música e convivência.', 'etimologia' => 'Derivado de botequim.'],
            ['termo' => 'pinga', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Aguardente de cana, cachaça tradicional brasileira.', 'etimologia' => 'Uso popular brasileiro.'],
            ['termo' => 'birita', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Bebida alcoólica popular.', 'etimologia' => 'Gíria urbana.'],
            ['termo' => 'goró', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Bebida alcoólica; cachaça ou cerveja.', 'etimologia' => 'Gíria urbana.'],
            ['termo' => 'ressaca', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Mal-estar físico após excesso de bebida festiva.', 'etimologia' => 'Uso popular.'],
            ['termo' => 'porre', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Estado de embriaguez; ou pessoa excessivamente chata.', 'etimologia' => 'Gíria brasileira.'],
            ['termo' => 'bacana', 'pos' => 'adjetivo', 'regiao' => 'Geral', 'definicao' => 'Muito bom, agradável, generoso e elegante.', 'etimologia' => 'Gíria brasileira clássica.'],
            ['termo' => 'chique', 'pos' => 'adjetivo', 'regiao' => 'Geral', 'definicao' => 'Elegante, refinado, distinto.', 'etimologia' => 'Do francês chic.'],
            ['termo' => 'furada', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Negócio ou compromisso ruim que traz prejuízo ou decepção.', 'etimologia' => 'Gíria urbana.'],
            ['termo' => 'bronca', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Repreensão séria; ou problema complexo para resolver.', 'etimologia' => 'Uso popular.'],
            ['termo' => 'caipira', 'pos' => 'substantivo', 'regiao' => 'Centro-Oeste', 'definicao' => 'Habitante rural autêntico do interior do Brasil.', 'etimologia' => 'Do tupi caipora.'],
            ['termo' => 'malandragem', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Astúcia, ginga e malícia saudável para driblar as adversidades.', 'etimologia' => 'Cultura do samba carioca.'],
            ['termo' => 'malandro', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Pessoa esperta, astuta e elegante da boemia tradicional.', 'etimologia' => 'Cultura carioca/samba.'],
            ['termo' => 'craque', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Pessoa de talento excepcional em sua arte ou esporte.', 'etimologia' => 'Do inglês crack.'],
            ['termo' => 'golaço', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Gol espetacular; grande acerto ou triunfo na vida.', 'etimologia' => 'Futebol e cultura popular.'],
            ['termo' => 'drible', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Manobra ágil para contornar um obstáculo ou adversário.', 'etimologia' => 'Do inglês dribble.'],
            ['termo' => 'pagodeiro', 'pos' => 'substantivo', 'regiao' => 'Sudeste', 'definicao' => 'Amante, cantor ou instrumentista de samba e pagode.', 'etimologia' => 'Cultura do samba.'],
            ['termo' => 'farofeiro', 'pos' => 'substantivo', 'regiao' => 'Geral', 'definicao' => 'Pessoa animada que leva comida para praia ou faz festa barulhenta.', 'etimologia' => 'Uso popular brasileiro.'],
        ];

        // Carrega também os verbetes dos 10 estados do repositório
        $states = [
            'BA' => 'Nordeste', 'CE' => 'Nordeste', 'PE' => 'Nordeste', 'PA' => 'Norte',
            'RJ' => 'Sudeste', 'SP' => 'Sudeste', 'MG' => 'Sudeste', 'ES' => 'Sudeste',
            'RS' => 'Sul', 'GO' => 'Centro-Oeste'
        ];

        foreach ($states as $st => $reg) {
            $url = "https://raw.githubusercontent.com/leonardobissoli/girias/main/skill/estados/{$st}.md";
            try {
                $txt = @file_get_contents($url);
                if (!$txt) continue;

                $lines = explode("\n", $txt);
                $inLexico = false;
                foreach ($lines as $line) {
                    $line = trim($line);
                    if (strpos($line, '## Léxico') !== false) {
                        $inLexico = true;
                        continue;
                    }
                    if (!$inLexico) continue;
                    if (strpos($line, '|') === 0) {
                        $cols = array_map('trim', explode('|', trim($line, '|')));
                        if (count($cols) >= 3 && $cols[0] !== 'Expressão' && strpos($cols[0], '---') === false) {
                            $termos = explode('/', $cols[0]);
                            foreach ($termos as $t) {
                                $tClean = mb_strtolower(trim($t), 'UTF-8');
                                $tClean = preg_replace('/^se\\s+/u', '', $tClean);
                                $tClean = preg_replace('/\\s*\\(.*?\\)/u', '', $tClean);
                                if ($tClean !== '' && mb_strlen($tClean, 'UTF-8') >= 3 && strpos($tClean, ' ') === false) {
                                    $baseList[] = [
                                        'termo' => $tClean,
                                        'pos' => 'substantivo',
                                        'regiao' => $reg,
                                        'definicao' => $cols[1] . '. ' . ($cols[2] ? "Exemplo: \"{$cols[2]}\"" : ''),
                                        'etimologia' => "Gíria / expressão regional ({$reg} - {$st})."
                                    ];
                                }
                            }
                        }
                    }
                }
            } catch (\Throwable $e) {}
        }

        return $baseList;
    }

    /**
     * Pares de antônimos fundamentais para o grafo semântico.
     */
    protected function getCoreAntonymPairs(): array
    {
        return [
            ['gostar', 'odiar'], ['gostar', 'detestar'], ['gostar', 'desgostar'], ['gostar', 'abominar'],
            ['amar', 'odiar'], ['amar', 'detestar'], ['amar', 'desamar'], ['amar', 'desprezar'],
            ['alegria', 'tristeza'], ['alegria', 'pesar'], ['alegria', 'desânimo'], ['alegria', 'dor'],
            ['feliz', 'triste'], ['feliz', 'infeliz'], ['feliz', 'desconsolado'],
            ['bom', 'mau'], ['bom', 'ruim'], ['bom', 'pessimo'],
            ['bem', 'mal'], ['beleza', 'feiura'], ['belo', 'feio'], ['bonito', 'feio'],
            ['alto', 'baixo'], ['grande', 'pequeno'], ['forte', 'fraco'], ['rico', 'pobre'],
            ['quente', 'frio'], ['novo', 'velho'], ['novo', 'antigo'], ['jovem', 'idoso'],
            ['claro', 'escuro'], ['luz', 'escuridão'], ['luz', 'trevas'], ['luz', 'sombra'],
            ['vida', 'morte'], ['viver', 'morrer'], ['nascer', 'morrer'],
            ['paz', 'guerra'], ['paz', 'conflito'], ['paz', 'luta'],
            ['amor', 'ódio'], ['amor', 'desamor'], ['amor', 'rancor'], ['amor', 'aversão'],
            ['doce', 'amargo'], ['doce', 'azedo'], ['fácil', 'difícil'],
            ['cedo', 'tarde'], ['perto', 'longe'], ['sim', 'não'],
            ['verdade', 'mentira'], ['coragem', 'medo'], ['coragem', 'covardia'],
            ['amigo', 'inimigo'], ['abrir', 'fechar'], ['entrar', 'sair'],
            ['subir', 'descer'], ['começar', 'terminar'], ['começar', 'acabar'],
            ['ganhar', 'perder'], ['comprar', 'vender'], ['dar', 'receber'],
            ['lembrar', 'esquecer'], ['construir', 'destruir'], ['unir', 'separar'],
            ['calmo', 'agitado'], ['calmo', 'nervoso'], ['seco', 'molhado'],
            ['pesado', 'leve'], ['duro', 'mole'], ['largo', 'estreito'],
            ['rápido', 'lento'], ['paciente', 'impaciente'], ['justo', 'injusto'],
            ['inteligente', 'burro'], ['inteligente', 'tolo'], ['presente', 'ausente'],
            ['visível', 'invisível'], ['possível', 'impossível'], ['capaz', 'incapaz'],
            ['fiel', 'infiel'], ['sincero', 'falso'], ['esperança', 'desespero'],
            ['certeza', 'dúvida'], ['vitória', 'derrota'], ['sucesso', 'fracasso'],
            ['sorte', 'azar'], ['silêncio', 'barulho'], ['silêncio', 'ruído'],
            ['ordem', 'desordem'], ['ordem', 'caos'], ['liberdade', 'prisão'],
            ['saúde', 'doença'], ['força', 'fraqueza'], ['calor', 'frio'],
            ['rir', 'chorar'], ['acender', 'apagar'], ['limpar', 'sujar'],
            ['acertar', 'errar'], ['aceitar', 'recusar'], ['aparecer', 'desaparecer'],
            ['adormecer', 'acordar'], ['cheio', 'vazio'], ['dia', 'noite'],
        ];
    }
}
