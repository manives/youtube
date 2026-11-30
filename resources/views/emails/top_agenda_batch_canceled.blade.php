<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cancelamento de Rodas de Composição em Lote - compositor.top</title>
    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08); overflow: hidden;">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%); padding: 45px 35px; text-align: center;" class="mobile-padding">
                            <div style="margin-bottom: 20px;">
                                <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="180" style="display: block; margin: 0 auto; max-width: 180px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.35); padding: 4px 14px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;">
                                    TopAgendas
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 8px 0;">
                                ❌ {{ $totalAgendas }} Rodas de Composição Canceladas
                            </h1>
                            <p style="color: #fee2e2; font-size: 14px; margin: 0;">
                                @if(!empty($teveEstorno) && !empty($totalCreditosEstornados))
                                    Aviso oficial de cancelamento em lote e estorno integral de créditos
                                @else
                                    Aviso oficial de cancelamento de sessões futuras
                                @endif
                            </p>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding: 35px 35px 25px;" class="mobile-padding">
                            <h2 style="font-size: 18px; font-weight: 600; color: #1e293b; margin: 0 0 16px 0;">
                                Olá, {{ $recipientName }}!
                            </h2>
                            <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 20px 0;">
                                Informamos que <strong>{{ $totalAgendas }} sessões de composição</strong> organizadas por <strong>{{ $gerenteName }}</strong> foram canceladas:
                            </p>

                            <!-- Motivo Highlight Box -->
                            @if(!empty($motivo))
                            <div style="background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%); border: 1px solid #fca5a5; border-radius: 12px; padding: 18px 20px; margin-bottom: 20px;">
                                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #991b1b; margin-bottom: 8px;">
                                    ⚠️ Motivo Informado pelo Gerente:
                                </div>
                                <p style="margin: 0; color: #7f1d1d; font-size: 14px; line-height: 1.5; font-style: italic;">
                                    "{{ $motivo }}"
                                </p>
                            </div>
                            @endif

                            <!-- Refund / Cancellation Box -->
                            @if(!empty($teveEstorno) && !empty($totalCreditosEstornados))
                            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px 20px; margin-bottom: 24px;">
                                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #166534; margin-bottom: 6px;">
                                    🪙 Estorno de Créditos Realizado
                                </div>
                                <p style="margin: 0; color: #166534; font-size: 14px; line-height: 1.5;">
                                    Você possuía presença confirmada em sessão(ões) cancelada(s). O valor total de <strong>{{ $totalCreditosEstornados }} créditos</strong> foi estornado integralmente para a sua conta e já está disponível em seu saldo na plataforma.
                                </p>
                            </div>
                            @else
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px;">
                                <p style="margin: 0; color: #64748b; font-size: 13px; line-height: 1.5;">
                                    ℹ️ Informamos que estas agendas futuras foram canceladas pelo facilitador. Como você não possuía dedução de créditos vinculada a estas sessões, nenhuma cobrança foi realizada.
                                </p>
                            </div>
                            @endif

                            <!-- Agendas List -->
                            <div style="margin-bottom: 24px;">
                                <div style="font-size: 13px; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px;">
                                    📋 Sessões Canceladas ({{ $totalAgendas }}):
                                </div>
                                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: separate; border-spacing: 0 8px;">
                                    @foreach($agendasInfo as $item)
                                    @php
                                        $ag = $item['agenda'];
                                        $dataFmt = $ag->data_hora ? $ag->data_hora->format('d/m/Y \à\s H:i') : ($ag->data ? \Carbon\Carbon::parse($ag->data)->format('d/m/Y') . ' às ' . substr($ag->hora, 0, 5) : '');
                                        $itemEstorno = !empty($item['teveEstorno']) && !empty($item['creditosEstornados']);
                                    @endphp
                                    <tr>
                                        <td style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px;">
                                            <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                                <tr>
                                                    <td>
                                                        <div style="font-size: 14px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
                                                            {{ $ag->titulo }}
                                                        </div>
                                                        <div style="font-size: 12px; color: #64748b;">
                                                            📅 {{ $dataFmt }} ({{ $ag->duracao_minutos }} min)
                                                            @if($ag->projeto)
                                                                • 📁 {{ $ag->projeto->name }}
                                                            @endif
                                                        </div>
                                                    </td>
                                                    <td align="right" style="vertical-align: middle; white-space: nowrap; padding-left: 12px;">
                                                        @if($itemEstorno)
                                                            <span style="display: inline-block; background-color: #dcfce7; color: #166534; border: 1px solid #86efac; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 20px;">
                                                                🪙 +{{ $item['creditosEstornados'] }} cr estornados
                                                            </span>
                                                        @else
                                                            <span style="display: inline-block; background-color: #f1f5f9; color: #475569; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 20px;">
                                                                Sem débito
                                                            </span>
                                                        @endif
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    @endforeach
                                </table>
                            </div>

                            <!-- CTA Button -->
                            <div style="text-align: center; margin: 28px 0 18px;">
                                <a href="{{ $agendaUrl }}" 
                                   style="display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #4338ca 100%); color: #ffffff; text-decoration: none; font-size: 15px; font-weight: 700; padding: 13px 32px; border-radius: 50px; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.35); text-align: center;">
                                    Ver Agendas Canceladas
                                </a>
                            </div>

                            <p style="color: #94a3b8; font-size: 12px; line-height: 1.5; text-align: center; margin: 0;">
                                Você pode consultar o histórico de todas as suas sessões e transações no seu Escritório Virtual.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 25px 35px; text-align: center;" class="mobile-padding">
                            <p style="color: #64748b; font-size: 12px; line-height: 1.6; margin: 0 0 8px 0;">
                                Este é um e-mail automático do <strong>compositor.top</strong> para atualização de suas sessões de composição.
                            </p>
                            <p style="color: #94a3b8; font-size: 11px; margin: 0;">
                                © {{ date('Y') }} compositor.top — Ecossistema de Criação, Gestão e Licenciamento Musical.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
