import React, { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';

/**
 * TopAgendasFab - Botão Flutuante Inteligente (FAB) no Canto Inferior Esquerdo
 * 
 * - Exibido apenas se o usuário tiver ao menos 1 agenda futura (futurasCount > 0).
 * - Micro-interação de pulse e brilho ativo.
 * - Gestão inteligente de empilhamento responsivo para evitar qualquer colisão
 *   com a barra inferior mobile ou outros componentes flutuantes.
 */
export default function TopAgendasFab() {
    const { auth } = usePage().props;
    const initialCount = auth?.futuras_agendas_count || auth?.user?.futuras_agendas_count || 0;
    const [count, setCount] = useState(initialCount);
    const [isHovered, setIsHovered] = useState(false);
    const [stackOffset, setStackOffset] = useState(0);

    // Atualiza contagem caso venha via prop ou custom event
    useEffect(() => {
        if (auth?.futuras_agendas_count !== undefined) {
            setCount(auth.futuras_agendas_count);
        }
    }, [auth?.futuras_agendas_count]);

    // Permite atualização em tempo real por eventos CustomEvent (ex: aceite ou cancelamento)
    useEffect(() => {
        const handleUpdate = (e) => {
            if (e.detail?.count !== undefined) {
                setCount(e.detail.count);
            } else if (e.detail?.increment) {
                setCount(prev => prev + e.detail.increment);
            }
        };

        window.addEventListener('topAgendasCountUpdated', handleUpdate);
        return () => window.removeEventListener('topAgendasCountUpdated', handleUpdate);
    }, []);

    // ── Gestão de Stack / Posicionamento Responsivo Dinâmico ──
    useEffect(() => {
        const updateStacking = () => {
            // Verifica outros elementos fixados no canto inferior esquerdo
            const existingFabs = document.querySelectorAll('[data-fab-stack="bottom-left"]');
            let offset = 0;
            existingFabs.forEach(el => {
                if (el !== fabRef.current && el.offsetParent !== null) {
                    offset += (el.offsetHeight || 56) + 12;
                }
            });
            setStackOffset(offset);
        };

        updateStacking();
        window.addEventListener('resize', updateStacking);
        const observer = new MutationObserver(updateStacking);
        observer.observe(document.body, { childList: true, subtree: true });

        return () => {
            window.removeEventListener('resize', updateStacking);
            observer.disconnect();
        };
    }, [count]);

    const fabRef = React.useRef(null);

    // Se o usuário não possui nenhuma agenda futura, não exibe o FAB
    if (count <= 0) {
        return null;
    }

    return (
        <div
            ref={fabRef}
            data-fab-stack="bottom-left"
            style={{
                transform: `translateY(-${stackOffset}px)`,
                transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), bottom 0.3s ease',
            }}
            className="fixed bottom-24 lg:bottom-8 left-6 sm:left-8 z-40 group pointer-events-auto"
        >
            {/* Efeito Glow / Pulse de Fundo */}
            <div className="absolute inset-0 rounded-full bg-indigo-500/30 blur-md animate-pulse pointer-events-none"></div>

            {/* Onda expansiva de micro-interação (Pulse Ping) */}
            <span className="absolute -inset-1 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 opacity-60 animate-ping duration-1000 pointer-events-none"></span>

            <Link
                href="/escritorio-virtual/topagendas"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                className="relative flex items-center bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 hover:from-indigo-500 hover:to-purple-600 text-white p-3.5 sm:p-4 h-13 sm:h-14 rounded-full shadow-2xl shadow-indigo-600/50 border border-white/20 transition-all duration-300 ease-out overflow-hidden max-w-[56px] hover:max-w-[240px] group"
                title={`${count} agenda(s) de composição agendada(s)`}
            >
                {/* Ícone com Micro-interação */}
                <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 relative">
                    <i className="fas fa-calendar-alt text-lg sm:text-xl transform group-hover:scale-110 transition-transform"></i>

                    {/* Contador / Badge com Animação Pulse */}
                    <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-md animate-bounce ring-2 ring-white">
                        {count > 9 ? '9+' : count}
                    </span>
                </div>

                {/* Texto Expansível no Hover */}
                <div className="ml-3 font-bold text-xs sm:text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-center leading-tight">
                    <span>Minhas Agendas</span>
                    <span className="text-[10px] font-normal text-indigo-200">
                        {count === 1 ? '1 sessão futura' : `${count} sessões futuras`}
                    </span>
                </div>
            </Link>
        </div>
    );
}
