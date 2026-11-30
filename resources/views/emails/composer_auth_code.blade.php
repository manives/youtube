<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Código de Autorização de Representação - compositor.top</title>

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
                        <td style="background-color: #4352AF; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <h1 style="color: #ffffffb5; font-size: 28px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">Autorização de Representação</h1>
                            <p style="color: white; font-size: 16px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Validação de Assinatura Digital</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $userName }}! <span style="font-size: 24px;">👋</span>
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Você solicitou um código para assinar digitalmente o <strong>Termo de Autorização para Representação (Versão {{ $version }})</strong>.
                            </p>

                            <!-- Código em destaque -->
                            <div style="background-color: #f8fafc; border: 2px solid #4352AF; border-radius: 16px; padding: 30px 20px; margin: 32px 0; text-align: center;">
                                <div style="font-size: 18px; font-weight: 600; color: #4352AF; margin-bottom: 20px; font-family: Arial, sans-serif;">Seu Código de 6 Dígitos</div>
                                <div style="font-size: 48px; font-weight: 800; letter-spacing: 12px; color: #4352AF; font-family: 'Courier New', monospace; margin: 20px 0;">{{ $code }}</div>
                                <div style="font-size: 13px; font-weight: 600; color: #718096; margin-top: 12px; font-family: Arial, sans-serif;">⏱️ Este código é válido por 30 minutos.</div>
                            </div>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Utilize este código no painel da plataforma para confirmar sua identidade e conceder os poderes de representação descritos no termo.
                            </p>

                            <div style="background-color: #fffaf0; padding: 24px; border-radius: 8px; margin: 32px 0; border-left: 4px solid #ed8936;">
                                <p style="margin: 0; font-size: 14px; color: #744210; font-family: Arial, sans-serif;">
                                    <strong>Atenção:</strong> Este código é pessoal. Não o compartilhe com ninguém. Se você não solicitou este código, ignore este e-mail.
                                </p>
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
