<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Inclusão em Licenciamento de Obra</title>
    <style>
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; color: #1e293b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f1f5f9; padding: 40px 10px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 24px; max-width: 600px; margin: 0 auto; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01); overflow: hidden;">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #4352af 0%, #312e81 100%); padding: 40px; text-align: center;" class="mobile-padding">
                            <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="170" style="display: block; margin: 0 auto 16px; max-width: 170px; height: auto;">
                            <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0; letter-spacing: -0.5px;">Notificação de Licenciamento Musical</h1>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 40px;" class="mobile-padding">
                            <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">
                                Olá, {{ $destinatarioNome }}! 👋
                            </h2>

                            <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 20px 0;">
                                Informamos que você foi adicionado(a) como <strong>{{ $papelLabel }}</strong> no processo de licenciamento musical da plataforma pelo usuário <strong>{{ $nomeLicenciante }}</strong>.
                            </p>

                            <!-- Details Card -->
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; margin-bottom: 24px;">
                                <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 6px;">Obra / Fonograma</div>
                                <div style="font-size: 16px; font-weight: 800; color: #1e293b; margin-bottom: 12px;">🎵 {{ $tituloObra }}</div>
                                
                                <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 6px;">Seu Papel no Contrato</div>
                                <div style="font-size: 14px; font-weight: 700; color: #4352af;">{{ $papelLabel }}</div>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 24px 0;">
                                Para formalizar sua concordância com a inclusão de seus dados neste contrato, acesse a área externa segura através do botão abaixo. <strong>Você poderá ler o documento na íntegra, conferir as cláusulas e dar seu aceite formal ou recusa motivada.</strong>
                            </p>

                            <!-- Button CTA -->
                            <div style="text-align: center; margin: 32px 0;">
                                <a href="{{ $linkAceite }}" style="display: inline-block; background-color: #4352af; color: #ffffff; text-decoration: none; padding: 16px 36px; border-radius: 14px; font-weight: 800; font-size: 15px; letter-spacing: 0.02em; box-shadow: 0 10px 15px -3px rgba(67, 82, 175, 0.3);">
                                    Visualizar Minuta e Responder
                                </a>
                            </div>

                            <div style="background-color: #eff6ff; border-left: 4px solid #3b82f6; padding: 14px 16px; border-radius: 8px; margin-top: 24px;">
                                <p style="font-size: 12px; color: #1e40af; margin: 0; line-height: 1.5;">
                                    🔒 <strong>Acesso Seguro Tokenizado:</strong> Este link é de uso pessoal e intransferível. Após você formalizar o aceite ou a recusa, o link de resposta será automaticamente invalidado para sua proteção jurídica.
                                </p>
                            </div>

                            <p style="font-size: 12px; line-height: 1.5; color: #94a3b8; margin: 30px 0 0 0; text-align: center;">
                                Caso não consiga clicar no botão, copie e cole o link a seguir no seu navegador:<br>
                                <a href="{{ $linkAceite }}" style="color: #4352af; word-break: break-all;">{{ $linkAceite }}</a>
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #0f172a; padding: 24px; text-align: center;">
                            <p style="font-size: 12px; color: #94a3b8; margin: 0;">&copy; {{ date('Y') }} compositor.top / LiberaFácil — Segurança e Gestão de Direitos Autorais.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
