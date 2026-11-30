<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\TopAgenda;
use App\Models\TopAgendaParticipante;
use App\Models\User;
use App\Services\TopAgendaService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;

class TopAgendaController extends Controller
{
    public function __construct(
        protected TopAgendaService $agendaService
    ) {}

    /**
     * Formata resumo padronizado de compositor com foto e saldo de créditos atualizado.
     */
    protected function formatarCompositorResumo(User $u, array $participaramAgendaIds = []): array
    {
        $photo = $u->photo_url ?: ($u->profile_photo
            ? (filter_var($u->profile_photo, FILTER_VALIDATE_URL) ? $u->profile_photo : asset('storage/' . ltrim($u->profile_photo, '/')))
            : null);

        $photoThumb = $photo;
        if (!empty($u->profile_photo)) {
            $thumbs = \App\Services\ImageThumbnailService::getThumbnails($u->profile_photo);
            if (!empty($thumbs['200'])) {
                $photoThumb = $thumbs['200'];
            }
        }

        $credits = max(0, (int) ($u->credits ?? 0));
        $creditosRodas = max(0, (int) ($u->creditos_rodas ?? 0));

        return [
            'id' => $u->id,
            'name' => $u->name,
            'nome_artistico' => $u->nome_artistico,
            'email' => $u->email,
            'profile_photo' => $photo,
            'photo_url' => $photo,
            'photo_thumb_url' => $photoThumb,
            'profile_photo_url' => $photo,
            'credits' => $credits,
            'creditos_rodas' => $creditosRodas,
            'saldo_rodas_total' => $credits + $creditosRodas,
            'participou_agenda' => in_array($u->id, $participaramAgendaIds, true),
        ];
    }

    /**
     * Retorna os IDs dos últimos compositores participantes/gerentes em agendas recentes.
     */
    protected function obterIdsParticipantesRecentes(int $excludeUserId): array
    {
        $ultimosParticipantesIds = TopAgendaParticipante::query()
            ->where('top_agenda_participantes.user_id', '!=', $excludeUserId)
            ->whereNotIn('top_agenda_participantes.status', [
                TopAgendaParticipante::STATUS_REMOVIDO,
                TopAgendaParticipante::STATUS_DECLINADO,
                TopAgendaParticipante::STATUS_CANCELADO,
            ])
            ->join('top_agendas', 'top_agenda_participantes.top_agenda_id', '=', 'top_agendas.id')
            ->orderBy('top_agendas.data_hora', 'desc')
            ->orderBy('top_agenda_participantes.created_at', 'desc')
            ->pluck('top_agenda_participantes.user_id')
            ->unique()
            ->take(10)
            ->values()
            ->toArray();

        $gerentesRecentesIds = TopAgenda::query()
            ->where('gerente_id', '!=', $excludeUserId)
            ->orderBy('data_hora', 'desc')
            ->pluck('gerente_id')
            ->unique()
            ->take(10)
            ->values()
            ->toArray();

        return collect(array_merge($ultimosParticipantesIds, $gerentesRecentesIds))
            ->unique()
            ->take(10)
            ->values()
            ->toArray();
    }

