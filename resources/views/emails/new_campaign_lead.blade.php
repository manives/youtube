<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Novo Lead na Campanha! - compositor.top</title>

    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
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
                        <td style="background-color: #4f46e5; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.4); padding: 4px 14px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-family: Arial, sans-serif;">
                                    Campanhas de Divulgação • Captação de Leads
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 26px; font-weight: 700; margin: 8px 0; font-family: Arial, sans-serif;">
                                🎯 Novo Lead Cadastrado!
                            </h1>
                            <p style="color: #e0e7ff; font-size: 15px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Sua campanha está gerando novos cadastros na plataforma</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 45px 40px;">
                            <h2 style="font-size: 18px; font-weight: 600; color: #1e293b; margin: 0 0 20px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $ownerName }}!
                            </h2>

                            <p style="font-size: 15px; line-height: 1.7; color: #475569; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Parabéns! O usuário <strong style="color: #0f172a;">{{ $leadName }}</strong> acabou de concluir o cadastro na plataforma através do link exclusivo da sua campanha de divulgação.
                            </p>

                            <!-- Card Lead em Destaque -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 24px; margin: 28px 0;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td>
                                            <h3 style="font-size: 13px; font-weight: 700; color: #0f172a; margin: 0 0 14px 0; font-family: Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
                                                Informações da Conversão
                                            </h3>
                                            
                                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 14px; font-family: Arial, sans-serif;">
                                                <tr>
                                                    <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 140px;">Novo Lead:</td>
                                                    <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">{{ $leadName }}</td>
                                                </tr>
                                                @if(!empty($leadEmail))
                                                <tr>
                                                    <td style="padding: 6px 0; color: #64748b; font-weight: 600;">E-mail do Lead:</td>
                                                    <td style="padding: 6px 0; color: #475569;">{{ $leadEmail }}</td>
                                                </tr>
                                                @endif
                                                <tr>
                                                    <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Campanha:</td>
                                                    <td style="padding: 6px 0; color: #4f46e5; font-weight: 700;">
                                                        {{ $campaignTitle }} 
                                                        <span style="font-family: monospace; font-size: 12px; background-color: #e0e7ff; color: #4338ca; padding: 2px 8px; border-radius: 6px; margin-left: 6px;">?c={{ $campaignCode }}</span>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Data do Cadastro:</td>
                                                    <td style="padding: 6px 0; color: #475569;">{{ $registeredAt }}</td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #64748b; margin-bottom: 28px; font-family: Arial, sans-serif; text-align: center;">
                                Acompanhe as métricas de visualizações, plays e leads em tempo real no seu painel.
                            </p>

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin-bottom: 8px;">
                                <a href="https://compositor.top/escritorio-virtual/campanhas" 
                                   style="background-color: #4f46e5; color: #ffffff; padding: 15px 36px; text-decoration: none; border-radius: 12px; font-weight: 700; display: inline-block; font-size: 15px; font-family: Arial, sans-serif; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.25);">
                                    Acessar Minhas Campanhas &rarr;
                                </a>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #1e293b; color: #e2e8f0; padding: 35px 30px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 14px; margin-bottom: 6px; color: #f8fafc; font-family: Arial, sans-serif; font-weight: 700;">compositor.top</p>
                            <p style="font-size: 12px; margin: 0; color: #94a3b8; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Gerenciamento de Campanhas de Divulgação.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
