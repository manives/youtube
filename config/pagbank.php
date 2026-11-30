<?php

return [
    /*
    |--------------------------------------------------------------------------
    | PagBank Configuration
    |--------------------------------------------------------------------------
    |
    | Configurações para integração com o PagBank
    |
    */

    // Ambiente (sandbox ou production)
    'environment' => env('PAGBANK_ENVIRONMENT', 'sandbox'),

    // Chaves de API
    'public_key' => env('PAGBANK_PUBLIC_KEY'),
    'token' => env('PAGBANK_TOKEN'),

    // URLs da API
    'api_url' => env('PAGBANK_ENVIRONMENT', 'sandbox') === 'sandbox'
        ? 'https://sandbox.api.pagseguro.com'
        : 'https://api.pagseguro.com',

    // URLs específicas para cada ambiente
    'urls' => [
        'sandbox' => [
            'api' => 'https://sandbox.api.pagseguro.com',
            'js' => 'https://sandbox.api.pagseguro.com/pagbank.js',
        ],
        'production' => [
            'api' => 'https://api.pagseguro.com',
            'js' => 'https://api.pagseguro.com/pagbank.js',
        ],
    ],

    // URL de notificação
    'notification_url' => env('APP_URL') . '/api/pagbank/webhook',

    // Configurações adicionais
    'soft_descriptor' => env('PAGBANK_SOFT_DESCRIPTOR', 'compositor.top'),
    'pix_expiration_time' => env('PAGBANK_PIX_EXPIRATION_TIME', 3600), // 1 hora
]; 