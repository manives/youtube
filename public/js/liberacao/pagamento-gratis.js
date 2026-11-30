// Função para processar pagamento grátis
function processarPagamentoGratis() {
    if (window.debug) debug.log('Iniciando processamento de pagamento grátis');

    // Verificar se pagamentos gratuitos estão habilitados
    if (window.LF_CONFIG?.payment_config?.free_enabled === false) {
        if (window.debug) debug.warn('[AVISO] Tentativa de usar pagamento grátis desabilitado');
        Swal.fire({
            icon: 'warning',
            title: 'Pagamento indisponível',
            text: 'Pagamentos gratuitos não estão disponíveis no momento.',
            confirmButtonColor: '#0d6efd'
        });
        return;
    }

    // Pegar o ID do cupom do sessionStorage
    const cupomInfo = JSON.parse(sessionStorage.getItem('cupomInfo') || '{}');
    const cupomId = cupomInfo.id || null;

    // Remover máscara do CPF (garantir string vazia ao invés de undefined/null)
    const cpfSemMascara = ($('#cpf').val() || '').replace(/[^\d]/g, '') || '';

    // Gerar reference_id único
    function gerarReferenceId() {
        const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let resultado = '';
        for (let i = 0; i < 10; i++) {
            resultado += caracteres.charAt(Math.floor(Math.random() * caracteres.length));
        }
        return 'FREEPAY' + resultado;
    }

    // CORREÇÃO: Incluir verificação de assinatura digital
    const temAssinaturaDigital = $('#assinatura-digital').is(':checked');

    // Dados para enviar ao backend
    const dadosPagamento = {
        valor_original: window.valorOriginalTaxa || window.LF_CONFIG?.amounts?.base || 4, // Usar baseAmount se disponível
        valor_final: 0,
        coupon_id: cupomId,
        valor_desconto: (window.valorOriginalTaxa || window.LF_CONFIG?.amounts?.base || 4) * 100, // Valor total como desconto (em centavos se necessário, mas aqui parece esperado em créditos)
        percentual_desconto: window.cupomAplicadoInfo?.percentual_desconto || 100,
        tipo_pagamento: 'gratis',
        reference_id: gerarReferenceId(),
        customer_name: $('#nome_completo').val(),
        customer_email: $('#email').val(),
        customer_cpf: cpfSemMascara || '', // Garantir string vazia se não tiver CPF
        has_digital_signature: temAssinaturaDigital // CORREÇÃO: Campo obrigatório para envio de código
    };

    if (window.debug) debug.log('Dados do pagamento:', dadosPagamento);

    // Mostrar modal de processamento
    const modalElement = document.getElementById('pagamentoModal');
    if (!modalElement) {
        if (window.debug) debug.error('Modal de pagamento não encontrado');
        return;
    }
    const modal = new bootstrap.Modal(modalElement);
    modal.show();

    // Atualizar textos do modal
    $('#pagamento-status').text('Processando pagamento...');
    $('#pagamento-mensagem').text('Aguarde enquanto registramos sua liberação.');
    $('#pagamento-progresso').css('width', '25%');

    // Fazer requisição para o backend
    $.ajax({
        url: window.LF_CONFIG?.routes?.payment_process_free || window.liberacaoAssets?.paymentFreeRoute || '/payment/process/free',
        method: 'POST',
        data: dadosPagamento,
        headers: {
            'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
        },
        success: function (response) {
            if (window.debug) debug.log('Pagamento grátis processado com sucesso:', response);

            // Salvar order_id retornado
            if (response.order_id) {
                window.currentOrderId = response.order_id;
                sessionStorage.setItem('currentOrderId', response.order_id);
                localStorage.setItem('currentOrderId', response.order_id);
                if (window.debug) debug.log('Order ID salvo:', window.currentOrderId);
            }

            // Marcar pagamento como realizado
            window.pagamentoRealizado = true;
            sessionStorage.setItem('pagamentoRealizado', 'true');

            // Atualizar progresso gradualmente
            setTimeout(() => {
                $('#pagamento-progresso').css('width', '50%');
                $('#pagamento-status').text('Validando informações...');
            }, 500);

            setTimeout(() => {
                $('#pagamento-progresso').css('width', '75%');
                $('#pagamento-status').text('Finalizando processamento...');
            }, 1000);

            setTimeout(() => {
                $('#pagamento-progresso').css('width', '100%');
                $('#pagamento-status').text('Pagamento processado com sucesso!');
                $('#pagamento-mensagem').text('Seu contrato está sendo preparado...');
            }, 1500);

            // Mostrar tela de sucesso após completar o progresso
            setTimeout(() => {
                // Ocultar tela de processamento
                $('#pagamento-processando').hide();

                // Mostrar tela de sucesso
                $('#pagamento-sucesso').show();

                // Permitir fechar o modal
                $('#fechar-pagamento-modal').show();

                // Atualizar botões após pagamento
                if (typeof atualizarBotoesAposPagemento === 'function') atualizarBotoesAposPagemento('gratis');
            }, 2000);
        },
        error: function (xhr, status, error) {
            if (window.debug) debug.error('Erro ao processar pagamento grátis:', {xhr, status, error});
            
            // Fechar modal de processamento
            const modalInstance = bootstrap.Modal.getInstance(document.getElementById('pagamentoModal'));
            if (modalInstance) {
                modalInstance.hide();
            }
            
            // Determinar mensagem de erro mais específica
            let errorMessage = 'Ocorreu um erro ao processar o pagamento. Tente novamente.';
            
            if (xhr.responseJSON && xhr.responseJSON.message) {
                errorMessage = xhr.responseJSON.message;
            } else if (xhr.status === 422) {
                // Tentar extrair mensagem específica do erro 422
                try {
                    const errorResponse = JSON.parse(xhr.responseText);
                    if (errorResponse.errors) {
                        // Laravel validation errors
                        const errorMessages = Object.values(errorResponse.errors).flat();
                        errorMessage = errorMessages.join(', ') || 'Dados inválidos. Verifique os campos preenchidos.';
                    } else {
                        errorMessage = errorResponse.message || 'Dados inválidos. Verifique os campos preenchidos.';
                    }
                } catch (e) {
                    errorMessage = 'Dados inválidos. Verifique os campos preenchidos.';
                }
            } else if (xhr.status === 0) {
                errorMessage = 'Erro de conexão. Verifique sua internet e tente novamente.';
            } else if (xhr.status === 500) {
                errorMessage = 'Erro interno do servidor. Tente novamente em alguns instantes.';
            }
            
            // Exibir mensagem de erro
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: errorMessage
            });
        }
    });
}

// Adicionar evento de clique no botão de pagamento grátis
$(document).ready(function() {
    $('#btn-pagamento-gratis').on('click', function () {
        processarPagamentoGratis();
    });
});
