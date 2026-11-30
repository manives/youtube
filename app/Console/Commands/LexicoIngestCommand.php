<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Models\LexLema;
use App\Models\LexFlexao;
use App\Services\Linguistica\PhoneticEngineService;
use App\Services\Linguistica\LexicoSeedData;

class LexicoIngestCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lexico:ingest {--source=all : Fonte de dados (all, dicionario_aberto, openwordnet, delaf, regionalismos, classes_fechadas, adverbios)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Ingestão e indexação do léxico poético, fonética de rimas e relações semânticas do TopRimas';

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
        DB::disableQueryLog();
        $source = $this->option('source') ?: 'all';

        $this->info("Iniciando pipeline de ingestão léxica [Fonte: {$source}]...");

        $runAll = $source === 'all';

        if ($runAll || $source === 'dicionario_aberto' || $source === 'regionalismos') {
            $this->ingestLemas($source);
        }

        if ($runAll || $source === 'openwordnet') {
            $this->ingestRelacoesSemanticas();
        }

        if ($runAll || $source === 'delaf') {
            $this->ingestFlexoes();
        }

        if ($runAll || $source === 'dicionario_aberto' || $source === 'completo') {
            $this->ingestDicionarioCompleto();
        }

        if ($runAll || $source === 'classes_fechadas' || $source === 'adverbios') {
            $this->call('lexico:ingest-fontes', ['--source' => $source === 'adverbios' ? 'adverbios' : 'classes_fechadas']);
        }

        if ($runAll || $source === 'definitions' || $source === 'dicionario_aberto') {
            $this->call('lexico:enrich-definitions');
        }

