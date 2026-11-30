<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title }} - Compositor.top Controladoria</title>
    <style>
        * {
            font-family: Arial, Helvetica, sans-serif !important;
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-size: 11px;
            color: #1e293b;
            background-color: #ffffff;
            line-height: 1.5;
            padding: 25px 35px;
        }
        .header {
            border-bottom: 2px solid #4f46e5;
            padding-bottom: 12px;
            margin-bottom: 20px;
        }
        .header-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .brand-title {
            font-size: 18px;
            font-weight: bold;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .brand-subtitle {
            font-size: 10px;
            color: #64748b;
            font-weight: 600;
        }
        .meta-box {
            text-align: right;
            font-size: 9px;
            color: #64748b;
        }
        .report-title-box {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px 16px;
            margin-bottom: 20px;
        }
        .report-title {
            font-size: 14px;
            font-weight: bold;
            color: #1e293b;
            text-transform: uppercase;
        }
        .report-desc {
            font-size: 10px;
            color: #64748b;
            margin-top: 2px;
        }
        .filters-badge {
            margin-top: 6px;
            font-size: 9px;
            color: #4338ca;
            font-weight: bold;
        }
        
        /* Grid de Destaques / KPIs */
        .kpi-grid {
            width: 100%;
            margin-bottom: 20px;
            border-collapse: separate;
            border-spacing: 8px;
        }
        .kpi-card {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 10px;
            text-align: center;
            width: 25%;
        }
        .kpi-label {
            font-size: 8px;
            font-weight: bold;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 4px;
        }
        .kpi-value {
            font-size: 13px;
            font-weight: bold;
            color: #0f172a;
        }

        /* Tabelas */
        .section-title {
            font-size: 11px;
            font-weight: bold;
            color: #334155;
            text-transform: uppercase;
            margin-top: 15px;
            margin-bottom: 8px;
            border-left: 3px solid #4f46e5;
            padding-left: 6px;
        }
        table.data-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
        }
        table.data-table th, table.data-table td {
            border: 1px solid #cbd5e1;
            padding: 7px 10px;
            font-size: 10px;
        }
        table.data-table th {
            background-color: #f8fafc;
            color: #334155;
            font-weight: bold;
            text-transform: uppercase;
            font-size: 8.5px;
        }
        table.data-table tr:nth-child(even) td {
            background-color: #fcfcfc;
        }
        table.data-table tr.total-row td {
            background-color: #f1f5f9;
            font-weight: bold;
            color: #0f172a;
            border-top: 2px solid #94a3b8;
        }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        
        .positive { color: #059669; font-weight: bold; }
        .negative { color: #dc2626; font-weight: bold; }
        
        /* Footer */
        .footer {
            margin-top: 30px;
            border-top: 1px solid #e2e8f0;
            padding-top: 10px;
            font-size: 8px;
            color: #94a3b8;
            display: flex;
            justify-content: space-between;
        }
    </style>
</head>
<body>

    <div class="header">
        <table style="width: 100%; border-collapse: collapse; border: none; margin-bottom: 0;">
            <tr>
                <td style="width: 50%; vertical-align: middle; border: none; padding: 0;">
                    @php
                        $logoPath = public_path('images/logo-1000.png');
                        $logoBase64 = file_exists($logoPath) ? base64_encode(file_get_contents($logoPath)) : null;
                    @endphp
                    @if($logoBase64)
                        <img src="data:image/png;base64,{{ $logoBase64 }}" alt="Compositor.top" style="height: 25px; width: auto; display: block; margin-bottom: 4px;" />
                    @else
                        <div class="brand-title">COMPOSITOR.TOP</div>
                    @endif
                    <div class="brand-subtitle">Controladoria & Inteligência Financeira Corporativa</div>
                </td>
                <td style="width: 50%; vertical-align: middle; text-align: right; border: none; padding: 0;" class="meta-box">
                    <div><strong>Emissão:</strong> {{ $generated_at }}</div>
                    <div><strong>Ambiente:</strong> Produção / Auditado</div>
                    <div><strong>Responsável:</strong> Diretoria Financeira</div>
                </td>
            </tr>
        </table>
    </div>

    <div class="report-title-box">
        <div class="report-title">{{ $title }}</div>
        <div class="report-desc">{{ $description }}</div>
        <div class="filters-badge">
            Parâmetros de Extração: [Período: {{ $filters['period_label'] }}] | [Produto: {{ $filters['product_label'] }}] | [Gateway: {{ $filters['gateway_label'] }}]
        </div>
    </div>

    <!-- Mini Cards de Resumo Executivo -->
    @if(!empty($kpis))
    <table class="kpi-grid">
        <tr>
            @foreach($kpis as $kpi)
            <td class="kpi-card">
                <div class="kpi-label">{{ $kpi['label'] }}</div>
                <div class="kpi-value">{{ $kpi['value'] }}</div>
            </td>
            @endforeach
        </tr>
    </table>
    @endif

    <!-- Seções e Tabelas de Dados -->
    @foreach($sections as $sec)
    <div class="section-title">{{ $sec['title'] }}</div>
    <table class="data-table">
        <thead>
            <tr>
                @foreach($sec['headers'] as $h)
                <th class="{{ $h['align'] ?? 'text-left' }}">{{ $h['label'] }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody>
            @forelse($sec['rows'] as $row)
            <tr class="{{ !empty($row['is_total']) ? 'total-row' : '' }}">
                @foreach($row['cols'] as $idx => $c)
                <td class="{{ $sec['headers'][$idx]['align'] ?? 'text-left' }} {{ $c['class'] ?? '' }}">
                    {{ $c['value'] }}
                </td>
                @endforeach
            </tr>
            @empty
            <tr>
                <td colspan="{{ count($sec['headers']) }}" class="text-center" style="color: #94a3b8; padding: 15px;">
                    Nenhum registro encontrado para os filtros selecionados no período.
                </td>
            </tr>
            @endforelse
        </tbody>
    </table>
    @endforeach

    <div class="footer">
        <div>Documento gerado automaticamente pelo Sistema de Inteligência Contábil & Controladoria Compositor.top.</div>
        <div class="text-right">Página 1 de 1 &bull; Autenticidade e integridade garantidas pelo Ledger.</div>
    </div>

</body>
</html>
