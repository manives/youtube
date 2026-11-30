<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Relatório Financeiro - {{ $title ?? 'Documento' }}</title>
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
            background-color: #ffffff;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }

        h1, h2, h3, h4, h5, h6 {
            border-bottom: none !important;
            text-decoration: none !important;
            font-family: Arial, Helvetica, sans-serif !important;
        }
        .container {
            padding-left: 20mm;
            padding-right: 20mm;
            padding-bottom: 20px;
        }
        h1 {
            text-align: center;
            font-size: 25px;
            margin-bottom: 15px;
            font-weight: bold;
            text-transform: uppercase;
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
        .header-td {
            padding-bottom: 40px;
        }
        .header-td svg {
            width: 100%;
            height: auto;
            display: block;
        }
        .content-td {
            padding: 0 80px;
            vertical-align: top;
            position: relative;
        }

        /* WATERMARK LAYER */
        .watermark-layer {
            position: fixed;
            top: 0;
            left: -2px;
            right: -2px;
            bottom: -3px;
            z-index: 1000;
            pointer-events: none;
            background-image:
                url('data:image/svg+xml;base64,{{ base64_encode(file_get_contents(public_path('images/timbragem.svg'))) }}'),
                url('data:image/svg+xml;base64,{{ base64_encode(file_get_contents(public_path('images/rodape.svg'))) }}');
            background-repeat: no-repeat, no-repeat;
            background-position: center center, bottom center;
            background-size: auto, calc(100% + 4px) auto;
        }

        /* Tabela de Dados Financeiros */
        .data-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 20px; 
            background: rgba(255, 255, 255, 0.7);
            border: 1px solid #e2e8f0;
        }
        .data-table th, .data-table td { 
            padding: 10px; 
            text-align: left; 
            border: 1px solid #e2e8f0; 
        }
        .data-table th { 
            background-color: rgba(248, 250, 252, 0.9); 
            font-weight: bold; 
            color: #1e293b; 
            font-size: 11px; 
            text-transform: uppercase; 
        }
        .data-table td { 
            color: #334155; 
            font-size: 12px; 
        }
        
        .status-ok { color: #059669; font-weight: bold; }
        .status-divergente { color: #e11d48; font-weight: bold; }
        
        .document-info {
            text-align: center;
            margin-bottom: 25px;
            color: #64748b;
            font-size: 12px;
            font-weight: bold;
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

    <sethtmlpageheader name="page-header" value="on" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" value="on" />

    <watermarkimage src="{{ public_path('images/timbragem.svg') }}" alpha="1" size="D" position="P" />

    <div class="container" style="padding-top: 10px;">
                        <h1>{{ $title }}</h1>
                        
                        <div class="document-info">
                            TIPO DE RELATÓRIO: {{ $isAudit ? 'AUDITORIA' : 'SIMULAÇÃO' }}<br>
                            GERADO EM: {{ date('d/m/Y H:i:s') }}
                        </div>

                        @foreach($tables as $table)
                            @if(!empty($table['title']))
                                <h2 style="font-size: 14px; margin-top: 30px; margin-bottom: 10px; color: #1e293b; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; {{ $loop->index > 0 ? 'page-break-before: always;' : '' }}">{{ $table['title'] }}</h2>
                            @endif

                            @if(($table['type'] ?? '') === 'audit_summary')
                                <div style="background: rgba(255, 255, 255, 0.7); border: 1px solid #e2e8f0; padding: 20px; border-radius: 8px; margin-top: 10px; margin-bottom: 30px;">
                                    <div style="margin-bottom: 15px;">
                                        <strong>Status:</strong> 
                                        @if($table['summary']['status'] === 'VÁLIDO')
                                            <span style="color: #059669;">Todos os repasses estão corretos.</span>
                                        @elseif($table['summary']['status'] === 'SIMULADO_OK')
                                            <span style="color: #059669;">Simulação concluída com sucesso! A distribuição está balanceada sem sobras contábeis.</span>
                                        @elseif($table['summary']['status'] === 'SIMULADO_ERRO')
                                            <span style="color: #e11d48;">Atenção: A simulação encontrou sobras ou divergências nas regras!</span>
                                        @else
                                            <span style="color: #e11d48;">Divergências encontradas no ledger!</span>
                                        @endif
                                    </div>
                                    <table style="width: 100%; font-size: 12px; margin-bottom: 15px;">
                                        <tr>
                                            <td style="width: 50%;"><strong>Data da Auditoria:</strong> {{ $table['summary']['date'] }}</td>
                                            <td style="width: 50%;"><strong>Auditor / Método:</strong> {{ $table['summary']['auditor'] }} ({{ $table['summary']['method'] }})</td>
                                        </tr>
                                    </table>
                                    <table class="data-table" style="margin-bottom: 15px;">
                                        <thead>
                                            <tr>
                                                <th style="text-align: center;">Total Esperado</th>
                                                <th style="text-align: center;">Total Executado</th>
                                                <th style="text-align: center;">Diferença</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr>
                                                <td style="text-align: center;">R$ {{ $table['summary']['total_expected'] }}</td>
                                                <td style="text-align: center;">R$ {{ $table['summary']['total_executed'] }}</td>
                                                <td style="text-align: center; color: {{ (float)str_replace(',', '.', str_replace('.', '', $table['summary']['difference'])) == 0 ? '#059669' : '#e11d48' }}; font-weight: bold;">R$ {{ $table['summary']['difference'] }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    <table class="data-table" style="margin-bottom: 15px;">
                                        <thead>
                                            <tr>
                                                <th style="text-align: center;">Lançamentos</th>
                                                <th style="text-align: center;">Débitos</th>
                                                <th style="text-align: center;">Créditos</th>
                                                <th style="text-align: center;">Balanceado</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr>
                                                <td style="text-align: center;">{{ $table['summary']['total_entries'] }}</td>
                                                <td style="text-align: center;">R$ {{ $table['summary']['debits'] }}</td>
                                                <td style="text-align: center;">R$ {{ $table['summary']['credits'] }}</td>
                                                <td style="text-align: center; color: {{ $table['summary']['balanced'] === 'Sim' ? '#059669' : '#e11d48' }}; font-weight: bold;">{{ $table['summary']['balanced'] }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    <div>
                                        <strong>Observações:</strong><br>
                                        <span style="font-size: 12px; color: #64748b; font-style: italic;">{{ $table['summary']['observations'] }}</span>
                                    </div>
                                </div>
                            @else
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            @php
                                                // Handle both nested arrays or simple arrays for headers
                                                $tableHeaders = is_array($table['headers'][0] ?? null) ? $table['headers'][0] : $table['headers'];
                                            @endphp
                                            @foreach($tableHeaders ?? [] as $idx => $th)
                                                @php
                                                    if ($table['type'] === 'audit') {
                                                        $alignRight = in_array($idx, [1,2,3]);
                                                    } else if ($table['type'] === 'simulation_detail') {
                                                        $alignRight = in_array($idx, [3,4]);
                                                    } else {
                                                        $alignRight = in_array($idx, [3]);
                                                    }
                                                @endphp
                                                <th style="{{ $alignRight ? 'text-align: right;' : 'text-align: left;' }}">{{ $th }}</th>
                                            @endforeach
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @foreach($table['rows'] as $row)
                                            <tr>
                                                @foreach($row as $idx => $cell)
                                                    @php
                                                        $isAuditType = ($table['type'] === 'audit');
                                                        $isNumber = is_numeric($cell);
                                                        
                                                        if ($table['type'] === 'audit') {
                                                            $alignRight = in_array($idx, [1,2,3]);
                                                            $isPercentage = false;
                                                        } else if ($table['type'] === 'simulation_detail') {
                                                            $alignRight = in_array($idx, [3,4]);
                                                            $isPercentage = ($idx === 3);
                                                        } else {
                                                            $alignRight = in_array($idx, [3]);
                                                            $isPercentage = ($idx === 2);
                                                        }
                                                        
                                                        $isStatus = $isAuditType && $idx === 4;
                                                    @endphp
                                                    
                                                    @if($isStatus)
                                                        <td class="{{ $cell === 'OK' ? 'status-ok' : 'status-divergente' }}" style="text-align: center;">{{ $cell }}</td>
                                                    @elseif($isPercentage)
                                                        <td style="text-align: right;">{{ $cell }}</td>
                                                    @elseif($alignRight)
                                                        <td style="text-align: right;">R$ {{ $isNumber ? number_format((float)$cell, 2, ',', '.') : $cell }}</td>
                                                    @else
                                                        <td style="text-align: left;">{{ $cell }}</td>
                                                    @endif
                                                @endforeach
                                            </tr>
                                        @endforeach
                                    </tbody>
                                </table>
                            @endif
                        @endforeach
                        
                        <div style="margin-top: 50px; text-align: center; font-size: 11px; color: #64748b;">
                            <p>Documento gerado internamente pelo usuário {{ auth()->user()->name ?? 'Sistema' }}.</p>
                            <p>{{ \App\Models\Setting::getValue('platform_nome_fantasia', 'compositor.top') }} - CNPJ: {{ \App\Models\Setting::getValue('platform_cnpj', '41.597.162/0001-70') }}</p>
                        </div>
    </div>
</body>
</html>
