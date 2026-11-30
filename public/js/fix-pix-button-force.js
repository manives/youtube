/**
 * Script para forçar a restauração do botão PIX de maneira mais agressiva
 * Este script aplica múltiplas técnicas para garantir que o botão seja restaurado
 */

// Função para executar imediatamente
(function() {
    // Flag para controlar se o botão de cancelar PIX foi clicado recentemente
    let cancelarPixClicado = false;
    
    // Monitorar o clique no botão cancelar PIX
    document.addEventListener('click', function(e) {
        if (e.target && e.target.id === 'btn-cancelar-pix') {
            if (window.debug) {
                debug.log('[ForceFixPixButton] Botão cancelar PIX clicado, desativando restauração temporariamente');
            }
            cancelarPixClicado = true;
            
            // Resetar a flag após 3 segundos para permitir restaurações futuras
            setTimeout(function() {
                cancelarPixClicado = false;
            }, 3000);
        }
    });
    
    // Executar a função assim que o documento estiver pronto
    if (document.readyState === "complete" || document.readyState === "interactive") {
        setTimeout(forceFixPixButton, 0);
    } else {
        document.addEventListener("DOMContentLoaded", function() {
            setTimeout(forceFixPixButton, 0);
        });
    }
    
    // Executar periodicamente para garantir que o botão esteja sempre correto
    setInterval(function() {
        // Não executar se o botão cancelar PIX foi clicado recentemente
        if (!cancelarPixClicado) {
            forceFixPixButton();
        }
    }, 1000);
    
    // Também monitorar eventos de clique em todo o documento
    document.addEventListener("click", function(e) {
        // Não executar se o botão cancelar PIX foi clicado recentemente
        if (cancelarPixClicado) return;
        
        setTimeout(forceFixPixButton, 300);
        
        // Verificar se o botão clicado é o "Sim, cancelar" do SweetAlert2
        if (e.target && e.target.classList && e.target.classList.contains('swal2-confirm')) {
            const swalTitle = document.querySelector('.swal2-title');
            if (swalTitle && swalTitle.textContent && 
                (swalTitle.textContent.includes('Cancelar pagamento PIX') || 
                 swalTitle.textContent.includes('Cancelar'))) {
                
                if (window.debug) {
                    debug.log('[ForceFixPixButton] Botão "Sim, cancelar" do SweetAlert2 detectado');
                }
                
                // Força a restauração do botão PIX imediatamente
                setTimeout(function() {
                    resetPixButton();
                    // Tentar novamente após um pequeno delay
                    setTimeout(resetPixButton, 500);
                    setTimeout(resetPixButton, 1000);
                    setTimeout(resetPixButton, 2000);
                }, 100);
            }
        }
    });
    
    // Função para forçar a restauração do botão
    function forceFixPixButton() {
        // Não executar se o botão cancelar PIX foi clicado recentemente
        if (cancelarPixClicado) return;
        
        if (!document.getElementById('btn-pagar-pix')) return;
        
        // Verificar se há um SweetAlert de cancelamento de PIX aberto
        const swalTitle = document.querySelector('.swal2-title');
        const isCancelPIXSwal = swalTitle && 
                                swalTitle.textContent && 
                                swalTitle.textContent.includes('Cancelar pagamento PIX');
        
        // Se houver um SweetAlert de cancelamento aberto, não prosseguir
        if (isCancelPIXSwal) {
            if (window.debug) {
                debug.log('[ForceFixPixButton] SweetAlert de cancelamento PIX detectado, não restaurando botão');
            }
            return;
        }
        
        const btnPixHtml = document.getElementById('btn-pagar-pix').innerHTML || '';
        
        // Verificar se o botão está no estado de carregamento/processamento
        if (btnPixHtml.includes('spinner') || 
            btnPixHtml.includes('Processando') || 
            btnPixHtml.includes('Carregando')) {
            
            if (window.debug) {
                debug.log('[ForceFixPixButton] Botão PIX encontrado em estado de carregamento, restaurando...');
            }
            
            // Verificar se estamos dentro de um modal de pagamento aberto
            const pagamentoModalAberto = document.querySelector('.modal.show #pagamento-qrcode') !== null;
            const swalAberto = document.querySelector('.swal2-container.swal2-shown') !== null;
            
            // Se não estamos em um modal de pagamento ou em um SweetAlert, restaurar o botão
            if (!pagamentoModalAberto && !swalAberto) {
                resetPixButton();
            } else {
                if (window.debug) {
                    debug.log('[ForceFixPixButton] Modal de pagamento ou SweetAlert ainda aberto, não restaurando o botão');
                }
            }
        }
    }
    
    // Função para resetar o botão PIX para o estado original
    function resetPixButton() {
        const btnPix = document.getElementById('btn-pagar-pix');
        if (!btnPix) return;

        // Se o botão já tiver a classe de sucesso, não restaurar
        if (btnPix.classList.contains('btn-outline-success')) return;

        // Restaurar o texto original do botão PIX sem valor
        btnPix.disabled = false;
        btnPix.innerHTML = '<i class="fas fa-qrcode me-2"></i>Pagar com PIX';
        if (window.debug) {
            debug.log('[ForceFixPixButton] Botão PIX forçadamente restaurado para: ' + btnPix.innerHTML);
        }
    }
    
    // Restaurar o botão quando sair de um sweetalert
    document.addEventListener('click', function(e) {
        // Não executar se o botão cancelar PIX foi clicado recentemente
        if (cancelarPixClicado) return;
        
        if (e.target.classList.contains('swal2-confirm') || 
            e.target.classList.contains('swal2-cancel') || 
            e.target.classList.contains('swal2-close')) {
            setTimeout(forceFixPixButton, 300);
        }
    });
    
    // Verificar quando o modal de pagamento é fechado
    const observer = new MutationObserver(function(mutations) {
        // Não executar se o botão cancelar PIX foi clicado recentemente
        if (cancelarPixClicado) return;
        
        mutations.forEach(function(mutation) {
            if (mutation.attributeName === 'class' && 
                mutation.target.id === 'pagamentoModal' && 
                !mutation.target.classList.contains('show')) {
                setTimeout(forceFixPixButton, 300);
            }
        });
    });
    
    // Iniciar observação do modal quando estiver disponível
    if (document.getElementById('pagamentoModal')) {
        observer.observe(document.getElementById('pagamentoModal'), { attributes: true });
    } else {
        // Se o modal não existe ainda, verificar periodicamente
        const checkInterval = setInterval(function() {
            if (document.getElementById('pagamentoModal')) {
                observer.observe(document.getElementById('pagamentoModal'), { attributes: true });
                clearInterval(checkInterval);
            }
        }, 500);
    }

    // Observador específico para o botão "Sim, cancelar" do SweetAlert
    document.addEventListener('click', function(e) {
        // Verificar se o elemento clicado é o botão de confirmação do SweetAlert
        if (e.target && e.target.classList && 
            e.target.classList.contains('swal2-confirm') && 
            e.target.style.backgroundColor.includes('rgb(220, 53, 69)')) {
            
            // Verificar se é o modal de cancelamento de PIX
            const swalTitle = document.querySelector('.swal2-title');
            if (swalTitle && swalTitle.textContent && swalTitle.textContent.includes('Cancelar pagamento PIX')) {
                if (window.debug) {
                    debug.log('[ForceFixPixButton] Botão "Sim, cancelar" do SweetAlert detectado!');
                }
                
                // Adicionar um pequeno atraso para garantir que a confirmação seja processada primeiro
                setTimeout(function() {
                    if (window.debug) {
                        debug.log('[ForceFixPixButton] Executando limpeza após confirmação...');
                    }
                    
                    // 1. Fechar todos os modais do Bootstrap
                    $('.modal').each(function() {
                        const modalInstance = bootstrap.Modal.getInstance(this);
                        if (modalInstance) {
                            modalInstance.hide();
                        }
                    });
                    
                    // 2. Fechar qualquer SweetAlert em aberto
                    if (typeof Swal !== 'undefined') {
                        Swal.close();
                    }
                    
                    // 3. Restaurar o botão PIX para seu estado original sem valor
                    const btnPix = document.getElementById('btn-pagar-pix');
                    if (btnPix) {
                        // Restaurar o texto original do botão PIX sem valor
                        btnPix.disabled = false;
                        btnPix.innerHTML = '<i class="fas fa-qrcode me-2"></i>Pagar com PIX';
                        if (window.debug) {
                            debug.log('[ForceFixPixButton] Botão PIX restaurado após cancelamento confirmado!');
                        }
                    }
                    
                    // 4. Tentar usar outras funções de restauração também
                    if (typeof window.restaurarBotaoPix === 'function') {
                        window.restaurarBotaoPix();
                    }
                    
                    // 5. Ocultar overlay de página, se estiver visível
                    document.querySelectorAll('#pageOverlay, .overlay').forEach(function(overlay) {
                        overlay.style.display = 'none';
                    });
                    
                    // 6. Remover estado de carregamento de qualquer outro botão de pagamento
                    document.querySelectorAll('#btn-pagar-cartao').forEach(function(btn) {
                        if (btn.innerHTML.includes('spinner') || btn.innerHTML.includes('Processando') || btn.innerHTML.includes('Carregamento')) {
                            // Restaurar botão cartão sem valor
                            btn.disabled = false;
                            btn.innerHTML = '<i class="fas fa-credit-card me-2"></i>Pagar com Cartão';
                        }
                    });
                    
                    // 7. Tentar novamente após atrasos adicionais para garantir que funcionou
                    [500, 1000, 2000].forEach(function(delay) {
                        setTimeout(resetPixButton, delay);
                    });
                }, 200);
            }
        }
    }, true); // Usar captura para garantir que o evento seja processado antes de outros handlers
})(); 