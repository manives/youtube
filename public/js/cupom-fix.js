/**
 * Script para corrigir o comportamento do botão de aplicar cupom
 * Desativa o evento de clique para evitar submissão direta e utiliza apenas o evento de submit do formulário
 */



$(document).ready(function() {
    debug.log('Cupom fix script loaded');
    
    // Remover todos os eventos de clique do botão
    $('#btn-aplicar-cupom').off('click');
    
    // Garantir que o formulário use AJAX em vez de submissão tradicional
    $('#form-cupom').off('submit').on('submit', function(e) {
        e.preventDefault();
        
        debug.log('Formulário de cupom submetido');
        
        // Copia o valor do campo de entrada para o campo oculto
        $('#codigo_cupom_hidden').val($('#codigo_cupom').val().trim().toUpperCase());
        
        // Obter o valor do cupom
        const codigoCupom = $('#codigo_cupom_hidden').val();
        const feedbackDiv = $('#cupom-feedback');
        feedbackDiv.hide().removeClass('alert alert-success alert-danger alert-warning');
        
        if (!codigoCupom) {
            feedbackDiv.addClass('alert alert-warning').html('Por favor, insira um código de cupom.').show();
            return;
        }
        
        // Adicionar um spinner ao botão
        $('#btn-aplicar-cupom').prop('disabled', true).html('<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Validando...');
        
        debug.log('Enviando requisição AJAX para validar cupom:', codigoCupom);
        
        // Fazer a requisição AJAX
        $.ajax({
            url: $('#form-cupom').attr('action'),
            type: 'POST',
            data: {
                _token: $('meta[name="csrf-token"]').attr('content'),
                codigo_cupom: codigoCupom
            },
            headers: {
                'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content'),
                'Accept': 'application/json'
            },
            success: function(response) {
                debug.log('Resposta de sucesso:', response);
                
                // Garantir que o botão volte ao estado normal em caso de erro
                if (!response || typeof response !== 'object') {
                    debug.error('Resposta inválida:', response);
                    $('#btn-aplicar-cupom').prop('disabled', false).html('<i class="fas fa-tag me-2"></i>Aplicar Cupom');
                    feedbackDiv.addClass('alert alert-danger').html('Erro ao processar resposta do servidor.').show();
                    return;
                }
                
                if (response.success) {
                    window.cupomAplicadoInfo = response.cupom;
                    $('#coupon_id_aplicado').val(window.cupomAplicadoInfo.id);

                    let descontoCalculado = 0;
                    let textoDesconto = '';

                    // NOVO: Calcular sobre o valor total
                    const valorTotalAntesDesconto = obterValorTotalAntesDesconto();

                    if (window.cupomAplicadoInfo.percentual_desconto && window.cupomAplicadoInfo.percentual_desconto > 0) {
                        descontoCalculado = (valorTotalAntesDesconto * window.cupomAplicadoInfo.percentual_desconto) / 100;
                        textoDesconto = window.cupomAplicadoInfo.percentual_desconto + '%';
                    } else if (window.cupomAplicadoInfo.valor_desconto > 0) {
                        descontoCalculado = window.cupomAplicadoInfo.valor_desconto;
                        textoDesconto = parseFloat(window.cupomAplicadoInfo.valor_desconto) + ' crédito(s)';
                    }

                    // Garante que o desconto não seja maior que o valor total
                    descontoCalculado = Math.min(descontoCalculado, valorTotalAntesDesconto);
                    $('#valor_desconto_final').val(descontoCalculado);

                    const valorFinal = Math.max(0, valorTotalAntesDesconto - descontoCalculado);
                    window.valorFinalComDesconto = valorFinal;

                    // Exibir mensagem de sucesso
                    feedbackDiv.addClass('alert alert-success').html(response.message + ' Desconto de ' + textoDesconto + ' aplicado!').show();
                    
                    // Atualizar resumo
                    $('#sumario-subtotal').show();
                    $('#valor-desconto-cupom').text('- ' + Math.round(descontoCalculado) + ' crédito(s)');
                    $('#sumario-desconto-cupom').show();
                    $('#hr-depois-desconto').show();
                    $('#valor-total').text(Math.round(valorFinal) + ' crédito(s)');

                    // NOVA CORREÇÃO: Salvar valor final no sessionStorage ANTES de atualizar botões
                    sessionStorage.setItem('valorFinalPagamento', Math.round(valorFinal));
                    
                    // Atualizar botões de pagamento com novo valor usando valorFinalPagamento
                    const valorFinalFormatado = Math.round(valorFinal) + ' crédito(s)';
                    
                    // NOVA CORREÇÃO: Atualizar botões principais de pagamento com log detalhado
                    const btnPix = $('#btn-pagar-pix');
                    const btnCartao = $('#btn-pagar-cartao');
                    
                    if (btnPix.length) {
                        btnPix.html('<i class="fas fa-qrcode me-2"></i>Pagar com PIX');
                        debug.log('💰 [CUPOM] Botão PIX atualizado:', btnPix.html());
                    } else {
                        debug.warn('⚠️ [CUPOM] Botão PIX não encontrado');
                    }
                    
                    if (btnCartao.length) {
                        // btnCartao.html('<i class="fas fa-credit-card me-2"></i>Pagar com Cartão - ' + valorFinalFormatado);
                        btnCartao.html('<i class="fas fa-credit-card me-2"></i>Pagar com Cartão');
                        debug.log('💰 [CUPOM] Botão Cartão atualizado:', btnCartao.html());
                    } else {
                        debug.warn('⚠️ [CUPOM] Botão Cartão não encontrado');
                    }
                    
                    // NOVA CORREÇÃO: Atualizar botão no modal de cartão com log detalhado
                    const btnModalSubmit = $('#form-cartao button[type="submit"]');
                    const btnModalPagar = $('.modal-cartao-btn-pagar');
                    
                    if (btnModalSubmit.length) {
                        btnModalSubmit.html('<i class="fas fa-credit-card me-2" style="font-size: 20px;"></i><span>Pagar ' + valorFinalFormatado + '</span>');
                        debug.log('💰 [CUPOM] Botão Modal Submit atualizado:', btnModalSubmit.html());
                    } else {
                        debug.warn('⚠️ [CUPOM] Botão Modal Submit não encontrado');
                    }
                    
                    if (btnModalPagar.length) {
                        btnModalPagar.html('Pagar ' + valorFinalFormatado);
                        debug.log('💰 [CUPOM] Botão Modal Pagar atualizado:', btnModalPagar.html());
                    } else {
                        debug.warn('⚠️ [CUPOM] Botão Modal Pagar não encontrado');
                    }
                    
                    debug.log('💰 [CUPOM] Todos os botões de pagamento atualizados com valorFinalPagamento:', valorFinal);

                    // Desabilitar campo de cupom e atualizar botão
                    $('#codigo_cupom').prop('disabled', true);
                    $('#btn-aplicar-cupom').prop('disabled', true).html('<i class="fas fa-check me-2"></i>Cupom Aplicado!').removeClass('btn-primary').addClass('btn-success');
                    
                    // Salvar estado do cupom na sessão para restaurar em caso de reload
                    try {
                        sessionStorage.setItem('cupomAplicado', 'true');
                        sessionStorage.setItem('cupomInfo', JSON.stringify(window.cupomAplicadoInfo));
                    } catch (e) {
                        debug.error('Erro ao salvar estado do cupom:', e);
                    }
                } else {
                    // Reset em caso de erro
                    window.cupomAplicadoInfo = null;
                    $('#coupon_id_aplicado').val('');
                    $('#valor_desconto_final').val('0');
                    
                    // Exibir mensagem de erro
                    feedbackDiv.addClass('alert alert-danger').html(response.message || 'Erro ao validar cupom.').show();
                    
                    // Restaurar valores originais
                    if (typeof atualizarValorOriginalTaxaDisplay === 'function') {
                        atualizarValorOriginalTaxaDisplay();
                    }
                    
                    $('#sumario-subtotal, #sumario-desconto-cupom, #hr-depois-desconto').hide();
                    
                    // Restaurar botão
                    $('#btn-aplicar-cupom').prop('disabled', false).html('<i class="fas fa-tag me-2"></i>Aplicar Cupom');
                }
            },
            error: function(xhr, status, error) {
                debug.error('Erro na requisição:', {
                    xhr: xhr,
                    status: status,
                    error: error,
                    responseText: xhr.responseText
                });
                
                // Reset em caso de erro
                window.cupomAplicadoInfo = null;
                $('#coupon_id_aplicado').val('');
                $('#valor_desconto_final').val('0');
                
                // Exibir mensagem de erro
                const errorMsg = xhr.responseJSON && xhr.responseJSON.message 
                    ? xhr.responseJSON.message 
                    : 'Erro ao validar cupom. Tente novamente.';
                feedbackDiv.addClass('alert alert-danger').html(errorMsg).show();
                
                // Restaurar valores originais
                if (typeof atualizarValorOriginalTaxaDisplay === 'function') {
                    atualizarValorOriginalTaxaDisplay();
                }
                
                $('#sumario-subtotal, #sumario-desconto-cupom, #hr-depois-desconto').hide();
                
                // Restaurar botão
                $('#btn-aplicar-cupom').prop('disabled', false).html('<i class="fas fa-tag me-2"></i>Aplicar Cupom');
            }
        });
    });
    
    // Verificar se existe um estado de botão salvo na sessão
    if (sessionStorage.getItem('cupomAplicado') === 'true') {
        try {
            const cupomSalvo = JSON.parse(sessionStorage.getItem('cupomInfo'));
            if (cupomSalvo && cupomSalvo.id) {
                $('#codigo_cupom').val(cupomSalvo.codigo).prop('disabled', true);
                $('#btn-aplicar-cupom').prop('disabled', true).html('<i class="fas fa-check me-2"></i>Cupom Aplicado!').removeClass('btn-primary').addClass('btn-success');
                $('#cupom-feedback').addClass('alert alert-success').html('Cupom aplicado com sucesso!').show();
                
                // Restaurar dados do cupom na variável global
                window.cupomAplicadoInfo = cupomSalvo;
                $('#coupon_id_aplicado').val(cupomSalvo.id);
                
                // Calcular e aplicar o desconto novamente
                let descontoCalculado = 0;
                let textoDesconto = '';

                // NOVO: Calcular sobre o valor total
                const valorTotalAntesDesconto = obterValorTotalAntesDesconto();

                if (cupomSalvo.percentual_desconto && cupomSalvo.percentual_desconto > 0) {
                    descontoCalculado = (valorTotalAntesDesconto * cupomSalvo.percentual_desconto) / 100;
                    textoDesconto = cupomSalvo.percentual_desconto + '%';
                } else if (cupomSalvo.valor_desconto > 0) {
                    descontoCalculado = cupomSalvo.valor_desconto;
                    textoDesconto = parseFloat(cupomSalvo.valor_desconto) + ' crédito(s)';
                }

                descontoCalculado = Math.min(descontoCalculado, valorTotalAntesDesconto);
                $('#valor_desconto_final').val(descontoCalculado);
                
                const valorFinal = Math.max(0, valorTotalAntesDesconto - descontoCalculado);
                window.valorFinalComDesconto = valorFinal;
                
                // Atualizar interface com os valores calculados
                $('#sumario-subtotal').show();
                $('#valor-desconto-cupom').text('- ' + Math.round(descontoCalculado) + ' crédito(s)');
                $('#sumario-desconto-cupom').show();
                $('#hr-depois-desconto').show();
                $('#valor-total').text(Math.round(valorFinal) + ' crédito(s)');
                
                // NOVA CORREÇÃO: Salvar valor final no sessionStorage ANTES de atualizar botões
                sessionStorage.setItem('valorFinalPagamento', Math.round(valorFinal));
                
                // Atualizar botões de pagamento usando valorFinalPagamento
                const valorFinalFormatado = Math.round(valorFinal) + ' crédito(s)';
                
                // NOVA CORREÇÃO: Atualizar botões principais de pagamento com log detalhado
                const btnPix = $('#btn-pagar-pix');
                const btnCartao = $('#btn-pagar-cartao');
                
                if (btnPix.length) {
                    btnPix.html('<i class="fas fa-qrcode me-2"></i>Pagar com PIX');
                    debug.log('💰 [CUPOM] Botão PIX restaurado:', btnPix.html());
                } else {
                    debug.warn('⚠️ [CUPOM] Botão PIX não encontrado');
                }
                
                if (btnCartao.length) {
                    // btnCartao.html('<i class="fas fa-credit-card me-2"></i>Pagar com Cartão - ' + valorFinalFormatado);
                    btnCartao.html('<i class="fas fa-credit-card me-2"></i>Pagar com Cartão');
                    debug.log('💰 [CUPOM] Botão Cartão restaurado:', btnCartao.html());
                } else {
                    debug.warn('⚠️ [CUPOM] Botão Cartão não encontrado');
                }
                
                // NOVA CORREÇÃO: Atualizar botão no modal de cartão com log detalhado
                const btnModalSubmit = $('#form-cartao button[type="submit"]');
                const btnModalPagar = $('.modal-cartao-btn-pagar');
                
                if (btnModalSubmit.length) {
                    btnModalSubmit.html('<i class="fas fa-credit-card me-2" style="font-size: 20px;"></i><span>Pagar ' + valorFinalFormatado + '</span>');
                    debug.log('💰 [CUPOM] Botão Modal Submit restaurado:', btnModalSubmit.html());
                } else {
                    debug.warn('⚠️ [CUPOM] Botão Modal Submit não encontrado');
                }
                
                if (btnModalPagar.length) {
                    btnModalPagar.html('Pagar ' + valorFinalFormatado);
                    debug.log('💰 [CUPOM] Botão Modal Pagar restaurado:', btnModalPagar.html());
                } else {
                    debug.warn('⚠️ [CUPOM] Botão Modal Pagar não encontrado');
                }
                
                debug.log('💰 [CUPOM] Todos os botões de pagamento restaurados com valorFinalPagamento:', valorFinal);

            }
        } catch (e) {
            debug.error('Erro ao restaurar estado do cupom:', e);
            // Limpar dados de sessão corrompidos
            sessionStorage.removeItem('cupomAplicado');
            sessionStorage.removeItem('cupomInfo');
        }
    }
}); 

