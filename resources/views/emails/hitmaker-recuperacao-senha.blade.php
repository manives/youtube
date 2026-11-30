<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Redefinição de Senha | compositor.top</title>

    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 25px 20px !important; }
            .mobile-logo { max-width: 180px !important; height: auto !important; }
        }
        img {
            -ms-interpolation-mode: bicubic;
            border: 0; height: auto; line-height: 100%;
            outline: none; text-decoration: none;
        }
    </style>

    <!--[if mso]>
    <noscript><xml>
        <o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings>
    </xml></noscript>
    <![endif]-->

    <!-- Preheader oculto -->
    <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">
        Solicitação de redefinição de senha para sua conta na plataforma compositor.top. Válido por 60 minutos.
    </div>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <!-- Container Principal -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 20px; max-width: 600px; margin: 0 auto; box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08); overflow: hidden;">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #4352AF 0%, #312E81 100%); background-color: #4352AF; padding: 45px 40px; text-align: center; border-radius: 20px 20px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 22px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="190"
                                     style="display: block; margin: 0 auto; max-width: 190px; height: auto;"
                                     class="mobile-logo">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.18); border: 1px solid rgba(255, 255, 255, 0.35); padding: 5px 16px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-family: Arial, sans-serif;">
                                    🔐 Segurança de Acesso • compositor.top
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 8px 0 4px 0; font-family: Arial, sans-serif;">
                                Redefinição de Senha
                            </h1>
                            <p style="color: #c7d2fe; font-size: 14px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">
                                Crie uma nova senha segura para acessar sua conta
                            </p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px;" class="mobile-padding">
                            <h2 style="font-size: 18px; font-weight: 700; color: #1e293b; margin: 0 0 16px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $user->display_name ?? $user->name }}! 👋
                            </h2>

                            <p style="font-size: 15px; line-height: 1.7; color: #475569; margin-bottom: 20px; font-family: Arial, sans-serif;">
                                Recebemos uma solicitação para redefinir a senha da sua conta na plataforma <strong>compositor.top</strong>.
                            </p>

                            <!-- Informações da Solicitação -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px 20px; margin: 24px 0;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td width="36" valign="top" style="padding-right: 14px;">
                                            <span style="font-size: 24px; line-height: 1;">🛡️</span>
                                        </td>
                                        <td valign="middle">
                                            <span style="font-size: 13px; font-weight: 700; color: #1e293b; display: block; margin-bottom: 2px; font-family: Arial, sans-serif;">
                                                Conta Associada: <span style="color: #4352AF;">{{ $user->email }}</span>
                                            </span>
                                            <span style="font-size: 13px; color: #64748b; font-family: Arial, sans-serif;">
                                                Validade do link: <strong>60 minutos</strong> a partir do envio.
                                            </span>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <p style="font-size: 15px; line-height: 1.7; color: #475569; margin-bottom: 28px; font-family: Arial, sans-serif;">
                                Para criar sua nova senha agora mesmo, clique no botão seguro abaixo:
                            </p>

                            <!-- Botão CTA Principal -->
                            <div style="text-align: center; margin: 32px 0;">
                                <a href="{{ route('hitmaker.password.reset', ['token' => $token, 'email' => $user->email]) }}"
                                   style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #4352AF 0%, #312E81 100%); background-color: #4352AF; color: #ffffff; text-decoration: none; border-radius: 50px; font-size: 16px; font-weight: 700; font-family: Arial, sans-serif; box-shadow: 0 6px 20px rgba(67, 82, 175, 0.35); text-align: center; letter-spacing: 0.02em;">
                                    Redefinir Minha Senha
                                </a>
                            </div>

                            <!-- Link Alternativo -->
                            <div style="background-color: #f1f5f9; border-radius: 10px; padding: 14px 16px; margin: 28px 0 20px 0; word-break: break-all;">
                                <span style="font-size: 11px; color: #64748b; font-weight: 700; display: block; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.05em;">
                                    Não conseguiu clicar no botão? Copie e cole no seu navegador:
                                </span>
                                <a href="{{ route('hitmaker.password.reset', ['token' => $token, 'email' => $user->email]) }}"
                                   style="font-size: 12px; color: #4352AF; text-decoration: underline; line-height: 1.5; font-family: monospace;">
                                    {{ route('hitmaker.password.reset', ['token' => $token, 'email' => $user->email]) }}
                                </a>
                            </div>

                            <!-- Aviso de Segurança -->
                            <div style="background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 12px; padding: 14px 18px; margin: 24px 0 0 0;">
                                <p style="margin: 0; font-size: 13px; color: #92400e; line-height: 1.6; font-family: Arial, sans-serif;">
                                    ⚠️ <strong>Não solicitou esta alteração?</strong> Fique tranquilo, sua conta permanece segura e nenhuma alteração será feita sem o acesso a este e-mail.
                                </p>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #1e293b; color: #94a3b8; padding: 32px 40px; text-align: center; border-radius: 0 0 20px 20px;" class="mobile-padding">
                            <p style="font-size: 14px; font-weight: 700; color: #f1f5f9; margin: 0 0 6px 0; font-family: Arial, sans-serif;">
                                compositor.top — Plataforma do Compositor Brasileiro
                            </p>
                            <p style="font-size: 12px; color: #94a3b8; margin: 0 0 12px 0; font-family: Arial, sans-serif;">
                                &copy; {{ date('Y') }} compositor.top. Todos os direitos reservados.
                            </p>
                            <p style="font-size: 12px; color: #64748b; margin: 0; font-family: Arial, sans-serif;">
                                Dúvidas? Fale conosco através de <a href="mailto:suporte@compositor.top" style="color: #818cf8; text-decoration: none;">suporte@compositor.top</a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
