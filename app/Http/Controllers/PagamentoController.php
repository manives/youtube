<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Payment;
use Carbon\Carbon;
use Exception;

class PagamentoController extends Controller
{
    /**
     * Calcula o preço dinâmico baseado nas regras de negócio.
     */
    public function calcularPreco(Request $request)
    {
        try {
            $items = collect($request->input('items', []));
            $pricingService = new \App\Services\PricingService();
            $itemsObjects = $items->map(fn($item) => (object)$item);
            $context = $request->only(['landpage_slug', 'target_context', 'is_audition']);
            $result = $pricingService->calculate($itemsObjects, auth()->user(), $context);

            return response()->json(['success' => true, 'pricing' => $result]);
        } catch (\Exception $e) {
            \Log::error('Erro ao calcular preço: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Erro ao calcular preço dinâmico'], 500);
        }
    }

    protected $apiToken;
    protected $apiUrl;
    protected $simulationMode = false;

    public function __construct()
    {
        $this->apiToken = config('services.pagbank.token');
        $isSandbox      = config('services.pagbank.sandbox', true);
        $this->apiUrl   = $isSandbox
            ? config('services.pagbank.sandbox_url', 'https://sandbox.api.pagseguro.com')
            : config('services.pagbank.production_url', 'https://api.pagseguro.com');
        $this->simulationMode = !app()->environment('production') && (bool)config('services.pagbank.simulation_mode', false);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // PIX
    // ──────────────────────────────────────────────────────────────────────────

    public function processarPagamentoPix(Request $request)
    {
        \Log::emergency("PIX DEBUG: Iniciando processamento", ['payload' => $request->all()]);

        // Se os dados vierem aninhados em 'pagamento', trazemos para o nível superior antes de validar
        if ($request->has('pagamento')) {
            $request->merge($request->input('pagamento'));
        }

        $request->validate([
            'customer_name'  => 'required|string|max:255',
            'customer_email' => 'required|email|max:255',
            'customer_cpf'   => 'required|string|max:14',
            'reference'      => 'required|string|max:255',
        ]);

        try {
            $payload = array_merge($request->all(), (array)$request->json()->all(), (array)$request->input());
            if ($request->has('pagamento')) {
                $payload = array_merge($payload, (array)$request->input('pagamento'));
            }

            $reference      = $payload['reference'] ?? $request->input('reference', '');
            $requestItems   = collect($payload['items'] ?? $request->input('items', []));
            $targetContext  = $payload['target_context'] ?? $request->input('target_context', '');
            $isAuditionBool = !empty($payload['is_audition']) || $request->boolean('is_audition');

            $isAudition    = str_contains((string)$reference, 'AUDITION-') || $targetContext === 'audition' || $isAuditionBool;
            $isExtension   = str_contains((string)$reference, 'EXTENSAO-');
            $isExclusivity = str_contains((string)$reference, 'EXCLUSIVIDADE-');
            $isInvoice     = str_starts_with((string)$reference, 'INVOICE-') || str_starts_with((string)$reference, 'FATURA-') || $targetContext === 'invoice_settlement' || !empty($payload['is_invoice']);

            // ✅ VALIDAÇÃO: Bloquear checkout se alguma música já tem licença exclusiva ativa
            if (!$isAudition && !$isExtension && !$isExclusivity && !$isInvoice) {
                $conflictResult = $this->validateNoExclusiveConflict($requestItems->toArray());
                if ($conflictResult) {
                    return response()->json([
                        'success'    => false,
                        'message'    => $conflictResult['message'],
                        'track_ids'  => $conflictResult['track_ids'],
                        'error_type' => 'exclusive_conflict',
                    ], 422);
                }
            }

            if ($isAudition) {
                $auditionId = str_replace('AUDITION-', '', (string)$reference);
                $audition = $auditionId ? \App\Models\Audition::find($auditionId) : null;
                
                $defaultHitPrice = 500; // R$ 5,00 por hit de audição
                
                // Mapear itens garantindo o preço correto de audição (500 centavos)
                $itemsObjects = $requestItems->map(fn($i) => (object)[
                    'id' => str_replace(['HIT-', 'LICENSE-'], '', $i['reference_id'] ?? ($i['id'] ?? '')),
                    'title' => $i['name'] ?? ($i['title'] ?? 'Hit'),
                    'price' => (int)($i['unit_amount'] ?? ($i['price'] ?? $defaultHitPrice)),
                ]);

                $baseTotalCentavos = ($audition && $audition->total_credits > 0) 
                    ? ($audition->total_credits * 100) 
                    : $itemsObjects->sum('price');

                // Check for promotional pricing rules targeted at Audition context
                $pricingService = new \App\Services\PricingService();
                $calculated = $pricingService->calculate($itemsObjects, auth()->user(), ['target_context' => 'audition', 'is_audition' => true]);

                if ($calculated && isset($calculated['rule_id']) && $calculated['rule_type'] !== 'progressive') {
                    $pricingResult = $calculated;
                    $totalAmountCentavos = $calculated['total'];
                } else {
                    $totalAmountCentavos = $baseTotalCentavos;
                    $pricingResult = [
                        'rule_id' => 'AUDITION',
                        'rule_name' => 'Preço de Audição',
                        'rule_type' => 'fixed',
                        'subtotal' => $totalAmountCentavos,
                        'total' => $totalAmountCentavos,
                        'savings' => 0,
                        'items' => $itemsObjects->map(fn($i) => [
                            'id' => $i->id,
                            'title' => $i->title,
                            'original_price' => $i->price,
                            'applied_price' => $i->price,
                            'discount_percent' => 0
                        ])->toArray()
                    ];
                }
            } elseif ($isExtension || $isExclusivity) {
                if ($isExtension) {
                    $months = $payload['extension_months'] ?? '3';
                    $prices = json_decode(\App\Models\Setting::getValue('licensing_extension_prices', '{"3":50000,"6":70000,"9":90000,"12":100000}', 'licensing'), true);
                    $tablePrice = (int) ($prices[$months] ?? 50000);
                    $basePrice3 = (int) ($prices["3"] ?? 50000);
                    $blocks = max(1, (int)$months / 3);
                    $baseTotal = (int) ($basePrice3 * $blocks);
                    $volumeDiscount = max(0, $baseTotal - $tablePrice);

                    $itemName = 'Extensão de Licenciamento (' . $months . ' meses)';
                    $migrationCredit = 0;
                } else {
                    $months = $payload['extension_months'] ?? '12';
                    $prices = json_decode(\App\Models\Setting::getValue('licensing_exclusivity_prices', '{"12":1000000,"24":1800000,"36":2400000}', 'licensing'), true);
                    $tablePrice = (int) ($prices[$months] ?? 1000000);
                    $basePrice12 = (int) ($prices["12"] ?? 1000000);
                    $years = max(1, (int)$months / 12);
                    $baseTotal = (int) ($basePrice12 * $years);
                    $volumeDiscount = max(0, $baseTotal - $tablePrice);

                    $itemName = 'Conversão para Exclusividade (' . $months . ' meses)';
                    
                    $musicId = explode('-', $reference)[1] ?? null;
                    $parentPaymentId = explode('-', $reference)[2] ?? null;
                    $originalContract = \App\Models\Contrato::where('pagamento_id', $parentPaymentId)
                        ->where('is_addendum', false)
                        ->first();
                    $isAlreadyExclusive = $originalContract && $originalContract->tipo_liberacao === 'exclusiva';

                    $migrationCredit = 0;
                    if (!$isAlreadyExclusive) {
                        $creditData = \App\Services\ExclusivityCalculator::calculateCredit($musicId, auth()->id());
                        $migrationCredit = $creditData['credito_migracao_musica'] ?? 0;
                    }
                }

                $luckyPercent = 0; // Desconto da roleta apenas no 1º licenciamento
                $discountValue = 0;
                
                // Add migration credit and volume discount to savings
                $discountValue += $migrationCredit;
                $discountValue += $volumeDiscount;
                $totalAmountCentavos = (int) round(max(0, $baseTotal - $discountValue));

                $pricingResult = [
                    'rule_id' => $isExtension ? 'EXTENSION' : 'EXCLUSIVITY',
                    'rule_name' => $itemName,
                    'extension_months' => (int) $months,
                    'rule_type' => 'fixed',
                    'subtotal' => $baseTotal,
                    'total' => $totalAmountCentavos,
                    'savings' => $discountValue,
                    'lucky_bonus' => [
                        'percent' => 0,
                        'value' => 0,
                        'id' => null
                    ],
                    'items' => [[
                        'id' => explode('-', $reference)[1],
                        'title' => $itemName,
                        'original_price' => $baseTotal,
                        'applied_price' => $totalAmountCentavos,
                        'discount_percent' => $luckyPercent
                    ]]
                ];
            } elseif ($isInvoice) {
                $chargeIds = $requestItems->map(function ($item) {
                    if (!empty($item['charge_id'])) {
                        return (int) $item['charge_id'];
                    }
                    $ref = $item['reference_id'] ?? '';
                    if (preg_match('/(?:INVOICE-CHARGE-|CHARGE-)([0-9]+)/i', $ref, $m)) {
                        return (int) $m[1];
                    }
                    return null;
                })->filter()->values()->toArray();

                if (empty($chargeIds) && !empty($payload['charge_ids'])) {
                    $chargeIds = array_values(array_filter(array_map('intval', (array)$payload['charge_ids'])));
                }

                $invoiceCharges = collect();
                if (!empty($chargeIds)) {
                    $invoiceCharges = \App\Models\Financial\InvoiceCharge::with('invoice')
                        ->whereIn('id', $chargeIds)
                        ->get();

                    $hasAwaitingEvent = $invoiceCharges->contains(function ($c) {
                        $inv = $c->invoice;
                        if (!$inv) return false;
                        return ($inv->billing_moment === 'event_conditioned' || $inv->trigger_event === 'LICENCIAMENTO_DA_OBRA')
                            && $inv->billing_moment !== 'future_date'
                            && $inv->trigger_event !== 'DATA_FUTURA';
                    });

                    if ($hasAwaitingEvent) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Faturas com status "Aguardando Evento" dependem do saldo de licenciamento e não podem ser quitadas manualmente.',
                        ], 422);
                    }
                }

                $invoiceService = app(\App\Services\Financial\InvoiceService::class);
                $overdueSummary = $invoiceCharges->isNotEmpty()
                    ? $invoiceService->calculateOverdueSummary($invoiceCharges)
                    : null;

                if ($overdueSummary) {
                    $totalAmountCentavos = $overdueSummary['total_amount_centavos'];
                } else {
                    $totalAmountCentavos = (int) $requestItems->sum(function($item) {
                        $unitAmount = $item['unit_amount'] ?? ($item['price'] ?? 0);
                        $qty = $item['quantity'] ?? 1;
                        return (int) round($unitAmount * $qty);
                    });
                }

                $invoiceDetailedItems = [];
                if ($overdueSummary && !empty($overdueSummary['items'])) {
                    foreach ($overdueSummary['items'] as $itemCalc) {
                        $cId = $itemCalc['charge_id'];
                        $invNum = $itemCalc['invoice_number'] ?? $cId;
                        $desc = $itemCalc['description'] ? " - {$itemCalc['description']}" : '';

                        // 1. Principal
                        $invoiceDetailedItems[] = [
                            'reference_id' => "INVOICE-CHARGE-{$cId}",
                            'name' => "Fatura #{$invNum}{$desc} (Principal)",
                            'unit_amount' => $itemCalc['principal_centavos'],
                            'quantity' => 1,
                        ];

                        // 2. Multa moratória (se vencida)
                        if ($itemCalc['is_overdue'] && $itemCalc['late_fee_centavos'] > 0) {
                            $invoiceDetailedItems[] = [
                                'reference_id' => "INVOICE-CHARGE-{$cId}-MULTA",
                                'name' => "Multa Moratória ({$itemCalc['late_fee_rate']}%) - Fatura #{$invNum}",
                                'unit_amount' => $itemCalc['late_fee_centavos'],
                                'quantity' => 1,
                            ];
                        }

                        // 3. Juros de mora diários (se vencida)
                        if ($itemCalc['is_overdue'] && $itemCalc['daily_interest_centavos'] > 0) {
                            $invoiceDetailedItems[] = [
                                'reference_id' => "INVOICE-CHARGE-{$cId}-JUROS",
                                'name' => "Juros de Mora ({$itemCalc['days_overdue']}d a {$itemCalc['daily_interest_rate']}%/dia) - Fatura #{$invNum}",
                                'unit_amount' => $itemCalc['daily_interest_centavos'],
                                'quantity' => 1,
                            ];
                        }
                    }
                } else {
                    $invoiceDetailedItems = $requestItems->map(fn($item) => [
                        'reference_id' => $item['reference_id'] ?? ($item['charge_id'] ?? 'charge'),
                        'name' => $item['name'] ?? 'Quitação de Fatura',
                        'unit_amount' => (int)($item['unit_amount'] ?? 0),
                        'quantity' => 1,
                    ])->toArray();
                }

                $pricingResult = [
                    'rule_id' => 'INVOICE_SETTLEMENT',
                    'rule_name' => 'Quitação de Faturas',
                    'rule_type' => 'fixed',
                    'subtotal' => $totalAmountCentavos,
                    'total' => $totalAmountCentavos,
                    'savings' => 0,
                    'items' => collect($invoiceDetailedItems)->map(fn($item) => [
                        'id' => $item['reference_id'],
                        'title' => $item['name'],
                        'original_price' => (int)$item['unit_amount'],
                        'applied_price' => (int)$item['unit_amount'],
                        'discount_percent' => 0,
                    ])->toArray(),
                    'overdue_summary' => $overdueSummary,
                ];
            } else {
                $pricingService = new \App\Services\PricingService();
                $itemsObjects   = $requestItems->map(function ($item) {
                    $id = str_replace(['LICENSE-', 'HIT-'], '', $item['reference_id'] ?? '');
                    return (object)['id' => $id, 'title' => $item['name'] ?? 'Hit'];
                });

                $landpageSlug        = $payload['landpage_slug'] ?? $request->input('pagamento.landpage_slug', $request->input('landpage_slug'));
                $context             = $landpageSlug ? ['landpage_slug' => $landpageSlug] : [];
                $pricingResult       = $pricingService->calculate($itemsObjects, auth()->user(), $context);
                $totalAmountCentavos = (int) round($pricingResult['total']);
            }

            $totalAmountReal     = $totalAmountCentavos / 100;

            $payment = Payment::where('reference_id', $reference)->first();

            if ($payment) {
                if ($payment->status === 'PAID') {
                    return response()->json(['success' => false, 'message' => 'Este pedido já foi pago e processado.'], 422);
                }
                if ($payment->status === 'WAITING_PAYMENT' &&
                    (float)$payment->amount === (float)$totalAmountReal &&
                    !empty($payment->response_data['qr_code'])) {
                    return response()->json([
                        'success'       => true,
                        'order_id'      => $payment->order_id,
                        'qr_code'       => $payment->response_data['qr_code'],
                        'qr_code_image' => $payment->response_data['qr_code_image'],
                        'expires_at'    => $payment->expiration_date?->toIso8601String(),
                        'cached'        => true,
                    ]);
                }
            }

            // ✅ CONVERSÃO GRATUITA: crédito de migração cobre 100% do valor
            // Não envia para a API do PagBank — processa diretamente como PAID
            if ($totalAmountCentavos <= 0) {
                Log::info('Pagamento via PIX: valor ZERO — conversão gratuita por crédito de migração.', [
                    'reference' => $reference,
                    'user_id'   => auth()->id(),
                ]);

                if (!$payment) {
                    $payment               = new Payment();
                    $payment->reference_id = $reference;
                    $payment->user_id      = auth()->id();
                }

                $payment->order_id       = null;
                $payment->payment_type   = 'pix';
                $payment->amount         = 0;
                $payment->status         = 'PAID';
                $payment->paid_at        = now();
                $payment->customer_name  = $payload['customer_name'] ?? $request->input('customer_name');
                $payment->customer_email = $payload['customer_email'] ?? $request->input('customer_email');
                $payment->customer_cpf   = $payload['customer_cpf'] ?? $request->input('customer_cpf');
                $payment->payment_data   = ['zero_value' => true, 'reason' => 'migration_credit_covers_full_amount'];
                $payment->response_data  = array_merge($payment->response_data ?? [], [
                    'pricing_result' => $pricingResult ?? [],
                ]);
                $payment->save();

                $this->registrarLogDePrecificacao($payment, $pricingResult ?? []);
                $this->finalizarServicoRelacionado($payment);

                return response()->json([
                    'success'    => true,
                    'order_id'   => null,
                    'payment_id' => $payment->id,
                    'status'     => 'PAID',
                    'aditivo_id' => $payment->id,
                    'message'    => 'Conversão processada com crédito de migração sem custo adicional.',
                ]);
            }

            if ($isInvoice && !empty($invoiceDetailedItems)) {
                $items = $invoiceDetailedItems;
            } else {
                $itemsCount = max(1, $requestItems->count());
                $baseUnitAmount = (int)floor($totalAmountCentavos / $itemsCount);
                $remainder = (int)($totalAmountCentavos - ($baseUnitAmount * $itemsCount));

                $items = $requestItems->values()->map(function($i, $index) use ($itemsCount, $baseUnitAmount, $remainder) {
                    $unitAmount = $baseUnitAmount;
                    // Adiciona o resto no último item para fechar o valor exato
                    if ($index === $itemsCount - 1) {
                        $unitAmount += $remainder;
                    }
                    
                    return [
                        'reference_id' => $i['reference_id'] ?? ('LICENSE-' . time()),
                        'name'         => $i['name'] ?? 'Hit',
                        'quantity'     => 1,
                        'unit_amount'  => (int)$unitAmount,
                    ];
                })->toArray();
            }

            $data = [
                'reference_id'      => $reference,
                'customer'          => [
                    'name'   => $payload['customer_name'] ?? $request->input('customer_name'),
                    'email' => (function($e){$m=config('services.pagbank.email')?:env('PAGBANK_EMAIL');return ($e&&strtolower($e)==strtolower($m))?str_replace('@','+comprador@',$e):$e;})($payload['customer_email']??$request->input('customer_email')),
                    'tax_id' => preg_replace('/\D/', '', $payload['customer_cpf'] ?? $request->input('customer_cpf')),
                ],
                'items'             => $items,
                'qr_codes'          => [[
                    'amount'          => ['value' => (int)$totalAmountCentavos],
                    'expiration_date' => Carbon::now()->addHours(24)->format('Y-m-d\TH:i:s.vP'),
                ]],
                'notification_urls' => [url('/pagbank/webhook')],
            ];

            // ✅ MODO DE SIMULAÇÃO: Se o modo de simulação estiver ativo no ambiente de testes/desenvolvimento
            if ($this->simulationMode) {
                return $this->simulatePixPayment(
                    $payload,
                    $reference,
                    $totalAmountReal,
                    $totalAmountCentavos,
                    $pricingResult,
                    $isInvoice,
                    $targetContext,
                    $chargeIds ?? []
                );
            }

            try {
                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $this->apiToken,
                    'Content-Type'  => 'application/json',
                    'x-api-version' => '4.0',
                ])->timeout(10)->post($this->apiUrl . '/orders', $data);
            } catch (\Illuminate\Http\Client\ConnectionException $connEx) {
                Log::warning("Erro de conexão com PagBank ({$this->apiUrl}): " . $connEx->getMessage());

                // Em ambiente de teste/desenvolvimento, faz fallback para simulação se o sandbox estiver inacessível
                if (!app()->environment('production')) {
                    Log::info("Ativando fallback de simulação PIX devido a falha de conexão com sandbox do PagBank.");
                    return $this->simulatePixPayment(
                        $payload,
                        $reference,
                        $totalAmountReal,
                        $totalAmountCentavos,
                        $pricingResult,
                        $isInvoice,
                        $targetContext,
                        $chargeIds ?? []
                    );
                }

                return response()->json([
                    'success' => false,
                    'message' => 'O serviço de pagamento está temporariamente instável. Por favor, tente novamente em alguns instantes.',
                ], 503);
            }

            if ($response->successful() && isset($response['id'])) {
                $orderId     = $response['id'];
                $qrCode      = $response['qr_codes'][0]['text'] ?? null;
                $qrCodeLinks = $response['qr_codes'][0]['links'] ?? [];
                $qrCodeImage = null;
                foreach ($qrCodeLinks as $link) {
                    if (($link['rel'] ?? '') === 'QRCODE.PNG') { $qrCodeImage = $link['href']; break; }
                }
                if (!$qrCodeImage && isset($qrCodeLinks[0]['href'])) {
                    $qrCodeImage = $qrCodeLinks[0]['href'];
                }

                if (!$payment) {
                    $payment               = new Payment();
                    $payment->reference_id = $reference;
                    $payment->user_id      = auth()->id() ?? \App\Models\User::where('email', $payload['customer_email'] ?? $request->input('customer_email'))->value('id');
                }

                $payment->order_id        = $orderId;
                $payment->payment_type    = 'pix';
                $payment->amount          = $totalAmountReal;
                $payment->status          = 'WAITING_PAYMENT';
                $payment->customer_name   = $payload['customer_name'] ?? $request->input('customer_name');
                $payment->customer_email  = $payload['customer_email'] ?? $request->input('customer_email');
                $payment->customer_cpf    = $payload['customer_cpf'] ?? $request->input('customer_cpf');
                $payment->expiration_date = Carbon::now()->addHours(24);
                $payment->landpage_slug   = $payload['landpage_slug'] ?? $request->input('landpage_slug');

                // Audit Fields
                $payment->lucky_discount_percent = (float)($pricingResult['lucky_bonus']['percent'] ?? ($payload['lucky_discount_percent'] ?? 0));
                $payment->lucky_discount_value   = (float)((isset($pricingResult['lucky_bonus']['value']) ? (float)$pricingResult['lucky_bonus']['value'] / 100 : 0) ?: (isset($payload['lucky_discount_value']) ? (float)$payload['lucky_discount_value'] : 0));

                $payment->payment_data    = $response->json();
                $payment->response_data   = [
                    'qr_code'        => $qrCode,
                    'qr_code_image'  => $qrCodeImage,
                    'pricing_result' => $pricingResult,
                    'charge_ids'     => $chargeIds ?? [],
                    'target_context' => $isInvoice ? 'invoice_settlement' : ($targetContext ?: null),
                ];
                $payment->save();

                // Mark lucky wheel result as used
                $this->marcarBonusRoletaComoUsado($payment, $pricingResult);

                $this->registrarLogDePrecificacao($payment, $pricingResult);

                return response()->json([
                    'success'       => true,
                    'order_id'      => $orderId,
                    'payment_id'    => $payment->id,
                    'qr_code'       => $qrCode,
                    'qr_code_image' => $qrCodeImage,
                    'expires_at'    => $payment->expiration_date->toIso8601String(),
                ]);
            }

            Log::error('Erro na API do PagBank (PIX): ' . $response->body());
            $errorDetails = $response->json();
            $errorMessage = $errorDetails['error_messages'][0]['description'] ?? 'Erro ao gerar pagamento PIX no PagBank';
            return response()->json(['success' => false, 'message' => $errorMessage, 'details' => $errorDetails], 422);

        } catch (Exception $e) {
            Log::error('Erro ao processar pagamento PIX: ' . $e->getMessage());

            if (!app()->environment('production') && isset($reference, $totalAmountReal, $totalAmountCentavos, $pricingResult)) {
                Log::warning("Recuperando com fallback de simulação PIX após exceção: " . $e->getMessage());
                return $this->simulatePixPayment(
                    $payload ?? [],
                    $reference,
                    $totalAmountReal,
                    $totalAmountCentavos,
                    $pricingResult,
                    $isInvoice ?? false,
                    $targetContext ?? '',
                    $chargeIds ?? []
                );
            }

            return response()->json(['success' => false, 'message' => 'Erro ao processar pagamento: ' . $e->getMessage(), 'error' => $e->getMessage()], 500);
        }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // CARTÃO DE CRÉDITO
    // ──────────────────────────────────────────────────────────────────────────

    public function processarPagamentoCartao(Request $request)
    {
        // Se os dados vierem aninhados em 'pagamento', trazemos para o nível superior antes de validar
        if ($request->has('pagamento')) {
            $request->merge($request->input('pagamento'));
        }

        $request->validate([
            'customer_name'  => 'required|string|max:255',
            'customer_email' => 'required|email|max:255',
            'customer_cpf'   => 'required|string|max:14', // Aumentado para 14 para aceitar formatado
            'card_number'    => 'required|string',
            'card_expiry'    => 'required|string|max:7',
            'card_cvv'       => 'required|string|max:4',
            'card_holder'    => 'required|string|max:255',
            'reference'      => 'required|string|max:255',
        ]);

        try {
            $payload = array_merge($request->all(), (array)$request->json()->all(), (array)$request->input());
            if ($request->has('pagamento')) {
                $payload = array_merge($payload, (array)$request->input('pagamento'));
            }
            
            $cardExpiryRaw = $payload['card_expiry'] ?? $request->input('card_expiry');
            $expiry        = $cardExpiryRaw ? explode('/', $cardExpiryRaw) : [null, null];
            $expiryMonth   = $expiry[0] ?? null;
            $expiryYear    = isset($expiry[1]) ? '20' . $expiry[1] : null;

            $reference      = $payload['reference'] ?? $request->input('reference', '');
            $requestItems   = collect($payload['items'] ?? $request->input('items', []));
            $targetContext  = $payload['target_context'] ?? $request->input('target_context', '');
            $isAuditionBool = !empty($payload['is_audition']) || $request->boolean('is_audition');

            $isAudition    = str_contains((string)$reference, 'AUDITION-') || $targetContext === 'audition' || $isAuditionBool;
            $isExtension   = str_contains((string)$reference, 'EXTENSAO-');
            $isExclusivity = str_contains((string)$reference, 'EXCLUSIVIDADE-');
            $isInvoice     = str_starts_with((string)$reference, 'INVOICE-') || str_starts_with((string)$reference, 'FATURA-') || $targetContext === 'invoice_settlement' || !empty($payload['is_invoice']);

            // ✅ VALIDAÇÃO: Bloquear checkout se alguma música já tem licença exclusiva ativa
            if (!$isAudition && !$isExtension && !$isExclusivity && !$isInvoice) {
                $conflictResult = $this->validateNoExclusiveConflict($requestItems->toArray());
                if ($conflictResult) {
                    return response()->json([
                        'success'    => false,
                        'message'    => $conflictResult['message'],
                        'track_ids'  => $conflictResult['track_ids'],
                        'error_type' => 'exclusive_conflict',
                    ], 422);
                }
            }

            if ($isAudition) {
                $auditionId = str_replace('AUDITION-', '', $reference);
                $audition = \App\Models\Audition::find($auditionId);
                
                $totalAmountCentavos = $audition && $audition->total_credits > 0 
                    ? ($audition->total_credits * 100) 
                    : $requestItems->sum('unit_amount');
                
                if ($totalAmountCentavos <= 0) {
                    // Preço mínimo por hit
                    $totalAmountCentavos = max(1, $requestItems->count()) * 1000;
                }
                
                $pricingResult = [
                    'rule_id' => 'AUDITION',
                    'rule_name' => 'Preço de Audição',
                    'rule_type' => 'fixed',
                    'subtotal' => $totalAmountCentavos,
                    'total' => $totalAmountCentavos,
                    'savings' => 0,
                    'items' => $requestItems->map(fn($i) => [
                        'id' => str_replace(['HIT-', 'LICENSE-'], '', $i['reference_id'] ?? ''),
                        'title' => $i['name'] ?? 'Hit',
                        'original_price' => $i['unit_amount'],
                        'applied_price' => $i['unit_amount'],
                        'discount_percent' => 0
                    ])->toArray()
                ];
            } elseif ($isExtension || $isExclusivity) {
                if ($isExtension) {
                    $months = $payload['extension_months'] ?? '3';
                    $prices = json_decode(\App\Models\Setting::getValue('licensing_extension_prices', '{"3":50000,"6":70000,"9":90000,"12":100000}', 'licensing'), true);
                    $tablePrice = (int) ($prices[$months] ?? 50000);
                    $basePrice3 = (int) ($prices["3"] ?? 50000);
                    $blocks = max(1, (int)$months / 3);
                    $baseTotal = (int) ($basePrice3 * $blocks);
                    $volumeDiscount = max(0, $baseTotal - $tablePrice);

                    $itemName = 'Extensão de Licenciamento (' . $months . ' meses)';
                    $migrationCredit = 0;
                } else {
                    $months = $payload['extension_months'] ?? '12';
                    $prices = json_decode(\App\Models\Setting::getValue('licensing_exclusivity_prices', '{"12":1000000,"24":1800000,"36":2400000}', 'licensing'), true);
                    $tablePrice = (int) ($prices[$months] ?? 1000000);
                    $basePrice12 = (int) ($prices["12"] ?? 1000000);
                    $years = max(1, (int)$months / 12);
                    $baseTotal = (int) ($basePrice12 * $years);
                    $volumeDiscount = max(0, $baseTotal - $tablePrice);

                    $itemName = 'Conversão para Exclusividade (' . $months . ' meses)';
                    
                    $musicId = explode('-', $reference)[1] ?? null;
                    $parentPaymentId = explode('-', $reference)[2] ?? null;
                    $originalContract = \App\Models\Contrato::where('pagamento_id', $parentPaymentId)
                        ->where('is_addendum', false)
                        ->first();
                    $isAlreadyExclusive = $originalContract && $originalContract->tipo_liberacao === 'exclusiva';

                    $migrationCredit = 0;
                    if (!$isAlreadyExclusive) {
                        $creditData = \App\Services\ExclusivityCalculator::calculateCredit($musicId, auth()->id());
                        $migrationCredit = $creditData['credito_migracao_musica'] ?? 0;
                    }
                }

                $luckyPercent = 0; // Desconto da roleta apenas no 1º licenciamento
                $discountValue = 0;
                
                // Add migration credit and volume discount to savings
                $discountValue += $migrationCredit;
                $discountValue += $volumeDiscount;
                $totalAmountCentavos = (int) round(max(0, $baseTotal - $discountValue));

                $pricingResult = [
                    'rule_id' => $isExtension ? 'EXTENSION' : 'EXCLUSIVITY',
                    'rule_name' => $itemName,
                    'extension_months' => (int) $months,
                    'rule_type' => 'fixed',
                    'subtotal' => $baseTotal,
                    'total' => $totalAmountCentavos,
                    'savings' => $discountValue,
                    'lucky_bonus' => [
                        'percent' => 0,
                        'value' => 0,
                        'id' => null
                    ],
                    'items' => [[
                        'id' => explode('-', $reference)[1],
                        'title' => $itemName,
                        'original_price' => $baseTotal,
                        'applied_price' => $totalAmountCentavos,
                        'discount_percent' => $luckyPercent
                    ]]
                ];
            } elseif ($isInvoice) {
                $chargeIds = $requestItems->map(function ($item) {
                    if (!empty($item['charge_id'])) {
                        return (int) $item['charge_id'];
                    }
                    $ref = $item['reference_id'] ?? '';
                    if (preg_match('/(?:INVOICE-CHARGE-|CHARGE-)([0-9]+)/i', $ref, $m)) {
                        return (int) $m[1];
                    }
                    return null;
                })->filter()->values()->toArray();

                if (empty($chargeIds) && !empty($payload['charge_ids'])) {
                    $chargeIds = array_values(array_filter(array_map('intval', (array)$payload['charge_ids'])));
                }

                $invoiceCharges = collect();
                if (!empty($chargeIds)) {
                    $invoiceCharges = \App\Models\Financial\InvoiceCharge::with('invoice')
                        ->whereIn('id', $chargeIds)
                        ->get();

                    $hasAwaitingEvent = $invoiceCharges->contains(function ($c) {
                        $inv = $c->invoice;
                        if (!$inv) return false;
                        return ($inv->billing_moment === 'event_conditioned' || $inv->trigger_event === 'LICENCIAMENTO_DA_OBRA')
                            && $inv->billing_moment !== 'future_date'
                            && $inv->trigger_event !== 'DATA_FUTURA';
                    });

                    if ($hasAwaitingEvent) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Faturas com status "Aguardando Evento" dependem do saldo de licenciamento e não podem ser quitadas manualmente.',
                        ], 422);
                    }
                }

                $invoiceService = app(\App\Services\Financial\InvoiceService::class);
                $overdueSummary = $invoiceCharges->isNotEmpty()
                    ? $invoiceService->calculateOverdueSummary($invoiceCharges)
                    : null;

                if ($overdueSummary) {
                    $totalAmountCentavos = $overdueSummary['total_amount_centavos'];
                } else {
                    $totalAmountCentavos = (int) $requestItems->sum(function($item) {
                        $unitAmount = $item['unit_amount'] ?? ($item['price'] ?? 0);
                        $qty = $item['quantity'] ?? 1;
                        return (int) round($unitAmount * $qty);
                    });
                }

                $invoiceDetailedItems = [];
                if ($overdueSummary && !empty($overdueSummary['items'])) {
                    foreach ($overdueSummary['items'] as $itemCalc) {
                        $cId = $itemCalc['charge_id'];
                        $invNum = $itemCalc['invoice_number'] ?? $cId;
                        $desc = $itemCalc['description'] ? " - {$itemCalc['description']}" : '';

                        // 1. Principal
                        $invoiceDetailedItems[] = [
                            'reference_id' => "INVOICE-CHARGE-{$cId}",
                            'name' => "Fatura #{$invNum}{$desc} (Principal)",
                            'unit_amount' => $itemCalc['principal_centavos'],
                            'quantity' => 1,
                        ];

                        // 2. Multa moratória (se vencida)
                        if ($itemCalc['is_overdue'] && $itemCalc['late_fee_centavos'] > 0) {
                            $invoiceDetailedItems[] = [
                                'reference_id' => "INVOICE-CHARGE-{$cId}-MULTA",
                                'name' => "Multa Moratória ({$itemCalc['late_fee_rate']}%) - Fatura #{$invNum}",
                                'unit_amount' => $itemCalc['late_fee_centavos'],
                                'quantity' => 1,
                            ];
                        }

                        // 3. Juros de mora diários (se vencida)
                        if ($itemCalc['is_overdue'] && $itemCalc['daily_interest_centavos'] > 0) {
                            $invoiceDetailedItems[] = [
                                'reference_id' => "INVOICE-CHARGE-{$cId}-JUROS",
                                'name' => "Juros de Mora ({$itemCalc['days_overdue']}d a {$itemCalc['daily_interest_rate']}%/dia) - Fatura #{$invNum}",
                                'unit_amount' => $itemCalc['daily_interest_centavos'],
                                'quantity' => 1,
                            ];
                        }
                    }
                } else {
                    $invoiceDetailedItems = $requestItems->map(fn($item) => [
                        'reference_id' => $item['reference_id'] ?? ($item['charge_id'] ?? 'charge'),
                        'name' => $item['name'] ?? 'Quitação de Fatura',
                        'unit_amount' => (int)($item['unit_amount'] ?? 0),
                        'quantity' => 1,
                    ])->toArray();
                }

                $pricingResult = [
                    'rule_id' => 'INVOICE_SETTLEMENT',
                    'rule_name' => 'Quitação de Faturas',
                    'rule_type' => 'fixed',
                    'subtotal' => $totalAmountCentavos,
                    'total' => $totalAmountCentavos,
                    'savings' => 0,
                    'items' => collect($invoiceDetailedItems)->map(fn($item) => [
                        'id' => $item['reference_id'],
                        'title' => $item['name'],
                        'original_price' => (int)$item['unit_amount'],
                        'applied_price' => (int)$item['unit_amount'],
                        'discount_percent' => 0,
                    ])->toArray(),
                    'overdue_summary' => $overdueSummary,
                ];
            } else {
                $pricingService = new \App\Services\PricingService();
                $itemsObjects   = $requestItems->map(function ($item) {
                    $id = str_replace(['LICENSE-', 'HIT-'], '', $item['reference_id'] ?? '');
                    return (object)['id' => $id, 'title' => $item['name'] ?? 'Hit'];
                });

                $landpageSlug        = $payload['landpage_slug'] ?? $request->input('pagamento.landpage_slug', $request->input('landpage_slug'));
                $context             = $landpageSlug ? ['landpage_slug' => $landpageSlug] : [];
                $pricingResult       = $pricingService->calculate($itemsObjects, auth()->user(), $context);
                $totalAmountCentavos = (int) round($pricingResult['total']);
            }

            $totalAmountReal     = $totalAmountCentavos / 100;

            if ($isInvoice && !empty($invoiceDetailedItems)) {
                $items = $invoiceDetailedItems;
            } else {
                $itemsCount = max(1, count($pricingResult['items']));
                $baseUnitAmount = (int)floor($totalAmountCentavos / $itemsCount);
                $remainder = (int)($totalAmountCentavos - ($baseUnitAmount * $itemsCount));

                $items = collect($pricingResult['items'])->values()->map(function ($item, $index) use ($isAudition, $isInvoice, $itemsCount, $baseUnitAmount, $remainder) {
                    $unitAmount = $baseUnitAmount;
                    if ($index === $itemsCount - 1) {
                        $unitAmount += $remainder;
                    }

                    $refId = $isInvoice 
                        ? ($item['id'] ?? 'INVOICE-ITEM')
                        : (($isAudition ? 'HIT-' : 'LICENSE-') . $item['id']);

                    $name = $isInvoice 
                        ? ($item['title'] ?? 'Quitação de Fatura') 
                        : (($isAudition ? 'Audição: ' : 'Licença: ') . ($item['title'] ?? 'Hit'));

                    return [
                        'reference_id' => $refId,
                        'name'         => $name,
                        'quantity'     => 1,
                        'unit_amount'  => (int)$unitAmount,
                    ];
                })->toArray();
            }

            $payment = Payment::where('reference_id', $reference)->first();

            if ($payment && $payment->status === 'PAID') {
                return response()->json(['success' => false, 'message' => 'Este pedido já foi pago e processado.'], 422);
            }

            // ✅ CONVERSÃO GRATUITA: crédito de migração cobre 100% do valor
            // Não envia para a API do PagBank — processa diretamente como PAID
            if ($totalAmountCentavos <= 0) {
                Log::info('Pagamento com cartão: valor ZERO — conversão gratuita por crédito de migração.', [
                    'reference' => $reference,
                    'user_id'   => auth()->id(),
                ]);

                if (!$payment) {
                    $payment               = new Payment();
                    $payment->reference_id = $reference;
                    $payment->user_id      = auth()->id();
                }

                $payment->order_id       = null;
                $payment->payment_type   = 'credit_card';
                $payment->amount         = 0;
                $payment->status         = 'PAID';
                $payment->paid_at        = now();
                $payment->customer_name  = $payload['customer_name'] ?? $request->input('customer_name');
                $payment->customer_email = $payload['customer_email'] ?? $request->input('customer_email');
                $payment->customer_cpf   = $payload['customer_cpf'] ?? $request->input('customer_cpf');
                $payment->payment_data   = ['zero_value' => true, 'reason' => 'migration_credit_covers_full_amount'];
                $payment->response_data  = array_merge($payment->response_data ?? [], [
                    'pricing_result' => $pricingResult,
                ]);
                $payment->save();

                $this->registrarLogDePrecificacao($payment, $pricingResult);
                $this->finalizarServicoRelacionado($payment);

                return response()->json([
                    'success'    => true,
                    'order_id'   => null,
                    'payment_id' => $payment->id,
                    'status'     => 'PAID',
                    'aditivo_id' => $payment->id,
                    'message'    => 'Conversão processada com crédito de migração sem custo adicional.',
                ]);
            }

            $data = [
                'reference_id'      => $reference,
                'customer'          => [
                    'name'   => $payload['customer_name'] ?? $request->input('customer_name'),
                    'email' => (function($e){$m=config('services.pagbank.email')?:env('PAGBANK_EMAIL');return ($e&&strtolower($e)==strtolower($m))?str_replace('@','+comprador@',$e):$e;})($payload['customer_email']??$request->input('customer_email')),
                    'tax_id' => preg_replace('/\D/', '', $payload['customer_cpf'] ?? $request->input('customer_cpf')),
                ],
                'items'             => $items,
                'charges'           => [[
                    'reference_id'   => 'CHARGE-' . time(),
                    'description'    => $request->input('description', 'Serviço Compositor Top'),
                    'amount'         => ['value' => $totalAmountCentavos, 'currency' => 'BRL'],
                    'payment_method' => [
                        'type'            => 'CREDIT_CARD',
                        'installments'    => (int)($payload['installments'] ?? $request->input('installments', 1)),
                        'capture'         => true,
                        'card'            => [
                            'encrypted'     => $payload['encrypted_card'] ?? $request->input('encrypted_card'),
                            'number'        => $payload['card_number'] ?? $request->input('card_number'),
                            'exp_month'     => $expiryMonth,
                            'exp_year'      => $expiryYear,
                            'security_code' => $payload['card_cvv'] ?? $request->input('card_cvv'),
                            'holder'        => ['name' => $payload['card_holder'] ?? $request->input('card_holder')],
                        ],
                        'soft_descriptor' => 'COMPOSITORTOP',
                    ],
                    'seller'         => ['soft_descriptor' => 'COMPOSITORTOP'],
                ]],
                'notification_urls' => [url('/pagbank/webhook')],
            ];

            Log::info('[DIAGNÓSTICO CARTÃO] Enviando para PagBank:', [
                'reference'           => $reference,
                'totalAmountCentavos' => $totalAmountCentavos,
                'totalAmountReal'     => $totalAmountReal,
                'items_count'         => count($items),
                'charge_amount_value' => $totalAmountCentavos,
                'is_extension'        => $isExtension,
                'is_exclusivity'      => $isExclusivity,
                'migration_credit'    => $migrationCredit ?? 0,
            ]);

            // ✅ MODO DE SIMULAÇÃO: Se o modo de simulação estiver ativo no ambiente de testes/desenvolvimento
            if ($this->simulationMode) {
                return $this->simulateCardPayment(
                    $payload,
                    $reference,
                    $totalAmountReal,
                    $totalAmountCentavos,
                    $pricingResult,
                    $isInvoice,
                    $targetContext,
                    $chargeIds ?? [],
                    $isExtension,
                    $isExclusivity
                );
            }

            try {
                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $this->apiToken,
                    'Content-Type'  => 'application/json',
                    'x-api-version' => '4.0',
                ])->timeout(10)->post($this->apiUrl . '/orders', $data);
            } catch (\Illuminate\Http\Client\ConnectionException $connEx) {
                Log::warning("Erro de conexão com PagBank ({$this->apiUrl}): " . $connEx->getMessage());

                if (!app()->environment('production')) {
                    Log::info("Ativando fallback de simulação Cartão devido a falha de conexão com sandbox do PagBank.");
                    return $this->simulateCardPayment(
                        $payload,
                        $reference,
                        $totalAmountReal,
                        $totalAmountCentavos,
                        $pricingResult,
                        $isInvoice,
                        $targetContext,
                        $chargeIds ?? [],
                        $isExtension,
                        $isExclusivity
                    );
                }

                return response()->json([
                    'success' => false,
                    'message' => 'O serviço de pagamento está temporariamente instável. Por favor, tente novamente em alguns instantes.',
                ], 503);
            }

            if ($response->successful() && isset($response['id'])) {
                $orderId   = $response['id'];
                $apiStatus = $response['charges'][0]['status'] ?? 'WAITING';

                $dbStatus = match(true) {
                    in_array($apiStatus, ['PAID', 'APPROVED', 'AUTHORIZED']) => 'PAID',
                    $apiStatus === 'DECLINED'                                 => 'DECLINED',
                    default                                                   => 'PROCESSING',
                };

                if (!$payment) {
                    $payment               = new Payment();
                    $payment->reference_id = $reference;
                    $payment->user_id      = auth()->id() ?? \App\Models\User::where('email', $payload['customer_email'] ?? $request->input('customer_email'))->value('id');
                }

                $payment->order_id       = $orderId;
                $payment->payment_type   = 'credit_card';
                $payment->amount         = $totalAmountReal;
                $payment->status         = $dbStatus;
                $payment->customer_name  = $request->input('customer_name') ?: $request->input('pagamento.customer_name');
                $payment->customer_email = $request->input('customer_email') ?: $request->input('pagamento.customer_email');
                $payment->customer_cpf   = $request->input('customer_cpf') ?: $request->input('pagamento.customer_cpf');
                $payment->landpage_slug  = $request->input('landpage_slug') ?: $request->input('pagamento.landpage_slug');
                
                // Audit Fields (Prioritizing backend calculation over frontend payload)
                $payment->installments = (int)$request->input('installments', $request->input('pagamento.installments', 1));
                $payment->lucky_discount_percent = (float)($pricingResult['lucky_bonus']['percent'] ?? ($payload['lucky_discount_percent'] ?? 0));
                $payment->lucky_discount_value = (float)((isset($pricingResult['lucky_bonus']['value']) ? (float)$pricingResult['lucky_bonus']['value'] / 100 : 0) ?: (isset($payload['lucky_discount_value']) ? (float)$payload['lucky_discount_value'] : 0));

                $payment->payment_data   = $response->json();
                $payment->response_data  = array_merge($payment->response_data ?? [], [
                    'pricing_result' => $pricingResult,
                    'charge_ids'     => $chargeIds ?? [],
                    'target_context' => $isInvoice ? 'invoice_settlement' : ($targetContext ?: null),
                ]);
                $payment->save();

                // Mark lucky wheel result as used
                $this->marcarBonusRoletaComoUsado($payment, $pricingResult);

                $this->registrarLogDePrecificacao($payment, $pricingResult);

                if ($dbStatus === 'PAID') {
                    $this->finalizarServicoRelacionado($payment);
                }

                return response()->json([
                    'success'    => true,
                    'order_id'   => $orderId,
                    'payment_id' => $payment->id,
                    'status'     => $dbStatus,
                    'api_status' => $apiStatus,
                    'aditivo_id' => ($isExtension || $isExclusivity) ? $payment->id : null,
                ]);
            }

            Log::error('Erro na API do PagBank (Cartão): ' . $response->body());
            $errorDetails = $response->json();
            $errorMessage = $errorDetails['error_messages'][0]['description'] ?? 'Erro ao processar pagamento com cartão';
            return response()->json(['success' => false, 'message' => $errorMessage, 'details' => $errorDetails], 422);

        } catch (Exception $e) {
            Log::error('Erro ao processar pagamento com cartão: ' . $e->getMessage());

            if (!app()->environment('production') && isset($reference, $totalAmountReal, $totalAmountCentavos, $pricingResult)) {
                Log::warning("Recuperando com fallback de simulação Cartão após exceção: " . $e->getMessage());
                return $this->simulateCardPayment(
                    $payload ?? [],
                    $reference,
                    $totalAmountReal,
                    $totalAmountCentavos,
                    $pricingResult,
                    $isInvoice ?? false,
                    $targetContext ?? '',
                    $chargeIds ?? [],
                    $isExtension ?? false,
                    $isExclusivity ?? false
                );
            }

            return response()->json(['success' => false, 'message' => 'Erro ao processar pagamento: ' . $e->getMessage(), 'error' => $e->getMessage()], 500);
        }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // STATUS / WEBHOOK
    // ──────────────────────────────────────────────────────────────────────────

    public function verificarStatus($orderId)
    {
        try {
            $payment = Payment::where('order_id', $orderId)->first();

            if (!$payment) {
                return response()->json(['success' => false, 'message' => 'Pagamento não encontrado'], 404);
            }

            if ($payment->status === 'PAID') {
                return response()->json([
                    'success' => true,
                    'status' => 'PAID',
                    'order_id' => $orderId,
                    'payment_id' => $payment->id,
                    'message' => 'Pagamento já confirmado'
                ]);
            }

            // Se o pagamento for simulado, retorna o status sem consultar a API externa
            if (!empty($payment->payment_data['simulated']) || str_starts_with((string)$orderId, 'SIM-')) {
                return response()->json(['success' => true, 'status' => $payment->status, 'order_id' => $orderId, 'payment_id' => $payment->id]);
            }

            if ($payment->status === 'EXPIRED' ||
                ($payment->payment_type === 'pix' && $payment->expiration_date && Carbon::now()->gt($payment->expiration_date))) {
                if ($payment->status !== 'EXPIRED') {
                    $payment->status = 'EXPIRED';
                    $payment->save();
                }
                return response()->json(['success' => true, 'status' => 'EXPIRED', 'message' => 'Pagamento expirado']);
            }

            try {
                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $this->apiToken,
                    'Content-Type'  => 'application/json',
                    'x-api-version' => '4.0',
                ])->timeout(6)->get($this->apiUrl . '/orders/' . $orderId);
            } catch (\Illuminate\Http\Client\ConnectionException $connEx) {
                Log::warning("Erro de conexão ao verificar status no PagBank ({$orderId}): " . $connEx->getMessage());
                return response()->json(['success' => true, 'status' => $payment->status, 'message' => 'Usando último status conhecido']);
            }

            if ($response->successful() && isset($response['id'])) {
                $apiStatus = $payment->payment_type === 'pix'
                    ? ($response['qr_codes'][0]['status'] ?? null)
                    : ($response['charges'][0]['status'] ?? null);

                $newStatus = match(true) {
                    in_array($apiStatus, ['PAID', 'APPROVED', 'AUTHORIZED']) => 'PAID',
                    in_array($apiStatus, ['DECLINED', 'CANCELED'])           => 'DECLINED',
                    $apiStatus === 'EXPIRED'                                  => 'EXPIRED',
                    default                                                   => 'WAITING_PAYMENT',
                };

                if ($payment->status !== $newStatus) {
                    $payment->status = $newStatus;
                    $payment->save();

                    if ($newStatus === 'PAID') {
                        $this->finalizarServicoRelacionado($payment);
                    }

                    Log::info("Pagamento {$orderId} atualizado: {$newStatus}");
                }

                return response()->json(['success' => true, 'status' => $newStatus, 'order_id' => $orderId, 'payment_id' => $payment->id]);
            }

            Log::error('Erro ao consultar status na API do PagBank: ' . $response->body());
            return response()->json(['success' => true, 'status' => $payment->status, 'message' => 'Usando último status conhecido']);

        } catch (Exception $e) {
            Log::error('Erro ao verificar status do pagamento: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Erro ao verificar status', 'error' => $e->getMessage()], 500);
        }
    }

    public function webhook(Request $request)
    {
        try {
            Log::info('Notificação de pagamento recebida: ' . json_encode($request->all()));
            $orderId = $request->input('id');
            if (!$orderId) {
                return response()->json(['message' => 'ID de ordem não encontrado'], 400);
            }
            $this->verificarStatus($orderId);
            return response()->json(['message' => 'Notificação processada com sucesso']);
        } catch (Exception $e) {
            Log::error('Erro ao processar webhook: ' . $e->getMessage());
            return response()->json(['message' => 'Erro ao processar notificação', 'error' => $e->getMessage()], 500);
        }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // HELPERS PRIVADOS
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Simula a geração de um pagamento PIX em ambiente de desenvolvimento / testes.
     */
    protected function simulatePixPayment(
        array $payload,
        string $reference,
        float $totalAmountReal,
        int $totalAmountCentavos,
        array $pricingResult,
        bool $isInvoice = false,
        string $targetContext = '',
        array $chargeIds = []
    ) {
        $orderId = 'SIM-PIX-' . time() . '-' . rand(1000, 9999);
        $qrCode  = '00020101021226890014br.gov.bcb.pix2567pix-qrcode.pagseguro.com.br/v2/' . \Illuminate\Support\Str::uuid() . '52040000530398654041.005802BR5925COMPOSITOR TOP TESTE6009SAO PAULO62070503***6304309F';
        $expiresAt = Carbon::now()->addHours(24);

        $payment = Payment::where('reference_id', $reference)->first();
        if (!$payment) {
            $payment = new Payment();
            $payment->reference_id = $reference;
            $payment->user_id = auth()->id() ?? \App\Models\User::where('email', $payload['customer_email'] ?? request('customer_email'))->value('id');
        }

        $payment->order_id        = $orderId;
        $payment->payment_type    = 'pix';
        $payment->amount          = $totalAmountReal;
        $payment->status          = 'WAITING_PAYMENT';
        $payment->customer_name   = $payload['customer_name'] ?? request('customer_name', 'Cliente');
        $payment->customer_email  = $payload['customer_email'] ?? request('customer_email', 'cliente@exemplo.com');
        $payment->customer_cpf    = $payload['customer_cpf'] ?? request('customer_cpf', '12345678909');
        $payment->expiration_date = $expiresAt;
        $payment->landpage_slug   = $payload['landpage_slug'] ?? request('landpage_slug');

        $payment->lucky_discount_percent = (float)($pricingResult['lucky_bonus']['percent'] ?? ($payload['lucky_discount_percent'] ?? 0));
        $payment->lucky_discount_value   = (float)((isset($pricingResult['lucky_bonus']['value']) ? (float)$pricingResult['lucky_bonus']['value'] / 100 : 0) ?: (isset($payload['lucky_discount_value']) ? (float)$payload['lucky_discount_value'] : 0));

        $payment->payment_data  = ['simulated' => true];
        $payment->response_data = [
            'qr_code'        => $qrCode,
            'qr_code_image'  => null,
            'pricing_result' => $pricingResult,
            'charge_ids'     => $chargeIds,
            'target_context' => $isInvoice ? 'invoice_settlement' : ($targetContext ?: null),
            'simulated'      => true,
        ];
        $payment->save();

        $this->marcarBonusRoletaComoUsado($payment, $pricingResult);
        $this->registrarLogDePrecificacao($payment, $pricingResult);

        return response()->json([
            'success'       => true,
            'order_id'      => $orderId,
            'payment_id'    => $payment->id,
            'qr_code'       => $qrCode,
            'qr_code_image' => null,
            'expires_at'    => $expiresAt->toIso8601String(),
            'simulated'     => true,
        ]);
    }

    /**
     * Simula o pagamento com cartão de crédito em ambiente de desenvolvimento / testes.
     */
    protected function simulateCardPayment(
        array $payload,
        string $reference,
        float $totalAmountReal,
        int $totalAmountCentavos,
        array $pricingResult,
        bool $isInvoice = false,
        string $targetContext = '',
        array $chargeIds = [],
        bool $isExtension = false,
        bool $isExclusivity = false
    ) {
        $orderId = 'SIM-CARD-' . time() . '-' . rand(1000, 9999);

        $payment = Payment::where('reference_id', $reference)->first();
        if (!$payment) {
            $payment = new Payment();
            $payment->reference_id = $reference;
            $payment->user_id = auth()->id() ?? \App\Models\User::where('email', $payload['customer_email'] ?? request('customer_email'))->value('id');
        }

        $payment->order_id       = $orderId;
        $payment->payment_type   = 'credit_card';
        $payment->amount         = $totalAmountReal;
        $payment->status         = 'PAID';
        $payment->paid_at        = now();
        $payment->customer_name  = $payload['customer_name'] ?? request('customer_name', 'Cliente');
        $payment->customer_email = $payload['customer_email'] ?? request('customer_email', 'cliente@exemplo.com');
        $payment->customer_cpf   = $payload['customer_cpf'] ?? request('customer_cpf', '12345678909');
        $payment->landpage_slug  = $payload['landpage_slug'] ?? request('landpage_slug');
        $payment->installments   = (int)($payload['installments'] ?? request('installments', 1));

        $payment->lucky_discount_percent = (float)($pricingResult['lucky_bonus']['percent'] ?? ($payload['lucky_discount_percent'] ?? 0));
        $payment->lucky_discount_value   = (float)((isset($pricingResult['lucky_bonus']['value']) ? (float)$pricingResult['lucky_bonus']['value'] / 100 : 0) ?: (isset($payload['lucky_discount_value']) ? (float)$payload['lucky_discount_value'] : 0));

        $payment->payment_data  = ['simulated' => true];
        $payment->response_data = [
            'pricing_result' => $pricingResult,
            'charge_ids'     => $chargeIds,
            'target_context' => $isInvoice ? 'invoice_settlement' : ($targetContext ?: null),
            'simulated'      => true,
        ];
        $payment->save();

        $this->finalizarServicoRelacionado($payment);
        $this->marcarBonusRoletaComoUsado($payment, $pricingResult);
        $this->registrarLogDePrecificacao($payment, $pricingResult);

        return response()->json([
            'success'    => true,
            'order_id'   => $orderId,
            'payment_id' => $payment->id,
            'status'     => 'PAID',
            'aditivo_id' => ($isExtension || $isExclusivity) ? $payment->id : null,
            'simulated'  => true,
            'message'    => 'Pagamento com cartão aprovado (Simulação).',
        ]);
    }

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

    private function finalizarServicoRelacionado(Payment $payment): void
    {
        try {
            // ✅ Finalizar serviço relacionado (contratos, etc)
            $service = new \App\Services\ContractService();
            $service->finalizePaymentService($payment);

        } catch (\Exception $e) {
            Log::error("Erro ao finalizar serviço relacionado ao pagamento {$payment->id}: " . $e->getMessage());
        }
    }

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
     * Verifica se alguma música do carrinho já possui uma licença exclusiva ativa.
     * Retorna array com mensagem e ids, ou null se estiver tudo ok.
     */
    private function validateNoExclusiveConflict(array $items): ?array
    {
        if (empty($items)) {
            return null;
        }

        $trackIds = collect($items)->map(function ($i) {
            $ref = $i['reference_id'] ?? '';
            $id  = str_replace(['LICENSE-', 'HIT-'], '', $ref);
            return is_numeric($id) ? (int)$id : null;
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

        Log::warning('Checkout bloqueado: música(s) com licença exclusiva ativa.', [
            'track_ids' => $exclusiveTracks->pluck('id'),
            'user_id'   => auth()->id(),
        ]);

        $msg = count($exclusiveTracks) === 1
            ? "A música \"{$names}\" acabou de receber uma licença exclusiva e não está mais disponível para licenciamento. Ela foi removida automaticamente da sua sacola."
            : "As músicas \"{$names}\" acabaram de receber licenças exclusivas e não estão mais disponíveis. Elas foram removidas automaticamente da sua sacola.";

        return [
            'message' => $msg,
            'track_ids' => $exclusiveTracks->pluck('id')->toArray()
        ];
    }

    /**
     * Processa a quitação de faturas utilizando saldo disponível em conta (livro-caixa).
     */
    public function processarPagamentoSaldo(Request $request)
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Usuário não autenticado.'], 401);
        }

        $chargeIds = $request->input('charge_ids', []);
        if (empty($chargeIds) || !is_array($chargeIds)) {
            return response()->json(['success' => false, 'message' => 'Nenhuma fatura selecionada para quitação.'], 422);
        }

        $charges = \App\Models\Financial\InvoiceCharge::with('invoice')
            ->whereIn('id', $chargeIds)
            ->where('user_id', $user->id)
            ->get();

        if ($charges->count() !== count($chargeIds)) {
            return response()->json(['success' => false, 'message' => 'Uma ou mais faturas não pertencem à sua conta.'], 403);
        }

        // Faturas condicionadas estritamente a licenciamento dependem dos recebíveis da obra
        $hasAwaitingEvent = $charges->contains(function ($c) {
            $inv = $c->invoice;
            if (!$inv) return false;
            return ($inv->billing_moment === 'event_conditioned' || $inv->trigger_event === 'LICENCIAMENTO_DA_OBRA')
                && $inv->billing_moment !== 'future_date'
                && $inv->trigger_event !== 'DATA_FUTURA';
        });

        if ($hasAwaitingEvent) {
            return response()->json([
                'success' => false,
                'message' => 'Faturas condicionadas ao licenciamento dependem da liberação de recebíveis da obra.',
            ], 422);
        }

        $alreadyPaid = $charges->contains(fn($c) => $c->status === 'paid');
        if ($alreadyPaid) {
            return response()->json(['success' => false, 'message' => 'Uma ou mais faturas já se encontram quitadas.'], 422);
        }

        $invoiceService = app(\App\Services\Financial\InvoiceService::class);
        try {
            $invoiceService->settleChargesViaAvailableBalance($chargeIds, $user);

            return response()->json([
                'success' => true,
                'message' => 'Fatura(s) quitada(s) com sucesso utilizando saldo em conta.',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }
}

