<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Config;

class TwilioService
{
    private $accountSid;
    private $authToken;
    private $fromNumber;
    private $apiKey;
    private $apiSecret;
    private $baseUrl;

    public function __construct()
    {
        $this->accountSid = config('services.twilio.account_sid');
        $this->authToken = config('services.twilio.auth_token');
        $this->fromNumber = config('services.twilio.from_number');
        $this->apiKey = config('services.twilio.api_key');
        $this->apiSecret = config('services.twilio.api_secret');
        $this->baseUrl = "https://api.twilio.com/2010-04-01";

        // Se for conta de teste e o número não for válido, usar número de teste
        // DESABILITADO: Agora temos um número Twilio real (+15154665908)
        // if ($this->isTestAccount() && !$this->isValidTwilioNumber($this->fromNumber)) {
        //     Log::warning('Número FROM não é válido para conta de teste, usando número de teste do Twilio');
        //     $this->fromNumber = '+15005550006'; // Número de teste oficial do Twilio
        // }

        // Validar configurações
        if (empty($this->accountSid) || empty($this->authToken) || empty($this->fromNumber)) {
            Log::error('Twilio não configurado corretamente. Verifique as variáveis de ambiente.');
        }
    }

    /**
     * Verificar se é uma conta de teste do Twilio
     *
     * @return bool
     */
    public function isTestAccount()
    {
        return strpos($this->accountSid, 'AC') === 0 && strlen($this->accountSid) === 34;
    }

    /**
     * Enviar SMS usando Twilio
     *
     * @param string $toNumber Número de destino (formato: +5571999999999)
     * @param string $message Mensagem a ser enviada
     * @return array Resultado da operação
     */
    public function sendSMS($toNumber, $message)
    {
        try {
            // Validar configurações
            if (empty($this->accountSid) || empty($this->authToken) || empty($this->fromNumber)) {
                throw new \Exception('Twilio não configurado corretamente');
            }

            // Validar número de destino
            if (!$this->isValidPhoneNumber($toNumber)) {
                throw new \Exception('Número de telefone inválido: ' . $toNumber);
            }

            // Preparar dados para envio
            $data = [
                'From' => $this->fromNumber,
                'To' => $toNumber,
                'Body' => $message
            ];

            Log::info('Enviando SMS via Twilio', [
                'to' => $toNumber,
                'from' => $this->fromNumber,
                'message_length' => strlen($message),
                'is_test_account' => $this->isTestAccount()
            ]);

            // Fazer requisição para API do Twilio
            $response = Http::withBasicAuth($this->accountSid, $this->authToken)
                ->asForm()
                ->post("{$this->baseUrl}/Accounts/{$this->accountSid}/Messages.json", $data);

            if ($response->successful()) {
                $responseData = $response->json();
                
                Log::info('SMS enviado com sucesso via Twilio', [
                    'sid' => $responseData['sid'] ?? 'N/A',
                    'status' => $responseData['status'] ?? 'N/A',
                    'to' => $toNumber
                ]);

                return [
                    'success' => true,
                    'message' => 'SMS enviado com sucesso',
                    'sid' => $responseData['sid'] ?? null,
                    'status' => $responseData['status'] ?? null,
                    'data' => $responseData
                ];
            } else {
                $errorData = $response->json();
                
                Log::error('Erro ao enviar SMS via Twilio', [
                    'status' => $response->status(),
                    'error' => $errorData,
                    'to' => $toNumber
                ]);

                // Tratar erros específicos de conta de teste
                if (isset($errorData['code'])) {
                    switch ($errorData['code']) {
                        case 21608:
                            return [
                                'success' => false,
                                'message' => 'Número não verificado na conta de teste. Adicione o número na console do Twilio.',
                                'error_code' => $errorData['code'],
                                'test_account_limitation' => true
                            ];
                        case 21211:
                            return [
                                'success' => false,
                                'message' => 'Número de telefone inválido ou não pode receber SMS.',
                                'error_code' => $errorData['code']
                            ];
                        default:
                            return [
                                'success' => false,
                                'message' => 'Erro ao enviar SMS: ' . ($errorData['message'] ?? 'Erro desconhecido'),
                                'error_code' => $errorData['code'],
                                'error_data' => $errorData
                            ];
                    }
                }

                return [
                    'success' => false,
                    'message' => 'Erro ao enviar SMS: ' . ($errorData['message'] ?? 'Erro desconhecido'),
                    'error_code' => $errorData['code'] ?? null,
                    'error_data' => $errorData
                ];
            }

        } catch (\Exception $e) {
            Log::error('Exceção ao enviar SMS via Twilio', [
                'error' => $e->getMessage(),
                'to' => $toNumber ?? 'N/A'
            ]);

            return [
                'success' => false,
                'message' => 'Erro interno: ' . $e->getMessage(),
                'error_code' => 'INTERNAL_ERROR'
            ];
        }
    }

    /**
     * Enviar código de validação via SMS
     *
     * @param string $toNumber Número de destino
     * @param string $code Código de validação
     * @return array Resultado da operação
     */
    public function sendValidationCode($toNumber, $code)
    {
        $message = "Seu código de validação da assinatura digital é: {$code}. Válido por 10 minutos. compositor.top";
        
        Log::info('Enviando código de validação via SMS', [
            'to' => $toNumber,
            'code' => $code
        ]);

        return $this->sendSMS($toNumber, $message);
    }

