<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\TrackPlay;
use App\Models\Referral;
use App\Models\Payment;
use App\Models\ReferralCommission;
use App\Services\AptidaoOperacionalService;
use Carbon\Carbon;

class MyReferralsController extends Controller
{
    /**
     * Determina se o usuário está autenticado e atuando no contexto/perfil de Administrador.
     * Caso o usuário esteja com o perfil 'compositor' ativo (ou qualquer perfil não-admin),
     * o seletor de compositores não deve estar disponível e ele só enxergará a sua própria visão.
     */
    private function isEffectiveAdmin(Request $request, $user): bool
    {
        if (!$user) {
            return false;
        }

        $hasAdminRole = $user->hasRole('admin') || $user->hasRole('super-admin');
        if (!$hasAdminRole) {
            return false;
        }

        $activeRole = $request->session()->get('active_role')
            ?? $request->cookie('active_role')
            ?? ($user->activeRoles()->count() === 1 ? $user->activeRoles()->first()?->slug : null);

        // Se o perfil ativo for compositor, ele atua estritamente como compositor
        if ($activeRole === 'compositor') {
            return false;
        }

        // Se houver perfil ativo definido e não for admin/super-admin, não atua como admin
        if ($activeRole && !in_array($activeRole, ['admin', 'super-admin'])) {
            return false;
        }

        return true;
    }

    /**
     * Exibe a página principal.
     */
    public function index(Request $request)
    {
        $user = auth()->user();

        // Verifica se é compositor, admin ou super-admin
        if (!$user->hasRole('compositor') && !$user->roles->contains('name', 'compositor') && !$user->roles->contains('name', 'Compositor') && !$user->hasRole('admin') && !$user->hasRole('super-admin') && $user->id !== 26) {
            abort(403, 'Acesso restrito.');
        }

        $isAdmin = $this->isEffectiveAdmin($request, $user);

        $userLandpage = \App\Models\ComposerLandpage::firstOrCreate(
            ['user_id' => $user->id],
            ['slug' => \App\Models\ComposerLandpage::generateDefaultSlug($user)]
        );

        $composers = [];
        if ($isAdmin) {
            $landpages = \App\Models\ComposerLandpage::pluck('slug', 'user_id');
            $composers = User::activeCompositor()
                ->select('id', 'name', 'nome_artistico')
                ->get()
                ->map(fn($u) => [
                    'id' => $u->id,
                    'name' => $u->nome_artistico ?: $u->name,
                    'slug' => $landpages[$u->id] ?? null,
                ])
                ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
                ->values();
        }

        return Inertia::render('DashboardV2/MyReferrals/Index', [
            'initialData' => $this->getDashboardData($request),
            'composers' => $composers,
            'isAdmin' => $isAdmin,
            'composerSlug' => $userLandpage?->slug,
        ]);
    }

    /**
     * API Endpoint para alimentar o dashboard assincronamente.
     */
    public function data(Request $request)
    {
        return response()->json($this->getDashboardData($request));
    }

