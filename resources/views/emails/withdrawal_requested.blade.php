<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Sua solicitação de saque está em análise - compositor.top</title>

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
                        <td style="background-color: #059669; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <h1 style="color: #ffffff; font-size: 28px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">Saque em Análise ⏳</h1>
                            <p style="color: #d1fae5; font-size: 16px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Recebemos a sua solicitação</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $notifiable->display_name ?? $notifiable->name }}!
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Recebemos a sua solicitação de saque no valor de <strong>{{ $amountFormatted }}</strong>. Ela já se encontra em nossa fila de processamento e passará pela nossa análise financeira de rotina.
                            </p>

                            <div style="background-color: #f8fafc; padding: 24px; border-radius: 12px; margin: 32px 0; border: 1px solid #e2e8f0;">
                                <h3 style="font-size: 16px; font-weight: 700; color: #1e293b; margin: 0 0 16px 0; font-family: Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.05em;">Detalhes da Solicitação</h3>
                                
                                <p style="margin: 0 0 12px 0; font-size: 15px; color: #475569; font-family: Arial, sans-serif;">
                                    <span style="font-weight: 600; color: #64748b; display: inline-block; width: 140px;">Banco / Instituição:</span>
                                    <strong style="color: #0f172a;">{{ $bankName }}</strong>
                                </p>
                                <p style="margin: 0; font-size: 15px; color: #475569; font-family: Arial, sans-serif;">
                                    <span style="font-weight: 600; color: #64748b; display: inline-block; width: 140px;">Conta / Chave PIX:</span>
                                    <strong style="color: #0f172a; word-break: break-all;">{{ $bankAccount }}</strong>
                                </p>
                            </div>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Assim que o saque for processado e efetivado, você receberá um novo e-mail confirmando a transferência, juntamente com o comprovante.
                            </p>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 0; font-family: Arial, sans-serif;">
                                Em caso de dúvidas, nossa equipe de suporte está à disposição.
                            </p>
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
