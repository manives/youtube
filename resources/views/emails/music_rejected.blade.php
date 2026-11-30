<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Revisão necessária na sua música</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #ef4444; padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="200" style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <h1 style="color: #ffffff; font-size: 26px; font-weight: 900; margin: 12px 0; font-family: Arial, sans-serif;">Ajuste Necessário ⚠️</h1>
                            <p style="color: #ffffffd0; font-size: 16px; margin: 0; font-weight: 500; font-family: Arial, sans-serif;">Sua obra precisa de revisões para ser publicada</p>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 700; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">Olá, {{ $userName }}!</h2>
                            <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px;">
                                A nossa equipe de curadoria analisou a sua música <strong>"{{ $musicTrack->title }}"</strong> e identificou que ela precisa de alguns ajustes antes de ser aprovada e publicada no catálogo.
                            </p>

                            <!-- Motivo de rejeição -->
                            <div style="background-color: #fef2f2; border: 1px solid #fee2e2; border-left: 4px solid #ef4444; border-radius: 12px; padding: 24px; margin: 32px 0;">
                                <span style="font-size: 11px; font-weight: 800; color: #ef4444; text-transform: uppercase; letter-spacing: 1.5px; display: block; margin-bottom: 8px;">Motivo Indicado pelo Curador:</span>
                                <p style="font-size: 14px; line-height: 1.6; color: #7f1d1d; margin: 0; font-style: italic;">
                                    "{{ $reason }}"
                                </p>
                            </div>

                            <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 20px; margin-bottom: 32px;">
                                <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #92400e;">
                                    <strong>Importante:</strong> Esta decisão <strong>não é definitiva</strong>! Você pode fazer os ajustes indicados nos arquivos de áudio ou nos dados cadastrais e submeter a música novamente para análise, sem custos adicionais.
                                </p>
                            </div>

                            <div style="text-align: center;">
                                <a href="https://compositor.top/escritorio-virtual/musicas/{{ $musicTrack->id }}/editar" style="background-color: #ef4444; color: #ffffff; padding: 16px 32px; border-radius: 12px; font-size: 14px; font-weight: 900; text-decoration: none; text-transform: uppercase; letter-spacing: 1px; display: inline-block; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2);">Fazer Ajustes Agora</a>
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
