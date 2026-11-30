<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Faltam apenas {{ $remainingPercentage }}% para você se tornar um {{ $roleTitle ?? 'Compositor TOP' }}!</title>

    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
            .mobile-stack { display: block !important; width: 100% !important; box-sizing: border-box !important; }
            .mobile-text-center { text-align: center !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; mso-table-lspace: 0pt; mso-table-rspace: 0pt; background-color: #EFF3F9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #4352AF 0%, #312E81 100%); background-color: #4352AF; padding: 40px 30px; text-align: center; border-radius: 16px 16px 0 0;" class="mobile-padding">
                            <div style="margin-bottom: 20px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="190"
                                     style="display: block; margin: 0 auto; max-width: 190px; height: auto;">
                            </div>
                            
                            <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.18); border: 1px solid rgba(255, 255, 255, 0.35); padding: 5px 16px; border-radius: 20px; margin-bottom: 14px;">
                                <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-family: Arial, sans-serif;">
                                    ⭐ Esteira de Aptidão Operacional
                                </span>
                            </div>

                            <h1 style="color: #ffffff; font-size: 24px; font-weight: 800; margin: 6px 0 10px 0; line-height: 1.3;">
                                Faltam apenas {{ $remainingPercentage }}% para você se tornar um {{ $roleTitle ?? 'Compositor TOP' }}!
                            </h1>
                            <p style="color: #c7d2fe; font-size: 14px; margin: 0; font-weight: 400; line-height: 1.5;">
                                Acompanhe o progresso da sua esteira e desbloqueie todas as oportunidades
                            </p>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 35px 30px;" class="mobile-padding">
                            
                            <!-- Saudação -->
                            <p style="font-size: 16px; font-weight: 700; color: #1e293b; margin: 0 0 14px 0;">
                                Olá, {{ $userName }}!
                            </p>

                            <!-- Card Motivacional Discreto -->
                            <div style="background-color: #f8fafc; border-left: 4px solid #4352AF; border-radius: 0 10px 10px 0; padding: 18px 20px; margin-bottom: 26px;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td style="vertical-align: top; width: 28px; padding-right: 10px; font-size: 20px; line-height: 1;">
                                            🎯
                                        </td>
                                        <td style="vertical-align: top;">
                                            <span style="display: block; font-size: 11px; font-weight: 800; color: #4352AF; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 4px;">
                                                {{ $template['theme'] }}
                                            </span>
                                            <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0; font-style: italic;">
                                                "{{ $template['sentence'] }}"
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </div>

                            <!-- Card Resumo do Progresso (Barra) -->
                            <div style="background-color: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 14px; padding: 22px; margin-bottom: 28px;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 10px;">
                                    <tr>
                                        <td align="left" style="vertical-align: middle;">
                                            <span style="font-size: 13px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">
                                                Progresso Geral
                                            </span>
                                        </td>
                                        <td align="right" style="vertical-align: middle;">
                                            <span style="font-size: 18px; font-weight: 800; color: #4352AF;">
                                                {{ $overallPercentage }}%
                                            </span>
                                            <span style="font-size: 12px; color: #64748b; font-weight: 500;">
                                                (Resta {{ $remainingPercentage }}%)
                                            </span>
                                        </td>
                                    </tr>
                                </table>

                                <!-- Barra de Progresso HTML -->
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #cbd5e1; border-radius: 10px; height: 12px; overflow: hidden;">
                                    <tr>
                                        @if($overallPercentage > 0)
                                        <td width="{{ $overallPercentage }}%" style="background-color: #4352AF; height: 12px; border-radius: 10px;"></td>
                                        @endif
                                        @if($remainingPercentage > 0)
                                        <td width="{{ $remainingPercentage }}%" style="height: 12px;"></td>
                                        @endif
                                    </tr>
                                </table>
                            </div>

                            <!-- Espelho da Esteira de Fases Operacionais -->
                            <div style="margin-bottom: 30px;">
                                <div style="border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 16px;">
                                    <h2 style="font-size: 16px; font-weight: 700; color: #0f172a; margin: 0;">
                                        📋 Espelho da sua Esteira de Fases
                                    </h2>
                                    <span style="font-size: 12px; color: #64748b;">
                                        Veja o status atual de cada etapa da sua Aptidão Operacional
                                    </span>
                                </div>

                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    @foreach($fases as $index => $fase)
                                    @php
                                        $isCompleted = !empty($fase['is_completed']);
                                        $status = $fase['status'] ?? ($isCompleted ? 'completed' : 'pending');
                                        $faseNum = $fase['number'] ?? ($index + 1);
                                    @endphp
                                    <tr>
                                        <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9;">
                                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                                <tr>
                                                    <!-- Número / Ícone -->
                                                    <td width="36" style="vertical-align: middle;">
                                                        <div style="width: 28px; height: 28px; line-height: 28px; text-align: center; border-radius: 50%; font-size: 12px; font-weight: 800; {{ $isCompleted ? 'background-color: #dcfce7; color: #15803d;' : ($status === 'in_progress' ? 'background-color: #e0e7ff; color: #4338ca;' : 'background-color: #f1f5f9; color: #64748b;') }}">
                                                            {{ $faseNum }}
                                                        </div>
                                                    </td>

                                                    <!-- Nome da Fase e Detalhe -->
                                                    <td style="vertical-align: middle; padding: 0 10px;">
                                                        <div style="font-size: 14px; font-weight: 700; color: {{ $isCompleted ? '#1e293b' : '#334155' }};">
                                                            {{ $fase['name'] ?? 'Fase ' . $faseNum }}
                                                        </div>
                                                        @if(!empty($fase['short_description']))
                                                        <div style="font-size: 11px; color: #94a3b8;">
                                                            {{ $fase['short_description'] }}
                                                        </div>
                                                        @endif
                                                    </td>

                                                    <!-- Badge de Status -->
                                                    <td width="110" align="right" style="vertical-align: middle;">
                                                        @if($isCompleted)
                                                            <span style="display: inline-block; padding: 4px 10px; background-color: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; border-radius: 12px; font-size: 11px; font-weight: 700; white-space: nowrap;">
                                                                ✓ Concluído
                                                            </span>
                                                        @elseif($status === 'in_progress')
                                                            <span style="display: inline-block; padding: 4px 10px; background-color: #e0e7ff; color: #4338ca; border: 1px solid #c7d2fe; border-radius: 12px; font-size: 11px; font-weight: 700; white-space: nowrap;">
                                                                🔄 Em Curso
                                                            </span>
                                                        @else
                                                            <span style="display: inline-block; padding: 4px 10px; background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a; border-radius: 12px; font-size: 11px; font-weight: 600; white-space: nowrap;">
                                                                ⏳ Pendente
                                                            </span>
                                                        @endif
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    @endforeach
                                </table>
                            </div>

                            <!-- Botão de Ação CTA -->
                            <div style="text-align: center; margin: 30px 0 10px 0;">
                                <a href="{{ $targetUrl }}" 
                                   style="background: linear-gradient(135deg, #4352AF 0%, #312E81 100%); background-color: #4352AF; color: #ffffff; padding: 16px 36px; text-decoration: none; border-radius: 12px; font-weight: 800; display: inline-block; font-size: 15px; box-shadow: 0 4px 18px rgba(67, 82, 175, 0.35); letter-spacing: 0.3px;">
                                    Continuar Minha Aptidão Operacional &rarr;
                                </a>
                                <p style="font-size: 12px; color: #94a3b8; margin-top: 10px;">
                                    Leva apenas alguns minutos para avançar e deixar sua conta pronta.
                                </p>
                            </div>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #1e293b; color: #94a3b8; padding: 28px 24px; text-align: center; border-radius: 0 0 16px 16px;">
                            <p style="font-size: 13px; margin: 0 0 6px 0; color: #f8fafc; font-weight: 700;">
                                compositor.top &bull; Escritório Virtual
                            </p>
                            <p style="font-size: 11px; margin: 0 0 12px 0; color: #94a3b8; line-height: 1.5;">
                                Este lembrete é enviado a cada 3 dias para ajudar você a manter sua conta 100% apta e pronta para fechar negócios fonográficos e receber royalties.
                            </p>
                            <p style="font-size: 10px; margin: 0; color: #64748b;">
                                &copy; {{ date('Y') }} compositor.top. Todos os direitos reservados.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>
