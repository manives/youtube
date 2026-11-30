<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Aceite Formal Confirmado</title>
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
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 24px; max-width: 600px; margin: 0 auto; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); overflow: hidden;">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #059669 0%, #047857 100%); padding: 40px; text-align: center;" class="mobile-padding">
                            <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="170" style="display: block; margin: 0 auto 16px; max-width: 170px; height: auto;">
                            <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0; letter-spacing: -0.5px;">Aceite Formal Confirmado! 🎉</h1>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 40px;" class="mobile-padding">
                            <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">
                                Olá, {{ $payment->customer_name ?? $payment->user?->name }}!
                            </h2>

                            <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 20px 0;">
                                Temos ótimas notícias! O participante <strong>{{ $aceite->nome }}</strong> ({{ $papelLabel }}) concluiu a leitura da minuta e <strong>deu o aceite formal</strong> para ser incluído no contrato de licenciamento da obra <strong>"{{ $tituloObra }}"</strong>.
                            </p>

                            <!-- Audit Trail Box -->
                            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 16px; padding: 20px; margin-bottom: 24px;">
                                <div style="font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #166534; margin-bottom: 12px;">
                                    🛡️ Trilha Jurídica do Aceite Registrada
                                </div>
                                <table width="100%" cellpadding="4" cellspacing="0" style="font-size: 13px; color: #15803d;">
                                    <tr>
                                        <td width="35%" style="font-weight: 700;">Participante:</td>
                                        <td>{{ $aceite->nome }} ({{ $papelLabel }})</td>
                                    </tr>
                                    <tr>
                                        <td style="font-weight: 700;">Data e Hora:</td>
                                        <td>{{ $aceite->accepted_at ? $aceite->accepted_at->format('d/m/Y \à\s H:i:s') : now()->format('d/m/Y \à\s H:i:s') }}</td>
                                    </tr>
                                    <tr>
                                        <td style="font-weight: 700;">Endereço IP:</td>
                                        <td>{{ $aceite->ip_address ?: 'Registrado em auditoria' }}</td>
                                    </tr>
                                    <tr>
                                        <td style="font-weight: 700;">Hash Criptográfico:</td>
                                        <td style="font-family: monospace; font-size: 11px; word-break: break-all;">{{ $aceite->hash_aceite }}</td>
                                    </tr>
                                </table>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 24px 0;">
                                Se todos os participantes (responsável e artista) já confirmaram o aceite, o botão de <strong>Gerar Contratos</strong> agora estará habilitado em seu painel de licenciamento.
                            </p>

                            <!-- Button CTA -->
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="{{ $dashboardUrl }}" style="display: inline-block; background-color: #059669; color: #ffffff; text-decoration: none; padding: 16px 36px; border-radius: 14px; font-weight: 800; font-size: 15px; box-shadow: 0 10px 15px -3px rgba(5, 150, 105, 0.3);">
                                    Acessar Licenciamento no Painel
                                </a>
                            </div>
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
