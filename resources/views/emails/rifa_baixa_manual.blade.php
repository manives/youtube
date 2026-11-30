<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Pagamento Confirmado - {{ $emailData['rifa_titulo'] ?? 'Rifa' }}</title>

    <style type="text/css">
        @media (prefers-color-scheme: dark) {
            .dark-mode-text { color: #ffffff !important; }
            .dark-mode-bg { background-color: #1a1a1a !important; }
        }

        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
            .mobile-font { font-size: 16px !important; }
            .mobile-logo { max-width: 180px !important; height: auto !important; }
        }

        img {
            -ms-interpolation-mode: bicubic;
            border: 0;
            height: auto;
            line-height: 100%;
            outline: none;
            text-decoration: none;
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif;">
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
                                     title="compositor.top"
                                     width="200"
                                     height="60"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto; border: 0;"
                                     class="mobile-logo">
                            </div>
                            <h1 style="color: #ffffffb5; font-size: 32px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">Pagamento Confirmado</h1>
                            <p style="color: white; font-size: 18px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Rifa: {{ $emailData['rifa_titulo'] ?? 'Rifa' }}</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ explode(' ', trim($emailData['participante_nome']))[0] }}! <span style="font-size: 24px;" role="img" aria-label="comemorando">🎉</span>
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Seu pagamento foi confirmado e seus números estão registrados na rifa!
                            </p>

                            <!-- Resumo do Pagamento -->
                            <div style="background-color: #f8fafc; border: 2px solid #4352AF; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #4352AF; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">Detalhes do Pagamento</div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>ID do Pedido:</strong> {{ $emailData['order_id'] }}
                                </div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Valor Total:</strong> R$ {{ $emailData['valor'] }}
                                </div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Data do Pagamento:</strong> {{ $emailData['paid_at'] }}
                                </div>

                                @if(!empty($emailData['observacoes']))
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Observações:</strong> {{ $emailData['observacoes'] }}
                                </div>
                                @endif
                            </div>

                            <!-- Números Confirmados -->
                            @if(!empty($emailData['numeros']) && is_array($emailData['numeros']))
                            <div style="background-color: #f0fff4; border: 2px solid #48bb78; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #22543d; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">🍀 Números Confirmados</div>
                                
                                <div style="font-size: 18px; color: #22543d; text-align: center; font-family: Arial, sans-serif; line-height: 1.8;">
                                    @foreach($emailData['numeros'] as $numero)
                                        <span style="display: inline-block; background-color: #48bb78; color: white; padding: 8px 16px; border-radius: 8px; margin: 4px; font-weight: 700;">{{ $numero }}</span>
                                    @endforeach
                                </div>
                            </div>
                            @endif

                            <!-- Mensagem de Boa Sorte -->
                            <div style="background-color: #f7fafc; padding: 24px; border-radius: 8px; margin: 32px 0; text-align: center;">
                                <p style="margin: 0; font-size: 18px; color: #4352AF; font-weight: 600; font-family: Arial, sans-serif;">
                                    🍀 Boa sorte no sorteio! 🍀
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

