<meta charset="UTF-8">
<title>Criação de Contrato - compositor.top</title>
<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
<meta name="csrf-token" content="{{ csrf_token() }}">
<meta name="signature-amount" content="{{ $signature_amount ?? env('PAGBANK_SIGNATURE_AMOUNT', 5.00) }}">
<meta name="app-env" content="{{ app()->environment() }}">
<link rel="icon" href="{{ config('app.url') . '/images/logocompositortop.png' }}" type="image/png"> 

@if(app()->environment('local'))
    <!-- Prevenir cache em desenvolvimento -->
    <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
    <meta http-equiv="Pragma" content="no-cache">
    <meta http-equiv="Expires" content="0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="cache-control" content="no-cache, no-store, must-revalidate, post-check=0, pre-check=0">
    <meta name="expires" content="Thu, 01 Jan 1970 00:00:00 GMT">
    <meta name="last-modified" content="{{ gmdate('D, d M Y H:i:s') }} GMT">
    <meta name="etag" content="{{ md5(time()) }}">
@endif 