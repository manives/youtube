<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Validação de E-mail | compositor.top</title>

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
        Confirme seu endereço de e-mail e acumule +10 pontos no KYC da plataforma compositor.top.
    </div>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <!-- Container -->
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
                                    Verificação de Segurança • Fase 1 KYC
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 8px 0 4px 0; font-family: Arial, sans-serif;">
                                ✉️ Confirmação de E-mail
                            </h1>
                            <p style="color: #c7d2fe; font-size: 14px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">
                                Valide sua conta para liberar recursos e saques na plataforma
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
                                Você solicitou a validação do seu endereço de e-mail (<strong>{{ $user->email }}</strong>) na plataforma <strong>compositor.top</strong>.
                            </p>

                            <!-- Benefício Card -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px 20px; margin: 24px 0;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td width="36" valign="top" style="padding-right: 14px;">
                                            <span style="font-size: 24px; line-height: 1;">🎯</span>
                                        </td>
                                        <td valign="middle">
                                            <span style="font-size: 13px; font-weight: 700; color: #1e293b; display: block; margin-bottom: 2px; font-family: Arial, sans-serif;">
                                                Pontuação de Conformidade
                                            </span>
                                            <span style="font-size: 13px; color: #64748b; font-family: Arial, sans-serif;">
                                                A confirmação deste e-mail adiciona <strong style="color: #4f46e5;">+10 pontos</strong> ao seu Score KYC.
                                            </span>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            @if(!empty($code))
                            <!-- Bloco do Código de 6 Dígitos -->
                            <div style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 16px; padding: 22px; text-align: center; margin: 24px 0;">
                                <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: #64748b; display: block; margin-bottom: 8px; font-family: Arial, sans-serif;">
                                    Seu Código de Confirmação
                                </span>
                                <span style="font-size: 34px; font-weight: 800; letter-spacing: 0.22em; color: #312e81; font-family: monospace; display: inline-block; padding: 6px 18px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
                                    {{ $code }}
                                </span>
                                <span style="display: block; font-size: 12px; color: #64748b; margin-top: 10px; font-family: Arial, sans-serif;">
                                    Digite este código no painel ou clique no botão abaixo para validar em 1 clique.
                                </span>
                            </div>
                            @endif

                            <p style="font-size: 15px; line-height: 1.7; color: #475569; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">
                                Ou confirme diretamente pelo botão:
                            </p>

                            <!-- CTA Button -->
                            <div style="text-align: center; margin: 24px 0 32px 0;">
                                <a href="{{ $url }}"
                                   style="display: inline-block; padding: 16px 40px; background-color: #4352AF; color: #ffffff; text-decoration: none; border-radius: 50px; font-size: 15px; font-weight: 700; font-family: Arial, sans-serif; box-shadow: 0 4px 18px rgba(67, 82, 175, 0.35); text-transform: uppercase; letter-spacing: 0.05em;">
                                    Validar Meu E-mail
                                </a>
                            </div>

                            <!-- Alerta de Expiração -->
                            <div style="background-color: #fefce8; border: 1px solid #fef08a; padding: 14px 18px; margin: 28px 0 20px 0; border-radius: 10px;">
                                <p style="margin: 0; font-size: 13px; color: #854d0e; line-height: 1.6; font-family: Arial, sans-serif;">
                                    ⏱️ Por segurança, este link é válido por <strong>60 minutos</strong>. Se você não criou ou não solicitou esta validação na compositor.top, desconsidere esta mensagem.
                                </p>
                            </div>

                            <!-- Link Alternativo -->
                            <div style="border-top: 1px solid #f1f5f9; padding-top: 20px; margin-top: 24px;">
                                <p style="font-size: 12px; line-height: 1.6; color: #94a3b8; margin: 0 0 8px 0; font-family: Arial, sans-serif;">
                                    Se estiver com dificuldades para clicar no botão acima, copie e cole o link abaixo no seu navegador:
                                </p>
                                <p style="font-size: 11px; line-height: 1.5; color: #6366f1; word-break: break-all; margin: 0; font-family: monospace;">
                                    <a href="{{ $url }}" style="color: #6366f1; text-decoration: underline;">{{ $url }}</a>
                                </p>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #1e293b; color: #e2e8f0; padding: 32px 30px; text-align: center; border-radius: 0 0 20px 20px;">
                            <p style="font-size: 14px; margin-bottom: 6px; color: #f8fafc; font-family: Arial, sans-serif; font-weight: 700;">
                                compositor.top
                            </p>
                            <p style="font-size: 12px; margin: 0 0 12px 0; color: #94a3b8; font-family: Arial, sans-serif;">
                                A plataforma definitiva para compositores, artistas e produtores musicais.
                            </p>
                            <p style="font-size: 11px; margin: 0; color: #64748b; font-family: Arial, sans-serif;">
                                &copy; {{ date('Y') }} compositor.top - Todos os direitos reservados.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
