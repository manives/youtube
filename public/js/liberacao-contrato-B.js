    // ... existing code ...
    // atualizarBotoesAposPagemento('pix'); // Removido - não pode ser chamado antes da definição

    // Variável para controlar o fluxo de fechamento do modal
    window.continuarAposPagamento = false;

    // Adicionar handler no botão Continuar para sinalizar redirecionamento
    $(document).on('click', '#btn-continuar-sucesso', function () {
        window.continuarAposPagamento = true;
    });

    // Manipular a abertura do modal de pagamento
    $('#pagamentoModal').on('show.bs.modal', function () {
        // Ocultar botões que ficam visíveis no fundo
                    $('#btn-gerar-contrato-demo, #btn-back-step10, #btn-pagar-pix, #btn-pagar-cartao').css('display', 'none');
        debug.log('Modal de pagamento aberto - botões da etapa 9 ocultados');
    });

    // Manipular o fechamento do modal após pagamento
    $('#pagamentoModal').on('hidden.bs.modal', function () {
        // CORREÇÃO: Sempre mostrar o botão demo, independente do pagamento
        if (!window.pagamentoRealizado) {
            $('#btn-back-step10, #btn-pagar-pix, #btn-pagar-cartao').css('display', '');
            debug.log('Modal de pagamento fechado sem pagamento - botões da etapa 10 mostrados novamente');
        }
        // CORREÇÃO: Manter botão demo sempre visível
        $('#btn-gerar-contrato-demo').css('display', 'inline-block');
        debug.log('[CORREÇÃO] Botão demo forçado a ficar visível');

        // Verificar se o pagamento foi realizado com sucesso E o botão continuar foi clicado
        if (window.pagamentoRealizado && window.continuarAposPagamento) {
            debug.log('Fechamento do modal após pagamento bem-sucedido, exibindo tela de confirmação');
            window.continuarAposPagamento = false; // resetar flag

            // Esconder etapa atual e mostrar a tela de sucesso
            $('#step10').hide();
            $('#step11').show();

            // Ocultar a navegação entre fases
            $('.steps, .steps-progress').hide();

            // Alterar o estilo do card para não ter sombra
            $('.card').css('box-shadow', 'none');
        } else {
            debug.log('Fechamento do modal sem navegação automática');
            // Permanece na fase 9
            window.continuarAposPagamento = false; // resetar flag
        }
    });

    // Script para o manipulador de formulário de cartão
    // ... existing code ...