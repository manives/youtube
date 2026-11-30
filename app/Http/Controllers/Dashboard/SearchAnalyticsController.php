<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SearchAnalyticsController extends Controller
{
    /**
     * Renderiza a página principal de Análise de Pesquisas
     */
    public function index()
    {
        return Inertia::render('DashboardV2/SearchAnalytics/Index');
    }

    /**
     * Retorna o payload JSON com os dados para alimentar o Dashboard
     */
    public function data(Request $request)
    {
        $period = $request->get('period', '30d');
        
        $startDate = match ($period) {
            '7d' => now()->subDays(7),
            '30d' => now()->subDays(30),
            '90d' => now()->subDays(90),
            '12m' => now()->subMonths(12),
            default => now()->subDays(30),
        };

        $baseQuery = \App\Models\SearchLog::where('created_at', '>=', $startDate);
        
        $totalSearches = (clone $baseQuery)->count();
        $searchesWithResults = (clone $baseQuery)->where('results_count', '>', 0)->count();
        $searchesWithoutResults = (clone $baseQuery)->where('results_count', 0)->count();

        // Calcular médias de filtros usados
        // Since filters is a JSON column, we need to get them to calculate the average.
        // For performance on large sets, we might need raw queries, but for now getting all or a chunk is fine.
        $allLogs = (clone $baseQuery)->get(['filters', 'term', 'results_count', 'session_uuid', 'created_at', 'execution_time_ms']);
        
        $totalFiltersUsed = 0;
        $filterCounts = [];
        $filterDistribution = [
            '0 filtros' => 0, '1 filtro' => 0, '2 filtros' => 0, '3 filtros' => 0, '4 filtros' => 0, '5+ filtros' => 0
        ];
        
        $wordsCount = [];
        
        // Maps filter keys to display names
        $filterNamesMap = [
            'q' => 'Título/Letra',
            'genre_id' => 'Gênero',
            'mood' => 'Mood',
            'energy' => 'Energia',
            'vocal_gender' => 'Voz',
            'complexity' => 'Complexidade',
            'duration' => 'Duração',
            'chorus' => 'Refrão (duração)',
            'licensing' => 'Licenciamento',
        ];

        $rankingsData = [
            'genres' => [], 'moods' => [], 'energy' => [], 'voice' => [], 'complexity' => [], 'duration' => [], 'licensing' => []
        ];
        $crossingsData = [];

        foreach ($allLogs as $log) {
            $filters = is_string($log->filters) ? json_decode($log->filters, true) : $log->filters;
            $filters = $filters ?: [];
            
            $count = 0;
            
            // Handle search terms
            if (!empty($log->term)) {
                $count++;
                $filterCounts['Título/Letra'] = ($filterCounts['Título/Letra'] ?? 0) + 1;
                
                // Words
                $words = explode(' ', mb_strtolower($log->term));
                foreach ($words as $w) {
                    $w = trim(preg_replace('/[^a-z0-9áéíóúãõç]/i', '', $w));
                    if (strlen($w) > 2 && !in_array($w, ['das', 'dos', 'com', 'que', 'por'])) {
                        $wordsCount[$w] = ($wordsCount[$w] ?? 0) + 1;
                    }
                }
            }
            
            $activeFiltersForCrossing = [];

            foreach ($filters as $k => $v) {
                if (!isset($filterNamesMap[$k])) continue;
                
                $isActive = false;
                if ($k === 'mood' && is_array($v)) {
                    // mood é array associativo — ativo se qualquer valor > 0
                    $isActive = count(array_filter($v, fn($x) => $x > 0)) > 0;
                } elseif (is_array($v)) {
                    // genre_id, vocal_gender — ativo se não vazio
                    $isActive = count(array_filter($v)) > 0;
                } else {
                    // string: ativo se não vazio e não for o padrão
                    $defaults = ['sort' => 'recent'];
                    $isActive = !empty($v) && ($v !== ($defaults[$k] ?? null));
                }

                if ($isActive) {
                    $count++;
                    $name = $filterNamesMap[$k];
                    $filterCounts[$name] = ($filterCounts[$name] ?? 0) + 1;
                    $activeFiltersForCrossing[] = $name;

                    // Rankings tracking
                    if ($k === 'genre_id' && is_array($v)) {
                        foreach ($v as $gid) {
                            $rankingsData['genres'][$gid] = ($rankingsData['genres'][$gid] ?? 0) + 1;
                        }
                    } elseif ($k === 'mood' && is_array($v)) {
                        foreach ($v as $mk => $mv) {
                            if ($mv > 0) {
                                $rankingsData['moods'][$mk] = ($rankingsData['moods'][$mk] ?? 0) + 1;
                            }
                        }
                    } elseif ($k === 'energy') {
                        $rankingsData['energy'][$v] = ($rankingsData['energy'][$v] ?? 0) + 1;
                    } elseif ($k === 'vocal_gender' && is_array($v)) {
                        foreach ($v as $vv) {
                            $rankingsData['voice'][$vv] = ($rankingsData['voice'][$vv] ?? 0) + 1;
                        }
                    } elseif ($k === 'complexity') {
                        $rankingsData['complexity'][$v] = ($rankingsData['complexity'][$v] ?? 0) + 1;
                    } elseif ($k === 'duration') {
                        $rankingsData['duration'][$v] = ($rankingsData['duration'][$v] ?? 0) + 1;
                    } elseif ($k === 'licensing') {
                        $rankingsData['licensing'][$v] = ($rankingsData['licensing'][$v] ?? 0) + 1;
                    }
                }
            }
            
            if (!empty($log->term)) {
                $activeFiltersForCrossing[] = 'Título/Letra';
            }

            if (count($activeFiltersForCrossing) > 1) {
                sort($activeFiltersForCrossing);
                $crossingKey = implode(' + ', $activeFiltersForCrossing);
                $crossingsData[$crossingKey] = ($crossingsData[$crossingKey] ?? 0) + 1;
            }
            
            $totalFiltersUsed += $count;
            
            if ($count === 0) {
                // Busca sem filtro — conta na distribuição como "0 filtros"
                $filterDistribution['0 filtros'] = ($filterDistribution['0 filtros'] ?? 0) + 1;
            } elseif ($count === 1) $filterDistribution['1 filtro']++;
            elseif ($count === 2) $filterDistribution['2 filtros']++;
            elseif ($count === 3) $filterDistribution['3 filtros']++;
            elseif ($count === 4) $filterDistribution['4 filtros']++;
            elseif ($count >= 5) $filterDistribution['5+ filtros']++;
        }

        $formattedRankings = [
            'genres' => [], 'moods' => [], 'energy' => [], 'voice' => [], 'complexity' => [], 'duration' => [], 'licensing' => []
        ];

        // Genres
        $genreIds = array_keys($rankingsData['genres']);
        $genresMap = \App\Models\MusicCategory::whereIn('id', $genreIds)->pluck('name', 'id')->toArray();
        foreach ($rankingsData['genres'] as $id => $count) {
            $formattedRankings['genres'][] = [
                'name' => $genresMap[$id] ?? "Gênero #{$id}",
                'searches' => $count,
                'growth' => 0
            ];
        }
        usort($formattedRankings['genres'], fn($a, $b) => $b['searches'] <=> $a['searches']);

        // Moods
        $moodEmojis = [
            'alegre' => '😄', 'animado' => '😁', 'inspirador' => '✨', 'motivacional' => '💪', 
            'festivo' => '🎉', 'romantico' => '🥰', 'emocional' => '🥺', 'nostalgico' => '🕰️', 
            'reflexivo' => '🤔', 'triste' => '😢', 'melancolico' => '😔', 'sombrio' => '🌑', 
            'raivoso' => '😡', 'adorador' => '🙌', 'contemplativo' => '😌', 'reverente' => '🙏', 
            'epico' => '🔥', 'dramatico' => '🎭', 'poderoso' => '⚡', 'misterioso' => '🕵️', 
            'calmo' => '🧘', 'sereno' => '🕊️', 'relaxante' => '🍵', 'confiante' => '😎', 
            'rebelde' => '🤘', 'sensual' => '💋'
        ];
        $totalMoods = array_sum($rankingsData['moods']) ?: 1;
        foreach ($rankingsData['moods'] as $m => $count) {
            $formattedRankings['moods'][] = [
                'emoji' => $moodEmojis[$m] ?? '😃',
                'name' => ucfirst($m),
                'searches' => $count,
                'percent' => round(($count / $totalMoods) * 100)
            ];
        }
        usort($formattedRankings['moods'], fn($a, $b) => $b['searches'] <=> $a['searches']);

        // Generic function for the rest
        $formatGeneric = function($dataArray) {
            $result = [];
            $total = array_sum($dataArray) ?: 1;
            foreach ($dataArray as $name => $count) {
                $result[] = [
                    'name' => ucfirst($name),
                    'searches' => $count,
                    'percent' => round(($count / $total) * 100)
                ];
            }
            usort($result, fn($a, $b) => $b['searches'] <=> $a['searches']);
            return $result;
        };

        $formattedRankings['energy'] = $formatGeneric($rankingsData['energy']);
        $formattedRankings['voice'] = $formatGeneric($rankingsData['voice']);
        $formattedRankings['complexity'] = $formatGeneric($rankingsData['complexity']);
        
        $durationMap = ['short' => 'Menos de 60s', 'medium' => '60 a 90s', 'long' => 'Mais de 90s'];
        $mappedDurations = [];
        foreach ($rankingsData['duration'] as $k => $c) {
            $mappedDurations[$durationMap[$k] ?? $k] = $c;
        }
        $formattedRankings['duration'] = $formatGeneric($mappedDurations);
        $formattedRankings['licensing'] = $formatGeneric($rankingsData['licensing']);
        
        // Crossings
        $formattedCrossings = [];
        arsort($crossingsData);
        $colors = ['green', 'blue', 'orange'];
        foreach ($crossingsData as $key => $count) {
            $names = explode(' + ', $key);
            $filters = [];
            foreach ($names as $i => $n) {
                $filters[] = ['name' => $n, 'color' => $colors[$i % count($colors)]];
            }
            $formattedCrossings[] = [
                'filters' => $filters,
                'searches' => $count
            ];
        }

        $avgFilters = $totalSearches > 0 ? round($totalFiltersUsed / $totalSearches, 1) : 0;
        
        // Conversions
        $convertedSearches = 0;

        if ($totalSearches > 0) {
            $searchSessions = $allLogs->pluck('session_uuid')->filter()->unique();
            $plays = \App\Models\TrackPlay::whereIn('session_uuid', $searchSessions)
                ->where('updated_at', '>=', $startDate)
                ->get(['session_uuid', 'updated_at'])
                ->groupBy('session_uuid');

            $groupedLogs = $allLogs->groupBy('session_uuid');

            foreach ($groupedLogs as $uuid => $sessionLogs) {
                $sessionLogs = $sessionLogs->sortBy('created_at')->values();
                $sessionPlays = $plays->get($uuid, collect())->sortBy('updated_at')->values();

                if ($sessionPlays->isEmpty()) {
                    continue;
                }

                foreach ($sessionLogs as $index => $log) {
                    $nextLog = $sessionLogs->get($index + 1);
                    
                    // Uma busca converte se houver um play APÓS ela, mas ANTES da próxima busca
                    $hasConversion = $sessionPlays->contains(function($play) use ($log, $nextLog) {
                        if ($play->updated_at <= $log->created_at) {
                            return false;
                        }
                        if ($nextLog && $play->updated_at >= $nextLog->created_at) {
                            return false;
                        }
                        // Limite de 1 hora para evitar outliers absurdos
                        if ($play->updated_at->diffInSeconds($log->created_at) > 3600) {
                            return false;
                        }
                        return true;
                    });

                    if ($hasConversion) {
                        $convertedSearches++;
                    }
                }
            }
        }
        
        $conversionRate = $totalSearches > 0 ? round(($convertedSearches / $totalSearches) * 100, 1) : 0;
        
        // Tempo de Execução da Busca
        $avgTimeMs = $allLogs->count() > 0 ? $allLogs->avg('execution_time_ms') : null;
        $avgTimeToFind = $avgTimeMs !== null ? round($avgTimeMs / 1000, 3) : null;

        // Formatar filtros usados para UI
        $filtersUsedFormatted = [];
        foreach ($filterCounts as $name => $count) {
            $filtersUsedFormatted[] = [
                'name' => $name,
                'count' => $count,
                'percent' => $totalFiltersUsed > 0 ? round(($count / $totalFiltersUsed) * 100) : 0,
                'rate' => $totalFiltersUsed > 0 ? round(($count / $totalFiltersUsed) * 100) : 0 // Compatibilidade
            ];
        }
        usort($filtersUsedFormatted, fn($a, $b) => $b['percent'] <=> $a['percent']);

        // Formatar top palavras
        arsort($wordsCount);
        $topWords = [];
        $wordCloud = [];
        $i = 0;
        foreach ($wordsCount as $w => $c) {
            if ($i < 50) $topWords[] = ['word' => $w, 'searches' => $c];
            if ($i < 20) $wordCloud[] = ['text' => $w, 'value' => $c * 10];
            $i++;
        }

        // Filters distribution UI
        $filtersDistUI = [];
        foreach ($filterDistribution as $k => $v) {
            $filtersDistUI[] = [
                'name' => $k, 
                'count' => $v,
                'value' => $totalSearches > 0 ? round(($v / $totalSearches) * 100) : 0
            ];
        }

        // Evolution chart (Grouping by day or month depending on period)
        $evolutionChart = [];
        if ($period === '12m') {
            $grouped = $allLogs->groupBy(fn($l) => $l->created_at->format('M/Y'));
        } else {
            $grouped = $allLogs->groupBy(fn($l) => $l->created_at->format('d/m'));
        }
        foreach ($grouped as $date => $group) {
            $evolutionChart[] = ['name' => $date, 'value' => $group->count()];
        }

        // ── Músicas Mais Encontradas ──────────────────────────────────────────────
        // Contar quantas vezes cada música retornou como resultado de uma busca no período
        $mostFoundSongs = [];

        $topFoundTracks = \Illuminate\Support\Facades\DB::table('search_log_tracks')
            ->join('search_logs', 'search_log_tracks.search_log_id', '=', 'search_logs.id')
            ->where('search_logs.created_at', '>=', $startDate)
            ->select('search_log_tracks.music_track_id', \Illuminate\Support\Facades\DB::raw('count(*) as total'))
            ->groupBy('search_log_tracks.music_track_id')
            ->orderByDesc('total')
            ->take(50)
            ->get();

        $foundTrackIds = $topFoundTracks->pluck('music_track_id')->toArray();

        if (!empty($foundTrackIds)) {
            $tracksMap = \App\Models\MusicTrack::whereIn('id', $foundTrackIds)->pluck('title', 'id');
            foreach ($topFoundTracks as $found) {
                if (isset($tracksMap[$found->music_track_id])) {
                    $mostFoundSongs[] = [
                        'name'        => $tracksMap[$found->music_track_id],
                        'appearances' => (int) $found->total,
                    ];
                }
            }
        }

        // ── Músicas Nunca Encontradas ─────────────────────────────────────────────
        // Músicas publicadas e ativas que NÃO apareceram em nenhuma busca no período
        $allFoundInPeriod = \Illuminate\Support\Facades\DB::table('search_log_tracks')
            ->join('search_logs', 'search_log_tracks.search_log_id', '=', 'search_logs.id')
            ->where('search_logs.created_at', '>=', $startDate)
            ->distinct()
            ->pluck('search_log_tracks.music_track_id')
            ->filter()
            ->toArray();

        $neverFoundSongs = [];
        $neverFoundQuery = \App\Models\MusicTrack::where('is_active', true)
            ->where('status', 'published')
            ->whereNotIn('id', $allFoundInPeriod ?: [0])
            ->orderBy('id', 'asc') // Ordenar das mais antigas para as mais novas
            ->take(50)
            ->get(['title', 'play_count']);

        foreach ($neverFoundQuery as $track) {
            $neverFoundSongs[] = [
                'name'     => $track->title,
                'searches' => 0, // Nunca foi encontrada
            ];
        }

        // Mocks for complex aggregations that require huge queries (for now keep them for UI completeness)
        // Heatmap, Rankings, Success rate, and Filter crossings
        $heatmapData = $this->generateHeatmapData($allLogs);

        return response()->json([
            'kpis' => [
                'total_searches' => $totalSearches,
                'total_searches_growth' => 0, // Mocked growth
                'searches_with_results_count' => $searchesWithResults,
                'searches_without_results_count' => $searchesWithoutResults,
                'searches_with_results' => $totalSearches > 0 ? round(($searchesWithResults / $totalSearches) * 100, 1) : 0,
                'searches_without_results' => $totalSearches > 0 ? round(($searchesWithoutResults / $totalSearches) * 100, 1) : 0,
                'average_filters_used' => $avgFilters,
                'average_time_to_find' => $avgTimeToFind,
                'average_time_to_find_growth' => 0,
                'conversion_rate' => $conversionRate
            ],
            'filters_used' => $filtersUsedFormatted,
            'evolution_chart' => $evolutionChart,
            'heatmap_data' => $heatmapData,
            'filters_distribution' => $filtersDistUI,
            'success_rate' => $filtersUsedFormatted, // Same distribution for now
            'rankings' => $formattedRankings,
            'word_cloud' => empty($wordCloud) ? [['text' => 'nenhuma', 'value' => 10]] : $wordCloud,
            'top_words' => $topWords,
            'filter_crossings' => $formattedCrossings,
            'most_found_songs' => $mostFoundSongs,
            'never_found_songs' => $neverFoundSongs,
            'insights' => $this->generateInsights($allLogs, $startDate, $totalSearches, $searchesWithResults, $topWords, $formattedRankings),
        ]);
    }

    private function generateInsights($allLogs, $startDate, $totalSearches, $searchesWithResults, $topWords, $rankings)
    {
        $insights = [];

        if ($totalSearches === 0) {
            return [['icon' => 'Activity', 'color' => 'gray', 'text' => 'Sem dados suficientes para gerar insights neste período.']];
        }

        // --- INSIGHT 1: Taxa de resultados ---
        $withResultsPct = $totalSearches > 0 ? round(($searchesWithResults / $totalSearches) * 100) : 0;
        if ($withResultsPct >= 80) {
            $insights[] = ['icon' => 'TrendingUp', 'color' => 'green', 'text' => "{$withResultsPct}% das buscas retornaram resultados — catálogo bem coberto!"];
        } elseif ($withResultsPct < 50) {
            $insights[] = ['icon' => 'AlertCircle', 'color' => 'red', 'text' => "Apenas {$withResultsPct}% das buscas encontraram músicas. Considere expandir o catálogo."];
        } else {
            $insights[] = ['icon' => 'Activity', 'color' => 'orange', 'text' => "{$withResultsPct}% das buscas retornaram resultados. Há oportunidade de melhoria."];
        }

        // --- INSIGHT 2: Filtro mais usado ---
        $filterCounts = [];
        foreach ($allLogs as $log) {
            $filters = is_array($log->filters) ? $log->filters : (json_decode($log->filters, true) ?? []);
            foreach ($filters as $key => $val) {
                if ($key === 'sort' || $key === 'mood') continue;
                $isActive = is_array($val) ? !empty(array_filter($val)) : (!empty($val) && $val !== '0');
                if ($isActive) {
                    $filterCounts[$key] = ($filterCounts[$key] ?? 0) + 1;
                }
            }
        }
        if (!empty($filterCounts)) {
            arsort($filterCounts);
            $topFilter = array_key_first($filterCounts);
            $topFilterCount = $filterCounts[$topFilter];
            $filterLabels = ['genre_id' => 'Gênero', 'duration' => 'Duração', 'energy' => 'Energia', 'vocal_gender' => 'Voz', 'complexity' => 'Complexidade', 'chorus' => 'Refrão', 'licensing' => 'Licenciamento', 'q' => 'Texto livre'];
            $filterName = $filterLabels[$topFilter] ?? $topFilter;
            $pct = round(($topFilterCount / $totalSearches) * 100);
            $insights[] = ['icon' => 'Filter', 'color' => 'purple', 'text' => "O filtro \"{$filterName}\" é o mais usado — presente em {$pct}% das pesquisas."];
        }

        // --- INSIGHT 3: Palavra mais pesquisada ---
        if (!empty($topWords)) {
            $top = $topWords[0];
            $insights[] = ['icon' => 'Search', 'color' => 'blue', 'text' => 'A palavra "' . $top['word'] . '" lidera as buscas com ' . $top['searches'] . ' pesquisa(s) no periodo.'];
        }

        // --- INSIGHT 4: Gênero mais buscado ---
        if (!empty($rankings['genre'])) {
            $topGenre = $rankings['genre'][0];
            $insights[] = ['icon' => 'Music', 'color' => 'orange', 'text' => 'Genero "' . $topGenre['name'] . '" foi o mais buscado com ' . $topGenre['searches'] . ' pesquisa(s) — ' . $topGenre['percent'] . '% do total.'];
        }

        // --- INSIGHT 5: Buscas sem resultado (alerta) ---
        $withoutResults = $totalSearches - $searchesWithResults;
        if ($withoutResults > 0) {
            $insights[] = ['icon' => 'AlertCircle', 'color' => 'red', 'text' => "{$withoutResults} busca(s) não encontraram nenhuma música. Avalie os termos mais comuns sem resultado."];
        }

        return array_slice($insights, 0, 5);
    }

    private function generateHeatmapData($logs)
    {
        $days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
        $hours = ['06h', '08h', '10h', '12h', '14h', '16h', '18h', '20h', '22h'];
        $data = [];
        
        $map = [];
        foreach ($logs as $log) {
            // map day 1 (Mon) -> Seg, map hour
            $dayOfWeek = $log->created_at->dayOfWeekIso; // 1 = Mon, 7 = Sun
            $h = $log->created_at->hour;
            $hBucket = str_pad(floor($h / 2) * 2, 2, '0', STR_PAD_LEFT) . 'h'; // 06h, 08h...
            
            $dStr = $days[$dayOfWeek - 1] ?? 'Seg';
            
            if (!isset($map[$dStr][$hBucket])) {
                $map[$dStr][$hBucket] = 0;
            }
            $map[$dStr][$hBucket]++;
        }

        foreach ($days as $day) {
            foreach ($hours as $hour) {
                $count = $map[$day][$hour] ?? 0;
                $data[] = [
                    'day' => $day,
                    'hour' => $hour,
                    'intensity' => $count > 0 ? min(100, max(5, $count * 5)) : 5
                ];
            }
        }

        return $data;
    }
}
