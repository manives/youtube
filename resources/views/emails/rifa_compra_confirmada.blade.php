<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Comprovante de Compra - {{ $rifa->titulo }}</title>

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
        Sua compra na rifa {{ $rifa->titulo }} foi confirmada!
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
                            <h1 style="color: #ffffffb5; font-size: 32px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">Comprovante de Compra</h1>
                            <p style="color: white; font-size: 18px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Rifa: {{ $rifa->titulo }}</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">

                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ explode(' ', trim($participante->nome))[0] }}! <span style="font-size: 24px;" role="img" aria-label="comemorando">🎉</span>
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Sua compra foi confirmada e seus números estão registrados na rifa!
                            </p>

                            <!-- Resumo da Compra -->
                            <div style="background-color: #f8fafc; border: 2px solid #4352AF; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #4352AF; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">Detalhes da Compra</div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>ID do Pedido:</strong> {{ $rifaPayment->reference_id }}
                                </div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Valor Total:</strong> R$ {{ number_format($rifaPayment->amount, 2, ',', '.') }}
                                </div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Data:</strong> {{ isset($rifaPayment->paid_at) && $rifaPayment->paid_at ? \Carbon\Carbon::parse($rifaPayment->paid_at)->format('d/m/Y H:i:s') : \Carbon\Carbon::parse($rifaPayment->created_at)->format('d/m/Y H:i:s') }}
                                </div>
                            </div>

                            <!-- Números Adquiridos -->
                            <div style="background-color: #f0fff4; border: 2px solid #48bb78; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #22543d; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">🍀 Números Adquiridos</div>
                                
                                <div style="font-size: 18px; color: #22543d; text-align: center; font-family: Arial, sans-serif; line-height: 1.8;">
                                    @php
                                        $numeros = is_array($rifaPayment->numeros_selecionados) 
                                            ? $rifaPayment->numeros_selecionados 
                                            : json_decode($rifaPayment->numeros_selecionados, true);
                                    @endphp
                                    @foreach($numeros as $numero)
                                        <span style="display: inline-block; background-color: #48bb78; color: white; padding: 8px 16px; border-radius: 8px; margin: 4px; font-weight: 700;">{{ $numero }}</span>
                                    @endforeach
                                </div>
                            </div>

                            @php
                                $endereco = is_array($rifaPayment->endereco_entrega) 
                                    ? $rifaPayment->endereco_entrega 
                                    : json_decode($rifaPayment->endereco_entrega, true);
                            @endphp
                            @if($endereco && isset($endereco['cep']))
                            <!-- Endereço de Entrega -->
                            <div style="background-color: #fef5e7; border: 2px solid #f39c12; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #784212; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">📦 Endereço de Entrega</div>
                                
                                <div style="font-size: 16px; color: #784212; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>CEP:</strong> {{ $endereco['cep'] ?? '-' }}
                                </div>
                                
                                <div style="font-size: 16px; color: #784212; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Endereço:</strong> {{ ($endereco['logradouro'] ?? '') }}, {{ ($endereco['numero'] ?? '') }}
                                </div>
                                
                                <div style="font-size: 16px; color: #784212; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Bairro:</strong> {{ $endereco['bairro'] ?? '-' }}
                                </div>
                                
                                <div style="font-size: 16px; color: #784212; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Cidade/UF:</strong> {{ ($endereco['cidade'] ?? '') }}/{{ ($endereco['uf'] ?? '') }}
                                </div>
                            </div>
@endif

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="{{ route('rifas.show', $rifa->slug) }}"
                                   title="Ver Rifa {{ $rifa->titulo }}"
                                   style="background-color: #4352AF; color: white; text-decoration: none; font-size: 18px; font-weight: 600; font-family: Arial, sans-serif; display: inline-block; padding: 16px 40px; border-radius: 8px; transition: all 0.3s ease;"
                                   aria-label="Ver detalhes da rifa">
                                    Ver Minha Área na Rifa
                                </a>
                            </div>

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