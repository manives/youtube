import React, { useEffect, useState } from 'react';

/**
 * Tenta travar a rotação da tela no modo vertical (portrait)
 * utilizando a API nativa Screen Orientation do navegador quando suportada.
 */
export function lockPortraitOrientation() {
    if (typeof window === 'undefined' || typeof screen === 'undefined') return;
    try {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
            screen.orientation.lock('portrait-primary').catch(() => {
                screen.orientation.lock('portrait').catch(() => {});
            });
        } else if (screen.lockOrientation) {
            screen.lockOrientation('portrait');
        } else if (screen.mozLockOrientation) {
            screen.mozLockOrientation('portrait');
        } else if (screen.msLockOrientation) {
            screen.msLockOrientation('portrait');
        }
    } catch (_) {}
}

export default function PortraitOrientationEnforcer() {
    const [isLandscapeMobile, setIsLandscapeMobile] = useState(false);

    useEffect(() => {
        // 1. Tenta travar a orientação nativa
        lockPortraitOrientation();

        const checkOrientation = () => {
            if (typeof window === 'undefined') return;

            // Detecta se é dispositivo com tela sensível ao toque (touch/smartphone)
            const isTouch = (
                (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
                ('ontouchstart' in window) ||
                (navigator.maxTouchPoints > 0)
            );

            // Celulares deitados têm largura maior que altura e altura baixa (geralmente <= 550px)
            const isLandscape = window.innerWidth > window.innerHeight;
            const isMobileHeight = window.innerHeight <= 550;

            setIsLandscapeMobile(Boolean(isTouch && isLandscape && isMobileHeight));

            // Sempre que houver mudança, re-tenta travar via API caso tenha entrado em tela cheia
            lockPortraitOrientation();
        };

        checkOrientation();

        // 2. Ouvintes de eventos para rotação e redimensionamento
        window.addEventListener('resize', checkOrientation);
        window.addEventListener('orientationchange', checkOrientation);
        document.addEventListener('fullscreenchange', lockPortraitOrientation);

        // Usuário interagiu (toque): bom momento para re-tentar o lock se exigido gesto do usuário
        window.addEventListener('touchstart', lockPortraitOrientation, { once: true, passive: true });

        return () => {
            window.removeEventListener('resize', checkOrientation);
            window.removeEventListener('orientationchange', checkOrientation);
            document.removeEventListener('fullscreenchange', lockPortraitOrientation);
        };
    }, []);

    return (
        <div 
            className={`fixed inset-0 z-[9999999] bg-slate-950/95 backdrop-blur-md text-white flex-col items-center justify-center p-6 text-center select-none portrait-enforcer-overlay ${
                isLandscapeMobile ? '!flex' : 'hidden'
            }`}
            aria-hidden="true"
        >
            <div className="w-20 h-20 rounded-3xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mb-5 text-purple-400 text-3xl shadow-xl shadow-purple-500/10 animate-bounce">
                <i className="fas fa-mobile-screen-button rotate-90 text-purple-400"></i>
            </div>
            
            <h3 className="text-xl font-black tracking-tight text-white mb-2">
                Gire para o modo vertical
            </h3>
            
            <p className="text-xs sm:text-sm text-slate-300 max-w-sm leading-relaxed mb-6">
                A plataforma do <strong className="text-purple-300">Compositor.top</strong> foi desenvolvida e otimizada exclusivamente para uso em <strong className="text-white">modo vertical (retrato)</strong>.
            </p>
            
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900 border border-purple-500/30 text-xs font-bold text-purple-300 shadow-inner">
                <i className="fas fa-rotate text-purple-400 animate-spin" style={{ animationDuration: '3s' }}></i>
                <span>Por favor, retorne o celular para a posição normal</span>
            </div>
        </div>
    );
}
