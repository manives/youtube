<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sua música foi aprovada! 🎉</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #1bcc00; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="200" style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <h1 style="color: #ffffff; font-size: 28px; font-weight: 900; margin: 12px 0; font-family: Arial, sans-serif;">Sua Música foi Aprovada! 🎉</h1>
                            <p style="color: #ffffffd0; font-size: 16px; margin: 0; font-weight: 500; font-family: Arial, sans-serif;">Ela já está publicada e disponível no catálogo público!</p>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 700; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">Olá, {{ $userName }}!</h2>
                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px;">
                                Temos ótimas notícias! A nossa equipe de curadoria analisou a sua obra e ela foi <strong>aprovada com sucesso</strong>!
                            </p>
                            
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin: 32px 0;">
                                <span style="font-size: 11px; font-weight: 800; color: #1bcc00; text-transform: uppercase; letter-spacing: 1.5px; display: block; margin-bottom: 8px;">Detalhes da Obra</span>
                                <h3 style="font-size: 18px; font-weight: 900; color: #1e293b; margin: 6px 0 12px 0;">{{ $musicTrack->title }}</h3>
                                <p style="font-size: 14px; color: #64748b; margin: 4px 0;"><strong>Tipo:</strong> {{ $musicTrack->track_type === 'pre-guia' ? 'Pré-Guia' : 'Guia Produzida' }}</p>
                                <p style="font-size: 14px; color: #64748b; margin: 4px 0;"><strong>Status:</strong> Publicada</p>
                            </div>

                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 32px;">
                                Agora ela já está visível para produtores e artistas parceiros da plataforma. Desejamos muito sucesso com a sua composição!
                            </p>

                            <div style="text-align: center;">
                                <a href="https://compositor.top/escritorio-virtual" style="background-color: #1bcc00; color: #ffffff; padding: 16px 32px; border-radius: 12px; font-size: 14px; font-weight: 900; text-decoration: none; text-transform: uppercase; letter-spacing: 1px; display: inline-block; box-shadow: 0 4px 12px rgba(27, 204, 0, 0.2);">Acessar Painel</a>
                            </div>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #2d3748; color: #e2e8f0; padding: 40px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 16px; margin-bottom: 8px; color: #e2e8f0; font-family: Arial, sans-serif;"><strong>compositor.top</strong></p>
                            <p style="font-size: 14px; margin-bottom: 16px; color: #cbd5e0; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Todos os direitos reservados.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
