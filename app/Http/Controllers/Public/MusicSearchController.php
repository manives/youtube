<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\MusicCategory;
use App\Models\MusicTrack;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MusicSearchController extends Controller
{
    /**
     * Exibe a página do motor de busca de músicas.
     */
    public function index(Request $request)
    {
        $startTime = microtime(true);

        // Carrega gêneros que possuem músicas ativas (Hierárquico com subgêneros)
        $validSearchTracks = MusicTrack::where('is_active', true)
            ->where('status', 'published')
            ->where(function($query) {
                $query->whereNull('exclusive_license_expiration')
                      ->orWhere('exclusive_license_expiration', '<', now()->startOfDay());
            })
            ->get()
            ->filter(fn($track) => $track->isEligibleForPublicDisplay());

        $validSearchTrackIds = $validSearchTracks->pluck('id')->all();

        $genres = [];
        if (!empty($validSearchTrackIds)) {
            $directCategories = \Illuminate\Support\Facades\DB::table('music_tracks')
                ->whereIn('id', $validSearchTrackIds)
                ->whereNotNull('category_id')
                ->select('id as track_id', 'category_id');

            $pivotCategories = \Illuminate\Support\Facades\DB::table('music_track_categories')
                ->whereIn('music_track_id', $validSearchTrackIds)
                ->select('music_track_id as track_id', 'music_category_id as category_id');

            $allTrackCategoryPairs = $directCategories->union($pivotCategories)->get();

            $categoryTracks = [];
            foreach ($allTrackCategoryPairs as $row) {
                $catId = (int)$row->category_id;
                $trackId = (int)$row->track_id;
                $categoryTracks[$catId][$trackId] = true;
            }

            $allCategories = \App\Models\MusicCategory::where('is_active', true)->get(['id', 'parent_id', 'name']);
            $categoriesById = $allCategories->keyBy('id');

            $topLevelCats = [];
            $subCatsByParent = [];

            foreach ($allCategories as $cat) {
                if (is_null($cat->parent_id) || !isset($categoriesById[$cat->parent_id])) {
                    $topLevelCats[$cat->id] = $cat;
                } else {
                    $subCatsByParent[$cat->parent_id][] = $cat;
                }
            }

            $getDescendantIds = function($catId) use (&$getDescendantIds, $subCatsByParent) {
                $ids = [];
                if (!empty($subCatsByParent[$catId])) {
                    foreach ($subCatsByParent[$catId] as $sub) {
                        $ids[] = $sub->id;
                        $ids = array_merge($ids, $getDescendantIds($sub->id));
                    }
                }
                return $ids;
            };

            $mainCats = [];
            foreach ($topLevelCats as $topCatId => $topCat) {
                $topTrackMap = $categoryTracks[$topCatId] ?? [];
                $subgenres = [];

                if (isset($subCatsByParent[$topCatId])) {
                    foreach ($subCatsByParent[$topCatId] as $sub) {
                        $subDescendantIds = array_merge([$sub->id], $getDescendantIds($sub->id));
                        $subTrackMap = [];
                        foreach ($subDescendantIds as $subDescId) {
                            if (!empty($categoryTracks[$subDescId])) {
                                foreach ($categoryTracks[$subDescId] as $tId => $val) {
                                    $subTrackMap[$tId] = true;
                                    $topTrackMap[$tId] = true;
                                }
                            }
                        }
                        $subCount = count($subTrackMap);
                        if ($subCount > 0) {
                            $subgenres[] = [
                                'id' => $sub->id,
                                'name' => $sub->name,
                                'count' => $subCount,
                            ];
                        }
                    }
                    usort($subgenres, fn($a, $b) => strcmp($a['name'], $b['name']));
                }

                $topCount = count($topTrackMap);
                if ($topCount > 0) {
                    $mainCats[] = [
                        'id' => $topCat->id,
                        'name' => $topCat->name,
                        'count' => $topCount,
                        'subgenres' => $subgenres,
                    ];
                }
            }

            $genres = collect($mainCats)
                ->sortBy('name')
                ->values()
                ->toArray();
        }

        // Monta a query base com músicas ativas e publicadas
        $query = MusicTrack::query()
            ->with(['category:id,name,color', 'categories:id,name,color', 'uploader:id,name', 'indicator'])
            ->where('is_active', true)
            ->where('status', 'published')
            ->where(function($q) {
                $q->whereNull('exclusive_license_expiration')
                  ->orWhere('exclusive_license_expiration', '<', now()->startOfDay());
            });

        // ------------------------------------------------------------------
        // FILTRO 1 & 2: Texto livre (título OU letra)
        // ------------------------------------------------------------------
        if ($search = $request->input('q')) {
            $terms = array_filter(explode(' ', trim($search)));
            if (!empty($terms)) {
                $query->where(function ($q) use ($terms) {
                    foreach ($terms as $term) {
                        $q->orWhere('title', 'like', "%{$term}%")
                          ->orWhere('lyrics', 'like', "%{$term}%");
                    }
                });
            }
        }

        // ------------------------------------------------------------------
        // FILTRO 3: Gênero
        // ------------------------------------------------------------------
        if ($genreInput = $request->input('genre_id')) {
            $genreIds = is_array($genreInput) ? $genreInput : explode(',', $genreInput);
            $genreIds = array_filter(array_map('intval', $genreIds));

            $expandedGenreIds = $genreIds;
            if (!empty($genreIds)) {
                $childCategoryIds = \App\Models\MusicCategory::whereIn('parent_id', $genreIds)->pluck('id')->toArray();
                if (!empty($childCategoryIds)) {
                    $expandedGenreIds = array_unique(array_merge($genreIds, $childCategoryIds));
                    $grandChildIds = \App\Models\MusicCategory::whereIn('parent_id', $childCategoryIds)->pluck('id')->toArray();
                    if (!empty($grandChildIds)) {
                        $expandedGenreIds = array_unique(array_merge($expandedGenreIds, $grandChildIds));
                    }
                }
            }

            $query->where(function ($q) use ($expandedGenreIds) {
                $q->whereIn('category_id', $expandedGenreIds)
                  ->orWhereHas('categories', fn ($sq) => $sq->whereIn('music_categories.id', $expandedGenreIds));
            });
        }

        // ------------------------------------------------------------------
        // FILTRO 4: Duração (segundos)
        // short  < 60s | medium 60-90s | long > 90s
        // ------------------------------------------------------------------
        if ($duration = $request->input('duration')) {
            $durationSecondsSql = "(CASE WHEN duration LIKE '%:%' THEN (CAST(SUBSTRING_INDEX(duration, ':', 1) AS UNSIGNED) * 60 + CAST(SUBSTRING_INDEX(duration, ':', -1) AS UNSIGNED)) WHEN duration REGEXP '^[0-9]+$' THEN CAST(duration AS UNSIGNED) ELSE 0 END)";
            match ($duration) {
                'short'  => $query->whereRaw("{$durationSecondsSql} > 0 AND {$durationSecondsSql} < 60"),
                'medium' => $query->whereRaw("{$durationSecondsSql} >= 60 AND {$durationSecondsSql} <= 90"),
                'long'   => $query->whereRaw("{$durationSecondsSql} > 90"),
                default  => null,
            };
        }

        // ------------------------------------------------------------------
        // FILTRO 5: Mood / Sentimento (campo JSON no MusicIndicator)
        // ------------------------------------------------------------------
        if ($moods = $request->input('mood')) {
            $query->whereHas('indicator', function ($q) use ($moods) {
                if (is_array($moods)) {
                    foreach ($moods as $key => $val) {
                        if (is_numeric($val) && $val > 0) {
                            $q->where("mood_{$key}", '>=', $val / 100);
                        }
                    }
                } else {
                    $q->where('result->mood', $moods);
                }
            });
        }

        // ------------------------------------------------------------------
        // FILTRO 6: Energia / Intensidade (campo JSON no MusicIndicator)
        // ------------------------------------------------------------------
        if ($energy = $request->input('energy')) {
            $query->whereHas('indicator', function ($q) use ($energy) {
                $q->where('result->energy', $energy);
            });
        }

        // ------------------------------------------------------------------
        // FILTRO 7: Gênero Vocal da Guia (campo JSON metadata no MusicTrack)
        // ------------------------------------------------------------------
        if ($vocalInput = $request->input('vocal_gender')) {
            $vocals = is_array($vocalInput) ? $vocalInput : explode(',', $vocalInput);
            $query->where(function($q) use ($vocals) {
                foreach ($vocals as $vocal) {
                    $q->orWhereJsonContains('metadata->vocal_genders', trim($vocal));
                }
            });
        }

        // ------------------------------------------------------------------
        // FILTRO 8: Complexidade da Letra (campo JSON no MusicIndicator)
        // ------------------------------------------------------------------
        if ($complexity = $request->input('complexity')) {
            $query->whereHas('indicator', function ($q) use ($complexity) {
                $q->where('result->complexity', $complexity);
            });
        }

        // ------------------------------------------------------------------
        // FILTRO 9: Tamanho do Refrão (campo JSON chorus_settings)
        //   small  → duração < 20s
        //   medium → duração 20-40s
        //   large  → duração > 40s
        // ------------------------------------------------------------------
        if ($chorus = $request->input('chorus')) {
            $query->whereNotNull('chorus_settings');

            // Usando expressão MySQL para comparar a duração do trecho do refrão
            // (end_prod - start_prod) como proxy do tamanho do refrão de produção
            $query->where(function ($q) use ($chorus) {
                switch ($chorus) {
                    case 'small':
                        // prod.end - prod.start < 20
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (
                                 CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2))
                                 - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))
                             ) < 20"
                        );
                        break;
                    case 'medium':
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (
                                 CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2))
                                 - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))
                             ) BETWEEN 20 AND 40"
                        );
                        break;
                    case 'large':
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (
                                 CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2))
                                 - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))
                             ) > 40"
                        );
                        break;
                }
            });
        }

        // ------------------------------------------------------------------
        // FILTRO 10: Licenciamento / Exclusividade
        //   virgin   → sem histórico de licenciamento E external_releases_count = 0
        //   licensed → com histórico OU external_releases_count > 0
        // ------------------------------------------------------------------
        if ($licensing = $request->input('licensing')) {
            if ($licensing === 'virgin') {
                $query->whereDoesntHave('licensingHistory')
                      ->where(function ($q) {
                          $q->whereNull('external_releases_count')
                            ->orWhere('external_releases_count', 0);
                      });
            } elseif ($licensing === 'licensed') {
                $query->where(function ($q) {
                    $q->whereHas('licensingHistory')
                      ->orWhere('external_releases_count', '>', 0);
                });
            }
        }

        // Ordenação
        $sortBy = $request->input('sort', 'recent');
        match ($sortBy) {
            'popular' => $query->orderByDesc('play_count'),
            'az'      => $query->orderBy('title'),
            default   => $query->orderByDesc('created_at'),
        };

        // Pagina os resultados
        $tracks = $query->paginate(18)->withQueryString();

        // Garantir no nível da coleção que apenas faixas 100% elegíveis para exibição pública apareçam na busca
        $filteredCollection = $tracks->getCollection()->reject(function($track) {
            return !$track->isEligibleForPublicDisplay();
        })->values();
        $tracks->setCollection($filteredCollection);

        // Transforma cada track para o formato que o front espera
        $tracks->through(function ($track) {
            return [
                'id'            => $track->id,
                'title'         => $track->title,
                'duration'      => (int) $track->duration,
                'audio_url'     => $track->audio_file_url,
                'cover_url'     => $track->cover_image_url,
                'is_featured'   => $track->is_featured,
                'play_count'    => $track->play_count,
                'external_releases_count' => $track->external_releases_count ?? 0,
                'chorus_settings' => $track->chorus_settings,
                'has_indicator' => $track->indicator !== null,
                'indicator'     => $track->indicator?->result,
                'category'      => $track->category ? [
                    'id'    => $track->category->id,
                    'name'  => $track->category->name,
                    'color' => $track->category->color,
                ] : null,
                'uploader'      => $track->uploader ? [
                    'id'   => $track->uploader->id,
                    'name' => $track->uploader->name,
                ] : null,
                'metadata'      => [
                    'vocal_genders' => $track->metadata['vocal_genders'] ?? [],
                ],
            ];
        });

        $moodColumns = [
            'alegre', 'animado', 'inspirador', 'motivacional', 'festivo',
            'romantico', 'emocional', 'nostalgico', 'reflexivo',
            'triste', 'melancolico', 'sombrio', 'raivoso',
            'adorador', 'contemplativo', 'reverente',
            'epico', 'dramatico', 'poderoso', 'misterioso',
            'calmo', 'sereno', 'relaxante',
            'confiante', 'rebelde', 'sensual'
        ];

        $moodSums = [];
        foreach ($moodColumns as $col) {
            $moodSums[] = \Illuminate\Support\Facades\DB::raw("CAST(SUM(IF(music_indicators.mood_{$col} > 0, 1, 0)) AS UNSIGNED) as {$col}");
        }

        $globalEmotionsObj = \Illuminate\Support\Facades\DB::table('music_tracks')
            ->join('music_indicators', 'music_tracks.id', '=', 'music_indicators.music_track_id')
            ->whereNull('music_tracks.deleted_at')
            ->where('music_tracks.is_active', true)
            ->where('music_tracks.status', 'published')
            ->where('music_indicators.status', 'completed')
            ->select($moodSums)
            ->first();

        $globalEmotions = $globalEmotionsObj ? (array) $globalEmotionsObj : [];

        // Registrar o log da busca
        $defaultMoods = [];
        foreach ($moodColumns as $col) {
            $defaultMoods[$col] = 0;
        }

        $defaultFilters = [
            'genre_id'     => [],
            'duration'     => '',
            'mood'         => $defaultMoods,
            'energy'       => '',
            'vocal_gender' => [],
            'complexity'   => '',
            'chorus'       => '',
            'licensing'    => '',
            'sort'         => 'recent',
        ];

        $finalFilters = [];
        foreach ($defaultFilters as $key => $default) {
            $value = $request->input($key);
            $finalFilters[$key] = is_null($value) ? $default : $value;
        }
        
        $executionTimeMs = (int) round((microtime(true) - $startTime) * 1000);

        $searchLog = \App\Models\SearchLog::create([
            'session_uuid'  => $request->input('browser_session_uuid') ?? session()->getId(),
            'user_id'       => \Illuminate\Support\Facades\Auth::id(),
            'term'          => $request->input('q'),
            'filters'       => $finalFilters,
            'results_count' => $tracks->total(),
            'execution_time_ms' => $executionTimeMs
        ]);

        $trackIds = $tracks->pluck('id')->toArray();
        if (!empty($trackIds)) {
            $pivotData = array_map(function($id) use ($searchLog) {
                return [
                    'search_log_id' => $searchLog->id,
                    'music_track_id' => $id
                ];
            }, $trackIds);
            \Illuminate\Support\Facades\DB::table('search_log_tracks')->insert($pivotData);
        }

        return Inertia::render('Public/Search/Index', [
            'tracks' => $tracks,
            'genres' => $genres,
            'globalEmotions' => $globalEmotions,
            'filters' => $finalFilters,
        ]);
    }

    /**
     * API endpoint to log searches made in the frontend (e.g. composer profile local search).
     */
    public function logFrontendSearch(Request $request)
    {
        $startTime = microtime(true);
        $defaultMoods = [];
        $moodColumns = [
            'alegre', 'animado', 'inspirador', 'motivacional', 'festivo',
            'romantico', 'emocional', 'nostalgico', 'reflexivo',
            'triste', 'melancolico', 'sombrio', 'raivoso',
            'adorador', 'contemplativo', 'reverente',
            'epico', 'dramatico', 'poderoso', 'misterioso',
            'calmo', 'sereno', 'relaxante',
            'confiante', 'rebelde', 'sensual'
        ];
        foreach ($moodColumns as $col) {
            $defaultMoods[$col] = 0;
        }

        $defaultFilters = [
            'genre'        => [],
            'duration'     => '',
            'mood'         => $defaultMoods,
            'energy'       => '',
            'vocal'        => [],
            'complexity'   => '',
            'chorus'       => '',
            'licensing'    => '',
            'sort'         => 'recent',
        ];

        $finalFilters = [];
        foreach ($defaultFilters as $key => $default) {
            $value = $request->input($key);
            $finalFilters[$key] = is_null($value) ? $default : $value;
        }

        $executionTimeMs = $request->input('execution_time_ms', (int) round((microtime(true) - $startTime) * 1000));

        $searchLog = \App\Models\SearchLog::create([
            'session_uuid'  => $request->input('browser_session_uuid') ?? session()->getId(),
            'user_id'       => \Illuminate\Support\Facades\Auth::id(),
            'term'          => $request->input('q'),
            'filters'       => $finalFilters,
            'results_count' => $request->input('results_count', 0),
            'execution_time_ms' => $executionTimeMs
        ]);

        $trackIds = $request->input('track_ids', []);
        if (is_array($trackIds) && !empty($trackIds)) {
            $pivotData = array_map(function($id) use ($searchLog) {
                return [
                    'search_log_id' => $searchLog->id,
                    'music_track_id' => $id
                ];
            }, $trackIds);
            \Illuminate\Support\Facades\DB::table('search_log_tracks')->insert($pivotData);
        }

        return response()->json(['success' => true]);
    }
}
