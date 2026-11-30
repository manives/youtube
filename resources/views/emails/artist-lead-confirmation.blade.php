<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Você entrou no radar 🎶</title>

    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
            .mobile-logo { max-width: 180px !important; height: auto !important; }
        }
        img {
            -ms-interpolation-mode: bicubic;
            border: 0; height: auto; line-height: 100%;
            outline: none; text-decoration: none;
        }
    </style>
</head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#EFF3F9;margin:0;padding:0;">
        <tr>
            <td align="center" style="padding:40px 20px;">
                <!-- Container -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width"
                       style="background-color:#ffffff;border-radius:16px;max-width:600px;margin:0 auto;box-shadow:0 4px 20px rgba(0,0,0,0.1);">

                    <!-- Header -->
                    <tr>
                        <td style="background-color:#4352AF;padding:50px 40px;text-align:center;border-radius:16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom:24px;text-align:center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200" height="60"
                                     style="display:block;margin:0 auto;max-width:200px;height:auto;"
                                     class="mobile-logo">
                            </div>
                            <h1 style="color:#ffffff;font-size:28px;font-weight:700;margin:12px 0;font-family:Arial,sans-serif;">
                                <span style="color: #ffffff;">♫</span> Você entrou no radar
                            </h1>
                            <p style="color:white;font-size:16px;margin:0;font-weight:400;font-family:Arial,sans-serif;">
                                Plataforma compositor.top
                            </p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding:50px 40px;">

                            <h2 style="font-size:20px;font-weight:600;color:#2d3748;margin:0 0 24px 0;font-family:Arial,sans-serif;">
                                Olá, <strong>{{ explode(' ', trim($name))[0] }}</strong>! 👋
                            </h2>

                            <p style="font-size:16px;line-height:1.7;color:#4a5568;margin-bottom:16px;font-family:Arial,sans-serif;">
                                Você acabou de entrar na lista de artistas da plataforma.
                            </p>

                            <p style="font-size:16px;line-height:1.7;color:#4a5568;margin-bottom:16px;font-family:Arial,sans-serif;">
                                Estamos preparando um espaço onde você poderá:
                            </p>
                            
                            <ul style="font-size:16px;line-height:1.7;color:#4a5568;margin-bottom:24px;font-family:Arial,sans-serif;padding-left:20px;">
                                <li style="margin-bottom:8px;">Encontrar músicas prontas para gravar</li>
                                <li style="margin-bottom:8px;">Se conectar diretamente com compositores</li>
                                <li style="margin-bottom:8px;">Acelerar seus próximos lançamentos</li>
                            </ul>

                            <p style="font-size:16px;line-height:1.7;color:#4a5568;margin-bottom:24px;font-family:Arial,sans-serif;">
                                Assim que liberarmos o acesso, você será avisado em primeira mão.
                            </p>

                            <!-- CTA Button -->
                            <div style="text-align:center;margin:32px 0;">
                                <a href="{{ url('/') }}"
                                   style="display:inline-block;padding:16px 36px;background-color:#22C55E;color:#ffffff;text-decoration:none;border-radius:50px;font-size:16px;font-weight:700;font-family:Arial,sans-serif;box-shadow:0 4px 15px rgba(34,197,94,0.35);">
                                    👉 Enquanto isso, conheça a plataforma
                                </a>
                            </div>

                            <div style="text-align:center;margin:32px 0 0;">
                                <a href="mailto:suporte@compositor.top"
                                   style="color:#4352AF;text-decoration:none;font-size:15px;font-family:Arial,sans-serif;">
                                    📧 suporte@compositor.top
                                </a>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color:#2d3748;color:#e2e8f0;padding:32px 40px;text-align:center;border-radius:0 0 16px 16px;">
                            <p style="font-size:15px;margin:0 0 6px;color:#e2e8f0;font-family:Arial,sans-serif;">
                                <strong>compositor.top — Plataforma do Compositor Brasileiro</strong>
                            </p>
                            <p style="font-size:13px;margin:0 0 12px;color:#cbd5e0;font-family:Arial,sans-serif;">
                                &copy; {{ date('Y') }} compositor.top — Todos os direitos reservados.
                            </p>
                            <p style="font-size:12px;margin:0;color:#a0aec0;font-family:Arial,sans-serif;">
                                Se você não solicitou isso, pode ignorar este e-mail.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
