<!DOCTYPE html>
<html lang="pt-BR" xmlns="https://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>Extrato Periódico de Editoramento - compositor.top</title>

    <style type="text/css">
        @media screen and (max-width: 600px) {
            .mobile-width { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding: 20px !important; }
            .stack-column { display: block !important; width: 100% !important; max-width: 100% !important; }
            .kpi-table { width: 100% !important; margin-bottom: 12px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; background-color: #EFF3F9; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #EFF3F9; margin: 0; padding: 0;">
        <tr>
            <td align="center" style="padding: 30px 15px;">
                
                <!-- Main Container -->
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="mobile-width" style="background-color: #ffffff; border-radius: 16px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08); overflow: hidden;">
                    
                    <!-- Header Timbrado -->
                    <tr>
                        <td style="background-color: #0f172a; padding: 40px 30px; text-align: center; border-bottom: 4px solid #059669;" class="mobile-padding">
                            <div style="margin-bottom: 18px; text-align: center;">
                                <img src="https://compositor.top/images/logo-branca-250.png"
                                     alt="compositor.top"
                                     width="180"
                                     style="display: block; margin: 0 auto; max-width: 180px; height: auto;">
                            </div>
                            <div style="display: inline-block; background-color: rgba(5, 150, 105, 0.25); border: 1px solid rgba(52, 211, 153, 0.5); padding: 4px 14px; border-radius: 20px; margin-bottom: 12px;">
                                <span style="color: #6ee7b7; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-family: Arial, sans-serif;">
                                    Extrato Oficial de Editoramento • Timbragem Digital
                                </span>
                            </div>
                            <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 8px 0 4px 0; font-family: Arial, sans-serif;">
                                🎼 Relatório Periódico de Obras & Licenças
                            </h1>
                            <p style="color: #cbd5e1; font-size: 13px; margin: 0; font-family: Arial, sans-serif;">
                                Período: <strong>{{ $periodStart }}</strong> a <strong>{{ $periodEnd }}</strong>
                            </p>
                        </td>
                    </tr>

                    <!-- Informações do Compositor e Editora -->
                    <tr>
                        <td style="background-color: #f8fafc; padding: 20px 30px; border-bottom: 1px solid #e2e8f0;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 13px; font-family: Arial, sans-serif;">
                                <tr>
                                    <td width="50%" valign="top" class="stack-column" style="padding-bottom: 8px;">
                                        <span style="color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 2px;">Editora Destinatária</span>
                                        <strong style="color: #0f172a; font-size: 15px; display: block;">{{ $publisherName }}</strong>
                                        <span style="color: #475569; font-size: 12px;">{{ $publisherEmail }}</span>
                                        @if(!empty($publisherDocument))
                                            <span style="color: #64748b; font-size: 11px; display: block;">Doc: {{ $publisherDocument }}</span>
                                        @endif
                                    </td>
                                    <td width="50%" valign="top" class="stack-column" style="padding-bottom: 8px;">
                                        <span style="color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 2px;">Compositor / Titular</span>
                                        <strong style="color: #059669; font-size: 15px; display: block;">{{ $composerName }}</strong>
                                        <span style="color: #475569; font-size: 12px;">{{ $composerEmail }}</span>
                                        <span style="color: #64748b; font-size: 11px; display: block;">Frequência: {{ $frequencyLabel }}</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- KPI Cards (Resumo do Período) -->
                    <tr>
                        <td style="padding: 24px 30px 10px 30px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <!-- Card 1: Obras Vinculadas -->
                                    <td width="23%" valign="top" class="stack-column" style="padding: 4px;">
                                        <div style="background-color: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 8px; text-align: center;">
                                            <span style="color: #64748b; font-size: 10px; font-weight: 700; text-transform: uppercase; display: block;">Obras</span>
                                            <strong style="color: #0f172a; font-size: 18px; font-weight: 800; display: block; margin-top: 2px;">{{ $totalTracks }}</strong>
                                        </div>
                                    </td>
                                    <!-- Card 2: Licenças Emitidas -->
                                    <td width="25%" valign="top" class="stack-column" style="padding: 4px;">
                                        <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 12px 8px; text-align: center;">
                                            <span style="color: #047857; font-size: 10px; font-weight: 700; text-transform: uppercase; display: block;">Licenças</span>
                                            <strong style="color: #059669; font-size: 18px; font-weight: 800; display: block; margin-top: 2px;">{{ $totalLicenses }}</strong>
                                        </div>
                                    </td>
                                    <!-- Card 3: Aditivos -->
                                    <td width="24%" valign="top" class="stack-column" style="padding: 4px;">
                                        <div style="background-color: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 10px; padding: 12px 8px; text-align: center;">
                                            <span style="color: #6d28d9; font-size: 10px; font-weight: 700; text-transform: uppercase; display: block;">Aditivos</span>
                                            <strong style="color: #7c3aed; font-size: 18px; font-weight: 800; display: block; margin-top: 2px;">{{ $totalAddendums }}</strong>
                                        </div>
                                    </td>
                                    <!-- Card 4: Cota Autoral -->
                                    <td width="28%" valign="top" class="stack-column" style="padding: 4px;">
                                        <div style="background-color: #fefce8; border: 1px solid #fef08a; border-radius: 10px; padding: 12px 8px; text-align: center;">
                                            <span style="color: #a16207; font-size: 10px; font-weight: 700; text-transform: uppercase; display: block;">Cota Autoral</span>
                                            <strong style="color: #ca8a04; font-size: 15px; font-weight: 800; display: block; margin-top: 4px;">R$ {{ number_format($totalGrossAmount, 2, ',', '.') }}</strong>
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Section 1: Licenças Comerciais Emitidas -->
                    <tr>
                        <td style="padding: 15px 30px 20px 30px;">
                            <h2 style="font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 10px 0; border-bottom: 2px solid #059669; padding-bottom: 6px; font-family: Arial, sans-serif;">
                                📜 Licenças Comerciais Emitidas no Período
                            </h2>

                            @if(count($licenses) > 0)
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 12px; font-family: Arial, sans-serif; border-collapse: collapse;">
                                    <thead>
                                        <tr style="background-color: #f1f5f9; color: #475569; text-transform: uppercase; font-size: 10px; font-weight: 700;">
                                            <th style="padding: 8px 6px; text-align: left;">Data</th>
                                            <th style="padding: 8px 6px; text-align: left;">Música</th>
                                            <th style="padding: 8px 6px; text-align: left;">Artista / Intérprete</th>
                                            <th style="padding: 8px 6px; text-align: right;">Compositor</th>
                                            <th style="padding: 8px 6px; text-align: right;">Editora</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @foreach($licenses as $lic)
                                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                                <td style="padding: 8px 6px; color: #64748b;">{{ $lic['date'] }}</td>
                                                <td style="padding: 8px 6px; color: #0f172a; font-weight: 700;">
                                                    {{ $lic['music_title'] }}
                                                    @if(!empty($lic['author_share']))
                                                        <span style="display: block; font-size: 10px; color: #64748b; font-weight: 600;">{{ number_format((float) $lic['author_share'], 2, ',', '.') }}% da obra</span>
                                                    @endif
                                                </td>
                                                <td style="padding: 8px 6px; color: #334155;">{{ $lic['artist_name'] }}</td>
                                                <td style="padding: 8px 6px; text-align: right; color: #0f172a; font-weight: 700;">
                                                    R$ {{ number_format($lic['composer_amount'] ?? 0, 2, ',', '.') }}
                                                    <span style="display: block; font-size: 10px; color: #64748b; font-weight: 600;">({{ $lic['composer_share'] ?? 0 }}%)</span>
                                                </td>
                                                <td style="padding: 8px 6px; text-align: right; color: #059669; font-weight: 700;">
                                                    R$ {{ number_format($lic['publisher_amount'] ?? 0, 2, ',', '.') }}
                                                    <span style="display: block; font-size: 10px; color: #64748b; font-weight: 600;">({{ $lic['publisher_share'] ?? 0 }}%)</span>
                                                </td>
                                            </tr>
                                        @endforeach
                                    </tbody>
                                </table>
                            @else
                                <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 14px; text-align: center; color: #64748b; font-size: 12px;">
                                    Nenhuma nova licença comercial foi emitida para as obras vinculadas neste período.
                                </div>
                            @endif
                        </td>
                    </tr>

                    <!-- Section 2: Aditivos Contratuais Registrados -->
                    <tr>
                        <td style="padding: 5px 30px 20px 30px;">
                            <h2 style="font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 10px 0; border-bottom: 2px solid #7c3aed; padding-bottom: 6px; font-family: Arial, sans-serif;">
                                ✍️ Aditivos Contratuais Registrados
                            </h2>

                            @if(count($addendums) > 0)
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 12px; font-family: Arial, sans-serif; border-collapse: collapse;">
                                    <thead>
                                        <tr style="background-color: #f5f3ff; color: #5b21b6; text-transform: uppercase; font-size: 10px; font-weight: 700;">
                                            <th style="padding: 8px 6px; text-align: left;">Data</th>
                                            <th style="padding: 8px 6px; text-align: left;">Nº Aditivo</th>
                                            <th style="padding: 8px 6px; text-align: left;">Obra Musical</th>
                                            <th style="padding: 8px 6px; text-align: left;">Tipo de Aditivo</th>
                                            <th style="padding: 8px 6px; text-align: right;">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @foreach($addendums as $add)
                                            <tr style="border-bottom: 1px solid #f5f3ff;">
                                                <td style="padding: 8px 6px; color: #64748b;">{{ $add['date'] }}</td>
                                                <td style="padding: 8px 6px; color: #5b21b6; font-family: monospace; font-weight: 700;">#{{ $add['contract_number'] }}</td>
                                                <td style="padding: 8px 6px; color: #0f172a; font-weight: 700;">{{ $add['music_title'] }}</td>
                                                <td style="padding: 8px 6px; color: #475569;">{{ $add['addendum_type'] }}</td>
                                                <td style="padding: 8px 6px; text-align: right; color: #059669; font-weight: 700;">Homologado</td>
                                            </tr>
                                        @endforeach
                                    </tbody>
                                </table>
                            @else
                                <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 14px; text-align: center; color: #64748b; font-size: 12px;">
                                    Nenhum aditivo contratual foi formalizado para as obras vinculadas neste período.
                                </div>
                            @endif
                        </td>
                    </tr>

                    <!-- Section 3: Catálogo de Obras Vinculadas -->
                    <tr>
                        <td style="padding: 5px 30px 30px 30px;">
                            <h2 style="font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 10px 0; border-bottom: 2px solid #3b82f6; padding-bottom: 6px; font-family: Arial, sans-serif;">
                                🎵 Catálogo de Obras Vinculadas ({{ count($tracks) }})
                            </h2>

                            @if(count($tracks) > 0)
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 12px; font-family: Arial, sans-serif; border-collapse: collapse;">
                                    <thead>
                                        <tr style="background-color: #eff6ff; color: #1e40af; text-transform: uppercase; font-size: 10px; font-weight: 700;">
                                            <th style="padding: 8px 6px; text-align: left;">Obra Musical</th>
                                            <th style="padding: 8px 6px; text-align: left;">Ritmo / Gênero</th>
                                            <th style="padding: 8px 6px; text-align: center;">% Editora</th>
                                            <th style="padding: 8px 6px; text-align: right;">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @foreach($tracks as $trk)
                                            <tr style="border-bottom: 1px solid #eff6ff;">
                                                <td style="padding: 8px 6px; color: #0f172a; font-weight: 700;">{{ $trk['title'] }}</td>
                                                <td style="padding: 8px 6px; color: #64748b;">{{ $trk['genre'] }}</td>
                                                <td style="padding: 8px 6px; text-align: center; color: #1e40af; font-weight: 700;">{{ number_format($trk['share'], 0) }}%</td>
                                                <td style="padding: 8px 6px; text-align: right; color: #059669; font-weight: 700;">Ativa</td>
                                            </tr>
                                        @endforeach
                                    </tbody>
                                </table>
                            @else
                                <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 14px; text-align: center; color: #64748b; font-size: 12px;">
                                    Nenhuma obra musical vinculada a esta editora no momento.
                                </div>
                            @endif
                        </td>
                    </tr>

                    <!-- Autenticidade & Timbragem Digital -->
                    <tr>
                        <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 30px; text-align: center;">
                            <p style="font-size: 11px; color: #64748b; margin: 0 0 4px 0; font-family: Arial, sans-serif;">
                                Código de Autenticidade do Relatório: <strong style="color: #0f172a; font-family: monospace;">{{ $statementCode }}</strong>
                            </p>
                            <p style="font-size: 10px; color: #94a3b8; margin: 0; font-family: Arial, sans-serif;">
                                Este documento foi emitido e assinado digitalmente pelo sistema de gestão de direitos autorais compositor.top em conformidade com as normas da Lei 9.610/98.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #0f172a; color: #e2e8f0; padding: 25px 30px; text-align: center;">
                            <p style="font-size: 13px; margin-bottom: 4px; color: #f8fafc; font-family: Arial, sans-serif; font-weight: 700;">compositor.top</p>
                            <p style="font-size: 11px; margin: 0; color: #94a3b8; font-family: Arial, sans-serif;">&copy; {{ date('Y') }} compositor.top - Gestão de Editoramento & Direitos Autorais.</p>
                        </td>
                    </tr>
                </table>

            </td>
        </tr>
    </table>
</body>
</html>