    /**
     * Exibe a tela principal "Minhas Agendas" no Escritório Virtual.
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        // 1. Contexto de aceite vindo de link de notificação / e-mail (?agenda=ID&action=aceitar)
        // IMPORTANTE: não efetua débito silencioso no GET; repassa o contexto para o fluxo
        // interativo de verificação de saldo, checkout de créditos (se faltar) ou modal de confirmação.
        $autoAction = $request->query('action');
        $targetAgendaId = $request->query('agenda');
        $pendingAcceptAgendaId = null;
        $flashNotice = null;
        $pendingAgendaModel = null;

        if ($targetAgendaId) {
            $agendaAlvo = TopAgenda::with([
                'gerente:id,name,nome_artistico,profile_photo,email',
                'projeto:id,name,slug,logo,primary_color,secondary_color',
                'participantes.usuario:id,name,nome_artistico,profile_photo,email,credits,creditos_rodas',
                'participantesAtivos.usuario:id,name,nome_artistico,profile_photo',
                'logs.usuario:id,name,nome_artistico',
            ])->find($targetAgendaId);

            if ($agendaAlvo) {
                $podeVisualizar = $agendaAlvo->is_public
                    || $agendaAlvo->isGerente($user->id)
                    || $agendaAlvo->participantes()->where('user_id', $user->id)->exists()
                    || $user->hasRole('admin')
                    || $user->hasRole('super-admin');

                if ($podeVisualizar) {
                    $pendingAgendaModel = $agendaAlvo;
                    if ($autoAction === 'aceitar' && !$agendaAlvo->isGerente($user->id)) {
                        $pendingAcceptAgendaId = (int) $agendaAlvo->id;
                    }
                }
            }
        }

        $tab = $request->query('tab', 'calendario');
        $search = $request->query('q');
        $projectId = $request->query('project_id');

        $baseQuery = function () use ($user, $search, $projectId) {
            $q = TopAgenda::query()
                ->paraUsuario($user->id)
                ->with([
                    'gerente:id,name,nome_artistico,profile_photo,email',
                    'projeto:id,name,slug,logo,primary_color,secondary_color',
                    'participantes.usuario:id,name,nome_artistico,profile_photo,email,credits,creditos_rodas',
                    'participantesAtivos.usuario:id,name,nome_artistico,profile_photo',
                    'logs.usuario:id,name,nome_artistico',
                ]);

            if ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('titulo', 'LIKE', "%{$search}%")
                        ->orWhere('descricao', 'LIKE', "%{$search}%");
                });
            }

            if ($projectId) {
                $q->where('project_id', $projectId);
            }

            return $q;
        };

        // 1. Agendas Ativas
        $agendasAtivas = (clone $baseQuery())
            ->whereIn('status', [TopAgenda::STATUS_AGENDADA, TopAgenda::STATUS_REMARCADA])
            ->where(function ($q) use ($user) {
                $q->where('gerente_id', $user->id)
                  ->orWhereHas('participantes', function ($p) use ($user) {
                      $p->where('user_id', $user->id)
                        ->whereNotIn('status', [
                            TopAgendaParticipante::STATUS_REMOVIDO,
                            TopAgendaParticipante::STATUS_DECLINADO,
                            TopAgendaParticipante::STATUS_CANCELADO,
                        ]);
                  });
            })
            ->orderBy('data_hora', 'asc')
            ->get();

        // Garante que uma agenda pública acessada via link de aceite apareça disponível na listagem para abrir o modal
        if ($pendingAgendaModel && !$agendasAtivas->contains('id', $pendingAgendaModel->id) && in_array($pendingAgendaModel->status, [TopAgenda::STATUS_AGENDADA, TopAgenda::STATUS_REMARCADA], true)) {
            $agendasAtivas->prepend($pendingAgendaModel);
        }

        // 2. Agendas Canceladas pelo gerente
        $agendasCanceladas = (clone $baseQuery())
            ->where('status', TopAgenda::STATUS_CANCELADA)
            ->orderBy('cancelado_em', 'desc')
            ->orderBy('updated_at', 'desc')
            ->get();

        // 3. Agendas Removidas ou com participação cancelada (manual ou por prazo)
        $agendasRemovidas = TopAgenda::query()
            ->where('status', '!=', TopAgenda::STATUS_CANCELADA)
            ->whereHas('participantes', function ($p) use ($user) {
                $p->where('user_id', $user->id)
                  ->whereIn('status', [
                      TopAgendaParticipante::STATUS_REMOVIDO,
                      TopAgendaParticipante::STATUS_CANCELADO,
                  ]);
            })
            ->with([
                'gerente:id,name,nome_artistico,profile_photo',
                'projeto:id,name,slug,logo',
                'participantes.usuario:id,name,nome_artistico,profile_photo,credits,creditos_rodas',
                'logs.usuario:id,name,nome_artistico',
            ])
            ->orderBy('updated_at', 'desc')
            ->get();

        // 4. Agendas Passadas / Concluídas (exclui agendas que ainda estão ativas no calendário)
        $agendasPassadas = (clone $baseQuery())
            ->where(function ($q) {
                $q->where('data_hora', '<', now())
                  ->orWhere('status', TopAgenda::STATUS_CONCLUIDA);
            })
            ->where('status', '!=', TopAgenda::STATUS_CANCELADA)
            ->whereNotIn('id', $agendasAtivas->pluck('id'))
            ->where(function ($q) use ($user) {
                $q->where('gerente_id', $user->id)
                  ->orWhereHas('participantes', function ($p) use ($user) {
                      $p->where('user_id', $user->id)
                        ->whereNotIn('status', [TopAgendaParticipante::STATUS_REMOVIDO]);
                  });
            })
            ->orderBy('data_hora', 'desc')
            ->get();

        // Projetos disponíveis para seleção (todos os projetos ativos da plataforma) com compositores vinculados
        $projetos = $this->obterProjetosComCompositores();

        $participaramAgendaIds = $this->obterIdsParticipantesRecentes($user->id);

        // Sugestão dos 10 compositores mais recentes com saldo em créditos em tempo real
        $sugeridosRaw = collect();
        if (!empty($participaramAgendaIds)) {
            $sugeridosRaw = User::query()
                ->whereIn('id', $participaramAgendaIds)
                ->select(['id', 'name', 'nome_artistico', 'email', 'profile_photo', 'credits', 'creditos_rodas'])
                ->get()
                ->sortBy(fn($u) => array_search($u->id, $participaramAgendaIds))
                ->values();
        }

        // IDs de todos os compositores membros de projetos ativos da plataforma
        $projectUserIds = \Illuminate\Support\Facades\DB::table('user_project')
            ->join('projects', 'user_project.project_id', '=', 'projects.id')
            ->where('projects.active', true)
            ->where(function ($sub) {
                $sub->where('user_project.active', true)
                    ->orWhere('user_project.active', 1)
                    ->orWhereNull('user_project.active');
            })
            ->pluck('user_project.user_id')
            ->unique()
            ->all();

        if ($sugeridosRaw->count() < 10) {
            $restantes = 10 - $sugeridosRaw->count();
            $jaIncluidos = array_merge([$user->id], $sugeridosRaw->pluck('id')->toArray());

            $outrosCompositores = User::query()
                ->whereNotIn('id', $jaIncluidos)
                ->where(function ($q) use ($projectUserIds) {
                    $q->whereHas('roles', fn($r) => $r->whereIn('slug', ['compositor', 'letrista', 'melodista', 'cantor', 'produtor-musical']))
                      ->orWhereNotNull('nome_artistico')
                      ->orWhereIn('id', $projectUserIds);
                })
                ->select(['id', 'name', 'nome_artistico', 'email', 'profile_photo', 'credits', 'creditos_rodas'])
                ->latest('updated_at')
                ->take($restantes)
                ->get();

            $sugeridosRaw = $sugeridosRaw->concat($outrosCompositores)->values();
        }

        $sugeridos = $sugeridosRaw->map(fn($u) => $this->formatarCompositorResumo($u, $participaramAgendaIds));

        // Lista de compositores parceiros para convite com saldo em créditos em tempo real
        $parceirosRaw = User::query()
            ->where('id', '!=', $user->id)
            ->where(function ($q) use ($projectUserIds) {
                $q->whereHas('roles', fn($r) => $r->whereIn('slug', ['compositor', 'letrista', 'melodista', 'cantor', 'produtor-musical']))
                  ->orWhereNotNull('nome_artistico')
                  ->orWhereIn('id', $projectUserIds);
            })
            ->select(['id', 'name', 'nome_artistico', 'email', 'profile_photo', 'credits', 'creditos_rodas'])
            ->take(300)
            ->get();

        $parceiros = $parceirosRaw
            ->map(fn($p) => $this->formatarCompositorResumo($p, $participaramAgendaIds))
            ->sort(function ($a, $b) use ($participaramAgendaIds) {
                if ($a['participou_agenda'] && !$b['participou_agenda']) return -1;
                if (!$a['participou_agenda'] && $b['participou_agenda']) return 1;
                if ($a['participou_agenda'] && $b['participou_agenda']) {
                    $posA = array_search($a['id'], $participaramAgendaIds);
                    $posB = array_search($b['id'], $participaramAgendaIds);
                    return $posA <=> $posB;
                }
                return strcasecmp($a['name'], $b['name']);
            })
            ->values();

        $stats = [
            'futuras_count' => $user->futuras_agendas_count,
            'ativas_count' => $agendasAtivas->count(),
            'canceladas_count' => $agendasCanceladas->count(),
            'removidas_count' => $agendasRemovidas->count(),
            'passadas_count' => $agendasPassadas->count(),
            'gerenciadas_count' => $agendasAtivas->where('gerente_id', $user->id)->count(),
        ];

        if ($request->wantsJson()) {
            return response()->json([
                'agendas' => $agendasAtivas,
                'canceladas' => $agendasCanceladas,
                'removidas' => $agendasRemovidas,
                'passadas' => $agendasPassadas,
                'stats' => $stats,
                'sugeridos' => $sugeridos,
                'parceiros' => $parceiros,
            ]);
        }

        return Inertia::render('DashboardV2/TopAgendas/Index', [
            'agendas' => $agendasAtivas,
            'canceladas' => $agendasCanceladas,
            'removidas' => $agendasRemovidas,
            'passadas' => $agendasPassadas,
            'projetos' => $projetos,
            'parceiros' => $parceiros,
            'sugeridos' => $sugeridos,
            'stats' => $stats,
            'activeTab' => $tab,
            'selectedAgendaId' => $targetAgendaId ? (int) $targetAgendaId : null,
            'pendingAcceptAgendaId' => $pendingAcceptAgendaId,
            'openCheckoutAgendaId' => (($request->boolean('open_checkout') || $request->query('open_checkout') === '1') && (!isset($agendaAlvo) || !$agendaAlvo->isGerente($user->id))) ? (int) $targetAgendaId : null,
            'custoGuiaPadrao' => $this->agendaService->obterCustoGuiaPadrao(),
            'flashMessage' => $flashNotice,
            'user' => $user,
        ]);
    }

    /**
     * Endpoint de busca de compositores retornando o saldo de créditos atual em tempo real.
     */
    /**
     * Retorna a lista de projetos ativos com os IDs dos compositores vinculados
     */
    private function obterProjetosComCompositores()
    {
        return Project::where('active', true)
            ->with(['users' => function ($q) {
                $q->select('users.id')
                  ->where(function ($sub) {
                      $sub->where('user_project.active', true)
                          ->orWhere('user_project.active', 1)
                          ->orWhereNull('user_project.active');
                  });
            }])
            ->orderBy('name', 'asc')
            ->get(['id', 'name', 'slug', 'logo'])
            ->map(function ($p) {
                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'slug' => $p->slug,
                    'logo' => $p->logo,
                    'logo_url' => $p->logo_url,
                    'composer_ids' => $p->users->pluck('id')->values()->all(),
                ];
            });
    }

    /**
     * Endpoint dinâmico para listar projetos com seus membros atualizados em tempo real
     */
    public function listarProjetos(Request $request)
    {
        return response()->json([
            'success' => true,
            'projetos' => $this->obterProjetosComCompositores(),
        ]);
    }

    /**
     * Busca compositores para convite com suporte a filtro estrito de projeto
     */
    public function buscarCompositores(Request $request)
    {
        $user = Auth::user();
        $termo = trim((string) $request->query('q', ''));
        $projectId = $request->query('project_id');
        $participaramAgendaIds = $this->obterIdsParticipantesRecentes($user->id);

        $query = User::query()
            ->where('id', '!=', $user->id);

        $projectComposerIds = null;
        if ($request->filled('project_id')) {
            $pId = (int) $projectId;
            $query->whereHas('projects', function ($q) use ($pId) {
                $q->where('projects.id', $pId)
                  ->where(function ($sub) {
                      $sub->where('user_project.active', true)
                          ->orWhere('user_project.active', 1)
                          ->orWhereNull('user_project.active');
                  });
            });

            // IDs completos e atualizados em tempo real de todos os compositores ativos deste projeto
            $projectComposerIds = \Illuminate\Support\Facades\DB::table('user_project')
                ->where('project_id', $pId)
                ->where(function ($sub) {
                    $sub->where('active', true)
                        ->orWhere('active', 1)
                        ->orWhereNull('active');
                })
                ->pluck('user_id')
                ->map(fn($id) => (int) $id)
                ->values()
                ->all();
        } else {
            $query->where(function ($q) {
                $q->whereHas('roles', fn($r) => $r->whereIn('slug', ['compositor', 'letrista', 'melodista', 'cantor', 'produtor-musical']))
                  ->orWhereNotNull('nome_artistico')
                  ->orWhereHas('projects', function ($proj) {
                      $proj->where('projects.active', true);
                  });
            });
        }

        if ($termo !== '') {
            $like = '%' . $termo . '%';
            $query->where(function ($q) use ($like) {
                $q->where('name', 'LIKE', $like)
                  ->orWhere('nome_artistico', 'LIKE', $like)
                  ->orWhere('email', 'LIKE', $like);
            });
        }

        $lista = $query
            ->select(['id', 'name', 'nome_artistico', 'email', 'profile_photo', 'credits', 'creditos_rodas'])
            ->take(100)
            ->get()
            ->map(fn($u) => $this->formatarCompositorResumo($u, $participaramAgendaIds))
            ->sort(function ($a, $b) use ($participaramAgendaIds) {
                if ($a['participou_agenda'] && !$b['participou_agenda']) return -1;
                if (!$a['participou_agenda'] && $b['participou_agenda']) return 1;
                if ($a['participou_agenda'] && $b['participou_agenda']) {
                    return array_search($a['id'], $participaramAgendaIds) <=> array_search($b['id'], $participaramAgendaIds);
                }
                return strcasecmp($a['name'], $b['name']);
            })
            ->values();

        return response()->json([
            'compositores' => $lista,
            'total' => $lista->count(),
            'project_id' => $projectId ? (int) $projectId : null,
            'project_composer_ids' => $projectComposerIds,
            'composer_count' => $projectComposerIds !== null ? count($projectComposerIds) : null,
        ]);
    }

    /**
     * Criação de uma nova Agenda de Composição pelo Gerente.
     * O título padrão "Rodada de Composição - {data} - {hora}" é gerado somente ao salvar.
     */
    public function store(Request $request)
    {
        $user = Auth::user();

        if (!$user->isActiveCompositor() && !$user->hasRole('manager') && !$user->hasRole('admin') && !$user->hasRole('super-admin')) {
            return back()->withErrors(['gerente' => 'Apenas compositores ativos ou gerentes podem criar rodas de composição.']);
        }

        $validated = $request->validate([
            'descricao' => 'nullable|string',
            'data' => 'required|date_format:Y-m-d|after_or_equal:today',
            'hora' => 'required',
            'project_id' => 'required|exists:projects,id',
            'duracao_minutos' => 'nullable|integer|min:15|max:480',
            'custo_roda_creditos' => 'required|integer|min:0',
            'custo_guia_estimado' => 'nullable|numeric|min:0',
            'is_public' => 'nullable|boolean',
            'local_ou_link' => 'nullable|string|max:500',
            'participantes_ids' => 'nullable|array',
            'participantes_ids.*' => 'exists:users,id',
            'recorrencia_ativa' => 'nullable|boolean',
            'recorrencia_tipo' => 'nullable|string|in:diaria,semanal,quinzenal',
            'recorrencia_quantidade' => 'nullable|integer|min:1|max:12',
        ]);

        $validated['hora'] = Carbon::parse($validated['hora'])->format('H:i:s');

        $isRecorrente = !empty($validated['recorrencia_ativa'])
            && !empty($validated['recorrencia_tipo'])
            && !empty($validated['recorrencia_quantidade']);

        if ($isRecorrente) {
            $grupoId = (string) Str::uuid();
            $totalVezes = (int) $validated['recorrencia_quantidade'];
            $tipo = $validated['recorrencia_tipo'];

            // 1ª sessão (principal)
            $dadosSessao = $validated;
            $dadosSessao['metadata'] = array_merge($validated['metadata'] ?? [], [
                'recorrencia' => [
                    'grupo_id' => $grupoId,
                    'tipo' => $tipo,
                    'indice' => 1,
                    'total' => $totalVezes + 1,
                ]
            ]);
            $this->agendaService->criarAgenda($user, $dadosSessao);

            // Sessões recorrentes subsequentes (de 1 até N vezes)
            $baseDate = Carbon::parse($validated['data']);
            for ($i = 1; $i <= $totalVezes; $i++) {
                if ($tipo === 'diaria') {
                    $nextDate = $baseDate->copy()->addDays($i)->format('Y-m-d');
                } elseif ($tipo === 'semanal') {
                    $nextDate = $baseDate->copy()->addWeeks($i)->format('Y-m-d');
                } elseif ($tipo === 'quinzenal') {
                    $nextDate = $baseDate->copy()->addWeeks($i * 2)->format('Y-m-d');
                }

                $dadosRecorrente = $validated;
                $dadosRecorrente['data'] = $nextDate;
                $dadosRecorrente['metadata'] = array_merge($validated['metadata'] ?? [], [
                    'recorrencia' => [
                        'grupo_id' => $grupoId,
                        'tipo' => $tipo,
                        'indice' => $i + 1,
                        'total' => $totalVezes + 1,
                    ]
                ]);
                $this->agendaService->criarAgenda($user, $dadosRecorrente);
            }

            $totalSessoes = $totalVezes + 1;
            $tipoLabel = match ($tipo) {
                'diaria' => 'diária',
                'semanal' => 'semanal',
                'quinzenal' => 'quinzenal',
                default => $tipo,
            };

            return redirect()->route('topagendas.index')
                ->with('success', "Roda de composição criada com sucesso! ({$totalSessoes} sessões agendadas com recorrência {$tipoLabel}).");
        }

        $this->agendaService->criarAgenda($user, $validated);

        return redirect()->route('topagendas.index')
            ->with('success', 'Roda de composição agendada com sucesso! Notificações enviadas nas 3 camadas.');
    }

    /**
     * Edição de uma Agenda de Composição pelo Gerente.
     * Regenera o título padrão ao salvar e dispara notificações em 3 camadas.
     */
    public function update(Request $request, $id)
    {
        $user = Auth::user();
        $agenda = TopAgenda::findOrFail($id);

        if (!$agenda->isGerente($user->id) && !$user->hasRole('admin') && !$user->hasRole('super-admin')) {
            abort(403, 'Apenas o Gerente da Roda pode editar esta agenda.');
        }

        $validated = $request->validate([
            'descricao' => 'nullable|string',
            'data' => 'required|date_format:Y-m-d|after_or_equal:today',
            'hora' => 'required',
            'project_id' => 'required|exists:projects,id',
            'duracao_minutos' => 'nullable|integer|min:15|max:480',
            'custo_roda_creditos' => 'required|integer|min:0',
            'custo_guia_estimado' => 'nullable|numeric|min:0',
            'is_public' => 'nullable|boolean',
            'local_ou_link' => 'nullable|string|max:500',
            'participantes_ids' => 'nullable|array',
            'participantes_ids.*' => 'exists:users,id',
        ]);

        $validated['hora'] = Carbon::parse($validated['hora'])->format('H:i:s');

        $this->agendaService->editarAgenda($agenda, $user, $validated);

        return back()->with('success', 'Roda de composição atualizada com sucesso! Notificações enviadas nas 3 camadas.');
    }

    /**
     * Exibe os detalhes de uma agenda.
     */
    public function show($id)
    {
        $agenda = TopAgenda::with([
            'gerente:id,name,nome_artistico,profile_photo,email',
            'projeto:id,name,slug,logo,primary_color,secondary_color',
            'participantes.usuario:id,name,nome_artistico,profile_photo,email,credits,creditos_rodas',
            'logs.usuario:id,name,nome_artistico',
        ])->findOrFail($id);

        $user = Auth::user();
        if (!$agenda->is_public && !$agenda->isGerente($user->id) && !$agenda->participantes()->where('user_id', $user->id)->exists() && !$user->hasRole('admin')) {
            abort(403, 'Acesso não autorizado a esta agenda.');
        }

        return response()->json($agenda);
    }

    /**
     * Remarca a data/horário de uma agenda (Gerente).
     */
    public function remarcar(Request $request, $id)
    {
        $user = Auth::user();
        $agenda = TopAgenda::findOrFail($id);

        if (!$agenda->isGerente($user->id) && !$user->hasRole('admin') && !$user->hasRole('super-admin')) {
            abort(403, 'Apenas o Gerente da Roda pode remarcar esta agenda.');
        }

        $validated = $request->validate([
            'nova_data' => 'required|date_format:Y-m-d|after_or_equal:today',
            'nova_hora' => 'required',
            'motivo' => 'nullable|string|max:500',
        ]);

        $horaFormatada = Carbon::parse($validated['nova_hora'])->format('H:i:s');

        $this->agendaService->remarcarAgenda(
            $agenda,
            $validated['nova_data'],
            $horaFormatada,
            $user,
            $validated['motivo'] ?? null
        );

        return back()->with('success', 'Roda de composição remarcada com sucesso! Apenas os participantes ativos foram notificados.');
    }

    /**
     * Cancela uma agenda de composição completa (Gerente).
     */
    public function cancelar(Request $request, $id)
    {
        $user = Auth::user();
        $agenda = TopAgenda::findOrFail($id);

        if (!$agenda->isGerente($user->id) && !$user->hasRole('admin') && !$user->hasRole('super-admin')) {
            abort(403, 'Apenas o Gerente da Roda pode cancelar esta agenda.');
        }

        $validated = $request->validate([
            'motivo' => 'nullable|string|max:500',
        ]);

        $this->agendaService->cancelarAgenda($agenda, $user, $validated['motivo'] ?? null);

        return back()->with('success', 'Roda de composição cancelada com sucesso. Todos os participantes vinculados foram notificados.');
    }

    /**
     * Cancela múltiplas agendas em lote (Gerente/Admin).
     */
    public function cancelarLote(Request $request)
    {
        $user = Auth::user();

        $validated = $request->validate([
            'agenda_ids' => 'required|array|min:1',
            'agenda_ids.*' => 'integer|exists:top_agendas,id',
            'motivo' => 'nullable|string|max:500',
        ]);

        $agendaIds = array_values(array_unique(array_filter(array_map('intval', $validated['agenda_ids']))));

        $resultado = $this->agendaService->cancelarLoteAgendas(
            $agendaIds,
            $user,
            $validated['motivo'] ?? null
        );

        if ($resultado['total_canceladas'] === 0) {
            return back()->with('error', 'Nenhuma agenda pôde ser cancelada. Verifique suas permissões.');
        }

        $mensagem = "{$resultado['total_canceladas']} agenda(s) cancelada(s) com sucesso.";
        if ($resultado['total_creditos_estornados'] > 0) {
            $mensagem .= " Total de {$resultado['total_creditos_estornados']} crédito(s) estornado(s) para {$resultado['total_estornos']} participante(s).";
        } else {
            $mensagem .= " As agendas futuras foram canceladas e os convidados foram notificados.";
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $mensagem,
                'data' => $resultado,
            ]);
        }

        return back()->with('success', $mensagem);
    }

    /**
     * Adiciona um novo participante à agenda (Gerente).
     */
    public function adicionarParticipante(Request $request, $id)
    {
        $user = Auth::user();
        $agenda = TopAgenda::findOrFail($id);

        if (!$agenda->isGerente($user->id) && !$user->hasRole('admin') && !$user->hasRole('super-admin')) {
            abort(403, 'Apenas o Gerente da Roda pode adicionar convidados.');
        }

        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'papel' => 'nullable|string|max:50',
        ]);

        $this->agendaService->adicionarParticipante(
            $agenda,
            (int) $validated['user_id'],
            $user,
            $validated['papel'] ?? 'participante'
        );

        return back()->with('success', 'Participante convidado com sucesso! A notificação foi enviada.');
    }

    /**
     * Remove um participante da agenda (Gerente).
     */
    public function removerParticipante(Request $request, $id, $userId)
    {
        $user = Auth::user();
        $agenda = TopAgenda::findOrFail($id);

        if (!$agenda->isGerente($user->id) && !$user->hasRole('admin') && !$user->hasRole('super-admin')) {
            abort(403, 'Apenas o Gerente da Roda pode remover convidados.');
        }

        $motivo = $request->input('motivo');
        $removerFuturas = $request->boolean('remover_futuras');

        $participante = $this->agendaService->removerParticipante(
            $agenda,
            (int) $userId,
            $user,
            $motivo,
            $removerFuturas
        );

        $futurasCount = $participante->futuras_removidas_count ?? 0;

        $msg = $removerFuturas && $futurasCount > 0
            ? "Participante removido desta e de mais {$futurasCount} agenda(s) futura(s)."
            : 'Participante removido da roda de composição.';

        return back()->with('success', $msg);
    }

    /**
     * Aceite do convite com verificação de saldo e débito de créditos.
     */
    public function aceitar(Request $request, $id)
    {
        $user = Auth::user();
        $agenda = TopAgenda::findOrFail($id);

        if ($agenda->isGerente($user->id)) {
            $msg = 'Você é o facilitador que abriu esta roda de composição e já faz parte dela com isenção total de taxas. Não é permitido se auto adicionar via checkout.';
            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'is_gerente' => true,
                    'is_exempt' => true,
                    'already_participant' => true,
                    'already_enrolled' => true,
                    'message' => $msg,
                ], 400);
            }
            return back()->with('info', $msg);
        }

        $ehParticipante = $agenda->participantes()->where('user_id', $user->id)->exists();
        if (!$ehParticipante && !$agenda->is_public) {
            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Você não possui convite vinculado a esta agenda.',
                ], 403);
            }
            abort(403, 'Você não possui convite vinculado a esta agenda.');
        }

        $resultado = $this->agendaService->aceitarParticipacao($agenda, $user);

        if (!$resultado['success']) {
            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json($resultado, $resultado['insufficient_credits'] ? 422 : 400);
            }

            if ($resultado['insufficient_credits']) {
                return redirect()->route('topagendas.index', ['agenda' => $agenda->id, 'action' => 'aceitar'])
                    ->with('error', $resultado['message']);
            }

            return back()->withErrors(['aceite' => $resultado['message']]);
        }

        if ($request->expectsJson() || $request->wantsJson()) {
            return response()->json($resultado);
        }

        return back()->with('success', $resultado['message']);
    }

    /**
     * Opção explícita de desistência manual do participante ("Cancelar minha participação").
     * Aplica regra de 2 dias de antecedência e retenção parcial de 50% (50% retidos / 50% creditos_rodas).
     */
    public function cancelarParticipacao(Request $request, $id)
    {
        $user = Auth::user();
        $agenda = TopAgenda::findOrFail($id);

        $participante = $agenda->participantes()->where('user_id', $user->id)->first();
        if (!$participante) {
            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json(['success' => false, 'message' => 'Participação não encontrada nesta agenda.'], 404);
            }
            abort(404, 'Participação não encontrada nesta agenda.');
        }

        $motivo = $request->input('motivo');
        $resultado = $this->agendaService->cancelarParticipacaoComRegra($agenda, $participante, false, $motivo);

        if ($request->expectsJson() || $request->wantsJson()) {
            return response()->json($resultado, $resultado['success'] ? 200 : 422);
        }

        return $resultado['success']
            ? back()->with('success', $resultado['message'])
            : back()->withErrors(['participacao' => $resultado['message']]);
    }

    /**
     * Declínio do convite pelo compositor participante.
     */
    public function declinar(Request $request, $id)
    {
        $user = Auth::user();
        $agenda = TopAgenda::findOrFail($id);

        $participante = $agenda->participantes()->where('user_id', $user->id)->first();
        if (!$participante) {
            abort(403, 'Você não possui convite vinculado a esta agenda.');
        }

        $motivo = $request->input('motivo');

        $this->agendaService->declinarParticipacao($agenda, $user, $motivo);

        return back()->with('info', 'Convite para a roda de composição recusado.');
    }

    /**
     * Vitrine Pública de Rodas de Composição (/topagendas).
     */
    public function vitrine(Request $request)
    {
        $dados = $this->agendaService->getVitrinePublica($request->all(), Auth::id());

        $projetos = Project::where('active', true)
            ->withCount(['topAgendas as rodas_count' => function ($q) {
                $q->publicas();
            }])
            ->get(['id', 'name', 'slug', 'logo', 'logo_icon', 'logo_horizontal', 'primary_color', 'secondary_color']);

        return Inertia::render('Public/TopAgendas/Vitrine', [
            'rodas' => $dados['rodas'],
            'total_ativas' => $dados['total_ativas'],
            'filtros' => $request->only(['search', 'project_id', 'date_from', 'date_to']),
            'projetos' => $projetos,
        ]);
    }

    /**
     * Endpoint ultraleve de sincronização em tempo real da Vitrine Pública (/topagendas/live-sync).
     * Retorna apenas os dados mutáveis (rodas, total_ativas, projetos) sem refresh de página.
     */
    public function vitrineLiveSync(Request $request)
    {
        $clientHash = $request->query('hash');
        $projectId = $request->query('project_id');
        $userId = Auth::id();

        // 1. Hash leve baseado em MAX(updated_at) e contagens das tabelas
        $m1 = TopAgenda::max('updated_at') ?? '0';
        $c1 = TopAgenda::count();
        $m2 = TopAgendaParticipante::max('updated_at') ?? '0';
        $c2 = TopAgendaParticipante::count();
        $m3 = Project::max('updated_at') ?? '0';
        $userHash = $userId ? "u_{$userId}_" . (Auth::user()->saldo_rodas_total ?? 0) : 'guest';

        $serverHash = md5("vitrine_{$m1}_{$c1}_{$m2}_{$c2}_{$m3}_{$projectId}_{$userHash}");

        if ($clientHash && $clientHash === $serverHash) {
            return response()->json([
                'changed' => false,
                'hash' => $serverHash,
            ]);
        }

        // 2. Se mudou (ou primeira chamada), retorna dados atualizados
        $dados = $this->agendaService->getVitrinePublica($request->all(), $userId);

        $projetos = Project::where('active', true)
            ->withCount(['topAgendas as rodas_count' => function ($q) {
                $q->publicas();
            }])
            ->get(['id', 'name', 'slug', 'logo', 'logo_icon', 'logo_horizontal', 'primary_color', 'secondary_color']);

        return response()->json([
            'changed' => true,
            'hash' => $serverHash,
            'rodas' => $dados['rodas'],
            'total_ativas' => $dados['total_ativas'],
            'projetos' => $projetos,
        ]);
    }

    /**
     * Endpoint ultraleve de sincronização em tempo real do Escritório Virtual (/escritorio-virtual/topagendas/live-sync).
     * Retorna dados atualizados das agendas do usuário logado sem refresh de página.
     */
    public function dashboardLiveSync(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['changed' => false], 401);
        }

        $clientHash = $request->query('hash');
        $search = $request->query('q');
        $projectId = $request->query('project_id');

        $m1 = TopAgenda::max('updated_at') ?? '0';
        $c1 = TopAgenda::count();
        $m2 = TopAgendaParticipante::where('user_id', $user->id)->max('updated_at') ?? '0';
        $c2 = TopAgendaParticipante::where('user_id', $user->id)->count();
        $userCredits = $user->saldo_rodas_total ?? 0;

        $serverHash = md5("dash_{$user->id}_{$m1}_{$c1}_{$m2}_{$c2}_{$userCredits}_{$search}_{$projectId}");

        if ($clientHash && $clientHash === $serverHash) {
            return response()->json([
                'changed' => false,
                'hash' => $serverHash,
            ]);
        }

        $baseQuery = function () use ($user, $search, $projectId) {
            $q = TopAgenda::query()
                ->paraUsuario($user->id)
                ->with([
                    'gerente:id,name,nome_artistico,profile_photo,email',
                    'projeto:id,name,slug,logo,primary_color,secondary_color',
                    'participantes.usuario:id,name,nome_artistico,profile_photo,email,credits,creditos_rodas',
                    'participantesAtivos.usuario:id,name,nome_artistico,profile_photo',
                    'logs.usuario:id,name,nome_artistico',
                ]);

            if ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('titulo', 'LIKE', "%{$search}%")
                        ->orWhere('descricao', 'LIKE', "%{$search}%");
                });
            }

            if ($projectId) {
                $q->where('project_id', $projectId);
            }

            return $q;
        };

        $agendasAtivas = (clone $baseQuery())
            ->whereIn('status', [TopAgenda::STATUS_AGENDADA, TopAgenda::STATUS_REMARCADA])
            ->where(function ($q) use ($user) {
                $q->where('gerente_id', $user->id)
                  ->orWhereHas('participantes', function ($p) use ($user) {
                      $p->where('user_id', $user->id)
                        ->whereNotIn('status', [
                            TopAgendaParticipante::STATUS_REMOVIDO,
                            TopAgendaParticipante::STATUS_DECLINADO,
                            TopAgendaParticipante::STATUS_CANCELADO,
                        ]);
                  });
            })
            ->orderBy('data_hora', 'asc')
            ->get();

        $agendasCanceladas = (clone $baseQuery())
            ->where('status', TopAgenda::STATUS_CANCELADA)
            ->orderBy('cancelado_em', 'desc')
            ->orderBy('updated_at', 'desc')
            ->get();

        $agendasRemovidas = TopAgenda::query()
            ->where('status', '!=', TopAgenda::STATUS_CANCELADA)
            ->whereHas('participantes', function ($p) use ($user) {
                $p->where('user_id', $user->id)
                  ->whereIn('status', [
                      TopAgendaParticipante::STATUS_REMOVIDO,
                      TopAgendaParticipante::STATUS_CANCELADO,
                  ]);
            })
            ->with([
                'gerente:id,name,nome_artistico,profile_photo',
                'projeto:id,name,slug,logo',
                'participantes.usuario:id,name,nome_artistico,profile_photo,credits,creditos_rodas',
                'logs.usuario:id,name,nome_artistico',
            ])
            ->orderBy('updated_at', 'desc')
            ->get();

        $agendasPassadas = (clone $baseQuery())
            ->where(function ($q) {
                $q->where('data_hora', '<', now())
                  ->orWhere('status', TopAgenda::STATUS_CONCLUIDA);
            })
            ->where('status', '!=', TopAgenda::STATUS_CANCELADA)
            ->whereNotIn('id', $agendasAtivas->pluck('id'))
            ->where(function ($q) use ($user) {
                $q->where('gerente_id', $user->id)
                  ->orWhereHas('participantes', function ($p) use ($user) {
                      $p->where('user_id', $user->id)
                        ->whereNotIn('status', [TopAgendaParticipante::STATUS_REMOVIDO]);
                  });
            })
            ->orderBy('data_hora', 'desc')
            ->get();

        $stats = [
            'futuras_count' => $user->futuras_agendas_count,
            'ativas_count' => $agendasAtivas->count(),
            'canceladas_count' => $agendasCanceladas->count(),
            'removidas_count' => $agendasRemovidas->count(),
            'passadas_count' => $agendasPassadas->count(),
            'gerenciadas_count' => $agendasAtivas->where('gerente_id', $user->id)->count(),
        ];

        return response()->json([
            'changed' => true,
            'hash' => $serverHash,
            'agendas' => $agendasAtivas,
            'canceladas' => $agendasCanceladas,
            'removidas' => $agendasRemovidas,
            'passadas' => $agendasPassadas,
            'stats' => $stats,
        ]);
    }

    /**
     * Endpoint para botão "Eu quero participar" em notificações/e-mails.
     * Mantém contexto após login e direciona ao fluxo de verificação de saldo / checkout / confirmação.
     */
    public function conviteAceitePublico(Request $request, $id)
    {
        $agenda = TopAgenda::findOrFail($id);

        if (!Auth::check()) {
            $intendedUrl = url("/escritorio-virtual/topagendas?agenda={$id}&action=aceitar");
            session()->put('url.intended', $intendedUrl);
            return redirect()->route('login')->with('info', 'Efetue o cadastro ou login para participar da roda de composição.');
        }

        $user = Auth::user();

        // Se o usuário abriu a roda de composição, ele já faz parte como facilitador
        if ($agenda->isGerente($user->id)) {
            return redirect("/escritorio-virtual/topagendas?agenda={$agenda->id}")
                ->with('info', 'Você é o facilitador que abriu esta roda de composição e já está confirmado.');
        }

        // Se já for participante ativo, não precisa reconfirmar/pagar novamente
        $participante = $agenda->participantes()->where('user_id', $user->id)->first();
        if ($participante && $participante->status === TopAgendaParticipante::STATUS_ATIVO) {
            return redirect("/escritorio-virtual/topagendas?agenda={$agenda->id}")
                ->with('info', 'Sua presença nesta roda de composição já está confirmada.');
        }

        $isAdmin = (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin'))) || ($user->is_admin ?? false);
        $disponivel = $user->saldo_rodas_total;
        $custo = $isAdmin ? 0 : (int) ($agenda->custo_roda_creditos ?? 0);
        $openCheckout = ($custo > 0 && $disponivel < $custo) ? '&open_checkout=1' : '';

        return redirect("/escritorio-virtual/topagendas?agenda={$agenda->id}&action=aceitar{$openCheckout}");
    }

    /**
     * Endpoint de reconfirmação periódica via link no e-mail / notificação.
     */
    public function conviteReconfirmarPublico(Request $request, $id)
    {
        $agenda = TopAgenda::findOrFail($id);

        if (!Auth::check()) {
            $intendedUrl = url("/topagendas/convite/{$id}/reconfirmar");
            session()->put('url.intended', $intendedUrl);
            return redirect()->route('login')->with('info', 'Efetue o login para reconfirmar sua presença na roda de composição.');
        }

        $user = Auth::user();
        $resultado = $this->agendaService->reconfirmarParticipacao($agenda, $user);

        if (!empty($resultado['needs_acceptance'])) {
            return redirect("/escritorio-virtual/topagendas?agenda={$agenda->id}&action=aceitar")
                ->with('info', $resultado['message']);
        }

        return redirect('/escritorio-virtual/topagendas?agenda=' . $agenda->id)
            ->with($resultado['success'] ? 'success' : 'error', $resultado['message']);
    }
}
