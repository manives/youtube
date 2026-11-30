<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Atualização Importante - {{ $version->title }}</title>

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
                        <td style="background-color: #4352AF; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <h1 style="color: #ffffffb5; font-size: 28px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">Atualização Importante</h1>
                            <p style="color: white; font-size: 16px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">{{ $version->title }} v{{ $version->version }}</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $user->display_name }}! <span style="font-size: 24px;">👋</span>
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Uma nova versão do documento <strong>{{ $version->title }}</strong> acaba de ser publicada em nossa plataforma.
                            </p>



                            @if($version->summary && strip_tags($version->summary) !== '')
                            <div style="margin-bottom: 30px;">
                                <h3 style="font-size: 16px; font-weight: 700; color: #2d3748; margin: 0 0 12px 0; font-family: Arial, sans-serif;">Resumo das Alterações</h3>
                                <div style="font-size: 15px; color: #4a5568; line-height: 1.6; background-color: #f7fafc; padding: 20px; border-radius: 8px; font-family: Arial, sans-serif;">
                                    {!! $version->summary !!}
                                </div>
                            </div>
                            @endif

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 32px; font-family: Arial, sans-serif;">
                                Para continuar utilizando nossos serviços sem interrupções, pedimos que acesse a plataforma e dê o seu aceite nesta nova versão.
                            </p>

                            <!-- Botão -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="{{ config('app.url') }}/login" 
                                   style="background-color: #4352AF; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 700; padding: 16px 36px; border-radius: 12px; display: inline-block; box-shadow: 0 4px 12px rgba(67, 82, 175, 0.3); font-family: Arial, sans-serif; transition: background-color 0.2s;">
                                    Acessar Plataforma
                                </a>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #718096; margin-bottom: 0; font-family: Arial, sans-serif;">
                                Se tiver alguma dúvida sobre estas alterações, por favor, entre em contato com nosso suporte.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>{{ config('app.name', 'compositor.top') }}</strong></p>
                            <p style="font-size: 14px; margin-bottom: 16px; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} {{ config('app.name', 'compositor.top') }} - Todos os direitos reservados.</p>
                            <p style="font-size: 12px; margin-bottom: 0; color: #a0aec0; font-family: Arial, sans-serif;">Este é um e-mail automático. Por favor, não responda diretamente a esta mensagem.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
