<!-- Global Page Loader Component -->
<div id="global-page-loader" class="global-loader-overlay">
    <div class="loader-content">
        <div class="premium-spinner">
            <div class="spinner-ring"></div>
            <div class="spinner-dot"></div>
        </div>
        <h2 class="loader-text">Recarregando Página</h2>
        <div class="loader-progress"></div>
    </div>
</div>

<style>
    .global-loader-overlay {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        background: rgba(15, 23, 42, 0.75);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        z-index: 999999;
        display: none;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.3s ease;
    }

    .global-loader-overlay.active {
        display: flex;
        opacity: 1;
    }

    .loader-content {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 24px;
        animation: loaderContentFade 0.5s ease-out;
    }

    .premium-spinner {
        position: relative;
        width: 80px;
        height: 80px;
    }

    .spinner-ring {
        position: absolute;
        inset: 0;
        border: 4px solid rgba(255, 255, 255, 0.1);
        border-top: 4px solid #7c3aed;
        border-right: 4px solid #db2777;
        border-radius: 50%;
        animation: spinPremium 1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }

    .spinner-dot {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 12px;
        height: 12px;
        background: #fff;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        box-shadow: 0 0 15px rgba(255, 255, 255, 0.5);
        animation: pulseDot 1.5s ease-in-out infinite;
    }

    .loader-text {
        font-family: 'Outfit', 'Poppins', sans-serif;
        color: #fff;
        font-weight: 700;
        font-size: 1.5rem;
        margin: 0;
        letter-spacing: -0.02em;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    }

    .loader-progress {
        width: 140px;
        height: 4px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        overflow: hidden;
        position: relative;
    }

    .loader-progress::after {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, #7c3aed, #db2777);
        animation: progressMove 2s infinite ease-in-out;
    }

    @keyframes spinPremium {
        to { transform: rotate(360deg); }
    }

    @keyframes pulseDot {
        0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.8; }
        50% { transform: translate(-50%, -50%) scale(1.3); opacity: 1; }
    }

    @keyframes progressMove {
        0% { left: -100%; }
        50% { left: 0; }
        100% { left: 100%; }
    }

    @keyframes loaderContentFade {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
    }
</style>

<script>
(function() {
    var loader = document.getElementById('global-page-loader');

    var showLoader = () => {
        loader.classList.add('active');
        // Prevenir bloqueio infinito se a navegação falhar
        setTimeout(() => {
            if (loader.classList.contains('active')) {
                // Se ainda estiver ativo após 15s, algo provavelmente parou ou é download
                // mas geralmente o unload resolve.
            }
        }, 15000);
    };

    var hideLoader = () => {
        loader.classList.remove('active');
    };

    // 1. Antes de descarregar a página (Reload, Link, Submit)
    window.addEventListener('beforeunload', function(e) {
        showLoader();
    });

    // 2. Interceptar cliques em links de navegação
    document.addEventListener('click', function(e) {
        var link = e.target.closest('a');
        
        if (!link) return;

        var href = link.getAttribute('href');
        var target = link.getAttribute('target');

        // Condições para NÃO mostrar o loader
        if (
            !href || 
            href.startsWith('#') || 
            href.startsWith('javascript:') || 
            href.startsWith('tel:') || 
            href.startsWith('mailto:') ||
            target === '_blank' ||
            e.ctrlKey || 
            e.metaKey || 
            e.shiftKey || 
            e.button !== 0
        ) {
            return;
        }

        // Mostrar loader em cliques reais de navegação interna
        // Note: beforeunload já cobre isso na maioria dos casos, 
        // mas alguns navegadores demoram a disparar o unload.
        showLoader();
    });

    // 3. Interceptar envios de formulários
    document.addEventListener('submit', function(e) {
        var form = e.target;
        
        // Se o form for AJAX ou o evento já foi cancelado por outro script, ignorar o loader global
        if (e.defaultPrevented || form.getAttribute('data-ajax') === 'true') {
            return;
        }

        showLoader();
    });

    // Garantir que o loader suma se o usuário voltar pelo botão "Voltar" do navegador
    window.addEventListener('pageshow', function(event) {
        if (event.persisted) {
            hideLoader();
        }
    });
})();
</script>
