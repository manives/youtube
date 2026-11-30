<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>{{ $title ?? 'Contrato da Editora' }}</title>
    <style>
        * {
            box-sizing: border-box;
            font-family: Arial, Helvetica, sans-serif !important;
        }
        @page {
            margin-top: {{ !empty($headerImg) ? '38mm' : '22mm' }};
            margin-bottom: 18mm;
            margin-left: 0mm;
            margin-right: 0mm;
            background: #ffffff;
            @if(!empty($headerImg))
            header: html_editora-header;
            @endif
        }
        html, body {
            font-family: Arial, Helvetica, sans-serif !important;
            background-color: #ffffff !important;
            background-image: none !important;
            color: #000000 !important;
            font-size: 14px !important;
            line-height: 1.6 !important;
            margin: 0;
            padding: 0;
        }
        div, p, span, h1, h2, h3, h4, h5, h6, table, tr, td, th, strong, b, section, em, i {
            font-family: Arial, Helvetica, sans-serif !important;
        }
        .content-container {
            max-width: 800px !important;
            margin: 0 auto !important;
            padding: 0 50px 20px 50px !important;
            background: transparent !important;
        }
        .content-container .legal-contract-container,
        .legal-contract-container .legal-contract-container {
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: transparent !important;
        }
        .header-logo-container {
            text-align: center;
            padding-top: 5mm;
            padding-bottom: 4mm;
            width: 100%;
        }
        .header-logo-container img {
            max-height: 22mm;
            max-width: 80mm;
            object-fit: contain;
        }
        h1 {
            font-size: 24px !important;
            font-weight: bold !important;
            text-align: center !important;
            text-transform: uppercase !important;
            margin-top: 10px !important;
            margin-bottom: 15px !important;
            color: #000000 !important;
            border: none !important;
            border-bottom: none !important;
            padding-bottom: 0 !important;
            letter-spacing: normal !important;
        }
        h2, h3, .secao-titulo {
            font-size: 18px !important;
            font-weight: bold !important;
            text-transform: uppercase !important;
            margin-top: 30px !important;
            margin-bottom: 10px !important;
            color: #000000 !important;
            page-break-after: avoid;
            border: none !important;
            border-bottom: none !important;
            padding-bottom: 0 !important;
        }
        p {
            margin: 8px 0 !important;
            text-align: justify !important;
            font-size: 14px !important;
            line-height: 1.6 !important;
            color: #000000 !important;
            orphans: 3;
            widows: 3;
        }
        strong, b, .destaque, .campo-destaque, .artista-destaque {
            font-weight: bold !important;
            color: #000000 !important;
        }
        section {
            margin-bottom: 20px !important;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 14px 0;
            font-size: 13px;
        }
        table th, table td {
            border: 1px solid #cbd5e1;
            padding: 6px 10px;
        }
        table th {
            background-color: #f8fafc;
            font-weight: bold;
        }
        .signature-section {
            page-break-inside: avoid;
            margin-top: 30px;
        }
        .empty-contract-placeholder {
            text-align: center;
            padding: 70px 24px;
            color: #64748b;
            border: 1px dashed #cbd5e1;
            border-radius: 12px;
            margin-top: 24px;
        }
        .empty-contract-placeholder h4 {
            font-size: 13pt;
            font-weight: bold;
            margin-bottom: 8px;
            color: #334155;
        }
        .empty-contract-placeholder p {
            font-size: 10pt;
            color: #94a3b8;
            text-align: center !important;
            margin: 0;
        }
    </style>
</head>
<body>
    @if(!empty($headerImg))
    <htmlpageheader name="editora-header">
        <div class="header-logo-container">
            <img src="{{ $headerImg }}" alt="Logo da Editora">
        </div>
    </htmlpageheader>
    <sethtmlpageheader name="editora-header" page="all" value="1" show-this-page="1" />
    @endif

    <div class="content-container">
        @php
            $cleanContent = trim(strip_tags($contentHtml ?? '', '<img>'));
        @endphp
        @if(empty($cleanContent) && !str_contains($contentHtml ?? '', '<img'))
            <div class="empty-contract-placeholder">
                <h4>Nenhum Conteúdo Contratual Inserido</h4>
                <p>Digite as cláusulas do contrato no editor ou selecione um modelo para pré-visualizar o contrato em PDF.</p>
            </div>
        @else
            {!! $contentHtml !!}
        @endif
        <div style="display:none;">&nbsp;</div>
    </div>
</body>
</html>
