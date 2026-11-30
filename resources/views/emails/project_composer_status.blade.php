<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $action === 'attached' ? 'Vinculação ao Projeto' : 'Atualização de Vínculo' }} - compositor.top</title>
    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #EFF3F9; -webkit-text-size-adjust: 100%;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background-color: {{ $action === 'attached' ? '#4352AF' : '#475569' }}; background: linear-gradient(135deg, {{ $action === 'attached' ? '#4352AF 0%, #312E81 100%' : '#475569 0%, #334155 100%' }}); padding: 50px 40px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 24px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="200"
                                     style="display: block; margin: 0 auto; max-width: 200px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.35); padding: 6px 16px; border-radius: 30px; margin-bottom: 14px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; font-family: Arial, sans-serif;">
                                    Projetos Musicais • Vitrine Oficial
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 26px; font-weight: 900; margin: 10px 0; line-height: 1.25; font-family: Arial, sans-serif;">
                                @if($action === 'attached')
                                    🎉 Você foi Vinculado ao Projeto!
                                @else
                                    ℹ️ Atualização de Vínculo do Projeto
                                @endif
                            </h1>
                            <p style="color: #ffffffd0; font-size: 15px; margin: 0; font-weight: 500; font-family: Arial, sans-serif;">
                                {{ $projectName }}
                            </p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <h2 style="font-size: 20px; font-weight: 700; color: #2d3748; margin: 0 0 24px 0; font-family: Arial, sans-serif;">
                                Olá, {{ $composerName }}! 👋
                            </h2>

                            @if($action === 'attached')
                                <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                    Temos uma excelente notícia! Você acaba de ser oficialmente <strong>vinculado ao projeto musical "{{ $projectName }}"</strong> na plataforma <strong>compositor.top</strong>.
                                </p>

                                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin: 32px 0;">
                                    <h3 style="font-size: 12px; font-weight: 800; color: #4352AF; margin: 0 0 12px 0; text-transform: uppercase; letter-spacing: 1.5px; font-family: Arial, sans-serif;">
                                        Benefícios do Vínculo:
                                    </h3>
                                    <ul style="margin: 0; padding-left: 20px; color: #4a5568; font-size: 14px; line-height: 1.8; font-family: Arial, sans-serif;">
                                        <li>Suas obras musicais elegíveis poderão ser destacadas na vitrine virtual do projeto.</li>
                                        <li>Maior alcance e visibilidade para investidores, intérpretes e produtores musicais.</li>
                                        <li>Acesso direto ao catálogo integrado com licenciamento ágil e seguro.</li>
                                    </ul>
                                </div>

                                <div style="text-align: center; margin: 32px 0 20px 0;">
                                    <a href="{{ $projectUrl }}"
                                       style="display: inline-block; background-color: #4352AF; color: #ffffff; font-size: 14px; font-weight: 900; text-decoration: none; padding: 16px 32px; border-radius: 12px; text-transform: uppercase; letter-spacing: 1px; box-shadow: 0 4px 14px rgba(67, 82, 175, 0.35); font-family: Arial, sans-serif;">
                                        Acessar Página do Projeto →
                                    </a>
                                </div>
                            @else
                                <p style="font-size: 16px; line-height: 1.7; color: #4a5568; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                    Informamos que seu vínculo com o projeto musical <strong>"{{ $projectName }}"</strong> foi descontinuado pela administração do projeto.
                                </p>

                                <p style="font-size: 15px; line-height: 1.6; color: #64748b; margin-bottom: 24px; font-family: Arial, sans-serif;">
                                    Suas obras e dados continuam totalmente seguros e disponíveis em sua conta normal na compositor.top.
                                </p>

                                <div style="text-align: center; margin: 32px 0 20px 0;">
                                    <a href="{{ config('app.url', 'https://compositor.top') }}/escritorio-virtual"
                                       style="display: inline-block; background-color: #475569; color: #ffffff; font-size: 14px; font-weight: 900; text-decoration: none; padding: 16px 32px; border-radius: 12px; text-transform: uppercase; letter-spacing: 1px; font-family: Arial, sans-serif;">
                                        Acessar Meu Escritório Virtual
                                    </a>
                                </div>
                            @endif

                            <p style="font-size: 13px; line-height: 1.6; color: #94a3b8; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-family: Arial, sans-serif;">
                                Se tiver qualquer dúvida, entre em contato com o suporte oficial da compositor.top.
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
