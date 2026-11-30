import { useState, useEffect, useCallback } from 'react';

// Variável global no escopo do módulo para armazenar o deferredPrompt
let globalDeferredPrompt = null;
let listenersInitialized = false;

/**
 * Função utilitária que detecta com alta precisão se a janela atual
 * está sendo executada em modo standalone/aplicativo (PWA instalado).
 * Cobre:
 * - iOS Safari ("Adicionar à Tela de Início" / navigator.standalone)
 * - Android TWA / WebAPK (document.referrer android-app://)
 * - Chrome/Edge Desktop & Mobile (display-mode: standalone, minimal-ui, window-controls-overlay, fullscreen)
 * - Chromium Desktop PWA Window (onde display-mode NÃO é 'browser')
 */
export function isRunningStandalone() {
    if (typeof window === 'undefined') return false;

    // 1. iOS Safari standalone
    if (window.navigator?.standalone === true) return true;

    // 2. Android Trusted Web Activity / WebAPK
    if (typeof document !== 'undefined' && document.referrer && document.referrer.startsWith('android-app://')) {
        return true;
    }

    if (window.matchMedia) {
        // 3. Display modes específicos de PWA instalada
        if (window.matchMedia('(display-mode: standalone)').matches) return true;
        if (window.matchMedia('(display-mode: minimal-ui)').matches) return true;
        if (window.matchMedia('(display-mode: window-controls-overlay)').matches) return true;

        // 4. Detecção em PWA Desktop (Chrome/Edge/Brave no Mac/Windows):
        // Quando a janela abre em modo app/PWA, o display-mode NÃO é 'browser'.
        // Contudo, se a tela está em tela cheia via Fullscreen API no navegador comum,
        // não devemos confundir com aplicativo PWA instalado.
        const isFullscreenApi = typeof document !== 'undefined' && Boolean(
            document.fullscreenElement || 
            document.webkitFullscreenElement || 
            document.mozFullScreenElement || 
            document.msFullscreenElement
        );

        if (!isFullscreenApi) {
            if (window.matchMedia('(display-mode: fullscreen)').matches) return true;
            const isBrowser = window.matchMedia('(display-mode: browser)').matches;
            if (!isBrowser) {
                return true;
            }
        }
    }

    return false;
}

const getCookie = (name) => {
    if (typeof document === 'undefined') return null;
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
};

const markInstalled = (context) => {
    if (typeof window === 'undefined') return;
    try {
        const key = `pwa_${context}_installed`;
        localStorage.setItem(key, 'true');
        document.cookie = `${key}=true; path=/; max-age=31536000; SameSite=Lax`;
    } catch (_) {}
};

