<?php

namespace App\Http\Middleware\Financial;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Exceptions\Financial\InvalidPayloadSignatureException;

class CanonicalizeWebhookPayload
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
        $rawContent = $request->getContent();

        if (empty($rawContent)) {
            return $next($request);
        }

        $decoded = json_decode($rawContent, true);

        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new InvalidPayloadSignatureException("Invalid JSON payload.");
        }

        // Canonicaliza o array ordenando as chaves recursivamente
        $canonicalJson = $this->canonicalize($decoded);

        // Gera o hash SHA-256 e injeta no request
        $payloadHash = hash('sha256', $canonicalJson);
        $request->attributes->set('webhook_payload_hash', $payloadHash);

        return $next($request);
    }

    /**
     * Canonicaliza um array ordenando suas chaves de forma lexicográfica recursiva.
     */
    private function canonicalize(array $data): string
    {
        $this->sortKeysRecursive($data);
        return json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }

    /**
     * Ordena chaves de forma lexicográfica e recursiva.
     */
    private function sortKeysRecursive(array &$array): void
    {
        ksort($array);
        foreach ($array as &$value) {
            if (is_array($value)) {
                $this->sortKeysRecursive($value);
            }
        }
    }
}
