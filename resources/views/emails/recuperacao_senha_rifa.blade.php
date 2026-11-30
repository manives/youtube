<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Recuperação de Senha - {{ $rifa->titulo }}</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
            background-color: #EFF3F9;
        }
        .mobile-width {
            width: 100% !important;
            max-width: 600px !important;
        }
        @media only screen and (max-width: 600px) {
            .mobile-width {
                width: 100% !important;
            }
        }
    </style>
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
                        <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center; border-radius: 16px 16px 0 0;">
                            <img src="https://compositor.top/images/logo-branca-250.png" alt="Logo" style="max-width: 150px; height: auto; margin-bottom: 20px;">
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 600; margin: 0; font-family: Arial, sans-serif;">
                                🔐 Recuperação de Senha
                            </h1>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">

                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ explode(' ', trim($participante->nome))[0] }}!
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Recebemos uma solicitação para redefinir a senha da sua conta na rifa <strong>{{ $rifa->titulo }}</strong>.
                            </p>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Clique no botão abaixo para criar uma nova senha:
                            </p>

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="{{ $resetUrl }}" style="display: inline-block; background-color: #667eea; color: #ffffff; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: 600; font-family: Arial, sans-serif;">
                                    Redefinir Senha
                                </a>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #718096; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Ou copie e cole o link abaixo no seu navegador:
                            </p>

                            <p style="font-size: 12px; line-height: 1.6; color: #a0aec0; word-break: break-all; margin-bottom: 24px; font-family: Arial, sans-serif; background-color: #f7fafc; padding: 12px; border-radius: 6px;">
                                {{ $resetUrl }}
                            </p>

                            <div style="background-color: #fff5f5; border-left: 4px solid #fc8181; padding: 20px; margin: 32px 0; border-radius: 8px;">
                                <p style="font-size: 14px; line-height: 1.6; color: #742a2a; margin: 0; font-family: Arial, sans-serif;">
                                    <strong>⚠️ Importante:</strong> Este link expira em 24 horas. Se você não solicitou a recuperação de senha, ignore este e-mail.
                                </p>
                            </div>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 30px 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 14px; color: #718096; margin: 0 0 10px 0; font-family: Arial, sans-serif;">
                                Obrigado por participar!<br>
                                <strong style="color: #2d3748;">{{ config('app.name') }}</strong>
                            </p>
                            <p style="font-size: 12px; color: #a0aec0; margin: 0; font-family: Arial, sans-serif;">
                                Este e-mail foi enviado para {{ $participante->email }} porque você solicitou a recuperação de senha na rifa {{ $rifa->titulo }}.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>

<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Recuperação de Senha - {{ $rifa->titulo }}</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
            background-color: #EFF3F9;
        }
        .mobile-width {
            width: 100% !important;
            max-width: 600px !important;
        }
        @media only screen and (max-width: 600px) {
            .mobile-width {
                width: 100% !important;
            }
        }
    </style>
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
                        <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center; border-radius: 16px 16px 0 0;">
                            <img src="https://compositor.top/images/logo-branca-250.png" alt="Logo" style="max-width: 150px; height: auto; margin-bottom: 20px;">
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 600; margin: 0; font-family: Arial, sans-serif;">
                                🔐 Recuperação de Senha
                            </h1>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">

                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ explode(' ', trim($participante->nome))[0] }}!
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Recebemos uma solicitação para redefinir a senha da sua conta na rifa <strong>{{ $rifa->titulo }}</strong>.
                            </p>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Clique no botão abaixo para criar uma nova senha:
                            </p>

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="{{ $resetUrl }}" style="display: inline-block; background-color: #667eea; color: #ffffff; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: 600; font-family: Arial, sans-serif;">
                                    Redefinir Senha
                                </a>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #718096; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Ou copie e cole o link abaixo no seu navegador:
                            </p>

                            <p style="font-size: 12px; line-height: 1.6; color: #a0aec0; word-break: break-all; margin-bottom: 24px; font-family: Arial, sans-serif; background-color: #f7fafc; padding: 12px; border-radius: 6px;">
                                {{ $resetUrl }}
                            </p>

                            <div style="background-color: #fff5f5; border-left: 4px solid #fc8181; padding: 20px; margin: 32px 0; border-radius: 8px;">
                                <p style="font-size: 14px; line-height: 1.6; color: #742a2a; margin: 0; font-family: Arial, sans-serif;">
                                    <strong>⚠️ Importante:</strong> Este link expira em 24 horas. Se você não solicitou a recuperação de senha, ignore este e-mail.
                                </p>
                            </div>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 30px 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 14px; color: #718096; margin: 0 0 10px 0; font-family: Arial, sans-serif;">
                                Obrigado por participar!<br>
                                <strong style="color: #2d3748;">{{ config('app.name') }}</strong>
                            </p>
                            <p style="font-size: 12px; color: #a0aec0; margin: 0; font-family: Arial, sans-serif;">
                                Este e-mail foi enviado para {{ $participante->email }} porque você solicitou a recuperação de senha na rifa {{ $rifa->titulo }}.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>

