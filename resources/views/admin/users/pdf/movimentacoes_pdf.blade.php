<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title }} - {{ $usuario->nome_completo ?? $usuario->name }}</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif;
        }
        html, body {
            font-family: Arial, Helvetica, sans-serif;
            line-height: 1.5;
            color: #1e293b;
            margin: 0 !important;
            padding: 0 !important;
            background-color: transparent;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }
        @page {
            header: html_page-header;
            footer: html_page-footer;
            margin-top: 38mm;
            margin-bottom: 28mm;
            margin-left: 0mm;
            margin-right: 0mm;
            @if(file_exists(public_path('images/textura-papel.png')))
            background-image: url('data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/textura-papel.png'))) }}');
            background-image-resize: 0;
            @endif
        }

        .document-container {
            max-width: 800px;
            margin: 0 auto;
            padding: 0 16mm;
        }

        /* Typography */
        .doc-header-title {
            text-align: center;
            margin-top: 0;
            margin-bottom: 18px;
            border-bottom: 2px solid #12AE5C;
            padding-bottom: 10px;
        }
        .doc-main-title {
            font-size: 18px;
            font-weight: 900;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
        }
        .doc-subtitle {
            font-size: 9.5px;
            font-weight: 800;
            color: #12AE5C;
            text-transform: uppercase;
            letter-spacing: 2px;
        }

        /* Identification Grid */
        .ident-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 16px;
            background: rgba(255, 255, 255, 0.75);
            border: 1px solid #cbd5e1;
        }
        .ident-table td {
            padding: 8px 12px;
            vertical-align: top;
            font-size: 10px;
            border: 1px solid #e2e8f0;
        }
        .ident-label {
            font-size: 8px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #64748b;
            margin-bottom: 2px;
        }
        .ident-value {
            font-size: 11px;
            font-weight: 800;
            color: #0f172a;
        }
        .ident-sub {
            font-size: 9px;
            color: #475569;
            margin-top: 1px;
        }

        /* KPI Overview Cards */
        .kpi-table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 6px 0;
            margin-bottom: 16px;
        }
        .kpi-card {
            text-align: center;
            border: 1px solid #cbd5e1;
            background-color: rgba(255, 255, 255, 0.85);
            padding: 8px 5px;
            vertical-align: middle;
        }
        .kpi-label {
            font-size: 7.5pt;
            font-weight: bold;
            text-transform: uppercase;
            margin-bottom: 2px;
            letter-spacing: 0.5px;
        }
        .kpi-value {
            font-size: 12pt;
            font-weight: 900;
            line-height: 1.1;
        }

        /* Section Headings */
        .section-header {
            font-size: 10.5px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #0f172a;
            margin-top: 14px;
            margin-bottom: 8px;
            padding-bottom: 4px;
            border-bottom: 1.5px solid #12AE5C;
        }

        /* Data Tables */
        .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9.5px;
            margin-bottom: 14px;
            background: rgba(255, 255, 255, 0.9);
        }
        .data-table th {
            background-color: #0f172a;
            color: #ffffff;
            font-size: 8.5px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 6px 8px;
            border: 1px solid #0f172a;
            text-align: left;
        }
        .data-table td {
            padding: 6px 8px;
            border: 1px solid #e2e8f0;
            color: #334155;
        }
        .data-table tr:nth-child(even) td {
            background-color: rgba(248, 250, 252, 0.8);
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: 800; }
        .text-emerald { color: #059669; font-weight: 800; }
        .text-rose { color: #e11d48; font-weight: 800; }

        .badge-status {
            background-color: #d1fae5;
            color: #065f46;
            padding: 2px 5px;
            border-radius: 3px;
            font-weight: 800;
            font-size: 7.5px;
            display: inline-block;
            text-transform: uppercase;
        }

        .empty-box {
            padding: 14px;
            text-align: center;
            color: #64748b;
            font-size: 10px;
            font-style: italic;
            background: rgba(248, 250, 252, 0.85);
            border: 1px dashed #cbd5e1;
            border-radius: 4px;
            margin-bottom: 14px;
        }

        /* Digital Validation Box */
        .auth-box {
            margin-top: 14px;
            padding: 8px 12px;
            background: rgba(255, 255, 255, 0.7);
            border: 1px dashed #cbd5e1;
            border-radius: 4px;
            font-size: 7.5pt;
            color: #64748b;
            text-align: center;
            line-height: 1.4;
        }
        .auth-hash {
            font-family: monospace;
            font-size: 7pt;
            color: #0f172a;
            font-weight: bold;
            letter-spacing: 0.5px;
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

    <sethtmlpageheader name="page-header" page="all" value="1" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" page="all" value="1" show-this-page="1" />
    
    @if(file_exists(public_path('images/timbragem.svg')))
    <watermarkimage src="{{ public_path('images/timbragem.svg') }}" alpha="1" size="D" position="P" />
    @endif

    <div class="document-container">
        
        {{-- Document Main Title --}}
        <div class="doc-header-title">
            <h1 class="doc-main-title">Extrato Financeiro de Movimentações</h1>
            <div class="doc-subtitle">Demonstrativo Analítico de Saldo &amp; Histórico da Carteira</div>
        </div>

        {{-- Identification Table --}}
        <table class="ident-table">
            <tr>
                <td style="width: 50%;">
                    <div class="ident-label">Usuário / Titular da Conta</div>
                    <div class="ident-value">{{ $usuario->nome_completo ?? $usuario->name }}</div>
                    <div class="ident-sub">E-mail: {{ $usuario->email }}</div>
                    @if(!empty($usuario->cpf))
                        @php
                            $cpfClean = preg_replace('/\D/', '', $usuario->cpf);
                            $formattedCpf = strlen($cpfClean) === 11 ? preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $cpfClean) : $usuario->cpf;
                        @endphp
                        <div class="ident-sub">CPF: {{ $formattedCpf }}</div>
                    @endif
                    @if(!empty($usuario->nome_artistico))
                        <div class="ident-sub">Nome Artístico: {{ $usuario->nome_artistico }}</div>
                    @endif
                </td>
                <td style="width: 50%;">
                    <div class="ident-label">Registro &amp; Dados da Carteira</div>
                    <div class="ident-value">Carteira #{{ $wallet->id ?? '-' }} (ID Usuário #{{ $usuario->id }})</div>
                    <div class="ident-sub">Status da Conta: {{ $usuario->is_blocked ? 'Bloqueada' : 'Ativa / Regular' }}</div>
                    <div class="ident-sub">Emissão Digital: {{ $generatedAt }}</div>
                    @if(!empty($docHash))
                        <div class="ident-sub">Cód. Autenticação: <strong style="font-family: monospace;">{{ $docHash }}</strong></div>
                    @endif
                </td>
            </tr>
        </table>

        {{-- KPI Overview Cards --}}
        <table class="kpi-table">
            <tr>
                <td class="kpi-card" style="width: 25%;">
                    <div class="kpi-label" style="color: #64748b;">Movimentações</div>
                    <div class="kpi-value" style="color: #0f172a;">{{ count($transactions) }}</div>
                </td>
                <td class="kpi-card" style="width: 25%; border-color: #a7f3d0; background-color: rgba(236, 253, 245, 0.85);">
                    <div class="kpi-label" style="color: #047857;">Total Entradas</div>
                    <div class="kpi-value" style="color: #059669;">+ R$ {{ $totalReceived }}</div>
                </td>
                <td class="kpi-card" style="width: 25%; border-color: #fecdd3; background-color: rgba(255, 241, 242, 0.85);">
                    <div class="kpi-label" style="color: #be123c;">Total Saídas</div>
                    <div class="kpi-value" style="color: #e11d48;">- R$ {{ $totalWithdrawn }}</div>
                </td>
                <td class="kpi-card" style="width: 25%; border-color: #c7d2fe; background-color: rgba(238, 242, 255, 0.85);">
                    <div class="kpi-label" style="color: #4338ca;">Saldo Disponível</div>
                    <div class="kpi-value" style="color: #4f46e5;">R$ {{ $availableBalance }}</div>
                </td>
            </tr>
        </table>

        {{-- Section: Transactions List --}}
        <div class="section-header">
            Histórico de Transações da Carteira ({{ count($transactions) }} registros)
        </div>

        @if(count($transactions) > 0)
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 16%;">Data / Hora</th>
                        <th style="width: 28%;">Descrição / Tipo</th>
                        <th style="width: 12%;" class="text-center">Operação</th>
                        <th style="width: 18%;">Categoria Contábil</th>
                        <th style="width: 14%;" class="text-right">Valor</th>
                        <th style="width: 12%;" class="text-center">Status</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($transactions as $t)
                        @php
                            $amountFloat = (float) $t->amount;
                            $isEntrada = $amountFloat >= 0;
                        @endphp
                        <tr>
                            <td>{{ $t->created_at ? $t->created_at->format('d/m/Y H:i') : '-' }}</td>
                            <td class="font-bold">{{ $t->transaction_type ?? 'Transação' }}</td>
                            <td class="text-center">
                                @if($isEntrada)
                                    <span class="text-emerald">+ Entrada</span>
                                @else
                                    <span class="text-rose">- Saída</span>
                                @endif
                            </td>
                            <td>{{ $t->ledger_account ?? 'Geral' }}</td>
                            <td class="text-right font-bold {{ $isEntrada ? 'text-emerald' : 'text-rose' }}">
                                {{ $isEntrada ? '+' : '-' }} R$ {{ number_format(abs($amountFloat), 2, ',', '.') }}
                            </td>
                            <td class="text-center">
                                <span class="badge-status">CONCLUÍDO</span>
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @else
            <div class="empty-box">
                Nenhuma movimentação registrada para esta carteira no período selecionado.
            </div>
        @endif

        {{-- Digital Authentication & Verification Footer --}}
        <div class="auth-box">
            Documento emitido digitalmente pela plataforma <strong>Compositor.top</strong> em {{ $generatedAt }}.<br>
            @if(!empty($fullHash))
                <span class="auth-hash">Hash SHA-256: {{ $fullHash }}</span><br>
            @endif
            Este extrato possui validade de demonstrativo analítico oficial de movimentações financeiras.
        </div>

    </div>

</body>
</html>
