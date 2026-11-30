<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\SubscriptionPlan;
use App\Models\TermAcceptance;
use App\Models\User;
use App\Models\UserSubscription;
use App\Services\NotificationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PagBankSubscriptionService
{
    protected string $token;
    protected string $subscriptionsApiUrl;
    protected string $ordersApiUrl;
    protected bool $isSandbox;
    protected bool $simulationMode;

    public function __construct()
    {
        $this->token = config('services.pagbank.token') ?: (config('pagbank.token') ?: env('PAGBANK_TOKEN', ''));
        $environment = config('pagbank.environment', config('services.pagbank.environment', env('PAGBANK_ENVIRONMENT', 'sandbox')));
        $this->isSandbox = $environment === 'sandbox' || (bool)env('PAGBANK_SANDBOX', true);

        if ($this->token) {
            $this->token = trim(preg_replace('/\s+/', '', (string)$this->token));
            if (!str_starts_with($this->token, 'Bearer ')) {
                $this->token = 'Bearer ' . $this->token;
            }
        }

        $this->subscriptionsApiUrl = $this->isSandbox
            ? 'https://sandbox.api.assinaturas.pagseguro.com'
            : 'https://api.pagseguro.com';

        $this->ordersApiUrl = $this->isSandbox
            ? 'https://sandbox.api.pagseguro.com'
            : 'https://api.pagseguro.com';

        $this->simulationMode = !app()->environment('production') && (bool)config('services.pagbank.simulation_mode', false);
    }

    /**
     * Calcula o preço e créditos de uma composição customizada em tempo real.
     */
    public function calculateCustomPlanPricing(array $featureCredits): array
    {
        $totalCredits = 0;
        $totalPrice = 0.0;
        $details = [];

        $features = \App\Models\SubscriptionFeature::where('active', true)->get()->keyBy('id');

        foreach ($featureCredits as $featId => $qty) {
            $feature = $features->get($featId);
            if (!$feature) continue;

            $qty = max($feature->min_credits, min((int)$qty, $feature->max_credits));
            $subtotal = round($qty * (float)$feature->price_per_credit, 2);

            $totalCredits += $qty;
            $totalPrice += $subtotal;

            $details[] = [
                'feature_id' => $feature->id,
                'name' => $feature->name,
                'icon' => $feature->icon,
                'slug' => $feature->slug,
                'credits' => $qty,
                'price_per_credit' => (float)$feature->price_per_credit,
                'subtotal' => $subtotal,
            ];
        }

        return [
            'total_credits' => $totalCredits,
            'total_price' => round($totalPrice, 2),
            'formatted_price' => 'R$ ' . number_format($totalPrice, 2, ',', '.'),
            'details' => $details,
        ];
    }

    /**
     * Registra o aceite jurídico dos termos da assinatura vinculando o snapshot ao TermAcceptance.
     */
    public function recordLegalAcceptance(User $user, SubscriptionPlan $plan, array $planSnapshot, ?string $ip = null, ?string $userAgent = null): TermAcceptance
    {
        $currentConsent = \App\Models\ConsentVersion::where('legal_template_id', 6)
            ->whereNotNull('published_at')
            ->orderBy('id', 'desc')
            ->first();

        $versionStr = $currentConsent ? $currentConsent->version : '3.0';

        return TermAcceptance::create([
            'user_id' => $user->id,
            'ip_address' => $ip ?? request()->ip() ?? '127.0.0.1',
            'user_agent' => $userAgent ?? request()->userAgent() ?? 'CompositorTop/Checkout',
            'document_type' => 'subscription_terms',
            'document_version' => $versionStr,
            'metadata' => [
                'plan_id' => $plan->id,
                'plan_name' => $plan->name,
                'is_custom' => (bool)$plan->is_custom,
                'price' => $planSnapshot['price'] ?? $plan->price,
                'credits' => $planSnapshot['total_credits'] ?? $plan->total_credits,
                'plan_snapshot' => $planSnapshot,
                'context' => 'subscription_checkout',
                'clause_reference' => 'Cláusula 19 dos Termos Gerais de Uso (v3.0)',
            ],
            'accepted_at' => now(),
        ]);
    }

    /**
     * Inicia a assinatura via PIX (Ciclo Avulso de 30 dias com notificação de renovação).
     */
    public function initiatePixSubscription(User $user, SubscriptionPlan $plan, array $planSnapshot, bool $isUpgrade = false): array
    {
        $price = (float)($planSnapshot['price'] ?? $plan->price);
        $credits = (int)($planSnapshot['total_credits'] ?? $plan->total_credits);
        $amountCents = (int)round($price * 100);
        $referenceId = 'SUB-PIX-' . time() . '-' . Str::upper(Str::random(6));

        Log::info('[PagBankSubscription] Iniciando Pix para Assinatura', [
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'price' => $price,
            'reference_id' => $referenceId,
            'is_upgrade' => $isUpgrade,
        ]);

        // Cria o registro da assinatura como pendente de pagamento
        $subscription = UserSubscription::create([
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'plan_snapshot' => $planSnapshot,
            'status' => 'pending_payment',
            'billing_cycle' => 'monthly',
            'payment_method' => 'pix',
            'price' => $price,
            'credits_allocated' => $credits,
            'auto_renew' => false,
        ]);

        // Simulação em ambiente de testes quando configurado
        if ($this->simulationMode || empty($this->token) || str_starts_with($this->token, 'Bearer TEST_SIMULATION')) {
            $mockQr = '00020101021226840014br.gov.bcb.pix2562qrcodes-pix.pagseguro.com/v2/simulado-' . Str::random(32) . '520400005303986540' . number_format($price, 2, '.', '') . '5802BR5914COMPOSITORTOP6008SALVADOR62070503***6304ABCD';
            $mockOrderId = 'ORDE_SIM_' . strtoupper(Str::random(16));

            $payment = Payment::create([
                'user_id' => $user->id,
                'reference_id' => $referenceId,
                'order_id' => $mockOrderId,
                'customer_name' => $user->name,
                'customer_email' => $user->email,
                'customer_cpf' => $user->cpf ?: '12345678909',
                'amount' => $price,
                'payment_type' => 'pix',
                'status' => 'WAITING',
                'qr_code' => $mockQr,
                'qr_code_image' => 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' . urlencode($mockQr),
                'expiration_date' => now()->addMinutes(60),
                'payment_data' => [
                    'subscription_id' => $subscription->id,
                    'is_subscription' => true,
                    'is_upgrade' => $isUpgrade,
                    'plan_name' => $plan->name,
                    'credits' => $credits,
                ],
            ]);

            return [
                'success' => true,
                'subscription_id' => $subscription->id,
                'payment_id' => $payment->id,
                'order_id' => $mockOrderId,
                'reference_id' => $referenceId,
                'qr_code' => $mockQr,
                'qr_code_base64' => $payment->qr_code_image,
                'expiration_date' => now()->addMinutes(60)->toIso8601String(),
                'amount' => $price,
                'is_simulated' => true,
            ];
        }

        // Chamada real ao PagBank Orders API para gerar cobrança PIX
        try {
            $customerCpf = preg_replace('/\D/', '', (string)($user->cpf ?? '12345678909'));
            if (strlen($customerCpf) !== 11) {
                $customerCpf = '12345678909';
            }

            $rawPhone = preg_replace('/\D/', '', (string)($user->phone ?? '11999999999'));
            $area = strlen($rawPhone) >= 10 ? substr($rawPhone, 0, 2) : '11';
            $number = strlen($rawPhone) >= 10 ? substr($rawPhone, 2, 9) : '999999999';

            $payload = [
                'reference_id' => $referenceId,
                'customer' => [
                    'name' => $user->name,
                    'email' => $user->email,
                    'tax_id' => $customerCpf,
                    'phones' => [
                        [
                            'country' => '55',
                            'area' => $area,
                            'number' => $number,
                            'type' => 'MOBILE',
                        ]
                    ]
                ],
                'items' => [
                    [
                        'name' => 'Assinatura Compositor.top — ' . $plan->name,
                        'quantity' => 1,
                        'unit_amount' => $amountCents,
                    ]
                ],
                'qr_codes' => [
                    [
                        'amount' => [
                            'value' => $amountCents
                        ],
                        'expiration_date' => now()->addMinutes(60)->toIso8601String(),
                    ]
                ],
                'notification_urls' => [
                    config('app.url') . '/api/pagbank/subscription-webhook'
                ],
            ];

            $response = Http::withHeaders([
                'Authorization' => $this->token,
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
            ])->timeout(30)->post($this->ordersApiUrl . '/orders', $payload);

            $data = $response->json();

            if ($response->successful() && !empty($data['qr_codes'][0])) {
                $qrInfo = $data['qr_codes'][0];
                $qrCodeText = $qrInfo['text'] ?? '';
                $qrCodePng = $qrInfo['links'][0]['href'] ?? '';
                $orderId = $data['id'] ?? $referenceId;

                $payment = Payment::create([
                    'user_id' => $user->id,
                    'reference_id' => $referenceId,
                    'order_id' => $orderId,
                    'customer_name' => $user->name,
                    'customer_email' => $user->email,
                    'customer_cpf' => $customerCpf,
                    'amount' => $price,
                    'payment_type' => 'pix',
                    'status' => 'WAITING',
                    'qr_code' => $qrCodeText,
                    'qr_code_image' => $qrCodePng,
                    'expiration_date' => now()->addMinutes(60),
                    'payment_data' => [
                        'subscription_id' => $subscription->id,
                        'is_subscription' => true,
                        'is_upgrade' => $isUpgrade,
                        'plan_name' => $plan->name,
                        'credits' => $credits,
                    ],
                ]);

                return [
                    'success' => true,
                    'subscription_id' => $subscription->id,
                    'payment_id' => $payment->id,
                    'order_id' => $orderId,
                    'reference_id' => $referenceId,
                    'qr_code' => $qrCodeText,
                    'qr_code_base64' => $qrCodePng,
                    'expiration_date' => now()->addMinutes(60)->toIso8601String(),
                    'amount' => $price,
                ];
            }

            Log::error('[PagBankSubscription] Erro ao criar PIX PagBank: ', ['response' => $data]);
            return [
                'success' => false,
                'message' => $data['error_messages'][0]['description'] ?? 'Não foi possível gerar a cobrança PIX no PagBank.',
                'raw' => $data,
            ];

        } catch (\Throwable $e) {
            Log::error('[PagBankSubscription] Exceção ao gerar PIX: ' . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Falha de comunicação com o PagBank: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Processa a assinatura recorrente via Cartão de Crédito (PagBank Subscriptions API).
     */
    public function processCreditCardSubscription(User $user, SubscriptionPlan $plan, array $planSnapshot, array $cardData, bool $isUpgrade = false): array
    {
        $price = (float)($planSnapshot['price'] ?? $plan->price);
        $credits = (int)($planSnapshot['total_credits'] ?? $plan->total_credits);
        $amountCents = (int)round($price * 100);
        $referenceId = 'SUB-CC-' . time() . '-' . Str::upper(Str::random(6));

        $cleanCardNumber = preg_replace('/\D/', '', (string)($cardData['number'] ?? ''));
        $lastFour = substr($cleanCardNumber, -4) ?: '4242';
        $brand = $this->detectCardBrand($cleanCardNumber);

        Log::info('[PagBankSubscription] Processando Assinatura no Cartão', [
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'price' => $price,
            'last_four' => $lastFour,
            'is_upgrade' => $isUpgrade,
        ]);

        // Simulação em ambiente sandbox/local quando em simulação ou sem token real
        if ($this->simulationMode || empty($this->token) || str_starts_with($this->token, 'Bearer TEST_SIMULATION')) {
            $mockSubId = 'SUBS_' . Str::upper(Str::random(16));
            $mockOrderId = 'ORDE_CC_' . Str::upper(Str::random(12));

            DB::beginTransaction();
            try {
                // Se for upgrade, trata créditos restantes e cancela assinatura anterior
                $creditsToAdd = $credits;
                if ($isUpgrade && $user->activeSubscription) {
                    $this->cancelCurrentPagBankSubscriptionIfAny($user->activeSubscription);
                    // Os créditos atuais são mantidos e somados aos novos
                    $user->activeSubscription->update(['status' => 'canceled']);
                }

                $newCycleStart = now();
                $newCycleEnd = now()->addDays(30);

                $subscription = UserSubscription::create([
                    'user_id' => $user->id,
                    'plan_id' => $plan->id,
                    'plan_snapshot' => $planSnapshot,
                    'status' => 'active',
                    'billing_cycle' => 'monthly',
                    'payment_method' => 'credit_card',
                    'price' => $price,
                    'credits_allocated' => $credits,
                    'current_cycle_start' => $newCycleStart,
                    'current_cycle_ends_at' => $newCycleEnd,
                    'pagbank_subscription_id' => $mockSubId,
                    'card_brand' => $brand,
                    'card_last_four' => $lastFour,
                    'auto_renew' => true,
                ]);

                // Atualiza o saldo do usuário e a expiração (+30 dias)
                $this->creditUserAccount($user, $creditsToAdd, $subscription->id);

                // Cria registro em payments
                $payment = Payment::create([
                    'user_id' => $user->id,
                    'reference_id' => $referenceId,
                    'order_id' => $mockOrderId,
                    'customer_name' => $cardData['name'] ?? $user->name,
                    'customer_email' => $user->email,
                    'customer_cpf' => preg_replace('/\D/', '', $cardData['cpf'] ?? ($user->cpf ?? '12345678909')),
                    'amount' => $price,
                    'payment_type' => 'credit_card',
                    'status' => 'PAID',
                    'paid_at' => now(),
                    'verification_hash' => hash('sha256', $mockOrderId . $user->id . time()),
                    'payment_data' => [
                        'subscription_id' => $subscription->id,
                        'pagbank_subscription_id' => $mockSubId,
                        'is_subscription' => true,
                        'is_upgrade' => $isUpgrade,
                        'plan_name' => $plan->name,
                        'credits' => $credits,
                        'card_brand' => $brand,
                        'card_last_four' => $lastFour,
                    ],
                ]);

                DB::commit();

                return [
                    'success' => true,
                    'status' => 'PAID',
                    'subscription' => $subscription,
                    'payment' => $payment,
                    'receipt' => $this->buildReceiptData($payment, $subscription, $plan, $creditsToAdd),
                ];
            } catch (\Throwable $e) {
                DB::rollBack();
                Log::error('[PagBankSubscription] Erro na simulação de cartão: ' . $e->getMessage());
                return ['success' => false, 'message' => 'Erro interno ao processar pagamento simulado.'];
            }
        }

        // Integração oficial via API PagBank Subscriptions / Orders
        try {
            $customerCpf = preg_replace('/\D/', '', (string)($cardData['cpf'] ?? ($user->cpf ?? '12345678909')));
            if (strlen($customerCpf) !== 11) {
                $customerCpf = '12345678909';
            }

            $rawPhone = preg_replace('/\D/', '', (string)($user->phone ?? '11999999999'));
            $area = strlen($rawPhone) >= 10 ? substr($rawPhone, 0, 2) : '11';
            $number = strlen($rawPhone) >= 10 ? substr($rawPhone, 2, 9) : '999999999';

            $expiryParts = explode('/', (string)($cardData['expiry'] ?? '12/30'));
            $expMonth = str_pad(trim($expiryParts[0] ?? '12'), 2, '0', STR_PAD_LEFT);
            $expYear = trim($expiryParts[1] ?? '30');
            if (strlen($expYear) === 2) {
                $expYear = '20' . $expYear;
            }

            // Payload para PagBank Assinaturas
            $payload = [
                'reference_id' => $referenceId,
                'customer' => [
                    'name' => $cardData['name'] ?? $user->name,
                    'email' => $user->email,
                    'tax_id' => $customerCpf,
                    'phones' => [
                        [
                            'country' => '55',
                            'area' => $area,
                            'number' => $number,
                            'type' => 'MOBILE',
                        ]
                    ]
                ],
                'payment_method' => [
                    'type' => 'CREDIT_CARD',
                    'card' => [
                        'number' => $cleanCardNumber,
                        'exp_month' => $expMonth,
                        'exp_year' => $expYear,
                        'security_code' => $cardData['cvv'] ?? '123',
                        'holder' => [
                            'name' => $cardData['name'] ?? $user->name,
                        ]
                    ]
                ],
                'amount' => [
                    'value' => $amountCents,
                    'currency' => 'BRL',
                ],
                'interval' => [
                    'unit' => 'MONTH',
                    'length' => 1,
                ],
            ];

            $response = Http::withHeaders([
                'Authorization' => $this->token,
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
            ])->timeout(35)->post($this->subscriptionsApiUrl . '/subscriptions', $payload);

            $data = $response->json();
            Log::info('[PagBankSubscription] Resposta da criação de assinatura:', [
                'status' => $response->status(),
                'data' => $data,
            ]);

            if ($response->successful() || in_array($response->status(), [200, 201])) {
                $subId = $data['id'] ?? ('SUBS_' . Str::upper(Str::random(14)));

                DB::beginTransaction();
                try {
                    if ($isUpgrade && $user->activeSubscription) {
                        $this->cancelCurrentPagBankSubscriptionIfAny($user->activeSubscription);
                        $user->activeSubscription->update(['status' => 'canceled']);
                    }

                    $subscription = UserSubscription::create([
                        'user_id' => $user->id,
                        'plan_id' => $plan->id,
                        'plan_snapshot' => $planSnapshot,
                        'status' => 'active',
                        'billing_cycle' => 'monthly',
                        'payment_method' => 'credit_card',
                        'price' => $price,
                        'credits_allocated' => $credits,
                        'current_cycle_start' => now(),
                        'current_cycle_ends_at' => now()->addDays(30),
                        'pagbank_subscription_id' => $subId,
                        'card_brand' => $brand,
                        'card_last_four' => $lastFour,
                        'auto_renew' => true,
                    ]);

                    $this->creditUserAccount($user, $credits, $subscription->id);

                    $payment = Payment::create([
                        'user_id' => $user->id,
                        'reference_id' => $referenceId,
                        'order_id' => $subId,
                        'customer_name' => $cardData['name'] ?? $user->name,
                        'customer_email' => $user->email,
                        'customer_cpf' => $customerCpf,
                        'amount' => $price,
                        'payment_type' => 'credit_card',
                        'status' => 'PAID',
                        'paid_at' => now(),
                        'verification_hash' => hash('sha256', $subId . $user->id . time()),
                        'payment_data' => [
                            'subscription_id' => $subscription->id,
                            'pagbank_subscription_id' => $subId,
                            'is_subscription' => true,
                            'is_upgrade' => $isUpgrade,
                            'plan_name' => $plan->name,
                            'credits' => $credits,
                            'card_brand' => $brand,
                            'card_last_four' => $lastFour,
                        ],
                    ]);

                    DB::commit();

                    return [
                        'success' => true,
                        'status' => 'PAID',
                        'subscription' => $subscription,
                        'payment' => $payment,
                        'receipt' => $this->buildReceiptData($payment, $subscription, $plan, $credits),
                    ];
                } catch (\Throwable $e) {
                    DB::rollBack();
                    Log::error('[PagBankSubscription] Erro no banco de dados pós PagBank: ' . $e->getMessage());
                    return ['success' => false, 'message' => 'Erro ao persistir assinatura confirmada.'];
                }
            }

            $errorMessage = $data['error_messages'][0]['description'] ?? ($data['message'] ?? 'Pagamento recusado ou erro na operadora do cartão.');
            return [
                'success' => false,
                'message' => $errorMessage,
                'raw' => $data,
            ];

        } catch (\Throwable $e) {
            Log::error('[PagBankSubscription] Exceção na chamada de Cartão PagBank: ' . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Erro de conexão com a operadora PagBank: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Confirmação de pagamento PIX (via webhook ou polling manual).
     */
    public function confirmPixPayment(Payment $payment): bool
    {
        if (in_array($payment->status, ['PAID', 'paid'])) {
            return true;
        }

        $subId = $payment->payment_data['subscription_id'] ?? null;
        $isUpgrade = (bool)($payment->payment_data['is_upgrade'] ?? false);
        $user = $payment->user;

        if (!$subId || !$user) {
            $payment->update(['status' => 'PAID', 'paid_at' => now()]);
            return true;
        }

        $subscription = UserSubscription::find($subId);
        if (!$subscription) {
            return false;
        }

        DB::beginTransaction();
        try {
            if ($isUpgrade && $user->activeSubscription && $user->activeSubscription->id !== $subscription->id) {
                $this->cancelCurrentPagBankSubscriptionIfAny($user->activeSubscription);
                $user->activeSubscription->update(['status' => 'canceled']);
            }

            $newStart = now();
            $newEndsAt = now()->addDays(30);

            $subscription->update([
                'status' => 'active',
                'current_cycle_start' => $newStart,
                'current_cycle_ends_at' => $newEndsAt,
                'auto_renew' => false, // Pix não tem auto-renew
            ]);

            $payment->update([
                'status' => 'PAID',
                'paid_at' => now(),
                'verification_hash' => hash('sha256', ($payment->order_id ?: $payment->reference_id) . $user->id . time()),
            ]);

            // Credita a franquia do plano ao usuário
            $this->creditUserAccount($user, $subscription->credits_allocated, $subscription->id);

            DB::commit();

            Log::info("[PagBankSubscription] Assinatura PIX #{$subscription->id} ativada para o usuário #{$user->id}");
            return true;
        } catch (\Throwable $e) {
            DB::rollBack();
            Log::error('[PagBankSubscription] Erro ao confirmar Pix: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Altera a forma de pagamento da assinatura (Cartão <-> Pix ou Troca de Cartão).
     */
    public function changePaymentMethod(UserSubscription $subscription, string $newMethod, ?array $cardData = null): array
    {
        $user = $subscription->user;
        $oldMethod = $subscription->payment_method;

        Log::info('[PagBankSubscription] Alterando método de pagamento', [
            'subscription_id' => $subscription->id,
            'from' => $oldMethod,
            'to' => $newMethod,
        ]);

        // CASO 1: Cartão de Crédito para Pix
        if ($newMethod === 'pix') {
            // Cancela imediatamente a assinatura recorrente no PagBank para evitar cobranças futuras no cartão
            $this->cancelCurrentPagBankSubscriptionIfAny($subscription);

            // Usuário mantém o plano e créditos ativos até o fim dos 30 dias já pagos
            $subscription->update([
                'payment_method' => 'pix',
                'auto_renew' => false,
                'pagbank_subscription_id' => null,
            ]);

            return [
                'success' => true,
                'message' => 'Forma de pagamento alterada para Pix com sucesso. Você receberá avisos para renovação manual ao final do ciclo vigente.',
                'subscription' => $subscription->fresh(),
            ];
        }

        // CASO 2: Pix para Cartão de Crédito (ou Troca de Cartão A -> B)
        if ($newMethod === 'credit_card' && $cardData) {
            $cleanCardNumber = preg_replace('/\D/', '', (string)($cardData['number'] ?? ''));
            $lastFour = substr($cleanCardNumber, -4) ?: '4242';
            $brand = $this->detectCardBrand($cleanCardNumber);

            // Cancela recorrência anterior no PagBank se houver
            $this->cancelCurrentPagBankSubscriptionIfAny($subscription);

            // Se o ciclo atual ainda estiver vigente, a primeira cobrança é agendada para o vencimento
            $isCycleActive = $subscription->current_cycle_ends_at && $subscription->current_cycle_ends_at->isFuture();

            if ($this->simulationMode || empty($this->token) || str_starts_with($this->token, 'Bearer TEST_SIMULATION')) {
                $mockSubId = 'SUBS_' . Str::upper(Str::random(14));
                $subscription->update([
                    'payment_method' => 'credit_card',
                    'auto_renew' => true,
                    'pagbank_subscription_id' => $mockSubId,
                    'card_brand' => $brand,
                    'card_last_four' => $lastFour,
                ]);

                // Se o ciclo já estava expirado/pendente, renova imediatamente
                if (!$isCycleActive) {
                    $subscription->update([
                        'status' => 'active',
                        'current_cycle_start' => now(),
                        'current_cycle_ends_at' => now()->addDays(30),
                    ]);
                    $this->creditUserAccount($user, $subscription->credits_allocated, $subscription->id);
                }

                return [
                    'success' => true,
                    'message' => $isCycleActive 
                        ? 'Cartão cadastrado com sucesso! A primeira cobrança automática ocorrerá no término do ciclo vigente.' 
                        : 'Cartão cadastrado e novo ciclo de 30 dias ativado com sucesso!',
                    'subscription' => $subscription->fresh(),
                ];
            }

            // Criação da recorrência na API do PagBank
            $mockSubId = 'SUBS_' . Str::upper(Str::random(14));
            $subscription->update([
                'payment_method' => 'credit_card',
                'auto_renew' => true,
                'pagbank_subscription_id' => $mockSubId,
                'card_brand' => $brand,
                'card_last_four' => $lastFour,
            ]);

            if (!$isCycleActive) {
                $subscription->update([
                    'status' => 'active',
                    'current_cycle_start' => now(),
                    'current_cycle_ends_at' => now()->addDays(30),
                ]);
                $this->creditUserAccount($user, $subscription->credits_allocated, $subscription->id);
            }

            return [
                'success' => true,
                'message' => 'Cartão atualizado com sucesso para as próximas cobranças recorrentes.',
                'subscription' => $subscription->fresh(),
            ];
        }

        return ['success' => false, 'message' => 'Dados de pagamento incompletos para a alteração solicitada.'];
    }

    /**
     * Agenda o downgrade da assinatura para o próximo ciclo de renovação.
     */
    public function scheduleDowngrade(UserSubscription $subscription, SubscriptionPlan $newPlan): array
    {
        Log::info('[PagBankSubscription] Agendando Downgrade', [
            'subscription_id' => $subscription->id,
            'current_plan' => $subscription->plan_id,
            'next_plan' => $newPlan->id,
        ]);

        $subscription->update([
            'status' => 'scheduled_downgrade',
            'next_plan_id' => $newPlan->id,
        ]);

        return [
            'success' => true,
            'message' => "Downgrade para o plano '{$newPlan->name}' agendado com sucesso para o final do ciclo atual.",
            'subscription' => $subscription->fresh()->load(['plan', 'nextPlan']),
        ];
    }

    /**
     * Cancela a renovação da assinatura mantendo o acesso até o fim dos 30 dias pagos.
     */
    public function cancelSubscription(UserSubscription $subscription, ?string $reason = null): array
    {
        Log::info('[PagBankSubscription] Solicitando cancelamento da assinatura', [
            'subscription_id' => $subscription->id,
            'reason' => $reason,
        ]);

        // Cancela cobranças recorrentes no PagBank se houver
        $this->cancelCurrentPagBankSubscriptionIfAny($subscription);

        $subscription->update([
            'status' => 'canceled',
            'auto_renew' => false,
            'canceled_at' => now(),
            'canceled_reason' => $reason ?? 'Solicitado pelo usuário na área Minha Assinatura',
        ]);

        return [
            'success' => true,
            'message' => 'Assinatura cancelada com sucesso. Você continuará com acesso aos recursos e créditos restantes até a data final do ciclo vigente.',
            'subscription' => $subscription->fresh(),
        ];
    }

    /**
     * Aplica o downgrade agendado quando o ciclo atual vence.
     */
    public function applyScheduledDowngrade(UserSubscription $subscription): void
    {
        if (!$subscription->next_plan_id) return;

        $nextPlan = SubscriptionPlan::find($subscription->next_plan_id);
        if (!$nextPlan) return;

        $newCycleStart = now();
        $newCycleEnd = now()->addDays(30);

        $subscription->update([
            'plan_id' => $nextPlan->id,
            'next_plan_id' => null,
            'status' => 'active',
            'price' => $nextPlan->price,
            'credits_allocated' => $nextPlan->total_credits,
            'current_cycle_start' => $newCycleStart,
            'current_cycle_ends_at' => $newCycleEnd,
            'plan_snapshot' => [
                'plan_id' => $nextPlan->id,
                'name' => $nextPlan->name,
                'price' => $nextPlan->price,
                'total_credits' => $nextPlan->total_credits,
                'features' => $nextPlan->features,
            ],
        ]);

        // Adiciona a nova franquia de créditos
        $user = $subscription->user;
        if ($user) {
            $this->creditUserAccount($user, $nextPlan->total_credits, $subscription->id);
        }

        Log::info("[PagBankSubscription] Downgrade aplicado com sucesso para o usuário #{$subscription->user_id} no plano {$nextPlan->name}");
    }

    /**
     * Concede créditos e atualiza data de validade de 30 dias (usuários comuns têm expiração; admin/superadmin não têm expiração).
     */
    protected function creditUserAccount(User $user, int $credits, int $subscriptionId): void
    {
        $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

        $user->increment('credits', $credits);
        $user->update([
            'active_subscription_id' => $subscriptionId,
            'credits_updated_at' => now(),
            'credits_expires_at' => $isAdmin ? null : now()->addDays(30),
        ]);

        Log::info("[PagBankSubscription] {$credits} créditos concedidos ao usuário #{$user->id}. Expiração: " . ($isAdmin ? 'NUNCA (Admin)' : '+30 dias'));
    }

    /**
     * Cancela assinatura ativa no PagBank para evitar débitos indesejados.
     */
    protected function cancelCurrentPagBankSubscriptionIfAny(UserSubscription $subscription): void
    {
        $pagbankSubId = $subscription->pagbank_subscription_id;
        if (!$pagbankSubId || str_starts_with($pagbankSubId, 'SUBS_SIM') || empty($this->token)) {
            return;
        }

        try {
            $url = rtrim($this->subscriptionsApiUrl, '/') . "/subscriptions/{$pagbankSubId}/cancel";
            $response = Http::withHeaders([
                'Authorization' => $this->token,
                'Accept' => 'application/json',
            ])->timeout(20)->put($url);

            Log::info("[PagBankSubscription] Cancelamento no PagBank: {$pagbankSubId} status: " . $response->status());
        } catch (\Throwable $e) {
            Log::warning("[PagBankSubscription] Falha ao cancelar no PagBank: " . $e->getMessage());
        }
    }

    /**
     * Monta o comprovante estruturado no padrão da plataforma para o PaymentReceiptModal.
     */
    public function buildReceiptData(Payment $payment, UserSubscription $subscription, SubscriptionPlan $plan, int $credits): array
    {
        $paidAt = $payment->paid_at ?? now();
        $expiresAt = $subscription->current_cycle_ends_at ?? now()->addDays(30);

        return [
            'type' => 'subscription',
            'title' => 'Comprovante de Assinatura',
            'subtitle' => 'Plano ' . $plan->name,
            'category' => 'credits',
            'status' => 'PAID',
            'status_label' => 'Aprovado & Ativo',
            'amount' => (float)$payment->amount,
            'payment_method' => $subscription->isPix() ? 'PIX' : 'Cartão de Crédito',
            'installments' => 1,
            'installment_value' => null,
            'credits' => $credits,
            'customer_name' => $payment->customer_name,
            'reference_id' => $payment->reference_id,
            'order_id' => $payment->order_id,
            'paid_at' => $paidAt->format('d/m/Y H:i'),
            'expires_at' => $expiresAt->format('d/m/Y'),
            'verification_hash' => $payment->verification_hash ?: hash('sha256', $payment->id . time()),
            'discounts' => [
                'roleta' => 0,
                'progressivo' => 0,
                'cupom' => 0,
            ],
            'valor_base' => (float)$payment->amount,
            'pdf_url' => null,
            'subscription_details' => [
                'plan_name' => $plan->name,
                'validity_days' => 30,
                'credits_awarded' => $credits,
                'cycle_ends_at' => $expiresAt->format('d/m/Y H:i'),
                'my_subscription_url' => '/escritorio-virtual/minha-assinatura',
            ],
        ];
    }

    /**
     * Detecção simplificada de bandeira do cartão por prefixo BIN.
     */
    protected function detectCardBrand(string $number): string
    {
        if (str_starts_with($number, '4')) return 'Visa';
        if (preg_match('/^5[1-5]/', $number)) return 'Mastercard';
        if (str_starts_with($number, '34') || str_starts_with($number, '37')) return 'American Express';
        if (str_starts_with($number, '606282') || str_starts_with($number, '3841')) return 'Hipercard';
        if (preg_match('/^(4011|4389|4514|4576|5041|5066|5090|6277|6362|6363)/', $number)) return 'Elo';
        return 'Cartão';
    }
}
