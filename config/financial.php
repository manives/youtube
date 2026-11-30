<?php

use App\Models\Setting;

/**
 * Helper seguro para carregar configurações do banco se a tabela/banco estiverem acessíveis.
 * Evita quebras no boot precoce do Laravel (ex: migrações iniciais ou config:cache).
 */
$getFinancialSetting = function ($key, $default) {
    try {
        if (!class_exists(Setting::class)) {
            return $default;
        }
        return Setting::getValue($key, $default, 'financial');
    } catch (\Throwable $e) {
        return $default;
    }
};

return [
    /*
    |--------------------------------------------------------------------------
    | Bypass IP Whitelist in Development
    |--------------------------------------------------------------------------
    |
    | Se verdadeiro, ignora a whitelist de IPs nos ambientes de desenvolvimento (local/testing).
    |
    */
    'bypass_ip_whitelist_in_dev' => filter_var($getFinancialSetting('bypass_ip_whitelist', true), FILTER_VALIDATE_BOOLEAN),

    /*
    |--------------------------------------------------------------------------
    | Webhook Whitelisted IPs
    |--------------------------------------------------------------------------
    |
    | Lista de IPs e faixas CIDR homologados para receber Webhooks dos Gateways.
    |
    */
    'webhook_whitelisted_ips' => array_filter(
        explode(',', $getFinancialSetting(
            'webhook_whitelisted_ips',
            '127.0.0.1,::1,186.237.240.0/20,198.50.128.0/17,159.203.0.0/16,3.18.12.0/23,3.130.192.0/22,9.24.0.0/16'
        ))
    ),

    /*
    |--------------------------------------------------------------------------
    | Parâmetros de Riscos e KYC
    |--------------------------------------------------------------------------
    |
    | Configurações para a esteira de KYC e pontuações de risco.
    |
    */
    'kyc' => [
        'min_face_match_score' => (float) $getFinancialSetting('kyc_min_face_match_score', 85.0),
    ],

    /*
    |--------------------------------------------------------------------------
    | Split e Taxas de Intermediação
    |--------------------------------------------------------------------------
    |
    | Percentual padrão retido pela plataforma sobre as vendas de licenças.
    |
    */
    'platform_fee_percent' => (float) $getFinancialSetting('platform_fee_percent', 10.00),
];

