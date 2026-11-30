<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Inclusão no Contrato Recusada</title>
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
                        <td style="background: linear-gradient(135deg, #e11d48 0%, #be123c 100%); padding: 40px; text-align: center;" class="mobile-padding">
                            <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="170" style="display: block; margin: 0 auto 16px; max-width: 170px; height: auto;">
                            <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0; letter-spacing: -0.5px;">Aviso: Inclusão Recusada</h1>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 40px;" class="mobile-padding">
                            <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">
                                Olá, {{ $payment->customer_name ?? $payment->user?->name }}!
                            </h2>

                            <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 20px 0;">
                                Informamos que o participante <strong>{{ $aceite->nome }}</strong> (indicado como <strong>{{ $papelLabel }}</strong>) <strong>recusou formalmente</strong> a inclusão de seus dados no contrato de licenciamento da obra <strong>"{{ $tituloObra }}"</strong>.
                            </p>

                            <!-- Reason Box -->
                            <div style="background-color: #fff1f2; border: 1px solid #fecdd3; border-radius: 16px; padding: 20px; margin-bottom: 24px;">
                                <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #9f1239; margin-bottom: 8px;">
                                    ⚠️ Motivo Informado pelo Participante
                                </div>
                                <div style="font-size: 14px; font-style: italic; color: #be123c; line-height: 1.6; background-color: #ffffff; border-radius: 12px; padding: 14px 16px; border: 1px dashed #f43f5e;">
                                    "{{ $motivoRecusa ?: 'Nenhum motivo adicional especificado.' }}"
                                </div>
                                <div style="font-size: 12px; color: #9f1239; margin-top: 10px;">
                                    Registrado em: {{ $aceite->rejected_at ? $aceite->rejected_at->format('d/m/Y \à\s H:i:s') : now()->format('d/m/Y \à\s H:i:s') }}
                                </div>
                            </div>

                            <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 24px 0;">
                                Por determinação legal e de conformidade da plataforma, a geração dos contratos fica bloqueada até que um novo participante válido seja indicado e dê o seu aceite formal.
                            </p>

                            <!-- Button CTA -->
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="{{ $dashboardUrl }}" style="display: inline-block; background-color: #e11d48; color: #ffffff; text-decoration: none; padding: 16px 36px; border-radius: 14px; font-weight: 800; font-size: 15px; box-shadow: 0 10px 15px -3px rgba(225, 29, 72, 0.3);">
                                    Alterar Dados no Painel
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
