<?php

namespace App\Http\Controllers;

use App\Models\CreditPackage;
use App\Models\CreditPayment;
use App\Models\Referral;
use App\Models\SubscriptionFeature;
use App\Models\Transaction;
use App\Models\User;
use App\Models\UserFeatureCredit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class CreditPaymentController extends Controller
{
    private $token;
    private $apiUrl;
    private $simulationMode;

    public function __construct()
    {
        // Uso de config() em vez de env() para garantir compatibilidade com cache de produção
        $this->token = config('services.pagbank.token');
        $isSandbox = config('services.pagbank.sandbox');

        $this->apiUrl = $isSandbox
            ? config('services.pagbank.sandbox_url', 'https://sandbox.api.pagseguro.com')
            : config('services.pagbank.production_url', 'https://api.pagseguro.com');

        // Garante que o token está limpo e com o prefixo Bearer
        if ($this->token) {
            $this->token = trim(preg_replace('/\s+/', '', (string)$this->token));
            if (!str_starts_with($this->token, 'Bearer ')) {
                $this->token = 'Bearer ' . $this->token;
            }
        }

        $this->simulationMode = !app()->environment('production') && (bool)config('services.pagbank.simulation_mode', false);

        Log::debug('CreditPaymentController initialized', [
            'sandbox' => $isSandbox,
            'api_url' => $this->apiUrl,
            'simulation_mode' => $this->simulationMode,
            'token_exists' => !empty($this->token)
        ]);
    }

    /**
     * Retorna a lista de pacotes de crédito ativos (JSON API)
     */
    public function packages()
    {
        $packages = CreditPackage::where('active', true)->orderBy('order', 'asc')->get();
        return response()->json([
            'success' => true,
            'packages' => $packages
        ]);
    }

    /**
     * Cria um novo pedido PagBank para compra de créditos (gerais ou de ferramenta específica)
     */
    public function createOrder(Request $request)
    {
        $user = auth()->user();

        // Proteção contra sessão expirada
        if (!$user) {
            Log::warning('Tentativa de venda de créditos sem usuário autenticado.');
            return response()->json(['success' => false, 'error' => 'Sessão expirada. Por favor, faça login novamente.'], 401);
        }

        $featureSlug = $request->input('feature_slug');
        $packageId = $request->input('package_id');

        if ($featureSlug) {
            $feature = SubscriptionFeature::where('slug', $featureSlug)->first();
            if (!$feature) {
                return response()->json(['success' => false, 'error' => "Ferramenta {$featureSlug} não encontrada."], 404);
            }

            $credits = (int) $request->input('credits', 1);
            if ($credits < 1 || $credits > 10000) {
                return response()->json(['success' => false, 'error' => 'Quantidade de créditos inválida (mínimo 1, máximo 10.000).'], 422);
            }

            $pricePerCredit = (float) ($feature->price_per_credit > 0 ? $feature->price_per_credit : 0.50);

            // Regra: se credits >= 10, ganha 20% de desconto
            $hasDiscount = $credits >= 10;
            $discountPercent = $hasDiscount ? 20 : 0;
            $rawPrice = $credits * $pricePerCredit;
            $discountAmount = $hasDiscount ? round($rawPrice * 0.20, 2) : 0.0;
            $finalPrice = round($rawPrice - $discountAmount, 2);

            $orderTitle = "Recarga {$feature->name}: {$credits} créditos";
            $paymentMeta = [
                'feature_slug' => $feature->slug,
                'tool_name' => $feature->name,
                'price_per_credit' => $pricePerCredit,
                'raw_price' => $rawPrice,
                'discount_percent' => $discountPercent,
                'discount_amount' => $discountAmount,
            ];
        } elseif ($packageId) {
            $package = CreditPackage::findOrFail($packageId);
            $credits = (int) $package->credits;
            $finalPrice = (float) $package->price;
            $orderTitle = "Pacote de Créditos: {$package->credits} créditos";
            $paymentMeta = [
                'package_id' => $package->id,
            ];
        } else {
            return response()->json(['success' => false, 'error' => 'Selecione um pacote ou informe a ferramenta e quantidade de créditos.'], 422);
        }

        if (!$this->token && !$this->simulationMode) {
            return response()->json(['success' => false, 'error' => 'Configuração de pagamento incompleta (Token Ausente)'], 500);
        }

        $referenceId = 'CRED_' . time() . '_' . Str::random(4);

        Log::info("Iniciando Pedido de Créditos", [
            'user_id' => $user->id,
            'reference_id' => $referenceId,
            'feature_slug' => $featureSlug,
            'package_id' => $packageId,
            'credits' => $credits,
            'final_price' => $finalPrice,
            'is_simulation' => $this->simulationMode
        ]);

        if ($this->simulationMode) {
            return $this->simulatePayment($orderTitle, $credits, $finalPrice, $user, $referenceId, $paymentMeta);
        }

        // Normalização de Telefone (PagBank exige area:2 dígitos e number:7-9 dígitos)
        $phone = preg_replace('/[^0-9]/', '', $user->phone_number ?? '11999999999');
        // Remove prefixo 55 (Brasil) se existir
        if (strlen($phone) > 11 && str_starts_with($phone, '55')) {
            $phone = substr($phone, 2);
        }
        $area = substr($phone, 0, 2);
        $number = substr($phone, 2);
        if (strlen($number) > 9) {
            $number = substr($number, -9);
        }

        $unitAmountInCents = (int) round($finalPrice * 100);

        $payload = [
            'reference_id' => $referenceId,
            'customer' => [
                'name' => $user->name ?? 'Cliente Hitmaker',
                'email' => $user->email,
                'tax_id' => preg_replace('/[^0-9]/', '', $user->cpf ?? '00000000000'),
                'phones' => [[
                    'country' => '55',
                    'area' => $area,
                    'number' => $number,
                    'type' => 'MOBILE'
                ]]
            ],
            'items' => [[
                'name' => $orderTitle,
                'quantity' => 1,
                'unit_amount' => $unitAmountInCents
            ]],
            'qr_codes' => [[
                'amount' => ['value' => $unitAmountInCents],
                'expiration_date' => now()->addMinutes(30)->format('Y-m-d\TH:i:sP')
            ]],
            'notification_urls' => [route('credits.webhook')]
        ];

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->token,
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
                'x-api-version' => '4.0'
            ])->post("{$this->apiUrl}/orders", $payload);

            if ($response->successful()) {
                $data = $response->json();

                CreditPayment::create([
                    'user_id' => $user->id,
                    'reference_id' => $referenceId,
                    'order_id' => $data['id'] ?? null,
                    'amount' => $finalPrice,
                    'credits' => $credits,
                    'status' => 'PENDING',
                    'payment_data' => array_merge($data, $paymentMeta)
                ]);

                return response()->json([
                    'success' => true,
                    'qr_code' => $data['qr_codes'][0]['text'] ?? null,
                    'id' => $data['id'] ?? null,
                    'order_id' => $data['id'] ?? null,
                    'copy_paste' => $data['qr_codes'][0]['text'] ?? null,
                    'amount' => $finalPrice,
                    'credits' => $credits,
                    'is_simulation' => false,
                ]);
            }

            Log::error('Erro PagBank API', ['response' => $response->json(), 'ref' => $referenceId]);
            return response()->json(['success' => false, 'error' => 'Erro ao gerar PIX no PagBank'], 422);

        } catch (\Exception $e) {
            Log::error('Exceção PagBank', ['msg' => $e->getMessage()]);
            return response()->json(['success' => false, 'error' => 'Erro interno na integração'], 500);
        }
    }

    /**
     * Webhook para receber notificações automáticas do PagBank
     * IMPORTANTE: O status do PIX vem em charges[0].status, não na raiz
     */
    public function webhook(Request $request)
    {
        $payload = $request->all();
        Log::info('PagBank Webhook Received', $payload);

        $orderId = $payload['id'] ?? null;

        // Status do PIX está dentro de charges[0].status
        $status = $payload['charges'][0]['status'] ?? $payload['status'] ?? null;

        if (!$orderId) return response()->json(['error' => 'Order ID missing'], 400);

        $payment = CreditPayment::where('order_id', $orderId)->first();
        if (!$payment) return response()->json(['error' => 'Payment not found'], 404);

        if (in_array($status, ['PAID', 'AUTHORIZED', 'COMPLETED']) && $payment->status !== 'PAID') {
            $this->fulfillPayment($payment, $payload);
        } elseif (in_array($status, ['CANCELED', 'CANCELLED', 'DECLINED', 'EXPIRED'])) {
            $newStatus = ($status === 'CANCELED') ? 'CANCELLED' : $status;
            $payment->update(['status' => $newStatus]);
        } else {
            $payment->update(['status' => $status ?? $payment->status]);
        }

        return response()->json(['success' => true]);
    }

    /**
     * Retorna o saldo atual de créditos do usuário
     */
    public function balance()
    {
        $user = auth()->user();
        if (!$user) return response()->json(['success' => false, 'error' => 'Não autenticado'], 401);

        $wallet = \App\Models\Financial\Wallet::where('user_id', $user->id)->first();
        $walletBalance = $wallet ? (float)$wallet->available_balance : 0.0;

        return response()->json([
            'success' => true,
            'credits' => (int) ($user->credits ?? 0),
            'creditos_rodas' => (int) ($user->creditos_rodas ?? 0),
            'saldo_rodas_total' => $user->saldo_rodas_total,
            'wallet_balance' => $walletBalance,
        ]);
    }

    /**
     * Compra pacote de créditos utilizando o saldo disponível na carteira (BRL)
     */
    public function buyWithBalance(Request $request)
    {
        $request->validate([
            'package_id' => 'required|integer',
        ]);

        $package = CreditPackage::findOrFail($request->package_id);
        $user = auth()->user();

        if (!$user) {
            return response()->json(['success' => false, 'error' => 'Sessão expirada. Por favor, faça login novamente.'], 401);
        }

        // Garante que a carteira contábil exista para o compositor
        $wallet = \App\Models\Financial\Wallet::firstOrCreate(
            ['user_id' => $user->id],
            [
                'available_balance' => '0.00000000',
                'pending_balance' => '0.00000000',
                'blocked_balance' => '0.00000000',
                'accounting_balance' => '0.00000000',
                'optimistic_version' => 0,
                'balance_version' => 0,
            ]
        );

        $price = (float) $package->price;

        if ((float) $wallet->available_balance < $price) {
            return response()->json([
                'success' => false, 
                'error' => 'Saldo insuficiente em sua carteira para comprar este pacote.'
            ], 422);
        }

        try {
            return DB::transaction(function () use ($wallet, $user, $package, $price) {
                // Lock de segurança para atualizar o saldo
                $wallet = \App\Models\Financial\Wallet::where('id', $wallet->id)->lockForUpdate()->first();

                if ((float) $wallet->available_balance < $price) {
                    return response()->json([
                        'success' => false, 
                        'error' => 'Saldo insuficiente em sua carteira para comprar este pacote.'
                    ], 422);
                }

                // Cria o evento financeiro correspondente
                $event = \App\Models\Financial\FinancialEvent::create([
                    'event_type' => 'credit_purchase_with_balance',
                    'idempotency_key' => 'credit_purchase_' . (string) \Illuminate\Support\Str::uuid(),
                    'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
                    'ip_address' => request()->ip() ?? '127.0.0.1',
                    'user_agent' => request()->userAgent() ?? 'System',
                    'payload' => [
                        'package_id' => $package->id,
                        'credits' => $package->credits,
                        'amount' => $price,
                        'customer_name' => $user->name,
                        'customer_email' => $user->email,
                    ],
                ]);

                // Cria a entrada de Journal
                $nextSequence = (\App\Models\Financial\LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
                $journal = \App\Models\Financial\LedgerJournalEntry::create([
                    'journal_uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'financial_event_id' => $event->id,
                    'journal_sequence' => $nextSequence,
                    'source_event_type' => 'credit_purchase_with_balance',
                    'journal_type' => 'debit',
                    'status' => 'committed',
                    'description' => "Compra de {$package->credits} créditos utilizando saldo em conta",
                    'total_debit' => $price,
                    'total_credit' => $price,
                    'settled_at' => now(),
                ]);

                // Atualiza os saldos da carteira
                $wallet->available_balance = (string) ((float) $wallet->available_balance - $price);
                $wallet->accounting_balance = (string) ((float) $wallet->accounting_balance - $price);
                $wallet->save();

                // Calcula o hash de integridade e sequência da WalletTransaction
                $latestTx = \App\Models\Financial\WalletTransaction::where('wallet_id', $wallet->id)
                    ->lockForUpdate()
                    ->latest('ledger_sequence')
                    ->first();
                    
                $nextTxSequence = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
                $previousHash = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);
                $amountString = number_format($price, 8, '.', '');

                $ledgerHash = hash('sha256', implode(':', [
                    $wallet->id,
                    $nextTxSequence,
                    $amountString,
                    $previousHash
                ]));

                // Cria a transação de débito no ledger
                \App\Models\Financial\WalletTransaction::create([
                    'transaction_uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'wallet_id' => $wallet->id,
                    'ledger_journal_entry_id' => $journal->id,
                    'created_by_event_id' => $event->id,
                    'ledger_sequence' => $nextTxSequence,
                    'ledger_account' => 'USER_AVAILABLE',
                    'transaction_type' => 'credit_purchase_with_balance',
                    'debit_credit_type' => 'debit',
                    'amount' => $amountString,
                    'balance_after' => $wallet->available_balance,
                    'ledger_hash' => $ledgerHash,
                    'previous_ledger_hash' => $previousHash,
                ]);

                // Incrementa créditos do usuário
                $user->increment('credits', $package->credits);
                $user->update(['credits_updated_at' => now()]);

                // Registra a transação interna de créditos
                Transaction::create([
                    'user_id' => $user->id,
                    'type' => 'credit',
                    'category' => 'recharge',
                    'amount' => $package->credits,
                    'description' => 'Recarga de ' . $package->credits . ' créditos com saldo',
                    'metadata' => [
                        'package_id' => $package->id,
                        'source' => 'balance_purchase',
                        'price' => $price
                    ]
                ]);

                // Notificação de Sucesso de Recarga
                \App\Services\NotificationService::notify(
                    $user,
                    'credits.recharged_with_balance',
                    'Créditos Adquiridos! 🪙',
                    "Sua compra de {$package->credits} créditos utilizando R$ " . number_format($price, 2, ',', '.') . " de saldo foi confirmada.",
                    'Financeiro',
                    'high',
                    ['buttons' => [['label' => 'Ver Extrato', 'url' => '/minha-conta/extrato', 'primary' => true]]]
                );

                return response()->json([
                    'success' => true,
                    'message' => 'Compra realizada com sucesso!',
                    'credits' => $package->credits,
                    'new_credits_balance' => $user->credits,
                    'new_wallet_balance' => (float)$wallet->available_balance
                ]);
            });
        } catch (\Exception $e) {
            Log::error("Erro na compra de créditos com saldo: " . $e->getMessage());
            return response()->json(['success' => false, 'error' => 'Erro interno ao processar a compra.'], 500);
        }
    }


    /**
     * Verifica status do pedido com Fallback Ativo de Polling
     * IMPORTANTE: PagBank retorna o status do PIX em charges[0].status, não na raiz
     */
    public function checkStatus($orderId)
    {
        $payment = CreditPayment::where('order_id', $orderId)->first();
        if (!$payment) return response()->json(['success' => false, 'error' => 'Não encontrado'], 404);

        $featureSlug = $payment->payment_data['feature_slug'] ?? null;
        $getToolBalance = function () use ($payment, $featureSlug) {
            if (!$featureSlug) return null;
            $toolCredit = UserFeatureCredit::where('user_id', $payment->user_id)->where('feature_slug', $featureSlug)->first();
            return $toolCredit ? (int)$toolCredit->credits : 0;
        };

        if ($payment->status === 'PAID') {
            return response()->json([
                'success' => true,
                'status' => 'PAID',
                'credits' => $payment->credits,
                'amount' => $payment->amount,
                'feature_slug' => $featureSlug,
                'tool_balance' => $getToolBalance(),
            ]);
        }

        // Se for um ID de simulação, não tentamos buscar no PagBank (evita travar o servidor single-threaded)
        if (str_starts_with($orderId, 'SIM_CRED_')) {
            Log::debug("Polling check ignorado por ser ID de simulação", ['order_id' => $orderId, 'status' => $payment->status]);
            return response()->json([
                'success' => true,
                'status' => $payment->status,
                'credits' => $payment->credits,
                'amount' => $payment->amount,
                'feature_slug' => $featureSlug,
                'tool_balance' => $getToolBalance(),
            ]);
        }

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->token,
                'Content-Type'  => 'application/json',
                'Accept'        => 'application/json',
                'x-api-version' => '4.0'
            ])->timeout(10)->get("{$this->apiUrl}/orders/{$orderId}");

            if ($response->successful()) {
                $data = $response->json();

                // ✅ Status do PIX está em charges[0].status (não na raiz do response)
                $remoteStatus = $data['charges'][0]['status'] ?? $data['status'] ?? null;

                Log::debug("Polling Fallback status check", [
                    'order_id' => $orderId,
                    'root_status' => $data['status'] ?? 'N/A',
                    'charge_status' => $data['charges'][0]['status'] ?? 'N/A',
                    'resolved_status' => $remoteStatus
                ]);

                if (in_array($remoteStatus, ['PAID', 'AUTHORIZED', 'COMPLETED'])) {
                    Log::info("Pagamento identificado via Fallback Ativo", [
                        'order_id' => $orderId,
                        'charge_status' => $remoteStatus
                    ]);
                    $this->fulfillPayment($payment, array_merge($data, ['polling_fallback' => true]));
                    return response()->json([
                        'success' => true,
                        'status' => 'PAID',
                        'credits' => $payment->credits,
                        'amount' => $payment->amount,
                        'feature_slug' => $featureSlug,
                        'tool_balance' => $getToolBalance(),
                    ]);
                }
            }
        } catch (\Exception $e) {
            Log::warning("Falha no Fallback Ativo: " . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'status' => $payment->status,
            'credits' => $payment->credits,
            'amount' => $payment->amount,
            'feature_slug' => $featureSlug,
            'tool_balance' => $getToolBalance(),
        ]);
    }

    /**
     * Lógica centralizada para conceder créditos após confirmação do pagamento
     */
    private function fulfillPayment($payment, $data)
    {
        if ($payment->status === 'PAID') return;

        DB::transaction(function () use ($payment, $data) {
            $payment->update([
                'status' => 'PAID',
                'paid_at' => now(),
                'payment_data' => array_merge($payment->payment_data ?? [], $data)
            ]);

            $user = $payment->user;
            $featureSlug = $payment->payment_data['feature_slug'] ?? null;

            if ($featureSlug) {
                // Recarga direcionada para ferramenta específica (ex: TopMídia)
                $toolCreditService = app(\App\Services\ToolCreditService::class);
                $toolCreditService->recharge(
                    $user,
                    $featureSlug,
                    (int) $payment->credits,
                    'pix',
                    [
                        'order_id' => $payment->order_id,
                        'payment_id' => $payment->id,
                        'amount_paid' => (float) $payment->amount,
                        'discount_percent' => $payment->payment_data['discount_percent'] ?? 0,
                        'discount_amount' => $payment->payment_data['discount_amount'] ?? 0,
                        'source' => isset($data['polling_fallback']) ? 'polling' : (isset($data['simulation']) ? 'simulation' : 'webhook'),
                    ]
                );

                Log::info("[CreditPaymentController] Créditos específicos creditados para ferramenta {$featureSlug}.", [
                    'user_id' => $user->id,
                    'credits' => $payment->credits,
                    'amount' => $payment->amount,
                ]);
            } else {
                // Recarga padrão para a conta geral do usuário
                $user->increment('credits', $payment->credits);
                $user->update(['credits_updated_at' => now()]);

                Transaction::create([
                    'user_id' => $user->id,
                    'type' => 'credit',
                    'category' => 'recharge',
                    'amount' => $payment->credits,
                    'description' => 'Recarga de ' . $payment->credits . ' créditos',
                    'metadata' => [
                        'payment_id' => $payment->id,
                        'order_id' => $payment->order_id,
                        'source' => isset($data['polling_fallback']) ? 'polling' : 'webhook'
                    ]
                ]);

                Log::info("Créditos concedidos.", [
                    'user_id' => $user->id,
                    'credits' => $payment->credits,
                    'source' => isset($data['polling_fallback']) ? 'polling' : 'webhook'
                ]);
            }

            // ✅ Disparo Multicanal: Notificação Interna, E-mail com Recibo Financeiro e Web Push
            \App\Services\NotificationService::notifyCreditRechargeSuccess(
                $user, 
                (float) $payment->amount, 
                (int) $payment->credits,
                $payment->order_id,
                $payment->payment_data['payment_method_id'] ?? $payment->payment_data['payment_type_id'] ?? 'PIX'
            );

            // Lógica de Indicação (Referral)
            $pagoCount = CreditPayment::where('user_id', $user->id)->where('status', 'PAID')->count();
            if ($pagoCount <= 1) {
                $referral = Referral::where('referred_user_id', $user->id)
                    ->where('credits_awarded', false)
                    ->where('expires_at', '>', now())
                    ->orderBy('created_at', 'desc')->first();

                if ($referral) {
                    $referrer = User::find($referral->referrer_id);
                    if ($referrer) {
                        $referrer->increment('credits', 2);
                        $referrer->update(['credits_updated_at' => now()]);
                        $referral->update(['credits_awarded' => true]);
                        Transaction::create([
                            'user_id' => $referrer->id,
                            'type' => 'credit',
                            'category' => 'recharge',
                            'amount' => 2,
                            'description' => 'Bônus por indicação de amigo'
                        ]);

                        // ✅ Notificação de Bônus de Indicação
                        \App\Services\NotificationService::notify(
                            $referrer,
                            'referral.bonus',
                            'Bônus de Indicação! 🎁',
                            "Você recebeu 2 créditos de bônus porque seu amigo {$user->name} acabou de fazer a primeira compra.",
                            'Financeiro',
                            'medium',
                            ['buttons' => [['label' => 'Ver Extrato', 'url' => '/minha-conta/extrato', 'primary' => true]]]
                        );
                    }
                }
            }
        });
    }

    /**
     * Simula um pagamento para fins de teste em ambiente sandbox
     */
    private function simulatePayment(string $title, int $credits, float $amount, $user, string $referenceId, array $extraData = [])
    {
        Log::info("Iniciando simulação de pagamento de créditos...", [
            'title' => $title,
            'credits' => $credits,
            'amount' => $amount,
            'user' => $user->email,
            'reference' => $referenceId
        ]);

        $orderId = 'SIM_CRED_' . time();
        $qrCode = "00020101021226890014br.gov.bcb.pix2567pix-qrcode.pagseguro.com.br/v2/5dcb865a-4469-4b9b-a11c-80fe435a6b325204000053039865404" . number_format($amount, 2, '', '') . "5802BR5925EMPRESA DE TESTE PAGSEGUR6009SAO PAULO62070503***6304309F";

        $data = array_merge([
            'id' => $orderId,
            'reference_id' => $referenceId,
            'status' => 'PENDING',
            'is_simulation' => true,
            'title' => $title,
        ], $extraData);

        try {
            CreditPayment::create([
                'user_id' => $user->id,
                'reference_id' => $referenceId,
                'order_id' => $orderId,
                'amount' => $amount,
                'credits' => $credits,
                'status' => 'PENDING',
                'payment_data' => $data
            ]);

            Log::info("Pedido de simulação criado com ID: " . $orderId);

            return response()->json([
                'success' => true,
                'qr_code' => $qrCode,
                'id' => $orderId,
                'order_id' => $orderId,
                'copy_paste' => $qrCode,
                'amount' => $amount,
                'credits' => $credits,
                'is_simulation' => true,
            ]);
        } catch (\Exception $e) {
            Log::error("Erro ao criar pedido de simulação: " . $e->getMessage());
            return response()->json(['success' => false, 'error' => 'Erro interno ao gerar simulação'], 500);
        }
    }

    /**
     * Simula a confirmação de sucesso de um pagamento (Apenas em modo Simulação)
     */
    public function simulateSuccess($orderId)
    {
        if (app()->environment('production') || !$this->simulationMode) {
            Log::warning("Tentativa de simulação de sucesso com modo simulação desativado ou em produção.", ['order_id' => $orderId]);
            return response()->json(['success' => false, 'error' => 'Modo simulação indisponível no ambiente de produção.'], 403);
        }

        $payment = CreditPayment::where('order_id', $orderId)->first();
        
        if (!$payment) {
            return response()->json(['success' => false, 'error' => 'Pedido não encontrado.'], 404);
        }

        if ($payment->status === 'PAID') {
            return response()->json(['success' => true, 'message' => 'Este pedido já foi processado e pago.']);
        }

        try {
            Log::info("Simulando aprovação de pagamento de créditos", ['order_id' => $orderId, 'payment_id' => $payment->id]);
            
            $this->fulfillPayment($payment, [
                'status' => 'PAID',
                'id' => $orderId,
                'simulation' => true,
                'simulated_at' => now()->toIso8601String()
            ]);

            $newBalance = $payment->user->fresh()->credits;
            $featureSlug = $payment->payment_data['feature_slug'] ?? null;
            $toolBalance = null;
            if ($featureSlug) {
                $toolCredit = UserFeatureCredit::where('user_id', $payment->user_id)->where('feature_slug', $featureSlug)->first();
                $toolBalance = $toolCredit ? (int)$toolCredit->credits : 0;
            }

            return response()->json([
                'success' => true,
                'message' => 'Pagamento simulado com sucesso!',
                'credits' => $payment->credits,
                'new_balance' => $newBalance,
                'tool_balance' => $toolBalance,
                'feature_slug' => $featureSlug,
            ]);
        } catch (\Exception $e) {
            Log::error("Erro na simulação de sucesso: " . $e->getMessage());
            return response()->json(['success' => false, 'error' => 'Erro interno ao simular processamento.'], 500);
        }
    }
}
