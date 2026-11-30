<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Comprovante de Operação Jurídica - compositor.top</title>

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
                        <td style="background-color: {{ $operationType === 'revogacao' ? '#ef4444' : '#4352AF' }}; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <h1 style="color: #ffffffb5; font-size: 28px; font-weight: 700; margin: 12px 0; font-family: Arial, sans-serif;">
                                @if($operationType === 'autorizacao')
                                    Autorização Concedida
                                @elseif($operationType === 'revogacao')
                                    Revogação de Mandato
                                @else
                                    Alteração de Poderes
                                @endif
                            </h1>
                            <p style="color: white; font-size: 16px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">Comprovante de Operação Jurídica</p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 600; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $data['user_name'] }}! <span style="font-size: 24px;">👋</span>
                            </h2>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                Confirmamos que a operação jurídica de representação digital foi realizada com sucesso na plataforma <strong>{{ $data['platform_name'] }}</strong>.
                            </p>

                            <!-- Tabela de detalhes -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 25px; margin: 32px 0;">
                                <h3 style="font-size: 14px; font-weight: 900; color: #64748b; text-transform: uppercase; margin: 0 0 16px 0; letter-spacing: 1px;">Detalhes do Mandato</h3>
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #718096; width: 40%;"><strong>Tipo de Operação:</strong></td>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #2d3748;">
                                            @if($operationType === 'autorizacao')
                                                Autorização concedida
                                            @elseif($operationType === 'revogacao')
                                                Revogação realizada
                                            @else
                                                Alteração de poderes
                                            @endif
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #718096;"><strong>Data/Hora:</strong></td>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #2d3748;">{{ $data['date'] }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #718096;"><strong>ID do Mandato:</strong></td>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #2d3748;">{{ $data['mandato_id'] }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #718096;"><strong>IP Utilizado:</strong></td>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #2d3748;">{{ $data['ip'] }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #718096;"><strong>Dispositivo:</strong></td>
                                        <td style="padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; color: #2d3748; font-size: 12px;">{{ $data['device'] }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0; font-size: 14px; color: #718096; vertical-align: top; padding-top: 12px;"><strong>Hash do Documento:</strong></td>
                                        <td style="padding: 8px 0; font-size: 12px; color: #22c55e; font-family: monospace; word-break: break-all; padding-top: 12px; font-weight: bold;">{{ $data['hash'] }}</td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Resumo dos poderes -->
                            <div style="background-color: #fffaf0; padding: 24px; border-radius: 12px; margin: 32px 0; border-left: 4px solid #ed8936;">
                                <p style="margin: 0; font-size: 14px; color: #744210; font-family: Arial, sans-serif; line-height: 1.6;">
                                    <strong>Resumo dos poderes:</strong> {{ $data['powers_summary'] }}
                                </p>
                            </div>

                            <!-- Botão de Download/Visualizar -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="{{ $data['document_url'] }}" 
                                   target="_blank"
                                   style="background-color: {{ $operationType === 'revogacao' ? '#ef4444' : '#4352AF' }}; color: #ffffff; padding: 16px 32px; font-size: 14px; font-weight: bold; text-decoration: none; border-radius: 12px; display: inline-block; box-shadow: 0 4px 10px rgba(67, 82, 175, 0.2);">
                                    Visualizar Documento Assinado (PDF)
                                </a>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>{{ $data['platform_name'] }}</strong></p>
                            <p style="font-size: 14px; margin-bottom: 16px; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} {{ $data['platform_name'] }} - Todos os direitos reservados.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
