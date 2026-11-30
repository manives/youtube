<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Sorteio Realizado - {{ $rifa->titulo }}</title>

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

    <!--[if mso]>
    <noscript>
        <xml>
            <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
            </o:OfficeDocumentSettings>
        </xml>
    </noscript>
    <![endif]-->

    <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all; font-family: sans-serif;">
        Sorteio da rifa {{ $rifa->titulo }} foi realizado!
    </div>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; mso-table-lspace: 0pt; mso-table-rspace: 0pt; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">

                    <!-- Header -->
                    <tr>
                        <td style="background-color: #4352AF; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     title="compositor.top"
                                     width="200"
                                     height="60"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto; border: 0; line-height: 100%; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic;"
                                     class="mobile-logo">
                            </div>
                            <h1 style="color: #ffffff; font-size: 32px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">🎲 Sorteio Realizado!</h1>
                            <p style="color: white; font-size: 18px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">{{ $rifa->titulo }}</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá!
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Temos o prazer de informar que o sorteio da rifa <strong>{{ $rifa->titulo }}</strong> foi realizado!
                            </p>

                            <!-- Resultado do Sorteio -->
                            <div style="background-color: #f8fafc; border: 2px solid #4352AF; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #4352AF; margin-bottom: 20px; font-family: Arial, sans-serif; text-align: center;">📊 Resultado do Sorteio</div>
                                
                                @php
                                    $resultado = $rifa->resultado;
                                    $numeroSorteado = $resultado ? $resultado->numero_sorteado : ($rifa->numero_sorteado ?? 'N/A');
                                    $concursoLoteria = $resultado ? $resultado->concurso_loteria : ($rifa->concurso_loteria ?? 'N/A');
                                    $linkSorteio = $resultado ? $resultado->link_sorteio : ($rifa->link_sorteio ?? null);
                                @endphp

                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Número Sorteado:</strong> {{ $numeroSorteado }}
                                </div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Prêmio:</strong> {{ $rifa->premio }}
                                </div>
                                
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif;">
                                    <strong>Concurso Loteria Federal:</strong> {{ $concursoLoteria }}
                                </div>

                                @if($linkSorteio)
                                <div style="font-size: 16px; color: #2d3748; margin: 12px 0; font-family: Arial, sans-serif; text-align: center;">
                                    <a href="{{ $linkSorteio }}" style="color: #4352AF; text-decoration: underline;">Ver resultado oficial</a>
                                </div>
                                @endif
                            </div>

                            @if($ganhador)
                            <!-- Ganhador -->
                            <div style="background-color: #f0fdf4; border: 2px solid #22c55e; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 20px; font-weight: 600; color: #22c55e; margin-bottom: 16px; font-family: Arial, sans-serif; text-align: center;">🎉 O Ganhador(a) foi:</div>
                                <div style="font-size: 24px; font-weight: 700; color: #2d3748; text-align: center; font-family: Arial, sans-serif;">
                                    <strong>{{ $ganhador->nome }}</strong>
                                </div>
                                @if($linkSorteio)
                                <p style="font-size: 14px; color: #4a5568; margin: 20px 0 0 0; font-family: Arial, sans-serif; text-align: center;">
                                    🎊 <strong>Parabéns ao ganhador(a)!</strong><br>
                                    Confira os detalhes do ganhador e comprove a transparência do sorteio.
                                </p>
                                @endif
                            </div>
                            @else
                            <!-- Aviso -->
                            <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 16px; padding: 30px 20px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #f59e0b; margin-bottom: 16px; font-family: Arial, sans-serif; text-align: center;">⚠️ Aviso</div>
                                <p style="font-size: 16px; color: #2d3748; text-align: center; font-family: Arial, sans-serif;">
                                    O número sorteado foi <strong>{{ $numeroSorteado }}</strong>, mas não temos registro de um comprador para esse número.
                                </p>
                            </div>
                            @endif

                            <!-- Transparência -->
                            <div style="background-color: #f8fafc; padding: 24px; border-radius: 8px; margin: 32px 0;">
                                <div style="font-size: 18px; font-weight: 600; color: #4352AF; margin-bottom: 16px; font-family: Arial, sans-serif;">🔒 Transparência</div>
                                <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 12px; font-family: Arial, sans-serif;">
                                    Este sorteio utiliza como base o resultado oficial da <strong>Loteria Federal</strong>, garantindo transparência e justiça no processo.
                                </p>
                                <ul style="font-size: 16px; line-height: 1.7; color: #4a5568; margin: 0; padding-left: 20px; font-family: Arial, sans-serif;">
                                    <li>✅ Resultado baseado em sorteio oficial</li>
                                    <li>✅ Processo transparente e auditável</li>
                                    <li>✅ Ganhador com compra confirmada</li>
                                </ul>
                            </div>

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="{{ route('rifas.show', $rifa->slug) }}"
                                   title="Ver Resultado do Sorteio"
                                   style="background-color: #4352AF; color: white; text-decoration: none; font-size: 18px; font-weight: 600; font-family: Arial, sans-serif; display: inline-block; padding: 16px 40px; border-radius: 8px; transition: all 0.3s ease;"
                                   aria-label="Ver resultado do sorteio">
                                    Ver Resultado do Sorteio
                                </a>
                            </div>

                            <!-- Mensagem Final -->
                            <div style="background-color: #f7fafc; padding: 24px; border-radius: 8px; margin: 32px 0; text-align: center;">
                                <p style="margin: 0; font-size: 16px; color: #4352AF; font-weight: 600; font-family: Arial, sans-serif;">
                                    Obrigado por ter participado!
                                </p>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>{{ config('app.name') }}</strong></p>
                            <p style="font-size: 14px; margin-bottom: 16px; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} {{ config('app.name') }} - Todos os direitos reservados.</p>
                            <p style="font-size: 12px; margin: 0; color: #a0aec0; font-family: Arial, sans-serif;">Este é um e-mail automático, por favor não responda diretamente.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
