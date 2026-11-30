/**
 * Gerenciador de Console para Laravel
 * Usa variáveis de ambiente do Laravel para controlar logs
 */

class ConsoleManager {
    constructor() {
        this.originalConsole = {
            log: console.log,
            warn: console.warn,
            error: console.error,
            info: console.info,
            debug: console.debug,
            trace: console.trace,
            group: console.group,
            groupEnd: console.groupEnd,
            table: console.table
        };

        this.isProduction = this.detectEnvironment();
        this.init();
    }

    detectEnvironment() {
        // Método 1: Meta tag do Laravel
        const metaEnv = document.querySelector('meta[name="app-env"]');
        if (metaEnv) {
            return metaEnv.getAttribute('content') === 'production';
        }

        // Método 2: Variável global definida pelo Laravel
        if (typeof window.APP_ENV !== 'undefined') {
            return window.APP_ENV === 'production';
        }

        // Método 3: Verificar hostname
        const hostname = window.location.hostname;
        const productionDomains = [
            'compositor.top',
            'www.compositor.top',
            // Adicione seus domínios de produção aqui
        ];

        return productionDomains.includes(hostname);
    }

    init() {
        if (this.isProduction) {
            this.disableConsole();
        } else {
            this.enableDevelopmentConsole();
        }
    }

    disableConsole() {
        // Desabilitar TODOS os métodos do console, incluindo error
        // O aviso legal já foi exibido antes deste script ser carregado
        console.log = () => {};
        console.warn = () => {};
        console.info = () => {};
        console.debug = () => {};
        console.trace = () => {};
        console.group = () => {};
        console.groupEnd = () => {};
        console.table = () => {};
        console.error = () => {}; // Desabilitar também em produção

        // Adicionar método para reabilitar em caso de debug
        window.enableConsole = () => {
            Object.assign(console, this.originalConsole);
        };
    }

    enableDevelopmentConsole() {
        if (window.debug) {
            debug.log('🔧 [DESENVOLVIMENTO] Console logs habilitados');
        }

        // Adicionar estilos para melhor visualização em desenvolvimento
        const originalLog = console.log;
        console.log = function(...args) {
            const timestamp = new Date().toLocaleTimeString();
            originalLog.apply(console, [`[${timestamp}]`, ...args]);
        };

        // Adicionar método para simular produção
        window.simulateProduction = () => {
            this.isProduction = true;
            this.disableConsole();
            if (window.debug) {
                debug.error('🚫 Simulando modo produção - console desabilitado');
            }
        };
    }
}

// Inicializar automaticamente
document.addEventListener('DOMContentLoaded', () => {
    window.consoleManager = new ConsoleManager();
});

// Inicializar imediatamente se o DOM já estiver carregado
if (document.readyState === 'loading') {
    // Aguardar DOMContentLoaded
} else {
    window.consoleManager = new ConsoleManager();
}
