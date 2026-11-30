<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Contrato de Licenciamento de Fonograma - {{ $title ?? 'Documento' }}</title>
    <style>
        * {
            font-family: Arial, Helvetica, sans-serif !important;
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        html, body {
            font-family: Arial, Helvetica, sans-serif !important;
            line-height: 1.6;
            margin: 0 !important;
            padding: 0 !important;
            background-image: url('{{ public_path("images/textura-papel.png") }}');
            background-repeat: repeat;
            background-position: top left;
            background-attachment: fixed;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }
        
        h1, h2, h3, h4, h5, h6 {
            border-bottom: none !important;
            text-decoration: none !important;
            font-family: Arial, Helvetica, sans-serif !important;
        }
        .legal-contract-container {
            background: transparent !important;
        }
        hr {
            display: none !important;
        }
        .container { position: relative; max-width: 800px; margin: 0 auto; padding: 45px 50px 20px 50px; }
        h1 {
            text-align: center;
            font-size: 25px;
            margin-bottom: 15px;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 25px !important;
            padding-top: 0 !important;
        }
        h2, h3 {
            font-size: 16px;
            font-weight: bold;
            margin-top: 25px !important;
            padding-top: 0 !important;
            margin-bottom: 8px !important;
            text-transform: uppercase;
            page-break-after: avoid;
        }
        .composer-name { font-weight: bold; }
        .first-page-content { page-break-inside: avoid; }

        @media screen {
            /* Manteve as outras regras de screen, se houver, ou apenas vazia. Mas a watermark agora sempre aparece! */
        }

        @media print {
            .no-break-before { page-break-before: avoid !important; }
            .no-break-inside { page-break-inside: avoid !important; }
            .letra-pagina {
                page-break-before: auto !important;
                break-before: auto !important;
            }
            body {
                padding: 0;
                margin: 0;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .container { position: relative; max-width: 800px; margin: 0 auto; padding: 0 50px 20px 50px; }
            p, div { orphans: 3; widows: 3; }
        }

        /* =============================================
           TÉCNICA THEAD/TFOOT para Puppeteer
        ============================================= */
        .page-layout {
            width: 100%;
            border-collapse: collapse;
        }
        .page-layout thead { display: table-header-group; }
        .page-layout tfoot { display: table-footer-group; }
        .fixed-footer {
            position: fixed;
            bottom: -3px; /* Compensação de subpixel rendering do Chrome */
            left: -2px; /* Ampliado para cobrir a linha branca */
            width: calc(100% + 4px); /* Ampliado para cobrir a linha branca */
            z-index: -1; /* Fica atrás do texto, agindo como background */
            pointer-events: none;
            line-height: 0;
            font-size: 0;
        }
        .fixed-footer svg {
            width: 100%;
            height: auto;
            display: block;
        }
        .header-td {
            padding-bottom: 40px; /* Respiro extra abaixo do cabeçalho em todas as páginas */
        }
        .header-td svg {
            width: 100%;
            height: auto;
            display: block;
        }
        .content-td {
            padding: 0 75px; /* Apenas margens laterais; topo e base controlados por thead/tfoot */
            vertical-align: top;
            position: relative;
        }

        /* Centraliza o bloco de assinatura digital quando está sozinho na página */
        .content-td:has(.signature-section:only-child),
        .content-td:has(.container:only-child > .signature-section:only-child) {
            vertical-align: middle;
        }
        .signature-section {
            page-break-before: always !important;
            break-before: page !important;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 0;
        }

        /* WATERMARK LAYER — 100% fixed div: watermark (center) + rodapé (bottom) */
        /* Usa left/right/bottom negativos para evitar subpixel gap no rodapé */
        .watermark-layer {
            position: fixed;
            top: 0;
            left: -2px;
            right: -2px;
            bottom: -3px;
            z-index: 1000;
            pointer-events: none;
            background-image:
                url('{{ public_path("images/timbragem.svg") }}'),
                url('{{ public_path("images/rodape.svg") }}');
            background-repeat: no-repeat, no-repeat;
            background-position: center center, bottom center;
            background-size: auto, calc(100% + 4px) auto;
        }

        .letra-box {
            line-height: 1.6;
            font-size: 14px;
            width: 100%;
            text-align: left;
            margin-bottom: 20px;
            margin-top: 15px;
            page-break-before: auto;
            column-count: 2;
            column-gap: 40px;
        }
        .assinatura-container {
            page-break-before: always !important;
            break-before: page !important;
            margin-top: 40px;
            margin-bottom: 30px;
            text-align: center;
            position: relative;
            clear: both;
            page-break-inside: avoid;
        }
        .assinatura-linha {
            width: 70%;
            margin: 5px auto 5px auto;
            border-bottom: 1px solid #000;
        }
        .timestamp {
            font-size: 14px;
            margin-bottom: 60px;
            text-align: center;
        }
        .secao-titulo {
            font-size: 18px;
            font-weight: bold;
            margin-top: 30px !important;
            padding-top: 12px !important;
            margin-bottom: 12px !important;
            text-transform: uppercase;
            page-break-after: avoid;
        }
        .info-geral-title {
            font-size: 18px;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 30px !important;
            padding-top: 12px !important;
            page-break-after: avoid;
        }
        .destaque { font-weight: bold; }
        p {
            margin: 8px 0;
            text-align: justify;
            font-size: 14px;
            line-height: 1.6;
            orphans: 3;
            widows: 3;
        }
        .artista-info {
            font-size: 14px;
            margin-top: 8px;
            margin-bottom: 8px;
            line-height: 1.6;
            page-break-inside: avoid;
        }
        .artista-destaque { font-weight: bold; }
        .clausula-item {
            margin: 8px 0;
            padding-left: 25px;
            padding-right: 10px;
            position: relative;
            text-align: justify;
            orphans: 3;
            widows: 3;
        }
        .campo-destaque { font-weight: bold; }
        .clausula-adicional {
            margin: 8px 0;
            padding-left: 25px;
            padding-right: 10px;
            text-align: justify;
            page-break-inside: avoid;
        }
        .info-item {
            margin-bottom: 6px;
            page-break-inside: avoid;
        }
        .assinatura-nome {
            text-align: center;
            margin-bottom: 2px;
            margin-top: 2px;
            font-weight: bold;
        }
        .assinatura-endereco {
            font-size: 11px;
            margin-top: 2px;
            text-align: center;
            color: #666;
            line-height: 1.2;
        }
        .letra-obra-titulo {
            font-size: 16px;
            font-weight: bold;
            margin-top: 5px;
            margin-bottom: 5px;
            text-transform: uppercase;
            page-break-after: avoid;
        }
        .pagina-final {
            margin-bottom: 30px;
            clear: both;
            page-break-before: auto;
        }
        .letra-tabela {
            width: 100%;
            margin-bottom: 15px;
            font-size: 14px;
        }
        .letra-paragrafo {
            margin: 0 0 5px 0;
            text-align: left;
        }
        .letra-titulo {
            font-weight: bold;
            margin-top: 10px;
            margin-bottom: 4px;
            page-break-after: avoid;
        }
        .data-assinatura {
            text-align: center;
            margin-top: 8px;
            margin-bottom: 8px;
            page-break-inside: avoid;
        }
        .data-contrato { margin-bottom: 15px; }
        .info-gerais-area {
            line-height: 1.4;
            page-break-inside: avoid;
        }
        .info-gerais-area .info-item { margin-bottom: 3px; }
        .info-gerais-area p { margin: 3px 0; }
        .texto-continuo {
            page-break-inside: avoid;
            break-inside: avoid;
        }
        .compact-section {
            margin-top: 10px;
            margin-bottom: 10px;
        }
        .no-bottom-space {
            margin-bottom: 0 !important;
            padding-bottom: 0 !important;
        }
        .no-top-space {
            margin-top: 0 !important;
            padding-top: 0 !important;
        }
        .letra-obra {
            page-break-before: auto !important;
            page-break-after: auto !important;
            page-break-inside: auto !important;
        }
    
        @page {
            header: html_page-header;
            footer: html_page-footer;
            background-image: url('{{ public_path("images/textura-papel.png") }}');
            background-image-resize: 0;
        }
    </style>
</head>
<body>

    @if(!str_contains(request()->getHost(), 'liberafacil') && !request()->has('legacy'))
    <watermarkimage src="{{ $watermarkImg ?? public_path('images/timbragem.svg') }}" alpha="1" size="D" position="P" />
    @endif
    
    <htmlpageheader name="page-header">
        <div style="text-align: center; margin: 0; padding: 0; width: 100%;">
            <img src="{{ $headerImg ?? public_path('images/cabecalho.svg') }}" style="width: 100%; margin: 0; padding: 0; display: block;">
        </div>
    </htmlpageheader>

    <htmlpagefooter name="page-footer">
        <div style="text-align: center; margin: 0; padding: 0; width: 100%;">
            <img src="{{ public_path('images/rodape.svg') }}" style="width: 100%; margin: 0; padding: 0; display: block;">
        </div>
    </htmlpagefooter>

    <sethtmlpageheader name="page-header" page="all" value="1" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" page="all" value="1" show-this-page="1" />

    <div class="container">
        {!! $contentHtml !!}
    </div>

</body>
</html>
