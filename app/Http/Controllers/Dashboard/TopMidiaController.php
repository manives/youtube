<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ComposerLandpage;
use App\Models\MusicCategory;
use App\Models\MusicTrack;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;

class TopMidiaController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            $user = auth()->user();
            if ($user) {
                $activeRole = session('active_role') 
                    ?? $request->cookie('active_role') 
                    ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

                $allowedRoles = ['compositor', 'super-admin', 'admin', 'promoter', 'empresario', 'manager'];
                $hasPermission = in_array($activeRole, $allowedRoles)
                    || (!$activeRole && method_exists($user, 'hasAnyRole') && $user->hasAnyRole($allowedRoles))
                    || (!$activeRole && method_exists($user, 'hasRole') && ($user->hasRole('compositor') || $user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager') || $user->hasRole('admin') || $user->hasRole('super-admin')));

                if (!$hasPermission) {
                    abort(403, 'Você não tem permissão para acessar a área TopMídia.');
                }
            }
            return $next($request);
        });
    }

    /**
     * Verifica se os metadados da música possuem imagens geradas no TopMídia
     */
    protected function trackHasImageAssets(?array $rawMeta): bool
    {
        return is_array($rawMeta)
            && isset($rawMeta['topmidia']['format_states'])
            && is_array($rawMeta['topmidia']['format_states'])
            && count($rawMeta['topmidia']['format_states']) > 0;
    }

    /**
     * Verifica se todas as 4 resoluções obrigatórias (1:1, 4:5, 9:16, 16:9) de vídeos para promoter estão prontas
     */
    protected function trackHasCompletePromoterVideos(?array $rawMeta): bool
    {
        $rawVideos = (is_array($rawMeta) && isset($rawMeta['topmidia_videos']) && is_array($rawMeta['topmidia_videos']))
            ? $rawMeta['topmidia_videos']
            : null;

        if (!isset($rawVideos['promoter']) || !is_array($rawVideos['promoter'])) {
            return false;
        }

        foreach (['1:1', '4:5', '9:16', '16:9'] as $rf) {
            $durations = $rawVideos['promoter'][$rf] ?? [];
            $hasFmtUrl = false;
            if (is_array($durations)) {
                foreach ($durations as $dData) {
                    if (is_array($dData) && !empty($dData['url'])) {
                        $hasFmtUrl = true;
                        break;
                    }
                }
            }
            if (!$hasFmtUrl) {
                return false;
            }
        }

        return true;
    }

    /**
     * Exibe a listagem de músicas para geração de artes e mídias sociais.
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        $isCompositorActive = ($activeRole === 'compositor')
            || (!$activeRole && method_exists($user, 'hasRole') && $user->hasRole('compositor') && !$user->hasRole('admin') && !$user->hasRole('super-admin'));
        $isPromoterActive   = in_array($activeRole, ['promoter', 'empresario', 'manager']);
        $isAdmin = !$isCompositorActive && !$isPromoterActive && (
            in_array($activeRole, ['admin', 'super-admin'])
            || (!$activeRole && method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))
        );
        $isPromoter = $isPromoterActive || (
            !$activeRole && !$isAdmin && !$isCompositorActive
            && method_exists($user, 'hasRole')
            && ($user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager'))
        );

        $this->recoverStaleVideoJobs();

        $activeVideoJobsTrackIds = \App\Models\TopmidiaVideoJob::where('composer_id', '!=', 'promoter')
            ->whereIn('status', ['pending', 'processing'])
            ->pluck('track_id')
            ->unique()
            ->toArray();

        $activePromoterJobsTrackIds = \App\Models\TopmidiaVideoJob::where('composer_id', 'promoter')
            ->whereIn('status', ['pending', 'processing'])
            ->pluck('track_id')
            ->unique()
            ->toArray();

        $activePromoterQueueCount = \App\Models\TopmidiaVideoJob::where('composer_id', 'promoter')
            ->whereIn('status', ['pending', 'processing'])
            ->count();

        // Quando logado como Promoter, filtra apenas músicas com "Promoter OK" (imagens + 4 vídeos promoter)
        // ou músicas que estejam atualmente com vídeos promocionais em processamento na fila.
        $shareService = app(\App\Services\CampaignShareService::class);
        $eligiblePromoterTrackIds = null;
        if ($isPromoter && !$isAdmin) {
            $candidates = MusicTrack::where('is_active', true)
                ->where('status', 'published')
                ->where(function ($sub) {
                    $sub->whereNull('exclusive_license_expiration')
                        ->orWhere('exclusive_license_expiration', '<', now()->startOfDay());
                })
                ->get(['id', 'metadata']);

            $eligiblePromoterTrackIds = [];
            foreach ($candidates as $cand) {
                $candMeta = $cand->metadata;
                if (is_string($candMeta)) {
                    $candMeta = json_decode($candMeta, true) ?: [];
                } elseif (!is_array($candMeta)) {
                    $candMeta = [];
                }

                $hasImg = $this->trackHasImageAssets($candMeta) || $shareService->metadataHasCompletePromoterImages($candMeta);
                $hasPromoterVids = $this->trackHasCompletePromoterVideos($candMeta);
                $isRenderingPromoter = in_array($cand->id, $activePromoterJobsTrackIds);

                if (($hasImg && $hasPromoterVids) || $isRenderingPromoter) {
                    $eligiblePromoterTrackIds[] = $cand->id;
                }
            }
        }

        $query = MusicTrack::notDraft()
            ->with(['category', 'categories', 'uploader'])
            ->where(function ($q) use ($user, $isAdmin, $isPromoter, $eligiblePromoterTrackIds, $request) {
                if ($isAdmin && $request->boolean('all_tracks', false)) {
                    // Admin pode ver todas se optar
                    return;
                }

                if ($isPromoter && !$isAdmin) {
                    if (empty($eligiblePromoterTrackIds)) {
                        $q->whereRaw('1 = 0');
                    } else {
                        $q->whereIn('id', $eligiblePromoterTrackIds);
                    }
                    return;
                }

                $q->where('uploaded_by', $user->id)
                  ->orWhereHas('composersPivot', function ($p) use ($user) {
                      $p->where('users.id', $user->id);
                  })
                  ->orWhereHas('shareProposalPending.approvals', function ($p) use ($user) {
                      $p->where('user_id', $user->id);
                  });
            });

        // Filtro por busca de texto (Título)
        if ($request->filled('q')) {
            $searchTerm = trim($request->q);
            $query->where(function ($q) use ($searchTerm) {
                $q->where('title', 'like', "%{$searchTerm}%")
                  ->orWhere('composers', 'like', "%{$searchTerm}%");
            });
        }

        // Filtro por Categoria / Gênero
        if ($request->filled('category')) {
            $query->where('category_id', $request->category);
        }

        // Filtro por Compositor
        if ($request->filled('composer')) {
            $composerFilter = trim($request->composer);
            $matchingComposer = User::activeCompositor()
                ->where(function ($q) use ($composerFilter) {
                    $q->where('name', $composerFilter)
                      ->orWhere('nome_artistico', $composerFilter);
                })->first();

            $query->where(function ($q) use ($composerFilter, $matchingComposer) {
                $q->where('composers', 'like', "%{$composerFilter}%")
                  ->orWhere('partners', 'like', "%{$composerFilter}%")
                  ->orWhereHas('uploader', function ($u) use ($composerFilter) {
                      $u->where('name', 'like', "%{$composerFilter}%")
                        ->orWhere('nome_artistico', 'like', "%{$composerFilter}%");
                  });

                if ($matchingComposer) {
                    $q->orWhere('uploaded_by', $matchingComposer->id)
                      ->orWhere('composers', 'like', '%"id":' . $matchingComposer->id . '%')
                      ->orWhere('composers', 'like', '%"id": "' . $matchingComposer->id . '"%');
                }
            });
        }

        // Filtro por Status (ignora tentativas de filtrar rascunhos, que nunca devem ser exibidos)
        if ($request->filled('status') && !in_array($request->status, ['draft', 'rascunho'], true)) {
            $query->where('status', $request->status);
        }

        $rawWithoutImages = "(metadata IS NULL OR JSON_EXTRACT(metadata, '$.topmidia.format_states') IS NULL OR JSON_EXTRACT(metadata, '$.topmidia.format_states') = '{}' OR JSON_EXTRACT(metadata, '$.topmidia.format_states') = '[]')";
        $rawWithImages = "(metadata IS NOT NULL AND JSON_EXTRACT(metadata, '$.topmidia.format_states') IS NOT NULL AND JSON_EXTRACT(metadata, '$.topmidia.format_states') != '{}' AND JSON_EXTRACT(metadata, '$.topmidia.format_states') != '[]')";

        $rawWithoutVideos = "(metadata IS NULL OR JSON_EXTRACT(metadata, '$.topmidia_videos') IS NULL OR JSON_EXTRACT(metadata, '$.topmidia_videos') = '{}' OR JSON_EXTRACT(metadata, '$.topmidia_videos') = '[]')";
        $rawWithVideos = "(metadata IS NOT NULL AND JSON_EXTRACT(metadata, '$.topmidia_videos') IS NOT NULL AND JSON_EXTRACT(metadata, '$.topmidia_videos') != '{}' AND JSON_EXTRACT(metadata, '$.topmidia_videos') != '[]')";

        // Contadores estatísticos de mídia para o contexto atual
        $statsBaseQuery = clone $query;
        $mediaStats = [
            'total'          => (clone $statsBaseQuery)->count(),
            'missing_images' => (clone $statsBaseQuery)->whereRaw($rawWithoutImages)->count(),
            'missing_videos' => (clone $statsBaseQuery)->whereRaw($rawWithoutVideos)->count(),
            'missing_any'    => (clone $statsBaseQuery)->whereRaw("({$rawWithoutImages} OR {$rawWithoutVideos})")->count(),
            'missing_both'   => (clone $statsBaseQuery)->whereRaw($rawWithoutImages)->whereRaw($rawWithoutVideos)->count(),
            'complete'       => (clone $statsBaseQuery)->whereRaw($rawWithImages)->whereRaw($rawWithVideos)->count(),
        ];

        // Filtro por Status de Mídia (Imagens / Vídeos)
        if ($request->filled('media_status')) {
            $mediaStatus = $request->media_status;
            if ($mediaStatus === 'missing_images') {
                $query->whereRaw($rawWithoutImages);
            } elseif ($mediaStatus === 'missing_videos') {
                $query->whereRaw($rawWithoutVideos);
            } elseif ($mediaStatus === 'missing_any') {
                $query->whereRaw("({$rawWithoutImages} OR {$rawWithoutVideos})");
            } elseif ($mediaStatus === 'missing_both') {
                $query->whereRaw($rawWithoutImages)->whereRaw($rawWithoutVideos);
            } elseif ($mediaStatus === 'has_images') {
                $query->whereRaw($rawWithImages);
            } elseif ($mediaStatus === 'has_videos') {
                $query->whereRaw($rawWithVideos);
            } elseif ($mediaStatus === 'complete') {
                $query->whereRaw($rawWithImages)->whereRaw($rawWithVideos);
            }
        }

        $musicas = $query->orderBy('created_at', 'desc')->paginate(12)->withQueryString();

        // Coleta todos os IDs de usuários compositores para carregar fotos e dados atualizados
        $composerUserIds = collect();
        foreach ($musicas->getCollection() as $m) {
            if (!empty($m->uploaded_by)) {
                $composerUserIds->push((int) $m->uploaded_by);
            }
            if (!empty($m->composers) && is_array($m->composers)) {
                foreach ($m->composers as $c) {
                    if (is_array($c) && !empty($c['id'])) {
                        $composerUserIds->push((int) $c['id']);
                    }
                }
            }
        }

        $registeredUsersMap = User::whereIn('id', $composerUserIds->unique()->filter()->values())
            ->get(['id', 'name', 'nome_artistico', 'profile_photo'])
            ->keyBy('id');

        $landpagesMap = ComposerLandpage::whereIn('user_id', $composerUserIds->unique()->filter()->values())
            ->get(['user_id', 'slug'])
            ->keyBy('user_id');

        // Enriquecer dados de cada música para a geração de imagens
        $musicas->getCollection()->transform(function ($m) use ($registeredUsersMap, $landpagesMap, $user, $activeVideoJobsTrackIds, $activePromoterJobsTrackIds, $shareService) {
            // Garante cover_image_url
            $m->cover_url = $m->cover_image_url;

            // Enriquecer compositores
            $enrichedComposers = [];
            $hasUploaderInComposers = false;

            if (is_array($m->composers) && count($m->composers) > 0) {
                foreach ($m->composers as $c) {
                    if (!is_array($c)) {
                        continue;
                    }

                    $userId = $c['id'] ?? null;
                    $regUser = $userId && $registeredUsersMap->has($userId) ? $registeredUsersMap[$userId] : null;

                    $artisticName = $regUser
                        ? ($regUser->nome_artistico ?: $regUser->name)
                        : ($c['name'] ?? 'Compositor');

                    $photoUrl = $regUser
                        ? ($regUser->photo_url ?: ($regUser->profile_photo ? asset('storage/' . $regUser->profile_photo) : null))
                        : ($c['photo'] ?? null);

                    $isUploader = $userId && (int) $userId === (int) $m->uploaded_by;
                    if ($isUploader) {
                        $hasUploaderInComposers = true;
                    }

                    $slug = $userId && $landpagesMap->has($userId)
                        ? $landpagesMap[$userId]->slug
                        : Str::slug($artisticName, '');
                    $profileUrl = "https://compositor.top/p/{$slug}";

                    $normCompStr = function($str) {
                        if (empty($str)) return '';
                        $clean = iconv('UTF-8', 'ASCII//TRANSLIT', $str);
                        return strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $clean ?: $str));
                    };

                    $cNameNorm = $normCompStr($artisticName);
                    $loggedArtistic = $normCompStr($user->nome_artistico ?? '');
                    $loggedName = $normCompStr($user->name ?? '');

                    $isCurrentUser = ($userId && (int) $userId === (int) $user->id)
                        || (!empty($cNameNorm) && (
                            (!empty($loggedArtistic) && $cNameNorm === $loggedArtistic) ||
                            (!empty($loggedName) && $cNameNorm === $loggedName)
                        ));

                    $enrichedComposers[] = [
                        'id' => $userId,
                        'name' => $artisticName,
                        'role' => $isUploader ? 'Compositor Principal' : 'Compositor',
                        'share' => $c['share'] ?? null,
                        'photo' => $photoUrl,
                        'slug' => $slug,
                        'profile_url' => $profileUrl,
                        'is_main' => $isUploader,
                        'is_current_user' => $isCurrentUser,
                    ];
                }
            }

            // Se o uploader não estava explicitamente no array de composers, adiciona-o como principal
            if (!$hasUploaderInComposers && $m->uploaded_by && $registeredUsersMap->has($m->uploaded_by)) {
                $uploaderUser = $registeredUsersMap[$m->uploaded_by];
                $uploaderName = $uploaderUser->nome_artistico ?: $uploaderUser->name;
                $uploaderPhoto = $uploaderUser->photo_url ?: ($uploaderUser->profile_photo ? asset('storage/' . $uploaderUser->profile_photo) : null);

                $slug = $landpagesMap->has($uploaderUser->id)
                    ? $landpagesMap[$uploaderUser->id]->slug
                    : Str::slug($uploaderName, '');
                $profileUrl = "https://compositor.top/p/{$slug}";

                array_unshift($enrichedComposers, [
                    'id' => $uploaderUser->id,
                    'name' => $uploaderName,
                    'role' => 'Compositor Principal',
                    'share' => null,
                    'photo' => $uploaderPhoto,
                    'slug' => $slug,
                    'profile_url' => $profileUrl,
                    'is_main' => true,
                    'is_current_user' => (int) $uploaderUser->id === (int) $user->id,
                ]);
            }

            // Se nenhum estiver marcado como is_main, marca o primeiro
            if (count($enrichedComposers) > 0) {
                $hasMain = collect($enrichedComposers)->contains('is_main', true);
                if (!$hasMain) {
                    $enrichedComposers[0]['is_main'] = true;
                    $enrichedComposers[0]['role'] = 'Compositor Principal';
                }
            }

            $m->enriched_composers = $enrichedComposers;
            $m->genre_name = $m->category?->name ?? 'Música Brasileira';
            $m->audio_url = $m->file_url ?: ($m->audio_file_url ?: $m->pre_guia_file_url);
            $m->chorus_settings = $m->chorus_settings;
            $m->lyrics = $m->lyrics;
            $m->needs_chorus_review = (bool) $m->needs_chorus_review;
            $m->chorus_review_requested_at = $m->chorus_review_requested_at;
            $m->chorus_review_suggested_start = $m->chorus_review_suggested_start;
            $m->chorus_review_suggested_by = $m->chorus_review_suggested_by;
            $m->chorus_review_notes = $m->chorus_review_notes;
            
            $rawMeta = $m->metadata;
            if (is_string($rawMeta)) {
                $rawMeta = json_decode($rawMeta, true) ?: [];
            }
            $m->metadata = $rawMeta;
            $m->topmidia_settings = (is_array($rawMeta) && isset($rawMeta['topmidia'])) ? $rawMeta['topmidia'] : null;
            $m->topmidia_video_settings = (is_array($rawMeta) && isset($rawMeta['topmidia_video_settings'])) ? $rawMeta['topmidia_video_settings'] : null;
            
            $rawVideos = (is_array($rawMeta) && isset($rawMeta['topmidia_videos'])) ? $rawMeta['topmidia_videos'] : null;
            if (is_array($rawVideos)) {
                foreach ($rawVideos as $cId => $formats) {
                    if (is_array($formats)) {
                        foreach ($formats as $fmt => $durations) {
                            if (is_array($durations)) {
                                foreach ($durations as $dur => $data) {
                                    if (!empty($data['url'])) {
                                        $ver = !empty($data['created_at']) ? strtotime($data['created_at']) : time();
                                        $sep = str_contains($data['url'], '?') ? '&' : '?';
                                        if (!str_contains($data['url'], 'v=')) {
                                            $rawVideos[$cId][$fmt][$dur]['url'] = $data['url'] . $sep . 'v=' . $ver;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            $m->topmidia_videos = $rawVideos;

            $hasImageAssets = $this->trackHasImageAssets(is_array($rawMeta) ? $rawMeta : null);
            $hasPromoterImages = $shareService->metadataHasCompletePromoterImages(is_array($rawMeta) ? $rawMeta : null);
            $promoterImagesMap = $shareService->getPromoterRenderedImagesMap(is_array($rawMeta) ? $rawMeta : null);
            $hasVideoAssets = is_array($rawVideos) && count(array_filter($rawVideos)) > 0;
            $hasVideoJobInProgress = in_array($m->id, $activeVideoJobsTrackIds);
            $hasPromoterJobInProgress = in_array($m->id, $activePromoterJobsTrackIds);

            // Verifica se todas as 4 resoluções obrigatórias para promoter estão completas e possuem URL válida
            $hasCompletePromoterVideos = $this->trackHasCompletePromoterVideos(is_array($rawMeta) ? $rawMeta : null);

            // Para exibir o badge "Promoter OK", tanto as imagens quanto todos os 4 vídeos promoter precisam estar gerados e fora de processamento
            $hasPromoterOk = ($hasImageAssets || $hasPromoterImages) && $hasCompletePromoterVideos && !$hasPromoterJobInProgress;

            $m->has_image_assets = $hasImageAssets || $hasPromoterImages;
            $m->has_promoter_images = $hasPromoterImages;
            $m->topmidia_promoter_images = $promoterImagesMap;
            $m->has_video_assets = $hasVideoAssets;
            $m->has_video_job_in_progress = $hasVideoJobInProgress;
            $m->has_promoter_job_in_progress = $hasPromoterJobInProgress;
            $m->has_promoter_videos = $hasCompletePromoterVideos;
            $m->has_promoter_ok = $hasPromoterOk;

            return $m;
        });

        $categories = MusicCategory::active()->whereNull('parent_id')->get(['id', 'name']);

        $composersCollection = collect();
        if ($user->isActiveCompositor()) {
            $userName = $user->nome_artistico ?: $user->name;
            if ($userName) {
                $composersCollection->push([
                    'name' => $userName,
                    'id'   => $user->id
                ]);
            }
        }

        $composers = $composersCollection->values();
        $activeQueueCount = $this->getActiveQueueCount();

        $imageTemplates = json_decode(\App\Models\Setting::getValue('topmidia_custom_templates_image', '[]'), true) ?: [];
        $videoTemplates = json_decode(\App\Models\Setting::getValue('topmidia_custom_templates_video', '[]'), true) ?: [];

        return Inertia::render('DashboardV2/TopMidia/Index', [
            'user'                     => $user,
            'musicas'                  => $musicas,
            'categories'               => $categories,
            'composers'                => $composers,
            'isAdmin'                  => $isAdmin,
            'activeRole'               => $activeRole,
            'isCompositor'             => $isCompositorActive,
            'isPromoter'               => $isPromoter,
            'activeQueueCount'         => $activeQueueCount,
            'activePromoterQueueCount' => $activePromoterQueueCount,
            'mediaStats'               => $mediaStats,
            'customTemplates'          => [
                'image' => $imageTemplates,
                'video' => $videoTemplates,
            ],
        ]);
    }

    /**
     * Salva as configurações de diagramação e filtros do TopMídia para a música.
     * Restrito a admin e super-admin.
     */
    public function saveSettings(Request $request, MusicTrack $track)
    {
        try {
            if ($track->isDraft()) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Músicas em rascunho não podem ser manipuladas no TopMídia.',
                ], 422);
            }

            $user = Auth::user();
            $activeRole = session('active_role') 
                ?? $request->cookie('active_role') 
                ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

            $isAdmin = in_array($activeRole, ['admin', 'super-admin'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

            $isOwner = ((int)$track->uploaded_by === (int)$user->id)
                || $track->composersPivot()->where('users.id', $user->id)->exists();

            if (!$isAdmin && !$isOwner) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Apenas administradores e compositores da obra podem salvar configurações de mídia.',
                ], 403);
            }

            $validated = $request->validate([
                'format_states'   => 'required|array',
                'custom_title'    => 'nullable|string|max:255',
                'custom_subtitle' => 'nullable|string|max:255',
                'custom_themes'   => 'nullable|array',
            ]);

            $rawMeta = $track->metadata;
            if (is_string($rawMeta)) {
                $rawMeta = json_decode($rawMeta, true) ?: [];
            } elseif (!is_array($rawMeta)) {
                $rawMeta = [];
            }

            $adminHighlightId = $request->input('admin_highlight_id');
            $adminHighlightName = $request->input('admin_highlight_name');
            $customThemes = $request->input('custom_themes', $rawMeta['topmidia']['custom_themes'] ?? []);

            $topmidiaData = [
                'format_states'        => $validated['format_states'],
                'custom_title'         => $validated['custom_title'] ?? null,
                'custom_subtitle'      => $validated['custom_subtitle'] ?? null,
                'custom_themes'        => $customThemes,
                'admin_highlight_id'   => $adminHighlightId ?: $user->id,
                'admin_highlight_name' => $adminHighlightName ?: ($user->nome_artistico ?: $user->name),
                'updated_at'           => now()->toIso8601String(),
                'saved_by'             => $user->id,
                'saved_by_name'        => $user->nome_artistico ?: $user->name,
            ];

            $rawMeta['topmidia'] = $topmidiaData;
            $track->metadata = $rawMeta;
            $track->save();

            return response()->json([
                'success'  => true,
                'message'  => 'Configurações de mídia salvas com sucesso para todos os compositores!',
                'topmidia' => $topmidiaData,
            ]);
        } catch (\Illuminate\Validation\ValidationException $ve) {
            return response()->json([
                'success' => false,
                'error'   => 'Dados inválidos ao salvar configurações.',
                'errors'  => $ve->errors(),
            ], 422);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[TopMidia] Erro ao salvar configurações: ' . $e->getMessage(), [
                'track_id' => $track->id ?? null,
                'trace'    => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'error'   => 'Erro ao salvar as configurações: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Salva as configurações do Estúdio de Vídeo do TopMídia para a música.
     * Salva por dimensão (1:1, 4:5, 9:16, 16:9), sem interferir nas configurações de imagem.
     */
    public function saveVideoSettings(Request $request, MusicTrack $track)
    {
        try {
            if ($track->isDraft()) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Músicas em rascunho não podem ser manipuladas no TopMídia.',
                ], 422);
            }

            $user = Auth::user();
            $activeRole = session('active_role') 
                ?? $request->cookie('active_role') 
                ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

            $isAdmin = in_array($activeRole, ['admin', 'super-admin'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

            $isOwner = ((int)$track->uploaded_by === (int)$user->id)
                || $track->composersPivot()->where('users.id', $user->id)->exists();

            if (!$isAdmin && !$isOwner) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Apenas administradores e compositores da obra podem salvar configurações de mídia.',
                ], 403);
            }

            $validated = $request->validate([
                'video_format_states' => 'required|array',
                'custom_title'        => 'nullable|string|max:255',
                'custom_subtitle'     => 'nullable|string|max:255',
                'custom_themes'       => 'nullable|array',
                'audio_start_time'    => 'nullable|numeric|min:0',
                'clip_duration'       => 'nullable|numeric|min:5',
            ]);

            $rawMeta = $track->metadata;
            if (is_string($rawMeta)) {
                $rawMeta = json_decode($rawMeta, true) ?: [];
            } elseif (!is_array($rawMeta)) {
                $rawMeta = [];
            }

            $adminHighlightId = $request->input('admin_highlight_id');
            $adminHighlightName = $request->input('admin_highlight_name');

            // Mantém os estados de vídeo existentes e faz merge com os novos por dimensão
            $existingVideoSettings = $rawMeta['topmidia_video_settings'] ?? [];
            $existingVideoStates = $existingVideoSettings['video_format_states'] ?? [];
            $mergedVideoStates = array_merge($existingVideoStates, $validated['video_format_states']);
            $customThemes = $request->input('custom_themes', $existingVideoSettings['custom_themes'] ?? []);

            $videoSettingsData = [
                'video_format_states'  => $mergedVideoStates,
                'custom_title'         => $validated['custom_title'] ?? ($existingVideoSettings['custom_title'] ?? null),
                'custom_subtitle'      => $validated['custom_subtitle'] ?? ($existingVideoSettings['custom_subtitle'] ?? null),
                'custom_themes'        => $customThemes,
                'admin_highlight_id'   => $adminHighlightId ?: ($user->id),
                'admin_highlight_name' => $adminHighlightName ?: ($user->nome_artistico ?: $user->name),
                'updated_at'           => now()->toIso8601String(),
                'saved_by'             => $user->id,
                'saved_by_name'        => $user->nome_artistico ?: $user->name,
            ];

            // Salva isoladamente em topmidia_video_settings sem tocar em topmidia (imagens)
            $rawMeta['topmidia_video_settings'] = $videoSettingsData;
            $track->metadata = $rawMeta;

            // Sincronização do Refrão no Cadastro da Música (Perfil Administrador / Super Administrador):
            // Se o refrão foi alterado no Estúdio de Vídeo, persiste oficialmente no cadastro da música,
            // resolve pendências de revisão e regera prévias de áudio oficiais.
            $newAudioStartTime = null;
            if ($request->has('audio_start_time') && is_numeric($request->input('audio_start_time'))) {
                $newAudioStartTime = round((float) $request->input('audio_start_time'), 2);
            } else {
                foreach (['1:1', '4:5', '9:16', '16:9'] as $fmtKey) {
                    if (isset($validated['video_format_states'][$fmtKey]['audioStartTime']) && is_numeric($validated['video_format_states'][$fmtKey]['audioStartTime'])) {
                        $newAudioStartTime = round((float) $validated['video_format_states'][$fmtKey]['audioStartTime'], 2);
                        break;
                    }
                }
            }

            if ($newAudioStartTime !== null && $newAudioStartTime >= 0) {
                $clipDuration = (float) $request->input('clip_duration', 15);
                if ($clipDuration < 15) $clipDuration = 15;

                $chorusSettings = $track->chorus_settings ?? [];
                if (is_string($chorusSettings)) {
                    $chorusSettings = json_decode($chorusSettings, true) ?: [];
                }

                $prodDur = isset($chorusSettings['prod']['end'], $chorusSettings['prod']['start'])
                    ? max(15, (float)$chorusSettings['prod']['end'] - (float)$chorusSettings['prod']['start'])
                    : max(15, $clipDuration);
                $preDur = isset($chorusSettings['pre']['end'], $chorusSettings['pre']['start'])
                    ? max(15, (float)$chorusSettings['pre']['end'] - (float)$chorusSettings['pre']['start'])
                    : max(15, $clipDuration);

                $chorusSettings['prod'] = [
                    'start' => $newAudioStartTime,
                    'end'   => round($newAudioStartTime + $prodDur, 2),
                ];
                $chorusSettings['pre'] = [
                    'start' => $newAudioStartTime,
                    'end'   => round($newAudioStartTime + $preDur, 2),
                ];

                $track->chorus_settings = $chorusSettings;

                // Como um Administrador ajustou o refrão, resolve qualquer pedido de revisão pendente
                $track->needs_chorus_review = false;
                $track->chorus_review_requested_at = null;
                $track->chorus_review_suggested_start = null;
                $track->chorus_review_suggested_by = null;
                $track->chorus_review_notes = null;

                $track->save();

                // Regerar prévias de áudio (15s e 40s) para o novo ponto oficial
                try {
                    app(\App\Services\Audio\AudioPreviewService::class)->generateForTrack($track, true);
                } catch (\Throwable $previewErr) {
                    \Illuminate\Support\Facades\Log::warning("[TopMidia] Erro ao regerar prévias ao salvar refrão: " . $previewErr->getMessage());
                }
            } else {
                $track->save();
            }

            return response()->json([
                'success'                 => true,
                'message'                 => 'Configurações de vídeo salvas com sucesso!',
                'topmidia_video_settings' => $videoSettingsData,
                'chorus_settings'         => $track->chorus_settings,
                'needs_chorus_review'     => (bool) $track->needs_chorus_review,
            ]);
        } catch (\Illuminate\Validation\ValidationException $ve) {
            return response()->json([
                'success' => false,
                'error'   => 'Dados inválidos ao salvar configurações de vídeo.',
                'errors'  => $ve->errors(),
            ], 422);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[TopMidia] Erro ao salvar configurações de vídeo: ' . $e->getMessage(), [
                'track_id' => $track->id ?? null,
                'trace'    => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'error'   => 'Erro ao salvar as configurações de vídeo: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Permite que um compositor reporte uma divergência/problema no refrão da música
     * ao ajustar o ponto de partida no Estúdio de Criação de Vídeos.
     * Marca a música como precisando de revisão sem retirá-la da vitrine virtual
     * e dispara notificações nas 3 camadas para todos os administradores.
     */
    public function reportChorusIssue(Request $request, MusicTrack $track)
    {
        try {
            $user = Auth::user();
            $activeRole = session('active_role') 
                ?? $request->cookie('active_role') 
                ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

            $isAdmin = in_array($activeRole, ['admin', 'super-admin'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

            $isOwner = ((int)$track->uploaded_by === (int)$user->id)
                || $track->composersPivot()->where('users.id', $user->id)->exists();

            $isPromoter = in_array($activeRole, ['promoter', 'empresario', 'manager'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager')));

            if (!$isAdmin && !$isOwner && !$isPromoter) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Você não tem permissão para reportar questões sobre esta obra.',
                ], 403);
            }

            $validated = $request->validate([
                'suggested_start' => 'required|numeric|min:0',
                'notes'           => 'nullable|string|max:500',
            ]);

            $suggestedStart = round((float) $validated['suggested_start'], 2);
            $notes = $validated['notes'] ?? 'Ajuste sugerido através do Estúdio de Criação de Vídeos';

            // Refrão atual cadastrado
            $chorusSettings = $track->chorus_settings ?? [];
            if (is_string($chorusSettings)) {
                $chorusSettings = json_decode($chorusSettings, true) ?: [];
            }
            $currentStart = isset($chorusSettings['prod']['start']) 
                ? (float)$chorusSettings['prod']['start'] 
                : (isset($chorusSettings['pre']['start']) ? (float)$chorusSettings['pre']['start'] : null);

            // Marca como precisando de revisão sem impactar exibição na vitrine virtual
            $track->needs_chorus_review = true;
            $track->chorus_review_requested_at = now();
            $track->chorus_review_suggested_start = $suggestedStart;
            $track->chorus_review_suggested_by = $user->id;
            $track->chorus_review_notes = $notes;
            $track->save();

            // Dispara as 3 camadas de notificação para administradores e super-administradores
            try {
                \App\Services\NotificationService::notifyAdminsChorusIssue(
                    $track,
                    $user,
                    $suggestedStart,
                    $currentStart,
                    $notes
                );
            } catch (\Throwable $notifEx) {
                \Illuminate\Support\Facades\Log::warning("[TopMidia] Erro ao notificar admins sobre refrão: " . $notifEx->getMessage());
            }

            return response()->json([
                'success'             => true,
                'message'             => 'Revisão de refrão sinalizada com sucesso! A equipe de administradores foi alertada.',
                'suggested_start'     => $suggestedStart,
                'needs_chorus_review' => true,
            ]);
        } catch (\Illuminate\Validation\ValidationException $ve) {
            return response()->json([
                'success' => false,
                'error'   => 'Dados inválidos ao solicitar revisão de refrão.',
                'errors'  => $ve->errors(),
            ], 422);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[TopMidia] Erro ao reportar refrão: ' . $e->getMessage(), [
                'track_id' => $track->id ?? null,
                'trace'    => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'error'   => 'Erro interno ao registrar solicitação de revisão.',
            ], 500);
        }
    }

    /**
     * Salva o vídeo gerado para um compositor específico no TopMídia.
     * Substitui e sobrescreve a versão anterior se já existir.
     * Restrito a admin e super-admin.
     */
    public function saveVideo(Request $request, MusicTrack $track)
    {
        try {
            if ($track->isDraft()) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Músicas em rascunho não podem ser manipuladas no TopMídia.',
                ], 422);
            }

            $user = Auth::user();
            $activeRole = session('active_role') 
                ?? $request->cookie('active_role') 
                ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

            $isAdmin = in_array($activeRole, ['admin', 'super-admin'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

            $isOwner = ((int)$track->uploaded_by === (int)$user->id)
                || $track->composersPivot()->where('users.id', $user->id)->exists();

            if (!$isAdmin && !$isOwner) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Apenas administradores e compositores da obra podem salvar vídeos de mídia.',
                ], 403);
            }

            $validated = $request->validate([
                'video_file'   => 'required|file|max:153600', // max 150MB
                'composer_id'  => 'required',
                'format'       => 'required|string',
                'duration'     => 'required|numeric',
            ]);

            $file = $request->file('video_file');
            $composerId = $validated['composer_id'];
            $format = str_replace(':', '-', $validated['format']);
            $duration = (int) $validated['duration'];

            $ext = $file->getClientOriginalExtension() ?: 'mp4';
            if ($ext === 'blob' || empty($ext)) {
                $ext = 'mp4';
            }

            $fileName = "comp_{$composerId}_{$format}_{$duration}s.{$ext}";
            $folder = "topmidia_videos/{$track->id}";
            
            // Grava o arquivo substituindo qualquer versão anterior
            $path = \Illuminate\Support\Facades\Storage::disk('public')->putFileAs($folder, $file, $fileName);
            $url = asset('storage/' . $path);

            $rawMeta = $track->metadata;
            if (is_string($rawMeta)) {
                $rawMeta = json_decode($rawMeta, true) ?: [];
            } elseif (!is_array($rawMeta)) {
                $rawMeta = [];
            }

            if (!isset($rawMeta['topmidia_videos']) || !is_array($rawMeta['topmidia_videos'])) {
                $rawMeta['topmidia_videos'] = [];
            }

            if (!isset($rawMeta['topmidia_videos'][$composerId])) {
                $rawMeta['topmidia_videos'][$composerId] = [];
            }

            $rawMeta['topmidia_videos'][$composerId][$validated['format']][$duration] = [
                'url'        => $url,
                'path'       => $path,
                'created_at' => now()->toIso8601String(),
                'saved_by'   => $user->id,
            ];

            $track->metadata = $rawMeta;
            $track->save();

            return response()->json([
                'success' => true,
                'message' => 'Vídeo salvo e disponibilizado com sucesso para o compositor!',
                'video'   => [
                    'url'         => $url,
                    'composer_id' => $composerId,
                    'format'      => $validated['format'],
                    'duration'    => $duration,
                ],
            ]);
        } catch (\Illuminate\Validation\ValidationException $ve) {
            return response()->json([
                'success' => false,
                'error'   => 'Dados inválidos ao salvar vídeo.',
                'errors'  => $ve->errors(),
            ], 422);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[TopMidia] Erro ao salvar vídeo: ' . $e->getMessage(), [
                'track_id' => $track->id ?? null,
                'trace'    => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'error'   => 'Erro ao salvar vídeo: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
    /**
     * Enfileira a renderização de vídeo para processamento assíncrono pelo Worker Local (Remotion)
     */
    public function queueVideoJob(Request $request, MusicTrack $track)
    {
        try {
            if ($track->isDraft()) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Músicas em rascunho não podem ser manipuladas no TopMídia.',
                ], 422);
            }

            $user = Auth::user();
            $activeRole = session('active_role') 
                ?? $request->cookie('active_role') 
                ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

            $isAdmin = in_array($activeRole, ['admin', 'super-admin'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

            $isOwner = ((int)$track->uploaded_by === (int)$user->id)
                || $track->composersPivot()->where('users.id', $user->id)->exists();

            $isPromoter = in_array($activeRole, ['promoter', 'empresario', 'manager'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager')));

            if (!$isAdmin && !$isOwner && !$isPromoter) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Você não tem permissão para gerar vídeos desta obra.',
                ], 403);
            }

            $validated = $request->validate([
                'format'          => 'nullable|string',
                'formats'         => 'nullable|array',
                'all_formats'     => 'nullable',
                'duration'        => 'required',
                'composer_id'     => 'nullable',
                'settings'        => 'nullable|array',
                'format_settings' => 'nullable|array',
                'batch'           => 'nullable',
            ]);

            $duration = (int)($validated['duration'] ?? 15);
            $settings = (array)($validated['settings'] ?? []);
            $formatSettings = (array)($validated['format_settings'] ?? []);
            $isBatch = $request->boolean('batch', false);

            if ($request->boolean('all_formats') || (!empty($validated['formats']) && is_array($validated['formats']))) {
                $targetFormats = !empty($validated['formats']) ? $validated['formats'] : ['1:1', '4:5', '9:16', '16:9'];
            } else {
                $targetFormats = [(string)($validated['format'] ?? '1:1')];
            }

            $targetFormats = array_values(array_unique(array_filter(array_map('strval', $targetFormats))));

            $composers = [];
            if ($isBatch) {
                $rawComposers = !empty($settings['composers']) && is_array($settings['composers']) ? $settings['composers'] : [];
                if (empty($rawComposers) && !empty($formatSettings)) {
                    $firstFmt = reset($formatSettings);
                    $rawComposers = $firstFmt['composers'] ?? [];
                }

                // Deduplica compositores pelo identificador e impede entrada de 'promoter' no lote de compositores
                $seenComposerIds = [];
                foreach ($rawComposers as $comp) {
                    if (!is_array($comp)) {
                        continue;
                    }
                    $compId = trim((string)($comp['id'] ?? $comp['name'] ?? ''));
                    if ($compId === '' || strtolower($compId) === 'promoter') {
                        continue;
                    }
                    if (isset($seenComposerIds[$compId])) {
                        continue;
                    }
                    $seenComposerIds[$compId] = true;
                    $composers[] = $comp;
                }
            }

            // Debita créditos específicos para TopMídia
            $toolCreditService = app(\App\Services\ToolCreditService::class);
            $topMidiaFeature = $toolCreditService->resolveFeature('topmidia');
            $actionCost = max(1, (int)($topMidiaFeature->action_cost ?? 1));
            $composerMultiplier = $isBatch ? max(1, count($composers)) : 1;
            $requiredCredits = max(1, count($targetFormats) * $actionCost) * $composerMultiplier;
            $deduct = $toolCreditService->deduct(
                $user,
                'topmidia',
                $requiredCredits,
                "Renderização de vídeo TopMídia (" . implode(', ', $targetFormats) . ") — Faixa: {$track->title}",
                [
                    'track_id' => $track->id,
                    'track_title' => $track->title,
                    'formats' => $targetFormats,
                    'duration' => $duration,
                    'action_cost' => $actionCost,
                    'composers_count' => $composerMultiplier,
                    'action' => 'video_queue',
                ]
            );
            if (!$deduct['success']) {
                return response()->json([
                    'success' => false,
                    'error'   => $deduct['error'] . ' Recarregue seus créditos no botão Extrato ao lado do título da ferramenta.',
                ], 402);
            }

            $this->recoverStaleVideoJobs();

            $createdJobs = [];

            if ($isBatch) {

                foreach ($targetFormats as $fmt) {
                    $baseFmtSettings = $formatSettings[$fmt] ?? $settings;
                    $baseFmtSettings['format'] = $fmt;

                    foreach ($composers as $comp) {
                        $compId = (string)($comp['id'] ?? $comp['name'] ?? 'principal');

                        $compSettings = $baseFmtSettings;
                        $compSettings['active_highlight_id'] = $compId;
                        $compSettings['composers'] = array_map(function ($c) use ($compId) {
                            $currentId = (string)($c['id'] ?? $c['name'] ?? '');
                            $c['is_main'] = ($currentId === $compId);
                            return $c;
                        }, $baseFmtSettings['composers'] ?? $composers);

                        $job = $this->upsertActiveVideoJob(
                            $track->id,
                            $user->id,
                            $compId,
                            $fmt,
                            $duration,
                            $compSettings,
                            true
                        );

                        $createdJobs[] = [
                            'id'            => $job->id,
                            'uuid'          => $job->uuid,
                            'composer_id'   => $compId,
                            'composer_name' => $comp['name'] ?? $compId,
                            'format'        => $fmt,
                            'duration'      => $duration,
                            'status'        => $job->status,
                        ];
                    }
                }
            } else {
                $compId = (string)($validated['composer_id'] ?? 'principal');
                $isPromoter = ($compId === 'promoter') || !empty($settings['is_promoter']);

                foreach ($targetFormats as $fmt) {
                    $baseFmtSettings = $formatSettings[$fmt] ?? $settings;
                    $baseFmtSettings['format'] = $fmt;

                    if ($isPromoter) {
                        $baseFmtSettings['is_promoter'] = true;
                        $baseFmtSettings['show_lyrics'] = true;
                        $baseFmtSettings['show_progress_bar'] = true;
                        $baseFmtSettings['show_equalizer'] = false;
                        $baseFmtSettings['hide_composer_photo'] = true;
                        $baseFmtSettings['hide_composer_url'] = true;
                        $baseFmtSettings['active_highlight_id'] = 'promoter';
                        $baseFmtSettings['composers'] = [];
                    }

                    $job = $this->upsertActiveVideoJob(
                        $track->id,
                        $user->id,
                        $compId,
                        $fmt,
                        $duration,
                        $baseFmtSettings,
                        !$isPromoter
                    );

                    $createdJobs[] = [
                        'id'            => $job->id,
                        'uuid'          => $job->uuid,
                        'composer_id'   => $compId,
                        'composer_name' => $isPromoter ? 'Promoter (Sem Fotos/URLs)' : $compId,
                        'format'        => $fmt,
                        'duration'      => $duration,
                        'status'        => $job->status,
                    ];
                }
            }

            // Enfileira automaticamente vídeos para promoter se explicitamente solicitado no payload
            if (!$isPromoter && $request->boolean('include_promoter', false)) {
                try {
                    $this->createPromoterJobsForTrack($track, ['1:1', '4:5', '9:16', '16:9'], $user->id, $formatSettings);
                } catch (\Throwable $pe) {
                    \Illuminate\Support\Facades\Log::warning('[TopMidia] Erro ao enfileirar vídeos automáticos para promoter: ' . $pe->getMessage());
                }
            }

            return response()->json([
                'success'            => true,
                'message'            => count($createdJobs) > 1 
                    ? count($createdJobs) . ' vídeos foram adicionados à fila de renderização!' 
                    : 'Vídeo adicionado à fila de renderização com sucesso!',
                'jobs'               => $createdJobs,
                'jobs_count'         => count($createdJobs),
                'active_queue_count' => $this->getActiveQueueCount(),
            ]);
        } catch (\Illuminate\Validation\ValidationException $ve) {
            $firstError = collect($ve->errors())->flatten()->first() ?: 'Dados inválidos para enfileiramento.';
            \Illuminate\Support\Facades\Log::warning('[TopMidia] Erro de validação ao enfileirar job: ' . $firstError, [
                'errors' => $ve->errors(),
                'input'  => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'error'   => $firstError,
                'errors'  => $ve->errors(),
            ], 422);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[TopMidia] Erro ao enfileirar job: ' . $e->getMessage(), [
                'track_id' => $track->id ?? null,
                'trace'    => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'error'   => 'Erro ao enfileirar vídeo: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Extrai o segundo inicial do refrão cadastrado na música (idêntico a getChorusSettings no frontend)
     */
    protected function extractChorusStartForTrack(MusicTrack $track): float
    {
        $chorusSettings = $track->chorus_settings;
        if (is_string($chorusSettings)) {
            $chorusSettings = json_decode($chorusSettings, true) ?: [];
        }
        if (!is_array($chorusSettings)) {
            return 0.0;
        }

        $prodStart = is_numeric($chorusSettings['prod']['start'] ?? null) ? (float) $chorusSettings['prod']['start'] : 0.0;
        $preStart  = is_numeric($chorusSettings['pre']['start'] ?? null) ? (float) $chorusSettings['pre']['start'] : 0.0;

        if ($track->track_type === 'pre' && $preStart > 0) {
            return $preStart;
        }
        if ($prodStart > 0) {
            return $prodStart;
        }
        if ($preStart > 0) {
            return $preStart;
        }

        return 0.0;
    }

    /**
     * Constrói a estrutura timed_lyrics sincronizada palavra-a-palavra a partir da transcrição da música
     * (espelha buildTimedLyrics em GenerateVideoModal.jsx para renderização fiel no Remotion)
     */
    protected function buildTimedLyricsForTrack(MusicTrack $track, array $rawMeta): array
    {
        $transcription = $rawMeta['transcription']
            ?? $rawMeta['transcription_data']
            ?? null;

        if (is_string($transcription)) {
            $transcription = json_decode($transcription, true) ?: null;
        }

        $allSyncedWords = [];
        if (is_array($transcription)) {
            foreach ($transcription as $segment) {
                if (!is_array($segment)) {
                    continue;
                }
                if (!empty($segment['words']) && is_array($segment['words'])) {
                    foreach ($segment['words'] as $w) {
                        $text = trim((string) ($w['text'] ?? $w['word'] ?? ''));
                        if ($text !== '') {
                            $allSyncedWords[] = [
                                'text'       => $text,
                                'start'      => (float) ($w['start'] ?? 0),
                                'end'        => (float) ($w['end'] ?? 0),
                                'confidence' => isset($w['confidence']) ? (float) $w['confidence'] : 1.0,
                            ];
                        }
                    }
                } elseif (!empty($segment['text']) && trim((string) $segment['text']) !== '') {
                    $segWords = preg_split('/\s+/', trim((string) $segment['text'])) ?: [];
                    $segWords = array_values(array_filter($segWords));
                    $segStart = (float) ($segment['startTime'] ?? $segment['start'] ?? 0);
                    $segEnd   = (float) ($segment['endTime'] ?? $segment['end'] ?? ($segStart + 2));
                    $step     = max(0.1, $segEnd - $segStart) / max(1, count($segWords));
                    foreach ($segWords as $idx => $wordText) {
                        $allSyncedWords[] = [
                            'text'       => $wordText,
                            'start'      => round($segStart + $idx * $step, 2),
                            'end'        => round($segStart + ($idx + 1) * $step, 2),
                            'confidence' => 1.0,
                        ];
                    }
                }
            }
        }

        $lyricsText = is_string($track->lyrics) && trim($track->lyrics) !== ''
            ? trim($track->lyrics)
            : '';

        if ($lyricsText === '' && is_array($transcription) && count($transcription) > 0) {
            $parts = [];
            foreach ($transcription as $s) {
                if (is_array($s) && !empty($s['text']) && trim((string) $s['text']) !== '') {
                    $parts[] = trim((string) $s['text']);
                }
            }
            $lyricsText = implode("\n", $parts);
        }

        if ($lyricsText === '') {
            return [];
        }

        $dur = (is_numeric($track->duration) && (float) $track->duration > 0) ? (float) $track->duration : 180.0;
        $rawLines = preg_split('/\r?\n/', $lyricsText) ?: [];
        $wordCursor = 0;
        $totalSynced = count($allSyncedWords);
        $result = [];

        foreach ($rawLines as $lineIdx => $rawLine) {
            $trimmed = trim((string) $rawLine);
            if ($trimmed === '') {
                $result[] = [
                    'id'        => "line-{$lineIdx}",
                    'isEmpty'   => true,
                    'text'      => '',
                    'words'     => [],
                    'startTime' => 0,
                    'endTime'   => 0,
                ];
                continue;
            }

            $tokens = array_values(array_filter(preg_split('/\s+/', $trimmed) ?: []));
            $lineWords = [];
            foreach ($tokens as $token) {
                $synced = null;
                if ($totalSynced > 0 && $wordCursor < $totalSynced) {
                    $synced = $allSyncedWords[$wordCursor];
                    $wordCursor++;
                }
                $lineWords[] = [
                    'text'       => $token,
                    'start'      => $synced ? (float) $synced['start'] : 0.0,
                    'end'        => $synced ? (float) $synced['end'] : 0.0,
                    'confidence' => $synced ? (float) ($synced['confidence'] ?? 1.0) : 1.0,
                ];
            }

            $lineStart = count($lineWords) > 0 ? $lineWords[0]['start'] : 0.0;
            $lineEnd   = count($lineWords) > 0 ? $lineWords[count($lineWords) - 1]['end'] : 0.0;

            $result[] = [
                'id'        => "line-{$lineIdx}",
                'isEmpty'   => false,
                'text'      => $trimmed,
                'words'     => $lineWords,
                'startTime' => $lineStart,
                'endTime'   => $lineEnd,
            ];
        }

        if ($totalSynced === 0 && count($result) > 0) {
            $nonEmptyCount = count(array_filter($result, fn($l) => !$l['isEmpty']));
            if ($nonEmptyCount > 0) {
                $lineDur = $dur / $nonEmptyCount;
                $currentSec = 0.0;
                foreach ($result as &$l) {
                    if ($l['isEmpty']) {
                        $l['startTime'] = $currentSec;
                        $l['endTime']   = $currentSec;
                        continue;
                    }
                    $lStart = $currentSec;
                    $lEnd   = $currentSec + $lineDur;
                    $currentSec = $lEnd;
                    $l['startTime'] = $lStart;
                    $l['endTime']   = $lEnd;
                    $wCount = count($l['words']);
                    if ($wCount > 0) {
                        $wDur = $lineDur / $wCount;
                        foreach ($l['words'] as $wIdx => &$w) {
                            $w['start'] = $lStart + $wIdx * $wDur;
                            $w['end']   = $lStart + ($wIdx + 1) * $wDur;
                        }
                        unset($w);
                    }
                }
                unset($l);
            }
        } elseif ($totalSynced > 0) {
            $lastKnownEnd = 0.0;
            foreach ($result as &$l) {
                if ($l['isEmpty']) {
                    continue;
                }
                foreach ($l['words'] as &$w) {
                    if ($w['start'] == 0 && $w['end'] == 0 && $lastKnownEnd > 0) {
                        $w['start'] = $lastKnownEnd;
                        $w['end']   = $lastKnownEnd + 0.35;
                        $lastKnownEnd = $w['end'];
                    } elseif ($w['end'] > 0) {
                        $lastKnownEnd = max($lastKnownEnd, $w['end']);
                    }
                }
                unset($w);
                if (count($l['words']) > 0) {
                    $l['startTime'] = $l['words'][0]['start'];
                    $l['endTime']   = $l['words'][count($l['words']) - 1]['end'];
                }
            }
            unset($l);
        }

        return $result;
    }

    /**
     * Extrai trecho de letra correspondente à janela [startTime, startTime + duration]
     */
    protected function extractLyricsExcerptForTrack(MusicTrack $track, array $rawMeta, float $startTime, int $duration = 15): string
    {
        $transcription = $rawMeta['transcription'] ?? $rawMeta['transcription_data'] ?? null;
        if (is_string($transcription)) {
            $transcription = json_decode($transcription, true) ?: null;
        }

        if (is_array($transcription) && count($transcription) > 0) {
            $endTime = $startTime + $duration;
            $matched = [];
            foreach ($transcription as $p) {
                if (!is_array($p)) {
                    continue;
                }
                $s = (float) ($p['startTime'] ?? $p['start'] ?? 0);
                $e = (float) ($p['endTime'] ?? $p['end'] ?? ($s + 3));
                if (($s >= $startTime - 1.0 && $s < $endTime) || ($e > $startTime && $e <= $endTime + 1.0)) {
                    $txt = trim((string) ($p['text'] ?? ''));
                    if ($txt !== '') {
                        $matched[] = $txt;
                    }
                }
            }
            if (count($matched) > 0) {
                return implode("\n", $matched);
            }
        }

        $raw = (string) ($track->lyrics ?: ($rawMeta['lyrics'] ?? ($rawMeta['pre_guia_transcript'] ?? '')));
        return trim(strip_tags($raw));
    }

    /**
     * Auxiliar para criar jobs de renderização de vídeo para Promoter em múltiplos formatos,
     * herdando 100% da estética, capa, tema, posicionamentos e refrão do vídeo do compositor
     * (removendo apenas imagens/URLs dos compositores e mantendo somente a barra de progresso, sem wave).
     */
    protected function createPromoterJobsForTrack(
        MusicTrack $track,
        array $targetFormats = ['1:1', '4:5', '9:16', '16:9'],
        ?int $userId = null,
        array $overrideFormatSettings = []
    ): array {
        $track->loadMissing('category');
        $userId = $userId ?: (Auth::id() ?: $track->uploaded_by);
        $duration = 15;

        $rawMeta = $track->metadata;
        if (is_string($rawMeta)) {
            $rawMeta = json_decode($rawMeta, true) ?: [];
        }
        if (!is_array($rawMeta)) {
            $rawMeta = [];
        }

        $videoSettings = (isset($rawMeta['topmidia_video_settings']) && is_array($rawMeta['topmidia_video_settings']))
            ? $rawMeta['topmidia_video_settings']
            : [];
        $savedVideoStates = (isset($videoSettings['video_format_states']) && is_array($videoSettings['video_format_states']))
            ? $videoSettings['video_format_states']
            : [];

        $imageSettings = (isset($rawMeta['topmidia']) && is_array($rawMeta['topmidia']))
            ? $rawMeta['topmidia']
            : [];
        $imageStates = (isset($imageSettings['format_states']) && is_array($imageSettings['format_states']))
            ? $imageSettings['format_states']
            : [];

        $hasNonZeroFilters = function ($filters): bool {
            if (!is_array($filters)) {
                return false;
            }
            foreach ($filters as $val) {
                if (is_numeric($val) && (float) $val != 0.0) {
                    return true;
                }
            }
            return false;
        };

        $referenceFilters = null;
        $referenceTheme = null;
        foreach (['1:1', '16:9', '9:16', '4:5'] as $refFmt) {
            if ($referenceFilters === null) {
                if (!empty($savedVideoStates[$refFmt]['filters']) && $hasNonZeroFilters($savedVideoStates[$refFmt]['filters'])) {
                    $referenceFilters = $savedVideoStates[$refFmt]['filters'];
                } elseif (!empty($imageStates[$refFmt]['filters']) && $hasNonZeroFilters($imageStates[$refFmt]['filters'])) {
                    $referenceFilters = $imageStates[$refFmt]['filters'];
                }
            }
            if ($referenceTheme === null) {
                if (!empty($savedVideoStates[$refFmt]['theme'])) {
                    $referenceTheme = $savedVideoStates[$refFmt]['theme'];
                } elseif (!empty($imageStates[$refFmt]['theme'])) {
                    $referenceTheme = $imageStates[$refFmt]['theme'];
                }
            }
        }

        $chorusStart = $this->extractChorusStartForTrack($track);
        $genreName = $track->category?->name ?? 'Música Brasileira';
        $defaultSubtitle = $videoSettings['custom_subtitle']
            ?? $imageSettings['custom_subtitle']
            ?? ('UMA CANÇÃO • ' . mb_strtoupper($genreName, 'UTF-8'));
        $defaultCustomTitle = $videoSettings['custom_title']
            ?? $imageSettings['custom_title']
            ?? '';

        $audioUrl = $track->file_url ?: ($track->audio_file_url ?: $track->pre_guia_file_url);
        $coverUrl = $track->cover_image_url ?: '/images/logo-1000.png';
        $logoUrl  = '/images/logo-branca-1000.png';

        $savedUpdatedAtTs = !empty($videoSettings['updated_at']) ? strtotime((string) $videoSettings['updated_at']) : 0;

        // Carrega um job de compositor recente (qualquer formato) como fallback de propriedades compartilhadas (tema auto-extraído, timed_lyrics)
        $anyComposerJob = \App\Models\TopmidiaVideoJob::where('track_id', $track->id)
            ->where('composer_id', '!=', 'promoter')
            ->orderByRaw("CASE WHEN status = 'completed' THEN 0 ELSE 1 END")
            ->orderByDesc('id')
            ->first();
        $anyComposerSettings = ($anyComposerJob && is_array($anyComposerJob->settings)) ? $anyComposerJob->settings : [];

        $builtTimedLyrics = null;
        $createdJobs = [];
        $targetFormats = array_values(array_unique(array_filter(array_map('strval', $targetFormats))));

        foreach ($targetFormats as $fmt) {
            $vidFmt = (isset($savedVideoStates[$fmt]) && is_array($savedVideoStates[$fmt])) ? $savedVideoStates[$fmt] : [];
            $imgFmt = (isset($imageStates[$fmt]) && is_array($imageStates[$fmt])) ? $imageStates[$fmt] : [];

            // Busca o job de compositor mais recente para esta mesma música e formato (mesmo visual exato!)
            $composerJobForFmt = \App\Models\TopmidiaVideoJob::where('track_id', $track->id)
                ->where('composer_id', '!=', 'promoter')
                ->where('format', $fmt)
                ->orderByRaw("CASE WHEN status = 'completed' THEN 0 ELSE 1 END")
                ->orderByDesc('id')
                ->first();
            $composerJobSettings = ($composerJobForFmt && is_array($composerJobForFmt->settings)) ? $composerJobForFmt->settings : [];
            $composerJobCreatedTs = $composerJobForFmt?->created_at ? $composerJobForFmt->created_at->getTimestamp() : 0;

            // Mapeia o estado salvo em metadata (camelCase) para o formato do worker Remotion (snake_case)
            $activeFilters = (!empty($vidFmt['filters']) && $hasNonZeroFilters($vidFmt['filters']))
                ? $vidFmt['filters']
                : ((!empty($imgFmt['filters']) && $hasNonZeroFilters($imgFmt['filters']))
                    ? $imgFmt['filters']
                    : ($referenceFilters ?: [
                        'exposure'    => 0,
                        'contrast'    => 0,
                        'saturation'  => 0,
                        'temperature' => 0,
                        'tint'        => 0,
                        'highlights'  => 0,
                        'shadows'     => 0,
                    ]));

            $activeTheme = $vidFmt['theme']
                ?? $imgFmt['theme']
                ?? $referenceTheme
                ?? ($composerJobSettings['theme'] ?? ($anyComposerSettings['theme'] ?? null));

            $savedStartTime = isset($vidFmt['audioStartTime']) && is_numeric($vidFmt['audioStartTime'])
                ? (float) $vidFmt['audioStartTime']
                : (isset($composerJobSettings['audio_start_time']) && is_numeric($composerJobSettings['audio_start_time'])
                    ? (float) $composerJobSettings['audio_start_time']
                    : (isset($anyComposerSettings['audio_start_time']) && is_numeric($anyComposerSettings['audio_start_time'])
                        ? (float) $anyComposerSettings['audio_start_time']
                        : 0.0));

            // Regra 2: O vídeo inicia exatamente na cabeça do refrão (15s pra frente)
            $audioStartTime = $chorusStart > 0 ? $chorusStart : $savedStartTime;

            $customPositions = array_key_exists('customPositions', $vidFmt)
                ? ($vidFmt['customPositions'] ?: [])
                : (array_key_exists('customPositions', $imgFmt) ? ($imgFmt['customPositions'] ?: []) : []);

            $bgZoom = isset($vidFmt['bgZoom']) ? (float) $vidFmt['bgZoom'] : (isset($imgFmt['bgZoom']) ? (float) $imgFmt['bgZoom'] : 1.0);
            $bgPanX = isset($vidFmt['bgPanX']) ? (float) $vidFmt['bgPanX'] : (isset($imgFmt['bgPanX']) ? (float) $imgFmt['bgPanX'] : 0.0);
            $bgPanY = isset($vidFmt['bgPanY']) ? (float) $vidFmt['bgPanY'] : (isset($imgFmt['bgPanY']) ? (float) $imgFmt['bgPanY'] : 0.0);

            $savedStateMapped = [
                'format'                   => $fmt,
                'title'                    => $track->title ?: '',
                'custom_title'             => $defaultCustomTitle,
                'custom_subtitle'          => $defaultSubtitle,
                'genre'                    => $genreName,
                'audio_url'                => $audioUrl ?: '',
                'cover_url'                => $coverUrl,
                'logo_url'                 => $logoUrl,
                'audio_start_time'         => $audioStartTime,
                'duration'                 => $duration,
                'audio_fade'               => array_key_exists('audioFade', $vidFmt) ? (bool) $vidFmt['audioFade'] : true,
                'theme'                    => $activeTheme,
                'filters'                  => $activeFilters,
                'bg_speed'                 => isset($vidFmt['bgSpeed']) ? (float) $vidFmt['bgSpeed'] : 1.0,
                'bg_zoom'                  => $bgZoom,
                'bg_pan_x'                 => $bgPanX,
                'bg_pan_y'                 => $bgPanY,
                'bgZoom'                   => $bgZoom,
                'bgPanX'                   => $bgPanX,
                'bgPanY'                   => $bgPanY,
                'title_position'           => $vidFmt['titlePosition'] ?? ($imgFmt['titlePosition'] ?? 'top-left'),
                'title_scale'              => isset($vidFmt['titleScale']) ? (float) $vidFmt['titleScale'] : (isset($imgFmt['titleScale']) ? (float) $imgFmt['titleScale'] : 1.0),
                'composers_scale'          => isset($vidFmt['composersScale']) ? (float) $vidFmt['composersScale'] : (isset($imgFmt['composersScale']) ? (float) $imgFmt['composersScale'] : 1.0),
                'secondary_scale_ratio'    => isset($vidFmt['secondaryScaleRatio']) ? (float) $vidFmt['secondaryScaleRatio'] : (isset($imgFmt['secondaryScaleRatio']) ? (float) $imgFmt['secondaryScaleRatio'] : 0.60),
                'secondaryScaleRatio'      => isset($vidFmt['secondaryScaleRatio']) ? (float) $vidFmt['secondaryScaleRatio'] : (isset($imgFmt['secondaryScaleRatio']) ? (float) $imgFmt['secondaryScaleRatio'] : 0.60),
                'logo_align'               => $vidFmt['logoAlign'] ?? ($imgFmt['logoAlign'] ?? 'right'),
                'show_progress_bar'        => array_key_exists('showProgressBar', $vidFmt) ? (bool) $vidFmt['showProgressBar'] : true,
                'progress_bar_orientation' => $vidFmt['progressBarOrientation'] ?? 'horizontal',
                'progress_direction'       => $vidFmt['progressDirection'] ?? 'crescente',
                'show_equalizer'           => false,
                'show_lyrics'              => true,
                'lyrics_mode'              => $vidFmt['lyricsMode'] ?? 'por_palavra',
                'lyrics_font_size'         => isset($vidFmt['lyricsFontSize']) ? (int) $vidFmt['lyricsFontSize'] : 28,
                'custom_positions'         => $customPositions,
                'position_template_id'     => $vidFmt['position_template_id'] ?? ($vidFmt['positionTemplateId'] ?? ($imgFmt['position_template_id'] ?? ($imgFmt['positionTemplateId'] ?? 'classico'))),
            ];

            // Decide precedência:
            // 1. Se o frontend enviou override explícito para este formato (ex: admin clicou direto no estúdio), usa-o como base;
            // 2. Senão, se existe um job do compositor mais recente (ou não houve edição posterior em metadata), clona exatamente as configurações do job do compositor;
            // 3. Senão (ou se metadata foi editada depois), usa o estado salvo em metadata preservando tema/letras sincronizadas.
            $overrideFmt = (isset($overrideFormatSettings[$fmt]) && is_array($overrideFormatSettings[$fmt]))
                ? $overrideFormatSettings[$fmt]
                : [];

            if (!empty($overrideFmt)) {
                $baseSettings = array_merge($savedStateMapped, $composerJobSettings, $overrideFmt);
            } elseif (!empty($composerJobSettings) && ($savedUpdatedAtTs <= $composerJobCreatedTs || empty($vidFmt))) {
                // Clona 100% do vídeo renderizado para os compositores, preenchendo eventuais campos vazios
                $baseSettings = array_merge($savedStateMapped, $composerJobSettings);
                if (empty($baseSettings['theme']) && !empty($activeTheme)) {
                    $baseSettings['theme'] = $activeTheme;
                }
                if (empty($baseSettings['custom_positions']) && !empty($customPositions)) {
                    $baseSettings['custom_positions'] = $customPositions;
                }
            } else {
                // Metadata é mais recente que o job do compositor (ou ainda não há job do compositor)
                $baseSettings = array_merge($composerJobSettings, $savedStateMapped);
                if (empty($baseSettings['theme']) && !empty($composerJobSettings['theme'])) {
                    $baseSettings['theme'] = $composerJobSettings['theme'];
                }
            }

            // Garante letras sincronizadas (timed_lyrics e lyrics)
            if (empty($baseSettings['timed_lyrics'])) {
                if (!empty($anyComposerSettings['timed_lyrics'])) {
                    $baseSettings['timed_lyrics'] = $anyComposerSettings['timed_lyrics'];
                } else {
                    if ($builtTimedLyrics === null) {
                        $builtTimedLyrics = $this->buildTimedLyricsForTrack($track, $rawMeta);
                    }
                    $baseSettings['timed_lyrics'] = $builtTimedLyrics;
                }
            }

            if (empty($baseSettings['lyrics'])) {
                $baseSettings['lyrics'] = $this->extractLyricsExcerptForTrack($track, $rawMeta, $audioStartTime, $duration);
            }

            // Invariantes finais do vídeo Promoter: idêntico ao compositor, porém sem fotos/URLs de compositores,
            // sempre na cabeça do refrão (15s), apenas barra de progresso (sem wave/equalizer) e com legenda sincronizada.
            $promoterSettings = array_merge($baseSettings, [
                'format'              => $fmt,
                'duration'            => $duration,
                'title'               => !empty($baseSettings['title']) ? $baseSettings['title'] : ($track->title ?: ''),
                'custom_subtitle'     => !empty($baseSettings['custom_subtitle']) ? $baseSettings['custom_subtitle'] : $defaultSubtitle,
                'genre'               => !empty($baseSettings['genre']) ? $baseSettings['genre'] : $genreName,
                'audio_url'           => !empty($baseSettings['audio_url']) ? $baseSettings['audio_url'] : ($audioUrl ?: ''),
                'cover_url'           => !empty($baseSettings['cover_url']) ? $baseSettings['cover_url'] : $coverUrl,
                'logo_url'            => !empty($baseSettings['logo_url']) ? $baseSettings['logo_url'] : $logoUrl,
                'audio_start_time'    => $chorusStart > 0 ? $chorusStart : (float) ($baseSettings['audio_start_time'] ?? 0.0),
                'is_promoter'         => true,
                'show_lyrics'         => true,
                'show_progress_bar'   => true,
                'show_equalizer'      => false,
                'hide_composer_photo' => true,
                'hide_composer_url'   => true,
                'active_highlight_id' => 'promoter',
                'composers'           => [],
            ]);

            $job = $this->upsertActiveVideoJob(
                $track->id,
                $userId,
                'promoter',
                $fmt,
                $duration,
                $promoterSettings,
                false
            );

            $createdJobs[] = [
                'id'            => $job->id,
                'uuid'          => $job->uuid,
                'composer_id'   => 'promoter',
                'composer_name' => 'Promoter (Sem Fotos/URLs)',
                'format'        => $fmt,
                'duration'      => $duration,
                'status'        => $job->status,
            ];
        }

        return $createdJobs;
    }

    /**
     * Enfileira os vídeos para promoter para uma faixa específica (todas as 4 resoluções)
     */
    public function queuePromoterVideo(Request $request, MusicTrack $track)
    {
        try {
            if ($track->isDraft()) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Músicas em rascunho não podem ser manipuladas no TopMídia.',
                ], 422);
            }

            $user = Auth::user();
            $activeRole = session('active_role') 
                ?? $request->cookie('active_role') 
                ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

            $isAdmin = in_array($activeRole, ['admin', 'super-admin'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

            $isOwner = ((int)$track->uploaded_by === (int)$user->id)
                || $track->composersPivot()->where('users.id', $user->id)->exists();

            $isPromoter = in_array($activeRole, ['promoter', 'empresario', 'manager'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager')));

            if (!$isAdmin && !$isOwner && !$isPromoter) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Você não tem permissão para gerar vídeos desta obra.',
                ], 403);
            }

            $targetFormats = ['1:1', '4:5', '9:16', '16:9'];
            $overrideFormatSettings = $request->input('format_settings', []);
            if (!is_array($overrideFormatSettings)) {
                $overrideFormatSettings = [];
            }
            $this->recoverStaleVideoJobs();
            $createdJobs = $this->createPromoterJobsForTrack($track, $targetFormats, $user->id, $overrideFormatSettings);

            return response()->json([
                'success'            => true,
                'message'            => count($createdJobs) . ' vídeos para promoter (1:1, 4:5, 9:16, 16:9) foram adicionados à fila de renderização!',
                'jobs'               => $createdJobs,
                'jobs_count'         => count($createdJobs),
                'active_queue_count' => $this->getActiveQueueCount(),
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[TopMidia] Erro ao enfileirar vídeo para promoter: ' . $e->getMessage(), [
                'track_id' => $track->id,
                'trace'    => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'error'   => 'Erro ao adicionar vídeos à fila: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Enfileira os vídeos para promoter para TODAS as músicas com áudio disponível
     */
    public function queueAllPromoters(Request $request)
    {
        try {
            $user = Auth::user();
            $activeRole = session('active_role') 
                ?? $request->cookie('active_role') 
                ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

            $isAdmin = in_array($activeRole, ['admin', 'super-admin'])
                || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

            if (!$isAdmin) {
                return response()->json([
                    'success' => false,
                    'error'   => 'Apenas administradores podem enfileirar vídeos para promoter em massa.',
                ], 403);
            }

            // Busca todas as faixas que possuem áudio no sistema e não são rascunhos
            $tracks = MusicTrack::notDraft()->with('category')->where(function ($q) {
                $q->whereNotNull('file_path')
                  ->orWhereNotNull('audio_file')
                  ->orWhereNotNull('pre_guia_file');
            })->get();

            $this->recoverStaleVideoJobs();
            $targetFormats = ['1:1', '4:5', '9:16', '16:9'];
            $totalJobsCreated = 0;
            $tracksEnqueued = 0;

            foreach ($tracks as $track) {
                $jobs = $this->createPromoterJobsForTrack($track, $targetFormats, $user->id);
                $totalJobsCreated += count($jobs);
                $tracksEnqueued++;
            }

            return response()->json([
                'success'            => true,
                'message'            => "{$totalJobsCreated} vídeos para promoter foram enfileirados com sucesso para {$tracksEnqueued} músicas!",
                'tracks_count'       => $tracksEnqueued,
                'jobs_count'         => $totalJobsCreated,
                'active_queue_count' => $this->getActiveQueueCount(),
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[TopMidia] Erro ao enfileirar todos os vídeos para promoter: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'error'   => 'Erro ao enfileirar vídeos para promoters: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Retorna os jobs de renderização recentes desta obra
     */
    public function getJobsStatus(Request $request, MusicTrack $track)
    {
        $jobs = \App\Models\TopmidiaVideoJob::where('track_id', $track->id)
            ->orderBy('created_at', 'desc')
            ->limit(20)
            ->get()
            ->map(function ($job) {
                return [
                    'id'            => $job->id,
                    'uuid'          => $job->uuid,
                    'composer_id'   => $job->composer_id,
                    'format'        => $job->format,
                    'duration'      => $job->duration,
                    'status'        => $job->status,
                    'output_url'    => $job->output_url,
                    'error_message' => $job->error_message,
                    'started_at'    => $job->started_at?->toIso8601String(),
                    'completed_at'  => $job->completed_at?->toIso8601String(),
                    'created_at'    => $job->created_at?->toIso8601String(),
                ];
            });

        return response()->json([
            'success' => true,
            'jobs'    => $jobs,
        ]);
    }

    /**
     * Retorna o status geral de monitoramento da fila de renderização (Worker Local Remotion)
     */
    public function getQueueMonitoring(Request $request)
    {
        $this->recoverStaleVideoJobs();

        $status = $request->query('status'); // 'pending', 'processing', 'completed', 'failed', or null
        $search = trim((string) $request->query('search', ''));
        $trackSearch = trim((string) $request->query('track_search', ''));
        $composerId = trim((string) $request->query('composer_id', ''));
        $composerSearch = trim((string) $request->query('composer_search', ''));

        $escapeLike = static fn (string $value): string => str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value);

        $baseQuery = \App\Models\TopmidiaVideoJob::query();

        // Filtro por nome da música (parâmetro dedicado track_search ou legado search)
        $effectiveTrackSearch = $trackSearch !== '' ? $trackSearch : $search;
        if ($effectiveTrackSearch !== '') {
            $escapedTrack = $escapeLike($effectiveTrackSearch);
            $numericCandidate = ltrim($effectiveTrackSearch, '#');

            $baseQuery->where(function ($q) use ($escapedTrack, $numericCandidate, $trackSearch) {
                $q->whereHas('track', function ($tq) use ($escapedTrack) {
                    $tq->where('title', 'like', "%{$escapedTrack}%");
                })
                ->orWhere('format', 'like', "%{$escapedTrack}%");

                if ($numericCandidate !== '' && ctype_digit($numericCandidate)) {
                    $q->orWhere('id', (int) $numericCandidate);
                }

                // Compatibilidade com parâmetro legado 'search' quando track_search não foi enviado explicitamente
                if ($trackSearch === '') {
                    $q->orWhere(function ($textQ) use ($escapedTrack) {
                        $textQ->whereRaw("composer_id NOT REGEXP '^[0-9]+$'")
                              ->where('composer_id', 'like', "%{$escapedTrack}%");
                    });
                }
            });
        }

        // Filtro por compositor (seleção exata via autocomplete ou busca parcial por nome/e-mail a partir de 3 caracteres)
        if ($composerId !== '') {
            $baseQuery->where(function ($cq) use ($composerId) {
                $cq->where('composer_id', $composerId);

                if (ctype_digit($composerId)) {
                    $uid = (int) $composerId;
                    $cq->orWhere(function ($pq) use ($uid) {
                        $pq->where('composer_id', 'principal')
                           ->where('user_id', $uid);
                    });

                    $selectedUser = \Illuminate\Support\Facades\DB::table('users')
                        ->where('id', $uid)
                        ->first(['name', 'nome_artistico']);

                    if ($selectedUser) {
                        $possibleNames = array_values(array_filter(array_unique([
                            $selectedUser->name,
                            $selectedUser->nome_artistico,
                        ])));
                        if (!empty($possibleNames)) {
                            $cq->orWhereIn('composer_id', $possibleNames);
                        }
                    }
                }
            });
        } elseif ($composerSearch !== '' && mb_strlen($composerSearch) >= 3) {
            $escapedComp = $escapeLike($composerSearch);
            $normalizedComp = \App\Helpers\ArtistNameHelper::normalize($composerSearch);
            $escapedNormalizedComp = $normalizedComp !== '' ? $escapeLike($normalizedComp) : '';

            $matchingUserIds = \Illuminate\Support\Facades\DB::table('users')
                ->where(function ($uq) use ($escapedComp, $escapedNormalizedComp) {
                    $uq->where('name', 'like', "%{$escapedComp}%")
                       ->orWhere('nome_completo', 'like', "%{$escapedComp}%")
                       ->orWhere('nome_artistico', 'like', "%{$escapedComp}%")
                       ->orWhere('email', 'like', "%{$escapedComp}%");

                    if ($escapedNormalizedComp !== '') {
                        $uq->orWhere('name_normalizado', 'like', "%{$escapedNormalizedComp}%")
                           ->orWhere('nome_artistico_normalizado', 'like', "%{$escapedNormalizedComp}%");
                    }
                })
                ->pluck('id');

            $matchingUserIdStrings = $matchingUserIds->map(fn ($id) => (string) $id)->all();
            $matchingUserIdInts = $matchingUserIds->map(fn ($id) => (int) $id)->all();

            $baseQuery->where(function ($cq) use ($escapedComp, $matchingUserIdStrings, $matchingUserIdInts) {
                // Match textual direto para composer_id não-numérico (ex: 'promoter' ou coautor não cadastrado)
                $cq->where(function ($textQ) use ($escapedComp) {
                    $textQ->whereRaw("composer_id NOT REGEXP '^[0-9]+$'")
                          ->where('composer_id', 'like', "%{$escapedComp}%");
                });

                if (!empty($matchingUserIdStrings)) {
                    $cq->orWhereIn('composer_id', $matchingUserIdStrings);
                    $cq->orWhere(function ($pq) use ($matchingUserIdInts) {
                        $pq->where('composer_id', 'principal')
                           ->whereIn('user_id', $matchingUserIdInts);
                    });
                }
            });
        }

        // Contadores estatísticos refletindo os filtros de música e compositor aplicados
        $statusCounts = (clone $baseQuery)
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $stats = [
            'total'      => (int) $statusCounts->sum(),
            'pending'    => (int) ($statusCounts['pending'] ?? 0),
            'processing' => (int) ($statusCounts['processing'] ?? 0),
            'completed'  => (int) ($statusCounts['completed'] ?? 0),
            'failed'     => (int) ($statusCounts['failed'] ?? 0),
        ];

        // Contagem ativa global (mantém badge da página e botão "Cancelar Fila Ativa" sempre precisos)
        $hasExtraFilters = ($effectiveTrackSearch !== '') || ($composerId !== '') || ($composerSearch !== '' && mb_strlen($composerSearch) >= 3);
        $globalActiveQueueCount = $hasExtraFilters
            ? \App\Models\TopmidiaVideoJob::whereIn('status', ['pending', 'processing'])->count()
            : (($stats['pending'] ?? 0) + ($stats['processing'] ?? 0));

        $jobsQuery = (clone $baseQuery)->with([
            'track:id,title,cover_image,composers',
            'user:id,name,nome_artistico,email,profile_photo',
        ]);

        if ($status && in_array($status, ['pending', 'processing', 'completed', 'failed'], true)) {
            $jobsQuery->where('status', $status);
        }

        $rawJobs = $jobsQuery->orderBy('created_at', 'desc')
            ->orderByDesc('id')
            ->limit(100)
            ->get();

        // Job em renderização global (para manter o indicador do worker no header preciso mesmo com filtros)
        $globalProcessingJob = \App\Models\TopmidiaVideoJob::with([
            'track:id,title,cover_image,composers',
            'user:id,name,nome_artistico,email,profile_photo',
        ])
            ->where('status', 'processing')
            ->orderByDesc('started_at')
            ->first();

        $allNumericComposerIds = $rawJobs->pluck('composer_id')
            ->when($globalProcessingJob, fn ($col) => $col->push($globalProcessingJob->composer_id))
            ->filter(fn ($cid) => is_string($cid) && ctype_digit($cid))
            ->map(fn ($cid) => (int) $cid)
            ->unique()
            ->values();

        $composersById = $allNumericComposerIds->isNotEmpty()
            ? \Illuminate\Support\Facades\DB::table('users')
                ->whereIn('id', $allNumericComposerIds)
                ->get(['id', 'name', 'nome_artistico', 'email'])
                ->keyBy('id')
            : collect();

        $formatJob = static function ($job) use ($composersById) {
            $compName = 'Compositor';
            $compEmail = null;
            $composerUser = (is_string($job->composer_id) && ctype_digit($job->composer_id))
                ? $composersById->get((int) $job->composer_id)
                : null;

            if ($job->composer_id === 'promoter') {
                $compName = 'Promoter (Sem Fotos/URLs)';
            } else {
                if ($job->track) {
                    $composers = $job->track->composers;
                    if (is_string($composers)) {
                        $composers = json_decode($composers, true) ?: [];
                    }
                    if (is_array($composers)) {
                        foreach ($composers as $c) {
                            if (!empty($c['id']) && (string) $c['id'] === (string) $job->composer_id) {
                                $compName = $c['name'] ?? $c['nome_artistico'] ?? 'Compositor';
                                break;
                            }
                        }
                    }
                }

                if ($composerUser) {
                    if ($compName === 'Compositor') {
                        $compName = $composerUser->nome_artistico ?: $composerUser->name;
                    }
                    $compEmail = $composerUser->email;
                } elseif ($job->composer_id && $job->composer_id !== 'principal' && !ctype_digit((string) $job->composer_id)) {
                    if ($compName === 'Compositor') {
                        $compName = $job->composer_id;
                    }
                } elseif ($job->user) {
                    if ($compName === 'Compositor') {
                        $compName = $job->user->nome_artistico ?: $job->user->name;
                    }
                    $compEmail = $job->user->email;
                }
            }

            return [
                'id'             => $job->id,
                'uuid'           => $job->uuid,
                'track_id'       => $job->track_id,
                'track_title'    => $job->track?->title ?? "Música #{$job->track_id}",
                'cover_image'    => $job->track?->cover_image_url ?? null,
                'composer_id'    => $job->composer_id,
                'composer_name'  => $compName,
                'composer_email' => $compEmail,
                'format'         => $job->format,
                'duration'       => $job->duration,
                'status'         => $job->status,
                'output_url'     => $job->output_url,
                'error_message'  => $job->error_message,
                'attempts'       => $job->attempts,
                'started_at'     => $job->started_at?->toIso8601String(),
                'completed_at'   => $job->completed_at?->toIso8601String(),
                'created_at'     => $job->created_at?->toIso8601String(),
            ];
        };

        $jobs = $rawJobs->map($formatJob)->values();
        $activeProcessingJob = $globalProcessingJob ? $formatJob($globalProcessingJob) : null;

        $isAdmin = $this->isAdminRequest($request);

        $workerLastContact = $isAdmin
            ? \Illuminate\Support\Facades\Cache::get('topmidia_worker_last_contact')
            : null;

        $isDev = $isAdmin && (app()->environment('local') || config('app.debug', false));

        $serverUrl = rtrim(config('app.url', url('/')), '/');
        $requestOrigin = $request->getSchemeAndHttpHost();
        if (!empty($requestOrigin) && !str_contains($requestOrigin, 'compositor.top')) {
            $serverUrl = rtrim($requestOrigin, '/');
        }

        $serverClean = preg_replace('/[^a-zA-Z0-9]/', '_', strtolower($serverUrl));
        $lockFile = "/tmp/topmidia-worker_{$serverClean}.lock";

        $isWorkerRunning = false;
        $workerPid = null;
        if ($isAdmin && file_exists($lockFile)) {
            $existingPid = (int) trim(@file_get_contents($lockFile));
            if ($existingPid > 0) {
                if (function_exists('posix_kill')) {
                    $isWorkerRunning = @posix_kill($existingPid, 0);
                } else {
                    $isWorkerRunning = !empty(shell_exec("ps -p {$existingPid} -o pid="));
                }
                if ($isWorkerRunning) {
                    $workerPid = $existingPid;
                }
            }
        }

        return response()->json([
            'success'               => true,
            'stats'                 => $stats,
            'active_queue_count'    => $globalActiveQueueCount,
            'jobs'                  => $jobs,
            'active_processing_job' => $activeProcessingJob,
            'worker_last_contact'   => $workerLastContact,
            'is_dev'                => $isDev,
            'is_admin'              => $isAdmin,
            'is_worker_running'     => $isWorkerRunning,
            'worker_pid'            => $workerPid,
            'worker_server'         => $isAdmin ? $serverUrl : null,
        ]);
    }

    /**
     * Inicia, reinicia ou para o worker local Remotion (ambiente de desenvolvimento)
     */
    public function startWorker(Request $request)
    {
        if (!$this->isAdminRequest($request)) {
            return response()->json([
                'success' => false,
                'message' => 'Apenas administradores e super administradores podem gerenciar o worker.'
            ], 403);
        }

        if (!app()->environment('local') && !config('app.debug', false)) {
            return response()->json([
                'success' => false,
                'message' => 'Esta ação está disponível exclusivamente em ambiente de desenvolvimento.'
            ], 403);
        }

        $nodeBinary = '/usr/local/opt/node@22/bin/node';
        if (!file_exists($nodeBinary)) {
            $nodeBinary = trim(shell_exec('which node') ?: 'node');
        }

        $workerScript = base_path('remotion-worker/worker.mjs');
        if (!file_exists($workerScript)) {
            return response()->json([
                'success' => false,
                'message' => 'Script remotion-worker/worker.mjs não encontrado.'
            ], 404);
        }

        $serverUrl = rtrim(config('app.url', url('/')), '/');
        $requestOrigin = $request->getSchemeAndHttpHost();
        if (!empty($requestOrigin) && !str_contains($requestOrigin, 'compositor.top')) {
            $serverUrl = rtrim($requestOrigin, '/');
        }

        $serverClean = preg_replace('/[^a-zA-Z0-9]/', '_', strtolower($serverUrl));
        $lockFile = "/tmp/topmidia-worker_{$serverClean}.lock";
        $logFile = "/tmp/topmidia-worker-local.log";
        $action = $request->input('action', 'start'); // 'start', 'restart', 'stop'

        // Verificar processo existente
        $existingPid = file_exists($lockFile) ? (int) trim(@file_get_contents($lockFile)) : 0;
        $isRunning = false;
        if ($existingPid > 0) {
            $isRunning = function_exists('posix_kill')
                ? @posix_kill($existingPid, 0)
                : !empty(shell_exec("ps -p {$existingPid} -o pid="));
        }

        if ($action === 'stop') {
            if ($isRunning && $existingPid > 0) {
                if (function_exists('posix_kill')) {
                    @posix_kill($existingPid, 9);
                } else {
                    shell_exec("kill -9 {$existingPid}");
                }
            }
            @unlink($lockFile);
            \Illuminate\Support\Facades\Cache::forget('topmidia_worker_last_contact');

            return response()->json([
                'success' => true,
                'message' => 'Worker local finalizado com sucesso.',
                'action'  => 'stopped',
            ]);
        }

        if ($isRunning && $existingPid > 0) {
            if ($action === 'start') {
                return response()->json([
                    'success' => true,
                    'message' => "Worker já está em execução (PID {$existingPid}) conectado a {$serverUrl}.",
                    'pid'     => $existingPid,
                    'server'  => $serverUrl,
                ]);
            }

            // Se for restart, mata o anterior antes
            if (function_exists('posix_kill')) {
                @posix_kill($existingPid, 9);
            } else {
                shell_exec("kill -9 {$existingPid}");
            }
            @unlink($lockFile);
            usleep(200000);
        } else {
            @unlink($lockFile);
        }

        // Inicia o processo em background
        $cmd = sprintf(
            '%s %s --daemon --server %s >> %s 2>&1 &',
            escapeshellcmd($nodeBinary),
            escapeshellarg($workerScript),
            escapeshellarg($serverUrl),
            escapeshellarg($logFile)
        );

        shell_exec($cmd);

        // Aguarda 600ms para registrar o lock e o primeiro poll
        usleep(600000);

        $newPid = file_exists($lockFile) ? (int) trim(@file_get_contents($lockFile)) : null;
        $workerLastContact = \Illuminate\Support\Facades\Cache::get('topmidia_worker_last_contact');

        return response()->json([
            'success'             => true,
            'message'             => "Worker local ativado com sucesso! Conectado a {$serverUrl}.",
            'pid'                 => $newPid,
            'server'              => $serverUrl,
            'worker_last_contact' => $workerLastContact,
        ]);
    }

    /**
     * Permite tentar novamente um trabalho com falha ou reprocessar um vídeo
     */
    public function retryJob(Request $request, \App\Models\TopmidiaVideoJob $job)
    {
        $user = Auth::user();
        $isAdmin = $this->isAdminRequest($request);
        $isOwner = $user && (int) $job->user_id === (int) $user->id;

        if (!$isAdmin && !$isOwner) {
            return response()->json([
                'success' => false,
                'error'   => 'Você não tem permissão para reiniciar este processamento.',
            ], 403);
        }

        \Illuminate\Support\Facades\Cache::forget("topmidia_job_cancelled_{$job->id}");
        if ($job->uuid) {
            \Illuminate\Support\Facades\Cache::forget("topmidia_job_cancelled_uuid_{$job->uuid}");
        }

        $job->update([
            'status'        => 'pending',
            'error_message' => null,
            'attempts'      => 0,
            'started_at'    => null,
            'completed_at'  => null,
        ]);

        return response()->json([
            'success'            => true,
            'message'            => 'Trabalho reiniciado com sucesso na fila do Worker Local!',
            'job'                => $job,
            'active_queue_count' => $this->getActiveQueueCount(),
        ]);
    }

    /**
     * Auto-recupera jobs travados em 'processing' por mais de 10/15 minutos.
     */
    protected function recoverStaleVideoJobs(): void
    {
        \App\Models\TopmidiaVideoJob::where('status', 'processing')
            ->where('started_at', '<', now()->subMinutes(10))
            ->where('attempts', '<', 3)
            ->update([
                'status'        => 'pending',
                'error_message' => 'Job recuperado após timeout de processamento.',
            ]);

        \App\Models\TopmidiaVideoJob::where('status', 'processing')
            ->where('started_at', '<', now()->subMinutes(15))
            ->where('attempts', '>=', 3)
            ->update([
                'status'        => 'failed',
                'error_message' => 'Falha definitiva após exceder o limite de tempo de processamento.',
            ]);
    }

    /**
     * Contagem autoritativa de vídeos atualmente ativos na fila (pending + processing).
     */
    protected function getActiveQueueCount(): int
    {
        return \App\Models\TopmidiaVideoJob::whereIn('status', ['pending', 'processing'])->count();
    }

    /**
     * Cria ou atualiza um job ativo na fila evitando duplicidades para a mesma combinação
     * (track_id + composer_id + format [+ duration]).
     */
    protected function upsertActiveVideoJob(
        int $trackId,
        ?int $userId,
        string $composerId,
        string $format,
        int $duration,
        array $settings,
        bool $matchDuration = true
    ): \App\Models\TopmidiaVideoJob {
        $activeQuery = \App\Models\TopmidiaVideoJob::where('track_id', $trackId)
            ->where('composer_id', $composerId)
            ->where('format', $format)
            ->whereIn('status', ['pending', 'processing']);

        if ($matchDuration) {
            $activeQuery->where('duration', $duration);
        }

        $activeJobs = $activeQuery
            ->orderByRaw("CASE WHEN status = 'processing' THEN 0 ELSE 1 END")
            ->orderByDesc('id')
            ->get();

        if ($activeJobs->isNotEmpty()) {
            /** @var \App\Models\TopmidiaVideoJob $keptJob */
            $keptJob = $activeJobs->first();

            // Remove eventuais duplicatas pendentes remanescentes da mesma combinação
            foreach ($activeJobs->slice(1) as $dupJob) {
                if ($dupJob->status === 'pending') {
                    $dupJob->delete();
                }
            }

            if ($keptJob->status === 'processing') {
                $keptJob->update([
                    'duration' => $duration,
                    'settings' => $settings,
                ]);
            } else {
                $keptJob->update([
                    'user_id'       => $userId ?: $keptJob->user_id,
                    'duration'      => $duration,
                    'settings'      => $settings,
                    'status'        => 'pending',
                    'error_message' => null,
                    'attempts'      => 0,
                    'started_at'    => null,
                ]);
            }

            return $keptJob->fresh() ?: $keptJob;
        }

        return \App\Models\TopmidiaVideoJob::create([
            'track_id'    => $trackId,
            'user_id'     => $userId,
            'composer_id' => $composerId,
            'format'      => $format,
            'duration'    => $duration,
            'status'      => 'pending',
            'settings'    => $settings,
        ]);
    }

    /**
     * Verifica se o usuário autenticado possui perfil administrativo
     */
    protected function isAdminRequest(Request $request): bool
    {
        $user = Auth::user();
        if (!$user) {
            return false;
        }
        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        return in_array($activeRole, ['admin', 'super-admin'])
            || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));
    }

    /**
     * Registra sinal de cancelamento em Cache para que o Worker Local Remotion aborte imediatamente
     * a renderização em andamento e remova arquivos temporários locais.
     */
    protected function signalJobCancellationToWorker(\App\Models\TopmidiaVideoJob $job): void
    {
        \Illuminate\Support\Facades\Cache::put("topmidia_job_cancelled_{$job->id}", true, now()->addHours(2));
        if (!empty($job->uuid)) {
            \Illuminate\Support\Facades\Cache::put("topmidia_job_cancelled_uuid_{$job->uuid}", true, now()->addHours(2));
        }

        $lastContact = \Illuminate\Support\Facades\Cache::get('topmidia_worker_last_contact');
        if (is_array($lastContact) && (string) ($lastContact['job_id'] ?? '') === (string) $job->id) {
            $lastContact['action'] = 'poll';
            $lastContact['job_id'] = null;
            $lastContact['progress'] = null;
            $lastContact['timestamp'] = now()->toIso8601String();
            \Illuminate\Support\Facades\Cache::put('topmidia_worker_last_contact', $lastContact, now()->addDays(7));
        }
    }

    /**
     * Remove o arquivo MP4 gerado no storage público e limpa a referência em metadata.topmidia_videos da música.
     * Quando $forAllPartners é true e não é promoter, remove o formato para TODOS os parceiros compositores da música.
     * Por padrão ($forAllPartners = false), remove APENAS o vídeo do compositor especificado em $composerId.
     */
    protected function removeGeneratedVideoAsset(?MusicTrack $track, string $composerId, string $format, int $duration, ?string $outputPath = null, bool $forAllPartners = false): array
    {
        $pathsToDelete = [];

        if (!empty($outputPath)) {
            $pathsToDelete[] = ltrim(preg_replace('#^storage/#', '', $outputPath), '/');
        }

        if ($track) {
            $formatSlug = str_replace(':', '-', $format);

            $rawMeta = $track->metadata;
            if (is_string($rawMeta)) {
                $rawMeta = json_decode($rawMeta, true) ?: [];
            } elseif (!is_array($rawMeta)) {
                $rawMeta = [];
            }

            $metaChanged = false;

            if (isset($rawMeta['topmidia_videos']) && is_array($rawMeta['topmidia_videos'])) {
                if ($composerId === 'promoter') {
                    $targetKeys = ['promoter'];
                } elseif ($forAllPartners || $composerId === 'all') {
                    $targetKeys = array_keys($rawMeta['topmidia_videos']);
                    $targetKeys = array_values(array_filter($targetKeys, fn ($k) => (string) $k !== 'promoter'));
                } else {
                    $targetKeys = [$composerId];
                    if (ctype_digit($composerId)) {
                        $targetKeys[] = (int) $composerId;
                        $targetKeys[] = (string) $composerId;
                    }
                }

                foreach (array_unique($targetKeys) as $compKey) {
                    $pathsToDelete[] = "topmidia_videos/{$track->id}/comp_{$compKey}_{$formatSlug}_{$duration}s.mp4";

                    if (!isset($rawMeta['topmidia_videos'][$compKey]) || !is_array($rawMeta['topmidia_videos'][$compKey])) {
                        continue;
                    }

                    if (isset($rawMeta['topmidia_videos'][$compKey][$format]) && is_array($rawMeta['topmidia_videos'][$compKey][$format])) {
                        if ($duration > 0) {
                            $durCandidates = [$duration, (string) $duration];
                            foreach ($durCandidates as $dk) {
                                if (array_key_exists($dk, $rawMeta['topmidia_videos'][$compKey][$format])) {
                                    $savedPath = $rawMeta['topmidia_videos'][$compKey][$format][$dk]['path'] ?? null;
                                    if (!empty($savedPath)) {
                                        $pathsToDelete[] = ltrim(preg_replace('#^storage/#', '', (string) $savedPath), '/');
                                    }
                                    unset($rawMeta['topmidia_videos'][$compKey][$format][$dk]);
                                    $metaChanged = true;
                                }
                            }
                        } else {
                            foreach ($rawMeta['topmidia_videos'][$compKey][$format] as $dk => $dData) {
                                $savedPath = is_array($dData) ? ($dData['path'] ?? null) : null;
                                if (!empty($savedPath)) {
                                    $pathsToDelete[] = ltrim(preg_replace('#^storage/#', '', (string) $savedPath), '/');
                                }
                            }
                            unset($rawMeta['topmidia_videos'][$compKey][$format]);
                            $metaChanged = true;
                        }

                        if (empty($rawMeta['topmidia_videos'][$compKey][$format])) {
                            unset($rawMeta['topmidia_videos'][$compKey][$format]);
                            $metaChanged = true;
                        }
                    }

                    if (empty($rawMeta['topmidia_videos'][$compKey])) {
                        unset($rawMeta['topmidia_videos'][$compKey]);
                        $metaChanged = true;
                    }
                }

                // Verifica se sobraram vídeos ou se a chave deve ser limpa
                $remainingVideos = array_filter($rawMeta['topmidia_videos'] ?? [], function ($val) {
                    return is_array($val) && count($val) > 0;
                });

                if (empty($remainingVideos)) {
                    unset($rawMeta['topmidia_videos']);
                    unset($rawMeta['topmidia_video_notified_at']);
                    unset($rawMeta['topmidia_video_last_notified_at']);
                    $metaChanged = true;
                }

                if ($metaChanged) {
                    $track->metadata = $rawMeta;
                    $track->save();
                }
            }

            // Adiciona também caminhos potenciais de armazenamento a serem removidos
            if ($composerId !== 'promoter' && ($forAllPartners || $composerId === 'all')) {
                $trackComposers = $track->composers ?? [];
                if (is_array($trackComposers)) {
                    foreach ($trackComposers as $tc) {
                        if (is_array($tc) && !empty($tc['id'])) {
                            $pathsToDelete[] = "topmidia_videos/{$track->id}/comp_{$tc['id']}_{$formatSlug}_{$duration}s.mp4";
                        }
                    }
                }
                if ($track->uploaded_by) {
                    $pathsToDelete[] = "topmidia_videos/{$track->id}/comp_{$track->uploaded_by}_{$formatSlug}_{$duration}s.mp4";
                }
                $pathsToDelete[] = "topmidia_videos/{$track->id}/comp_principal_{$formatSlug}_{$duration}s.mp4";
            } else {
                $pathsToDelete[] = "topmidia_videos/{$track->id}/comp_{$composerId}_{$formatSlug}_{$duration}s.mp4";
            }
        }

        foreach (array_unique(array_filter($pathsToDelete)) as $diskPath) {
            try {
                if (\Illuminate\Support\Facades\Storage::disk('public')->exists($diskPath)) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete($diskPath);
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[TopMidia] Erro ao deletar arquivo de vídeo {$diskPath}: " . $e->getMessage());
            }
        }

        return $pathsToDelete;
    }

    /**
     * Cancela um vídeo na fila ou em processamento, sinalizando interrupção imediata ao Worker Local Remotion
     */
    public function cancelJob(Request $request, \App\Models\TopmidiaVideoJob $job)
    {
        $isAdmin = $this->isAdminRequest($request);

        // Apenas admin e super-admin podem cancelar gerações iniciadas (não há devolução de créditos)
        if (!$isAdmin) {
            return response()->json([
                'success' => false,
                'error'   => 'Apenas administradores podem cancelar processamentos na fila. Após iniciada a geração de vídeos, o processo não pode ser interrompido.',
            ], 403);
        }

        if (!in_array($job->status, ['pending', 'processing'])) {
            return response()->json([
                'success' => false,
                'error'   => 'Apenas vídeos na fila ou em processamento podem ser cancelados.',
            ], 422);
        }

        $wasProcessing = ($job->status === 'processing');
        $jobId = $job->id;
        $trackId = $job->track_id;

        $this->signalJobCancellationToWorker($job);
        $job->delete();

        \Illuminate\Support\Facades\Log::info("[TopMidia] Job #{$jobId} cancelado pelo usuário #{$user?->id}", [
            'was_processing' => $wasProcessing,
            'track_id'       => $trackId,
        ]);

        return response()->json([
            'success'            => true,
            'cancelled_id'       => $jobId,
            'track_id'           => $trackId,
            'was_processing'     => $wasProcessing,
            'active_queue_count' => $this->getActiveQueueCount(),
            'message'            => $wasProcessing
                ? 'Renderização cancelada! O Worker Local Remotion recebeu o sinal de interrupção imediata.'
                : 'Vídeo removido da fila de processamento com sucesso!',
        ]);
    }

    /**
     * Cancela todos os vídeos pendentes e em processamento na fila (interrompendo o Worker Local)
     */
    public function cancelActiveJobs(Request $request)
    {
        if (!$this->isAdminRequest($request)) {
            return response()->json([
                'success' => false,
                'error'   => 'Apenas administradores podem cancelar a fila em massa.',
            ], 403);
        }

        $query = \App\Models\TopmidiaVideoJob::whereIn('status', ['pending', 'processing']);

        if ($request->filled('track_id')) {
            $query->where('track_id', (int) $request->input('track_id'));
        }
        if ($request->filled('status') && in_array($request->input('status'), ['pending', 'processing'])) {
            $query->where('status', $request->input('status'));
        }

        $activeJobs = $query->get();
        $count = $activeJobs->count();

        foreach ($activeJobs as $job) {
            $this->signalJobCancellationToWorker($job);
            $job->delete();
        }

        return response()->json([
            'success'            => true,
            'cancelled_count'    => $count,
            'active_queue_count' => $this->getActiveQueueCount(),
            'message'            => $count > 0
                ? "{$count} processamento(s) cancelado(s) com sucesso e sinalizado(s) ao Worker Local!"
                : 'Nenhum processamento ativo encontrado na fila.',
        ]);
    }

    /**
     * Exclui permanentemente um vídeo já gerado (arquivo MP4 + metadata da música + registro da fila do compositor especificado)
     * ou remove um job falho/cancelado da fila, sem afetar vídeos ou jobs de outros compositores parceiros.
     */
    public function deleteJob(Request $request, \App\Models\TopmidiaVideoJob $job)
    {
        if (!$this->isAdminRequest($request)) {
            return response()->json([
                'success' => false,
                'error'   => 'Apenas administradores podem excluir vídeos gerados.',
            ], 403);
        }

        $jobId = $job->id;
        $trackId = $job->track_id;
        $track = $job->track ?: MusicTrack::find($job->track_id);
        $composerId = (string) $job->composer_id;
        $format = (string) $job->format;
        $duration = (int) $job->duration;

        if (in_array($job->status, ['pending', 'processing'])) {
            $this->signalJobCancellationToWorker($job);
        }

        // Remove o arquivo MP4 e limpa metadata.topmidia_videos da música APENAS para este compositor (forAllPartners = false)
        $this->removeGeneratedVideoAsset($track, $composerId, $format, $duration, $job->output_path, false);

        // Busca apenas os jobs da fila relacionados a esta obra, a este compositor específico, formato e duração
        $jobsQuery = \App\Models\TopmidiaVideoJob::where('track_id', $trackId)
            ->where('composer_id', $composerId)
            ->where('format', $format)
            ->where('duration', $duration);

        // Remove arquivos de storage que porventura constavam em duplicatas do mesmo job
        $siblingJobs = $jobsQuery->get();
        foreach ($siblingJobs as $sJob) {
            if (!empty($sJob->output_path)) {
                $cleanPath = ltrim(preg_replace('#^storage/#', '', (string) $sJob->output_path), '/');
                try {
                    if (\Illuminate\Support\Facades\Storage::disk('public')->exists($cleanPath)) {
                        \Illuminate\Support\Facades\Storage::disk('public')->delete($cleanPath);
                    }
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("[TopMidia] Erro ao remover arquivo do job {$cleanPath}: " . $e->getMessage());
                }
            }
        }

        // Deleta os jobs correspondentes apenas a este compositor
        $jobsQuery->delete();

        // Garante que o próprio job seja excluído
        try {
            $job->delete();
        } catch (\Throwable $e) {}

        \Illuminate\Support\Facades\Log::info("[TopMidia] Vídeo removido do monitoramento de fila (Job #{$jobId})", [
            'track_id'    => $trackId,
            'composer_id' => $composerId,
            'format'      => $format,
            'duration'    => $duration,
            'user_id'     => Auth::id(),
        ]);

        return response()->json([
            'success'            => true,
            'action'             => 'deleted',
            'deleted_id'         => $jobId,
            'track_id'           => $trackId,
            'active_queue_count' => $this->getActiveQueueCount(),
            'message'            => 'Vídeo do compositor excluído com sucesso!',
        ]);
    }

    /**
     * Exclui um vídeo específico gerado de uma música (por composer_id, formato e duração).
     * Por padrão, remove apenas o vídeo do compositor especificado; remove para todos se $for_all_partners for verdadeiro.
     */
    public function deleteTrackVideo(Request $request, MusicTrack $track)
    {
        if ($track->isDraft()) {
            return response()->json([
                'success' => false,
                'error'   => 'Músicas em rascunho não podem ser manipuladas no TopMídia.',
            ], 422);
        }
        if (!$this->isAdminRequest($request)) {
            return response()->json([
                'success' => false,
                'error'   => 'Apenas administradores podem excluir vídeos gerados.',
            ], 403);
        }

        $validated = $request->validate([
            'composer_id'        => 'required',
            'format'             => 'required|string',
            'duration'           => 'nullable|integer',
            'for_all_partners'   => 'nullable|boolean',
        ]);

        $composerId = (string) $validated['composer_id'];
        $format = (string) $validated['format'];
        $duration = (int) ($validated['duration'] ?? 15);
        $forAllPartners = $request->boolean('for_all_partners', false) || $composerId === 'all';

        $this->removeGeneratedVideoAsset($track, $composerId, $format, $duration, null, $forAllPartners);

        $jobsQuery = \App\Models\TopmidiaVideoJob::where('track_id', $track->id)
            ->where('format', $format)
            ->where('duration', $duration);

        if ($composerId === 'promoter') {
            $jobsQuery->where('composer_id', 'promoter');
        } elseif ($forAllPartners) {
            $jobsQuery->where('composer_id', '!=', 'promoter');
        } else {
            $jobsQuery->where('composer_id', $composerId);
        }

        $siblingJobs = $jobsQuery->get();
        foreach ($siblingJobs as $sJob) {
            if (!empty($sJob->output_path)) {
                $cleanPath = ltrim(preg_replace('#^storage/#', '', (string) $sJob->output_path), '/');
                try {
                    if (\Illuminate\Support\Facades\Storage::disk('public')->exists($cleanPath)) {
                        \Illuminate\Support\Facades\Storage::disk('public')->delete($cleanPath);
                    }
                } catch (\Throwable $e) {}
            }
        }

        $jobsQuery->delete();

        $track->refresh();
        $rawMeta = is_string($track->metadata) ? (json_decode($track->metadata, true) ?: []) : ($track->metadata ?: []);

        return response()->json([
            'success'            => true,
            'message'            => $forAllPartners 
                ? 'Vídeo excluído para todos os parceiros compositores!' 
                : 'Vídeo do compositor excluído com sucesso!',
            'topmidia_videos'    => $rawMeta['topmidia_videos'] ?? [],
            'active_queue_count' => $this->getActiveQueueCount(),
        ]);
    }

    /**
     * Retorna os templates de posicionamento personalizados salvos
     */
    public function getCustomTemplates(Request $request)
    {
        $imageTemplates = json_decode(\App\Models\Setting::getValue('topmidia_custom_templates_image', '[]'), true) ?: [];
        $videoTemplates = json_decode(\App\Models\Setting::getValue('topmidia_custom_templates_video', '[]'), true) ?: [];

        return response()->json([
            'success' => true,
            'image'   => $imageTemplates,
            'video'   => $videoTemplates,
        ]);
    }

    /**
     * Salva ou atualiza um template de posicionamento personalizado
     */
    public function saveCustomTemplate(Request $request)
    {
        $user = \Illuminate\Support\Facades\Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'error' => 'Não autenticado'], 401);
        }

        $validated = $request->validate([
            'id'              => 'required|string|max:100',
            'name'            => 'required|string|max:120',
            'type'            => 'required|string|in:image,video',
            'formats'         => 'required|array',
            'previewSnapshot' => 'nullable|array',
            'createdAt'       => 'nullable|string',
        ]);

        $type = $validated['type'];
        $settingKey = ($type === 'video') ? 'topmidia_custom_templates_video' : 'topmidia_custom_templates_image';

        $templates = json_decode(\App\Models\Setting::getValue($settingKey, '[]'), true) ?: [];
        if (!is_array($templates)) {
            $templates = [];
        }

        $templateData = [
            'id'              => $validated['id'],
            'name'            => $validated['name'],
            'type'            => $type,
            'isCustom'        => true,
            'formats'         => $validated['formats'],
            'previewSnapshot' => $validated['previewSnapshot'] ?? [],
            'createdAt'       => $validated['createdAt'] ?? now()->toIso8601String(),
            'author_id'       => $user->id,
            'author_name'     => $user->nome_artistico ?: $user->name,
        ];

        // Atualiza ou insere
        $updated = false;
        foreach ($templates as $idx => $tmpl) {
            if (($tmpl['id'] ?? '') === $validated['id']) {
                $templates[$idx] = array_merge($tmpl, $templateData);
                $updated = true;
                break;
            }
        }
        if (!$updated) {
            $templates[] = $templateData;
        }

        \App\Models\Setting::updateOrCreate(
            ['key' => $settingKey],
            ['value' => json_encode($templates), 'system' => 'topmidia']
        );

        return response()->json([
            'success'   => true,
            'template'  => $templateData,
            'templates' => $templates,
        ]);
    }

    /**
     * Remove um template de posicionamento personalizado
     */
    public function deleteCustomTemplate(Request $request, $id)
    {
        $type = $request->input('type');
        $keys = $type
            ? [($type === 'video' ? 'topmidia_custom_templates_video' : 'topmidia_custom_templates_image')]
            : ['topmidia_custom_templates_image', 'topmidia_custom_templates_video'];

        foreach ($keys as $k) {
            $templates = json_decode(\App\Models\Setting::getValue($k, '[]'), true) ?: [];
            if (is_array($templates)) {
                $filtered = array_values(array_filter($templates, fn($t) => ($t['id'] ?? '') !== $id));
                \App\Models\Setting::updateOrCreate(
                    ['key' => $k],
                    ['value' => json_encode($filtered), 'system' => 'topmidia']
                );
            }
        }

        return response()->json(['success' => true]);
    }

    /**
     * Salva a imagem 1:1 renderizada do TopMídia (para uso em compartilhamento de campanhas / Open Graph).
     */
    public function saveRenderedImage(Request $request, MusicTrack $track)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        if ($track->isDraft()) {
            return response()->json([
                'success' => false,
                'error'   => 'Músicas em rascunho não podem ser manipuladas no TopMídia.',
            ], 422);
        }

        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        $isAdmin = in_array($activeRole, ['admin', 'super-admin'])
            || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));
        $isPromoter = in_array($activeRole, ['promoter', 'empresario', 'manager'])
            || (method_exists($user, 'hasRole') && ($user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager')));

        $shareService = app(\App\Services\CampaignShareService::class);
        $userKey = $shareService->resolveOwnerHighlightKey($track, $user->id);
        $isTrackComposer = ($userKey === (string) $user->id);

        if (!$isAdmin && !$isPromoter && !$isTrackComposer) {
            return response()->json(['success' => false, 'error' => 'Sem permissão para salvar imagem desta música.'], 403);
        }

        $validated = $request->validate([
            'image'        => 'required|file|image|mimes:jpeg,jpg,png,webp|max:5120',
            'composer_key' => 'nullable|string|max:50',
        ]);

        // Apenas administradores podem salvar variações de chave explícita (ex: cada coautor ou 'default')
        $explicitKey = ($isAdmin && !empty($validated['composer_key']))
            ? $validated['composer_key']
            : null;

        // Debita crédito específico para TopMídia
        $toolCreditService = app(\App\Services\ToolCreditService::class);
        $deduct = $toolCreditService->deduct($user, 'topmidia', 1, "Geração de imagem 1:1 no TopMídia — Faixa: {$track->title}", [
            'track_id' => $track->id,
            'track_title' => $track->title,
            'action' => 'image_save',
        ]);
        if (!$deduct['success']) {
            return response()->json(['success' => false, 'error' => $deduct['error']], 402);
        }

        $saved = $shareService->saveTopMidia1x1Image(
            $track,
            $request->file('image')->getRealPath(),
            $user->id,
            $explicitKey
        );

        if (!$saved) {
            return response()->json([
                'success' => false,
                'error'   => 'Não foi possível salvar a imagem 1:1 do TopMídia.',
            ], 500);
        }

        return response()->json([
            'success'          => true,
            'share_image_url'  => $saved['url'],
            'width'            => $saved['width'],
            'height'           => $saved['height'],
            'settings_version' => $saved['settings_version'],
        ]);
    }

    /**
     * Lista todas as faixas elegíveis da plataforma para geração em massa
     * das imagens exclusivas para Promoter (4 resoluções: 1:1, 4:5, 9:16 e 16:9).
     */
    public function getPromoterImagesTargets(Request $request)
    {
        if (!$this->isAdminRequest($request)) {
            return response()->json([
                'success' => false,
                'error'   => 'Apenas administradores podem gerar imagens para promoters em massa.',
            ], 403);
        }

        $shareService = app(\App\Services\CampaignShareService::class);

        $tracks = MusicTrack::notDraft()
            ->with('category')
            ->where(function ($q) {
                $q->whereNotNull('cover_image')
                  ->orWhereNotNull('file_path')
                  ->orWhereNotNull('audio_file')
                  ->orWhereNotNull('pre_guia_file');
            })
            ->orderBy('created_at', 'desc')
            ->get();

        $payload = [];
        $missingCount = 0;

        foreach ($tracks as $track) {
            $rawMeta = $shareService->decodeTrackMetadata($track);
            $hasPromoterImages = $shareService->metadataHasCompletePromoterImages($rawMeta);
            if (!$hasPromoterImages) {
                $missingCount++;
            }

            $payload[] = [
                'id'                      => $track->id,
                'title'                   => $track->title,
                'cover_url'               => $track->cover_image_url,
                'genre_name'              => $track->category?->name ?? 'Música Brasileira',
                'topmidia_settings'       => (isset($rawMeta['topmidia']) && is_array($rawMeta['topmidia'])) ? $rawMeta['topmidia'] : null,
                'topmidia_video_settings' => (isset($rawMeta['topmidia_video_settings']) && is_array($rawMeta['topmidia_video_settings'])) ? $rawMeta['topmidia_video_settings'] : null,
                'has_promoter_images'     => $hasPromoterImages,
            ];
        }

        return response()->json([
            'success'       => true,
            'tracks'        => $payload,
            'total'         => count($payload),
            'missing_count' => $missingCount,
        ]);
    }

    /**
     * Salva em lote as imagens exclusivas para Promoter (1:1, 4:5, 9:16 e 16:9)
     * renderizadas pelo CanvasEngine do TopMídia (apenas logomarca da plataforma e nome da música).
     */
    public function savePromoterImages(Request $request, MusicTrack $track)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        if ($track->isDraft()) {
            return response()->json([
                'success' => false,
                'error'   => 'Músicas em rascunho não podem ser manipuladas no TopMídia.',
            ], 422);
        }

        $isAdmin = $this->isAdminRequest($request);
        $isOwner = ((int)$track->uploaded_by === (int)$user->id)
            || $track->composersPivot()->where('users.id', $user->id)->exists();

        if (!$isAdmin && !$isOwner) {
            return response()->json([
                'success' => false,
                'error'   => 'Apenas administradores ou os compositores da obra podem salvar imagens exclusivas para promoters.',
            ], 403);
        }

        $request->validate([
            'image_1_1'  => 'nullable|file|image|mimes:jpeg,jpg,png,webp|max:10240',
            'image_4_5'  => 'nullable|file|image|mimes:jpeg,jpg,png,webp|max:10240',
            'image_9_16' => 'nullable|file|image|mimes:jpeg,jpg,png,webp|max:10240',
            'image_16_9' => 'nullable|file|image|mimes:jpeg,jpg,png,webp|max:10240',
        ]);

        $fieldMap = [
            '1:1'  => 'image_1_1',
            '4:5'  => 'image_4_5',
            '9:16' => 'image_9_16',
            '16:9' => 'image_16_9',
        ];

        $formatSourcePaths = [];
        foreach ($fieldMap as $fmt => $field) {
            if ($request->hasFile($field)) {
                $formatSourcePaths[$fmt] = $request->file($field)->getRealPath();
            }
        }

        if (empty($formatSourcePaths)) {
            return response()->json([
                'success' => false,
                'error'   => 'Nenhuma imagem foi enviada para salvamento.',
            ], 422);
        }

        $shareService = app(\App\Services\CampaignShareService::class);
        $saved = $shareService->saveTopMidiaPromoterImagesBatch($track, $formatSourcePaths);

        if (empty($saved)) {
            return response()->json([
                'success' => false,
                'error'   => 'Não foi possível processar e salvar as imagens exclusivas para Promoter.',
            ], 500);
        }

        $freshTrack = $track->fresh();

        return response()->json([
            'success'             => true,
            'track_id'            => $track->id,
            'promoter_images'     => $saved,
            'has_promoter_images' => $shareService->trackHasCompletePromoterImages($freshTrack),
        ]);
    }
}
