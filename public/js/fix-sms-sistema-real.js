/**
 * Script para corrigir o sistema de SMS na aplicação real
 * Garante que o timer e o reenvio funcionem corretamente
 */

$(document).ready(function() {
    if (window.debug) {
        debug.log('🔧 [SMS FIX] Iniciando correções do sistema SMS...');
    // Verificar se estamos na página de assinatura digital
    if (!$('#modalAssinaturaDigital').length) {
        if (window.debug) {
            debug.log('ℹ️ [SMS FIX] Modal de assinatura não encontrado, pulando correções');
        }
        return;
    }
    
    // Aguardar modal estar pronto
    $('#modalAssinaturaDigital').on('shown.bs.modal', function() {
        if (window.debug) {
            debug.log('🔧 [SMS FIX] Modal de assinatura aberto, aplicando correções...');
        }
        
        // Corrigir botão de reenvio SMS
        corrigirBotaoReenvioSMS();
        
        // Verificar dados necessários
        verificarDadosNecessarios();
        
        // Corrigir timer se ativo
        verificarECorrigirTimer(););
    
    function corrigirBotaoReenvioSMS() {
        const btnReenvioSMS = $('#btn-reenvio-sms');
        
        if (!btnReenvioSMS.length) {
            if (window.debug) {
                debug.warn('⚠️ [SMS FIX] Botão de reenvio SMS não encontrado');
            }
            return;
        // Garantir que o botão tenha o evento correto
        btnReenvioSMS.off('click').on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            if (window.debug) {
                debug.log('📱 [SMS FIX] Botão de reenvio clicado');
            // Verificar se a função existe
            if (typeof window.solicitarReenvioSMS === 'function') {
                window.solicitarReenvioSMS();
            } else if (typeof enviarCodigoViaSMS === 'function') {
                enviarCodigoViaSMS();
            } else {
                if (window.debug) {
                    debug.error('❌ [SMS FIX] Função de envio SMS não encontrada');
                }
                enviarSMSFallback(););
        
        if (window.debug) {
            debug.log('✅ [SMS FIX] Botão de reenvio SMS corrigido');
        }
    function verificarDadosNecessarios() {
        const email = $('#email-assinatura').text();
        const orderId = $('#order_id_assinatura').val();
        const telefone = $('#telefone').val();
        
        if (window.debug) {
            debug.log('🔍 [SMS FIX] Verificando dados:', {
        }
            email: email || 'NÃO ENCONTRADO',
            orderId: orderId || 'NÃO ENCONTRADO',
            telefone: telefone || 'NÃO ENCONTRADO',
            paymentId: window.paymentId || 'NÃO DEFINIDO'
        );
        
        // Definir dados padrão se não existirem
        if (!email && $('#email').val()) {
            $('#email-assinatura').text($('#email').val());
            if (window.debug) {
                debug.log('🔧 [SMS FIX] Email corrigido:', $('#email').val());
            }
        }
        
        if (!telefone && $('#telefone').val()) {
            if (window.debug) {
                debug.log('🔧 [SMS FIX] Telefone disponível:', $('#telefone').val());
            }
        }
    }
    
    function verificarECorrigirTimer() {
        const ultimoEnvioSMS = localStorage.getItem('ultimoEnvioSMS');
        
        if (ultimoEnvioSMS) {
            const agora = new Date().getTime();
            const tempoEspera = 2 * 60 * 1000; // 2 minutos
            const tempoPassado = agora - parseInt(ultimoEnvioSMS);
            
            if (tempoPassado < tempoEspera) {
                const tempoRestanteSeg = Math.ceil((tempoEspera - tempoPassado) / 1000);
                if (window.debug) {
                    debug.log(`⏱️ [SMS FIX] Timer ativo detectado: ${tempoRestanteSegs restantes`);
                }
                
                // Iniciar timer visual
                if (typeof iniciarTimerBotaoSMSComTempo === 'function') {
                    iniciarTimerBotaoSMSComTempo(tempoRestanteSeg);
                } else {
                    iniciarTimerFallback(tempoRestanteSeg);
                }
            }
        }
    }
    
    function enviarSMSFallback() {
        if (window.debug) {
            debug.log('🔧 [SMS FIX] Usando função fallback para envio SMS');
        // Obter dados
        const email = $('#email-assinatura').text() || $('#email').val() || 'teste@exemplo.com';
        const telefone = $('#telefone').val() || '71999999999';
        const orderId = $('#order_id_assinatura').val();
        const paymentId = window.paymentId || orderId;
        
        if (!paymentId) {
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Dados do pagamento não encontrados. Recarregue a página e tente novamente.');
            return;
        }
        
        // Mostrar loading
        Swal.fire({
            title: '📱 Enviando SMS...',
            text: 'Por favor, aguarde...',
            icon: 'info',
            allowOutsideClick: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            });
        
        // Fazer requisição
        fetch('/api/twilio/send-validation-sms', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
            },
            body: JSON.stringify({
                phone_number: telefone,
                email: email,
                payment_id: window.paymentId || null,
                order_id: orderId || null
            })
        })
        .then(response => response.json())
        .then(data => {
            Swal.close();
            
            if (data.success) {
                // Salvar timestamp
                localStorage.setItem('ultimoEnvioSMS', new Date().getTime().toString());
                
                // Iniciar timer
                if (typeof iniciarTimerBotaoSMS === 'function') {
                    iniciarTimerBotaoSMS();
                } else {
                    iniciarTimerFallback(120);
                }
                
                Swal.fire({
                    icon: 'success',
                    title: 'SMS Enviado!',
                    text: `Código enviado para ${data.phone_masked || 'seu telefone'}`,
                    timer: 3000,
                    showConfirmButton: false);
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: data.message || 'Erro ao enviar SMS');
            }
        })
        .catch(error => {
            Swal.close();
            if (window.debug) {
                debug.error('❌ [SMS FIX] Erro:', error);
            }
            
            Swal.fire({
                icon: 'error',
                title: 'Erro de Conexão',
                text: 'Não foi possível enviar o SMS. Tente novamente.'););
    }
    
    function iniciarTimerFallback(tempoSegundos) {
        const btnReenvioSMS = $('#btn-reenvio-sms');
        const textoBotao = $('#texto-btn-sms');
        
        if (!btnReenvioSMS.length) return;
        
        let tempoRestante = tempoSegundos;
        btnReenvioSMS.prop('disabled', true);
        btnReenvioSMS.removeClass('btn-link').addClass('btn-secondary');
        
        const timer = setInterval(() => {
            const minutos = Math.floor(tempoRestante / 60);
            const segundos = tempoRestante % 60;
            const tempoFormatado = minutos > 0 ? `${minutos}:${segundos.toString().padStart(2, '0')}` : `${segundos}s`;
            
            if (textoBotao.length) {
                textoBotao.text(`Reenviar código via SMS (${tempoFormatado})`);
            } else {
                btnReenvioSMS.html(`<i class="fas fa-mobile-alt me-1"></i>Reenviar código via SMS (${tempoFormatado})`);
            }
            
            tempoRestante--;
            
            if (tempoRestante < 0) {
                clearInterval(timer);
                btnReenvioSMS.prop('disabled', false);
                btnReenvioSMS.removeClass('btn-secondary').addClass('btn-link');
                
                if (textoBotao.length) {
                    textoBotao.text('Reenviar código via SMS');
                } else {
                    btnReenvioSMS.html('<i class="fas fa-mobile-alt me-1"></i>Reenviar código via SMS');
                }
                
                if (window.debug) {
                    debug.log('✅ [SMS FIX] Timer finalizado');
                }
            }
        , 1000);
        
        if (window.debug) {
            debug.log(`⏱️ [SMS FIX] Timer iniciado: ${tempoSegundoss`);
        }
    }
    
    if (window.debug) {
        debug.log('✅ [SMS FIX] Correções do sistema SMS aplicadas');); 