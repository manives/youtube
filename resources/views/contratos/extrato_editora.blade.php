<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Extrato Para Editoramento - {{ $statementCode }} - {{ $publisherName }}</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        html, body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            line-height: 1.5;
            color: #1e293b;
            margin: 0 !important;
            padding: 0 !important;
            background-color: #ffffff;
            @if(file_exists(public_path('images/textura-papel.png')))
            background-image: url('data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/textura-papel.png'))) }}');
            background-repeat: repeat;
            background-position: top left;
            @endif
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }
        @page {
            header: html_page-header;
            footer: html_page-footer;
            margin-top: 45mm;
            margin-bottom: 25mm;
            margin-left: 0mm;
            margin-right: 0mm;
            @if(file_exists(public_path('images/textura-papel.png')))
            background-image: url('data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/textura-papel.png'))) }}');
            @endif
        }

        /* WATERMARK LAYER FOR WEB / BROWSER PRINT */
        .watermark-layer {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 1;
            pointer-events: none;
            @if(file_exists(public_path('images/timbragem.svg')))
            background-image: url('data:image/svg+xml;base64,{{ base64_encode(file_get_contents(public_path('images/timbragem.svg'))) }}');
            background-repeat: no-repeat;
            background-position: center center;
            background-size: 420px auto;
            opacity: 0.85;
            @endif
        }

        .document-container {
            position: relative;
            z-index: 2;
            max-width: 820px;
            margin: 0 auto;
            padding: 25px 40px 40px 40px;
        }

        /* Typography */
        .doc-header-title {
            text-align: center;
            margin-bottom: 22px;
            border-bottom: 2px solid #059669;
            padding-bottom: 14px;
        }
        .doc-main-title {
            font-size: 19px;
            font-weight: 900;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
        }
        .doc-subtitle {
            font-size: 10.5px;
            font-weight: 800;
            color: #059669;
            text-transform: uppercase;
            letter-spacing: 2px;
        }

        /* Identification Grid */
        .ident-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
            background: rgba(255, 255, 255, 0.7);
            border: 1px solid #cbd5e1;
        }
        .ident-table td {
            padding: 10px 14px;
            vertical-align: top;
            font-size: 11px;
            border: 1px solid #e2e8f0;
        }
        .ident-label {
            font-size: 8.5px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #64748b;
            margin-bottom: 2px;
        }
        .ident-value {
            font-size: 12px;
            font-weight: 800;
            color: #0f172a;
        }
        .ident-sub {
            font-size: 10px;
            color: #475569;
            margin-top: 1px;
        }

        /* Section Headings */
        .section-header {
            font-size: 11.5px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #0f172a;
            margin-top: 20px;
            margin-bottom: 8px;
            padding-bottom: 4px;
            border-bottom: 1.5px solid #059669;
        }

        /* Data Tables */
        .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10.5px;
            margin-bottom: 18px;
            background: #ffffff;
        }
        .data-table th {
            background-color: #0f172a;
            color: #ffffff;
            font-size: 9.5px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 7px 10px;
            border: 1px solid #0f172a;
            text-align: left;
        }
        .data-table td {
            padding: 6px 10px;
            border: 1px solid #e2e8f0;
            color: #334155;
        }
        .data-table tr:nth-child(even) td {
            background-color: #f8fafc;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: 800; }
        .text-emerald { color: #059669; font-weight: 800; }
        .text-purple { color: #7c3aed; font-weight: 800; }

        .empty-box {
            padding: 14px;
            text-align: center;
            color: #64748b;
            font-size: 10.5px;
            font-style: italic;
            background: #f8fafc;
            border: 1px dashed #cbd5e1;
            border-radius: 4px;
            margin-bottom: 16px;
        }

        @media print {
            .watermark-layer {
                display: block !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
            }
            .document-container {
                padding: 0 35px 20px 35px !important;
                max-width: 100% !important;
            }
        }
    </style>
</head>
<body>

    {{-- mPDF Header and Footer definitions --}}
    @if(file_exists(public_path('images/cabecalho.svg')))
    <htmlpageheader name="page-header">
        <div style="text-align: center; margin: 0; padding: 0; width: 100%;">
            <img src="{{ public_path('images/cabecalho.svg') }}" style="width: 100%; margin: 0; padding: 0; display: block;">
        </div>
    </htmlpageheader>
    @endif

    @if(file_exists(public_path('images/rodape.svg')))
    <htmlpagefooter name="page-footer">
        <div style="text-align: center; margin: 0; padding: 0; width: 100%;">
            <img src="{{ public_path('images/rodape.svg') }}" style="width: 100%; margin: 0; padding: 0; display: block;">
        </div>
    </htmlpagefooter>
    @endif

    <sethtmlpageheader name="page-header" value="on" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" value="on" />
    @if(file_exists(public_path('images/timbragem.svg')))
    <watermarkimage src="{{ public_path('images/timbragem.svg') }}" alpha="0.9" size="D" position="P" />
    @endif

    {{-- Watermark layer for browser rendering --}}
    <div class="watermark-layer"></div>

    <div class="document-container">
        
        {{-- Document Main Title --}}
        <div class="doc-header-title">
            <h1 class="doc-main-title">Extrato Para Editoramento</h1>
            <div class="doc-subtitle">Prestação Periódica de Contas & Licenciamento Fonográfico</div>
        </div>

        {{-- Identification Table --}}
        <table class="ident-table">
            <tr>
                <td style="width: 50%;">
                    <div class="ident-label">Compositor / Titular da Obra</div>
                    <div class="ident-value">{{ $composerName }}</div>
                    <div class="ident-sub">E-mail: {{ $composerEmail }}</div>
                    @if(!empty($composer->cpf))
                        <div class="ident-sub">CPF: {{ strlen(preg_replace('/\D/', '', $composer->cpf)) === 11 ? preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', preg_replace('/\D/', '', $composer->cpf)) : $composer->cpf }}</div>
                    @endif
                </td>
                <td style="width: 50%;">
                    <div class="ident-label">Editora Musical / Cessionária</div>
                    <div class="ident-value">{{ $publisherName }}</div>
                    <div class="ident-sub">E-mail: {{ $publisherEmail }}</div>
                    @if(!empty($publisherDocument))
                        <div class="ident-sub">CNPJ / Doc: {{ $publisherDocument }}</div>
                    @endif
                </td>
            </tr>
            <tr>
                <td>
                    <div class="ident-label">Período de Apuração</div>
                    <div class="ident-value">{{ $periodStart }} a {{ $periodEnd }}</div>
                    <div class="ident-sub">Periodicidade Contratual: {{ $frequencyLabel }}</div>
                </td>
                <td>
                    <div class="ident-label">Registro & Autenticidade</div>
                    <div class="ident-value">{{ $statementCode }}</div>
                    <div class="ident-sub">Emissão Digital: {{ date('d/m/Y H:i') }} (Horário de Brasília)</div>
                </td>
            </tr>
        </table>

        {{-- KPI Overview Cards --}}
        <table style="width: 100%; border-collapse: separate; border-spacing: 8px 0; margin-bottom: 22px;">
            <tr>
                <td style="width: 25%; text-align: center; border: 1px solid #cbd5e1; background-color: #ffffff; padding: 12px 6px; vertical-align: middle;">
                    <div style="font-size: 7.5pt; font-weight: bold; color: #64748b; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.5px;">Obras Vinculadas</div>
                    <div style="font-size: 17pt; font-weight: 900; color: #0f172a; line-height: 1.1;">{{ $totalTracks }}</div>
                </td>
                <td style="width: 25%; text-align: center; border: 1px solid #a7f3d0; background-color: #ecfdf5; padding: 12px 6px; vertical-align: middle;">
                    <div style="font-size: 7.5pt; font-weight: bold; color: #047857; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.5px;">Licenças Emitidas</div>
                    <div style="font-size: 17pt; font-weight: 900; color: #059669; line-height: 1.1;">{{ $totalLicenses }}</div>
                </td>
                <td style="width: 25%; text-align: center; border: 1px solid #ddd6fe; background-color: #f5f3ff; padding: 12px 6px; vertical-align: middle;">
                    <div style="font-size: 7.5pt; font-weight: bold; color: #6d28d9; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.5px;">Aditivos Contratuais</div>
                    <div style="font-size: 17pt; font-weight: 900; color: #7c3aed; line-height: 1.1;">{{ $totalAddendums }}</div>
                </td>
                <td style="width: 25%; text-align: center; border: 1px solid #fde68a; background-color: #fffbeb; padding: 12px 6px; vertical-align: middle;">
                    <div style="font-size: 7.5pt; font-weight: bold; color: #b45309; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.5px;">Cota Autoral Apurada</div>
                    <div style="font-size: 13.5pt; font-weight: 900; color: #d97706; line-height: 1.1;">R$ {{ number_format($totalGrossAmount, 2, ',', '.') }}</div>
                </td>
            </tr>
        </table>

        {{-- 1. Tabela: Licenças Comerciais Emitidas no Período --}}
        <div class="section-header">
            1. Licenças Comerciais e Execuções do Período
        </div>
        @if(!empty($licenses) && count($licenses) > 0)
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 12%;">Data</th>
                        <th style="width: 28%;">Obra Musical</th>
                        <th style="width: 22%;">Artista / Intérprete</th>
                        <th style="width: 14%;" class="text-right">Compositor</th>
                        <th style="width: 14%;" class="text-right">Editora</th>
                        <th style="width: 10%;" class="text-center">Status</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($licenses as $lic)
                        <tr>
                            <td>{{ $lic['date'] }}</td>
                            <td class="font-bold">
                                {{ $lic['music_title'] }}
                                @if(!empty($lic['author_share']))
                                    <div style="font-size: 8px; color: #475569; font-weight: 700;">{{ number_format((float) $lic['author_share'], 2, ',', '.') }}% da obra</div>
                                @endif
                            </td>
                            <td>{{ $lic['artist_name'] }}</td>
                            <td class="text-right">
                                R$ {{ number_format($lic['composer_amount'] ?? ($lic['price'] * 0.5), 2, ',', '.') }}
                                <span style="font-size: 8.5px; color: #64748b;">({{ $lic['composer_share'] ?? 50 }}%)</span>
                            </td>
                            <td class="text-right text-emerald">
                                R$ {{ number_format($lic['publisher_amount'] ?? ($lic['price'] * 0.5), 2, ',', '.') }}
                                <span style="font-size: 8.5px; color: #059669;">({{ $lic['publisher_share'] ?? 50 }}%)</span>
                            </td>
                            <td class="text-center">
                                @if(!empty($lic['is_settled']))
                                    <span style="background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 2px 6px; border-radius: 9999px; font-weight: 800; font-size: 8.5px;">QUITADO</span>
                                @elseif(($lic['financial_status'] ?? '') === 'EM_PROCESSAMENTO')
                                    <span style="background: #fffbeb; color: #b45309; border: 1px solid #fde68a; padding: 2px 6px; border-radius: 9999px; font-weight: 800; font-size: 8px;">EM PROC.</span>
                                @else
                                    <span style="background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; padding: 2px 6px; border-radius: 9999px; font-weight: 800; font-size: 8.5px;">PENDENTE</span>
                                @endif
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @else
            <div class="empty-box">
                Nenhuma licença comercial ou cessão onerosa foi registrada no período de apuração.
            </div>
        @endif

        {{-- 2. Tabela: Aditivos Contratuais Formalizados --}}
        <div class="section-header">
            2. Aditivos Contratuais Registrados
        </div>
        @if(!empty($addendums) && count($addendums) > 0)
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 15%;">Data</th>
                        <th style="width: 35%;">Obra Musical</th>
                        <th style="width: 30%;">Tipo de Aditivo</th>
                        <th style="width: 20%;" class="text-center">Instrumento Legal</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($addendums as $add)
                        <tr>
                            <td>{{ $add['date'] }}</td>
                            <td class="font-bold">{{ $add['music_title'] }}</td>
                            <td>{{ $add['addendum_type'] }}</td>
                            <td class="text-center font-bold text-purple">#{{ $add['contract_number'] }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @else
            <div class="empty-box">
                Nenhum aditivo contratual ou prorrogação de vigência foi registrado no período de apuração.
            </div>
        @endif

        {{-- 3. Tabela: Catálogo de Obras Vinculadas --}}
        <div class="section-header">
            3. Catálogo de Obras Vinculadas à Editora (Total: {{ count($tracks) }})
        </div>
        @if(!empty($tracks) && count($tracks) > 0)
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 40%;">Título da Obra</th>
                        <th style="width: 25%;">Gênero / Categoria</th>
                        <th style="width: 15%;" class="text-center">% Editora</th>
                        <th style="width: 20%;" class="text-center">Data do Vínculo</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($tracks as $trk)
                        <tr>
                            <td class="font-bold">{{ $trk['title'] }}</td>
                            <td>{{ $trk['genre'] }}</td>
                            <td class="text-center font-bold text-emerald">{{ number_format($trk['share'], 0) }}%</td>
                            <td class="text-center">{{ $trk['assigned_at'] }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @else
            <div class="empty-box">
                Nenhuma obra musical vinculada à editora no momento.
            </div>
        @endif

    </div> {{-- /document-container --}}

    {{-- Bloco Oficial de Assinatura Digital da Editora (Infraestrutura da Plataforma) --}}
    @if(!empty($assinaturaPlataformaHtml))
        {!! $assinaturaPlataformaHtml !!}
    @else
        {{assinatura_editora}}
    @endif

</body>
</html>