        $this->info("✅ Ingestão léxica concluída com sucesso!");
        return Command::SUCCESS;
    }

    /**
     * Ingestão de lemas canônicos e regionalismos no lex_lemas.
     */
    protected function ingestLemas(string $source): void
    {
        $this->comment("Processando lemas canônicos...");
        $lemas = LexicoSeedData::getLemas();

        if ($source === 'regionalismos') {
            $lemas = array_filter($lemas, fn($l) => $l['is_coloquial']);
        } elseif ($source === 'dicionario_aberto') {
            $lemas = array_filter($lemas, fn($l) => !$l['is_coloquial']);
        }

        $chunks = array_chunk($lemas, 500);
        $total = 0;

        foreach ($chunks as $chunk) {
            DB::transaction(function () use ($chunk, &$total) {
                foreach ($chunk as $item) {
                    LexLema::updateOrCreate(
                        ['termo' => $item['termo']],
                        [
                            'pos' => $item['pos'],
                            'regiao' => $item['regiao'],
                            'is_coloquial' => $item['is_coloquial'],
                            'definicao' => $item['definicao'],
                            'etimologia' => $item['etimologia'],
                        ]
                    );
                    $total++;
                }
            });
        }

        $this->info("→ {$total} lemas inseridos/atualizados.");
    }

    /**
     * Ingestão de relações semânticas bidirecionais (sinônimos e antônimos).
     */
    protected function ingestRelacoesSemanticas(): void
    {
        $this->comment("Processando relações semânticas canônicas e tesauro...");
        $lemasMap = LexLema::pluck('id', 'termo')->toArray();
        $total = 0;

        // 1. Ingestão de relações semânticas de LexicoSeedData
        $relacoes = LexicoSeedData::getRelacoes();
        $batch = [];

        foreach ($relacoes as $rel) {
            $origemId = $lemasMap[$rel['origem']] ?? null;
            $destinoId = $lemasMap[$rel['destino']] ?? null;

            if ($origemId && $destinoId && $origemId !== $destinoId) {
                $batch[] = [
                    'lema_origem_id' => $origemId,
                    'lema_destino_id' => $destinoId,
                    'tipo_relacao' => $rel['tipo'],
                ];
                $batch[] = [
                    'lema_origem_id' => $destinoId,
                    'lema_destino_id' => $origemId,
                    'tipo_relacao' => $rel['tipo'],
                ];
                $total += 2;
            }
        }

        if (!empty($batch)) {
            foreach (array_chunk($batch, 1000) as $chunk) {
                DB::table('lex_relacoes_semanticas')->insertOrIgnore($chunk);
            }
        }
        $this->info("→ {$total} relações canônicas registradas.");

        // 2. Antônimos Morfológicos (prefixos des- e in-/im-)
        $this->comment("Indexando antônimos morfológicos (prefixos des-, in-, im-)...");
        $morphBatch = [];
        $morphCount = 0;

        foreach ($lemasMap as $termo => $id) {
            // Prefixo des- (ex: gostar / desgostar, amar / desamar, obedecer / desobedecer)
            if (str_starts_with($termo, 'des') && mb_strlen($termo) > 4) {
                $base = mb_substr($termo, 3);
                if (isset($lemasMap[$base]) && $lemasMap[$base] !== $id) {
                    $baseId = $lemasMap[$base];
                    $morphBatch[] = ['lema_origem_id' => $id, 'lema_destino_id' => $baseId, 'tipo_relacao' => 'antonimo'];
                    $morphBatch[] = ['lema_origem_id' => $baseId, 'lema_destino_id' => $id, 'tipo_relacao' => 'antonimo'];
                    $morphCount += 2;
                }
            }

            // Prefixos in- / im- (ex: feliz / infeliz, perfeito / imperfeito)
            if ((str_starts_with($termo, 'in') || str_starts_with($termo, 'im')) && mb_strlen($termo) > 3) {
                $base = mb_substr($termo, 2);
                if (isset($lemasMap[$base]) && $lemasMap[$base] !== $id) {
                    $baseId = $lemasMap[$base];
                    $morphBatch[] = ['lema_origem_id' => $id, 'lema_destino_id' => $baseId, 'tipo_relacao' => 'antonimo'];
                    $morphBatch[] = ['lema_origem_id' => $baseId, 'lema_destino_id' => $id, 'tipo_relacao' => 'antonimo'];
                    $morphCount += 2;
                }
            }

            if (count($morphBatch) >= 2000) {
                DB::table('lex_relacoes_semanticas')->insertOrIgnore($morphBatch);
                $morphBatch = [];
            }
        }

        if (!empty($morphBatch)) {
            DB::table('lex_relacoes_semanticas')->insertOrIgnore($morphBatch);
        }
        $this->info("→ {$morphCount} antônimos morfológicos registrados.");

        // 3. Ingestão do Tesauro DicSin (se o arquivo th_pt_BR.dat estiver disponível)
        $thesaurusPath = storage_path('app/lexico/th_pt_BR.dat');
        if (file_exists($thesaurusPath)) {
            $this->comment("Ingerindo sinônimos do Tesauro DicSin...");
            $handle = fopen($thesaurusPath, 'r');
            $synBatch = [];
            $synCount = 0;
            $currentHead = null;

            if ($handle) {
                while (($line = fgets($handle)) !== false) {
                    $line = trim($line);
                    if (empty($line)) continue;

                    if (str_contains($line, '|') && !str_starts_with($line, '(')) {
                        $currentHead = mb_strtolower(explode('|', $line)[0], 'UTF-8');
                    } elseif ($currentHead && str_starts_with($line, '(Sinônimo)')) {
                        $headId = $lemasMap[$currentHead] ?? null;
                        if (!$headId) continue;

                        $parts = explode('|', $line);
                        // pular marcador e significado
                        for ($i = 2; $i < count($parts); $i++) {
                            $syn = mb_strtolower(trim($parts[$i]), 'UTF-8');
                            if ($syn && $syn !== $currentHead && !str_contains($syn, ' ') && isset($lemasMap[$syn])) {
                                $synId = $lemasMap[$syn];
                                if ($synId !== $headId) {
                                    $synBatch[] = ['lema_origem_id' => $headId, 'lema_destino_id' => $synId, 'tipo_relacao' => 'sinonimo'];
                                    $synBatch[] = ['lema_origem_id' => $synId, 'lema_destino_id' => $headId, 'tipo_relacao' => 'sinonimo'];
                                    $synCount += 2;
                                }
                            }
                        }

                        if (count($synBatch) >= 3000) {
                            DB::table('lex_relacoes_semanticas')->insertOrIgnore($synBatch);
                            $synBatch = [];
                        }
                    }
                }
                fclose($handle);

                if (!empty($synBatch)) {
                    DB::table('lex_relacoes_semanticas')->insertOrIgnore($synBatch);
                }
                $this->info("→ {$synCount} sinônimos do Tesauro registrados.");
            }
        }
    }

    /**
     * Ingestão e cálculo fonético de flexões nominais e verbais (DELAF/Unitex).
     */
    protected function ingestFlexoes(): void
    {
        $this->comment("Processando e indexando flexões nominais e conjugações verbais...");
        $lemas = LexLema::all();
        $flexoesData = [];

        foreach ($lemas as $lema) {
            $variantes = $this->gerarVariantesFlexionadas($lema);

            foreach ($variantes as $v) {
                $termoFlexionado = $v['termo'];
                $termoLimpo = $this->engine->limparTermo($termoFlexionado);
                $rimaPerfeita = $this->engine->extrairRima($termoFlexionado);
                $rimaAproximada = $this->engine->extrairRimaAproximada($termoFlexionado);
                $rimaToante = $this->engine->extrairRimaToante($termoFlexionado);
                $silabasQtd = $this->engine->contarSilabasPoeticas($termoFlexionado);

                $flexoesData[] = [
                    'lema_id' => $lema->id,
                    'termo_flexionado' => $termoFlexionado,
                    'termo_limpo' => $termoLimpo,
                    'fonetica_rima' => $rimaPerfeita,
                    'fonetica_aproximada' => $rimaAproximada,
                    'fonetica_toante' => $rimaToante,
                    'silabas_qtd' => $silabasQtd,
                    'info_gramatical' => $v['info'],
                ];
            }
        }

        // Inserção em lotes de até 1.000 itens
        $chunks = array_chunk($flexoesData, 1000);
        $total = 0;

        foreach ($chunks as $chunk) {
            DB::transaction(function () use ($chunk, &$total) {
                foreach ($chunk as $row) {
                    LexFlexao::updateOrCreate(
                        [
                            'lema_id' => $row['lema_id'],
                            'termo_flexionado' => $row['termo_flexionado'],
                        ],
                        $row
                    );
                    $total++;
                }
            });
        }

        $this->info("→ {$total} formas flexionadas indexadas com fonética e métrica.");
    }

    /**
     * Gera formas flexionadas (plurais, femininos, tempos verbais) para cada lema.
     */
    protected function gerarVariantesFlexionadas(LexLema $lema): array
    {
        $t = $lema->termo;
        $pos = $lema->pos;
        $variantes = [];

        // 1. Forma canônica fundamental
        $variantes[] = ['termo' => $t, 'info' => 'forma canônica'];

        // 2. Conjugação verbal se for verbo (ex: amar, cantar, sonhar, chorar, falar, dançar, voar, lembrar...)
        if ($pos === 'verbo' || preg_match('/[aeiou]r$/u', $t)) {
            $radical = mb_substr($t, 0, -2, 'UTF-8');
            $vogalTema = mb_substr($t, -2, 1, 'UTF-8');

            if ($vogalTema === 'a') {
                // Verbos em -ar (ex: amar, cantar, sonhar)
                $sufixos = [
                    'o' => 'presente do indicativo (1ª sing.)',
                    'a' => 'presente do indicativo (3ª sing.)',
                    'am' => 'presente do indicativo (3ª pl.)',
                    'amos' => 'presente do indicativo (1ª pl.)',
                    'ei' => 'pretérito perfeito (1ª sing.)',
                    'ou' => 'pretérito perfeito (3ª sing.)',
                    'aram' => 'pretérito perfeito (3ª pl.)',
                    'ará' => 'futuro do presente (3ª sing.)',
                    'arão' => 'futuro do presente (3ª pl.)',
                    'aria' => 'futuro do pretérito (1ª/3ª sing.)',
                    'ariam' => 'futuro do pretérito (3ª pl.)',
                    'ava' => 'pretérito imperfeito (1ª/3ª sing.)',
                    'avam' => 'pretérito imperfeito (3ª pl.)',
                    'ando' => 'gerúndio',
                    'ado' => 'particípio (masc. sing.)',
                    'ada' => 'particípio (fem. sing.)',
                    'ados' => 'particípio (masc. pl.)',
                    'adas' => 'particípio (fem. pl.)',
                ];
                foreach ($sufixos as $suf => $info) {
                    $variantes[] = ['termo' => $radical . $suf, 'info' => $info];
                }
            } elseif ($vogalTema === 'e') {
                // Verbos em -er (ex: viver, querer)
                $sufixos = [
                    'o' => 'presente do indicativo (1ª sing.)',
                    'e' => 'presente do indicativo (3ª sing.)',
                    'em' => 'presente do indicativo (3ª pl.)',
                    'emos' => 'presente do indicativo (1ª pl.)',
                    'i' => 'pretérito perfeito (1ª sing.)',
                    'eu' => 'pretérito perfeito (3ª sing.)',
                    'eram' => 'pretérito perfeito (3ª pl.)',
                    'erá' => 'futuro do presente (3ª sing.)',
                    'erão' => 'futuro do presente (3ª pl.)',
                    'eria' => 'futuro do pretérito (1ª/3ª sing.)',
                    'endo' => 'gerúndio',
                    'ido' => 'particípio (masc. sing.)',
                ];
                foreach ($sufixos as $suf => $info) {
                    $variantes[] = ['termo' => $radical . $suf, 'info' => $info];
                }
            } elseif ($vogalTema === 'i') {
                // Verbos em -ir (ex: partir, sorrir, sentir)
                $sufixos = [
                    'o' => 'presente do indicativo (1ª sing.)',
                    'e' => 'presente do indicativo (3ª sing.)',
                    'em' => 'presente do indicativo (3ª pl.)',
                    'imos' => 'presente do indicativo (1ª pl.)',
                    'i' => 'pretérito perfeito (1ª sing.)',
                    'iu' => 'pretérito perfeito (3ª sing.)',
                    'iram' => 'pretérito perfeito (3ª pl.)',
                    'irá' => 'futuro do presente (3ª sing.)',
                    'irão' => 'futuro do presente (3ª pl.)',
                    'iria' => 'futuro do pretérito (1ª/3ª sing.)',
                    'indo' => 'gerúndio',
                    'ido' => 'particípio (masc. sing.)',
                ];
                foreach ($sufixos as $suf => $info) {
                    $variantes[] = ['termo' => $radical . $suf, 'info' => $info];
                }
            }
        } else {
            // Substantivos e Adjetivos (Plurais e femininos)
            if (preg_match('/ão$/u', $t)) {
                $base = mb_substr($t, 0, -2, 'UTF-8');
                $variantes[] = ['termo' => $base . 'ões', 'info' => 'plural'];
                $variantes[] = ['termo' => $base . 'ãozinho', 'info' => 'diminutivo'];
            } elseif (preg_match('/[aeiou]$/u', $t)) {
                $variantes[] = ['termo' => $t . 's', 'info' => 'plural'];
                // Se termina em o, gera feminino em a se aplicável
                if (preg_match('/o$/u', $t)) {
                    $fem = mb_substr($t, 0, -1, 'UTF-8') . 'a';
                    $variantes[] = ['termo' => $fem, 'info' => 'feminino'];
                    $variantes[] = ['termo' => $fem . 's', 'info' => 'feminino plural'];
                }
            } elseif (preg_match('/[rz]$/u', $t)) {
                $variantes[] = ['termo' => $t . 'es', 'info' => 'plural'];
            } elseif (preg_match('/l$/u', $t)) {
                $base = mb_substr($t, 0, -1, 'UTF-8');
                $variantes[] = ['termo' => $base . 'is', 'info' => 'plural'];
            }
        }

        // Elimina duplicados
        $unique = [];
        $res = [];
        foreach ($variantes as $item) {
            if (!isset($unique[$item['termo']])) {
                $unique[$item['termo']] = true;
                $res[] = $item;
            }
        }

        return $res;
    }

    /**
     * Ingestão em larga escala do acervo do Dicionário e vocabulário poético PT-BR.
     */
    protected function ingestDicionarioCompleto(): void
    {
        $this->comment("Processando acervo amplo do vocabulário poético da língua portuguesa...");

        $storageDir = storage_path('app/lexico');
        if (!is_dir($storageDir)) {
            mkdir($storageDir, 0755, true);
        }

        $uspFile = "{$storageDir}/usp_lexico.txt";
        $dictFile = "{$storageDir}/dicionario_ptbr.txt";
        $freqFile = "{$storageDir}/pt_br_50k.txt";

        // Download caso não existam
        if (!file_exists($freqFile)) {
            $this->info("Baixando frequência de termos PT-BR...");
            @file_put_contents($freqFile, file_get_contents("https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/pt_br/pt_br_50k.txt"));
        }
        if (!file_exists($dictFile)) {
            $this->info("Baixando Dicionário base PT-BR...");
            @file_put_contents($dictFile, file_get_contents("https://raw.githubusercontent.com/silviotamaso/PTBR-dic/master/dicionario_PTBR_silviotamaso.txt"));
        }
        if (!file_exists($uspFile)) {
            $this->info("Baixando acervo léxico USP PT-BR...");
            @file_put_contents($uspFile, file_get_contents("https://raw.githubusercontent.com/fserb/pt-br/master/lexico"));
        }

        $uspSet = [];
        if (file_exists($uspFile)) {
            $lines = file($uspFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            foreach ($lines as $line) {
                $w = mb_strtolower(trim($line), 'UTF-8');
                if (mb_strlen($w, 'UTF-8') >= 2) {
                    $uspSet[$w] = true;
                }
            }
        }

        $dictSet = [];
        if (file_exists($dictFile)) {
            $lines = file($dictFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            foreach ($lines as $line) {
                $w = mb_strtolower(trim($line), 'UTF-8');
                if (mb_strlen($w, 'UTF-8') >= 2) {
                    $dictSet[$w] = true;
                }
            }
        }

        $palavrasSelecionadas = [];
        $seen = [];

        // 1. Prioridade: Dicionário base
        foreach (array_keys($dictSet) as $w) {
            if (!isset($seen[$w]) && preg_match('/^[a-záàâãéêíóôõúüç]+$/u', $w)) {
                $palavrasSelecionadas[] = $w;
                $seen[$w] = true;
            }
        }

        // 2. Frequência: 35.000 termos mais frequentes que constem no acervo
        if (file_exists($freqFile)) {
            $handle = fopen($freqFile, 'r');
            if ($handle) {
                $count = 0;
                while (($line = fgets($handle)) !== false && $count < 35000) {
                    $parts = preg_split('/\s+/', trim($line));
                    if (!empty($parts[0])) {
                        $w = mb_strtolower($parts[0], 'UTF-8');
                        if (!isset($seen[$w]) && isset($uspSet[$w]) && preg_match('/^[a-záàâãéêíóôõúüç]+$/u', $w)) {
                            $palavrasSelecionadas[] = $w;
                            $seen[$w] = true;
                            $count++;
                        }
                    }
                }
                fclose($handle);
            }
        }

        // 3. Sufixos poéticos ricos (garantir todas as terminações de rima do português)
        $poeticRegex = '/(im|in|uz|or|ar|er|ir|ão|ões|eito|ejo|ento|al|el|il|ol|ul|ez|oz|az|ante|ente|oso|osa|ura|inho|inha|ada|ado|ida|ido|eira|eiro|agem|ança|ença|ema|ena|eta|eto|ita|ito|ota|oto|ina|ino|ela|elo|ama|amo|ume|ude|eza|ice|oite|oito|ote|ota|ogo|oga|acha|acho|alha|alho|elha|elho|olha|olho|ulha|ulho)$/u';
        foreach (array_keys($uspSet) as $w) {
            if (!isset($seen[$w]) && preg_match($poeticRegex, $w) && preg_match('/^[a-záàâãéêíóôõúüç]+$/u', $w)) {
                if (mb_strlen($w, 'UTF-8') <= 16 && mb_strlen($w, 'UTF-8') >= 3) {
                    $palavrasSelecionadas[] = $w;
                    $seen[$w] = true;
                    if (count($palavrasSelecionadas) >= 75000) break;
                }
            }
        }

        $totalPalavras = count($palavrasSelecionadas);
        $this->info("→ {$totalPalavras} vocábulos selecionados para indexação fonética.");

        // Inserção em lotes dos Lemas correspondentes
        $chunkSize = 2000;
        $wordChunks = array_chunk($palavrasSelecionadas, $chunkSize);

        $this->comment("Indexando lemas e categorizando gramaticalmente...");
        foreach ($wordChunks as $chunk) {
            $lemasInsert = [];
            foreach ($chunk as $w) {
                $pos = 'substantivo';
                if (preg_match('/(ar|er|ir)$/u', $w)) $pos = 'verbo';
                elseif (preg_match('/mente$/u', $w)) $pos = 'advérbio';
                elseif (preg_match('/(oso|osa|vel|ivo|iva|ado|ada|ido|ida)$/u', $w)) $pos = 'adjetivo';

                $lemasInsert[] = [
                    'termo' => $w,
                    'pos' => $pos,
                    'regiao' => 'Geral',
                    'is_coloquial' => false,
                    'definicao' => null,
                    'etimologia' => null
                ];
            }
            DB::table('lex_lemas')->insertOrIgnore($lemasInsert);
        }

        // Inserção em lotes das Flexões com Fonética e Métrica
        $this->comment("Calculando fonética perfeita, toante e métrica poética...");
        $totalFlexoes = 0;

        foreach ($wordChunks as $chunk) {
            $lemasMap = DB::table('lex_lemas')
                ->whereIn('termo', $chunk)
                ->pluck('id', 'termo');

            $flexoesInsert = [];
            foreach ($chunk as $w) {
                if (!isset($lemasMap[$w])) continue;

                $termoLimpo = $this->engine->limparTermo($w);
                $rimaPerfeita = $this->engine->extrairRima($w);
                $rimaToante = $this->engine->extrairRimaToante($w);
                $silabas = $this->engine->contarSilabasPoeticas($w);

                $flexoesInsert[] = [
                    'lema_id' => $lemasMap[$w],
                    'termo_flexionado' => $w,
                    'termo_limpo' => $termoLimpo,
                    'fonetica_rima' => $rimaPerfeita,
                    'fonetica_toante' => $rimaToante,
                    'silabas_qtd' => $silabas,
                    'info_gramatical' => 'forma canônica'
                ];
            }

            if (!empty($flexoesInsert)) {
                DB::table('lex_flexoes')->insertOrIgnore($flexoesInsert);
                $totalFlexoes += count($flexoesInsert);
            }
        }

        $this->info("→ {$totalFlexoes} formas fonéticas adicionais indexadas com sucesso.");
    }
}
