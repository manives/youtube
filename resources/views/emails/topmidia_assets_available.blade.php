<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $isFirstGeneration ? 'Suas artes e vídeos oficiais estão prontos! 🎬' : 'Artes e vídeos atualizados! 🚀' }}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">
                    <!-- Header com gradiente TopMídia -->
                    <tr>
                        <td style="background-color: #7c3aed; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #db2777 100%); padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="200" style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.35); border-radius: 30px; padding: 6px 16px; margin-bottom: 14px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; font-family: Arial, sans-serif;">TopMídia Studio</span>
                            </div>
                            @if($isFirstGeneration)
                                <h1 style="color: #ffffff; font-size: 26px; font-weight: 900; margin: 10px 0; line-height: 1.25; font-family: Arial, sans-serif;">Suas Artes e Vídeos Estão Prontos! 🎬</h1>
                                <p style="color: #ffffffd0; font-size: 15px; margin: 0; font-weight: 500; line-height: 1.5; font-family: Arial, sans-serif;">Parabéns! Sua canção agora conta com material audiovisual profissional para você bombar nas redes sociais!</p>
                            @else
                                <h1 style="color: #ffffff; font-size: 26px; font-weight: 900; margin: 10px 0; line-height: 1.25; font-family: Arial, sans-serif;">Materiais de Divulgação Atualizados! 🚀</h1>
                                <p style="color: #ffffffd0; font-size: 15px; margin: 0; font-weight: 500; line-height: 1.5; font-family: Arial, sans-serif;">Novas versões dos vídeos e artes oficiais da sua obra já estão disponíveis pela curadoria!</p>
                            @endif
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 700; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">Olá, {{ $userName }}! 👋</h2>
                            
                            @if($isFirstGeneration)
                                <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                    Temos uma novidade imperdível para a sua carreira musical! A equipe de curadoria do <strong>compositor.top</strong> gerou os materiais audiovisuais e vídeos oficiais para a sua composição <strong>"{{ $musicTrack->title }}"</strong>.
                                </p>
                                <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                    Agora você já pode baixar os vídeos e imagens em alta definição, já personalizados com o seu nome de compositor em destaque, prontos para postar no <strong>Instagram Stories, Reels, TikTok, Feed e YouTube</strong>.
                                </p>
                            @else
                                <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                    Informamos que as artes e vídeos promocionais da sua obra <strong>"{{ $musicTrack->title }}"</strong> foram atualizados pela nossa equipe de curadoria no estúdio <strong>TopMídia</strong>.
                                </p>
                                <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                    As novas versões já estão renderizadas na mais alta qualidade em todos os 4 formatos recomendados para que você continue alavancando a divulgação da sua música nas redes!
                                </p>
                            @endif

                            <!-- Box de Detalhes da Música -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin: 32px 0;">
                                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">
                                    <span style="font-size: 11px; font-weight: 800; color: #7c3aed; text-transform: uppercase; letter-spacing: 1.5px; font-family: Arial, sans-serif;">Obra Musical</span>
                                    <span style="font-size: 11px; font-weight: 700; color: #10b981; background-color: #ecfdf5; border: 1px solid #a7f3d0; padding: 2px 10px; border-radius: 20px; font-family: Arial, sans-serif;">Disponível no TopMídia</span>
                                </div>
                                <h3 style="font-size: 18px; font-weight: 900; color: #1e293b; margin: 6px 0 12px 0; font-family: Arial, sans-serif;">{{ $musicTrack->title }}</h3>
                                <p style="font-size: 14px; color: #64748b; margin: 4px 0; font-family: Arial, sans-serif;"><strong>Gênero:</strong> {{ $musicTrack->category?->name ?? 'Música Brasileira' }}</p>
                                <p style="font-size: 14px; color: #64748b; margin: 4px 0; font-family: Arial, sans-serif;"><strong>Formatos Inclusos:</strong> 1:1 (Feed), 4:5 (Retrato), 9:16 (Stories/Reels) e 16:9 (Vídeo)</p>
                                <p style="font-size: 14px; color: #64748b; margin: 4px 0; font-family: Arial, sans-serif;"><strong>Download em 1 Clique:</strong> Arquivos baixados diretamente um atrás do outro (sem necessidade de ZIP).</p>
                            </div>

                            <!-- Botão de Ação -->
                            <div style="text-align: center; margin: 32px 0 16px 0;">
                                <a href="https://compositor.top/escritorio-virtual/topmidia" style="background-color: #7c3aed; background: linear-gradient(135deg, #7c3aed 0%, #db2777 100%); color: #ffffff; padding: 16px 32px; border-radius: 12px; font-size: 14px; font-weight: 900; text-decoration: none; text-transform: uppercase; letter-spacing: 1px; display: inline-block; box-shadow: 0 4px 14px rgba(124, 58, 237, 0.35); font-family: Arial, sans-serif;">
                                    Acessar TopMídia e Baixar Mídias
                                </a>
                            </div>

                            <p style="font-size: 13px; text-align: center; color: #94a3b8; margin-top: 20px; font-family: Arial, sans-serif;">
                                Você também pode acessar a qualquer momento pelo menu <em>TopMídia</em> no seu Escritório Virtual.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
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
