<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ !empty($isEdition) ? 'Atualização de Roda de Composição' : 'Convite para Roda de Composição' }} - compositor.top</title>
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
                        <td style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 45px 35px; text-align: center;" class="mobile-padding">
                            <div style="margin-bottom: 20px;">
                                <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="180" style="display: block; margin: 0 auto; max-width: 180px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.35); padding: 4px 14px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;">
                                    TopAgendas
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 8px 0; line-height: 1.3;">
                                @if(!empty($isEdition))
                                    🔔 Roda de Composição Atualizada
                                @else
                                    <span style="display: inline-block; vertical-align: middle; margin-right: 8px; line-height: 1;"><img src="https://compositor.top/images/icon-music-white.png" alt="♫" width="22" height="22" style="display: inline-block; vertical-align: middle; border: 0; outline: none;"></span>Convite para Roda de Composição
                                @endif
                            </h1>
                            <p style="color: #e0e7ff; font-size: 14px; margin: 0;">
                                {{ !empty($isEdition) ? 'Confira os detalhes atualizados e garanta sua vaga antes do encerramento do prazo' : 'Você foi convidado para colaborar em uma nova sessão criativa' }}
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
                                @if(!empty($isEdition))
                                    <strong>{{ $gerenteName }}</strong> atualizou a agenda <strong>"{{ $agenda->titulo }}"</strong> na plataforma <strong>compositor.top</strong>.
                                @else
                                    <strong>{{ $gerenteName }}</strong> incluiu o seu nome na agenda de composição <strong>"{{ $agenda->titulo }}"</strong> na plataforma <strong>compositor.top</strong>.
                                @endif
                            </p>

                            <!-- Agenda Details Box -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
                                <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-size: 13px; width: 130px;">📅 Data e Horário:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-size: 14px; font-weight: 600;">
                                            {{ $dataHoraFormatada }} ({{ $agenda->duracao_minutos }} min)
                                        </td>
                                    </tr>
                                    @if($agenda->projeto)
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-size: 13px;">📁 Projeto:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-size: 14px; font-weight: 600;">
                                            {{ $agenda->projeto->name }}
                                        </td>
                                    </tr>
                                    @endif
                                    @if($agenda->descricao)
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-size: 13px; vertical-align: top;">📝 Pauta:</td>
                                        <td style="padding: 6px 0; color: #334155; font-size: 13px; line-height: 1.4;">
                                            {{ $agenda->descricao }}
                                        </td>
                                    </tr>
                                    @endif
                                </table>
                            </div>

                            <!-- Scarcity & Cost Transparency Highlight Box -->
                            <div style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border: 1px solid #f59e0b; border-radius: 12px; padding: 18px 20px; margin-bottom: 24px;">
                                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #b45309; margin-bottom: 8px;">
                                    ⚡ Vagas Limitadas • Investimento Transparente
                                </div>
                                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 10px;">
                                    <tr>
                                        <td style="padding: 4px 0; color: #78350f; font-size: 13px;">🪙 <strong>Custo da Roda de Composição:</strong></td>
                                        <td style="padding: 4px 0; color: #78350f; font-size: 15px; font-weight: 700; text-align: right;">
                                            {{ $custoRodaCreditos }} {{ $custoRodaCreditos === 1 ? 'crédito' : 'créditos' }}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 4px 0; color: #78350f; font-size: 13px;">🎙️ <strong>Custo Estimado da Produção da Guia:</strong></td>
                                        <td style="padding: 4px 0; color: #78350f; font-size: 14px; font-weight: 700; text-align: right;">
                                            {{ $custoGuiaEstimado ?? $custoGuiaEstimadoFormatado }} {{ ($custoGuiaEstimado ?? 0) == 1 ? 'crédito' : 'créditos' }}
                                        </td>
                                    </tr>
                                </table>
                                <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.5; color: #78350f;">
                                    <strong>Transparência:</strong> o custo contempla a infraestrutura da plataforma e a produção da guia musical.
                                </p>
                                @if(!empty($prazoCancelamentoFormatado))
                                <p style="margin: 0; font-size: 12px; line-height: 1.45; color: #92400e;">
                                    ⏳ Prazo limite até <strong>{{ ($prazoCancelamentoDias ?? 2) == 1 ? '1 dia antes da roda' : ($prazoCancelamentoDias ?? 2) . ' dias antes da roda' }}</strong> ({{ $prazoCancelamentoFormatado }}) para confirmar sua vaga ou cancelar sem penalidade integral. Inscrições não confirmadas até o prazo são canceladas automaticamente (após investimento, 50% ficam retidos e 50% retornam como créditos exclusivos para futuras rodas).
                                </p>
                                @endif
                            </div>

                            <!-- CTA Button -->
                            <div style="text-align: center; margin: 28px 0 18px;">
                                <a href="{{ $acceptUrl }}" 
                                   style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 700; padding: 14px 34px; border-radius: 50px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4); text-align: center;">
                                    🚀 Eu quero participar
                                </a>
                            </div>
                            <p style="text-align: center; color: #94a3b8; font-size: 12px; margin: 0 0 20px;">
                                Ao clicar no botão, você acessará o seu Escritório Virtual (ou fará login mantendo este convite selecionado) para conferir seu saldo de créditos e confirmar sua vaga.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f1f5f9; padding: 20px 35px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                            © {{ date('Y') }} compositor.top — Ecossistema de Criação, Gestão e Licenciamento Musical.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
