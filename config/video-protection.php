<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Domínios Permitidos
    |--------------------------------------------------------------------------
    |
    | Lista de domínios permitidos para executar o sistema de vídeo.
    | Se estiver vazio, qualquer domínio pode executar.
    |
    */
    'allowed_domains' => [
        // 'compositor.top',
        // 'www.compositor.top',
        // 'localhost',
    ],

    /*
    |--------------------------------------------------------------------------
    | Habilitar Verificação de Domínio
    |--------------------------------------------------------------------------
    |
    | Se true, o sistema verifica se o domínio atual está na lista de
    | domínios permitidos antes de carregar o código JavaScript.
    |
    */
    'check_domain' => false,

    /*
    |--------------------------------------------------------------------------
    | Mensagem de Erro para Domínio Não Permitido
    |--------------------------------------------------------------------------
    |
    | Mensagem exibida quando o domínio não está na lista de permitidos.
    |
    */
    'domain_error_message' => 'Este sistema só pode ser executado em domínios autorizados.',

    /*
    |--------------------------------------------------------------------------
    | Habilitar Obfuscação
    |--------------------------------------------------------------------------
    |
    | Se true, o código JavaScript será ofuscado durante o build.
    | Requer: npm install -g javascript-obfuscator
    |
    */
    'enable_obfuscation' => env('ENABLE_JS_OBFUSCATION', false),

    /*
    |--------------------------------------------------------------------------
    | Nível de Obfuscação
    |--------------------------------------------------------------------------
    |
    | Nível de ofuscação (0-3):
    | 0 = Desabilitado
    | 1 = Básico (renomeia variáveis)
    | 2 = Médio (renomeia + compacta)
    | 3 = Alto (renomeia + compacta + strings ofuscadas)
    |
    */
    'obfuscation_level' => env('JS_OBFUSCATION_LEVEL', 2),
];