    private function getDashboardData(Request $request)
    {
        // Compatibilidade SQLite (para ambiente de testes automatizados)
        if (DB::connection()->getDriverName() === 'sqlite') {
            $pdo = DB::connection()->getPdo();
            if (method_exists($pdo, 'sqliteCreateFunction')) {
                $pdo->sqliteCreateFunction('YEARWEEK', function ($date, $mode = 1) {
                    if (!$date) return null;
                    $c = Carbon::parse($date);
                    return (int) ($c->isoWeekYear() . sprintf('%02d', $c->isoWeek()));
                }, 2);
                $pdo->sqliteCreateFunction('DATE_FORMAT', function ($date, $format) {
                    if (!$date) return null;
                    $c = Carbon::parse($date);
                    $phpFmt = str_replace(['%Y', '%m', '%d', '%H', '%i', '%s'], ['Y', 'm', 'd', 'H', 'i', 's'], $format);
                    return $c->format($phpFmt);
                }, 2);
            }
        }

        $user = auth()->user();
        $isAdmin = $this->isEffectiveAdmin($request, $user);
        $composerId = $request->input('composer_id');

        // Se o usuário estiver no perfil compositor (ou não for admin), força estritamente a visão dele próprio
        if (!$isAdmin) {
            $composerId = $user->id;
        }

        $granularity = $request->input('granularity', 'mes'); // dia, semana, mes
        $promoterFilterId = $request->input('promoter_id');

        // Promoters vinculados (Tabela referrals)
        $promotersQuery = Referral::query()
            ->whereNotNull('referred_user_id');

        if ($composerId) {
            $promotersQuery->where('referrer_id', $composerId);
        } else {
            $promotersQuery->whereIn('referrer_id', function($q) {
                $q->select('user_id')->from('user_role')
                  ->join('roles', 'user_role.role_id', '=', 'roles.id')
                  ->where('roles.slug', 'compositor');
            });
        }

        $allReferrals = $promotersQuery->with(['referredUser.roles'])->get();
        $totalPromoters = $allReferrals->count();
        $newPromotersThisMonth = $allReferrals->filter(fn($r) => $r->created_at >= Carbon::now()->startOfMonth())->count();

        // IDs dos promoters vinculados
        $allPromoterIds = $allReferrals->pluck('referred_user_id')->filter()->unique()->values()->all();

        // IDs ativos para filtragem dos gráficos e KPIs
        $activePromoterIds = $allPromoterIds;
        if ($promoterFilterId && in_array((int)$promoterFilterId, $allPromoterIds)) {
            $activePromoterIds = [(int)$promoterFilterId];
        }

        // Carteira do Compositor
        $composerWalletId = $composerId ? DB::table('wallets')->where('user_id', $composerId)->value('id') : null;

        // Slugs dos promoters ativos
        $activeSlugs = DB::table('composer_landpages')
            ->whereIn('user_id', $activePromoterIds)
            ->pluck('slug')
            ->filter()
            ->values()
            ->all();

        // Landpages de todos os promoters (para a listagem)
        $allLandpages = DB::table('composer_landpages')
            ->whereIn('user_id', $allPromoterIds)
            ->get(['user_id', 'slug', 'id'])
            ->keyBy('user_id');

        // Pré-calcular audições / visitas por promoter
        $playsByPromoter = TrackPlay::whereIn('page_owner_id', $allPromoterIds)
            ->selectRaw('page_owner_id, count(*) as count, sum(duration_seconds) as total_time')
            ->groupBy('page_owner_id')
            ->get()
            ->keyBy('page_owner_id');

        // Licenciamentos pagos por landpage_slug
        $paidPayments = Payment::where('status', 'paid')
            ->whereNotNull('landpage_slug')
            ->selectRaw('landpage_slug, count(*) as count, sum(amount) as total_amount')
            ->groupBy('landpage_slug')
            ->get()
            ->keyBy('landpage_slug');

        // Comissões geradas para o compositor por promoter/slug
        $commBySlug = [];
        foreach ($allLandpages as $uId => $lp) {
            $eventIds = DB::table('financial_events')
                ->where('payload', 'LIKE', '%"landpage_slug":"' . $lp->slug . '"%')
                ->pluck('id');
            if ($eventIds->isNotEmpty()) {
                $commQ = DB::table('wallet_transactions')
                    ->whereIn('created_by_event_id', $eventIds)
                    ->where('ledger_account', 'REFERRAL_BONUS_PAYABLE');
                if ($composerWalletId) {
                    $commQ->where('wallet_id', $composerWalletId);
                }
                $commBySlug[$lp->slug] = (float) $commQ->sum('amount');
            } else {
                $commBySlug[$lp->slug] = 0;
            }
        }

        // Serviço de Aptidão Operacional
        $aptidaoService = app(AptidaoOperacionalService::class);

        // Montar a lista completa de promoters credenciados
        $promotersList = [];
        $totalVisitasGeral = 0;
        $totalLicenciamentosGeral = 0;
        $totalComissoesGeral = 0;

        foreach ($allReferrals as $ref) {
            $pUser = $ref->referredUser;
            if (!$pUser) continue;

            $slug = $allLandpages[$pUser->id]->slug ?? null;
            $visitas = (int) ($playsByPromoter[$pUser->id]->count ?? 0);
            $licenciamentos = (int) ($paidPayments[$slug]->count ?? 0);
            $comissao = (float) ($commBySlug[$slug] ?? 0);

            // Aptidão Operacional
            $apt = $aptidaoService->getAptidaoData($pUser, 'promoter');
            $pct = $apt['overall_percentage'] ?? 0;
            $firstIncomplete = collect($apt['fases'])->firstWhere('is_completed', false);
            $faseNome = $firstIncomplete ? $firstIncomplete['name'] : 'Cadastro 100% Completo';
            $faseNum = $firstIncomplete ? ($firstIncomplete['number'] ?? 1) : 7;

            // Status KYC
            $docStatus = $pUser->document_status ?: ($pUser->selfie_status ?: 'NOT_STARTED');
            $kycData = match ($docStatus) {
                'APPROVED' => ['status' => 'APPROVED', 'label' => 'Verificado', 'color' => 'emerald'],
                'PENDING_REVIEW' => ['status' => 'PENDING_REVIEW', 'label' => 'Em Análise', 'color' => 'amber'],
                'PENDING_VERIFICATION', 'PENDING' => ['status' => 'PENDING_VERIFICATION', 'label' => 'Doc Pendente', 'color' => 'orange'],
                'REJECTED' => ['status' => 'REJECTED', 'label' => 'Rejeitado', 'color' => 'red'],
                default => ['status' => 'NOT_STARTED', 'label' => 'Não Iniciado', 'color' => 'slate']
            };

            $photo = $pUser->photo_url ?: ($pUser->profile_photo ? asset('storage/' . ltrim(str_replace('storage/', '', $pUser->profile_photo), '/')) : null);

            $promotersList[] = [
                'id' => $pUser->id,
                'promoter_name' => $pUser->nome_artistico ?: ($pUser->name ?: $pUser->nome_completo),
                'email' => $pUser->email,
                'phone' => $pUser->whatsapp ?: $pUser->phone,
                'photo_url' => $photo,
                'slug' => $slug,
                'data_cadastro' => $ref->created_at->format('Y-m-d H:i:s'),
                'data_cadastro_formatted' => $ref->created_at->format('d/m/Y'),
                'visitas' => $visitas,
                'licenciamentos' => $licenciamentos,
                'receita_gerada' => $comissao,
                'percentual_cadastro' => $pct,
                'fase_atual' => $faseNome,
                'fase_numero' => $faseNum,
                'kyc' => [
                    'status' => $docStatus,
                    'label' => $kycData['label'],
                    'color' => $kycData['color'],
                    'score' => $pUser->kyc_score ?? 0,
                    'classification' => $pUser->kyc_classification ?? 'N/A',
                ],
            ];

            $totalVisitasGeral += $visitas;
            $totalLicenciamentosGeral += $licenciamentos;
            $totalComissoesGeral += $comissao;
        }

        // Ordenar promoters: por comissões decrescente, depois por licenciamentos e visitas
        usort($promotersList, function($a, $b) {
            return ($b['receita_gerada'] <=> $a['receita_gerada']) 
                ?: ($b['licenciamentos'] <=> $a['licenciamentos']) 
                ?: ($b['visitas'] <=> $a['visitas']);
        });

        // Filtrar KPIs se houver promoterFilterId
        if ($promoterFilterId) {
            $filteredPromoter = collect($promotersList)->firstWhere('id', (int)$promoterFilterId);
            $totalVisitasKPI = $filteredPromoter['visitas'] ?? 0;
            $totalLicenciamentosKPI = $filteredPromoter['licenciamentos'] ?? 0;
            $totalComissoesKPI = $filteredPromoter['receita_gerada'] ?? 0;
        } else {
            $totalVisitasKPI = $totalVisitasGeral;
            $totalLicenciamentosKPI = $totalLicenciamentosGeral;
            $totalComissoesKPI = $totalComissoesGeral;
        }

        // Comissões / Eventos para o gráfico ativo
        $activeEventIds = [];
        foreach ($activeSlugs as $s) {
            $evs = DB::table('financial_events')
                ->where('payload', 'LIKE', '%"landpage_slug":"' . $s . '"%')
                ->pluck('id');
            foreach ($evs as $ev) {
                $activeEventIds[] = $ev;
            }
        }

        // 1. SÉRIE DIA (Últimos 30 dias)
        $dailyPlays = TrackPlay::whereIn('page_owner_id', $activePromoterIds)
            ->where('created_at', '>=', Carbon::today()->subDays(29)->startOfDay())
            ->selectRaw('DATE(created_at) as d, count(*) as count')
            ->groupBy('d')
            ->pluck('count', 'd');

        $dailyLicenses = Payment::where('status', 'paid')
            ->whereIn('landpage_slug', $activeSlugs)
            ->where('paid_at', '>=', Carbon::today()->subDays(29)->startOfDay())
            ->selectRaw('DATE(paid_at) as d, count(*) as count')
            ->groupBy('d')
            ->pluck('count', 'd');

        $dailyCommsQ = DB::table('wallet_transactions')
            ->whereIn('created_by_event_id', $activeEventIds)
            ->where('ledger_account', 'REFERRAL_BONUS_PAYABLE')
            ->where('created_at', '>=', Carbon::today()->subDays(29)->startOfDay());
        if ($composerWalletId) {
            $dailyCommsQ->where('wallet_id', $composerWalletId);
        }
        $dailyComms = !empty($activeEventIds) ? $dailyCommsQ
            ->selectRaw('DATE(created_at) as d, sum(amount) as total')
            ->groupBy('d')
            ->pluck('total', 'd') : collect([]);

        $chartDataDia = [];
        $visitasMesAtual = 0;
        $licenciamentosMesAtual = 0;
        $comissoesMesAtual = 0;
        $startOfMonthDate = Carbon::now()->startOfMonth()->format('Y-m-d');

        for ($i = 29; $i >= 0; $i--) {
            $d = Carbon::today()->subDays($i);
            $key = $d->format('Y-m-d');
            $v = (int) ($dailyPlays[$key] ?? 0);
            $l = (int) ($dailyLicenses[$key] ?? 0);
            $c = round((float) ($dailyComms[$key] ?? 0), 2);

            if ($key >= $startOfMonthDate) {
                $visitasMesAtual += $v;
                $licenciamentosMesAtual += $l;
                $comissoesMesAtual += $c;
            }

            $chartDataDia[] = [
                'name' => $d->format('d/m'),
                'date' => $key,
                'visitas' => $v,
                'licenciamentos' => $l,
                'comissoes' => $c,
            ];
        }

        // 2. SÉRIE SEMANA (Últimas 12 semanas)
        $weeklyPlays = TrackPlay::whereIn('page_owner_id', $activePromoterIds)
            ->where('created_at', '>=', Carbon::now()->subWeeks(11)->startOfWeek())
            ->selectRaw('YEARWEEK(created_at, 1) as yw, count(*) as count')
            ->groupBy('yw')
            ->pluck('count', 'yw');

        $weeklyLicenses = Payment::where('status', 'paid')
            ->whereIn('landpage_slug', $activeSlugs)
            ->where('paid_at', '>=', Carbon::now()->subWeeks(11)->startOfWeek())
            ->selectRaw('YEARWEEK(paid_at, 1) as yw, count(*) as count')
            ->groupBy('yw')
            ->pluck('count', 'yw');

        $weeklyCommsQ = DB::table('wallet_transactions')
            ->whereIn('created_by_event_id', $activeEventIds)
            ->where('ledger_account', 'REFERRAL_BONUS_PAYABLE')
            ->where('created_at', '>=', Carbon::now()->subWeeks(11)->startOfWeek());
        if ($composerWalletId) {
            $weeklyCommsQ->where('wallet_id', $composerWalletId);
        }
        $weeklyComms = !empty($activeEventIds) ? $weeklyCommsQ
            ->selectRaw('YEARWEEK(created_at, 1) as yw, sum(amount) as total')
            ->groupBy('yw')
            ->pluck('total', 'yw') : collect([]);

        $chartDataSemana = [];
        for ($i = 11; $i >= 0; $i--) {
            $w = Carbon::now()->subWeeks($i);
            $key = $w->isoWeekYear() . sprintf('%02d', $w->isoWeek());
            $chartDataSemana[] = [
                'name' => 'Sem ' . $w->isoWeek(),
                'week' => $key,
                'visitas' => (int) ($weeklyPlays[$key] ?? 0),
                'licenciamentos' => (int) ($weeklyLicenses[$key] ?? 0),
                'comissoes' => round((float) ($weeklyComms[$key] ?? 0), 2),
            ];
        }

        // 3. SÉRIE MÊS (Últimos 12 meses)
        $monthlyPlays = TrackPlay::whereIn('page_owner_id', $activePromoterIds)
            ->where('created_at', '>=', Carbon::now()->subMonths(11)->startOfMonth())
            ->selectRaw('DATE_FORMAT(created_at, "%Y-%m") as ym, count(*) as count')
            ->groupBy('ym')
            ->pluck('count', 'ym');

        $monthlyLicenses = Payment::where('status', 'paid')
            ->whereIn('landpage_slug', $activeSlugs)
            ->where('paid_at', '>=', Carbon::now()->subMonths(11)->startOfMonth())
            ->selectRaw('DATE_FORMAT(paid_at, "%Y-%m") as ym, count(*) as count')
            ->groupBy('ym')
            ->pluck('count', 'ym');

        $monthlyCommsQ = DB::table('wallet_transactions')
            ->whereIn('created_by_event_id', $activeEventIds)
            ->where('ledger_account', 'REFERRAL_BONUS_PAYABLE')
            ->where('created_at', '>=', Carbon::now()->subMonths(11)->startOfMonth());
        if ($composerWalletId) {
            $monthlyCommsQ->where('wallet_id', $composerWalletId);
        }
        $monthlyComms = !empty($activeEventIds) ? $monthlyCommsQ
            ->selectRaw('DATE_FORMAT(created_at, "%Y-%m") as ym, sum(amount) as total')
            ->groupBy('ym')
            ->pluck('total', 'ym') : collect([]);

        $chartDataMes = [];
        for ($i = 11; $i >= 0; $i--) {
            $m = Carbon::now()->subMonths($i);
            $key = $m->format('Y-m');
            $chartDataMes[] = [
                'name' => $m->translatedFormat('M/y'),
                'month' => $key,
                'visitas' => (int) ($monthlyPlays[$key] ?? 0),
                'licenciamentos' => (int) ($monthlyLicenses[$key] ?? 0),
                'comissoes' => round((float) ($monthlyComms[$key] ?? 0), 2),
            ];
        }

        // Perfil dos Promoters (Homem/Mulher)
        $menCount = User::whereIn('id', $allPromoterIds)->where('genero_tratamento', 'masculino')->count();
        $womenCount = User::whereIn('id', $allPromoterIds)->where('genero_tratamento', 'feminino')->count();
        $totalGender = $menCount + $womenCount;
        $menPct = $totalGender > 0 ? round(($menCount / $totalGender) * 100) : 0;
        $womenPct = $totalGender > 0 ? round(($womenCount / $totalGender) * 100) : 0;

        // Promoter selecionado para banner
        $selectedPromoter = $promoterFilterId ? collect($promotersList)->firstWhere('id', (int)$promoterFilterId) : null;

        return [
            'kpis' => [
                'promoters_total' => $totalPromoters,
                'promoters_new' => $newPromotersThisMonth,
                'total_visitas' => $totalVisitasKPI,
                'visitas_new' => $visitasMesAtual,
                'total_licenciamentos' => $totalLicenciamentosKPI,
                'licenciamentos_new' => $licenciamentosMesAtual,
                'commissions_total' => $totalComissoesKPI,
                'commissions_new' => $comissoesMesAtual,
                'gender_men_pct' => $menPct,
                'gender_women_pct' => $womenPct,
                'gender_men_count' => $menCount,
                'gender_women_count' => $womenCount,
                'ticket_medio' => $totalPromoters > 0 ? round($totalComissoesGeral / $totalPromoters, 2) : 0,
                'conversion_rate' => $totalVisitasKPI > 0 ? round(($totalLicenciamentosKPI / $totalVisitasKPI) * 100, 1) : 0,
            ],
            'chart_data' => match($granularity) {
                'dia' => $chartDataDia,
                'semana' => $chartDataSemana,
                default => $chartDataMes
            },
            'series' => [
                'dia' => $chartDataDia,
                'semana' => $chartDataSemana,
                'mes' => $chartDataMes,
            ],
            'promoters_list' => $promotersList,
            'top_promoters' => array_slice($promotersList, 0, 5),
            'selected_promoter' => $selectedPromoter,
            'active_filters' => [
                'promoter_id' => $promoterFilterId,
                'granularity' => $granularity,
                'composer_id' => $composerId,
            ]
        ];
    }
}
