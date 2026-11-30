import React from 'react';
import { router } from '@inertiajs/react';

/**
 * AptidaoTimeline
 * Vertical timeline detailing the steps/items of the selected phase.
 * Part of the Extended View (Image 3).
 */
export default function AptidaoTimeline({ fase, onAction }) {
    if (!fase) return null;

    const items = fase.items || [];
    const completedCount = fase.completed_count || 0;
    const totalCount = fase.total_count || 0;

    const handleActionClick = (item) => {
        if (!item) return;

        if (onAction) {
            onAction(item);
            return;
        }

        // Default handling
        switch (item.action_type) {
            case 'profile_modal':
                window.dispatchEvent(new CustomEvent('openProfileModal', {
                    detail: { tab: item.action_target || 'identity' }
                }));
                break;

            case 'legal_document':
                window.dispatchEvent(new CustomEvent('openProfileModal', {
                    detail: { tab: 'consents', documentSlug: item.action_target }
                }));
                break;

            case 'kyc_tab':
                window.dispatchEvent(new CustomEvent('openProfileModal', {
                    detail: { tab: 'kyc', step: item.action_target }
                }));
                break;

            case 'banking_modal':
                window.dispatchEvent(new CustomEvent('openBankingModal'));
                break;

            case 'route_navigate':
                if (item.action_target) {
                    router.visit(item.action_target);
                } else {
                    router.visit('/escritorio-virtual/aparencia');
                }
                break;

            case 'carteira_modal':
            case 'push_permission':
                window.dispatchEvent(new CustomEvent('openCarteiraModal'));
                break;

            case 'photo_enhance_modal':
                window.dispatchEvent(new CustomEvent('openProfilePhotoEnhanceModal'));
                break;

            default:
                window.dispatchEvent(new CustomEvent('openProfileModal'));
                break;
        }
    };

    const firstIncompleteItem = items.find(i => !i.is_completed) || items[0];

    return (
        <div className="bg-white rounded-[32px] sm:rounded-[36px] p-6 sm:p-8 border border-slate-100 shadow-sm shadow-slate-200/50">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
                <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">
                        Etapas da fase atual: <span className="text-indigo-600">{fase.name}</span>
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                        {completedCount} de {totalCount} concluídas
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {firstIncompleteItem && (
                        <button
                            type="button"
                            onClick={() => handleActionClick(firstIncompleteItem)}
                            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm shadow-indigo-600/20 active:scale-95 cursor-pointer flex items-center gap-1.5"
                        >
                            <i className="fas fa-external-link-alt text-[10px]"></i>
                            <span>Abrir Esta Área</span>
                        </button>
                    )}

                    <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                        fase.is_completed 
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                            : (fase.is_optional ? 'bg-slate-100 text-slate-500' : 'bg-indigo-50 text-indigo-600 border border-indigo-200')
                    }`}>
                        {fase.status_label}
                    </span>
                </div>
            </div>

            {/* Vertical Timeline */}
            <div className="relative pl-6 sm:pl-8 space-y-6 sm:space-y-7">
                {/* Vertical Line */}
                <div className="absolute left-[11px] sm:left-[15px] top-3 bottom-3 w-[2px] bg-slate-100" />

                {items.map((item, index) => {
                    const isCompleted = item.is_completed;
                    const isFirstIncomplete = !isCompleted && items.slice(0, index).every(prev => prev.is_completed);

                    return (
                        <div 
                            key={item.id} 
                            onClick={() => handleActionClick(item)}
                            className="relative group cursor-pointer p-2.5 -m-2.5 rounded-2xl hover:bg-slate-50/80 transition-colors"
                        >
                            {/* Icon Indicator on Timeline */}
                            <div className="absolute -left-[24px] sm:-left-[32px] top-3.5">
                                {isCompleted ? (
                                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs shadow-xs ring-4 ring-white">
                                        <i className="fas fa-check text-[10px]"></i>
                                    </div>
                                ) : isFirstIncomplete ? (
                                    <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs shadow-md shadow-indigo-200 ring-4 ring-indigo-100 animate-pulse">
                                        <div className="w-2 h-2 rounded-full bg-white"></div>
                                    </div>
                                ) : (
                                    <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-xs ring-4 ring-white border border-slate-200">
                                        <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                                    </div>
                                )}
                            </div>

                            {/* Item Content Box */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex-1 pr-2">
                                    <h4 className={`text-sm font-bold tracking-tight ${isCompleted ? 'text-slate-800' : (isFirstIncomplete ? 'text-indigo-950 font-black' : 'text-slate-600')}`}>
                                        {item.title}
                                    </h4>
                                    <p className="text-xs text-slate-400 font-medium leading-relaxed mt-0.5">
                                        {item.description}
                                    </p>
                                </div>

                                {/* Status / Action Button */}
                                <div className="shrink-0 flex items-center">
                                    {isCompleted ? (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 group-hover:underline">
                                            <i className="fas fa-check text-[10px]"></i>
                                            Concluído
                                        </span>
                                    ) : isFirstIncomplete ? (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleActionClick(item);
                                            }}
                                            className="px-5 py-2 bg-indigo-50 group-hover:bg-indigo-600 text-indigo-600 group-hover:text-white border border-indigo-200 group-hover:border-indigo-600 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 shadow-xs hover:shadow-md hover:shadow-indigo-500/20 active:scale-95 cursor-pointer"
                                        >
                                            Continuar
                                        </button>
                                    ) : (
                                        <span className="text-xs font-bold text-slate-400 group-hover:text-indigo-600 transition-colors flex items-center gap-1">
                                            <span>Configurar</span>
                                            <i className="fas fa-chevron-right text-[9px]"></i>
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
