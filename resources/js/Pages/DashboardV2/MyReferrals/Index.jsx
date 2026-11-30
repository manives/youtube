import React, { useState, useEffect, useMemo } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import { 
    Users, Wallet, Eye, Award, FileCheck,
    ArrowUpRight, Info, Clock, X, Filter, Search,
    CheckCircle2, AlertCircle, XCircle, HelpCircle,
    Copy, ExternalLink, ChevronLeft, ChevronRight, UserCheck, Shield
} from 'lucide-react';
import { 
    AreaChart, Area, XAxis, YAxis, CartesianGrid, 
    Tooltip as RechartsTooltip, ResponsiveContainer,
    BarChart, Bar, Legend
} from 'recharts';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function Index({ initialData, composers = [], isAdmin = false, composerSlug = null }) {
    const { auth } = usePage().props;
    const activeRole = auth?.activeRole || auth?.user?.active_role;
    // O seletor de compositores só fica visível para admin/super-admin fora do perfil de compositor
    const canSelectComposer = isAdmin && activeRole !== 'compositor' && composers.length > 0;

    const [granularity, setGranularity] = useState('mes'); // 'dia' | 'semana' | 'mes'
    const [selectedMetric, setSelectedMetric] = useState('visitas'); // 'visitas' | 'licenciamentos' | 'comissoes' | 'comparativo'
    const [selectedPromoterId, setSelectedPromoterId] = useState('');
    const [selectedComposerId, setSelectedComposerId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState(initialData);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    const fetchData = async (promoterId = selectedPromoterId, composerId = selectedComposerId, gran = granularity) => {
        setLoading(true);
        try {
            const params = { 
                granularity: gran,
                promoter_id: promoterId || undefined,
                composer_id: (canSelectComposer && composerId) ? composerId : undefined
            };
            const response = await axios.get(route('my-referrals.data'), { params });
            setData(response.data);
        } catch (error) {
            console.error(error);
            Swal.fire('Erro', 'Não foi possível carregar os dados dos promoters.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleComposerChange = (composerId) => {
        setSelectedComposerId(composerId);
        setSelectedPromoterId('');
        fetchData('', composerId, granularity);
    };

    const handlePromoterFilter = (promoterId) => {
        const newId = selectedPromoterId === promoterId ? '' : promoterId;
        setSelectedPromoterId(newId);
        fetchData(newId, selectedComposerId, granularity);
    };

    const handleGranularityChange = (newGran) => {
        setGranularity(newGran);
        fetchData(selectedPromoterId, selectedComposerId, newGran);
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
    };

    const copyReferralLink = () => {
        let slug = composerSlug || auth.landpage?.slug;
        if (canSelectComposer && selectedComposerId) {
            const found = composers.find(c => String(c.id) === String(selectedComposerId));
            if (found && found.slug) {
                slug = found.slug;
            }
        }

        if (!slug) {
            Swal.fire({
                icon: 'warning',
                title: 'Link indisponível',
                text: 'Não foi possível localizar o link público de promoter deste compositor.'
            });
            return;
        }

        const link = `${window.location.origin}/p/${slug}/promoter`;
        navigator.clipboard.writeText(link).then(() => {
            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
            });
            Toast.fire({
                icon: 'success',
                title: 'Link de credenciamento copiado!'
            });
        });
    };

    const { kpis, series, promoters_list = [], selected_promoter } = data || {};

    // Dados do gráfico baseados na granularidade ativa
    const currentChartSeries = useMemo(() => {
        if (!series) return [];
        return series[granularity] || [];
    }, [series, granularity]);

    // Filtro de promoters por busca
    const filteredPromoters = useMemo(() => {
        if (!promoters_list) return [];
        if (!searchQuery.trim()) return promoters_list;
        const q = searchQuery.toLowerCase();
        return promoters_list.filter(p => 
            (p.promoter_name && p.promoter_name.toLowerCase().includes(q)) ||
            (p.email && p.email.toLowerCase().includes(q)) ||
            (p.phone && p.phone.includes(q)) ||
            (p.fase_atual && p.fase_atual.toLowerCase().includes(q))
        );
    }, [promoters_list, searchQuery]);

    // Paginação da tabela
    const totalPages = Math.ceil(filteredPromoters.length / itemsPerPage) || 1;
    const paginatedPromoters = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredPromoters.slice(start, start + itemsPerPage);
    }, [filteredPromoters, currentPage]);

    // Render badge de KYC
    const renderKycBadge = (kyc) => {
        const status = kyc?.status || 'NOT_STARTED';
        if (status === 'APPROVED') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 size={13} className="text-emerald-600" />
                    Verificado
                </span>
            );
        }
        if (status === 'PENDING_REVIEW') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    <Clock size={13} className="text-amber-600" />
                    Em Análise
                </span>
            );
        }
        if (status === 'PENDING_VERIFICATION' || status === 'PENDING') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200">
                    <AlertCircle size={13} className="text-orange-600" />
                    Doc Pendente
                </span>
            );
        }
        if (status === 'REJECTED') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <XCircle size={13} className="text-rose-600" />
                    Rejeitado
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                <HelpCircle size={13} className="text-slate-400" />
                Não Iniciado
            </span>
        );
    };

    // Render barra de progresso do cadastro
    const renderProgressBar = (pct) => {
        const percentage = Math.min(Math.max(pct || 0, 0), 100);
        let colorClass = 'bg-indigo-600';
        let textClass = 'text-indigo-600 dark:text-indigo-400';
        if (percentage >= 100) {
            colorClass = 'bg-emerald-500';
            textClass = 'text-emerald-600 dark:text-emerald-400';
        } else if (percentage >= 60) {
            colorClass = 'bg-indigo-600';
            textClass = 'text-indigo-600';
        } else if (percentage >= 30) {
            colorClass = 'bg-amber-500';
            textClass = 'text-amber-600';
        } else {
            colorClass = 'bg-slate-400';
            textClass = 'text-slate-500';
        }

        return (
            <div className="w-full max-w-[140px]">
                <div className="flex items-center justify-between text-xs mb-1">
                    <span className={`font-black ${textClass}`}>{percentage}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
                    <div 
                        className={`h-full ${colorClass} transition-all duration-500 rounded-full`}
                        style={{ width: `${percentage}%` }}
                    />
                </div>
            </div>
        );
    };

    // Custom Tooltip do Recharts
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-slate-900/95 backdrop-blur-md text-white p-3 rounded-xl shadow-2xl border border-slate-800 text-xs space-y-1.5 min-w-[150px]">
                    <div className="font-bold text-slate-300 pb-1 border-b border-slate-800 flex items-center justify-between">
                        <span>{label}</span>
                        <span className="text-[10px] text-slate-400 uppercase">{granularity}</span>
                    </div>
                    {payload.map((entry, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3">
                            <span className="flex items-center gap-1.5" style={{ color: entry.color }}>
                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                {entry.name}:
                            </span>
                            <span className="font-black text-white">
                                {entry.dataKey === 'comissoes' ? formatCurrency(entry.value) : entry.value.toLocaleString('pt-BR')}
                            </span>
                        </div>
                    ))}
                </div>
            );
        }
        return null;
    };

    const headerActions = (
        <div className="flex flex-wrap items-center gap-2.5">
            {/* Seletor de Compositor (Apenas Admin / Super-Admin fora do perfil compositor) */}
            {canSelectComposer && (
                <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-sm">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">Compositor:</label>
                    <select
                        value={selectedComposerId}
                        onChange={(e) => handleComposerChange(e.target.value)}
                        className="rounded-lg border-0 bg-transparent text-xs font-bold text-slate-800 dark:text-white focus:ring-0 py-0 pl-1 pr-6 cursor-pointer"
                    >
                        <option value="">Consolidado (Todos)</option>
                        {composers.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>
            )}

            {/* Botão Copiar Link de Credenciamento */}
            <button
                type="button"
                onClick={copyReferralLink}
                className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/20 flex items-center gap-2 cursor-pointer"
                title="Copiar seu link exclusivo para credenciar novos promoters"
            >
                <Copy size={15} />
                <span>Link de Credenciamento</span>
            </button>
        </div>
    );

    return (
        <AuthenticatedLayout user={auth.user} headerActions={headerActions}>
            <Head title="Meus Promoters" />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">

                {/* Banner de Filtro de Promoter Ativo */}
                {selectedPromoterId && selected_promoter && (
                    <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-300">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-md shadow-indigo-600/25">
                                {selected_promoter.photo_url ? (
                                    <img src={selected_promoter.photo_url} alt="" className="w-full h-full object-cover rounded-xl" />
                                ) : (
                                    selected_promoter.promoter_name.charAt(0).toUpperCase()
                                )}
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h4 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
                                        Filtro Ativo: {selected_promoter.promoter_name}
                                    </h4>
                                    {renderKycBadge(selected_promoter.kyc)}
                                </div>
                                <p className="text-xs text-indigo-700 dark:text-indigo-300">
                                    Exibindo métricas e gráficos exclusivos deste promoter ({selected_promoter.visitas} visitas, {selected_promoter.licenciamentos} licenciamentos).
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => handlePromoterFilter('')}
                            className="text-xs font-bold bg-white dark:bg-slate-800 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 px-4 py-2 rounded-xl border border-indigo-200 dark:border-indigo-700 transition shrink-0"
                        >
                            Ver Todos os Promoters (Consolidado)
                        </button>
                    </div>
                )}

                {/* CARDS TOTALIZADORES NO TOPO (4 Cards) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    
                    {/* 1. Total de Promoters Credenciados */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Promoters Credenciados</span>
                            <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                                <Users size={18} />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                            {kpis?.promoters_total ?? 0}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                            {kpis?.promoters_new > 0 ? (
                                <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                                    <ArrowUpRight size={12} /> +{kpis.promoters_new} este mês
                                </span>
                            ) : (
                                <span className="text-slate-400">Total na sua rede</span>
                            )}
                        </div>
                    </div>

                    {/* 2. Total de Visitas Geradas */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Visitas / Acessos</span>
                            <div className="p-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
                                <Eye size={18} />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                            {(kpis?.total_visitas ?? 0).toLocaleString('pt-BR')}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                            {kpis?.visitas_new > 0 ? (
                                <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                                    <ArrowUpRight size={12} /> +{kpis.visitas_new} este mês
                                </span>
                            ) : (
                                <span className="text-slate-400">Audições e visualizações de páginas</span>
                            )}
                        </div>
                    </div>

                    {/* 3. Quantidade de Licenciamentos */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Licenciamentos</span>
                            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                                <Award size={18} />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                            {kpis?.total_licenciamentos ?? 0}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                            {kpis?.licenciamentos_new > 0 ? (
                                <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                                    <ArrowUpRight size={12} /> +{kpis.licenciamentos_new} este mês
                                </span>
                            ) : (
                                <span className="text-slate-400">Conversão de {kpis?.conversion_rate ?? 0}%</span>
                            )}
                        </div>
                    </div>

                    {/* 4. Comissões Geradas para o Compositor */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Comissões Recebidas</span>
                            <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                                <Wallet size={18} />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                            {formatCurrency(kpis?.commissions_total)}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                            {kpis?.commissions_new > 0 ? (
                                <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                                    <ArrowUpRight size={12} /> +{formatCurrency(kpis.commissions_new)} este mês
                                </span>
                            ) : (
                                <span className="text-slate-400">Receita direta para sua carteira</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* SEÇÃO DOS GRÁFICOS (Dia, Semana, Mês com Visitas, Licenciamentos e Comissões) */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm space-y-6">
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                                <span>Desempenho Temporal</span>
                                {selectedPromoterId && (
                                    <span className="text-xs px-2.5 py-0.5 rounded-md bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 font-bold">
                                        {selected_promoter?.promoter_name}
                                    </span>
                                )}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Acompanhe a evolução de visitas, licenciamentos e comissões por dia, semana ou mês.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
                            {/* Seletor de Métrica */}
                            <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => setSelectedMetric('visitas')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                        selectedMetric === 'visitas'
                                            ? 'bg-sky-600 text-white shadow'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Eye size={13} />
                                    <span>Visitas</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedMetric('licenciamentos')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                        selectedMetric === 'licenciamentos'
                                            ? 'bg-emerald-600 text-white shadow'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Award size={13} />
                                    <span>Licenciamentos</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedMetric('comissoes')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                        selectedMetric === 'comissoes'
                                            ? 'bg-amber-600 text-white shadow'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Wallet size={13} />
                                    <span>Comissões</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedMetric('comparativo')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                        selectedMetric === 'comparativo'
                                            ? 'bg-indigo-600 text-white shadow'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <span>Comparativo</span>
                                </button>
                            </div>

                            {/* Seletor de Granularidade Temporal (Dia, Semana, Mês) */}
                            <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => handleGranularityChange('dia')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                        granularity === 'dia'
                                            ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                    }`}
                                >
                                    Dia
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleGranularityChange('semana')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                        granularity === 'semana'
                                            ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                    }`}
                                >
                                    Semana
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleGranularityChange('mes')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                        granularity === 'mes'
                                            ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                    }`}
                                >
                                    Mês
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Gráfico Recharts */}
                    <div className="h-80 w-full pt-2">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={currentChartSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="gradientVisitas" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35}/>
                                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="gradientLicenciamentos" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#059669" stopOpacity={0.35}/>
                                        <stop offset="95%" stopColor="#059669" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="gradientComissoes" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#d97706" stopOpacity={0.35}/>
                                        <stop offset="95%" stopColor="#d97706" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.6} />
                                <XAxis 
                                    dataKey="name" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                                    dy={8}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#64748b', fontSize: 11 }}
                                    dx={-5}
                                />
                                <RechartsTooltip content={<CustomTooltip />} />
                                
                                {(selectedMetric === 'visitas' || selectedMetric === 'comparativo') && (
                                    <Area 
                                        type="monotone" 
                                        dataKey="visitas" 
                                        name="Visitas"
                                        stroke="#0284c7" 
                                        strokeWidth={3} 
                                        fillOpacity={1} 
                                        fill="url(#gradientVisitas)" 
                                    />
                                )}
                                {(selectedMetric === 'licenciamentos' || selectedMetric === 'comparativo') && (
                                    <Area 
                                        type="monotone" 
                                        dataKey="licenciamentos" 
                                        name="Licenciamentos"
                                        stroke="#059669" 
                                        strokeWidth={3} 
                                        fillOpacity={1} 
                                        fill="url(#gradientLicenciamentos)" 
                                    />
                                )}
                                {selectedMetric === 'comissoes' && (
                                    <Area 
                                        type="monotone" 
                                        dataKey="comissoes" 
                                        name="Comissões (R$)"
                                        stroke="#d97706" 
                                        strokeWidth={3} 
                                        fillOpacity={1} 
                                        fill="url(#gradientComissoes)" 
                                    />
                                )}
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* LISTAGEM COMPLETA DOS PROMOTERS */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                                <Users className="text-indigo-600" size={20} />
                                <span>Promoters Credenciados ({promoters_list.length})</span>
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Acompanhe o percentual de cadastro, a fase atual, status de KYC e o rendimento de cada promoter.
                            </p>
                        </div>

                        {/* Campo de Busca Rápida */}
                        <div className="relative w-full sm:w-72">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Buscar por nome, e-mail, fase..."
                                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition"
                            />
                        </div>
                    </div>

                    {/* Tabela de Promoters */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-900/60 text-[11px] uppercase tracking-wider font-bold text-slate-400 border-b border-slate-100 dark:border-slate-700">
                                <tr>
                                    <th className="px-6 py-3.5">Promoter</th>
                                    <th className="px-4 py-3.5 text-center">Progresso do Cadastro</th>
                                    <th className="px-4 py-3.5">Fase Atual</th>
                                    <th className="px-4 py-3.5 text-center">Status KYC</th>
                                    <th className="px-4 py-3.5 text-center">Visitas</th>
                                    <th className="px-4 py-3.5 text-center">Licenciamentos</th>
                                    <th className="px-4 py-3.5 text-right">Comissões (R$)</th>
                                    <th className="px-6 py-3.5 text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                                {paginatedPromoters.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                                            <Users size={36} className="mx-auto mb-2 text-slate-300 opacity-60" />
                                            <p className="font-semibold text-sm text-slate-600 dark:text-slate-300">Nenhum promoter encontrado</p>
                                            <p className="text-xs text-slate-400 mt-0.5">
                                                {searchQuery ? 'Tente outros termos de busca.' : 'Você ainda não possui promoters credenciados nesta visualização.'}
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedPromoters.map((promoter) => {
                                        const isSelected = selectedPromoterId === promoter.id;
                                        return (
                                            <tr 
                                                key={promoter.id}
                                                className={`transition-colors ${
                                                    isSelected 
                                                        ? 'bg-indigo-50/70 dark:bg-indigo-950/40' 
                                                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/40'
                                                }`}
                                            >
                                                {/* Nome e Foto */}
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-black text-sm shrink-0 overflow-hidden border border-indigo-200/60 dark:border-indigo-800">
                                                            {promoter.photo_url ? (
                                                                <img src={promoter.photo_url} alt="" className="w-full h-full object-cover" />
                                                            ) : (
                                                                promoter.promoter_name.charAt(0).toUpperCase()
                                                            )}
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                                                <span>{promoter.promoter_name}</span>
                                                                {isSelected && (
                                                                    <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" title="Filtro ativo" />
                                                                )}
                                                            </div>
                                                            <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                                                                <span>{promoter.email}</span>
                                                                {promoter.phone && (
                                                                    <>
                                                                        <span>•</span>
                                                                        <a 
                                                                            href={`https://wa.me/${promoter.phone.replace(/\D/g, '')}`}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="hover:text-emerald-600 transition"
                                                                            title="Conversar no WhatsApp"
                                                                        >
                                                                            {promoter.phone}
                                                                        </a>
                                                                    </>
                                                                )}
                                                            </div>
                                                            <div className="text-[10px] text-slate-400 mt-0.5">
                                                                Credenciado em: {promoter.data_cadastro_formatted}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Percentual do Cadastro */}
                                                <td className="px-4 py-4 text-center">
                                                    <div className="flex justify-center">
                                                        {renderProgressBar(promoter.percentual_cadastro)}
                                                    </div>
                                                </td>

                                                {/* Fase Atual */}
                                                <td className="px-4 py-4">
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                                        {promoter.fase_atual}
                                                    </span>
                                                </td>

                                                {/* Status KYC */}
                                                <td className="px-4 py-4 text-center">
                                                    {renderKycBadge(promoter.kyc)}
                                                </td>

                                                {/* Visitas */}
                                                <td className="px-4 py-4 text-center font-bold text-slate-800 dark:text-slate-200">
                                                    <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-black">
                                                        {(promoter.visitas || 0).toLocaleString('pt-BR')}
                                                    </span>
                                                </td>

                                                {/* Licenciamentos */}
                                                <td className="px-4 py-4 text-center font-bold text-slate-800 dark:text-slate-200">
                                                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-black">
                                                        {(promoter.licenciamentos || 0).toLocaleString('pt-BR')}
                                                    </span>
                                                </td>

                                                {/* Comissões Geradas */}
                                                <td className="px-4 py-4 text-right font-black text-slate-900 dark:text-white">
                                                    <span className="text-amber-600 dark:text-amber-400">
                                                        {formatCurrency(promoter.receita_gerada)}
                                                    </span>
                                                </td>

                                                {/* Ações (Filtrar no Gráfico) */}
                                                <td className="px-6 py-4 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => handlePromoterFilter(promoter.id)}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1 mx-auto ${
                                                            isSelected
                                                                ? 'bg-indigo-600 text-white shadow-indigo-600/30 ring-2 ring-indigo-400'
                                                                : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 dark:border-slate-600'
                                                        }`}
                                                    >
                                                        <Filter size={12} />
                                                        <span>{isSelected ? 'Filtrado' : 'Filtrar Gráfico'}</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginação */}
                    {totalPages > 1 && (
                        <div className="p-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
                            <span>
                                Mostrando página <strong className="text-slate-800 dark:text-white">{currentPage}</strong> de <strong className="text-slate-800 dark:text-white">{totalPages}</strong>
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </AuthenticatedLayout>
    );
}
