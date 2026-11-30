<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Recibo de Licenciamento - {{ $payment->document_id }}</title>
    <style>
        @page {
            header: html_page-header;
            footer: html_page-footer;
            margin-top: 48mm; /* increased from 35mm to prevent overlap and give breathing space under header logo */
            margin-bottom: 22mm;
            margin-left: 0mm;
            margin-right: 0mm;
        }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Helvetica', 'Arial', sans-serif; background: #ffffff; color: #1E293B; font-size: 9pt; }
        table { border-collapse: collapse; border-spacing: 0; }
        td { border: none; padding: 0; }

        /* Typography */
        .doc-title     { font-size: 26pt; font-weight: 900; color: #1E293B; text-transform: uppercase; line-height: 1; }
        .doc-subtitle  { font-size: 10pt; font-weight: 800; color: #12AE5C; text-transform: uppercase; letter-spacing: 2px; margin-top: 4px; }
        .intro-text    { font-size: 8.5pt; color: #64748B; line-height: 13pt; margin-top: 10px; }
        .section-title { font-size: 9.5pt; font-weight: 900; color: #1E293B; text-transform: uppercase; letter-spacing: 0.5px; }
        .field-label   { font-size: 6.5pt; text-transform: uppercase; letter-spacing: 1px; color: #94A3B8; font-weight: 700; margin-bottom: 2px; }
        .field-value   { font-size: 9.5pt; font-weight: 800; color: #1E293B; }
        .field-sub     { font-size: 7.5pt; color: #94A3B8; font-weight: 500; margin-top: 1px; }

        /* Sidebar card title */
        .sidebar-card-title { font-size: 9pt; font-weight: 900; color: #0E9F2A; text-transform: uppercase; letter-spacing: 0.5px; }
        .sidebar-text       { font-size: 8pt; color: #475569; line-height: 12.5pt; }

        /* Obras table */
        .obras-table-header td { background: #0E9F2A; color: #ffffff; font-size: 7.5pt; font-weight: 800; text-transform: uppercase; padding: 7px 8px; }
        .obras-row-even td     { background: #F8FAFC; }
        .obras-row-odd  td     { background: #ffffff; }
        .obras-row-even td,
        .obras-row-odd  td     { font-size: 8.5pt; color: #334155; padding: 6px 8px; line-height: 12pt; }
        .obras-num             { font-size: 8pt; font-weight: 700; color: #94A3B8; }
        .obras-title           { font-weight: 700; color: #1E293B; }
        .obras-comp            { color: #475569; }
        .obras-id              { font-size: 7.5pt; color: #94A3B8; font-family: monospace; }

        /* Details bar */
        .detail-label { font-size: 6pt; text-transform: uppercase; letter-spacing: 1px; color: #94A3B8; font-weight: 700; }
        .detail-value { font-size: 8.5pt; font-weight: 800; color: #1E293B; margin-top: 2px; }

        /* Hash */
        .hash-text { font-family: monospace; font-size: 6.5pt; color: #64748B; word-break: break-all; word-wrap: break-word; }
        .url-text  { font-size: 7.5pt; color: #12AE5C; font-weight: 700; word-break: break-all; word-wrap: break-word; }

        /* Footer */
        .footer-text  { font-size: 8pt; color: #475569; line-height: 12.5pt; }
        .version-label { font-size: 6.5pt; text-transform: uppercase; color: #12AE5C; font-weight: 800; }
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

        {{-- ═══════════════════════════════════════════════
             LEFT COLUMN
             ═══════════════════════════════════════════════ --}}
        <div style="float:left; width:70%;">

            {{-- PAGE TITLE BLOCK --}}
            <div style="margin-top:0;margin-bottom:16px;">
                <div class="doc-title">Recibo de<br>Licenciamento</div>
                <br style="line-height:10pt;">
                <div class="doc-subtitle">Autorização de Uso de Obras Musicais</div>
                <p class="intro-text">Este documento comprova que o pacote de obras abaixo foi licenciado em conformidade com as leis de direitos autorais e as políticas da plataforma.</p>
                <br style="line-height:20pt;">
            </div>



            {{-- ─── INFORMAÇÕES DO DOCUMENTO ─── --}}
            <div style="margin-bottom:16px;">
                {{-- Section header --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-bottom:2px solid #E2E8F0;margin-bottom:18px;">
                    <tr>
                        <td style="width:20px;vertical-align:middle;padding-bottom:9px;"><img src="{{ public_path('images/receipt-icons/doc_badge.svg') }}" style="width:16px;height:16px;"></td>
                        <td style="vertical-align:middle;padding-left:6px;padding-bottom:9px;"><span class="section-title">Informações do Documento</span></td>
                    </tr>
                </table>
                {{-- 2×2 field grid --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                    <tr>
                        <td style="width:50%;vertical-align:top;padding-bottom:10px;padding-right:8px;">
                            <div class="field-label">ID do Documento</div>
                            <div class="field-value">{{ $payment->document_id }}</div>
                        </td>
                        <td style="width:50%;vertical-align:top;padding-bottom:10px;">
                            <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                                <tr>
                                    <td style="width:18px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/user_badge.svg') }}" style="width:14px;height:14px;"></td>
                                    <td style="vertical-align:middle;padding-left:4px;">
                                        <div class="field-label">Pagador</div>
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
                                        <div class="field-label">Data da Operação</div>
                                        <div class="field-value">{{ $dataOperacao }}</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                        <td style="vertical-align:top;">
                            <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                                <tr>
                                    <td style="width:18px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/music_badge.svg') }}" style="width:14px;height:14px;"></td>
                                    <td style="vertical-align:middle;padding-left:4px;">
                                        <div class="field-label">Descrição</div>
                                        <div class="field-value">Relação de Obras Autorizadas</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </div>

            <br style="line-height:15pt;"><br style="line-height:15pt;">

            {{-- ─── OBRAS LICENCIADAS ─── --}}
            <div style="margin-bottom:14px;">
                {{-- Section header + count --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin-bottom:12px;">
                    <tr>
                        <td style="vertical-align:middle;">
                            <table border="0" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="width:20px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/music_badge.svg') }}" style="width:16px;height:16px;"></td>
                                    <td style="vertical-align:middle;padding-left:6px;"><span class="section-title">Obras Licenciadas</span></td>
                                </tr>
                            </table>
                        </td>
                        <td style="text-align:right;vertical-align:middle;">
                            <span style="font-size:8pt;font-weight:800;color:#12AE5C;">{{ count($obras) }} {{ count($obras) === 1 ? 'obra' : 'obras' }}</span>
                        </td>
                    </tr>
                </table>

                {{-- Obras table --}}
                <div style="width:100%;border:1px solid #E2E8F0;border-top:none;border-radius:0 0 10px 10px;overflow:hidden;">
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
                            <td><span class="obras-title">{{ $obra['titulo'] }}</span></td>
                            <td><span class="obras-comp">{{ ucwords(strtolower($obra['compositor'])) }}</span></td>
                            <td style="text-align:center;"><span class="obras-id">#{{ $obra['id'] ?? '—' }}</span></td>
                        </tr>
                        @endforeach
                    </table>
                </div>
            </div>

            {{-- ─── LICENSE DETAILS BAR ─── --}}
            <div style="width:100%;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                    <tr>
                        <td style="padding:10px 12px;width:25%;border-right:1px solid #E2E8F0;vertical-align:middle;">
                            <table border="0" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="width:16px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/calendar_badge.svg') }}" style="width:13px;height:13px;"></td>
                                    <td style="padding-left:5px;vertical-align:middle;">
                                        <div class="detail-label">Validade</div>
                                        <div class="detail-value">Permanente</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                        <td style="padding:10px 12px;width:28%;border-right:1px solid #E2E8F0;vertical-align:middle;">
                            <table border="0" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="width:16px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/lock_badge.svg') }}" style="width:13px;height:13px;"></td>
                                    <td style="padding-left:5px;vertical-align:middle;">
                                        <div class="detail-label">Tipo de Licença</div>
                                        <div class="detail-value">Licença Simples</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                        <td style="padding:10px 12px;width:23%;border-right:1px solid #E2E8F0;vertical-align:middle;">
                            <table border="0" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="width:16px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/globe_icon.svg') }}" style="width:13px;height:13px;"></td>
                                    <td style="padding-left:5px;vertical-align:middle;">
                                        <div class="detail-label">Finalidade</div>
                                        <div class="detail-value">Uso Comercial</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                        <td style="padding:10px 12px;vertical-align:middle;">
                            <table border="0" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="width:16px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/doc_badge.svg') }}" style="width:13px;height:13px;"></td>
                                    <td style="padding-left:5px;vertical-align:middle;">
                                        <div class="detail-label">Contrato</div>
                                        <div class="detail-value">Vinculado<br>Digitalmente</div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </div>

        </div>

        {{-- ═══════════════════════════════════════════════
             RIGHT COLUMN
             ═══════════════════════════════════════════════ --}}
        <div style="float:right; width:28%;">

            {{-- CARD: LICENÇA VALIDADA --}}
            <div style="width:100%;background:#ffffff;border:1.5px solid #E2E8F0;border-radius:14px;margin-bottom:10px;padding:12px;">
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin-bottom:8px;">
                    <tr>
                        <td style="width:20px;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/shield_check_badge.svg') }}" style="width:16px;height:16px;"></td>
                        <td style="vertical-align:middle;padding-left:6px;"><span class="sidebar-card-title">Licença Validada</span></td>
                    </tr>
                </table>
                <p class="sidebar-text">Este licenciamento está ativo e autorizado conforme os termos aceitos digitalmente pelas partes.</p>
            </div>

            {{-- MERGED CARD: VERIFICAÇÃO + LINK + HASH --}}
            <div style="width:100%;background:#ffffff;border:1.5px solid #E2E8F0;border-radius:14px;margin-bottom:10px;padding:14px 14px 20px 14px;">

                {{-- VERIFICAÇÃO section --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin-bottom:10px;">
                    <tr>
                        <td style="width:22px;vertical-align:middle;">
                            <img src="{{ public_path('images/receipt-icons/shield_check_badge.svg') }}" style="width:18px;height:18px;">
                        </td>
                        <td style="vertical-align:middle;padding-left:7px;"><span class="sidebar-card-title">Verificação</span></td>
                    </tr>
                </table>
                <p class="sidebar-text" style="margin-bottom:12px;">Escaneie o QR Code ou acesse o link abaixo para validar a autenticidade deste recibo.</p>
                {{-- QR Code - full width --}}
                <div class="qr-code-wrapper" style="border:1.5px solid #12AE5C;border-radius:14px;padding:8px;background:#ffffff;">
                    <table border="0" cellspacing="0" cellpadding="0" style="width:100%;">
                        <tr><td style="line-height:0;font-size:0;text-align:center;">{!! $qrCodeSvg !!}</td></tr>
                    </table>
                </div>

                {{-- Divider --}}
                <table border="0" cellspacing="0" cellpadding="0" style="width:100%;margin:12px 0;">
                    <tr><td style="border-top:1px solid #E2E8F0;height:1px;"></td></tr>
                </table>

                {{-- LINK DE VERIFICAÇÃO section --}}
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

                {{-- HASH DE VALIDAÇÃO section --}}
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
                        <table border="0" cellspacing="0" cellpadding="0" style="width:38px;height:38px;background:#F0FDF4;border-radius:19px;">
                            <tr><td style="text-align:center;vertical-align:middle;"><img src="{{ public_path('images/receipt-icons/shield_check_badge.svg') }}" style="width:20px;height:20px;"></td></tr>
                        </table>
                    </td>
                    <td style="padding:14px 10px 14px 0;vertical-align:middle;">
                        <span class="footer-text">Este recibo confirma o pagamento e a autorização de uso das obras licenciadas. O licenciamento está vinculado ao ID <strong>{{ $payment->document_id }}</strong>, registrada em <strong>{{ $dataOperacao }}</strong>, conforme as políticas da plataforma <strong>Compositor.top</strong>.</span>
                    </td>
                    <td style="width:1px;background:#E2E8F0;padding:0;"></td>
                    <td style="padding:14px 16px;vertical-align:middle;width:150px;">
                        <p style="font-size:7pt;color:#64748B;margin-bottom:4px;">Documento emitido eletronicamente pela plataforma Compositor.top</p>
                        <div class="version-label">Versão</div>
                        <div class="version-value">license-v1.0</div>
                    </td>
                </tr>
            </table>
        </div>

    </div>{{-- /outer wrapper --}}
</body>
</html>
