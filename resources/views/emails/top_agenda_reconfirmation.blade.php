<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reconfirmação de Roda de Composição - compositor.top</title>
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
                        <td style="background: linear-gradient(135deg, #d97706 0%, #4f46e5 100%); padding: 40px 35px; text-align: center;" class="mobile-padding">
                            <div style="margin-bottom: 16px;">
                                <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="170" style="display: block; margin: 0 auto; max-width: 170px; height: auto;">
                            </div>
                            <span style="display: inline-block; background-color: rgba(255, 255, 255, 0.22); color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 4px 14px; border-radius: 20px;">
                                Check-in Regressivo • Lembrete #{{ $rodada }}
                            </span>
                            <h1 style="color: #ffffff; font-size: 22px; font-weight: 700; margin: 12px 0 6px;">
                                ⏳ Reconfirme sua Participação
                            </h1>
                            <p style="color: #fef3c7; font-size: 14px; margin: 0;">
                                Faltam aproximadamente {{ $horasRestantes }}h para a roda começar
                            </p>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding: 32px 35px 25px;" class="mobile-padding">
                            <h2 style="font-size: 18px; font-weight: 600; color: #1e293b; margin: 0 0 14px;">
                                Olá, {{ $recipientName }}!
                            </h2>
                            <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 18px;">
                                Este é um lembrete automático programado da agenda <strong>"{{ $agenda->titulo }}"</strong> com <strong>{{ $gerenteName }}</strong>. Precisamos da sua reconfirmação para manter os compositores ativos e alinhados para a sessão.
                            </p>

                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 18px;">
                                <p style="margin: 0 0 6px; font-size: 14px; color: #0f172a;">
                                    <strong>📅 Data e Horário:</strong> {{ $dataHoraFormatada }} ({{ $agenda->duracao_minutos }} min)
                                </p>
                                <p style="margin: 0 0 6px; font-size: 14px; color: #0f172a;">
                                    <strong>🪙 Custo da Roda:</strong> {{ $custoRodaCreditos }} {{ $custoRodaCreditos === 1 ? 'crédito' : 'créditos' }}
                                </p>
                                <p style="margin: 0 0 6px; font-size: 14px; color: #0f172a;">
                                    <strong>🎙️ Custo Estimado da Produção da Guia:</strong> {{ $custoGuiaEstimado ?? $custoGuiaEstimadoFormatado }} {{ ($custoGuiaEstimado ?? 0) == 1 ? 'crédito' : 'créditos' }}
                                </p>
                                <p style="margin: 8px 0 0; font-size: 13px; color: #475569;">
                                    O custo contempla a infraestrutura da plataforma e a produção da guia musical.
                                </p>
                            </div>

                            @if(!empty($prazoCancelamentoFormatado))
                            <div style="background-color: #fef3c7; border: 1px solid #f59e0b; border-radius: 10px; padding: 14px 16px; margin-bottom: 22px; font-size: 13px; color: #78350f; line-height: 1.5;">
                                ⚠️ <strong>Atenção ao Prazo:</strong> participantes que não confirmarem até <strong>{{ ($prazoCancelamentoDias ?? 2) == 1 ? '1 dia antes da roda' : ($prazoCancelamentoDias ?? 2) . ' dias antes da roda' }}</strong> ({{ $prazoCancelamentoFormatado }}) terão a inscrição cancelada automaticamente. Caso já tenha havido investimento de créditos, 50% ficam retidos e 50% retornam como créditos exclusivos para futuras rodas.
                            </div>
                            @endif

                            <div style="text-align: center; margin: 26px 0 14px;">
                                @if($isAlreadyPaid)
                                    <a href="{{ $confirmUrl }}"
                                       style="display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff; text-decoration: none; font-size: 15px; font-weight: 700; padding: 14px 32px; border-radius: 50px; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.35);">
                                        ✅ Reconfirmar Minha Presença
                                    </a>
                                @else
                                    <a href="{{ $acceptUrl }}"
                                       style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; font-size: 15px; font-weight: 700; padding: 14px 32px; border-radius: 50px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);">
                                        🚀 Eu quero participar
                                    </a>
                                @endif
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f1f5f9; padding: 18px 35px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                            © {{ date('Y') }} compositor.top — Ecossistema de Criação, Gestão e Licenciamento Musical.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
