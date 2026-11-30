<?php
namespace App\Http\Controllers\Dashboard;

use Inertia\Inertia;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\MusicCategory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use App\Models\Setting;
use App\Models\Transaction;
use App\Services\Audio\AudioPreviewService;
use App\Services\ImageBrandingService;
use App\Services\ImageThumbnailService;
use Illuminate\Support\Str;

class MusicController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            $user = auth()->user();
            if ($user) {
                $activeRole = session('active_role') 
                    ?? $request->cookie('active_role') 
                    ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

                if (!in_array($activeRole, ['compositor', 'super-admin', 'admin'])) {
                    abort(403, 'Você não tem permissão para acessar a área de músicas.');
                }
            }
            return $next($request);
        });
    }

    /**
     * Exibe a listagem de músicas do usuário.
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        
        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        $query = MusicTrack::with(['category', 'categories'])
            ->where(function($query) use ($user) {
                $query->where('uploaded_by', $user->id)
                      ->orWhereHas('composersPivot', function($q) use ($user) {
                          $q->where('users.id', $user->id);
                      })
                      ->orWhereHas('shareProposalPending.approvals', function($q) use ($user) {
                          $q->where('user_id', $user->id);
                      });
            });

        // Filtros
        if ($request->filled('q')) {
            $query->where('title', 'like', '%' . $request->q . '%');
        }

        if ($request->filled('category')) {
            $query->where('category_id', $request->category);
        }

        if ($request->filled('composer')) {
            $composerFilter = trim($request->composer);
            $matchingComposer = User::where(function($q) use ($composerFilter) {
                    $q->where('name', $composerFilter)
                      ->orWhere('nome_artistico', $composerFilter);
                })->first();

            $query->where(function($q) use ($composerFilter, $matchingComposer) {
                $q->where('composers', 'like', '%' . $composerFilter . '%')
                  ->orWhere('partners', 'like', '%' . $composerFilter . '%')
                  ->orWhereHas('uploader', function($u) use ($composerFilter) {
                      $u->where('name', 'like', '%' . $composerFilter . '%')
                        ->orWhere('nome_artistico', 'like', '%' . $composerFilter . '%');
                  })
                  ->orWhereHas('composersPivot', function($p) use ($composerFilter) {
                      $p->where('users.name', 'like', '%' . $composerFilter . '%')
                        ->orWhere('users.nome_artistico', 'like', '%' . $composerFilter . '%');
                  });

                if ($matchingComposer) {
                    $q->orWhere('uploaded_by', $matchingComposer->id)
                      ->orWhere('composers', 'like', '%"id":' . $matchingComposer->id . '%')
                      ->orWhere('composers', 'like', '%"id": "' . $matchingComposer->id . '"%')
                      ->orWhere('composers', 'like', '%"id": ' . $matchingComposer->id . '%')
                      ->orWhereHas('composersPivot', function($p) use ($matchingComposer) {
                          $p->where('users.id', $matchingComposer->id);
                      });
                }
            });
        }

        if ($request->filled('status')) {
            if ($request->status === 'chorus_review') {
                $query->where('needs_chorus_review', true);
            } else {
                $query->where('status', $request->status);
            }
        } else {
            // Por padrão, exibir todas as faixas do compositor
        }

        if ($request->filled('filter_chorus_review')) {
            $val = $request->filter_chorus_review;
            if ($val === 'yes' || $val === '1' || $val === 'true') {
                $query->where('needs_chorus_review', true);
            } elseif ($val === 'no' || $val === '0' || $val === 'false') {
                $query->where('needs_chorus_review', false);
            }
        }

        $musicas = $query->orderBy('created_at', 'desc')->paginate(12)->withQueryString();

        // Marca quais músicas já possuem licença ativa
        $musicIds = $musicas->pluck('id');
        $licensedIds = \Illuminate\Support\Facades\DB::table('contratos')
            ->join('music_track_payments', 'contratos.pagamento_id', '=', 'music_track_payments.payment_id')
            ->whereIn('music_track_payments.music_track_id', $musicIds)
            ->whereNull('contratos.deleted_at')
            ->pluck('music_track_payments.music_track_id')
            ->unique()
            ->toArray();

        // Extrai a lista de todos os compositores parceiros presentes nas músicas do usuário
        $allUserTracks = MusicTrack::where(function($query) use ($user) {
                $query->where('uploaded_by', $user->id)
                      ->orWhereHas('composersPivot', function($q) use ($user) {
                          $q->where('users.id', $user->id);
                      });
            })->get(['id', 'composers', 'partners', 'uploaded_by']);

        // Mapeia todos os IDs de usuários registrados envolvidos para obter sempre dados atualizados
        $composerUserIds = collect();
        foreach ($allUserTracks as $track) {
            if (!empty($track->composers) && is_array($track->composers)) {
                foreach ($track->composers as $c) {
                    if (is_array($c) && !empty($c['id'])) {
                        $composerUserIds->push((int)$c['id']);
                    }
                }
            }
        }
        foreach ($musicas->getCollection() as $m) {
            if (!empty($m->composers) && is_array($m->composers)) {
                foreach ($m->composers as $c) {
                    if (is_array($c) && !empty($c['id'])) {
                        $composerUserIds->push((int)$c['id']);
                    }
                }
            }
        }
        $registeredUsersMap = User::whereIn('id', $composerUserIds->unique()->filter()->values())
            ->get(['id', 'name', 'nome_artistico', 'profile_photo'])
            ->keyBy('id');

        $musicas->getCollection()->transform(function ($m) use ($licensedIds, $user, $registeredUsersMap) {
            $m->has_active_license = in_array($m->id, $licensedIds);
            $pendingPartners = $m->getPendingPartners();
            $m->pending_partners = $pendingPartners;
            $m->has_cadastral_pendencies = count($pendingPartners) > 0;
            $m->logs_count = $m->changeLogs()->count();

            // Sincroniza dados do compositor em tempo de exibição se houver usuário cadastrado
            if (is_array($m->composers)) {
                $compList = $m->composers;
                $compChanged = false;
                foreach ($compList as &$c) {
                    if (is_array($c) && !empty($c['id']) && $registeredUsersMap->has($c['id'])) {
                        $regUser = $registeredUsersMap[$c['id']];
                        $currName = $regUser->nome_artistico ?: $regUser->name;
                        $currPhoto = $regUser->photo_url ?: ($regUser->profile_photo ? asset('storage/' . $regUser->profile_photo) : null);
                        if (!empty($currName) && ($c['name'] ?? '') !== $currName) {
                            $c['name'] = $currName;
                            $compChanged = true;
                        }
                        if ($currPhoto && ($c['photo'] ?? '') !== $currPhoto) {
                            $c['photo'] = $currPhoto;
                            $compChanged = true;
                        }
                    }
                }
                unset($c);
                if ($compChanged) {
                    $m->composers = $compList;
                }
            }

            // Verifica se o usuário é autor oficial da obra (uploader ou presente nos compositores atuais)
            $isOfficialAuthor = ($m->uploaded_by === $user->id) || $m->composersPivot()->where('users.id', $user->id)->exists();
            if (!$isOfficialAuthor && is_array($m->composers)) {
                foreach ($m->composers as $c) {
                    if (is_array($c) && !empty($c['id']) && (int)$c['id'] === (int)$user->id) {
                        $isOfficialAuthor = true;
                        break;
                    }
                }
            }
            // Se NÃO é autor oficial e está aqui apenas por ter um voto pendente na proposta de partilha
            $m->is_guest_proposal_only = !$isOfficialAuthor;

            return $m;
        });

        $categories = MusicCategory::active()->whereNull('parent_id')->get();

        // 1. Mapeamento de contagem de faixas por compositor (por ID de usuário e por Nome)
        $trackCountById = [];
        $trackCountByName = [];
        $relatedUserIds = collect();

        foreach ($allUserTracks as $track) {
            $trackUserIds = [];
            $trackNames = [];

            // Uploader
            if (!empty($track->uploaded_by)) {
                $uid = (int)$track->uploaded_by;
                $trackUserIds[] = $uid;
                $relatedUserIds->push($uid);
            }

            // Composers JSON
            if (!empty($track->composers) && is_array($track->composers)) {
                foreach ($track->composers as $c) {
                    if (is_array($c)) {
                        if (!empty($c['id'])) {
                            $cid = (int)$c['id'];
                            $trackUserIds[] = $cid;
                            $relatedUserIds->push($cid);
                        } elseif (!empty($c['name']) && trim($c['name']) !== '') {
                            $trackNames[] = trim($c['name']);
                        }
                    } elseif (is_string($c) && trim($c) !== '') {
                        $trackNames[] = trim($c);
                    }
                }
            }

            // Composers Pivot
            if ($track->relationLoaded('composersPivot')) {
                foreach ($track->composersPivot as $pUser) {
                    $trackUserIds[] = (int)$pUser->id;
                    $relatedUserIds->push((int)$pUser->id);
                }
            }

            foreach (array_unique($trackUserIds) as $uid) {
                $trackCountById[$uid] = ($trackCountById[$uid] ?? 0) + 1;
            }
            foreach (array_unique($trackNames) as $cname) {
                $normalized = mb_strtolower($cname);
                $trackCountByName[$normalized] = ($trackCountByName[$normalized] ?? 0) + 1;
            }
        }

        // 2. Busca usuários cadastrados envolvidos
        $registeredUsers = User::whereIn('id', $relatedUserIds->unique()->filter()->values())
            ->get(['id', 'name', 'nome_artistico', 'profile_photo'])
            ->keyBy('id');

        $composersCollection = collect();

        // Adiciona o próprio usuário
        $userName = $user->nome_artistico ?: $user->name;
        $userPhotoUrl = $user->photo_url ?: ($user->profile_photo ? asset('storage/' . $user->profile_photo) : null);
        $userTracksCount = $trackCountById[$user->id] ?? $allUserTracks->count();

        $composersCollection->push([
            'name'        => trim($userName),
            'id'          => $user->id,
            'photo_url'   => $userPhotoUrl,
            'track_count' => $userTracksCount,
        ]);

        // Adiciona demais usuários cadastrados (parceiros)
        foreach ($registeredUsers as $regUser) {
            if ($regUser->id === $user->id) continue;
            $regName = trim($regUser->nome_artistico ?: $regUser->name);
            if (!$regName || $regName === '—') continue;
            $photo = $regUser->photo_url ?: ($regUser->profile_photo ? asset('storage/' . $regUser->profile_photo) : null);
            $count = $trackCountById[$regUser->id] ?? 0;
            $composersCollection->push([
                'name'        => $regName,
                'id'          => $regUser->id,
                'photo_url'   => $photo,
                'track_count' => $count,
            ]);
        }

        // Adiciona nomes não cadastrados
        foreach ($trackCountByName as $norm => $count) {
            $already = $composersCollection->first(fn($item) => mb_strtolower($item['name']) === $norm);
            if (!$already) {
                $origName = null;
                foreach ($allUserTracks as $t) {
                    if (is_array($t->composers)) {
                        foreach ($t->composers as $c) {
                            $n = is_array($c) ? ($c['name'] ?? null) : (is_string($c) ? $c : null);
                            if ($n && mb_strtolower(trim($n)) === $norm) {
                                $origName = trim($n);
                                break 2;
                            }
                        }
                    }
                }
                $composersCollection->push([
                    'name'        => $origName ?: ucfirst($norm),
                    'id'          => null,
                    'photo_url'   => null,
                    'track_count' => $count,
                ]);
            }
        }

        $composers = $composersCollection->unique('name')->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)->values()->all();

        // Separa os co-compositores (parceiros com quem o usuário divide faixas) para a exibição de avatares com badges
        $partnerComposers = collect($composers)
            ->filter(fn($c) => ($c['id'] ?? null) !== $user->id && ($c['track_count'] ?? 0) > 0)
            ->sortByDesc('track_count')
            ->values()
            ->all();

        return Inertia::render('DashboardV2/Musicas/Index', [
            'user'             => $user,
            'musicas'          => $musicas,
            'categories'       => $categories,
            'composers'        => $composers,
            'partnerComposers' => $partnerComposers,
            'totalTracksCount' => $allUserTracks->count(),
        ]);
    }

    /**
     * Recupera os metadados e regras do termo de cadastramento de música.
     */
    private function getMusicRegistrationRulesData(): array
    {
        try {
            $doc = app(\App\Services\LegalDocumentService::class)->getDocumentData('TERMO_DE_CADASTRAMENTO_DE_MUSICAS');
            
            // Busca o modelo real da versão para sabermos o tipo, título e versão
            $term = \App\Models\ConsentVersion::where('context_key', 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS')
                ->whereNotNull('published_at')
                ->orderByDesc('published_at')
                ->first();

            if (!$term) {
                $term = \App\Models\LegalTemplate::where('context_key', 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS')
                    ->where('is_active', true)
                    ->first();
            }

            return [
                'registration_rules' => $doc['content'] ?: Setting::getValue('music_registration_rules', 'Siga as regras da plataforma.'),
                'registration_term_type' => $term ? $term->type : 'termo',
                'registration_term_title' => $term ? $term->title : 'Termo de Cadastramento de Músicas',
                'registration_term_version' => $term ? $term->version : '1.0',
                'registration_term_key' => 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS',
            ];
        } catch (\Exception $e) {
            return [
                'registration_rules' => Setting::getValue('music_registration_rules', 'Siga as regras da plataforma.'),
                'registration_term_type' => 'termo',
                'registration_term_title' => 'Termo de Cadastramento de Músicas',
                'registration_term_version' => '1.0',
                'registration_term_key' => 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS',
            ];
        }
    }

    /**
     * Recupera as regras de cadastramento de música ativas do termo com a chave de contexto TEMO_DE_CADASTRAMENTO_DE_MUSICAS.
     */
    private function getMusicRegistrationRules(): string
    {
        return $this->getMusicRegistrationRulesData()['registration_rules'];
    }

    /**
     * Mostra o formulário de criação de nova música.
     */
    public function create()
    {
        $categories = MusicCategory::active()->whereNull('parent_id')->with('children')->get();
        $rulesData = $this->getMusicRegistrationRulesData();
        
        return Inertia::render('DashboardV2/Musicas/Create', [
            'user' => Auth::user(),
            'categories' => $categories,
            'settings' => [
                'registration_cost' => (int) Setting::getValue('registration_cost', 0),
                'maintenance_cost' => (int) Setting::getValue('maintenance_cost', 0),
                'transcribe_cost' => (int) Setting::getValue('transcription_cost', 2),
                'registration_rules' => $rulesData['registration_rules'],
                'registration_term_type' => $rulesData['registration_term_type'],
                'registration_term_title' => $rulesData['registration_term_title'],
                'registration_term_version' => $rulesData['registration_term_version'],
                'registration_term_key' => $rulesData['registration_term_key'],
                'registration_subtitle' => Setting::getValue('music_registration_subtitle', 'Revise o termo para garantir a aprovação de sua obra.'),
                'max_genres' => Setting::getValue('max_music_genres', 6),
                'chorus_min_start' => (int) Setting::getValue('chorus_min_start', 0),
                'chorus_max_duration' => (int) Setting::getValue('chorus_max_duration', 40),
                'ai_cover_cost' => (int) (Setting::getValue('ai_cover_generation_credit_cost', null, 'musicas') ?? Setting::getValue('ai_art_generation_credit_cost', 1)),
            ]
        ]);
    }

    /**
     * Exibe o assistente de edição/rascunho.
     */
    public function edit(MusicTrack $music)
    {
        $this->authorizeOwner($music);

        $music->reconcileComposers();

        $music->load(['categories', 'changeLogs.user', 'shareProposalPending.approvals.user']);
        $categories = MusicCategory::active()->whereNull('parent_id')->with('children')->get();
        
        $rulesData = $this->getMusicRegistrationRulesData();
        
        return Inertia::render('DashboardV2/Musicas/Create', [
            'user' => Auth::user(),
            'categories' => $categories,
            'music' => $music,
            'settings' => [
                'registration_cost' => (int) Setting::getValue('registration_cost', 0),
                'maintenance_cost' => (int) Setting::getValue('maintenance_cost', 0),
                'transcribe_cost' => (int) Setting::getValue('transcription_cost', 2),
                'registration_rules' => $rulesData['registration_rules'],
                'registration_term_type' => $rulesData['registration_term_type'],
                'registration_term_title' => $rulesData['registration_term_title'],
                'registration_term_version' => $rulesData['registration_term_version'],
                'registration_term_key' => $rulesData['registration_term_key'],
                'registration_subtitle' => Setting::getValue('music_registration_subtitle', 'Revise o termo para garantir a aprovação de sua obra.'),
                'max_genres' => Setting::getValue('max_music_genres', 6),
                'chorus_min_start' => (int) Setting::getValue('chorus_min_start', 0),
                'chorus_max_duration' => (int) Setting::getValue('chorus_max_duration', 40),
                'ai_cover_cost' => (int) (Setting::getValue('ai_cover_generation_credit_cost', null, 'musicas') ?? Setting::getValue('ai_art_generation_credit_cost', 1)),
            ]
        ]);
    }


    /**
     * Normaliza os compositores do request.
     * Identificação é ESTRITAMENTE por id numérico válido (> 0).
     * Compositores sem id permanecem como não cadastrados — o vínculo correto
     * deve ser feito pelo dono da música selecionando o usuário no dropdown de busca.
     * Não fazemos match automático por nome para evitar homônimos.
     *
     * @param  array $composers
     * @return array
     */
    private function resolveComposers(array $composers): array
    {
        foreach ($composers as $i => $c) {
            if (!is_array($c)) continue;

            // Garante que o id seja inteiro ou null — nunca string vazia ou zero
            $rawId = $c['id'] ?? $c['user_id'] ?? null;
            $numId = ($rawId !== null && $rawId !== '') ? (int) $rawId : null;

            $composers[$i]['id'] = ($numId !== null && $numId > 0) ? $numId : null;

            // Remove chave user_id redundante
            unset($composers[$i]['user_id']);
        }

        return $composers;
    }

    /**
     * Cria um rascunho inicial.
     */
    public function storePartial(Request $request)
    {
        // Garantir que category_ids seja array mesmo se estiver ausente ou string JSON
        if ($request->has('category_ids') && is_string($request->category_ids)) {
            $request->merge(['category_ids' => json_decode($request->category_ids, true)]);
        }
        if (!$request->has('category_ids')) {
            $request->merge(['category_ids' => []]);
        }

        $data = $request->validate([
            'title' => 'nullable|string|max:255',
            'category_ids' => 'nullable|array',
            'track_type' => 'nullable|string',
            'has_exclusive_license' => 'nullable|boolean',
            'exclusive_license_expiration' => 'nullable|date',
        ]);

        if (empty($data['title'])) {
            $data['title'] = 'Nova Obra (Rascunho) - ' . now()->format('d/m/Y H:i');
        }

        $data['uploaded_by'] = Auth::id();
        $data['role_slug'] = 'compositor';
        $data['status'] = 'draft';
        $data['is_active'] = false;
        $data['accepted_guidelines'] = true;

        // Decodificar JSON strings do FormData
        if ($request->has('composers') && is_string($request->composers)) {
            $request->merge(['composers' => json_decode($request->composers, true)]);
        }
        if ($request->has('chorus_settings') && is_string($request->chorus_settings)) {
            $request->merge(['chorus_settings' => json_decode($request->chorus_settings, true)]);
        }
        if ($request->has('category_ids') && is_string($request->category_ids)) {
            $request->merge(['category_ids' => json_decode($request->category_ids, true)]);
        }

        // Resolver compositores digitados manualmente que já podem ter se cadastrado
        if ($request->has('composers') && is_array($request->composers)) {
            $request->merge(['composers' => $this->resolveComposers($request->composers)]);
        }

        if ($request->has('category_ids') && !empty($request->category_ids)) {
            $categoryIds = $request->category_ids;
            $data['category_id'] = end($categoryIds);
        }

        $music = MusicTrack::create($data);
        
        // Processar arquivos no storePartial
        $updateData = [];
        $fileNames = [];

        try {
            if ($request->hasFile('pre_guia_file')) {
                $file = $request->file('pre_guia_file');
                $hash = $this->calculateFileHash($file);
                $this->validateUniqueHash($hash, $music->id);

                $path = $file->store('music-pre-guias', 'public');
                $updateData['pre_guia_file'] = $path;
                $updateData['pre_guia_hash'] = $hash;
                $fileNames['pre_guia_file'] = $file->getClientOriginalName();
                
                // Se for apenas pré-guia, também é o áudio principal
                if ($request->track_type === 'pre-guia') {
                    $updateData['audio_file'] = $path;
                    $updateData['audio_hash'] = $hash;
                    $updateData['duration'] = $this->extractDuration($file);
                    $fileNames['audio_file'] = $fileNames['pre_guia_file'];
                }
            }
            
            if ($request->hasFile('audio_file')) {
                $file = $request->file('audio_file');
                $hash = $this->calculateFileHash($file);
                $this->validateUniqueHash($hash, $music->id);

                $path = $file->store('music-tracks', 'public');
                $updateData['audio_file'] = $path;
                $updateData['audio_hash'] = $hash;
                $updateData['duration'] = $this->extractDuration($file);
                $fileNames['audio_file'] = $file->getClientOriginalName();
            }
            
            if ($request->hasFile('playback_file')) {
                $file = $request->file('playback_file');
                $hash = $this->calculateFileHash($file);
                $this->validateUniqueHash($hash, $music->id);

                $path = $file->store('music-playbacks', 'public');
                $updateData['playback_file'] = $path;
                $updateData['playback_hash'] = $hash;
                $fileNames['playback_file'] = $file->getClientOriginalName();
            }
            
            if ($request->hasFile('cover_image')) {
                if ($music->cover_image) {
                    ImageThumbnailService::deleteMusicCoverThumbnails($music->cover_image);
                }
                $updateData['cover_image'] = $request->file('cover_image')->store('music-covers', 'public');
                $fileNames['cover_image'] = $request->file('cover_image')->getClientOriginalName();
                ImageThumbnailService::generateMusicCoverThumbnails($updateData['cover_image']);
                ImageBrandingService::generateBrandedCopyForStorage($updateData['cover_image']);
            } elseif ($request->filled('cover_image') && is_string($request->input('cover_image'))) {
                $rawCover = $request->input('cover_image');
                $parsedPath = parse_url($rawCover, PHP_URL_PATH) ?: $rawCover;
                $cleanCover = ltrim(str_replace(['/storage/', 'storage/', 'public/'], '', $parsedPath), '/');
                if (str_starts_with($cleanCover, 'music-covers/')) {
                    if ($music->cover_image && $music->cover_image !== $cleanCover) {
                        ImageThumbnailService::deleteMusicCoverThumbnails($music->cover_image);
                    }
                    $updateData['cover_image'] = $cleanCover;
                    ImageThumbnailService::generateMusicCoverThumbnails($cleanCover);
                    ImageBrandingService::generateBrandedCopyForStorage($cleanCover);
                }
            }

            // Validar unicidade interna dos arquivos no mesmo cadastro (exceto se for track_type = pre-guia)
            $finalAudioHash = $updateData['audio_hash'] ?? null;
            $finalPreGuiaHash = $updateData['pre_guia_hash'] ?? null;
            $finalPlaybackHash = $updateData['playback_hash'] ?? null;
            $trackType = $request->track_type;

            if ($trackType === 'produzida') {
                if ($finalAudioHash && $finalPreGuiaHash && $finalAudioHash === $finalPreGuiaHash) {
                    throw new \Exception("A Pré-guia e a Guia Produzida não podem ser o mesmo arquivo de áudio.");
                }
            }
            if ($finalAudioHash && $finalPlaybackHash && $finalAudioHash === $finalPlaybackHash) {
                throw new \Exception("O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Guia Produzida.");
            }
            if ($finalPreGuiaHash && $finalPlaybackHash && $finalPreGuiaHash === $finalPlaybackHash) {
                throw new \Exception("O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Pré-guia.");
            }
        } catch (\Exception $e) {
            if (isset($music)) {
                $music->delete();
            }
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);
        }
        
        $metadata = $request->has('metadata') && is_string($request->metadata) ? json_decode($request->metadata, true) : [];
        if (!empty($fileNames)) {
            $metadata['original_names'] = $fileNames;
        }
        if (!empty($metadata)) {
            $updateData['metadata'] = $metadata;
        }

        if (!empty($updateData)) {
            $music->update($updateData);
        }

        // Sincronizar os gêneros/categorias
        if ($request->has('category_ids')) {
            $music->categories()->sync($request->category_ids);
        }

        // Gerar prévias ultraleves de 15s e 40s (sem FFmpeg)
        try {
            app(AudioPreviewService::class)->generateForTrack($music);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Erro ao gerar preview em storePartial: " . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Rascunho criado com sucesso.',
            'music' => $music->fresh(['category', 'categories', 'composersPivot'])
        ]);
    }

    /**
     * Realiza um salvamento parcial (Rascunho ou Edição em andamento).
     */
    public function partialUpdate(Request $request, MusicTrack $music)
    {
        $this->authorizeOwner($music);

        // Decodificar JSON strings do FormData
        if ($request->has('composers') && is_string($request->composers)) {
            $request->merge(['composers' => json_decode($request->composers, true)]);
        }
        if ($request->has('chorus_settings') && is_string($request->chorus_settings)) {
            $request->merge(['chorus_settings' => json_decode($request->chorus_settings, true)]);
        }
        if ($request->has('metadata') && is_string($request->metadata)) {
            $request->merge(['metadata' => json_decode($request->metadata, true)]);
        }
        if ($request->has('category_ids') && is_string($request->category_ids)) {
            $request->merge(['category_ids' => json_decode($request->category_ids, true)]);
        }

        // Resolver compositores digitados manualmente que já podem ter se cadastrado
        if ($request->has('composers') && is_array($request->composers)) {
            $request->merge(['composers' => $this->resolveComposers($request->composers)]);
        }

        if (!$request->has('category_ids')) {
            $request->merge(['category_ids' => []]);
        }

        $data = $request->validate([
            'title' => 'nullable|string|max:255',
            'category_ids' => 'nullable|array',
            'composers' => 'nullable|array',
            'description' => 'nullable|string',
            'lyrics' => 'nullable|string',
            'is_instrumental' => 'nullable|boolean',
            'chorus_settings' => 'nullable|array',
            'track_type' => 'nullable|string',
            'external_releases_count' => 'nullable|integer|min:0',
            'pre_guia_file' => 'nullable|file|max:20480',
            'audio_file' => 'nullable|file|max:20480',
            'playback_file' => 'nullable|file|max:20480',
            'cover_image' => 'nullable',
            'metadata' => 'nullable|array',
            'has_exclusive_license' => 'nullable|boolean',
            'exclusive_license_expiration' => 'nullable|date',
        ]);

        if ($request->has('is_instrumental')) {
            $data['is_instrumental'] = $request->boolean('is_instrumental');
        }

        $data['accepted_guidelines'] = true;

        // Mesclar metadata existente com os novos dados (não substituir tudo)
        if (isset($data['metadata']) && is_array($data['metadata'])) {
            $existingMetadata = is_array($music->metadata) ? $music->metadata : (json_decode($music->metadata, true) ?: []);
            
            // Se o payload novo não trouxe transcrição ou veio nulo, mas o banco JÁ TINHA transcrição, preserva a existente!
            if (empty($data['metadata']['transcription']) && !empty($existingMetadata['transcription'])) {
                $data['metadata']['transcription'] = $existingMetadata['transcription'];
            }
            if (empty($data['metadata']['pre_guia_transcript']) && !empty($existingMetadata['pre_guia_transcript'])) {
                $data['metadata']['pre_guia_transcript'] = $existingMetadata['pre_guia_transcript'];
            }
            
            $data['metadata'] = array_merge($existingMetadata, $data['metadata']);
        }

        $fileNames = $data['metadata']['original_names'] ?? [];

        // Lógica de arquivos no partialUpdate
        try {
            $isPublishedTrack = in_array($music->status, ['published', 'in_analysis', 'rejected', 'revision_pending']) || $music->changeLogs()->exists();

            if ($request->track_type === 'pre-guia' && $request->hasFile('pre_guia_file')) {
                $file = $request->file('pre_guia_file');
                $hash = $this->calculateFileHash($file);
                $this->validateUniqueHash($hash, $music->id);

                if (!$isPublishedTrack && $music->pre_guia_file) Storage::disk('public')->delete($music->pre_guia_file);
                $path = $file->store('music-tracks', 'public');
                $data['audio_file'] = $path;
                $data['pre_guia_file'] = $path;
                $data['audio_hash'] = $hash;
                $data['pre_guia_hash'] = $hash;
                $data['duration'] = $this->extractDuration($file);
                $fileNames['pre_guia_file'] = $file->getClientOriginalName();
                $fileNames['audio_file'] = $fileNames['pre_guia_file'];
            } else {
                if ($request->hasFile('audio_file')) {
                    $file = $request->file('audio_file');
                    $hash = $this->calculateFileHash($file);
                    $this->validateUniqueHash($hash, $music->id);

                    if (!$isPublishedTrack && $music->audio_file) Storage::disk('public')->delete($music->audio_file);
                    $data['audio_file'] = $file->store('music-tracks', 'public');
                    $data['audio_hash'] = $hash;
                    $data['duration'] = $this->extractDuration($file);
                    $fileNames['audio_file'] = $file->getClientOriginalName();
                }
                if ($request->hasFile('pre_guia_file')) {
                    $file = $request->file('pre_guia_file');
                    $hash = $this->calculateFileHash($file);
                    $this->validateUniqueHash($hash, $music->id);

                    if (!$isPublishedTrack && $music->pre_guia_file && $music->pre_guia_file !== $music->audio_file) {
                        Storage::disk('public')->delete($music->pre_guia_file);
                    }
                    $data['pre_guia_file'] = $file->store('music-pre-guias', 'public');
                    $data['pre_guia_hash'] = $hash;
                    $fileNames['pre_guia_file'] = $file->getClientOriginalName();
                }
            }

            if ($request->hasFile('playback_file')) {
                $file = $request->file('playback_file');
                $hash = $this->calculateFileHash($file);
                $this->validateUniqueHash($hash, $music->id);

                if (!$isPublishedTrack && $music->playback_file) Storage::disk('public')->delete($music->playback_file);
                $data['playback_file'] = $file->store('music-playbacks', 'public');
                $data['playback_hash'] = $hash;
                $fileNames['playback_file'] = $file->getClientOriginalName();
            }

            if ($request->hasFile('cover_image')) {
                if ($music->cover_image) {
                    ImageThumbnailService::deleteMusicCoverThumbnails($music->cover_image);
                    if (!$isPublishedTrack) Storage::disk('public')->delete($music->cover_image);
                }
                $data['cover_image'] = $request->file('cover_image')->store('music-covers', 'public');
                $fileNames['cover_image'] = $request->file('cover_image')->getClientOriginalName();
                ImageThumbnailService::generateMusicCoverThumbnails($data['cover_image']);
                ImageBrandingService::generateBrandedCopyForStorage($data['cover_image']);
            } elseif ($request->filled('cover_image') && is_string($request->input('cover_image'))) {
                $rawCover = $request->input('cover_image');
                $parsedPath = parse_url($rawCover, PHP_URL_PATH) ?: $rawCover;
                $cleanCover = ltrim(str_replace(['/storage/', 'storage/', 'public/'], '', $parsedPath), '/');
                if (str_starts_with($cleanCover, 'music-covers/')) {
                    if ($music->cover_image && $music->cover_image !== $cleanCover) {
                        ImageThumbnailService::deleteMusicCoverThumbnails($music->cover_image);
                    }
                    $data['cover_image'] = $cleanCover;
                    ImageThumbnailService::generateMusicCoverThumbnails($cleanCover);
                    ImageBrandingService::generateBrandedCopyForStorage($cleanCover);
                }
            }

            // Validar unicidade interna dos arquivos no mesmo cadastro (exceto se for track_type = pre-guia)
            $finalAudioHash = isset($data['audio_hash']) ? $data['audio_hash'] : $music->audio_hash;
            $finalPreGuiaHash = isset($data['pre_guia_hash']) ? $data['pre_guia_hash'] : $music->pre_guia_hash;
            $finalPlaybackHash = isset($data['playback_hash']) ? $data['playback_hash'] : $music->playback_hash;
            $trackType = isset($data['track_type']) ? $data['track_type'] : $music->track_type;

            if ($trackType === 'produzida') {
                if ($finalAudioHash && $finalPreGuiaHash && $finalAudioHash === $finalPreGuiaHash) {
                    throw new \Exception("A Pré-guia e a Guia Produzida não podem ser o mesmo arquivo de áudio.");
                }
            }
            if ($finalAudioHash && $finalPlaybackHash && $finalAudioHash === $finalPlaybackHash) {
                throw new \Exception("O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Guia Produzida.");
            }
            if ($finalPreGuiaHash && $finalPlaybackHash && $finalPreGuiaHash === $finalPlaybackHash) {
                throw new \Exception("O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Pré-guia.");
            }
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);
        }
        
        $data['metadata']['original_names'] = $fileNames;

        if (isset($data['is_instrumental']) ? $data['is_instrumental'] : $music->is_instrumental) {
            $data['lyrics'] = null;
        }

        // Lógica de verificação de duplicidade para rascunhos em salvamento parcial
        $lyrics = isset($data['lyrics']) ? $data['lyrics'] : $music->lyrics;
        $trackType = $data['track_type'] ?? $music->track_type;
        if ($trackType === 'produzida' && $lyrics && !empty(trim($lyrics)) && !(isset($data['is_instrumental']) ? $data['is_instrumental'] : $music->is_instrumental)) {
            $normalizedNew = \App\Http\Controllers\MusicTranscriptionController::normalizeLyrics($lyrics);
            
            if (!empty($normalizedNew)) {
                $existingTracks = MusicTrack::where('status', 'published')
                    ->whereNotNull('lyrics')
                    ->where('lyrics', '!=', '')
                    ->where('id', '!=', $music->id)
                    ->get(['id', 'title', 'lyrics']);
                    
                $maxPercent = 0.0;
                $hasDuplicity = false;
                $duplicateTrack = null;
                
                foreach ($existingTracks as $track) {
                    $normalizedExisting = \App\Http\Controllers\MusicTranscriptionController::normalizeLyrics($track->lyrics);
                    if (empty($normalizedExisting)) {
                        continue;
                    }
                    
                    similar_text($normalizedNew, $normalizedExisting, $percent);
                    if ($percent > $maxPercent) {
                        $maxPercent = $percent;
                        $duplicateTrack = $track;
                    }
                    if ($percent >= 85.0) {
                        $hasDuplicity = true;
                    }
                }
                
                if (!isset($data['metadata']) || !is_array($data['metadata'])) {
                    $data['metadata'] = $music->metadata ?? [];
                }
                
                if ($hasDuplicity && $duplicateTrack) {
                    $data['metadata']['duplicity_detected'] = true;
                    $data['metadata']['max_similarity_percent'] = $maxPercent;
                    $data['metadata']['needs_human_review'] = true;
                    $data['metadata']['duplicate_track_id'] = $duplicateTrack->id;
                    $data['metadata']['duplicate_track_title'] = $duplicateTrack->title;
                    $data['metadata']['duplicate_track_lyrics'] = $duplicateTrack->lyrics;
                } else {
                    $data['metadata']['duplicity_detected'] = false;
                    $data['metadata']['max_similarity_percent'] = $maxPercent;
                    $data['metadata']['needs_human_review'] = false;
                    unset($data['metadata']['duplicate_track_id']);
                    unset($data['metadata']['duplicate_track_title']);
                    unset($data['metadata']['duplicate_track_lyrics']);
                }
            }
        }

        $shouldLogChanges = in_array($music->status, ['published', 'in_analysis', 'rejected', 'revision_pending']) || $music->changeLogs()->exists();
        $isFormallyPublished = ($music->status === 'published');
        $originalAttributes = $music->getOriginal();

        // Se a música já estiver cadastrada/publicada, os percentuais de compositores não podem ser alterados diretamente por update simples
        if ($shouldLogChanges && isset($data['composers'])) {
            unset($data['composers']);
        }

        $music->update($data);

        // Disparar Log particular se a música for uma obra já cadastrada/publicada
        if ($shouldLogChanges && $music->wasChanged()) {
            try {
                app(\App\Services\MusicTrackChangeLogService::class)->logChanges(
                    $music,
                    $music->getChanges(),
                    $originalAttributes,
                    Auth::user()
                );
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao gerar change logs em update da música #{$music->id}: " . $e->getMessage());
            }
        }

        // Sincronizar os gêneros/categorias
        if ($request->has('category_ids')) {
            $music->categories()->sync($request->category_ids);
            
            // Manter o category_id principal sincronizado
            if (count($request->category_ids) > 0) {
                $categoryIds = $request->category_ids;
                $music->update(['category_id' => end($categoryIds)]);
            }
        }

        // ✅ Se foi alterado arquivo de áudio em música já cadastrada/publicada
        $audioChanged = $isFormallyPublished && (
            isset($data['audio_file']) || isset($data['pre_guia_file']) || isset($data['playback_file'])
        );
        if ($audioChanged) {
            // Montar descrição dos arquivos alterados para registro
            $audioDesc = collect([
                isset($data['pre_guia_file'])  ? 'Arquivo de pré-guia substituído'                : null,
                isset($data['audio_file'])     ? 'Arquivo de áudio principal substituído'          : null,
                isset($data['playback_file'])  ? 'Arquivo de playback instrumental substituído'    : null,
            ])->filter()->implode(' • ');

            // Notificação detalhada para todos os participantes (a música permanece publicada)
            try {
                \App\Services\NotificationService::notifyMusicTrackModified(
                    $music, Auth::user(), 'Melodia & Guias', $audioDesc
                );
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao notificar compositores sobre alteração de áudio: " . $e->getMessage());
            }
        }

        // Gerar prévias ultraleves de 15s e 40s (sem FFmpeg)
        try {
            app(AudioPreviewService::class)->generateForTrack($music);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Erro ao gerar preview em partialUpdate: " . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Alterações salvas com sucesso.',
            'music'   => $music->fresh(['category', 'categories', 'composersPivot'])
        ]);
    }

    /**
     * Salva uma nova música ou finaliza rascunho.
     */
    public function store(Request $request)
    {
        \Illuminate\Support\Facades\Log::info('MusicController@store reached', [
            'method' => $request->method(),
            'url' => $request->fullUrl(),
            'user' => Auth::id(),
            'music_id' => $request->music_id
        ]);

        // Decodificar JSON strings se chegarem via FormData do Inertia
        if ($request->has('composers') && is_string($request->composers)) {
            $request->merge(['composers' => json_decode($request->composers, true)]);
        }
        if ($request->has('category_ids') && is_string($request->category_ids)) {
            $request->merge(['category_ids' => json_decode($request->category_ids, true)]);
        }
        if ($request->has('chorus_settings') && is_string($request->chorus_settings)) {
            $request->merge(['chorus_settings' => json_decode($request->chorus_settings, true)]);
        }

        // Resolver compositores digitados manualmente que já podem ter se cadastrado
        if ($request->has('composers') && is_array($request->composers)) {
            $request->merge(['composers' => $this->resolveComposers($request->composers)]);
        }

        $validationRules = [
            'title' => 'required|string|max:255',
            'track_type' => 'required|in:pre-guia,produzida',
            'audio_file' => 'required|file|mimes:mp3,wav,ogg,m4a|max:15360',
            'playback_file' => 'required|file|mimes:mp3,wav,ogg,m4a|max:15360',
            'pre_guia_file' => 'required|file|mimes:mp3,wav,ogg,m4a|max:15360',
            'cover_image' => 'nullable',
            'category_id' => 'nullable|exists:music_categories,id',
            'category_ids' => 'nullable|array',
            'category_ids.*' => 'exists:music_categories,id',
            'lyrics' => 'nullable|string',
            'composers' => 'nullable|array',
            'chorus_settings' => 'nullable|array',
            'is_instrumental' => 'nullable|boolean',
            'external_releases_count' => 'nullable|integer|min:0',
            'has_exclusive_license' => 'required|boolean',
            'exclusive_license_expiration' => 'nullable|required_if:has_exclusive_license,true|date',
        ];

        // Se estiver finalizando um rascunho existente
        if ($request->has('music_id') && MusicTrack::find($request->music_id)) {
            $validationRules['audio_file'] = 'nullable|file|mimes:mp3,wav,ogg,m4a|max:15360';
            $validationRules['pre_guia_file'] = 'nullable|file|mimes:mp3,wav,ogg,m4a|max:15360';
            $validationRules['playback_file'] = 'nullable|file|mimes:mp3,wav,ogg,m4a|max:15360';
        }

        $request->validate($validationRules);

        try {
            DB::beginTransaction();

            $audioPath = null;
            $preGuiaPath = null;
            $coverPath = null;
            $duration = null;

            $existingMusic = null;
            $wasPublished = false;

            if ($request->has('music_id')) {
                $existingMusic = MusicTrack::find($request->music_id);
                if ($existingMusic && (in_array($existingMusic->status, ['published', 'in_analysis', 'rejected', 'revision_pending']) || $existingMusic->changeLogs()->exists())) {
                    $wasPublished = true;
                }
            }

            // --- LÓGICA DE CRÉDITOS (Apenas novos ou Rascunhos finalizando) ---
            if (!$wasPublished) {
                $registrationCost = (int) Setting::getValue('registration_cost', 0);
                
                if ($registrationCost > 0) {
                    $user = Auth::user();
                    // Lock do usuário para evitar double spending em requisições paralelas
                    $user = \App\Models\User::where('id', $user->id)->lockForUpdate()->first();

                    if ($user->credits < $registrationCost) {
                        throw new \Exception("ErroSaldo:Saldo insuficiente. Você precisa de {$registrationCost} créditos para publicar uma música.");
                    }

                    // Registrar a transação
                    Transaction::create([
                        'user_id' => $user->id,
                        'type' => 'debit',
                        'category' => 'music_registration',
                        'amount' => $registrationCost,
                        'description' => "Cadastro de nova música: " . $request->title,
                        'metadata' => [
                            'track_type' => $request->track_type,
                            'title' => $request->title
                        ]
                    ]);

                    // Deduzir o saldo
                    $user->decrement('credits', $registrationCost);
                }
            }
            // --------------------------

            // Lógica de armazenamento de arquivos
            $audioHash = null;
            $preGuiaHash = null;
            $playbackHash = null;

            if ($request->track_type === 'pre-guia') {
                // Se for pré-guia, o arquivo principal de áudio é o próprio arquivo enviado como pré-guia
                if ($request->hasFile('pre_guia_file')) {
                    $preGuiaFile = $request->file('pre_guia_file');
                    $preGuiaHash = $this->calculateFileHash($preGuiaFile);
                    $this->validateUniqueHash($preGuiaHash, $request->music_id);

                    $audioPath = $preGuiaFile->store('music-tracks', 'public');
                    $preGuiaPath = $audioPath; // Armazenamos no campo de pré-guia também para consistência
                    $audioHash = $preGuiaHash;
                    $duration = $this->extractDuration($preGuiaFile);
                }
            } else {
                // Se for produzida, temos os dois campos
                if ($request->hasFile('audio_file')) {
                    $audioFile = $request->file('audio_file');
                    $audioHash = $this->calculateFileHash($audioFile);
                    $this->validateUniqueHash($audioHash, $request->music_id);

                    $audioPath = $audioFile->store('music-tracks', 'public');
                    $duration = $this->extractDuration($audioFile);
                }
                if ($request->hasFile('pre_guia_file')) {
                    $preGuiaFile = $request->file('pre_guia_file');
                    $preGuiaHash = $this->calculateFileHash($preGuiaFile);
                    $this->validateUniqueHash($preGuiaHash, $request->music_id);

                    $preGuiaPath = $preGuiaFile->store('music-pre-guias', 'public');
                }
                if ($request->hasFile('playback_file')) {
                    $playbackFile = $request->file('playback_file');
                    $playbackHash = $this->calculateFileHash($playbackFile);
                    $this->validateUniqueHash($playbackHash, $request->music_id);

                    $playbackPath = $playbackFile->store('music-playbacks', 'public');
                }
            }

            if ($request->hasFile('cover_image')) {
                if ($existingMusic && $existingMusic->cover_image) {
                    ImageThumbnailService::deleteMusicCoverThumbnails($existingMusic->cover_image);
                }
                $coverPath = $request->file('cover_image')->store('music-covers', 'public');
                ImageThumbnailService::generateMusicCoverThumbnails($coverPath);
                ImageBrandingService::generateBrandedCopyForStorage($coverPath);
            } elseif ($request->filled('cover_image') && is_string($request->input('cover_image'))) {
                $rawCover = $request->input('cover_image');
                $parsedPath = parse_url($rawCover, PHP_URL_PATH) ?: $rawCover;
                $cleanCover = ltrim(str_replace(['/storage/', 'storage/', 'public/'], '', $parsedPath), '/');
                if (str_starts_with($cleanCover, 'music-covers/')) {
                    if ($existingMusic && $existingMusic->cover_image && $existingMusic->cover_image !== $cleanCover) {
                        ImageThumbnailService::deleteMusicCoverThumbnails($existingMusic->cover_image);
                    }
                    $coverPath = $cleanCover;
                    ImageThumbnailService::generateMusicCoverThumbnails($cleanCover);
                    ImageBrandingService::generateBrandedCopyForStorage($cleanCover);
                }
            } elseif ($existingMusic && $existingMusic->cover_image) {
                $coverPath = $existingMusic->cover_image;
            }

            // Validar unicidade interna dos arquivos no mesmo cadastro (exceto se for track_type = pre-guia)
            $finalAudioHash = $audioHash ?: ($existingMusic ? $existingMusic->audio_hash : null);
            $finalPreGuiaHash = $preGuiaHash ?: ($existingMusic ? $existingMusic->pre_guia_hash : null);
            $finalPlaybackHash = $playbackHash ?: ($existingMusic ? $existingMusic->playback_hash : null);
            $trackType = $request->track_type;

            if ($trackType === 'produzida') {
                if ($finalAudioHash && $finalPreGuiaHash && $finalAudioHash === $finalPreGuiaHash) {
                    throw new \Exception("A Pré-guia e a Guia Produzida não podem ser o mesmo arquivo de áudio.");
                }
            }
            if ($finalAudioHash && $finalPlaybackHash && $finalAudioHash === $finalPlaybackHash) {
                throw new \Exception("O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Guia Produzida.");
            }
            if ($finalPreGuiaHash && $finalPlaybackHash && $finalPreGuiaHash === $finalPlaybackHash) {
                throw new \Exception("O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Pré-guia.");
            }

            // Lógica de verificação de duplicidade na publicação (85%+)
            $status = 'in_analysis';

            // Verifica se algum arquivo de áudio foi alterado nesta requisição
            $audioChanged = $request->hasFile('pre_guia_file') || $request->hasFile('audio_file') || $request->hasFile('playback_file');

            $isFormallyPublished = ($existingMusic && $existingMusic->status === 'published');

            // Se já estava publicada, mantém publicada (a menos que caia em duplicidade de letra abaixo)
            if ($isFormallyPublished) {
                $status = 'published';
            } elseif ($existingMusic && $existingMusic->status === 'in_analysis') {
                $status = 'in_analysis';
            } elseif ($existingMusic && $existingMusic->status === 'rejected') {
                $status = 'revision_pending';
            }
            
            $isResubmission = ($existingMusic && $existingMusic->status === 'rejected');
            $isFirstSubmission = (!$existingMusic || $existingMusic->status === 'draft');
            
            // Mesclar metadata existente com os novos dados enviados para não perder transcrições ou validações
            $existingMetadata = $existingMusic ? ($existingMusic->metadata ?? []) : [];
            $newMetadata = [];
            if ($request->has('metadata')) {
                if (is_string($request->metadata)) {
                    $newMetadata = json_decode($request->metadata, true) ?? [];
                } elseif (is_array($request->metadata)) {
                    $newMetadata = $request->metadata;
                }
            }
            $metadata = array_merge($existingMetadata, $newMetadata);
                
            $lyrics = $request->boolean('is_instrumental') ? null : $request->lyrics;
            
            if ($request->track_type === 'produzida' && $lyrics && !empty(trim($lyrics))) {
                $normalizedNew = \App\Http\Controllers\MusicTranscriptionController::normalizeLyrics($lyrics);
                
                if (!empty($normalizedNew)) {
                    $existingTracks = MusicTrack::where('status', 'published')
                        ->whereNotNull('lyrics')
                        ->where('lyrics', '!=', '')
                        ->when($existingMusic, function($q) use ($existingMusic) {
                            $q->where('id', '!=', $existingMusic->id);
                        })
                        ->get(['id', 'title', 'lyrics']);
                        
                    foreach ($existingTracks as $track) {
                        $normalizedExisting = \App\Http\Controllers\MusicTranscriptionController::normalizeLyrics($track->lyrics);
                        if (empty($normalizedExisting)) {
                            continue;
                        }
                        
                        similar_text($normalizedNew, $normalizedExisting, $percent);
                        if ($percent >= 85.0) {
                            throw \Illuminate\Validation\ValidationException::withMessages([
                                'lyrics' => "Letra muito similar (" . number_format($percent, 1) . "%) à obra '{$track->title}' já cadastrada no sistema. Cadastro bloqueado por duplicidade."
                            ]);
                        }
                    }
                }
            }

            $musicData = [
                'title' => $request->title,
                'audio_file' => $audioPath,
                'audio_hash' => $audioHash,
                'pre_guia_file' => $preGuiaPath,
                'pre_guia_hash' => $preGuiaHash,
                'playback_file' => $playbackPath ?? null,
                'playback_hash' => $playbackHash ?? null,
                'track_type' => $request->track_type,
                'cover_image' => $coverPath,
                'category_id' => $request->category_id,
                'project_id' => null, // Dashboard sempre sem projeto
                'lyrics' => $lyrics,
                'composers' => $request->composers ?? [],
                'uploaded_by' => Auth::id(),
                'role_slug' => 'compositor',
                'duration' => $duration,
                'chorus_settings' => $request->chorus_settings,
                'is_instrumental' => $request->boolean('is_instrumental'),
                'external_releases_count' => $request->external_releases_count ?? 0,
                'is_active' => true,
                'status' => $status,
                'metadata' => $metadata,
                'accepted_guidelines' => true,
                'has_exclusive_license' => $request->boolean('has_exclusive_license'),
                'exclusive_license_expiration' => $request->exclusive_license_expiration,
            ];

            if ($existingMusic) {
                $shouldLogChanges = in_array($existingMusic->status, ['published', 'in_analysis', 'rejected', 'revision_pending']) || $existingMusic->changeLogs()->exists();
                $originalAttributes = $existingMusic->getOriginal();

                // Manter campos que não foram enviados se for rascunho
                $musicData = array_filter($musicData, fn($value) => !is_null($value));
                if ($request->boolean('is_instrumental')) {
                    $musicData['lyrics'] = null;
                }

                // Preservar percentuais de compositores se a obra já estiver cadastrada/publicada
                if ($shouldLogChanges && isset($musicData['composers'])) {
                    unset($musicData['composers']);
                }

                $existingMusic->update($musicData);
                $music = $existingMusic;

                // Disparar Log particular se a música for uma obra já cadastrada/publicada
                if ($shouldLogChanges && $music->wasChanged()) {
                    try {
                        app(\App\Services\MusicTrackChangeLogService::class)->logChanges(
                            $music,
                            $music->getChanges(),
                            $originalAttributes,
                            Auth::user()
                        );
                    } catch (\Throwable $e) {
                        \Illuminate\Support\Facades\Log::warning("Erro ao gerar change logs em store da música #{$music->id}: " . $e->getMessage());
                    }
                }
            } else {
                $music = MusicTrack::create($musicData);
            }

            // Sincronizar múltiplas categorias se fornecidas
            if ($request->has('category_ids')) {
                $music->categories()->sync($request->category_ids);
                
                // Atualizar o category_id principal se não definido ou se quisermos o primeiro da lista
                if (!$music->category_id && count($request->category_ids) > 0) {
                    $music->update(['category_id' => $request->category_ids[0]]);
                }
            } elseif ($request->category_id) {
                // Se apenas o category_id antigo foi enviado, sincroniza ele também
                $music->categories()->sync([$request->category_id]);
            }

            // Sincronizar editora se informada
            if ($request->has('publisher_id')) {
                if (!empty($request->publisher_id)) {
                    \App\Models\PublisherMusicTrack::updateOrCreate(
                        ['music_track_id' => $music->id, 'user_id' => Auth::id()],
                        [
                            'publisher_id' => $request->publisher_id,
                            'publisher_share' => $request->input('publisher_share', 100.00),
                            'assigned_at' => now(),
                        ]
                    );
                } else {
                    \App\Models\PublisherMusicTrack::where('music_track_id', $music->id)
                        ->where('user_id', Auth::id())
                        ->delete();
                }
            }

            DB::commit();

            // Gerar prévias ultraleves de 15s e 40s (sem FFmpeg)
            try {
                app(AudioPreviewService::class)->generateForTrack($music);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao gerar preview em store: " . $e->getMessage());
            }



            // Disparar análise de indicadores se for guia produzida
            if ($music->track_type === 'produzida' && !empty($music->lyrics)) {
                $shouldAnalyze = true;
                
                if ($existingMusic) {
                    // Verifica se a letra mudou ou se ainda não tem indicador gerado
                    $lyricsChanged = $existingMusic->wasChanged('lyrics');
                    $hasIndicator = \App\Models\MusicIndicator::where('music_track_id', $music->id)->exists();
                    
                    if (!$lyricsChanged && $hasIndicator) {
                        $shouldAnalyze = false;
                    }
                }

                if ($shouldAnalyze) {
                    \App\Jobs\AnalyzeMusicIndicators::dispatchAfterResponse($music);
                }
            }
            if (in_array($music->status, ['in_analysis', 'revision_pending']) && !$wasPublished) {
                \App\Services\NotificationService::notifyNewMusicSubmitted(Auth::user()->name ?? 'Compositor', $music->title, $music->id);
                
                // ✅ Notificação de confirmação e protocolo para o próprio compositor
                if (Auth::user()) {
                    try {
                        \App\Services\NotificationService::notifyMusicSubmissionConfirmation(Auth::user(), $music);
                    } catch (\Throwable $e) {
                        \Log::warning("Erro ao enviar confirmação de envio para compositor: " . $e->getMessage());
                    }
                }

                // ✅ Notificação para coautores cadastrados (Sino, E-mail, Web Push)
                try {
                    \App\Services\NotificationService::notifyAllCoauthorsOnNewMusic($music, Auth::user());
                } catch (\Throwable $e) {
                    \Log::warning("Erro ao notificar coautores sobre nova obra: " . $e->getMessage());
                }

                if ($music->status === 'revision_pending' && $isResubmission) {
                    \App\Models\MusicCuratorshipLog::create([
                        'music_track_id' => $music->id,
                        'user_id' => Auth::id(),
                        'action' => 'resubmitted',
                        'reason' => 'O compositor realizou ajustes e reabriu a música para análise curatorial.',
                    ]);
                } elseif ($music->status === 'in_analysis' && $isFirstSubmission) {
                    \App\Models\MusicCuratorshipLog::create([
                        'music_track_id' => $music->id,
                        'user_id' => Auth::id(),
                        'action' => 'submitted',
                        'reason' => 'Música enviada para análise curatorial.',
                    ]);
                }
            }

            // ✅ Se for atualização de música existente, notifica os coautores sobre alterações
            if ($existingMusic && is_array($music->composers) && Auth::user()) {
                foreach ($music->composers as $coauthorData) {
                    $coauthorId = $coauthorData['id'] ?? null;
                    if ($coauthorId && $coauthorId != Auth::id()) {
                        $coauthorUser = \App\Models\User::find($coauthorId);
                        if ($coauthorUser) {
                            try {
                                \App\Services\NotificationService::notifyCoauthorMusicUpdated($coauthorUser, Auth::user(), $music, 'atualizada');
                            } catch (\Throwable $e) {
                                \Log::warning("Erro ao notificar coautor sobre edição da obra: " . $e->getMessage());
                            }
                        }
                    }
                }
            }

            // ✅ Se música publicada teve alteração de áudio, disparar dupla notificação para todos os compositores
            if ($wasPublished && $audioChanged && Auth::user()) {
                $audioDesc = collect([
                    $request->hasFile('pre_guia_file')  ? 'Arquivo de pré-guia substituído'               : null,
                    $request->hasFile('audio_file')     ? 'Arquivo de áudio principal substituído'         : null,
                    $request->hasFile('playback_file')  ? 'Arquivo de playback instrumental substituído'   : null,
                ])->filter()->implode(' • ');

                try {
                    \App\Services\NotificationService::notifyMusicSentToCuratorshipDueToAudioChange(
                        $music, Auth::user(), $audioDesc
                    );
                } catch (\Throwable $e) {
                    \Log::warning("Erro ao disparar dupla notificação por alteração de áudio: " . $e->getMessage());
                }
            }

            
            $successMessage = $existingMusic ? 'Música atualizada com sucesso!' : 'Música cadastrada com sucesso!';

            if ($request->wantsJson() && !$request->header('X-Inertia')) {
                return response()->json([
                    'success' => true,
                    'message' => $successMessage,
                    'music' => $music
                ]);
            }

            return redirect()->back()
                ->with('saved_music_id', $music->id)
                ->with('saved_music_title', $music->title)
                ->with('success', $successMessage);

        } catch (\Exception $e) {
            DB::rollBack();
            $errorMessage = ($existingMusic ? 'Erro ao atualizar música: ' : 'Erro ao cadastrar música: ') . $e->getMessage();
            if ($request->wantsJson() && !$request->header('X-Inertia')) {
                return response()->json([
                    'success' => false,
                    'message' => $errorMessage
                ], 500);
            }
            return back()->with('error', $errorMessage)->withInput();
        }
    }


    /**
     * Atualiza a música existente.
     */
    public function update(Request $request, MusicTrack $music)
    {
        $this->authorizeOwner($music);

        // Decodificar JSON strings se chegarem via FormData
        if ($request->has('composers') && is_string($request->composers)) {
            $request->merge(['composers' => json_decode($request->composers, true)]);
        }
        if ($request->has('category_ids') && is_string($request->category_ids)) {
            $request->merge(['category_ids' => json_decode($request->category_ids, true)]);
        }
        if ($request->has('chorus_settings') && is_string($request->chorus_settings)) {
            $request->merge(['chorus_settings' => json_decode($request->chorus_settings, true)]);
        }

        $request->validate([
            'title' => 'required|string|max:255',
            'pre_guia_file' => 'nullable|file|mimes:mp3,wav,ogg,m4a|max:20480',
            'audio_file'    => 'nullable|file|mimes:mp3,wav,ogg,m4a|max:20480',
            'playback_file' => 'nullable|file|mimes:mp3,wav,ogg,m4a|max:20480',
            'category_id' => 'nullable|exists:music_categories,id',
            'category_ids' => 'nullable|array',
            'category_ids.*' => 'exists:music_categories,id',
            'lyrics' => 'nullable|string',
            'composers' => 'nullable|array',
            'is_instrumental' => 'nullable|boolean',
            'external_releases_count' => 'nullable|integer|min:0',
        ]);

        // Validação do Refrão no Update
        $minStart = (float) Setting::getValue('chorus_min_start', 0);
        $maxDur = (float) Setting::getValue('chorus_max_duration', 45);

        if ($request->has('chorus_settings')) {
            foreach ($request->chorus_settings as $type => $set) {
                if (isset($set['start']) && isset($set['end'])) {
                    if ($set['start'] < 0) {
                        $msg = "O refrão (" . ($type == 'pre' ? 'Pré-guia' : 'Produzida') . ") não pode ter tempo inicial negativo.";
                        if ($request->wantsJson() && !$request->header('X-Inertia')) return response()->json(['success' => false, 'message' => $msg], 422);
                        return back()->with('error', $msg)->withInput();
                    }
                    if (($set['end'] - $set['start']) > $maxDur) {
                        $msg = "O refrão (" . ($type == 'pre' ? 'Pré-guia' : 'Produzida') . ") não pode ter mais de {$maxDur} segundos.";
                        if ($request->wantsJson() && !$request->header('X-Inertia')) return response()->json(['success' => false, 'message' => $msg], 422);
                        return back()->with('error', $msg)->withInput();
                    }
                }
            }
        }

        try {
            DB::beginTransaction();

            $updateData = [
                'title' => $request->title,
                'category_id' => $request->category_id,
                'project_id' => null, // Garantir que permaneça sem projeto
                'lyrics' => $request->boolean('is_instrumental') ? null : $request->lyrics,
                'track_type' => $request->track_type,
                'composers' => $request->composers ?? [],
                'chorus_settings' => $request->chorus_settings,
                'is_instrumental' => $request->boolean('is_instrumental'),
                'external_releases_count' => $request->external_releases_count ?? 0,
            ];

            if ($request->has('chorus_settings')) {
                $authUser = Auth::user();
                $isAdmin = method_exists($authUser, 'hasRole') && ($authUser->hasRole('admin') || $authUser->hasRole('super-admin'));
                if ($isAdmin) {
                    $updateData['needs_chorus_review'] = false;
                    $updateData['chorus_review_requested_at'] = null;
                    $updateData['chorus_review_suggested_start'] = null;
                    $updateData['chorus_review_suggested_by'] = null;
                    $updateData['chorus_review_notes'] = null;
                }
            }

            // Lógica de armazenamento de arquivos no update
            if ($request->track_type === 'pre-guia') {
                if ($request->hasFile('pre_guia_file')) {
                    $preGuiaFile = $request->file('pre_guia_file');
                    $preGuiaHash = $this->calculateFileHash($preGuiaFile);
                    $this->validateUniqueHash($preGuiaHash, $music->id);

                    if ($music->pre_guia_file) Storage::disk('public')->delete($music->pre_guia_file);
                    $path = $preGuiaFile->store('music-tracks', 'public');
                    $updateData['audio_file'] = $path;
                    $updateData['pre_guia_file'] = $path;
                    $updateData['audio_hash'] = $preGuiaHash;
                    $updateData['pre_guia_hash'] = $preGuiaHash;
                    $updateData['duration'] = $this->extractDuration($preGuiaFile);
                }
            } else {
                if ($request->hasFile('audio_file')) {
                    $audioFile = $request->file('audio_file');
                    $audioHash = $this->calculateFileHash($audioFile);
                    $this->validateUniqueHash($audioHash, $music->id);

                    if ($music->audio_file) Storage::disk('public')->delete($music->audio_file);
                    $updateData['audio_file'] = $audioFile->store('music-tracks', 'public');
                    $updateData['audio_hash'] = $audioHash;
                    $updateData['duration'] = $this->extractDuration($audioFile);
                }
                if ($request->hasFile('pre_guia_file')) {
                    $preGuiaFile = $request->file('pre_guia_file');
                    $preGuiaHash = $this->calculateFileHash($preGuiaFile);
                    $this->validateUniqueHash($preGuiaHash, $music->id);

                    if ($music->pre_guia_file && $music->pre_guia_file !== $music->audio_file) {
                        Storage::disk('public')->delete($music->pre_guia_file);
                    }
                    $updateData['pre_guia_file'] = $preGuiaFile->store('music-pre-guias', 'public');
                    $updateData['pre_guia_hash'] = $preGuiaHash;
                }
            }

            $isPublishedTrack = in_array($music->status, ['published', 'in_analysis', 'rejected', 'revision_pending']) || $music->changeLogs()->exists();

            if ($request->hasFile('playback_file')) {
                $playbackFile = $request->file('playback_file');
                $playbackHash = $this->calculateFileHash($playbackFile);
                $this->validateUniqueHash($playbackHash, $music->id);

                if (!$isPublishedTrack && $music->playback_file) Storage::disk('public')->delete($music->playback_file);
                $updateData['playback_file'] = $playbackFile->store('music-playbacks', 'public');
                $updateData['playback_hash'] = $playbackHash;
            }

            if ($request->hasFile('cover_image')) {
                if ($music->cover_image) {
                    ImageThumbnailService::deleteMusicCoverThumbnails($music->cover_image);
                    if (!$isPublishedTrack) Storage::disk('public')->delete($music->cover_image);
                }
                $updateData['cover_image'] = $request->file('cover_image')->store('music-covers', 'public');
                ImageThumbnailService::generateMusicCoverThumbnails($updateData['cover_image']);
                ImageBrandingService::generateBrandedCopyForStorage($updateData['cover_image']);
            } elseif ($request->filled('cover_image') && is_string($request->input('cover_image'))) {
                $rawCover = $request->input('cover_image');
                $parsedPath = parse_url($rawCover, PHP_URL_PATH) ?: $rawCover;
                $cleanCover = ltrim(str_replace(['/storage/', 'storage/', 'public/'], '', $parsedPath), '/');
                if (str_starts_with($cleanCover, 'music-covers/')) {
                    if ($music->cover_image && $music->cover_image !== $cleanCover) {
                        ImageThumbnailService::deleteMusicCoverThumbnails($music->cover_image);
                    }
                    $updateData['cover_image'] = $cleanCover;
                    ImageThumbnailService::generateMusicCoverThumbnails($cleanCover);
                    ImageBrandingService::generateBrandedCopyForStorage($cleanCover);
                }
            }

            // Validar unicidade interna dos arquivos no mesmo cadastro (exceto se for track_type = pre-guia)
            $finalAudioHash = isset($updateData['audio_hash']) ? $updateData['audio_hash'] : $music->audio_hash;
            $finalPreGuiaHash = isset($updateData['pre_guia_hash']) ? $updateData['pre_guia_hash'] : $music->pre_guia_hash;
            $finalPlaybackHash = isset($updateData['playback_hash']) ? $updateData['playback_hash'] : $music->playback_hash;
            $trackType = isset($updateData['track_type']) ? $updateData['track_type'] : $music->track_type;

            if ($trackType === 'produzida') {
                if ($finalAudioHash && $finalPreGuiaHash && $finalAudioHash === $finalPreGuiaHash) {
                    throw new \Exception("A Pré-guia e a Guia Produzida não podem ser o mesmo arquivo de áudio.");
                }
            }
            if ($finalAudioHash && $finalPlaybackHash && $finalAudioHash === $finalPlaybackHash) {
                throw new \Exception("O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Guia Produzida.");
            }
            if ($finalPreGuiaHash && $finalPlaybackHash && $finalPreGuiaHash === $finalPlaybackHash) {
                throw new \Exception("O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Pré-guia.");
            }

            $originalAttributes = $music->getOriginal();
            $music->update($updateData);

            // Disparar Log particular se a música for uma obra já cadastrada/publicada
            if ($isPublishedTrack && $music->wasChanged()) {
                try {
                    app(\App\Services\MusicTrackChangeLogService::class)->logChanges(
                        $music,
                        $music->getChanges(),
                        $originalAttributes,
                        Auth::user()
                    );
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("Erro ao gerar change logs em update da música #{$music->id}: " . $e->getMessage());
                }
            }

            // Sincronizar múltiplas categorias
            if ($request->has('category_ids')) {
                $music->categories()->sync($request->category_ids);
                
                // Manter o category_id principal sincronizado com o primeiro
                if (count($request->category_ids) > 0) {
                    $music->update(['category_id' => $request->category_ids[0]]);
                }
            } elseif ($request->category_id) {
                $music->categories()->sync([$request->category_id]);
            }

            DB::commit();

            // Gerar prévias ultraleves de 15s e 40s (sem FFmpeg)
            try {
                app(AudioPreviewService::class)->generateForTrack($music);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao gerar preview em update: " . $e->getMessage());
            }

            return redirect()->back()
                ->with('success', 'Música atualizada com sucesso!');

        } catch (\Exception $e) {
            DB::rollBack();
            if ($request->wantsJson() && !$request->header('X-Inertia')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao atualizar música: ' . $e->getMessage()
                ], 500);
            }
            return back()->with('error', 'Erro ao atualizar música: ' . $e->getMessage())->withInput();
        }
    }

    /**
     * Remove a música.
     */
    public function destroy(MusicTrack $music)
    {
        $this->authorizeOwner($music);

        // ✅ Notificar coautores sobre a exclusão da obra em parceria
        if (is_array($music->composers) && Auth::user()) {
            foreach ($music->composers as $coauthorData) {
                $coauthorId = $coauthorData['id'] ?? null;
                if ($coauthorId && $coauthorId != Auth::id()) {
                    $coauthorUser = \App\Models\User::find($coauthorId);
                    if ($coauthorUser) {
                        try {
                            \App\Services\NotificationService::notifyCoauthorMusicUpdated($coauthorUser, Auth::user(), $music, 'excluída');
                        } catch (\Throwable $e) {
                            \Log::warning("Erro ao notificar coautor sobre exclusão da obra: " . $e->getMessage());
                        }
                    }
                }
            }
        }

        if ($music->audio_file) Storage::disk('public')->delete($music->audio_file);
        if ($music->cover_image) {
            ImageThumbnailService::deleteMusicCoverThumbnails($music->cover_image);
            Storage::disk('public')->delete($music->cover_image);
        }
        try {
            app(AudioPreviewService::class)->deletePreviews($music);
        } catch (\Throwable $e) {}
        
        $music->delete();

        return redirect()->route('dashboard.musicas.index')
            ->with('success', 'Música removida com sucesso!');
    }


    /**
     * Altera o status de ativação.
     */
    public function toggleStatus(MusicTrack $music)
    {
        $this->authorizeOwner($music);
        $music->update(['is_active' => !$music->is_active]);
        
        return response()->json(['success' => true, 'is_active' => $music->is_active]);
    }

    /**
     * Retorna as subcategorias (filhos) de uma categoria pai.
     */
    public function getCategoriesChildren($parentId)
    {
        $children = MusicCategory::where('parent_id', $parentId)
            ->active()
            ->orderBy('name')
            ->get(['id', 'name', 'parent_id']);

        return response()->json($children);
    }

    /**
     * Calcula o hash SHA-256 de um arquivo de áudio.
     */
    private function calculateFileHash($file): ?string
    {
        if (!$file || !$file->isValid()) {
            return null;
        }
        return hash_file('sha256', $file->getRealPath());
    }

    /**
     * Valida se um hash SHA-256 já existe no banco de dados de músicas.
     */
    private function validateUniqueHash($hash, $excludeMusicId = null): void
    {
        if (empty($hash)) {
            return;
        }

        $query = MusicTrack::where(function ($q) use ($hash) {
            $q->where('audio_hash', $hash)
              ->orWhere('pre_guia_hash', $hash)
              ->orWhere('playback_hash', $hash);
        });

        if ($excludeMusicId) {
            $query->where('id', '!=', $excludeMusicId);
        }

        if ($query->exists()) {
            throw new \Exception("Este arquivo de áudio já foi cadastrado na plataforma em outra música. Não é permitido enviar arquivos duplicados.");
        }
    }

    /**
     * Garante que o usuário é dono/compositor titular da obra.
     */
    private function authorizeOwner(MusicTrack $music)
    {
        if ($music->uploaded_by !== Auth::id() && !$music->composersPivot()->where('users.id', Auth::id())->exists()) {
            abort(403, 'Acesso negado.');
        }
    }

    /**
     * Extrai duração do áudio usando FFmpeg se disponível.
     */
    private function extractDuration($file)
    {
        try {
            if (function_exists('shell_exec')) {
                $path = $file->getPathname();
                $escapedPath = escapeshellarg($path);
                // Tenta usar ffprobe (assumindo que está no path)
                $command = "ffprobe -v quiet -show_entries format=duration -of csv=p=0 {$escapedPath}";
                $duration = @shell_exec($command);
                
                if ($duration) {
                    return (int) round(floatval(trim($duration)));
                }
            }
        } catch (\Throwable $e) {
            // Silently fail if ffprobe is not available or shell_exec is disabled
        }
        return null;
    }

    /**
     * Histórico de Curadoria de todas as músicas do usuário
     */
    public function history(Request $request)
    {
        $user = Auth::user();
        
        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        $logs = \App\Models\MusicCuratorshipLog::with(['musicTrack.category', 'admin'])
            ->whereHas('musicTrack', function($query) use ($user, $activeRole) {
                $query->where(function($q) use ($user) {
                    $q->where('uploaded_by', $user->id)
                      ->orWhereHas('composersPivot', function($subQ) use ($user) {
                          $subQ->where('users.id', $user->id);
                      });
                });
            })
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return Inertia::render('DashboardV2/Musicas/History', [
            'user' => $user,
            'logs' => $logs
        ]);
    }

    /**
     * Gera a capa da música via IA e abate o custo de créditos configurado.
     */
    public function generateCoverWithAI(Request $request, \App\Services\AIService $aiService)
    {
        @set_time_limit(180);
        $user = Auth::user();

        $cost = (int) (Setting::getValue('ai_cover_generation_credit_cost', null, 'musicas') 
            ?? Setting::getValue('ai_art_generation_credit_cost', 1));

        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'error'   => "Saldo insuficiente. Você possui {$user->credits} crédito(s) e a geração de capa por IA requer {$cost} crédito(s).",
                'user_credits' => $user->credits,
                'required_credits' => $cost,
            ], 422);
        }

        $songTitle = trim($request->input('song_title', 'Sem Título'));
        $customPrompt = $request->input('custom_prompt');
        $includeProfilePhoto = $request->boolean('include_profile_photo', false);
        $includeLyrics = $request->boolean('include_lyrics', true);
        $lyricsText = $request->input('lyrics') ?: $request->input('letra');
        $musicId = $request->input('music_id');
        if (empty($lyricsText) && !empty($musicId)) {
            $musicTrack = \App\Models\MusicTrack::find($musicId);
            if ($musicTrack) {
                $lyricsText = $musicTrack->lyrics ?: ($musicTrack->letra ?? null);
            }
        }
        $customImages = (array) $request->input('custom_images', []);

        $safetyCheck = \App\Services\PromptSafetyValidator::validate($customPrompt);
        if (!$safetyCheck['is_safe']) {
            return response()->json([
                'success' => false,
                'error'   => $safetyCheck['reason']
            ], 422);
        }

        if (!empty($lyricsText)) {
            $lyricsCheck = \App\Services\PromptSafetyValidator::validate($lyricsText);
            if (!$lyricsCheck['is_safe']) {
                return response()->json([
                    'success' => false,
                    'error'   => $lyricsCheck['reason']
                ], 422);
            }
        }

        try {
            $coverUrl = $aiService->generateMusicCoverArt(
                $user,
                $songTitle,
                $customPrompt,
                $includeProfilePhoto,
                $includeLyrics,
                $lyricsText,
                $customImages
            );

            if ($cost > 0) {
                $user->decrement('credits', $cost);
                $user->update(['credits_updated_at' => now()]);

                Transaction::create([
                    'user_id' => $user->id,
                    'type' => 'debit',
                    'category' => 'ai_cover',
                    'amount' => $cost,
                    'description' => "Geração de Capa com IA para a música '{$songTitle}'",
                    'metadata' => [
                        'song_title' => $songTitle,
                        'cover_url' => $coverUrl
                    ]
                ]);
            }

            return response()->json([
                'success' => true,
                'cover_url' => $coverUrl,
                'user_credits' => $user->fresh()->credits,
                'message' => 'Capa da música gerada com sucesso!',
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('[MusicController] Erro ao gerar capa por IA: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'error' => 'Ocorreu um erro ao gerar a capa com IA: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Valida a imagem da capa enviada pelo usuário via OCR para alertar se houver texto.
     */
    public function validateCoverOcr(Request $request)
    {
        $imageInput = $request->file('cover_image') ?: $request->input('cover_image');

        if (!$imageInput) {
            return response()->json(['success' => true, 'has_text' => false]);
        }

        $ocrResult = \App\Services\CoverOcrDetector::detectText($imageInput);

        return response()->json([
            'success' => true,
            'has_text' => $ocrResult['has_text'],
            'detected_text' => $ocrResult['detected_text'],
            'warning' => $ocrResult['warning']
        ]);
    }
}
