<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Aprovação de Percentuais - compositor.top</title>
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
                        <td style="background-color: #d97706; padding: 45px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 20px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="180"
                                     style="display: block; margin: 0 auto; max-width: 180px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.4); padding: 4px 14px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;">
                                    Direitos Autorais • Governança Compartilhada
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 8px 0;">
                                🔒 Aprovação de Percentuais Solicitada
                            </h1>
                            <p style="color: #fef3c7; font-size: 14px; margin: 0; font-weight: 400;">Uma proposta de alteração de partilha aguarda o seu consentimento</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px 40px;">
                            <h2 style="font-size: 17px; font-weight: 600; color: #1e293b; margin: 0 0 16px 0;">
                                Olá, {{ $recipientName }}!
                            </h2>

                            <p style="font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 20px;">
                                O compositor <strong style="color: #0f172a;">{{ $requesterName }}</strong> solicitou uma alteração nos percentuais de participação da obra musical publicada <strong style="color: #0f172a;">"{{ $musicTitle }}"</strong>.
                            </p>

                            <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 16px; margin: 20px 0;">
                                <p style="font-size: 13px; color: #92400e; margin: 0; line-height: 1.5;">
                                    ⚠️ <strong>Regra de Integridade:</strong> Conforme o Termo de Cadastramento (Item 12), a alteração só entrará em vigor se <strong>TODOS os participantes</strong> derem o aceite. Até lá, os percentuais anteriores permanecem válidos.
                                </p>
                            </div>

                            <!-- Comparativo de Proposta -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin: 20px 0;">
                                <h3 style="font-size: 13px; font-weight: 700; color: #0f172a; margin: 0 0 12px 0; text-transform: uppercase;">
                                    Divisão Proposta:
                                </h3>
                                <table width="100%" cellpadding="6" cellspacing="0" style="font-size: 13px; color: #334155;">
                                    @if(is_array($proposedShares))
                                        @foreach($proposedShares as $p)
                                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                                <td style="font-weight: 600; padding: 6px 0;">{{ $p['name'] ?? 'Compositor' }}</td>
                                                <td align="right" style="font-weight: 700; color: #d97706; padding: 6px 0;">{{ number_format((float)($p['share'] ?? 0), 2, ',', '.') }}%</td>
                                            </tr>
                                        @endforeach
                                    @endif
                                </table>
                            </div>

                            <!-- CTA Button -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 30px 0 10px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $reviewUrl }}" style="background-color: #d97706; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 700; font-size: 14px; display: inline-block; box-shadow: 0 4px 12px rgba(217, 119, 6, 0.3);">
                                            Avaliar e Responder Proposta no Painel &rarr;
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
