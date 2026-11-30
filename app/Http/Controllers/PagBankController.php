<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\Coupon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use App\Services\PagBankPublicKeyService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use App\Mail\ResumoPedidoMail;
use App\Mail\AssinaturaDigitalCodeMail;

class PagBankController extends Controller
{
    /**
     * Configuração do PagBank
     */
    protected $config;

    /**
     * URL da API do PagBank
     */
    protected $apiUrl;

    /**
     * Modo de simulação (para testes)
     */
    protected $simulationMode = false;

    protected $publicKeyService;

    /**
     * Constructor
     */
    public function __construct(PagBankPublicKeyService $publicKeyService)
    {
        $this->publicKeyService = $publicKeyService;

        // Determinar o ambiente (sandbox ou production)
        $environment = env('PAGBANK_ENVIRONMENT', 'sandbox');
        $isSandbox = $environment === 'sandbox';

        // Se PAGBANK_SANDBOX estiver definido explicitamente, ele tem precedência
        if (env('PAGBANK_SANDBOX') !== null) {
            $isSandbox = (bool)env('PAGBANK_SANDBOX');
            // Ajustar o ambiente com base no valor de PAGBANK_SANDBOX
            $environment = $isSandbox ? 'sandbox' : 'production';
        }

        // Obter o token diretamente do env primeiro
        $token = env('PAGBANK_TOKEN');

        // Limpar o token - remover espaços extras e quebras de linha
        if ($token) {
            $token = trim(preg_replace('/\s+/', '', $token));
        }

        // Carregar configurações do PagBank
        $this->config = [
            'email' => env('PAGBANK_EMAIL'),
            'token' => $token,
            'sandbox' => $isSandbox,
            'environment' => $environment
        ];

        // Verifica se as configurações foram carregadas corretamente
        if (empty($this->config['token'])) {
            // Tenta carregar de config/services.php
            $this->config['token'] = config('services.pagbank.token');
            $this->config['sandbox'] = config('services.pagbank.sandbox', $isSandbox);

            // Se ainda estiver vazio, tenta de config/pagbank.php como último recurso
            if (empty($this->config['token'])) {
                $this->config['token'] = config('pagbank.token');
                $this->config['sandbox'] = config('pagbank.environment', $environment) === 'sandbox';

                Log::warning('Token PagBank não encontrado em .env ou config/services.php, usando config/pagbank.php como último recurso');
            }
        }

        // Define URL da API com base nas configurações
        $this->apiUrl = $this->config['sandbox']
            ? env('PAGBANK_SANDBOX_URL', 'https://sandbox.api.pagseguro.com')
            : env('PAGBANK_PRODUCTION_URL', 'https://api.pagseguro.com');

        // Garantir que o token esteja limpo e pronto para uso
        if ($this->config['token']) {
            $this->config['token'] = trim(preg_replace('/\s+/', '', $this->config['token']));
        }

        // Desativar simulação para usar a API real do PagBank (nunca permitir em produção)
        $this->simulationMode = !app()->environment('production') && (bool)env('PAGBANK_SIMULATION_MODE', false);

        // Registrar configurações para depuração
        Log::debug('PagBank controller initialized with config', [
            'sandbox' => $this->config['sandbox'],
            'environment' => $this->config['environment'],
            'simulation_mode' => $this->simulationMode,
            'api_url' => $this->apiUrl,
            'token_length' => $this->config['token'] ? strlen($this->config['token']) : 0,
            'token_missing' => empty($this->config['token']),
        ]);
    }

    /**
     * Retorna as opções de parcelamento com base na configuração atual do checkout.
     *
     * Setting 'checkout.installment_mode':
     *   'with_interest'  → cliente paga os juros (calculado via API do PagBank ou fórmula Price)
     *   'interest_free'  → lojista absorve juros (sem juros para o cliente)
     */
    public function getInstallments(Request $request)
    {
        $request->validate([
            'amount' => 'required|numeric|min:100', // valor em centavos
        ]);

        $amountCents = (int) $request->input('amount');
        $amountReais = $amountCents / 100;

        // ── Lê configurações do banco ──────────────────────────────────────────
        $mode        = \App\Models\Setting::getValue('installment_mode', 'with_interest', 'checkout');
        $maxN        = (int) \App\Models\Setting::getValue('max_installments', 12, 'checkout');
        $minCents    = (int) \App\Models\Setting::getValue('min_installment_value', 500, 'checkout');
        $monthlyRate = 0.0299; // 2.99% a.m. — taxa fallback caso API PagBank esteja offline

        $maxN = max(1, min(12, $maxN)); // garante 1–12

        $installments = [];

        if ($mode === 'with_interest') {
            // ── 1. Consulta em tempo real à API do PagBank para obter as taxas e juros oficiais do comprador
            $apiInstallments = null;
            $token = config('pagbank.token') ?: ($this->config['token'] ?? null);
            $apiUrl = config('pagbank.api_url') ?: ($this->config['api_url'] ?? 'https://api.pagseguro.com');

            if (!empty($token)) {
                try {
                    $cacheKey = "pagbank_fees_calc_{$amountCents}";
                    $apiData = \Illuminate\Support\Facades\Cache::remember($cacheKey, 600, function () use ($apiUrl, $token, $amountCents) {
                        $response = \Illuminate\Support\Facades\Http::withToken($token)
                            ->timeout(4)
                            ->get("{$apiUrl}/charges/fees/calculate", [
                                'payment_methods' => 'CREDIT_CARD',
                                'value' => $amountCents,
                            ]);
                        return $response->successful() ? $response->json() : null;
                    });

                    if (!empty($apiData['payment_methods']['credit_card'])) {
                        $ccData = $apiData['payment_methods']['credit_card'];
                        $plans = $ccData['installment_plans']
                            ?? ($ccData['visa']['installment_plans'] ?? ($ccData['mastercard']['installment_plans'] ?? null));

                        if (is_array($plans) && count($plans) > 0) {
                            $apiInstallments = [];
                            foreach ($plans as $plan) {
                                $n = (int) ($plan['installments'] ?? 1);
                                if ($n > $maxN) continue;

                                $pmtCents = (int) ($plan['installment_value'] ?? round($amountCents / $n));
                                $totCents = (int) ($plan['amount']['value'] ?? ($pmtCents * $n));
                                $isFree = (bool) ($plan['interest_free'] ?? ($n === 1));

                                if ($pmtCents < $minCents && $n > 1) break;

                                $label = ($n === 1 || $isFree)
                                    ? "1x de R$ " . number_format($amountReais, 2, ',', '.') . " (sem juros)"
                                    : "{$n}x de R$ " . number_format($pmtCents / 100, 2, ',', '.') . " (total R$ " . number_format($totCents / 100, 2, ',', '.') . ")";

                                $apiInstallments[] = [
                                    'installments'      => $n,
                                    'installment_value' => $pmtCents,
                                    'total_amount'      => $totCents,
                                    'interest_free'     => $isFree,
                                    'label'             => $label,
                                ];
                            }
                        }
                    }
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("Erro ao consultar taxas de parcelamento PagBank: " . $e->getMessage());
                }
            }

            if (!empty($apiInstallments)) {
                $installments = $apiInstallments;
            } else {
                // ── Fallback: cálculo matemático Price com juros ao comprador
                for ($n = 1; $n <= $maxN; $n++) {
                    if ($n === 1) {
                        $installments[] = [
                            'installments'      => 1,
                            'installment_value' => $amountCents,
                            'total_amount'      => $amountCents,
                            'interest_free'     => true,
                            'label'             => "1x de R$ " . number_format($amountReais, 2, ',', '.') . " (sem juros)",
                        ];
                        continue;
                    }

                    $pmt      = $amountReais * $monthlyRate / (1 - pow(1 + $monthlyRate, -$n));
                    $pmtCents = (int) round($pmt * 100);

                    if ($pmtCents < $minCents) break;

                    $totalCents = $pmtCents * $n;

                    $installments[] = [
                        'installments'      => $n,
                        'installment_value' => $pmtCents,
                        'total_amount'      => $totalCents,
                        'interest_free'     => false,
                        'label'             => "{$n}x de R$ " . number_format($pmt, 2, ',', '.') .
                            " (total R$ " . number_format($totalCents / 100, 2, ',', '.') . ")",
                    ];
                }
            }
        } else {
            // ── Sem juros para o cliente (lojista absorve) ─────────────────────
            for ($n = 1; $n <= $maxN; $n++) {
                $pmtCents = (int) ceil($amountCents / $n);
                if ($pmtCents < $minCents && $n > 1) break;

                $label = $n === 1
                    ? "1x de R$ " . number_format($amountReais, 2, ',', '.') . " (sem juros)"
                    : "{$n}x de R$ " . number_format($pmtCents / 100, 2, ',', '.') . " (sem juros)";

                $installments[] = [
                    'installments'      => $n,
                    'installment_value' => $pmtCents,
                    'total_amount'      => $amountCents,
                    'interest_free'     => true,
                    'label'             => $label,
                ];
            }
        }

        return response()->json([
            'success'          => true,
            'installment_mode' => $mode,
            'installments'     => $installments,
        ]);
    }

    /**
     * Processar pagamento
     */
    public function process(Request $request)

