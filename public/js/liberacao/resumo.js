// Função para atualizar o valor no modal de cartão
function atualizarValorModalCartao() {
    const formatarValorBRL = window.formatarMoeda || function(val) {
        return 'R$ ' + parseFloat(val).toFixed(2).replace('.', ',');
    };
    const valorFinal = parseFloat(sessionStorage.getItem('valorFinalPagamento')) || window.valorOriginalTaxa || window.LF_CONFIG?.amounts?.base || 15.00;
    const valorFormatado = formatarValorBRL(valorFinal);
    // $('.modal-cartao-btn-pagar').html(`Pagar ${valorFormatado}`);
}

// Atualizar textos dos botões com o valor formatado
document.addEventListener('DOMContentLoaded', function () {
    const formatarValorBRL = window.formatarMoeda || function(val) {
        return 'R$ ' + parseFloat(val).toFixed(2).replace('.', ',');
    };

    // Verificar se há cupom aplicado no sessionStorage
    const cupomInfo = JSON.parse(sessionStorage.getItem('cupomInfo') || '{}');
    if (window.debug) debug.log('Cupom carregado do sessionStorage:', cupomInfo);

    let valorFinal = window.valorOriginalTaxa || window.LF_CONFIG?.amounts?.base || 15.00;

    // Adicionar listener para quando o modal de cartão for aberto
    $('#modalPagamentoCartao').on('show.bs.modal', function () {
        atualizarValorModalCartao();
    });

    // Restaurar cupom do sessionStorage se existir
    if (cupomInfo && (cupomInfo.percentual_desconto || cupomInfo.valor_desconto)) {
        if (window.debug) debug.log('Restaurando cupom do sessionStorage:', cupomInfo);
        window.cupomAplicadoInfo = cupomInfo;

        // Calcular desconto
        let valorDesconto = 0;
        if (cupomInfo.percentual_desconto > 0) {
            // CORREÇÃO: Calcular desconto sobre valor total (base + assinatura)
            const signatureAmount = window.signatureAmount || window.LF_CONFIG?.amounts?.signature || 5.00;
            const valorTotalParaDesconto = (window.valorOriginalTaxa || window.LF_CONFIG?.amounts?.base || 15.00) + (document.getElementById('assinatura-digital')?.checked ? signatureAmount : 0);
            valorDesconto = (valorTotalParaDesconto * cupomInfo.percentual_desconto) / 100;
        } else if (cupomInfo.valor_desconto > 0) {
            valorDesconto = cupomInfo.valor_desconto;
        }

        valorFinal = Math.max(0, (window.valorOriginalTaxa || window.LF_CONFIG?.amounts?.base || 15.00) - valorDesconto);
        window.valorFinalComDesconto = valorFinal;

        if (window.debug) {
            debug.log('Valores calculados após restaurar cupom:', {
                valorOriginal: window.valorOriginalTaxa,
                valorDesconto,
                valorFinal
            });
        }
    }

    const valorFormatado = formatarValorBRL(valorFinal);

    // Atualizar botões de pagamento
    if (valorFinal > 0) {
        const btnCartao = document.querySelector('#btn-pagar-cartao');
        if (btnCartao) {
            btnCartao.innerHTML = `<i class="fas fa-credit-card me-2"></i>Pagar com Cartão`;
        }
        const btnSubmitCartao = document.querySelector('#form-cartao button[type="submit"]');
        if (btnSubmitCartao) {
            btnSubmitCartao.innerHTML = `<i class="fas fa-credit-card me-2" class="lf-fs-20"></i><span>Pagar</span>`;
        }
    } else if (cupomInfo && cupomInfo.percentual_desconto === 100) {
        // CORREÇÃO: Se tiver cupom de 100%, mostrar apenas o botão de pagamento grátis
        $('.payment-buttons').hide();
        // 🔒 CORREÇÃO: Ocultar botão de voltar com cupom gratuito para inibir navegação
        $('#btn-back-step10').hide();
        // CORREÇÃO: NÃO ocultar o botão demo - deve permanecer visível
        $('#btn-gerar-contrato-demo').show();
        $('#pagamento-gratis-container').show();
    }
});
