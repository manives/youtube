/**
 * SISTEMA DE LIBERAÇÃO - CONFIGURAÇÕES
 * Versão: 1.0 - JavaScript Organizado e Limpo
 */

window.SistemaConfig = {
    pagBank: {
        token: '',
        environment: 'sandbox',
        sandbox: true,
        url: ''
    },
    payment: {
        pix_enabled: true,
        card_enabled: true,
        free_enabled: true
    },
    valores: {
        valorOriginalTaxa: 15.00
    }
};

window.formatarValorBRL = function(valor) {
    const valorNumerico = parseFloat(valor);
    return valorNumerico.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};
