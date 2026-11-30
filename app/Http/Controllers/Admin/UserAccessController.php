<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserAccessLog;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class UserAccessController extends Controller
{
    /**
     * Valida permissão estrita de Administrador
     */
    private function checkAdminPermission(): void
    {
        $user = auth()->user();
        if (!$user || (!$user->hasRole('super-admin') && !$user->hasRole('admin'))) {
            abort(403, 'Acesso exclusivo para administradores e super administradores.');
        }
    }

    /**
     * Dashboard e Relatório de Acessos dos Usuários
     */
    public function index(Request $request)
    {
        $this->checkAdminPermission();

        $period = $request->get('period', '7d');
        $dateStart = $request->get('date_start');
        $dateEnd = $request->get('date_end');
        $selectedUserId = $request->get('user_id');
        $search = trim((string) $request->get('search', ''));
        $deviceType = $request->get('device_type', 'all');
        $selectedPath = $request->get('path', 'all');

        // Determinar intervalo de datas
        [$startDate, $endDate] = $this->resolveDateRange($period, $dateStart, $dateEnd);

        // Query base para agregação de métricas no período
        $metricsQuery = UserAccessLog::query()
            ->when($startDate, fn($q) => $q->where('created_at', '>=', $startDate))
            ->when($endDate, fn($q) => $q->where('created_at', '<=', $endDate))
            ->when($deviceType && $deviceType !== 'all', fn($q) => $q->where('device_type', $deviceType))
            ->when($selectedPath && $selectedPath !== 'all', fn($q) => $q->where('path', $selectedPath))
            ->when($selectedUserId, fn($q) => $q->where('user_id', $selectedUserId));

        // 1. Métricas Globais (Cards)
        $totalAccesses = (clone $metricsQuery)->count();
        $uniqueUsers = (clone $metricsQuery)->distinct('user_id')->count('user_id');
        $avgPerUser = $uniqueUsers > 0 ? round($totalAccesses / $uniqueUsers, 1) : 0;

        // 2. Estatísticas de Dispositivos
        $deviceRaw = (clone $metricsQuery)
            ->select('device_type', DB::raw('count(*) as count'))
            ->groupBy('device_type')
            ->pluck('count', 'device_type')
            ->toArray();

        $deviceStats = [
            'desktop' => $deviceRaw['desktop'] ?? 0,
            'mobile'  => $deviceRaw['mobile'] ?? 0,
            'tablet'  => $deviceRaw['tablet'] ?? 0,
        ];

        // 3. Páginas Mais Acessadas (Top 7)
        $topPages = (clone $metricsQuery)
            ->select('path', 'page_title', DB::raw('count(*) as total'))
            ->groupBy('path', 'page_title')
            ->orderByDesc('total')
            ->limit(7)
            ->get()
            ->map(function ($item) use ($totalAccesses) {
                return [
                    'path'       => $item->path,
                    'title'      => $item->page_title ?: UserAccessLog::resolveFriendlyTitle($item->path),
                    'total'      => $item->total,
                    'percentage' => $totalAccesses > 0 ? round(($item->total / $totalAccesses) * 100, 1) : 0,
                ];
            });

        // 4. Usuários Mais Ativos no Período (Top 5)
        $topUsersRaw = (clone $metricsQuery)
            ->select('user_id', DB::raw('count(*) as total'), DB::raw('max(created_at) as last_access'))
            ->whereNotNull('user_id')
            ->groupBy('user_id')
            ->orderByDesc('total')
            ->limit(5)
            ->get();

        $topUsersIds = $topUsersRaw->pluck('user_id')->toArray();
        $loadedUsers = User::whereIn('id', $topUsersIds)->get()->keyBy('id');

        $topUsers = $topUsersRaw->map(function ($item) use ($loadedUsers) {
            $u = $loadedUsers->get($item->user_id);
            return [
                'user_id'       => $item->user_id,
                'name'          => $u ? ($u->nome_artistico ?: $u->name) : 'Usuário Removido',
                'email'         => $u?->email ?? '-',
                'composer_code' => $u?->composer_code ?? "CMP-{$item->user_id}",
                'photo_url'     => $u?->photo_url,
                'total'         => $item->total,
                'last_access'   => $item->last_access ? Carbon::parse($item->last_access)->format('d/m/Y H:i') : '-',
            ];
        });

        // 5. Linha do Tempo Diária para Gráfico (Timeline)
        $timeline = $this->buildTimelineData($startDate, $endDate, $metricsQuery);

        // 6. Listagem Paginada dos Registros de Acesso com Filtro de Busca
        $logsQuery = UserAccessLog::with(['user'])
            ->when($startDate, fn($q) => $q->where('created_at', '>=', $startDate))
            ->when($endDate, fn($q) => $q->where('created_at', '<=', $endDate))
            ->when($deviceType && $deviceType !== 'all', fn($q) => $q->where('device_type', $deviceType))
            ->when($selectedPath && $selectedPath !== 'all', fn($q) => $q->where('path', $selectedPath))
            ->when($selectedUserId, fn($q) => $q->where('user_id', $selectedUserId));

        if (!empty($search)) {
            $logsQuery->where(function ($q) use ($search) {
                $q->where('page_title', 'like', "%{$search}%")
                  ->orWhere('path', 'like', "%{$search}%")
                  ->orWhere('ip_address', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($qu) use ($search) {
                      $qu->where('name', 'like', "%{$search}%")
                         ->orWhere('nome_artistico', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%")
                         ->orWhere('composer_code', 'like', "%{$search}%")
                         ->orWhere('cpf', 'like', "%{$search}%");
                  });
            });
        }

        $logs = $logsQuery->orderByDesc('created_at')->paginate(30)->withQueryString();

        // Enriquecer coleção para renderização ágil
        $logs->getCollection()->transform(function ($log) {
            $u = $log->user;
            return [
                'id'              => $log->id,
                'user_id'         => $log->user_id,
                'user_name'       => $u ? ($u->nome_artistico ?: $u->name) : 'Usuário Anônimo/Removido',
                'user_email'      => $u?->email ?? '-',
                'composer_code'   => $u?->composer_code ?? ($u ? "CMP-{$u->id}" : '-'),
                'photo_url'       => $u?->photo_url,
                'user_role'       => $u ? ($u->activeRoles()->first()?->name ?? 'Membro') : '-',
                'path'            => $log->path,
                'page_title'      => $log->page_title ?: UserAccessLog::resolveFriendlyTitle($log->path),
                'method'          => $log->method,
                'ip_address'      => $log->ip_address ?: '-',
                'device_type'     => $log->device_type ?: 'desktop',
                'browser'         => $log->browser ?: 'Desconhecido',
                'platform'        => $log->platform ?: 'Desconhecido',
                'response_status' => $log->response_status,
                'duration_ms'     => $log->duration_ms,
                'created_at_fmt'  => $log->created_at ? $log->created_at->format('d/m/Y H:i:s') : '-',
                'created_at_diff' => $log->created_at ? $log->created_at->diffForHumans() : '-',
            ];
        });

        // 7. Lista rápida de usuários para autocomplete do filtro
        $usersList = User::select('id', 'name', 'nome_artistico', 'email', 'composer_code')
            ->orderBy('name')
            ->limit(100)
            ->get()
            ->map(fn($u) => [
                'id'    => $u->id,
                'label' => ($u->nome_artistico ?: $u->name) . " ({$u->email})",
            ]);

        // 8. Lista de caminhos para filtro
        $pathsList = UserAccessLog::select('path', 'page_title')
            ->distinct()
            ->limit(40)
            ->get()
            ->map(fn($p) => [
                'value' => $p->path,
                'label' => $p->page_title ?: UserAccessLog::resolveFriendlyTitle($p->path),
            ]);

        return Inertia::render('Admin/Acessos/Index', [
            'metrics' => [
                'total_accesses' => $totalAccesses,
                'unique_users'   => $uniqueUsers,
                'avg_per_user'   => $avgPerUser,
                'device_stats'   => $deviceStats,
                'top_pages'      => $topPages,
                'top_users'      => $topUsers,
                'timeline'       => $timeline,
            ],
            'logs'      => $logs,
            'filters'   => [
                'period'      => $period,
                'date_start'  => $dateStart,
                'date_end'    => $dateEnd,
                'user_id'     => $selectedUserId,
                'search'      => $search,
                'device_type' => $deviceType,
                'path'        => $selectedPath,
            ],
            'usersList' => $usersList,
            'pathsList' => $pathsList,
        ]);
    }

    /**
     * Histórico detalhado de acessos de um usuário específico via AJAX/Inertia
     */
    public function userHistory(Request $request, User $user)
    {
        $this->checkAdminPermission();

        $logs = UserAccessLog::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->paginate(50);

        return response()->json([
            'success' => true,
            'user' => [
                'id'            => $user->id,
                'name'          => $user->nome_artistico ?: $user->name,
                'email'         => $user->email,
                'composer_code' => $user->composer_code,
                'photo_url'     => $user->photo_url,
                'created_at'    => $user->created_at->format('d/m/Y'),
            ],
            'logs' => $logs,
        ]);
    }

    /**
     * Exportação de Acessos em CSV
     */
    public function export(Request $request): StreamedResponse
    {
        $this->checkAdminPermission();

        $period = $request->get('period', '7d');
        $dateStart = $request->get('date_start');
        $dateEnd = $request->get('date_end');
        $selectedUserId = $request->get('user_id');
        $search = trim((string) $request->get('search', ''));
        $deviceType = $request->get('device_type', 'all');
        $selectedPath = $request->get('path', 'all');

        [$startDate, $endDate] = $this->resolveDateRange($period, $dateStart, $dateEnd);

        $query = UserAccessLog::with('user')
            ->when($startDate, fn($q) => $q->where('created_at', '>=', $startDate))
            ->when($endDate, fn($q) => $q->where('created_at', '<=', $endDate))
            ->when($deviceType && $deviceType !== 'all', fn($q) => $q->where('device_type', $deviceType))
            ->when($selectedPath && $selectedPath !== 'all', fn($q) => $q->where('path', $selectedPath))
            ->when($selectedUserId, fn($q) => $q->where('user_id', $selectedUserId));

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('page_title', 'like', "%{$search}%")
                  ->orWhere('path', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($qu) use ($search) {
                      $qu->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        $filename = 'relatorio_acessos_' . date('Y-m-d_His') . '.csv';

        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');
            fputs($handle, "\xEF\xBB\xBF"); // BOM para UTF-8 no Excel

            fputcsv($handle, [
                'ID',
                'Data/Hora',
                'Usuário',
                'E-mail',
                'Código',
                'Tela / Página',
                'Caminho URL',
                'Método',
                'Dispositivo',
                'Navegador',
                'Sistema Operacional',
                'IP',
                'Status HTTP',
                'Duração (ms)',
            ], ';');

            $query->orderByDesc('created_at')->chunk(500, function ($records) use ($handle) {
                foreach ($records as $log) {
                    $u = $log->user;
                    fputcsv($handle, [
                        $log->id,
                        $log->created_at ? $log->created_at->format('d/m/Y H:i:s') : '',
                        $u ? ($u->nome_artistico ?: $u->name) : 'Anônimo/Removido',
                        $u?->email ?? '',
                        $u?->composer_code ?? '',
                        $log->page_title ?: UserAccessLog::resolveFriendlyTitle($log->path),
                        $log->path,
                        $log->method,
                        $log->device_type,
                        $log->browser,
                        $log->platform,
                        $log->ip_address,
                        $log->response_status,
                        $log->duration_ms ?? 0,
                    ], ';');
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Resolve datas de início e fim baseadas no seletor de período
     */
    private function resolveDateRange(string $period, ?string $start, ?string $end): array
    {
        return match ($period) {
            'today' => [
                Carbon::today()->startOfDay(),
                Carbon::today()->endOfDay(),
            ],
            'yesterday' => [
                Carbon::yesterday()->startOfDay(),
                Carbon::yesterday()->endOfDay(),
            ],
            '7d' => [
                Carbon::now()->subDays(6)->startOfDay(),
                Carbon::now()->endOfDay(),
            ],
            '30d' => [
                Carbon::now()->subDays(29)->startOfDay(),
                Carbon::now()->endOfDay(),
            ],
            'this_month' => [
                Carbon::now()->startOfMonth(),
                Carbon::now()->endOfMonth(),
            ],
            'custom' => [
                $start ? Carbon::parse($start)->startOfDay() : null,
                $end ? Carbon::parse($end)->endOfDay() : null,
            ],
            'all' => [null, null],
            default => [
                Carbon::now()->subDays(6)->startOfDay(),
                Carbon::now()->endOfDay(),
            ],
        };
    }

    /**
     * Monta a série histórica por dia para alimentar o gráfico
     */
    private function buildTimelineData(?Carbon $start, ?Carbon $end, $baseQuery): array
    {
        $startDate = $start ?: Carbon::now()->subDays(6)->startOfDay();
        $endDate = $end ?: Carbon::now()->endOfDay();

        // Se o intervalo for muito grande (mais de 60 dias), agrupar por dia normalmente
        $diffDays = $startDate->diffInDays($endDate);
        if ($diffDays > 60) {
            $startDate = (clone $endDate)->subDays(60);
        }

        $dailyData = (clone $baseQuery)
            ->select(
                DB::raw('DATE(created_at) as access_date'),
                DB::raw('count(*) as total'),
                DB::raw('count(distinct user_id) as unique_users')
            )
            ->whereBetween('created_at', [$startDate, $endDate])
            ->groupBy(DB::raw('DATE(created_at)'))
            ->pluck('total', 'access_date')
            ->toArray();

        $dailyUsers = (clone $baseQuery)
            ->select(
                DB::raw('DATE(created_at) as access_date'),
                DB::raw('count(distinct user_id) as unique_users')
            )
            ->whereBetween('created_at', [$startDate, $endDate])
            ->groupBy(DB::raw('DATE(created_at)'))
            ->pluck('unique_users', 'access_date')
            ->toArray();

        $timeline = [];
        $cursor = clone $startDate;

        while ($cursor->lte($endDate)) {
            $dateKey = $cursor->format('Y-m-d');
            $label = $cursor->format('d/m');
            $timeline[] = [
                'date'         => $label,
                'full_date'    => $cursor->format('d/m/Y'),
                'total'        => $dailyData[$dateKey] ?? 0,
                'unique_users' => $dailyUsers[$dateKey] ?? 0,
            ];
            $cursor->addDay();
        }

        return $timeline;
    }
}
