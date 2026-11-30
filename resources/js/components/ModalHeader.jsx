import React from 'react';

/**
 * Reusable Standardized Modal Header Component
 * Enforces 28px padding around title/icons, rotation micro-interaction on close button,
 * and standardized typography across all platform modals.
 */
export default function ModalHeader({
    title,
    subtitle,
    icon: Icon,
    iconClass,
    iconBgColor = 'bg-indigo-50',
    iconTextColor = 'text-indigo-600',
    iconBorderColor = 'border-indigo-100/60',
    onClose,
    children,
    actions,
    roundedTop = 'rounded-t-[32px]'
}) {
    React.useEffect(() => {
        if (!onClose) return;
        const handleMessage = (event) => {
            if (event.data?.type === 'CLOSE_MODAL' || event.data?.action === 'closeModal') {
                onClose();
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [onClose]);

    return (
        <div className={`p-4 sm:p-6 md:p-[28px] border-b border-slate-100 flex items-center justify-between bg-white shrink-0 ${roundedTop}`}>
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 pr-2">
                {(Icon || iconClass) && (
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${iconBgColor} ${iconTextColor} border ${iconBorderColor} flex items-center justify-center shrink-0 shadow-sm`}>
                        {Icon ? (
                            typeof Icon === 'string' ? (
                                <i className={`${Icon} text-base sm:text-lg`}></i>
                            ) : (
                                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                            )
                        ) : (
                            <i className={`${iconClass} text-base sm:text-lg`}></i>
                        )}
                    </div>
                )}
                <div className="min-w-0">
                    <h3 className="text-base sm:text-xl font-black text-slate-800 tracking-tight truncate">{title}</h3>
                    {subtitle && (
                        typeof subtitle === 'string' ? (
                            <p className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5 line-clamp-2 sm:line-clamp-none">{subtitle}</p>
                        ) : (
                            subtitle
                        )
                    )}
                </div>
                {children}
            </div>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-2 sm:ml-4">
                {actions}
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        data-close-modal="true"
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-all cursor-pointer shrink-0 btn-rotate-x"
                        title="Fechar"
                        aria-label="Fechar"
                    >
                        <i className="fas fa-times text-xs"></i>
                    </button>
                )}
            </div>
        </div>
    );
}
