<script>
    // Configurações iniciais
    $(document).ready(function() {
        // Atualizar valores iniciais
        atualizarValores();
    });

    // Função para atualizar valores
    function atualizarValores() {
        const valorServico = window.valorOriginalTaxa;
        $('#valor-servico').text(formatarValorBRL(valorServico));
        $('#valor-total').text(formatarValorBRL(valorServico));
        
        // Atualizar texto dos botões
        const valorFormatado = formatarValorBRL(valorServico);
        // $('#btn-pagar-pix').html(`<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ${valorFormatado}`);
        // $('#btn-pagar-cartao').html(`<i class="fas fa-credit-card me-2"></i>Pagar com Cartão - ${valorFormatado}`);
    }

    // Evento de pagamento PIX
    $('#btn-pagar-pix').on('click', function() {
        const dados = {
            valor: window.valorOriginalTaxa,
            tipo: 'pix',
            dadosContrato: formatarDadosContrato()
        };

        $.ajax({
            url: '/api/pagamentos/pix/gerar',
            method: 'POST',
            data: dados,
            beforeSend: function() {
                $('#btn-pagar-pix').prop('disabled', true).html('<i class="fas fa-spinner fa-spin me-2"></i>Gerando PIX...');
            },
            success: function(response) {
                $('#qr-code-image').attr('src', response.qrcode_url);
                $('#pix-code').val(response.pix_code);
                $('#pixModal').modal('show');
                
                // Iniciar verificação de pagamento
                verificarPagamentoPix(response.payment_id);
            },
            error: function(xhr) {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao gerar PIX',
                    text: 'Por favor, tente novamente ou escolha outra forma de pagamento.'
                });
            },
            complete: function() {
                // $('#btn-pagar-pix').prop('disabled', false).html(`<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ${formatarValorBRL(window.valorOriginalTaxa)}`);
                $('#btn-pagar-pix').prop('disabled', false).html(`<i class="fas fa-qrcode me-2"></i>Pagar com PIX`);
            }
        });
    });

    // Função para verificar pagamento PIX
    function verificarPagamentoPix(paymentId) {
        const verificacao = setInterval(function() {
            $.ajax({
                url: `/api/pagamentos/pix/status/${paymentId}`,
                method: 'GET',
                success: function(response) {
                    console.log('[DEBUG PIX] Status da resposta:', response);
                    const status = response.status || response.payment_status;
                    console.log('[DEBUG PIX] Status extraído:', status);
                    
                    if (status === 'approved' || status === 'PAID' || status === 'COMPLETED' || status === 'paid' || status === 'completed') {
                        clearInterval(verificacao);
                        
                        console.log('[DEBUG PIX] Pagamento aprovado. PaymentId:', paymentId);
                        
                        try {
                            // Atualizar status do pagamento e order_id
                            window.pagamentoRealizado = true;
                            window.currentOrderId = paymentId;
                            sessionStorage.setItem('pagamentoRealizado', 'true');
                            sessionStorage.setItem('currentOrderId', paymentId);
                            
                            console.log('[DEBUG PIX] Status atualizado:', {
                                windowPagamentoRealizado: window.pagamentoRealizado,
                                windowCurrentOrderId: window.currentOrderId,
                                storagePagamentoRealizado: sessionStorage.getItem('pagamentoRealizado'),
                                storageCurrentOrderId: sessionStorage.getItem('currentOrderId')
                            });
                            
                            // Fechar o modal PIX e ir para a etapa 10
                        $('#pixModal').modal('hide');
                            
                            // Pequeno delay para garantir que o modal foi fechado
                            setTimeout(() => {
                                // Ir para a etapa 10
                                $('.form-section').hide();
                                $('#step10').show();
                                
                                // Atualizar navegação
                                $('.step-indicator').removeClass('active completed');
                                $('.step-indicator:nth-child(-n+9)').addClass('completed');
                                $('.step-indicator:nth-child(10)').addClass('active');
                                
                                // Forçar atualização da UI
                                $('#step10').trigger('shown.bs.tab');
                                
                                console.log('[DEBUG PIX] Navegação para etapa 10 concluída');
                            }, 500);
                            
                            // Forçar atualização do localStorage também
                            localStorage.setItem('pagamentoRealizado', 'true');
                            localStorage.setItem('currentOrderId', paymentId);
                            
                            // Verificar se tudo foi salvo corretamente
                            const verificacao = {
                                window: {
                                    pagamentoRealizado: window.pagamentoRealizado,
                                    currentOrderId: window.currentOrderId
                                },
                                sessionStorage: {
                                    pagamentoRealizado: sessionStorage.getItem('pagamentoRealizado'),
                                    currentOrderId: sessionStorage.getItem('currentOrderId')
                                },
                                localStorage: {
                                    pagamentoRealizado: localStorage.getItem('pagamentoRealizado'),
                                    currentOrderId: localStorage.getItem('currentOrderId')
                                }
                            };
                            
                            console.log('[DEBUG PIX] Verificação final:', verificacao);
                            
                            // Se algo não foi salvo corretamente, tentar novamente
                            if (!verificacao.sessionStorage.pagamentoRealizado || !verificacao.localStorage.pagamentoRealizado) {
                                console.log('[DEBUG PIX] Tentando salvar novamente...');
                                sessionStorage.setItem('pagamentoRealizado', 'true');
                                localStorage.setItem('pagamentoRealizado', 'true');
                                sessionStorage.setItem('currentOrderId', paymentId);
                                localStorage.setItem('currentOrderId', paymentId);
                            }
                        } catch (error) {
                            console.error('[ERRO PIX] Erro ao atualizar status:', error);
                        }
                    }
                }
            });
        }, 5000);

        $('#pixModal').on('hidden.bs.modal', function() {
            clearInterval(verificacao);
        });
    }

    // Evento de copiar código PIX
    $('#btn-copiar-pix').on('click', function() {
        const pixCode = $('#pix-code').val();
        navigator.clipboard.writeText(pixCode).then(function() {
            $(this).html('<i class="fas fa-check me-2"></i>Copiado!');
            setTimeout(() => {
                $(this).html('<i class="fas fa-copy me-2"></i>Copiar');
            }, 2000);
        });
    });

    // Evento de pagamento com cartão
    $('#btn-pagar-cartao').on('click', function() {
        // Pegar o valor final do sessionStorage ou usar o valor original
        const valorFinal = parseFloat(sessionStorage.getItem('valorFinalPagamento')) || window.valorOriginalTaxa;
        const valorFormatado = formatarValorBRL(valorFinal);
        
        // Atualizar o texto do botão de pagamento no modal
        $('.modal-cartao-btn-pagar').html(`<i class="fas fa-lock me-2"></i>Pagar ${valorFormatado}`);
        
        // Mostrar o modal
        $('#cartaoModal').modal('show');
    });

    // Evento de confirmação de pagamento com cartão
    $('#btn-confirmar-pagamento').on('click', function() {
        if (!$('#form-cartao')[0].checkValidity()) {
            $('#form-cartao')[0].reportValidity();
            return;
        }

        // Pegar o valor final do sessionStorage ou usar o valor original
        const valorFinal = parseFloat(sessionStorage.getItem('valorFinalPagamento')) || window.valorOriginalTaxa;

        const dados = {
            valor: valorFinal,
            tipo: 'cartao',
            dadosContrato: formatarDadosContrato(),
            cartao: {
                numero: $('#numero_cartao').val().replace(/\D/g, ''),
                nome: $('#nome_cartao').val(),
                validade: $('#validade_cartao').val(),
                cvv: $('#cvv_cartao').val(),
                parcelas: $('#parcelas').val()
            }
        };

        $.ajax({
            url: '/api/pagamentos/cartao/processar',
            method: 'POST',
            data: dados,
            beforeSend: function() {
                $('#btn-confirmar-pagamento').prop('disabled', true)
                    .html('<i class="fas fa-spinner fa-spin me-2"></i>Processando...');
            },
            success: function(response) {
                // Atualizar status do pagamento e order_id
                window.pagamentoRealizado = true;
                window.currentOrderId = response.payment_id;
                sessionStorage.setItem('pagamentoRealizado', 'true');
                sessionStorage.setItem('currentOrderId', response.payment_id);
                
                // Fechar o modal do cartão
                $('#cartaoModal').modal('hide');
            },
            error: function(xhr) {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro no pagamento',
                    text: xhr.responseJSON?.message || 'Por favor, verifique os dados e tente novamente.'
                });
            },
            complete: function() {
                $('#btn-confirmar-pagamento').prop('disabled', false)
                    .html('<i class="fas fa-lock me-2"></i>Pagar Agora');
            }
        });
    });

    // Handler para o botão continuar após sucesso
    $('#btn-continuar-sucesso').on('click', function() {
        window.location.href = '/pos-pagamento?order_id=' + window.currentOrderId;
    });
</script> 