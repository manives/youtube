<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Configurações de Formas de Pagamento
    |--------------------------------------------------------------------------
    |
    | Este arquivo contém as configurações para controlar quais formas de
    | pagamento estão disponíveis no checkout da aplicação.
    |
    */

    /*
    |--------------------------------------------------------------------------
    | PIX
    |--------------------------------------------------------------------------
    |
    | Controla se o pagamento via PIX está habilitado.
    |
    */
    'pix_enabled' => env('PAYMENT_PIX_ENABLED', true),

    /*
    |--------------------------------------------------------------------------
    | Cartão de Crédito
    |--------------------------------------------------------------------------
    |
    | Controla se o pagamento via cartão de crédito está habilitado.
    |
    */
    'card_enabled' => env('PAYMENT_CARD_ENABLED', true),

    /*
    |--------------------------------------------------------------------------
    | Pagamento Gratuito (Cupons 100%)
    |--------------------------------------------------------------------------
    |
    | Controla se pagamentos gratuitos via cupons de desconto de 100%
    | estão habilitados.
    |
    */
    'free_enabled' => env('PAYMENT_FREE_ENABLED', true),

    /*
    |--------------------------------------------------------------------------
    | Forçar forma de pagamento única
    |--------------------------------------------------------------------------
    |
    | Se apenas uma forma de pagamento estiver habilitada, este parâmetro
    | controla se ela deve ser selecionada automaticamente.
    |
    */
    'auto_select_single' => env('PAYMENT_AUTO_SELECT_SINGLE', true),

]; 