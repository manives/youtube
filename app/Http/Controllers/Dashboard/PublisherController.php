<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\Publisher;
use App\Models\PublisherMusicTrack;
use App\Models\PublisherStatement;
use App\Models\PublisherLinkHistory;
use App\Models\Payment;
use App\Models\Contrato;
use App\Models\User;
use App\Services\PublisherStatementService;
use App\Services\NotificationService;
use App\Mail\EditoraUnlinkedMail;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class PublisherController extends Controller
{
    protected PublisherStatementService $statementService;

    public function __construct(PublisherStatementService $statementService)
    {
        $this->statementService = $statementService;
    }

    /**
     * Exibe o painel de Gestão de Editoras e Vínculo de Obras.
     */
    public function index(Request $request)
    {
        $userId = Auth::id();
        $totalComposerTracks = MusicTrack::where('uploaded_by', $userId)->count();

        // 1. Editoras do Compositor com estatísticas e status de vinculação
        $allPublishers = Publisher::where('user_id', $userId)
            ->with(['publisherMusicTracks.musicTrack:id,title'])
            ->withCount('musicTracks')
            ->withCount('statements')
            ->orderByDesc('created_at')
            ->get()
            ->map(function ($pub) use ($totalComposerTracks) {
                $status = $pub->status ?: 'accepted';
                $acceptedTracksCount = $pub->is_full_catalog && $status === 'accepted'
                    ? $totalComposerTracks
                    : $pub->publisherMusicTracks->where('status', 'accepted')->count();

                return [
                    'id' => $pub->id,
                    'publisher_user_id' => $pub->publisher_user_id,
                    'name' => $pub->name,
                    'email' => $pub->email,
                    'document' => $pub->document,
                    'phone' => $pub->phone,
                    'contact_person' => $pub->contact_person,
                    'statement_frequency' => $pub->statement_frequency,
                    'frequency_label' => $pub->frequency_label,
                    'last_statement_sent_at' => $pub->last_statement_sent_at ? $pub->last_statement_sent_at->format('d/m/Y H:i') : null,
                    'next_statement_at' => $pub->next_statement_at ? $pub->next_statement_at->format('d/m/Y') : null,
                    'notes' => $pub->notes,
                    'is_active' => (bool) $pub->is_active,
                    'status' => $status,
                    'default_share' => (float) ($pub->default_share ?? 50.00),
                    'composer_share' => round(100 - (float) ($pub->default_share ?? 50.00), 2),
                    'is_full_catalog' => (bool) $pub->is_full_catalog,
                    'requested_by_editora' => (bool) $pub->requested_by_editora,
                    'responded_at' => $pub->responded_at ? $pub->responded_at->format('d/m/Y H:i') : null,
                    'created_at' => $pub->created_at ? $pub->created_at->format('d/m/Y H:i') : null,
                    'tracks_count' => $acceptedTracksCount,
                    'pending_tracks_count' => $pub->publisherMusicTracks->where('status', 'pending')->count(),
                    'statements_count' => $pub->statements_count,
                ];
            });

        // Solicitações pendentes de vínculo (devem ser exibidas exclusivamente na área de solicitações)
        $pendingCatalogRequests = $allPublishers->where('status', 'pending')->values();

        // Apenas editoras cujo vínculo foi aceito/estabelecido aparecem na aba "Minhas Editoras"
        $acceptedPublishers = $allPublishers->where('status', 'accepted')->values();

        $pendingTrackRequests = PublisherMusicTrack::where('user_id', $userId)
            ->where('status', 'pending')
            ->with(['publisher', 'musicTrack:id,title,category_id', 'musicTrack.category:id,name'])
            ->orderByDesc('created_at')
            ->get()
            ->map(function (PublisherMusicTrack $pmt) {
                $share = (float) ($pmt->publisher_share ?? $pmt->publisher?->default_share ?? 50.00);
                return [
                    'id' => $pmt->id,
                    'publisher_id' => $pmt->publisher_id,
                    'publisher_name' => $pmt->publisher?->name ?? 'Editora',
                    'publisher_email' => $pmt->publisher?->email,
                    'publisher_document' => $pmt->publisher?->document,
                    'music_track_id' => $pmt->music_track_id,
                    'music_title' => $pmt->musicTrack?->title ?? 'Obra Musical',
                    'genre' => $pmt->musicTrack?->category?->name ?? 'Geral',
                    'publisher_share' => $share,
                    'composer_share' => round(100 - $share, 2),
                    'assigned_at' => $pmt->assigned_at ? $pmt->assigned_at->format('d/m/Y H:i') : ($pmt->created_at ? $pmt->created_at->format('d/m/Y H:i') : null),
                ];
            });

        // Verifica se há editora de catálogo completo aceita
        $acceptedFullCatalogPub = Publisher::where('user_id', $userId)
            ->where('status', 'accepted')
            ->where('is_full_catalog', true)
            ->where('is_active', true)
            ->first();

        // 2. Todas as Músicas do Compositor com a editora atualmente vinculada
        $musicTracks = MusicTrack::where('uploaded_by', $userId)
            ->with(['category', 'publishers' => function ($q) use ($userId) {
                $q->where('publishers.user_id', $userId)
                  ->where('publishers.status', 'accepted')
                  ->where('publishers.is_active', true);
            }])
            ->orderByDesc('id')
            ->get()
            ->map(function ($track) use ($acceptedFullCatalogPub) {
                // Apenas vínculos efetivamente aceitos com editora aceita e ativa contam como vínculo estabelecido
                $currentPublisher = $track->publishers->first(function ($p) {
                    $pivotStatus = $p->pivot->status ?? 'accepted';
                    $pubStatus = $p->status ?: 'accepted';
                    return $pivotStatus === 'accepted' && $pubStatus === 'accepted' && (bool) $p->is_active;
                });

                if (!$currentPublisher && $acceptedFullCatalogPub) {
                    $share = (float) ($acceptedFullCatalogPub->default_share ?? 50.0);
                    return [
                        'id' => $track->id,
                        'title' => $track->title,
                        'genre' => $track->category->name ?? 'Sem categoria',
                        'cover_image' => $track->cover_image,
                        'status' => $track->status,
                        'publisher_id' => $acceptedFullCatalogPub->id,
                        'publisher_name' => $acceptedFullCatalogPub->name,
                        'publisher_share' => $share,
                        'composer_share' => round(100 - $share, 2),
                        'link_status' => 'accepted',
                        'is_full_catalog' => true,
                        'assigned_at' => $acceptedFullCatalogPub->responded_at ? $acceptedFullCatalogPub->responded_at->format('d/m/Y') : ($acceptedFullCatalogPub->created_at ? $acceptedFullCatalogPub->created_at->format('d/m/Y') : null),
                        'created_at_formatted' => $track->created_at ? $track->created_at->format('d/m/Y') : null,
                        'is_recent' => $track->created_at && $track->created_at->diffInDays(now()) <= 30,
                    ];
                }

                $share = $currentPublisher?->pivot->publisher_share
                    ? (float) $currentPublisher->pivot->publisher_share
                    : (float) ($currentPublisher?->default_share ?? 0.0);

                return [
                    'id' => $track->id,
                    'title' => $track->title,
                    'genre' => $track->category->name ?? 'Sem categoria',
                    'cover_image' => $track->cover_image,
                    'status' => $track->status,
                    'publisher_id' => $currentPublisher?->id,
                    'publisher_name' => $currentPublisher?->name,
                    'publisher_share' => $share,
                    'composer_share' => $currentPublisher ? round(100 - $share, 2) : 100.0,
                    'link_status' => $currentPublisher ? ($currentPublisher->pivot->status ?? 'accepted') : null,
                    'is_full_catalog' => (bool) ($currentPublisher?->is_full_catalog ?? false),
                    'assigned_at' => $currentPublisher?->pivot->assigned_at ? Carbon::parse($currentPublisher->pivot->assigned_at)->format('d/m/Y') : null,
                    'created_at_formatted' => $track->created_at ? $track->created_at->format('d/m/Y') : null,
                    'is_recent' => $track->created_at && $track->created_at->diffInDays(now()) <= 30,
                ];
            });


        // 3. Histórico de Extratos Enviados
        $statements = PublisherStatement::where('user_id', $userId)
            ->with('publisher')
            ->latest('sent_at')
            ->take(50)
            ->get()
            ->map(function ($st) {
                $payload = $st->statement_payload ?? [];
                return [
                    'id' => $st->id,
                    'publisher_id' => $st->publisher_id,
                    'publisher_name' => $st->publisher->name ?? 'Editora',
                    'statement_code' => $payload['statement_code'] ?? "PUB-{$st->id}-" . ($st->sent_at ? $st->sent_at->format('Ymd') : date('Ymd')),
                    'frequency_label' => $st->publisher?->frequency_label ?? 'Periódico',
                    'period_start' => $st->period_start ? $st->period_start->format('d/m/Y') : null,
                    'period_end' => $st->period_end ? $st->period_end->format('d/m/Y') : null,
                    'total_tracks' => $st->total_tracks,
                    'total_licenses' => $st->total_licenses,
                    'total_addendums' => $st->total_addendums,
                    'total_gross_amount' => (float) $st->total_gross_amount,
                    'status' => $st->status,
                    'sent_to_email' => $st->sent_to_email,
                    'sent_at' => $st->sent_at ? $st->sent_at->format('d/m/Y H:i') : null,
                    'statement_payload' => $payload,
                ];
            });


        // 4. Histórico de Vínculos com Editoras (auditoria e transparência do compositor)
        $linkHistories = PublisherLinkHistory::where('composer_user_id', $userId)
            ->with(['publisherUser:id,name,nome_fantasia,razao_social,email,profile_photo,cnpj,cpf,phone', 'publisher'])
            ->orderByDesc('unlinked_at')
            ->get()
            ->map(function (PublisherLinkHistory $h) use ($userId) {
                $pubUser = $h->publisherUser;
                $pub = $h->publisher;

                // Garante que, se publisher_user_id porventura apontar para o próprio compositor, os dados exibidos sejam os da Editora cadastrada
                $isComposerUser = $h->publisher_user_id && (int) $h->publisher_user_id === (int) $userId;
                $hasPubName = !empty($pub?->name);

                $name = ($hasPubName && ($isComposerUser || !$pubUser))
                    ? $pub->name
                    : ($pubUser?->nome_fantasia ?: ($pubUser?->razao_social ?: ($pubUser?->name ?: ($pub?->name ?? 'Editora'))));

                $email = ($hasPubName && ($isComposerUser || !$pubUser))
                    ? ($pub->email ?: $pubUser?->email)
                    : ($pubUser?->email ?: ($pub?->email ?? null));

                $document = ($hasPubName && ($isComposerUser || !$pubUser))
                    ? ($pub->document ?: ($pubUser?->cnpj ?: $pubUser?->cpf))
                    : ($pubUser?->cnpj ?: ($pubUser?->cpf ?: ($pub?->document ?? null)));

                $phone = ($hasPubName && ($isComposerUser || !$pubUser))
                    ? ($pub->phone ?: $pubUser?->phone)
                    : ($pubUser?->phone ?: ($pub?->phone ?? null));

                $photo = ($hasPubName && ($isComposerUser || !$pubUser))
                    ? null
                    : ($pubUser?->profile_photo_url ?: ($pubUser?->profile_photo ?? null));

                $defaultShare = (float) ($h->default_share ?? 50.00);
                $composerShare = round(max(0, 100 - $defaultShare), 2);

                $tracks = [];
                if (!empty($h->tracks_snapshot)) {
                    $tracks = is_array($h->tracks_snapshot) ? $h->tracks_snapshot : json_decode($h->tracks_snapshot, true);
                }

                if (empty($tracks)) {
                    if ($h->is_full_catalog) {
                        $cTracks = MusicTrack::with('category')->where('uploaded_by', $h->composer_user_id)->get();
                        foreach ($cTracks as $ct) {
                            $tracks[] = [
                                'id' => $ct->id,
                                'title' => $ct->title,
                                'genre' => $ct->category?->name ?? 'Geral',
                                'cover_image' => $ct->cover_image,
                                'publisher_share' => $defaultShare,
                                'composer_share' => $composerShare,
                            ];
                        }
                    } else {
                        $lastStatement = PublisherStatement::where('user_id', $h->composer_user_id)
                            ->where('publisher_id', $h->publisher_id)
                            ->latest('sent_at')
                            ->first();

                        if ($lastStatement && !empty($lastStatement->statement_payload['tracks'])) {
                            foreach ($lastStatement->statement_payload['tracks'] as $stTrack) {
                                $tracks[] = [
                                    'id' => $stTrack['id'] ?? null,
                                    'title' => $stTrack['title'] ?? 'Obra Musical',
                                    'genre' => $stTrack['genre'] ?? 'Geral',
                                    'cover_image' => null,
                                    'publisher_share' => $defaultShare,
                                    'composer_share' => $composerShare,
                                ];
                            }
                        } else {
                            $limit = $h->track_count > 0 ? $h->track_count : 6;
                            $cTracks = MusicTrack::with('category')->where('uploaded_by', $h->composer_user_id)->take($limit)->get();
                            foreach ($cTracks as $ct) {
                                $tracks[] = [
                                    'id' => $ct->id,
                                    'title' => $ct->title,
                                    'genre' => $ct->category?->name ?? 'Geral',
                                    'cover_image' => $ct->cover_image,
                                    'publisher_share' => $defaultShare,
                                    'composer_share' => $composerShare,
                                ];
                            }
                        }
                    }
                }

                $tracks = array_map(function ($t) use ($defaultShare, $composerShare) {
                    $pubShare = isset($t['publisher_share']) ? (float) $t['publisher_share'] : $defaultShare;
                    return [
                        'id' => $t['id'] ?? null,
                        'title' => $t['title'] ?? 'Obra Musical',
                        'genre' => $t['genre'] ?? 'Geral',
                        'cover_image' => $t['cover_image'] ?? null,
                        'publisher_share' => $pubShare,
                        'composer_share' => isset($t['composer_share']) ? (float) $t['composer_share'] : round(max(0, 100 - $pubShare), 2),
                    ];
                }, $tracks);

                return [
                    'id' => $h->id,
                    'publisher_id' => $h->publisher_id,
                    'publisher_user_id' => $h->publisher_user_id,
                    'publisher_name' => $name,
                    'publisher_email' => $email,
                    'publisher_document' => $document,
                    'publisher_phone' => $phone,
                    'publisher_photo' => $photo,
                    'link_type' => $h->link_type,
                    'is_full_catalog' => (bool) $h->is_full_catalog,
                    'default_share' => $defaultShare,
                    'composer_share' => $composerShare,
                    'track_count' => count($tracks) ?: (int) ($h->track_count ?? 0),
                    'tracks' => $tracks,
                    'requested_at' => $h->requested_at ? $h->requested_at->format('d/m/Y H:i') : null,
                    'accepted_at' => $h->accepted_at ? $h->accepted_at->format('d/m/Y H:i') : null,
                    'unlinked_at' => $h->unlinked_at ? $h->unlinked_at->format('d/m/Y H:i') : ($h->created_at ? $h->created_at->format('d/m/Y H:i') : null),
                    'unlinked_by_role' => $h->unlinked_by_role ?? 'compositor',
                    'unlinked_by_user_id' => $h->unlinked_by_user_id,
                    'notes' => $h->notes,
                ];
            });

        // Estatísticas gerais
        $stats = [
            'total_publishers' => $acceptedPublishers->count(),
            'pending_requests' => $pendingCatalogRequests->count() + $pendingTrackRequests->count(),
            'total_tracks' => $musicTracks->count(),
            'linked_tracks' => $musicTracks->where('link_status', 'accepted')->whereNotNull('publisher_id')->count(),
            'unlinked_tracks' => $musicTracks->whereNull('publisher_id')->count(),
            'total_statements_sent' => $statements->where('status', 'sent')->count(),
            'link_history_count' => $linkHistories->count(),
        ];

        return Inertia::render('DashboardV2/Editoras/Index', [
            'publishers' => $acceptedPublishers,
            'pendingCatalogRequests' => $pendingCatalogRequests,
            'pendingTrackRequests' => $pendingTrackRequests,
            'musicTracks' => $musicTracks,
            'statements' => $statements,
            'linkHistories' => $linkHistories,
            'stats' => $stats,
        ]);
    }

    /**
     * Cadastra uma nova Editora Musical.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'document' => 'nullable|string|max:50',
            'phone' => ['nullable', 'string', 'max:50', new \App\Rules\CellPhoneValidation()],
            'contact_person' => 'nullable|string|max:255',
            'statement_frequency' => 'required|in:daily,weekly,biweekly,monthly,quarterly,semiannual',
            'notes' => 'nullable|string|max:1000',
            'assign_all_tracks' => 'nullable|boolean',
        ]);

        $nextDate = $this->statementService->calculateNextStatementDate($request->statement_frequency);

        $publisher = Publisher::create([
            'user_id' => Auth::id(),
            'name' => $request->name,
            'email' => $request->email,
            'document' => $request->document,
            'phone' => $request->phone,
            'contact_person' => $request->contact_person,
            'statement_frequency' => $request->statement_frequency,
            'next_statement_at' => $nextDate,
            'notes' => $request->notes,
            'is_active' => true,
        ]);

        // Se houver um usuário cadastrado no sistema com este e-mail/documento, vincula e provisiona os contratos padrão
        try {
            $editoraUser = User::where('email', $request->email)
                ->when($request->document, function ($q, $doc) {
                    $cleanDoc = preg_replace('/[^0-9]/', '', $doc);
                    $q->orWhere('cnpj', $doc)
                      ->orWhere('cnpj_hash', hash('sha256', $cleanDoc))
                      ->orWhere('cpf', $doc);
                })
                ->first();

            if ($editoraUser) {
                $publisher->update(['publisher_user_id' => $editoraUser->id]);
                app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($editoraUser);
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('[PublisherController::store] Falha ao verificar/vincular usuário da editora: ' . $e->getMessage());
        }

        // Se o compositor optou por vincular todo o catálogo imediatamente
        if ($request->boolean('assign_all_tracks')) {
            $userTrackIds = MusicTrack::where('uploaded_by', Auth::id())->pluck('id');
            foreach ($userTrackIds as $trackId) {
                PublisherMusicTrack::updateOrCreate(
                    ['music_track_id' => $trackId, 'user_id' => Auth::id()],
                    ['publisher_id' => $publisher->id, 'assigned_at' => now(), 'publisher_share' => 100.00]
                );
            }
        }

        return back()->with('success', 'Editora cadastrada com sucesso!');
    }

    /**
     * Atualiza dados de uma Editora.
     */
    public function update(Request $request, Publisher $publisher)
    {
        $this->authorizeOwner($publisher);

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'document' => 'nullable|string|max:50',
            'phone' => ['nullable', 'string', 'max:50', new \App\Rules\CellPhoneValidation()],
            'contact_person' => 'nullable|string|max:255',
            'statement_frequency' => 'required|in:daily,weekly,biweekly,monthly,quarterly,semiannual',
            'notes' => 'nullable|string|max:1000',
            'is_active' => 'nullable|boolean',
        ]);

        $nextDate = $publisher->statement_frequency !== $request->statement_frequency
            ? $this->statementService->calculateNextStatementDate($request->statement_frequency)
            : $publisher->next_statement_at;

        $publisher->update([
            'name' => $request->name,
            'email' => $request->email,
            'document' => $request->document,
            'phone' => $request->phone,
            'contact_person' => $request->contact_person,
            'statement_frequency' => $request->statement_frequency,
            'next_statement_at' => $nextDate,
            'notes' => $request->notes,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'Dados da editora atualizados com sucesso!');
    }

    /**
     * Verifica se alguma das faixas informadas está em processo de geração de contrato.
     * Retorna array no formato [track_id => track_title].
     */
    private function getTracksInContractGeneration(array $trackIds, User $composer): array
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

        return $blockingTracks;
    }

    /**
     * Exclui o vínculo do compositor com uma Editora.
     * Automaticamente remove o vínculo de todas as músicas vinculadas.
     * Bloqueia caso alguma música vinculada esteja em processo de geração de contrato.
     * Notifica automaticamente a Editora por Sino, E-mail e Web Push.
     */
    public function destroy(Publisher $publisher)
    {
        $this->authorizeOwner($publisher);

        $composer = Auth::user();
        $unlinkedAt = now();

        // 1. Identificar todas as músicas vinculadas a esta editora
        $specificTrackIds = PublisherMusicTrack::where('publisher_id', $publisher->id)->pluck('music_track_id')->toArray();
        $allCoveredTrackIds = $specificTrackIds;
        if ($publisher->is_full_catalog) {
            $composerTrackIds = MusicTrack::where('uploaded_by', $publisher->user_id)->pluck('id')->toArray();
            $allCoveredTrackIds = array_unique(array_merge($specificTrackIds, $composerTrackIds));
        }

        // 2. REGRA DE BLOQUEIO: Caso exista alguma música em processo de geração de contrato, o vínculo NÃO poderá ser desfeito
        $blockingTracks = $this->getTracksInContractGeneration($allCoveredTrackIds, $composer);
        if (!empty($blockingTracks)) {
            $tracksList = implode(', ', array_unique($blockingTracks));
            $errorMessage = "O vínculo com a editora não pode ser desfeito no momento porque a(s) seguinte(s) música(s) vinculada(s) está(ão) em processo de geração de contrato: {$tracksList}. Aguarde a conclusão do contrato para tentar novamente.";

            if (request()->wantsJson() || request()->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => $errorMessage,
                    'error' => $errorMessage,
                    'blocking_tracks' => array_values(array_unique($blockingTracks)),
                ], 422);
            }

            return back()->with('error', $errorMessage);
        }

        // 3. Localizar o usuário da editora para notificação automática
        $editoraUser = null;
        if ($publisher->publisher_user_id && $publisher->publisher_user_id !== $composer->id) {
            $editoraUser = User::find($publisher->publisher_user_id);
        }
        if (!$editoraUser && !empty($publisher->email)) {
            $candidate = User::where('email', $publisher->email)->first();
            if ($candidate && $candidate->id !== $composer->id) {
                $editoraUser = $candidate;
            }
        }
        if (!$editoraUser && !empty($publisher->document)) {
            $cleanDoc = preg_replace('/\D/', '', $publisher->document);
            if ($cleanDoc) {
                $docHash = hash('sha256', $cleanDoc);
                $candidate = User::where('cnpj_hash', $docHash)
                    ->orWhere('cpf_hash', $docHash)
                    ->first();
                if ($candidate && $candidate->id !== $composer->id) {
                    $editoraUser = $candidate;
                }
            }
        }

        $tracksCount = count($allCoveredTrackIds);
        $scopeDescription = $publisher->is_full_catalog ? 'Todo o Catálogo Musical' : ($tracksCount . ' obra(s) vinculada(s)');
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

        $publisherUserId = $editoraUser?->id ?? ($publisher->publisher_user_id !== $composer->id ? $publisher->publisher_user_id : null);

        // 4. Registra no histórico de desvínculos com o snapshot de faixas
        \App\Models\PublisherLinkHistory::create([
            'publisher_id' => $publisher->id,
            'publisher_user_id' => $publisherUserId,
            'composer_user_id' => $composer->id,
            'link_type' => $publisher->is_full_catalog ? 'full_catalog' : 'tracks',
            'default_share' => $sharePercentage,
            'is_full_catalog' => (bool) $publisher->is_full_catalog,
            'requested_at' => $publisher->created_at,
            'accepted_at' => $publisher->responded_at,
            'unlinked_at' => $unlinkedAt,
            'unlinked_by_user_id' => $composer->id,
            'unlinked_by_role' => 'compositor',
            'track_count' => count($tracksSnapshot) ?: $tracksCount,
            'tracks_snapshot' => $tracksSnapshot,
            'notes' => $publisher->notes,
        ]);

        // 5. Notificar a Editora automaticamente sobre o desvínculo nos 3 canais (Sino, E-mail e Web Push)
        if ($editoraUser) {
            NotificationService::notifyEditoraUnlinked(
                recipient: $editoraUser,
                actor: $composer,
                scopeDescription: $scopeDescription,
                sharePercentage: $sharePercentage,
                unlinkedByRole: 'compositor'
            );
        } elseif (!empty($publisher->email)) {
            // Se a editora não for um usuário cadastrado mas tiver e-mail, envia o e-mail oficial diretamente
            try {
                $guestEditora = new User([
                    'name' => $publisher->name,
                    'email' => $publisher->email,
                ]);
                Mail::to($publisher->email)
                    ->send(new EditoraUnlinkedMail(
                        recipient: $guestEditora,
                        actor: $composer,
                        scopeDescription: $scopeDescription,
                        sharePercentage: $sharePercentage,
                        unlinkedByRole: 'compositor'
                    ));
            } catch (\Throwable $e) {
                Log::warning("[Publisher Destroy] Erro ao enviar e-mail de desvínculo para editora externa ({$publisher->email}): " . $e->getMessage());
            }
        }

        // 6. Automaticamente remove todos os vínculos de músicas desta editora
        PublisherMusicTrack::where('publisher_id', $publisher->id)->delete();

        // 7. Exclui o registro da editora (soft-delete)
        $publisher->delete();

        return back()->with('success', 'Vínculo com a editora removido com sucesso e todas as músicas foram desvinculadas!');
    }

    /**
     * Autoriza ou recusa uma solicitação de vínculo de Editora (Perfil / Catálogo Completo)
     */
    public function respondRequest(Request $request, Publisher $publisher)
    {
        $this->authorizeOwner($publisher);

        $validated = $request->validate([
            'action' => 'required|in:accept,reject',
        ]);

        $isAccept = $validated['action'] === 'accept';
        $newStatus = $isAccept ? 'accepted' : 'rejected';

        $publisher->update([
            'status' => $newStatus,
            'responded_at' => now(),
            'is_active' => $isAccept,
        ]);

        $composer = Auth::user();
        $share = (float) ($publisher->default_share ?? 50.00);

        if ($isAccept && $publisher->is_full_catalog) {
            // Vincula todas as músicas do compositor à editora com o percentual autorizado
            $userTrackIds = MusicTrack::where('uploaded_by', $composer->id)->pluck('id');
            foreach ($userTrackIds as $trackId) {
                PublisherMusicTrack::updateOrCreate(
                    [
                        'publisher_id' => $publisher->id,
                        'music_track_id' => $trackId,
                    ],
                    [
                        'user_id' => $composer->id,
                        'publisher_share' => $share,
                        'status' => 'accepted',
                        'assigned_at' => now(),
                        'responded_at' => now(),
                    ]
                );
            }
        } elseif (!$isAccept) {
            PublisherMusicTrack::where('publisher_id', $publisher->id)
                ->where('status', 'pending')
                ->update([
                    'status' => 'rejected',
                    'responded_at' => now(),
                ]);
        }

        // Notifica a editora solicitante nos 3 canais
        if ($publisher->publisher_user_id) {
            $editoraUser = \App\Models\User::find($publisher->publisher_user_id);
            if ($editoraUser) {
                $scopeDesc = $publisher->is_full_catalog ? 'Catálogo Completo' : 'Vínculo de Compositor';
                \App\Services\NotificationService::notifyEditoraLinkResponse(
                    $editoraUser,
                    $composer,
                    $newStatus,
                    $scopeDesc,
                    $share
                );
            }
        }

        return back()->with(
            'success',
            $isAccept
                ? "Vínculo com a editora {$publisher->name} ({$share}%) AUTORIZADO com sucesso!"
                : "Solicitação de vínculo da editora {$publisher->name} recusada."
        );
    }

    /**
     * Autoriza ou recusa uma solicitação de vínculo de Obra Específica enviada pela Editora
     */
    public function respondTrackRequest(Request $request, PublisherMusicTrack $trackLink)
    {
        if ((int) $trackLink->user_id !== (int) Auth::id()) {
            abort(403, 'Acesso não autorizado.');
        }

        $validated = $request->validate([
            'action' => 'required|in:accept,reject',
        ]);

        $isAccept = $validated['action'] === 'accept';
        $newStatus = $isAccept ? 'accepted' : 'rejected';

        $trackLink->update([
            'status' => $newStatus,
            'responded_at' => now(),
        ]);

        $publisher = $trackLink->publisher;
        if ($isAccept && $publisher && $publisher->status !== 'accepted') {
            $publisher->update([
                'status' => 'accepted',
                'responded_at' => now(),
                'is_active' => true,
            ]);
        }

        $composer = Auth::user();
        $trackTitle = $trackLink->musicTrack?->title ?? 'Obra Musical';
        $share = (float) ($trackLink->publisher_share ?? $publisher?->default_share ?? 50.00);

        if ($publisher && $publisher->publisher_user_id) {
            $editoraUser = \App\Models\User::find($publisher->publisher_user_id);
            if ($editoraUser) {
                \App\Services\NotificationService::notifyEditoraLinkResponse(
                    $editoraUser,
                    $composer,
                    $newStatus,
                    "Obra \"{$trackTitle}\"",
                    $share
                );
            }
        }

        return back()->with(
            'success',
            $isAccept
                ? "Vínculo da obra \"{$trackTitle}\" com a editora {$publisher?->name} ({$share}%) AUTORIZADO!"
                : "Solicitação de vínculo para a obra \"{$trackTitle}\" recusada."
        );
    }

    /**
     * Autoriza ou recusa solicitações de vínculo em lote (obras específicas e/ou perfil/catálogo).
     */
    public function batchRespondRequests(Request $request)
    {
        $validated = $request->validate([
            'action' => 'required|in:accept,reject',
            'track_request_ids' => 'nullable|array',
            'track_request_ids.*' => 'integer|exists:publisher_music_tracks,id',
            'catalog_request_ids' => 'nullable|array',
            'catalog_request_ids.*' => 'integer|exists:publishers,id',
        ]);

        $composer = Auth::user();
        $isAccept = $validated['action'] === 'accept';
        $newStatus = $isAccept ? 'accepted' : 'rejected';
        $now = now();

        $trackRequestIds = $validated['track_request_ids'] ?? [];
        $catalogRequestIds = $validated['catalog_request_ids'] ?? [];

        if (empty($trackRequestIds) && empty($catalogRequestIds)) {
            return back()->with('error', 'Nenhuma solicitação selecionada para processamento.');
        }

        $processedTracksCount = 0;
        $processedCatalogCount = 0;
        $byPublisher = [];

        // 1. Processa solicitações de obras específicas
        if (!empty($trackRequestIds)) {
            $trackLinks = PublisherMusicTrack::whereIn('id', $trackRequestIds)
                ->where('user_id', $composer->id)
                ->where('status', 'pending')
                ->with(['publisher', 'musicTrack:id,title'])
                ->get();

            foreach ($trackLinks as $trackLink) {
                $trackLink->update([
                    'status' => $newStatus,
                    'responded_at' => $now,
                ]);

                $publisher = $trackLink->publisher;
                if ($isAccept && $publisher && $publisher->status !== 'accepted') {
                    $publisher->update([
                        'status' => 'accepted',
                        'responded_at' => $now,
                        'is_active' => true,
                    ]);
                }

                if ($publisher && $publisher->publisher_user_id) {
                    $pubUserId = $publisher->publisher_user_id;
                    if (!isset($byPublisher[$pubUserId])) {
                        $byPublisher[$pubUserId] = [
                            'publisher' => $publisher,
                            'titles' => [],
                            'share' => (float) ($trackLink->publisher_share ?? $publisher->default_share ?? 50.00),
                        ];
                    }
                    $byPublisher[$pubUserId]['titles'][] = $trackLink->musicTrack?->title ?? 'Obra Musical';
                }

                $processedTracksCount++;
            }
        }

        // 2. Processa solicitações de catálogo completo ou vínculo de perfil
        if (!empty($catalogRequestIds)) {
            $publishers = Publisher::whereIn('id', $catalogRequestIds)
                ->where('user_id', $composer->id)
                ->where('status', 'pending')
                ->get();

            foreach ($publishers as $publisher) {
                $publisher->update([
                    'status' => $newStatus,
                    'responded_at' => $now,
                    'is_active' => $isAccept,
                ]);

                $share = (float) ($publisher->default_share ?? 50.00);

                if ($isAccept && $publisher->is_full_catalog) {
                    $userTrackIds = MusicTrack::where('uploaded_by', $composer->id)->pluck('id');
                    foreach ($userTrackIds as $trackId) {
                        PublisherMusicTrack::updateOrCreate(
                            [
                                'publisher_id' => $publisher->id,
                                'music_track_id' => $trackId,
                            ],
                            [
                                'user_id' => $composer->id,
                                'publisher_share' => $share,
                                'status' => 'accepted',
                                'assigned_at' => $now,
                                'responded_at' => $now,
                            ]
                        );
                    }
                } elseif (!$isAccept) {
                    PublisherMusicTrack::where('publisher_id', $publisher->id)
                        ->where('status', 'pending')
                        ->update([
                            'status' => 'rejected',
                            'responded_at' => $now,
                        ]);
                }

                if ($publisher->publisher_user_id) {
                    $editoraUser = User::find($publisher->publisher_user_id);
                    if ($editoraUser) {
                        $scopeDesc = $publisher->is_full_catalog ? 'Catálogo Completo' : 'Vínculo de Compositor';
                        NotificationService::notifyEditoraLinkResponse(
                            $editoraUser,
                            $composer,
                            $newStatus,
                            $scopeDesc,
                            $share
                        );
                    }
                }

                $processedCatalogCount++;
            }
        }

        // 3. Notifica editoras com as obras em lote
        foreach ($byPublisher as $pubUserId => $data) {
            $editoraUser = User::find($pubUserId);
            if ($editoraUser) {
                $count = count($data['titles']);
                $desc = $count === 1
                    ? "Obra \"{$data['titles'][0]}\""
                    : "{$count} obras musicais (" . implode(', ', array_slice($data['titles'], 0, 3)) . ($count > 3 ? '...' : '') . ')';

                NotificationService::notifyEditoraLinkResponse(
                    $editoraUser,
                    $composer,
                    $newStatus,
                    $desc,
                    $data['share']
                );
            }
        }

        $totalProcessed = $processedTracksCount + $processedCatalogCount;
        $actionVerb = $isAccept ? 'autorizada(s)' : 'recusada(s)';

        return back()->with(
            'success',
            "{$totalProcessed} solicitação(ões) de vínculo {$actionVerb} com sucesso!"
        );
    }

    /**
     * Vincula ou desvincula uma música individualmente a uma editora.
     */
    public function assignTrack(Request $request)
    {
        $request->validate([
            'music_track_id' => 'required|exists:music_tracks,id',
            'publisher_id' => 'nullable|exists:publishers,id',
            'publisher_share' => 'nullable|numeric|min:1|max:100',
        ]);

        $track = MusicTrack::where('id', $request->music_track_id)
            ->where('uploaded_by', Auth::id())
            ->firstOrFail();

        if (empty($request->publisher_id)) {
            // Verificar se esta música está em processo de geração de contrato
            $blockingTracks = $this->getTracksInContractGeneration([$track->id], Auth::user());
            if (!empty($blockingTracks)) {
                return back()->with('error', "Não é possível desvincular a editora da obra \"{$track->title}\" no momento, pois ela está em processo de geração de contrato.");
            }

            // Desvincula
            PublisherMusicTrack::where('music_track_id', $track->id)
                ->where('user_id', Auth::id())
                ->delete();

            return back()->with('success', "Vínculo de editora removido da música \"{$track->title}\".");
        }

        // Verifica propriedade da editora
        $publisher = Publisher::where('id', $request->publisher_id)
            ->where('user_id', Auth::id())
            ->firstOrFail();

        // Atualiza ou cria vínculo
        PublisherMusicTrack::updateOrCreate(
            ['music_track_id' => $track->id, 'user_id' => Auth::id()],
            [
                'publisher_id' => $publisher->id,
                'publisher_share' => $request->publisher_share ?? 100.00,
                'assigned_at' => now(),
            ]
        );

        return back()->with('success', "Música \"{$track->title}\" vinculada à editora {$publisher->name}!");
    }

    /**
     * Vinculação em lote (selecionadas ou catálogo 100% integral).
     */
    public function bulkAssignTracks(Request $request)
    {
        $request->validate([
            'publisher_id' => 'nullable|exists:publishers,id',
            'track_ids' => 'nullable|array',
            'track_ids.*' => 'exists:music_tracks,id',
            'all_tracks' => 'nullable|boolean',
            'publisher_share' => 'nullable|numeric|min:1|max:100',
        ]);

        $userId = Auth::id();
        $share = $request->publisher_share ?? 100.00;

        if ($request->boolean('all_tracks')) {
            $targetTrackIds = MusicTrack::where('uploaded_by', $userId)->pluck('id')->toArray();
        } else {
            $targetTrackIds = $request->input('track_ids', []);
        }

        if (empty($targetTrackIds)) {
            return back()->with('error', 'Nenhuma música selecionada para a operação.');
        }

        if (empty($request->publisher_id)) {
            // Verificar se alguma das músicas selecionadas está em processo de geração de contrato
            $blockingTracks = $this->getTracksInContractGeneration($targetTrackIds, Auth::user());
            if (!empty($blockingTracks)) {
                $tracksList = implode(', ', array_unique($blockingTracks));
                return back()->with('error', "Não é possível desvincular a editora da(s) seguinte(s) obra(s) no momento pois está(ão) em processo de geração de contrato: {$tracksList}.");
            }

            // Desvincular todas as selecionadas
            PublisherMusicTrack::whereIn('music_track_id', $targetTrackIds)
                ->where('user_id', $userId)
                ->delete();

            return back()->with('success', count($targetTrackIds) . ' músicas desvinculadas de editoras com sucesso!');
        }

        // Verifica que a editora pertence ao usuário
        $publisher = Publisher::where('id', $request->publisher_id)
            ->where('user_id', $userId)
            ->firstOrFail();

        DB::transaction(function () use ($targetTrackIds, $publisher, $userId, $share) {
            foreach ($targetTrackIds as $trackId) {
                // Valida que a música é do usuário
                $isOwner = MusicTrack::where('id', $trackId)->where('uploaded_by', $userId)->exists();
                if ($isOwner) {
                    PublisherMusicTrack::updateOrCreate(
                        ['music_track_id' => $trackId, 'user_id' => $userId],
                        ['publisher_id' => $publisher->id, 'assigned_at' => now(), 'publisher_share' => $share]
                    );
                }
            }
        });

        $msg = $request->boolean('all_tracks')
            ? "Todo o catálogo (" . count($targetTrackIds) . " músicas) foi vinculado à editora {$publisher->name}!"
            : count($targetTrackIds) . " músicas vinculadas com sucesso à editora {$publisher->name}!";

        return back()->with('success', $msg);
    }

    /**
     * Dispara manualmente a geração e envio do extrato timbrado.
     */
    public function sendManualStatement(Request $request, Publisher $publisher)
    {
        $this->authorizeOwner($publisher);

        $request->validate([
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
        ]);

        $startDate = $request->start_date ? Carbon::parse($request->start_date) : null;
        $endDate = $request->end_date ? Carbon::parse($request->end_date) : null;

        try {
            $statement = $this->statementService->generateAndSendStatement($publisher, $startDate, $endDate, true);
            return back()->with('success', "Extrato timbrado enviado com sucesso para {$publisher->email}!");
        } catch (\Throwable $e) {
            return back()->with('error', "Erro ao enviar extrato para a editora: " . $e->getMessage());
        }
    }

    /**
     * Retorna os dados detalhados de um extrato para visualização em modal.
     */
    public function showStatement(PublisherStatement $statement)
    {
        $this->authorizeStatementOwner($statement);

        return response()->json([
            'statement' => $statement->load('publisher'),
        ]);
    }

    /**
     * Renderiza o Extrato Timbrado Oficial em formato HTML para visualização direta, impressão ou download.
     */
    public function previewTimbrado(PublisherStatement $statement)
    {
        $this->authorizeStatementOwner($statement);

        $publisher = $statement->publisher;
        $composer = Auth::user();
        $composerName = $composer->nome_artistico ?: $composer->name;
        $payload = $statement->statement_payload ?? [];

        $statementCode = $payload['statement_code'] ?? "PUB-{$statement->id}-" . date('Ymd');

        $editoraUser = $publisher?->editoraUser;
        $editoraRazao = $editoraUser?->razao_social
            ?: ($publisher?->name ?: ($editoraUser?->nome_fantasia ?: ($editoraUser?->name ?: 'EDITORA MUSICAL')));
        $editoraCnpj = $editoraUser?->cnpj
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
            'cedente_cpf' => $composer->cpf ?? '',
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
            'composerEmail' => $composer->email,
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
     * Gera e faz o download / stream do PDF oficial com papel timbrado e marca d'água via mPDF.
     */
    public function downloadPdf(Request $request, PublisherStatement $statement)
    {
        $this->authorizeStatementOwner($statement);

        /** @var PublisherStatementService $service */
        $service = app(PublisherStatementService::class);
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
     * Reenvia um extrato timbrado previamente gerado para o e-mail da editora.
     */
    public function resendStatement(Request $request, PublisherStatement $statement)
    {
        $this->authorizeStatementOwner($statement);

        $publisher = $statement->publisher;
        if (!$publisher || empty($statement->sent_to_email)) {
            return back()->with('error', 'Editora ou e-mail de destino não encontrado.');
        }

        $composer = Auth::user();
        $payload = $statement->statement_payload ?? [];

        try {
            \Illuminate\Support\Facades\Mail::to($statement->sent_to_email)
                ->send(new \App\Mail\PublisherStatementMail($publisher, $composer, $payload));

            $statement->update([
                'sent_at' => now(),
                'status' => 'sent',
            ]);

            return back()->with('success', "Extrato timbrado reenviado com sucesso para {$statement->sent_to_email}!");
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Erro ao reenviar extrato timbrado #{$statement->id}: " . $e->getMessage());
            return back()->with('error', 'Erro ao reenviar e-mail: ' . $e->getMessage());
        }
    }

    /**
     * Valida se o extrato pertence ao usuário logado.
     */
    private function authorizeStatementOwner(PublisherStatement $statement): void
    {
        if ($statement->user_id !== Auth::id()) {
            abort(403, 'Acesso não autorizado a este extrato.');
        }
    }

    /**
     * Valida se a editora pertence ao usuário logado.
     */
    private function authorizeOwner(Publisher $publisher): void
    {
        if ($publisher->user_id !== Auth::id()) {
            abort(403, 'Acesso não autorizado a esta editora.');
        }
    }
}

