import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
    X, 
    Search, 
    Coins, 
    Clock
} from 'lucide-react';

function formatMoney(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);
}

export default function PlanDetailsModal({ isOpen, onClose, plan }) {
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (isOpen) {
            setSearchTerm('');
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose?.();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const features = plan?.features || [];

    const filteredFeatures = useMemo(() => {
        if (!searchTerm.trim()) return features;
        const q = searchTerm.toLowerCase().trim();
        return features.filter(f => 
            (f.name || '').toLowerCase().includes(q) || 
            (f.description || '').toLowerCase().includes(q)
        );
    }, [features, searchTerm]);

    if (!isOpen || !plan) return null;
    if (typeof document === 'undefined') return null;

    return createPortal(
        <div 
            className="fixed inset-0 z-[99999] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div 
                className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header do Modal */}
                <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center text-xl shrink-0">
                            <i className={plan.icon || 'fa-solid fa-heart'} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-base sm:text-lg font-black text-slate-900">
                                    {plan.name}
                                </h3>
                                {plan.badge && (
                                    <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                                        {plan.badge}
                                    </span>
                                )}
                                <span className="text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                                    {plan.applicability_label || 'Todos os Compositores'}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium line-clamp-1 mt-0.5">
                                {plan.description || 'Experimente todas as ferramentas e impulsione os seus resultados'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-3"
                        title="Fechar detalhamento"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Sub-header com Filtro e Resumo */}
                <div className="px-6 py-3.5 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 sm:max-w-xs">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Filtrar ferramenta por nome..."
                            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder-slate-400"
                        />
                    </div>
                    <div className="flex items-center gap-2 text-xs flex-wrap">
                        <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200/80 text-amber-800 font-bold px-3 py-1 rounded-xl">
                            <Coins className="w-3.5 h-3.5 text-amber-600" />
                            <span>Franquia Total: <strong>{plan.total_credits ?? 0} créditos</strong></span>
                        </div>
                        <div className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-200/80 text-indigo-800 font-bold px-3 py-1 rounded-xl">
                            <Clock className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Validade 30 dias</span>
                        </div>
                    </div>
                </div>

                {/* Lista Completa de Ferramentas e Recursos */}
                <div className="p-6 overflow-y-auto flex-1 space-y-3 max-h-[60vh]">
                    {filteredFeatures.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">
                            <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
                            <p className="text-xs font-bold">Nenhuma ferramenta encontrada para "{searchTerm}".</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {filteredFeatures.map((feat, idx) => (
                                <div 
                                    key={idx} 
                                    className="p-3.5 rounded-2xl bg-slate-50/60 hover:bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition-all flex items-start gap-3 group"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 group-hover:text-indigo-600 group-hover:border-indigo-200 flex items-center justify-center text-base shrink-0 shadow-2xs transition-colors">
                                        <i className={feat.icon || 'fas fa-star'} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <h5 className="text-xs font-black text-slate-900 truncate">
                                                {feat.name}
                                            </h5>
                                            {feat.credits > 0 ? (
                                                <span className="shrink-0 text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                                                    {feat.credits} cr
                                                </span>
                                            ) : (
                                                <span className="shrink-0 text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                                                    Incluso
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                                            {feat.description || 'Recurso integrado à sua suíte do Compositor.top.'}
                                        </p>
                                        {feat.price_per_credit && (
                                            <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400 font-medium">
                                                <span>Custo avulso: <strong className="text-slate-600">{formatMoney(feat.price_per_credit)}/cr</strong></span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer do Modal */}
                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-4">
                    <div>
                        <span className="block text-[10px] font-black uppercase tracking-wider text-slate-500">Valor do Plano</span>
                        <div className="text-2xl font-black text-slate-900 tracking-tight">
                            {formatMoney(plan.price)}
                            <span className="text-xs font-bold text-slate-500 ml-1">/mês</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-bold text-xs">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span>Plano Ativo</span>
                        </span>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
