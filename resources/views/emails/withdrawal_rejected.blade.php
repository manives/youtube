<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Solicitação de Saque Não Aprovada - compositor.top</title>

    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
            .mobile-logo { max-width: 180px !important; height: auto !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #e11d48; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <h1 style="color: #ffffff; font-size: 26px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">Saque Não Aprovado ⚠️</h1>
                            <p style="color: #ffe4e6; font-size: 16px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Seu saldo foi estornado para sua Carteira Digital</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $notifiable->display_name ?? $notifiable->name }}!
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                A nossa auditoria financeira analisou a sua solicitação de saque no valor de <strong style="color: #e11d48;">{{ $amountFormatted }}</strong> e identificou pendências que impediram a efetivação da transferência.
                            </p>

                            <!-- Motivo Detalhado -->
                            <div style="background-color: #fff1f2; border: 1px solid #ffe4e6; border-left: 4px solid #e11d48; border-radius: 12px; padding: 24px; margin: 28px 0;">
                                <span style="font-size: 11px; font-weight: 800; color: #e11d48; text-transform: uppercase; letter-spacing: 0.08em; display: block; margin-bottom: 10px; font-family: Arial, sans-serif;">Motivo Indicado pela Auditoria Financeira:</span>
                                <p style="font-size: 15px; line-height: 1.6; color: #881337; margin: 0; font-family: Arial, sans-serif; font-style: italic;">
                                    "{{ $reason }}"
                                </p>
                            </div>

                            <!-- Detalhes do Estorno -->
                            <div style="background-color: #f8fafc; padding: 24px; border-radius: 12px; margin: 28px 0; border: 1px solid #e2e8f0;">
                                <h3 style="font-size: 14px; font-weight: 700; color: #1e293b; margin: 0 0 16px 0; font-family: Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.05em;">Detalhes da Operação</h3>
                                
                                <p style="margin: 0 0 10px 0; font-size: 14px; color: #475569; font-family: Arial, sans-serif;">
                                    <span style="font-weight: 600; color: #64748b; display: inline-block; width: 140px;">Valor Estornado:</span>
                                    <strong style="color: #059669; font-size: 15px;">{{ $amountFormatted }} (Devolvido ao saldo)</strong>
                                </p>
                                <p style="margin: 0 0 10px 0; font-size: 14px; color: #475569; font-family: Arial, sans-serif;">
                                    <span style="font-weight: 600; color: #64748b; display: inline-block; width: 140px;">Banco / Tipo:</span>
                                    <strong style="color: #0f172a;">{{ $bankName }}</strong>
                                </p>
                                <p style="margin: 0 0 10px 0; font-size: 14px; color: #475569; font-family: Arial, sans-serif;">
                                    <span style="font-weight: 600; color: #64748b; display: inline-block; width: 140px;">Conta / Chave PIX:</span>
                                    <strong style="color: #0f172a; word-break: break-all;">{{ $bankAccount }}</strong>
                                </p>
                                <p style="margin: 0; font-size: 14px; color: #475569; font-family: Arial, sans-serif;">
                                    <span style="font-weight: 600; color: #64748b; display: inline-block; width: 140px;">Data da Análise:</span>
                                    <strong style="color: #0f172a;">{{ $rejectedAt }}</strong>
                                </p>
                            </div>

                            <!-- Alerta de Estorno Seguro -->
                            <div style="background-color: #f0fdf4; border: 1px solid #dcfce7; border-radius: 12px; padding: 18px 20px; margin-bottom: 28px;">
                                <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #166534; font-family: Arial, sans-serif;">
                                    ✅ <strong>Fique tranquilo:</strong> O valor total de <strong>{{ $amountFormatted }}</strong> já foi desbloqueado e está <strong>100% disponível</strong> em sua Carteira Digital para uma nova solicitação após a correção dos dados.
                                </p>
                            </div>

                            <p style="font-size: 15px; line-height: 1.7; color: #4a5568; margin-bottom: 28px; font-family: Arial, sans-serif; text-align: center;">
                                Corrija seus dados bancários ou chave PIX e solicite um novo saque a qualquer momento:
                            </p>
                            
                            <div style="text-align: center; margin-bottom: 8px;">
                                <a href="https://compositor.top/dashboard/extrato" style="background-color: #0f172a; color: #ffffff; padding: 15px 36px; text-decoration: none; border-radius: 12px; font-weight: 700; display: inline-block; font-size: 15px; font-family: Arial, sans-serif; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.25);">Acessar Minha Carteira &rarr;</a>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>compositor.top</strong></p>
                            <p style="font-size: 14px; margin-bottom: 16px; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Todos os direitos reservados.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
