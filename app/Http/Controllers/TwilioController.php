<?php

namespace App\Http\Controllers;

use App\Services\TwilioService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Http; // Added for Http facade

class TwilioController extends Controller
{
    private $twilioService;

    public function __construct(TwilioService $twilioService)
    {
        $this->twilioService = $twilioService;
    }

    /**
     * Enviar código de validação via SMS (integração com sistema real)
     */
    public function sendValidationCodeSMS(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'payment_id' => 'nullable|integer',
            'order_id' => 'nullable|string',
            'phone_number' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 400);
        }

        try {
            $email = $request->input('email');
            $paymentId = $request->input('payment_id');
            $orderId = $request->input('order_id');
            $phoneNumber = $request->input('phone_number');

            // ✅ CORREÇÃO: Se não temos payment_id, tentar buscar usando order_id
            if (!$paymentId && $orderId) {
                $payment = \App\Models\Payment::where('order_id', $orderId)->first();
                if ($payment) {
                    $paymentId = $payment->id;
                    Log::info('Payment ID encontrado usando order_id', [
                        'order_id' => $orderId,
                        'payment_id' => $paymentId
                    ]);
                } else {
                    return response()->json([
                        'success' => false,
                        'message' => 'Pagamento não encontrado para o order_id fornecido'
                    ], 404);
                }
            }

            // Validar se temos payment_id
            if (!$paymentId) {
                return response()->json([
                    'success' => false,
                    'message' => 'payment_id ou order_id é obrigatório'
                ], 400);
            }

            // Verificar se pode usar SMS (após 3 tentativas de email)
            $attemptService = new \App\Services\EmailValidationAttemptService();
            if (!$attemptService->canUseSMS($email, $paymentId)) {
                $attemptInfo = $attemptService->getAttemptInfo($email, $paymentId);
                
                return response()->json([
                    'success' => false,
                    'message' => 'SMS não disponível ainda. Tente validar por email primeiro.',
                    'attempt_info' => $attemptInfo
                ], 400);
            }

            // Gerar novo código único
            $codeService = new \App\Services\ValidationCodeService();
            $validationCode = $codeService->updateValidationCode($paymentId);

            // Obter dados do pagamento
            $payment = \App\Models\Payment::find($paymentId);
            if (!$payment) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pagamento não encontrado'
                ], 404);
            }

            // Usar telefone do request ou do pagamento
            $targetPhone = $phoneNumber ?: $payment->phone_number;
            if (!$targetPhone) {
                return response()->json([
                    'success' => false,
                    'message' => 'Número de telefone não informado'
                ], 400);
            }

            // Formatar número brasileiro
            $formattedPhone = $this->twilioService->formatBrazilianPhoneNumber($targetPhone);

            // Verificar throttling
            $throttleKey = "sms_validation:{$email}:{$paymentId}";
            if (Cache::has($throttleKey)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Aguarde 2 minutos antes de solicitar um novo SMS'
                ], 429);
            }

            // Enviar SMS
            $result = $this->twilioService->sendValidationCode($formattedPhone, $validationCode);

            if ($result['success']) {
                // Salvar timestamp do último envio para throttling
                Cache::put($throttleKey, now(), now()->addMinutes(2));

                Log::info('SMS de validação enviado com sucesso', [
                    'email' => $email,
                    'payment_id' => $paymentId,
                    'phone' => $formattedPhone,
                    'code' => $validationCode,
                    'sid' => $result['sid'] ?? null
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Código enviado via SMS com sucesso',
                    'sid' => $result['sid'] ?? null,
                    'phone_masked' => $this->maskPhoneNumber($formattedPhone)
                ]);
            } else {
                Log::error('Erro ao enviar SMS de validação', [
                    'email' => $email,
                    'payment_id' => $paymentId,
                    'phone' => $formattedPhone,
                    'error' => $result['message']
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao enviar SMS: ' . $result['message']
                ], 500);
            }

        } catch (\Exception $e) {
            Log::error('Exceção ao processar envio de SMS de validação', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Verificar status da integração Twilio
     */
    public function status()
    {
        try {
            $twilioService = new TwilioService();
            
            $configured = $twilioService->isConfigured();
            $accountInfo = $twilioService->getAccountInfo();
            $isTestAccount = $twilioService->isTestAccount();
            
            Log::info('Verificando status da integração Twilio', [
                'configured' => $configured,
                'account_info_success' => $accountInfo['success'] ?? false,
                'is_test_account' => $isTestAccount
            ]);

            return response()->json([
                'configured' => $configured,
                'account_info' => $accountInfo,
                'is_test_account' => $isTestAccount,
                'test_account_info' => $isTestAccount ? [
                    'limitation' => 'Contas de teste só podem enviar SMS para números verificados',
                    'solution' => 'Adicione números na console do Twilio ou use uma conta real',
                    'console_url' => 'https://console.twilio.com/us1/develop/phone-numbers/verified-caller-ids'
                ] : null,
                'timestamp' => now()->toISOString()
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao verificar status Twilio', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'configured' => false,
                'error' => $e->getMessage(),
                'timestamp' => now()->toISOString()
            ], 500);
        }
    }

    /**
     * Teste de envio de SMS (apenas para desenvolvimento)
     */
    public function testSMS(Request $request)
    {
        // Verificar se está em ambiente de desenvolvimento
        if (app()->environment('production')) {
            return response()->json([
                'success' => false,
                'message' => 'Endpoint não disponível em produção'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'phone_number' => 'required|string',
            'message' => 'required|string|max:160'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 400);
        }

        $phoneNumber = $request->input('phone_number');
        $message = $request->input('message');

        // Se for número de teste americano, não formatar
        if (strpos($phoneNumber, '+1500555') === 0) {
            $formattedPhone = $phoneNumber;
        } else {
            // Formatar número brasileiro
            $formattedPhone = $this->twilioService->formatBrazilianPhoneNumber($phoneNumber);
        }

        Log::info('Testando envio de SMS', [
            'original_phone' => $phoneNumber,
            'formatted_phone' => $formattedPhone,
            'is_test_number' => strpos($phoneNumber, '+1500555') === 0
        ]);

        // Enviar SMS
        $result = $this->twilioService->sendSMS($formattedPhone, $message);

        return response()->json($result);
    }

    /**
     * Teste de integração completa (simulação para desenvolvimento)
     */
    public function testIntegration(Request $request)
    {
        try {
            Log::info('Testando integração Twilio', $request->all());
            
            // Simular resposta de sucesso para teste
            $response = [
                'success' => true,
                'message' => 'SMS enviado com sucesso (modo teste)',
                'sid' => 'TEST_' . uniqid(),
                'status' => 'queued',
                'test_mode' => true,
                'received_data' => $request->all()
            ];
            
            Log::info('Resposta de teste Twilio', $response);
            
            return response()->json($response);
            
        } catch (\Exception $e) {
            Log::error('Erro no teste de integração Twilio', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro no teste: ' . $e->getMessage(),
                'test_mode' => true
            ], 500);
        }
    }

    /**
     * Verificar números verificados na conta de teste
     */
    public function verifiedNumbers()
    {
        try {
            $twilioService = new TwilioService();
            
            if (!$twilioService->isConfigured()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Twilio não configurado'
                ], 400);
            }

            // Para contas de teste, verificar números verificados
            if ($twilioService->isTestAccount()) {
                $accountSid = config('services.twilio.account_sid');
                $authToken = config('services.twilio.auth_token');
                
                $response = Http::withBasicAuth($accountSid, $authToken)
                    ->get("https://api.twilio.com/2010-04-01/Accounts/{$accountSid}/OutgoingCallerIds.json");

                if ($response->successful()) {
                    $data = $response->json();
                    
                    return response()->json([
                        'success' => true,
                        'is_test_account' => true,
                        'verified_numbers' => $data['outgoing_caller_ids'] ?? [],
                        'count' => count($data['outgoing_caller_ids'] ?? []),
                        'message' => 'Números verificados na conta de teste'
                    ]);
                } else {
                    return response()->json([
                        'success' => false,
                        'message' => 'Erro ao obter números verificados',
                        'error' => $response->json()
                    ], 400);
                }
            }

            return response()->json([
                'success' => true,
                'is_test_account' => false,
                'message' => 'Conta real - pode enviar para qualquer número'
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao verificar números verificados', [
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Obter números de teste disponíveis
     */
    public function testNumbers()
    {
        try {
            $twilioService = new TwilioService();
            
            return response()->json([
                'success' => true,
                'is_test_account' => $twilioService->isTestAccount(),
                'test_numbers' => $twilioService->getTestNumbers(),
                'current_from_number' => config('services.twilio.from_number'),
                'effective_from_number' => $twilioService->isTestAccount() ? '+15005550006' : config('services.twilio.from_number'),
                'message' => $twilioService->isTestAccount() ? 
                    'Conta de teste - usando números de teste do Twilio' : 
                    'Conta real - pode usar números comprados'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mascarar número de telefone para exibição
     */
    private function maskPhoneNumber($phoneNumber)
    {
        if (strlen($phoneNumber) >= 10) {
            return substr($phoneNumber, 0, -4) . '****';
        }
        return '****';
    }
} 