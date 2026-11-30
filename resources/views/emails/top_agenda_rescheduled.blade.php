<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Roda de Composição Remarcada - compositor.top</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08); overflow: hidden;">
                    <tr>
                        <td style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 40px 35px; text-align: center;">
                            <img src="https://compositor.top/images/logo-branca-250.png" alt="compositor.top" width="180" style="display: block; margin: 0 auto 16px; max-width: 180px;">
                            <h1 style="color: #ffffff; font-size: 22px; font-weight: 700; margin: 0;">
                                🗓️ Nova Data: Roda de Composição
                            </h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 35px 35px 25px;">
                            <h2 style="font-size: 18px; font-weight: 600; color: #1e293b; margin: 0 0 16px 0;">
                                Olá, {{ $recipientName }}!
                            </h2>
                            <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 20px 0;">
                                Informamos que a roda de composição <strong>"{{ $agenda->titulo }}"</strong> (gerenciada por <strong>{{ $gerenteName }}</strong>) foi remarcada para uma nova data e horário.
                            </p>
                            <div style="background-color: #fef3c7; border: 1px solid #fde68a; border-radius: 12px; padding: 20px; margin-bottom: 25px;">
                                <p style="margin: 0 0 8px; color: #92400e; font-size: 14px; font-weight: 700;">
                                    ⏰ Nova Data Marcada:
                                </p>
                                <p style="margin: 0; color: #78350f; font-size: 16px; font-weight: 700;">
                                    {{ $dataHoraFormatada }} ({{ $agenda->duracao_minutos }} min)
                                </p>
                                @if($motivo)
                                <p style="margin: 12px 0 0; color: #92400e; font-size: 13px;">
                                    <strong>Motivo informado:</strong> {{ $motivo }}
                                </p>
                                @endif
                            </div>
                            <div style="text-align: center; margin: 30px 0 20px;">
                                <a href="{{ $agendaUrl }}" style="display: inline-block; background-color: #4f46e5; color: #ffffff; text-decoration: none; font-size: 15px; font-weight: 700; padding: 12px 28px; border-radius: 50px;">
                                    Ver Detalhes em Minhas Agendas
                                </a>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="background-color: #f1f5f9; padding: 20px 35px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                            © {{ date('Y') }} compositor.top
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
