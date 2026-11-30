<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Código de Segurança - Compositor.top</title>

    <style type="text/css">
        @media (prefers-color-scheme: dark) {
            .dark-mode-text { color: #ffffff !important; }
            .dark-mode-bg { background-color: #1a1a1a !important; }
        }
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
            .mobile-font { font-size: 16px !important; }
            .mobile-logo { max-width: 180px !important; height: auto !important; }
        }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    </style>

    <!--[if mso]>
    <noscript>
        <xml>
            <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
            </o:OfficeDocumentSettings>
        </xml>
    </noscript>
    <![endif]-->

    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all; font-family: sans-serif;">
        Seu código de segurança {{ $code }} para alteração de senha no Escritório Virtual foi gerado.
    </div>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #4352AF; padding: 40px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 20px;">
                                <img src="https://compositor.top/images/logo-branca-250.png" 
                                     alt="Compositor.top" 
                                     width="180" 
                                     style="display: block; margin: 0 auto; max-width: 180px; height: auto;">
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 10px 0; font-family: Arial, sans-serif;">Segurança do Perfil</h1>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;" class="mobile-padding">
                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 20px 0;">
                                Olá, {{ $user->display_name }}! 👋
                            </h2>

                            <p style="font-size: 16px; line-height: 1.6; color: #4a5568; margin-bottom: 24px;">
                                Você solicitou uma <strong>alteração de senha</strong> no seu Escritório Virtual. Por motivos de segurança, use o código abaixo para validar esta operação.
                            </p>

                            <!-- Código em Destaque -->
                            <div style="background-color: #f8fafc; border: 2px solid #4352AF; border-radius: 16px; padding: 30px 20px; margin: 30px 0; text-align: center;">
                                <div style="font-size: 16px; font-weight: 600; color: #4352AF; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px;">Código de Verificação</div>
                                <div style="font-size: 42px; font-weight: 800; letter-spacing: 10px; color: #4352AF; font-family: 'Courier New', monospace;">{{ $code }}</div>
                            </div>

                            <p style="font-size: 15px; line-height: 1.6; color: #4a5568; margin-bottom: 24px;">
                                Este código possui <strong>validade de 10 minutos</strong>. Caso o tempo expire, você deverá solicitar um novo código na plataforma.
                            </p>

                            <div style="background-color: #fff5f5; border-left: 4px solid #f56565; padding: 15px; border-radius: 4px; margin-top: 30px;">
                                <p style="margin: 0; font-size: 14px; color: #c53030;">
                                    <strong>Importante:</strong> Se você não solicitou esta alteração, por favor ignore este e-mail. Sua senha permanecerá a mesma.
                                </p>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 30px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 14px; margin-bottom: 5px; font-weight: 600;">Compositor.top</p>
                            <p style="font-size: 12px; margin-bottom: 0; color: #a0aec0;">&copy; {{ date('Y') }} Compositor Top. Todos os direitos reservados.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
