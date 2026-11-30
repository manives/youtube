<?php

namespace App\Http\Controllers;

use App\Models\ComposerLandpage;
use App\Models\MusicTrack;
use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PublicProfileController extends Controller
{
    public function callAction($method, $parameters)
    {
        if (isset($parameters['slug'])) {
            $landpage = ComposerLandpage::where('slug', $parameters['slug'])
                ->with('user')
                ->first();
                
            // Redirecionamento 301 para links legados terminados em -{id}
            if (!$landpage && preg_match('/-(\d+)$/', $parameters['slug'], $matches)) {
                $legacyLandpage = ComposerLandpage::where('user_id', $matches[1])->first();
                if ($legacyLandpage && !empty($legacyLandpage->slug) && $legacyLandpage->slug !== $parameters['slug']) {
                    return redirect()->route('public.profile', $legacyLandpage->slug, 301);
                }
            }

            if (!$landpage || !$landpage->user || $landpage->user->is_blocked) {
                return Inertia::render('Public/Profile/Show', [
                    'landpage' => $landpage ?: [
                        'slug' => $parameters['slug'],
                        'title' => 'Perfil Indisponível',
                        'is_published' => false,
                        'is_not_found' => true
                    ],
                    'user' => [
                        'name' => $landpage && $landpage->user ? ($landpage->user->nome_artistico ?: $landpage->user->name) : 'Compositor',
                        'photo' => $landpage && $landpage->user ? $landpage->user->photo_url : null,
                        'photo_thumbnails' => $landpage && $landpage->user ? $landpage->user->profile_photo_thumbnails : null,
                        'profile_photo_thumbnails' => $landpage && $landpage->user ? $landpage->user->profile_photo_thumbnails : null,
                        'redes_sociais' => null,
                        'genero_tratamento' => null,
                        'is_blocked' => true,
                    ],
                    'musicsPaginator' => new \Illuminate\Pagination\LengthAwarePaginator([], 0, 10),
                    'globalGenres' => [],
                    'globalEmotions' => [],
                    'topMusics' => collect([]),
                    'defaultViewMode' => 'grid',
                ]);
            }
        }

        return parent::callAction($method, $parameters);
    }

    /**
     * Exibe o perfil público do compositor
     */
    public function show($slug, $campaignCode = null)
    {
        $startTime = microtime(true);
        $request = request();

        // Redirecionamento 301 para links antigos no formato ?c=CODIGO para a rota limpa /p/{slug}/{CODIGO}
        if (empty($campaignCode) && ($legacyCode = $request->query('c') ?? $request->query('campaign'))) {
            $remainingQuery = $request->except(['c', 'campaign']);
            $targetUrl = url("/p/{$slug}/" . strtoupper(trim($legacyCode)));
            if (!empty($remainingQuery)) {
                $targetUrl .= '?' . http_build_query($remainingQuery);
            }
            return redirect($targetUrl, 301);
        }

        $landpage = ComposerLandpage::where('slug', $slug)
            ->with('user')
            ->first();

        // Redirecionamento 301 para links legados terminados em -{id}
        if (!$landpage && preg_match('/-(\d+)$/', $slug, $matches)) {
            $legacyLandpage = ComposerLandpage::where('user_id', $matches[1])->first();
            if ($legacyLandpage && !empty($legacyLandpage->slug) && $legacyLandpage->slug !== $slug) {
                $routeParams = ['slug' => $legacyLandpage->slug];
                if (!empty($campaignCode)) {
                    $routeParams['campaignCode'] = $campaignCode;
                }
                return redirect()->route('public.profile', $routeParams, 301);
            }
        }

        if (!$landpage) {
            abort(404);
        }

        // A vitrine é considerada publicada se is_published for true OU se o link e o tema visual já estiverem definidos
        $isPublished = $landpage->is_published || (!empty($landpage->slug) && !empty($landpage->visual_config));
        if ($isPublished && !$landpage->is_published) {
            $landpage->is_published = true;
            $landpage->saveQuietly();
        }

        $isAdmin = auth()->check() && (
            in_array(auth()->user()->role ?? '', ['admin', 'super-admin']) ||
            (method_exists(auth()->user(), 'hasRole') && auth()->user()->hasRole('admin'))
        );

        if (!$isPublished && auth()->id() !== $landpage->user_id && !$isAdmin) {
            abort(404);
        }

        // Promoter só pode navegar no seu próprio perfil: se tentar acessar outro perfil, redireciona para o dele
        if (auth()->check() && !$isAdmin) {
            $authUser = auth()->user();
            $activeRole = session('active_role') ?? request()->cookie('active_role');
            $authRoles = $authUser->roles()->pluck('slug')->toArray();
            $isAuthPromoter = ($activeRole === 'promoter') || (in_array('promoter', $authRoles) && !in_array('compositor', $authRoles));

            if ($isAuthPromoter && (int)$authUser->id !== (int)$landpage->user_id) {
                $promoterLandpage = ComposerLandpage::where('user_id', $authUser->id)->first();
                if (!$promoterLandpage) {
                    $promoterLandpage = ComposerLandpage::create([
                        'user_id' => $authUser->id,
                        'slug' => ComposerLandpage::generateDefaultSlug($authUser),
                        'is_published' => true,
                        'slug_customized' => false,
                    ]);
                }
                return redirect()->route('public.profile', $promoterLandpage->slug);
            }
        }

        $user = $landpage->user;
        $userRoles = $user->roles()->pluck('slug')->toArray();
        $isPromoter = in_array('promoter', $userRoles) && !in_array('compositor', $userRoles);

        // Query base para músicas — apenas publicadas, com licenciamento liberado e com TODOS os compositores cadastrados e ativos
        $baseQuery = MusicTrack::where('is_active', true)
            ->where('status', 'published')
            ->where(function($query) {
                $query->whereNull('exclusive_license_expiration')
                      ->orWhere('exclusive_license_expiration', '<', now()->startOfDay());
            })
            ->where(function($q) {
                $q->whereNull('composers')
                  ->orWhere(function($sub) {
                      $sub->where('composers', 'NOT LIKE', '%"id":null%')
                          ->where('composers', 'NOT LIKE', '%"id": null%')
                          ->where('composers', 'NOT LIKE', '%"is_registered":false%')
                          ->where('composers', 'NOT LIKE', '%"is_registered": false%');
                  });
            })
            ->whereDoesntHave('composersPivot', function($q) {
                $q->where('users.is_blocked', true);
            });
        if (!$isPromoter) {
            $baseQuery->where(function($query) use ($user) {
                $query->where('uploaded_by', $user->id)
                      ->orWhereHas('composersPivot', function($q) use ($user) {
                          $q->where('users.id', $user->id);
                      });
            });
        }

        // Cópia pura da query base para cálculo global de catálogo da vitrine (sem os filtros de busca da URL)
        $catalogBaseQuery = clone $baseQuery;

        // ------------------------------------------------------------------
        // RESOLVE CAMPAIGN CONTEXT (/p/{slug}/{code} or ?c=)
        // ------------------------------------------------------------------
        $campaign = $this->resolveCampaignContext($request, $campaignCode);
        $campaignFeaturedSongId = $campaign ? $campaign->featured_song_id : null;

        // Se for uma campanha de captação de promoters, redireciona para a página de cadastro de promoter
        if ($campaign && $campaign->campaign_type === 'promoter') {
            return redirect("/p/{$slug}/promoter");
        }

        // ------------------------------------------------------------------
        // APPLY SERVER-SIDE FILTERS (from request)
        // ------------------------------------------------------------------
        $hasFilters = false;
        $request = request();

        // 1 & 2: Text search
        if ($search = $request->input('q')) {
            $hasFilters = true;
            $terms = array_filter(explode(' ', trim($search)));
            if (!empty($terms)) {
                $baseQuery->where(function ($q) use ($terms) {
                    foreach ($terms as $term) {
                        $q->orWhere('title', 'like', "%{$term}%")
                          ->orWhere('lyrics', 'like', "%{$term}%");
                    }
                });
            }
        }

        // 3: Genre (filtro manual da query ou filtro automático da campanha de gêneros)
        $genreInput = $request->input('genre_id');
        if ($genreInput) {
            $hasFilters = true;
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

            $baseQuery->where(function ($q) use ($expandedGenreIds) {
                $q->whereIn('category_id', $expandedGenreIds)
                  ->orWhereHas('categories', fn ($sq) => $sq->whereIn('music_categories.id', $expandedGenreIds));
            });
        } elseif ($campaign && in_array($campaign->campaign_type, ['genres', 'genre']) && !empty($campaign->genre_ids)) {
            $hasFilters = true;
            $campaignGenreIds = array_filter(array_map('intval', (array) $campaign->genre_ids));

            $expandedGenreIds = $campaignGenreIds;
            if (!empty($campaignGenreIds)) {
                $childCategoryIds = \App\Models\MusicCategory::whereIn('parent_id', $campaignGenreIds)->pluck('id')->toArray();
                if (!empty($childCategoryIds)) {
                    $expandedGenreIds = array_unique(array_merge($campaignGenreIds, $childCategoryIds));
                    $grandChildIds = \App\Models\MusicCategory::whereIn('parent_id', $childCategoryIds)->pluck('id')->toArray();
                    if (!empty($grandChildIds)) {
                        $expandedGenreIds = array_unique(array_merge($expandedGenreIds, $grandChildIds));
                    }
                }
            }

            $baseQuery->where(function ($q) use ($expandedGenreIds) {
                $q->whereIn('category_id', $expandedGenreIds)
                  ->orWhereHas('categories', fn ($sq) => $sq->whereIn('music_categories.id', $expandedGenreIds));
            });
        }

        // 4: Duration
        if ($duration = $request->input('duration')) {
            $hasFilters = true;
            $durationSecondsSql = "(CASE WHEN duration LIKE '%:%' THEN (CAST(SUBSTRING_INDEX(duration, ':', 1) AS UNSIGNED) * 60 + CAST(SUBSTRING_INDEX(duration, ':', -1) AS UNSIGNED)) WHEN duration REGEXP '^[0-9]+$' THEN CAST(duration AS UNSIGNED) ELSE 0 END)";
            match ($duration) {
                'short'  => $baseQuery->whereRaw("{$durationSecondsSql} > 0 AND {$durationSecondsSql} < 60"),
                'medium' => $baseQuery->whereRaw("{$durationSecondsSql} >= 60 AND {$durationSecondsSql} <= 90"),
                'long'   => $baseQuery->whereRaw("{$durationSecondsSql} > 90"),
                default  => null,
            };
        }

        // 5: Mood
        if ($moods = $request->input('mood')) {
            $hasFilters = true;
            $baseQuery->whereHas('indicator', function ($q) use ($moods) {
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

        // 6: Energy
        if ($energy = $request->input('energy')) {
            $hasFilters = true;
            $baseQuery->whereHas('indicator', function ($q) use ($energy) {
                $q->where('result->energy', $energy);
            });
        }

        // 7: Vocal Gender
        if ($vocalInput = $request->input('vocal_gender')) {
            $hasFilters = true;
            $vocals = is_array($vocalInput) ? $vocalInput : explode(',', $vocalInput);
            $baseQuery->where(function($q) use ($vocals) {
                foreach ($vocals as $vocal) {
                    $q->orWhereJsonContains('metadata->vocal_genders', trim($vocal));
                }
            });
        }

        // 8: Complexity
        if ($complexity = $request->input('complexity')) {
            $hasFilters = true;
            $baseQuery->whereHas('indicator', function ($q) use ($complexity) {
                $q->where('result->complexity', $complexity);
            });
        }

        // 9: Chorus
        if ($chorus = $request->input('chorus')) {
            $hasFilters = true;
            $baseQuery->whereNotNull('chorus_settings');
            $baseQuery->where(function ($q) use ($chorus) {
                switch ($chorus) {
                    case 'small':
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2)) - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))) < 20"
                        );
                        break;
                    case 'medium':
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2)) - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))) BETWEEN 20 AND 40"
                        );
                        break;
                    case 'large':
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2)) - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))) > 40"
                        );
                        break;
                }
            });
        }

        // 10: Licensing
        if ($licensing = $request->input('licensing')) {
            $hasFilters = true;
            if ($licensing === 'virgin') {
                $baseQuery->whereDoesntHave('licensingHistory')
                      ->where(function ($q) {
                          $q->whereNull('external_releases_count')
                            ->orWhere('external_releases_count', 0);
                      });
            } elseif ($licensing === 'licensed') {
                $baseQuery->where(function ($q) {
                    $q->whereHas('licensingHistory')
                      ->orWhere('external_releases_count', '>', 0);
                });
            }
        }

        // Order
        $sortBy = $request->input('sort', 'recent');
        $hasExplicitSort = $request->filled('sort') && $request->input('sort') !== 'recent';
        $isFiltered = $hasFilters || $request->filled('q') || $request->has('is_search') || $hasExplicitSort;

        if ($isFiltered) {
            $paginatorQuery = clone $baseQuery;
            match ($sortBy) {
                'popular' => $paginatorQuery->orderByDesc('play_count'),
                'az'      => $paginatorQuery->orderBy('title'),
                default   => $paginatorQuery->orderBy('is_featured', 'desc')->orderByDesc('created_at'),
            };

            // Buscar músicas paginadas
            $musicsPaginator = $paginatorQuery->with(['category', 'categories', 'indicator' => function($q) {
                $q->where('status', 'completed');
            }])->paginate(20)->withQueryString();

            // Garantir no nível da coleção que apenas músicas 100% elegíveis e publicadas sejam exibidas na vitrine pública
            $filteredCollection = $musicsPaginator->getCollection()->reject(function($track) {
                return !$track->isEligibleForPublicDisplay();
            })->values();
            $musicsPaginator->setCollection($filteredCollection);
        } else {
            // Regra da vitrine pública padrão:
            // 1. Primeiras N músicas exibidas com base no maior número de plays (parâmetro em settings)
            // 2. Uma por categoria + todas as demais músicas do banco embaralhadas (sem limitante)
            $seed = $request->input('seed');
            if (!$seed) {
                $seed = session()->get('vitrine_seed_' . $landpage->id);
                if (!$seed || $request->input('page', 1) == 1) {
                    $seed = rand(100000, 999999);
                    session()->put('vitrine_seed_' . $landpage->id, $seed);
                }
            }
            $orderedVitrineTracks = $this->getVitrineOrderedTracks($baseQuery, (int)$seed);

            $currentPage = \Illuminate\Pagination\LengthAwarePaginator::resolveCurrentPage();
            $perPage = 20;
            $currentItems = $orderedVitrineTracks->slice(($currentPage - 1) * $perPage, $perPage)->values();
            $musicsPaginator = new \Illuminate\Pagination\LengthAwarePaginator(
                $currentItems,
                $orderedVitrineTracks->count(),
                $perPage,
                $currentPage,
                ['path' => \Illuminate\Pagination\LengthAwarePaginator::resolveCurrentPath(), 'query' => $request->query()]
            );
        }

        // ------------------------------------------------------------------
        // LOG SEARCH IF IT HAS FILTERS OR IS EXPLICIT SEARCH
        // ------------------------------------------------------------------
        if ($hasFilters || $request->has('is_search')) {
            $moodColumns = [
                'alegre', 'animado', 'inspirador', 'motivacional', 'festivo',
                'romantico', 'emocional', 'nostalgico', 'reflexivo',
                'triste', 'melancolico', 'sombrio', 'raivoso',
                'adorador', 'contemplativo', 'reverente',
                'epico', 'dramatico', 'poderoso', 'misterioso',
                'calmo', 'sereno', 'relaxante',
                'confiante', 'rebelde', 'sensual'
            ];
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
                // Convert string values back to arrays for the JSON log if needed
                if (!is_null($value) && ($key === 'genre_id' || $key === 'vocal_gender')) {
                    $value = is_array($value) ? $value : explode(',', $value);
                }
                $finalFilters[$key] = is_null($value) ? $default : $value;
            }

            $executionTimeMs = (int) round((microtime(true) - $startTime) * 1000);

            $searchLog = \App\Models\SearchLog::create([
                'session_uuid'  => $request->input('browser_session_uuid') ?? session()->getId(),
                'user_id'       => \Illuminate\Support\Facades\Auth::id(),
                'term'          => $request->input('q'),
                'filters'       => $finalFilters,
                'results_count' => $musicsPaginator->total(),
                'execution_time_ms' => $executionTimeMs
            ]);

            $trackIds = $musicsPaginator->pluck('id')->toArray();
            if (!empty($trackIds)) {
                $pivotData = array_map(function($id) use ($searchLog) {
                    return [
                        'search_log_id' => $searchLog->id,
                        'music_track_id' => $id
                    ];
                }, $trackIds);
                \Illuminate\Support\Facades\DB::table('search_log_tracks')->insert($pivotData);
            }
        }

        // ------------------------------------------------------------------
        // FEATURED SONG PRIORITIZATION (?c= or shared music)
        // ------------------------------------------------------------------
        $musicsPaginator->getCollection()->transform(function($track) {
            $track->indicators = $track->indicator;
            return $track;
        });

        // Se houver uma música em destaque vinculada à campanha (?c=), prioriza no topo da Página 1
        $page = (int) $request->input('page', 1);
        if ($campaignFeaturedSongId && $page === 1) {
            $featuredTrack = MusicTrack::with(['category', 'indicator' => function($q) {
                $q->where('status', 'completed');
            }])
            ->where('id', $campaignFeaturedSongId)
            ->where('is_active', true)
            ->where('status', 'published')
            ->first();

            if ($featuredTrack && $featuredTrack->isEligibleForPublicDisplay()) {
                $featuredTrack->indicators = $featuredTrack->indicator;
                $featuredTrack->is_featured_from_campaign = true;

                $collection = $musicsPaginator->getCollection();
                $filtered = $collection->reject(fn($t) => (string)$t->id === (string)$featuredTrack->id);
                $musicsPaginator->setCollection(collect([$featuredTrack])->concat($filtered)->values());
            }
        }

        // Garantir que caso um link compartilhado (?music= ou ?m=) seja acessado, a música esteja obrigatoriamente no topo da listagem inicial
        $sharedMusicId = $request->input('music') ?? $request->input('music_id') ?? $request->input('m');
        if ($sharedMusicId && (!$campaignFeaturedSongId || (string)$sharedMusicId !== (string)$campaignFeaturedSongId)) {
            $sharedTrack = MusicTrack::with(['category', 'indicator' => function($q) {
                $q->where('status', 'completed');
            }])
            ->where('is_active', true)
            ->where('status', 'published')
            ->find($sharedMusicId);

            if ($sharedTrack && $sharedTrack->isEligibleForPublicDisplay()) {
                $sharedTrack->indicators = $sharedTrack->indicator;
                $collection = $musicsPaginator->getCollection();
                $filtered = $collection->reject(fn($t) => (string)$t->id === (string)$sharedTrack->id);
                $musicsPaginator->setCollection(collect([$sharedTrack])->concat($filtered)->values());
            }
        }

        // Buscar Gêneros Globais Hierárquicos com contagem exata e sem duplicações
        $eligibleProfileTracks = (clone $catalogBaseQuery)->get()
            ->filter(fn($track) => $track->isEligibleForPublicDisplay());
        $validTrackIds = $eligibleProfileTracks->pluck('id')->all();

        $globalGenres = [];
        if (!empty($validTrackIds)) {
            $directCategories = \Illuminate\Support\Facades\DB::table('music_tracks')
                ->whereIn('id', $validTrackIds)
                ->whereNotNull('category_id')
                ->select('id as track_id', 'category_id');

            $pivotCategories = \Illuminate\Support\Facades\DB::table('music_track_categories')
                ->whereIn('music_track_id', $validTrackIds)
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

            $globalGenres = collect($mainCats)
                ->sortBy('name')
                ->values()
                ->toArray();
        }

        // Buscar Emoções Globais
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

        $globalEmotions = [];
        if (!empty($validTrackIds)) {
            $emotionsQuery = \Illuminate\Support\Facades\DB::table('music_tracks')
                ->join('music_indicators', 'music_tracks.id', '=', 'music_indicators.music_track_id')
                ->whereIn('music_tracks.id', $validTrackIds)
                ->where('music_indicators.status', 'completed');

            $globalEmotionsObj = $emotionsQuery->select($moodSums)->first();
            $globalEmotions = $globalEmotionsObj ? (array) $globalEmotionsObj : [];
        }

        // Buscar o limite global de músicas no carrossel
        $carouselLimit = (int) Setting::getValue('landing_carousel_count', 10);

        // Buscar as Top 5 músicas mais ouvidas
        $topMusics = (clone $baseQuery)->with(['category'])
            ->orderBy('play_count', 'desc')
            ->orderBy('created_at', 'desc')
            ->limit($carouselLimit)
            ->get();
        $topMusics = $topMusics->reject(fn($track) => !$track->isEligibleForPublicDisplay())->values();

        // Configurações da Roleta da Sorte
        $cooldownDays = (int) Setting::getValue('lucky_wheel_cooldown_days', 10);
        $luckyWheelSettings = [
            'duration' => (int) Setting::getValue('lucky_wheel_duration_minutes', 10),
            'maxSpins' => (int) Setting::getValue('lucky_wheel_max_spins', 3),
            'minBonus' => (float) Setting::getValue('lucky_wheel_min_bonus', 2.5),
            'maxBonus' => (float) Setting::getValue('lucky_wheel_max_bonus', 15.0),
            'cooldownDays' => $cooldownDays,
            'unlockPrice' => (float) Setting::getValue('lucky_wheel_unlock_price', 10.0),
        ];

        // Verificar se a roleta está bloqueada para o usuário logado
        $isLuckyWheelLocked = false;
        $luckyWheelNextPlayAt = null;
        if (auth()->check()) {
            $loggedInUser = auth()->user();
            
            // 1. Verificar se há um "ticket de giro" (0%) pendente para ESTA landpage (pago ou extra)
            $hasActiveTicket = \App\Models\LuckyWheelResult::where('user_id', $loggedInUser->id)
                ->where(function($q) use ($landpage) {
                    $q->where('landpage_id', $landpage->id)
                      ->orWhere('landpage_slug', $landpage->slug);
                })
                ->where('discount_percent', 0)
                ->whereNull('used_at')
                ->where('expires_at', '>', now())
                ->exists();

            // 2. Verificar elegibilidade do giro gratuito de 10 dias (baseado no último giro onde is_free = true)
            $lastFreeSpin = \App\Models\LuckyWheelResult::where('user_id', $loggedInUser->id)
                ->where('is_free', true)
                ->orderBy('created_at', 'desc')
                ->first();

            $isFreeSpinEligible = false;
            if (!$lastFreeSpin) {
                $isFreeSpinEligible = true;
            } else {
                $nextFreeSpinDate = $lastFreeSpin->created_at->addDays($cooldownDays);
                if (now()->greaterThanOrEqualTo($nextFreeSpinDate)) {
                    $isFreeSpinEligible = true;
                } else {
                    $luckyWheelNextPlayAt = $nextFreeSpinDate->toIso8601String();
                }
            }

            // A roleta é bloqueada se NÃO tiver ticket ativo E NÃO for elegível ao giro gratuito
            $isLuckyWheelLocked = !$hasActiveTicket && !$isFreeSpinEligible;
        }

        // Verifica se o usuario logado eh co-compositor de alguma musica da vitrine
        // Verifica permissões de papel para áudio e licenciamento
        $isAuthPromoter = false;
        $isAuthComposer = false;
        $canUserLicense = true;
        $viewerRoles = [];
        $composerMusicIds = [];
        $isCoComposer = false;

        if (auth()->check()) {
            $authId = auth()->id();
            $authUser = auth()->user();
            $activeRole = session('active_role') ?? request()->cookie('active_role');
            $viewerRoles = $authUser->roles()->pluck('slug')->toArray();

            $hasComposer = in_array('compositor', $viewerRoles);
            $hasPromoter = in_array('promoter', $viewerRoles);

            if ($activeRole === 'promoter') {
                $isAuthPromoter = true;
                $isAuthComposer = false;
            } elseif ($activeRole === 'compositor') {
                $isAuthComposer = true;
                $isAuthPromoter = false;
            } else {
                if ($hasComposer) {
                    $isAuthComposer = true;
                    $isAuthPromoter = false;
                } elseif ($hasPromoter) {
                    $isAuthPromoter = true;
                    $isAuthComposer = false;
                }
            }

            $isCantorOrProdutor = in_array($activeRole, ['cantor', 'produtor-musical']) || 
                                  in_array('cantor', $viewerRoles) || 
                                  in_array('produtor-musical', $viewerRoles);

            if ($activeRole === 'compositor' || $activeRole === 'promoter') {
                $canUserLicense = false;
            } elseif ($activeRole === 'cantor' || $activeRole === 'produtor-musical') {
                $canUserLicense = true;
            } else {
                if ($isAuthComposer || $isAuthPromoter) {
                    $canUserLicense = $isCantorOrProdutor;
                }
            }

            $allMusicIds = collect($musicsPaginator->items())->pluck('id')->merge($topMusics->pluck('id'))->unique()->values();
            if ($allMusicIds->isNotEmpty()) {
                $composerMusicIds = \DB::table('music_track_composers')
                    ->whereIn('music_track_id', $allMusicIds)
                    ->where('user_id', $authId)
                    ->pluck('music_track_id')
                    ->map(fn($id) => (int)$id)
                    ->values()
                    ->toArray();
                $isCoComposer = !empty($composerMusicIds);
            }
        }

        $userKaraokeScores = [];
        if (auth()->check()) {
            $userKaraokeScores = \App\Models\KaraokeScore::where('user_id', auth()->id())
                ->whereIn('music_track_id', $validTrackIds)
                ->orderBy('created_at', 'desc')
                ->get()
                ->unique('music_track_id')
                ->keyBy('music_track_id')
                ->toArray();
        }

        $initialGenreNames = [];
        if ($genreInput) {
            $initialGenreIds = is_array($genreInput) ? $genreInput : explode(',', $genreInput);
            $initialGenreNames = \App\Models\MusicCategory::whereIn('id', $initialGenreIds)->pluck('name')->toArray();
        } elseif ($campaign && in_array($campaign->campaign_type, ['genres', 'genre']) && !empty($campaign->genre_ids)) {
            $initialGenreNames = \App\Models\MusicCategory::whereIn('id', (array) $campaign->genre_ids)->pluck('name')->toArray();
        }

        // ──────────────────────────────────────────────────────────────────────
        // PROTEÇÃO DE ÁUDIO: Ocultar URLs do arquivo completo para visitantes
        // sem acesso total. O dono do perfil sempre recebe todas as URLs.
        // Isso impede que usuários extraiam o link direto do MP3 via DevTools.
        // ──────────────────────────────────────────────────────────────────────
        $isOwner = auth()->check() && auth()->id() === $landpage->user_id;
        if (!$isOwner) {
            $audioUrlsToHide = ['audio_file_url', 'pre_guia_file_url', 'playback_file_url'];
            $musicsPaginator->getCollection()->each(function ($track) use ($audioUrlsToHide) {
                $track->makeHidden($audioUrlsToHide);
            });
            $topMusics->each(function ($track) use ($audioUrlsToHide) {
                $track->makeHidden($audioUrlsToHide);
            });
        }

        // ──────────────────────────────────────────────────────────────────────
        // METADADOS OPEN GRAPH (WhatsApp / Redes Sociais / Preview do Link)
        // ──────────────────────────────────────────────────────────────────────
        $displayName = $user->nome_artistico ?: $user->name;
        $ogMeta = null;

        $sharedMusicId = $request->query('music')
            ?? $request->query('music_id')
            ?? $request->query('m')
            ?? $request->query('play');

        if ($sharedMusicId && is_numeric($sharedMusicId)) {
            $sharedTrack = MusicTrack::find((int) $sharedMusicId);
            if ($sharedTrack && $sharedTrack->cover_image_url) {
                $sharedImg = $sharedTrack->share_cover_image_url ?: $sharedTrack->cover_image_url;
                $ogMeta = [
                    'title'        => "{$sharedTrack->title} — {$displayName} | Compositor.top",
                    'description'  => "O seu hit espera por você! Ouça na minha vitrine virtual a música, {$sharedTrack->title}.",
                    'image'        => $sharedImg,
                    'image_width'  => 600,
                    'image_height' => 600,
                    'image_type'   => str_ends_with(strtolower(parse_url($sharedImg, PHP_URL_PATH) ?? ''), '.png') ? 'image/png' : 'image/jpeg',
                ];
            }
        }

        if ($ogMeta === null) {
            $metaCampaign = $campaign;
            if (!$metaCampaign && !empty($campaignCode)) {
                $metaCampaign = \App\Models\PromotionCampaign::with(['featuredSong.category', 'arts', 'owner'])
                    ->where('campaign_code', strtoupper(trim($campaignCode)))
                    ->where('owner_id', $landpage->user_id)
                    ->first();
            }

            if ($metaCampaign) {
                $resolvedMeta = app(\App\Services\CampaignShareService::class)->resolveCampaignShareMeta($metaCampaign, $landpage);
                $ogMeta = [
                    'title'        => $resolvedMeta['title'],
                    'description'  => $resolvedMeta['description'],
                    'image'        => $resolvedMeta['image'],
                    'image_width'  => $resolvedMeta['image_width'],
                    'image_height' => $resolvedMeta['image_height'],
                    'image_type'   => $resolvedMeta['image_type'],
                ];
            } else {
                $profileImg = $user->share_photo_url ?: $user->photo_url ?: asset('images/og-default.png');
                $ogMeta = [
                    'title'        => "{$displayName} — Vitrine Musical | Compositor.top",
                    'description'  => "Agora o meu repertório tá na compositor.top. E o seu hit, só está esperando você!",
                    'image'        => $profileImg,
                    'image_width'  => 600,
                    'image_height' => 600,
                    'image_type'   => str_ends_with(strtolower(parse_url($profileImg, PHP_URL_PATH) ?? ''), '.png') ? 'image/png' : 'image/jpeg',
                ];
            }
        }

        return Inertia::render('Public/Profile/Show', [
            'meta' => $ogMeta,
            'landpage' => $landpage,
            'user' => [
                'name' => $user->nome_artistico ?: $user->name,
                'photo' => $user->photo_url,
                'photo_thumbnails' => $user->profile_photo_thumbnails,
                'profile_photo_thumbnails' => $user->profile_photo_thumbnails,
                'redes_sociais' => $user->redes_sociais,
                'genero_tratamento' => $user->genero_tratamento,
                'is_composer' => in_array('compositor', $userRoles) || !$isPromoter,
                'vitrine_musics_count' => count($validTrackIds),
            ],
            'totalVitrineMusics' => count($validTrackIds),
            'musicsPaginator' => $musicsPaginator,
            'vitrineSeed' => isset($seed) ? (int)$seed : null,
            'globalGenres' => $globalGenres,
            'globalEmotions' => $globalEmotions,
            'topMusics' => $topMusics,
            'isGuest' => !auth()->check(),
            'isOwner' => $isOwner,
            'viewerRoles' => $viewerRoles,
            'composerMusicIds' => $composerMusicIds,
            'isAuthPromoter' => $isAuthPromoter,
            'isAuthComposer' => $isAuthComposer,
            'canUserLicense' => $canUserLicense,
            'isProfilePromoter' => $isPromoter,
            'luckyWheelSettings' => $luckyWheelSettings,
            'isLuckyWheelLocked' => $isLuckyWheelLocked,
            'luckyWheelNextPlayAt' => $luckyWheelNextPlayAt,
            'maxSacolaItems' => (int) (\App\Models\Setting::getValue('licensing_max_sacola_items') ?? \App\Models\Setting::getValue('max_sacola_items') ?? 4),
            'userKaraokeScores' => $userKaraokeScores,
            'activeCampaignBanner' => (new \App\Services\PricingService())->getActiveCampaignBanner(auth()->user(), ['landpage_slug' => $landpage->slug ?? null]),
            'initialFilters' => [
                'q'            => $request->input('q', ''),
                'title'        => $request->input('title', $request->input('q', '')),
                'lyrics'       => $request->input('lyrics', ''),
                'genre'        => $initialGenreNames,
                'duration'     => $request->input('duration', ''),
                'mood'         => $request->input('mood', null),
                'energy'       => $request->input('energy', ''),
                'vocal'        => $request->has('vocal_gender') ? (is_array($request->input('vocal_gender')) ? $request->input('vocal_gender') : explode(',', $request->input('vocal_gender'))) : [],
                'complexity'   => $request->input('complexity', ''),
                'chorus'       => $request->input('chorus', ''),
                'licensing'    => $request->input('licensing', ''),
            ],
            'activeCampaign' => $campaign ? [
                'id'          => $campaign->id,
                'code'        => $campaign->campaign_code,
                'type'        => $campaign->campaign_type,
                'title'       => $campaign->title,
                'genre_ids'   => (array) ($campaign->genre_ids ?? []),
                'genre_names' => !empty($campaign->genre_ids)
                    ? \App\Models\MusicCategory::whereIn('id', (array) $campaign->genre_ids)->pluck('name')->toArray()
                    : [],
            ] : null,
            'defaultViewMode' => (is_array($landpage->visual_config) && !empty($landpage->visual_config['default_view_mode']))
                ? $landpage->visual_config['default_view_mode']
                : (\App\Models\Setting::getValue('vitrine_default_view_mode', 'grid', 'vitrine') ?? \App\Models\Setting::getValue('vitrine_default_view_mode', 'grid') ?? 'grid'),
        ]);
    }

    /**
     * API para scroll infinito e filtros
     */
    public function getMusics(Request $request, $slug)
    {
        $landpage = ComposerLandpage::where('slug', $slug)->firstOrFail();
        
        $isPublished = $landpage->is_published || (!empty($landpage->slug) && !empty($landpage->visual_config));
        $isAdmin = auth()->check() && (
            in_array(auth()->user()->role ?? '', ['admin', 'super-admin']) ||
            (method_exists(auth()->user(), 'hasRole') && auth()->user()->hasRole('admin'))
        );

        if (!$isPublished && auth()->id() !== $landpage->user_id && !$isAdmin) {
            abort(404);
        }

        if (auth()->check() && !$isAdmin) {
            $authUser = auth()->user();
            $activeRole = session('active_role') ?? request()->cookie('active_role');
            $authRoles = $authUser->roles()->pluck('slug')->toArray();
            $isAuthPromoter = ($activeRole === 'promoter') || (in_array('promoter', $authRoles) && !in_array('compositor', $authRoles));

            if ($isAuthPromoter && (int)$authUser->id !== (int)$landpage->user_id) {
                return response()->json(['error' => 'Acesso restrito ao próprio perfil.'], 403);
            }
        }

        $user = $landpage->user;
        $userRoles = $user->roles()->pluck('slug')->toArray();
        $isPromoter = in_array('promoter', $userRoles) && !in_array('compositor', $userRoles);

        $baseQuery = MusicTrack::with(['category', 'categories', 'indicator' => function($q) {
            $q->where('status', 'completed');
        }])->where('is_active', true)
          ->where('status', 'published')
          ->where(function($q) {
              $q->whereNull('exclusive_license_expiration')
                ->orWhere('exclusive_license_expiration', '<', now()->startOfDay());
          });

        if (!$isPromoter) {
            $baseQuery->where(function($q) use ($user) {
                $q->where('uploaded_by', $user->id)
                  ->orWhereHas('composersPivot', function($q2) use ($user) {
                      $q2->where('users.id', $user->id);
                  });
            });
        }

        // ------------------------------------------------------------------
        // APPLY SERVER-SIDE FILTERS (from request)
        // ------------------------------------------------------------------
        // 1 & 2: Text search
        if ($search = $request->input('q')) {
            $baseQuery->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('lyrics', 'like', "%{$search}%");
            });
        }

        // 3: Genre (filtro manual da query ou filtro automático da campanha de gêneros ativa)
        $genreInput = $request->input('genre_id');
        if ($genreInput) {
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

            $baseQuery->where(function ($q) use ($expandedGenreIds) {
                $q->whereIn('category_id', $expandedGenreIds)
                  ->orWhereHas('categories', fn ($sq) => $sq->whereIn('music_categories.id', $expandedGenreIds));
            });
        } else {
            // Se nenhum gênero for informado na query, verifica se há campanha de gêneros ativa
            $campaignCode = $request->input('c') ?? $request->input('campaign') ?? $request->input('campaign_code');
            $activeCamp = null;
            if (!empty($campaignCode)) {
                $activeCamp = \App\Models\PromotionCampaign::where('campaign_code', strtoupper(trim($campaignCode)))->where('status', 'active')->first();
            } elseif ($campaignId = (session('active_campaign_id') ?? $request->cookie('campaign_id'))) {
                $activeCamp = \App\Models\PromotionCampaign::where('id', $campaignId)->where('status', 'active')->first();
            }

            if ($activeCamp && in_array($activeCamp->campaign_type, ['genres', 'genre']) && !empty($activeCamp->genre_ids)) {
                $campaignGenreIds = array_filter(array_map('intval', (array) $activeCamp->genre_ids));
                $expandedGenreIds = $campaignGenreIds;
                if (!empty($campaignGenreIds)) {
                    $childCategoryIds = \App\Models\MusicCategory::whereIn('parent_id', $campaignGenreIds)->pluck('id')->toArray();
                    if (!empty($childCategoryIds)) {
                        $expandedGenreIds = array_unique(array_merge($campaignGenreIds, $childCategoryIds));
                        $grandChildIds = \App\Models\MusicCategory::whereIn('parent_id', $childCategoryIds)->pluck('id')->toArray();
                        if (!empty($grandChildIds)) {
                            $expandedGenreIds = array_unique(array_merge($expandedGenreIds, $grandChildIds));
                        }
                    }
                }
                $baseQuery->where(function ($q) use ($expandedGenreIds) {
                    $q->whereIn('category_id', $expandedGenreIds)
                      ->orWhereHas('categories', fn ($sq) => $sq->whereIn('music_categories.id', $expandedGenreIds));
                });
            }
        }

        // 4: Duration
        if ($duration = $request->input('duration')) {
            $durationSecondsSql = "(CASE WHEN duration LIKE '%:%' THEN (CAST(SUBSTRING_INDEX(duration, ':', 1) AS UNSIGNED) * 60 + CAST(SUBSTRING_INDEX(duration, ':', -1) AS UNSIGNED)) WHEN duration REGEXP '^[0-9]+$' THEN CAST(duration AS UNSIGNED) ELSE 0 END)";
            match ($duration) {
                'short'  => $baseQuery->whereRaw("{$durationSecondsSql} > 0 AND {$durationSecondsSql} < 60"),
                'medium' => $baseQuery->whereRaw("{$durationSecondsSql} >= 60 AND {$durationSecondsSql} <= 90"),
                'long'   => $baseQuery->whereRaw("{$durationSecondsSql} > 90"),
                default  => null,
            };
        }

        // 5: Mood
        if ($moods = $request->input('mood')) {
            $baseQuery->whereHas('indicator', function ($q) use ($moods) {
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

        // 6: Energy
        if ($energy = $request->input('energy')) {
            $baseQuery->whereHas('indicator', function ($q) use ($energy) {
                $q->where('result->energy', $energy);
            });
        }

        // 7: Vocal Gender
        if ($vocalInput = $request->input('vocal_gender')) {
            $vocals = is_array($vocalInput) ? $vocalInput : explode(',', $vocalInput);
            $baseQuery->where(function($q) use ($vocals) {
                foreach ($vocals as $vocal) {
                    $q->orWhereJsonContains('metadata->vocal_genders', trim($vocal));
                }
            });
        }

        // 8: Complexity
        if ($complexity = $request->input('complexity')) {
            $baseQuery->whereHas('indicator', function ($q) use ($complexity) {
                $q->where('result->complexity', $complexity);
            });
        }

        // 9: Chorus
        if ($chorus = $request->input('chorus')) {
            $baseQuery->whereNotNull('chorus_settings');
            $baseQuery->where(function ($q) use ($chorus) {
                switch ($chorus) {
                    case 'small':
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2)) - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))) < 20"
                        );
                        break;
                    case 'medium':
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2)) - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))) BETWEEN 20 AND 40"
                        );
                        break;
                    case 'large':
                        $q->whereRaw(
                            "JSON_VALID(chorus_settings) = 1
                             AND (CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.end')) AS DECIMAL(10,2)) - CAST(JSON_UNQUOTE(JSON_EXTRACT(chorus_settings, '$.prod.start')) AS DECIMAL(10,2))) > 40"
                        );
                        break;
                }
            });
        }

        // 10: Licensing
        if ($licensing = $request->input('licensing')) {
            if ($licensing === 'virgin') {
                $baseQuery->whereDoesntHave('licensingHistory')
                      ->where(function ($q) {
                          $q->whereNull('external_releases_count')
                            ->orWhere('external_releases_count', 0);
                      });
            } elseif ($licensing === 'licensed') {
                $baseQuery->where(function ($q) {
                    $q->whereHas('licensingHistory')
                      ->orWhere('external_releases_count', '>', 0);
                });
            }
        }

        // Order
        $sortBy = $request->input('sort', 'recent');
        $hasExplicitSort = $request->filled('sort') && $request->input('sort') !== 'recent';
        $hasFilters = $request->filled('genre_id') ||
                      $request->filled('duration') ||
                      $request->filled('mood') ||
                      $request->filled('energy') ||
                      $request->filled('vocal_gender') ||
                      $request->filled('complexity') ||
                      $request->filled('chorus') ||
                      $request->filled('licensing');
        $isFiltered = $hasFilters || $request->filled('q') || $request->has('is_search') || $hasExplicitSort;

        if ($isFiltered) {
            $paginatorQuery = clone $baseQuery;
            match ($sortBy) {
                'popular' => $paginatorQuery->orderByDesc('play_count'),
                'az'      => $paginatorQuery->orderBy('title'),
                default   => $paginatorQuery->orderBy('is_featured', 'desc')->orderByDesc('created_at'),
            };

            $musics = $paginatorQuery->paginate(20);

            // Garantir no nível da coleção que apenas músicas 100% elegíveis e publicadas sejam retornadas
            $filteredCollection = $musics->getCollection()->reject(function($track) {
                return !$track->isEligibleForPublicDisplay();
            })->values();
            $musics->setCollection($filteredCollection);
        } else {
            // Regra da vitrine pública padrão:
            // 1. Primeiras N músicas exibidas com base no maior número de plays (parâmetro em settings)
            // 2. Uma por categoria + todas as demais músicas do banco embaralhadas (sem limitante)
            $seed = $request->input('seed');
            if (!$seed) {
                $seed = session()->get('vitrine_seed_' . $landpage->id, 123456);
            }
            $orderedVitrineTracks = $this->getVitrineOrderedTracks($baseQuery, (int)$seed);

            $currentPage = \Illuminate\Pagination\LengthAwarePaginator::resolveCurrentPage();
            $perPage = 20;
            $currentItems = $orderedVitrineTracks->slice(($currentPage - 1) * $perPage, $perPage)->values();
            $musics = new \Illuminate\Pagination\LengthAwarePaginator(
                $currentItems,
                $orderedVitrineTracks->count(),
                $perPage,
                $currentPage,
                ['path' => \Illuminate\Pagination\LengthAwarePaginator::resolveCurrentPath(), 'query' => $request->query()]
            );
        }

        // Mapear indicadores para compatibilidade
        $musics->getCollection()->transform(function($track) {
            $track->indicators = $track->indicator;
            return $track;
        });

        // Proteção de áudio: ocultar URLs completas para visitantes sem acesso total
        $isOwner = auth()->check() && auth()->id() === $landpage->user_id;
        if (!$isOwner) {
            $audioUrlsToHide = ['audio_file_url', 'pre_guia_file_url', 'playback_file_url'];
            $musics->getCollection()->each(function ($track) use ($audioUrlsToHide) {
                $track->makeHidden($audioUrlsToHide);
            });
        }

        return response()->json($musics);
    }

    /**
     * Marca que a oportunidade da roleta expirou para o usuário
     */
    public function markLuckyWheelExpired()
    {
        if (auth()->check()) {
            auth()->user()->update([
                'last_lucky_wheel_at' => now()
            ]);
        }

        return response()->json(['success' => true]);
    }

    /**
     * Desbloqueia a roleta imediatamente para o usuário
     */
    public function unlockLuckyWheel(Request $request, $slug)
    {
        \Illuminate\Support\Facades\Log::info("unlockLuckyWheel called for slug: $slug");
        $landpage = \App\Models\ComposerLandpage::where('slug', $slug)->firstOrFail();

        if (auth()->check()) {
            $user = auth()->user();
            
            // 1. Resetar timestamp para compatibilidade legada
            $user->update(['last_lucky_wheel_at' => null]);

            // 2. Garantir que o usuário tenha um ticket de giro (caso o webhook ainda não tenha processado)
            $hasTicket = \App\Models\LuckyWheelResult::where('user_id', $user->id)
                ->where(function($q) use ($landpage) {
                    $q->where('landpage_id', $landpage->id)
                      ->orWhere('landpage_slug', $landpage->slug);
                })
                ->where('discount_percent', 0)
                ->whereNull('used_at')
                ->where('expires_at', '>', now())
                ->exists();

            if (!$hasTicket) {
                \App\Models\LuckyWheelResult::create([
                    'user_id' => $user->id,
                    'landpage_id' => $landpage->id,
                    'landpage_slug' => $landpage->slug,
                    'discount_percent' => 0,
                    'expires_at' => now()->addDays(7),
                    'used_at' => null,
                    'is_free' => false
                ]);
                \Illuminate\Support\Facades\Log::info("Ticket de segurança criado via unlockLuckyWheel para o usuário {$user->id} (Landpage: {$landpage->id})");
            }
        }

        if ($request->expectsJson() || $request->ajax()) {
            return response()->json(['success' => true]);
        }

        return back();
    }

    /**
     * Incrementa o contador de plays via AJAX
     */
    public function trackPlay(Request $request, $slug, MusicTrack $music)
    {
        $music->increment('play_count');

        // Incrementar o contador de plays da campanha se o visitante acessou via link de campanha (?c=)
        $campaignId = session('active_campaign_id') ?? $request->cookie('campaign_id') ?? $request->input('campaign_id');
        if ($campaignId) {
            \App\Models\PromotionCampaign::where('id', $campaignId)->increment('plays_count');
        }

        return response()->json([
            'success' => true,
            'play_count' => $music->play_count
        ]);
    }

    /**
     * Registra a telemetria da audição (tempo real ouvido)
     */
    public function telemetry(Request $request, $slug, MusicTrack $music)
    {
        $request->validate([
            'session_uuid' => 'required|string',
            'duration_seconds' => 'required|numeric|min:0',
            'is_complete' => 'required|boolean',
            'audition_mode' => 'nullable|string|max:20',
        ]);

        $landpage = \App\Models\ComposerLandpage::where('slug', $slug)->with('user')->first();
        
        $pageOwnerId = null;
        if ($landpage && $landpage->user) {
            $pageOwnerId = $landpage->user->id;
        }

        $userId = auth()->check() ? auth()->id() : null;
        $campaignId = session('active_campaign_id') ?? $request->cookie('campaign_id') ?? $request->input('campaign_id');
        $auditionMode = $request->input('audition_mode', '15s');

        $trackPlay = \App\Models\TrackPlay::updateOrCreate(
            ['session_uuid' => $request->session_uuid],
            [
                'music_track_id' => $music->id,
                'audition_mode' => $auditionMode,
                'listener_id' => $userId,
                'page_owner_id' => $pageOwnerId,
                'campaign_id' => $campaignId,
                'duration_seconds' => round($request->duration_seconds),
                'is_complete' => $request->is_complete,
            ]
        );

        return response()->json(['success' => true]);
    }

    public function saveLuckyWheelResult(Request $request, $slug)
    {
        $request->validate([
            'discount' => 'required|numeric|min:0|max:100',
            'duration' => 'required|integer|min:1',
        ]);

        $userId = auth()->check() ? auth()->id() : null;
        $sessionId = session()->getId();

        // 1. Localizar a landpage
        $landpage = \App\Models\ComposerLandpage::where('slug', $slug)->firstOrFail();

        // 2. Verificar se o usuário possui um "ticket de giro" pendente para esta landpage (pago ou extra)
        if ($userId) {
            $ticket = \App\Models\LuckyWheelResult::where('user_id', $userId)
                ->where(function($q) use ($landpage) {
                    $q->where('landpage_id', $landpage->id)
                      ->orWhere('landpage_slug', $landpage->slug);
                })
                ->where('discount_percent', 0)
                ->whereNull('used_at')
                ->where('expires_at', '>', now())
                ->latest()
                ->first();
            
            if ($ticket) {
                $ticket->update([
                    'landpage_id' => $landpage->id,
                    'landpage_slug' => $landpage->slug,
                    'discount_percent' => (float)$request->discount,
                    'expires_at' => now()->addMinutes($request->duration),
                ]);
                
                // Atualizar o timestamp do último giro para histórico
                auth()->user()->update(['last_lucky_wheel_at' => now()]);

                return response()->json([
                    'success' => true,
                    'message' => 'Ticket de giro consumido e bônus aplicado.'
                ]);
            }

            // 3. Se não tem ticket, verificar se é elegível ao giro gratuito de 10 dias
            $cooldownDays = (int) Setting::getValue('lucky_wheel_cooldown_days', 10);
            $lastFreeSpin = \App\Models\LuckyWheelResult::where('user_id', $userId)
                ->where('is_free', true)
                ->orderBy('created_at', 'desc')
                ->first();

            $isFreeSpinEligible = false;
            if (!$lastFreeSpin) {
                $isFreeSpinEligible = true;
            } else {
                $nextFreeSpinDate = $lastFreeSpin->created_at->addDays($cooldownDays);
                if (now()->greaterThanOrEqualTo($nextFreeSpinDate)) {
                    $isFreeSpinEligible = true;
                }
            }

            if ($isFreeSpinEligible) {
                \App\Models\LuckyWheelResult::create([
                    'user_id' => $userId,
                    'landpage_id' => $landpage->id,
                    'landpage_slug' => $slug,
                    'discount_percent' => (float)$request->discount,
                    'expires_at' => now()->addMinutes($request->duration),
                    'used_at' => null,
                    'is_free' => true
                ]);

                auth()->user()->update([
                    'last_lucky_wheel_at' => now()
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Giro gratuito de 10 dias realizado com sucesso!'
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Você não possui giros disponíveis. Adquira créditos para girar a roleta.'
            ], 403);
        }

        // 4. Se for visitante anônimo, cria um novo registro (Fluxo Padrão)
        \App\Models\LuckyWheelResult::create([
            'user_id' => null,
            'session_id' => $sessionId,
            'landpage_id' => $landpage->id,
            'landpage_slug' => $slug,
            'discount_percent' => (float)$request->discount,
            'expires_at' => now()->addMinutes($request->duration),
            'used_at' => null,
            'is_free' => true
        ]);

        return response()->json(['success' => true]);
    }

    /**
     * Cadastro de Promoter via indicação
     */
    public function promoterSignup($slug)
    {
        $landpage = ComposerLandpage::where('slug', $slug)
            ->with('user')
            ->firstOrFail();

        $composerUser = $landpage->user;

        $promoterData = [
            'name' => $composerUser->nome_artistico ?: $composerUser->name,
            'photo' => $composerUser->photo_url,
            'gender' => $composerUser->gender,
        ];

        session()->flash('promoter_signup_composer', $promoterData);
        session()->put('promoter_signup_composer', $promoterData);

        // Preserva o campaign_id na sessão para registrar o lead quando o promoter se cadastrar
        $campaignId = session('active_campaign_id');
        if ($campaignId) {
            session()->put('promoter_lead_campaign_id', $campaignId);
        }

        $cookie = cookie('referral_id', $composerUser->id, 60 * 24 * 15);

        return redirect('/login?tab=register')->withCookie($cookie);
    }


    /**
     * Resolve o contexto da campanha de divulgação via rota /p/{slug}/{code} ou parâmetro ?c= ou ?campaign= na URL.
     */
    private function resolveCampaignContext(Request $request, ?string $campaignCode = null): ?\App\Models\PromotionCampaign
    {
        $code = $campaignCode ?? $request->query('c') ?? $request->query('campaign') ?? $request->route('campaignCode');
        if (empty($code)) {
            return null;
        }

        $campaign = \App\Models\PromotionCampaign::where('campaign_code', strtoupper(trim($code)))
            ->where('status', 'active')
            ->first();

        if ($campaign) {
            session()->put('active_campaign_id', $campaign->id);
            cookie()->queue(cookie('campaign_id', $campaign->id, 60 * 24 * 15));
            $sessionKey = 'viewed_campaign_' . $campaign->id;
            if (!session()->has($sessionKey)) {
                $campaign->increment('views_count');
                try {
                    \App\Models\CampaignEvent::create([
                        'campaign_id' => $campaign->id,
                        'event_type'  => 'view',
                        'ip_address'  => $request->ip(),
                        'user_agent'  => substr($request->userAgent() ?? '', 0, 255),
                    ]);
                } catch (\Throwable $e) {
                    // Ignora erro de log de evento
                }
                session()->put($sessionKey, true);

                // Checagem de marcos de performance (ex: 50, 100, 500 visualizações)
                if (in_array((int)$campaign->views_count, [50, 100, 500, 1000])) {
                    $owner = $campaign->owner;
                    if ($owner) {
                        try {
                            \App\Services\NotificationService::notifyCampaignMilestone(
                                $owner,
                                $campaign,
                                "{$campaign->views_count} Visualizações"
                            );
                        } catch (\Throwable $e) {
                            \Log::warning("Erro ao notificar marco de campanha: " . $e->getMessage());
                        }
                    }
                }
            }


        }

        return $campaign;
    }

    /**
     * Monta a coleção de músicas da Vitrine Virtual com base nas regras:
     * 1. Primeiras N faixas exibidas com base no maior número de plays (parâmetro em settings: vitrine_top_plays_count, padrão 3)
     * 2. Uma faixa de cada categoria restante (para diversidade inicial)
     * 3. Todas as demais músicas restantes de todos os gêneros (sem limitante), embaralhadas
     */
    protected function getVitrineOrderedTracks($baseQuery, ?int $seed = null)
    {
        $topPlaysCount = (int) (\App\Models\Setting::getValue('vitrine_top_plays_count', 3, 'vitrine') ?? 3);
        if ($topPlaysCount < 0) {
            $topPlaysCount = 3;
        }

        $allTracks = (clone $baseQuery)->with(['category', 'categories', 'indicator' => function($q) {
            $q->where('status', 'completed');
        }])->get()->filter(fn($track) => $track->isEligibleForPublicDisplay())->values();

        // 1. Músicas com maior número de plays
        $sortedByPlays = $allTracks->sortByDesc('play_count')->values();
        $topTracks = $sortedByPlays->take($topPlaysCount);
        $topTrackIds = $topTracks->pluck('id')->all();

        // 2. Restante das músicas
        $remainingTracks = $allTracks->reject(fn($track) => in_array($track->id, $topTrackIds))->values();

        if ($seed === null || $seed === 0) {
            $seed = (int) (crc32($allTracks->pluck('id')->implode(',') . '_' . date('YmdH')) & 0x7FFFFFFF);
        }

        // Função de embaralhamento determinístico usando o seed para garantir paginação consistente no scroll infinito
        $shuffleList = function(array $items, int $subSeed): array {
            mt_srand($subSeed);
            for ($i = count($items) - 1; $i > 0; $i--) {
                $j = mt_rand(0, $i);
                $tmp = $items[$i];
                $items[$i] = $items[$j];
                $items[$j] = $tmp;
            }
            return $items;
        };

        // 3. Trazer 1 música de cada categoria restante
        $grouped = $remainingTracks->groupBy(function($track) {
            return $track->category_id ?? $track->categories->first()?->id ?? 0;
        });

        $onePerCategory = collect();
        $onePerCategoryIds = [];

        foreach ($grouped as $catId => $group) {
            $groupArray = $group->values()->all();
            $shuffledGroup = $shuffleList($groupArray, $seed + (int)$catId);
            $selected = $shuffledGroup[0];
            $onePerCategory->push($selected);
            $onePerCategoryIds[] = $selected->id;
        }

        // Embaralha as músicas de uma por categoria
        $randomizedOnePerCategory = collect($shuffleList($onePerCategory->all(), $seed + 1000))->values();

        // 4. As outras músicas que pertencem aos outros gêneros (demais músicas restantes no banco, sem limitante)
        $otherRemainingTracks = $remainingTracks
            ->reject(fn($track) => in_array($track->id, $onePerCategoryIds))
            ->values()
            ->all();

        // Embaralha todas as demais músicas restantes
        $randomizedOtherRemaining = collect($shuffleList($otherRemainingTracks, $seed + 2000))->values();

        // 5. Retorna todas as faixas: Top Plays + 1 por Categoria + Todas as Demais Músicas
        return $topTracks
            ->concat($randomizedOnePerCategory)
            ->concat($randomizedOtherRemaining)
            ->values();
    }
}

