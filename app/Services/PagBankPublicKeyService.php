<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;

class PagBankPublicKeyService
{
    public function getPublicKey()
    {
        try {
            $publicKey = config('pagbank.public_key');

            if (empty($publicKey)) {
                Log::error('Chave pública do PagBank não configurada em config/pagbank.php ou .env (PAGBANK_PUBLIC_KEY)');
                throw new \Exception('Chave pública do PagBank não configurada.');
            }

            Log::info('Chave pública do PagBank obtida da configuração (.env)');
            return $publicKey;

        } catch (\Exception $e) {
            Log::error('Erro ao obter chave pública do PagBank da configuração: ' . $e->getMessage());
            throw $e;
        }
    }
}
