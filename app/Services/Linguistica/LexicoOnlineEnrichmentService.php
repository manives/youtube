<?php

namespace App\Services\Linguistica;

use App\Models\LexLema;
use App\Models\LexExpressao;
use Illuminate\Http\Client\Pool;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class LexicoOnlineEnrichmentService
{
    /**
     * Verifica se uma definição é ausente ou um texto genérico de fallback.
     */
    public function isFallbackDefinition(?string $def): bool
    {
        if (empty($def)) {
            return true;
        }

        $trimmed = trim($def);
        if (empty($trimmed)) {
            return true;
        }

        $fallbacks = [
            'Vocábulo da língua portuguesa pertencente à classe',
            'Vocábulo da língua portuguesa empregado na métrica',
            'Expressão ou vocábulo coloquial brasileiro',
            'Vocábulo do léxico da língua portuguesa',
        ];

        foreach ($fallbacks as $fb) {
            if (str_starts_with($trimmed, $fb)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Enriquece um lema com definições completas e grupos contextuais de sinônimos/antônimos.
     * Salva persistentemente no banco para consultas futuras sem nova requisição externa.
     */
    public function enrich(string $termo, ?LexLema $lema = null): ?LexLema
    {
        $termoClean = mb_strtolower(trim($termo), 'UTF-8');
        if (empty($termoClean)) {
            return $lema;
        }

        if (!$lema) {
            $lema = LexLema::where('termo', $termoClean)->first();
        }

        // Se já foi enriquecido com definições válidas e campos semânticos estruturados, retorna do banco local
        if ($lema && $lema->is_enriquecido && !$this->isFallbackDefinition($lema->definicao) && !is_null($lema->antonimos_grupos)) {
            return $lema;
        }

        $urlTermo = urlencode($termoClean);

        try {
            // Consulta simultânea em paralelo (Dicio + Sinônimos + Antônimos)
            $responses = Http::pool(fn (Pool $pool) => [
                $pool->as('dicio')
                    ->timeout(4.0)
                    ->withHeaders(['User-Agent' => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'])
                    ->get("https://www.dicio.com.br/{$urlTermo}/"),
                $pool->as('sinonimos')
                    ->timeout(4.0)
                    ->withHeaders(['User-Agent' => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'])
                    ->get("https://www.sinonimos.com.br/{$urlTermo}/"),
                $pool->as('antonimos')
                    ->timeout(4.0)
                    ->withHeaders(['User-Agent' => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'])
                    ->get("https://www.antonimos.com.br/{$urlTermo}/"),
            ]);

            $dicioData = [
                'pos' => null,
                'defs' => [],
                'etimologia' => null,
                'antonimos' => [],
                'sinonimos' => []
            ];

            $sinonimosGrupos = [];
            $antonimosSinonimos = [];
            $antonimosGrupos = [];
            $antonimosFromAntonimosComBr = [];

            if (isset($responses['dicio']) && $responses['dicio']->successful()) {
                $dicioData = $this->parseDicioHtml($responses['dicio']->body());
            }

            if (isset($responses['sinonimos']) && $responses['sinonimos']->successful()) {
                $sinResult = $this->parseSinonimosHtml($responses['sinonimos']->body());
                $sinonimosGrupos = $sinResult['grupos'];
                $antonimosSinonimos = $sinResult['antonimos'];
            }

            if (isset($responses['antonimos']) && $responses['antonimos']->successful()) {
                $antResult = $this->parseAntonimosHtml($responses['antonimos']->body(), $sinonimosGrupos, $termoClean);
                $antonimosGrupos = $antResult['grupos'];
                $antonimosFromAntonimosComBr = $antResult['antonimos'];
            }

            // Se não encontrou grupos no sinonimos.com.br, mas o dicio trouxe sinônimos simples
            if (empty($sinonimosGrupos) && !empty($dicioData['sinonimos'])) {
                $sinonimosGrupos[] = [
                    'contexto' => 'Sinônimos de ' . $termoClean,
                    'sinonimos' => $dicioData['sinonimos']
                ];
            }

            // Unir antônimos únicos de todas as fontes
            $todosAntonimos = array_values(array_unique(array_filter(array_merge(
                $antonimosFromAntonimosComBr,
                $dicioData['antonimos'],
                $antonimosSinonimos
            ))));

            // Se não encontrou grupos no antonimos.com.br, mas há antônimos planos
            if (empty($antonimosGrupos) && !empty($todosAntonimos)) {
                $antonimosGrupos[] = [
                    'contexto' => 'Antônimos de ' . $termoClean,
                    'antonimos' => $todosAntonimos
                ];
            }

            // Se ainda não tiver antônimos válidos e a IA estiver configurada, gera antônimos estruturados por contexto
            if (empty($antonimosGrupos)) {
                try {
                    $aiService = app(\App\Services\AIService::class);
                    $aiGrupos = $aiService->generateAntonymsByContext($termoClean, $novaPos ?: ($lema ? $lema->pos : null));
                    if (!empty($aiGrupos) && is_array($aiGrupos)) {
                        $antonimosGrupos = $aiGrupos;
                        foreach ($aiGrupos as $ag) {
                            if (!empty($ag['antonimos']) && is_array($ag['antonimos'])) {
                                foreach ($ag['antonimos'] as $aw) {
                                    $todosAntonimos[] = mb_strtolower(trim($aw), 'UTF-8');
                                }
                            }
                        }
                        $todosAntonimos = array_values(array_unique(array_filter($todosAntonimos)));
                    }
                } catch (\Throwable $aiErr) {
                    Log::debug("[LexicoEnrichment] AI fallback skipped: " . $aiErr->getMessage());
                }
            }

            // Montar definição consolidada
            $novaDefinicao = null;
            if (!empty($dicioData['defs'])) {
                $novaDefinicao = implode("\n", $dicioData['defs']);
            }

            // Identificar classe gramatical simplificada
            $novaPos = null;
            if (!empty($dicioData['pos'])) {
                $novaPos = $this->simplifyPos($dicioData['pos']);
            }

            // Se não tínhamos o lema no banco, cria agora
            if (!$lema) {
                $lema = LexLema::create([
                    'termo' => $termoClean,
                    'pos' => $novaPos ?: 'substantivo',
                    'regiao' => 'Geral',
                    'is_coloquial' => false,
                    'definicao' => $novaDefinicao,
                    'etimologia' => $dicioData['etimologia'],
                    'sinonimos_grupos' => !empty($sinonimosGrupos) ? $sinonimosGrupos : [],
                    'antonimos_grupos' => !empty($antonimosGrupos) ? $antonimosGrupos : [],
                    'is_enriquecido' => true,
                ]);
            } else {
                // Atualiza o lema existente se os dados externos forem mais ricos
                if ($novaDefinicao) {
                    $lema->definicao = $novaDefinicao;
                }
                if ($dicioData['etimologia']) {
                    $lema->etimologia = $dicioData['etimologia'];
                }
                if ($novaPos && (empty($lema->pos) || $lema->pos === 'vocábulo')) {
                    $lema->pos = $novaPos;
                }
                $lema->sinonimos_grupos = !empty($sinonimosGrupos) ? $sinonimosGrupos : [];
                $lema->antonimos_grupos = !empty($antonimosGrupos) ? $antonimosGrupos : [];
                $lema->is_enriquecido = true;
                $lema->save();
            }

            // Sincronizar relações semânticas com o banco local
            $this->syncSemantics($lema, $sinonimosGrupos, $todosAntonimos);

            return $lema;
        } catch (\Throwable $e) {
            Log::warning("TopRimas auto-enrichment failed for term [{$termoClean}]: " . $e->getMessage());

            if ($lema) {
                // Marca como verificado para não retardar requisições em falhas temporárias
                $lema->is_enriquecido = true;
                $lema->save();
            }

            return $lema;
        }
    }

    /**
     * Extrai significados, etimologia e antônimos do HTML do Dicio.
     */
    public function parseDicioHtml(string $html): array
    {
        $doc = new \DOMDocument();
        libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="UTF-8">' . $html);
        $xpath = new \DOMXPath($doc);

        $pos = null;
        $defs = [];
        $etimologia = null;
        $antonimos = [];
        $sinonimos = [];

        // 1. Classe gramatical
        $clNodes = $xpath->query("//p[contains(@class, 'significado')]//span[contains(@class, 'cl')]");
        if ($clNodes->length > 0) {
            $pos = trim($clNodes->item(0)->textContent);
        }

        // 2. Acepções e significados
        $sigSpans = $xpath->query("//p[contains(@class, 'significado')]//span[not(contains(@class, 'cl')) and not(contains(@class, 'etim'))]");
        foreach ($sigSpans as $span) {
            $text = trim($span->textContent);
            // Ignora spans que são apenas tags como [Figurado] isolados
            if (!empty($text) && mb_strlen($text, 'UTF-8') > 3 && $text !== '[Figurado]') {
                $defs[] = $text;
            }
        }

        // Se o Dicio usou estrutura direta de texto sem múltiplos spans
        if (empty($defs)) {
            $pNodes = $xpath->query("//p[contains(@class, 'significado')]");
            if ($pNodes->length > 0) {
                $raw = trim($pNodes->item(0)->textContent);
                if ($pos) {
                    $raw = preg_replace('/^' . preg_quote($pos, '/') . '/u', '', $raw);
                }
                $raw = trim($raw);
                if (!empty($raw)) {
                    $defs[] = $raw;
                }
            }
        }

        // 3. Etimologia
        $etimNodes = $xpath->query("//p[contains(@class, 'significado')]//span[contains(@class, 'etim')]");
        if ($etimNodes->length > 0) {
            $etimologia = trim($etimNodes->item(0)->textContent);
        }

        // 4. Antônimos
        $antNodes = $xpath->query("//p[contains(@class, 'adicional') and contains(@class, 'antonimos')]//a");
        foreach ($antNodes as $a) {
            $t = trim($a->textContent);
            if (!empty($t)) {
                $antonimos[] = mb_strtolower($t, 'UTF-8');
            }
        }

        // 5. Sinônimos
        $sinNodes = $xpath->query("//p[contains(@class, 'adicional') and contains(@class, 'sinonimos')]//a");
        foreach ($sinNodes as $a) {
            $t = trim($a->textContent);
            if (!empty($t)) {
                $sinonimos[] = mb_strtolower($t, 'UTF-8');
            }
        }

        return [
            'pos' => $pos,
            'defs' => $defs,
            'etimologia' => $etimologia,
            'antonimos' => $antonimos,
            'sinonimos' => $sinonimos,
        ];
    }

    /**
     * Extrai sinônimos agrupados por contexto semântico e antônimos do Sinônimos.com.br.
     */
    public function parseSinonimosHtml(string $html): array
    {
        $doc = new \DOMDocument();
        libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="UTF-8">' . $html);
        $xpath = new \DOMXPath($doc);

        $grupos = [];
        $antonimos = [];

        // Grupos contextuais
        $detailNodes = $xpath->query("//div[contains(@class, 'content-detail')]");
        foreach ($detailNodes as $node) {
            $subtitles = $xpath->query(".//div[contains(@class, 'content-detail--subtitle')]", $node);
            $subtitle = $subtitles->length > 0 ? trim($subtitles->item(0)->textContent) : '';
            
            if (empty($subtitle) || str_contains($subtitle, 'Relacionada')) {
                continue;
            }

            $synLinks = $xpath->query(".//a[contains(@class, 'sinonimo')]", $node);
            $words = [];
            foreach ($synLinks as $link) {
                $w = mb_strtolower(trim($link->textContent), 'UTF-8');
                if (!empty($w)) {
                    $words[] = $w;
                }
            }

            if (!empty($words)) {
                $grupos[] = [
                    'contexto' => rtrim($subtitle, ':'),
                    'sinonimos' => array_values(array_unique($words))
                ];
            }
        }

        // Antônimos presentes nas seções
        $antNodes = $xpath->query("//*[contains(@class, 'antonym') or contains(@class, 'antonimo')]//a");
        foreach ($antNodes as $node) {
            $ant = mb_strtolower(trim($node->textContent), 'UTF-8');
            if (!empty($ant)) {
                $antonimos[] = $ant;
            }
        }

        return [
            'grupos' => $grupos,
            'antonimos' => array_values(array_unique($antonimos)),
        ];
    }

    /**
     * Extrai antônimos agrupados por contexto e lista consolidada do Antônimos.com.br.
     */
    public function parseAntonimosHtml(string $html, array $sinonimosGrupos = [], string $termoClean = ''): array
    {
        $doc = new \DOMDocument();
        libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="UTF-8">' . $html);
        $xpath = new \DOMXPath($doc);

        $grupos = [];
        $todosAntonimos = [];
        $seenEntries = [];

        $detailNodes = $xpath->query("//div[contains(@class, 'content-detail')]");
        foreach ($detailNodes as $node) {
            $subtitles = $xpath->query(".//div[contains(@class, 'content-detail--subtitle')]", $node);
            $subtitle = $subtitles->length > 0 ? trim($subtitles->item(0)->textContent) : '';

            $links = $xpath->query(".//a", $node);
            $words = [];
            foreach ($links as $l) {
                $w = mb_strtolower(trim($l->textContent), 'UTF-8');
                // Ignora o próprio termo sendo pesquisado como antônimo de si mesmo
                if (!empty($w) && $w !== $termoClean) {
                    $words[] = $w;
                }
            }

            $words = array_values(array_unique($words));

            if (!empty($words)) {
                $cleanSub = preg_replace('/^Contrário de\s+/ui', '', $subtitle);
                $cleanSub = rtrim(trim($cleanSub), ':');

                if (empty($cleanSub)) {
                    $cleanSub = $this->generateContextFromWords($words, $sinonimosGrupos);
                }

                // Chave de deduplicação para evitar repetição de blocos idênticos
                $dedupKey = mb_strtolower($cleanSub, 'UTF-8') . '::' . implode(',', $words);
                if (isset($seenEntries[$dedupKey])) {
                    continue;
                }
                $seenEntries[$dedupKey] = true;

                $grupos[] = [
                    'contexto' => $cleanSub,
                    'antonimos' => $words
                ];

                foreach ($words as $w) {
                    $todosAntonimos[] = $w;
                }
            }
        }

        // Se o único resultado foi um grupo contendo o mesmo termo isolado ou anomalia repetida
        if (count($grupos) === 1 && count($grupos[0]['antonimos']) === 1) {
            $single = $grupos[0]['antonimos'][0];
            // Se for igual a palavras sem oposição óbvia ou se for artefato do scraper
            if (mb_stripos($grupos[0]['contexto'], $single) !== false && count($detailNodes) > 1) {
                $grupos = [];
                $todosAntonimos = [];
            }
        }

        return [
            'grupos' => $grupos,
            'antonimos' => array_values(array_unique($todosAntonimos)),
        ];
    }

    /**
     * Gera um rótulo semântico contextual para grupos de antônimos caso não haja subtítulo no HTML.
     */
    protected function generateContextFromWords(array $words, array $sinonimosGrupos = []): string
    {
        if (empty($words)) return 'Opostos gerais';

        // 1. Tenta correlacionar com os sentidos contextuais dos sinônimos
        foreach ($sinonimosGrupos as $sg) {
            $ctx = $sg['contexto'] ?? '';
            $syns = $sg['sinonimos'] ?? [];
            foreach ($syns as $s) {
                foreach ($words as $w) {
                    if ($w === 'des' . $s || $w === 'in' . $s || $w === 'des-' . $s || $w === 'im' . $s) {
                        return 'No sentido de ' . $ctx;
                    }
                }
            }
        }

        // 2. Cria contexto dinâmico natural usando as palavras principais
        $first = mb_convert_case($words[0], MB_CASE_TITLE, 'UTF-8');
        if (isset($words[1])) {
            return "No sentido de {$words[0]} ou {$words[1]}";
        }
        return "No sentido de {$words[0]}";
    }

    /**
     * Sincroniza os sinônimos e antônimos na tabela relacional `lex_relacoes_semanticas`.
     */
    protected function syncSemantics(LexLema $lema, array $grupos, array $antonimos): void
    {
        $allSyns = [];
        foreach ($grupos as $g) {
            if (!empty($g['sinonimos'])) {
                foreach ($g['sinonimos'] as $s) {
                    $allSyns[] = $s;
                }
            }
        }
        $allSyns = array_unique(array_filter($allSyns));

        // Registrar sinônimos
        foreach ($allSyns as $syn) {
            $syn = mb_strtolower(trim($syn), 'UTF-8');
            if ($syn === $lema->termo || empty($syn) || mb_strlen($syn, 'UTF-8') < 2) {
                continue;
            }

            // Garante que o lema destino existe
            $dest = LexLema::firstOrCreate(
                ['termo' => $syn],
                ['pos' => $lema->pos ?: 'substantivo', 'regiao' => 'Geral', 'is_coloquial' => false]
            );

            DB::table('lex_relacoes_semanticas')->insertOrIgnore([
                'lema_origem_id' => $lema->id,
                'lema_destino_id' => $dest->id,
                'tipo_relacao' => 'sinonimo',
            ]);
        }

        // Registrar antônimos
        foreach ($antonimos as $ant) {
            $ant = mb_strtolower(trim($ant), 'UTF-8');
            if ($ant === $lema->termo || empty($ant) || mb_strlen($ant, 'UTF-8') < 2) {
                continue;
            }

            $dest = LexLema::firstOrCreate(
                ['termo' => $ant],
                ['pos' => $lema->pos ?: 'substantivo', 'regiao' => 'Geral', 'is_coloquial' => false]
            );

            DB::table('lex_relacoes_semanticas')->insertOrIgnore([
                'lema_origem_id' => $lema->id,
                'lema_destino_id' => $dest->id,
                'tipo_relacao' => 'antonimo',
            ]);
        }
    }

    /**
     * Mapeia classes gramaticais descritivas (ex: 'substantivo feminino', 'verbo transitivo direto')
     * para termos canônicos ('substantivo', 'verbo', etc.).
     */
    protected function simplifyPos(?string $rawPos): ?string
    {
        if (!$rawPos) return null;
        $lower = mb_strtolower(trim($rawPos), 'UTF-8');

        if (str_contains($lower, 'substantivo')) return 'substantivo';
        if (str_contains($lower, 'adjetivo')) return 'adjetivo';
        if (str_contains($lower, 'verbo')) return 'verbo';
        if (str_contains($lower, 'advérbio')) return 'advérbio';
        if (str_contains($lower, 'pronome')) return 'pronome';
        if (str_contains($lower, 'preposição')) return 'preposição';
        if (str_contains($lower, 'conjunção')) return 'conjunção';
        if (str_contains($lower, 'interjeição')) return 'interjeição';
        if (str_contains($lower, 'numeral')) return 'numeral';

        return 'substantivo';
    }

    /**
     * Verifica se o significado de uma expressão é nulo ou apenas uma classificação gramatical/boilerplate genérico.
     */
    public function isFallbackExpressionDefinition(?string $def): bool
    {
        if (empty($def)) return true;
        $t = mb_strtolower(trim($def), 'UTF-8');

        if (str_starts_with($t, 'entrada catalogada')) return true;
        if (str_starts_with($t, 'expressão verbal e locução pluriverbal catalogada')) return true;
        if (str_starts_with($t, 'ditado popular e provérbio tradicional')) return true;

        $simpleTags = [
            'locução adjetiva',
            'locução substantiva',
            'locução adverbial',
            'locução verbal',
            'locução interjetiva',
            'locução conjuntiva',
            'locução prepositiva',
            'locução',
            'expressão verbal',
            'expressão idiomática',
            'expressão',
            'gíria popular',
            'gíria',
            'provérbio popular',
            'provérbio',
            'ditado popular',
        ];

        return in_array($t, $simpleTags);
    }

    /**
     * Enriquece uma expressão idiomática, locução ou gíria consultando a internet sob demanda.
     * Salva persistentemente na tabela lex_expressoes.
     */
    public function enrichExpressao(string $expressao, ?LexExpressao $model = null): ?LexExpressao
    {
        $expressaoClean = trim($expressao);
        if (empty($expressaoClean)) return $model;

        if (!$model) {
            $limpa = preg_replace('/[^\p{L}\p{N}]/u', '', mb_strtolower($expressaoClean, 'UTF-8'));
            $model = LexExpressao::where('expressao', $expressaoClean)
                ->orWhere('expressao_limpa', $limpa)
                ->first();
        }

        // Se já possui uma definição enriquecida real, retorna do banco local
        if ($model && !$this->isFallbackExpressionDefinition($model->significado)) {
            return $model;
        }

        $enrichedData = $this->fetchOnlineExpressionMeaning($expressaoClean);

        if ($enrichedData && !empty($enrichedData['definicao'])) {
            if ($model) {
                $model->significado = mb_substr($enrichedData['definicao'], 0, 1000);
                if (!empty($enrichedData['exemplo_uso'])) {
                    $model->exemplo_uso = mb_substr($enrichedData['exemplo_uso'], 0, 1000);
                }
                if (!empty($enrichedData['tipo'])) {
                    $model->tipo = $enrichedData['tipo'];
                }
                $model->save();
            }
        }

        return $model;
    }

    /**
     * Consulta online fontes lexicográficas (Wikcionário API e Dicio) para expressões pluriverbais.
     */
    public function fetchOnlineExpressionMeaning(string $expressao): ?array
    {
        $urlExpressao = urlencode($expressao);
        $slug = \Illuminate\Support\Str::slug($expressao);

        try {
            $responses = Http::pool(fn (Pool $pool) => [
                $pool->as('wiktionary')
                    ->timeout(5.0)
                    ->withHeaders(['User-Agent' => 'TopRimas/1.0 (compositor.top; contato@compositor.top)'])
                    ->get("https://pt.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&titles={$urlExpressao}&format=json"),
                $pool->as('dicio')
                    ->timeout(5.0)
                    ->withHeaders(['User-Agent' => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'])
                    ->get("https://www.dicio.com.br/{$slug}/"),
            ]);

            $dicioData = null;
            if (isset($responses['dicio']) && $responses['dicio']->successful()) {
                $dicioData = $this->parseDicioExpressionHtml($responses['dicio']->body(), $expressao);
            }

            $wikData = null;
            if (isset($responses['wiktionary']) && $responses['wiktionary']->successful()) {
                $json = $responses['wiktionary']->json();
                $pages = $json['query']['pages'] ?? [];
                $firstPage = reset($pages);
                $extract = $firstPage['extract'] ?? '';
                if (!empty($extract)) {
                    $wikData = $this->parseWiktionaryExpressionExtract($extract, $expressao);
                }
            }

            // Combina os resultados priorizando o conteúdo mais completo
            if ($dicioData && !empty($dicioData['definicao'])) {
                // Se o Wikcionário também encontrou exemplos ou acepções extras
                if ($wikData && empty($dicioData['exemplo_uso']) && !empty($wikData['exemplo_uso'])) {
                    $dicioData['exemplo_uso'] = $wikData['exemplo_uso'];
                }
                return $dicioData;
            }

            if ($wikData && !empty($wikData['definicao'])) {
                return $wikData;
            }

            return null;
        } catch (\Throwable $e) {
            Log::warning("TopRimas expression enrichment failed for [{$expressao}]: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Extrai significado e exemplos do extrato do Wikcionário.
     */
    protected function parseWiktionaryExpressionExtract(string $extract, string $expressao): ?array
    {
        $lines = preg_split('/[\r\n]+/', $extract);
        $sectionDefs = [];
        $examples = [];
        $currentSection = 'Significado';
        $detectedTipo = null;

        foreach ($lines as $line) {
            $line = trim($line);
            if (empty($line)) continue;

            if (preg_match('/^==+\s*(.+?)\s*==+$/u', $line, $m)) {
                $sec = mb_strtolower(trim($m[1]), 'UTF-8');
                if (!in_array($sec, ['português', 'sinônimos', 'tradução', 'ver também', 'no wikcionário', 'pronúncia', 'etimologia', 'ligações externas', 'referências'])) {
                    $currentSection = $sec;
                    if (str_contains($sec, 'locução')) $detectedTipo = 'locucao';
                    elseif (str_contains($sec, 'gíria')) $detectedTipo = 'giria';
                    elseif (str_contains($sec, 'expressão')) $detectedTipo = 'idiomatica';
                    elseif (str_contains($sec, 'provérbio')) $detectedTipo = 'proverbio';
                }
                continue;
            }

            if (in_array($currentSection, ['sinônimos', 'tradução', 'ver também', 'no wikcionário', 'pronúncia', 'etimologia', 'ligações externas', 'referências'])) {
                continue;
            }

            if (str_starts_with($line, '= ')) continue;
            if (mb_strtolower($line, 'UTF-8') === mb_strtolower($expressao, 'UTF-8')) continue;
            if (preg_match('/^' . preg_quote($expressao, '/') . ',\s*/iu', $line)) continue;

            // Se for exemplo (contém travessão, aspas ou menção a fontes/notícias)
            if (preg_match('/[—"“”«»]|\([^\)]*(?:notícia|século|sítio|ano|\d{4})[^\)]*\)/u', $line)) {
                $cleanEx = trim($line, " \t\n\r\0\x0B");
                if (mb_strlen($cleanEx) > 10) {
                    $examples[] = $cleanEx;
                }
            } else {
                $cleanDef = ucfirst(trim($line, ".; \t\n\r\0\x0B"));
                if (mb_strlen($cleanDef) > 6) {
                    $sectionDefs[$currentSection][] = $cleanDef;
                }
            }
        }

        if (empty($sectionDefs) && empty($examples)) {
            return null;
        }

        $defParts = [];
        if (count($sectionDefs) > 1) {
            foreach ($sectionDefs as $sec => $defs) {
                $secLabel = ucfirst($sec);
                $uniqueDefs = array_slice(array_unique($defs), 0, 2);
                if (!empty($uniqueDefs)) {
                    $defParts[] = "• {$secLabel}: " . implode('; ', $uniqueDefs) . '.';
                }
            }
        } elseif (count($sectionDefs) === 1) {
            $onlyDefs = reset($sectionDefs);
            $uniqueDefs = array_slice(array_unique($onlyDefs), 0, 3);
            if (!empty($uniqueDefs)) {
                $defParts[] = implode(' ', array_map(fn($d) => rtrim($d, '.') . '.', $uniqueDefs));
            }
        }

        $definicaoFinal = implode("\n", $defParts);
        $exemploFinal = !empty($examples) ? $examples[0] : null;

        return [
            'definicao' => $definicaoFinal ?: 'Locução e expressão da língua portuguesa.',
            'exemplo_uso' => $exemploFinal,
            'tipo' => $detectedTipo ?: 'idiomatica',
        ];
    }

    /**
     * Extrai significado e exemplos do HTML de expressões do Dicio.
     */
    protected function parseDicioExpressionHtml(string $html, string $expressao): ?array
    {
        $doc = new \DOMDocument();
        libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="UTF-8">' . $html);
        $xpath = new \DOMXPath($doc);

        $significadoNode = $xpath->query('//p[contains(@class, "significado")]')->item(0);
        if (!$significadoNode) return null;

        $clNode = $xpath->query('.//span[contains(@class, "cl")]', $significadoNode)->item(0);
        $rawCl = $clNode ? trim($clNode->textContent) : '';
        $tipo = 'idiomatica';
        if (str_contains(mb_strtolower($rawCl), 'gíria')) $tipo = 'giria';
        elseif (str_contains(mb_strtolower($rawCl), 'provérbio')) $tipo = 'proverbio';
        elseif (str_contains(mb_strtolower($rawCl), 'locução')) $tipo = 'locucao';

        $spans = $xpath->query('.//span[not(@class)]', $significadoNode);
        $defs = [];
        $exemplo = null;

        foreach ($spans as $s) {
            $text = trim($s->textContent);
            if (empty($text)) continue;

            // Se o texto tiver dois pontos com frase de exemplo
            if (str_contains($text, ':')) {
                $parts = explode(':', $text, 2);
                $defPart = ucfirst(trim($parts[0], ".; ")) . '.';
                $exPart = ucfirst(trim($parts[1], ".; ")) . '.';
                $defs[] = $defPart;
                if (!$exemplo && mb_strlen($exPart) > 8) {
                    $exemplo = $exPart;
                }
            } else {
                $defs[] = ucfirst(trim($text, ".; ")) . '.';
            }
        }

        if (empty($defs)) return null;

        return [
            'definicao' => implode(' ', array_slice(array_unique($defs), 0, 3)),
            'exemplo_uso' => $exemplo,
            'tipo' => $tipo,
        ];
    }
}
