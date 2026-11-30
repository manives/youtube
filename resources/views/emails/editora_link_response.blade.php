<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>{{ $isAccepted ? 'Vínculo Autorizado' : 'Solicitação Recusada' }} - compositor.top</title>

    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 25px 20px !important; }
            .mobile-logo { max-width: 170px !important; height: auto !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1); overflow: hidden;">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background-color: {{ $isAccepted ? '#059669' : '#dc2626' }}; background: linear-gradient(135deg, {{ $isAccepted ? '#059669 0%, #065f46 100%' : '#dc2626 0%, #991b1b 100%' }}); padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     class="mobile-logo"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.35); padding: 5px 16px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-family: Arial, sans-serif;">
                                    Gestão de Editoração • {{ $isAccepted ? 'Vínculo Aprovado' : 'Solicitação Recusada' }}
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 26px; font-weight: 800; margin: 8px 0; font-family: Arial, sans-serif;">
                                {{ $isAccepted ? '🎉 Vínculo Autorizado!' : '❌ Solicitação de Vínculo Recusada' }}
                            </h1>
                            <p style="color: {{ $isAccepted ? '#d1fae5' : '#fee2e2' }}; font-size: 15px; margin: 0; font-weight: 400; font-family: Arial, sans-serif;">
                                {{ $isAccepted ? 'O compositor aprovou a sua solicitação de representação' : 'O compositor optou por não autorizar o vínculo no momento' }}
                            </p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 45px 40px;" class="mobile-padding">
                            <h2 style="font-size: 19px; font-weight: 600; color: #1e293b; margin: 0 0 18px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $editoraName }}!
                            </h2>

                            @if($isAccepted)
                                <p style="font-size: 15px; line-height: 1.7; color: #475569; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                    Temos uma ótima notícia! O compositor <strong style="color: #0f172a;">{{ $composerName }}</strong> acaba de <strong>autorizar</strong> a sua solicitação de vínculo com participação de <strong>{{ $shareFmt }}%</strong> nos licenciamentos.
                                </p>
                            @else
                                <p style="font-size: 15px; line-height: 1.7; color: #475569; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                    Informamos que o compositor <strong style="color: #0f172a;">{{ $composerName }}</strong> optou por recusar a solicitação de vínculo enviada.
                                </p>
                            @endif

                            <!-- Card de Detalhes -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 22px 24px; margin: 26px 0;">
                                <h3 style="font-size: 12px; font-weight: 700; color: #0f172a; margin: 0 0 14px 0; font-family: Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
                                    📋 Resumo do Vínculo
                                </h3>
                                
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 14px; font-family: Arial, sans-serif;">
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 170px;">Compositor:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">{{ $composerName }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Escopo:</td>
                                        <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">{{ $scopeDescription }}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Participação da Editora:</td>
                                        <td style="padding: 6px 0; color: {{ $isAccepted ? '#059669' : '#64748b' }}; font-weight: 800; font-size: 15px;">{{ $shareFmt }}%</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Status:</td>
                                        <td style="padding: 6px 0;">
                                            @if($isAccepted)
                                                <span style="display: inline-block; background-color: #ecfdf5; color: #047857; font-weight: 700; font-size: 12px; padding: 3px 10px; border-radius: 12px; border: 1px solid #a7f3d0;">
                                                    ● Autorizado / Ativo
                                                </span>
                                            @else
                                                <span style="display: inline-block; background-color: #fef2f2; color: #b91c1c; font-weight: 700; font-size: 12px; padding: 3px 10px; border-radius: 12px; border: 1px solid #fecaca;">
                                                    ● Recusado
                                                </span>
                                            @endif
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #64748b; margin-bottom: 28px; font-family: Arial, sans-serif; text-align: center;">
                                Você pode acompanhar e gerenciar seus compositores e obras vinculadas no painel da sua editora:
                            </p>

                            <!-- CTA Button -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0 12px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $actionUrl }}" 
                                           style="background-color: {{ $isAccepted ? '#059669' : '#4352AF' }}; color: #ffffff; padding: 16px 36px; text-decoration: none; border-radius: 12px; font-weight: 700; display: inline-block; font-size: 15px; font-family: Arial, sans-serif; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.15); text-transform: uppercase; letter-spacing: 0.5px;">
                                            Acessar Painel da Editora &rarr;
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Footer Oficial compositor.top -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>compositor.top</strong></p>
                            <p style="font-size: 14px; margin-bottom: 0; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Todos os direitos reservados.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
