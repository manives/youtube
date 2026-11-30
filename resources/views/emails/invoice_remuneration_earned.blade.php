<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Remuneração Recebida: Serviços Prestados - compositor.top</title>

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
                        <td style="background-color: #059669; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.4); padding: 4px 14px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-family: Arial, sans-serif;">
                                    Prestação de Serviços • Fatura Quitada
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 26px; font-weight: 700; margin: 8px 0; font-family: Arial, sans-serif;">
                                💰🎉 Pagamento Recebido! Serviço Remunerado!
                            </h1>
                            <p style="color: #d1fae5; font-size: 15px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">
                                Sua prestação de serviços foi remunerada com sucesso na plataforma
                            </p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 45px 40px;">
                            <h2 style="font-size: 18px; font-weight: 600; color: #1e293b; margin: 0 0 20px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $userName }}!
                            </h2>

                            <p style="font-size: 15px; line-height: 1.7; color: #475569; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Sua prestação de serviços tem valor! A fatura {{ !empty($invoiceNumber) ? "#{$invoiceNumber}" : '' }} referente a serviços prestados na plataforma foi quitada, e a sua remuneração líquida já foi creditada com segurança na sua carteira digital.
                            </p>

                            <!-- Card Valor em Destaque -->
                            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 14px; padding: 24px; margin: 28px 0; text-align: center;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td align="center">
                                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto;">
                                                <tr>
                                                    <td valign="middle" style="padding-right: 20px; border-right: 2px solid #bbf7d0; text-align: center;">
                                                        <span style="font-size: 40px; line-height: 1; display: block;">💰</span>
                                                    </td>
                                                    <td valign="middle" style="text-align: left; padding-left: 20px;">
                                                        <span style="font-size: 11px; font-weight: 800; color: #166534; text-transform: uppercase; letter-spacing: 1.2px; display: block; margin-bottom: 4px; font-family: Arial, sans-serif;">
                                                            Valor Recebido (Líquido)
                                                        </span>
                                                        <h3 style="font-size: 28px; font-weight: 900; color: #15803d; margin: 0; font-family: Arial, sans-serif;">R$ {{ number_format((float)$amount, 2, ',', '.') }}</h3>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Dados do Serviço e da Fatura -->
                            <div style="background-color: #f8fafc; padding: 18px 24px; border-radius: 12px; margin: 24px 0; border: 1px solid #e2e8f0;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 14px; font-family: Arial, sans-serif;">
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 140px;">Serviço Prestado:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">{{ $serviceDescription }}</td>
                                    </tr>
                                    @if(!empty($invoiceNumber))
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Fatura:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">#{{ $invoiceNumber }}</td>
                                    </tr>
                                    @endif
                                    @if(!empty($musicName))
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Obra Musical:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">{{ $musicName }}</td>
                                    </tr>
                                    @endif
                                    @if(!empty($payerName))
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Pago por:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">{{ $payerName }}</td>
                                    </tr>
                                    @endif
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Status do Saldo:</td>
                                        <td style="padding: 6px 0; color: #059669; font-weight: 700;">Creditado na Carteira</td>
                                    </tr>
                                </table>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #64748b; margin-bottom: 28px; font-family: Arial, sans-serif; text-align: center;">
                                Você pode consultar o detalhamento completo dos seus recebimentos e solicitar saques no seu Extrato Financeiro.
                            </p>

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin-bottom: 8px;">
                                <a href="https://compositor.top/escritorio-virtual/extrato-financeiro" 
                                   style="background-color: #059669; color: #ffffff; padding: 15px 36px; text-decoration: none; border-radius: 12px; font-weight: 700; display: inline-block; font-size: 15px; font-family: Arial, sans-serif; box-shadow: 0 4px 14px rgba(5, 150, 105, 0.25);">
                                    Acessar meu Extrato &rarr;
                                </a>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #1e293b; color: #e2e8f0; padding: 35px 30px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 14px; margin-bottom: 6px; color: #f8fafc; font-family: Arial, sans-serif; font-weight: 700;">compositor.top</p>
                            <p style="font-size: 12px; margin: 0; color: #94a3b8; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Todos os direitos reservados.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
