<?php

namespace App\Http\Controllers;

use App\Models\PromotionCampaign;
use App\Models\MusicTrack;
use App\Models\ComposerLandpage;
use App\Models\CampaignTemplate;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class CampaignController extends Controller
{
    /**
     * Exibe a listagem de campanhas de divulgação do usuário (Compositor ou Promoter).
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) return redirect()->route('login');

        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : 'compositor');
        $isCompositor = $activeRole === 'compositor';
        $isPromoter = in_array($activeRole, ['promoter', 'empresario', 'manager'], true)
            || (!$isCompositor && method_exists($user, 'hasRole') && ($user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager')));
        $isAdmin = (method_exists($user, 'isAdmin') && $user->isAdmin()) || in_array($activeRole, ['admin', 'super-admin']);

        if (!$isPromoter && !$isCompositor && !$isAdmin) {
            return redirect()->route('escritorio-virtual')->with('error', 'O menu Minhas Divulgações está disponível apenas para os perfis Promoter e Compositor.');
        }

        $statusFilter = $request->input('status', 'all');
        $typeFilter   = $request->input('type', 'all');

        $query = PromotionCampaign::with(['featuredSong.category', 'arts'])
            ->where('owner_id', $user->id);

        if ($statusFilter === 'trashed' || $statusFilter === 'deleted') {
            $query->onlyTrashed();
        } else if ($statusFilter !== 'all') {
            $query->where('status', $statusFilter);
        }

        if ($typeFilter !== 'all') {
            $query->where('campaign_type', $typeFilter);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('campaign_code', 'like', "%{$search}%")
                  ->orWhere('destination', 'like', "%{$search}%")
                  ->orWhereHas('featuredSong', function($sq) use ($search) {
                      $sq->where('title', 'like', "%{$search}%");
                  });
            });
        }

        $campaigns = $query->orderBy('created_at', 'desc')->paginate(15)->withQueryString();

        // Enriquecer campanhas com dados e imagem 1:1 do TopMídia da música em destaque
        app(\App\Services\CampaignShareService::class)->enrichCampaignsForDashboard($campaigns->getCollection(), $user, $activeRole);

        // Estatísticas Globais das Campanhas do Usuário
        $statsRaw = PromotionCampaign::where('owner_id', $user->id)
            ->selectRaw('
                COUNT(*) as total_campaigns,
                SUM(views_count) as total_views,
                SUM(plays_count) as total_plays,
                SUM(leads_count) as total_leads,
                SUM(licenses_count) as total_licenses
            ')
            ->first();

        $stats = [
            'total_campaigns' => (int) ($statsRaw->total_campaigns ?? 0),
            'total_views'     => (int) ($statsRaw->total_views ?? 0),
            'total_plays'     => (int) ($statsRaw->total_plays ?? 0),
            'total_leads'     => (int) ($statsRaw->total_leads ?? 0),
            'total_licenses'  => (int) ($statsRaw->total_licenses ?? 0),
        ];

        // Carregar Landpage do Usuário para gerar URLs
        $landpage = ComposerLandpage::where('user_id', $user->id)->first();
        $userSlug = $landpage ? $landpage->slug : Str::slug($user->name);

        // Carregar Gêneros Musicais do Usuário para Escolha Randômica no Prompt de IA
        $userGenres = MusicTrack::where('uploaded_by', $user->id)
            ->whereNotNull('category_id')
            ->with('category:id,name')
            ->get()
            ->pluck('category.name')
            ->filter()
            ->unique()
            ->values()
            ->toArray();

        if (empty($userGenres)) {
            $userGenres = ['Sertanejo', 'Forró', 'MPB', 'Pop', 'Samba', 'Vaquejada'];
        }

        // Gêneros disponíveis no repertório do usuário (com contagem de faixas) para criação de campanhas de gênero
        $validTracksQuery = MusicTrack::where('is_active', true)
            ->where('status', 'published')
            ->where(function($q) {
                $q->whereNull('exclusive_license_expiration')
                  ->orWhere('exclusive_license_expiration', '<', now()->startOfDay());
            });

        if (!$isPromoter) {
            $validTracksQuery->where(function($q) use ($user) {
                $q->where('uploaded_by', $user->id)
                  ->orWhereHas('composersPivot', fn($sq) => $sq->where('users.id', $user->id))
                  ->orWhere('composers', 'like', '%"id":' . $user->id . '%')
                  ->orWhere('composers', 'like', '%"id": "' . $user->id . '"%');
            });
        }
        $validTrackIds = $validTracksQuery->pluck('id');

        $directCats = DB::table('music_tracks')
            ->whereIn('id', $validTrackIds)
            ->whereNotNull('category_id')
            ->select('id as track_id', 'category_id');

        $pivotCats = DB::table('music_track_categories')
            ->whereIn('music_track_id', $validTrackIds)
            ->select('music_track_id as track_id', 'music_category_id as category_id');

        $genreCounts = $directCats->union($pivotCats)->get()
            ->groupBy('category_id')
            ->map(fn($g) => $g->count());

        $availableGenres = \App\Models\MusicCategory::where('is_active', true)
            ->whereIn('id', $genreCounts->keys())
            ->get(['id', 'name', 'slug', 'color'])
            ->map(function($cat) use ($genreCounts) {
                $cat->track_count = (int) ($genreCounts[$cat->id] ?? 0);
                return $cat;
            })
            ->sortByDesc('track_count')
            ->values();

        // Se o usuário ainda não tiver músicas publicadas com gênero, traz os principais da plataforma
        if ($availableGenres->isEmpty()) {
            $availableGenres = \App\Models\MusicCategory::where('is_active', true)
                ->whereNull('parent_id')
                ->limit(20)
                ->get(['id', 'name', 'slug', 'color'])
                ->map(function($cat) {
                    $cat->track_count = 0;
                    return $cat;
                });
        }

        $aiArtCreditCost = (int) (\App\Models\Setting::getValue('ai_art_generation_credit_cost', null, 'campanhas') 
            ?? \App\Models\Setting::getValue('ai_art_generation_credit_cost', 1));

        $aiTitleCreditCost = (int) (\App\Models\Setting::getValue('ai_campaign_title_credit_cost', null, 'campanhas') 
            ?? \App\Models\Setting::getValue('ai_campaign_title_credit_cost', 2));

        $trashedCount = PromotionCampaign::onlyTrashed()->where('owner_id', $user->id)->count();

        $statusCounts = [
            'all'    => PromotionCampaign::where('owner_id', $user->id)->count(),
            'active' => PromotionCampaign::where('owner_id', $user->id)->where('status', 'active')->count(),
            'paused' => PromotionCampaign::where('owner_id', $user->id)->where('status', 'paused')->count(),
            'trashed' => $trashedCount,
        ];

        return Inertia::render('DashboardV2/Campanhas/Index', [
            'campaigns'          => $campaigns,
            'stats'              => $stats,
            'userSlug'           => $userSlug,
            'userGenres'         => $userGenres,
            'availableGenres'    => $availableGenres,
            'campaignTemplates'  => CampaignTemplate::active()->get(),
            'filters'            => $request->only(['search', 'status', 'type']),
            'active_role'        => $activeRole,
            'isPromoter'         => $isPromoter,
            'aiArtCreditCost'   => $aiArtCreditCost,
            'aiTitleCreditCost' => $aiTitleCreditCost,
            'trashedCount'       => $trashedCount,
            'statusCounts'       => $statusCounts,
        ]);


    }

    /**
     * Retorna a lista de músicas elegíveis para vinculação (featured_song_id).
     */
    public function selectableMusics(Request $request)
    {
        $user = Auth::user();
        if (!$user) return response()->json([], 401);

        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : 'compositor');
        $isCompositorActive = ($activeRole === 'compositor');
        $isPromoter = in_array($activeRole, ['promoter', 'empresario', 'manager'], true)
            || (!$isCompositorActive && method_exists($user, 'hasRole') && ($user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager')));

        $query = MusicTrack::where('is_active', true)
            ->where('status', 'published')
            ->where(function($q) {
                $q->whereNull('exclusive_license_expiration')
                  ->orWhere('exclusive_license_expiration', '<', now()->startOfDay());
            });

        // Regra de Perfil:
        // - Compositor: enxerga ESTRITAMENTE suas próprias músicas ou de sua coautoria (mesmo realizando busca)
        // - Promoter: enxerga TODAS as músicas ativas e publicadas da plataforma
        if (!$isPromoter) {
            $query->where(function($q) use ($user) {
                $q->where('uploaded_by', $user->id)
                  ->orWhereHas('composersPivot', function($sq) use ($user) {
                      $sq->where('users.id', $user->id);
                  })
                  ->orWhere('composers', 'like', '%"id":' . $user->id . '%')
                  ->orWhere('composers', 'like', '%"id": "' . $user->id . '"%');
            });
        }

        $search = trim($request->input('q', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('lyrics', 'like', "%{$search}%");
            });
        }

        $musics = $query->with('category:id,name')
            ->select('id', 'title', 'category_id', 'audio_file', 'pre_guia_file', 'file_path', 'cover_image', 'composers', 'uploaded_by', 'is_active', 'status', 'exclusive_license_expiration', 'has_exclusive_license')
            ->orderBy('title', 'asc')
            ->paginate(30);

        $filteredCollection = $musics->getCollection()->reject(function($track) {
            return !$track->isEligibleForPublicDisplay();
        })->values();
        $musics->setCollection($filteredCollection);

        return response()->json($musics);
    }

    /**
     * Salva uma nova campanha de divulgação.
     */
    public function store(Request $request)
    {
        $user = Auth::user();
        if (!$user) return response()->json(['error' => 'Não autorizado'], 401);

        $request->validate([
            'title'            => 'required|string|max:255',
            'destination'      => 'nullable|string|max:100',
            'campaign_type'    => 'required|string|in:vitrine,song,promoter,genres',
            'featured_song_id' => 'nullable|exists:music_tracks,id',
            'genre_ids'        => 'nullable|array',
            'genre_ids.*'      => 'integer|exists:music_categories,id',
        ]);

        // Derivar target_type do campaign_type para retrocompatibilidade
        $campaignType = $request->campaign_type;
        $targetType   = match($campaignType) {
            'song'     => 'SONG',
            'genres'   => 'GENRES',
            'promoter' => 'PROFILE', // URL base é a mesma, tipo identificado pelo campaign_type
            default    => 'PROFILE', // vitrine
        };

        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : 'compositor');
        $isCompositorActive = ($activeRole === 'compositor');
        $isPromoter = in_array($activeRole, ['promoter', 'empresario', 'manager'], true)
            || (!$isCompositorActive && method_exists($user, 'hasRole') && ($user->hasRole('promoter') || $user->hasRole('empresario') || $user->hasRole('manager')));

        $featuredSongId = $request->featured_song_id;

        // Validação específica para cada objetivo de campanha
        if ($campaignType === 'song' && !$featuredSongId) {
            return back()->withErrors(['featured_song_id' => 'Selecione uma música em destaque para a campanha.']);
        }

        $genreIds = null;
        if ($campaignType === 'genres') {
            $genreIds = array_values(array_unique(array_filter(array_map('intval', (array) $request->genre_ids))));
            if (empty($genreIds)) {
                return back()->withErrors(['genre_ids' => 'Selecione pelo menos um gênero musical para a campanha.']);
            }
        }

        // Validação de acesso à música selecionada
        if ($featuredSongId) {
            $song = MusicTrack::find($featuredSongId);
            if (!$song) {
                return back()->withErrors(['featured_song_id' => 'Música não encontrada.']);
            }

            if (!$song->isEligibleForPublicDisplay()) {
                return back()->withErrors(['featured_song_id' => 'Esta música não está disponível para divulgação pois não está publicada ou possui pendências impeditivas.']);
            }

            // Se for compositor, garante que a música pertence ao compositor (upload ou coautoria)
            if (!$isPromoter) {
                $isOwnerOrComposer = $song->uploaded_by === $user->id
                    || $song->composersPivot()->where('users.id', $user->id)->exists()
                    || (is_string($song->composers) && (
                        str_contains($song->composers, '"id":' . $user->id) ||
                        str_contains($song->composers, '"id": "' . $user->id . '"')
                    ));

                if (!$isOwnerOrComposer) {
                    return back()->withErrors(['featured_song_id' => 'Você só pode selecionar músicas do seu próprio repertório.']);
                }
            }
        }

        $landpage = ComposerLandpage::where('user_id', $user->id)->first();
        $userSlug = $landpage ? $landpage->slug : \Illuminate\Support\Str::slug($user->name);

        $campaignCode = PromotionCampaign::generateUniqueCode(6);
        $publicUrl    = PromotionCampaign::buildPublicUrl($userSlug, $campaignCode);

        $campaign = PromotionCampaign::create([
            'owner_type'       => $isPromoter ? 'PROMOTER' : 'COMPOSER',
            'owner_id'         => $user->id,
            'title'            => trim($request->title),
            'target_type'      => $targetType,
            'campaign_type'    => $campaignType,
            'target_id'        => $userSlug,
            'featured_song_id' => $featuredSongId,
            'genre_ids'        => $genreIds,
            'destination'      => $request->destination ?: 'Direto',
            'campaign_code'    => $campaignCode,
            'public_url'       => $publicUrl,
            'status'           => 'active',
        ]);

        return redirect()->route('escritorio-virtual.campanhas.index')->with('success', 'Campanha criada com sucesso!');
    }

    /**
     * Alterna o status (ativar/pausar) de uma campanha.
     */
    public function toggleStatus($id)
    {
        $user = Auth::user();
        $campaign = PromotionCampaign::where('owner_id', $user->id)->findOrFail($id);

        $newStatus = $campaign->status === 'active' ? 'paused' : 'active';
        $campaign->update(['status' => $newStatus]);

        return back()->with('success', "Campanha {$campaign->campaign_code} " . ($newStatus === 'active' ? 'ativada' : 'pausada') . ' com sucesso.');
    }

    /**
     * Remove fisicamente os arquivos de arte armazenados no disco local para uma campanha.
     */
    protected function cleanupCampaignArtFiles(PromotionCampaign $campaign): void
    {
        $urls = $campaign->arts->pluck('art_url')->filter()->all();
        if (!empty($campaign->generated_art_url)) {
            $urls[] = $campaign->generated_art_url;
        }

        foreach (array_unique($urls) as $artUrl) {
            try {
                if (is_string($artUrl) && str_contains($artUrl, '/storage/')) {
                    $path = parse_url($artUrl, PHP_URL_PATH) ?: '';
                    $relativePath = ltrim(str_replace('/storage/', '', $path), '/');
                    if ($relativePath !== '' && !str_contains($relativePath, '..')) {
                        $localFile = storage_path("app/public/{$relativePath}");
                        if (is_file($localFile)) {
                            @unlink($localFile);
                        }
                        $shareRelative = \App\Services\ImageBrandingService::computeShareRelativePath($relativePath);
                        $shareLocalFile = storage_path("app/public/{$shareRelative}");
                        if (is_file($shareLocalFile)) {
                            @unlink($shareLocalFile);
                        }
                    }
                }
            } catch (\Exception $e) {
                Log::warning('[CampaignController] Erro ao deletar arquivo de arte física na exclusão permanente.', [
                    'campaign_id' => $campaign->id,
                    'error'       => $e->getMessage(),
                ]);
            }
        }
    }

    /**
     * Remove uma campanha via SoftDelete (movendo para a lixeira) ou exclui permanentemente quando na lixeira.
     */
    public function destroy(Request $request, $id)
    {
        $user = Auth::user();
        $permanent = $request->boolean('permanent');

        if ($permanent) {
            $campaign = PromotionCampaign::onlyTrashed()
                ->with('arts')
                ->where('owner_id', $user->id)
                ->findOrFail($id);

            $title = $campaign->title;
            $this->cleanupCampaignArtFiles($campaign);
            $campaign->forceDelete();

            return redirect()->route('escritorio-virtual.campanhas.index', ['status' => 'trashed'])
                ->with('success', "Campanha \"{$title}\" excluída permanentemente com sucesso.");
        }

        $campaign = PromotionCampaign::where('owner_id', $user->id)->findOrFail($id);
        $title = $campaign->title;

        $campaign->update(['status' => 'paused']);
        $campaign->delete();

        return back()->with('success', "Campanha \"{$title}\" movida para a lixeira com sucesso.");
    }

    /**
     * Remove múltiplas campanhas selecionadas (move para a lixeira ou exclui permanentemente na lixeira).
     */
    public function bulkDestroy(Request $request)
    {
        $user = Auth::user();

        $validated = $request->validate([
            'ids'       => 'required|array|min:1',
            'ids.*'     => 'integer',
            'permanent' => 'nullable|boolean',
        ]);

        $ids = array_values(array_unique($validated['ids']));
        $permanent = $request->boolean('permanent');

        if ($permanent) {
            $campaigns = PromotionCampaign::onlyTrashed()
                ->with('arts')
                ->where('owner_id', $user->id)
                ->whereIn('id', $ids)
                ->get();

            if ($campaigns->isEmpty()) {
                return redirect()->route('escritorio-virtual.campanhas.index', ['status' => 'trashed'])
                    ->with('error', 'Nenhuma campanha elegível encontrada na lixeira para exclusão permanente.');
            }

            $deletedCount = 0;
            foreach ($campaigns as $campaign) {
                $this->cleanupCampaignArtFiles($campaign);
                $campaign->forceDelete();
                $deletedCount++;
            }

            $message = $deletedCount === 1
                ? '1 campanha excluída permanentemente com sucesso.'
                : "{$deletedCount} campanhas excluídas permanentemente com sucesso.";

            return redirect()->route('escritorio-virtual.campanhas.index', ['status' => 'trashed'])
                ->with('success', $message);
        }

        $campaigns = PromotionCampaign::where('owner_id', $user->id)
            ->whereIn('id', $ids)
            ->get();

        if ($campaigns->isEmpty()) {
            return back()->with('error', 'Nenhuma campanha encontrada para exclusão.');
        }

        $deletedCount = 0;
        foreach ($campaigns as $campaign) {
            $campaign->update(['status' => 'paused']);
            $campaign->delete();
            $deletedCount++;
        }

        $message = $deletedCount === 1
            ? '1 campanha movida para a lixeira com sucesso.'
            : "{$deletedCount} campanhas movidas para a lixeira com sucesso.";

        return back()->with('success', $message);
    }

    /**
     * Restaura múltiplas campanhas selecionadas da lixeira.
     */
    public function bulkRestore(Request $request)
    {
        $user = Auth::user();

        $validated = $request->validate([
            'ids'   => 'required|array|min:1',
            'ids.*' => 'integer',
        ]);

        $ids = array_values(array_unique($validated['ids']));

        $campaigns = PromotionCampaign::onlyTrashed()
            ->where('owner_id', $user->id)
            ->whereIn('id', $ids)
            ->get();

        if ($campaigns->isEmpty()) {
            return redirect()->route('escritorio-virtual.campanhas.index', ['status' => 'trashed'])
                ->with('error', 'Nenhuma campanha encontrada na lixeira para restauração.');
        }

        $restoredCount = 0;
        foreach ($campaigns as $campaign) {
            $campaign->restore();
            $campaign->update(['status' => 'active']);
            $restoredCount++;
        }

        $message = $restoredCount === 1
            ? '1 campanha restaurada com sucesso! Acesse "Todas" ou "Ativas" para vê-la.'
            : "{$restoredCount} campanhas restauradas com sucesso! Acesse \"Todas\" ou \"Ativas\" para vê-las.";

        return redirect()->route('escritorio-virtual.campanhas.index', ['status' => 'trashed'])
            ->with('success', $message);
    }

    /**
     * Atualiza e persiste a mensagem personalizada de compartilhamento de uma campanha.
     * Não permite adicionar URLs ou padrões de domínio na mensagem, pois a URL oficial da campanha é concatenada automaticamente.
     */
    public function updateShareMessage(Request $request, $id)
    {
        $user = Auth::user();
        $campaign = PromotionCampaign::where('owner_id', $user->id)->findOrFail($id);

        $validated = $request->validate([
            'share_message' => ['nullable', 'string', 'max:1500'],
        ]);

        $rawMessage = $validated['share_message'] ?? '';
        $trimmed = trim(preg_replace("/\r\n|\r/", "\n", (string) $rawMessage));

        if ($trimmed !== '' && PromotionCampaign::containsUrl($trimmed)) {
            return response()->json([
                'success' => false,
                'message' => PromotionCampaign::URL_FORBIDDEN_MESSAGE,
                'errors'  => [
                    'share_message' => [PromotionCampaign::URL_FORBIDDEN_MESSAGE],
                ],
            ], 422);
        }

        $campaign->update([
            'share_message' => $trimmed !== '' ? $trimmed : null,
        ]);

        return response()->json([
            'success'       => true,
            'share_message' => $campaign->share_message,
            'message'       => 'Mensagem da campanha salva com sucesso!',
        ]);
    }

    /**
     * Duplica/Copia o escopo de uma campanha (ativa, pausada ou excluída) para criar uma nova campanha ativa.
     */
    public function duplicate($id)
    {
        $user = Auth::user();
        $original = PromotionCampaign::withTrashed()
            ->where('owner_id', $user->id)
            ->findOrFail($id);

        $landpage = ComposerLandpage::where('user_id', $user->id)->first();
        $userSlug = $landpage ? $landpage->slug : \Illuminate\Support\Str::slug($user->name);

        $campaignCode = PromotionCampaign::generateUniqueCode(6);
        $publicUrl    = PromotionCampaign::buildPublicUrl($userSlug, $campaignCode);

        $newTitle = $original->title;
        if (!str_contains($newTitle, '(Cópia)')) {
            $newTitle .= ' (Cópia)';
        }

        $newCampaign = PromotionCampaign::create([
            'owner_type'       => $original->owner_type,
            'owner_id'         => $user->id,
            'title'            => $newTitle,
            'target_type'      => $original->target_type,
            'campaign_type'    => $original->campaign_type ?: ($original->target_type === 'SONG' ? 'song' : 'vitrine'),
            'target_id'        => $original->target_id ?: $userSlug,
            'featured_song_id' => $original->featured_song_id,
            'genre_ids'        => $original->genre_ids,
            'destination'      => $original->destination ?: 'Direto',
            'campaign_code'    => $campaignCode,
            'public_url'       => $publicUrl,
            'share_message'    => $original->share_message,
            'status'           => 'active',
        ]);


        return redirect()->route('escritorio-virtual.campanhas.index', ['status' => 'all'])
            ->with('success', "Nova campanha \"{$newCampaign->title}\" criada a partir do escopo da campanha copiada!");
    }

    /**
     * Retorna os detalhes de audições e métricas de reprodução de uma campanha.
     */
    public function details($id)
    {
        $user = Auth::user();
        $campaign = PromotionCampaign::withTrashed()
            ->where('owner_id', $user->id)
            ->with(['featuredSong'])
            ->findOrFail($id);

        $isPromoter = ($campaign->campaign_type === 'promoter');

        // Timeline de atividade diária desde a criação da campanha até a data atual
        $startDate = $campaign->created_at ? $campaign->created_at->copy()->startOfDay() : now()->subDays(6)->startOfDay();
        $endDate   = now()->endOfDay();

        // Buscar eventos registrados da campanha
        $events = \App\Models\CampaignEvent::where('campaign_id', $campaign->id)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->get();

        $dailyViews = [];
        $dailyLeads = [];

        foreach ($events as $event) {
            $dayKey = $event->created_at->format('Y-m-d');
            if (in_array($event->event_type, ['view', 'campaign_view'])) {
                $dailyViews[$dayKey] = ($dailyViews[$dayKey] ?? 0) + 1;
            } elseif (in_array($event->event_type, ['lead', 'promoter_signup'])) {
                $dailyLeads[$dayKey] = ($dailyLeads[$dayKey] ?? 0) + 1;
            }
        }

        // Se houver views_count ou leads_count na campanha sem eventos detalhados, distribuir no dia de criação
        $totalRecordedViews = array_sum($dailyViews);
        if ($campaign->views_count > $totalRecordedViews) {
            $diff = $campaign->views_count - $totalRecordedViews;
            $creationDay = $startDate->format('Y-m-d');
            $dailyViews[$creationDay] = ($dailyViews[$creationDay] ?? 0) + $diff;
        }

        $totalRecordedLeads = array_sum($dailyLeads);
        if ($campaign->leads_count > $totalRecordedLeads) {
            $diff = $campaign->leads_count - $totalRecordedLeads;
            $creationDay = $startDate->format('Y-m-d');
            $dailyLeads[$creationDay] = ($dailyLeads[$creationDay] ?? 0) + $diff;
        }

        // Montar a série cronológica dia a dia desde a criação da campanha
        $timeline = [];
        $current = $startDate->copy();
        $cumulativeViews = 0;
        $cumulativeLeads = 0;

        while ($current->lte($endDate)) {
            $dayKey = $current->format('Y-m-d');
            $v = $dailyViews[$dayKey] ?? 0;
            $l = $dailyLeads[$dayKey] ?? 0;
            $cumulativeViews += $v;
            $cumulativeLeads += $l;

            $timeline[] = [
                'date'             => $current->format('d/m'),
                'full_date'        => $current->format('d/m/Y'),
                'views'            => $v,
                'cumulative_views' => $cumulativeViews,
                'leads'            => $l,
                'cumulative_leads' => $cumulativeLeads,
            ];

            $current->addDay();
        }

        $plays = [];
        if (!$isPromoter) {
            // Buscar histórico de audições registradas na campanha (Vitrine / Música)
            $plays = \App\Models\TrackPlay::where(function($q) use ($campaign) {
                    $q->where('campaign_id', $campaign->id);
                    if ($campaign->target_type === 'PROFILE' || !$campaign->featured_song_id) {
                        $q->orWhere('page_owner_id', $campaign->owner_id);
                    } else {
                        $q->orWhere(function($sub) use ($campaign) {
                            $sub->where('music_track_id', $campaign->featured_song_id)
                                ->where('page_owner_id', $campaign->owner_id);
                        });
                    }
                })
                ->with(['musicTrack', 'listener:id,name'])
                ->orderBy('created_at', 'desc')
                ->get()
                ->map(function($play) {
                    $music = $play->musicTrack;
                    return [
                        'id'               => $play->id,
                        'music_id'         => $play->music_track_id,
                        'music_title'      => $music?->title ?? 'Música Desconhecida',
                        'cover_image'      => $music?->cover_image_url ?? ($music?->cover_image ? (str_starts_with($music->cover_image, 'http') ? $music->cover_image : asset('storage/' . $music->cover_image)) : null),
                        'audio_url'        => $music?->audio_file_url ?? ($music?->audio_file ? asset('storage/' . $music->audio_file) : null),
                        'listener_name'    => $play->listener?->name ?? 'Ouvinte Anônimo',
                        'audition_mode'    => $play->audition_mode ?: '15s',
                        'duration_seconds' => (int) $play->duration_seconds,
                        'is_complete'      => (bool) $play->is_complete,
                        'created_at'       => $play->created_at->format('d/m/Y H:i'),
                    ];
                });
        }

        return response()->json([
            'success'     => true,
            'campaign'    => $campaign,
            'plays'       => $plays,
            'timeline'    => $timeline,
            'is_promoter' => $isPromoter,
        ]);
    }


    /**
     * Restaura uma campanha excluída da lixeira.
     */
    public function restore($id)
    {
        $user = Auth::user();
        $campaign = PromotionCampaign::onlyTrashed()
            ->where('owner_id', $user->id)
            ->findOrFail($id);

        $campaign->restore();
        $campaign->update(['status' => 'active']);

        // Redireciona de volta para a lixeira (agora sem o item restaurado)
        return redirect()->route('escritorio-virtual.campanhas.index', ['status' => 'trashed'])
            ->with('success', "Campanha \"{$campaign->title}\" restaurada com sucesso! Acesse \"Todas\" ou \"Ativas\" para vê-la.");
    }

    /**
     * Gera sugestões estratégicas de títulos de campanha usando IA.
     */
    public function generateTitles(Request $request, \App\Services\AIService $aiService)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Não autorizado'], 401);
        }

        $request->validate([
            'campaign_type'    => 'required|string|in:vitrine,song,promoter,genres',
            'destination'      => 'nullable|string|max:100',
            'featured_song_id' => 'nullable|exists:music_tracks,id',
            'genre_ids'        => 'nullable|array',
            'genre_ids.*'      => 'integer|exists:music_categories,id',
        ]);

        $campaignType   = $request->input('campaign_type', 'promoter');
        $destination    = $request->input('destination', 'Instagram');
        $featuredSongId = $request->input('featured_song_id');
        $genreIds       = (array) $request->input('genre_ids', []);

        $artistName = $user->nome_artistico ?: $user->name ?: 'Compositor';

        $songTitle = null;
        if ($featuredSongId) {
            $song = MusicTrack::find($featuredSongId);
            if ($song && $song->isEligibleForPublicDisplay()) {
                $songTitle = $song->title;
            } elseif ($song) {
                return back()->withErrors(['featured_song_id' => 'Esta música não está disponível para divulgação pois não está publicada ou possui pendências impeditivas.']);
            }
        }

        $userGenres = [];
        if (!empty($genreIds)) {
            $userGenres = \App\Models\MusicCategory::whereIn('id', $genreIds)->pluck('name')->toArray();
        }

        if (empty($userGenres)) {
            $userGenres = MusicTrack::where('uploaded_by', $user->id)
                ->whereNotNull('category_id')
                ->with('category:id,name')
                ->get()
                ->pluck('category.name')
                ->filter()
                ->unique()
                ->values()
                ->toArray();
        }

        $cost = (int) (\App\Models\Setting::getValue('ai_campaign_title_credit_cost', null, 'campanhas') 
            ?? \App\Models\Setting::getValue('ai_campaign_title_credit_cost', 2));

        if ($user->credits < $cost) {
            return response()->json([
                'success'          => false,
                'error'            => "Saldo insuficiente. Você possui {$user->credits} crédito(s) e a geração de títulos por IA requer {$cost} crédito(s).",
                'user_credits'     => $user->credits,
                'required_credits' => $cost,
            ], 422);
        }

        try {
            $result = $aiService->generateCampaignTitleSuggestions($campaignType, [
                'artist_name' => $artistName,
                'destination' => $destination,
                'song_title'  => $songTitle,
                'genres'      => $userGenres,
            ]);


            if ($cost > 0) {
                $user->decrement('credits', $cost);
                $user->update(['credits_updated_at' => now()]);
            }

            return response()->json([
                'success'          => true,
                'data'             => $result,
                'user_credits'     => $user->fresh()->credits,
                'required_credits' => $cost,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('[CampaignController@generateTitles] Erro ao gerar títulos:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'error'   => 'Não foi possível gerar sugestões de títulos no momento. Tente novamente mais tarde.',
            ], 500);
        }
    }


    /**
     * Gera a imagem da arte para a campanha via IA (OpenRouter FLUX / Gemini)
     * e aplica a marca da compositor.top + QR Code. Abate o custo em créditos configurado nas Settings.
     */

    public function generateArt($id, Request $request, \App\Services\AIService $aiService)
    {
        $user = Auth::user();
        $campaign = PromotionCampaign::with('featuredSong.category')
            ->where('owner_id', $user->id)
            ->findOrFail($id);

        $cost = (int) (\App\Models\Setting::getValue('ai_art_generation_credit_cost', null, 'campanhas') 
            ?? \App\Models\Setting::getValue('ai_art_generation_credit_cost', 1));

        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'error'   => "Saldo insuficiente. Você possui {$user->credits} crédito(s) e a geração de arte por IA requer {$cost} crédito(s).",
                'user_credits' => $user->credits,
                'required_credits' => $cost,
            ], 422);
        }

        $aspectRatio = $request->input('aspect_ratio', '1:1');
        $includeProfilePhoto = $campaign->campaign_type === 'promoter' ? false : $request->boolean('include_profile_photo', false);
        $musicalAtmospheres = (array) $request->input('musical_atmospheres', []);
        $visualPalettes = (array) $request->input('visual_palettes', []);
        $customPrompt = $request->input('custom_prompt');
        $customImages = (array) $request->input('custom_images', []);
        $templateId = $request->input('template_id');


        $safetyCheck = \App\Services\PromptSafetyValidator::validate($customPrompt);
        if (!$safetyCheck['is_safe']) {
            return response()->json([
                'success' => false,
                'error'   => $safetyCheck['reason']
            ], 422);
        }

        try {
            $userGenres = MusicTrack::where('uploaded_by', $user->id)
                ->whereNotNull('category_id')
                ->with('category:id,name')
                ->get()
                ->pluck('category.name')
                ->filter()
                ->unique()
                ->values()
                ->toArray();

            $artUrl = $aiService->generateCampaignArt(
                $campaign,
                $user,
                $userGenres,
                $aspectRatio,
                $includeProfilePhoto,
                $musicalAtmospheres,
                $visualPalettes,
                null,
                $customPrompt,
                $customImages,
                $templateId
            );

            // Abater os créditos do usuário
            if ($cost > 0) {
                $user->decrement('credits', $cost);
                $user->update(['credits_updated_at' => now()]);
            }

            $artsHistory = $campaign->arts()->get();

            return response()->json([
                'success' => true,
                'art_url' => $artUrl,
                'arts_history' => $artsHistory,
                'user_credits' => $user->fresh()->credits,
                'message' => 'Arte da campanha gerada com sucesso!',
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('[CampaignController] Erro ao gerar arte da campanha.', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'error'   => $e->getMessage() ?: 'Falha ao gerar a arte com IA.',
            ], 500);
        }
    }
    /**
     * Edita/corrige uma arte existente via IA, sem aplicar branding pós-processado.
     */
    public function editArt($id, Request $request, \App\Services\AIService $aiService)
    {
        $user = Auth::user();
        $campaign = PromotionCampaign::where('owner_id', $user->id)->findOrFail($id);

        $cost = (int) (\App\Models\Setting::getValue('ai_art_generation_credit_cost', null, 'campanhas') 
            ?? \App\Models\Setting::getValue('ai_art_generation_credit_cost', 1));

        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'error'   => "Saldo insuficiente. Você possui {$user->credits} crédito(s) e a edição de arte por IA requer {$cost} crédito(s).",
            ], 422);
        }

        $existingArtUrl = $request->input('existing_art_url');
        $editPrompt     = trim($request->input('edit_prompt', ''));
        $templateId     = $request->input('template_id');

        $safetyCheck = \App\Services\PromptSafetyValidator::validate($editPrompt);
        if (!$safetyCheck['is_safe']) {
            return response()->json([
                'success' => false,
                'error'   => $safetyCheck['reason']
            ], 422);
        }

        $isPromptLivre  = false;

        if (!empty($existingArtUrl)) {
            $artRecord = \App\Models\CampaignArt::where('campaign_id', $campaign->id)
                ->where('art_url', $existingArtUrl)
                ->first();

            if ($artRecord) {
                if (is_null($artRecord->template_id)) {
                    $isPromptLivre = true;
                    $templateId = null;
                } else {
                    $templateId = $artRecord->template_id;
                }
            }
        }

        $template = ($isPromptLivre || !$templateId)
            ? null
            : \App\Models\CampaignTemplate::find($templateId);

        if (empty($existingArtUrl)) {
            return response()->json(['success' => false, 'error' => 'A URL da arte atual é obrigatória.'], 422);
        }
        if (empty($editPrompt)) {
            return response()->json(['success' => false, 'error' => 'O prompt de edição não pode ser vazio.'], 422);
        }

        try {
            $artUrl = $aiService->editCampaignArt($campaign, $existingArtUrl, $editPrompt, $template);

            if ($cost > 0) {
                $user->decrement('credits', $cost);
                $user->update(['credits_updated_at' => now()]);
            }

            $artsHistory = $campaign->arts()->get();

            return response()->json([
                'success'      => true,
                'art_url'      => $artUrl,
                'arts_history' => $artsHistory,
                'user_credits' => $user->fresh()->credits,
                'message'      => 'Arte editada com sucesso!',
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('[CampaignController] Erro ao editar arte.', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'error'   => $e->getMessage() ?: 'Falha ao editar a arte com IA.',
            ], 500);
        }
    }

    /**
     * Remove uma arte do histórico da campanha e exclui o arquivo físico.
     */
    public function destroyArt($campaignId, $artId)
    {
        $user = Auth::user();
        $campaign = PromotionCampaign::where('owner_id', $user->id)->findOrFail($campaignId);
        $art = $campaign->arts()->findOrFail($artId);

        // Tentar apagar o arquivo físico da imagem
        try {
            $artUrl = $art->art_url;
            if (str_contains($artUrl, '/storage/')) {
                $relativePath = ltrim(str_replace('/storage/', '', parse_url($artUrl, PHP_URL_PATH)), '/');
                $localFile = storage_path("app/public/{$relativePath}");
                if (file_exists($localFile)) {
                    @unlink($localFile);
                }
                $shareRelative = \App\Services\ImageBrandingService::computeShareRelativePath($relativePath);
                $shareLocalFile = storage_path("app/public/{$shareRelative}");
                if (is_file($shareLocalFile)) {
                    @unlink($shareLocalFile);
                }
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning('[CampaignController] Erro ao deletar arquivo de arte física.', ['error' => $e->getMessage()]);
        }

        $isMainArt = ($campaign->generated_art_url === $art->art_url);

        // Deletar o registro no banco
        $art->delete();

        // Se era a arte principal da campanha, atualizar para a mais recente restante ou null
        if ($isMainArt) {
            $nextArt = $campaign->arts()->latest()->first();
            $campaign->update(['generated_art_url' => $nextArt?->art_url]);
        }

        $artsHistory = $campaign->arts()->get();

        return response()->json([
            'success'           => true,
            'message'           => 'Arte excluída com sucesso!',
            'arts_history'      => $artsHistory,
            'generated_art_url' => $campaign->fresh()->generated_art_url,
        ]);
    }

    /**
     * Salva a imagem 1:1 renderizada do TopMídia da música em destaque da campanha
     * para uso no compartilhamento (Open Graph / WhatsApp) quando o usuário não gerou arte própria.
     */
    public function uploadTopMidiaShareImage(Request $request, $id)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $campaign = PromotionCampaign::where('owner_id', $user->id)
            ->with('featuredSong')
            ->findOrFail($id);

        if (!$campaign->featuredSong) {
            return response()->json([
                'success' => false,
                'error'   => 'Esta campanha não possui música em destaque vinculada.',
            ], 422);
        }

        $request->validate([
            'image' => 'required|file|image|mimes:jpeg,jpg,png,webp|max:5120',
        ]);

        $activeRole = session('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        $file = $request->file('image');
        $shareService = app(\App\Services\CampaignShareService::class);
        $usePromoter = $shareService->shouldUsePromoterTopMidiaImage(
            $campaign,
            $campaign->featuredSong,
            $user->id,
            $activeRole
        );

        $saved = $shareService->saveTopMidia1x1Image(
            $campaign->featuredSong,
            $file->getRealPath(),
            $user->id,
            $usePromoter ? 'promoter' : null
        );

        if (!$saved) {
            return response()->json([
                'success' => false,
                'error'   => 'Não foi possível processar e salvar a imagem 1:1 do TopMídia.',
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
}
