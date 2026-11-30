<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Project;

class ProjectController extends Controller
{
    /**
     * Exibe a Landing Page oficial do projeto (Apresentação, Hero, Sobre, Músicas, Membros e CTA)
     */
    public function landing(Request $request, $projectSlug)
    {
        $project = Project::where('slug', $projectSlug)
                          ->where('active', true)
                          ->with(['arts' => function($q) {
                              $q->where('is_active_in_slider', true)->orderBy('order', 'asc');
                          }])
                          ->firstOrFail();

        $composers = $project->users()
            ->wherePivot('active', true)
            ->where(function ($q) {
                $q->whereNull('users.is_blocked')->orWhere('users.is_blocked', false);
            })
            ->whereHas('activeRoles', function ($r) {
                $r->where('roles.slug', 'compositor');
            })
            ->get();
        $composerIds = $composers->pluck('id')->toArray();

        // Músicas em destaque vinculadas ao projeto
        $tracks = \App\Models\MusicTrack::where('is_active', true)
            ->where('status', 'published')
            ->where(function($query) {
                $query->whereNull('exclusive_license_expiration')
                      ->orWhere('exclusive_license_expiration', '<', now()->startOfDay());
            })
            ->whereDoesntHave('composersPivot', function($q) {
                $q->where('users.is_blocked', true);
            })
            ->where(function($q) use ($project, $composerIds) {
                $q->where('project_id', $project->id);
                if (!empty($composerIds)) {
                    $q->orWhereIn('uploaded_by', $composerIds)
                      ->orWhereHas('composersPivot', function($sub) use ($composerIds) {
                          $sub->whereIn('users.id', $composerIds);
                      });
                }
            })
            ->with(['category', 'uploader'])
            ->orderBy('is_featured', 'desc')
            ->orderByDesc('play_count')
            ->orderByDesc('created_at')
            ->limit(12)
            ->get();
        $tracks = $tracks->reject(fn($track) => !$track->isEligibleForPublicDisplay())->values();

        $totalTracks = \App\Models\MusicTrack::where('is_active', true)
            ->where('status', 'published')
            ->where(function($q) use ($project, $composerIds) {
                $q->where('project_id', $project->id);
                if (!empty($composerIds)) {
                    $q->orWhereIn('uploaded_by', $composerIds);
                }
            })
            ->count();

        $stats = [
            'total_tracks' => $totalTracks,
            'total_composers' => $composers->count(),
            'month_plays' => $project->stats_custom_plays ?? max(445, (int) $tracks->sum('play_count')),
            'daily_views' => $project->stats_custom_views ?? 488,
            'licenciamentos' => $project->stats_custom_licensing ?? 55,
        ];

        return \Inertia\Inertia::render('Public/Project/Landing', [
            'project' => $project,
            'composers' => $composers,
            'tracks' => $tracks,
            'stats' => $stats,
        ]);
    }

