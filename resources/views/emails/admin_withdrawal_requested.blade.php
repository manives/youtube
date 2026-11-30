<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>[Admin] Nova Solicitação de Saque - compositor.top</title>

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
                        <td style="background-color: #0f172a; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.4); padding: 4px 12px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #f59e0b; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-family: Arial, sans-serif;">Aviso Administrativo • Financeiro</span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 26px; font-weight: 700; margin: 8px 0; font-family: Arial, sans-serif;">Nova Solicitação de Saque 💸</h1>
                            <p style="color: #94a3b8; font-size: 15px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Um usuário solicitou a retirada de saldo da carteira</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 45px 40px;">
                            <h2 style="font-size: 18px; font-weight: 600; color: #1e293b; margin: 0 0 20px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $admin->name }}!
                            </h2>

                            <p style="font-size: 15px; line-height: 1.7; color: #475569; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                O usuário <strong style="color: #0f172a;">{{ $requester->nome_artistico ?: $requester->name }}</strong> acabou de registrar uma nova solicitação de saque na plataforma no valor de <strong style="color: #059669; font-size: 16px;">{{ $amountFormatted }}</strong>.
                            </p>

                            <!-- Detalhes do Saque -->
                            <div style="background-color: #f8fafc; padding: 24px; border-radius: 14px; margin: 28px 0; border: 1px solid #e2e8f0;">
                                <h3 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0; font-family: Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">
                                    Dados da Solicitação
                                </h3>
                                
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 14px; font-family: Arial, sans-serif;">
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 140px;">Solicitante:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">{{ $requester->name }} (ID #{{ $requester->id }})</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">E-mail:</td>
                                        <td style="padding: 6px 0; color: #475569;">{{ $requester->email }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Perfil Principal:</td>
                                        <td style="padding: 6px 0; color: #475569; font-weight: 600;">{{ $requesterRole }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Valor Solicitado:</td>
                                        <td style="padding: 6px 0; color: #059669; font-weight: 800; font-size: 16px;">{{ $amountFormatted }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Banco / Tipo:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">{{ $bankName }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Chave PIX / Conta:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 700; word-break: break-all;">{{ $bankAccount }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Data e Hora:</td>
                                        <td style="padding: 6px 0; color: #475569;">{{ $requestedAt }}</td>
                                    </tr>
                                </table>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #64748b; margin-bottom: 28px; font-family: Arial, sans-serif; text-align: center;">
                                Acesse o módulo financeiro administrativo para auditar e efetivar a transferência.
                            </p>
                            
                            <!-- Botão CTA -->
                            <div style="text-align: center; margin-bottom: 8px;">
                                <a href="https://compositor.top/admin/financeiro/saques" 
                                   style="background-color: #0f172a; color: #ffffff; padding: 15px 36px; text-decoration: none; border-radius: 12px; font-weight: 700; display: inline-block; font-size: 15px; font-family: Arial, sans-serif; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.25);">
                                    Acessar Gestão de Saques &rarr;
                                </a>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #1e293b; color: #e2e8f0; padding: 35px 30px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 14px; margin-bottom: 6px; color: #f8fafc; font-family: Arial, sans-serif; font-weight: 700;">compositor.top</p>
                            <p style="font-size: 12px; margin: 0; color: #94a3b8; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Painel Administrativo de Notificações.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
