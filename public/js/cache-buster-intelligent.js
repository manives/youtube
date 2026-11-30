/**
 * Cache Buster Inteligente - compositor.top
 * 
 * Detecta DevTools e força atualização quando necessário
 * Evita loops infinitos e funciona consistentemente
 */

(function() {
    'use strict';
    
    // Usar sistema de debug existente
    if (window.debug && window.debug.log) {
        window.debug.log('🧠 [CACHE-BUSTER-INTELLIGENT] Inicializando sistema inteligente...');
    }
    
    // Flag para evitar execuções múltiplas
    let isInitialized = false;
    let devToolsDetected = false;
    
    // Função para detectar DevTools
    function detectDevTools() {
        const threshold = 160;
        const widthThreshold = window.outerWidth - window.innerWidth > threshold;
        const heightThreshold = window.outerHeight - window.innerHeight > threshold;
        
        return widthThreshold || heightThreshold;
    }
    
    // Função para verificar se cache está desatualizado
    function isCacheOutdated() {
        try {
            // Verificar meta tag de deploy
            const metaDeploy = document.querySelector('meta[name="deploy-timestamp"]');
            if (!metaDeploy) return false;
            
            const deployTime = parseInt(metaDeploy.content);
            const currentTime = Math.floor(Date.now() / 1000);
            const timeDiff = currentTime - deployTime;
            
            // Se deploy foi há mais de 5 minutos, cache pode estar desatualizado
            return timeDiff > 300;
        } catch (error) {
            if (window.debug && window.debug.warn) {
            window.debug.warn('⚠️ [CACHE-BUSTER-INTELLIGENT] Erro ao verificar cache:', error);
        }
            return false;
        }
    }
    
    // Função para forçar atualização sutil
    function forceSubtleUpdate() {
        if (window.debug && window.debug.log) {
            window.debug.log('🔄 [CACHE-BUSTER-INTELLIGENT] Forçando atualização sutil...');
        }
        
        // Adicionar timestamp único aos scripts existentes
        const scripts = document.querySelectorAll('script[src*=".js"]');
        let updatedCount = 0;
        
        scripts.forEach(script => {
            if (script.src && !script.src.includes('cdn') && !script.src.includes('pagseguro')) {
                try {
                    const originalSrc = script.src;
                    const separator = originalSrc.includes('?') ? '&' : '?';
                    const newSrc = originalSrc + separator + 'cb=' + Date.now();
                    
                    // Criar novo script
                    const newScript = document.createElement('script');
                    newScript.src = newSrc;
                    newScript.type = 'text/javascript';
                    
                    // Copiar atributos
                    if (script.defer) newScript.defer = true;
                    if (script.async) newScript.async = true;
                    
                    // Substituir
                    script.parentNode.replaceChild(newScript, script);
                    updatedCount++;
                    
                } catch (error) {
                    if (window.debug && window.debug.warn) {
                        window.debug.warn('⚠️ [CACHE-BUSTER-INTELLIGENT] Erro ao atualizar script:', error);
                    }
                }
            }
        });
        
        if (window.debug && window.debug.log) {
            window.debug.log(`✅ [CACHE-BUSTER-INTELLIGENT] ${updatedCount} scripts atualizados`);
        }
        
        // Mostrar notificação sutil
        showUpdateNotification(updatedCount);
    }
    
    // Função para mostrar notificação
    function showUpdateNotification(updatedCount) {
        // Remover notificação existente
        const existingNotification = document.getElementById('cache-update-notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        // Criar notificação
        const notification = document.createElement('div');
        notification.id = 'cache-update-notification';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 9999;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
            max-width: 300px;
            animation: slideIn 0.3s ease-out;
        `;
        
        notification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 16px;">✅</span>
                <div>
                    <div style="font-weight: 600;">Cache Atualizado!</div>
                    <div style="font-size: 12px; opacity: 0.9;">${updatedCount} recursos recarregados</div>
                </div>
            </div>
        `;
        
        // Adicionar CSS para animação
        if (!document.getElementById('cache-notification-styles')) {
            const style = document.createElement('style');
            style.id = 'cache-notification-styles';
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Adicionar ao DOM
        document.body.appendChild(notification);
        
        // Remover após 3 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOut 0.3s ease-in';
                setTimeout(() => notification.remove(), 300);
            }
        }, 3000);
    }
    
    // Função principal de inicialização
    function initIntelligentCacheBuster() {
        if (isInitialized) return;
        isInitialized = true;
        
        if (window.debug && window.debug.log) {
            window.debug.log('🧠 [CACHE-BUSTER-INTELLIGENT] Sistema inicializado');
        }
        
        // Detectar DevTools
        devToolsDetected = detectDevTools();
        
        if (devToolsDetected) {
            if (window.debug && window.debug.log) {
                window.debug.log('🔍 [CACHE-BUSTER-INTELLIGENT] DevTools detectado');
            }
            
            // Se DevTools está aberto, verificar cache
            if (isCacheOutdated()) {
                if (window.debug && window.debug.log) {
                    window.debug.log('🔄 [CACHE-BUSTER-INTELLIGENT] Cache desatualizado detectado, forçando atualização...');
                }
                forceSubtleUpdate();
            }
        }
        
        // Monitorar mudanças no DevTools
        let devToolsCheckInterval;
        
        function startDevToolsMonitoring() {
            devToolsCheckInterval = setInterval(() => {
                const currentDevToolsState = detectDevTools();
                
                // Se DevTools foi aberto
                if (currentDevToolsState && !devToolsDetected) {
                    if (window.debug && window.debug.log) {
                        window.debug.log('🔍 [CACHE-BUSTER-INTELLIGENT] DevTools foi aberto');
                    }
                    devToolsDetected = true;
                    
                    // Verificar cache e forçar atualização se necessário
                    if (isCacheOutdated()) {
                        if (window.debug && window.debug.log) {
                            window.debug.log('🔄 [CACHE-BUSTER-INTELLIGENT] Cache desatualizado após abertura do DevTools');
                        }
                        forceSubtleUpdate();
                    }
                }
                
                // Se DevTools foi fechado
                if (!currentDevToolsState && devToolsDetected) {
                    if (window.debug && window.debug.log) {
                        window.debug.log('🔍 [CACHE-BUSTER-INTELLIGENT] DevTools foi fechado');
                    }
                    devToolsDetected = false;
                }
            }, 1000);
        }
        
        // Iniciar monitoramento
        startDevToolsMonitoring();
        
        // Botão manual para forçar atualização
        addManualButton();
    }
    
    // Função para adicionar botão manual
    function addManualButton() {
        if (document.getElementById('manual-cache-update-btn')) return;
        
        const button = document.createElement('button');
        button.id = 'manual-cache-update-btn';
        button.innerHTML = '🔄 Atualizar Cache';
        button.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: #3b82f6;
            color: white;
            border: none;
            padding: 10px 16px;
            border-radius: 6px;
            cursor: pointer;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 12px;
            z-index: 9998;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            transition: all 0.2s ease;
        `;
        
        button.addEventListener('mouseenter', () => {
            button.style.background = '#2563eb';
            button.style.transform = 'translateY(-1px)';
        });
        
        button.addEventListener('mouseleave', () => {
            button.style.background = '#3b82f6';
            button.style.transform = 'translateY(0)';
        });
        
        button.addEventListener('click', () => {
            if (window.debug && window.debug.log) {
                window.debug.log('🔄 [CACHE-BUSTER-INTELLIGENT] Botão manual acionado');
            }
            forceSubtleUpdate();
        });
        
        document.body.appendChild(button);
        if (window.debug && window.debug.log) {
            window.debug.log('✅ [CACHE-BUSTER-INTELLIGENT] Botão manual adicionado');
        }
    }
    
    // Inicializar quando DOM estiver pronto
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initIntelligentCacheBuster);
    } else {
        initIntelligentCacheBuster();
    }
    
    // Expor funções globalmente
    window.IntelligentCacheBuster = {
        forceUpdate: forceSubtleUpdate,
        detectDevTools: detectDevTools,
        isCacheOutdated: isCacheOutdated,
        init: initIntelligentCacheBuster
    };
    
    if (window.debug && window.debug.log) {
        window.debug.log('🧠 [CACHE-BUSTER-INTELLIGENT] Sistema carregado e disponível globalmente');
    }
    
})();
