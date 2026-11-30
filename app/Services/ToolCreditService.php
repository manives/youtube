<?php

namespace App\Services;

use App\Models\SubscriptionFeature;
use App\Models\Transaction;
use App\Models\User;
use App\Models\UserFeatureCredit;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ToolCreditService
{
    /**
     * Mapeamento rápido de aliases / rotas para slugs canônicos de ferramentas
     */
    protected array $slugAliases = [
        'topmidia' => 'topmidia',
        'top-midia' => 'topmidia',
        'topmídia' => 'topmidia',
        'stems' => 'separador-stems',
        'separador-stems' => 'separador-stems',
        'cifra' => 'gerador-cifra',
        'cifras' => 'gerador-cifra',
        'gerador-cifra' => 'gerador-cifra',
        'melodias' => 'criador-melodias',
        'criador-melodias' => 'criador-melodias',
        'clipping' => 'detector-clipping',
        'detector-clipping' => 'detector-clipping',
        'afinador' => 'afinador-realista',
        'afinador-realista' => 'afinador-realista',
        'metronomo' => 'top-metronomo',
        'top-metronomo' => 'top-metronomo',
        'top-rimas' => 'top-rimas',
        'rimas' => 'top-rimas',
        'gravador' => 'gravador-audio',
        'gravador-audio' => 'gravador-audio',
        'analisador' => 'analisador-musical',
        'analisador-musical' => 'analisador-musical',
        'liberafacil' => 'liberafacil',
        'contratos' => 'liberafacil',
        'licenciamentos' => 'liberafacil',
        'sacadeiro' => 'sacadeiro',
        'top-agendas' => 'top-agendas',
        'topagendas' => 'top-agendas',
        'artes-ia' => 'artes-ia',
        'artes' => 'artes-ia',
    ];

    /**
     * Retorna o resumo de créditos de todas as ferramentas ativas da plataforma para o usuário
     */
    public function getAllToolCredits(User $user): array
    {
        $features = SubscriptionFeature::where('active', true)->orderBy('order')->get();

        $userCredits = UserFeatureCredit::where('user_id', $user->id)
            ->get()
            ->keyBy('feature_slug');

        $activeSubscription = $user->activeSubscription()->first();
        $subscriptionFeatures = [];
        if ($activeSubscription && is_array($activeSubscription->plan_snapshot)) {
            $subscriptionFeatures = $activeSubscription->plan_snapshot['features'] ?? [];
        }

        $tools = [];
        foreach ($features as $feature) {
            $userCredit = $userCredits->get($feature->slug);

            if (!$userCredit) {
                $initialCredits = 0;
                if ($activeSubscription && !empty($subscriptionFeatures)) {
                    foreach ($subscriptionFeatures as $f) {
                        $matchId = isset($f['feature_id']) && (int)$f['feature_id'] === (int)$feature->id;
                        $matchSlug = isset($f['slug']) && $f['slug'] === $feature->slug;
                        if ($matchId || $matchSlug) {
                            if (isset($f['credits']) && (int)$f['credits'] > 0) {
                                $initialCredits = (int)$f['credits'];
                                break;
                            }
                        }
                    }
                }

                $userCredit = UserFeatureCredit::create([
                    'user_id' => $user->id,
                    'feature_slug' => $feature->slug,
                    'credits' => $initialCredits,
                ]);

                if ($initialCredits > 0) {
                    Transaction::create([
                        'user_id' => $user->id,
                        'type' => 'credit',
                        'category' => 'tool_credit',
                        'amount' => $initialCredits,
                        'description' => "Franquia inicial de créditos para {$feature->name}",
                        'metadata' => [
                            'feature_slug' => $feature->slug,
                            'tool_name' => $feature->name,
                            'balance_after' => $initialCredits,
                            'reason' => 'initial_grant',
                        ],
                    ]);
                }
            }

            $tools[] = [
                'id' => $feature->id,
                'name' => $feature->name,
                'slug' => $feature->slug,
                'icon' => $feature->icon ?: 'fas fa-screwdriver-wrench',
                'description' => $feature->description,
                'price_per_credit' => (float)$feature->price_per_credit,
                'formatted_price_per_credit' => 'R$ ' . number_format($feature->price_per_credit, 2, ',', '.'),
                'action_cost' => (int)($feature->action_cost ?? 1),
                'default_credits' => (int)$feature->default_credits,
                'credits' => (int)$userCredit->credits,
            ];
        }

        return [
            'tools' => $tools,
            'total_credits' => (int)($user->credits ?? 0),
        ];
    }

    /**
     * Localiza a feature cadastrada na plataforma por slug ou nome aproximado
     */
    public function resolveFeature(string $slugOrName): ?SubscriptionFeature
    {
        $normalized = Str::lower(trim($slugOrName));
        $canonicalSlug = $this->slugAliases[$normalized] ?? Str::slug($normalized);

        $feature = SubscriptionFeature::where('slug', $canonicalSlug)->first();
        if ($feature) {
            return $feature;
        }

        // Tenta buscar por slug direto ou nome similar
        $found = SubscriptionFeature::where('slug', $slugOrName)
            ->orWhere('name', 'like', "%{$slugOrName}%")
            ->first();

        if ($found) {
            return $found;
        }

        // Auto-criação resiliente (ambiente de testes ou nova ferramenta)
        return SubscriptionFeature::firstOrCreate(
            ['slug' => $canonicalSlug ?: Str::slug($slugOrName)],
            [
                'name' => ucwords(str_replace(['-', '_'], ' ', $slugOrName)),
                'description' => "Recursos e processamentos para {$slugOrName}",
                'price_per_credit' => 5.00,
                'action_cost' => 2,
                'default_credits' => 0,
                'active' => true,
                'order' => 99,
            ]
        );
    }

    /**
     * Obtém ou inicializa o saldo de créditos do usuário para a ferramenta específica
     */
    public function getOrCreateCredit(User $user, string $slugOrName): array
    {
        $feature = $this->resolveFeature($slugOrName);
        if (!$feature) {
            // Cria um fallback genérico caso a feature ainda não esteja no seeder
            $feature = SubscriptionFeature::firstOrCreate(
                ['slug' => Str::slug($slugOrName)],
                [
                    'name' => ucwords(str_replace('-', ' ', $slugOrName)),
                    'price_per_credit' => 1.00,
                    'action_cost' => 1,
                    'default_credits' => 10,
                    'active' => true,
                ]
            );
        }

        $userCredit = UserFeatureCredit::where('user_id', $user->id)
            ->where('feature_slug', $feature->slug)
            ->first();

        if (!$userCredit) {
            // Inicializa saldo a partir da assinatura ativa do usuário (zero para usuários sem plano)
            $initialCredits = 0;

            $activeSubscription = $user->activeSubscription()->first();
            if ($activeSubscription && is_array($activeSubscription->plan_snapshot)) {
                $features = $activeSubscription->plan_snapshot['features'] ?? [];
                foreach ($features as $f) {
                    $matchId = isset($f['feature_id']) && (int)$f['feature_id'] === (int)$feature->id;
                    $matchSlug = isset($f['slug']) && $f['slug'] === $feature->slug;
                    if ($matchId || $matchSlug) {
                        if (isset($f['credits']) && (int)$f['credits'] > 0) {
                            $initialCredits = (int)$f['credits'];
                            break;
                        }
                    }
                }
            }

            $userCredit = UserFeatureCredit::create([
                'user_id' => $user->id,
                'feature_slug' => $feature->slug,
                'credits' => $initialCredits,
            ]);

            // Registra lançamento no extrato apenas se houver créditos efetivamente concedidos por assinatura
            if ($initialCredits > 0) {
                Transaction::create([
                    'user_id' => $user->id,
                    'type' => 'credit',
                    'category' => 'tool_credit',
                    'amount' => $initialCredits,
                    'description' => "Franquia inicial de créditos para {$feature->name}",
                    'metadata' => [
                        'feature_slug' => $feature->slug,
                        'tool_name' => $feature->name,
                        'balance_after' => $initialCredits,
                        'reason' => 'initial_grant',
                    ],
                ]);
            }
        }

        return [
            'feature' => [
                'id' => $feature->id,
                'name' => $feature->name,
                'slug' => $feature->slug,
                'icon' => $feature->icon ?: 'fas fa-screwdriver-wrench',
                'description' => $feature->description,
                'price_per_credit' => (float)$feature->price_per_credit,
                'formatted_price_per_credit' => 'R$ ' . number_format($feature->price_per_credit, 2, ',', '.'),
                'action_cost' => (int)($feature->action_cost ?? 1),
                'default_credits' => (int)$feature->default_credits,
            ],
            'credits' => (int)$userCredit->credits,
            'user_total_credits' => (int)$user->credits,
        ];
    }

    /**
     * Retorna o extrato completo de todas as interações e recargas da ferramenta,
     * finalizando com o saldo remanescente.
     */
    public function getStatement(User $user, string $slugOrName): array
    {
        $info = $this->getOrCreateCredit($user, $slugOrName);
        $feature = $info['feature'];
        $slug = $feature['slug'];

        $transactions = Transaction::where('user_id', $user->id)
            ->where(function ($q) use ($slug) {
                $q->where('metadata->feature_slug', $slug)
                  ->orWhere('category', 'tool_' . $slug)
                  ->orWhere('category', $slug);
            })
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        $totalCredited = 0;
        $totalDebited = 0;

        $items = $transactions->map(function ($tx) use (&$totalCredited, &$totalDebited) {
            $isCredit = $tx->type === 'credit';
            $amount = (int)$tx->amount;

            if ($isCredit) {
                $totalCredited += $amount;
            } else {
                $totalDebited += $amount;
            }

            return [
                'id' => $tx->id,
                'date' => $tx->created_at ? $tx->created_at->format('d/m/Y H:i') : '—',
                'type' => $tx->type,
                'type_label' => $isCredit ? 'Entrada' : 'Saída',
                'category' => $tx->category,
                'description' => $tx->description,
                'amount' => $amount,
                'formatted_amount' => ($isCredit ? '+' : '-') . $amount . ' cr',
                'balance_after' => $tx->metadata['balance_after'] ?? null,
                'metadata' => $tx->metadata,
            ];
        });

        $remainingBalance = (int)$info['credits'];
        $estimatedValue = round($remainingBalance * (float)$feature['price_per_credit'], 2);

        return [
            'success' => true,
            'feature' => $feature,
            'current_balance' => $remainingBalance,
            'remaining_balance' => $remainingBalance,
            'estimated_value' => $estimatedValue,
            'formatted_estimated_value' => 'R$ ' . number_format($estimatedValue, 2, ',', '.'),
            'total_credited' => $totalCredited,
            'total_debited' => $totalDebited,
            'transactions' => $items,
        ];
    }

    /**
     * Executa a recarga de créditos específicos para a ferramenta,
     * adicionando a nova entrada no extrato e atualizando o saldo total específico.
     */
    public function recharge(User $user, string $slugOrName, int $credits, string $paymentMethod = 'pix', array $paymentData = []): array
    {
        if ($credits <= 0) {
            throw new \InvalidArgumentException('A quantidade de créditos deve ser maior que zero.');
        }

        $feature = $this->resolveFeature($slugOrName);
        if (!$feature) {
            throw new \InvalidArgumentException("Ferramenta {$slugOrName} não encontrada.");
        }

        $pricePerCredit = (float)$feature->price_per_credit;
        $totalAmount = round($credits * $pricePerCredit, 2);

        // Recarga de créditos é realizada exclusivamente via PIX para liquidez imediata
        $paymentMethod = ($paymentMethod === 'simulation') ? 'simulation' : 'pix';

        return DB::transaction(function () use ($user, $feature, $credits, $totalAmount, $pricePerCredit, $paymentMethod, $paymentData) {
            $userCredit = UserFeatureCredit::firstOrCreate(
                ['user_id' => $user->id, 'feature_slug' => $feature->slug],
                ['credits' => 0]
            );

            // Incrementa os créditos específicos da ferramenta
            $userCredit->increment('credits', $credits);
            $newBalance = (int)$userCredit->fresh()->credits;

            // Incrementa também no total geral de créditos do usuário
            $user->increment('credits', $credits);

            // Registra a nova entrada específica no extrato da ferramenta
            $transaction = Transaction::create([
                'user_id' => $user->id,
                'type' => 'credit',
                'category' => 'tool_recharge',
                'amount' => $credits,
                'description' => "Recarga de {$credits} créditos para {$feature->name}",
                'metadata' => [
                    'feature_slug' => $feature->slug,
                    'tool_name' => $feature->name,
                    'credits_added' => $credits,
                    'price_per_credit' => $pricePerCredit,
                    'amount_paid' => $totalAmount,
                    'payment_method' => $paymentMethod,
                    'balance_after' => $newBalance,
                    'payment_data' => $paymentData,
                    'recharged_at' => now()->toIso8601String(),
                ],
            ]);

            Log::info("[ToolCreditService] Recarga de {$credits} créditos na ferramenta {$feature->slug} para usuário #{$user->id}. Novo saldo: {$newBalance}");

            $statement = $this->getStatement($user, $feature->slug);

            return [
                'success' => true,
                'message' => "Recarga de {$credits} créditos confirmada com sucesso!",
                'new_balance' => $newBalance,
                'credits_added' => $credits,
                'amount_paid' => $totalAmount,
                'transaction' => $transaction,
                'statement' => $statement,
            ];
        });
    }

    /**
     * Adiciona créditos diretamente para o usuário (conveniência para recargas administrativas, bônus ou testes)
     */
    public function addCredits(User $user, string $slugOrName, int $credits, string $description = ''): array
    {
        return $this->recharge($user, $slugOrName, $credits, 'simulation', ['description' => $description]);
    }

    /**
     * Debita créditos específicos da ferramenta devido a uma interação
     * (ex: geração de imagem, renderização de vídeo, isolamento de stems, etc.)
     * Se $credits for null, assume o custo padrão por ação da ferramenta ($feature->action_cost, padrão 1).
     */
    public function deduct(User $user, string $slugOrName, ?int $credits = null, string $description = '', array $metadata = []): array
    {
        $feature = $this->resolveFeature($slugOrName);
        if (!$feature) {
            return ['success' => false, 'error' => "Ferramenta {$slugOrName} não encontrada."];
        }

        if ($credits === null) {
            $credits = (int) ($feature->action_cost ?? 1);
        }

        if ($credits <= 0) {
            return ['success' => true, 'deducted' => 0];
        }

        $userCredit = UserFeatureCredit::firstOrCreate(
            ['user_id' => $user->id, 'feature_slug' => $feature->slug],
            ['credits' => 0]
        );

        $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

        // Se não for admin e não tiver saldo suficiente
        if (!$isAdmin && $userCredit->credits < $credits) {
            return [
                'success' => false,
                'error' => "Saldo insuficiente de créditos para {$feature->name}. Você possui {$userCredit->credits} créditos disponíveis, necessários: {$credits}.",
                'current_balance' => $userCredit->credits,
                'required' => $credits,
            ];
        }

        return DB::transaction(function () use ($user, $userCredit, $feature, $credits, $description, $metadata) {
            // Decrementa sem deixar saldo negativo caso não seja admin
            $userCredit->decrement('credits', $credits);
            $newBalance = (int)$userCredit->fresh()->credits;

            // Mantém saldo global sincronizado
            if ($user->credits > 0) {
                $user->decrement('credits', min((int)$user->credits, $credits));
            }

            $transaction = Transaction::create([
                'user_id' => $user->id,
                'type' => 'debit',
                'category' => 'tool_interaction',
                'amount' => $credits,
                'description' => $description,
                'metadata' => array_merge($metadata, [
                    'feature_slug' => $feature->slug,
                    'tool_name' => $feature->name,
                    'balance_after' => $newBalance,
                    'interacted_at' => now()->toIso8601String(),
                ]),
            ]);

            return [
                'success' => true,
                'new_balance' => $newBalance,
                'deducted' => $credits,
                'transaction' => $transaction,
            ];
        });
    }
}
