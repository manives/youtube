/**
 * SISTEMA DE LIBERAÇÃO - FUNÇÕES PRINCIPAIS
 * Versão: 1.0 - JavaScript Organizado e Limpo
 */

// ==========================================
// FUNÇÃO PRINCIPAL - GERAR CONTRATO
// ==========================================
function gerarContratoInline(forceDemo = false) {
    if (window.debug) {
            debug.log('[DEBUG] Função gerarContratoInline chamada' + (forceDemo ? ' (modo demo forçado)' : ''));
        // Preservar valores importantes do storage
    const pagamentoRealizadoValue = sessionStorage.getItem('pagamentoRealizado') || localStorage.getItem('pagamentoRealizado');
    const currentOrderIdValue = sessionStorage.getItem('currentOrderId') || localStorage.getItem('currentOrderId');

    // Restaurar valores importantes
    if (pagamentoRealizadoValue === 'true') {
        if (window.debug) {
            debug.log('[DEBUG CONTRATO] Restaurando status de pagamento');
        sessionStorage.setItem('pagamentoRealizado', 'true');
        localStorage.setItem('pagamentoRealizado', 'true');
        window.pagamentoRealizado = true;
    }
    
    if (currentOrderIdValue) {
        if (window.debug) {
            debug.log('[DEBUG CONTRATO] Restaurando order_id:', currentOrderIdValue);
        }
        sessionStorage.setItem('currentOrderId', currentOrderIdValue);
        localStorage.setItem('currentOrderId', currentOrderIdValue);
        window.currentOrderId = currentOrderIdValue;
    }

    // Garantir que as variáveis globais estejam definidas corretamente
    if (typeof window.pagamentoRealizado === 'undefined') {
        if (window.debug) {
            debug.log('[DEBUG] Inicializando window.pagamentoRealizado como false');
        }
        window.pagamentoRealizado = false;
    if (typeof window.currentOrderId === 'undefined') {
        if (window.debug) {
            debug.log('[DEBUG] Inicializando window.currentOrderId como string vazia');
        }
        window.currentOrderId = '';
    // Exibir overlay de carregamento
    if (jQuery('#pageOverlay').length) {
        jQuery('#pageOverlay').show();
    } else {
        jQuery('body').append('<div id="pageOverlay" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;"><div class="spinner-border text-light" role="status"><span class="visually-hidden">Carregando...</span></div></div>');
    }

    // Determinar se deve gerar contrato completo ou demo
    const isGeracaoCompleta = window.pagamentoRealizado && !forceDemo;
    const contratoUrl = isGeracaoCompleta ? '/gerar-contrato-completo' : '/gerar-contrato-demo';

    if (window.debug) {
            debug.log('[DEBUG CONTRATO] Decisão de geração:', {
        }
        isGeracaoCompleta,
        contratoUrl,
        forceDemo,
        windowPagamentoRealizado: window.pagamentoRealizado
    );

    // Preparar dados para envio
    const dadosEnvio = {
        _token: jQuery('meta[name="csrf-token"]').attr('content'),
        nome: jQuery('#nome_completo').val(),
        artistico: jQuery('#nome_artistico').val(),
        cpf: jQuery('#cpf').val(),
        email: jQuery('#email').val(),
        telefone: jQuery('#telefone').val(),
        logradouro: jQuery('#logradouro').val(),
        numero: jQuery('#numero').val(),
        bairro: jQuery('#bairro').val(),
        cidade: jQuery('#cidade').val(),
        uf: jQuery('#estado').val(),
        cep: jQuery('#cep').val(),
        tituloMusica: jQuery('#titulo_musica').val(),
        letraMusica: jQuery('#letra_musica').val(),
        order_id: window.currentOrderId || ''
    };

    // Enviar requisição AJAX
    jQuery.ajax({
        url: contratoUrl,
        type: 'POST',
        data: dadosEnvio,
        success: function(response) {
            if (window.debug) {
            debug.log('[DEBUG] Resposta de sucesso:', response);
        }
            jQuery('#pageOverlay').hide();

            if (response.success) {
                // Exibir o contrato no modal
                const pdfUrl = response.file_url;
                jQuery('#contratoPreview').html('<embed width="100%" height="100%" src="' + pdfUrl + '" type="application/pdf">');

                // Configurar botão de download
                jQuery('#downloadContrato').attr('href', pdfUrl);
                jQuery('#downloadContrato').attr('download', response.file_name);

                // Atualizar o título do modal
                if (isGeracaoCompleta) {
                    jQuery('#contratoModalLabel').text('Contrato de Liberação');
                    jQuery('#enviarEmailContrato').show();
                } else {
                    jQuery('#contratoModalLabel').text('Contrato de Liberação - Versão Demo');
                    jQuery('#enviarEmailContrato').hide();
                }

                // Mostrar o modal
                try {
                    jQuery('.modal-backdrop').remove();
                    jQuery('body').removeClass('modal-open');
                    jQuery('body').css('overflow', '');
                    
                    const contratoModal = new bootstrap.Modal(document.getElementById('contratoModal'));
                    contratoModal.show();
                } catch (e) {
                    if (window.debug) {
            debug.error('[ERRO] Erro ao abrir modal:', e);
        }
                    alert('Contrato gerado com sucesso: ' + pdfUrl);
                    window.open(pdfUrl, '_blank');
                }
            } else {
                if (window.debug) {
            debug.error('[ERRO] Falha ao gerar contrato:', response);
        }
                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao gerar contrato',
                    text: response.message || 'Ocorreu um erro ao processar sua solicitação.');
            }
        },
        error: function(xhr, status, error) {
            if (window.debug) {
            debug.error('[ERRO] Falha na requisição AJAX:', {xhr, status, error);
        }
            jQuery('#pageOverlay').hide();

            Swal.fire({
                icon: 'error',
                title: 'Erro de comunicação',
                text: 'Não foi possível conectar ao servidor. Tente novamente.',
                footer: 'Código de erro: ' + xhr.status);
        });
}

// Disponibilizar globalmente
window.gerarContratoInline = gerarContratoInline;