// Função auxiliar para obter o valor total antes do desconto
function obterValorTotalAntesDesconto() {
    debug.log('💰 [CUPOM] Calculando valor total antes do desconto...');
    
    // Obter valor base
    let valorBase = parseFloat(window.valorOriginalTaxa) || 0;
    debug.log('💰 [CUPOM] Valor base:', valorBase);
    
    // Verificar se assinatura digital está marcada
    const assinaturaCheckbox = document.getElementById('assinatura-digital');
    const assinaturaDigitalMarcada = assinaturaCheckbox ? assinaturaCheckbox.checked : false;
    
    // Obter valor da assinatura digital
    let valorAssinatura = 0;
    if (assinaturaDigitalMarcada) {
        // Tentar obter do meta tag primeiro
        const metaSignature = document.querySelector('meta[name="signature-amount"]');
        if (metaSignature) {
            valorAssinatura = parseFloat(metaSignature.content) || 0;
        } else {
            // Fallback para valor padrão
            valorAssinatura = 5.00;
        }
    }
    
    const valorTotal = valorBase + valorAssinatura;
    
    debug.log('💰 [CUPOM] Cálculo detalhado:', {
        valorBase: valorBase,
        assinaturaDigitalMarcada: assinaturaDigitalMarcada,
        valorAssinatura: valorAssinatura,
        valorTotal: valorTotal
    });
    
    return valorTotal;
} 