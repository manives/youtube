<?php

namespace App\Http\Controllers\Editora;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\Payment;
use App\Models\Contrato;
use App\Models\Publisher;
use App\Models\PublisherLicenseSettlement;
use App\Models\PublisherLinkHistory;
use App\Models\PublisherMusicTrack;
use App\Models\PublisherStatement;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class EditoraManagementController extends Controller
{
    /**
     * Tela: Vincular Compositores à Editora Logada
     */
    public function compositoresIndex(Request $request)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            return redirect()->route('login');
        }

        // Garante que a editora possua os contratos padrão da plataforma
        app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editora);

        // Todos os vínculos (pendentes, aceitos, recusados) desta editora com compositores
        $linkedPublishers = Publisher::where('publisher_user_id', $editora->id)
            ->with([
                'user:id,name,nome_artistico,email,profile_photo,cpf,cnpj,phone',
                'publisherMusicTracks.musicTrack:id,title,uploaded_by',
            ])
            ->orderByDesc('created_at')
            ->get()
            ->map(function (Publisher $pub) {
                $composer = $pub->user;
                $totalComposerTracks = $composer
                    ? MusicTrack::where('uploaded_by', $composer->id)->count()
                    : 0;

                return [
                    'id' => $pub->id,
                    'composer_id' => $pub->user_id,
                    'composer_name' => $composer ? ($composer->nome_artistico ?: $composer->name) : 'Compositor',
                    'composer_full_name' => $composer?->name,
                    'composer_email' => $composer?->email,
                    'composer_photo' => $composer?->profile_photo,
                    'composer_document' => $composer ? ($composer->cpf ?: $composer->cnpj) : null,
                    'status' => $pub->status ?: 'accepted',
                    'default_share' => (float) ($pub->default_share ?? 50.00),
                    'is_full_catalog' => (bool) $pub->is_full_catalog,
                    'linked_tracks_count' => $pub->is_full_catalog
                        ? $totalComposerTracks
                        : $pub->publisherMusicTracks->where('status', 'accepted')->count(),
                    'pending_tracks_count' => $pub->publisherMusicTracks->where('status', 'pending')->count(),
                    'total_composer_tracks' => $totalComposerTracks,
                    'notes' => $pub->notes,
                    'created_at' => $pub->created_at?->format('d/m/Y H:i'),
                    'responded_at' => $pub->responded_at?->format('d/m/Y H:i'),
                ];
            });

        // Lista de compositores ativos na plataforma para busca/seleção
        $composers = User::whereHas('roles', function ($q) {
                $q->where('slug', 'compositor');
            })
            ->where('id', '!=', $editora->id)
            ->select('id', 'name', 'nome_artistico', 'email', 'profile_photo', 'cpf', 'cnpj')
            ->withCount(['uploadedMusicTracks as tracks_count'])
            ->orderBy('name')
            ->get()
            ->map(function ($c) {
                return [
                    'id' => $c->id,
                    'name' => $c->nome_artistico ? "{$c->nome_artistico} ({$c->name})" : $c->name,
                    'display_name' => $c->nome_artistico ?: $c->name,
                    'email' => $c->email,
                    'photo_url' => $c->profile_photo,
                    'tracks_count' => (int) ($c->tracks_count ?? 0),
                ];
            });

        // Histórico de relacionamentos / vínculos desfeitos (para fins de auditoria e transparência)
        $linkHistories = PublisherLinkHistory::where('publisher_user_id', $editora->id)
            ->with('composerUser:id,name,nome_artistico,email,profile_photo,cpf,cnpj')
            ->orderByDesc('unlinked_at')
            ->get()
            ->map(function (PublisherLinkHistory $h) {
                $c = $h->composerUser;
                $defaultShare = (float) $h->default_share;
                $composerShare = round(max(0, 100 - $defaultShare), 2);

                $tracks = [];
                if (!empty($h->tracks_snapshot)) {
                    $tracks = is_array($h->tracks_snapshot) ? $h->tracks_snapshot : json_decode($h->tracks_snapshot, true);
                }

                return [
                    'id' => $h->id,
                    'composer_id' => $h->composer_user_id,
                    'composer_name' => $c ? ($c->nome_artistico ?: $c->name) : 'Compositor',
                    'composer_full_name' => $c?->name,
                    'composer_email' => $c?->email,
                    'composer_photo' => $c?->profile_photo,
                    'composer_document' => $c ? ($c->cpf ?: $c->cnpj) : null,
                    'default_share' => $defaultShare,
                    'composer_share' => $composerShare,
                    'is_full_catalog' => (bool) $h->is_full_catalog,
                    'scope_label' => $h->is_full_catalog ? 'Todo o Catálogo' : 'Obras Específicas',
                    'requested_at' => $h->requested_at ? $h->requested_at->format('d/m/Y H:i') : null,
                    'accepted_at' => $h->accepted_at ? $h->accepted_at->format('d/m/Y H:i') : 'Não chegou a autorizar',
                    'unlinked_at' => $h->unlinked_at ? $h->unlinked_at->format('d/m/Y H:i') : null,
                    'unlinked_by_role' => $h->unlinked_by_role,
                    'unlinked_by_label' => $h->unlinked_by_role === 'compositor' ? 'Desvinculado pelo Compositor' : 'Desvinculado pela Editora',
                    'track_count' => count($tracks) ?: (int) $h->track_count,
                    'tracks' => $tracks,
                    'notes' => $h->notes,
                ];
            });

        return Inertia::render('Editora/Compositores/Index', [
            'linkedPublishers' => $linkedPublishers,
            'composers' => $composers,
            'linkHistories' => $linkHistories,
        ]);
    }

    /**
     * Envia uma solicitação de vínculo da Editora logada para um Compositor
     */
    public function storeComposerLink(Request $request)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            return redirect()->route('login');
        }

        // Garante que a editora possua os contratos padrão da plataforma
        app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editora);

        $validated = $request->validate([
            'composer_id' => 'required|exists:users,id',
            'default_share' => 'required|numeric|min:0.01|max:100',
            'is_full_catalog' => 'boolean',
            'notes' => 'nullable|string|max:1000',
        ]);

        $composer = User::findOrFail($validated['composer_id']);
        $isFullCatalog = (bool) ($validated['is_full_catalog'] ?? false);
        $share = (float) $validated['default_share'];

        $editoraName = $editora->nome_fantasia ?: ($editora->razao_social ?: ($editora->nome_artistico ?: $editora->name));

        $publisher = Publisher::withTrashed()
            ->where('user_id', $composer->id)
            ->where('publisher_user_id', $editora->id)
            ->first();

        if ($publisher) {
            if ($publisher->trashed()) {
                $publisher->restore();
            }
            $publisher->update([
                'name' => $editoraName,
                'email' => $editora->email,
                'document' => $editora->cnpj ?: $editora->cpf,
                'phone' => $editora->phone,
                'contact_person' => $editora->name,
                'default_share' => $share,
                'is_full_catalog' => $isFullCatalog,
                'requested_by_editora' => true,
                'status' => 'pending',
                'responded_at' => null,
                'notes' => $validated['notes'] ?? $publisher->notes,
                'is_active' => true,
            ]);
        } else {
            $publisher = Publisher::create([
                'user_id' => $composer->id,
                'publisher_user_id' => $editora->id,
                'name' => $editoraName,
                'email' => $editora->email,
                'document' => $editora->cnpj ?: $editora->cpf,
                'phone' => $editora->phone,
                'contact_person' => $editora->name,
                'statement_frequency' => 'monthly',
                'statement_day_of_month' => 5,
                'default_share' => $share,
                'is_full_catalog' => $isFullCatalog,
                'requested_by_editora' => true,
                'status' => 'pending',
                'notes' => $validated['notes'] ?? null,
                'is_active' => true,
            ]);
        }

        // Aciona os 3 canais de notificação para o compositor
        NotificationService::notifyEditoraLinkRequest(
            $composer,
            $editora,
            $publisher,
            $isFullCatalog ? 'full_catalog' : 'composer',
            $share
        );

        return redirect()->back()->with(
            'success',
            "Solicitação de vínculo enviada para {$composer->name}! O compositor foi notificado pelos 3 canais (Sino, E-mail e Web Push)."
        );
    }

    /**
     * Verifica se alguma das faixas informadas está em processo de geração de contrato.
     * Retorna array no formato [track_id => track_title].
     */
    private function getTracksInContractGeneration(array $trackIds, ?User $composer): array
    {
        if (empty($trackIds)) {
            return [];
        }

        $blockingTracks = [];

        // 1. Pagamentos ativos vinculados a essas obras onde o contrato ainda não foi gerado ou está pendente/gerando
        $payments = Payment::whereHas('licensedTracks', function ($q) use ($trackIds) {
                $q->whereIn('music_tracks.id', $trackIds);
            })
            ->whereIn('status', [
                'PAID', 'paid', 'approved', 'confirmed', 'AUTHORIZED', 'authorized', 
                'IN_ANALYSIS', 'in_analysis', 'PROCESSING', 'processing', 'WAITING', 'waiting'
            ])
            ->with(['licensedTracks' => function ($q) use ($trackIds) {
                $q->whereIn('music_tracks.id', $trackIds);
            }, 'contratos'])
            ->get();

        foreach ($payments as $payment) {
            $hasIncompleteContract = false;
            if ($payment->contratos->isEmpty()) {
                $hasIncompleteContract = true;
            } else {
                foreach ($payment->contratos as $contrato) {
                    if (in_array($contrato->arquivo, ['pendente.pdf', 'gerando.pdf']) || empty($contrato->arquivo)) {
                        $hasIncompleteContract = true;
                        break;
                    }
                }
            }

            if ($hasIncompleteContract) {
                foreach ($payment->licensedTracks as $track) {
                    $blockingTracks[$track->id] = $track->title;
                }
            }
        }

        // 2. Contratos diretos com status de arquivo 'pendente.pdf' ou 'gerando.pdf' via relacionamento payment.licensedTracks
        $pendingContratos = Contrato::where(function ($q) {
                $q->whereIn('arquivo', ['pendente.pdf', 'gerando.pdf'])
                  ->orWhereNull('arquivo')
                  ->orWhere('arquivo', '');
            })
            ->whereHas('payment.licensedTracks', function ($q) use ($trackIds) {
                $q->whereIn('music_tracks.id', $trackIds);
            })
            ->with('payment.licensedTracks')
            ->get();

        foreach ($pendingContratos as $contrato) {
            if ($contrato->payment && $contrato->payment->licensedTracks) {
                foreach ($contrato->payment->licensedTracks as $track) {
                    if (in_array($track->id, $trackIds)) {
                        $blockingTracks[$track->id] = $track->title;
                    }
                }
            }
        }

        // 3. Contratos do cedente (compositor) que apontam para a música via dados_adicionais
        if ($composer) {
            $composerHash = hash('sha256', $composer->email);
            $composerContracts = Contrato::where(function ($q) {
                    $q->whereIn('arquivo', ['pendente.pdf', 'gerando.pdf'])
                      ->orWhereNull('arquivo')
                      ->orWhere('arquivo', '');
                })
                ->where(function ($q) use ($composer, $composerHash) {
                    $q->where('cedente_email_hash', $composerHash);
                    if ($composer->cpf_hash) {
                        $q->orWhere('cedente_cpf_hash', $composer->cpf_hash);
                    }
                })
                ->get();

            foreach ($composerContracts as $c) {
                $meta = $c->dados_adicionais;
                $musicId = $meta['music_id'] ?? null;
                if ($musicId && in_array($musicId, $trackIds)) {
                    $track = MusicTrack::find($musicId);
                    $blockingTracks[$musicId] = $track?->title ?? $c->titulo ?? "Obra #{$musicId}";
                }
            }
        }

        return $blockingTracks;
    }

    /**
     * Remove um vínculo de compositor com a editora logada
     */
    public function destroyComposerLink(Request $request, Publisher $publisher)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            return redirect()->route('login');
        }

        // Garante que a editora possua os contratos padrão da plataforma
        app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editora);
        if ((int) $publisher->publisher_user_id !== (int) $editora->id) {
            abort(403, 'Acesso negado.');
        }

        $composer = $publisher->user;
        $unlinkedAt = now();

        // 1. Identificar todas as músicas vinculadas
        $specificTrackIds = PublisherMusicTrack::where('publisher_id', $publisher->id)->pluck('music_track_id')->toArray();
        $allCoveredTrackIds = $specificTrackIds;
        if ($publisher->is_full_catalog) {
            $composerTrackIds = MusicTrack::where('uploaded_by', $publisher->user_id)->pluck('id')->toArray();
            $allCoveredTrackIds = array_unique(array_merge($specificTrackIds, $composerTrackIds));
        }

        // 2. REGRA DE BLOQUEIO: Caso exista alguma música em processo de geração de contrato, o vínculo não poderá ser desfeito
        if ($composer) {
            $blockingTracks = $this->getTracksInContractGeneration($allCoveredTrackIds, $composer);
            if (!empty($blockingTracks)) {
                $tracksList = implode(', ', array_unique($blockingTracks));
                return redirect()->back()->with('error', "Não é possível desvincular o compositor no momento, pois a(s) seguinte(s) obra(s) vinculada(s) está(ão) em processo de geração de contrato: {$tracksList}. Aguarde a conclusão do contrato para tentar novamente.");
            }
        }

        $tracksCount = count($allCoveredTrackIds);
        $sharePercentage = (float) ($publisher->default_share ?? 50.00);

        // Snapshot detalhado de cada música e seus respectivos percentuais
        $tracksSnapshot = [];
        if (!empty($allCoveredTrackIds)) {
            $tracksModels = MusicTrack::with('category')->whereIn('id', $allCoveredTrackIds)->get();
            $pmtShares = PublisherMusicTrack::where('publisher_id', $publisher->id)->pluck('publisher_share', 'music_track_id')->toArray();

            foreach ($tracksModels as $t) {
                $pubShare = isset($pmtShares[$t->id]) ? (float) $pmtShares[$t->id] : $sharePercentage;
                $tracksSnapshot[] = [
                    'id' => $t->id,
                    'title' => $t->title,
                    'genre' => $t->category?->name ?? 'Geral',
                    'cover_image' => $t->cover_image,
                    'publisher_share' => $pubShare,
                    'composer_share' => round(max(0, 100 - $pubShare), 2),
                ];
            }
        }

        // Registra no histórico de desvínculos
        PublisherLinkHistory::create([
            'publisher_id' => $publisher->id,
            'publisher_user_id' => $editora->id,
            'composer_user_id' => $publisher->user_id,
            'link_type' => $publisher->is_full_catalog ? 'full_catalog' : 'tracks',
            'default_share' => $sharePercentage,
            'is_full_catalog' => (bool) $publisher->is_full_catalog,
            'requested_at' => $publisher->created_at,
            'accepted_at' => $publisher->responded_at,
            'unlinked_at' => $unlinkedAt,
            'unlinked_by_user_id' => $editora->id,
            'unlinked_by_role' => 'editora',
            'track_count' => count($tracksSnapshot) ?: $tracksCount,
            'tracks_snapshot' => $tracksSnapshot,
            'notes' => $publisher->notes,
        ]);

        if ($composer) {
            NotificationService::notifyEditoraUnlinked(
                recipient: $composer,
                actor: $editora,
                scopeDescription: $publisher->is_full_catalog ? 'Todo o Catálogo Musical' : 'Obras Vinculadas',
                sharePercentage: (float) ($publisher->default_share ?? 50.00),
                unlinkedByRole: 'editora'
            );
        }

        // Automaticamente remove todos os vínculos das músicas
        PublisherMusicTrack::where('publisher_id', $publisher->id)->delete();
        $publisher->delete();

        return redirect()->back()->with('success', 'Vínculo com o compositor e suas obras removido com sucesso.');
    }

    /**
     * Tela: Vincular Obras à Editora Logada
     * A editora seleciona o compositor vinculado e informa se vai gerenciar todo o catálogo ou músicas específicas.
     * Enquanto a editora não tiver um compositor vinculado (status = accepted), exibe o alerta de bloqueio.
     */
    public function obrasIndex(Request $request)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            return redirect()->route('login');
        }

        // Garante que a editora possua os contratos padrão da plataforma
        app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editora);

        // Busca apenas os compositores que JÁ ESTÃO VINCULADOS (autorizados) a esta editora
        $acceptedPublishers = Publisher::where('publisher_user_id', $editora->id)
            ->where('status', 'accepted')
            ->where('is_active', true)
            ->get()
            ->keyBy('user_id');

        $linkedComposerIds = $acceptedPublishers->keys()->toArray();

        $pendingComposersCount = Publisher::where('publisher_user_id', $editora->id)
            ->where('status', 'pending')
            ->count();

        // Compositores vinculados com suas obras (próprias e coautorias) para seleção
        $composers = empty($linkedComposerIds)
            ? collect()
            : User::whereIn('id', $linkedComposerIds)
                ->select('id', 'name', 'nome_artistico', 'email', 'profile_photo')
                ->orderBy('name')
                ->get()
                ->map(function ($c) use ($acceptedPublishers) {
                    $pub = $acceptedPublishers->get($c->id);
                    $composerTracks = MusicTrack::where(function ($q) use ($c) {
                            $q->where('uploaded_by', $c->id)
                              ->orWhereHas('composersPivot', fn ($cq) => $cq->where('users.id', $c->id));
                        })
                        ->select('id', 'title', 'uploaded_by', 'status', 'created_at')
                        ->orderBy('title')
                        ->get();

                    return [
                        'id' => $c->id,
                        'name' => $c->nome_artistico ? "{$c->nome_artistico} ({$c->name})" : $c->name,
                        'display_name' => $c->nome_artistico ?: $c->name,
                        'email' => $c->email,
                        'photo_url' => $c->profile_photo,
                        'default_share' => (float) ($pub?->default_share ?? 50.00),
                        'is_full_catalog' => (bool) ($pub?->is_full_catalog ?? false),
                        'tracks' => $composerTracks->map(fn ($t) => [
                            'id' => $t->id,
                            'title' => $t->title,
                            'status' => $t->status,
                            'created_at' => $t->created_at?->format('d/m/Y'),
                        ])->values(),
                    ];
                });

        // Vínculos de Catálogo Completo desta editora
        $fullCatalogLinks = Publisher::where('publisher_user_id', $editora->id)
            ->where('is_full_catalog', true)
            ->with('user:id,name,nome_artistico,email,profile_photo')
            ->orderByDesc('updated_at')
            ->get()
            ->map(function (Publisher $pub) {
                $composer = $pub->user;
                $tracksCount = $composer
                    ? MusicTrack::where(function ($q) use ($composer) {
                        $q->where('uploaded_by', $composer->id)
                          ->orWhereHas('composersPivot', fn ($cq) => $cq->where('users.id', $composer->id));
                    })->count()
                    : 0;
                return [
                    'id' => $pub->id,
                    'composer_id' => $pub->user_id,
                    'composer_name' => $composer ? ($composer->nome_artistico ?: $composer->name) : 'Compositor',
                    'composer_email' => $composer?->email,
                    'publisher_share' => (float) ($pub->default_share ?? 50.00),
                    'status' => $pub->status ?: 'accepted',
                    'tracks_count' => $tracksCount,
                    'updated_at' => $pub->updated_at?->format('d/m/Y H:i'),
                ];
            });

        // Vínculos de Obras Específicas desta editora
        $publisherIds = Publisher::where('publisher_user_id', $editora->id)->pluck('id');
        $trackLinks = PublisherMusicTrack::whereIn('publisher_id', $publisherIds)
            ->with([
                'musicTrack:id,title,uploaded_by,created_at',
                'user:id,name,nome_artistico,email',
                'publisher:id,user_id,publisher_user_id,is_full_catalog,status',
            ])
            ->orderByDesc('created_at')
            ->get()
            ->map(function (PublisherMusicTrack $pmt) {
                $composer = $pmt->user;
                return [
                    'id' => $pmt->id,
                    'publisher_id' => $pmt->publisher_id,
                    'music_track_id' => $pmt->music_track_id,
                    'music_title' => $pmt->musicTrack?->title ?? 'Obra Musical',
                    'composer_id' => $pmt->user_id,
                    'composer_name' => $composer ? ($composer->nome_artistico ?: $composer->name) : 'Compositor',
                    'publisher_share' => (float) ($pmt->publisher_share ?? 50.00),
                    'status' => $pmt->status ?: 'accepted',
                    'assigned_at' => $pmt->assigned_at?->format('d/m/Y H:i') ?? $pmt->created_at?->format('d/m/Y H:i'),
                    'responded_at' => $pmt->responded_at?->format('d/m/Y H:i'),
                ];
            });

        return Inertia::render('Editora/Obras/Index', [
            'composers' => $composers,
            'hasLinkedComposer' => $composers->isNotEmpty(),
            'pendingComposersCount' => $pendingComposersCount,
            'fullCatalogLinks' => $fullCatalogLinks,
            'trackLinks' => $trackLinks,
        ]);
    }

    /**
     * Salva solicitação de vínculo de Obras (Catálogo Completo ou Músicas Específicas)
     */
    public function storeObrasLink(Request $request)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            return redirect()->route('login');
        }

        // Garante que a editora possua os contratos padrão da plataforma
        app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editora);

        $validated = $request->validate([
            'composer_id' => 'required|exists:users,id',
            'is_full_catalog' => 'required|boolean',
            'publisher_share' => 'required|numeric|min:0.01|max:100',
            'track_ids' => 'nullable|array',
            'track_ids.*' => 'integer|exists:music_tracks,id',
        ]);

        $composer = User::findOrFail($validated['composer_id']);
        $isFullCatalog = (bool) $validated['is_full_catalog'];
        $share = (float) $validated['publisher_share'];

        if (!$isFullCatalog && empty($validated['track_ids'])) {
            return redirect()->back()->withErrors([
                'track_ids' => 'Selecione ao menos uma música do compositor ou marque a opção de gerenciar todo o catálogo.',
            ]);
        }

        $editoraName = $editora->nome_fantasia ?: ($editora->razao_social ?: ($editora->nome_artistico ?: $editora->name));

        $publisher = Publisher::withTrashed()
            ->where('user_id', $composer->id)
            ->where('publisher_user_id', $editora->id)
            ->first();

        if (!$publisher) {
            $publisher = Publisher::create([
                'user_id' => $composer->id,
                'publisher_user_id' => $editora->id,
                'name' => $editoraName,
                'email' => $editora->email,
                'document' => $editora->cnpj ?: $editora->cpf,
                'phone' => $editora->phone,
                'contact_person' => $editora->name,
                'statement_frequency' => 'monthly',
                'statement_day_of_month' => 5,
                'default_share' => $share,
                'is_full_catalog' => $isFullCatalog,
                'requested_by_editora' => true,
                'status' => $isFullCatalog ? 'pending' : 'accepted',
                'is_active' => true,
            ]);
        } else {
            if ($publisher->trashed()) {
                $publisher->restore();
            }
            if ($isFullCatalog) {
                $publisher->update([
                    'name' => $editoraName,
                    'default_share' => $share,
                    'is_full_catalog' => true,
                    'requested_by_editora' => true,
                    'status' => 'pending',
                    'responded_at' => null,
                    'is_active' => true,
                ]);
            } else {
                $publisher->update([
                    'name' => $editoraName,
                    'default_share' => $share,
                    'requested_by_editora' => true,
                    'is_active' => true,
                ]);
            }
        }

        if ($isFullCatalog) {
            NotificationService::notifyEditoraLinkRequest(
                $composer,
                $editora,
                $publisher,
                'full_catalog',
                $share
            );

            return redirect()->back()->with(
                'success',
                "Solicitação de vínculo para TODO O CATÁLOGO de {$composer->name} ({$share}%) enviada com sucesso! O compositor foi notificado nos 3 canais."
            );
        }

        // Vínculo de músicas específicas (próprias ou coautorias)
        $tracks = MusicTrack::where(function ($q) use ($composer) {
                $q->where('uploaded_by', $composer->id)
                  ->orWhereHas('composersPivot', fn ($cq) => $cq->where('users.id', $composer->id));
            })
            ->whereIn('id', $validated['track_ids'])
            ->get();

        $trackTitles = [];
        foreach ($tracks as $track) {
            PublisherMusicTrack::updateOrCreate(
                [
                    'publisher_id' => $publisher->id,
                    'music_track_id' => $track->id,
                ],
                [
                    'user_id' => $composer->id,
                    'publisher_share' => $share,
                    'status' => 'pending',
                    'assigned_at' => now(),
                    'responded_at' => null,
                ]
            );
            $trackTitles[] = $track->title;
        }

        NotificationService::notifyEditoraLinkRequest(
            $composer,
            $editora,
            $publisher,
            'tracks',
            $share,
            $trackTitles
        );

        return redirect()->back()->with(
            'success',
            'Solicitação de vínculo para ' . count($trackTitles) . " obra(s) de {$composer->name} ({$share}%) enviada! O compositor foi notificado nos 3 canais."
        );
    }

    /**
     * Remove o vínculo de uma música específica
     */
    public function destroyObraLink(Request $request, PublisherMusicTrack $trackLink)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            return redirect()->route('login');
        }

        // Garante que a editora possua os contratos padrão da plataforma
        app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editora);
        $publisher = $trackLink->publisher;

        if (!$publisher || (int) $publisher->publisher_user_id !== (int) $editora->id) {
            abort(403, 'Acesso negado.');
        }

        // Verifica se a obra está em processo de geração de contrato
        $composerUser = User::find($trackLink->user_id);
        if ($composerUser) {
            $blockingTracks = $this->getTracksInContractGeneration([$trackLink->music_track_id], $composerUser);
            if (!empty($blockingTracks)) {
                return redirect()->back()->with('error', "Não é possível desvincular a obra no momento, pois ela está em processo de geração de contrato.");
            }
        }

        $trackLink->delete();

        return redirect()->back()->with('success', 'Vínculo da obra removido com sucesso.');
    }

    /**
     * Extrato de Licenciamentos da Editora:
     * Permite pesquisar por artista/compositor, enxergar todos os licenciamentos e marcar obra licenciada como quitada.
     */
    public function licenciamentosIndex(Request $request)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            return redirect()->route('login');
        }

        // Garante que a editora possua os contratos padrão da plataforma
        app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editora);
        $search = trim((string) $request->input('search', ''));
        $composerFilter = $request->input('composer_id', '');
        $settlementFilter = $request->input('status', 'all'); // all, settled, pending, processing

        /** @var \App\Services\PublisherStatementService $statementService */
        $statementService = app(\App\Services\PublisherStatementService::class);

        // 1. Busca todos os registros Publisher desta editora que estão aceitos (ou têm músicas aceitas)
        $publishers = Publisher::where('publisher_user_id', $editora->id)
            ->where('is_active', true)
            ->with(['user:id,name,nome_artistico,email', 'publisherMusicTracks'])
            ->get();

        // Mapa de track_id => [ publisher_id => ['publisher_id', 'publisher_share', 'composer_id'] ]
        // Permite representar mais de um coautor vinculado na mesma obra sem sobrescrever!
        $coveredTrackLinks = [];
        $fullCatalogComposerMap = []; // composer_id => ['publisher_id', 'publisher_share']
        $allCoveredComposerIds = [];

        foreach ($publishers as $pub) {
            if ($pub->status === 'accepted' && $pub->is_full_catalog) {
                $fullCatalogComposerMap[(int) $pub->user_id] = [
                    'publisher_id' => (int) $pub->id,
                    'publisher_share' => (float) ($pub->default_share ?? 50.00),
                ];
                $allCoveredComposerIds[] = (int) $pub->user_id;
            }

            foreach ($pub->publisherMusicTracks as $pmt) {
                if (($pmt->status ?: 'accepted') === 'accepted') {
                    $compId = (int) ($pmt->user_id ?: $pub->user_id);
                    $coveredTrackLinks[(int) $pmt->music_track_id][(int) $pub->id] = [
                        'publisher_id' => (int) $pub->id,
                        'publisher_share' => (float) ($pmt->publisher_share ?? $pub->default_share ?? 50.00),
                        'composer_id' => $compId,
                    ];
                    $allCoveredComposerIds[] = $compId;
                }
            }
        }

        // Adiciona todas as músicas (próprias e coautorias) de compositores com catálogo completo aceito
        if (!empty($fullCatalogComposerMap)) {
            $fcComposerIds = array_keys($fullCatalogComposerMap);
            $fullCatalogTracks = MusicTrack::where(function ($q) use ($fcComposerIds) {
                    $q->whereIn('uploaded_by', $fcComposerIds)
                      ->orWhereHas('composersPivot', fn ($cq) => $cq->whereIn('users.id', $fcComposerIds));
                })
                ->with('composersPivot:users.id')
                ->get(['id', 'uploaded_by', 'composers']);

            foreach ($fullCatalogTracks as $ft) {
                foreach ($fullCatalogComposerMap as $fcCompId => $info) {
                    $pubId = (int) $info['publisher_id'];
                    if (!isset($coveredTrackLinks[(int) $ft->id][$pubId]) && $statementService->composerParticipatesInTrack($ft, (int) $fcCompId)) {
                        $coveredTrackLinks[(int) $ft->id][$pubId] = [
                            'publisher_id' => $pubId,
                            'publisher_share' => (float) $info['publisher_share'],
                            'composer_id' => (int) $fcCompId,
                        ];
                    }
                }
            }
        }

        $coveredTrackIds = array_keys($coveredTrackLinks);
        $allCoveredComposerIds = array_values(array_unique(array_filter($allCoveredComposerIds)));

        // Quitações já registradas (indexadas por payment_track_publisher e fallback legado payment_track)
        $rawSettlements = PublisherLicenseSettlement::where('publisher_user_id', $editora->id)->get();
        $settlementsByFullKey = $rawSettlements->keyBy(
            fn ($s) => $s->payment_id . '_' . ($s->music_track_id ?: 0) . '_' . ($s->publisher_id ?: 0)
        );
        $settlementsByLegacyKey = $rawSettlements->keyBy(
            fn ($s) => $s->payment_id . '_' . ($s->music_track_id ?: 0) . '_' . ($s->composer_user_id ?: 0)
        );

        $licenciamentos = collect();

        if (!empty($coveredTrackIds)) {
            $payments = Payment::whereHas('licensedTracks', function ($q) use ($coveredTrackIds) {
                    $q->whereIn('music_tracks.id', $coveredTrackIds);
                })
                ->whereIn('status', ['PAID', 'paid', 'approved', 'confirmed', 'COMPLETED'])
                ->with([
                    'licensedTracks.composersPivot',
                    'licensedTracks.uploader:id,name,nome_artistico,email',
                    'user:id,name,nome_artistico,email',
                    'artist:id,nome,nome_artistico,razao_social,nome_fantasia',
                    'contratos:id,pagamento_id,titulo,arquivo,cancellation_status',
                ])
                ->orderByDesc('paid_at')
                ->orderByDesc('created_at')
                ->get();

            $financialContext = $statementService->buildFinancialContext($payments, $allCoveredComposerIds);

            foreach ($payments as $payment) {
                $artistBuyerName = $payment->customer_name
                    ?: ($payment->artist?->nome_artistico ?: ($payment->artist?->nome ?: ($payment->artist?->nome_fantasia ?: ($payment->artist?->name ?? ($payment->user?->nome_artistico ?: ($payment->user?->name ?? 'Artista / Comprador'))))));

                foreach ($payment->licensedTracks as $track) {
                    if (!isset($coveredTrackLinks[(int) $track->id])) {
                        continue;
                    }

                    foreach ($coveredTrackLinks[(int) $track->id] as $linkInfo) {
                        $composerId = (int) $linkInfo['composer_id'];
                        $publisherId = (int) $linkInfo['publisher_id'];
                        $composer = $financialContext['composers'][$composerId] ?? null;
                        $composerName = $composer
                            ? ($composer->nome_artistico ?: $composer->name)
                            : ($track->uploader && (int) $track->uploader->id === $composerId
                                ? ($track->uploader->nome_artistico ?: $track->uploader->name)
                                : 'Compositor');

                        $fin = $statementService->resolveComposerTrackFinancials(
                            $payment,
                            $track,
                            $composerId,
                            (float) $linkInfo['publisher_share'],
                            $financialContext
                        );

                        if (in_array($fin['financial_status'], ['CANCELADO', 'ESTORNADO'], true)) {
                            continue;
                        }

                        $settlementKey = "{$payment->id}_{$track->id}_{$publisherId}";
                        $settlement = $settlementsByFullKey->get($settlementKey)
                            ?? $settlementsByLegacyKey->get("{$payment->id}_{$track->id}_{$composerId}");

                        $isSettled = $statementService->isSettlementValid($settlement, $payment, $fin['can_settle']);

                        // Filtros de pesquisa (Artista comprador, Compositor ou Obra)
                        if ($search !== '') {
                            $haystack = mb_strtolower("{$artistBuyerName} {$composerName} {$track->title} {$payment->id}");
                            if (!str_contains($haystack, mb_strtolower($search))) {
                                continue;
                            }
                        }

                        if ($composerFilter !== '' && (int) $composerFilter !== $composerId) {
                            continue;
                        }

                        if ($settlementFilter === 'settled' && !$isSettled) {
                            continue;
                        }
                        if ($settlementFilter === 'pending' && ($isSettled || !$fin['can_settle'])) {
                            continue;
                        }
                        if ($settlementFilter === 'processing' && ($isSettled || $fin['can_settle'])) {
                            continue;
                        }

                        $paidDate = $payment->paid_at ?: $payment->created_at;

                        $licenciamentos->push([
                            'key' => $settlementKey,
                            'payment_id' => $payment->id,
                            'music_track_id' => $track->id,
                            'publisher_id' => $publisherId,
                            'music_title' => $track->title,
                            'composer_id' => $composerId,
                            'composer_name' => $composerName,
                            'author_share' => $fin['author_share'],
                            'artist_name' => $artistBuyerName,
                            'license_type' => $track->pivot->license_type ?? ($payment->tipo_liberacao ?? 'Licenciamento Comercial'),
                            'license_gross_amount' => $fin['license_gross_amount'],
                            'gross_amount' => $fin['composer_base_amount'],
                            'publisher_share' => $fin['publisher_share'],
                            'composer_share' => $fin['composer_share'],
                            'publisher_amount' => $fin['publisher_amount'],
                            'composer_amount' => $fin['composer_amount'],
                            'financial_status' => $fin['financial_status'],
                            'can_settle' => $fin['can_settle'],
                            'release_date' => $fin['release_date'],
                            'is_settled' => $isSettled,
                            'settled_at' => $isSettled ? $settlement?->settled_at?->format('d/m/Y H:i') : null,
                            'date' => $paidDate?->format('d/m/Y H:i'),
                        ]);
                    }
                }
            }
        }

        $stats = [
            'total_licenciamentos' => $licenciamentos->count(),
            'total_bruto' => round($licenciamentos->sum('gross_amount'), 2),
            'total_licencas_integral' => round($licenciamentos->sum('license_gross_amount'), 2),
            'total_editora' => round($licenciamentos->sum('publisher_amount'), 2),
            'total_compositor' => round($licenciamentos->sum('composer_amount'), 2),
            'quitados_count' => $licenciamentos->where('is_settled', true)->count(),
            'pendentes_count' => $licenciamentos->where('is_settled', false)->where('can_settle', true)->count(),
            'em_processamento_count' => $licenciamentos->where('is_settled', false)->where('can_settle', false)->count(),
        ];

        $linkedComposers = $publishers->map(function (Publisher $pub) {
            $c = $pub->user;
            return $c ? [
                'id' => $c->id,
                'name' => $c->nome_artistico ?: $c->name,
            ] : null;
        })->filter()->unique('id')->values();

        return Inertia::render('Editora/Licenciamentos/Index', [
            'licenciamentos' => $licenciamentos->values(),
            'stats' => $stats,
            'linkedComposers' => $linkedComposers,
            'filters' => [
                'search' => $search,
                'composer_id' => $composerFilter,
                'status' => $settlementFilter,
            ],
        ]);
    }

    /**
     * Marca ou desmarca uma obra licenciada como Quitada pela Editora
     */
    public function toggleSettlement(Request $request)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            return redirect()->route('login');
        }

        // Garante que a editora possua os contratos padrão da plataforma
        app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editora);

        $validated = $request->validate([
            'payment_id' => 'required|integer|exists:payments,id',
            'music_track_id' => 'required|integer|exists:music_tracks,id',
            'publisher_id' => 'required|integer|exists:publishers,id',
            'publisher_share' => 'nullable|numeric|min:0|max:100',
            'gross_amount' => 'nullable|numeric|min:0',
            'composer_amount' => 'nullable|numeric|min:0',
            'publisher_amount' => 'nullable|numeric|min:0',
        ]);

        $publisher = Publisher::with('publisherMusicTracks')->findOrFail($validated['publisher_id']);
        if ((int) $publisher->publisher_user_id !== (int) $editora->id) {
            abort(403, 'Acesso negado.');
        }

        /** @var \App\Services\PublisherStatementService $statementService */
        $statementService = app(\App\Services\PublisherStatementService::class);

        $payment = Payment::with('licensedTracks.composersPivot')->findOrFail($validated['payment_id']);
        $track = $payment->licensedTracks->firstWhere('id', (int) $validated['music_track_id'])
            ?? MusicTrack::with('composersPivot')->findOrFail($validated['music_track_id']);

        $trackLink = $publisher->publisherMusicTracks
            ->first(fn ($pmt) => (int) $pmt->music_track_id === (int) $track->id && ($pmt->status ?: 'accepted') === 'accepted');

        $effectiveShare = $trackLink
            ? (float) ($trackLink->publisher_share ?? $publisher->default_share ?? 50.00)
            : (float) ($publisher->default_share ?? ($validated['publisher_share'] ?? 50.00));

        $composerId = (int) ($trackLink?->user_id ?: $publisher->user_id);
        $financialContext = $statementService->buildFinancialContext([$payment], [$composerId]);
        $fin = $statementService->resolveComposerTrackFinancials($payment, $track, $composerId, $effectiveShare, $financialContext);

        $existing = PublisherLicenseSettlement::where('payment_id', $payment->id)
            ->where('music_track_id', $track->id)
            ->where('publisher_id', $publisher->id)
            ->first();

        $currentlySettled = $statementService->isSettlementValid($existing, $payment, $fin['can_settle']);
        $newStatus = $currentlySettled ? 'pending' : 'settled';

        if ($newStatus === 'settled' && !$fin['can_settle']) {
            $msg = $fin['financial_status'] === 'EM_PROCESSAMENTO'
                ? "Não é possível marcar como quitada: o recebimento deste licenciamento está com status \"Em Processamento\" na carteira do compositor (liberação prevista em {$fin['release_date']}). O repasse à editora só pode ser quitado após a liberação financeira do valor."
                : 'Não é possível marcar como quitada: o pagamento deste licenciamento foi cancelado ou estornado.';

            return redirect()->back()->with('error', $msg);
        }

        PublisherLicenseSettlement::updateOrCreate(
            [
                'payment_id' => $payment->id,
                'music_track_id' => $track->id,
                'publisher_id' => $publisher->id,
            ],
            [
                'publisher_user_id' => $editora->id,
                'composer_user_id' => $composerId,
                'publisher_share' => $fin['publisher_share'],
                'gross_amount' => $fin['composer_base_amount'],
                'composer_amount' => $fin['composer_amount'],
                'publisher_amount' => $fin['publisher_amount'],
                'status' => $newStatus,
                'settled_at' => $newStatus === 'settled' ? now() : null,
            ]
        );

        if ($newStatus === 'settled') {
            $composer = User::find($composerId);
            if ($composer && $track) {
                $editoraName = $editora->nome_fantasia ?: ($editora->razao_social ?: $editora->name);
                NotificationService::notify(
                    $composer,
                    'editora.license_settled',
                    '✅ Licenciamento Quitado pela Editora!',
                    "A editora {$editoraName} marcou o licenciamento da obra \"{$track->title}\" como QUITADO.",
                    'Financeiro',
                    'high',
                    [
                        'buttons' => [
                            ['label' => 'Ver Extrato Financeiro', 'url' => '/escritorio-virtual/extrato-financeiro', 'primary' => true]
                        ]
                    ],
                    $editora->id,
                    'App\Models\Payment',
                    (int) $payment->id,
                    'compositor'
                );
            }
        }

        return redirect()->back()->with(
            'success',
            $newStatus === 'settled'
                ? 'Licenciamento marcado como QUITADO! O badge verde já está visível no extrato do compositor.'
                : 'Status de quitação revertido para pendente.'
        );
    }

    /**
     * Tela: Extrato Periódico de Editoramento para a Editora Logada (Grupo Financeiro)
     * Listagem no padrão solicitado com:
     * - Compositor & Identificador
     * - Período de Apuração
     * - Obras, Licenças, Aditivos, Total Bruto
     * - Meu Percentual (% e valor negociado com o compositor)
     * - Perc. Comp. (% e valor do compositor)
     * - Status de Envio
     * - Ações: Ver Extrato (Timbrado) e Detalhes (sem botão enviar)
     */
    public function extratosIndex(Request $request)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            abort(401, 'Não autenticado.');
        }

        // 1. Identifica todos os IDs de publishers associados a esta editora
        $publisherIds = Publisher::withTrashed()
            ->where(function ($q) use ($editora) {
                $q->where('publisher_user_id', $editora->id)
                  ->orWhere('email', $editora->email);
            })
            ->pluck('id');

        // 2. Busca todos os extratos vinculados a essas publishers ou enviados para o e-mail da editora
        $statements = PublisherStatement::where(function ($q) use ($publisherIds, $editora) {
                $q->whereIn('publisher_id', $publisherIds)
                  ->orWhere('sent_to_email', $editora->email);
            })
            ->with([
                'publisher' => fn($q) => $q->withTrashed(),
                'user:id,name,nome_artistico,email,profile_photo,cpf,cnpj',
            ])
            ->orderByDesc('created_at')
            ->get()
            ->map(function (PublisherStatement $st) {
                $composer = $st->user;
                $publisher = $st->publisher;
                $payload = $st->statement_payload ?? [];

                // Percentual da editora e do compositor
                $pubShare = (float) ($publisher->default_share ?? 50.00);
                $compShare = round(max(0, 100 - $pubShare), 2);

                $grossAmount = (float) $st->total_gross_amount;
                $payloadLicenses = $payload['licenses'] ?? [];
                if (isset($payload['total_publisher_amount'], $payload['total_composer_amount'])) {
                    $pubAmount = round((float) $payload['total_publisher_amount'], 2);
                    $compAmount = round((float) $payload['total_composer_amount'], 2);
                } elseif (!empty($payloadLicenses)) {
                    $pubAmount = round((float) collect($payloadLicenses)->sum(fn ($l) => (float) ($l['publisher_amount'] ?? 0)), 2);
                    $compAmount = round((float) collect($payloadLicenses)->sum(fn ($l) => (float) ($l['composer_amount'] ?? 0)), 2);
                } else {
                    $pubAmount = round($grossAmount * ($pubShare / 100), 2);
                    $compAmount = round($grossAmount - $pubAmount, 2);
                }

                $statementCode = $payload['statement_code'] ?? "PUB-{$st->id}-" . ($st->created_at ? $st->created_at->format('Ymd') : date('Ymd'));

                return [
                    'id' => $st->id,
                    'statement_code' => $statementCode,
                    'composer_id' => $composer?->id,
                    'composer_name' => $composer ? ($composer->nome_artistico ?: $composer->name) : 'Compositor',
                    'composer_full_name' => $composer?->name,
                    'composer_email' => $composer?->email ?? $st->sent_to_email,
                    'composer_document' => $composer ? ($composer->cpf ?: $composer->cnpj) : null,
                    'composer_photo' => $composer?->profile_photo,
                    'publisher_name' => $publisher?->name ?? 'Minha Editora',
                    'frequency_label' => $publisher?->frequency_label ?? 'Periódico',
                    'period_start' => $st->period_start ? $st->period_start->format('d/m/Y') : ($payload['period_start_formatted'] ?? ''),
                    'period_end' => $st->period_end ? $st->period_end->format('d/m/Y') : ($payload['period_end_formatted'] ?? ''),
                    'total_tracks' => (int) $st->total_tracks,
                    'total_licenses' => (int) $st->total_licenses,
                    'total_addendums' => (int) $st->total_addendums,
                    'total_gross_amount' => $grossAmount,
                    'publisher_share' => $pubShare,
                    'composer_share' => $compShare,
                    'publisher_amount' => $pubAmount,
                    'composer_amount' => $compAmount,
                    'sent_to_email' => $st->sent_to_email,
                    'sent_at' => $st->sent_at ? $st->sent_at->format('d/m/Y H:i') : ($st->created_at ? $st->created_at->format('d/m/Y H:i') : ''),
                    'status' => $st->status,
                    'has_pdf' => !empty($st->pdf_path),
                    'statement_payload' => $payload,
                ];
            });

        // 3. Compositores distintos para o filtro do dropdown
        $composersFilter = $statements->map(function ($s) {
            return [
                'id' => $s['composer_id'],
                'name' => $s['composer_name'],
                'email' => $s['composer_email'],
            ];
        })->unique('composer_id')->filter(fn($c) => !empty($c['id']))->values();

        // 4. Métricas consolidadas para os KPIs da Editora
        $stats = [
            'total_statements' => $statements->count(),
            'total_gross' => (float) $statements->sum('total_gross_amount'),
            'total_publisher_amount' => (float) $statements->sum('publisher_amount'),
            'total_composer_amount' => (float) $statements->sum('composer_amount'),
            'total_licenses' => (int) $statements->sum('total_licenses'),
            'total_composers' => $composersFilter->count(),
        ];

        return Inertia::render('Editora/Extratos/Index', [
            'statements' => $statements,
            'composersFilter' => $composersFilter,
            'stats' => $stats,
        ]);
    }

    /**
     * Retorna os dados detalhados de um extrato para o modal da Editora.
     */
    public function showStatement(Request $request, PublisherStatement $statement)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            abort(401, 'Não autenticado.');
        }
        $this->authorizeEditoraStatement($editora, $statement);

        return response()->json([
            'statement' => $statement->load(['publisher' => fn($q) => $q->withTrashed(), 'user']),
        ]);
    }

    /**
     * Renderiza o Extrato Timbrado Oficial em formato HTML para visualização direta pela Editora.
     */
    public function previewTimbrado(Request $request, PublisherStatement $statement)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            abort(401, 'Não autenticado.');
        }
        $this->authorizeEditoraStatement($editora, $statement);

        $publisher = $statement->publisher;
        $composer = $statement->user;
        $composerName = $composer ? ($composer->nome_artistico ?: $composer->name) : 'Compositor';
        $payload = $statement->statement_payload ?? [];
        $statementCode = $payload['statement_code'] ?? "PUB-{$statement->id}-" . date('Ymd');

        $editoraOwner = $publisher?->editoraUser ?: $editora;
        $editoraRazao = $editoraOwner?->razao_social
            ?: ($publisher?->name ?: ($editoraOwner?->nome_fantasia ?: ($editoraOwner?->name ?: 'EDITORA MUSICAL')));
        $editoraCnpj = $editoraOwner?->cnpj
            ?: ($publisher?->document ?: '---');

        $parserService = app(\App\Services\LegalParserService::class);
        $sigData = [
            'is_editora_document' => true,
            'razao_social_editora' => $editoraRazao,
            'cnpj_editora' => $editoraCnpj,
            'protocolo' => $statementCode,
            'hash_assinatura' => $statement->signature_hash ?: hash('sha256', $statementCode . time()),
            'data_assinatura_formatada' => ($statement->sent_at ? $statement->sent_at->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s')) . ' (UTC-3)',
            'ip_address' => request()->ip() ?? '127.0.0.1',
            'platform_razao' => 'COMPOSITOR.TOP',
            'platform_cnpj' => '52.279.912/0001-50',
            'platform_address' => 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125',
            'platform_email' => 'contato@compositor.top',
            'cidade_assinatura' => 'Salvador/BA',
            'user' => $composer,
            'cedente_nome' => $composerName,
            'cedente_cpf' => $composer?->cpf ?? '',
        ];

        return view('contratos.extrato_editora', [
            'isPdf' => false,
            'statement' => $statement,
            'statementId' => $statement->id,
            'publisher' => $publisher,
            'publisherName' => $publisher?->name ?? 'Editora',
            'publisherEmail' => $statement->sent_to_email,
            'publisherDocument' => $publisher?->document ?? '',
            'composer' => $composer,
            'composerName' => $composerName,
            'composerEmail' => $composer?->email ?? '',
            'frequencyLabel' => $publisher?->frequency_label ?? 'Periódico',
            'periodStart' => $statement->period_start ? $statement->period_start->format('d/m/Y') : ($payload['period_start_formatted'] ?? ''),
            'periodEnd' => $statement->period_end ? $statement->period_end->format('d/m/Y') : ($payload['period_end_formatted'] ?? ''),
            'totalTracks' => $statement->total_tracks,
            'totalLicenses' => $statement->total_licenses,
            'totalAddendums' => $statement->total_addendums,
            'totalGrossAmount' => (float) $statement->total_gross_amount,
            'licenses' => $payload['licenses'] ?? [],
            'addendums' => $payload['addendums'] ?? [],
            'tracks' => $payload['tracks'] ?? [],
            'statementCode' => $statementCode,
            'assinaturaPlataformaHtml' => $parserService->getSignatureTemplate($sigData, 'editora'),
        ]);
    }

    /**
     * Gera e faz o download / stream do PDF oficial timbrado com marca d'água via mPDF para a Editora.
     */
    public function downloadPdf(Request $request, PublisherStatement $statement)
    {
        $editora = $request->user() ?: auth()->user();
        if (!$editora) {
            abort(401, 'Não autenticado.');
        }
        $this->authorizeEditoraStatement($editora, $statement);

        /** @var \App\Services\PublisherStatementService $service */
        $service = app(\App\Services\PublisherStatementService::class);
        $pdfContent = $service->generateAndRegisterPdf($statement);

        $payload = $statement->statement_payload ?? [];
        $statementCode = $payload['statement_code'] ?? "PUB-{$statement->id}-" . date('Ymd');
        $filename = "Extrato_Para_Editoramento_{$statementCode}.pdf";

        $disposition = $request->query('download') ? 'attachment' : 'inline';

        return response($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "{$disposition}; filename=\"{$filename}\"",
            'Content-Length' => strlen($pdfContent),
        ]);
    }

    /**
     * Autoriza acesso ao extrato se pertencer à editora logada
     */
    private function authorizeEditoraStatement(User $editora, PublisherStatement $statement): void
    {
        $publisher = $statement->publisher;
        $isOwner = false;
        if ($publisher && (int) $publisher->publisher_user_id === (int) $editora->id) {
            $isOwner = true;
        } elseif ($statement->sent_to_email && strtolower($statement->sent_to_email) === strtolower($editora->email)) {
            $isOwner = true;
        } elseif ($publisher && $publisher->email && strtolower($publisher->email) === strtolower($editora->email)) {
            $isOwner = true;
        }

        if (!$isOwner && !$editora->hasRole(['admin', 'super-admin'])) {
            abort(403, 'Acesso não autorizado a este extrato.');
        }
    }
}
