/**
 * Correções para o sistema de assinatura digital
 * - Desativa SMS temporariamente
 * - Atualiza mensagem do WhatsApp
 * - Ajusta limite de tentativas para 5
 */

$(document).ready(function() {
    if (window.debug) {
        debug.log('🔧 [ASSINATURA] Aplicando correções do sistema de assinatura digital...');
    }
    
    // 1. Desativar botão SMS temporariamente
    const btnSMS = document.getElementById('btn-reenvio-sms');
    if (btnSMS) {
        btnSMS.style.display = 'none';
        btnSMS.disabled = true;
        if (window.debug) {
            debug.log('📱 [SMS] Botão SMS desativado temporariamente');
        }
    }
    
    // 2. Atualizar limite de tentativas para 5
    if (typeof window.maxTentativasSemSMS !== 'undefined') {
        window.maxTentativasSemSMS = 5;
        if (window.debug) {
            debug.log('🔢 [TENTATIVAS] Limite atualizado para 5 tentativas');
        }
    }
    
    // 3. Sobrescrever função do WhatsApp com nova mensagem
    window.abrirSuporteWhatsApp = function() {
        if (window.debug) {
            debug.log('💬 [WHATSAPP] Abrindo suporte via WhatsApp com nova mensagem...');
        }

        Swal.fire({
            title: '💬 Suporte via WhatsApp',
            html: `
                <div class="text-start">
                    <p>Precisa de ajuda para validar sua assinatura digital?</p>
                    <div class="alert alert-success">
                        <i class="fab fa-whatsapp me-2"></i>
                        <strong>Nossa equipe está pronta para ajudar!</strong>
                    </div>
                    <p class="small text-muted">
                        Você será direcionado para o WhatsApp onde nossa equipe poderá:
                    </p>
                    <ul class="small text-muted">
                        <li>Fornecer o código de validação</li>
                        <li>Verificar o status do seu pedido</li>
                        <li>Resolver problemas técnicos</li>
                    </ul>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: '<i class="fab fa-whatsapp me-1"></i>Abrir WhatsApp',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#25D366',
            cancelButtonColor: '#6c757d'
        }).then((result) => {
            if (result.isConfirmed) {
                abrirWhatsAppCorrigido();
            }
        });
    };
    
    // Função para abrir WhatsApp com nova mensagem
    function abrirWhatsAppCorrigido() {
        if (window.debug) {
            debug.log('💬 [WHATSAPP] Abrindo WhatsApp com mensagem corrigida...');
        }

        // Número do WhatsApp para suporte
        const numeroWhatsApp = '5571988855400';

        // Nova mensagem conforme solicitado
        const emailUsuario = $('#email-assinatura').text() || (typeof window.getCedenteEmail === 'function' ? window.getCedenteEmail() : $('#email').val()) || 'não informado';
        const mensagem = encodeURIComponent(`Não consegui validar minha assinatura digital, como faço para obter o código?

Email: ${emailUsuario}`.trim());

        // URL do WhatsApp
        const urlWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${mensagem}`;

        // Abrir WhatsApp
        window.open(urlWhatsApp, '_blank');

        // Mostrar confirmação
        Swal.fire({
            title: '✅ WhatsApp Aberto!',
            text: 'Você foi direcionado para o WhatsApp. Nossa equipe responderá em breve.',
            icon: 'success',
            timer: 3000,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
        });

        if (window.debug) {
            debug.log('✅ [WHATSAPP] WhatsApp aberto com sucesso');
        }
    }
    
    // 4. Atualizar texto de orientação
    const textoOrientacao = document.querySelector('#opcoes-recuperacao small');
    if (textoOrientacao) {
        textoOrientacao.textContent = 'Entre em contato conosco para obter ajuda com a validação';
    }
    
    if (window.debug) {
        debug.log('✅ [ASSINATURA] Todas as correções aplicadas com sucesso');
    }
}); 