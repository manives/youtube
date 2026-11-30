<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title ?? 'Pré-visualização do Contrato' }}</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif !important;
        }

        html, body {
            font-family: Arial, Helvetica, sans-serif !important;
        }

        body {
            background-color: #f1f5f9;
            padding: 24px 12px;
            display: flex;
            justify-content: center;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }

        .contract-paper {
            position: relative;
            width: 100%;
            max-width: 820px;
            min-height: 1100px;
            background-color: #ffffff !important;
            background-image: none !important;
            box-shadow: 0 4px 25px -4px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(0, 0, 0, 0.05);
            border-radius: 6px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
        }

        /* Marca d'água central da Editora */
        .watermark-overlay {
            position: absolute;
            top: 50%;
            left: 50%;
            width: 70%;
            max-height: 70%;
            pointer-events: none;
            z-index: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.25s ease, opacity 0.25s ease;
        }

        .watermark-overlay.is-diagonal {
            transform: translate(-50%, -50%) rotate(-35deg);
        }

        .watermark-overlay.is-horizontal {
            transform: translate(-50%, -50%) rotate(0deg);
        }

        .watermark-overlay img {
            max-width: 100%;
            max-height: 520px;
            object-fit: contain;
        }

        /* Cabeçalho da Editora (Sem background ou waves) */
        .contract-header {
            width: 100%;
            position: relative;
            z-index: 2;
            text-align: center;
            padding: 36px 48px 12px 48px;
            background: #ffffff;
        }

        .contract-header img {
            max-width: 260px;
            max-height: 85px;
            object-fit: contain;
            display: block;
            margin: 0 auto;
        }

        /* Conteúdo do Contrato */
        .contract-body {
            position: relative;
            z-index: 2;
            padding: 24px 50px 40px 50px;
            color: #000000;
            font-size: 14px;
            line-height: 1.6;
            flex: 1;
            background: transparent;
        }

        .contract-body .legal-contract-container {
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: transparent !important;
        }

        .contract-body h1 {
            text-align: center;
            font-size: 24px;
            font-weight: bold;
            text-transform: uppercase;
            color: #000000;
            margin-top: 10px;
            margin-bottom: 15px;
            border-bottom: none !important;
            padding-bottom: 0 !important;
        }

        .contract-body h2, .contract-body h3, .contract-body .secao-titulo {
            font-size: 18px !important;
            font-weight: bold !important;
            text-transform: uppercase !important;
            color: #000000 !important;
            margin-top: 30px !important;
            margin-bottom: 10px !important;
            border-bottom: none !important;
            padding-bottom: 0 !important;
        }

        .contract-body p {
            margin: 8px 0 !important;
            text-align: justify !important;
            font-size: 14px !important;
            line-height: 1.6 !important;
            color: #000000 !important;
        }

        .contract-body strong, .contract-body b, .contract-body .destaque, .contract-body .campo-destaque, .contract-body .artista-destaque {
            color: #000000 !important;
            font-weight: bold !important;
        }

        .contract-body section {
            margin-bottom: 20px !important;
        }

        .contract-body table {
            width: 100%;
            border-collapse: collapse;
            margin: 14px 0;
            font-size: 13px;
        }

        .contract-body table th,
        .contract-body table td {
            border: 1px solid #cbd5e1;
            padding: 8px 12px;
        }

        .contract-body table th {
            background-color: #f8fafc;
            font-weight: 700;
        }

        /* Placeholder quando não há conteúdo */
        .empty-contract-placeholder {
            text-align: center;
            padding: 90px 24px;
            color: #64748b;
        }

        .empty-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 64px;
            height: 64px;
            border-radius: 16px;
            background-color: #f1f5f9;
            margin-bottom: 16px;
        }

        .empty-contract-placeholder h4 {
            font-size: 16px;
            font-weight: 700;
            margin-bottom: 8px;
            color: #334155;
        }

        .empty-contract-placeholder p {
            font-size: 13px;
            color: #94a3b8;
            max-width: 440px;
            margin: 0 auto;
            text-align: center !important;
            line-height: 1.5;
        }

        /* Rodapé Limpo (Sem background de ondas ou SVG) */
        .contract-footer-clean {
            position: relative;
            z-index: 2;
            width: 100%;
            margin-top: auto;
            padding: 20px 55px 24px 55px;
            text-align: center;
            background: #ffffff;
        }

        .preview-badge-bar {
            position: sticky;
            top: 0;
            z-index: 50;
            background: linear-gradient(90deg, #4f46e5, #6366f1);
            color: white;
            padding: 9px 18px;
            font-size: 12px;
            font-weight: 600;
            display: flex;
            align-items: center;
            justify-content: space-between;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .preview-badge-bar span {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        @media print {
            body {
                padding: 0;
                background: none;
            }
            .preview-badge-bar {
                display: none !important;
            }
            .contract-paper {
                box-shadow: none;
                border-radius: 0;
                max-width: 100%;
                width: 100%;
            }
        }
    </style>
</head>
<body>
    <div class="contract-paper">
        <div class="preview-badge-bar">
            <span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                </svg>
                Pré-visualização do Contrato da Editora
            </span>
            <span>Fundo Branco • Modelo Exclusivo</span>
        </div>

        {{-- Marca d'água central (Apenas se a Editora tiver configurado) --}}
        @if(!empty($watermarkUrl))
        @php
            $opacityVal = min(max((int)($watermarkOpacity ?? 8), 1), 100) / 100;
            $orientationVal = ($watermarkOrientation ?? 'diagonal') === 'diagonal' ? 'diagonal' : 'horizontal';
        @endphp
        <div class="watermark-overlay is-{{ $orientationVal }}" style="opacity: {{ $opacityVal }};">
            <img src="{{ $watermarkUrl }}" alt="Marca d'água da Editora">
        </div>
        @endif

        {{-- Cabeçalho / Logo da Editora (Sem background ou ondas) --}}
        @if(!empty($logoUrl))
        <div class="contract-header">
            <img src="{{ $logoUrl }}" alt="Logo da Editora">
        </div>
        @endif

        {{-- Corpo do Contrato --}}
        <div class="contract-body">
            @php
                $cleanContent = trim(strip_tags($contentHtml ?? '', '<img>'));
            @endphp
            @if(empty($cleanContent) && !str_contains($contentHtml ?? '', '<img'))
                <div class="empty-contract-placeholder">
                    <div class="empty-icon">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="1.8">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                            <polyline points="14 2 14 8 20 8"></polyline>
                            <line x1="16" y1="13" x2="8" y2="13"></line>
                            <line x1="16" y1="17" x2="8" y2="17"></line>
                            <polyline points="10 9 9 9 8 9"></polyline>
                        </svg>
                    </div>
                    <h4>Nenhum Conteúdo Contratual Inserido</h4>
                    <p>Digite as cláusulas do contrato no editor ou selecione um modelo para pré-visualizar o contrato formatado aqui.</p>
                </div>
            @else
                {!! $contentHtml !!}
            @endif
        </div>

        {{-- Rodapé Limpo (Sem imagens ou ondas) --}}
        <div class="contract-footer-clean"></div>
    </div>
</body>
</html>
