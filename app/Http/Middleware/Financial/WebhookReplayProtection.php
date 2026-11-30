<?php

namespace App\Http\Middleware\Financial;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Redis;
use App\Models\Financial\GatewayWebhookLog;
use App\Exceptions\Financial\DuplicateWebhookException;

class WebhookReplayProtection
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return \Symfony\Component\HttpFoundation\Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        $payloadHash = $request->attributes->get('webhook_payload_hash');

        if (empty($payloadHash)) {
            return $next($request);
        }

        $redisKey = "financial:nonce:{$payloadHash}";

        // 1. Verificação de Camada Volátil (Redis Cache - 5 min TTL)
        if (Redis::exists($redisKey)) {
            throw new DuplicateWebhookException("Webhook duplicate detected (Redis nonce active).");
        }

        // 2. Verificação de Camada Persistente (Banco de Dados)
        $existsInDb = GatewayWebhookLog::where('payload_hash', $payloadHash)->exists();
        if ($existsInDb) {
            throw new DuplicateWebhookException("Webhook duplicate detected (Database record exists).");
        }

        // Registra o Nonce no Redis para travar concorrência rápida
        Redis::setex($redisKey, 300, '1');

        return $next($request);
    }
}
