<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Inscrição Confirmada • Roda de Composição - compositor.top</title>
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
                        <td style="background: linear-gradient(135deg, #10b981 0%, #4f46e5 100%); padding: 45px 35px; text-align: center;" class="mobile-padding">
                            <div style="margin-bottom: 20px;">
                                <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="180" style="display: block; margin: 0 auto; max-width: 180px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.35); padding: 4px 14px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;">
                                    🎉 Inscrição Confirmada • TopAgendas
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 8px 0;">
                                Bem-vindo(a) à Roda de Composição!
                            </h1>
                            <p style="color: #e0e7ff; font-size: 14px; margin: 0;">
                                Sua participação está confirmada com sucesso em "{{ $agenda->titulo }}"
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
                                É uma grande satisfação ter você nesta sessão criativa! Sua presença na roda de composição <strong>"{{ $agenda->titulo }}"</strong> foi confirmada e o investimento em créditos foi devidamente abatido de sua conta.
                            </p>

                            <!-- Informações Completas da Roda -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
                                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #4338ca; margin-bottom: 12px;">
                                    📋 Informações da Roda de Composição
                                </div>
                                <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-size: 13px; width: 140px;">📅 Data e Horário:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-size: 14px; font-weight: 600;">
                                            {{ $dataHoraFormatada }} ({{ $agenda->duracao_minutos }} min)
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-size: 13px;">👑 Facilitador:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-size: 14px; font-weight: 600;">
                                            {{ $gerenteName }}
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
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-size: 13px;">🪙 Créditos Investidos:</td>
                                        <td style="padding: 6px 0; color: #059669; font-size: 14px; font-weight: 700;">
                                            {{ $custoInvestido }} {{ $custoInvestido === 1 ? 'crédito' : 'créditos' }}
                                            @if($usarRodas > 0 && $usarNormais > 0)
                                                <span style="font-size: 11px; color: #64748b; font-weight: normal;">({{ $usarRodas }} de rodas + {{ $usarNormais }} regular)</span>
                                            @elseif($usarRodas > 0)
                                                <span style="font-size: 11px; color: #64748b; font-weight: normal;">(exclusivo de rodas)</span>
                                            @endif
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-size: 13px;">🎙️ Guia Estimada:</td>
                                        <td style="padding: 6px 0; color: #475569; font-size: 13px; font-weight: 600;">
                                            {{ $custoGuiaEstimado ?? $custoGuiaEstimadoFormatado }} créditos (infraestrutura + produção musical)
                                        </td>
                                    </tr>
                                    @if($agenda->local_ou_link)
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-size: 13px;">🔗 Sala / Link de Acesso:</td>
                                        <td style="padding: 6px 0; color: #4f46e5; font-size: 13px; font-weight: 600;">
                                            <a href="{{ $agenda->local_ou_link }}" target="_blank" style="color: #4f46e5; text-decoration: underline;">
                                                {{ $agenda->local_ou_link }}
                                            </a>
                                        </td>
                                    </tr>
                                    @endif
                                </table>
                            </div>

                            @if($agenda->descricao)
                            <!-- Pauta e Orientações de Estudo Prévio -->
                            <div style="background-color: #f1f5f9; border-left: 4px solid #6366f1; border-radius: 4px 12px 12px 4px; padding: 18px 20px; margin-bottom: 20px;">
                                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #334155; margin-bottom: 8px;">
                                    📝 Pauta & Recomendações do Facilitador
                                </div>
                                <div style="color: #334155; font-size: 13px; line-height: 1.6; white-space: pre-line;">
                                    {{ $agenda->descricao }}
                                </div>
                            </div>
                            @endif

                            <!-- Regras e Política de Cancelamento (2 Dias) -->
                            <div style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border: 1px solid #f59e0b; border-radius: 12px; padding: 18px 20px; margin-bottom: 24px;">
                                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #b45309; margin-bottom: 6px;">
                                    ⚠️ Regra de Cancelamento e Reconfirmação (Prazo Limite)
                                </div>
                                <p style="color: #78350f; font-size: 12px; line-height: 1.5; margin: 0 0 6px 0;">
                                    Você tem até <strong>{{ $prazoCancelamentoFormatado ?: (($prazoCancelamentoDias ?? 2) == 1 ? '1 dia antes do horário da roda' : ($prazoCancelamentoDias ?? 2) . ' dias antes do horário da roda') }}</strong> para cancelar sua participação sem penalidade integral.
                                </p>
                                <p style="color: #78350f; font-size: 12px; line-height: 1.5; margin: 0;">
                                    • Em caso de cancelamento no prazo: <strong>50% dos créditos são retidos</strong> para a infraestrutura e <strong>50% retornam para a sua conta exclusivamente para futuras rodas de composição</strong>.
                                </p>
                            </div>

                            <!-- Botões de Ação Principal -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 25px; margin-bottom: 15px;">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $agendaUrl }}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff; text-decoration: none; font-size: 15px; font-weight: 700; padding: 14px 28px; border-radius: 30px; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4);">
                                            🎵 Acessar Detalhes no Escritório Virtual
                                        </a>
                                    </td>
                                </tr>
                                @if($agenda->local_ou_link)
                                <tr>
                                    <td align="center" style="padding-top: 10px;">
                                        <a href="{{ $agenda->local_ou_link }}" target="_blank" style="display: inline-block; background-color: #10b981; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700; padding: 10px 22px; border-radius: 20px; box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);">
                                            🚀 Entrar na Sala da Roda
                                        </a>
                                    </td>
                                </tr>
                                @endif
                            </table>

                            <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 20px 0 0 0;">
                                Dica: mantenha suas anotações e ideias organizadas para aproveitar ao máximo a sessão com seus parceiros de composição.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f1f5f9; padding: 25px 35px; text-align: center; border-top: 1px solid #e2e8f0;" class="mobile-padding">
                            <p style="color: #64748b; font-size: 13px; margin: 0 0 8px 0;">
                                <strong>compositor.top</strong> — A plataforma definitiva para compositores, letristas e melodistas.
                            </p>
                            <p style="color: #94a3b8; font-size: 11px; margin: 0;">
                                Dúvidas ou suporte? Entre em contato pelo WhatsApp oficial da plataforma.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