const clearInstalled = (context) => {
    if (typeof window === 'undefined') return;
    try {
        const key = `pwa_${context}_installed`;
        localStorage.removeItem(key);
        document.cookie = `${key}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
    } catch (_) {}
};

export function checkStoredInstalled(context = 'escritorio') {
    if (typeof window === 'undefined') return false;
    if (isRunningStandalone()) {
        markInstalled(context);
        return true;
    }
    try {
        const key = `pwa_${context}_installed`;
        if (localStorage.getItem(key) === 'true') return true;
        if (getCookie(key) === 'true') return true;
    } catch (_) {}
    return false;
}

// Se o bundle carregar diretamente na janela de app standalone instalada, marca imediatamente
if (typeof window !== 'undefined' && isRunningStandalone()) {
    markInstalled('escritorio');
}

function initGlobalPwaListeners() {
    if (typeof window === 'undefined' || listenersInitialized) return;
    listenersInitialized = true;

    window.addEventListener('beforeinstallprompt', (e) => {
        // Previne o infobar padrão do Chrome
        e.preventDefault();
        globalDeferredPrompt = e;
        // Se disparou beforeinstallprompt, significa que o app NÃO está instalado neste navegador
        clearInstalled('escritorio');
        clearInstalled('vitrine');
        window.dispatchEvent(new CustomEvent('pwaPromptReady'));
    });

    window.addEventListener('appinstalled', () => {
        globalDeferredPrompt = null;
        markInstalled('escritorio');
        markInstalled('vitrine');
        window.dispatchEvent(new CustomEvent('pwaInstalled'));
    });
}

export function usePwaInstall(context = 'escritorio', slug = null) {
    const [deferredPrompt, setDeferredPrompt] = useState(globalDeferredPrompt);
    const [isStandalone, setIsStandalone] = useState(() => isRunningStandalone());
    const [isInstalled, setIsInstalled] = useState(() => checkStoredInstalled(context));
    const [isIOS, setIsIOS] = useState(false);

    useEffect(() => {
        initGlobalPwaListeners();

        // 1. Atualiza standalone e detecção de instalação
        const updateStatus = async () => {
            const standalone = isRunningStandalone();
            setIsStandalone(standalone);

            if (standalone) {
                markInstalled(context);
                setIsInstalled(true);
                return;
            }

            let installed = checkStoredInstalled(context);

            // Checa navigator.getInstalledRelatedApps (Chrome/Edge Desktop e Android)
            if (!installed && typeof navigator !== 'undefined' && 'getInstalledRelatedApps' in navigator) {
                try {
                    const relatedApps = await navigator.getInstalledRelatedApps();
                    if (Array.isArray(relatedApps) && relatedApps.length > 0) {
                        const targetId = context === 'vitrine' ? (slug ? `/p/${slug}` : '/p/') : '/escritorio';
                        const matched = relatedApps.some(app => 
                            app.platform === 'webapp' || 
                            (app.id && app.id.includes(targetId))
                        );
                        if (matched || relatedApps.length > 0) {
                            installed = true;
                            markInstalled(context);
                        }
                    }
                } catch (_) {}
            }

            setIsInstalled(installed);
        };

        updateStatus();

        // Atualiza ao focar na aba (ex: se o usuário instalou através da barra de endereço / omnibox do navegador)
        window.addEventListener('focus', updateStatus);

        // 2. Monitora mudanças em display-mode
        const mediaQueries = [
            '(display-mode: standalone)',
            '(display-mode: minimal-ui)',
            '(display-mode: window-controls-overlay)',
            '(display-mode: fullscreen)',
            '(display-mode: browser)',
        ];
        const unsubs = [];
        mediaQueries.forEach((q) => {
            try {
                const mql = window.matchMedia(q);
                const handler = () => updateStatus();
                if (mql.addEventListener) {
                    mql.addEventListener('change', handler);
                    unsubs.push(() => mql.removeEventListener('change', handler));
                } else if (mql.addListener) {
                    mql.addListener(handler);
                    unsubs.push(() => mql.removeListener(handler));
                }
            } catch (_) {}
        });

        // 3. Detecta se é dispositivo iOS (iPhone, iPad, iPod)
        const userAgent = window.navigator.userAgent || '';
        const isAppleMobile = /iPhone|iPad|iPod/i.test(userAgent) && !window.MSStream;
        setIsIOS(isAppleMobile);

        // 4. Atualiza estado de deferredPrompt
        if (globalDeferredPrompt) {
            setDeferredPrompt(globalDeferredPrompt);
        }

        const handlePromptReady = () => {
            setDeferredPrompt(globalDeferredPrompt);
            setIsInstalled(false);
        };

        const handleInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
            globalDeferredPrompt = null;
            markInstalled(context);
        };

        window.addEventListener('pwaPromptReady', handlePromptReady);
        window.addEventListener('pwaInstalled', handleInstalled);

        // 5. Sincroniza Service Worker e Manifest para navegações dinâmicas no SPA
        if ('serviceWorker' in navigator) {
            if (context === 'vitrine' && slug) {
                navigator.serviceWorker.register('/sw-vitrine.js', { scope: '/p/' }).catch(() => {});
                
                const manifestLink = document.getElementById('pwa-manifest-link');
                if (manifestLink) {
                    manifestLink.setAttribute('href', `/p/${slug}/manifest.json`);
                }
                const appleIcon = document.getElementById('pwa-apple-icon');
                if (appleIcon) {
                    appleIcon.setAttribute('href', '/images/icons/icon-vitrine-180.png');
                }
                const appleTitle = document.getElementById('pwa-apple-title');
                if (appleTitle) {
                    appleTitle.setAttribute('content', 'Vitrine Virtual');
                }
            } else if (context === 'escritorio') {
                navigator.serviceWorker.register('/sw-escritorio.js', { scope: '/' }).catch(() => {});
                
                const manifestLink = document.getElementById('pwa-manifest-link');
                if (manifestLink) {
                    manifestLink.setAttribute('href', '/manifest-escritorio.json');
                }
                const appleIcon = document.getElementById('pwa-apple-icon');
                if (appleIcon) {
                    appleIcon.setAttribute('href', '/images/icons/icon-escritorio-180.png');
                }
                const appleTitle = document.getElementById('pwa-apple-title');
                if (appleTitle) {
                    appleTitle.setAttribute('content', 'Escritório Virtual');
                }
            }
        }

        return () => {
            window.removeEventListener('focus', updateStatus);
            unsubs.forEach((u) => u());
            window.removeEventListener('pwaPromptReady', handlePromptReady);
            window.removeEventListener('pwaInstalled', handleInstalled);
        };
    }, [context, slug]);

    // Executa a instalação nativa via beforeinstallprompt quando disponível
    const promptInstall = useCallback(async () => {
        if (!deferredPrompt) {
            return false;
        }

        try {
            deferredPrompt.prompt();
            const choiceResult = await deferredPrompt.userChoice;
            if (choiceResult.outcome === 'accepted') {
                setIsInstalled(true);
                setDeferredPrompt(null);
                globalDeferredPrompt = null;
                markInstalled(context);
                return true;
            }
            return false;
        } catch (err) {
            console.warn('[PWA] Erro ao disparar prompt de instalação:', err);
            return false;
        }
    }, [deferredPrompt, context]);

    return {
        isStandalone,
        isInstalled,
        isIOS,
        hasNativePrompt: Boolean(deferredPrompt),
        canInstall: !isStandalone && !isInstalled && (Boolean(deferredPrompt) || isIOS),
        promptInstall,
    };
}

/**
 * Abre uma URL tentando priorizar o aplicativo PWA instalado no dispositivo
 * (ex: PWA do Escritório Virtual ou PWA da Vitrine Virtual).
 * Se o app não estiver instalado, força a abertura no navegador de internet
 * padrão do sistema (em página externa, nunca dentro do container da PWA atual).
 */
export function openExternalOrApp(url) {
    if (typeof window === 'undefined' || !url) return;

    const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url.startsWith('/') ? '' : '/'}${url}`;
    const userAgent = window.navigator?.userAgent || '';
    const isAndroid = /Android/i.test(userAgent);
    const isIOS = /iPhone|iPad|iPod/i.test(userAgent) && !window.MSStream;
    const isStandalone = isRunningStandalone();

    // 1. Android: Utiliza o Android Intent URI
    // Se o WebAPK estiver instalado, o Android OS intercepta e abre o app nativamente.
    // Se não estiver instalado, o Android abre no navegador de internet padrão (Chrome/Samsung Internet)
    // via S.browser_fallback_url, NUNCA dentro da PWA atual.
    if (isAndroid) {
        const noProto = fullUrl.replace(/^https?:\/\//, '');
        const intentUrl = `intent://${noProto}#Intent;scheme=https;S.browser_fallback_url=${encodeURIComponent(fullUrl)};end;`;

        const a = document.createElement('a');
        a.href = intentUrl;
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
            if (document.body && document.body.contains(a)) {
                document.body.removeChild(a);
            }
        }, 300);
        return;
    }

    // 2. iOS (Safari):
    if (isIOS) {
        if (isStandalone) {
            // Em modo standalone (PWA adicionado à Tela de Início):
            // Links comuns para a mesma origem são mantidos dentro do mesmo container PWA.
            // O protocolo x-safari- força o iOS a abrir no navegador Safari do sistema.
            const safariUrl = `x-safari-${fullUrl}`;
            
            let didBlur = false;
            const onBlur = () => {
                didBlur = true;
                window.removeEventListener('pagehide', onBlur);
                window.removeEventListener('blur', onBlur);
            };
            window.addEventListener('pagehide', onBlur, { once: true });
            window.addEventListener('blur', onBlur, { once: true });

            // Tenta abrir via x-safari-
            try {
                window.location.href = safariUrl;
            } catch (_) {}

            // Fallback caso seja versão do iOS que não suporte x-safari-
            setTimeout(() => {
                window.removeEventListener('pagehide', onBlur);
                window.removeEventListener('blur', onBlur);
                if (!didBlur) {
                    const a = document.createElement('a');
                    a.href = fullUrl;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    document.body.appendChild(a);
                    a.click();
                    setTimeout(() => {
                        if (document.body && document.body.contains(a)) {
                            document.body.removeChild(a);
                        }
                    }, 100);
                }
            }, 600);
            return;
        } else {
            // Fora de standalone (no próprio Safari), abre em nova aba
            window.open(fullUrl, '_blank', 'noopener,noreferrer');
            return;
        }
    }

    // 3. Desktop (Chromium, Edge, Mac, Windows):
    // Prioriza o disparo de clique nativo em âncora <a> com target="_blank" e rel="noopener".
    // No Chromium Desktop (Chrome/Edge no Mac e Windows), o sistema de Navigation Capturing (Link Capturing)
    // intercepta cliques em links e abre ou foca diretamente a janela da PWA instalada correspondente
    // (com launch_handler e handle_links: preferred configurados no manifest).
    // Se o app não estiver instalado, abre em nova aba do navegador padrão fora do app (target="_blank").
    // NOTA: Usar window.open(..., 'noopener,noreferrer') com features forçava o Chromium a tratar a chamada
    // como popup/aba comum de navegador, impedindo a captura e foco da janela da PWA instalada.
    const a = document.createElement('a');
    a.href = fullUrl;
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        if (document.body && document.body.contains(a)) {
            document.body.removeChild(a);
        }
    }, 150);
}
