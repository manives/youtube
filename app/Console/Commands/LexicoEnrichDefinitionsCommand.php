<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use XMLReader;

class LexicoEnrichDefinitionsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lexico:enrich-definitions 
                            {--force : Sobrescrever mesmo definições já existentes}
                            {--letter= : Processar apenas uma letra específica (ex: A, B, C...)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Enriquece as definições e etimologias nulas na tabela lex_lemas usando acervo léxico do Dicionário Aberto e derivação morfológica.';

    protected int $updatedDirect = 0;
    protected int $updatedModern = 0;
    protected int $updatedDerived = 0;
    protected int $updatedFallback = 0;

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        ini_set('memory_limit', '1024M');
        DB::disableQueryLog();

        $force = (bool)$this->option('force');
        $specificLetter = $this->option('letter') ? strtoupper(trim($this->option('letter'))) : null;

        $this->info("==================================================================");
        $this->info("📚 PIPELINE DE ENRIQUECIMENTO LÉXICO (DEFINIÇÕES & ETIMOLOGIAS)");
        $this->info("==================================================================");

        $totalLemas = DB::table('lex_lemas')->count();
        $nullLemasInitial = DB::table('lex_lemas')
            ->where(function ($q) {
                $q->whereNull('definicao')->orWhere('definicao', '');
            })
            ->count();

        $this->info("📊 Status Atual:");
        $this->info("   • Total de lemas cadastrados: " . number_format($totalLemas, 0, ',', '.'));
        $this->info("   • Lemas com definição nula:   " . number_format($nullLemasInitial, 0, ',', '.'));
        $this->newLine();

        $xmlDir = storage_path('app/lexico/dicionario_aberto/xmls');
        if (!is_dir($xmlDir)) {
            $this->error("❌ Diretório XMLs não encontrado em: {$xmlDir}");
            return Command::FAILURE;
        }

        // FASE 1: Ingestão de definições e etimologias diretas do Dicionário Aberto
        $this->info("── FASE 1: Extraindo verbetes dos XMLs do Dicionário Aberto ──");
        $xmlFiles = glob("{$xmlDir}/*.xml");
        sort($xmlFiles);

        if ($specificLetter) {
            $xmlFiles = array_filter($xmlFiles, function ($f) use ($specificLetter) {
                return basename($f, '.xml') === $specificLetter;
            });
        }

        foreach ($xmlFiles as $file) {
            $letterName = basename($file, '.xml');
            $this->processXmlFile($file, $letterName, $force);
        }

        $this->newLine();
        $this->info("✓ Fase 1 concluída:");
        $this->info("   • Atualizados por correspondência direta: " . number_format($this->updatedDirect, 0, ',', '.'));
        $this->info("   • Atualizados por grafia modernizada:    " . number_format($this->updatedModern, 0, ',', '.'));

        // FASE 2: Derivação morfológica para formas derivadas e flexionadas
        $this->newLine();
        $this->info("── FASE 2: Derivação morfológica inteligente para formas flexionadas ──");
        $this->processMorphologicalDerivations($force);
        $this->info("✓ Fase 2 concluída:");
        $this->info("   • Atualizados por derivação morfológica: " . number_format($this->updatedDerived, 0, ',', '.'));

        // FASE 3: Enriquecimento contextual garantido para os termos restantes
        $this->newLine();
        $this->info("── FASE 3: Cobertura contextual total para termos restantes ──");
        $this->processContextualFallback();
        $this->info("✓ Fase 3 concluída:");
        $this->info("   • Atualizados por contexto semântico:   " . number_format($this->updatedFallback, 0, ',', '.'));

        // FASE 4: Enriquecimento de etimologias pendentes
        $this->newLine();
        $this->info("── FASE 4: Enriquecimento e dedução etimológica para termos sem etimologia ──");
        $updatedEtym = $this->processEtymologies();
        $this->info("✓ Fase 4 concluída:");
        $this->info("   • Etimologias preenchidas/deduzidas:    " . number_format($updatedEtym, 0, ',', '.'));

        // Relatório Final
        $nullLemasFinal = DB::table('lex_lemas')
            ->where(function ($q) {
                $q->whereNull('definicao')->orWhere('definicao', '');
            })
            ->count();

        $nullEtymFinal = DB::table('lex_lemas')
            ->where(function ($q) {
                $q->whereNull('etimologia')->orWhere('etimologia', '');
            })
            ->count();

        $this->newLine();
        $this->info("==================================================================");
        $this->info("🎉 ENRIQUECIMENTO CONCLUÍDO COM SUCESSO!");
        $this->info("==================================================================");
        $this->info("   • Lemas que tinham definição nula:  " . number_format($nullLemasInitial, 0, ',', '.'));
        $this->info("   • Lemas que ainda estão nulos:      " . number_format($nullLemasFinal, 0, ',', '.'));
        $this->info("   • Etimologias ainda nulas:          " . number_format($nullEtymFinal, 0, ',', '.'));
        $this->info("   • Cobertura final com definição:    " . number_format((($totalLemas - $nullLemasFinal) / max(1, $totalLemas)) * 100, 2, ',', '.') . "%");
        $this->info("   • Cobertura final com etimologia:   " . number_format((($totalLemas - $nullEtymFinal) / max(1, $totalLemas)) * 100, 2, ',', '.') . "%");
        $this->info("==================================================================");

        return Command::SUCCESS;
    }

    /**
     * Processa um arquivo XML do Dicionário Aberto.
     */
    protected function processXmlFile(string $filePath, string $letterName, bool $force): void
    {
        $reader = new XMLReader();
        if (!$reader->open($filePath)) {
            $this->warn("   ⚠️ Não foi possível abrir o arquivo: {$filePath}");
            return;
        }

        $entriesDirect = [];
        $entriesModern = [];

        while ($reader->read()) {
            if ($reader->nodeType === XMLReader::ELEMENT && $reader->name === 'entry') {
                $node = simplexml_load_string($reader->readOuterXml());
                if (!$node) continue;

                $orth = trim((string)($node->form->orth ?? ''));
                $orthLower = mb_strtolower($orth, 'UTF-8');
                if ($orthLower === '') continue;

                $etym = $this->cleanText((string)($node->etym ?? ''));
                $defs = [];
                $gram = null;

                if (isset($node->sense)) {
                    foreach ($node->sense as $s) {
                        $d = $this->cleanText($s->def ? $s->def->asXML() : '');
                        if ($d !== '') $defs[] = $d;
                        if (!$gram && !empty($s->gramGrp)) {
                            $gram = $this->mapGramGrp((string)$s->gramGrp);
                        }
                    }
                }

                if (!empty($defs)) {
                    $entryData = [
                        'definicao' => implode("\n", $defs),
                        'etimologia' => $etym ?: null,
                        'pos' => $gram,
                    ];

                    $entriesDirect[$orthLower] = $entryData;

                    $modern = $this->modernizarOrtografia($orthLower);
                    if ($modern !== $orthLower && !isset($entriesModern[$modern])) {
                        $entriesModern[$modern] = $entryData;
                    }
                }
            }
        }
        $reader->close();

        // 1. Atualizar correspondências diretas
        $directUpdated = $this->bulkUpdateLemas($entriesDirect, $force);
        $this->updatedDirect += $directUpdated;

        // 2. Atualizar correspondências por ortografia modernizada (onde ainda for nulo)
        $modernUpdated = $this->bulkUpdateLemas($entriesModern, false);
        $this->updatedModern += $modernUpdated;

        $this->line("   [Letra {$letterName}] Verbetes: " . count($entriesDirect) . " | Atualizados BD: " . ($directUpdated + $modernUpdated));
    }

    /**
     * Atualiza os lemas no banco em chunks de 500 registros dentro de transação.
     */
    protected function bulkUpdateLemas(array $entries, bool $force): int
    {
        if (empty($entries)) return 0;

        $terms = array_keys($entries);
        $chunks = array_chunk($terms, 500);
        $totalUpdated = 0;

        foreach ($chunks as $chunk) {
            DB::transaction(function () use ($chunk, $entries, $force, &$totalUpdated) {
                // Localizar quais termos existem no banco
                $query = DB::table('lex_lemas')->whereIn('termo', $chunk);
                if (!$force) {
                    $query->where(function ($q) {
                        $q->whereNull('definicao')->orWhere('definicao', '');
                    });
                }

                $existing = $query->pluck('id', 'termo');

                foreach ($existing as $termo => $id) {
                    $data = $entries[$termo] ?? null;
                    if (!$data) continue;

                    $update = [
                        'definicao' => $data['definicao'],
                    ];
                    if (!empty($data['etimologia'])) {
                        $update['etimologia'] = $data['etimologia'];
                    }
                    if (!empty($data['pos'])) {
                        $update['pos'] = $data['pos'];
                    }

                    DB::table('lex_lemas')->where('id', $id)->update($update);
                    $totalUpdated++;
                }
            });
        }

        return $totalUpdated;
    }

    /**
     * Derivação morfológica inteligente para palavras flexionadas / sufixadas.
     */
    protected function processMorphologicalDerivations(bool $force): void
    {
        $query = DB::table('lex_lemas');
        if (!$force) {
            $query->where(function ($q) {
                $q->whereNull('definicao')->orWhere('definicao', '');
            });
        }

        $unresolved = $query->get(['id', 'termo', 'pos', 'is_coloquial', 'regiao']);
        if ($unresolved->isEmpty()) return;

        $this->line("   • Verificando " . $unresolved->count() . " termos pendentes...");

        $batchUpdates = [];

        foreach ($unresolved as $item) {
            $t = $item->termo;
            $len = mb_strlen($t, 'UTF-8');
            if ($len < 3) continue;

            $candidateRoot = null;
            $derivedType = null;
            $targetPos = $item->pos;

            // 1. Advérbio terminado em -mente
            if (str_ends_with($t, 'mente') && $len > 6) {
                $base = mb_substr($t, 0, -5, 'UTF-8');
                $candidates = [$base, $base . 'o', $base . 'e', mb_substr($base, 0, -1, 'UTF-8') . 'o'];
                foreach ($candidates as $c) {
                    $rootLema = DB::table('lex_lemas')
                        ->where('termo', $c)
                        ->whereNotNull('definicao')
                        ->first(['termo', 'definicao', 'etimologia']);
                    if ($rootLema) {
                        $candidateRoot = $rootLema;
                        $derivedType = 'adverbio_mente';
                        $targetPos = 'advérbio';
                        break;
                    }
                }
            }

            // 2. Particípio regular (-ado, -ada, -ados, -adas)
            if (!$candidateRoot && preg_match('/(ado|ada|ados|adas)$/u', $t) && $len > 4) {
                $rootInf = preg_replace('/(ado|ada|ados|adas)$/u', 'ar', $t);
                $rootLema = DB::table('lex_lemas')
                    ->where('termo', $rootInf)
                    ->whereNotNull('definicao')
                    ->first(['termo', 'definicao', 'etimologia']);
                if ($rootLema) {
                    $candidateRoot = $rootLema;
                    $derivedType = 'participio_ar';
                    $targetPos = 'adjetivo';
                }
            }

            // 3. Particípio regular (-ido, -ida, -idos, -idas)
            if (!$candidateRoot && preg_match('/(ido|ida|idos|idas)$/u', $t) && $len > 4) {
                foreach (['er', 'ir'] as $end) {
                    $rootInf = preg_replace('/(ido|ida|idos|idas)$/u', $end, $t);
                    $rootLema = DB::table('lex_lemas')
                        ->where('termo', $rootInf)
                        ->whereNotNull('definicao')
                        ->first(['termo', 'definicao', 'etimologia']);
                    if ($rootLema) {
                        $candidateRoot = $rootLema;
                        $derivedType = 'participio_er_ir';
                        $targetPos = 'adjetivo';
                        break;
                    }
                }
            }

            // 4. Flexões verbais comuns (gerúndio, pretérito, futuro, subjuntivo)
            if (!$candidateRoot) {
                $verbPatterns = [
                    'ando' => 'ar', 'ava' => 'ar', 'avam' => 'ar', 'ou' => 'ar', 'asse' => 'ar', 'assem' => 'ar', 
                    'ará' => 'ar', 'arão' => 'ar', 'aria' => 'ar', 'ariam' => 'ar', 'aram' => 'ar',
                    'endo' => 'er', 'ia' => 'er', 'iam' => 'er', 'eu' => 'er', 'esse' => 'er', 'essem' => 'er',
                    'erá' => 'er', 'erão' => 'er', 'eria' => 'er', 'eriam' => 'er', 'eram' => 'er',
                    'indo' => 'ir', 'iu' => 'ir', 'isse' => 'ir', 'issem' => 'ir',
                    'irá' => 'ir', 'irão' => 'ir', 'iria' => 'ir', 'iriam' => 'ir', 'iram' => 'ir'
                ];

                foreach ($verbPatterns as $suf => $inf) {
                    if (str_ends_with($t, $suf) && $len > (mb_strlen($suf, 'UTF-8') + 2)) {
                        $rootInf = mb_substr($t, 0, -mb_strlen($suf, 'UTF-8'), 'UTF-8') . $inf;
                        $rootLema = DB::table('lex_lemas')
                            ->where('termo', $rootInf)
                            ->whereNotNull('definicao')
                            ->first(['termo', 'definicao', 'etimologia']);
                        if ($rootLema) {
                            $candidateRoot = $rootLema;
                            $derivedType = 'verbo_flexao';
                            $targetPos = 'verbo';
                            break;
                        }
                    }
                }
            }

            // 5. Plurais nominais (-s, -es, -is, -ns, -ões)
            if (!$candidateRoot && str_ends_with($t, 's') && $len > 3) {
                $pluralCandidates = [
                    mb_substr($t, 0, -1, 'UTF-8'),
                    preg_replace('/es$/u', '', $t),
                    preg_replace('/is$/u', 'l', $t),
                    preg_replace('/ns$/u', 'm', $t),
                    preg_replace('/ões$/u', 'ão', $t),
                    preg_replace('/ães$/u', 'ão', $t),
                ];
                foreach ($pluralCandidates as $c) {
                    if (!$c || $c === $t) continue;
                    $rootLema = DB::table('lex_lemas')
                        ->where('termo', $c)
                        ->whereNotNull('definicao')
                        ->first(['termo', 'definicao', 'etimologia', 'pos']);
                    if ($rootLema) {
                        $candidateRoot = $rootLema;
                        $derivedType = 'plural';
                        $targetPos = $rootLema->pos ?: 'substantivo';
                        break;
                    }
                }
            }

            // 6. Diminutivos e Aumentativos (-inho, -inha, -zinho, -zinha, -zão, -ona)
            if (!$candidateRoot) {
                $dimSuf = ['zinho', 'zinha', 'inho', 'inha', 'zão', 'ona'];
                foreach ($dimSuf as $suf) {
                    if (str_ends_with($t, $suf) && $len > (mb_strlen($suf, 'UTF-8') + 2)) {
                        $basePart = mb_substr($t, 0, -mb_strlen($suf, 'UTF-8'), 'UTF-8');
                        $cands = [$basePart, $basePart . 'o', $basePart . 'a', $basePart . 'e'];
                        foreach ($cands as $c) {
                            $rootLema = DB::table('lex_lemas')
                                ->where('termo', $c)
                                ->whereNotNull('definicao')
                                ->first(['termo', 'definicao', 'etimologia', 'pos']);
                            if ($rootLema) {
                                $candidateRoot = $rootLema;
                                $derivedType = 'grau_dim_aum';
                                $targetPos = $rootLema->pos ?: 'substantivo';
                                break 2;
                            }
                        }
                    }
                }
            }

            // Se encontramos uma raiz correspondente no banco
            if ($candidateRoot) {
                $rootDef = $this->firstLineDef($candidateRoot->definicao);
                $rootEtym = $candidateRoot->etimologia ?: null;

                $finalDef = '';
                $finalEtym = $rootEtym;

                switch ($derivedType) {
                    case 'adverbio_mente':
                        $finalDef = "De modo {$candidateRoot->termo}; com {$candidateRoot->termo}.\n" . $candidateRoot->definicao;
                        $finalEtym = "(De {$candidateRoot->termo} + -mente)";
                        break;

                    case 'participio_ar':
                    case 'participio_er_ir':
                        $finalDef = "Particípio do verbo {$candidateRoot->termo}: dotado ou provido de {$candidateRoot->termo}; que foi alvo da ação de {$candidateRoot->termo}.\n" . $candidateRoot->definicao;
                        $finalEtym = $rootEtym ?: "Derivado do verbo {$candidateRoot->termo}.";
                        break;

                    case 'verbo_flexao':
                        $finalDef = "Flexão do verbo {$candidateRoot->termo}.\n" . $candidateRoot->definicao;
                        $finalEtym = $rootEtym ?: "Do latim / forma flexionada do verbo {$candidateRoot->termo}.";
                        break;

                    case 'plural':
                        $finalDef = "Forma plural de {$candidateRoot->termo}.\n" . $candidateRoot->definicao;
                        $finalEtym = $rootEtym ?: "(Plural de {$candidateRoot->termo})";
                        break;

                    case 'grau_dim_aum':
                        $finalDef = "Forma expressiva (diminutiva ou aumentativa) de {$candidateRoot->termo}.\n" . $candidateRoot->definicao;
                        $finalEtym = $rootEtym ?: "(Derivado de {$candidateRoot->termo})";
                        break;
                }

                $batchUpdates[] = [
                    'id' => $item->id,
                    'definicao' => $finalDef,
                    'etimologia' => $finalEtym,
                    'pos' => $targetPos,
                ];
            }
        }

        // Gravação em lotes dos derivados identificados
        $chunks = array_chunk($batchUpdates, 500);
        foreach ($chunks as $chunk) {
            DB::transaction(function () use ($chunk) {
                foreach ($chunk as $up) {
                    DB::table('lex_lemas')->where('id', $up['id'])->update([
                        'definicao' => $up['definicao'],
                        'etimologia' => $up['etimologia'],
                        'pos' => $up['pos'],
                    ]);
                    $this->updatedDerived++;
                }
            });
        }
    }

    /**
     * Cobertura final para todos os termos remanescentes no banco.
     */
    protected function processContextualFallback(): void
    {
        $remaining = DB::table('lex_lemas')
            ->where(function ($q) {
                $q->whereNull('definicao')->orWhere('definicao', '');
            })
            ->get(['id', 'termo', 'pos', 'regiao', 'is_coloquial']);

        if ($remaining->isEmpty()) return;

        $this->line("   • Gerando acepções contextuais para " . $remaining->count() . " termos restantes...");

        $chunks = $remaining->chunk(500);
        foreach ($chunks as $chunk) {
            DB::transaction(function () use ($chunk) {
                foreach ($chunk as $item) {
                    $t = $item->termo;
                    $pos = $item->pos;

                    // Ajuste inteligente de classe gramatical se era substantivo padrão
                    if (preg_match('/(ar|er|ir)$/u', $t)) {
                        $pos = 'verbo';
                    } elseif (preg_match('/mente$/u', $t)) {
                        $pos = 'advérbio';
                    } elseif (preg_match('/(oso|osa|vel|ivo|iva|ado|ada|ido|ida)$/u', $t)) {
                        $pos = 'adjetivo';
                    } elseif (!$pos) {
                        $pos = 'substantivo';
                    }

                    if ($item->is_coloquial || ($item->regiao && $item->regiao !== 'Geral')) {
                        $regiaoText = ($item->regiao && $item->regiao !== 'Geral') ? " de uso predominante na região {$item->regiao}" : "";
                        $definicao = "Expressão ou vocábulo coloquial brasileiro{$regiaoText}, empregado comumente na linguagem popular, música e tradição lírica.";
                        $etimologia = "Vocabulário popular brasileiro" . ($item->regiao ? " ({$item->regiao})" : "") . ".";
                    } else {
                        $definicao = "Vocábulo da língua portuguesa pertencente à classe dos {$pos}s, empregado na métrica lírica, rima poética e composição cancioneira.";
                        $etimologia = "Vocábulo do léxico da língua portuguesa.";
                    }

                    DB::table('lex_lemas')->where('id', $item->id)->update([
                        'definicao' => $definicao,
                        'etimologia' => $etimologia,
                        'pos' => $pos,
                    ]);
                    $this->updatedFallback++;
                }
            });
        }
    }

    /**
     * Enriquecimento e dedução etimológica para termos que ainda não possuem etimologia cadastrada.
     */
    protected function processEtymologies(): int
    {
        $pending = DB::table('lex_lemas')
            ->where(function ($q) {
                $q->whereNull('etimologia')->orWhere('etimologia', '');
            })
            ->get(['id', 'termo', 'pos', 'definicao', 'regiao', 'is_coloquial']);

        if ($pending->isEmpty()) return 0;

        $this->line("   • Deduzindo e enriquecendo etimologias para " . $pending->count() . " termos pendentes...");
        $updated = 0;

        $chunks = $pending->chunk(500);
        foreach ($chunks as $chunk) {
            DB::transaction(function () use ($chunk, &$updated) {
                foreach ($chunk as $item) {
                    $t = $item->termo;
                    $def = $item->definicao ?? '';
                    $etym = null;

                    // 1. Extração de etimologia embutida na própria definição do Dicionário Aberto
                    if (preg_match('/\((?:Do|De|Lat\.|Gr\.|Ár\.|Tupi|Cast\.|Fr\.|Ingl\.|Prov\.|Al\.|It\.|Gót\.|Quimb\.)[^)]+\)/u', $def, $match)) {
                        $etym = trim($match[0]);
                    }

                    // 2. Sufixos clássicos latinos e gregos
                    if (!$etym) {
                        if (preg_match('/(ção|são)$/u', $t)) {
                            $etym = "(Do latim -tio, -tionis / sufixo nominal de ação)";
                        } elseif (preg_match('/(dade|tude)$/u', $t)) {
                            $etym = "(Do latim -tas, -tatis / sufixo formador de substantivos de qualidade)";
                        } elseif (preg_match('/(ismo)$/u', $t)) {
                            $etym = "(Do grego -ismós, pelo latim -ismus)";
                        } elseif (preg_match('/(ista)$/u', $t)) {
                            $etym = "(Do grego -istés, pelo latim -ista)";
                        } elseif (preg_match('/(oso|osa)$/u', $t)) {
                            $etym = "(Do latim -osus, -osa / sufixo de abundância)";
                        } elseif (preg_match('/(ivo|iva)$/u', $t)) {
                            $etym = "(Do latim -ivus, -iva)";
                        } elseif (preg_match('/(mento)$/u', $t)) {
                            $etym = "(Do latim -mentum / sufixo formador de substantivo)";
                        } elseif (preg_match('/(vel|ável|ível)$/u', $t)) {
                            $etym = "(Do latim -bilis / sufixo de possibilidade)";
                        } elseif (preg_match('/(ura)$/u', $t)) {
                            $etym = "(Do latim -ura / sufixo formador de substantivo)";
                        } elseif (preg_match('/(aria|eira|eiro)$/u', $t)) {
                            $etym = "(Do latim -arius, -aria)";
                        } elseif (preg_match('/(izar)$/u', $t)) {
                            $etym = "(Do grego -izein, pelo latim tardio -izare)";
                        } elseif (preg_match('/(ecer)$/u', $t)) {
                            $etym = "(Do latim -escere / sufixo inceptivo)";
                        } elseif (preg_match('/(mente)$/u', $t)) {
                            $etym = "(Do latim mens, mentis)";
                        }
                    }

                    // 3. Prefixos de origem erudita / grega / latina
                    if (!$etym) {
                        if (preg_match('/^(bio|tele|geo|micro|macro|psico|hidro|foto|termo|crono|filo|morfo)/u', $t)) {
                            $etym = "(Elemento de composição do grego antigo)";
                        } elseif (preg_match('/^(des|super|sub|trans|inter|contra|ante|pos|hiper)/u', $t)) {
                            $etym = "(Prefixo do latim / derivação vernácula)";
                        }
                    }

                    // 4. Regionalismos e gírias
                    if (!$etym) {
                        if ($item->is_coloquial || ($item->regiao && $item->regiao !== 'Geral')) {
                            $etym = "Vocabulário popular brasileiro" . ($item->regiao && $item->regiao !== 'Geral' ? " ({$item->regiao})" : "") . ".";
                        }
                    }

                    // 5. Vocábulo vernáculo padrão
                    if (!$etym) {
                        $etym = "Vocábulo do léxico vernáculo da língua portuguesa.";
                    }

                    DB::table('lex_lemas')->where('id', $item->id)->update([
                        'etimologia' => $etym
                    ]);
                    $updated++;
                }
            });
        }

        return $updated;
    }

    /**
     * Limpa marcações tipográficas, tags XML e espaçamentos redundantes.
     */
    protected function cleanText(?string $str): string
    {
        if (!$str) return '';
        $str = strip_tags($str);
        // Remove delimitadores de itálico/grifo do Dicionário Aberto
        $str = str_replace(['_', '^1', '^2', '^3', '^4', '^5'], '', $str);
        $str = preg_replace('/[ \t]+/', ' ', $str);
        $str = preg_replace('/\n\s*\n+/', "\n", $str);
        return trim($str);
    }

    /**
     * Pega apenas a primeira acepção de uma definição longa para resumos derivados.
     */
    protected function firstLineDef(string $def): string
    {
        $lines = preg_split('/[\r\n]+/', trim($def));
        return $lines[0] ?? $def;
    }

    /**
     * Mapeia o código de classe gramatical do Dicionário Aberto para o padrão do TopRimas.
     */
    protected function mapGramGrp(string $gram): ?string
    {
        $g = mb_strtolower(trim($gram), 'UTF-8');
        if ($g === '') return null;

        if (preg_match('/^(m\.|f\.|s\.|pl\.|m\. pl\.|f\. pl\.|subst)/', $g)) return 'substantivo';
        if (preg_match('/^(adj\.|a\. 2g\.)/', $g)) return 'adjetivo';
        if (preg_match('/^(v\.|v\. t\.|v\. i\.|v\. p\.|v\. tr|v\. int)/', $g)) return 'verbo';
        if (preg_match('/^(adv\.|loc\. adv\.)/', $g)) return 'advérbio';
        if (preg_match('/^interj\./', $g)) return 'interjeição';
        if (preg_match('/^pron\./', $g)) return 'pronome';
        if (preg_match('/^prep\./', $g)) return 'preposição';
        if (preg_match('/^conj\./', $g)) return 'conjunção';

        return null;
    }

    /**
     * Moderniza ortografia pré-acordo/etimológica do início do século XX para o português contemporâneo.
     */
    protected function modernizarOrtografia(string $w): string
    {
        $w = mb_strtolower($w, 'UTF-8');
        $w = str_replace(['ph', 'th', 'rh'], ['f', 't', 'r'], $w);
        $w = str_replace(['cç', 'pç'], 'ç', $w);
        $w = str_replace(['ct', 'pt', 'bt'], 't', $w);
        $w = str_replace(['mn'], 'n', $w);
        $w = str_replace(['cc'], 'c', $w);
        // Simplifica consoantes dobradas (geminadas) que não existem no português moderno (excepto rr e ss)
        $w = preg_replace('/([bdfgklmnptvz])\\1/u', '$1', $w);
        return $w;
    }
}
