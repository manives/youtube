$(document).ready(function() {
    // ─── EMAIL CONTRACT ───────────────────────────────────────────
    $(document).on('click', '#enviarEmailContrato', function(e) {
        e.preventDefault();
        const email = $('#email').val(), url = $('#downloadContrato').attr('href'), file = $('#downloadContrato').attr('download');
        if (!url || !file) return Swal.fire('Erro', 'Contrato não identificado.', 'error');
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Swal.fire('Erro', 'E-mail inválido.', 'error');

        Swal.fire({
            title: 'Enviando...',
            didOpen: () => {
                Swal.showLoading();
                $.ajax({
                    url: window.liberacaoAssets?.routes?.contratoDownload || '/contrato-download',
                    type: 'POST',
                    data: { _token: $('meta[name="csrf-token"]').attr('content'), file_name: file, email: email, nome: $('#nome_completo').val(), titulo_musica: $('#titulo_musica').val(), send_email: true },
                    dataType: 'json'
                }).done(r => r.success ? Swal.fire('Sucesso', 'Contrato enviado!', 'success') : Swal.fire('Erro', r.message, 'error'))
                  .fail(() => Swal.fire('Erro', 'Falha no envio.', 'error'));
            }
        });
    });

    // ─── COUPON SYSTEM ────────────────────────────────────────────
    $('#form-cupom').on('submit', function(e) {
        e.preventDefault();
        const code = $('#codigo_cupom').val().trim();
        if (!code) return Swal.fire('Erro', 'Informe o cupom.', 'error');
        $('#codigo_cupom_hidden').val(code);

        $.ajax({
            url: window.liberacaoAssets?.routes?.validarCupom || '/validar-cupom',
            type: 'POST',
            data: { _token: $('meta[name="csrf-token"]').attr('content'), codigo_cupom: code },
            beforeSend: () => { $('#btn-aplicar-cupom').prop('disabled', true).html('<i class="fas fa-spinner fa-spin"></i>'); },
            success: r => {
                if (r.success) {
                    $('#coupon_id_aplicado').val(r.cupom.id);
                    if (typeof window.atualizarValores === 'function') window.atualizarValores();
                    
                    let desc = r.cupom.percentual_desconto > 0 ? ((window.valorOriginalTaxa || 15) * r.cupom.percentual_desconto / 100) : (r.cupom.valor_desconto || 0);
                    let final = Math.max(0, (window.valorOriginalTaxa || 15) - desc);
                    
                    $('#valor-desconto-cupom').text(`- R$ ${desc.toFixed(2).replace('.', ',')}`);
                    $('#valor-total').text(`R$ ${final.toFixed(2).replace('.', ',')}`);
                    $('#desconto-cupom-linha').show();

                    if (final === 0) { $('.payment-buttons').hide(); $('#pagamento-gratis-container').show(); }
                    $('#btn-aplicar-cupom').html('Aplicado!').addClass('btn-success').prop('disabled', true);
                    $('#codigo_cupom').prop('disabled', true);
                } else {
                    Swal.fire('Erro', r.message || 'Cupom inválido.', 'error');
                    $('#btn-aplicar-cupom').prop('disabled', false).html('Aplicar');
                }
            }
        });
    });

    // ─── CEP AUTO-LOOKUP ──────────────────────────────────────────
    $('.cep-lookup').blur(function() {
        const cep = $(this).val().replace(/\D/g, ''), prefix = $(this).data('prefix') || '';
        if (cep.length === 8) {
            $.getJSON(`https://viacep.com.br/ws/${cep}/json/`, d => {
                if (!d.erro) {
                    $(`#${prefix}logradouro`).val(d.logradouro).trigger('change');
                    $(`#${prefix}bairro`).val(d.bairro).trigger('change');
                    $(`#${prefix}cidade`).val(d.localidade).trigger('change');
                    $(`#${prefix}estado`).val(d.uf).trigger('change');
                }
            });
        }
    });
});
