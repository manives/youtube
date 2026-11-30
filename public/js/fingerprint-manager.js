/**
 * Gerenciador de Fingerprint do Navegador
 * Para uso em assinatura digital e segurança de pagamentos
 */

class FingerprintManager {
    constructor() {
        this.fingerprint = null;
        this.isLoaded = false;
    }

    /**
     * Inicializar e capturar fingerprint
     */
    async init() {
        try {
            debug.log('[FINGERPRINT] Inicializando captura de fingerprint...');
            
            // Aguardar o carregamento da biblioteca FingerprintJS
            if (typeof FingerprintJS === 'undefined') {
                debug.error('[FINGERPRINT] Biblioteca FingerprintJS não carregada');
                return null;
            }

            // Obter instância do FingerprintJS
            const fp = await FingerprintJS.load();
            
            // Gerar fingerprint
            const result = await fp.get();
            
            // Capturar informações adiciais do navegador
            const additionalInfo = this.getAdditionalBrowserInfo();
            
            // Criar fingerprint completo
            this.fingerprint = {
                visitorId: result.visitorId,
                confidence: result.confidence,
                components: result.components,
                timestamp: new Date().toISOString(),
                userAgent: navigator.userAgent,
                language: navigator.language,
                languages: navigator.languages,
                platform: navigator.platform,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                screen: {
                    width: screen.width,
                    height: screen.height,
                    colorDepth: screen.colorDepth,
                    pixelDepth: screen.pixelDepth
                },
                viewport: {
                    width: window.innerWidth,
                    height: window.innerHeight
                },
                additional: additionalInfo
            };

            this.isLoaded = true;
            
            debug.log('[FINGERPRINT] Fingerprint capturado com sucesso:', {
                visitorId: this.fingerprint.visitorId,
                confidence: this.fingerprint.confidence
            });
            
            return this.fingerprint;
            
        } catch (error) {
            debug.error('[FINGERPRINT] Erro ao capturar fingerprint:', error);
            
            // Fallback: criar fingerprint básico sem a biblioteca
            this.fingerprint = this.createBasicFingerprint();
            this.isLoaded = true;
            
            return this.fingerprint;
        }
    }

    /**
     * Obter informações adicionais do navegador
     */
    getAdditionalBrowserInfo() {
        return {
            cookieEnabled: navigator.cookieEnabled,
            onLine: navigator.onLine,
            hardwareConcurrency: navigator.hardwareConcurrency,
            maxTouchPoints: navigator.maxTouchPoints,
            webdriver: navigator.webdriver,
            doNotTrack: navigator.doNotTrack,
            referrer: document.referrer,
            url: window.location.href,
            domain: window.location.hostname,
            localStorage: typeof Storage !== 'undefined',
            sessionStorage: typeof Storage !== 'undefined',
            indexedDB: typeof indexedDB !== 'undefined',
            webgl: this.getWebGLInfo(),
            canvas: this.getCanvasFingerprint(),
            fonts: this.getAvailableFonts()
        };
    }

    /**
     * Obter informações WebGL
     */
    getWebGLInfo() {
        try {
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            
            if (!gl) return null;
            
            return {
                renderer: gl.getParameter(gl.RENDERER),
                vendor: gl.getParameter(gl.VENDOR),
                version: gl.getParameter(gl.VERSION),
                shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION)
            };
        } catch (e) {
            return null;
        }
    }

    /**
     * Gerar fingerprint de canvas
     */
    getCanvasFingerprint() {
        try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            ctx.textBaseline = 'top';
            ctx.font = '14px Arial';
            ctx.fillText('Fingerprint Test 🔐', 2, 2);
            
            return canvas.toDataURL();
        } catch (e) {
            return null;
        }
    }

    /**
     * Detectar fontes disponíveis
     */
    getAvailableFonts() {
        const fonts = [
            'Arial', 'Arial Black', 'Comic Sans MS', 'Courier New', 'Georgia',
            'Helvetica', 'Impact', 'Lucida Console', 'Tahoma', 'Times New Roman',
            'Trebuchet MS', 'Verdana', 'MS Sans Serif', 'MS Serif'
        ];
        
        const available = [];
        const testString = 'mmmmmmmmmmlli';
        const testSize = '72px';
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Baseline com fonte genérica
        ctx.font = testSize + ' monospace';
        const baselineWidth = ctx.measureText(testString).width;
        
        fonts.forEach(font => {
            ctx.font = testSize + ' ' + font + ', monospace';
            const width = ctx.measureText(testString).width;
            
            if (width !== baselineWidth) {
                available.push(font);
            }
        });
        
        return available;
    }

    /**
     * Criar fingerprint básico sem biblioteca externa
     */
    createBasicFingerprint() {
        const basicData = {
            userAgent: navigator.userAgent,
            language: navigator.language,
            platform: navigator.platform,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            screen: screen.width + 'x' + screen.height + 'x' + screen.colorDepth,
            timestamp: new Date().toISOString()
        };
        
        // Gerar hash simples baseado nos dados
        const dataString = JSON.stringify(basicData);
        let hash = 0;
        
        for (let i = 0; i < dataString.length; i++) {
            const char = dataString.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        
        return {
            visitorId: 'basic_' + Math.abs(hash).toString(16),
            confidence: 0.5, // Baixa confiança para fingerprint básico
            components: basicData,
            timestamp: basicData.timestamp,
            method: 'basic_fallback'
        };
    }

    /**
     * Obter fingerprint atual
     */
    getFingerprint() {
        return this.fingerprint;
    }

    /**
     * Obter apenas o ID do visitante
     */
    getVisitorId() {
        return this.fingerprint ? this.fingerprint.visitorId : null;
    }

    /**
     * Verificar se o fingerprint foi carregado
     */
    isReady() {
        return this.isLoaded && this.fingerprint !== null;
    }

    /**
     * Obter resumo do fingerprint para logging
     */
    getSummary() {
        if (!this.fingerprint) return null;
        
        return {
            visitorId: this.fingerprint.visitorId,
            confidence: this.fingerprint.confidence,
            timestamp: this.fingerprint.timestamp,
            platform: this.fingerprint.platform,
            userAgent: this.fingerprint.userAgent ? this.fingerprint.userAgent.substring(0, 100) + '...' : null
        };
    }
}

// Instância global do gerenciador de fingerprint
window.fingerprintManager = new FingerprintManager();

// Função de conveniência global
window.getFingerprintData = function() {
    return window.fingerprintManager.getFingerprint();
};

// Auto-inicializar quando a página carregar
document.addEventListener('DOMContentLoaded', async function() {
    debug.log('[FINGERPRINT] Página carregada, iniciando captura de fingerprint...');
    await window.fingerprintManager.init();
    debug.log('[FINGERPRINT] Fingerprint pronto:', window.fingerprintManager.getSummary());
});

debug.log('[FINGERPRINT] FingerprintManager carregado e pronto.'); 