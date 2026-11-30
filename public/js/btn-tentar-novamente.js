// Manipulador para o botão Tentar Novamente na tela de erro
$(document).ready(function() {
    $('#btn-tentar-novamente').click(function() {
        // Verificar se estamos no contexto de PIX ou cartão
        if (window.pixOrderId) {
            // Estamos no contexto de PIX
            // Esconder a mensagem de erro e mostrar o processamento
            $('#pagamento-erro').hide();
            $('#pagamento-processando').show();
            
            // Esconder o botão de fechar durante o processamento PIX e QR code
            $('#fechar-pagamento-modal').hide();
            $('#modal-payment-close').hide();
            
            // Restaurar o texto original do botão PIX antes de tentar novamente
            if (typeof restaurarBotaoPix === 'function') {
                restaurarBotaoPix();
            } else if (typeof window.fixPixButton === 'function') {
                window.fixPixButton();
            } else {
                // Fallback se as funções não estiverem disponíveis - sem valor
                $('#btn-pagar-pix').prop('disabled', false)
                                  .html('<i class="fas fa-qrcode me-2"></i>Pagar com PIX');
            }
            
            // Reiniciar o processo de pagamento PIX
            setTimeout(function() {
                $('#btn-pagar-pix').trigger('click');
            }, 500);
        } else {
            // Estamos no contexto de cartão ou em outro contexto
            // Voltar para o formulário de cartão
            if (typeof mostrarFormularioCartao === 'function') {
                mostrarFormularioCartao();
            } else {
                // Fallback se a função não estiver disponível
                $('#pagamento-erro').hide();
                $('#pagamento-cartao-form').show();
                $('#fechar-pagamento-modal').show();
                $('#modal-payment-close').show();
            }
        }
    });
});
