<?php

namespace App\Services;

use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AIAnalyticsService
{
    /**
     * Cotação estimada USD -> BRL (para conversões de referência visual)
     */
    private const USD_BRL_RATE = 5.65;

    /**
     * Obtém todas as métricas consolidadas dos provedores de IA e do banco local
     */
    public function getAnalyticsSummary(): array
    {
        $openRouter = $this->getOpenRouterMetrics();
        $internalUsage = $this->getInternalUsageMetrics();
        $providersStatus = $this->getProvidersStatus($openRouter);

        return [
            'providers' => $providersStatus,
            'openrouter' => $openRouter,
            'internal_usage' => $internalUsage,
            'usd_to_brl_rate' => self::USD_BRL_RATE,
            'last_sync' => now()->format('d/m/Y H:i:s'),
        ];
    }

    /**
     * Consulta saldo e consumo em tempo real na API do OpenRouter
     */
    public function getOpenRouterMetrics(): array
    {
        $apiKey = config('services.openrouter.api_key');

        if (empty($apiKey)) {
            return [
                'connected' => false,
                'error' => 'Chave OPENROUTER_API_KEY não configurada.',
                'total_credits' => 0.00,
                'total_usage' => 0.00,
                'remaining_balance' => 0.00,
                'usage_daily' => 0.00,
                'usage_weekly' => 0.00,
                'usage_monthly' => 0.00,
                'is_low_balance' => true,
                'key_label' => 'Não configurada',
            ];
        }

        try {
            // 1. Consulta de Créditos Totais e Consumo
            $creditsResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $apiKey,
            ])->timeout(10)->get('https://openrouter.ai/api/v1/credits');

            // 2. Consulta de Consumo por Período (Daily, Weekly, Monthly) e Chave
            $keyResponse = Http::withHeaders([
                'Authorization' => 'Bearer ' . $apiKey,
            ])->timeout(10)->get('https://openrouter.ai/api/v1/auth/key');

            $creditsData = $creditsResponse->successful() ? ($creditsResponse->json('data') ?? []) : [];
            $keyData = $keyResponse->successful() ? ($keyResponse->json('data') ?? []) : [];

            $totalCredits = (float) ($creditsData['total_credits'] ?? 0);
            $totalUsage = (float) ($creditsData['total_usage'] ?? ($keyData['usage'] ?? 0));
            $remainingBalance = max(0.00, $totalCredits - $totalUsage);

            $usageDaily = (float) ($keyData['usage_daily'] ?? 0);
            $usageWeekly = (float) ($keyData['usage_weekly'] ?? 0);
            $usageMonthly = (float) ($keyData['usage_monthly'] ?? 0);

            // Alerta de saldo baixo se o saldo for menor que US$ 2.00
            $isLowBalance = $remainingBalance < 2.00;

            return [
                'connected' => true,
                'total_credits' => round($totalCredits, 2),
                'total_usage' => round($totalUsage, 4),
                'remaining_balance' => round($remainingBalance, 2),
                'remaining_balance_raw' => $remainingBalance,
                'remaining_balance_brl' => round($remainingBalance * self::USD_BRL_RATE, 2),
                'usage_daily' => round($usageDaily, 4),
                'usage_daily_brl' => round($usageDaily * self::USD_BRL_RATE, 2),
                'usage_weekly' => round($usageWeekly, 4),
                'usage_weekly_brl' => round($usageWeekly * self::USD_BRL_RATE, 2),
                'usage_monthly' => round($usageMonthly, 4),
                'usage_monthly_brl' => round($usageMonthly * self::USD_BRL_RATE, 2),
                'usage_percentage' => $totalCredits > 0 ? min(100, round(($totalUsage / $totalCredits) * 100, 1)) : 0,
                'is_low_balance' => $isLowBalance,
                'key_label' => $keyData['label'] ?? 'Chave Principal',
                'is_free_tier' => (bool) ($keyData['is_free_tier'] ?? false),
                'rate_limit' => $keyData['rate_limit'] ?? null,
            ];
        } catch (\Exception $e) {
            Log::warning('[AIAnalyticsService] Erro ao consultar OpenRouter: ' . $e->getMessage());
            return [
                'connected' => false,
                'error' => $e->getMessage(),
                'total_credits' => 0.00,
                'total_usage' => 0.00,
                'remaining_balance' => 0.00,
                'usage_daily' => 0.00,
                'usage_weekly' => 0.00,
                'usage_monthly' => 0.00,
                'is_low_balance' => true,
                'key_label' => 'Erro de Conexão',
            ];
        }
    }

    /**
     * Compila métricas do banco de dados interno da aplicação
     */
    public function getInternalUsageMetrics(): array
    {
        $now = Carbon::now();
        $thirtyDaysAgo = $now->copy()->subDays(30);

        // 1. Gerações recentes de IA a partir de transações de débito de IA
        $recentTransactions = Transaction::with('user:id,name,email,nome_artistico')
            ->where('type', 'debit')
            ->where(function ($q) {
                $q->whereIn('category', ['ai_cover', 'ai_campaign', 'ai_profile', 'ai_sacada', 'ai_transcription'])
                  ->orWhere('description', 'like', '%IA%')
                  ->orWhere('description', 'like', '%Capa%')
                  ->orWhere('description', 'like', '%Arte%');
            })
            ->orderBy('created_at', 'desc')
            ->limit(15)
            ->get()
            ->map(function ($t) {
                return [
                    'id' => $t->id,
                    'user_name' => $t->user?->nome_artistico ?: ($t->user?->name ?: 'Usuário'),
                    'user_email' => $t->user?->email,
                    'category' => $t->category,
                    'category_label' => match($t->category) {
                        'ai_cover' => 'Capa de Música',
                        'ai_campaign' => 'Arte de Divulgação',
                        'ai_profile' => 'Foto de Perfil',
                        'ai_sacada' => 'Sacadas & Letras',
                        'ai_transcription' => 'Transcrição Áudio',
                        default => $t->description ?: 'Serviço IA',
                    },
                    'amount' => (int) $t->amount,
                    'description' => $t->description,
                    'date' => $t->created_at->format('d/m/Y H:i'),
                    'time_ago' => $t->created_at->diffForHumans(),
                ];
            });

        // 2. Agrupamento por Categoria no histórico completo
        $categoryBreakdown = Transaction::where('type', 'debit')
            ->where(function ($q) {
                $q->whereIn('category', ['ai_cover', 'ai_campaign', 'ai_profile', 'ai_sacada', 'ai_transcription'])
                  ->orWhere('description', 'like', '%IA%');
            })
            ->select('category', DB::raw('count(*) as count'), DB::raw('sum(amount) as total_credits'))
            ->groupBy('category')
            ->get()
            ->map(function ($item) {
                $name = match($item->category) {
                    'ai_cover' => 'Capas com IA',
                    'ai_campaign' => 'Artes de Divulgação',
                    'ai_profile' => 'Fotos de Perfil',
                    'ai_sacada' => 'Sacadas / Letras',
                    'ai_transcription' => 'Transcrições',
                    default => 'Outros Recursos IA',
                };
                return [
                    'category' => $item->category,
                    'name' => $name,
                    'count' => (int) $item->count,
                    'total_credits' => (int) $item->total_credits,
                ];
            });

        // Se a tabela estiver vazia, gera categorias de referência para o gráfico
        if ($categoryBreakdown->isEmpty()) {
            $categoryBreakdown = collect([
                ['category' => 'ai_cover', 'name' => 'Capas com IA', 'count' => 0, 'total_credits' => 0],
                ['category' => 'ai_campaign', 'name' => 'Artes de Divulgação', 'count' => 0, 'total_credits' => 0],
                ['category' => 'ai_profile', 'name' => 'Fotos de Perfil', 'count' => 0, 'total_credits' => 0],
            ]);
        }

        // 3. Série temporal dos últimos 14 dias para gráfico de consumo interno
        $dailyTrends = [];
        for ($i = 13; $i >= 0; $i--) {
            $date = $now->copy()->subDays($i)->format('Y-m-d');
            $displayDate = $now->copy()->subDays($i)->format('d/m');

            $count = Transaction::where('type', 'debit')
                ->where(function ($q) {
                    $q->whereIn('category', ['ai_cover', 'ai_campaign', 'ai_profile', 'ai_sacada', 'ai_transcription'])
                      ->orWhere('description', 'like', '%IA%');
                })
                ->whereDate('created_at', $date)
                ->count();

            $credits = Transaction::where('type', 'debit')
                ->where(function ($q) {
                    $q->whereIn('category', ['ai_cover', 'ai_campaign', 'ai_profile', 'ai_sacada', 'ai_transcription'])
                      ->orWhere('description', 'like', '%IA%');
                })
                ->whereDate('created_at', $date)
                ->sum('amount');

            $dailyTrends[] = [
                'date' => $displayDate,
                'full_date' => $date,
                'generations' => (int) $count,
                'credits_consumed' => (int) $credits,
            ];
        }

        return [
            'recent_generations' => $recentTransactions,
            'category_breakdown' => $categoryBreakdown,
            'daily_trends' => $dailyTrends,
            'total_ai_transactions_count' => Transaction::where('type', 'debit')->whereIn('category', ['ai_cover', 'ai_campaign', 'ai_profile'])->count(),
        ];
    }

    /**
     * Retorna o status de conexão de todos os provedores integrados
     */
    private function getProvidersStatus(array $openRouter): array
    {
        $hasOpenRouter = !empty(config('services.openrouter.api_key'));
        $hasAssemblyAI = !empty(config('services.assemblyai.key'));
        $hasGemini = !empty(config('services.gemini.api_key') ?? env('GEMINI_API_KEY'));

        return [
            [
                'name' => 'OpenRouter AI',
                'description' => 'Motor principal de IA (Imagens, Capas, Campanhas e LLMs)',
                'icon' => 'fas fa-cubes',
                'models' => 'bytedance-seed/seedream-4.5, recraft-v4.1, grok, flux-1, gemini-2.5',
                'status' => $openRouter['connected'] ? 'operational' : ($hasOpenRouter ? 'degraded' : 'disconnected'),
                'status_label' => $openRouter['connected'] ? 'Operacional' : ($hasOpenRouter ? 'Atenção' : 'Não Configurado'),
                'balance_info' => $openRouter['connected'] ? ('US$ ' . number_format($openRouter['remaining_balance'], 2) . ' (~ R$ ' . number_format($openRouter['remaining_balance_brl'], 2) . ')') : 'N/A',
                'badge_color' => $openRouter['connected'] ? ($openRouter['is_low_balance'] ? 'amber' : 'emerald') : 'rose',
            ],
            [
                'name' => 'AssemblyAI',
                'description' => 'Motor de Transcrição e Sincronização Vocal de Áudio',
                'icon' => 'fas fa-microphone-lines',
                'models' => 'Universal-2 Speech-to-Text with Word Timestamps',
                'status' => $hasAssemblyAI ? 'operational' : 'disconnected',
                'status_label' => $hasAssemblyAI ? 'Operacional' : 'Não Configurado',
                'balance_info' => $hasAssemblyAI ? 'Chave Ativa' : 'N/A',
                'badge_color' => $hasAssemblyAI ? 'emerald' : 'rose',
            ],
            [
                'name' => 'Google Gemini Studio',
                'description' => 'Motor de Análise de Letras e Processamento de Texto',
                'icon' => 'fas fa-brain',
                'models' => 'gemini-2.5-flash, gemini-1.5-pro',
                'status' => $hasGemini ? 'operational' : 'disconnected',
                'status_label' => $hasGemini ? 'Operacional' : 'Não Configurado',
                'balance_info' => $hasGemini ? 'Pay-as-you-go / Ativo' : 'N/A',
                'badge_color' => $hasGemini ? 'emerald' : 'rose',
            ],
        ];
    }
}