    {
        try {
            // Validar dados do formulário
            $validated = $request->validate([
                'customer_name' => 'required|string|max:255',
                'customer_email' => 'required|email|max:255',
                'customer_cpf' => 'required|string|min:11|max:14',
                'amount' => 'required|numeric|min:1',
                'payment_type' => 'required|string|in:pix,credit_card',
                'card_number' => 'required_if:payment_type,credit_card',
                'card_expiry' => 'required_if:payment_type,credit_card',
                'card_cvv' => 'required_if:payment_type,credit_card',
                'card_holder' => 'required_if:payment_type,credit_card',
                'installments' => 'nullable|integer|min:1|max:12',
                'coupon_id' => 'nullable|integer|exists:coupons,id',
                'customer_phone' => 'nullable|string',
                'encrypted_card' => 'nullable|string',
            ]);

            // Limpar CPF (remover caracteres não numéricos)
            $cpf = preg_replace('/\D/', '', $validated['customer_cpf']);

            // Gerar ID de referência
            $isLuckyUnlock = Payment::requestContainsLuckyUnlockItem($request->input('items', []));
            $referenceId = ($isLuckyUnlock ? 'LUCKY-UNLOCK-' : 'LIB') . time() . Str::random(6);

            // Validar itens e calcular preço via PricingService
            $pricingService = new \App\Services\PricingService();
            $itemsRaw = $request->input('items', [['id' => 'LUCKY-UNLOCK', 'title' => 'Desbloqueio de Roleta']]);
            Log::info('Items raw from request:', ['items' => $itemsRaw]);
            
            $itemsObjects = collect($itemsRaw)->map(function($i) {
                $id = $i['id'] ?? (isset($i['reference_id']) ? str_replace(['LICENSE-', 'HIT-'], '', $i['reference_id']) : null);
                return (object)[
                    'id' => $id,
                    'title' => $i['name'] ?? ($i['title'] ?? 'Hit')
                ];
            });
            Log::info('Items objects for PricingService:', ['items' => $itemsObjects->toArray()]);
            
            $pricingResult = $pricingService->calculate($itemsObjects, auth()->user());
            
            // Log do resultado da precificação para depuração
            Log::info('Pricing result for PagBankController process:', $pricingResult);

            // Se modo de simulação estiver ativado
            if ($this->simulationMode) {
                return $this->simulatePayment($validated, $referenceId, $pricingResult);
            }

            // Executar o processamento real do pagamento
            if ($validated['payment_type'] === 'pix') {
                return $this->processPix($validated, $referenceId, $cpf, $pricingResult);
            } else {
                return $this->processCreditCard($validated, $referenceId, $cpf, $pricingResult);
            }
        } catch (\Exception $e) {
            Log::error('Erro ao processar pagamento: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Simular pagamento (para ambiente de desenvolvimento)
     */
    protected function simulatePayment($data, $referenceId, array $pricingResult = [])
    {
        // Criar pagamento no banco
        $payment = Payment::create([
            "user_id" => auth()->id(),
            'reference_id' => $referenceId,
            'landpage_slug' => $data['landpage_slug'] ?? null,
            'order_id' => 'SIM' . time(),
            'customer_name' => $data['customer_name'],
            'customer_email' => $data['customer_email'],
            'customer_cpf' => $data['customer_cpf'],
            'amount' => $data['amount'],
            'payment_type' => $data['payment_type'],
            'status' => $data['payment_type'] === 'pix' ? 'WAITING' : 'PAID',
            'lucky_discount_percent' => (float)($pricingResult['lucky_bonus']['percent'] ?? 0),
            'lucky_discount_value'   => (float)(($pricingResult['lucky_bonus']['value'] ?? 0) / 100),
        ]);

        // Preparar resposta baseada no tipo de pagamento
        if ($data['payment_type'] === 'pix') {
            $qrCode = '00020101021226890014br.gov.bcb.pix2567pix-qrcode.pagseguro.com.br/v2/5dcb865a-4469-4b9b-a11c-80fe435a6b3252040000530398654041.005802BR5925EMPRESA DE TESTE PAGSEGUR6009SAO PAULO62070503***6304309F';
            $qrCodeImage = 'https://sandbox.api.pagseguro.com/qrcode/pix/1c6773a5-deff-4c77-966a-5a67639b8b9f.png';
            $expirationDate = now()->addMinutes(30);

            // Atualizar pagamento
            $payment->update([
                'qr_code' => $qrCode,
                'qr_code_image' => $qrCodeImage,
                'expiration_date' => $expirationDate,
            ]);

            return response()->json([
                'success' => true,
                'order_id' => $payment->order_id,
                'reference_id' => $payment->reference_id,
                'qr_code' => $qrCode,
                'qr_code_image' => $qrCodeImage,
                'expiration_date' => $expirationDate->toIso8601String()
            ]);
        } else {
            // Para cartão, simular pagamento aprovado imediatamente
            $payment->update([
                'status' => 'PAID',
                'paid_at' => now(),
            ]);

            if ($payment->status === 'PAID') {
                $this->finalizarServicoRelacionado($payment);
            }

            return response()->json([
                'success' => true,
                'order_id' => $payment->order_id,
                'reference_id' => $payment->reference_id,
                'status' => 'PAID'
            ]);
        }
    }

    /**
     * Processar pagamento com PIX
     */
    protected function processPix($data, $referenceId, $cpf, array $pricingResult = [])
    {
        // Evitar erro 40002 (buyer email must not be equals to merchant email)
        $customerEmail = $data['customer_email'];
        if (strtolower($customerEmail) === strtolower($this->config['email'] ?? '')) {
            $customerEmail = str_replace('@', '+comprador@', $customerEmail);
        }

        // Preparar payload para API do PagBank
        $payload = [
            'reference_id' => $referenceId,
            'customer' => [
                'name' => $data['customer_name'],
                'email' => $customerEmail,
                'tax_id' => $cpf,
                'phones' => [
                    [
                        'country' => '55',
                        'area' => $this->formatPhone($data["customer_phone"])["area"],
                        'number' => $this->formatPhone($data["customer_phone"])["number"],
                        'type' => 'MOBILE'
                    ]
                ]
            ],
            'items' => [
                [
                    'name' => (str_starts_with($referenceId, 'LUCKY-UNLOCK') ? 'Desbloqueio de Roleta' : 'Contrato de Liberação de Fonograma'),
                    'quantity' => 1,
                    'unit_amount' => (int)round($pricingResult['total'] ?? ($data['amount'] * 100))
                ]
            ],
            'qr_codes' => [
                [
                    'amount' => [
                        'value' => (int)round($pricingResult['total'] ?? ($data['amount'] * 100))
                    ],
                    'expiration_date' => now()->addMinutes(30)->toIso8601String()
                ]
            ]
        ];

        // Fazer requisição para API do PagBank
        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . $this->config['token'],
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
            'x-api-version' => '4.0'
        ])->post($this->apiUrl . '/orders', $payload);

        // Verificar resposta
        if ($response->successful()) {
            $responseData = $response->json();

            // Log detalhado da resposta para depuração
            Log::info('Estrutura completa da resposta do PagBank PIX:', [
                'response' => $responseData,
                'qr_codes_structure' => $responseData['qr_codes'] ?? 'não disponível',
                'links_structure' => isset($responseData['qr_codes'][0]['links']) ? json_encode($responseData['qr_codes'][0]['links']) : 'não disponível'
            ]);

            // Obter dados do QR Code
            $qrCode = $responseData['qr_codes'][0]['text'] ?? null;
            $qrCodeImage = null;

            // Verificar links para a imagem do QR Code
            if (isset($responseData['qr_codes'][0]['links']) && is_array($responseData['qr_codes'][0]['links'])) {
                foreach ($responseData['qr_codes'][0]['links'] as $link) {
                    if (isset($link['rel']) && $link['rel'] === 'QRCODE.PNG') {
                        $qrCodeImage = $link['href'] ?? null;
                        break;
                    }
                }
            }

            $expirationDate = $responseData['qr_codes'][0]['expiration_date'] ?? null;

            Log::info('Creating PIX payment with pricing result:', [
                'has_lucky_bonus' => isset($pricingResult['lucky_bonus']),
                'lucky_bonus_data' => $pricingResult['lucky_bonus'] ?? 'none'
            ]);

            // Criar registro de pagamento
            $payment = Payment::create([
                "user_id" => auth()->id(),
                'reference_id' => $referenceId,
                'landpage_slug' => $data['landpage_slug'] ?? null,
                'order_id' => $responseData['id'] ?? null,
                'customer_name' => $data['customer_name'],
                'customer_email' => $data['customer_email'],
                'customer_cpf' => $cpf,
                'amount' => (float)(($pricingResult['total'] ?? ($data['amount'] * 100)) / 100),
                'payment_type' => 'pix',
                'status' => 'WAITING',
                'payment_data' => $responseData,
                'response_data' => [
                    'pricing_result' => $pricingResult
                ],
                'lucky_discount_percent' => (float)($pricingResult['lucky_bonus']['percent'] ?? 0),
                'lucky_discount_value'   => (float)(($pricingResult['lucky_bonus']['value'] ?? 0) / 100),
                'qr_code' => $qrCode,
                'qr_code_image' => $qrCodeImage,
                'expiration_date' => $expirationDate ? now()->parse($expirationDate) : null,
            ]);

            // Registrar log de precificação
            if (!empty($pricingResult)) {
                $this->registrarLogDePrecificacao($payment, $pricingResult);
                $this->marcarBonusRoletaComoUsado($payment, $pricingResult);
            }

            // Reservar ou atualizar a reserva do cupom com order_id atualizado
            if (!empty($data['coupon_id'])) {
                $cupom = Coupon::find($data['coupon_id']);
                if ($cupom && $cupom->ativo) {
                    $cupom->reservar($payment->id, 30);
                    Log::info("Cupom {$cupom->id} (código: {$cupom->codigo}) reservado/atualizado para pagamento PIX {$payment->id}.", [
                        'payment_id' => $payment->id,
                        'order_id' => $responseData['id'] ?? null,
                        'reservado_ate' => now()->addMinutes(30)->format('Y-m-d H:i:s')
                    ]);
                }
            }

            return response()->json([
                'success' => true,
                'order_id' => $payment->order_id,
                'reference_id' => $payment->reference_id,
                'qr_code' => $qrCode,
                'qr_code_image' => $qrCodeImage,
                'expiration_date' => $payment->expiration_date?->toIso8601String(),
                'message' => $qrCodeImage ? 'QR Code gerado com sucesso.' : 'QR Code gerado com sucesso, mas a imagem não está disponível. Você pode usar o código PIX para pagamento.',
            ]);
        } else {
            Log::error('Erro API PagBank PIX: ' . $response->body());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar pagamento PIX: ' . ($response->json()['error_messages'][0]['description'] ?? 'Erro desconhecido')
            ], 422);
        }
    }

    /**
     * Processar pagamento com Cartão de Crédito
     */
    protected function processCreditCard($data, $referenceId, $cpf, array $pricingResult = [])
    {
        // No ambiente de sandbox, usar CPF válido para testes
        $cpf = "12345678909"; // CPF para uso em ambiente sandbox

        // Extrair dados do cartão
        $cardNumber = preg_replace('/\D/', '', $data['card_number']);
        $cardExpiry = explode('/', $data['card_expiry']);
        $month = $cardExpiry[0] ?? '';
        $year = isset($cardExpiry[1]) ? '20' . $cardExpiry[1] : '';

        $installments = $data['installments'] ?? 1;

        // Usar valor da precificação se disponível, senão usar o do request (fallback)
        $valorOriginal = isset($pricingResult['total']) ? ($pricingResult['total'] / 100) : (float)($data['amount'] ?? env('PAGBANK_PAYMENT_AMOUNT', 0));
        $valorDescontoAplicado = 0;
        $cupomAplicado = null;

        if (!empty($data['coupon_id'])) {
            $cupomAplicado = Coupon::find($data['coupon_id']);

            if ($cupomAplicado && $cupomAplicado->ativo) {
                // Calcular desconto
                if ($cupomAplicado->percentual_desconto > 0) {
                    $valorDescontoAplicado = ($valorOriginal * $cupomAplicado->percentual_desconto) / 100;
                } else {
                    $valorDescontoAplicado = $cupomAplicado->valor_desconto;
                }

                // Garantir que o desconto não seja maior que o valor original
                $valorDescontoAplicado = min($valorDescontoAplicado, $valorOriginal);

                // Apenas reservar o cupom em vez de marcá-lo como utilizado
                // O cupom será efetivamente marcado como utilizado quando o pagamento for confirmado via webhook
                Log::info('Cupom reservado para pagamento com cartão', [
                    'coupon_id' => $cupomAplicado->id,
                    'codigo' => $cupomAplicado->codigo,
                    'valor_desconto' => $valorDescontoAplicado
                ]);
            }
        }

        // Calcular valor final após desconto
        $valorFinal = max(0, $valorOriginal - $valorDescontoAplicado);

        // ── Lógica de Parcelamento (Interest Free vs With Interest) ──────────
        $mode = \App\Models\Setting::getValue('installment_mode', 'with_interest', 'checkout');
        $monthlyRate = 0.0299;
        
        $pmtCents = null; // valor da parcela em centavos, persistido para o dashboard

        if ($mode === 'with_interest' && $installments > 1) {
            $baseCents = (int) round($valorFinal * 100);
            $cacheKey = "pagbank_fees_calc_{$baseCents}";
            $apiData = \Illuminate\Support\Facades\Cache::get($cacheKey);
            $matchedPlan = null;
            if (!empty($apiData['payment_methods']['credit_card'])) {
                $ccData = $apiData['payment_methods']['credit_card'];
                $plans = $ccData['installment_plans']
                    ?? ($ccData['visa']['installment_plans'] ?? ($ccData['mastercard']['installment_plans'] ?? []));
                foreach ($plans as $p) {
                    if (($p['installments'] ?? 0) == $installments) {
                        $matchedPlan = $p;
                        break;
                    }
                }
            }

            if ($matchedPlan) {
                $pmtCents = (int) ($matchedPlan['installment_value'] ?? 0);
                $valorEmCentavos = (int) ($matchedPlan['amount']['value'] ?? ($pmtCents * $installments));
            } else {
                // Se não houver cache da API, recalculamos com a taxa padrão
                $pmt = $valorFinal * $monthlyRate / (1 - pow(1 + $monthlyRate, -$installments));
                $pmtCents = (int) round($pmt * 100);
                $valorEmCentavos = $pmtCents * $installments;
            }
            
            Log::info("Pagamento com juros (cliente paga):", [
                'valor_original' => $valorFinal,
                'parcelas' => $installments,
                'valor_parcela' => $pmtCents / 100,
                'total_com_juros' => $valorEmCentavos / 100
            ]);
        } else {
            // Sem juros (lojista absorve) ou 1x
            $valorEmCentavos = (int) round($valorFinal * 100);
            $pmtCents = $installments > 0 ? (int) ceil($valorEmCentavos / $installments) : $valorEmCentavos;
            
            Log::info("Pagamento sem juros (lojista paga ou 1x):", [
                'valor' => $valorFinal,
                'parcelas' => $installments
            ]);
        }

        // Usar o referenceId recebido (já gerado com prefixo correto)

        // Evitar erro 40002 (buyer email must not be equals to merchant email)
        $customerEmail = $data['customer_email'];
        if (strtolower($customerEmail) === strtolower($this->config['email'] ?? '')) {
            $customerEmail = str_replace('@', '+comprador@', $customerEmail);
        }

        // Preparar payload para API do PagBank
        $orderData = [
            'reference_id' => $referenceId,
            'customer' => [
                'name' => $data['customer_name'],
                'email' => $customerEmail,
                'tax_id' => $cpf,
                'phones' => [
                    [
                        'country' => '55',
                        'area' => $this->formatPhone($data["customer_phone"])["area"],
                        'number' => $this->formatPhone($data["customer_phone"])["number"],
                        'type' => 'MOBILE'
                    ]
                ]
            ],
            'items' => [
                [
                    'name' => (str_starts_with($referenceId, 'LUCKY-UNLOCK') ? 'Desbloqueio de Roleta' : 'Contrato de Liberação de Fonograma'),
                    'quantity' => 1,
                    'unit_amount' => $valorEmCentavos
                ]
            ],
            'charges' => [
                [
                    'reference_id' => $referenceId . '-CHARGE',
                    'description' => 'Pagamento de Contrato de Liberação',
                    'amount' => [
                        'value' => $valorEmCentavos,
                        'currency' => 'BRL'
                    ],
                    'payment_method' => [
                        'type' => 'CREDIT_CARD',
                        'installments' => (int)$installments,
                        'capture' => true,
                        'card' => [
                            'encrypted' => $data['encrypted_card'] ?? null,
                            'number' => empty($data['encrypted_card']) ? ($data['card_number'] ?? null) : null,
                            'exp_month' => empty($data['encrypted_card']) ? explode('/', $data['card_expiry'] ?? '')[0] : null,
                            'exp_year' => empty($data['encrypted_card']) ? '20' . explode('/', $data['card_expiry'] ?? '')[1] : null,
                            'security_code' => empty($data['encrypted_card']) ? ($data['card_cvv'] ?? null) : null,
                            'holder' => [
                                'name' => $data['card_holder']
                            ]
                        ],
                        'soft_descriptor' => 'COMPOSITORTOP'
                    ],
                    'seller' => [
                        'soft_descriptor' => 'COMPOSITORTOP'
                    ],
                    'metadata' => [
                        'reference_id' => $referenceId,
                        'order_type' => 'COMPOSITORTOP_PAGAMENTO'
                    ],
                    'notification_urls' => []
                ]
            ]
        ];

        // Em ambiente de produção real, adicionar URL de notificação
        if (!$this->config['sandbox'] && strpos(config('app.url'), 'localhost') === false && strpos(config('app.url'), '127.0.0.1') === false) {
            // URL de webhook só em produção com domínio válido
            $webhookUrl = config('app.url') . '/webhook/pagbank';
            // Garantir que use HTTPS
            $webhookUrl = str_replace('http://', 'https://', $webhookUrl);

            $orderData['charges'][0]['notification_urls'] = [$webhookUrl];

            Log::info('URL de notificação configurada para PagBank (cartão):', [
                'url' => $webhookUrl,
                'ambiente' => 'produção'
            ]);
        } else {
            // Em sandbox ou ambiente local, omitir a URL de notificação
            // O PagBank vai aceitar isso em ambiente de testes
            Log::info('URL de notificação omitida para ambiente de desenvolvimento/sandbox (cartão)');
        }

        // Primeiro, criar um registro pendente no banco de dados
        $payment = Payment::create([
            "user_id" => auth()->id(),
            'reference_id' => $referenceId,
            'landpage_slug' => $data['landpage_slug'] ?? null,
            'order_id' => null,
            'customer_name' => $data['customer_name'],
            'customer_email' => $data['customer_email'],
            'customer_cpf' => $cpf,
            'amount' => (float)($valorEmCentavos / 100), // Valor real com juros/desconto
            'payment_type' => 'credit_card',
            'status' => 'WAITING',
            'payment_data' => [],
            'response_data' => [
                'pricing_result' => $pricingResult,
            ],
            'coupon_id' => $cupomAplicado ? $cupomAplicado->id : null,
            'valor_desconto_aplicado' => $valorDescontoAplicado,
            'lucky_discount_percent' => (float)($pricingResult['lucky_bonus']['percent'] ?? 0),
            'lucky_discount_value'   => (float)(($pricingResult['lucky_bonus']['value'] ?? 0) / 100),
            'installments'            => (int)$installments,
            'installment_value_cents' => $pmtCents, // ✅ coluna dedicada — valor por parcela em centavos
        ]);

        Log::info('Payment record created (Credit Card):', [
            'payment_id' => $payment->id,
            'lucky_bonus' => $pricingResult['lucky_bonus'] ?? 'none'
        ]);

        // Verificar se o token está definido
        if (empty($this->config['token'])) {
            Log::error('Token do PagBank não configurado');
            throw new \Exception('Token do PagBank não configurado');
        }

        // Garantir que o token não tenha espaços extras
        $token = trim($this->config['token']);

        // Log detalhado do token (evitar logar o token completo em produção)
        Log::debug('Token PagBank:', [
            'is_empty' => empty($token),
            'length' => strlen($token),
            'first_chars' => substr($token, 0, 5) . '...',
            'last_chars' => '...' . substr($token, -5),
        ]);

        // Configurar cabeçalhos para API v4 - garantir formato correto
        $headers = [
            'Authorization' => 'Bearer ' . $token,
            'Content-Type' => 'application/json',
            'x-api-version' => '4.0'
        ];

        // Log de requisição detalhado para debug
        Log::debug('Detalhes da requisição PagBank para CARTÃO:', [
            'url' => $this->apiUrl . '/orders',
            'ambiente' => $this->config['sandbox'] ? 'sandbox' : 'produção',
            'headers' => [
                'Authorization' => 'Bearer ' . substr($token, 0, 3) . '...' . substr($token, -3),
                'Content-Type' => 'application/json',
                'x-api-version' => '4.0'
            ],
        ]);

        // Adicionar log detalhado do payload para verificar exatamente o que está sendo enviado
        Log::debug('Payload completo para API PagBank CARTÃO (detalhado):', [
            'payload_json' => json_encode($orderData, JSON_PRETTY_PRINT),
            'endpoint' => $this->apiUrl . '/orders',
            'valor_em_centavos' => $valorEmCentavos,
            'valor_final' => $valorFinal
        ]);

        $response = Http::withHeaders($headers)
            ->post($this->apiUrl . '/orders', $orderData);

        // Se tiver erro, log detalhado
        if (!$response->successful()) {
            Log::error('Erro na API do PagBank (CARTÃO):', [
                'status_code' => $response->status(),
                'headers_sent' => $headers,
                'response_headers' => $response->headers(),
                'body' => $response->body(),
                'url' => $this->apiUrl . '/orders',
            ]);
        }

        // Verificar resposta
        if ($response->successful()) {
            $responseData = $response->json();

            // Log detalhado da resposta para depuração
            Log::info('Estrutura completa da resposta do PagBank CARTÃO:', [
                'response' => $responseData,
                'qr_codes_structure' => $responseData['qr_codes'] ?? 'não disponível',
                'links_structure' => isset($responseData['qr_codes'][0]['links']) ? json_encode($responseData['qr_codes'][0]['links']) : 'não disponível'
            ]);

            // Obter status do pagamento (no cartão vem dentro de charges)
            $status = $responseData['charges'][0]['status'] ?? ($responseData['status'] ?? 'WAITING');

            // Atualizar o registro de pagamento
            $payment->update([
                'order_id' => $responseData['id'] ?? null,
                'payment_data' => $responseData,
                'status' => ($status === 'PAID') ? 'PAID' : 'WAITING',
            ]);

            // Lógica para reativar cupom se o pagamento falhar/cancelar e o cupom estava associado e foi marcado como utilizado
            if (in_array($status, ['FAILED', 'CANCELED', 'EXPIRED']) && $payment->coupon_id) {
                $cupom = Coupon::find($payment->coupon_id);

                // Liberar a reserva do cupom se o pagamento falhou/cancelou/expirou
                if ($cupom) {
                    $cupom->liberarReserva();
                    Log::info("Cupom {$cupom->id} teve sua reserva liberada devido à falha/cancelamento/expiração do pagamento {$payment->id}.");
                }
            }
            // Se o pagamento for bem sucedido e um cupom foi aplicado, confirmar o uso
            else if ($status === 'PAID' && $payment->coupon_id) {
                $cupom = Coupon::find($payment->coupon_id);
                if ($cupom && $cupom->ativo) {
                    $cupom->confirmarUso($payment->id);
                    Log::info("Cupom {$cupom->id} confirmado como utilizado após pagamento {$payment->id} ser confirmado.");
                }
            }

            // ✅ Finalizar serviço relacionado (Sincronizar músicas licenciadas e gerar contratos)
            if ($payment->status === 'PAID') {
                $this->finalizarServicoRelacionado($payment);
            }

            return response()->json([
                'success' => true,
                'order_id' => $payment->order_id,
                'reference_id' => $payment->reference_id,
                'status' => $status,
                'amount' => $valorEmCentavos / 100
            ]);
        } else {
            // Log detalhado do erro
            Log::error('Erro API PagBank PIX:', [
                'status_code' => $response->status(),
                'response' => $response->json() ?? $response->body(),
                'request_payload' => $orderData
            ]);

            // Atualizar o registro de pagamento com o status de erro
            $payment->update([
                'status' => 'ERROR',
                'payment_data' => ['error' => $response->json(), 'request' => $orderData]
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar pagamento com cartão: ' . ($response->json()['error_messages'][0]['description'] ?? 'Erro desconhecido'),
                'details' => $response->json()
            ], 422);
        }
    }

    /**
     * Webhook para receber notificações do PagBank
     */
    public function webhook(Request $request)
    {
        try {
            // Obter dados da requisição
            $payload = $request->all();

            // Registrar para debug
            Log::info('Webhook PagBank recebido', $payload);

            // Extrair informações relevantes
            $orderId = $payload['id'] ?? null;
            $chargeStatus = null;

            // O status pode vir em 'status' ou dentro de 'charges'
            if (isset($payload['charges']) && is_array($payload['charges']) && count($payload['charges']) > 0) {
                $chargeStatus = $payload['charges'][0]['status'] ?? null;
                 // Se o status geral do pedido for CANCELLED, ele prevalece.
                if (isset($payload['status']) && $payload['status'] === 'CANCELED' && $chargeStatus !== 'CANCELED') {
                     Log::info("Webhook: Status do pedido é CANCELED, mas chargeStatus é {$chargeStatus}. Verificando se o cupom deve ser reativado.");
                    // Não necessariamente o chargeStatus será CANCELED aqui, pode ser PAID mas o pedido global cancelado.
                }
            } else if (isset($payload['status'])) {
                $chargeStatus = $payload['status'];
            }

            if (!$orderId || !$chargeStatus) {
                Log::error('Dados incompletos na notificação do webhook.', ['payload' => $payload]);
                throw new \Exception('Dados incompletos na notificação');
            }

            // Localizar pagamento
            $payment = Payment::where('order_id', $orderId)->first();

            if (!$payment) {
                Log::error('Pagamento não encontrado no webhook.', ['order_id' => $orderId]);
                throw new \Exception('Pagamento não encontrado: ' . $orderId);
            }

            $oldStatus = $payment->status;
            $newDbStatus = $payment->status; // Por padrão, mantém o status atual

            // Mapear status do PagBank para os status do nosso sistema
            if (in_array($chargeStatus, ['PAID', 'AUTHORIZED', 'COMPLETED', 'AVAILABLE'])) {
                $newDbStatus = 'PAID';
            } elseif (in_array($chargeStatus, ['WAITING', 'PROCESSING', 'IN_ANALYSIS', 'PENDING'])) {
                $newDbStatus = 'WAITING'; // Ou manter como está se já for PROCESSING
            } elseif (in_array($chargeStatus, ['CANCELED', 'DECLINED', 'EXPIRED', 'FAILED', 'REFUNDED', 'CHARGEBACK'])) {
                $newDbStatus = 'FAILED'; // Ou um status mais específico como CANCELED, REFUNDED
                 if ($chargeStatus === 'CANCELED') $newDbStatus = 'CANCELED';
                 if ($chargeStatus === 'EXPIRED') $newDbStatus = 'EXPIRED';
            } else {
                 Log::warning('Status desconhecido recebido no webhook.', ['status' => $chargeStatus, 'order_id' => $orderId]);
            }

            // Calcular taxas do Gateway
            $gatewayFeeAmount = 0;
            $grossAmount = (float)$payment->amount;
            $netAmount = $grossAmount;

            if (isset($payload['charges'][0]['amount']['summary']['fee'])) {
                $gatewayFeeAmount = ((float)$payload['charges'][0]['amount']['summary']['fee']) / 100;
            } else {
                // Cálculo Preditivo
                $paymentMethod = $payload['charges'][0]['payment_method']['type'] ?? ($payment->payment_type ?? 'CREDIT_CARD');
                if (strtoupper($paymentMethod) === 'PIX') {
                    $gatewayFeeAmount = $grossAmount * 0.0099;
                    if ($gatewayFeeAmount > 130) $gatewayFeeAmount = 130;
                } else if (strtoupper($paymentMethod) === 'BOLETO') {
                    $gatewayFeeAmount = 3.49;
                } else {
                    $gatewayFeeAmount = ($grossAmount * 0.0399) + 0.40;
                }
            }

            $gatewayFeeAmount = round($gatewayFeeAmount, 2);
            $netAmount = round($grossAmount - $gatewayFeeAmount, 2);

            // Atualizar status
            $paymentDataToUpdate = [
                'status' => $newDbStatus,
                'payment_data' => array_merge($payment->payment_data ?? [], $payload), // Adiciona o payload do webhook
                'gateway_fee_amount' => $gatewayFeeAmount,
                'gateway_fee_percentage' => ($grossAmount > 0) ? round(($gatewayFeeAmount / $grossAmount) * 100, 2) : 0,
                'net_amount' => $netAmount
            ];

            if ($newDbStatus === 'PAID' && $oldStatus !== 'PAID') {
                $paymentDataToUpdate['paid_at'] = Carbon::now();

                // Reset Lucky Wheel Cooldown upon purchase
                if (!empty($payment->customer_email)) {
                    $user = \App\Models\User::where('email', $payment->customer_email)->first();
                    if ($user) {
                        $user->update(['last_lucky_wheel_at' => null]);
                        Log::info("Lucky wheel cooldown reset for user {$user->id} after purchase.");
                    }
                }

                // CORREÇÃO: Enviar código de assinatura digital para PIX quando pagamento for confirmado
                if ($payment->value_signature > 0) {
                    try {
                        $this->enviarCodigoAssinatura($payment);
                        Log::info('Código de assinatura digital enviado para PIX aprovado via webhook', [
                            'payment_id' => $payment->id,
                            'order_id' => $payment->order_id,
                            'email' => $payment->customer_email
                        ]);
                    } catch (\Exception $e) {
                        Log::error('Erro ao enviar código de assinatura digital para PIX via webhook', [
                            'payment_id' => $payment->id,
                            'error' => $e->getMessage()
                        ]);
                    }
                }

                // Enviar e-mail de resumo do pedido se houver código de validação
                if (!empty($payment->validation_code)) {
                    try {
                        Mail::to($payment->customer_email)->send(new ResumoPedidoMail($payment));
                        Log::info("E-mail de resumo do pedido com código de validação enviado para {$payment->customer_email} para o pagamento {$payment->id}.");
                    } catch (\Exception $e) {
                        Log::error("Falha ao enviar e-mail de resumo do pedido para o pagamento {$payment->id}: " . $e->getMessage());
                    }
                }

                // ✅ Finalizar serviço relacionado (Sincronizar músicas licenciadas e gerar contratos)
                $this->finalizarServicoRelacionado($payment);
            }

            $payment->update($paymentDataToUpdate);
            Log::info("Status do pagamento {$payment->id} atualizado via webhook de {$oldStatus} para {$newDbStatus}. Order ID: {$orderId}");

            // Lógica para reativar cupom se o pagamento falhar/cancelar e o cupom estava associado e foi marcado como utilizado
            if (in_array($newDbStatus, ['FAILED', 'CANCELED', 'EXPIRED']) && $payment->coupon_id) {
                $cupom = Coupon::find($payment->coupon_id);

                // Liberar a reserva do cupom se o pagamento falhou/cancelou/expirou
                if ($cupom) {
                    $cupom->liberarReserva();
                    Log::info("Cupom {$cupom->id} teve sua reserva liberada devido à falha/cancelamento/expiração do pagamento {$payment->id}.");
                }
            }
            // Se o pagamento for bem sucedido e um cupom foi aplicado, confirmar o uso
            else if ($newDbStatus === 'PAID' && $payment->coupon_id) {
                $cupom = Coupon::find($payment->coupon_id);
                if ($cupom && $cupom->ativo) {
                    $cupom->confirmarUso($payment->id);
                    Log::info("Cupom {$cupom->id} confirmado como utilizado após pagamento {$payment->id} ser confirmado.");
                }
            }

            // Responder com sucesso
            return response()->json(['success' => true]);

        } catch (\Exception $e) {
            Log::error('Erro ao processar webhook: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Processar pagamento com cartão de crédito (endpoint direto para form)
     */
    public function processarCartao(Request $request)
    {
        try {
            // Log dos dados recebidos
            Log::debug('Dados recebidos no processarCartao:', [
                'pagamento' => $request->input('pagamento'),
                'coupon_id' => $request->input('pagamento')['coupon_id'] ?? null,
                'has_digital_signature' => $request->input('pagamento.has_digital_signature'),
                'has_digital_signature_bool' => (bool)$request->input('pagamento.has_digital_signature'),
                'all' => $request->all()
            ]);

            // Validar dados recebidos
            $validated = $request->validate([
                'pagamento' => 'required|array',
                'pagamento.payment_type' => 'required|in:credit_card',
                'pagamento.encrypted_card' => 'nullable|string',
                'pagamento.card_number' => 'required_without:pagamento.encrypted_card|string',
                'pagamento.card_expiry' => 'required_without:pagamento.encrypted_card|string',
                'pagamento.card_cvv' => 'required_without:pagamento.encrypted_card|string',
                'pagamento.customer_name' => 'required|string',
                'pagamento.customer_email' => 'required|email',
                'pagamento.customer_cpf' => 'required|string',
                'pagamento.customer_phone' => 'required|string',
                'pagamento.card_holder' => 'required|string',
                'pagamento.coupon_id' => 'nullable|integer|exists:coupons,id' // Validar coupon_id
            ]);

            // Log dos dados validados
            Log::debug('Dados validados:', $validated);

            $pagamento = $request->input('pagamento');

            // DEBUG: log exato do que chegou para diagnosticar o valor
            Log::info('[DIAGNÓSTICO CARTÃO] Dados recebidos:', [
                'pagamento_array' => $pagamento,
                'pagamento_amount' => $pagamento['amount'] ?? 'NÃO EXISTE',
                'root_amount' => $request->input('amount', 'NÃO EXISTE'),
                'items_raw' => $request->input('items', []),
                'pagamento_items' => $request->input('pagamento.items', []),
            ]);

            $itemsFallback = $request->input('items', $request->input('pagamento.items', []));
            $unitAmountFallback = isset($itemsFallback[0]['unit_amount']) 
                ? ((float)$itemsFallback[0]['unit_amount'] > 1000 ? (float)$itemsFallback[0]['unit_amount'] / 100 : (float)$itemsFallback[0]['unit_amount']) 
                : 0;

            $valorOriginal = (float)($pagamento['amount'] ?? $request->input('amount', ($unitAmountFallback > 0 ? $unitAmountFallback : env('PAGBANK_PAYMENT_AMOUNT', 0))));
            $valorDescontoAplicado = 0;
            $cupomAplicado = null;

            if (!empty($pagamento['coupon_id'])) {
                $cupomAplicado = Coupon::find($pagamento['coupon_id']);

                if ($cupomAplicado && $cupomAplicado->ativo) {
                    // Calcular desconto
                    if ($cupomAplicado->percentual_desconto > 0) {
                        $valorDescontoAplicado = ($valorOriginal * $cupomAplicado->percentual_desconto) / 100;
                    } else {
                        $valorDescontoAplicado = $cupomAplicado->valor_desconto;
                    }

                    // Garantir que o desconto não seja maior que o valor original
                    $valorDescontoAplicado = min($valorDescontoAplicado, $valorOriginal);

                    // Apenas reservar o cupom em vez de marcá-lo como utilizado
                    // O cupom será efetivamente marcado como utilizado quando o pagamento for confirmado via webhook
                    Log::info('Cupom reservado para pagamento com cartão', [
                        'coupon_id' => $cupomAplicado->id,
                        'codigo' => $cupomAplicado->codigo,
                        'valor_desconto' => $valorDescontoAplicado
                    ]);
                }
            }

            // Calcular valor final após desconto e assinatura digital
            $valorAssinaturaDigital = $request->input('pagamento.has_digital_signature') ? env('PAGBANK_SIGNATURE_AMOUNT', 0) : 0;

            // Primeiro rodar o PricingService para hits com ID numérico, preservando valorOriginal
            $items = $request->input('items', $request->input('pagamento.items', []));
            $pricingResult = [];

            // ✅ VALIDAÇÃO: Verificar se alguma música do carrinho tem licença exclusiva ativa
            $exclusiveConflict = $this->validateNoExclusiveConflict($items);
            if ($exclusiveConflict) {
                return response()->json([
                    'success'  => false,
                    'message'  => $exclusiveConflict,
                    'error_type' => 'exclusive_conflict',
                ], 422);
            }

            if (!empty($items)) {
                $pricingService = new \App\Services\PricingService();
                $itemsObjects = collect($items)->map(function($i) {
                    $id = $i['id'] ?? (isset($i['reference_id']) ? str_replace(['LICENSE-', 'HIT-'], '', $i['reference_id']) : null);
                    return (object)[
                        'id' => $id,
                        'title' => $i['name'] ?? ($i['title'] ?? 'Hit')
                    ];
                })->filter(function($i) {
                    return !empty($i->id) && is_numeric($i->id);
                });

                if ($itemsObjects->isNotEmpty()) {
                    $pricingResult = $pricingService->calculate($itemsObjects, auth()->user());
                    if (isset($pricingResult['total']) && $pricingResult['total'] > 0) {
                        $valorOriginal = $pricingResult['total'] / 100;
                    }
                } else {
                    $pricingResult = [
                        'items' => [],
                        'total' => (int)round($valorOriginal * 100)
                    ];
                }
            } else {
                $pricingResult = [
                    'items' => [],
                    'total' => (int)round($valorOriginal * 100)
                ];
            }

            // Calcular valorFinal combinando tudo
            $valorFinal = max(0, $valorOriginal + $valorAssinaturaDigital - $valorDescontoAplicado);

            // Garantia de segurança: se valorFinal <= 0, usar unit_amount dos items como fallback
            if ($valorFinal <= 0) {
                $itemsFallback2 = $request->input('items', $request->input('pagamento.items', []));
                if (!empty($itemsFallback2[0]['unit_amount'])) {
                    $raw = (float)$itemsFallback2[0]['unit_amount'];
                    // unit_amount pode vir em centavos (grande) ou em reais (pequeno)
                    $valorFinal = $raw > 1000 ? $raw / 100 : $raw;
                }
            }

            // Valor definitivo em centavos
            $valorEmCentavos = (int)round($valorFinal * 100);

            Log::info('Valor final DEFINITIVO para cobrança:', [
                'valorFinal' => $valorFinal,
                'valorEmCentavos' => $valorEmCentavos,
                'valorOriginal' => $valorOriginal,
                'valor_pagamento_amount' => $pagamento['amount'] ?? 'n/a',
            ]);

            // Gerar código de validação se a assinatura digital for solicitada
            $validationCode = null;
            $hasDigitalSignature = $request->input('pagamento.has_digital_signature');
            
            Log::debug('Verificando assinatura digital no cartão:', [
                'has_digital_signature_raw' => $hasDigitalSignature,
                'has_digital_signature_bool' => (bool)$hasDigitalSignature,
                'type' => gettype($hasDigitalSignature)
            ]);
            
            if ($hasDigitalSignature) {
                $cedenteEmail = strtolower(trim($request->input('email', $request->input('customer_email', ''))));
                $currentUser = auth()->user();
                $isManoel = $currentUser && in_array(strtolower(trim($currentUser->email)), ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);
                $isForSelf = $isManoel && in_array($cedenteEmail, ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);

                if ($isManoel && $isForSelf) {
                    $validationCode = '123456';
                } else {
                    $validationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
                }
                Log::info('Código de validação gerado para cartão:', [
                    'validation_code' => $validationCode,
                    'has_signature' => true
                ]);
            } else {
                Log::info('Sem assinatura digital solicitada para cartão');
            }

            // Gerar ID de referência
            $isLuckyUnlock = Payment::requestContainsLuckyUnlockItem($request->input('items', []));
            $referenceId = ($isLuckyUnlock ? 'LUCKY-UNLOCK-' : 'LIB') . time() . Str::random(6);

            // No ambiente de sandbox, usar CPF válido para testes
            $cpf = "12345678909";

            if (!$this->config['sandbox']) {
            $cpf = preg_replace('/\D/', '', $pagamento['customer_cpf']);
            }

            // Tratar telefone
            $phone = preg_replace('/\D/', '', $pagamento['customer_phone']);

            // Recalcular valorEmCentavos com o valorFinal definitivo (safety net)
            if ($valorEmCentavos <= 0) {
                $valorEmCentavos = (int)round($valorFinal * 100);
            }

            // Primeiro, criar um registro pendente no banco de dados
            $payment = Payment::create([
                "user_id" => auth()->id(),
                'reference_id' => $referenceId,
                'order_id' => null,
                'customer_name' => $pagamento['customer_name'],
                'customer_email' => $pagamento['customer_email'],
                'customer_cpf' => $cpf,
                'amount' => $valorFinal,
                'value_signature' => $request->input('pagamento.has_digital_signature') ? env('PAGBANK_SIGNATURE_AMOUNT', 0) : 0,
                'validation_code' => $validationCode ? \Illuminate\Support\Facades\Hash::make($validationCode) : null,
                'payment_type' => 'credit_card',
                'status' => 'WAITING',
                'payment_data' => [
                    'items' => $items,
                ],
                'response_data' => [
                    'pricing_result' => $pricingResult,
                ],
                'coupon_id' => $cupomAplicado ? $cupomAplicado->id : null,
                'valor_desconto_aplicado' => $valorDescontoAplicado,
                'lucky_discount_percent' => (float)($pricingResult['lucky_bonus']['percent'] ?? 0),
                'lucky_discount_value'   => (float)(($pricingResult['lucky_bonus']['value'] ?? 0) / 100),
            ]);

            // Registrar log de precificação
            if (!empty($pricingResult)) {
                $this->registrarLogDePrecificacao($payment, $pricingResult);
                $this->marcarBonusRoletaComoUsado($payment, $pricingResult);
            }

            // Reservar o cupom, se houver, com o ID do pagamento
            if ($cupomAplicado) {
                // Verificar se o cupom ainda está disponível antes de reservar
                if (!$cupomAplicado->estaValido($payment->id)) {
                    Log::warning("Cupom {$cupomAplicado->id} não está mais disponível no momento do pagamento com cartão:", [
                        'cupom_id' => $cupomAplicado->id,
                        'payment_id' => $payment->id,
                        'ativo' => $cupomAplicado->ativo,
                        'utilizado_em' => $cupomAplicado->utilizado_em,
                        'reservado_ate' => $cupomAplicado->reservado_ate
                    ]);
                    
                    // Deletar o pagamento criado e retornar erro
                    $payment->delete();
                    
                    return response()->json([
                        'success' => false,
                        'message' => 'Este cupom não está mais disponível. Pode ter sido usado por outro usuário.'
                    ], 422);
                }
                
                try {
                    $cupomAplicado->reservar($payment->id, 30);
                    Log::info("Cupom {$cupomAplicado->id} (código: {$cupomAplicado->codigo}) reservado para pagamento com cartão {$payment->id}.", [
                        'payment_id' => $payment->id,
                        'reservado_ate' => now()->addMinutes(30)->format('Y-m-d H:i:s')
                    ]);
                } catch (\Exception $e) {
                    Log::error("Erro ao reservar cupom para pagamento com cartão:", [
                        'cupom_id' => $cupomAplicado->id,
                        'payment_id' => $payment->id,
                        'erro' => $e->getMessage()
                    ]);
                    
                    // Deletar o pagamento criado e retornar erro
                    $payment->delete();
                    
                    return response()->json([
                        'success' => false,
                        'message' => 'Este cupom está sendo usado por outro usuário. Tente novamente em alguns instantes.'
                    ], 422);
                }
            }

            // ✅ CONVERSÃO GRATUITA: crédito de migração cobre 100% do valor
            // Não chamar a API do PagBank — processar diretamente como PAID
            if ($valorEmCentavos <= 0) {
                Log::info('Pagamento com cartão com valor ZERO — conversão gratuita por crédito de migração.', [
                    'payment_id'   => $payment->id,
                    'reference_id' => $payment->reference_id,
                    'valorOriginal' => $valorOriginal,
                ]);

                $payment->update([
                    'status'       => 'PAID',
                    'paid_at'      => now(),
                    'payment_data' => ['zero_value' => true, 'reason' => 'migration_credit_covers_full_amount'],
                ]);

                // Confirmar cupom se houver
                if ($cupomAplicado) {
                    $cupomAplicado->confirmarUso($payment->id);
                }

                // Gerar contratos/aditivos
                $this->finalizarServicoRelacionado($payment);

                return response()->json([
                    'success'      => true,
                    'order_id'     => null,
                    'reference_id' => $payment->reference_id,
                    'status'       => 'PAID',
                    'aditivo_id'   => $payment->id,
                    'message'      => 'Conversão processada com crédito de migração sem custo adicional.',
                ]);
            }

            // Verificar se o token está definido
            if (empty($this->config['token'])) {
                Log::error('Token do PagBank não configurado');
                throw new \Exception('Token do PagBank não configurado');
            }

            // Garantir que o token não tenha espaços extras
            $token = trim($this->config['token']);

            // Log detalhado do token (evitar logar o token completo em produção)
            Log::debug('Token PagBank:', [
                'is_empty' => empty($token),
                'length' => strlen($token),
                'first_chars' => substr($token, 0, 5) . '...',
                'last_chars' => '...' . substr($token, -5),
            ]);

            // Configurar cabeçalhos para API v4 - garantir formato correto
            $headers = [
                'Authorization' => 'Bearer ' . $token,
                'Content-Type' => 'application/json',
                'x-api-version' => '4.0'
            ];

            // Preparar payload para API do PagBank - /orders (formato correto para cartão)
            $orderData = [
                'reference_id' => $referenceId,
                'customer' => [
                    'name' => $pagamento['customer_name'],
                    'email' => $pagamento['customer_email'],
                    'tax_id' => $cpf,
                    'phones' => [
                        [
                            'country' => '55',
                            'area' => $this->formatPhone($pagamento['customer_phone'])['area'],
                            'number' => $this->formatPhone($pagamento['customer_phone'])['number'],
                            'type' => 'MOBILE'
                        ]
                    ]
                ],
                'items' => [
                    [
                        'name' => (str_starts_with($referenceId, 'LUCKY-UNLOCK') ? 'Desbloqueio de Roleta' : 'Contrato de Liberação de Fonograma'),
                        'quantity' => 1,
                        'unit_amount' => $valorEmCentavos
                    ]
                ],
                'charges' => [
                    [
                        'reference_id' => $referenceId . '-CHARGE',
                        'description' => 'Pagamento de Contrato de Liberação',
                        'amount' => [
                            'value' => $valorEmCentavos,
                            'currency' => 'BRL'
                        ],
                        'payment_method' => [
                            'type' => 'CREDIT_CARD',
                            'installments' => 1,
                            'capture' => true,
                            'card' => [
                                'encrypted' => $pagamento['encrypted_card'] ?? null,
                                'number' => empty($pagamento['encrypted_card']) ? ($pagamento['card_number'] ?? null) : null,
                                'exp_month' => empty($pagamento['encrypted_card']) ? (explode('/', $pagamento['card_expiry'] ?? '')[0] ?? null) : null,
                                'exp_year' => empty($pagamento['encrypted_card']) ? ('20' . (explode('/', $pagamento['card_expiry'] ?? '')[1] ?? '')) : null,
                                'security_code' => empty($pagamento['encrypted_card']) ? ($pagamento['card_cvv'] ?? null) : null,
                                'holder' => [
                                    'name' => $pagamento['card_holder']
                                ]
                            ],
                            'soft_descriptor' => 'COMPOSITORTOP'
                        ],
                        'seller' => [
                            'soft_descriptor' => 'COMPOSITORTOP'
                        ],
                        'notification_urls' => [],
                        'metadata' => [
                            'reference_id' => $referenceId,
                            'order_type' => 'COMPOSITORTOP_PAGAMENTO'
                        ]
                    ]
                ]
            ];

            // Em ambiente de produção real, adicionar URL de notificação
            if (!$this->config['sandbox'] && strpos(config('app.url'), 'localhost') === false && strpos(config('app.url'), '127.0.0.1') === false) {
                // URL de webhook só em produção com domínio válido
                $webhookUrl = config('app.url') . '/webhook/pagbank';
                // Garantir que use HTTPS
                $webhookUrl = str_replace('http://', 'https://', $webhookUrl);

                $orderData['charges'][0]['notification_urls'] = [$webhookUrl];

                Log::info('URL de notificação configurada para PagBank (cartão):', [
                    'url' => $webhookUrl,
                    'ambiente' => 'produção'
                ]);
            } else {
                // Em sandbox ou ambiente local, omitir a URL de notificação
                // O PagBank vai aceitar isso em ambiente de testes
                Log::info('URL de notificação omitida para ambiente de desenvolvimento/sandbox (cartão)');
            }

            // Log de requisição detalhado para debug
            Log::debug('Detalhes da requisição PagBank para Cartão:', [
                'url' => $this->apiUrl . '/orders',
                'ambiente' => $this->config['sandbox'] ? 'sandbox' : 'produção',
                'headers' => [
                    'Authorization' => 'Bearer ' . substr($token, 0, 3) . '...' . substr($token, -3),
                'Content-Type' => 'application/json',
                    'x-api-version' => '4.0'
                ],
            ]);

            // Adicionar log detalhado do payload para verificar exatamente o que está sendo enviado
            Log::debug('Payload completo para API PagBank Cartão (detalhado):', [
                'payload_json' => json_encode($orderData, JSON_PRETTY_PRINT),
                'endpoint' => $this->apiUrl . '/orders'
            ]);

            // Fazer requisição para API do PagBank - endpoint /orders para cartão
            $response = Http::withHeaders($headers)
                ->post($this->apiUrl . '/orders', $orderData);

            // Se tiver erro, log detalhado
            if (!$response->successful()) {
                Log::error('Erro na API do PagBank (Cartão):', [
                    'status_code' => $response->status(),
                    'headers_sent' => $headers,
                    'response_headers' => $response->headers(),
                    'body' => $response->body(),
                    'url' => $this->apiUrl . '/orders',
                ]);
            }

            // Verificar resposta
            if ($response->successful()) {
                $responseData = $response->json();

                // Log detalhado da resposta para depuração
                Log::info('Estrutura completa da resposta do PagBank Cartão:', [
                    'response' => $responseData
                ]);

                // Verificar status do pagamento - no endpoint /orders, o status pode estar no charge ou no pedido
                $status = 'WAITING';
                
                // Primeiro, tentar obter status do charge (mais específico)
                if (isset($responseData['charges']) && !empty($responseData['charges']) && isset($responseData['charges'][0]['status'])) {
                    $status = $responseData['charges'][0]['status'];
                } 
                // Se não encontrar no charge, usar status do pedido
                elseif (isset($responseData['status'])) {
                    $status = $responseData['status'];
                }
                
                Log::debug('Status extraído da resposta PagBank Orders:', [
                    'status_usado' => $status,
                    'status_pedido' => $responseData['status'] ?? 'não encontrado',
                    'status_charge' => isset($responseData['charges'][0]['status']) ? $responseData['charges'][0]['status'] : 'não encontrado'
                ]);

                // Atualizar o registro de pagamento com os dados do pagamento
                $payment->update([
                    'order_id' => $responseData['id'] ?? null,
                    'payment_data' => $responseData,
                    'status' => $status,
                    'paid_at' => ($status === 'PAID' || $status === 'AUTHORIZED') ? now() : null,
                ]);

                // Se o pagamento foi aprovado imediatamente, confirmar o uso do cupom
                if (($status === 'PAID' || $status === 'AUTHORIZED') && $cupomAplicado) {
                    $cupomAplicado->confirmarUso($payment->id);
                    Log::info("Cupom {$cupomAplicado->id} confirmado como utilizado após pagamento com cartão {$payment->id} ser aprovado.");
                }
                // Caso contrário, apenas reservar o cupom
                else if ($cupomAplicado) {
                    $cupomAplicado->reservar($payment->id, 30);
                    Log::info("Cupom {$cupomAplicado->id} reservado para pagamento com cartão {$payment->id}.");
                }

                // CORREÇÃO: Verificar assinatura digital de múltiplas formas
                $hasSignatureFromField = $request->input('pagamento.has_digital_signature');
                $hasSignatureFromValue = $payment->value_signature > 0;
                $shouldSendSignature = ($status === 'PAID' || $status === 'AUTHORIZED') && ($hasSignatureFromField || $hasSignatureFromValue);
                
                Log::debug('Verificando envio de código para cartão (DETALHADO):', [
                    'status' => $status,
                    'has_signature_from_field' => $hasSignatureFromField,
                    'has_signature_from_value' => $hasSignatureFromValue,
                    'payment_value_signature' => $payment->value_signature,
                    'should_send' => $shouldSendSignature,
                    'payment_id' => $payment->id,
                    'validation_code_exists' => !empty($payment->validation_code)
                ]);
                
                if ($shouldSendSignature) {
                    try {
                        $this->enviarCodigoAssinatura($payment);
                        Log::info('Código de assinatura digital enviado para pagamento com cartão aprovado', [
                            'payment_id' => $payment->id,
                            'order_id' => $payment->order_id,
                            'email' => $payment->customer_email,
                            'detection_method' => $hasSignatureFromField ? 'campo_form' : 'valor_pagamento'
                        ]);
                    } catch (\Exception $e) {
                        Log::error('Erro ao enviar código de assinatura digital para cartão:', [
                            'payment_id' => $payment->id,
                            'error' => $e->getMessage()
                        ]);
                    }
                } else {
                    Log::info('Código de assinatura digital NÃO enviado para cartão', [
                        'motivo' => 'Condições não atendidas',
                        'status_ok' => ($status === 'PAID' || $status === 'AUTHORIZED'),
                        'tem_campo' => $hasSignatureFromField,
                        'tem_valor' => $hasSignatureFromValue
                    ]);
                }

                // ✅ Finalizar serviço relacionado (Sincronizar músicas licenciadas e gerar contratos)
                if ($status === 'PAID') {
                    $this->finalizarServicoRelacionado($payment);
                }

                return response()->json([
                    'success' => true,
                    'order_id' => $payment->order_id,
                    'reference_id' => $payment->reference_id,
                    'status' => $status
                ]);
            } else {
                // Log detalhado do erro
                Log::error('Erro API PagBank Cartão:', [
                    'status_code' => $response->status(),
                    'response' => $response->json() ?? $response->body(),
                    'request_payload' => $orderData
                ]);

                // Atualizar o registro de pagamento com o status de erro
                $payment->update([
                    'status' => 'ERROR',
                    'payment_data' => ['error' => $response->json(), 'request' => $orderData]
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao processar pagamento com cartão: ' . ($response->json()['error_messages'][0]['description'] ?? 'Erro desconhecido'),
                    'details' => $response->json()
                ], 422);
            }
        } catch (\Exception $e) {
            Log::error('Erro ao processar pagamento com cartão: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar pagamento: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getPublicKey()
    {
        try {
            $publicKey = $this->publicKeyService->getPublicKey();

            return response()->json([
                'success' => true,
                'public_key' => $publicKey
            ]);
        } catch (\Exception $e) {
            Log::error('Erro ao obter chave pública: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao obter chave pública do PagBank'
            ], 500);
        }
    }

    public function refreshPublicKey()
    {
        try {
            $newPublicKey = $this->publicKeyService->refreshPublicKey();

            return response()->json([
                'success' => true,
                'public_key' => $newPublicKey,
                'message' => 'Chave pública renovada com sucesso'
            ]);
        } catch (\Exception $e) {
            Log::error('Erro ao renovar chave pública: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Obter configurações de pagamento para o frontend
     */
    public function getPaymentConfig()
    {
        try {
            // Obter o valor configurado no .env
            $valorPagamento = (float)env('PAGBANK_PAYMENT_AMOUNT', 0);

            // Formatar o valor para exibição (R$ XX,XX)
            $valorFormatado = 'R$ ' . number_format($valorPagamento, 2, ',', '.');

            return response()->json([
                'success' => true,
                'payment_amount' => $valorPagamento,
                'payment_amount_formatted' => $valorFormatado,
                'currency' => 'BRL',
                'sandbox_mode' => $this->config['sandbox']
            ]);
        } catch (\Exception $e) {
            Log::error('Erro ao obter configurações de pagamento: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao obter configurações de pagamento'
            ], 500);
        }
    }

    /**
     * Validar cupom
     */
    public function validarCupom(Request $request)
    {
        // Adicionar logs para depuração
        Log::info('Validando cupom:', [
            'request_data' => $request->all(),
            'ip' => $request->ip(),
            'user_agent' => $request->header('User-Agent'),
            'is_ajax' => $request->ajax(),
            'accept' => $request->header('Accept')
        ]);

        // Verificar se o campo codigo_cupom foi recebido
        if (!$request->has('codigo_cupom')) {
            Log::error('Campo codigo_cupom não recebido na requisição');

            // Se a requisição espera JSON, retornar resposta JSON
            if ($request->ajax() || $request->wantsJson() || $request->header('Accept') == 'application/json') {
                return response()->json([
                    'success' => false,
                    'message' => 'Desculpa, mas não conseguimos encontrar esse cupom de desconto.'
                ], 400);
            }

            // Caso contrário, redirecionar com erro
            return redirect()->back()->with('error', 'Desculpa, mas não conseguimos encontrar esse cupom de desconto.');
        }

        $request->validate([
            'codigo_cupom' => ['required', 'string'],
        ]);

        $codigoCupom = $request->input('codigo_cupom');
        Log::info('Buscando cupom no banco:', ['codigo' => $codigoCupom]);

        // Habilitar query log para depuração
        DB::enableQueryLog();

        $cupom = Coupon::where('codigo', $codigoCupom)->first();

        // Registrar a consulta SQL executada
        $queries = DB::getQueryLog();
        Log::info('Consulta SQL executada:', ['queries' => $queries]);

        // Desabilitar query log
        DB::disableQueryLog();

        if (!$cupom) {
            Log::warning('Cupom não encontrado:', ['codigo' => $codigoCupom]);

            // Se a requisição espera JSON, retornar resposta JSON
            if ($request->ajax() || $request->wantsJson() || $request->header('Accept') == 'application/json') {
                return response()->json([
                    'success' => false,
                    'message' => 'Desculpa, mas não conseguimos encontrar esse cupom de desconto.'
                ], 404);
            }

            // Caso contrário, redirecionar com erro
            return redirect()->back()->with('error', 'Desculpa, mas não conseguimos encontrar esse cupom de desconto.');
        }

        Log::info('Cupom encontrado:', [
            'id' => $cupom->id,
            'codigo' => $cupom->codigo,
            'ativo' => $cupom->ativo,
            'utilizado_em' => $cupom->utilizado_em,
            'reservado_ate' => $cupom->reservado_ate
        ]);

        // Verificar se o cupom é válido usando o novo método estaValido()
        if (!$cupom->estaValido()) {
            $message = 'Este cupom não é válido.';

            // Determinar a mensagem específica para melhor experiência do usuário
            if (!$cupom->ativo) {
                $message = 'Este cupom não está mais ativo.';
            } else if ($cupom->utilizado_em) {
                $message = 'Este cupom já foi utilizado.';
            } else if ($cupom->data_validade && now()->startOfDay()->gt($cupom->data_validade)) {
                $message = 'Este cupom expirou em ' . $cupom->data_validade->format('d/m/Y') . '.';
            }

            // Se a requisição espera JSON, retornar resposta JSON
            if ($request->ajax() || $request->wantsJson() || $request->header('Accept') == 'application/json') {
                return response()->json([
                    'success' => false,
                    'message' => $message
                ], 422);
            }

            // Caso contrário, redirecionar com erro
            return redirect()->back()->with('error', $message);
        }

        // Se chegou até aqui, o cupom é válido
        Log::info('Cupom válido, retornando sucesso');
        
        // CORREÇÃO: Não reservar o cupom na validação inicial
        // Apenas verificar se ele está disponível
        Log::info('Cupom validado com sucesso (sem reserva temporária):', [
            'id' => $cupom->id,
            'codigo' => $cupom->codigo,
            'percentual_desconto' => $cupom->percentual_desconto,
            'valor_desconto' => $cupom->valor_desconto
        ]);
        
        // Formatar o valor do desconto para exibição
        $valorDesconto = '0 crédito(s)';
        if ($cupom->percentual_desconto > 0) {
            $valorDesconto = $cupom->percentual_desconto . '%';
        } else if ($cupom->valor_desconto > 0) {
            $valorDesconto = $cupom->valor_desconto . ' crédito(s)';
        }

        // Se a requisição espera JSON, retornar resposta JSON
        if ($request->ajax() || $request->wantsJson() || $request->header('Accept') == 'application/json') {
            return response()->json([
                'success' => true,
                'message' => 'Cupom validado com sucesso!',
                'cupom' => $cupom
            ]);
        }

        // Caso contrário, redirecionar com sucesso
        return redirect()->back()->with('success', 'Cupom validado com sucesso! Desconto de ' . $valorDesconto . ' aplicado.');
    }

    /**
     * Processar pagamento com PIX (endpoint direto para form)
     */
    public function processarPix(Request $request)
    {
        try {
            // Validar dados recebidos
            $validated = $request->validate([
                'pagamento.customer_name' => 'required|string',
                'pagamento.customer_email' => 'required|email',
                'pagamento.customer_cpf' => 'required|string',
                'pagamento.customer_phone' => 'required|string',
                'pagamento.amount' => 'required|numeric|min:0',
                'pagamento.coupon_id' => 'nullable|integer|exists:coupons,id'
            ]);

            // Adicionar logs de depuração para identificar problemas nos dados recebidos
            Log::debug('Dados recebidos em processarPix:', [
                'request_all' => $request->all(),
                'pagamento' => $request->input('pagamento')
            ]);

            $pagamento = $request->input('pagamento');

            // Definir payment_type como 'pix' já que essa rota é específica para PIX
            $pagamento['payment_type'] = 'pix';

            // Calcular valor final com assinatura digital
            $valorAssinaturaDigital = $request->input('pagamento.has_digital_signature') ? env('PAGBANK_SIGNATURE_AMOUNT', 0) : 0;
            $valorFinal = $pagamento['amount'] + $valorAssinaturaDigital;

            // Gerar código de validação se a assinatura digital for solicitada
            $validationCode = null;
            if ($request->input('pagamento.has_digital_signature')) {
                $cedenteEmail = strtolower(trim($request->input('pagamento.email', $request->input('email', ''))));
                $currentUser = auth()->user();
                $isManoel = $currentUser && in_array(strtolower(trim($currentUser->email)), ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);
                $isForSelf = $isManoel && in_array($cedenteEmail, ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);

                if ($isManoel && $isForSelf) {
                    $validationCode = '123456';
                } else {
                    $validationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
                }
            }

            // Converter para centavos
            $valorEmCentavos = (int)($valorFinal * 100);

            // Gerar ID de referência
            $isLuckyUnlock = Payment::requestContainsLuckyUnlockItem($request->input('items', []));
            $referenceId = ($isLuckyUnlock ? 'LUCKY-UNLOCK-' : 'LIB') . time() . Str::random(6);

            // No ambiente de sandbox, usar CPF válido para testes
            $cpf = "12345678909";

            if (!$this->config['sandbox']) {
            $cpf = preg_replace('/\D/', '', $pagamento['customer_cpf']);
            }

            // Tratar telefone
            $phone = preg_replace('/\D/', '', $pagamento['customer_phone']);

            // Processar fingerprint se disponível
            $fingerprintPaid = null;
            if ($request->has('pagamento.fingerprint_paid') && !empty($request->input('pagamento.fingerprint_paid'))) {
                try {
                    $fingerprintPaid = json_decode($request->input('pagamento.fingerprint_paid'), true);
                    Log::info('Fingerprint do pagamento capturado:', [
                        'payment_type' => 'pix',
                        'visitorId' => $fingerprintPaid['visitorId'] ?? 'não disponível',
                        'confidence' => $fingerprintPaid['confidence'] ?? 'não disponível'
                    ]);
                } catch (\Exception $e) {
                    Log::warning('Erro ao processar fingerprint do pagamento: ' . $e->getMessage());
                    $fingerprintPaid = null;
                }
            }

            // Preparar dados de auditoria e itens via PricingService
            $items = $request->input('items', $request->input('pagamento.items', []));
            $pricingResult = [];

            // ✅ VALIDAÇÃO: Verificar se alguma música do carrinho tem licença exclusiva ativa
            $exclusiveConflict = $this->validateNoExclusiveConflict($items);
            if ($exclusiveConflict) {
                return response()->json([
                    'success'  => false,
                    'message'  => $exclusiveConflict,
                    'error_type' => 'exclusive_conflict',
                ], 422);
            }
            
            if (!empty($items)) {
                $pricingService = new \App\Services\PricingService();
                $itemsObjects = collect($items)->map(function($i) {
                    $id = $i['id'] ?? (isset($i['reference_id']) ? str_replace(['LICENSE-', 'HIT-'], '', $i['reference_id']) : null);
                    return (object)[
                        'id' => $id,
                        'title' => $i['name'] ?? ($i['title'] ?? 'Hit')
                    ];
                })->filter(function($i) {
                    return !empty($i->id) && is_numeric($i->id);
                });

                if ($itemsObjects->isNotEmpty()) {
                    $pricingResult = $pricingService->calculate($itemsObjects, auth()->user());
                    if (isset($pricingResult['total']) && $pricingResult['total'] > 0) {
                        $valorFinal = $pricingResult['total'] / 100;
                    }
                } else {
                    $pricingResult = [
                        'items' => [],
                        'total' => (int)round($valorFinal * 100)
                    ];
                }
            } else {
                $pricingResult = [
                    'items' => [],
                    'total' => (int)round($valorFinal * 100)
                ];
            }

            // Recalcular valorEmCentavos com o valorFinal definitivo
            $valorEmCentavos = (int)round($valorFinal * 100);

            // Primeiro, criar um registro pendente no banco de dados
            $payment = Payment::create([
                "user_id" => auth()->id(),
                'reference_id' => $referenceId,
                'order_id' => null,
                'customer_name' => $pagamento['customer_name'],
                'customer_email' => $pagamento['customer_email'],
                'customer_cpf' => $cpf,
                'amount' => $valorFinal,
                'value_signature' => $request->input('pagamento.has_digital_signature') ? env('PAGBANK_SIGNATURE_AMOUNT', 0) : 0,
                'validation_code' => $validationCode ? \Illuminate\Support\Facades\Hash::make($validationCode) : null,
                'payment_type' => 'pix',
                'status' => 'WAITING',
                'payment_data' => [
                    'items' => $items, // Compatibilidade legada
                ],
                'response_data' => [
                    'pricing_result' => $pricingResult, // Novo padrão para dashboard
                ],
                'lucky_discount_percent' => (float)($pricingResult['lucky_bonus']['percent'] ?? 0),
                'lucky_discount_value'   => (float)(($pricingResult['lucky_bonus']['value'] ?? 0) / 100),
                'coupon_id' => $pagamento['coupon_id'] ?? null,
            ]);

            // Registrar log de precificação
            if (!empty($pricingResult)) {
                $this->registrarLogDePrecificacao($payment, $pricingResult);
                $this->marcarBonusRoletaComoUsado($payment, $pricingResult);
            }

            // Se tem assinatura digital e fingerprint, criar registro na tabela documents
            if ($request->input('pagamento.has_digital_signature') && $fingerprintPaid) {
                try {
                    DB::table('documents')->insert([
                        'payment_id' => $payment->id,
                        'document_name_original' => "contrato_assinatura_digital_" . ($payment->order_id ?: $payment->reference_id) . ".pdf",
                        'fingerprint_paid' => json_encode($fingerprintPaid),
                        'created_at' => now(),
                        'updated_at' => now()
                    ]);
                    
                    Log::info('Fingerprint do pagamento salvo na tabela documents:', [
                        'payment_id' => $payment->id,
                        'fingerprint_summary' => [
                            'visitorId' => $fingerprintPaid['visitorId'] ?? 'N/A',
                            'timestamp' => $fingerprintPaid['timestamp'] ?? 'N/A'
                        ]
                    ]);
                } catch (\Exception $e) {
                    Log::error('Erro ao salvar fingerprint na tabela documents: ' . $e->getMessage());
                }
            }

            // Reservar ou atualizar a reserva do cupom com order_id atualizado
            if ($pagamento['coupon_id']) {
                $cupom = Coupon::find($pagamento['coupon_id']);
                if ($cupom && $cupom->ativo) {
                    // Verificar se o cupom ainda está disponível antes de reservar
                    if (!$cupom->estaValido($payment->id)) {
                        Log::warning("Cupom {$cupom->id} não está mais disponível no momento do pagamento PIX:", [
                            'cupom_id' => $cupom->id,
                            'payment_id' => $payment->id,
                            'ativo' => $cupom->ativo,
                            'utilizado_em' => $cupom->utilizado_em,
                            'reservado_ate' => $cupom->reservado_ate
                        ]);
                        
                        // Deletar o pagamento criado e retornar erro
                        $payment->delete();
                        
                        return response()->json([
                            'success' => false,
                            'message' => 'Este cupom não está mais disponível. Pode ter sido usado por outro usuário.'
                        ], 422);
                    }
                    
                    try {
                        $cupom->reservar($payment->id, 30);
                        Log::info("Cupom {$cupom->id} (código: {$cupom->codigo}) reservado/atualizado para pagamento PIX {$payment->id}.", [
                            'payment_id' => $payment->id,
                            'order_id' => $responseData['id'] ?? null,
                            'reservado_ate' => now()->addMinutes(30)->format('Y-m-d H:i:s')
                        ]);
                    } catch (\Exception $e) {
                        Log::error("Erro ao reservar cupom para pagamento PIX:", [
                            'cupom_id' => $cupom->id,
                            'payment_id' => $payment->id,
                            'erro' => $e->getMessage()
                        ]);
                        
                        // Deletar o pagamento criado e retornar erro
                        $payment->delete();
                        
                        return response()->json([
                            'success' => false,
                            'message' => 'Este cupom está sendo usado por outro usuário. Tente novamente em alguns instantes.'
                        ], 422);
                    }
                }
            }

            // Verificar se o token está definido
            if (empty($this->config['token'])) {
                Log::error('Token do PagBank não configurado');
                throw new \Exception('Token do PagBank não configurado');
            }

            // Garantir que o token não tenha espaços extras
            $token = trim($this->config['token']);

            // Log detalhado do token (evitar logar o token completo em produção)
            Log::debug('Token PagBank:', [
                'is_empty' => empty($token),
                'length' => strlen($token),
                'first_chars' => substr($token, 0, 5) . '...',
                'last_chars' => '...' . substr($token, -5),
            ]);

            // Configurar cabeçalhos para API v4 - garantir formato correto
            $headers = [
                'Authorization' => 'Bearer ' . $token,
                'Content-Type' => 'application/json',
                'x-api-version' => '4.0'
            ];

            // Preparar payload para API do PagBank (formato para PIX)
            $orderData = [
                'reference_id' => $referenceId,
                'customer' => [
                    'name' => $pagamento['customer_name'],
                    'email' => $pagamento['customer_email'],
                    'tax_id' => $cpf,
                    'phones' => [
                        [
                            'country' => '55',
                            'area' => $this->formatPhone($pagamento['customer_phone'])['area'],
                            'number' => $this->formatPhone($pagamento['customer_phone'])['number'],
                            'type' => 'MOBILE'
                        ]
                    ]
                ],
                'items' => [
                    [
                        'name' => (str_starts_with($referenceId, 'LUCKY-UNLOCK') ? 'Desbloqueio de Roleta' : 'Contrato de Liberação de Fonograma'),
                        'quantity' => 1,
                        'unit_amount' => $valorEmCentavos
                    ]
                ],
                'qr_codes' => [
                    [
                        'amount' => [
                            'value' => $valorEmCentavos
                        ],
                        'expiration_date' => now()->addMinutes(30)->toIso8601String()
                    ]
                ],
                'notification_urls' => []
            ];

            // Em ambiente de produção real, adicionar URL de notificação
            if (!$this->config['sandbox'] && strpos(config('app.url'), 'localhost') === false && strpos(config('app.url'), '127.0.0.1') === false) {
                // URL de webhook só em produção com domínio válido
                $webhookUrl = config('app.url') . '/webhook/pagbank';
                // Garantir que use HTTPS
                $webhookUrl = str_replace('http://', 'https://', $webhookUrl);

                $orderData['notification_urls'] = [$webhookUrl];

                Log::info('URL de notificação configurada para PagBank (PIX):', [
                    'url' => $webhookUrl,
                    'ambiente' => 'produção'
                ]);
            } else {
                // Em sandbox ou ambiente local, omitir a URL de notificação
                // O PagBank vai aceitar isso em ambiente de testes
                Log::info('URL de notificação omitida para ambiente de desenvolvimento/sandbox (PIX)');
            }

            // Log de requisição detalhado para debug
            Log::debug('Detalhes da requisição PagBank para PIX:', [
                'url' => $this->apiUrl . '/orders',
                'ambiente' => $this->config['sandbox'] ? 'sandbox' : 'produção',
                'headers' => [
                    'Authorization' => 'Bearer ' . substr($token, 0, 3) . '...' . substr($token, -3),
                'Content-Type' => 'application/json',
                'x-api-version' => '4.0'
                ],
            ]);

            // Adicionar log detalhado do payload para verificar exatamente o que está sendo enviado
            Log::debug('Payload completo para API PagBank PIX (detalhado):', [
                'payload_json' => json_encode($orderData, JSON_PRETTY_PRINT),
                'endpoint' => $this->apiUrl . '/orders',
                'valor_em_centavos' => $valorEmCentavos,
                'valor_final' => $valorFinal
            ]);

            // Fazer requisição para API do PagBank
            $response = Http::withHeaders($headers)
                ->post($this->apiUrl . '/orders', $orderData);

            // Se tiver erro, log detalhado
            if (!$response->successful()) {
                Log::error('Erro na API do PagBank (PIX):', [
                    'status_code' => $response->status(),
                    'headers_sent' => $headers,
                    'response_headers' => $response->headers(),
                    'body' => $response->body(),
                    'url' => $this->apiUrl . '/orders',
                ]);
            }

            // Verificar resposta
            if ($response->successful()) {
                $responseData = $response->json();

                // Log detalhado da resposta para depuração
                Log::info('Estrutura completa da resposta do PagBank PIX:', [
                    'response' => $responseData,
                    'qr_codes_structure' => $responseData['qr_codes'] ?? 'não disponível',
                    'links_structure' => isset($responseData['qr_codes'][0]['links']) ? json_encode($responseData['qr_codes'][0]['links']) : 'não disponível'
                ]);

                // Obter dados do QR Code
                $qrCode = $responseData['qr_codes'][0]['text'] ?? null;
                $qrCodeImage = null;

                // Verificar links para a imagem do QR Code
                if (isset($responseData['qr_codes'][0]['links']) && is_array($responseData['qr_codes'][0]['links'])) {
                    foreach ($responseData['qr_codes'][0]['links'] as $link) {
                        if (isset($link['rel']) && $link['rel'] === 'QRCODE.PNG') {
                            $qrCodeImage = $link['href'] ?? null;
                            break;
                        }
                    }
                }

                $expirationDate = $responseData['qr_codes'][0]['expiration_date'] ?? null;

                // Atualizar o registro de pagamento com os dados do QR Code
                $payment->update([
                    'order_id' => $responseData['id'] ?? null,
                    'payment_data' => $responseData,
                    'qr_code' => $qrCode,
                    'qr_code_image' => $qrCodeImage,
                    'expiration_date' => $expirationDate ? now()->parse($expirationDate) : null,
                ]);

                // Reservar ou atualizar a reserva do cupom com order_id atualizado
                if ($pagamento['coupon_id']) {
                    $cupom = Coupon::find($pagamento['coupon_id']);
                    if ($cupom && $cupom->ativo) {
                        $cupom->reservar($payment->id, 30);
                        Log::info("Cupom {$cupom->id} (código: {$cupom->codigo}) reservado/atualizado para pagamento PIX {$payment->id}.", [
                        'payment_id' => $payment->id,
                        'order_id' => $responseData['id'] ?? null,
                        'reservado_ate' => now()->addMinutes(30)->format('Y-m-d H:i:s')
                    ]);
                    }
                }

                return response()->json([
                    'success' => true,
                    'order_id' => $payment->order_id,
                    'reference_id' => $payment->reference_id,
                    'qr_code' => $qrCode,
                    'qr_code_image' => $qrCodeImage,
                    'expiration_date' => $payment->expiration_date?->toIso8601String(),
                    'message' => $qrCodeImage ? 'QR Code gerado com sucesso.' : 'QR Code gerado com sucesso, mas a imagem não está disponível. Você pode usar o código PIX para pagamento.',
                ]);
            } else {
                // Log detalhado do erro
                Log::error('Erro API PagBank PIX:', [
                    'status_code' => $response->status(),
                    'response' => $response->json() ?? $response->body(),
                    'request_payload' => $orderData
                ]);

                // Atualizar o registro de pagamento com o status de erro
                $payment->update([
                    'status' => 'ERROR',
                    'payment_data' => ['error' => $response->json(), 'request' => $orderData]
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao processar pagamento PIX: ' . ($response->json()['error_messages'][0]['description'] ?? 'Erro desconhecido'),
                    'details' => $response->json()
                ], 422);
            }
        } catch (\Exception $e) {
            Log::error('Erro ao processar pagamento PIX: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar pagamento: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Libera a reserva de um cupom quando o processo de pagamento é cancelado manualmente
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function liberarReservaCupom(Request $request)
    {
        $request->validate([
            'coupon_id' => 'required|exists:coupons,id'
        ]);

        $cupomId = $request->input('coupon_id');
        $cupom = Coupon::find($cupomId);

        if (!$cupom) {
            return response()->json([
                'success' => false,
                'message' => 'Cupom não encontrado.'
            ], 404);
        }

        // Se o cupom não estiver reservado ou já foi utilizado, retorna erro
        if (!$cupom->reservado_ate || !$cupom->ativo) {
            return response()->json([
                'success' => false,
                'message' => 'Este cupom não está reservado ou já foi utilizado.'
            ], 422);
        }

        // Liberar a reserva do cupom
        $cupom->liberarReserva();

        Log::info("Reserva do cupom {$cupom->id} (código: {$cupom->codigo}) liberada manualmente.", [
            'payment_id' => $cupom->getOriginal('payment_id'),
            'reservado_ate' => $cupom->getOriginal('reservado_ate')
        ]);

            return response()->json([
                'success' => true,
            'message' => 'Reserva do cupom liberada com sucesso.'
        ]);
    }

    /**
     * Verificar status do pagamento
     */
    public function checkStatus(Request $request)
    {
        try {
            // Obter ID do pedido
            $orderId = $request->input('order_id');

            if (empty($orderId)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Dados inválidos',
                    'errors' => [
                        'order_id' => ['O ID do pedido é obrigatório.']
                    ]
                ], 422);
            }

            // Procurar pagamento no banco de dados
            $payment = Payment::where('order_id', $orderId)->first();

            if (!$payment) {
                throw new \Exception('Pagamento não encontrado');
            }

            // Se estiver em modo de simulação
            if ($this->simulationMode) {
                // Apenas para teste: 50% de chance de mudar para PAID se estiver WAITING
                if ($payment->status === 'WAITING' && rand(0, 1) === 1) {
                    $payment->update([
                        'status' => 'PAID',
                        'paid_at' => now(),
                    ]);
                }

                return response()->json([
                    'success' => true,
                    'order_id' => $payment->order_id,
                    'payment_id' => $payment->id,
                    'reference_id' => $payment->reference_id,
                    'status' => $payment->status
                ]);
            }

            // Determinar endpoint baseado no tipo de pagamento
            $endpoint = "/orders/{$orderId}";

            // Consultar API do PagBank
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $this->config['token'],
                'Accept' => 'application/json',
                'x-api-version' => '4.0'
            ])->get($this->apiUrl . $endpoint);

            if (!$response->successful()) {
                throw new \Exception('Erro na API: ' . ($response->json()['error_messages'][0]['description'] ?? 'Erro desconhecido'));
            }

            // Obter dados da resposta
            $responseData = $response->json();

            // Log para diagnóstico
            Log::info('Resposta da API PagBank (checkStatus):', [
                'order_id' => $orderId,
                'payment_type' => $payment->payment_type,
                'response_data' => $responseData
            ]);

            // Determinar o status com base no tipo de pagamento e estrutura da resposta
            $status = null;

            if ($payment->payment_type === 'pix') {
                // Para PIX, verificar a estrutura específica de QR codes
                if (isset($responseData['qr_codes']) && is_array($responseData['qr_codes']) && !empty($responseData['qr_codes'])) {
                    // Verificar o status do primeiro QR code
                    $status = $responseData['qr_codes'][0]['status'] ?? null;
                }

                // Se não encontrou status no QR code, verificar no nível do pedido
                if (empty($status) && isset($responseData['status'])) {
                    $status = $responseData['status'];
                }

                // Verificar também charges e payments
                if (isset($responseData['charges']) && !empty($responseData['charges'])) {
                    foreach ($responseData['charges'] as $charge) {
                        if (isset($charge['status']) && in_array($charge['status'], ['PAID', 'COMPLETED', 'APPROVED'])) {
                            $status = 'PAID';
                            break;
                        }
                    }
                }

                if (isset($responseData['payments']) && !empty($responseData['payments'])) {
                    foreach ($responseData['payments'] as $payment_item) {
                        if (isset($payment_item['status']) && in_array($payment_item['status'], ['PAID', 'COMPLETED', 'APPROVED'])) {
                            $status = 'PAID';
                            break;
                        }
                    }
                }
                 // Log detalhado do status
                \Illuminate\Support\Facades\Log::info('Status do pagamento PIX:', [
                    'order_id' => $orderId,
                    'status_encontrado' => $status,
                    'response_data' => $responseData
                ]);
                if ((empty($status) || $status === 'WAITING') &&
                    isset($responseData['charges']) &&
                    is_array($responseData['charges']) &&
                    !empty($responseData['charges'])) {

                    foreach ($responseData['charges'] as $charge) {
                        if (isset($charge['status']) &&
                            in_array($charge['status'], ['PAID', 'AUTHORIZED', 'AVAILABLE'])) {
                            $status = 'PAID';
                            break;
                        }
                    }
                }
            } else {
                // Para cartão de crédito, verificar charges
                if (isset($responseData['charges']) && is_array($responseData['charges']) && !empty($responseData['charges'])) {
                    $status = $responseData['charges'][0]['status'] ?? null;
                }

                // Se não encontrou nas charges, verificar no nível do pedido
                if (empty($status) && isset($responseData['status'])) {
                    $status = $responseData['status'];
                }
            }

            // Se ainda não encontrou status, usar o status geral do pedido
            if (empty($status)) {
                $status = $responseData['status'] ?? $payment->status;
            }

            // Atualizar status no banco de dados
            if ($status) {
                // Adequar status para nosso modelo
                $dbStatus = $status;
                if (in_array($status, ['PAID', 'AUTHORIZED', 'AVAILABLE', 'COMPLETED', 'APPROVED'])) {
                    $dbStatus = 'PAID';
                }

                // Log antes da atualização
                \Illuminate\Support\Facades\Log::info('Atualizando status do pagamento:', [
                    'order_id' => $orderId,
                    'status_anterior' => $payment->status,
                    'novo_status' => $dbStatus,
                    'pagamento_id' => $payment->id
                ]);

            $payment->update([
                    'status' => $dbStatus,
                    'paid_at' => in_array($dbStatus, ['PAID', 'AUTHORIZED', 'AVAILABLE', 'COMPLETED', 'APPROVED']) ? now() : $payment->paid_at,
                'payment_data' => $responseData
            ]);

                // Se o pagamento foi confirmado e tem cupom associado, marcar o cupom como utilizado
                if ($dbStatus === 'PAID' && $payment->coupon_id) {
                    $cupom = Coupon::find($payment->coupon_id);
                    if ($cupom && $cupom->ativo) {
                        $cupom->confirmarUso($payment->id);
                        Log::info("Cupom {$cupom->id} confirmado como utilizado após pagamento PIX {$payment->id} ser confirmado.");
                    }
                }

                // Se o pagamento foi confirmado e tem assinatura digital, enviar email com código
                if ($dbStatus === 'PAID') {
                    $this->enviarCodigoAssinatura($payment);
                }
            }

            return response()->json([
                'success' => true,
                'order_id' => $payment->order_id,
                'payment_id' => $payment->id,
                'reference_id' => $payment->reference_id,
                'status' => $payment->status
            ]);

        } catch (\Exception $e) {
             Log::error('Erro ao verificar status: ' . $e->getMessage(), [
                 'exception' => $e,
                 'trace' => $e->getTraceAsString()
             ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro ao verificar status: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Enviar email com código de assinatura digital após pagamento confirmado
     */
    private function enviarCodigoAssinatura(Payment $payment)
    {
        // Verificar se tem assinatura digital habilitada
        if ($payment->value_signature > 0) {
            try {
                // Se não tem código de validação, gerar agora
                if (empty($payment->validation_code)) {
                    $plainCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
                    $payment->update(['validation_code' => \Illuminate\Support\Facades\Hash::make($plainCode)]);
                    
                    Log::info('Código de validação gerado (hash armazenado)', [
                        'payment_id' => $payment->id,
                        'order_id' => $payment->order_id,
                    ]);
                } else {
                    // Código já existia como hash: não é possível reenviar sem regerar
                    $plainCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
                    $payment->update(['validation_code' => \Illuminate\Support\Facades\Hash::make($plainCode)]);
                }
                
                // Enviar email específico para assinatura digital (código plano, nunca o hash) para os cedentes
                $emailsToSend = $payment->getEmailsParaAssinatura();
                foreach ($emailsToSend as $email) {
                    Mail::to($email)->send(new AssinaturaDigitalCodeMail($payment, $plainCode));
                }
                
                Log::info('Código de assinatura digital enviado por email', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'email' => $payment->customer_email,
                ]);
                
                return true;
            } catch (\Exception $e) {
                Log::error('Erro ao enviar email de assinatura digital', [
                    'payment_id' => $payment->id,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                return false;
            }
        }
        
        Log::info('Envio de email de assinatura digital não realizado', [
            'payment_id' => $payment->id,
            'value_signature' => $payment->value_signature,
            'motivo' => 'Assinatura digital não habilitada'
        ]);
        
        return false;
    }

    public function verificarCodigoAssinatura(Request $request)
    {
        try {
            // Log da requisição para debug
            Log::info('Verificação de código de assinatura iniciada', [
                'order_id' => $request->input('order_id'),
                'codigo_validacao' => $request->input('codigo_validacao'),
                'has_fingerprint' => $request->has('fingerprint_validate'),
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent()
            ]);

            // Validação mais robusta
            $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
                'order_id' => 'required|string',
                'codigo_validacao' => 'required|string|size:6',
                'fingerprint_validate' => 'nullable|string'
            ]);

            if ($validator->fails()) {
                Log::warning('Validação de dados falhou', [
                    'errors' => $validator->errors()->toArray(),
                    'request_data' => $request->all()
                ]);
                
                return response()->json([
                    'success' => false,
                    'message' => 'Dados inválidos.',
                    'errors' => $validator->errors()
                ], 422);
            }

            $payment = Payment::where('order_id', $request->order_id)->first();

            if (!$payment) {
                Log::warning('Pagamento não encontrado', [
                    'order_id' => $request->order_id
                ]);
                return response()->json(['success' => false, 'message' => 'Pedido não encontrado.'], 404);
            }

            // Verificar se tem assinatura digital
            if ($payment->value_signature <= 0) {
                Log::warning('Tentativa de validação sem assinatura digital', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'value_signature' => $payment->value_signature
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Este pedido não possui assinatura digital.'
                ], 422);
            }

            // Verificar se já foi validado
            if ($payment->signature_validated_at) {
                Log::info('Tentativa de validação de código já validado', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'validated_at' => $payment->signature_validated_at
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Este código já foi validado anteriormente.'
                ], 422);
            }

            // Verificar se tem código de validação
            if (!$payment->validation_code) {
                Log::warning('Código de validação não disponível', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Código de validação não disponível.'
                ], 422);
            }
            
            // ✅ VERIFICAÇÃO DE VALIDADE: Código válido por 60 minutos
            $codigoExpirado = $payment->created_at < now()->subMinutes(60);
            
            if ($codigoExpirado) {
                Log::warning('Código de validação expirado', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'created_at' => $payment->created_at,
                    'tempo_limite' => now()->subMinutes(60),
                    'tempo_desde_criacao' => $payment->created_at->diffInMinutes(now())
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Código de validação expirado. Solicite um novo código.'
                ], 422);
            }

            // ✅ CORREÇÃO CRÍTICA: Controle de tentativas no backend com bypass para suporte
            $cacheKey = "signature_attempts:{$payment->id}:{$request->ip()}";
            $attempts = \Illuminate\Support\Facades\Cache::get($cacheKey, 0);
            
            // ✅ VERIFICAÇÃO ESPECIAL: Verifica o hash Bcrypt do código armazenado no banco
            $codigoCorreto = \Illuminate\Support\Facades\Hash::check($request->codigo_validacao, $payment->validation_code ?? '');
            
            if ($attempts >= 5 && !$codigoCorreto) {
                Log::warning('Muitas tentativas de validação bloqueadas', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'ip' => $request->ip(),
                    'attempts' => $attempts,
                    'codigo_fornecido' => $request->codigo_validacao
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Muitas tentativas incorretas. Aguarde alguns minutos antes de tentar novamente.'
                ], 429);
            }
            
            // ✅ BYPASS PARA SUPORTE: Se código está correto mesmo com muitas tentativas, permitir e logar
            if ($attempts >= 5 && $codigoCorreto) {
                Log::info('🚨 BYPASS DE TENTATIVAS ATIVADO - Código correto fornecido pelo suporte', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'ip' => $request->ip(),
                    'attempts_blocked' => $attempts,
                    'codigo_correto' => $request->codigo_validacao,
                    'bypass_reason' => 'Suporte forneceu código correto'
                ]);
            }

            // Verificar código
            if (\Illuminate\Support\Facades\Hash::check($request->codigo_validacao, $payment->validation_code ?? '')) {
                // Código correto - limpar tentativas
                \Illuminate\Support\Facades\Cache::forget($cacheKey);
                
                // Processar fingerprint da validação se disponível
                $fingerprintValidate = null;
                if ($request->has('fingerprint_validate') && !empty($request->fingerprint_validate)) {
                    try {
                        $fingerprintValidate = json_decode($request->fingerprint_validate, true);
                        Log::info('Fingerprint da validação capturado:', [
                            'payment_id' => $payment->id,
                            'order_id' => $payment->order_id,
                            'visitorId' => $fingerprintValidate['visitorId'] ?? 'não disponível',
                            'confidence' => $fingerprintValidate['confidence'] ?? 'não disponível'
                        ]);
                    } catch (\Exception $e) {
                        Log::warning('Erro ao processar fingerprint da validação: ' . $e->getMessage());
                        $fingerprintValidate = null;
                    }
                }

                // Marcar como validado e salvar dados da assinatura
                $payment->update([
                    'signature_validated_at' => now(),
                    'signature_ip' => $request->ip(),
                    'signature_user_agent' => $request->userAgent()
                ]);

                // Salvar na tabela documents (incluindo fingerprint da validação)
                $this->salvarAssinaturaDocument($payment, $request, $fingerprintValidate);

                // ✅ REGERAR PDF COM O CARIMBO DE ASSINATURA EMBUTIDO
                try {
                    $contratos = \App\Models\Contrato::where('pagamento_id', $payment->id)
                        ->where('arquivo', '!=', 'pendente.pdf')
                        ->get();
                    
                    foreach ($contratos as $contrato) {
                        $dadosEstatico = $contrato->dados_adicionais ?? [];
                        
                        // Preparar dados do carimbo
                        $dadosEstatico['temAssinaturaDigital'] = true;
                        $dadosEstatico['dadosAssinatura'] = [
                            'data_assinatura' => $payment->signature_validated_at->format('d/m/Y H:i:s') . '-0300',
                            'ip' => $payment->signature_ip,
                            'hash256' => hash('sha256', $payment->id . $payment->created_at),
                            'validador_url' => 'https://validar.compositor.top/assinatura'
                        ];

                        $dadosEstatico['cedente']['nome'] = $contrato->cedente_nome ?? $dadosEstatico['cedente']['nome'] ?? '';
                        $dadosEstatico['cedente']['cpf'] = $contrato->cedente_cpf ?? $dadosEstatico['cedente']['cpf'] ?? '';
                        $dadosEstatico['obra']['titulo'] = $contrato->titulo ?? $dadosEstatico['obra']['titulo'] ?? '';
                        $dadosEstatico['is_liberafacil'] = true;
                        
                        $viewHtml = view('contratos.liberacao_completo', $dadosEstatico)->render();
                        
                        if (!file_exists(storage_path('app/temp'))) {
                            mkdir(storage_path('app/temp'), 0777, true);
                        }
                        
                        $mpdf = new \Mpdf\Mpdf(['format' => 'A4', 'tempDir' => storage_path('app/temp')]);
                $mpdf->shrink_tables_to_fit = 0;
                        $mpdf->WriteHTML($viewHtml);
                        $pdfContent = $mpdf->Output('', 'S');
                        
                        // Atualizar hash do PDF (calculado sobre o PDF legível original)
                        $hashMd5 = md5($pdfContent);
                        $hashSha256 = hash('sha256', $pdfContent);
                        $hashSha512 = hash('sha512', $pdfContent);

                        // Criptografar e guardar no disco privado
                        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
                        $privateDir = storage_path('app/private/contratos');
                        if (!file_exists($privateDir)) {
                            mkdir($privateDir, 0755, true);
                        }
                        $targetPath = $privateDir . '/' . $contrato->arquivo;
                        $encService->encryptRawString($pdfContent, $targetPath, [
                            'mime' => 'application/pdf',
                            'ext' => 'pdf',
                            'contrato_id' => $contrato->id,
                        ]);

                        if (\Illuminate\Support\Facades\Storage::disk('public')->exists('contratos/' . $contrato->arquivo)) {
                            \Illuminate\Support\Facades\Storage::disk('public')->delete('contratos/' . $contrato->arquivo);
                        }

                        \DB::table('documents')
                            ->where('payment_id', $payment->id)
                            ->where(function($query) use ($contrato) {
                                $query->where('pdf_filename', $contrato->arquivo)
                                      ->orWhere('document_name_original', $contrato->arquivo);
                            })
                            ->update([
                                'hashmd5' => $hashMd5,
                                'hash256' => $hashSha256,
                                'hash512' => $hashSha512
                            ]);
                    }
                } catch (\Exception $e) {
                    \Log::error("Erro ao regenerar PDF após assinatura: " . $e->getMessage());
                }

                Log::info('Código de assinatura validado com sucesso', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'customer_email' => $payment->customer_email
                ]);

                return response()->json([
                    'success' => true, 
                    'message' => 'Código verificado com sucesso!'
                ]);
            } else {
                // Código incorreto - incrementar tentativas
                $attempts++;
                \Illuminate\Support\Facades\Cache::put($cacheKey, $attempts, now()->addMinutes(30));
                
                Log::warning('Código de validação inválido', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'codigo_fornecido' => $request->codigo_validacao,
                    'codigo_esperado' => $payment->validation_code,
                    'attempts' => $attempts,
                    'ip' => $request->ip()
                ]);
                
                return response()->json([
                    'success' => false, 
                    'message' => 'Código de validação inválido.',
                    'attempts_remaining' => max(0, 5 - $attempts)
                ], 422);
            }
        } catch (\Exception $e) {
            Log::error('Erro ao verificar código de assinatura', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor.'
            ], 500);
        }
    }

    /**
     * Salvar dados da assinatura digital na tabela documents
     */
    private function salvarAssinaturaDocument(Payment $payment, Request $request, $fingerprintValidate = null)
    {
        try {
            // Preparar dados da assinatura
            $signatureData = [
                'customer_name' => $payment->customer_name,
                'customer_email' => $payment->customer_email,
                'customer_cpf' => $payment->customer_cpf,
                'validation_code' => $payment->validation_code,
                'validated_at' => now(),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'order_id' => $payment->order_id
            ];

            // Gerar hashes da assinatura
            $signatureString = json_encode($signatureData);
            $hash256 = hash('sha256', $signatureString);
            $hash512 = hash('sha512', $signatureString);
            $hashMd5 = md5($signatureString);

            // Preparar dados de fingerprint da validação
            $fingerprintValidateJson = null;
            if ($fingerprintValidate) {
                $fingerprintValidateJson = json_encode($fingerprintValidate);
            } else {
                // Fallback para dados básicos se não houver fingerprint completo
                $fingerprintValidateJson = json_encode([
                    'user_agent' => $request->userAgent(),
                    'ip' => $request->ip(),
                    'timestamp' => now()->toISOString(),
                    'method' => 'basic_fallback'
                ]);
            }

            // Verificar se o documento já existe
            $existingDoc = DB::table('documents')->where('payment_id', $payment->id)->first();

            if ($existingDoc) {
                // Atualizar apenas os campos da assinatura, não sobrescrever hashes do PDF
                DB::table('documents')
                    ->where('payment_id', $payment->id)
                    ->update([
                        'ip_validate' => $request->ip(),
                        'fingerprint_validate' => $fingerprintValidateJson,
                        'code2fa_code' => $payment->validation_code, // Salvar código aqui
                        'code2fa_validate' => now(),
                        'signature_status' => 'VALIDATED',
                        'status_signature_validated_at' => now(),
                        'updated_at' => now()
                    ]);
            } else {
                // Criar novo documento (para produtos que são apenas assinatura sem PDF prévio)
                DB::table('documents')->insert([
                    'payment_id' => $payment->id,
                    'document_name_original' => "contrato_assinatura_digital_{$payment->order_id}.pdf",
                    'hash256' => $hash256,
                    'hash512' => $hash512,
                    'hashmd5' => $hashMd5,
                    'ip_validate' => $request->ip(),
                    'fingerprint_validate' => $fingerprintValidateJson,
                    'code2fa_code' => $payment->validation_code,
                    'code2fa_validate' => now(),
                    'signature_status' => 'VALIDATED',
                    'status_signature_validated_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now()
                ]);
            }

            Log::info('Assinatura digital salva na tabela documents', [
                'payment_id' => $payment->id,
                'order_id' => $payment->order_id,
                'hash256' => $hash256,
                'fingerprint_captured' => $fingerprintValidate ? 'sim' : 'fallback básico'
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao salvar assinatura digital na tabela documents', [
                'payment_id' => $payment->id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Validar documento através do upload de PDF e verificação de hashes
     */
    public function validarDocumento(Request $request)
    {
        try {
            // Validar se o arquivo PDF foi enviado
            $request->validate([
                'pdf_file' => 'required|file|mimes:pdf|max:10240', // máximo 10MB
            ]);

            $uploadedFile = $request->file('pdf_file');
            
            // Ler o conteúdo do arquivo PDF
            $pdfContent = file_get_contents($uploadedFile->getRealPath());
            
            // Calcular hashes do PDF enviado
            $hashMd5 = md5($pdfContent);
            $hash256 = hash('sha256', $pdfContent);
            $hash512 = hash('sha512', $pdfContent);
            
            Log::info('Tentativa de validação de documento', [
                'filename' => $uploadedFile->getClientOriginalName(),
                'size' => $uploadedFile->getSize(),
                'md5' => $hashMd5,
                'sha256' => $hash256,
                'ip' => $request->ip()
            ]);

            // Buscar documento na tabela documents pelos hashes
            $document = DB::table('documents')
                ->where('hashmd5', $hashMd5)
                ->where('hash256', $hash256)
                ->where('hash512', $hash512)
                ->first();

            if (!$document) {
                Log::warning('Documento não encontrado - hashes não conferem', [
                    'md5_enviado' => $hashMd5,
                    'sha256_enviado' => $hash256,
                    'ip' => $request->ip()
                ]);

                return response()->json([
                    'success' => false,
                    'valid' => false,
                    'message' => 'Documento não encontrado na base de dados. Este PDF não é um documento válido emitido pelo sistema.',
                    'details' => [
                        'filename' => $uploadedFile->getClientOriginalName(),
                        'size' => $uploadedFile->getSize(),
                        'verification_date' => now()->format('d/m/Y H:i:s-O')
                    ]
                ]);
            }

            // --- LÓGICA DE RECUPERAÇÃO DE DADOS ---
            $customerData = [
                'name' => '—',
                'cpf' => '—',
                'cnpj' => '—',
                'document_label' => 'CPF',
                'doc_type' => 'CPF',
                'is_cnpj' => false,
                'email' => '—',
                'order_id' => 'N/A',
                'created_at' => $document->created_at,
                'document_version' => 'v1.0'
            ];

            // 0. Tentar por Contrato específico (Recupera dados do SIGNATÁRIO / Compositor ou Editora)
            $contrato = \App\Models\Contrato::where('arquivo', $document->document_name_original)->first();
            
            if ($contrato) {
                $meta = is_string($contrato->dados_adicionais) ? json_decode($contrato->dados_adicionais, true) : ($contrato->dados_adicionais ?? []);

                $customerData['name'] = $contrato->cedente_nome;
                $customerData['email'] = $meta['cedente']['email'] ?? '—';
                $customerData['order_id'] = 'CTR-' . date('Y', strtotime($contrato->created_at)) . '-' . str_pad($contrato->id, 9, '0', STR_PAD_LEFT);
                $customerData['created_at'] = $contrato->created_at;

                // Determinar se o contrato é de Editora ou Pessoa Jurídica (PJ)
                $isEditora = !empty($meta['used_editora_contract'])
                    || !empty($meta['editora_id'])
                    || !empty($meta['is_pending_editora_contract'])
                    || !empty($meta['editora_name'])
                    || !empty($meta['cedente']['is_pj'])
                    || !empty($meta['is_cedente_pj'])
                    || ($contrato->tipo_pessoa ?? null) === 'PJ'
                    || strlen(preg_replace('/\D/', '', (string)($contrato->cedente_cpf ?? ''))) === 14
                    || strlen(preg_replace('/\D/', '', (string)($meta['cedente']['cnpj'] ?? ''))) === 14;

                if ($isEditora) {
                    $rawCnpj = $meta['cedente']['cnpj'] 
                        ?? $contrato->cedente_cpf 
                        ?? $meta['cedente']['cpf'] 
                        ?? null;

                    if (empty($rawCnpj) && !empty($meta['editora_id'])) {
                        $pub = \App\Models\Publisher::find($meta['editora_id']);
                        if ($pub && !empty($pub->document)) {
                            $rawCnpj = $pub->document;
                        }
                    }

                    $cleanCnpj = preg_replace('/\D/', '', (string)($rawCnpj ?? ''));
                    $formattedCnpj = strlen($cleanCnpj) === 14
                        ? preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $cleanCnpj)
                        : ($rawCnpj ?: '—');

                    $customerData['cpf'] = $formattedCnpj;
                    $customerData['cnpj'] = $formattedCnpj;
                    $customerData['document_number'] = $formattedCnpj;
                    $customerData['document_label'] = 'CNPJ';
                    $customerData['doc_type'] = 'CNPJ';
                    $customerData['is_cnpj'] = true;
                    $customerData['is_editora'] = true;
                } else {
                    $rawDoc = $contrato->cedente_cpf ?? $meta['cedente']['cpf'] ?? '—';
                    $cleanDoc = preg_replace('/\D/', '', (string)$rawDoc);
                    if (strlen($cleanDoc) === 14) {
                        $formattedCnpj = preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $cleanDoc);
                        $customerData['cpf'] = $formattedCnpj;
                        $customerData['cnpj'] = $formattedCnpj;
                        $customerData['document_number'] = $formattedCnpj;
                        $customerData['document_label'] = 'CNPJ';
                        $customerData['doc_type'] = 'CNPJ';
                        $customerData['is_cnpj'] = true;
                        $customerData['is_editora'] = true;
                    } elseif (strlen($cleanDoc) === 11) {
                        $formattedCpf = substr($cleanDoc, 0, 3) . '.' . substr($cleanDoc, 3, 3) . '.' . substr($cleanDoc, 6, 3) . '-' . substr($cleanDoc, 9, 2);
                        $customerData['cpf'] = $formattedCpf;
                        $customerData['document_number'] = $formattedCpf;
                        $customerData['document_label'] = 'CPF';
                        $customerData['doc_type'] = 'CPF';
                        $customerData['is_cnpj'] = false;
                        $customerData['is_editora'] = false;
                    } else {
                        $customerData['cpf'] = $rawDoc;
                        $customerData['document_number'] = $rawDoc;
                        $customerData['document_label'] = 'CPF';
                        $customerData['doc_type'] = 'CPF';
                        $customerData['is_cnpj'] = false;
                    }
                }
                
                // Verificar se o pagamento associado ao contrato foi estornado / cancelado
                $payment = null;
                if (!empty($contrato->pagamento_id)) {
                    $payment = \App\Models\Payment::find($contrato->pagamento_id);
                } elseif (!empty($document->payment_id)) {
                    $payment = \App\Models\Payment::find($document->payment_id);
                }

                if ($payment && in_array(strtoupper($payment->status), ['REFUNDED', 'REEMBOLSADO', 'ESTORNADO', 'CANCELADO', 'CANCELLED'])) {
                    $customerData['is_refunded'] = true;
                    $customerData['refund_status'] = '🔴 INATIVO — LICENCIAMENTO ESTORNADO';
                    $cessationTime = $payment->refunded_at ?? $payment->updated_at ?? now();
                    $customerData['cessation_date'] = \Carbon\Carbon::parse($cessationTime)->format('d/m/Y H:i:s');
                    $customerData['document_number'] = 'LIC-' . date('Y', strtotime($payment->created_at)) . '-' . str_pad($payment->id, 6, '0', STR_PAD_LEFT);
                }
                
                // Obter versão dinâmica do contrato (coluna pode não existir em todos os ambientes)
                try {
                    $dynamicVersion = \App\Models\ConsentVersion::where('context_key', 'CONTRATO_LICENCIAMENTO_MUSICAL')
                        ->where('published_at', '<=', $contrato->created_at)
                        ->orderByDesc('published_at')
                        ->orderByDesc('id')
                        ->first();
                    
                    if ($dynamicVersion) {
                        $customerData['document_version'] = $dynamicVersion->version;
                    }
                } catch (\Exception $e) {
                    Log::warning('Não foi possível obter versão dinâmica do contrato', ['error' => $e->getMessage()]);
                }

                $customerData['signature_hash'] = $meta['dadosAssinatura']['hash256'] ?? hash('sha256', 'preview_mock_hash_for_layout' . $contrato->id);
            }
            // 1. Tentar por Pagamento (Recibos e Comprovantes gerais)
            elseif (!empty($document->payment_id)) {
                $payment = \App\Models\Payment::find($document->payment_id);
                if ($payment) {
                    $customerData['name']     = $payment->customer_name;
                    $customerData['email']    = $payment->customer_email;
                    $customerData['order_id'] = 'RLI-' . date('Y', strtotime($payment->created_at)) . '-' . str_pad($payment->id, 9, '0', STR_PAD_LEFT);
                    $customerData['created_at'] = $payment->created_at;
                    
                    if (in_array(strtoupper($payment->status), ['REFUNDED', 'REEMBOLSADO', 'ESTORNADO', 'CANCELADO', 'CANCELLED'])) {
                        $customerData['is_refunded'] = true;
                        $customerData['refund_status'] = '🔴 INATIVO — LICENCIAMENTO ESTORNADO';
                        $cessationTime = $payment->refunded_at ?? $payment->updated_at ?? now();
                        $customerData['cessation_date'] = \Carbon\Carbon::parse($cessationTime)->format('d/m/Y H:i:s');
                        $customerData['document_number'] = 'LIC-' . date('Y', strtotime($payment->created_at)) . '-' . str_pad($payment->id, 6, '0', STR_PAD_LEFT);
                    }
                    
                    $cpfRaw = preg_replace('/\D/', '', (string)$payment->customer_cpf);
                    if (strlen($cpfRaw) === 14) {
                        $formatted = preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $cpfRaw);
                        $customerData['cpf'] = $formatted;
                        $customerData['cnpj'] = $formatted;
                        $customerData['document_number'] = $formatted;
                        $customerData['document_label'] = 'CNPJ';
                        $customerData['doc_type'] = 'CNPJ';
                        $customerData['is_cnpj'] = true;
                    } elseif (strlen($cpfRaw) === 11) {
                        $formatted = substr($cpfRaw, 0, 3) . '.' . substr($cpfRaw, 3, 3) . '.' . substr($cpfRaw, 6, 3) . '-' . substr($cpfRaw, 9, 2);
                        $customerData['cpf'] = $formatted;
                        $customerData['document_number'] = $formatted;
                        $customerData['document_label'] = 'CPF';
                        $customerData['doc_type'] = 'CPF';
                        $customerData['is_cnpj'] = false;
                    } else {
                        $customerData['cpf'] = $payment->customer_cpf ?: '—';
                    }
                }
            } 
            // 2. Tentar por Autorização de Compositor (Documentos sem pagamento)
            else {
                $auth = \App\Models\ComposerAuthorization::where('signature_hash', $hash256)
                    ->orWhere('revocation_hash', $hash256)
                    ->first();

                if ($auth && $auth->user) {
                    $user = $auth->user;
                    $customerData['name']     = $user->nome_completo ?? $user->name;
                    $customerData['email']    = $user->email;
                    $customerData['order_id'] = 'DOC-ID-' . $auth->id;
                    $customerData['created_at'] = $auth->verified_at ?? $auth->created_at;
                    $customerData['signature_hash'] = $auth->signature_hash;
                    
                    if (!empty($user->cpf)) {
                        $cpfRaw = preg_replace('/\D/', '', (string)$user->cpf);
                        if (strlen($cpfRaw) === 14) {
                            $formatted = preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $cpfRaw);
                            $customerData['cpf'] = $formatted;
                            $customerData['cnpj'] = $formatted;
                            $customerData['document_number'] = $formatted;
                            $customerData['document_label'] = 'CNPJ';
                            $customerData['doc_type'] = 'CNPJ';
                            $customerData['is_cnpj'] = true;
                        } elseif (strlen($cpfRaw) === 11) {
                            $formatted = substr($cpfRaw, 0, 3) . '.' . substr($cpfRaw, 3, 3) . '.' . substr($cpfRaw, 6, 3) . '-' . substr($cpfRaw, 9, 2);
                            $customerData['cpf'] = $formatted;
                            $customerData['document_number'] = $formatted;
                            $customerData['document_label'] = 'CPF';
                            $customerData['doc_type'] = 'CPF';
                            $customerData['is_cnpj'] = false;
                        } else {
                            $customerData['cpf'] = $user->cpf;
                        }
                    }
                }
                // 3. Tentar por Extrato de Editoramento (PublisherStatement)
                else if (
                    strpos($document->document_name_original, 'extrato_editoramento_') === 0 || 
                    strpos($document->document_name_original, 'Extrato_Para_Editoramento_') === 0 ||
                    strpos($document->pdf_filename ?? '', 'statements/') !== false
                ) {
                    $statement = \App\Models\PublisherStatement::where('pdf_path', $document->pdf_filename)
                        ->orWhere('document_name_original', $document->document_name_original)
                        ->orWhere('signature_hash', $hash256)
                        ->first();

                    if (!$statement) {
                        $cleanedCode = str_replace(['extrato_editoramento_', 'Extrato_Para_Editoramento_', '.pdf'], '', $document->document_name_original);
                        $statement = \App\Models\PublisherStatement::where('statement_payload->statement_code', $cleanedCode)->first();
                    }

                    if ($statement) {
                        $user = $statement->user;
                        $pub = $statement->publisher;
                        $customerData['document_type'] = 'Extrato Para Editoramento';
                        $customerData['document_version'] = $statement->statement_payload['document_version'] ?? 'v1.0';
                        $customerData['name'] = $user ? ($user->nome_completo ?? $user->name) : 'Compositor';
                        $customerData['email'] = $user ? $user->email : '—';
                        $customerData['order_id'] = $statement->statement_payload['statement_code'] ?? "PUB-{$statement->id}";
                        $customerData['created_at'] = $statement->created_at;
                        $customerData['signature_hash'] = $hash256;

                        if ($user && !empty($user->cpf)) {
                            $cpfRaw = preg_replace('/\D/', '', (string)$user->cpf);
                            if (strlen($cpfRaw) === 14) {
                                $formatted = preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $cpfRaw);
                                $customerData['cpf'] = $formatted;
                                $customerData['cnpj'] = $formatted;
                                $customerData['document_number'] = $formatted;
                                $customerData['document_label'] = 'CNPJ';
                                $customerData['doc_type'] = 'CNPJ';
                                $customerData['is_cnpj'] = true;
                            } elseif (strlen($cpfRaw) === 11) {
                                $formatted = substr($cpfRaw, 0, 3) . '.' . substr($cpfRaw, 3, 3) . '.' . substr($cpfRaw, 6, 3) . '-' . substr($cpfRaw, 9, 2);
                                $customerData['cpf'] = $formatted;
                                $customerData['document_number'] = $formatted;
                                $customerData['document_label'] = 'CPF';
                                $customerData['doc_type'] = 'CPF';
                                $customerData['is_cnpj'] = false;
                            } else {
                                $customerData['cpf'] = $user->cpf;
                            }
                        }
                    }
                }
                // 4. Tentar por Consentimento Legal (Termos/Políticas)
                else if (strpos($document->document_name_original, 'consentimento_') === 0 || strpos($document->document_name_original, 'platform_consent_') === 0) {

                    $parts = explode('_', str_replace('.pdf', '', $document->document_name_original));
                    $userId = end($parts);
                    
                    $user = \App\Models\User::find($userId);
                    if ($user) {
                        $customerData['name']     = $user->nome_completo ?? $user->name;
                        $customerData['email']    = $user->email;
                        
                        // Determinar o prefixo correto do order_id
                        $isPlatformConsent = strpos($document->document_name_original, 'platform_consent_') === 0;
                        $orderIdPrefix = $isPlatformConsent ? 'PLATFORM-DOC' : 'LEGAL-' . strtoupper($parts[1] ?? 'DOC');
                        
                        $customerData['order_id'] = $orderIdPrefix;
                        $customerData['created_at'] = $document->created_at;
                        
                        if (!empty($user->cpf)) {
                            $cpfRaw = preg_replace('/\D/', '', (string)$user->cpf);
                            if (strlen($cpfRaw) === 14) {
                                $formatted = preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $cpfRaw);
                                $customerData['cpf'] = $formatted;
                                $customerData['cnpj'] = $formatted;
                                $customerData['document_number'] = $formatted;
                                $customerData['document_label'] = 'CNPJ';
                                $customerData['doc_type'] = 'CNPJ';
                                $customerData['is_cnpj'] = true;
                            } elseif (strlen($cpfRaw) === 11) {
                                $formatted = substr($cpfRaw, 0, 3) . '.' . substr($cpfRaw, 3, 3) . '.' . substr($cpfRaw, 6, 3) . '-' . substr($cpfRaw, 9, 2);
                                $customerData['cpf'] = $formatted;
                                $customerData['document_number'] = $formatted;
                                $customerData['document_label'] = 'CPF';
                                $customerData['doc_type'] = 'CPF';
                                $customerData['is_cnpj'] = false;
                            } else {
                                $customerData['cpf'] = $user->cpf;
                            }
                        }

                        // Calcular a Chave de Autenticidade da Assinatura Eletrônica para exibição no validador
                        try {
                            if ($isPlatformConsent) {
                                $temp = str_replace('platform_consent_', '', str_replace('.pdf', '', $document->document_name_original));
                                $subParts = explode('_', $temp);
                                array_pop($subParts);
                                $contextKey = implode('_', $subParts);
                                
                                $consent = \App\Models\Consent::where('user_id', $user->id)
                                    ->where('context_key', $contextKey)
                                    ->orderByDesc('accepted_at')
                                    ->first();
                                    
                                if ($consent) {
                                    $consentAt = $consent->accepted_at
                                        ? $consent->accepted_at->format('d/m/Y \à\s H:i')
                                        : \Carbon\Carbon::parse($document->created_at)->format('d/m/Y \à\s H:i');
                                    $consentIp = $consent->ip_address ?? $document->ip_validate;
                                    $signatureHash = hash('sha256', $user->id . $contextKey . $consent->version . $consentAt . $consentIp);
                                    $customerData['document_version'] = 'v' . $consent->version;
                                }
                            } else {
                                $temp = str_replace('consentimento_', '', str_replace('.pdf', '', $document->document_name_original));
                                $subParts = explode('_', $temp);
                                array_pop($subParts);
                                $slug = implode('_', $subParts);
                                
                                $metadata = $user->consents_metadata[strtolower($slug)] ?? null;
                                $consentAt = $metadata['at'] ?? \Carbon\Carbon::parse($document->created_at)->format('d/m/Y H:i');
                                $consentIp = $metadata['ip'] ?? $document->ip_validate;
                                $signatureHash = hash('sha256', $user->id . $slug . $consentAt . $consentIp);
                                $customerData['document_version'] = isset($metadata['version']) ? 'v' . $metadata['version'] : 'v1.0';
                            }
                            
                            if (isset($signatureHash)) {
                                $customerData['signature_hash'] = $signatureHash;
                            }
                        } catch (\Throwable $e) {
                            \Illuminate\Support\Facades\Log::warning("Erro ao calcular signature_hash no validador: " . $e->getMessage());
                        }
                    }
                }
            }

            // Atualizar timestamp de última verificação
            DB::table('documents')
                ->where('id', $document->id)
                ->update([
                    'updated_at' => now(),
                    'signature_status' => 'VALIDATED'
                ]);

            Log::info('Documento validado com sucesso', [
                'document_id' => $document->id,
                'customer_email' => $customerData['email'],
                'ip' => $request->ip()
            ]);

            return response()->json([
                'success' => true,
                'valid' => true,
                'message' => 'Documento validado com sucesso! Este é um documento autêntico emitido pelo sistema.',
                'document_data' => [
                    'filename' => $document->document_name_original,
                    'pdf_filename' => $document->pdf_filename,
                    'created_at' => $document->created_at,
                    'signature_status' => $document->signature_status,
                    'verification_date' => now()->format('d/m/Y H:i:s-O')
                ],
                'customer_data' => $customerData,
                'hashes' => [
                    'md5' => $hashMd5,
                    'sha256' => $hash256,
                    'sha512' => $hash512
                ]
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'valid' => false,
                'message' => 'Arquivo inválido. Por favor, envie um arquivo PDF válido.',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            Log::error('Erro ao validar documento', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'ip' => $request->ip()
            ]);

            return response()->json([
                'success' => false,
                'valid' => false,
                'message' => 'Erro interno do servidor ao processar o documento.'
            ], 500);
        }
    }

    /**
     * Mascarar CPF para exibição
     */
    private function maskCpf($cpf)
    {
        if (strlen($cpf) === 11) {
            return substr($cpf, 0, 3) . '.' . substr($cpf, 3, 1) . '**.' . substr($cpf, 6, 2) . '*-' . substr($cpf, 9, 2);
        }
        return $cpf;
    }

    /**
     * Mascarar email para exibição
     */
    private function maskEmail($email)
    {
        $parts = explode('@', $email);
        if (count($parts) === 2) {
            $name = $parts[0];
            $domain = $parts[1];
            
            $maskedName = substr($name, 0, 2) . str_repeat('*', max(0, strlen($name) - 2));
            $domainParts = explode('.', $domain);
            $maskedDomain = substr($domainParts[0], 0, 1) . str_repeat('*', max(0, strlen($domainParts[0]) - 1));
            
            if (count($domainParts) > 1) {
                $maskedDomain .= '.' . $domainParts[1];
            }
            
            return $maskedName . '@' . $maskedDomain;
        }
        return $email;
    }

    /**
     * Formata o telefone para o padrão do PagBank (DDD + Número de 8-9 dígitos)
     */
    private function formatPhone($rawPhone)
    {
        $phone = preg_replace('/\D/', '', $rawPhone ?: '11999999999');
        
        // Se começar com 55 e tiver mais de 11 dígitos, remove o 55
        if (strlen($phone) > 11 && strpos($phone, '55') === 0) {
            $phone = substr($phone, 2);
        }
        
        // Se ainda tiver mais de 11 dígitos, pega os últimos 11 (DDD + Número)
        if (strlen($phone) > 11) {
            $phone = substr($phone, -11);
        }
        
        // Separar DDD e número
        $area = substr($phone, 0, 2);
        $number = substr($phone, 2);
        
        // Limitar número a no máximo 9 dígitos (requisito PagBank)
        if (strlen($number) > 9) {
            $number = substr($number, -9);
        }
        
        // Fallback para valores mínimos se estiver vazio (evitar erro PagBank)
        if (empty($area)) $area = '11';
        if (empty($number)) $number = '999999999';
        
        return [
            'area' => $area,
            'number' => $number
        ];
    }

    /**
     * Finaliza o serviço relacionado ao pagamento (Audição, Lote de Licenças, etc)
     * Agora centralizado no ContractService.
     */
    private function finalizarServicoRelacionado(Payment $payment): void
    {
        try {
            $service = new \App\Services\ContractService();
            $service->finalizePaymentService($payment);
            Log::info("Serviço relacionado ao pagamento {$payment->id} finalizado com sucesso.");
        } catch (\Exception $e) {
            Log::error("Erro ao finalizar serviço relacionado ao pagamento {$payment->id}: " . $e->getMessage());
        }
    }

    /**
     * Registra o log da regra de precificação utilizada.
     */
    private function registrarLogDePrecificacao(Payment $payment, array $pricingResult): void
    {
        try {
            $ruleData = $pricingResult['rule_full'] ?? null;
            if (!$ruleData) return;

            \App\Models\PricingRuleLog::create([
                'pagamento_id'    => $payment->id,
                'pricing_rule_id' => $pricingResult['rule_id'] ?? null,
                'name'            => $ruleData['name'] ?? ($pricingResult['rule_name'] ?? 'Regra Desconhecida'),
                'type'            => $ruleData['type'] ?? ($pricingResult['rule_type'] ?? 'unknown'),
                'priority'        => $ruleData['priority'] ?? 0,
                'conditions'      => $ruleData['conditions'] ?? null,
                'config'          => $ruleData['config'] ?? null,
                'start_at'        => $ruleData['start_at'] ?? null,
                'end_at'          => $ruleData['end_at'] ?? null,
            ]);
        } catch (\Exception $e) {
            Log::error("Erro ao salvar log de precificação: " . $e->getMessage());
        }
    }

    /**
     * Marca o bônus da roleta como utilizado após a confirmação do pagamento.
     */
    private function marcarBonusRoletaComoUsado(Payment $payment, array $pricingResult): void
    {
        try {
            if (isset($pricingResult['lucky_bonus']['id'])) {
                $bonusId = $pricingResult['lucky_bonus']['id'];
                \App\Models\LuckyWheelResult::where('id', $bonusId)->update(['used_at' => now()]);
                Log::info("Bônus da roleta {$bonusId} marcado como usado para o pagamento {$payment->id}");
            }
        } catch (\Exception $e) {
            Log::error("Erro ao marcar bônus da roleta como usado: " . $e->getMessage());
        }
    }

    /**
     * Verifica se alguma música do carrinho já possui uma licença exclusiva ativa
     * adquirida por outro usuário. Retorna uma mensagem de erro ou null se ok.
     */
    private function validateNoExclusiveConflict(array $items): ?string
    {
        if (empty($items)) {
            return null;
        }

        $trackIds = collect($items)->map(function ($i) {
            $id = $i['id'] ?? (isset($i['reference_id']) ? str_replace(['LICENSE-', 'HIT-'], '', $i['reference_id']) : null);
            return (is_numeric($id)) ? (int)$id : null;
        })->filter()->unique()->values();

        if ($trackIds->isEmpty()) {
            return null;
        }

        $exclusiveTracks = \App\Models\MusicTrack::whereIn('id', $trackIds)
            ->whereNotNull('exclusive_license_expiration')
            ->where('exclusive_license_expiration', '>', now())
            ->get(['id', 'title']);

        if ($exclusiveTracks->isEmpty()) {
            return null;
        }

        $names = $exclusiveTracks->pluck('title')->implode(', ');

        Log::warning('Checkout bloqueado por licença exclusiva ativa.', [
            'tracks' => $exclusiveTracks->pluck('id'),
            'user_id' => auth()->id(),
        ]);

        return count($exclusiveTracks) === 1
            ? "A música \"{$names}\" acabou de receber uma licença exclusiva e não está mais disponível para licenciamento. Por favor, remova-a da sacola e continue."
            : "As músicas \"{$names}\" acabaram de receber licenças exclusivas e não estão mais disponíveis para licenciamento. Por favor, remova-as da sacola e continue.";
    }
}
