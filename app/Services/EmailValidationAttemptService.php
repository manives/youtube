<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class EmailValidationAttemptService
{
    private const MAX_EMAIL_ATTEMPTS = 3;
    private const ATTEMPT_CACHE_DURATION = 3600; // 1 hora em segundos

    /**
     * Registrar uma tentativa de validação por email
     *
     * @param string $email
     * @param int $paymentId
     * @return array
     */
    public function recordEmailAttempt($email, $paymentId)
    {
        $cacheKey = $this->getCacheKey($email, $paymentId);
        $attempts = Cache::get($cacheKey, 0) + 1;
        
        Cache::put($cacheKey, $attempts, self::ATTEMPT_CACHE_DURATION);
        
        $canUseSMS = $attempts >= self::MAX_EMAIL_ATTEMPTS;
        
        Log::info('Tentativa de email registrada', [
            'email' => $email,
            'payment_id' => $paymentId,
            'attempt' => $attempts,
            'can_use_sms' => $canUseSMS
        ]);
        
        return [
            'attempts' => $attempts,
            'max_attempts' => self::MAX_EMAIL_ATTEMPTS,
            'can_use_sms' => $canUseSMS,
            'remaining_attempts' => max(0, self::MAX_EMAIL_ATTEMPTS - $attempts)
        ];
    }

    /**
     * Verificar se pode usar SMS (após 3 tentativas de email)
     *
     * @param string $email
     * @param int $paymentId
     * @return bool
     */
    public function canUseSMS($email, $paymentId)
    {
        $cacheKey = $this->getCacheKey($email, $paymentId);
        $attempts = Cache::get($cacheKey, 0);
        
        return $attempts >= self::MAX_EMAIL_ATTEMPTS;
    }

    /**
     * Obter número de tentativas atuais
     *
     * @param string $email
     * @param int $paymentId
     * @return int
     */
    public function getAttempts($email, $paymentId)
    {
        $cacheKey = $this->getCacheKey($email, $paymentId);
        return Cache::get($cacheKey, 0);
    }

    /**
     * Resetar tentativas (quando validação for bem-sucedida)
     *
     * @param string $email
     * @param int $paymentId
     */
    public function resetAttempts($email, $paymentId)
    {
        $cacheKey = $this->getCacheKey($email, $paymentId);
        Cache::forget($cacheKey);
        
        Log::info('Tentativas de email resetadas', [
            'email' => $email,
            'payment_id' => $paymentId
        ]);
    }

    /**
     * Gerar chave de cache única para email + payment
     *
     * @param string $email
     * @param int $paymentId
     * @return string
     */
    private function getCacheKey($email, $paymentId)
    {
        return "email_validation_attempts:{$email}:{$paymentId}";
    }

    /**
     * Obter informações completas sobre tentativas
     *
     * @param string $email
     * @param int $paymentId
     * @return array
     */
    public function getAttemptInfo($email, $paymentId)
    {
        $attempts = $this->getAttempts($email, $paymentId);
        $canUseSMS = $this->canUseSMS($email, $paymentId);
        
        return [
            'attempts' => $attempts,
            'max_attempts' => self::MAX_EMAIL_ATTEMPTS,
            'can_use_sms' => $canUseSMS,
            'remaining_attempts' => max(0, self::MAX_EMAIL_ATTEMPTS - $attempts),
            'next_step' => $canUseSMS ? 'sms_available' : 'continue_email'
        ];
    }

    /**
     * Limpar tentativas expiradas (executar via cron)
     */
    public function cleanExpiredAttempts()
    {
        // Cache::flush() removeria tudo, então vamos deixar o TTL natural funcionar
        Log::info('Limpeza de tentativas expiradas - usando TTL natural do cache');
    }
} 