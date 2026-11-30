/**
 * SCRIPT PARA FORÇAR RECARREGAMENTO DE CSS
 * Resolve problemas de cache de estilos ao recarregar a página
 */

// Função para verificar se os estilos foram carregados corretamente
function verificarEstilosCarregados() {
    if (window.debug) {
        debug.log('🎨 [CSS] Verificando carregamento de estilos...');
    // Verificar se elementos-chave têm os estilos corretos
    const body = document.body;
    const computedStyle = window.getComputedStyle(body);
    
    // Verificar se o background do body foi aplicado
    const backgroundImage = computedStyle.backgroundImage;
    const backgroundColor = computedStyle.backgroundColor;
    
    if (window.debug) {
        debug.log('🎨 [CSS] Background atual:', {
    }
        backgroundImage,
        backgroundColor,
        fontFamily: computedStyle.fontFamily
    );
    
    // Se não há background gradient, pode ser que o CSS não carregou
    const temGradient = backgroundImage && backgroundImage.includes('gradient');
    const temBackgroundColor = backgroundColor && backgroundColor !== 'rgba(0, 0, 0, 0)';
    
    if (!temGradient && !temBackgroundColor) {
        if (window.debug) {
            debug.warn('⚠️ [CSS] Estilos podem não ter carregado corretamente');
        }
        return false;
    if (window.debug) {
        debug.log('✅ [CSS] Estilos carregados corretamente');
    }
    return true;
// Função para forçar recarregamento de CSS
function forcarRecarregamentoCss() {
    if (window.debug) {
        debug.log('🔄 [CSS] Forçando recarregamento de estilos...');
    // Obter todos os links de CSS
    const cssLinks = document.querySelectorAll('link[rel="stylesheet"]');
    
    cssLinks.forEach((link, index) => {
        // Criar novo link com timestamp para evitar cache
        const newLink = document.createElement('link');
        newLink.rel = 'stylesheet';
        newLink.type = 'text/css';
        newLink.href = link.href.split('?')[0] + '?v=' + Date.now();
        
        // Adicionar o novo link
        document.head.appendChild(newLink);
        
        // Remover o link antigo após o novo carregar
        newLink.onload = () => {
            if (link.parentNode) {
                link.parentNode.removeChild(link);
            }
            if (window.debug) {
                debug.log(`✅ [CSS] Link ${index + 1recarregado`);
            }
        };
        
        newLink.onerror = () => {
            if (window.debug) {
                debug.error(`❌ [CSS] Erro ao recarregar link ${index + 1`);
            }
        };);
    
    // Também forçar recarregamento de estilos inline se necessário
    const styleElements = document.querySelectorAll('style');
    styleElements.forEach((style, index) => {
        if (style.innerHTML.includes('body') || style.innerHTML.includes(':root')) {
            // Criar cópia do estilo para forçar re-aplicação
            const newStyle = document.createElement('style');
            newStyle.innerHTML = style.innerHTML;
            document.head.appendChild(newStyle);
            
            // Remover o estilo antigo após um pequeno delay
            setTimeout(() => {
                if (style.parentNode) {
                    style.parentNode.removeChild(style);
                }
                if (window.debug) {
                    debug.log(`✅ [CSS] Estilo inline ${index + 1recarregado`);
                }
            }, 100);
        });
}

// Função para adicionar versionamento a todos os assets
function adicionarVersionamentoAssets() {
    if (window.debug) {
        debug.log('🔢 [VERSIONING] Adicionando versionamento aos assets...');
    const timestamp = Date.now();
    
    // Versionar CSS
    document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
        if (!link.href.includes('?v=')) {
            link.href = link.href + '?v=' + timestamp;
        });
    
    // Versionar JS
    document.querySelectorAll('script[src]').forEach(script => {
        if (!script.src.includes('?v=') && !script.src.includes('cdn.') && !script.src.includes('googleapis')) {
            script.src = script.src + '?v=' + timestamp;
        });
    
    if (window.debug) {
        debug.log('✅ [VERSIONING] Versionamento aplicado');
    }
// Função para aplicar estilos críticos diretamente
function aplicarEstilosCriticos() {
    if (window.debug) {
        debug.log('🎯 [CSS] Aplicando estilos críticos...');
    // Estilos críticos que devem sempre estar presentes
    const estilosCriticos = `
        body {
            background: linear-gradient(135deg, #4e54c8, #8f94fb) !important;
            min-height: 100vh !important;
            font-family: 'Inter', sans-serif !important;
        }
        
        .page-header {
            background: linear-gradient(135deg, rgba(63,81,181,0.9) 0%, rgba(48,63,159,0.9) 100%) !important;
            color: #fff !important;
            padding: 120px 0 100px !important;
        }
        
        .form-card {
            background: white !important;
            border-radius: 20px !important;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1) !important;
            padding: 2rem !important;
        }
        
        .card-header {
            background: linear-gradient(135deg, #4352AF 0%, #364395 100%) !important;
            color: white !important;
            padding: 20px 25px !important;
        }
        
        .btn-primary {
            background-color: #4f66de !important;
            border-color: #4f66de !important;
        }
        
        .step.active {
            background-color: #4f66de !important;
            color: #FFFFFF !important;
        }
        
        .step.completed {
            background-color: #5CBA7D !important;
            color: white !important;
        }
    `;
    
    // Criar elemento style com estilos críticos
    const styleElement = document.createElement('style');
    styleElement.id = 'estilos-criticos';
    styleElement.innerHTML = estilosCriticos;
    
    // Remover estilo crítico anterior se existir
    const existingCritical = document.getElementById('estilos-criticos');
    if (existingCritical) {
        existingCritical.remove();
    }
    
    // Adicionar no head
    document.head.appendChild(styleElement);
    
    if (window.debug) {
        debug.log('✅ [CSS] Estilos críticos aplicados');
    }
// Função principal para resolver problemas de CSS
function resolverProblemasCss() {
    if (window.debug) {
        debug.log('🔧 [CSS] Iniciando resolução de problemas de CSS...');
    // 1. Verificar se os estilos estão carregados
    const estilosOk = verificarEstilosCarregados();
    
    if (!estilosOk) {
        if (window.debug) {
            debug.log('🔄 [CSS] Estilos não carregados corretamente, aplicando correções...');
        }
        
        // 2. Aplicar estilos críticos imediatamente
        aplicarEstilosCriticos();
        
        // 3. Forçar recarregamento de CSS
        setTimeout(() => {
            forcarRecarregamentoCss();
        }, 100);
        
        // 4. Adicionar versionamento
        setTimeout(() => {
            adicionarVersionamentoAssets();
        }, 200);
        
        // 5. Verificar novamente após um tempo
        setTimeout(() => {
            const estilosOkSegundaVerificacao = verificarEstilosCarregados();
            if (estilosOkSegundaVerificacao) {
                if (window.debug) {
                    debug.log('✅ [CSS] Problemas de CSS resolvidos com sucesso!');
                }
            else {
                if (window.debug) {
                    debug.warn('⚠️ [CSS] Problemas de CSS persistem, pode ser necessário recarregar a página');
                }
            }
        }, 1000);
    } else {
        if (window.debug) {
            debug.log('✅ [CSS] Estilos já estão carregados corretamente');
        }
    }
// Função para monitorar mudanças de estilo
function monitorarEstilos() {
    if (window.debug) {
        debug.log('👀 [CSS] Iniciando monitoramento de estilos...');
    // Observer para mudanças no DOM que podem afetar estilos
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.type === 'childList') {
                // Verificar se novos elementos CSS foram adicionados/removidos
                mutation.addedNodes.forEach((node) => {
                    if (node.tagName === 'LINK' && node.rel === 'stylesheet') {
                        if (window.debug) {
                            debug.log('🔗 [CSS] Novo link CSS detectado:', node.href);
                        }
                    }
                    if (node.tagName === 'STYLE') {
                        if (window.debug) {
                            debug.log('🎨 [CSS] Novo estilo inline detectado');
                        });
                
                mutation.removedNodes.forEach((node) => {
                    if (node.tagName === 'LINK' && node.rel === 'stylesheet') {
                        if (window.debug) {
                            debug.log('🗑️ [CSS] Link CSS removido:', node.href);
                        }
                    }
                    if (node.tagName === 'STYLE') {
                        if (window.debug) {
                            debug.log('🗑️ [CSS] Estilo inline removido');
                        }
                    });
            });
    );
    
    // Observar mudanças no head
    observer.observe(document.head, {
        childList: true,
        subtree: true);
    
    if (window.debug) {
        debug.log('✅ [CSS] Monitoramento de estilos ativo');
    }
// Executar quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    if (window.debug) {
        debug.log('📄 [CSS] DOM carregado, iniciando verificação de estilos...');
    }
    
    // Aguardar um pouco para garantir que os estilos tenham tempo de carregar
    setTimeout(() => {
        resolverProblemasCss();
        monitorarEstilos();
    }, 500););

// Executar também quando a página for totalmente carregada
window.addEventListener('load', function() {
    if (window.debug) {
        debug.log('🌐 [CSS] Página totalmente carregada, verificação final de estilos...');
    }
    
    setTimeout(() => {
        resolverProblemasCss();
    }, 100););

// Executar quando a página for mostrada (incluindo voltar do cache)
window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        if (window.debug) {
            debug.log('🔄 [CSS] Página restaurada do cache, verificando estilos...');
        }
        resolverProblemasCss();
    });

// Função global para uso manual
window.forcarRecarregamentoCss = forcarRecarregamentoCss;
window.resolverProblemasCss = resolverProblemasCss;
window.aplicarEstilosCriticos = aplicarEstilosCriticos;

debug.log('🎨 [CSS] Sistema de correção de CSS carregado!');
debug.log('🔧 [CSS] Funções disponíveis:');
debug.log('   • forcarRecarregamentoCss() - Força recarregamento de CSS');
debug.log('   • resolverProblemasCss() - Resolve problemas de CSS automaticamente');
debug.log('   • aplicarEstilosCriticos() - Aplica estilos críticos diretamente'); 