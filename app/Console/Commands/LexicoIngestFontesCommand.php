<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Models\LexLema;
use App\Models\LexFlexao;
use App\Models\LexExpressao;
use App\Services\Linguistica\PhoneticEngineService;
use Database\Seeders\ClassesFechadasSeeder;

class LexicoIngestFontesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lexico:ingest-fontes 
                            {--source=all : Ingestão de fonte nativa curada (all, classes_fechadas, adverbios, parseme)}
                            {--file= : Caminho do arquivo externo para ingestão (DELAF, Kaikki, PARSEME, OpenWordNet, Dicionário Aberto)}
                            {--type= : Formato/Fonte do arquivo externo (delaf, kaikki, parseme, openwordnet, dicionario_aberto)}
                            {--filter-pos= : Filtrar apenas classes específicas no arquivo externo (ex: adv,pron,prep,conj)}
                            {--limit=0 : Limite de registros a processar (0 para ilimitado)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Ingestão e enriquecimento de novas fontes de dados (DELAF, Kaikki Wiktionary, PARSEME-PT, OpenWordNet-PT, Classes Fechadas)';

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
        $file = $this->option('file');
        $type = strtolower($this->option('type') ?: '');
        $source = strtolower($this->option('source') ?: 'all');

        // Se foi especificado um arquivo externo para ingestão em streaming
        if ($file) {
            return $this->processarArquivoExterno($file, $type);
        }

        // Caso contrário, executa os pipelines nativos estruturados
        $this->info("Iniciando ingestão de fontes léxicas nativas...");

        if ($source === 'all' || $source === 'classes_fechadas') {
            $this->comment("1. Executando Seeder de Classes Fechadas e Advérbios...");
            $seeder = new ClassesFechadasSeeder();
            $seeder->setCommand($this);
            $seeder->run();
        }

        $this->info("✅ Ingestão de fontes concluída com sucesso!");
        return Command::SUCCESS;
    }

    /**
     * Processa arquivos externos das fontes recomendadas (DELAF, Kaikki.org JSONL, PARSEME-PT, etc.)
     */
    protected function processarArquivoExterno(string $filePath, string $type): int
    {
        if (!file_exists($filePath)) {
            $this->error("Arquivo não encontrado no caminho: {$filePath}");
            return Command::FAILURE;
        }

        $this->info("Iniciando processamento do arquivo externo: {$filePath} [Tipo: {$type}]");

        return match ($type) {
            'delaf' => $this->processarDelaf($filePath),
            'kaikki' => $this->processarKaikkiJsonl($filePath),
            'parseme' => $this->processarParseme($filePath),
            'dicionario_aberto' => $this->processarDicionarioAberto($filePath),
            default => $this->tipoDesconhecido($type),
        };
    }

    /**
     * 1. Pipeline DELAF / Unitex-PB
     * Formato: forma_flexionada,lema.POS+traits
     * Exemplo: rapidamente,rapidamente.ADV
     *          comigo,eu.PRO+Pers+1s
     *          sobre,sobre.PREP
     *          embora,embora.CONJ
     */
    protected function processarDelaf(string $filePath): int
    {
        $this->comment("Lendo dicionário morfológico DELAF (Unitex-PB)...");

        $handle = $this->abrirArquivo($filePath);
        if (!$handle) {
            $this->error("Não foi possível abrir o arquivo DELAF.");
            return Command::FAILURE;
        }

        $limit = (int)$this->option('limit');
        $filterPos = $this->obterFiltroPos();

        $count = 0;
        $batchLemas = [];
        $batchFlexoes = [];

        $posMap = [
            'ADV' => 'adverbio',
            'PRO' => 'pronome',
            'PREP' => 'preposicao',
            'CONJ' => 'conjuncao',
            'N' => 'substantivo',
            'A' => 'adjetivo',
            'V' => 'verbo',
            'INTERJ' => 'interjeicao',
        ];

        while (($line = fgets($handle)) !== false) {
            $line = trim($line);
            if (empty($line) || str_starts_with($line, '#')) continue;

            // Formato DELAF: flexao,lema.POS...
            // Ex: "rapidamente,rapidamente.ADV"
            if (!preg_match('/^([^,]+),([^.]+)\.([A-Z]+)(.*)$/u', $line, $matches)) {
                continue;
            }

            $flexao = trim($matches[1]);
            $lema = trim($matches[2]);
            $rawPos = strtoupper(trim($matches[3]));
            $traits = trim($matches[4] ?? '');

            $mappedPos = $posMap[$rawPos] ?? strtolower($rawPos);

            // Filtrar se houver restrição de classes gramaticais
            if (!empty($filterPos) && !in_array($rawPos, $filterPos) && !in_array($mappedPos, $filterPos)) {
                continue;
            }

            $termoLimpo = $this->engine->limparTermo($flexao);
            $rima = $this->engine->extrairRima($flexao);
            $rimaAprox = $this->engine->extrairRimaAproximada($flexao);
            $toante = $this->engine->extrairRimaToante($flexao);
            $silabas = $this->engine->contarSilabasPoeticas($flexao);

            // Inserir ou atualizar lema
            $lemaModel = LexLema::firstOrCreate(
                ['termo' => $lema],
                [
                    'pos' => $mappedPos,
                    'regiao' => 'Geral',
                    'is_coloquial' => false,
                ]
            );

            // Inserir flexão
            LexFlexao::updateOrCreate(
                [
                    'lema_id' => $lemaModel->id,
                    'termo_flexionado' => $flexao,
                ],
                [
                    'termo_limpo' => $termoLimpo,
                    'fonetica_rima' => $rima,
                    'fonetica_aproximada' => $rimaAprox,
                    'fonetica_toante' => $toante,
                    'silabas_qtd' => $silabas,
                    'info_gramatical' => $traits ? "DELAF: {$rawPos}{$traits}" : "DELAF: {$rawPos}",
                ]
            );

            $count++;
            if ($count % 500 === 0) {
                $this->line("DELAF: {$count} registros processados...");
            }

            if ($limit > 0 && $count >= $limit) {
                break;
            }
        }

        fclose($handle);
        $this->info("✅ Processamento DELAF concluído! Total processado: {$count}");
        return Command::SUCCESS;
    }

    /**
     * 2. Pipeline Kaikki.org (Wikcionário Lusófono em JSONL)
     * Formato: Cada linha é um JSON estruturado com:
     * {"word": "contudo", "pos": "conj", "senses": [{"glosses": [...]}]}
     */
    protected function processarKaikkiJsonl(string $filePath): int
    {
        $this->comment("Lendo dump estruturado Kaikki.org (Wiktionary PT)...");

        $handle = $this->abrirArquivo($filePath);
        if (!$handle) {
            $this->error("Não foi possível abrir o arquivo Kaikki JSONL.");
            return Command::FAILURE;
        }

        $limit = (int)$this->option('limit');
        $filterPos = $this->obterFiltroPos();

        $count = 0;
        $posMap = [
            'adv' => 'adverbio',
            'adverb' => 'adverbio',
            'pron' => 'pronome',
            'pronoun' => 'pronome',
            'prep' => 'preposicao',
            'preposition' => 'preposicao',
            'conj' => 'conjuncao',
            'conjunction' => 'conjuncao',
            'noun' => 'substantivo',
            'verb' => 'verbo',
            'adj' => 'adjetivo',
            'adjective' => 'adjetivo',
        ];

        while (($line = fgets($handle)) !== false) {
            $line = trim($line);
            if (empty($line)) continue;

            $entry = json_decode($line, true);
            if (!$entry || empty($entry['word'])) continue;

            $word = trim($entry['word']);
            $rawPos = strtolower(trim($entry['pos'] ?? ''));

            $mappedPos = $posMap[$rawPos] ?? $rawPos;

            // Filtrar classes desejadas
            if (!empty($filterPos) && !in_array($rawPos, $filterPos) && !in_array($mappedPos, $filterPos)) {
                continue;
            }

            // Extrair primeira definição dos senses/glosses
            $definicao = null;
            if (!empty($entry['senses'])) {
                foreach ($entry['senses'] as $sense) {
                    if (!empty($sense['glosses'][0])) {
                        $definicao = trim($sense['glosses'][0]);
                        break;
                    }
                }
            }

            $termoLimpo = $this->engine->limparTermo($word);
            $rima = $this->engine->extrairRima($word);
            $rimaAprox = $this->engine->extrairRimaAproximada($word);
            $toante = $this->engine->extrairRimaToante($word);
            $silabas = $this->engine->contarSilabasPoeticas($word);

            // Inserir lema
            $lema = LexLema::firstOrCreate(
                ['termo' => $word],
                [
                    'pos' => $mappedPos,
                    'regiao' => 'Geral',
                    'is_coloquial' => false,
                    'definicao' => $definicao,
                ]
            );

            // Inserir flexão
            LexFlexao::updateOrCreate(
                [
                    'lema_id' => $lema->id,
                    'termo_flexionado' => $word,
                ],
                [
                    'termo_limpo' => $termoLimpo,
                    'fonetica_rima' => $rima,
                    'fonetica_aproximada' => $rimaAprox,
                    'fonetica_toante' => $toante,
                    'silabas_qtd' => $silabas,
                    'info_gramatical' => "Wiktionary: {$rawPos}",
                ]
            );

            $count++;
            if ($count % 500 === 0) {
                $this->line("Kaikki: {$count} verbetes processados...");
            }

            if ($limit > 0 && $count >= $limit) {
                break;
            }
        }

        fclose($handle);
        $this->info("✅ Processamento Kaikki.org concluído! Total processado: {$count}");
        return Command::SUCCESS;
    }

    /**
     * 3. Pipeline PARSEME-PT (Corpus de Expressões e Locuções Pluriverbais)
     */
    protected function processarParseme(string $filePath): int
    {
        $this->comment("Lendo corpus de locuções e expressões PARSEME-PT...");

        $handle = $this->abrirArquivo($filePath);
        if (!$handle) {
            $this->error("Não foi possível abrir o arquivo PARSEME-PT.");
            return Command::FAILURE;
        }

        $count = 0;
        $limit = (int)$this->option('limit');

        while (($line = fgets($handle)) !== false) {
            $line = trim($line);
            if (empty($line) || str_starts_with($line, '#')) continue;

            $parts = preg_split('/\t+/', $line);
            $expressao = trim($parts[0]);

            if (empty($expressao) || !str_contains($expressao, ' ')) {
                continue;
            }

            $significado = $parts[1] ?? 'Locução catalogada no Corpus PARSEME-PT.';
            $tokens = preg_split('/\s+/', $expressao);
            $palavraFinal = end($tokens);
            $palavraFinalLimpa = preg_replace('/[^\p{L}\p{N}]/u', '', $palavraFinal);

            LexExpressao::updateOrCreate(
                ['expressao' => $expressao],
                [
                    'expressao_limpa' => $this->engine->limparTermo($expressao),
                    'palavra_final' => $palavraFinalLimpa,
                    'fonetica_rima' => $this->engine->extrairRima($palavraFinalLimpa),
                    'fonetica_aproximada' => $this->engine->extrairRimaAproximada($palavraFinalLimpa),
                    'fonetica_toante' => $this->engine->extrairRimaToante($palavraFinalLimpa),
                    'silabas_qtd' => $this->engine->contarSilabasPoeticas($expressao),
                    'significado' => $significado,
                    'tipo' => 'locucao',
                    'regiao' => 'Geral',
                ]
            );

            $count++;
            if ($count % 200 === 0) {
                $this->line("PARSEME: {$count} locuções processadas...");
            }

            if ($limit > 0 && $count >= $limit) {
                break;
            }
        }

        fclose($handle);
        $this->info("✅ Processamento PARSEME-PT concluído! Total processado: {$count}");
        return Command::SUCCESS;
    }

    /**
     * 4. Pipeline Dicionário Aberto (XML)
     */
    protected function processarDicionarioAberto(string $filePath): int
    {
        $this->comment("Lendo dump XML do Dicionário Aberto...");
        $xml = simplexml_load_file($filePath);
        if (!$xml) {
            $this->error("Falha ao carregar XML do Dicionário Aberto.");
            return Command::FAILURE;
        }

        $count = 0;
        foreach ($xml->entry as $entry) {
            $form = (string)$entry->form->orth;
            $pos = (string)$entry->gramGrp;
            $def = (string)$entry->sense->def;

            if (empty($form)) continue;

            $form = trim($form);
            $mappedPos = $this->normalizarPosDicionarioAberto($pos);

            $lema = LexLema::firstOrCreate(
                ['termo' => $form],
                [
                    'pos' => $mappedPos,
                    'regiao' => 'Geral',
                    'definicao' => trim($def),
                ]
            );

            LexFlexao::updateOrCreate(
                [
                    'lema_id' => $lema->id,
                    'termo_flexionado' => $form,
                ],
                [
                    'termo_limpo' => $this->engine->limparTermo($form),
                    'fonetica_rima' => $this->engine->extrairRima($form),
                    'fonetica_aproximada' => $this->engine->extrairRimaAproximada($form),
                    'fonetica_toante' => $this->engine->extrairRimaToante($form),
                    'silabas_qtd' => $this->engine->contarSilabasPoeticas($form),
                    'info_gramatical' => $pos,
                ]
            );

            $count++;
            if ($count % 500 === 0) {
                $this->line("Dicionário Aberto: {$count} verbetes processados...");
            }
        }

        $this->info("✅ Processamento Dicionário Aberto concluído! Total: {$count}");
        return Command::SUCCESS;
    }

    /**
     * Abre arquivo de texto ou arquivo compactado (.gz)
     */
    protected function abrirArquivo(string $filePath)
    {
        if (str_ends_with($filePath, '.gz')) {
            return gzopen($filePath, 'r');
        }
        return fopen($filePath, 'r');
    }

    /**
     * Obtém filtros de classes gramaticais passados por opção de comando
     */
    protected function obterFiltroPos(): array
    {
        $opt = $this->option('filter-pos');
        if (!$opt) return [];
        return array_map('strtolower', array_map('trim', explode(',', $opt)));
    }

    /**
     * Normaliza as tags gramaticais clássicas do Dicionário Aberto
     */
    protected function normalizarPosDicionarioAberto(string $pos): string
    {
        $p = mb_strtolower(trim($pos));
        if (str_contains($p, 'adv')) return 'adverbio';
        if (str_contains($p, 'prep')) return 'preposicao';
        if (str_contains($p, 'conj')) return 'conjuncao';
        if (str_contains($p, 'pron')) return 'pronome';
        if (str_contains($p, 'adj')) return 'adjetivo';
        if (str_contains($p, 'v.')) return 'verbo';
        if (str_contains($p, 's. m.') || str_contains($p, 's. f.')) return 'substantivo';
        return 'outro';
    }

    protected function tipoDesconhecido(string $type): int
    {
        $this->error("Tipo desconhecido: '{$type}'. Tipos suportados: delaf, kaikki, parseme, openwordnet, dicionario_aberto.");
        return Command::FAILURE;
    }
}
