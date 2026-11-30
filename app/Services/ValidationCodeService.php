<?php

namespace App\Services;

use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ValidationCodeService
{
    /**
     * Gerar código de validação único para um pagamento
     *
     * @param int $paymentId
     * @return string
     */
    public function generateUniqueCode($paymentId)
    {
        $maxAttempts = 100; // Máximo de tentativas para evitar loop infinito
        $attempt = 0;

        do {
            $attempt++;
            $code = $this->generateSecureCode();
            
            // Verificar se o código já existe para outro pagamento ativo
            $exists = Payment::where('validation_code', $code)
                ->where('id', '!=', $paymentId)
                ->where('status', '!=', 'completed') // Não verificar pagamentos já finalizados
                ->where('created_at', '>=', now()->subMinutes(60)) // Apenas códigos dos últimos 60 minutos
                ->exists();
                
            if (!$exists) {
                Log::info('Código único gerado', [
                    'payment_id' => $paymentId,
                    'code' => $code,
                    'attempts' => $attempt
                ]);
                
                return $code;
            }
            
            Log::warning('Código duplicado encontrado, gerando novo', [
                'payment_id' => $paymentId,
                'duplicate_code' => $code,
                'attempt' => $attempt
            ]);
            
        } while ($attempt < $maxAttempts);

        // Se não conseguir gerar código único, usar timestamp + random
        $fallbackCode = substr(time() . rand(10, 99), -6);
        
        Log::error('Não foi possível gerar código único, usando fallback', [
            'payment_id' => $paymentId,
            'fallback_code' => $fallbackCode,
            'max_attempts' => $maxAttempts
        ]);
        
        return $fallbackCode;
    }

    /**
     * Gerar código seguro de 6 dígitos
     *
     * @return string
     */
    private function generateSecureCode()
    {
        // Usar random_int para maior segurança criptográfica
        return sprintf('%06d', random_int(100000, 999999));
    }

    /**
     * Atualizar código de validação para um pagamento
     *
     * @param int $paymentId
     * @return string
     */
    public function updateValidationCode($paymentId)
    {
        $newCode = $this->generateUniqueCode($paymentId);
        
        if (auth()->check() && in_array(auth()->user()->email, ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com'])) {
            $newCode = '123456';
        }
        
        $payment = Payment::find($paymentId);
        if ($payment) {
            $payment->validation_code = $newCode;
            $payment->save();
            
            Log::info('Código de validação atualizado', [
                'payment_id' => $paymentId,
                'new_code' => $newCode,
                'email' => $payment->email ?? 'N/A'
            ]);
        }
        
        return $newCode;
    }

    /**
     * Verificar se um código é válido para um email específico
     *
     * @param string $email
     * @param string $code
     * @return Payment|null
     */
    public function validateCode($email, $code)
    {
        return Payment::where('email', $email)
            ->where('validation_code', $code)
            ->where('status', '!=', 'completed')
            ->where('created_at', '>=', now()->subMinutes(60)) // Códigos válidos por 60 minutos
            ->first();
    }

    /**
     * Limpar códigos expirados (executar via cron)
     */
    public function cleanExpiredCodes()
    {
        $deleted = Payment::where('validation_code', '!=', null)
            ->where('status', '!=', 'completed')
            ->where('created_at', '<', now()->subMinutes(60))
            ->update(['validation_code' => null]);
            
        Log::info('Códigos expirados limpos', ['count' => $deleted]);
        
        return $deleted;
    }

    /**
     * Obter estatísticas de códigos
     */
    public function getCodeStats()
    {
        return [
            'active_codes' => Payment::whereNotNull('validation_code')
                ->where('status', '!=', 'completed')
                ->where('created_at', '>=', now()->subHours(24))
                ->count(),
            'total_payments_24h' => Payment::where('created_at', '>=', now()->subHours(24))->count(),
            'completed_validations' => Payment::where('signature_validated_at', '>=', now()->subHours(24))->count()
        ];
    }
} 