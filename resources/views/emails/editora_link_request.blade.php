<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>{{ $headerTitle }} - compositor.top</title>

    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 25px 20px !important; }
            .mobile-logo { max-width: 170px !important; height: auto !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1); overflow: hidden;">
                    
                    <!-- Header Oficial compositor.top -->
                    <tr>
                        <td style="background-color: #4352AF; background: linear-gradient(135deg, #4352AF 0%, #312E81 100%); padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     class="mobile-logo"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.35); padding: 5px 16px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-family: Arial, sans-serif;">
                                    Gestão de Editoração • Solicitação de Vínculo
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 26px; font-weight: 800; margin: 8px 0; font-family: Arial, sans-serif;">
                                {{ $headerTitle }}
                            </h1>
                            <p style="color: #e0e7ff; font-size: 15px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">
                                {{ $headerSubtitle }}
                            </p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 45px 40px;" class="mobile-padding">
                            <h2 style="font-size: 19px; font-weight: 600; color: #1e293b; margin: 0 0 18px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $composerName }}! 👋
                            </h2>

                            <p style="font-size: 15px; line-height: 1.7; color: #475569; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                {!! $introMessage !!}
                            </p>

                            <!-- Card de Detalhes da Solicitação -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 22px 24px; margin: 26px 0;">
                                <h3 style="font-size: 12px; font-weight: 700; color: #4352AF; margin: 0 0 14px 0; font-family: Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
                                    📋 Dados da Solicitação
                                </h3>
                                
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 14px; font-family: Arial, sans-serif;">
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 180px;">Editora Solicitante:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">{{ $editoraName }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Escopo do Vínculo:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">{{ $scopeLabel }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Participação da Editora:</td>
                                        <td style="padding: 6px 0; color: #4352AF; font-weight: 800; font-size: 16px;">{{ $shareFmt }}%</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Participação do Compositor:</td>
                                        <td style="padding: 6px 0; color: #059669; font-weight: 800; font-size: 16px;">{{ $composerShareFmt }}%</td>
                                    </tr>
                                </table>

                                @if(!empty($trackTitles) && count($trackTitles) > 0)
                                    <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid #e2e8f0;">
                                        <span style="font-size: 12px; color: #64748b; font-weight: 700; text-transform: uppercase; display: block; margin-bottom: 8px;">
                                            Obras Solicitadas:
                                        </span>
                                        <ul style="margin: 0; padding-left: 20px; color: #334155; font-size: 13px; line-height: 1.6;">
                                            @foreach($trackTitles as $trackTitle)
                                                <li><strong>{{ $trackTitle }}</strong></li>
                                            @endforeach
                                        </ul>
                                    </div>
                                @endif
                            </div>

                            <!-- Caixa Informativa de Governança -->
                            <div style="background-color: #fffbef; border: 1px solid #fde68a; border-radius: 12px; padding: 16px 20px; margin: 24px 0;">
                                <p style="font-size: 13px; color: #92400e; margin: 0; line-height: 1.6; font-family: Arial, sans-serif;">
                                    🔒 <strong>Segurança & Autonomia:</strong> Esta representação só entra em vigor com a sua autorização expressa. Você tem total autonomia para autorizar ou recusar diretamente no seu painel.
                                </p>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #64748b; margin-bottom: 28px; font-family: Arial, sans-serif; text-align: center;">
                                Acesse seu Escritório Virtual para visualizar todos os detalhes e responder à solicitação:
                            </p>

                            <!-- CTA Button -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0 12px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $actionUrl }}" 
                                           style="background-color: #4352AF; color: #ffffff; padding: 16px 36px; text-decoration: none; border-radius: 12px; font-weight: 700; display: inline-block; font-size: 15px; font-family: Arial, sans-serif; box-shadow: 0 4px 14px rgba(67, 82, 175, 0.35); text-transform: uppercase; letter-spacing: 0.5px;">
                                            Acessar Minhas Editoras e Responder &rarr;
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Footer Oficial compositor.top -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>compositor.top</strong></p>
                            <p style="font-size: 14px; margin-bottom: 0; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Todos os direitos reservados.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
