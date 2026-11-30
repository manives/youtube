<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Geração de Contrato Pendente - compositor.top</title>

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
                        <td style="background-color: #f59e0b; padding: 40px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 20px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="180"
                                     style="display: block; margin: 0 auto; max-width: 180px; height: auto;">
                            </div>
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 10px 0; font-family: Arial, sans-serif;">Atualização do Contrato</h1>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px;">
                            <h2 style="font-size: 18px; font-weight: 600; color: #1e293b; margin: 0 0 20px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $userName }}! <span style="font-size: 20px;">👋</span>
                            </h2>

                            <p style="font-size: 16px; line-height: 1.6; color: #475569; margin-bottom: 20px; font-family: Arial, sans-serif;">
                                Informamos que a geração do contrato de licenciamento da música <strong>"{{ $tituloMusica }}"</strong> encontra-se temporariamente <strong>pendente</strong>.
                            </p>

                            <div style="background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 12px; padding: 20px; margin: 24px 0;">
                                <p style="margin: 0 0 10px 0; font-size: 15px; font-weight: 700; color: #92400e; font-family: Arial, sans-serif;">
                                    Por que o contrato ainda não foi gerado?
                                </p>
                                <p style="font-size: 14px; color: #92400e; font-family: Arial, sans-serif; line-height: 1.5;">
                                    Um ou mais compositores atrelados a esta obra ainda não completaram o cadastro obrigatório (CPF, endereço, etc.) ou não realizaram a assinatura/autorização digital dentro da plataforma.
                                </p>
                            </div>

                            <p style="font-size: 15px; line-height: 1.6; color: #475569; margin-bottom: 30px; font-family: Arial, sans-serif;">
                                O sistema já notificou os compositores pendentes. Assim que eles regularizarem a situação, o contrato será automaticamente gerado e disponibilizado.
@if($isRegistered)
                                Você pode acompanhar o status dos compositores diretamente no seu painel.
@endif
                            </p>

@if(!$isRegistered)
                            <div style="background-color: #f8fafc; border-left: 4px solid #4352AF; padding: 20px; margin: 24px 0;">
                                <p style="margin: 0 0 10px 0; font-size: 15px; font-weight: 700; color: #1e293b; font-family: Arial, sans-serif;">
                                    Ainda não tem conta na plataforma?
                                </p>
                                <p style="font-size: 14px; color: #475569; font-family: Arial, sans-serif; line-height: 1.5; margin: 0;">
                                    Notamos que o e-mail informado no contrato ainda não possui cadastro. Crie sua conta gratuita agora mesmo! Ao se cadastrar com este mesmo e-mail, você terá acesso ao painel para acompanhar os alertas e status deste contrato em tempo real.
                                </p>
                            </div>
@endif

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="{{ $loginUrl }}" 
                                   style="background-color: #4352AF; color: #ffffff; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 4px 10px rgba(67, 82, 175, 0.3);">
                                    {{ $isRegistered ? 'Acompanhar no Painel' : 'Criar Conta Gratuita' }}
                                </a>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #94a3b8; margin-top: 30px; font-family: Arial, sans-serif; text-align: center;">
                                Se você tiver alguma dúvida, nossa equipe de suporte está à disposição para ajudar.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #1e293b; color: #e2e8f0; padding: 30px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 14px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>compositor.top</strong></p>
                            <p style="font-size: 12px; color: #94a3b8; margin: 0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Todos os direitos reservados.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
