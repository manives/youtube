<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'mailgun' => [
        'domain' => env('MAILGUN_DOMAIN'),
        'secret' => env('MAILGUN_SECRET'),
        'endpoint' => env('MAILGUN_ENDPOINT', 'api.mailgun.net'),
        'scheme' => 'https',
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'pagbank' => [
        'email' => env('PAGBANK_EMAIL'),
        'token' => env('PAGBANK_TOKEN'),
        'sandbox' => env('PAGBANK_ENVIRONMENT', 'sandbox') === 'sandbox',
        'sandbox_url' => 'https://sandbox.api.pagseguro.com',
        'production_url' => 'https://api.pagseguro.com',
        'public_key' => env('PAGBANK_PUBLIC_KEY'),
        'simulation_mode' => env('PAGBANK_SIMULATION_MODE', false),
    ],

    'payment' => [
        'pix_enabled' => env('PAYMENT_PIX_ENABLED', true),
        'card_enabled' => env('PAYMENT_CARD_ENABLED', true),
        'free_enabled' => env('PAYMENT_FREE_ENABLED', true),
    ],

    'twilio' => [
        'account_sid' => env('TWILIO_ACCOUNT_SID'),
        'auth_token' => env('TWILIO_AUTH_TOKEN'),
        'from_number' => env('TWILIO_FROM_NUMBER'),
        'api_key' => env('TWILIO_API_KEY'),
        'api_secret' => env('TWILIO_API_SECRET'),
    ],

    'openrouter' => [
        'enabled' => env('SACADEIRO_ENABLED', false),
        'api_key' => env('OPENROUTER_API_KEY'),
        'model' => env('OPENROUTER_MODEL', 'openrouter/auto'),
        'fallback_model' => env('OPENROUTER_FALLBACK_MODEL', 'openrouter/auto'),
        'image_model' => env('OPENROUTER_IMAGE_MODEL', 'bytedance-seed/seedream-4.5'),
    ],

    'ocr_space' => [
        'api_key' => env('OCR_SPACE_API_KEY', 'K84693412988957'),
    ],

    'assemblyai' => [
        'key' => env('ASSEMBLYAI_API_KEY'),
    ],

    'gemini' => [
        'api_key' => env('GEMINI_API_KEY'),
    ],

    'directd' => [
        'url' => env('DIRECTD_API_URL', 'https://apiv3.directd.com.br/api'),
        'token' => env('DIRECTD_API_TOKEN', 'DB9774BC-E8C1-4264-9DC0-74B5C690B165'),
    ],

    'zernio' => [
        'api_key' => env('ZERNIO_API_KEY'),
        'base_url' => env('ZERNIO_BASE_URL', 'https://zernio.com/api/v1'),
    ],

];
