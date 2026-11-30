<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Services\Linguistica\PhoneticEngineService;
use App\Services\Linguistica\ExpressoesSeedData;

class LexicoIngestExpressoesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lexico:ingest-expressoes 
                            {--source=all : Fonte para ingestão (all, wikcionario, parseme, dialetus, mapa, proverbios, girias_rua, seed, file)} 
                            {--file= : Caminho para dump JSON ou CSV com expressões} 
                            {--limit=0 : Limite máximo de registros por fonte (0 = sem limite)} 
                            {--truncate : Limpa a tabela lex_expressoes antes da ingestão}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Ingestão e indexação massiva de expressões idiomáticas, locuções, gírias e provérbios no TopRimas';

    protected PhoneticEngineService $engine;
    protected string $cacheDir;

    public function __construct(PhoneticEngineService $engine)
    {
        parent::__construct();
        $this->engine = $engine;
        $this->cacheDir = storage_path('app/lexico/cache');
        if (!is_dir($this->cacheDir)) {
            @mkdir($this->cacheDir, 0755, true);
        }
    }

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        DB::disableQueryLog();

        if ($this->option('truncate')) {
            $this->warn('Truncando tabela lex_expressoes...');
            DB::table('lex_expressoes')->truncate();
        }

        $source = strtolower($this->option('source') ?: 'all');
        $limit = (int) $this->option('limit');
        $filePath = $this->option('file');

        $this->info("=== Iniciando Ingestão de Expressões e Gírias [Fonte: {$source}] ===");

        $totalGeral = 0;

        // 1. Arquivo manual específico (--file=)
        if ($filePath || $source === 'file') {
            if ($filePath && file_exists($filePath)) {
                $totalGeral += $this->ingestFromFile($filePath, $limit);
            } else {
                $this->error("Arquivo não informado ou inexistente: {$filePath}");
            }
            $this->reportSummary($totalGeral);
            return 0;
        }

        // 2. Acervo Nativo Curado (ExpressoesSeedData)
        if ($source === 'all' || $source === 'seed') {
            $totalGeral += $this->ingestSeed($limit);
        }

        // 3. Dialetus Regional (20 Dialetos de todo o Brasil)
        if ($source === 'all' || $source === 'dialetus') {
            $totalGeral += $this->ingestDialetus($limit);
        }

        // 4. Mapa Interativo de Gírias (27 Estados Brasileiros)
        if ($source === 'all' || $source === 'mapa') {
            $totalGeral += $this->ingestMapaGirias($limit);
        }

        // 5. Gírias Urbanas e de Rua (kvnol)
        if ($source === 'all' || $source === 'girias_rua') {
            $totalGeral += $this->ingestGiriasRua($limit);
        }

        // 6. Provérbios e Ditados Populares (5.422 provérbios tradicionais)
        if ($source === 'all' || $source === 'proverbios') {
            $totalGeral += $this->ingestProverbios($limit);
        }

        // 7. PARSEME-PT (USP / NILC - Verbal Multiword Expressions)
        if ($source === 'all' || $source === 'parseme') {
            $totalGeral += $this->ingestParseme($limit);
        }

        // 8. Wikcionário PT (Categorias de Locuções, Expressões e Gírias)
        if ($source === 'all' || $source === 'wikcionario') {
            $totalGeral += $this->ingestWikcionario($limit);
        }

        $this->reportSummary($totalGeral);
        return 0;
    }

    /**
     * Ingestão a partir do acervo curado nativo.
     */
    protected function ingestSeed(int $limit): int
    {
        $this->line('<fg=cyan>➜ Ingerindo Acervo Curado Nativo (ExpressoesSeedData)...</>');
        $records = ExpressoesSeedData::getSeedData();
        if ($limit > 0) {
            $records = array_slice($records, 0, $limit);
        }

        $batch = [];
        $count = 0;
        foreach ($records as $item) {
            $record = $this->prepareRecord(
                $item['expressao'] ?? '',
                $item['significado'] ?? null,
                $item['exemplo_uso'] ?? null,
                $item['tipo'] ?? 'idiomatica',
                $item['regiao'] ?? 'Geral'
            );

            if ($record) {
                $batch[] = $record;
                if (count($batch) >= 500) {
                    $count += $this->insertBatch($batch);
                }
            }
        }
        $count += $this->insertBatch($batch);
        $this->info("✓ Inseridos {$count} registros do acervo curado nativo.");
        return $count;
    }

    /**
     * Ingestão de Dialetus Regional (20 dialetos estaduais).
     */
    protected function ingestDialetus(int $limit): int
    {
        $this->line('<fg=cyan>➜ Ingerindo Dialetus Regional (20 dialetos do Brasil)...</>');
        $dialects = [
            'alagoanes', 'amazones', 'baianes', 'capixabes', 'carioques',
            'catarines', 'cearences', 'gauches', 'lageanes', 'maranhes',
            'mineires', 'paraense', 'paraibanes', 'paranes', 'paulistes',
            'pernambuques', 'piauies', 'potiguares', 'rondones', 'sergipanes'
        ];

        $batch = [];
        $count = 0;
        $totalProcessed = 0;

        foreach ($dialects as $d) {
            $url = "https://raw.githubusercontent.com/mvfsillva/dialetus-service/main/database/dialects/{$d}.json";
            $cacheFile = "{$this->cacheDir}/dialetus_{$d}.json";
            $content = $this->fetchUrlWithCache($url, $cacheFile);
            if (!$content) continue;

            $items = json_decode($content, true);
            if (!is_array($items)) continue;

            $regiao = $this->normalizarRegiao($d);

            foreach ($items as $item) {
                $dialect = trim($item['dialect'] ?? '');
                if (empty($dialect)) continue;

                $meanings = $item['meanings'] ?? [];
                $examples = $item['examples'] ?? [];

                $significado = is_array($meanings) ? implode('; ', array_filter($meanings)) : (string) $meanings;
                $exemplo = is_array($examples) ? implode('; ', array_filter($examples)) : (string) $examples;

                // Expressões com variantes separadas por vírgula ou "ou"
                $subDialetos = preg_split('/,\s*|\s+ou\s+/i', $dialect);
                foreach ($subDialetos as $sub) {
                    $sub = trim($sub);
                    if (empty($sub)) continue;

                    $record = $this->prepareRecord($sub, $significado, $exemplo, 'giria', $regiao);
                    if ($record) {
                        $batch[] = $record;
                        $totalProcessed++;
                        if (count($batch) >= 500) {
                            $count += $this->insertBatch($batch);
                        }
                    }
                    if ($limit > 0 && $totalProcessed >= $limit) break 2;
                }
            }
        }

        $count += $this->insertBatch($batch);
        $this->info("✓ Inseridos {$count} registros de Dialetus Regional.");
        return $count;
    }

    /**
     * Ingestão do Mapa Interativo de Gírias (27 estados brasileiros).
     */
    protected function ingestMapaGirias(int $limit): int
    {
        $this->line('<fg=cyan>➜ Ingerindo Mapa de Gírias dos 27 Estados do Brasil...</>');
        $url = "https://raw.githubusercontent.com/joaodd2z/Mapa-interativo-Girias-Brasileiras/main/girias.json";
        $cacheFile = "{$this->cacheDir}/mapa_girias.json";
        $content = $this->fetchUrlWithCache($url, $cacheFile);
        if (!$content) return 0;

        $data = json_decode($content, true);
        if (!is_array($data)) return 0;

        $batch = [];
        $count = 0;
        $totalProcessed = 0;

        foreach ($data as $uf => $ufData) {
            $estadoNome = $ufData['estado'] ?? $uf;
            $regiao = $this->normalizarRegiao($estadoNome);
            $girias = $ufData['girias'] ?? [];

            foreach ($girias as $item) {
                $termo = trim($item['termo'] ?? '');
                if (empty($termo)) continue;

                $record = $this->prepareRecord(
                    $termo,
                    $item['significado'] ?? null,
                    $item['exemplo'] ?? null,
                    'giria',
                    $regiao
                );

                if ($record) {
                    $batch[] = $record;
                    $totalProcessed++;
                    if (count($batch) >= 500) {
                        $count += $this->insertBatch($batch);
                    }
                }
                if ($limit > 0 && $totalProcessed >= $limit) break 2;
            }
        }

        $count += $this->insertBatch($batch);
        $this->info("✓ Inseridos {$count} registros do Mapa de Gírias do Brasil.");
        return $count;
    }

    /**
     * Ingestão de gírias urbanas e de rua.
     */
    protected function ingestGiriasRua(int $limit): int
    {
        $this->line('<fg=cyan>➜ Ingerindo Gírias de Rua e Urbanas (kvnol)...</>');
        $url = "https://raw.githubusercontent.com/kvnol/girias.json/master/girias.json";
        $cacheFile = "{$this->cacheDir}/girias_rua.json";
        $content = $this->fetchUrlWithCache($url, $cacheFile);
        if (!$content) return 0;

        $data = json_decode($content, true);
        $items = $data['slang'] ?? [];
        if (!is_array($items)) return 0;

        $batch = [];
        $count = 0;
        $totalProcessed = 0;

        foreach ($items as $item) {
            $names = $item['name'] ?? [];
            if (!is_array($names)) $names = [$names];

            $meaning = $item['meaning'] ?? '';
            $desc = $item['description'] ?? '';
            $significado = trim("{$meaning}. {$desc}");
            $exemplo = $item['example'] ?? null;
            $regiao = $this->normalizarRegiao($item['local'] ?? 'Geral');

            foreach ($names as $name) {
                $name = trim($name);
                if (empty($name)) continue;

                $record = $this->prepareRecord($name, $significado, $exemplo, 'giria', $regiao);
                if ($record) {
                    $batch[] = $record;
                    $totalProcessed++;
                    if (count($batch) >= 500) {
                        $count += $this->insertBatch($batch);
                    }
                }
                if ($limit > 0 && $totalProcessed >= $limit) break 2;
            }
        }

        $count += $this->insertBatch($batch);
        $this->info("✓ Inseridos {$count} registros de gírias de rua e urbanas.");
        return $count;
    }

    /**
     * Ingestão de Provérbios e Ditados Populares (5.422 provérbios).
     */
    protected function ingestProverbios(int $limit): int
    {
        $this->line('<fg=cyan>➜ Ingerindo Provérbios e Ditados Populares (5.422 registros)...</>');
        $url = "https://raw.githubusercontent.com/rodrigojeusebio/proverbios_portugueses/master/proverbios.json";
        $cacheFile = "{$this->cacheDir}/proverbios_portugueses.json";
        $content = $this->fetchUrlWithCache($url, $cacheFile);
        if (!$content) return 0;

        $items = json_decode($content, true);
        if (!is_array($items)) return 0;

        $batch = [];
        $count = 0;
        $totalProcessed = 0;

        foreach ($items as $item) {
            $proverbio = trim($item['proverbio'] ?? '');
            if (empty($proverbio)) continue;

            // Remove ponto final duplicado ou aspas
            $proverbio = rtrim($proverbio, ".; ");

            $record = $this->prepareRecord(
                $proverbio,
                'Provérbio popular',
                null,
                'proverbio',
                'Geral'
            );

            if ($record) {
                $batch[] = $record;
                $totalProcessed++;
                if (count($batch) >= 500) {
                    $count += $this->insertBatch($batch);
                }
            }

            if ($limit > 0 && $totalProcessed >= $limit) break;
        }

        $count += $this->insertBatch($batch);
        $this->info("✓ Inseridos {$count} provérbios e ditados populares.");
        return $count;
    }

    /**
     * Ingestão de PARSEME-PT (USP / NILC - Verbal Multiword Expressions).
     */
    protected function ingestParseme(int $limit): int
    {
        $this->line('<fg=cyan>➜ Ingerindo PARSEME-PT (USP / NILC - Expressões Pluriverbais)...</>');
        $files = ['train.cupt', 'test.cupt', 'dev.cupt'];
        $base = "https://gitlab.com/parseme/sharedtask-data/-/raw/master/1.1/PT/";

        $batch = [];
        $count = 0;
        $totalProcessed = 0;
        $mwesUnicas = [];

        foreach ($files as $file) {
            $url = $base . $file;
            $cacheFile = "{$this->cacheDir}/parseme_{$file}";
            
            // Se não estiver em cache, faz download com timeout adequado
            if (!file_exists($cacheFile) || filesize($cacheFile) === 0) {
                $this->line("  Baixando {$file} para cache local...");
                $raw = @file_get_contents($url, false, stream_context_create([
                    'http' => ['header' => "User-Agent: TopRimas/1.0\r\n", 'timeout' => 60]
                ]));
                if ($raw) {
                    @file_put_contents($cacheFile, $raw);
                }
            }

            $handle = file_exists($cacheFile) ? @fopen($cacheFile, 'r') : @fopen($url, 'r');
            if (!$handle) continue;

            $currentSentence = [];
            while (($line = fgets($handle)) !== false) {
                $line = trim($line);
                if (empty($line) || str_starts_with($line, '#')) {
                    if (!empty($currentSentence)) {
                        $mweGroups = [];
                        foreach ($currentSentence as $tok) {
                            if ($tok['mwe'] !== '*') {
                                $parts = explode(';', $tok['mwe']);
                                foreach ($parts as $p) {
                                    preg_match('/^(\d+)(?::(.+))?$/', $p, $m);
                                    $id = $m[1] ?? null;
                                    $type = $m[2] ?? null;
                                    if ($id) {
                                        $mweGroups[$id]['tokens'][] = $tok['lemma'];
                                        if ($type) $mweGroups[$id]['type'] = $type;
                                    }
                                }
                            }
                        }

                        foreach ($mweGroups as $id => $g) {
                            $tokens = $g['tokens'] ?? [];
                            if (count($tokens) >= 2) {
                                $phrase = implode(' ', $tokens);
                                if (!isset($mwesUnicas[$phrase])) {
                                    $mwesUnicas[$phrase] = true;

                                    $record = $this->prepareRecord(
                                        $phrase,
                                        'Expressão verbal',
                                        null,
                                        'idiomatica',
                                        'Geral'
                                    );

                                    if ($record) {
                                        $batch[] = $record;
                                        $totalProcessed++;
                                        if (count($batch) >= 500) {
                                            $count += $this->insertBatch($batch);
                                        }
                                    }
                                    if ($limit > 0 && $totalProcessed >= $limit) break 3;
                                }
                            }
                        }
                        $currentSentence = [];
                    }
                    continue;
                }

                $cols = explode("\t", $line);
                if (count($cols) >= 11) {
                    $currentSentence[] = [
                        'lemma' => $cols[2],
                        'mwe' => $cols[10]
                    ];
                }
            }
            fclose($handle);
        }

        $count += $this->insertBatch($batch);
        $this->info("✓ Inseridos {$count} registros de Expressões Pluriverbais (PARSEME-PT / USP).");
        return $count;
    }

    /**
     * Ingestão de categorias do Wikcionário PT (MediaWiki API).
     */
    protected function ingestWikcionario(int $limit): int
    {
        $this->line('<fg=cyan>➜ Ingerindo Categorias do Wikcionário PT (MediaWiki API)...</>');
        
        $categories = [
            'Locução substantiva (Português)' => 'locucao',
            'Expressão (Português)' => 'idiomatica',
            'Expressão verbal (Português)' => 'idiomatica',
            'Gíria (Português)' => 'giria',
            'Locução adverbial (Português)' => 'locucao',
            'Locução adjetiva (Português)' => 'locucao',
            'Locução interjetiva (Português)' => 'locucao',
            'Locução verbal (Português)' => 'locucao',
            'Provérbio (Português)' => 'proverbio',
            'Locução conjuntiva (Português)' => 'locucao',
            'Locução prepositiva (Português)' => 'locucao',
            'Locução (Português)' => 'locucao',
        ];

        $ctx = stream_context_create([
            'http' => [
                'header' => "User-Agent: TopRimas/1.0 (compositor.top; contato@compositor.top)\r\n",
                'timeout' => 30
            ]
        ]);

        $batch = [];
        $count = 0;
        $totalProcessed = 0;

        foreach ($categories as $cat => $defaultTipo) {
            $catSlug = preg_replace('/[^\w]+/u', '_', $cat);
            $cacheFile = "{$this->cacheDir}/wikt_{$catSlug}.json";

            $titles = [];
            if (file_exists($cacheFile) && filesize($cacheFile) > 0) {
                $titles = json_decode(file_get_contents($cacheFile), true) ?: [];
            }

            if (empty($titles)) {
                $continue = null;
                $urlBase = "https://pt.wiktionary.org/w/api.php?action=query&list=categorymembers&cmtitle=" . urlencode("Categoria:" . $cat) . "&cmlimit=500&format=json";

                do {
                    $fetchUrl = $urlBase . ($continue ? "&cmcontinue=" . urlencode($continue) : "");
                    $raw = @file_get_contents($fetchUrl, false, $ctx);
                    if (!$raw) break;

                    $res = json_decode($raw, true);
                    $members = $res['query']['categorymembers'] ?? [];
                    foreach ($members as $m) {
                        $title = trim($m['title'] ?? '');
                        if (!empty($title) && !str_starts_with($title, 'Categoria:') && !str_starts_with($title, 'Apêndice:')) {
                            $titles[] = $title;
                        }
                    }
                    $continue = $res['continue']['cmcontinue'] ?? null;
                } while ($continue);

                @file_put_contents($cacheFile, json_encode($titles, JSON_UNESCAPED_UNICODE));
            }

            $categoriaLimpa = trim(preg_replace('/\s*\(Português\)\s*/u', '', $cat));
            $this->line("  • Categoria '{$cat}': " . count($titles) . " verbetes carregados.");

            foreach ($titles as $title) {
                $record = $this->prepareRecord(
                    $title,
                    $categoriaLimpa,
                    null,
                    $defaultTipo,
                    'Geral'
                );

                if ($record) {
                    $batch[] = $record;
                    $totalProcessed++;
                    if (count($batch) >= 500) {
                        $count += $this->insertBatch($batch);
                    }
                }
                if ($limit > 0 && $totalProcessed >= $limit) break 2;
            }
        }

        $count += $this->insertBatch($batch);
        $this->info("✓ Inseridos {$count} verbetes do Wikcionário PT.");
        return $count;
    }

    /**
     * Ingestão a partir de arquivo local customizado (JSON ou CSV).
     */
    protected function ingestFromFile(string $path, int $limit): int
    {
        $this->line("<fg=cyan>➜ Carregando dados a partir do arquivo: {$path}...</>");
        $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $rawRecords = [];

        if ($ext === 'json') {
            $rawRecords = json_decode(file_get_contents($path), true) ?: [];
        } elseif ($ext === 'csv') {
            if (($handle = fopen($path, 'r')) !== false) {
                $header = fgetcsv($handle, 2000, ',');
                if ($header) {
                    $header = array_map(fn($h) => strtolower(trim($h)), $header);
                    while (($data = fgetcsv($handle, 2000, ',')) !== false) {
                        if (count($data) === count($header)) {
                            $rawRecords[] = array_combine($header, $data);
                        }
                    }
                }
                fclose($handle);
            }
        }

        if (empty($rawRecords)) {
            $this->warn("Nenhum registro encontrado no arquivo.");
            return 0;
        }

        $batch = [];
        $count = 0;
        foreach ($rawRecords as $item) {
            $record = $this->prepareRecord(
                $item['expressao'] ?? ($item['termo'] ?? ($item['palavra'] ?? '')),
                $item['significado'] ?? ($item['definicao'] ?? null),
                $item['exemplo_uso'] ?? ($item['exemplo'] ?? null),
                $item['tipo'] ?? 'idiomatica',
                $item['regiao'] ?? 'Geral'
            );

            if ($record) {
                $batch[] = $record;
                if (count($batch) >= 500) {
                    $count += $this->insertBatch($batch);
                }
            }
            if ($limit > 0 && $count >= $limit) break;
        }
        $count += $this->insertBatch($batch);
        $this->info("✓ Inseridos {$count} registros a partir do arquivo customizado.");
        return $count;
    }

    /**
     * Sanitiza e prepara o array de atributos para inserção.
     */
    protected function prepareRecord(string $expressao, ?string $significado, ?string $exemplo, string $tipo, string $regiao): ?array
    {
        $expressao = trim($expressao);
        $expressao = trim($expressao, " \"'“”‘’`\t\n\r\0\x0B");
        $expressao = preg_replace('/\s+/', ' ', $expressao);

        if (empty($expressao) || mb_strlen($expressao) < 2 || mb_strlen($expressao) > 190) {
            return null;
        }

        // 1. Identificação da Palavra Final
        preg_match_all('/[\p{L}\p{M}]+/u', $expressao, $wordMatches);
        $words = $wordMatches[0] ?? [];
        if (empty($words)) return null;

        $palavraFinal = end($words);
        $palavraFinalLimpa = mb_strtolower($palavraFinal, 'UTF-8');

        if (empty($palavraFinalLimpa) || mb_strlen($palavraFinalLimpa) < 2) {
            return null;
        }

        // 2. Extração Fonética e Métrica Poética Automática
        $foneticaRima = $this->engine->extrairRima($palavraFinalLimpa);
        $foneticaAproximada = $this->engine->extrairRimaAproximada($palavraFinalLimpa);
        $foneticaToante = $this->engine->extrairRimaToante($palavraFinalLimpa);
        $silabasQtd = $this->engine->contarSilabasPoeticas($expressao);
        $expressaoLimpa = $this->engine->limparTermo($expressao);

        if (!in_array($tipo, ['idiomatica', 'giria', 'proverbio', 'locucao'])) {
            $tipo = 'idiomatica';
        }

        return [
            'expressao' => $expressao,
            'expressao_limpa' => $expressaoLimpa,
            'palavra_final' => $palavraFinal,
            'fonetica_rima' => $foneticaRima,
            'fonetica_aproximada' => $foneticaAproximada,
            'fonetica_toante' => $foneticaToante,
            'silabas_qtd' => max(1, min(255, $silabasQtd)),
            'significado' => $significado ? mb_substr(trim($significado), 0, 1000) : null,
            'exemplo_uso' => $exemplo ? mb_substr(trim($exemplo), 0, 1000) : null,
            'tipo' => $tipo,
            'regiao' => mb_substr(trim($regiao), 0, 50),
        ];
    }

    /**
     * Insere lote em banco ignorando duplicatas.
     */
    protected function insertBatch(array &$batch): int
    {
        if (empty($batch)) return 0;
        $inserted = DB::table('lex_expressoes')->insertOrIgnore($batch);
        $batch = [];
        return $inserted;
    }

    /**
     * Normaliza nomes de cidades/estados/dialetos para a Macro-Região brasileira.
     */
    protected function normalizarRegiao(string $origem): string
    {
        $map = [
            'alagoas' => 'Nordeste', 'alagoanes' => 'Nordeste',
            'bahia' => 'Nordeste', 'baianes' => 'Nordeste', 'salvador' => 'Nordeste',
            'ceara' => 'Nordeste', 'ceará' => 'Nordeste', 'cearences' => 'Nordeste',
            'maranhao' => 'Nordeste', 'maranhão' => 'Nordeste', 'maranhes' => 'Nordeste',
            'paraiba' => 'Nordeste', 'paraíba' => 'Nordeste', 'paraibanes' => 'Nordeste',
            'pernambuco' => 'Nordeste', 'pernambuques' => 'Nordeste', 'recife' => 'Nordeste',
            'piaui' => 'Nordeste', 'piauí' => 'Nordeste', 'piauies' => 'Nordeste',
            'rio grande do norte' => 'Nordeste', 'potiguar' => 'Nordeste', 'potiguares' => 'Nordeste', 'natal' => 'Nordeste',
            'sergipe' => 'Nordeste', 'sergipanes' => 'Nordeste', 'aracaju' => 'Nordeste',
            
            'espirito santo' => 'Sudeste', 'espírito santo' => 'Sudeste', 'capixaba' => 'Sudeste', 'capixabes' => 'Sudeste',
            'minas gerais' => 'Sudeste', 'mineiro' => 'Sudeste', 'mineires' => 'Sudeste', 'belo horizonte' => 'Sudeste',
            'rio de janeiro' => 'Sudeste', 'carioca' => 'Sudeste', 'carioques' => 'Sudeste',
            'sao paulo' => 'Sudeste', 'são paulo' => 'Sudeste', 'paulista' => 'Sudeste', 'paulistes' => 'Sudeste',
            
            'parana' => 'Sul', 'paraná' => 'Sul', 'paranaense' => 'Sul', 'paranes' => 'Sul', 'curitiba' => 'Sul',
            'rio grande do sul' => 'Sul', 'gaucho' => 'Sul', 'gaúcho' => 'Sul', 'gauches' => 'Sul', 'porto alegre' => 'Sul',
            'santa catarina' => 'Sul', 'catarinense' => 'Sul', 'catarines' => 'Sul', 'lageano' => 'Sul', 'lageanes' => 'Sul', 'florianopolis' => 'Sul',
            
            'acre' => 'Norte', 'amapa' => 'Norte', 'amapá' => 'Norte',
            'amazonas' => 'Norte', 'amazones' => 'Norte', 'manaus' => 'Norte',
            'para' => 'Norte', 'pará' => 'Norte', 'paraense' => 'Norte', 'belem' => 'Norte',
            'rondonia' => 'Norte', 'rondônia' => 'Norte', 'rondones' => 'Norte',
            'roraima' => 'Norte', 'tocantins' => 'Norte',
            
            'distrito federal' => 'Centro-Oeste', 'brasilia' => 'Centro-Oeste', 'brasília' => 'Centro-Oeste',
            'goias' => 'Centro-Oeste', 'goiás' => 'Centro-Oeste', 'goiano' => 'Centro-Oeste',
            'mato grosso' => 'Centro-Oeste', 'cuiaba' => 'Centro-Oeste',
            'mato grosso do sul' => 'Centro-Oeste', 'campo grande' => 'Centro-Oeste',
        ];

        $norm = mb_strtolower(trim($origem), 'UTF-8');
        return $map[$norm] ?? (in_array($origem, ['Nordeste', 'Sudeste', 'Sul', 'Norte', 'Centro-Oeste']) ? $origem : 'Geral');
    }

    /**
     * Download com cache local no filesystem.
     */
    protected function fetchUrlWithCache(string $url, string $cacheFile): ?string
    {
        if (file_exists($cacheFile) && filesize($cacheFile) > 0) {
            return file_get_contents($cacheFile);
        }

        $ctx = stream_context_create([
            'http' => [
                'header' => "User-Agent: TopRimas/1.0 (compositor.top; lexico@compositor.top)\r\n",
                'timeout' => 30
            ]
        ]);

        $content = @file_get_contents($url, false, $ctx);
        if ($content) {
            @file_put_contents($cacheFile, $content);
            return $content;
        }

        return null;
    }

    /**
     * Exibe sumário da tabela e contagens.
     */
    protected function reportSummary(int $novosInseridos): void
    {
        $total = DB::table('lex_expressoes')->count();
        $porTipo = DB::table('lex_expressoes')
            ->select('tipo', DB::raw('count(*) as total'))
            ->groupBy('tipo')
            ->pluck('total', 'tipo')
            ->toArray();

        $porRegiao = DB::table('lex_expressoes')
            ->select('regiao', DB::raw('count(*) as total'))
            ->groupBy('regiao')
            ->pluck('total', 'regiao')
            ->toArray();

        $this->newLine();
        $this->info("===============================================================");
        $this->info(" ✓ INGESTÃO FINALIZADA! Total no acervo: {$total} expressões.");
        $this->info("===============================================================");
        
        $this->line("<fg=yellow>Distribuição por Tipo:</>");
        foreach ($porTipo as $t => $qtd) {
            $this->line("  • {$t}: {$qtd}");
        }

        $this->line("<fg=yellow>Distribuição por Região:</>");
        foreach ($porRegiao as $r => $qtd) {
            $this->line("  • {$r}: {$qtd}");
        }
    }
}
