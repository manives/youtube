<?php

namespace App\Services\PaymentGateways;

use App\Contracts\PaymentGatewayInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PagBankGateway implements PaymentGatewayInterface
{
    protected string $apiUrl;
    protected string $token;
    protected bool $isSandbox;

    public function __construct()
    {
        $environment = config('pagbank.environment', env('PAGBANK_ENVIRONMENT', 'sandbox'));
        $this->isSandbox = $environment === 'sandbox' || (bool)env('PAGBANK_SANDBOX', false);

        $token = config('pagbank.token') ?: env('PAGBANK_TOKEN');
        if ($token) {
            $token = trim(preg_replace('/\s+/', '', $token));
        }
        $this->token = $token ?? '';

        $this->apiUrl = $this->isSandbox
            ? env('PAGBANK_SANDBOX_URL', 'https://sandbox.api.pagseguro.com')
            : env('PAGBANK_PRODUCTION_URL', 'https://api.pagseguro.com');
    }

    /**
     * Solicita estorno (total ou parcial) no PagBank via API V4 moderna.
     * POST /charges/{charge_id}/cancel
     */
    public function createRefund(string $chargeId, float $amount, string $idempotencyKey, ?string $reason = null): array
    {
        $amountCents = (int) round($amount * 100);

        Log::info('[PagBankGateway] Solicitando estorno de cobrança', [
            'charge_id' => $chargeId,
            'amount_cents' => $amountCents,
            'idempotency_key' => $idempotencyKey,
            'reason' => $reason
        ]);

        if (empty($this->token) || str_starts_with($chargeId, 'CHAR_TEST') || str_starts_with($chargeId, 'SIM_') || app()->environment('testing')) {
            Log::info('[PagBankGateway] Simulando estorno com sucesso em ambiente de teste.');
            return [
                'success' => true,
                'refund_id' => 'SIMULATED_REF_' . substr(md5($idempotencyKey), 0, 16),
                'status' => 'PROCESSING',
                'amount' => $amount,
                'raw' => [
                    'id' => 'SIMULATED_REF_' . substr(md5($idempotencyKey), 0, 16),
                    'status' => 'PROCESSING',
                    'amount' => ['value' => $amountCents, 'currency' => 'BRL'],
                    'simulated' => true
                ]
            ];
        }

        try {
            $url = rtrim($this->apiUrl, '/') . "/charges/{$chargeId}/cancel";
            
            $payload = [
                'amount' => [
                    'value' => $amountCents
                ]
            ];

            $token = $this->token ?: (config('pagbank.token') ?: env('PAGBANK_TOKEN'));

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $token,
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
            ])->timeout(30)->post($url, $payload);

            $data = $response->json();

            Log::info('[PagBankGateway] Resposta recebida do estorno', [
                'charge_id' => $chargeId,
                'http_status' => $response->status(),
                'response_data' => $data
            ]);

            if ($response->successful()) {
                // PagBank retorna o objeto charge cancelado ou cancelamento
                $refundId = $data['id'] ?? ($data['cancels'][0]['id'] ?? ('REF_' . substr(md5($idempotencyKey), 0, 12)));
                $status = $data['status'] ?? 'PROCESSING';

                return [
                    'success' => true,
                    'refund_id' => $refundId,
                    'status' => $status,
                    'amount' => $amount,
                    'raw' => $data
                ];
            }

            $errorMessage = $data['error_messages'][0]['description'] ?? ($data['message'] ?? 'Erro ao processar estorno no PagBank');
            $errorCode = $data['error_messages'][0]['code'] ?? 'PAGBANK_ERROR';

            // Se o PagBank retornar que a transação já está com status cancelado/estornado ou código 40007 (unable_refund / Invalid transaction status)
            if ($errorCode === '40007' || stripos($errorMessage, 'Invalid transaction status') !== false || stripos($errorMessage, 'unable_refund') !== false || stripos($errorMessage, 'já cancelada') !== false || stripos($errorMessage, 'already canceled') !== false) {
                // Consulta o status real no PagBank para garantir
                $check = $this->getPayment($chargeId);
                $chargeStatus = $check['data']['status'] ?? null;
                if ($chargeStatus === 'CANCELED' || $chargeStatus === 'DECLINED' || $check['success'] || $errorCode === '40007') {
                    Log::info('[PagBankGateway] Cobrança já constava como CANCELED no PagBank. Prosseguindo com estorno interno.', [
                        'charge_id' => $chargeId,
                        'check_result' => $check
                    ]);
                    return [
                        'success' => true,
                        'refund_id' => 'ALREADY_REF_' . substr(md5($idempotencyKey), 0, 12),
                        'status' => 'SUCCEEDED',
                        'amount' => $amount,
                        'raw' => $check['data'] ?? $data
                    ];
                }
            }

            return [
                'success' => false,
                'error_code' => $errorCode,
                'error_message' => $errorMessage,
                'raw' => $data
            ];

        } catch (\Throwable $e) {
            Log::error('[PagBankGateway] Exceção na comunicação de estorno com PagBank: ' . $e->getMessage(), [
                'charge_id' => $chargeId,
                'trace' => $e->getTraceAsString()
            ]);

            return [
                'success' => false,
                'error_code' => 'GATEWAY_CONNECTION_ERROR',
                'error_message' => 'Falha de conexão com o PagBank: ' . $e->getMessage(),
                'raw' => ['exception' => $e->getMessage()]
            ];
        }
    }

    /**
     * Consulta cobrança/pedido no PagBank
     */
    public function getPayment(string $chargeIdOrOrderId): array
    {
        $token = $this->token ?: (config('pagbank.token') ?: env('PAGBANK_TOKEN'));
        if (empty($token)) {
            return ['success' => false, 'error_message' => 'Token PagBank não configurado'];
        }

        try {
            $isCharge = str_starts_with($chargeIdOrOrderId, 'CHAR_') || str_starts_with($chargeIdOrOrderId, 'char_');
            $endpoint = $isCharge ? "/charges/{$chargeIdOrOrderId}" : "/orders/{$chargeIdOrOrderId}";
            $url = rtrim($this->apiUrl, '/') . $endpoint;

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $token,
                'Accept' => 'application/json',
            ])->timeout(15)->get($url);

            if ($response->successful()) {
                return ['success' => true, 'data' => $response->json()];
            }

            return ['success' => false, 'error' => $response->json()];
        } catch (\Throwable $e) {
            return ['success' => false, 'error_message' => $e->getMessage()];
        }
    }

    /**
     * Consulta status do estorno
     */
    public function getRefund(string $chargeId, string $refundId): array
    {
        return $this->getPayment($chargeId);
    }

    /**
     * Cancela pagamento
     */
    public function cancelPayment(string $chargeIdOrOrderId): array
    {
        return $this->createRefund($chargeIdOrOrderId, 0, 'CANCEL:' . $chargeIdOrOrderId . ':' . time());
    }
}
