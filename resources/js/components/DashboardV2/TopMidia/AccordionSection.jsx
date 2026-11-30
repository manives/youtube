import React from 'react';

/**
 * AccordionSection - Componente reutilizável de Accordion para os Estúdios TopMídia
 *
 * Garante visual consistente, animação suave, exibição de badge de resumo no cabeçalho
 * e suporte a ações adicionais no topo (com stopPropagation).
 */
const AccordionSection = ({
    id,
    title,
    icon,
    iconColor = 'text-purple-400',
    accentColor = 'purple', // 'purple' | 'indigo' | 'amber'
    badge = null,
    badgeColor = null,
    isOpen = false,
    onToggle,
    children,
    headerRight = null,
    className = '',
}) => {
    const isPurple = accentColor === 'purple';
    const isIndigo = accentColor === 'indigo';

    const activeContainerClass = isIndigo
        ? 'bg-slate-900/85 border-indigo-500/50 ring-1 ring-indigo-500/20'
        : isPurple
            ? 'bg-slate-900/85 border-purple-500/50 ring-1 ring-purple-500/20'
            : 'bg-slate-900/85 border-amber-500/50 ring-1 ring-amber-500/20';

    const defaultBadgeColor = isIndigo
        ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
        : isPurple
            ? 'bg-purple-500/10 text-purple-300 border-purple-500/20'
            : 'bg-amber-500/10 text-amber-300 border-amber-500/20';

    const chevronActiveClass = isIndigo
        ? 'rotate-180 text-indigo-400 bg-indigo-500/15'
        : isPurple
            ? 'rotate-180 text-purple-400 bg-purple-500/15'
            : 'rotate-180 text-amber-400 bg-amber-500/15';

    return (
        <div
            className={`rounded-2xl border transition-all duration-200 overflow-hidden shadow-sm ${
                isOpen
                    ? activeContainerClass
                    : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
            } ${className}`}
        >
            <button
                type="button"
                onClick={() => onToggle && onToggle(id)}
                className="w-full p-3 sm:p-3.5 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer select-none group"
                aria-expanded={isOpen}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    {icon && (
                        <div
                            className={`w-6 h-6 rounded-lg bg-slate-800/80 border border-slate-700/50 flex items-center justify-center shrink-0 ${iconColor} group-hover:scale-105 transition-transform`}
                        >
                            <i className={`fas ${icon} text-xs`}></i>
                        </div>
                    )}
                    <div className="min-w-0 flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-200 truncate">
                            {title}
                        </span>
                        {badge && (
                            <span
                                className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                                    badgeColor || defaultBadgeColor
                                }`}
                            >
                                {badge}
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {headerRight && (
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="cursor-default flex items-center"
                        >
                            {headerRight}
                        </div>
                    )}
                    <div
                        className={`w-6 h-6 rounded-full bg-slate-800/60 flex items-center justify-center text-slate-400 transition-all duration-200 ${
                            isOpen ? chevronActiveClass : 'group-hover:text-slate-200'
                        }`}
                    >
                        <i className="fas fa-chevron-down text-[10px]"></i>
                    </div>
                </div>
            </button>

            {isOpen && (
                <div className="p-3.5 pt-1 space-y-3 border-t border-slate-800/60 animate-in fade-in duration-150">
                    {children}
                </div>
            )}
        </div>
    );
};

export default AccordionSection;
