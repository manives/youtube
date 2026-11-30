// Script para tratar a aplicação de cupom
$(document).ready(function () {
    // Usar a função global de formatação de moeda
    const formatarValorBRL = window.formatarMoeda || function(val) {
        return 'R$ ' + parseFloat(val).toFixed(2).replace('.', ',');
    };

    // Remover todos os eventos de clique e submit anteriores
    $('#btn-aplicar-cupom').off('click');
    $('#form-cupom').off('submit');

    // Interceptar o envio do formulário de cupom
    $('#form-cupom').on('submit', function (e) {
        e.preventDefault();

        const codigoCupom = $('#codigo_cupom').val().trim();
        if (!codigoCupom) {
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Por favor, informe um código de cupom válido.'
            });
            return false;
        }

        // Atualizar o campo hidden
        $('#codigo_cupom_hidden').val(codigoCupom);

        // Enviar a requisição AJAX
        $.ajax({
            url: '/validar-cupom',
            type: 'POST',
            data: {
                _token: $('meta[name="csrf-token"]').attr('content'),
                codigo_cupom: codigoCupom
            },
            beforeSend: function () {
                // Mostrar loading
                $('#btn-aplicar-cupom').html('<i class="fas fa-spinner fa-spin me-2"></i>Aplicando...');
                $('#btn-aplicar-cupom').prop('disabled', true);
            },
            success: function (response) {
                if (response.success) {
                    // Cupom válido
                    if (window.debug) debug.log('Cupom aplicado com sucesso:', response);

                    // Armazenar informações do cupom
                    window.cupomAplicadoInfo = response.cupom;
                    $('#coupon_id_aplicado').val(response.cupom.id);

                    // Salvar no sessionStorage
                    sessionStorage.setItem('cupomAplicado', 'true');
                    sessionStorage.setItem('cupomInfo', JSON.stringify(response.cupom));

                    // Atualizar valores usando a função existente que já considera assinatura digital
                    if (typeof window.atualizarValores === 'function') window.atualizarValores();

                    // Calcular desconto baseado no cupom aplicado
                    let valorDesconto = 0;
                    if (response.cupom.percentual_desconto > 0) {
                        // CORREÇÃO: Calcular desconto sobre valor total (base + assinatura)
                        const valorTotalParaDesconto = (window.valorOriginalTaxa || 0) + (document.getElementById('assinatura-digital') && document.getElementById('assinatura-digital').checked ? (window.signatureAmount || 5) : 0);
                        valorDesconto = (valorTotalParaDesconto * response.cupom.percentual_desconto) / 100;
                    } else if (response.cupom.valor_desconto > 0) {
                        valorDesconto = response.cupom.valor_desconto;
                    }

                    // Calcular valor final sobre o total
                    const valorTotalCalc = (window.valorOriginalTaxa || 0) + (document.getElementById('assinatura-digital') && document.getElementById('assinatura-digital').checked ? (window.signatureAmount || 5) : 0);
                    const valorFinal = Math.max(0, valorTotalCalc - valorDesconto);

                    // Atualizar exibição dos valores
                    if (window.debug) {
                        debug.log('Valor do desconto antes da formatação:', valorDesconto);
                        debug.log('Valor final antes da formatação:', valorFinal);
                    }

                    const valorDescontoFormatado = formatarValorBRL(valorDesconto);
                    const valorFinalFormatado = formatarValorBRL(valorFinal);

                    if (window.debug) {
                        debug.log('Valor do desconto formatado:', valorDescontoFormatado);
                        debug.log('Valor final formatado:', valorFinalFormatado);
                    }

                    // Atualizar o valor do desconto no resumo e botões de pagamento
                    $('#valor-desconto-cupom').text(`- ${valorDescontoFormatado}`);
                    $('#valor-total').text(valorFinalFormatado);
                    $('#desconto-cupom-linha').show();

                    // Atualizar os botões de pagamento com the novo valor
                    if (valorFinal > 0) {
                        // Armazenar o valor final para uso posterior
                        sessionStorage.setItem('valorFinalPagamento', valorFinal);
                    }

                    // Verificar se os elementos foram atualizados
                    if (window.debug) {
                        debug.log('Valor exibido no desconto:', $('#valor-desconto-cupom').text());
                        debug.log('Valor exibido no total:', $('#valor-total').text());
                    }

                    // Se o valor final for zero, ocultar botões de pagamento e mostrar botão grátis
                    if (valorFinal === 0 || response.cupom.percentual_desconto === 100) {
                        if (window.debug) debug.log('Valor zero ou desconto 100% detectado, ocultando botões de pagamento...');
                        // Ocultar botões de pagamento
                        $('.payment-buttons').hide();
                        // Mostrar apenas o botão de pagamento grátis
                        $('#pagamento-gratis-container').show();
                        // 🆓 CUPOM 100%: Aplicar controle específico da fase 10
                        if (typeof verificarCupomGratuitoFase10 === 'function') verificarCupomGratuitoFase10();
                    } else {
                        // Mostrar botões de pagamento normais
                        $('.payment-buttons').show();
                        // Ocultar botão de pagamento grátis
                        $('#pagamento-gratis-container').hide();
                        // 💰 CUPOM NORMAL: Aplicar controle padrão da fase 10
                        if (typeof verificarCupomGratuitoFase10 === 'function') verificarCupomGratuitoFase10();
                    }

                    // Alterar botão para "Cupom Aplicado!"
                    $('#btn-aplicar-cupom')
                        .html('<i class="fas fa-check me-2"></i>Cupom Aplicado!')
                        .removeClass('btn-primary')
                        .addClass('btn-success')
                        .prop('disabled', true);

                    // Desabilitar campo de cupom
                    $('#codigo_cupom').prop('disabled', true);
                } else {
                    // Cupom inválido
                    if (window.debug) debug.error('Erro ao aplicar cupom:', response.message);

                    // Mostrar botões de pagamento e ocultar botão grátis
                    $('.payment-buttons').show();
                    $('#pagamento-gratis-container').hide();
                    // 🔄 CUPOM REMOVIDO: Aplicar controle padrão da fase 10
                    if (typeof verificarCupomGratuitoFase10 === 'function') verificarCupomGratuitoFase10();

                    // Restaurar botão
                    $('#btn-aplicar-cupom')
                        .html('<i class="fas fa-tag me-2"></i>Aplicar Cupom')
                        .removeClass('btn-success')
                        .addClass('btn-primary')
                        .prop('disabled', false);

                    // Restaurar valores originais
                    const valorOriginalFormatado = formatarValorBRL(window.valorOriginalTaxa || 0);
                    $('#valor-desconto-cupom').text('- 0 crédito(s)');
                    $('#valor-total').text(valorOriginalFormatado);

                    // Exibir mensagem de erro
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: response.message || 'Cupom inválido. Verifique o código e tente novamente.'
                    });
                }
            },
            error: function (xhr, status, error) {
                if (window.debug) {
                    debug.error('Erro na requisição:', error);
                    debug.error('Status:', xhr.status);
                }
                
                // Restaurar botão
                $('#btn-aplicar-cupom')
                    .html('<i class="fas fa-tag me-2"></i>Aplicar Cupom')
                    .removeClass('btn-success')
                    .addClass('btn-primary')
                    .prop('disabled', false);

                // Tratar erro específico de CSRF
                if (xhr.status === 419) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro de Segurança',
                        text: 'A sessão expirou. Por favor, recarregue a página e tente novamente.',
                        confirmButtonText: 'Recarregar Página'
                    }).then(() => window.location.reload());
                    return;
                }

                // Exibir mensagem de erro
                let errorMessage = 'Ocorreu um erro ao validar o cupom. Tente novamente.';
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    errorMessage = xhr.responseJSON.message;
                }
                
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: errorMessage
                });
            }
        });

        return false;
    });
});
