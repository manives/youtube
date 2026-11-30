<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Resultado da Proposta de Percentuais - compositor.top</title>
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
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background-color: {{ $outcome === 'approved' ? '#059669' : '#dc2626' }}; padding: 45px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 20px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="180"
                                     style="display: block; margin: 0 auto; max-width: 180px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.4); padding: 4px 14px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;">
                                    Direitos Autorais • Resolução de Proposta
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 8px 0;">
                                {{ $outcome === 'approved' ? '🎉 Proposta Aprovada por Todos!' : '❌ Proposta de Percentuais Recusada' }}
                            </h1>
                            <p style="color: {{ $outcome === 'approved' ? '#d1fae5' : '#fee2e2' }}; font-size: 14px; margin: 0; font-weight: 400;">
                                Obra: "{{ $musicTitle }}"
                            </p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px 40px;">
                            <h2 style="font-size: 17px; font-weight: 600; color: #1e293b; margin: 0 0 16px 0;">
                                Olá, {{ $recipientName }}!
                            </h2>

                            @if($outcome === 'approved')
                                <p style="font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 20px;">
                                    Todos os participantes da obra <strong style="color: #0f172a;">"{{ $musicTitle }}"</strong> deram o seu aceite e a nova divisão de percentuais foi <strong>efetivada e já está em vigor</strong> na plataforma.
                                </p>
                            @else
                                <p style="font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 20px;">
                                    A proposta de alteração de percentuais da obra <strong style="color: #0f172a;">"{{ $musicTitle }}"</strong> foi recusada por <strong style="color: #0f172a;">{{ $actorName }}</strong>.
                                </p>

                                @if($reason)
                                <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 16px; margin: 20px 0;">
                                    <span style="font-size: 12px; color: #991b1b; font-weight: 700; text-transform: uppercase;">Motivo informado para a recusa:</span>
                                    <p style="font-size: 14px; color: #7f1d1d; margin: 6px 0 0 0; line-height: 1.5; font-style: italic;">
                                        "{{ $reason }}"
                                    </p>
                                </div>
                                @endif

                                <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
                                    Conforme as regras de integridade, a configuração de autoria e percentuais anterior continua integralmente vigente e protegida.
                                </p>
                            @endif

                            <!-- CTA Button -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 30px 0 10px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $url }}" style="background-color: {{ $outcome === 'approved' ? '#059669' : '#475569' }}; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 700; font-size: 14px; display: inline-block; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                                            Acessar Escritório Virtual &rarr;
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 25px 40px; text-align: center; border-top: 1px solid #e2e8f0; border-radius: 0 0 16px 16px;">
                            <p style="color: #94a3b8; font-size: 12px; margin: 0; line-height: 1.5;">
                                Este é um e-mail automático do sistema de governança de obras da <strong>compositor.top</strong>.<br>
                                &copy; {{ date('Y') }} compositor.top — Todos os direitos reservados.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>
