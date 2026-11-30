/**
 * Manipulador dedicado para o botão "Sim, cancelar" do SweetAlert
 * Este script garante que todos os modais sejam fechados e o botão PIX seja restaurado
 * quando o usuário confirma o cancelamento do pagamento PIX.
 */

// Observador usando MutationObserver para detectar a adição do botão "Sim, cancelar" no DOM
(function() {
    // Armazenar referência ao observador
    let swalObserver = null;
    
    // Função para restaurar o botão PIX para seu estado original
    function forceRestorePixButton() {
        if (window.debug) {
            if (window.debug) {
                debug.log('[SimCancelarHandler] Restaurando botão PIX forçadamente');
            }
        }
        
        try {
            // Obter o valor correto para exibição
            let valorExibicao = window.valorOriginalTaxa || 0;
            if (typeof window.valorFinalComDesconto !== 'undefined') {
                valorExibicao = window.valorFinalComDesconto;
            }
            const valorFormatado = 'R$ ' + valorExibicao.toFixed(2).replace('.', ',');
            
            // Restaurar o botão PIX usando várias abordagens
            // 1. Abordagem jQuery
            $('#btn-pagar-pix').prop('disabled', false)
                              // .html('<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ' + valorFormatado);
                              .html('<i class="fas fa-qrcode me-2"></i>Pagar com PIX');
            
            // 2. Abordagem DOM direta
            const btnPix = document.getElementById('btn-pagar-pix');
            if (btnPix) {
                btnPix.disabled = false;
                // btnPix.innerHTML = '<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ' + valorFormatado;
                btnPix.innerHTML = '<i class="fas fa-qrcode me-2"></i>Pagar com PIX';
            }
            
            // 3. Tentar usar funções existentes
            if (typeof window.restaurarBotaoPix === 'function') {
                window.restaurarBotaoPix();
            }
            
            if (typeof window.fixPixButton === 'function') {
                window.fixPixButton();
            }
            
            if (window.debug) {
                if (window.debug) {
                    debug.log('[SimCancelarHandler] Botão PIX restaurado');
                }
            }
            return true;
        } catch (error) {
            if (window.debug) {
                if (window.debug) {
                    debug.error('[SimCancelarHandler] Erro ao restaurar botão PIX:', error);
                }
            }
            return false;
        }
    }
    
    // Função para fechar todos os modais abertos
    function closeAllModals() {
        if (window.debug) {
            if (window.debug) {
                debug.log('[SimCancelarHandler] Fechando todos os modais');
            }
        }
        
        try {
            // 1. Fechar modais do Bootstrap usando jQuery
            $('.modal').modal('hide');
            
            // 2. Fechar modais do Bootstrap usando instâncias
            document.querySelectorAll('.modal').forEach(function(modal) {
                try {
                    const modalInstance = bootstrap.Modal.getInstance(modal);
                    if (modalInstance) {
                        modalInstance.hide();
                    }
                } catch (e) {
                    if (window.debug) {
                if (window.debug) {
                    debug.warn('[SimCancelarHandler] Erro ao fechar modal:', e);
                }
            }
                }
            });
            
            // 3. Fechar SweetAlerts
            if (typeof Swal !== 'undefined') {
                Swal.close();
            }
            
            // 4. Ocultar overlays
            document.querySelectorAll('#pageOverlay, .overlay, .modal-backdrop').forEach(function(overlay) {
                overlay.style.display = 'none';
            });
            
            // 5. Remover classes modal-open do body
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            
            if (window.debug) {
                if (window.debug) {
                    debug.log('[SimCancelarHandler] Modais fechados');
                }
            }
            return true;
        } catch (error) {
            if (window.debug) {
                if (window.debug) {
                    debug.error('[SimCancelarHandler] Erro ao fechar modais:', error);
                }
            }
            return false;
        }
    }
    
    // Função para verificar mudanças no DOM e procurar pelo botão "Sim, cancelar"
    function setupSwalObserver() {
        if (swalObserver) {
            swalObserver.disconnect();
        }
        
        swalObserver = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.addedNodes && mutation.addedNodes.length) {
                    for (let i = 0; i < mutation.addedNodes.length; i++) {
                        const node = mutation.addedNodes[i];
                        
                        // Verificar se é um elemento do SweetAlert
                        if (node.classList && node.classList.contains('swal2-container')) {
                            // Procurar pelo título "Cancelar pagamento PIX"
                            setTimeout(function() {
                                const title = document.querySelector('.swal2-title');
                                if (title && title.textContent && title.textContent.includes('Cancelar pagamento PIX')) {
                                    if (window.debug) {
                                        if (window.debug) {
                                            debug.log('[SimCancelarHandler] SweetAlert de cancelamento PIX detectado');
                                        }
                                    }
                                    
                                    // Procurar pelo botão "Sim, cancelar"
                                    const confirmButton = document.querySelector('.swal2-confirm');
                                    if (confirmButton) {
                                        if (window.debug) {
                                            if (window.debug) {
                                                debug.log('[SimCancelarHandler] Adicionando handler ao botão "Sim, cancelar"');
                                            }
                                        }
                                        
                                        // Adicionar um handler de clique
                                        confirmButton.addEventListener('click', function() {
                                            if (window.debug) {
                                                if (window.debug) {
                                                    debug.log('[SimCancelarHandler] Botão "Sim, cancelar" clicado');
                                                }
                                            }
                                            
                                            // Programar várias tentativas para garantir que funcione
                                            setTimeout(function() {
                                                forceRestorePixButton();
                                                closeAllModals();
                                            }, 200);
                                            
                                            setTimeout(function() {
                                                forceRestorePixButton();
                                                closeAllModals();
                                            }, 500);
                                            
                                            setTimeout(function() {
                                                forceRestorePixButton();
                                                closeAllModals();
                                            }, 1000);
                                        });
                                    }
                                }
                            }, 100);
                        }
                    }
                }
            });
        });
        
        // Iniciar observação do documento inteiro
        swalObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        if (window.debug) {
            if (window.debug) {
                debug.log('[SimCancelarHandler] Observador do SweetAlert configurado');
            }
        }
    }
    
    // Configurar o observador quando o documento estiver pronto
    if (document.readyState === "complete" || document.readyState === "interactive") {
        setupSwalObserver();
    } else {
        document.addEventListener("DOMContentLoaded", setupSwalObserver);
    }
    
    // Também adicionar um handler de clique para garantir a captura
    document.addEventListener('click', function(e) {
        if (e.target && e.target.classList && 
            e.target.classList.contains('swal2-confirm') && 
            e.target.style.backgroundColor.includes('rgb(220, 53, 69)')) {
            
            // Verificar se é o modal de cancelamento de PIX
            const swalTitle = document.querySelector('.swal2-title');
            if (swalTitle && swalTitle.textContent && swalTitle.textContent.includes('Cancelar pagamento PIX')) {
                if (window.debug) {
                    if (window.debug) {
                        debug.log('[SimCancelarHandler] Clique no botão "Sim, cancelar" detectado');
                    }
                }
                
                // Programar múltiplas tentativas para garantir que funcione
                [100, 300, 500, 1000, 2000].forEach(function(delay) {
                    setTimeout(function() {
                        forceRestorePixButton();
                        closeAllModals();
                    }, delay);
                });
            }
        }
    }, true); // Usar captura para garantir que o evento seja processado antes de outros handlers
})(); 