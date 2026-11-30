import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import {
    Coins,
    Receipt,
    Plus,
    X,
    LayoutGrid,
    List,
    Search,
    RefreshCw,
    Sparkles,
    ArrowUpRight,
    Wrench,
    Wallet,
    Info,
    ChevronRight,
    CheckCircle2
} from 'lucide-react';
import ToolCreditStatementModal from './ToolCreditStatementModal';

export default function ToolCreditsModal() {
    const [isOpen, setIsOpen] = useState(false);
    const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
    const [searchQuery, setSearchQuery] = useState('');
    const [toolsData, setToolsData] = useState([]);
    const [totalCredits, setTotalCredits] = useState(0);
    const [loading, setLoading] = useState(false);
    
    // Submodal de Extrato / Recarga da ferramenta selecionada
    const [activeToolModal, setActiveToolModal] = useState(null); // { slug, feature, mode: 'statement' | 'recharge' }

    // Busca os dados consolidados de todas as ferramentas
    const fetchToolCredits = useCallback(async () => {
        setLoading(true);
        try {
            const res = await axios.get('/api/tool-credits');
            if (res.data?.success && res.data.data) {
                setToolsData(res.data.data.tools || []);
                setTotalCredits(res.data.data.total_credits || 0);
            }
        } catch (error) {
            console.error('Erro ao carregar créditos das ferramentas:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const handleOpen = (e) => {
            const requestedSlug = e?.detail?.slug || e?.detail?.toolSlug;
            const requestedMode = e?.detail?.mode || e?.detail?.viewMode || 'statement';
            const requestedCredits = e?.detail?.suggestedCredits ?? e?.detail?.credits ?? null;

            if (requestedSlug) {
                const foundFeature = e?.detail?.feature || toolsData.find(t => t.slug === requestedSlug) || null;
                setActiveToolModal({
                    slug: requestedSlug,
                    mode: requestedMode,
                    feature: foundFeature,
                    suggestedCredits: requestedCredits ? Number(requestedCredits) : null,
                });
            } else {
                setIsOpen(true);
            }
            fetchToolCredits();
        };

        const handleCreditsUpdated = (e) => {
            if (e?.detail?.slug && typeof e?.detail?.credits === 'number') {
                setToolsData(prev => prev.map(t => 
                    t.slug === e.detail.slug ? { ...t, credits: e.detail.credits } : t
                ));
            }
            if (typeof e?.detail?.totalCredits === 'number') {
                setTotalCredits(e.detail.totalCredits);
            } else {
                fetchToolCredits();
            }
        };

        window.addEventListener('openToolCreditsModal', handleOpen);
        window.addEventListener('toolCreditsUpdated', handleCreditsUpdated);
        window.addEventListener('creditsUpdated', fetchToolCredits);

        return () => {
            window.removeEventListener('openToolCreditsModal', handleOpen);
            window.removeEventListener('toolCreditsUpdated', handleCreditsUpdated);
            window.removeEventListener('creditsUpdated', fetchToolCredits);
        };
    }, [fetchToolCredits]);

    // Filtragem por busca
    const filteredTools = useMemo(() => {
        if (!searchQuery.trim()) return toolsData;
        const q = searchQuery.toLowerCase().trim();
        return toolsData.filter(t => 
            t.name.toLowerCase().includes(q) || 
            (t.description && t.description.toLowerCase().includes(q)) ||
            t.slug.toLowerCase().includes(q)
        );
    }, [toolsData, searchQuery]);

    const handleOpenStatement = (tool) => {
        setActiveToolModal({
            slug: tool.slug,
            feature: tool,
            mode: 'statement'
        });
    };

    const handleOpenRecharge = (tool) => {
        setActiveToolModal({
            slug: tool.slug,
            feature: tool,
            mode: 'recharge'
        });
    };

    const handleToolUpdated = (slug, newCredits) => {
        setToolsData(prev => prev.map(t => 
            t.slug === slug ? { ...t, credits: newCredits } : t
        ));
        fetchToolCredits();
    };

    // Se nenhum modal estiver aberto
    if (!isOpen && !activeToolModal) return null;

    // Se apenas o modal da ferramenta específica foi solicitado (ex: recarga direta do TopMídia)
    if (!isOpen && activeToolModal) {
        return (
            <ToolCreditStatementModal
                isOpen={Boolean(activeToolModal)}
                onClose={() => setActiveToolModal(null)}
                toolSlug={activeToolModal.slug}
                initialData={{ feature: activeToolModal.feature }}
                initialViewMode={activeToolModal.mode}
                initialCredits={activeToolModal.suggestedCredits}
                onCreditsUpdated={(newCredits) => handleToolUpdated(activeToolModal.slug, newCredits)}
            />
        );
    }

    return createPortal(
        <div className="fixed inset-0 z-[100000] overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
            <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[92vh]">
                
                {/* CABEÇALHO SUPERIOR */}
                <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-50 via-white to-amber-50/30">
                    <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-md shadow-amber-500/20 shrink-0">
                            <Coins className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <h2 className="text-lg sm:text-xl font-black text-slate-800 tracking-tight">
                                    Créditos por Ferramenta
                                </h2>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 border border-amber-300/60 text-xs font-black shadow-2xs">
                                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                                    <span>{totalCredits} Créditos Totais</span>
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">
                                Acompanhe seu saldo restante e franquia de uso em cada uma das ferramentas da plataforma.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                        {/* Seletor de visualização Grade / Lista */}
                        <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200 shadow-2xs">
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    viewMode === 'grid'
                                        ? 'bg-white text-indigo-700 shadow-xs font-black'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Visualizar em Grade de Cards"
                            >
                                <LayoutGrid className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Grade</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    viewMode === 'list'
                                        ? 'bg-white text-indigo-700 shadow-xs font-black'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Visualizar em Lista"
                            >
                                <List className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Lista</span>
                            </button>
                        </div>

                        {/* Botão de recarregar dados */}
                        <button
                            type="button"
                            onClick={fetchToolCredits}
                            disabled={loading}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-all cursor-pointer disabled:opacity-50"
                            title="Atualizar saldos"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
                        </button>

                        {/* Botão Fechar */}
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
                            title="Fechar modal"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* BARRA DE PESQUISA & RESUMO */}
                <div className="px-5 py-3 sm:px-6 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar ferramenta pelo nome..."
                            className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                        <span>Mostrando <strong>{filteredTools.length}</strong> de <strong>{toolsData.length}</strong> ferramentas</span>
                    </div>
                </div>

                {/* CORPO PRINCIPAL COM SCROLL */}
                <div className="p-5 sm:p-6 overflow-y-auto flex-1 bg-slate-50/30">
                    {loading && toolsData.length === 0 ? (
                        <div className="py-16 flex flex-col items-center justify-center text-center">
                            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-300/40 flex items-center justify-center text-amber-500 mb-3 animate-spin">
                                <Coins className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-bold text-slate-700">Carregando franquia de créditos...</p>
                            <p className="text-xs text-slate-400 mt-1">Consultando saldo de todas as 14 ferramentas cadastradas</p>
                        </div>
                    ) : filteredTools.length === 0 ? (
                        <div className="py-16 flex flex-col items-center justify-center text-center">
                            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                                <Search className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-bold text-slate-700">Nenhuma ferramenta encontrada</p>
                            <p className="text-xs text-slate-400 mt-1">Tente outro termo na busca para localizar a ferramenta desejada</p>
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="mt-3 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100 transition-all cursor-pointer"
                                >
                                    Limpar busca
                                </button>
                            )}
                        </div>
                    ) : viewMode === 'grid' ? (
                        /* ================= VISUALIZAÇÃO EM GRADE (GRID) ================= */
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredTools.map((tool) => {
                                const toolCredits = Number(tool.credits ?? 0);
                                const hasCredits = toolCredits > 0;

                                return (
                                    <div
                                        key={tool.id || tool.slug}
                                        className="group relative bg-white rounded-2xl border border-slate-200/80 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-500/5 transition-all p-4.5 flex flex-col justify-between"
                                    >
                                        <div>
                                            {/* Topo do card: Ícone + Custo do Crédito */}
                                            <div className="flex items-start justify-between gap-3 mb-3">
                                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/60 border border-indigo-200/50 flex items-center justify-center text-indigo-600 group-hover:scale-105 transition-transform shrink-0">
                                                    {tool.icon ? (
                                                        <i className={`${tool.icon} text-base`}></i>
                                                    ) : (
                                                        <Wrench className="w-5 h-5" />
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold border border-slate-200 shrink-0" title="Custo de 1 crédito para esta ferramenta">
                                                        {tool.formatted_price_per_credit || `R$ ${Number(tool.price_per_credit).toFixed(2).replace('.', ',')}`} / cr
                                                    </span>
                                                    <span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200/60 shrink-0" title="Custo em créditos cobrado por ação">
                                                        {tool.action_cost ?? 1} cr / ação
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Nome & Descrição */}
                                            <h4 className="text-sm font-black text-slate-800 leading-snug group-hover:text-amber-600 transition-colors">
                                                {tool.name}
                                            </h4>
                                            <p className="text-xs text-slate-500 mt-1 line-clamp-2 min-h-[2rem]">
                                                {tool.description || 'Ferramenta integrada da plataforma para produção musical e audiovisual.'}
                                            </p>
                                        </div>

                                        {/* Bloco de Saldo Restante */}
                                        <div className="mt-4 pt-3.5 border-t border-slate-100">
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                                    Saldo Restante
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <span className={`text-base font-black tabular-nums ${hasCredits ? 'text-slate-800' : 'text-rose-500'}`}>
                                                        {toolCredits}
                                                    </span>
                                                    <span className="text-xs font-bold text-slate-500">
                                                        {toolCredits === 1 ? 'crédito' : 'créditos'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* BOTÕES DE AÇÃO: EXTRATO COM ÍCONE + COMPRAR CRÉDITOS */}
                                            <div className="grid grid-cols-2 gap-2">
                                                {/* Botão Extrato com ícone */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenStatement(tool)}
                                                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200/90 hover:border-indigo-300 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-98"
                                                    title={`Ver histórico de interações e extrato de ${tool.name}`}
                                                >
                                                    <Receipt className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                                    <span>Extrato</span>
                                                </button>

                                                {/* Botão Comprar Créditos */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenRecharge(tool)}
                                                    className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-black shadow-xs hover:shadow-md hover:shadow-amber-500/20 transition-all cursor-pointer active:scale-98"
                                                    title={`Comprar mais créditos para ${tool.name}`}
                                                >
                                                    <Plus className="w-3.5 h-3.5 shrink-0 stroke-[3]" />
                                                    <span className="truncate">Comprar Créditos</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        /* ================= VISUALIZAÇÃO EM LISTA (LIST) ================= */
                        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-xs">
                            {filteredTools.map((tool) => {
                                const toolCredits = Number(tool.credits ?? 0);
                                const hasCredits = toolCredits > 0;

                                return (
                                    <div
                                        key={tool.id || tool.slug}
                                        className="p-4 sm:px-5 hover:bg-amber-50/20 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                                    >
                                        {/* Informações da Ferramenta */}
                                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/60 border border-indigo-200/50 flex items-center justify-center text-indigo-600 shrink-0">
                                                {tool.icon ? (
                                                    <i className={`${tool.icon} text-base`}></i>
                                                ) : (
                                                    <Wrench className="w-5 h-5" />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h4 className="text-sm font-black text-slate-800 truncate">
                                                        {tool.name}
                                                    </h4>
                                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold border border-slate-200">
                                                        {tool.formatted_price_per_credit || `R$ ${Number(tool.price_per_credit).toFixed(2).replace('.', ',')}`} / cr
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold border border-indigo-200/60">
                                                        {tool.action_cost ?? 1} cr / ação
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                                    {tool.description || 'Ferramenta integrada da plataforma para produção musical e audiovisual.'}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Saldo Restante & Ações */}
                                        <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                                            {/* Saldo da ferramenta */}
                                            <div className="flex items-center justify-center shrink-0">
                                                <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-300/60 text-amber-900 font-black text-xs shadow-2xs">
                                                    <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                                    <span>{toolCredits} {toolCredits === 1 ? 'crédito' : 'créditos'}</span>
                                                </div>
                                            </div>

                                            {/* Botões de Ação */}
                                            <div className="flex items-center gap-2">
                                                {/* Botão Extrato com ícone */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenStatement(tool)}
                                                    className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200/90 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-98"
                                                    title={`Extrato de ${tool.name}`}
                                                >
                                                    <Receipt className="w-3.5 h-3.5 text-indigo-600" />
                                                    <span>Extrato</span>
                                                </button>

                                                {/* Botão Comprar Créditos */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenRecharge(tool)}
                                                    className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-black shadow-xs hover:shadow-md transition-all cursor-pointer active:scale-98"
                                                    title={`Comprar Créditos para ${tool.name}`}
                                                >
                                                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                                                    <span>Comprar Créditos</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* RODAPÉ DO MODAL COM INFORMAÇÕES ADICIONAIS */}
                <div className="px-5 py-3.5 sm:px-6 border-t border-slate-100 bg-white flex items-center justify-between gap-3 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span>
                            Cada ferramenta consome sua própria franquia de créditos com valores diferenciados por tipo de uso.
                        </span>
                    </div>
                </div>
            </div>

            {/* MODAL ANINHADO DE EXTRATO / RECARGA ESPECÍFICA DA FERRAMENTA */}
            {activeToolModal && (
                <ToolCreditStatementModal
                    isOpen={Boolean(activeToolModal)}
                    onClose={() => setActiveToolModal(null)}
                    toolSlug={activeToolModal.slug}
                    initialData={{ feature: activeToolModal.feature }}
                    initialViewMode={activeToolModal.mode}
                    initialCredits={activeToolModal.suggestedCredits}
                    onCreditsUpdated={(newCredits) => handleToolUpdated(activeToolModal.slug, newCredits)}
                />
            )}
        </div>,
        document.body
    );
}
