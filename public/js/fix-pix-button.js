/**
 * Script para corrigir o problema do botão de pagamento PIX
 * Este script garante que o botão "Pagar com PIX" seja restaurado ao seu estado original
 * após cancelamento, fechamento de modal ou erro no processo de pagamento.
 */
$(document).ready(function() {
    // Função para restaurar o botão PIX ao seu estado original
    function fixPixButton() {
        const btnHtml = $('#btn-pagar-pix').html();
        if (!btnHtml) return;
        
        if (btnHtml.includes('spinner') || 
            btnHtml.includes('Processando') || 
            btnHtml.includes('Carregando')) {
            
            // Obter o valor correto para exibição
            let valorExibicao = window.valorOriginalTaxa || 0;
            
            // Se houver desconto aplicado
            if (typeof window.valorFinalComDesconto !== 'undefined') {
                valorExibicao = window.valorFinalComDesconto;
            } else if (window.cupomAplicadoInfo) {
                // Calcular valor com desconto
                let descontoCalculado = 0;
                if (window.cupomAplicadoInfo.percentual_desconto && window.cupomAplicadoInfo.percentual_desconto > 0) {
                    descontoCalculado = (valorExibicao * window.cupomAplicadoInfo.percentual_desconto) / 100;
                } else if (window.cupomAplicadoInfo.valor_desconto > 0) {
                    descontoCalculado = window.cupomAplicadoInfo.valor_desconto;
                }
                valorExibicao = Math.max(0, valorExibicao - descontoCalculado);
            }
            
            // Formatar valor para exibição
            // const valorFormatado = 'R$ ' + valorExibicao.toFixed(2).replace('.', ',');
            
            // Restaurar o texto original do botão PIX se não for um botão de sucesso
            if (!$('#btn-pagar-pix').hasClass('btn-outline-success')) {
                $('#btn-pagar-pix').prop('disabled', false)
                                  // .html('<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ' + valorFormatado);
                                  .html('<i class="fas fa-qrcode me-2"></i>Pagar com PIX');
                if (window.debug) {
                    debug.log('Botão PIX restaurado para estado original');
                }
            }
        }
    }
    
    // Expor a função globalmente para que possa ser chamada de outros scripts
    window.fixPixButton = fixPixButton;
    
    // Garantir que o fechar-pagamento-modal restaure o texto do botão PIX
    $('#fechar-pagamento-modal').on('click', function() {
        // Esperar um pequeno delay para garantir que o botão seja restaurado após outros handlers
        setTimeout(function() {
            fixPixButton();
        }, 300);
    });

    // Garantir que o modal-payment-close restaure o texto do botão PIX
    $('#modal-payment-close').on('click', function() {
        // Esperar um pequeno delay para garantir que o botão seja restaurado após outros handlers
        setTimeout(function() {
            fixPixButton();
        }, 300);
    });

    // Garantir que o btn-fechar-erro restaure o texto do botão PIX
    $('#btn-fechar-erro').on('click', function() {
        fixPixButton();
    });

    // Garantir que quando o modal é fechado, o botão PIX é restaurado
    $('#pagamentoModal').on('hidden.bs.modal', function() {
        fixPixButton();
    });
    
    // Garantir que quando um modal SweetAlert é fechado, o botão PIX seja restaurado
    $(document).on('click', '.swal2-confirm, .swal2-cancel, .swal2-close', function() {
        setTimeout(function() {
            fixPixButton();
        }, 300);
    });
    
    // Monitorar também o fechamento do SweetAlert via backdrop
    $(document).on('click', '.swal2-container', function(e) {
        if (e.target === this) {
            setTimeout(function() {
                fixPixButton();
            }, 300);
        }
    });
    
    // Executar a verificação periodicamente para garantir que o botão esteja sempre correto
    setInterval(fixPixButton, 2000);
}); 