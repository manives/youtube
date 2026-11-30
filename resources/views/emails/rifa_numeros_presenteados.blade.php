<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Números Presenteados - {{ $rifa->titulo }}</title>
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
                        <td style="background: linear-gradient(135deg, #dc3545 0%, #ee5a6f 100%); padding: 40px 20px; text-align: center; border-radius: 16px 16px 0 0;">
                            <img src="https://compositor.top/images/logo-branca-250.png" alt="Logo" style="max-width: 150px; height: auto; margin-bottom: 20px;">
                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 600; margin: 0; font-family: Arial, sans-serif;">
                                🎁 Você Recebeu Números como Presente!
                            </h1>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">

                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ explode(' ', trim($presenteadoNome))[0] }}! <span style="font-size: 24px;" role="img" aria-label="presente">🎉</span>
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Temos uma ótima notícia! Você recebeu números da rifa <strong>{{ $rifa->titulo }}</strong> como presente de <strong>{{ $doadorNome }}</strong>!
                            </p>

                            <!-- Números Presenteados -->
                            <div style="background-color: #fff5f5; border: 2px solid #dc3545; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #dc3545; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">
                                    <i class="fas fa-gift" style="margin-right: 8px;"></i>Números Recebidos
                                </div>
                                
                                <div style="text-align: center; margin-bottom: 20px;">
                                    @foreach($numerosPresenteados as $numero)
                                    <span style="display: inline-block; background-color: #dc3545; color: #ffffff; padding: 10px 20px; margin: 5px; border-radius: 8px; font-size: 18px; font-weight: 600; font-family: Arial, sans-serif;">
                                        {{ $numero }}
                                    </span>
                                    @endforeach
                                </div>
                                
                                <p style="font-size: 14px; color: #718096; text-align: center; margin: 0; font-family: Arial, sans-serif;">
                                    Total: {{ count($numerosPresenteados) }} número(s) presenteado(s)
                                </p>
                            </div>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                <strong>Estes números agora são seus!</strong> Em caso de premiação, você será contatado através do e-mail <strong>{{ $presenteadoEmail }}</strong> ou telefone cadastrado.
                            </p>

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="{{ route('rifas.show', $rifa->slug) }}" style="display: inline-block; background-color: #dc3545; color: #ffffff; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: 600; font-family: Arial, sans-serif;">
                                    Ver Minha Área na Rifa
                                </a>
                            </div>

                            <div style="background-color: #f8fafc; border-left: 4px solid #dc3545; padding: 20px; margin: 32px 0; border-radius: 8px;">
                                <p style="font-size: 14px; line-height: 1.6; color: #4a5568; margin: 0 0 12px 0; font-family: Arial, sans-serif;">
                                    <strong>💡 Como acessar seus números:</strong>
                                </p>
                                <ul style="font-size: 14px; line-height: 1.8; color: #4a5568; margin: 0; padding-left: 20px; font-family: Arial, sans-serif;">
                                    <li style="margin-bottom: 8px;">
                                        <strong>Se você já tem uma conta:</strong> Faça login usando seu e-mail ou telefone. Se não lembrar sua senha, tente usar os últimos 6 dígitos do seu telefone como senha padrão.
                                    </li>
                                    <li style="margin-bottom: 8px;">
                                        <strong>Se você é novo:</strong> Crie uma conta na plataforma usando o mesmo e-mail ou telefone cadastrado no presente. Você poderá definir sua própria senha durante o cadastro.
                                    </li>
                                </ul>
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
                                Este e-mail foi enviado para {{ $presenteadoEmail }} porque você recebeu números como presente na rifa {{ $rifa->titulo }}.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>



            </td>
        </tr>
    </table>
</body>
</html>


