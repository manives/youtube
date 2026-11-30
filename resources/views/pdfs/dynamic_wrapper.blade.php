<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{ $title ?? 'Documento Digital' }}</title>
    <style>
        html, body { 
            font-family: 'Inter', Arial, sans-serif; 
            line-height: 1.6; 
            color: #1e293b; 
            font-size: 11pt;
            margin: 0 !important;
            padding: 0 !important;
        }
        .container {
            position: relative;
            max-width: 800px;
            margin: 0 auto;
            padding: 0 50px 20px 50px;
        }
        h1, h2, h3, h4, h5, h6 {
            color: #0f172a;
            margin-top: 1.5em;
            margin-bottom: 0.5em;
            line-height: 1.2;
            text-transform: uppercase;
        }
        p {
            margin-bottom: 1em;
            text-align: justify;
        }
        ul, ol {
            margin-bottom: 1em;
            padding-left: 2em;
        }
        li {
            margin-bottom: 0.5em;
        }
        strong {
            color: #000;
        }
        .legal-content {
            width: 100%;
        }
        /* Estilos específicos para o bloco de assinatura do parser */
        .signature-block {
            margin-top: 50px;
            page-break-inside: avoid;
        }
        
        /* Garantir que o HTML do editor não quebre o layout */
        img {
            max-width: 100%;
            height: auto;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 1em;
        }
        th, td {
            padding: 8px;
            border: 1px solid #e2e8f0;
            text-align: left;
        }

        /* Classes auxiliares que podem vir do editor */
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .uppercase { text-transform: uppercase; }
    </style>
</head>
<body>
    <htmlpageheader name="page-header">
        <div style="text-align: center; margin: 0; padding: 0; width: 100%;">
            <img src="{{ public_path('images/cabecalho.svg') }}" style="width: 100%; margin: 0; padding: 0;">
        </div>
    </htmlpageheader>

    <htmlpagefooter name="page-footer">
        <div style="text-align: center; margin: 0; padding: 0; width: 100%;">
            <img src="{{ public_path('images/rodape.svg') }}" style="width: 100%; margin: 0; padding: 0;">
        </div>
    </htmlpagefooter>

    <sethtmlpageheader name="page-header" value="on" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" value="on" />

    <watermarkimage src="{{ public_path('images/timbragem.svg') }}" alpha="1" size="D" position="P" />

    <div class="container">
        <div class="legal-content">
            {!! $content !!}
        </div>
    </div>
</body>
</html>
