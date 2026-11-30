<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Termo de Aceite para Audição - {{ $payment->document_id }}</title>
    <style>
        @page {
            header: html_page-header;
            footer: html_page-footer;
            margin-top: 48mm;
            margin-bottom: 22mm;
            margin-left: 0mm;
            margin-right: 0mm;
        }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Helvetica', 'Arial', sans-serif; background: #ffffff; color: #1E293B; font-size: 9pt; }
        table { border-collapse: collapse; border-spacing: 0; }
        td { border: none; padding: 0; }

        /* Typography */
        .doc-title     { font-size: 22pt; font-weight: 900; color: #1E293B; text-transform: uppercase; line-height: 1.1; }
        .doc-subtitle  { font-size: 10pt; font-weight: 800; color: #3B82F6; text-transform: uppercase; letter-spacing: 2px; margin-top: 4px; }
        .intro-text    { font-size: 8.5pt; color: #64748B; line-height: 13pt; margin-top: 10px; }
        .section-title { font-size: 9.5pt; font-weight: 900; color: #1E293B; text-transform: uppercase; letter-spacing: 0.5px; }
        .field-label   { font-size: 6.5pt; text-transform: uppercase; letter-spacing: 1px; color: #94A3B8; font-weight: 700; margin-bottom: 2px; }
        .field-value   { font-size: 9.5pt; font-weight: 800; color: #1E293B; }
        .field-sub     { font-size: 7.5pt; color: #94A3B8; font-weight: 500; margin-top: 1px; }

        /* Sidebar card title */
        .sidebar-card-title { font-size: 9pt; font-weight: 900; color: #2563EB; text-transform: uppercase; letter-spacing: 0.5px; }
        .sidebar-text       { font-size: 8pt; color: #475569; line-height: 12.5pt; }

        /* Obras table */
        .obras-table-header td { background: #2563EB; color: #ffffff; font-size: 7.5pt; font-weight: 800; text-transform: uppercase; padding: 7px 8px; }
        .obras-row-even td     { background: #F8FAFC; }
        .obras-row-odd  td     { background: #ffffff; }
        .obras-row-even td,
        .obras-row-odd  td     { font-size: 8.5pt; color: #334155; padding: 6px 8px; line-height: 12pt; }
        .obras-num             { font-size: 8pt; font-weight: 700; color: #94A3B8; }
        .obras-title           { font-weight: 700; color: #1E293B; }
        .obras-comp            { color: #475569; }
        .obras-id              { font-size: 7.5pt; color: #94A3B8; font-family: monospace; }

        /* Terms Content */
        .terms-content { font-size: 8pt; color: #334155; line-height: 12.5pt; text-align: justify; margin-top: 10px; }
        .terms-content h3 { font-size: 8.5pt; font-weight: 900; color: #1E293B; text-transform: uppercase; margin-top: 10px; margin-bottom: 4px; }
        .terms-content p { margin-bottom: 6px; }
        .terms-content ul { margin-left: 15px; margin-bottom: 6px; }
        .terms-content li { margin-bottom: 3px; }

        /* Details bar */
        .detail-label { font-size: 6pt; text-transform: uppercase; letter-spacing: 1px; color: #94A3B8; font-weight: 700; }
        .detail-value { font-size: 8.5pt; font-weight: 800; color: #1E293B; margin-top: 2px; }

        /* Hash */
        .hash-text { font-family: monospace; font-size: 6.5pt; color: #64748B; word-break: break-all; word-wrap: break-word; }
        .url-text  { font-size: 7.5pt; color: #2563EB; font-weight: 700; word-break: break-all; word-wrap: break-word; }

        /* Footer */
        .footer-text  { font-size: 8pt; color: #475569; line-height: 12.5pt; }
        .version-label { font-size: 6.5pt; text-transform: uppercase; color: #2563EB; font-weight: 800; }
        .version-value { font-size: 9.5pt; font-weight: 900; color: #1E293B; }
    </style>
</head>
<body>
    <htmlpageheader name="page-header">
        <div style="text-align:center;margin:0;padding:0 0 10px 0;width:100%;">
            <img src="{{ public_path('images/cabecalho.svg') }}" style="width:100%;margin:0;padding:0;display:block;">
        </div>
    </htmlpageheader>
    <htmlpagefooter name="page-footer">
        <div style="text-align:center;margin:0;padding:0;width:100%;">
            <img src="{{ public_path('images/rodape.svg') }}" style="width:100%;margin:0;padding:0;">
        </div>
    </htmlpagefooter>
    <sethtmlpageheader name="page-header" value="on" show-this-page="1" />
    <sethtmlpagefooter name="page-footer" value="on" />
    <watermarkimage src="{{ public_path('images/timbragem.svg') }}" alpha="1" size="D" position="P" />

    {{-- ─── OUTER WRAPPER ─── --}}
    <div style="padding: 0 13mm;">

        {{-- ─── SPACER: header breathing room ─── --}}
        <table border="0" cellspacing="0" cellpadding="0" style="width:100%;height:10px;"><tr><td></td></tr></table>

        {{-- ─── MAIN TWO-COLUMN LAYOUT (FLOATED DIVS) ─── --}}
        <div style="width:100%;">

        {{-- LEFT COLUMN --}}
        <div style="float:left; width:70%;">

            {{-- PAGE TITLE BLOCK --}}
            <div style="margin-top:0;margin-bottom:16px;">
                <div class="doc-title">Termo de Aceite<br>para Audição Integral</div>
                <br style="line-height:10pt;">
                <div class="doc-subtitle">Comprovação de Aceite Eletrônico</div>
                <p class="intro-text">Este documento comprova o aceite formal dos Termos de Uso e Condições para audição integral das obras selecionadas na plataforma <strong>Compositor.top</strong>.</p>
                <br style="line-height:16pt;">
            </div>

            {{-- INFORMAÇÕES DO DOCUMENTO --}}
            <div style="margin-bottom:16px;">
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-bottom:2px solid #E2E8F0;margin-bottom:18px;">
                    <tr>
                        <td style="width:20px;vertical-align:middle;padding-bottom:9px;"><img src="{{ public_path('images/receipt-icons/doc_badge.svg') }}" style="width:16px;height:16px;"></td>
                        <td style="vertical-align:middle;padding-left:6px;padding-bottom:9px;"><span class="section-title">Dados do Aceite Eletrônico</span></td>
                    </tr>
                </table>
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                    <tr>
                        <td style="width:50%;vertical-align:top;padding-bottom:10px;padding-right:8px;">
                            <div class="field-label">ID da Operação</div>
                            <div class="field-value">{{ $payment->document_id }}</div>
                        </td>
                        <td style="width:50%;vertical-align:top;padding-bottom:10px;">
                            <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                                <tr>
                                    <td style="width:18px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/user_badge.svg') }}" style="width:14px;height:14px;"></td>
                                    <td style="vertical-align:middle;padding-left:4px;">
                                        <div class="field-label">Usuário Adquirente</div>
                                        <div class="field-value">{{ $payment->receipt_customer_name }} ({{ $payment->masked_cpf }})</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="vertical-align:top;padding-right:8px;">
                            <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                                <tr>
                                    <td style="width:18px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/calendar_badge.svg') }}" style="width:14px;height:14px;"></td>
                                    <td style="vertical-align:middle;padding-left:4px;">
                                        <div class="field-label">Data e Hora do Aceite</div>
                                        <div class="field-value">{{ $dataOperacao }}</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                        <td style="vertical-align:top;">
                            <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                                <tr>
                                    <td style="width:18px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/globe_icon.svg') }}" style="width:14px;height:14px;"></td>
                                    <td style="vertical-align:middle;padding-left:4px;">
                                        <div class="field-label">Endereço IP Registrado</div>
                                        <div class="field-value">{{ $ip ?? '127.0.0.1' }}</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </div>

            <br style="line-height:10pt;">

            {{-- OBRAS INCLUÍDAS NA AUDIÇÃO --}}
            <div style="margin-bottom:14px;">
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin-bottom:10px;">
                    <tr>
                        <td style="vertical-align:middle;">
                            <table border="0" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="width:20px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/music_badge.svg') }}" style="width:16px;height:16px;"></td>
                                    <td style="vertical-align:middle;padding-left:6px;"><span class="section-title">Obras Incluídas na Audição</span></td>
                                </tr>
                            </table>
                        </td>
                        <td style="text-align:right;vertical-align:middle;">
                            <span style="font-size:8pt;font-weight:800;color:#2563EB;">{{ count($obras) }} {{ count($obras) === 1 ? 'obra' : 'obras' }}</span>
                        </td>
                    </tr>
                </table>

                <div style="width:100%;border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;margin-bottom:14px;">
                    <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                        <tr class="obras-table-header">
                            <td style="width:28px;text-align:center;">#</td>
                            <td>Título da Obra</td>
                            <td style="width:33%;">Compositores</td>
                            <td style="width:8%;text-align:center;">ID</td>
                        </tr>
                        @foreach($obras as $index => $obra)
                        <tr class="{{ $index % 2 === 0 ? 'obras-row-even' : 'obras-row-odd' }}">
                            <td style="text-align:center;"><span class="obras-num">{{ str_pad($index + 1, 2, '0', STR_PAD_LEFT) }}</span></td>
                            <td><span class="obras-title">{{ str_replace('Audição: ', '', $obra['titulo']) }}</span></td>
                            <td><span class="obras-comp">{{ ucwords(strtolower($obra['compositor'])) }}</span></td>
                            <td style="text-align:center;"><span class="obras-id">#{{ $obra['id'] ?? '—' }}</span></td>
                        </tr>
                        @endforeach
                    </table>
                </div>
            </div>

            {{-- TEXTO INTEGRAL DO TERMO ACEITO --}}
            <div style="margin-bottom:14px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;">
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-bottom:1px solid #E2E8F0;padding-bottom:6px;margin-bottom:8px;">
                    <tr>
                        <td style="width:20px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/doc_badge.svg') }}" style="width:15px;height:15px;"></td>
                        <td style="vertical-align:middle;padding-left:6px;"><span class="section-title" style="font-size:8.5pt;">{{ $termTitle }}</span></td>
                    </tr>
                </table>
                <div class="terms-content">
                    {!! $contentHtml !!}
                </div>
            </div>

        </div>

        {{-- RIGHT COLUMN --}}
        <div style="float:right; width:28%;">

            {{-- CARD: ACEITE CONFIRMADO --}}
            <div style="width:100%;background:#ffffff;border:1.5px solid #E2E8F0;border-radius:14px;margin-bottom:10px;padding:12px;">
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin-bottom:8px;">
                    <tr>
                        <td style="width:20px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/shield_check_badge.svg') }}" style="width:16px;height:16px;"></td>
                        <td style="vertical-align:middle;padding-left:6px;"><span class="sidebar-card-title">Aceite Confirmado</span></td>
                    </tr>
                </table>
                <p class="sidebar-text">O usuário declarou ciência e concordância integral com este Termo de Aceite no momento da contratação da audição.</p>
            </div>

            {{-- CARD: VERIFICAÇÃO + QR CODE + HASH --}}
            <div style="width:100%;background:#ffffff;border:1.5px solid #E2E8F0;border-radius:14px;margin-bottom:10px;padding:14px;">

                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin-bottom:10px;">
                    <tr>
                        <td style="width:22px;vertical-align:middle;">
                            <img src="{{ public_path('images/receipt-icons/shield_check_badge.svg') }}" style="width:18px;height:18px;">
                        </td>
                        <td style="vertical-align:middle;padding-left:7px;"><span class="sidebar-card-title">Verificação</span></td>
                    </tr>
                </table>
                <p class="sidebar-text" style="margin-bottom:12px;">Escaneie o QR Code ou acesse o link abaixo para validar a autenticidade deste aceite.</p>
                
                {{-- QR Code --}}
                <div class="qr-code-wrapper" style="border:1.5px solid #2563EB;border-radius:14px;padding:8px;background:#ffffff;">
                    <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                        <tr><td style="line-height:0;font-size:0;text-align:center;">{!! $qrCodeSvg !!}</td></tr>
                    </table>
                </div>

                {{-- Divider --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin:12px 0;">
                    <tr><td style="border-top:1px solid #E2E8F0;height:1px;"></td></tr>
                </table>

                {{-- LINK DE VERIFICAÇÃO --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin-bottom:6px;">
                    <tr>
                        <td style="width:22px;vertical-align:middle;">
                            <img src="{{ public_path('images/receipt-icons/link_icon.svg') }}" style="width:15px;height:15px;">
                        </td>
                        <td style="vertical-align:middle;padding-left:7px;"><span class="sidebar-card-title">Link de Verificação</span></td>
                    </tr>
                </table>
                <span class="url-text">{{ $urlVerificacao }}</span>

                {{-- Divider --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin:12px 0;">
                    <tr><td style="border-top:1px solid #E2E8F0;height:1px;"></td></tr>
                </table>

                {{-- HASH DE VALIDAÇÃO --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin-bottom:8px;">
                    <tr>
                        <td style="width:22px;vertical-align:middle;">
                            <img src="{{ public_path('images/receipt-icons/hash_icon.svg') }}" style="width:15px;height:15px;">
                        </td>
                        <td style="vertical-align:middle;padding-left:7px;"><span class="sidebar-card-title">Hash de Validação</span></td>
                    </tr>
                </table>
                <div style="width:100%;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:8px 10px;">
                    <span class="hash-text">{{ $hash }}</span>
                </div>

            </div>

        </div>
        <div style="clear:both;"></div>
        </div>

        {{-- ─── FULL-WIDTH FOOTER BANNER ─── --}}
        <div style="width:100%;background:#F8FAFC;border:1.5px solid #E2E8F0;border-radius:14px;margin-top:14px;overflow:hidden;">
            <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                <tr>
                    <td style="padding:14px 16px;vertical-align:middle;width:44px;">
                        <table border="0" cellspacing="0" cellpadding="0" style="width:38px;height:38px;background:#EFF6FF;border-radius:19px;">
                            <tr><td style="text-align:center;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/shield_check_badge.svg') }}" style="width:20px;height:20px;"></td></tr>
                        </table>
                    </td>
                    <td style="padding:14px 10px 14px 0;vertical-align:middle;">
                        <span class="footer-text">Este documento comprova o aceite digital registrado sob o ID <strong>{{ $payment->document_id }}</strong> em <strong>{{ $dataOperacao }}</strong>, com validade jurídica nos termos da MP nº 2.200-2/2001 e do Marco Civil da Internet.</span>
                    </td>
                    <td style="width:1px;background:#E2E8F0;padding:0;"></td>
                    <td style="padding:14px 16px;vertical-align:middle;width:150px;">
                        <p style="font-size:7pt;color:#64748B;margin-bottom:4px;">Documento emitido eletronicamente pela plataforma Compositor.top</p>
                        <div class="version-label">Versão</div>
                        <div class="version-value">{{ $termVersion ?? 'v1.0' }}</div>
                    </td>
                </tr>
            </table>
        </div>

    </div>
</body>
</html>
