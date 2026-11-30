// Script de suporte ao resumo de pagamento
document.addEventListener('DOMContentLoaded', function () {
    if (typeof bootstrap === 'undefined') {
        if (window.debug) debug.error('Bootstrap não está carregado! Tentando recarregar...');
        const bootstrapScript = document.createElement('script');
        bootstrapScript.src = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js';
        document.head.appendChild(bootstrapScript);
    } else {
        if (window.debug) debug.log('Bootstrap carregado com sucesso');
    }

    // Garantir que o resumo da liberação seja atualizado quando a página for carregada
    // e o usuário estiver na etapa 9
    if ($('#step10').is(':visible')) {
        if (window.debug) debug.log('Etapa 9 visível no carregamento da página, atualizando resumo...');
        setTimeout(function () {
            // Verificar se há desconto aplicado
            const valorDescontoFinal = $('#valor_desconto_final').val();
            if (valorDescontoFinal && parseFloat(valorDescontoFinal) > 0) {
                // Calcular valores
                const subtotal = window.valorOriginalTaxa || 15.00;
                const descontoValor = parseFloat(valorDescontoFinal);
                const valorTotal = subtotal - descontoValor;

                // Formatar o valor do desconto
                const descontoFormatado = `- R$ ${descontoValor.toFixed(2).replace('.', ',')}`;
                $('#valor-desconto-cupom').text(descontoFormatado);

                // Garantir que a linha de desconto esteja visível
                $('#desconto-cupom-linha').show();
                $('#valor-desconto-cupom').parent().show();

                // Atualizar valor total
                $('#valor-total').text(`R$ ${valorTotal.toFixed(2).replace('.', ',')}`);

                if (window.debug) {
                    debug.log('Desconto aplicado:', descontoFormatado);
                    debug.log('Valor total com desconto:', valorTotal);
                }
            } else {
                // Mostrar desconto zerado em vez de ocultar
                $('#valor-desconto-cupom').text('- R$ 0,00');
                $('#desconto-cupom-linha').show();
                $('#valor-desconto-cupom').parent().show();

                if (window.debug) debug.log('Sem desconto aplicado, exibindo valor zero');
            }

            $('.payment-summary-item').each(function () {
                $(this).show();
            });
            if (typeof atualizarResumoLiberacao === 'function') atualizarResumoLiberacao();
            if (typeof atualizarResumoParceiros === 'function') atualizarResumoParceiros();
        }, 500);
    }
});
