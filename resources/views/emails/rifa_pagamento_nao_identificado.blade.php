<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Pagamento não identificado - {{ $rifaTitulo }}</title>

    <!-- Dark Mode Support -->
    <style type="text/css">
        /* Dark Mode styles */
        @media (prefers-color-scheme: dark) {
            .dark-mode-text { color: #ffffff !important; }
            .dark-mode-bg { background-color: #1a1a1a !important; }
            .dark-mode-border { border-color: #333333 !important; }
        }

        /* Responsive styles */
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
            .mobile-font { font-size: 16px !important; }
            .mobile-logo { max-width: 180px !important; height: auto !important; }
        }

        /* Image optimization */
        img {
            -ms-interpolation-mode: bicubic;
            border: 0;
            height: auto;
            line-height: 100%;
            outline: none;
            text-decoration: none;
        }

        /* Remove automatic highlighting from email clients */
        .no-highlight {
            background-color: transparent !important;
            background: transparent !important;
            background-image: none !important;
            text-decoration: none !important;
            border: none !important;
            box-shadow: none !important;
        }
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

    <!-- Preheader Text (Hidden) -->
    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all; font-family: sans-serif;">
        Pagamento não identificado - seus números foram liberados
    </div>
    <!-- End Preheader Text -->
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">
    <!-- Corpo do e-mail usando tabelas para compatibilidade com Gmail -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <!-- Container principal -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; mso-table-lspace: 0pt; mso-table-rspace: 0pt; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">

                    <!-- Header -->
                    <tr>
                        <td style="background-color: #4352AF; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">

                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top - Plataforma de Licenciamento de Fonogramas"
                                     title="compositor.top"
                                     width="200"
                                     height="60"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto; border: 0; line-height: 100%; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic;"
                                     class="mobile-logo">
                                <!--[if mso]>
                                <div style="color: white; font-size: 28px; font-weight: 700; letter-spacing: 1px; font-family: Arial, sans-serif; text-align: center;">
                                    compositor.top
                                </div>
                                <![endif]-->
                            </div>
                            <h1 style="color: #ffffffb5; font-size: 32px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">Pagamento não identificado</h1>
                            <p style="color: white; font-size: 18px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Rifa: {{ $rifaTitulo }}</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">

                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ explode(' ', trim($participanteNome))[0] }}
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Identificamos que o pagamento do seu pedido na rifa "{{ $rifaTitulo }}" não foi identificado pela plataforma. Por esse motivo, seu pedido foi cancelado e os números que estavam reservados para você foram liberados e voltaram a ficar disponíveis para outros participantes.
                            </p>

                            <!-- Detalhes do Pedido -->
                            <div style="background-color: #f8fafc; border: 2px solid #e53e3e; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #e53e3e; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">Detalhes do Pedido</div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Pedido:</strong> <strong>{{ $orderId ?? 'N/A' }}</strong>
                                </div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Números liberados:</strong> 
                                    @if(!empty($numeros))
                                        <strong>{{ implode(', ', $numeros) }}</strong>
                                    @else
                                        N/A
                                    @endif
                                </div>
                            </div>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Se você ainda deseja participar, por favor refaça a compra pelos canais normais da rifa. Assim que o pagamento é confirmado, seus números são automaticamente garantidos.
                            </p>

                            <!-- Mensagem Final -->
                            <div style="background-color: #f7fafc; padding: 24px; border-radius: 8px; margin: 32px 0; text-align: center;">
                                <p style="margin: 0; font-size: 14px; color: #718096; font-family: Arial, sans-serif;">
                                    Não responda esse e-mail.
                                </p>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>Equipe rifas-<span class="no-highlight" style="background-color: transparent !important; background: transparent !important; background-image: none !important; color: inherit !important;">compositor.top</span></strong></p>
                            <p style="font-size: 14px; margin-bottom: 16px; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} <span class="no-highlight" style="background-color: transparent !important; background: transparent !important; background-image: none !important; color: inherit !important;">compositor.top</span> - Todos os direitos reservados.</p>
                            <p style="font-size: 12px; margin: 0; color: #a0aec0; font-family: Arial, sans-serif;">Este é um e-mail automático, por favor não responda diretamente.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
