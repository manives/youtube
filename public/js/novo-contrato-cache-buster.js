/**
 * Cache Buster para Novo Contrato
 * Força recarregamento completo da página ao criar novo contrato
 */

// Função para criar URL com cache buster
function criarUrlComCacheBuster() {
    const urlBase = window.location.pathname;
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `${urlBase}?cb=${timestamp}-${random}`;
}

// Função principal para redirecionar com cache buster
function redirecionarNovoContrato() {
    if (window.debug) {
        if (window.debug) {
            debug.log('🔄 [CACHE-BUSTER] Iniciando redirecionamento com cache buster...');
        }
    }
    
    // Limpar dados de sessão
    try {
        sessionStorage.clear();
        localStorage.removeItem('dadosContrato');
        localStorage.removeItem('formularioPreenchido');
        localStorage.removeItem('ultimaValidacao');
        
        if (window.debug) {
            if (window.debug) {
                debug.log('✅ [CACHE-BUSTER] Dados de sessão limpos');
            }
        }
    } catch(e) {
        if (window.debug) {
            if (window.debug) {
                debug.warn('⚠️ [CACHE-BUSTER] Erro ao limpar sessão:', e);
            }
        }
    }
    
    // Limpar modals e overlays
    try {
        $('.modal-backdrop').remove();
        $('body').removeClass('modal-open');
        $('body').css('overflow', '');
        $('body').css('padding-right', '');
        $('body').attr('style', '');
        $('html').css('overflow', '');
        
        if (window.debug) {
            if (window.debug) {
                debug.log('✅ [CACHE-BUSTER] Layout limpo');
            }
        }
    } catch(e) {
        if (window.debug) {
            if (window.debug) {
                debug.warn('⚠️ [CACHE-BUSTER] Erro ao limpar layout:', e);
            }
        }
    }
    
    // Criar URL com cache buster
    const newUrl = criarUrlComCacheBuster();
    if (window.debug) {
        if (window.debug) {
            debug.log(`🚀 [CACHE-BUSTER] Redirecionando para: ${newUrl}`);
        }
    }
    
    // Redirecionar
    setTimeout(() => {
        window.location.href = newUrl;
    }, 500);
}

// Função para aplicar o comportamento ao botão
function aplicarCacheBusterAoBotao() {
    $(document).ready(function() {
        // Se a URL contém cb= ou reset= ou v=reset, significa que acabamos de iniciar um novo contrato
        if (window.location.search.includes('cb=') || window.location.search.includes('reset')) {
            if (window.debug) debug.log('🧹 [CACHE-BUSTER] Limpando campos do formulário para evitar auto-fill do navegador');
            
            setTimeout(() => {
                window.isClearingForm = true;
                // Limpa inputs de texto, selects e textareas (exceto hidden)
                $('input:not([type="hidden"]), select, textarea').val('');
                // Limpa checkboxes e radios
                $('input[type="checkbox"], input[type="radio"]').prop('checked', false);
                
                // Remove classes de erro diretamente
                $('.is-invalid, .is-valid').removeClass('is-invalid is-valid');
                $('.invalid-feedback, .error-message').hide();
                
                // Tenta usar a função oficial de limpeza se existir
                if (typeof window.limparCamposFormulario === 'function') {
                    window.limparCamposFormulario();
                }
                if (typeof window.limparMensagens === 'function') {
                    window.limparMensagens();
                }
                
                setTimeout(() => { window.isClearingForm = false; }, 2000);
            }, 100);
        }

        // Aguardar um pouco para garantir que outros scripts carregaram
        setTimeout(() => {
            const botaoNovoContrato = $('#btn-novo-contrato-central');
            
            if (botaoNovoContrato.length) {
                if (window.debug) {
                    if (window.debug) {
                        debug.log('✅ [CACHE-BUSTER] Botão "Novo Contrato" encontrado');
                    }
                }
                
                // Remover handlers existentes para evitar duplicação
                botaoNovoContrato.off('click.cachebuster');
                
                // Adicionar novo handler com namespace
                botaoNovoContrato.on('click.cachebuster', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    if (window.debug) {
                        if (window.debug) {
                            debug.log('🔄 [CACHE-BUSTER] Botão "Novo Contrato" clicado');
                        }
                    }
                    
                    // Mostrar feedback visual
                    const originalHtml = $(this).html();
                    $(this).html('<i class="fas fa-spinner fa-spin me-2"></i>Iniciando novo contrato...');
                    $(this).prop('disabled', true);
                    
                    // Executar redirecionamento
                    redirecionarNovoContrato();
                });
            } else {
                if (window.debug) {
                    if (window.debug) {
                        debug.warn('⚠️ [CACHE-BUSTER] Botão "Novo Contrato" não encontrado');
                    }
                }
            }
        }, 1000);
    });
}

// Função de teste
function testarCacheBuster() {
    if (window.debug) {
        if (window.debug) {
            debug.log('🧪 [TESTE] Testando geração de URLs randômicas:');
        }
    }
    for(let i = 0; i < 5; i++) {
        if (window.debug) {
            if (window.debug) {
                debug.log(`${i + 1}. ${criarUrlComCacheBuster()}`);
            }
        }
    }
}

// Inicializar quando o DOM estiver pronto
$(document).ready(function() {
    if (window.debug) {
        if (window.debug) {
            debug.log('🚀 [CACHE-BUSTER] Script carregado, aplicando ao botão...');
        }
    }
    
    // Aplicar comportamento ao botão
    aplicarCacheBusterAoBotao();
    
    // Expor função de teste globalmente
    window.testarCacheBuster = testarCacheBuster;
    
    if (window.debug) {
        if (window.debug) {
            debug.log('✅ [CACHE-BUSTER] Sistema inicializado com sucesso!');
        }
        if (window.debug) {
            debug.log('💡 Use testarCacheBuster() para testar a geração de URLs');
        }
    }
}); 