    /**
     * Exibe a Vitrine Musical do projeto (Catálogo Completo, Filtros, Player de Áudio e Slider Hero)
     */
    public function vitrineMusical(Request $request, $projectSlug)
    {
        $project = Project::where('slug', $projectSlug)
                         ->where('active', true)
                         ->with(['arts' => function($q) {
                             $q->where('is_active_in_slider', true)->orderBy('order', 'asc');
                         }])
                         ->firstOrFail();

        $composerIds = $project->users()->wherePivot('active', true)->pluck('users.id')->toArray();
        $startTime = microtime(true);

        // Query base para músicas vinculadas ao projeto (diretamente ou via compositores vinculados)
        $baseQuery = \App\Models\MusicTrack::where('is_active', true)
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
            })
            ->where(function($q) use ($project, $composerIds) {
                $q->where('project_id', $project->id);
                if (!empty($composerIds)) {
                    $q->orWhereIn('uploaded_by', $composerIds)
                      ->orWhereHas('composersPivot', function($sub) use ($composerIds) {
                          $sub->whereIn('users.id', $composerIds);
                      });
                }
            });

        // Cópia pura da query base para cálculo global de catálogo (sem os filtros de busca da URL)
        $catalogBaseQuery = clone $baseQuery;

        // Filtros de busca
        if ($search = $request->input('q')) {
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

            $baseQuery->where(function ($q) use ($expandedGenreIds) {
                $q->whereIn('category_id', $expandedGenreIds)
                  ->orWhereHas('categories', fn ($sq) => $sq->whereIn('music_categories.id', $expandedGenreIds));
            });
        }

        $sortBy = $request->input('sort', 'recent');
        $paginatorQuery = clone $baseQuery;
        match ($sortBy) {
            'popular' => $paginatorQuery->orderByDesc('play_count'),
            'az'      => $paginatorQuery->orderBy('title'),
            default   => $paginatorQuery->orderBy('is_featured', 'desc')->orderByDesc('created_at'),
        };

        $musicsPaginator = $paginatorQuery->with(['category', 'categories', 'indicator' => function($q) {
            $q->where('status', 'completed');
        }])->paginate(20)->withQueryString();

        $filteredCollection = $musicsPaginator->getCollection()->reject(function($track) {
            return !$track->isEligibleForPublicDisplay();
        })->values();
        $musicsPaginator->setCollection($filteredCollection);

        $musicsPaginator->getCollection()->transform(function($track) {
            $track->indicators = $track->indicator;
            return $track;
        });

        // Top músicas mais ouvidas
        $carouselLimit = (int) \App\Models\Setting::getValue('landing_carousel_count', 10);
        $topMusics = (clone $baseQuery)->with(['category'])
            ->orderBy('play_count', 'desc')
            ->orderBy('created_at', 'desc')
            ->limit($carouselLimit)
            ->get();
        $topMusics = $topMusics->reject(fn($track) => !$track->isEligibleForPublicDisplay())->values();

        // Categorias / Gêneros Globais com contagem exata e sem duplicações
        $eligibleProjectTracks = (clone $catalogBaseQuery)->get()
            ->filter(fn($track) => $track->isEligibleForPublicDisplay());
        $validTrackIds = $eligibleProjectTracks->pluck('id')->all();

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

        // Configurações do projeto estruturadas como landpage
        $landpage = [
            'id' => $project->id,
            'slug' => $project->slug,
            'title' => $project->name,
            'tagline' => $project->hero_title ?: $project->description,
            'bio' => $project->about_description ?: $project->description,
            'profile_banner' => $project->banner ? '/storage/' . $project->banner : null,
            'banner_overlay_color' => $project->banner_overlay_color ?: '#6366F1',
            'banner_overlay_opacity' => $project->banner_overlay_opacity ?? 40,
            'is_published' => true,
            'visual_config' => [
                'theme' => 'energia-indigo',
                'primary_color' => $project->primary_color,
                'secondary_color' => $project->secondary_color,
                'accent_color' => $project->accent_color,
            ],
            'is_project' => true,
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'slug' => $project->slug,
                'description' => $project->description,
                'logo' => $project->logo ? '/storage/' . $project->logo : null,
                'logo_icon' => $project->logo_icon ? '/storage/' . $project->logo_icon : ($project->logo ? '/storage/' . $project->logo : null),
                'logo_horizontal' => $project->logo_horizontal ? '/storage/' . $project->logo_horizontal : ($project->logo ? '/storage/' . $project->logo : null),
                'banner' => $project->banner ? '/storage/' . $project->banner : null,
                'banner_images' => $project->banner_images ?: ($project->banner ? ['/storage/' . $project->banner] : []),
                'banner_overlay_color' => $project->banner_overlay_color ?: '#000000',
                'banner_overlay_opacity' => $project->banner_overlay_opacity ?? 40,
                'hero_title' => $project->hero_title,
                'hero_subtitle' => $project->hero_subtitle,
                'hero_description' => $project->hero_description,
                'about_title' => $project->about_title,
                'about_subtitle' => $project->about_subtitle,
                'about_description' => $project->about_description,
                'whatsapp_number' => $project->whatsapp_number,
                'instagram_url' => $project->instagram_url,
                'youtube_url' => $project->youtube_url,
                'footer_text' => $project->footer_text,
            ]
        ];

        return \Inertia\Inertia::render('Public/Profile/Show', [
            'landpage' => $landpage,
            'user' => [
                'name' => $project->name,
                'photo' => $project->logo_icon ? '/storage/' . $project->logo_icon : ($project->logo ? '/storage/' . $project->logo : null),
                'redes_sociais' => [
                    'whatsapp' => $project->whatsapp_number,
                    'instagram' => $project->instagram_url,
                    'youtube' => $project->youtube_url,
                ],
                'genero_tratamento' => 'o',
            ],
            'musicsPaginator' => $musicsPaginator,
            'globalGenres' => $globalGenres,
            'globalEmotions' => [],
            'topMusics' => $topMusics,
            'isGuest' => !auth()->check(),
            'isOwner' => false,
            'isProject' => true,
            'project' => $landpage['project'],
            'viewerRoles' => auth()->check() ? auth()->user()->roles()->pluck('slug')->toArray() : [],
            'composerMusicIds' => [],
            'defaultViewMode' => 'grid',
            'luckyWheelSettings' => [
                'duration' => 10,
                'maxSpins' => 3,
                'minBonus' => 2.5,
                'maxBonus' => 15.0,
                'cooldownDays' => 10,
                'unlockPrice' => 10.0,
            ],
            'isLuckyWheelLocked' => false,
            'luckyWheelNextPlayAt' => null,
            'maxSacolaItems' => (int) (\App\Models\Setting::getValue('licensing_max_sacola_items') ?? 4),
            'activeCampaignBanner' => (new \App\Services\PricingService())->getActiveCampaignBanner(auth()->user(), ['landpage_slug' => $landpage['slug'] ?? null]),
        ]);
    }

    // Exibe o formulário de login específico do projeto
    public function showLoginForm($projectSlug)
    {
        $project = Project::where('slug', $projectSlug)
                         ->where('active', true)
                         ->firstOrFail();

        return view('auth.project-login', compact('project'));
    }

    // Processa o login específico do projeto
    public function login(Request $request, $projectSlug)
    {
        $request->validate([
            'phone' => 'required',
            'password' => 'required',
        ]);

        $project = Project::where('slug', $projectSlug)
                         ->where('active', true)
                         ->firstOrFail();

        $credentials = [
            'phone' => $request->phone,
            'password' => $request->password,
        ];

        if (Auth::attempt($credentials)) {
            $user = Auth::user();
            if ($user->is_blocked) {
                Auth::logout();
                if ($request->ajax()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Sua conta foi suspensa temporariamente por infringir nossos termos e políticas. Se você acredita que houve algum engano, enviar e-mail para contato@compositor.top'
                    ], 403);
                }
                return back()->withErrors([
                    'phone' => 'Sua conta foi suspensa temporariamente por infringir nossos termos e políticas. Se você acredita que houve algum engano, enviar e-mail para contato@compositor.top',
                ])->withInput();
            }
            
            // Verifica se o usuário tem acesso ao projeto
            // Super admins têm acesso a todos os projetos
            $hasAccess = $user->hasRole('super-admin') || 
                        $user->activeProjects()
                             ->where('project_id', $project->id)
                             ->exists();

            if (!$hasAccess) {
                Auth::logout();
                
                // Se for requisição AJAX, retorna JSON com erro
                if ($request->ajax()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Você não tem acesso a este projeto.'
                    ], 403);
                }
                
                return back()->withErrors([
                    'phone' => 'Você não tem acesso a este projeto.',
                ])->withInput();
            }

            $request->session()->regenerate();
            
            // Se for requisição AJAX, retorna JSON
            if ($request->ajax()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Login realizado com sucesso!',
                    'redirect' => route('project.dashboard', ['project' => $projectSlug])
                ]);
            }
            
            return redirect()->route('project.dashboard', ['project' => $projectSlug]);
        }

        // Se for requisição AJAX, retorna JSON com erro
        if ($request->ajax()) {
            return response()->json([
                'success' => false,
                'message' => 'Telefone ou senha inválidos.'
            ], 422);
        }

        return back()->withErrors([
            'phone' => 'Telefone ou senha inválidos.',
        ])->withInput();
    }

    // Dashboard do projeto
    public function dashboard(Request $request, $projectSlug)
    {
        $project = $request->attributes->get('project');
        if (!$project) {
            $project = Project::where('slug', $projectSlug)->where('active', true)->firstOrFail();
        }

        $user = auth()->user();
        
        $composers = $project->users()->wherePivot('active', true)->get(['users.id', 'users.name', 'users.nome_artistico', 'users.email', 'users.profile_photo']);
        $tracks = $project->musicTracks()->with(['category', 'uploader'])->get();

        $stats = [
            'total_tracks' => $tracks->count(),
            'total_composers' => $composers->count(),
            'total_plays' => $tracks->sum('play_count'),
        ];

        return \Inertia\Inertia::render('DashboardV2/Projects/Dashboard', [
            'user' => $user,
            'project' => $project,
            'tracks' => $tracks,
            'composers' => $composers,
            'stats' => $stats,
        ]);
    }
    
    // Método para buscar dados dos artistas
    private function getArtistasData()
    {
        // Por enquanto, retornar todos os usuários com dados básicos
        // TODO: Implementar relação correta entre usuários e contratos/pagamentos
        $artistas = \App\Models\User::select('id', 'name', 'phone')
            ->selectRaw('0 as quantidade_musicas, 0 as valor_aberto')
            ->orderBy('name')
            ->get();
            
        return $artistas;
    }

    // Logout específico do projeto
    public function logout(Request $request, $projectSlug)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        
        // Se for requisição AJAX, retorna JSON
        if ($request->ajax()) {
            return response()->json([
                'success' => true,
                'message' => 'Logout realizado com sucesso!',
                'redirect' => route('project.login.show', ['project' => $projectSlug])
            ]);
        }
        
        return redirect()->route('project.login.show', ['project' => $projectSlug]);
    }
}
