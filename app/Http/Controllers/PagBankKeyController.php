<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;

class PagBankKeyController extends Controller
{
    /**
     * Gera uma nova chave pública para criptografia de cartão
     */
    public function generatePublicKey()
    {
        try {
            $environment = config('pagbank.environment', 'sandbox');
            $baseUrl = config('pagbank.urls.' . $environment . '.api', 'https://sandbox.api.pagseguro.com');
            $token = config('pagbank.token');

            if (empty($token)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Token do PagBank não configurado'
                ], 500);
            }

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $token,
                'Content-Type' => 'application/json',
                'Accept' => '*/*',
                'x-api-version' => '4.0'
            ])->post($baseUrl . '/public-keys', [
                'type' => 'card'
            ]);

            if ($response->successful()) {
                $data = $response->json();
                
                // Armazenar a chave em cache por 24 horas
                Cache::put('pagbank_public_key', $data['public_key'], now()->addHours(24));
                
                return response()->json([
                    'success' => true,
                    'public_key' => $data['public_key']
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Erro ao gerar chave pública',
                'error' => $response->json()
            ], 400);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar requisição',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Obtém a chave pública atual (do cache ou gera uma nova)
     */
    public function getPublicKey()
    {
        try {
            // Tentar obter a chave do cache
            $publicKey = Cache::get('pagbank_public_key');

            // Se não existir no cache, gerar uma nova
            if (!$publicKey) {
                $response = $this->generatePublicKey();
                $data = $response->getData();
                
                if ($data->success) {
                    $publicKey = $data->public_key;
                } else {
                    throw new \Exception('Não foi possível gerar uma nova chave pública');
                }
            }

            return response()->json([
                'success' => true,
                'public_key' => $publicKey
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao obter chave pública',
                'error' => $e->getMessage()
            ], 500);
        }
    }
} 