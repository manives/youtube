<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Novo Usuário Cadastrado - compositor.top</title>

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
        Novo usuário {{ $userFullName }} concluiu seu cadastro na plataforma compositor.top.
    </div>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <!-- Container Principal -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 20px; max-width: 600px; margin: 0 auto; box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08); overflow: hidden;">
                    
                    <!-- Header Oficial compositor.top -->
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
                                    Painel Administrativo • Alerta em Tempo Real
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 8px 0 4px 0; font-family: Arial, sans-serif;">
                                👤 Novo Usuário Cadastrado!
                            </h1>
                            <p style="color: #c7d2fe; font-size: 14px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">
                                Uma nova conta acabou de ser criada na plataforma.
                            </p>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 40px;" class="mobile-padding">
                            
                            <p style="font-size: 15px; line-height: 1.6; color: #334155; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, <strong>{{ $adminRoleLabel ?? 'Administrador' }}</strong>! Um novo usuário concluiu seu cadastro na plataforma <strong>compositor.top</strong>. Confira abaixo os detalhes cadastrais:
                            </p>

                            <!-- Profile Card Summary -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px 24px; margin-bottom: 24px;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td style="vertical-align: middle;">
                                            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #4352AF; margin-bottom: 6px; font-family: Arial, sans-serif;">
                                                Identificação
                                            </div>
                                            <div style="font-size: 20px; font-weight: 700; color: #0f172a; margin-bottom: 4px; font-family: Arial, sans-serif;">
                                                {{ $userFullName }}
                                            </div>
                                            @if(!empty($userArtisticName) && $userArtisticName !== $userFullName)
                                                <div style="font-size: 13px; font-weight: 600; color: #64748b; margin-bottom: 6px; font-family: Arial, sans-serif;">
                                                    Nome Artístico: <span style="color: #4352AF;">{{ $userArtisticName }}</span>
                                                </div>
                                            @endif
                                            <div style="font-size: 14px; color: #475569; font-family: Arial, sans-serif;">
                                                ✉️ <a href="mailto:{{ $userEmail }}" style="color: #4352AF; text-decoration: none; font-weight: 600;">{{ $userEmail }}</a>
                                            </div>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Detailed Information Table -->
                            <div style="border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; margin-bottom: 28px;">
                                <div style="background-color: #f8fafc; padding: 12px 20px; border-bottom: 1px solid #e2e8f0;">
                                    <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; font-family: Arial, sans-serif;">
                                        📋 Dados do Registro
                                    </span>
                                </div>
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 14px; font-family: Arial, sans-serif;">
                                    <tr>
                                        <td style="padding: 12px 20px; color: #64748b; font-weight: 600; width: 38%; border-bottom: 1px solid #f1f5f9;">
                                            Perfis / Papéis:
                                        </td>
                                        <td style="padding: 12px 20px; color: #0f172a; font-weight: 700; border-bottom: 1px solid #f1f5f9;">
                                            <span style="display: inline-block; background-color: #e0e7ff; color: #3730a3; padding: 3px 10px; border-radius: 6px; font-size: 12px; font-weight: 700;">
                                                {{ $userRoles }}
                                            </span>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 12px 20px; color: #64748b; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            Tipo de Pessoa:
                                        </td>
                                        <td style="padding: 12px 20px; color: #0f172a; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            {{ $tipoPessoa === 'PJ' ? 'Pessoa Jurídica (PJ / Editora)' : 'Pessoa Física (PF)' }}
                                        </td>
                                    </tr>
                                    @if(!empty($razaoSocial))
                                    <tr>
                                        <td style="padding: 12px 20px; color: #64748b; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            Razão Social:
                                        </td>
                                        <td style="padding: 12px 20px; color: #0f172a; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            {{ $razaoSocial }}
                                        </td>
                                    </tr>
                                    @endif
                                    @if(!empty($nomeFantasia))
                                    <tr>
                                        <td style="padding: 12px 20px; color: #64748b; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            Nome Fantasia:
                                        </td>
                                        <td style="padding: 12px 20px; color: #0f172a; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            {{ $nomeFantasia }}
                                        </td>
                                    </tr>
                                    @endif
                                    @if(!empty($cnpj))
                                    <tr>
                                        <td style="padding: 12px 20px; color: #64748b; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            CNPJ:
                                        </td>
                                        <td style="padding: 12px 20px; color: #0f172a; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            {{ $cnpj }}
                                        </td>
                                    </tr>
                                    @endif
                                    @if(!empty($cpf) && empty($cnpj))
                                    <tr>
                                        <td style="padding: 12px 20px; color: #64748b; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            CPF:
                                        </td>
                                        <td style="padding: 12px 20px; color: #0f172a; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            {{ $cpf }}
                                        </td>
                                    </tr>
                                    @endif
                                    @if(!empty($userPhone))
                                    <tr>
                                        <td style="padding: 12px 20px; color: #64748b; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            Telefone / WhatsApp:
                                        </td>
                                        <td style="padding: 12px 20px; color: #0f172a; font-weight: 600; border-bottom: 1px solid #f1f5f9;">
                                            {{ $userPhone }}
                                        </td>
                                    </tr>
                                    @endif
                                    <tr>
                                        <td style="padding: 12px 20px; color: #64748b; font-weight: 600;">
                                            Data do Cadastro:
                                        </td>
                                        <td style="padding: 12px 20px; color: #0f172a; font-weight: 600;">
                                            {{ $createdAt }}
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- CTA Button -->
                            <div style="text-align: center; margin: 32px 0 16px 0;">
                                <a href="{{ $adminUrl }}" 
                                   target="_blank"
                                   style="background: linear-gradient(135deg, #4352AF 0%, #312E81 100%); background-color: #4352AF; color: #ffffff; padding: 15px 32px; text-decoration: none; border-radius: 12px; font-weight: 700; display: inline-block; font-size: 15px; font-family: Arial, sans-serif; box-shadow: 0 4px 14px rgba(67, 82, 175, 0.35); letter-spacing: 0.02em;">
                                    Ver Usuário no Painel Administrativo &rarr;
                                </a>
                            </div>

                            <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 16px 0 0 0; font-family: Arial, sans-serif;">
                                Notificação gerada automaticamente para os administradores da <strong>compositor.top</strong>.
                            </p>

                        </td>
                    </tr>

                    <!-- Footer Oficial compositor.top -->
                    <tr>
                        <td style="background-color: #1e293b; color: #e2e8f0; padding: 32px 30px; text-align: center; border-radius: 0 0 20px 20px;">
                            <p style="font-size: 14px; margin: 0 0 6px 0; color: #f8fafc; font-family: Arial, sans-serif; font-weight: 700;">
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
