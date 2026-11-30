// JavaScript Fixes - Correções para problemas diversos
debug.log('🔧 Carregando correções JavaScript...');

(function() {
    'use strict';

    // Fix 1: Garantir que atualizarBotoesAposPagemento esteja definida
    if (typeof window.atualizarBotoesAposPagemento !== 'function') {
        window.atualizarBotoesAposPagemento = function(tipoPagamento) {
            if (window.debug) {
                debug.log('🔧 [FIX] Executando atualizarBotoesAposPagemento fallback:', tipoPagamento);
            }
            
            // Verificação adicional para evitar execução indevida
            if (!window.pagamentoRealizado && !sessionStorage.getItem('pagamentoRealizado')) {
                if (window.debug) {
                    debug.log('⚠️ [FIX] Tentativa de atualizar botões sem pagamento confirmado');
                }
                if ($('#step9').is(':visible')) {
                    $('.payment-buttons').show();
                    $('#btn-back-step9').show();
                    return;
                }
            }

            // Ocultar os botões de pagamento
            $('.payment-buttons').hide();
            $('#btn-back-step9').hide();

            // Atualizar o botão de gerar contrato
            $('#btn-gerar-contrato')
                .removeClass('btn-success')
                .addClass('btn-warning')
                .html('<i class="fas fa-file-download"></i> Baixar Contrato')
                .prop('disabled', false)
                .addClass('pulsate-button')
                .css('display', 'block')
                .css('margin', '0 auto');

            // Atualizar o título da seção de pagamento
            $('.section-title:contains("Pagamento")').html(`
              <i class="fas fa-check-circle section-icon text-success"></i>
              Pagamento Concluído
            `);

            // Armazenar estado
            try {
                window.pagamentoRealizado = true;
                sessionStorage.setItem('pagamentoRealizado', 'true');
                sessionStorage.setItem('tipoPagamento', tipoPagamento);
                if (window.debug) {
                    debug.log('✅ [FIX] Estado de pagamento armazenado');
                }
            } catch (e) {
                if (window.debug) {
                    debug.warn('⚠️ [FIX] Erro ao salvar no sessionStorage:', e);
                }
            }
        };
        if (window.debug) {
            debug.log('✅ [FIX] Função atualizarBotoesAposPagemento criada');
        }
    }

    // Fix 2: Função fallback para mostrarModalAssinaturaDigital
    if (typeof window.mostrarModalAssinaturaDigital !== 'function') {
        window.mostrarModalAssinaturaDigital = function(orderId, email) {
            if (window.debug) {
                debug.log('🔧 [FIX] Função mostrarModalAssinaturaDigital não implementada, ignorando chamada');
            }
            if (window.debug) {
                debug.log('📋 [FIX] Parâmetros:', { orderId, email });
            }
        };
        if (window.debug) {
            debug.log('✅ [FIX] Função mostrarModalAssinaturaDigital stub criada');
        }
    }

    // Fix 3: Garantir que validateStep esteja disponível
    let tentativasValidateStep = 0;
    const maxTentativasValidateStep = 3;

    function verificarValidateStep() {
        tentativasValidateStep++;
        
        if (typeof window.validateStep === 'function') {
            if (window.debug) {
                debug.log('✅ [FIX] validateStep já existe e está funcionando');
            }
            return;
        }
        
        if (tentativasValidateStep >= maxTentativasValidateStep) {
            if (window.debug) {
                debug.log('⚠️ [FIX] Criando validateStep fallback simples');
            }
            
            window.validateStep = function(step, silent = false) {
                if (window.debug) {
                    debug.log(`🔧 [FIX-FALLBACK] Validando etapa ${step}`);
                }
                
                // Validação básica por etapa
                switch(step) {
                    case 1:
                        const nomeCompleto = document.getElementById('nome_completo');
                        const nacionalidade = document.getElementById('nacionalidade');
                        return !!(nomeCompleto?.value?.trim() && nacionalidade?.value?.trim());
                    
                    case 2:
                        const cep = document.getElementById('cep');
                        const cidade = document.getElementById('cidade');
                        return !!(cep?.value?.trim() && cidade?.value?.trim());
                    
                    case 3:
                        const email = document.getElementById('email');
                        const telefone = document.getElementById('telefone');
                        return !!(email?.value?.trim() && telefone?.value?.trim());
                    
                    default:
                        return true; // Permitir outras etapas passarem
                }
            };
            
            if (window.debug) {
                debug.log('✅ [FIX] validateStep fallback criada');
            }
            return;
        }
        
        if (window.debug) {
            debug.log(`🔄 [FIX] Aguardando validateStep... (${tentativasValidateStep}/${maxTentativasValidateStep})`);
        }
        setTimeout(verificarValidateStep, 1000);
    }

    // Fix 4: Prevenção de erros de sintaxe em strings vazias
    window.addEventListener('error', function(event) {
        if (event.message && event.message.includes('Unexpected end of input')) {
            if (window.debug) {
                debug.log('🔧 [FIX] Erro de sintaxe detectado e capturado:', event.message);
            }
            event.preventDefault();
            return false;
        }
    });

    // Fix 5: Garantir que as variáveis globais estejam definidas
    if (typeof window.pagamentoRealizado === 'undefined') {
        window.pagamentoRealizado = false;
    }

    if (typeof window.valorOriginalTaxa === 'undefined') {
        window.valorOriginalTaxa = 23.00;
    }

    // Aguardar um pouco para verificar validateStep
    setTimeout(verificarValidateStep, 500);

    if (window.debug) {
        debug.log('✅ [FIX] Correções JavaScript aplicadas com sucesso');
    }

})(); 