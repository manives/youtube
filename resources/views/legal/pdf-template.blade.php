@php
    $slugMap = [
        'Política de Notificação de Violação Autoral' => 'politica_notificacao_violacao_autoral',
        'Política de Direitos Autorais' => 'politica_direitos_autorais',
        'Política de Assinatura Eletrônica' => 'politica_assinatura_eletronica',
        'Política Financeira e de Pagamentos' => 'politica_financeira_pagamentos',
        'Política de Split' => 'politica_split',
        'Licenciamento Estratégico' => 'licenciamento_estrategico',
    ];
    $slug = $slugMap[$title] ?? \Illuminate\Support\Str::slug($title, '_');

    // Hash slug mapped to uppercase formats used by the frontend
    $hashSlugMap = [
        'politica_notificacao_violacao_autoral' => 'POLITICA_DE_NOTIFICACAO_DE_VIOLACAO_AUTORAL',
        'politica_direitos_autorais' => 'POLITICA_DE_DIREITOS_AUTORAIS',
        'politica_assinatura_eletronica' => 'POLITICA_DE_ASSINATURA_ELETRONICA',
        'politica_financeira_pagamentos' => 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS',
        'politica_split' => 'POLITICA_DE_SPLIT_E_REPASSES',
        'licenciamento_estrategico' => 'POLITICA_DE_LICENCIAMENTO_ESTRATEGICO',
        'termos_gerais_de_uso' => 'TERMOS_GERAIS_DE_USO',
        'politica_de_privacidade_geral' => 'POLITICA_DE_PRIVACIDADE_GERAL',
        'politica_de_cookies' => 'POLITICA_DE_COOKIES',
    ];
    $hashSlug = $hashSlugMap[$slug] ?? strtoupper($slug);

    $metadata = auth()->user()?->consents_metadata[$slug] ?? null;
    $consentAt = $consentAt ?? ($metadata['at'] ?? date('d/m/Y H:i'));
    $consentIp = $consentIp ?? ($metadata['ip'] ?? request()->ip());
    $consentHash = $consentHash ?? hash('sha256', (auth()->id() ?? 0) . $hashSlug . $consentAt . $consentIp);
    $versionLabel = $versionLabel ?? '1.0';
    $signatory = $signatoryUser ?? auth()->user();
    
    // Generate a Transaction ID based on timestamp
    // Format: TXN-YYYY-MM-DD-HHMMSS-RAND
    $cleanDate = str_replace(' às ', ' ', $consentAt);
    try {
        $txnDate = \Carbon\Carbon::createFromFormat('d/m/Y H:i', substr($cleanDate, 0, 16))->format('Y-m-d-His');
    } catch (\Exception $e) {
        $txnDate = date('Y-m-d-His');
    }
    $txnId = "TXN-{$txnDate}-" . strtoupper(substr($consentHash, 0, 4));
