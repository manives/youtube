import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function GlobalTooltip() {
    const [tooltipData, setTooltipData] = useState(null);
    const [coords, setCoords] = useState(null);
    const tooltipRef = useRef(null);
    const currentTarget = useRef(null);
    const lastTouchTime = useRef(0);

    useEffect(() => {
        const isDesktopHover = () => {
            if (typeof window === 'undefined') return false;
            // Bloqueia se a tela for menor que 1024px ou se o dispositivo não tiver ponteiro fino com suporte a hover
            const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
            const isDesktopScreen = window.innerWidth >= 1024;
            return hasFinePointer && isDesktopScreen;
        };

        const handleTouchStart = (e) => {
            lastTouchTime.current = Date.now();
            setTooltipData(null);
            setCoords(null);
            currentTarget.current = null;

            // Remove o atributo 'title' nativo para impedir que o navegador mobile renderize o balão nativo
            let target = e.target;
            while (target && target !== document) {
                if (target.hasAttribute && target.hasAttribute('title')) {
                    const titleText = target.getAttribute('title');
                    if (titleText) {
                        target.setAttribute('data-tooltip', titleText);
                        target.removeAttribute('title');
                    }
                    break;
                }
                target = target.parentNode;
            }
        };

        const handleClick = () => {
            // Ao clicar em qualquer elemento, esconde o tooltip imediatamente
            setTooltipData(null);
            setCoords(null);
            currentTarget.current = null;
        };

        const handleMouseOver = (e) => {
            // Bloqueia totalmente em mobile/touch ou se houve interação de toque recente
            if (!isDesktopHover() || Date.now() - lastTouchTime.current < 1000) {
                return;
            }

            // Traverse up to find an element with a title or data-tooltip attribute
            let target = e.target;
            while (target && target !== document) {
                if (target.hasAttribute && (target.hasAttribute('title') || target.hasAttribute('data-tooltip'))) {
                    break;
                }
                target = target.parentNode;
            }

            if (target && target !== document) {
                const isButtonOrLink = target.tagName === 'BUTTON' || target.tagName === 'A' || target.closest('button, a') !== null;
                const hasExplicitDataTooltip = target.hasAttribute('data-tooltip');
                const hasCursorHelpOrPointer = target.classList?.contains('cursor-help') || target.classList?.contains('cursor-pointer');
                const hasRoleButton = target.getAttribute?.('role') === 'button';

                // Só exibe o balão se for interativo, tiver data-tooltip explícito ou cursor especial
                if (!isButtonOrLink && !hasExplicitDataTooltip && !hasCursorHelpOrPointer && !hasRoleButton) {
                    return;
                }

                const text = target.getAttribute('title') || target.getAttribute('data-tooltip');
                if (text && text.trim() !== '') {
                    const cleanText = text.trim();
                    // Prevent default browser tooltip
                    if (target.hasAttribute('title')) {
                        target.setAttribute('data-tooltip', cleanText);
                        target.removeAttribute('title');
                    }
                    
                    currentTarget.current = target;
                    const rect = target.getBoundingClientRect();

                    setCoords(null);
                    setTooltipData({
                        text: cleanText,
                        rect: {
                            top: rect.top,
                            bottom: rect.bottom,
                            left: rect.left,
                            right: rect.right,
                            width: rect.width,
                            height: rect.height
                        }
                    });
                }
            }
        };

        const handleMouseOut = (e) => {
            if (currentTarget.current && !currentTarget.current.contains(e.relatedTarget)) {
                setTooltipData(null);
                setCoords(null);
                currentTarget.current = null;
            }
        };

        const handleScroll = () => {
            setTooltipData(null);
            setCoords(null);
            currentTarget.current = null;
        };

        const handleResize = () => {
            setTooltipData(null);
            setCoords(null);
            currentTarget.current = null;
        };

        window.addEventListener('touchstart', handleTouchStart, { passive: true });
        window.addEventListener('touchend', handleTouchStart, { passive: true });
        window.addEventListener('click', handleClick, { passive: true });
        window.addEventListener('resize', handleResize);
        document.addEventListener('mouseover', handleMouseOver);
        document.addEventListener('mouseout', handleMouseOut);
        document.addEventListener('scroll', handleScroll, true);

        return () => {
            window.removeEventListener('touchstart', handleTouchStart);
            window.removeEventListener('touchend', handleTouchStart);
            window.removeEventListener('click', handleClick);
            window.removeEventListener('resize', handleResize);
            document.removeEventListener('mouseover', handleMouseOver);
            document.removeEventListener('mouseout', handleMouseOut);
            document.removeEventListener('scroll', handleScroll, true);
        };
    }, []);

    // Calcula a posição do tooltip com medição real do DOM, garantindo leitura confortável e sem cortes
    useLayoutEffect(() => {
        if (!tooltipData || !tooltipRef.current) {
            setCoords(null);
            return;
        }

        const el = tooltipRef.current;
        const tooltipRect = el.getBoundingClientRect();
        const targetRect = tooltipData.rect;

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const padding = 14; // Margem segura das bordas da tela

        const tooltipWidth = tooltipRect.width;
        const tooltipHeight = tooltipRect.height;

        // Espaço disponível verticalmente
        const spaceAbove = targetRect.top;
        const spaceBelow = vh - targetRect.bottom;

        // Decisão de posicionamento vertical:
        // Se o espaço acima for insuficiente para a altura do tooltip + folga,
        // ou se o elemento estiver muito perto do topo (< 100px) e houver mais espaço embaixo, abre abaixo.
        let placeBelow = false;
        if (spaceAbove < tooltipHeight + 16) {
            placeBelow = true;
        } else if (spaceAbove < 100 && spaceBelow > spaceAbove) {
            placeBelow = true;
        }

        // Se abaixo também não couber, mas tiver mais espaço que acima, mantém abaixo; senão acima.
        if (placeBelow && spaceBelow < tooltipHeight + 16 && spaceAbove > spaceBelow) {
            placeBelow = false;
        }

        let top = placeBelow 
            ? targetRect.bottom + 8 
            : targetRect.top - tooltipHeight - 8;

        // Garante que o topo do tooltip nunca saia da janela
        top = Math.max(padding, Math.min(top, vh - tooltipHeight - padding));

        // Posicionamento horizontal:
        // Centraliza sobre o meio do elemento alvo
        const targetCenterX = targetRect.left + targetRect.width / 2;
        let left = targetCenterX - tooltipWidth / 2;

        // Limita o left para que o tooltip NUNCA ultrapasse as bordas da tela
        const minLeft = padding;
        const maxLeft = Math.max(padding, vw - tooltipWidth - padding);
        left = Math.max(minLeft, Math.min(left, maxLeft));

        // Seta indicadora (aponta exatamente para o centro do botão/alvo)
        let arrowLeft = targetCenterX - left;
        // Mantém a seta dentro dos limites arredondados do balão
        arrowLeft = Math.max(16, Math.min(arrowLeft, tooltipWidth - 16));

        setCoords({
            top,
            left,
            arrowLeft,
            position: placeBelow ? 'bottom' : 'top',
        });
    }, [tooltipData]);

    if (!tooltipData) return null;

    const trimmedText = (tooltipData.text || '').trim();
    const isLongText = trimmedText.length > 30 || trimmedText.includes('\n');

    return createPortal(
        <AnimatePresence>
            <motion.div
                key={`${tooltipData.text}-${tooltipData.rect.left}-${tooltipData.rect.top}`}
                ref={tooltipRef}
                initial={{ 
                    opacity: 0, 
                    scale: 0.96,
                    y: coords?.position === 'top' ? 4 : -4 
                }}
                animate={{ 
                    opacity: coords ? 1 : 0, 
                    scale: 1,
                    y: 0 
                }}
                exit={{ 
                    opacity: 0, 
                    scale: 0.96 
                }}
                transition={{ duration: 0.12, ease: 'easeOut' }}
                className="fixed pointer-events-none select-none"
                style={{ 
                    top: coords ? coords.top : -9999, 
                    left: coords ? coords.left : -9999,
                    zIndex: 999999999,
                    maxWidth: 'min(380px, calc(100vw - 28px))',
                    width: 'max-content',
                    visibility: coords ? 'visible' : 'hidden',
                }}
            >
                <div 
                    className={`relative px-3.5 py-2 bg-slate-900/95 backdrop-blur-md text-slate-100 text-xs font-medium leading-relaxed rounded-xl shadow-2xl border border-white/10 select-none ${
                        isLongText 
                            ? 'whitespace-normal text-balance text-center' 
                            : 'whitespace-nowrap text-center'
                    }`}
                    style={isLongText ? { textWrap: 'balance' } : undefined}
                >
                    {trimmedText}

                    {/* Seta do Balão */}
                    {coords && (
                        coords.position === 'top' ? (
                            <div 
                                className="absolute top-full border-x-[5px] border-x-transparent border-t-[5px] border-t-slate-900/95 pointer-events-none" 
                                style={{ left: coords.arrowLeft, transform: 'translateX(-50%)' }} 
                            />
                        ) : (
                            <div 
                                className="absolute bottom-full border-x-[5px] border-x-transparent border-b-[5px] border-b-slate-900/95 pointer-events-none" 
                                style={{ left: coords.arrowLeft, transform: 'translateX(-50%)' }} 
                            />
                        )
                    )}
                </div>
            </motion.div>
        </AnimatePresence>,

        document.body
    );
}
