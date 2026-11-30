import React, { useState, useEffect, useMemo } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const CATEGORY_CONFIG = {
    'Financeiro': { icon: 'fas fa-wallet', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
    'Financeiro / Cobrança': { icon: 'fas fa-wallet', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
    'Suporte Técnico': { icon: 'fas fa-laptop-code', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
    'Sugestões / Feedback': { icon: 'fas fa-lightbulb', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
    'Dúvidas Comerciais': { icon: 'fas fa-briefcase', color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-100' },
    'Denunciar Abuso': { icon: 'fas fa-shield-alt', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100' },
    'default': { icon: 'fas fa-headset', color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100' }
};

const getCategoryConfig = (category) => {
    if (!category) return CATEGORY_CONFIG.default;
    for (const key of Object.keys(CATEGORY_CONFIG)) {
        if (category.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(category.toLowerCase())) {
            return CATEGORY_CONFIG[key];
        }
    }
    return CATEGORY_CONFIG.default;
};

const getStatusBadge = (ticket) => {
    const status = ticket.status;
    const label = ticket.status_info?.label || 'Pendente';
    
    switch (status) {
        case 'open':
            return {
                label: 'Aberta',
                badge: 'bg-blue-50 text-blue-700 border-blue-200',
                dot: 'bg-blue-500'
            };
        case 'in_progress':
            return {
                label: 'Em Atendimento',
                badge: 'bg-amber-50 text-amber-700 border-amber-200',
                dot: 'bg-amber-500 animate-pulse'
            };
        case 'closed':
            return {
                label: 'Resolvida',
                badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                dot: 'bg-emerald-500'
            };
        case 'customer_reply':
            return {
                label: 'Sua Resposta',
                badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                dot: 'bg-indigo-500'
            };
        case 'admin_reply':
            return {
                label: 'Suporte Respondeu',
                badge: 'bg-purple-50 text-purple-700 border-purple-200',
                dot: 'bg-purple-500 animate-pulse'
            };
        default:
            return {
                label: label,
                badge: 'bg-slate-50 text-slate-700 border-slate-200',
                dot: 'bg-slate-400'
            };
    }
};

const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
        const date = new Date(dateString);
        return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
    } catch {
        return dateString;
    }
};

const formatFullDate = (dateString) => {
    if (!dateString) return '';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return dateString;
    }
};

export default function Index({ auth, tickets = [] }) {
    const user = auth?.user;

    const [viewMode, setViewMode] = useState(() => {
        try {
            return localStorage.getItem('support_view_mode') || 'grid';
        } catch {
            return 'grid';
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('support_view_mode', viewMode);
        } catch (e) {}
    }, [viewMode]);

    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'open' | 'closed'
    const [searchQuery, setSearchQuery] = useState('');

    const openTicketsCount = useMemo(() => {
        return tickets.filter(t => t.status !== 'closed').length;
    }, [tickets]);

    const closedTicketsCount = useMemo(() => {
        return tickets.filter(t => t.status === 'closed').length;
    }, [tickets]);

    const filteredTickets = useMemo(() => {
        return tickets.filter(t => {
            if (statusFilter === 'open' && t.status === 'closed') return false;
            if (statusFilter === 'closed' && t.status !== 'closed') return false;

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const idStr = String(t.id).padStart(5, '0');
                const subject = (t.subject || '').toLowerCase();
                const category = (t.category || '').toLowerCase();
                return subject.includes(q) || idStr.includes(q) || category.includes(q);
            }
            return true;
        });
    }, [tickets, statusFilter, searchQuery]);

    const headerActions = (
        <Link
            href="/escritorio-virtual/suporte/novo"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 hover:-translate-y-0.5 transition-all text-sm active:scale-95"
        >
            <i className="fas fa-plus"></i>
            <span>Novo Chamado</span>
        </Link>
    );

    return (
        <AuthenticatedLayout
            user={user}
            header="Suporte"
            headerSubtitle="Canal de atendimento direto para tirar dúvidas ou resolver pendências."
            headerActions={headerActions}
        >
            <Head title="Suporte" />

            <div className="w-full space-y-5">
                {tickets.length === 0 ? (
                    <div className="bg-white rounded-[32px] p-12 text-center border-2 border-dashed border-slate-100 shadow-sm">
                        <div className="w-20 h-20 bg-indigo-50 text-indigo-500 rounded-3xl flex items-center justify-center text-3xl mx-auto mb-6 shadow-inner">
                            <i className="fas fa-headset"></i>
                        </div>
                        <h3 className="text-xl font-black text-slate-800 mb-2">Nenhum chamado aberto</h3>
                        <p className="text-slate-500 max-w-xs mx-auto mb-8 text-sm">
                            Você ainda não possui nenhum ticket de suporte aberto. Clique no botão abaixo para começar.
                        </p>
                        <Link
                            href="/escritorio-virtual/suporte/novo"
                            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all text-sm active:scale-95"
                        >
                            <i className="fas fa-plus"></i>
                            <span>Abrir Primeiro Chamado</span>
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* Top Toolbar: Filters and View Mode */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-3xl border border-slate-100 shadow-xs">
                            {/* Left: Quick Status Filter Tabs */}
                            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('all')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                                        statusFilter === 'all'
                                            ? 'bg-slate-900 text-white shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                                    }`}
                                >
                                    <span>Todos</span>
                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                        statusFilter === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                                    }`}>
                                        {tickets.length}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('open')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                                        statusFilter === 'open'
                                            ? 'bg-blue-600 text-white shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                                    }`}
                                >
                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                                    <span>Em Aberto</span>
                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                        statusFilter === 'open' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                                    }`}>
                                        {openTicketsCount}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('closed')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                                        statusFilter === 'closed'
                                            ? 'bg-emerald-600 text-white shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                                    }`}
                                >
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                    <span>Resolvidos</span>
                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                        statusFilter === 'closed' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                                    }`}>
                                        {closedTicketsCount}
                                    </span>
                                </button>
                            </div>

                            {/* Right: Search & View Toggle */}
                            <div className="flex items-center gap-2">
                                {/* Search Input */}
                                <div className="relative flex-1 sm:w-56">
                                    <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Buscar chamado..."
                                        className="w-full pl-8 pr-7 py-1.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-xs font-medium text-slate-700 placeholder-slate-400 rounded-xl border border-slate-200/80 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                                            title="Limpar busca"
                                        >
                                            <i className="fas fa-times"></i>
                                        </button>
                                    )}
                                </div>

                                {/* List / Grid Toggle */}
                                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('list')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                            viewMode === 'list'
                                                ? 'bg-white text-slate-900 shadow-xs'
                                                : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                        title="Visualização em Lista"
                                    >
                                        <i className="fas fa-list text-xs"></i>
                                        <span className="hidden sm:inline">Lista</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('grid')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                            viewMode === 'grid'
                                                ? 'bg-white text-slate-900 shadow-xs'
                                                : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                        title="Visualização em Grade"
                                    >
                                        <i className="fas fa-th-large text-xs"></i>
                                        <span className="hidden sm:inline">Grade</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Ticket List or Grid View */}
                        {filteredTickets.length === 0 ? (
                            <div className="bg-white rounded-3xl p-10 text-center border border-slate-100 shadow-xs">
                                <div className="w-14 h-14 bg-slate-50 text-slate-300 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-3">
                                    <i className="fas fa-filter"></i>
                                </div>
                                <h4 className="font-bold text-slate-700 text-base mb-1">Nenhum chamado encontrado</h4>
                                <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
                                    Não encontramos nenhum atendimento correspondente aos filtros selecionados.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => { setStatusFilter('all'); setSearchQuery(''); }}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-all cursor-pointer"
                                >
                                    <i className="fas fa-undo text-[10px]"></i>
                                    <span>Limpar filtros</span>
                                </button>
                            </div>
                        ) : viewMode === 'grid' ? (
                            /* GRID VIEW */
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                                {filteredTickets.map((ticket) => {
                                    const cat = getCategoryConfig(ticket.category);
                                    const status = getStatusBadge(ticket);
                                    return (
                                        <div
                                            key={ticket.id}
                                            className="bg-white rounded-3xl border border-slate-100 shadow-xs hover:shadow-md hover:border-slate-200 transition-all p-5 sm:p-6 flex flex-col justify-between group relative"
                                        >
                                            <div>
                                                {/* Top: Category & Status */}
                                                <div className="flex items-start justify-between gap-3 mb-4">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className={`w-11 h-11 rounded-2xl ${cat.bg} ${cat.color} ${cat.border} border flex items-center justify-center shrink-0 aspect-square text-base shadow-xs`}>
                                                            <i className={cat.icon}></i>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block truncate">
                                                                {ticket.category || 'Geral'}
                                                            </span>
                                                            <span className="text-xs font-black text-slate-600 font-mono">
                                                                #{String(ticket.id).padStart(5, '0')}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 ${status.badge}`}>
                                                        <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}></span>
                                                        {status.label}
                                                    </span>
                                                </div>

                                                {/* Subject */}
                                                <Link
                                                    href={`/escritorio-virtual/suporte/${ticket.id}`}
                                                    className="block group/link"
                                                >
                                                    <h3 className="font-black text-slate-800 text-base group-hover/link:text-indigo-600 transition-colors line-clamp-2 leading-snug mb-3">
                                                        {ticket.subject}
                                                    </h3>
                                                </Link>
                                            </div>

                                            {/* Footer: Date & Access Button */}
                                            <div className="flex items-center justify-between pt-4 border-t border-slate-50 mt-2">
                                                <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium truncate" title={formatFullDate(ticket.updated_at)}>
                                                    <i className="far fa-clock text-slate-300 text-[11px]"></i>
                                                    <span className="truncate">{formatDate(ticket.updated_at)}</span>
                                                </div>

                                                <Link
                                                    href={`/escritorio-virtual/suporte/${ticket.id}`}
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white transition-all shadow-xs shrink-0 cursor-pointer active:scale-95"
                                                >
                                                    <span>Acessar</span>
                                                    <i className="fas fa-arrow-right text-[10px]"></i>
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            /* LIST VIEW */
                            <div className="space-y-3">
                                {filteredTickets.map((ticket) => {
                                    const cat = getCategoryConfig(ticket.category);
                                    const status = getStatusBadge(ticket);
                                    return (
                                        <div
                                            key={ticket.id}
                                            className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 shadow-xs hover:shadow-md hover:border-slate-200 transition-all p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 group"
                                        >
                                            <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                                                <div className={`w-11 h-11 rounded-2xl ${cat.bg} ${cat.color} ${cat.border} border flex items-center justify-center shrink-0 aspect-square text-base shadow-xs mt-0.5 sm:mt-0`}>
                                                    <i className={cat.icon}></i>
                                                </div>

                                                <div className="min-w-0 flex-1 space-y-1">
                                                    {/* Meta on Mobile */}
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="text-xs font-black text-slate-400 font-mono">
                                                            #{String(ticket.id).padStart(5, '0')}
                                                        </span>
                                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                                            {ticket.category || 'Geral'}
                                                        </span>
                                                        <span className={`sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${status.badge}`}>
                                                            <span className={`w-1 h-1 rounded-full ${status.dot}`}></span>
                                                            {status.label}
                                                        </span>
                                                    </div>

                                                    {/* Subject */}
                                                    <Link
                                                        href={`/escritorio-virtual/suporte/${ticket.id}`}
                                                        className="block group/link"
                                                    >
                                                        <h3 className="font-black text-slate-800 text-sm sm:text-base group-hover/link:text-indigo-600 transition-colors leading-snug line-clamp-1">
                                                            {ticket.subject}
                                                        </h3>
                                                    </Link>

                                                    {/* Timestamp */}
                                                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium" title={formatFullDate(ticket.updated_at)}>
                                                        <i className="far fa-clock text-slate-300 text-[11px]"></i>
                                                        <span>Atualizado {formatDate(ticket.updated_at)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Right side for desktop & action button */}
                                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-50">
                                                <span className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${status.badge}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}></span>
                                                    {status.label}
                                                </span>

                                                <Link
                                                    href={`/escritorio-virtual/suporte/${ticket.id}`}
                                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white transition-all shadow-xs cursor-pointer active:scale-95 ml-auto sm:ml-0"
                                                >
                                                    <span>Ver chamado</span>
                                                    <i className="fas fa-arrow-right text-[10px]"></i>
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}