@endphp
<!DOCTYPE html>
<html lang="pt-br">
<head>
    <meta charset="UTF-8">
    <title>{{ $title }}</title>
    <style>
        
        @page {
            margin-top: 38mm;
            margin-bottom: 25mm;
            header: html_page-header;
            footer: html_page-footer;
            background-image: url('data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/textura-papel.png'))) }}');
            background-image-resize: 0;
        }

        body {
            font-family: Arial, Helvetica, sans-serif;
            color: #1e293b;
            margin: 0;
            padding: 0;
            background-color: transparent;
        }

        /* Typography */
        .prose-legal h1 { 
            font-size: 28px; 
            font-weight: bold; 
            line-height: 1.2; 
            color: #0f172a;
            margin-bottom: 20px;
            margin-top: 30px !important;
            padding-top: 10px !important;
        }
        .prose-legal h1 span { color: #63B834; }
        
        .prose-legal .content h1 { 
            font-size: 16px; 
            font-weight: bold; 
            color: #1e293b; 
            margin-top: 30px !important;
            padding-top: 12px !important;
            margin-bottom: 12px;
            text-transform: uppercase;
            page-break-after: avoid;
        }

        .prose-legal .content h2 { 
            font-size: 14px; 
            font-weight: bold; 
            color: #63B834; 
            margin-top: 28px !important;
            padding-top: 10px !important;
            margin-bottom: 10px;
            text-transform: uppercase;
            page-break-after: avoid;
        }

        .prose-legal .content h3 {
            font-size: 12px; 
            font-weight: bold; 
            color: #334155; 
            margin-top: 24px !important;
            padding-top: 8px !important;
            margin-bottom: 8px;
            page-break-after: avoid;
        }

        .prose-legal p { 
            font-size: 11px; 
            line-height: 125%; 
            color: #334155; 
            margin-bottom: 6px;
            text-align: justify;
        }

        .prose-legal li { 
            font-size: 11px; 
            line-height: 115%; 
            color: #334155; 
            margin-bottom: 3px;
            text-align: justify;
        }

        .prose-legal li p {
            margin: 0;
            padding: 0;
            line-height: 115%;
            display: inline;
        }

        /* Lists */
        .prose-legal ul { 
            list-style-type: disc; 
            margin-left: 20px; 
            margin-bottom: 8px; 
            padding-left: 0;
        }
        .prose-legal ol { 
            list-style-type: decimal; 
            margin-left: 20px; 
            margin-bottom: 8px; 
            padding-left: 0;
        }
        .main-content {
            padding-left: 20mm;
            padding-right: 20mm;
        }
        .sig-block, .sig-block td, .sig-block p, .sig-block span {
            line-height: 150% !important;
        }
        .sig-block p {
            margin-bottom: 2px !important;
        }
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

    <sethtmlpageheader name="page-header" page="all" value="1" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" page="all" value="1" show-this-page="1" />

    <watermarkimage src="{{ public_path('images/timbragem.svg') }}" alpha="1" size="D" position="P" />

    <!-- Main flowable content -->
    <div class="main-content">
        <!-- Top digital badge row -->
        <div style="display: block; width: 100%; margin-bottom: 25px; border: none; background: transparent;">
            <div style="background-color: #f0fdf4; border: 1.5px dashed #22c55e; border-radius: 10px; padding: 5px 10px; float: right; text-align: left; width: 110px; box-sizing: border-box; margin-right: 0;">
                <table style="border-collapse: collapse; border: none !important; background: transparent;">
                    <tr>
                        <td style="padding-right: 8px; vertical-align: middle; border: none !important;">
                            <svg width="13" height="16" viewBox="0 0 12 15" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block; vertical-align: middle;">
                                <rect x="1" y="6" width="10" height="8" rx="1.5" fill="#16a34a" />
                                <path d="M3.2 6V3.2C3.2 1.7 4.5 0.5 6 0.5C7.5 0.5 8.8 1.7 8.8 3.2V6" stroke="#16a34a" stroke-width="1.6" stroke-linecap="round" />
                                <circle cx="6" cy="10" r="1" fill="#ffffff" />
                            </svg>
                        </td>
                        <td style="vertical-align: middle; text-align: left; border: none !important; padding: 0; white-space: nowrap;">
                            <p style="font-size: 8px; font-weight: bold; color: #14532d; margin: 0; text-transform: uppercase; line-height: 1.1; white-space: nowrap;">Documento Digital</p>
                            <p style="font-size: 6.7px; font-weight: bold; color: #16a34a; margin: 2px 0 0 0; text-transform: uppercase; line-height: 1.1; white-space: nowrap;">Integridade Garantida</p>
                        </td>
                    </tr>
                </table>
            </div>
            <div style="clear: both;"></div>
        </div>

        <!-- Document headers and title -->
        <div class="prose-legal">
            @php
                if (preg_match('/^(Política de|Termos Gerais de|Política da|Política do|Termos Gerais|Termos|Licenciamento)\s+(.*)$/iu', $title, $matches)) {
                    $firstPart = $matches[1];
                    $secondPart = $matches[2];
                } else {
                    $titleParts = explode(' ', $title, 2);
                    $firstPart = $titleParts[0];
                    $secondPart = $titleParts[1] ?? '';
                }
            @endphp
            <h1>{{ $firstPart }}<br><span>{{ $secondPart }}</span></h1>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; background-color: #fafbfc; border: 1px solid #f1f5f9; border-radius: 12px; padding: 12px;">
                <tr>
                    <td style="width: 25%; font-size: 7.5px; font-weight: bold; color: #64748b; text-transform: uppercase; padding: 4px 8px;">ID do Documento</td>
                    <td style="width: 20%; font-size: 7.5px; font-weight: bold; color: #64748b; text-transform: uppercase; padding: 4px 8px;">Versão</td>
                    <td style="width: 30%; font-size: 7.5px; font-weight: bold; color: #64748b; text-transform: uppercase; padding: 4px 8px;">Data de Emissão</td>
                    <td style="width: 25%; font-size: 7.5px; font-weight: bold; color: #64748b; text-transform: uppercase; padding: 4px 8px;">Classificação</td>
                </tr>
                <tr>
                    <td style="font-size: 9px; font-weight: bold; color: #0f172a; padding: 4px 8px;">CMP-JUR-{{ $emissionYear ?? date('Y') }}-{{ str_pad((string)($id ?? ''), 5, '0', STR_PAD_LEFT) }}</td>
                    <td style="font-size: 9px; font-weight: bold; color: #0f172a; padding: 4px 8px;">{{ $versionLabel }}</td>
                    <td style="font-size: 9px; font-weight: bold; color: #0f172a; padding: 4px 8px;">{{ $emissionDate ?? date('d/m/Y H:i') }} (UTC-3)</td>
                    <td style="font-size: 9px; font-weight: bold; color: #0f172a; padding: 4px 8px;">PÚBLICO / JURÍDICO</td>
                </tr>
            </table>

            <div style="border-top: 2px solid #63B834; width: 40px; margin-bottom: 25px;"></div>

            <div class="content">
                {!! $content !!}
            </div>
        </div>
    </div>
</body>
</html>
