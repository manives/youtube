<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Upload Configuration
    |--------------------------------------------------------------------------
    |
    | Configurações para upload de arquivos
    |
    */

    'max_file_size' => 10 * 1024 * 1024, // 10MB em bytes
    'allowed_types' => ['jpeg', 'jpg', 'png', 'gif'],
    'profile_photo' => [
        'max_width' => 400,
        'max_height' => 400,
        'quality' => 85,
    ],
];
