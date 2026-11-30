// Bootstrap Modal Fix - Correção para problemas de backdrop e inicialização
debug.log('🔧 Carregando correções para modais Bootstrap...');

(function() {
    'use strict';

    // Fix 1: Interceptar erros de backdrop
    const originalModalConstructor = window.bootstrap?.Modal;
    
    if (originalModalConstructor) {
        window.bootstrap.Modal = function(element, options) {
            try {
                // Garantir que options seja um objeto
                options = options || {};
                
                // Se backdrop for undefined, definir como true
                if (typeof options.backdrop === 'undefined') {
                    options.backdrop = true;
                }
                
                if (window.debug) {
                    debug.log('🔧 [MODAL-FIX] Criando modal com opções seguras:', options);
                }
                return new originalModalConstructor(element, options);
            } catch (error) {
                if (window.debug) {
                    debug.error('❌ [MODAL-FIX] Erro ao criar modal:', error);
                }
                
                // Fallback: tentar com opções mínimas
                try {
                    return new originalModalConstructor(element, { backdrop: true, keyboard: true });
                } catch (fallbackError) {
                    if (window.debug) {
                        debug.error('❌ [MODAL-FIX] Fallback também falhou:', fallbackError);
                    }
                    return null;
                }
            }
        };
        
        // Copiar métodos estáticos
        Object.keys(originalModalConstructor).forEach(key => {
            if (typeof originalModalConstructor[key] === 'function') {
                window.bootstrap.Modal[key] = originalModalConstructor[key];
            }
        });
        
        if (window.debug) {
            debug.log('✅ [MODAL-FIX] Bootstrap Modal wrapper aplicado');
        }
    }

    // Fix 2: Interceptar chamadas jQuery de modal
    if (typeof jQuery !== 'undefined') {
        const originalModal = jQuery.fn.modal;
        
        jQuery.fn.modal = function(option, ...args) {
            try {
                // Se option for um objeto, garantir que backdrop esteja definido
                if (typeof option === 'object' && option !== null) {
                    if (typeof option.backdrop === 'undefined') {
                        option.backdrop = true;
                    }
                }
                
                if (window.debug) {
                    debug.log('🔧 [MODAL-FIX] jQuery modal chamado com:', option);
                }
                return originalModal.call(this, option, ...args);
            } catch (error) {
                if (window.debug) {
                    debug.error('❌ [MODAL-FIX] Erro no jQuery modal:', error);
                }
                
                // Tentar com configurações padrão
                try {
                    return originalModal.call(this, { backdrop: true, keyboard: true });
                } catch (fallbackError) {
                    if (window.debug) {
                        debug.error('❌ [MODAL-FIX] jQuery modal fallback falhou:', fallbackError);
                    }
                    return this; // Retornar jQuery object para manter chaining
                }
            }
        };
        
        if (window.debug) {
            debug.log('✅ [MODAL-FIX] jQuery modal wrapper aplicado');
        }
    }

    // Fix 3: Listener global para erros de modal
    document.addEventListener('click', function(event) {
        const target = event.target;
        
        // Verificar se é um botão que abre modal
        if (target.hasAttribute('data-bs-toggle') && target.getAttribute('data-bs-toggle') === 'modal') {
            const modalTarget = target.getAttribute('data-bs-target');
            
            if (modalTarget) {
                if (window.debug) {
                    debug.log('🔧 [MODAL-FIX] Botão de modal detectado:', modalTarget);
                }
                
                // Aguardar um pouco e verificar se o modal foi criado corretamente
                setTimeout(() => {
                    const modalElement = document.querySelector(modalTarget);
                    if (modalElement) {
                        // Verificar se o modal tem backdrop
                        const backdrop = document.querySelector('.modal-backdrop');
                        if (!backdrop) {
                            if (window.debug) {
                                debug.log('🔧 [MODAL-FIX] Backdrop ausente, tentando recriar...');
                            }
                            
                            // Criar backdrop manualmente se necessário
                            const newBackdrop = document.createElement('div');
                            newBackdrop.className = 'modal-backdrop fade show';
                            document.body.appendChild(newBackdrop);
                        }
                    }
                }, 100);
            }
        }
    });

    // Fix 4: Limpar backdrops órfãos
    function limparBackdropsOrfaos() {
        const backdrops = document.querySelectorAll('.modal-backdrop');
        const modalsAbertos = document.querySelectorAll('.modal.show');
        
        if (backdrops.length > modalsAbertos.length) {
            if (window.debug) {
                debug.log('🧹 [MODAL-FIX] Limpando backdrops órfãos...');
            }
            
            // Remover backdrops extras
            for (let i = modalsAbertos.length; i < backdrops.length; i++) {
                backdrops[i].remove();
            }
        }
    }

    // Fix 5: Observer para detectar problemas de modal
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList') {
                // Verificar se backdrops foram adicionados
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType === Node.ELEMENT_NODE && 
                        node.classList && 
                        node.classList.contains('modal-backdrop')) {
                        if (window.debug) {
                            debug.log('🔧 [MODAL-FIX] Backdrop detectado via observer');
                        }
                    }
                });
                
                // Limpar backdrops órfãos periodicamente
                setTimeout(limparBackdropsOrfaos, 500);
            }
        });
    });

    // Observar mudanças no body
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // Fix 6: Interceptar erros de JavaScript relacionados a modais
    window.addEventListener('error', function(event) {
        if (event.message && 
            (event.message.includes('backdrop') || 
             event.message.includes('modal') ||
             event.message.includes('Modal'))) {
            
            if (window.debug) {
                debug.log('🔧 [MODAL-FIX] Erro de modal interceptado:', event.message);
            }
            
            // Tentar limpar estado de modais
            setTimeout(() => {
                const modalsAbertos = document.querySelectorAll('.modal.show');
                if (modalsAbertos.length === 0) {
                    // Se não há modais abertos, remover todos os backdrops
                    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
                        backdrop.remove();
                    });
                    
                    // Remover classes do body
                    document.body.classList.remove('modal-open');
                    document.body.style.overflow = '';
                    document.body.style.paddingRight = '';
                }
            }, 100);
            
            event.preventDefault();
            return false;
        }
    });

    if (window.debug) {
        debug.log('✅ [MODAL-FIX] Correções para modais Bootstrap aplicadas');
    }

})(); 