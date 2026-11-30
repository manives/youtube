    // Sistema de prevenção de distorção na página
    (function() {
        'use strict';

        // Flag para indicar se a página foi carregada completamente
        let pageFullyLoaded = false;
        let retryCount = 0;
        const maxRetries = 3;

        // Função para verificar se todos os recursos críticos estão carregados
        function checkCriticalResources() {
            const checks = [
                typeof $ !== 'undefined',           // jQuery
                typeof bootstrap !== 'undefined',   // Bootstrap
                typeof Swal !== 'undefined',       // SweetAlert2
                document.fonts ? document.fonts.ready : true, // Fonts
                document.readyState === 'complete'  // DOM completo
            ];

            return checks.every(check => check);
        }

        // Função para aplicar estilos críticos se houver problemas
        function applyFallbackStyles() {
            if (retryCount >= maxRetries) return;

            const fallbackCSS = `
                <style id="fallback-critical-styles">
                    body { margin: 0; padding: 0; font-family: Arial, sans-serif; }
                    .container { max-width: 1200px; margin: 0 auto; padding: 15px; }
                    .card { background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin: 10px 0; padding: 20px; }
                    .btn { padding: 10px 15px; border: none; border-radius: 4px; cursor: pointer; }
                    .btn-primary { background: #007bff; color: white; }
                    .form-control { width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; }
                    .d-none { display: none !important; }
                    .invisible { visibility: hidden !important; }
                </style>
            `;

            if (!document.getElementById('fallback-critical-styles')) {
                document.head.insertAdjacentHTML('beforeend', fallbackCSS);
            }

            retryCount++;
            setTimeout(() => {
                if (!pageFullyLoaded) {
                    location.reload();
                }
            }, 2000);
        }

        // Verificação inicial quando DOM estiver pronto
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function() {
                setTimeout(function() {
                    if (!checkCriticalResources()) {
                        console.warn('🔄 Recursos críticos não carregados completamente, aplicando fallback...');
                        applyFallbackStyles();
                    } else {
                        pageFullyLoaded = true;
                    }
                }, 1000);
            });
        } else {
            // DOM já está pronto
            setTimeout(function() {
                if (!checkCriticalResources()) {
                    console.warn('🔄 Recursos críticos não carregados completamente, aplicando fallback...');
                    applyFallbackStyles();
                } else {
                    pageFullyLoaded = true;
                }
            }, 1000);
        }

        // Verificação adicional quando a janela carregar completamente
        window.addEventListener('load', function() {
            setTimeout(function() {
                if (checkCriticalResources()) {
                    pageFullyLoaded = true;
                    // Remove estilos fallback se existirem
                    const fallbackStyles = document.getElementById('fallback-critical-styles');
                    if (fallbackStyles) {
                        fallbackStyles.remove();
                    }
                }
            }, 500);
        });

        // Prevenção contra erros de JavaScript que podem quebrar a página
        window.addEventListener('error', function(e) {
            console.error('🚨 Erro JavaScript detectado:', e.error);
            if (!pageFullyLoaded && retryCount < maxRetries) {
                applyFallbackStyles();
            }
        });

    })();