<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Rifa Fechada - {{ $rifa->titulo }}</title>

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
        Rifa {{ $rifa->titulo }} foi fechada! Sorteio em breve!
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
                            <h1 style="color: #ffffffb5; font-size: 32px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">🎉 Rifa Fechada!</h1>
                            <p style="color: white; font-size: 18px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">{{ $rifa->titulo }}</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">

                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ explode(' ', trim($participante->nome))[0] }}! <span style="font-size: 24px;" role="img" aria-label="comemorando">🙏</span>
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Queremos expressar nossa <strong>gratidão</strong> por ter participado da rifa <strong>{{ $rifa->titulo }}</strong>!
                            </p>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Sua participação foi fundamental para o sucesso desta campanha e estamos muito felizes em ter você conosco nesta jornada.
                            </p>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Estamos muito animados com o resultado desta rifa e acreditamos que grandes coisas estão por vir! Cada participante como você faz a diferença e nos enche de esperança. Desejamos que a sorte esteja ao seu lado no sorteio! 🍀
                            </p>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Mantenha o otimismo e continue acompanhando. Boa sorte! 🎊
                            </p>

                            <!-- Informações do Sorteio -->
                            <div style="background-color: #f8fafc; border: 2px solid #4352AF; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #4352AF; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">📅 Próximo Concurso da Loteria Federal</div>
                                
                                <p style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif; text-align: center;">
                                    O sorteio da rifa será realizado no próximo concurso da <strong>Loteria Federal</strong>:
                                </p>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif; text-align: center;">
                                    <strong>Data:</strong> {{ $dataSorteio }}
                                </div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif; text-align: center;">
                                    <strong>A partir das:</strong> {{ $horarioSorteio }}
                                </div>

                                <p style="font-size: 14px; color: #4a5568; margin: 20px 0 0 0; font-family: Arial, sans-serif; text-align: center; font-style: italic;">
                                    Fique atento! O resultado será divulgado logo após o sorteio oficial da Caixa Econômica Federal.
                                </p>
                            </div>

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="{{ route('rifas.show', $rifa->slug) }}"
                                   title="Acessar Rifa {{ $rifa->titulo }}"
                                   style="background-color: #4352AF; color: white; text-decoration: none; font-size: 18px; font-weight: 600; font-family: Arial, sans-serif; display: inline-block; padding: 16px 40px; border-radius: 8px; transition: all 0.3s ease;"
                                   aria-label="Acessar rifa">
                                    Acessar Rifa
                                </a>
                            </div>

                            <!-- Mensagem Final -->
                            <div style="background-color: #f7fafc; padding: 24px; border-radius: 8px; margin: 32px 0; text-align: center;">
                                <p style="margin: 0; font-size: 16px; color: #4352AF; font-weight: 600; font-family: Arial, sans-serif;">
                                    Obrigado por fazer parte desta história!
                                </p>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>compositor.top - Plataforma de Licenciamento de Fonogramas</strong></p>
                            <p style="font-size: 14px; margin-bottom: 16px; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Todos os direitos reservados.</p>
                            <p style="font-size: 12px; margin: 0; color: #a0aec0; font-family: Arial, sans-serif;">Este é um e-mail automático, por favor não responda diretamente.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
