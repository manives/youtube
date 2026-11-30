/**
 * Cache Buster Ultra-Aggressive - compositor.top
 * 
 * Executa IMEDIATAMENTE e força reload quando DevTools está aberto
 * Resolve o problema de versões antigas sendo carregadas
 */

(function() {
    'use strict';
    
    // Executar IMEDIATAMENTE, sem esperar DOM
    const startTime = Date.now();
    
    // Função para detectar DevTools (executa imediatamente)
    function detectDevToolsImmediate() {
        try {
            const threshold = 160;
            const widthThreshold = window.outerWidth - window.innerWidth > threshold;
            const heightThreshold = window.outerHeight - window.innerHeight > threshold;
            return widthThreshold || heightThreshold;
        } catch (error) {
            return false;
        }
    }
    
    // Função para verificar se é primeira visita
    function isFirstVisit() {
        try {
            const lastVisit = sessionStorage.getItem('last_visit');
            const currentTime = Date.now();
            const timeDiff = currentTime - (lastVisit ? parseInt(lastVisit) : 0);
            
            // Se passou mais de 1 minuto, considerar nova visita
            return timeDiff > 60000;
        } catch (error) {
            return true;
        }
    }
    
    // Função para forçar reload com cache busting
    function forceReloadWithCacheBust() {
        try {
            // Marcar tempo da visita
            sessionStorage.setItem('last_visit', Date.now().toString());
            
            // O comportamento ultra-agressivo injetava parâmetros `cb` e `dt` na URL
            // Isso foi desativado a pedido do dev, pois estava sujando a URL no modo produção.
            // if (detectDevToolsImmediate()) {
            //     window.location.reload();
            //     return true;
            // }
            
            return false;
        } catch (error) {
            return false;
        }
    }
    
    // Função para verificar se já foi executado
    function hasAlreadyExecuted() {
        try {
            return sessionStorage.getItem('cache_buster_executed') === 'true';
        } catch (error) {
            return false;
        }
    }
    
    // Função para marcar como executado
    function markAsExecuted() {
        try {
            sessionStorage.setItem('cache_buster_executed', 'true');
        } catch (error) {
            // Ignorar erro
        }
    }
    
    // EXECUÇÃO IMEDIATA - Sem esperar nada
    try {
        // Verificar se já executou nesta sessão
        if (hasAlreadyExecuted()) {
            return;
        }
        
        // Marcar como executado
        markAsExecuted();
        
        // Se DevTools está aberto E é primeira visita, forçar reload
        if (detectDevToolsImmediate() && isFirstVisit()) {
            // Pequeno delay para garantir que a página carregou
            setTimeout(() => {
                forceReloadWithCacheBust();
            }, 100);
        }
        
    } catch (error) {
        // Ignorar erros para não quebrar a página
    }
    
    // Função para monitorar mudanças no DevTools (executa quando DOM estiver pronto)
    function startDevToolsMonitoring() {
        try {
            let devToolsCheckInterval;
            let lastDevToolsState = detectDevToolsImmediate();
            
            devToolsCheckInterval = setInterval(() => {
                const currentDevToolsState = detectDevToolsImmediate();
                
                // Se DevTools foi aberto
                if (currentDevToolsState && !lastDevToolsState) {
                    // Forçar reload imediatamente
                    setTimeout(() => {
                        forceReloadWithCacheBust();
                    }, 100);
                }
                
                lastDevToolsState = currentDevToolsState;
            }, 500);
            
        } catch (error) {
            // Ignorar erros
        }
    }
    
    // Inicializar monitoramento quando possível
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startDevToolsMonitoring);
    } else {
        startDevToolsMonitoring();
    }
    
    // Expor funções globalmente para debug
    window.UltraAggressiveCacheBuster = {
        detectDevTools: detectDevToolsImmediate,
        forceReload: forceReloadWithCacheBust,
        isFirstVisit: isFirstVisit,
        startTime: startTime
    };
    
})();
