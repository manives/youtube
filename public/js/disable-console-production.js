/**
 * Desabilita console.log em produção
 * Adicione este script ANTES de todos os outros scripts
 */

(function() {
    'use strict';
    
    // Verificar se está em produção
    const isProduction = () => {
        // Método 1: Verificar hostname
        const hostname = window.location.hostname;
        const isProductionDomain = hostname !== 'localhost' && 
                                 hostname !== '127.0.0.1' && 
                                 !hostname.includes('local') &&
                                 !hostname.includes('dev') &&
                                 !hostname.includes('test');
        
        // Método 2: Verificar variável de ambiente (se disponível)
        const isProductionEnv = typeof APP_ENV !== 'undefined' && APP_ENV === 'production';
        
        // Método 3: Verificar meta tag
        const metaEnv = document.querySelector('meta[name="app-env"]');
        const isProductionMeta = metaEnv && metaEnv.getAttribute('content') === 'production';
        
        return isProductionDomain || isProductionEnv || isProductionMeta;
    };
    
    // Se estiver em produção, desabilitar console
    if (isProduction()) {
        if (window.debug) {
            debug.log('🚫 Console logs desabilitados em produção');
        }
        
        // Salvar referências originais (caso precise para debug)
        window._originalConsole = {
            log: console.log,
            warn: console.warn,
            error: console.error,
            info: console.info,
            debug: console.debug,
            trace: console.trace
        };
        
        // Desabilitar todos os métodos do console
        console.log = function() {};
        console.warn = function() {};
        console.error = function() {}; // Mantenha se quiser logs de erro
        console.info = function() {};
        console.debug = function() {};
        console.trace = function() {};
        
        // Opcional: Manter apenas console.error para erros críticos
        // console.error = window._originalConsole.error;
        
        if (window.debug) {
            debug.log('Teste - este log não deve aparecer em produção');
        }
    } else {
        if (window.debug) {
            debug.log('🔧 Modo desenvolvimento - console logs habilitados');
        }
    }
})(); 