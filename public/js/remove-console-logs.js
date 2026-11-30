/**
 * Remove console logs em produção
 * Adicione este script no início da sua aplicação
 */

// Detectar se está em produção
const isProduction = window.location.hostname !== 'localhost' &&
                    window.location.hostname !== '127.0.0.1' &&
                    !window.location.hostname.includes('local');

if (isProduction) {
    // Salvar console original (para debug se necessário)
    window._console = {
        log: console.log,
        warn: console.warn,
        error: console.error,
        info: console.info,
        debug: console.debug
    };

    // Desabilitar console logs
    console.log = function() {};
    console.warn = function() {};
    console.error = function() {}; // Mantenha se quiser logs de erro
    console.info = function() {};
    console.debug = function() {};
    console.trace = function() {};

    // Manter console.error para erros críticos
    // console.error = function() {}; // Descomente para desabilitar também

    // Função para reabilitar console (para debug)
    window.enableConsole = function() {
        console.log = window._console.log;
        console.warn = window._console.warn;
        console.error = window._console.error;
        console.info = window._console.info;
        console.debug = window._console.debug;
        if (window.debug) {
            if (window.debug) {
            if (window.debug) {
                debug.log('Console reabilitado para debug');
            }
        }
        }
    };
}
