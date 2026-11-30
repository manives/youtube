<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\PublicationCampaign;
use App\Models\PublicationDispatch;
use App\Models\SocialConnection;
use App\Models\User;
use App\Services\ZernioService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class PublicationController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            $this->checkAdminPermission();
            return $next($request);
        });
    }

    /**
     * Valida permissão estrita de Administrador e Super Administrador.
     */
    private function checkAdminPermission(): void
    {
        $user = auth()->user();
        if (!$user || (!$user->hasRole('super-admin') && !$user->hasRole('admin'))) {
            abort(403, 'Acesso exclusivo para administradores e super administradores.');
        }
    }

    /**
     * Tela Principal da Central de Publicações (Split View + Histórico).
     * GET /admin/publicacoes
     */
    public function index(Request $request)
    {
        $this->checkAdminPermission();

        $campaignsQuery = PublicationCampaign::with(['creator:id,name,email', 'dispatches.connection.user'])
            ->orderBy('created_at', 'desc');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $campaignsQuery->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('caption', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status') && $request->input('status') !== 'all') {
            $campaignsQuery->where('status', $request->input('status'));
        }

        $campaigns = $campaignsQuery->paginate(15)->through(function ($campaign) {
            return [
                'id'            => $campaign->id,
                'title'         => $campaign->title,
                'caption'       => $campaign->caption,
                'media_urls'    => $campaign->media_urls ?? [],
                'target_type'      => $campaign->target_type,
                'placement'        => $campaign->placement ?? 'auto',
                'target_roles'     => $campaign->target_roles ?? [],
                'target_platforms' => $campaign->target_platforms ?? ['all'],
                'scheduled_for' => $campaign->scheduled_for?->format('d/m/Y H:i'),
                'status'        => $campaign->status,
                'created_at'    => $campaign->created_at->format('d/m/Y H:i'),
                'creator'       => $campaign->creator ? ['id' => $campaign->creator->id, 'name' => $campaign->creator->name] : null,
                'metrics'       => $campaign->metrics,
                'dispatches'    => $campaign->dispatches->map(function ($d) {
                    return [
                        'id'                           => $d->id,
                        'connection_id'                => $d->connection_id,
                        'platform'                     => $d->connection?->platform,
                        'profile_handle'               => $d->connection?->profile_handle,
                        'profile_avatar_url'           => $d->connection?->profile_avatar_url,
                        'user_name'                    => $d->connection?->user?->name,
                        'user_role'                    => $d->connection?->user_role,
                        'status'                       => $d->status,
                        'zernio_post_id'               => $d->zernio_post_id,
                        'platform_post_url'            => $d->platform_post_url,
                        'manual_deletion_confirmed_at' => $d->manual_deletion_confirmed_at?->format('d/m/Y H:i'),
                        'error_message'                => $d->error_message,
                        'published_at'                 => $d->published_at?->format('d/m/Y H:i'),
                    ];
                }),
            ];
        });

        // Contadores e lista de destinatários elegíveis (status = active & auto_publish_enabled = true)
        $recipientsData = $this->getEligibleRecipientsData();

        return Inertia::render('Admin/Publicacoes/Index', [
            'campaigns'       => $campaigns,
            'eligibleStats'   => $recipientsData['stats'],
            'eligibleAccounts'=> $recipientsData['accounts'],
            'filters'         => $request->only(['search', 'status']),
        ]);
    }

    /**
     * Endpoint API para consultar destinatários elegíveis.
     * GET /api/admin/publications/recipients
     */
    public function recipients()
    {
        $this->checkAdminPermission();
        return response()->json($this->getEligibleRecipientsData());
    }

    /**
     * Endpoint API para listar histórico de campanhas com métricas agregadas.
     * GET /api/admin/publications
     */
    public function apiIndex(Request $request)
    {
        $this->checkAdminPermission();

        $campaigns = PublicationCampaign::with(['creator:id,name', 'dispatches.connection.user'])
            ->orderBy('created_at', 'desc')
            ->paginate(20)
            ->through(function ($c) {
                return [
                    'id'               => $c->id,
                    'title'            => $c->title,
                    'caption'          => $c->caption,
                    'media_urls'       => $c->media_urls ?? [],
                    'target_type'      => $c->target_type,
                    'placement'        => $c->placement ?? 'auto',
                    'target_roles'     => $c->target_roles ?? [],
                    'target_platforms' => $c->target_platforms ?? ['all'],
                    'scheduled_for'    => $c->scheduled_for?->toIso8601String(),
                    'status'           => $c->status,
                    'created_at'       => $c->created_at->toIso8601String(),
                    'creator'          => $c->creator,
                    'metrics'          => $c->metrics,
                    'dispatches'       => $c->dispatches->map(function ($d) {
                        return [
                            'id'                           => $d->id,
                            'connection_id'                => $d->connection_id,
                            'platform'                     => $d->connection?->platform,
                            'profile_handle'               => $d->connection?->profile_handle,
                            'profile_avatar_url'           => $d->connection?->profile_avatar_url,
                            'user_name'                    => $d->connection?->user?->name,
                            'user_role'                    => $d->connection?->user_role,
                            'status'                       => $d->status,
                            'zernio_post_id'               => $d->zernio_post_id,
                            'platform_post_url'            => $d->platform_post_url,
                            'manual_deletion_confirmed_at' => $d->manual_deletion_confirmed_at?->format('d/m/Y H:i'),
                            'error_message'                => $d->error_message,
                            'published_at'                 => $d->published_at?->format('d/m/Y H:i'),
                        ];
                    }),
                ];
            });

        return response()->json($campaigns);
    }

    /**
     * Retorna os assets de mídia disponíveis na ferramenta TopMídia (vídeos e imagens).
     * GET /api/admin/publications/topmidia-assets
     */
    public function topmidiaAssets(Request $request)
    {
        $this->checkAdminPermission();

        $search = trim((string) $request->input('search', ''));
        $mediaType = (string) $request->input('media_type', 'all'); // 'all', 'video', 'image'
        $formatFilter = $request->input('format'); // '1:1', '4:5', '9:16', '16:9'
        $trackId = $request->input('track_id');

        $query = MusicTrack::with(['category', 'categories', 'uploader', 'composersPivot']);

        if (!empty($trackId)) {
            $query->where('id', $trackId);
        }

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('composers', 'like', "%{$search}%")
                  ->orWhereHas('uploader', function ($u) use ($search) {
                      $u->where('name', 'like', "%{$search}%")
                        ->orWhere('nome_artistico', 'like', "%{$search}%");
                  });
            });
        }

        $rawWithVideos = "(metadata IS NOT NULL AND JSON_EXTRACT(metadata, '$.topmidia_videos') IS NOT NULL AND JSON_EXTRACT(metadata, '$.topmidia_videos') != '{}' AND JSON_EXTRACT(metadata, '$.topmidia_videos') != '[]')";
        $rawWithImages = "(metadata IS NOT NULL AND JSON_EXTRACT(metadata, '$.topmidia.format_states') IS NOT NULL AND JSON_EXTRACT(metadata, '$.topmidia.format_states') != '{}' AND JSON_EXTRACT(metadata, '$.topmidia.format_states') != '[]')";

        if ($mediaType === 'video') {
            $query->whereRaw($rawWithVideos);
        } elseif ($mediaType === 'image') {
            $query->where(function ($q) use ($rawWithImages) {
                $q->whereRaw($rawWithImages)
                  ->orWhereNotNull('cover_image');
            });
        } else {
            // 'all': músicas que tenham vídeo, artes diagramadas ou imagem de capa
            $query->where(function ($q) use ($rawWithVideos, $rawWithImages) {
                $q->whereRaw($rawWithVideos)
                  ->orWhereRaw($rawWithImages)
                  ->orWhereNotNull('cover_image');
            });
        }

        $tracks = $query->orderBy('created_at', 'desc')->get();

        // Coleta IDs de compositores para resolver nomes e fotos reais
        $composerUserIds = collect();
        foreach ($tracks as $m) {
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

        $registeredUsersMap = User::with('activeSocialConnections')
            ->whereIn('id', $composerUserIds->unique()->filter()->values())
            ->get(['id', 'name', 'nome_artistico', 'profile_photo', 'redes_sociais'])
            ->keyBy('id');

        $allVideosCount = 0;
        $allImagesCount = 0;

        $formattedTracks = $tracks->map(function ($track) use ($registeredUsersMap, $formatFilter, &$allVideosCount, &$allImagesCount) {
            $rawMeta = $track->metadata;
            if (is_string($rawMeta)) {
                $rawMeta = json_decode($rawMeta, true) ?: [];
            } elseif (!is_array($rawMeta)) {
                $rawMeta = [];
            }

            $topmidiaSettings = $rawMeta['topmidia'] ?? null;
            $formatStates = $topmidiaSettings['format_states'] ?? [];
            $rawVideos = $rawMeta['topmidia_videos'] ?? [];

            // Resolver lista de compositores enriquecida
            $enrichedComposers = [];
            $hasUploaderInComposers = false;

            if (is_array($track->composers) && count($track->composers) > 0) {
                foreach ($track->composers as $c) {
                    if (!is_array($c)) continue;
                    $uid = $c['id'] ?? null;
                    $regUser = $uid && $registeredUsersMap->has($uid) ? $registeredUsersMap[$uid] : null;
                    $artName = $regUser ? ($regUser->nome_artistico ?: $regUser->name) : ($c['name'] ?? 'Compositor');
                    $photo = $regUser ? ($regUser->photo_url ?: ($regUser->profile_photo ? asset('storage/' . $regUser->profile_photo) : null)) : ($c['photo'] ?? null);

                    $isUploader = $uid && (int) $uid === (int) $track->uploaded_by;
                    if ($isUploader) {
                        $hasUploaderInComposers = true;
                    }

                    $socialHandle = null;
                    if ($regUser) {
                        $socialHandle = $regUser->getSocialHandle('instagram')
                            ?: $regUser->getSocialHandle('tiktok')
                            ?: $regUser->getSocialHandle('twitter')
                            ?: (!empty($regUser->redes_sociais_array) ? reset($regUser->redes_sociais_array) : null);
                    }
                    if (!$socialHandle) {
                        $socialHandle = '@' . \Illuminate\Support\Str::slug($artName, '');
                    }

                    $enrichedComposers[] = [
                        'id'             => $uid,
                        'name'           => $artName,
                        'photo'          => $photo,
                        'role'           => $isUploader ? 'Compositor Principal' : 'Compositor',
                        'is_main'        => $isUploader,
                        'social_handle'  => $socialHandle,
                        'social_handles' => $regUser ? $regUser->redes_sociais_array : [],
                    ];
                }
            }

            if (!$hasUploaderInComposers && $track->uploaded_by && $registeredUsersMap->has($track->uploaded_by)) {
                $u = $registeredUsersMap[$track->uploaded_by];
                $uploaderName = $u->nome_artistico ?: $u->name;
                $uploaderPhoto = $u->photo_url ?: ($u->profile_photo ? asset('storage/' . $u->profile_photo) : null);

                $uploaderSocialHandle = $u->getSocialHandle('instagram')
                    ?: $u->getSocialHandle('tiktok')
                    ?: $u->getSocialHandle('twitter')
                    ?: (!empty($u->redes_sociais_array) ? reset($u->redes_sociais_array) : null);
                if (!$uploaderSocialHandle) {
                    $uploaderSocialHandle = '@' . \Illuminate\Support\Str::slug($uploaderName, '');
                }

                array_unshift($enrichedComposers, [
                    'id'             => $u->id,
                    'name'           => $uploaderName,
                    'photo'          => $uploaderPhoto,
                    'role'           => 'Compositor Principal',
                    'is_main'        => true,
                    'social_handle'  => $uploaderSocialHandle,
                    'social_handles' => $u->redes_sociais_array,
                ]);
            }

            if (count($enrichedComposers) > 0 && !collect($enrichedComposers)->contains('is_main', true)) {
                $enrichedComposers[0]['is_main'] = true;
            }

            $trackComposerHandles = collect($enrichedComposers)->pluck('social_handle')->filter()->unique()->values()->all();
            $trackComposerIds = collect($enrichedComposers)->pluck('id')->filter()->unique()->values()->all();

            // Mapear vídeos gerados no TopMídia
            $videos = [];
            if (is_array($rawVideos)) {
                foreach ($rawVideos as $cId => $formats) {
                    if (!is_array($formats)) continue;

                    $compName = 'Geral / Principal';
                    $compHandle = null;

                    if ($cId !== 'principal' && is_numeric($cId) && $registeredUsersMap->has((int)$cId)) {
                        $u = $registeredUsersMap[(int)$cId];
                        $compName = $u->nome_artistico ?: $u->name;
                        $compHandle = $u->getSocialHandle('instagram')
                            ?: (!empty($u->redes_sociais_array) ? reset($u->redes_sociais_array) : null);
                        if (!$compHandle) {
                            $compHandle = '@' . \Illuminate\Support\Str::slug($compName, '');
                        }
                    } else {
                        $matchComp = collect($enrichedComposers)->firstWhere('id', (int)$cId);
                        if ($matchComp) {
                            $compName = $matchComp['name'];
                            $compHandle = $matchComp['social_handle'] ?? ('@' . \Illuminate\Support\Str::slug($compName, ''));
                        }
                    }

                    if (!$compHandle) {
                        $compHandle = '@' . \Illuminate\Support\Str::slug($compName, '');
                    }

                    $videoComposerIds = (is_numeric($cId) && (int)$cId > 0) ? [(int)$cId] : $trackComposerIds;
                    $videoHandlesList = (is_numeric($cId) && !empty($compHandle)) ? [$compHandle] : $trackComposerHandles;

                    foreach ($formats as $fmt => $durations) {
                        if ($formatFilter && $formatFilter !== $fmt) continue;
                        if (!is_array($durations)) continue;

                        foreach ($durations as $dur => $data) {
                            if (empty($data['url']) && empty($data['path'])) continue;

                            $rawUrl = $data['url'] ?? '';
                            if (!empty($data['path'])) {
                                $rawUrl = asset('storage/' . $data['path']);
                            } elseif (!empty($rawUrl)) {
                                if (str_starts_with($rawUrl, '/storage/')) {
                                    $rawUrl = asset(ltrim($rawUrl, '/'));
                                } elseif (!str_starts_with($rawUrl, 'http://') && !str_starts_with($rawUrl, 'https://')) {
                                    $rawUrl = asset('storage/' . ltrim($rawUrl, '/'));
                                }
                            }

                            $formatLabels = [
                                '1:1'  => 'Feed Quadrado (1:1)',
                                '4:5'  => 'Retrato / Feed (4:5)',
                                '9:16' => 'Reels / Stories (9:16)',
                                '16:9' => 'Paisagem / YouTube (16:9)',
                            ];

                            $videos[] = [
                                'id'                => "video_{$track->id}_{$cId}_" . str_replace(':', '-', $fmt) . "_{$dur}s",
                                'track_id'          => $track->id,
                                'track_title'       => $track->title,
                                'type'              => 'video',
                                'format'            => $fmt,
                                'format_label'      => $formatLabels[$fmt] ?? "Formato {$fmt}",
                                'duration'          => (int) $dur,
                                'duration_label'    => "{$dur}s",
                                'composer_id'       => $cId,
                                'composer_name'     => $compName,
                                'composer_handle'   => $compHandle,
                                'composer_ids'      => $videoComposerIds,
                                'composers_handles' => $videoHandlesList,
                                'url'               => $rawUrl,
                                'created_at'        => $data['created_at'] ?? null,
                            ];
                            $allVideosCount++;
                        }
                    }
                }
            }

            // Mapear imagens disponíveis no TopMídia
            $images = [];

            // 1. Capa oficial da obra (original em alta resolução)
            if (!empty($track->cover_image_url)) {
                $images[] = [
                    'id'           => "image_cover_{$track->id}",
                    'track_id'     => $track->id,
                    'track_title'  => $track->title,
                    'type'         => 'image',
                    'subtype'      => 'cover',
                    'format'       => '1:1',
                    'format_label' => 'Capa Original HD (1:1)',
                    'label'        => 'Capa Oficial da Obra',
                    'url'          => $track->cover_image_url,
                    'preview_url'  => $track->cover_image_url,
                    'created_at'   => $track->created_at?->toIso8601String(),
                ];
                $allImagesCount++;
            }

            // 2. Artes diagramadas do TopMídia (com format_states ou prévias prontas)
            $formatLabels = [
                '1:1'  => 'Arte TopMídia Feed Quadrado (1:1)',
                '4:5'  => 'Arte TopMídia Retrato (4:5)',
                '9:16' => 'Arte TopMídia Stories / Reels (9:16)',
                '16:9' => 'Arte TopMídia Paisagem (16:9)',
            ];

            $availableFormats = is_array($formatStates) && count($formatStates) > 0
                ? array_keys($formatStates)
                : (!empty($track->cover_image_url) ? ['1:1', '4:5', '9:16', '16:9'] : []);

            foreach (['1:1', '4:5', '9:16', '16:9'] as $fmt) {
                if ($formatFilter && $formatFilter !== $fmt) continue;
                if (!in_array($fmt, $availableFormats)) continue;

                $hasCustom = isset($formatStates[$fmt]);
                $fmtState = $hasCustom ? $formatStates[$fmt] : null;

                $images[] = [
                    'id'                   => "image_diagram_{$track->id}_" . str_replace(':', '-', $fmt),
                    'track_id'             => $track->id,
                    'track_title'          => $track->title,
                    'type'                 => 'image',
                    'subtype'              => 'diagrammed',
                    'format'               => $fmt,
                    'format_label'         => $formatLabels[$fmt] ?? "Arte TopMídia ({$fmt})",
                    'label'                => "Arte Diagramada {$fmt}",
                    'has_custom_states'    => $hasCustom,
                    'cover_image_url'      => $track->cover_image_url,
                    'preview_url'          => $track->cover_image_url,
                    'url'                  => $track->cover_image_url,
                    'format_state'         => $fmtState,
                    'custom_title'         => $topmidiaSettings['custom_title'] ?? $track->title,
                    'custom_subtitle'      => $topmidiaSettings['custom_subtitle'] ?? '',
                    'custom_themes'        => $topmidiaSettings['custom_themes'] ?? [],
                    'admin_highlight_name' => $topmidiaSettings['admin_highlight_name'] ?? null,
                    'created_at'           => $topmidiaSettings['updated_at'] ?? $track->created_at?->toIso8601String(),
                ];
                $allImagesCount++;
            }

            return [
                'id'                 => $track->id,
                'title'              => $track->title,
                'genre_name'         => $track->category?->name ?? 'Música Brasileira',
                'cover_image_url'    => $track->cover_image_url,
                'cover_url'          => $track->cover_image_url,
                'composers'          => $enrichedComposers,
                'composers_text'     => collect($enrichedComposers)->pluck('name')->filter()->join(', ') ?: 'Compositor',
                'composer_ids'       => $trackComposerIds,
                'composers_handles'  => $trackComposerHandles,
                'composers_mentions' => implode(' ', $trackComposerHandles),
                'has_video_assets'   => count($videos) > 0,
                'has_image_assets'   => count($images) > 0,
                'videos'             => $videos,
                'images'             => $images,
                'topmidia_settings'  => $topmidiaSettings,
            ];
        });

        // Filtrar tracks se o filtro por media_type solicitou apenas aquelas com os assets
        if ($mediaType === 'video') {
            $formattedTracks = $formattedTracks->filter(fn($t) => $t['has_video_assets'])->values();
        } elseif ($mediaType === 'image') {
            $formattedTracks = $formattedTracks->filter(fn($t) => $t['has_image_assets'])->values();
        }

        return response()->json([
            'success' => true,
            'stats'   => [
                'total_tracks' => $formattedTracks->count(),
                'total_videos' => $allVideosCount,
                'total_images' => $allImagesCount,
            ],
            'tracks'  => $formattedTracks,
        ]);
    }

    /**
     * Upload de mídia para postagens (imagens / vídeos).
     * POST /api/admin/publications/upload-media
     */
    public function uploadMedia(Request $request)
    {
        $this->checkAdminPermission();

        $request->validate([
            'media' => 'required|file|mimes:jpeg,jpg,png,gif,webp,mp4,mov,avi,webm|max:51200', // max 50MB
        ]);

        $file = $request->file('media');
        $path = $file->store('publications', 'public');
        $url = asset('storage/' . $path);

        return response()->json([
            'url'  => $url,
            'path' => $path,
            'name' => $file->getClientOriginalName(),
            'size' => $file->getSize(),
            'mime' => $file->getMimeType(),
        ]);
    }

    /**
     * Cria e dispara/agenda uma campanha de publicação.
     * POST /api/admin/publications
     */
    public function store(Request $request, ZernioService $zernio)
    {
        $this->checkAdminPermission();

        $request->validate([
            'title'          => 'required|string|max:255',
            'caption'        => 'required|string',
            'media_urls'     => 'nullable|array',
            'media_urls.*'   => 'string|url',
            'target_type'    => 'required|in:all_authorized,by_roles,specific_accounts',
            'placement'      => 'nullable|string|in:auto,feed,reels,stories',
            'target_roles'     => 'nullable|array',
            'target_platforms' => 'nullable|array',
            'composer_ids'     => 'nullable|array',
            'connection_ids'   => 'nullable|array',
            'scheduled_for'    => 'nullable|date',
        ]);

        $user = $request->user();

        // 1. Filtrar conexões elegíveis (status = active AND auto_publish_enabled = true)
        $connectionsQuery = SocialConnection::with('user')
            ->where('status', 'active')
            ->where('auto_publish_enabled', true);

        // Filtro por plataformas específicas (ex: apenas youtube, ou apenas instagram, twitter, etc)
        $targetPlatforms = (array) $request->input('target_platforms', ['all']);
        if (!empty($targetPlatforms) && !in_array('all', $targetPlatforms)) {
            $platformsToFilter = [];
            foreach ($targetPlatforms as $p) {
                if ($p === 'twitter' || $p === 'x') {
                    $platformsToFilter[] = 'twitter';
                    $platformsToFilter[] = 'x';
                } else {
                    $platformsToFilter[] = $p;
                }
            }
            $connectionsQuery->whereIn('platform', array_unique($platformsToFilter));
        }

        if ($request->target_type === 'by_roles') {
            $roles = (array) $request->input('target_roles', []);
            // Mapear variações de papéis (ex: superadmin / super-admin)
            $expandedRoles = [];
            foreach ($roles as $r) {
                $expandedRoles[] = $r;
                if ($r === 'superadmin') $expandedRoles[] = 'super-admin';
                if ($r === 'super-admin') $expandedRoles[] = 'superadmin';
            }
            $connectionsQuery->whereIn('user_role', $expandedRoles);
        } elseif ($request->target_type === 'specific_accounts') {
            $ids = (array) $request->input('connection_ids', []);
            $connectionsQuery->whereIn('id', $ids);
        }

        $eligibleConnections = $connectionsQuery->get();

        if ($eligibleConnections->isEmpty()) {
            return response()->json([
                'message' => 'Nenhuma conta elegível encontrada para o público-alvo e redes selecionadas.',
            ], 422);
        }

        $scheduledFor = null;
        if ($request->filled('scheduled_for')) {
            $parsedDate = Carbon::parse($request->input('scheduled_for'));
            if ($parsedDate->isFuture()) {
                $scheduledFor = $parsedDate;
            }
        }

        // 2. Criar a campanha
        $placement = $request->input('placement', 'auto') ?: 'auto';

        $campaign = PublicationCampaign::create([
            'created_by'       => $user->id,
            'title'            => $request->input('title'),
            'caption'          => $request->input('caption'),
            'media_urls'       => $request->input('media_urls') ?? [],
            'target_type'      => $request->input('target_type'),
            'placement'        => $placement,
            'target_roles'     => $request->input('target_roles'),
            'target_platforms' => $targetPlatforms,
            'composer_ids'     => $request->input('composer_ids') ?? [],
            'scheduled_for'    => $scheduledFor,
            'status'           => $scheduledFor ? 'scheduled' : 'processing',
        ]);

        // 3. Criar os publication_dispatches
        $dispatches = [];
        foreach ($eligibleConnections as $conn) {
            $dispatches[] = PublicationDispatch::create([
                'campaign_id'   => $campaign->id,
                'connection_id' => $conn->id,
                'status'        => 'queued',
            ]);
        }

        // 4. Disparar / agendar via Zernio
        $successCount = 0;
        $failedCount = 0;

        foreach ($dispatches as $dispatch) {
            $conn = $dispatch->connection;
            if (!$conn || !$conn->zernio_account_id) {
                $dispatch->update([
                    'status'        => 'failed',
                    'error_message' => 'Conta social sem identificador válido na Plataforma.',
                ]);
                $failedCount++;
                continue;
            }

            // Interpolação de variáveis dinâmicas na legenda
            $personalizedCaption = $this->interpolateCaption($campaign->caption, $conn, $campaign);

            try {
                $platformEntry = [
                    'platform'  => $conn->platform,
                    'accountId' => $conn->zernio_account_id,
                ];

                // Regras específicas de posicionamento para Zernio quando informado explicitamente
                if ($campaign->placement === 'stories') {
                    $platformEntry['platformSpecificData'] = [
                        'contentType' => 'story',
                    ];
                } elseif ($campaign->placement === 'reels') {
                    $platformEntry['platformSpecificData'] = [
                        'shareToFeed' => true,
                    ];
                }

                $postData = [
                    'caption'      => $personalizedCaption,
                    'platforms'    => [$platformEntry],
                    'mediaUrls'    => $campaign->media_urls,
                    'scheduledFor' => $scheduledFor,
                ];

                $zernioResult = $zernio->publishPost($postData);

                $zernioPostId = $zernioResult['post']['_id'] 
                    ?? $zernioResult['data']['post']['_id'] 
                    ?? $zernioResult['_id'] 
                    ?? null;

                $postPlatforms = $zernioResult['post']['platforms'] 
                    ?? $zernioResult['data']['post']['platforms'] 
                    ?? $zernioResult['platforms'] 
                    ?? [];
                $postUrl = null;
                foreach ($postPlatforms as $pp) {
                    if (!empty($pp['platformPostUrl'])) {
                        $postUrl = $pp['platformPostUrl'];
                        break;
                    }
                }

                if ($scheduledFor) {
                    $dispatch->update([
                        'zernio_post_id'    => $zernioPostId,
                        'platform_post_url' => $postUrl,
                        'status'            => 'queued',
                    ]);
                } else {
                    $dispatch->update([
                        'zernio_post_id'    => $zernioPostId,
                        'platform_post_url' => $postUrl,
                        'status'            => 'published',
                        'published_at'      => now(),
                    ]);
                }

                $successCount++;
            } catch (\Throwable $e) {
                Log::error("Erro ao disparar post Zernio para conexão #{$conn->id}: " . $e->getMessage());

                $dispatch->update([
                    'status'        => 'failed',
                    'error_message' => $e->getMessage(),
                ]);
                $failedCount++;
            }
        }

        // 5. Atualizar status final da campanha
        if ($scheduledFor) {
            $campaign->update(['status' => 'scheduled']);
        } elseif ($failedCount === 0) {
            $campaign->update(['status' => 'completed']);
        } elseif ($successCount > 0) {
            $campaign->update(['status' => 'partial_failure']);
        } else {
            $campaign->update(['status' => 'partial_failure']);
        }

        return response()->json([
            'success'  => true,
            'message'  => $scheduledFor 
                ? "Campanha agendada com sucesso para {$successCount} conta(s)!" 
                : "Campanha disparada! Sucesso: {$successCount}, Falhas: {$failedCount}.",
            'campaign' => $campaign->fresh(['dispatches.connection']),
            'metrics'  => $campaign->metrics,
        ]);
    }

    /**
     * Reprocessa envios que falharam em uma campanha.
     * POST /api/admin/publications/:id/retry
     */
    public function retry($id, ZernioService $zernio)
    {
        $this->checkAdminPermission();

        $campaign = PublicationCampaign::with(['dispatches.connection.user'])->findOrFail($id);

        $failedDispatches = $campaign->dispatches->where('status', 'failed');
        if ($failedDispatches->isEmpty()) {
            return response()->json([
                'message' => 'Nenhum envio com falha pendente nesta campanha.',
            ], 422);
        }

        $retriedCount = 0;
        $failedAgain = 0;

        foreach ($failedDispatches as $dispatch) {
            $conn = $dispatch->connection;
            if (!$conn || $conn->status !== 'active' || !$conn->auto_publish_enabled) {
                $dispatch->update([
                    'status'        => 'cancelled_by_user',
                    'error_message' => 'Conta inativa ou publicação desativada pelo usuário.',
                ]);
                continue;
            }

            $personalizedCaption = $this->interpolateCaption($campaign->caption, $conn, $campaign);

            try {
                $platformEntry = [
                    'platform'  => $conn->platform,
                    'accountId' => $conn->zernio_account_id,
                ];

                if ($campaign->placement === 'stories') {
                    $platformEntry['platformSpecificData'] = [
                        'contentType' => 'story',
                    ];
                } elseif ($campaign->placement === 'reels') {
                    $platformEntry['platformSpecificData'] = [
                        'shareToFeed' => true,
                    ];
                }

                $postData = [
                    'caption'      => $personalizedCaption,
                    'platforms'    => [$platformEntry],
                    'mediaUrls'    => $campaign->media_urls,
                ];

                $zernioResult = $zernio->publishPost($postData);
                $zernioPostId = $zernioResult['post']['_id'] ?? $zernioResult['data']['post']['_id'] ?? null;

                $dispatch->update([
                    'zernio_post_id' => $zernioPostId,
                    'status'         => 'published',
                    'error_message'  => null,
                    'published_at'   => now(),
                ]);
                $retriedCount++;
            } catch (\Throwable $e) {
                $dispatch->update([
                    'status'        => 'failed',
                    'error_message' => $e->getMessage(),
                ]);
                $failedAgain++;
            }
        }

        // Atualizar status da campanha
        $metrics = $campaign->metrics;
        if ($metrics['failed'] === 0) {
            $campaign->update(['status' => 'completed']);
        } else {
            $campaign->update(['status' => 'partial_failure']);
        }

        return response()->json([
            'success' => true,
            'message' => "Reprocessamento concluído: {$retriedCount} enviado(s) com sucesso, {$failedAgain} falharam.",
            'metrics' => $campaign->metrics,
        ]);
    }

    /**
     * Remove / Despublica posts de uma campanha nas redes sociais via Zernio API.
     * Pode remover toda a campanha ou um dispatch específico (caso informado dispatch_id).
     * POST /api/admin/publications/{id}/unpublish
     */
    public function unpublish($id, Request $request, ZernioService $zernio)
    {
        $this->checkAdminPermission();

        $campaign = PublicationCampaign::with(['dispatches.connection.user'])->findOrFail($id);

        $dispatchId = $request->input('dispatch_id');
        $dispatchesToUnpublish = $dispatchId 
            ? $campaign->dispatches->where('id', $dispatchId)
            : $campaign->dispatches;

        // Filtrar apenas dispatches que tenham zernio_post_id e estejam em status que permite remoção
        $eligibleDispatches = $dispatchesToUnpublish->filter(function ($d) {
            return in_array($d->status, ['published', 'queued']) && !empty($d->zernio_post_id);
        });

        if ($eligibleDispatches->isEmpty()) {
            return response()->json([
                'message' => 'Nenhuma publicação ativa ou agendada encontrada para remoção.',
            ], 422);
        }

        $unpublishedCount = 0;
        $cancelledCount = 0;
        $failedCount = 0;
        $manualRequiredCount = 0;
        $manualDispatches = [];

        foreach ($eligibleDispatches as $dispatch) {
            $postId = $dispatch->zernio_post_id;
            $platform = $dispatch->connection?->platform ?? 'desconhecida';

            if ($dispatch->status === 'published') {
                $result = $zernio->unpublishPost($postId, $platform);
                if ($result['success']) {
                    $dispatch->update([
                        'status'        => 'unpublished',
                        'error_message' => null,
                    ]);
                    $unpublishedCount++;
                } else {
                    $rawError = $result['error'] ?? 'Erro desconhecido';
                    $isManualRestricted = in_array(strtolower($platform), ['instagram', 'tiktok'])
                        || str_contains(strtolower($rawError), 'instagram')
                        || str_contains(strtolower($rawError), 'tiktok')
                        || str_contains(strtolower($rawError), 'manually')
                        || str_contains(strtolower($rawError), 'not support');

                    // Tentar obter a URL pública do post na rede social se ainda não temos
                    if (!$dispatch->platform_post_url && $postId) {
                        try {
                            $postInfo = $zernio->getPost($postId);
                            if ($postInfo && !empty($postInfo['platforms'])) {
                                foreach ($postInfo['platforms'] as $pp) {
                                    if (!empty($pp['platformPostUrl'])) {
                                        $dispatch->platform_post_url = $pp['platformPostUrl'];
                                        break;
                                    }
                                }
                            }
                        } catch (\Throwable $pe) {
                            Log::warning("Erro ao consultar URL do post Zernio {$postId}: " . $pe->getMessage());
                        }
                    }

                    if ($isManualRestricted) {
                        $platformName = ucfirst($platform);
                        $friendlyError = "A API do {$platformName} não permite que ferramentas externas apaguem publicações ativas. A exclusão deve ser feita manualmente no aplicativo.";
                        $dispatch->update([
                            'status'            => 'manual_deletion_required',
                            'error_message'     => $friendlyError,
                            'platform_post_url' => $dispatch->platform_post_url,
                        ]);
                        $manualRequiredCount++;

                        $manualDispatches[] = [
                            'id'                           => $dispatch->id,
                            'platform'                     => $platform,
                            'profile_handle'               => $dispatch->connection?->profile_handle,
                            'profile_avatar_url'           => $dispatch->connection?->profile_avatar_url,
                            'user_name'                    => $dispatch->connection?->user?->name,
                            'user_role'                    => $dispatch->connection?->user_role,
                            'platform_post_url'            => $dispatch->platform_post_url,
                            'manual_deletion_confirmed_at' => $dispatch->manual_deletion_confirmed_at?->format('d/m/Y H:i'),
                            'error_message'                => $friendlyError,
                        ];

                        // Notificar o usuário nos canais da plataforma
                        if ($dispatch->connection && $dispatch->connection->user) {
                            try {
                                \App\Services\NotificationService::notify(
                                    $dispatch->connection->user,
                                    'social_manual_deletion_required',
                                    "Ação Necessária: Excluir publicação no {$platformName}",
                                    "A campanha \"{$campaign->title}\" foi despublicada pela administração. Como o {$platformName} não permite deleção automatizada de posts já publicados, solicitamos que você acesse seu perfil no aplicativo para remover a postagem.",
                                    'Redes Sociais',
                                    'high',
                                    [
                                        'url'               => '/escritorio-virtual/redes-sociais',
                                        'campaign_id'       => $campaign->id,
                                        'campaign_title'    => $campaign->title,
                                        'dispatch_id'       => $dispatch->id,
                                        'platform'          => $platform,
                                        'platform_post_url' => $dispatch->platform_post_url,
                                        'buttons'           => [
                                            [
                                                'label' => 'Ver no Histórico',
                                                'url'   => '/escritorio-virtual/redes-sociais',
                                            ],
                                        ],
                                    ],
                                    auth()->id(),
                                    'publication_dispatches',
                                    $dispatch->id
                                );
                            } catch (\Throwable $ne) {
                                Log::warning("Erro ao enviar notificação de exclusão manual: " . $ne->getMessage());
                            }
                        }
                    } else {
                        $dispatch->update([
                            'status'        => 'failed',
                            'error_message' => $rawError,
                        ]);
                        $failedCount++;
                    }
                }
            } elseif ($dispatch->status === 'queued') {
                $cancelled = $zernio->cancelPost($postId);
                if ($cancelled) {
                    $dispatch->update([
                        'status'        => 'cancelled_by_user',
                        'error_message' => null,
                    ]);
                    $cancelledCount++;
                } else {
                    $failedCount++;
                }
            }
        }

        // Recalcular status da campanha
        $freshDispatches = $campaign->dispatches()->get();
        $hasActivePublished = $freshDispatches->where('status', 'published')->isNotEmpty();
        $hasQueued = $freshDispatches->where('status', 'queued')->isNotEmpty();
        $hasManualRequired = $freshDispatches->where('status', 'manual_deletion_required')->isNotEmpty();
        $hasFailed = $freshDispatches->where('status', 'failed')->isNotEmpty();

        if (!$hasActivePublished && !$hasQueued) {
            if ($hasManualRequired) {
                $campaign->update(['status' => 'manual_deletion_pending']);
            } elseif ($freshDispatches->where('status', 'unpublished')->isNotEmpty()) {
                $campaign->update(['status' => 'unpublished']);
            } elseif ($freshDispatches->where('status', 'cancelled_by_user')->isNotEmpty()) {
                $campaign->update(['status' => 'cancelled']);
            }
        } elseif ($manualRequiredCount > 0 || $failedCount > 0) {
            $campaign->update(['status' => 'partial_failure']);
        }

        $allFailedManual = ($unpublishedCount === 0 && $cancelledCount === 0 && $manualRequiredCount > 0);
        $isSuccess = $unpublishedCount > 0 || $cancelledCount > 0;

        if ($allFailedManual) {
            $finalMessage = 'A API do Instagram/TikTok não permite que ferramentas externas apaguem publicações ativas. As notificações foram enviadas aos responsáveis e a postagem foi sinalizada no histórico com as redes pendentes de exclusão manual.';
        } else {
            $msgParts = [];
            if ($unpublishedCount > 0) {
                $msgParts[] = "{$unpublishedCount} publicação(ões) removida(s) das redes sociais";
            }
            if ($cancelledCount > 0) {
                $msgParts[] = "{$cancelledCount} agendamento(s) cancelado(s)";
            }
            if ($manualRequiredCount > 0) {
                $msgParts[] = "{$manualRequiredCount} rede(s) exigem exclusão manual no app (ex: Instagram/TikTok)";
            }
            if ($failedCount > 0) {
                $msgParts[] = "{$failedCount} falha(s) ao tentar remover";
            }
            $finalMessage = implode(', ', $msgParts) . '.';
        }

        $formattedCampaign = [
            'id'               => $campaign->id,
            'title'            => $campaign->title,
            'caption'          => $campaign->caption,
            'media_urls'       => $campaign->media_urls ?? [],
            'target_type'      => $campaign->target_type,
            'placement'        => $campaign->placement ?? 'auto',
            'target_roles'     => $campaign->target_roles ?? [],
            'target_platforms' => $campaign->target_platforms ?? ['all'],
            'scheduled_for'    => $campaign->scheduled_for?->format('d/m/Y H:i'),
            'status'           => $campaign->fresh()->status,
            'created_at'       => $campaign->created_at->format('d/m/Y H:i'),
            'creator'          => $campaign->creator ? ['id' => $campaign->creator->id, 'name' => $campaign->creator->name] : null,
            'metrics'          => $campaign->fresh()->metrics,
            'dispatches'       => $campaign->fresh(['dispatches.connection.user'])->dispatches->map(function ($d) {
                return [
                    'id'                           => $d->id,
                    'connection_id'                => $d->connection_id,
                    'platform'                     => $d->connection?->platform,
                    'profile_handle'               => $d->connection?->profile_handle,
                    'profile_avatar_url'           => $d->connection?->profile_avatar_url,
                    'user_name'                    => $d->connection?->user?->name,
                    'user_role'                    => $d->connection?->user_role,
                    'status'                       => $d->status,
                    'zernio_post_id'               => $d->zernio_post_id,
                    'platform_post_url'            => $d->platform_post_url,
                    'manual_deletion_confirmed_at' => $d->manual_deletion_confirmed_at?->format('d/m/Y H:i'),
                    'error_message'                => $d->error_message,
                    'published_at'                 => $d->published_at?->format('d/m/Y H:i'),
                ];
            }),
        ];

        return response()->json([
            'success'               => $isSuccess,
            'requires_manual'       => $manualRequiredCount > 0,
            'manual_deletion_count' => $manualRequiredCount,
            'manual_dispatches'     => $manualDispatches,
            'message'               => $finalMessage,
            'unpublished_count'     => $unpublishedCount,
            'cancelled_count'       => $cancelledCount,
            'failed_count'          => $failedCount,
            'campaign'              => $formattedCampaign,
            'metrics'               => $campaign->fresh()->metrics,
        ]);
    }

    /**
     * Auxiliar para substituir variáveis dinâmicas na legenda.
     * Suporta {{nome}}, {{handle}}, {{usuario}}, {{artistico}}, {{plataforma}},
     * e {{compositores}} / {{marcar_compositores}} (obtendo o perfil exato do autor na rede de destino).
     */
    protected function interpolateCaption(string $caption, SocialConnection $conn, ?PublicationCampaign $campaign = null): string
    {
        $userName = $conn->user ? ($conn->user->name ?: 'Compositor') : 'Compositor';
        $userHandle = $conn->profile_handle ?: '@usuario';
        $artistico = $conn->user?->artistico ?: $userName;
        $platform = strtolower($conn->platform);

        // Resolver marcação dos compositores especificamente para esta rede social de destino
        $composersTagged = '';
        $composerIds = $campaign?->composer_ids;

        if (!empty($composerIds)) {
            $composers = User::with('activeSocialConnections')->whereIn('id', (array) $composerIds)->get();
            $tags = [];
            foreach ($composers as $comp) {
                $targetHandle = $comp->getSocialHandle($platform)
                    ?: ('@' . \Illuminate\Support\Str::slug($comp->nome_artistico ?: $comp->name, ''));
                $tags[] = $targetHandle;

                // Se a legenda tiver um handle conhecido desse compositor de outra rede social,
                // substitui pelo handle correto para esta rede social de destino
                $allKnownHandles = array_values(array_filter($comp->redes_sociais_array));
                if ($comp->relationLoaded('activeSocialConnections')) {
                    foreach ($comp->activeSocialConnections as $asc) {
                        if (!empty($asc->profile_handle)) {
                            $allKnownHandles[] = $asc->profile_handle;
                        }
                    }
                }
                $allKnownHandles[] = '@' . \Illuminate\Support\Str::slug($comp->nome_artistico ?: $comp->name, '');
                $allKnownHandles = array_unique(array_filter($allKnownHandles));

                foreach ($allKnownHandles as $knownH) {
                    if (!empty($knownH) && $knownH !== $targetHandle && str_contains($caption, $knownH)) {
                        $caption = str_replace($knownH, $targetHandle, $caption);
                    }
                }
            }
            $composersTagged = implode(' ', array_unique($tags));
        } elseif ($conn->user_role === 'compositor' && $conn->user) {
            $composersTagged = $conn->user->getSocialHandle($platform) ?: $userHandle;
        } else {
            $composersTagged = $userHandle;
        }

        return str_replace(
            [
                '{{nome}}',
                '{{handle}}',
                '{{usuario}}',
                '{{artistico}}',
                '{{plataforma}}',
                '{{compositores}}',
                '{{marcar_compositores}}',
            ],
            [
                $userName,
                $userHandle,
                $userHandle,
                $artistico,
                ucfirst($conn->platform),
                $composersTagged,
                $composersTagged,
            ],
            $caption
        );
    }

    /**
     * Retorna lista e contadores de contas elegíveis.
     */
    protected function getEligibleRecipientsData(): array
    {
        $connections = SocialConnection::with('user:id,name,email,profile_photo')
            ->where('status', 'active')
            ->where('auto_publish_enabled', true)
            ->get();

        $stats = [
            'total'       => $connections->count(),
            'compositor'  => $connections->whereIn('user_role', ['compositor'])->count(),
            'promoter'    => $connections->whereIn('user_role', ['promoter', 'empresario', 'manager'])->count(),
            'admin'       => $connections->whereIn('user_role', ['admin'])->count(),
            'superadmin'  => $connections->whereIn('user_role', ['superadmin', 'super-admin'])->count(),
            'by_platform' => [
                'instagram' => $connections->where('platform', 'instagram')->count(),
                'youtube'   => $connections->where('platform', 'youtube')->count(),
                'tiktok'    => $connections->where('platform', 'tiktok')->count(),
                'twitter'   => $connections->whereIn('platform', ['twitter', 'x'])->count(),
                'facebook'  => $connections->where('platform', 'facebook')->count(),
            ],
        ];

        $accounts = $connections->map(function ($conn) {
            return [
                'id'                 => $conn->id,
                'user_id'            => $conn->user_id,
                'user_name'          => $conn->user?->name ?? 'Usuário #' . $conn->user_id,
                'user_email'         => $conn->user?->email,
                'user_role'          => $conn->user_role,
                'platform'           => $conn->platform,
                'profile_handle'     => $conn->profile_handle,
                'profile_avatar_url' => $conn->profile_avatar_url,
                'connected_at'       => $conn->connected_at?->format('d/m/Y'),
            ];
        });

        return [
            'stats'    => $stats,
            'accounts' => $accounts,
        ];
    }
}