    /**
     * Validar formato do número de telefone
     *
     * @param string $phoneNumber
     * @return bool
     */
    private function isValidPhoneNumber($phoneNumber)
    {
        // Remover caracteres não numéricos exceto o +
        $cleanNumber = preg_replace('/[^\d+]/', '', $phoneNumber);
        
        // Verificar se começa com + e tem pelo menos 10 dígitos
        if (!preg_match('/^\+\d{10,15}$/', $cleanNumber)) {
            return false;
        }

        return true;
    }

    /**
     * Verificar se o serviço Twilio está configurado
     *
     * @return bool
     */
    public function isConfigured()
    {
        return !empty($this->accountSid) && !empty($this->authToken) && !empty($this->fromNumber);
    }

    /**
     * Obter informações da conta Twilio
     *
     * @return array
     */
    public function getAccountInfo()
    {
        try {
            if (!$this->isConfigured()) {
                throw new \Exception('Twilio não configurado');
            }

            Log::info('Tentando obter informações da conta Twilio', [
                'account_sid' => $this->accountSid,
                'from_number' => $this->fromNumber
            ]);

            $response = Http::withBasicAuth($this->accountSid, $this->authToken)
                ->get("{$this->baseUrl}/Accounts/{$this->accountSid}.json");

            if ($response->successful()) {
                $data = $response->json();
                
                Log::info('Informações da conta Twilio obtidas com sucesso', [
                    'status' => $data['status'] ?? 'N/A',
                    'type' => $data['type'] ?? 'N/A',
                    'friendly_name' => $data['friendly_name'] ?? 'N/A'
                ]);

                return [
                    'success' => true,
                    'data' => $data,
                    'account_status' => $data['status'] ?? 'unknown',
                    'account_type' => $data['type'] ?? 'unknown',
                    'friendly_name' => $data['friendly_name'] ?? 'N/A'
                ];
            } else {
                $errorData = $response->json();
                
                Log::error('Erro ao obter informações da conta Twilio', [
                    'status' => $response->status(),
                    'error' => $errorData
                ]);

                // Verificar se é erro de conta de teste
                if (isset($errorData['code']) && $errorData['code'] == 20008) {
                    return [
                        'success' => false,
                        'message' => 'Conta de teste do Twilio - Funcionalidade limitada',
                        'error_code' => $errorData['code'],
                        'test_account' => true,
                        'can_send_sms' => true, // Contas de teste podem enviar SMS para números verificados
                        'limitation' => 'Apenas números verificados podem receber SMS'
                    ];
                }

                return [
                    'success' => false,
                    'message' => 'Erro ao obter informações da conta: ' . ($errorData['message'] ?? 'Erro desconhecido'),
                    'error_code' => $errorData['code'] ?? null,
                    'test_account' => false
                ];
            }

        } catch (\Exception $e) {
            Log::error('Exceção ao obter informações da conta Twilio', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => $e->getMessage()
            ];
        }
    }

    /**
     * Formatar número de telefone brasileiro para formato internacional
     *
     * @param string $phoneNumber
     * @return string
     */
    public function formatBrazilianPhoneNumber($phoneNumber)
    {
        // Remover caracteres não numéricos
        $cleanNumber = preg_replace('/\D/', '', $phoneNumber);
        
        // Se já tem código do país, retornar com +
        if (strlen($cleanNumber) >= 12 && substr($cleanNumber, 0, 2) === '55') {
            return '+' . $cleanNumber;
        }
        
        // Se tem 11 dígitos (DDD + número), adicionar código do país
        if (strlen($cleanNumber) === 11) {
            return '+55' . $cleanNumber;
        }
        
        // Se tem 10 dígitos (DDD + número sem 9), adicionar 9 e código do país
        if (strlen($cleanNumber) === 10) {
            $ddd = substr($cleanNumber, 0, 2);
            $numero = substr($cleanNumber, 2);
            return '+55' . $ddd . '9' . $numero;
        }
        
        // Retornar como está se não conseguir formatar
        return $phoneNumber;
    }

    /**
     * Obter números de teste disponíveis para contas de teste
     */
    public function getTestNumbers()
    {
        return [
            'from_numbers' => [
                '+15005550006' => 'Número de teste padrão - funciona para SMS e chamadas',
                '+15005550001' => 'Número de teste que sempre falha',
            ],
            'to_numbers' => [
                '+15005550006' => 'Número de teste que sempre funciona',
                '+15005550001' => 'Número de teste que sempre falha',
                '+15005550007' => 'Número de teste que não pode receber SMS',
                '+15005550008' => 'Número de teste que não pode receber chamadas',
                '+15005550009' => 'Número de teste que não pode receber MMS',
            ],
            'recommended_for_testing' => [
                'from' => '+15005550006',
                'to' => '+15005550006'
            ]
        ];
    }

    /**
     * Verificar se um número é um número Twilio válido
     */
    private function isValidTwilioNumber($number)
    {
        // Números de teste do Twilio que sempre funcionam
        $testNumbers = [
            '+15005550006', // Número de teste padrão
            '+15005550001', // Número de teste que falha
            '+15005550007', // Número de teste que não pode receber SMS
            '+15005550008', // Número de teste que não pode receber chamadas
            '+15005550009', // Número de teste que não pode receber MMS
        ];

        return in_array($number, $testNumbers);
    }
} 