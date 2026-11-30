<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Provedores de IA (drivers)
    |--------------------------------------------------------------------------
    |
    | Drivers disponíveis: 'mock' (funciona sem chaves externas)
    | Configure 'openai', 'elevenlabs', 'dalle', 'google' conforme necessário.
    */

    'providers' => [
        'script' => env('YOUTUBE_SCRIPT_PROVIDER', 'mock'),
        'tts'    => env('YOUTUBE_TTS_PROVIDER', 'mock'),
        'image'  => env('YOUTUBE_IMAGE_PROVIDER', 'mock'),
        'youtube'=> env('YOUTUBE_PUBLISHER_PROVIDER', 'mock'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Storage
    |--------------------------------------------------------------------------
    */

    'storage_disk' => env('YOUTUBE_STORAGE_DISK', 'local'),

    /*
    |--------------------------------------------------------------------------
    | YouTube Data API v3
    |--------------------------------------------------------------------------
    */

    'youtube_api' => [
        'client_id'     => env('YOUTUBE_CLIENT_ID'),
        'client_secret' => env('YOUTUBE_CLIENT_SECRET'),
        'redirect_uri'  => env('YOUTUBE_REDIRECT_URI'),
        'scopes'        => [
            'https://www.googleapis.com/auth/youtube.upload',
            'https://www.googleapis.com/auth/youtube.readonly',
        ],
    ],

];
