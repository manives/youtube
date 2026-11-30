import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import {
    Users,
    Activity,
    Smartphone,
    Monitor,
    Tablet,
    Calendar,
    Search,
    Download,
    RefreshCw,
    Clock,
    Globe,
    Layers,
    ChevronRight,
    ArrowUpRight,
    Filter,
    X,
    UserCheck,
    History
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
    Legend
} from 'recharts';
import Swal from 'sweetalert2';
import axios from 'axios';

export default function UserAccessIndex({
    auth,
    metrics = {},
    logs = { data: [] },
    filters = {},
    usersList = [],
    pathsList = []
}) {
    // Estado dos filtros
    const [filterState, setFilterState] = useState({
        period: filters.period || '7d',
        date_start: filters.date_start || '',
        date_end: filters.date_end || '',
        user_id: filters.user_id || '',
        search: filters.search || '',
        device_type: filters.device_type || 'all',
        path: filters.path || 'all',
    });

    const [isRefreshing, setIsRefreshing] = useState(false);
    const [selectedUserModal, setSelectedUserModal] = useState(null);
    const [userTimelineLogs, setUserTimelineLogs] = useState([]);
    const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);

    // Atualização com debounce para campos de busca
    const applyFilters = (newFilters) => {
        setIsRefreshing(true);
        router.get(route('admin.acessos.index'), newFilters, {
            preserveState: true,
            preserveScroll: true,
            onFinish: () => setIsRefreshing(false)
        });
    };

    const handleFilterChange = (key, value) => {
        const updated = { ...filterState, [key]: value };
        setFilterState(updated);
        if (key !== 'search') {
            applyFilters(updated);
        }
    };

    const handleSearchKeyDown = (e) => {
        if (e.key === 'Enter') {
            applyFilters(filterState);
        }
    };

    const handlePeriodChange = (period) => {
        const updated = {
            ...filterState,
            period,
            date_start: period === 'custom' ? filterState.date_start : '',
            date_end: period === 'custom' ? filterState.date_end : ''
        };
        setFilterState(updated);
        if (period !== 'custom') {
            applyFilters(updated);
        }
    };

    const handleClearFilters = () => {
        const reset = {
            period: '7d',
            date_start: '',
            date_end: '',
            user_id: '',
            search: '',
            device_type: 'all',
            path: 'all',
        };
        setFilterState(reset);
        applyFilters(reset);
    };

    const handleExportCsv = () => {
        const params = new URLSearchParams();
        Object.entries(filterState).forEach(([k, v]) => {
            if (v && v !== 'all') params.append(k, v);
        });
        window.location.href = `${route('admin.acessos.export')}?${params.toString()}`;
    };

    // Abre o modal de histórico específico de um usuário
    const handleOpenUserTimeline = async (userId, userName) => {
        setIsLoadingTimeline(true);
        setSelectedUserModal({ id: userId, name: userName });
        try {
            const res = await axios.get(route('admin.acessos.user', { user: userId }));
            if (res.data?.success) {
                setSelectedUserModal(res.data.user);
                setUserTimelineLogs(res.data.logs?.data || []);
            }
        } catch (err) {
            Swal.fire('Erro', 'Não foi possível carregar o histórico deste usuário.', 'error');
            setSelectedUserModal(null);
        } finally {
            setIsLoadingTimeline(false);
        }
    };

    // Cálculo das % de dispositivo
    const totalDevices = (metrics.device_stats?.desktop || 0) + (metrics.device_stats?.mobile || 0) + (metrics.device_stats?.tablet || 0);
    const desktopPct = totalDevices > 0 ? Math.round(((metrics.device_stats?.desktop || 0) / totalDevices) * 100) : 0;
    const mobilePct = totalDevices > 0 ? Math.round(((metrics.device_stats?.mobile || 0) / totalDevices) * 100) : 0;
    const tabletPct = totalDevices > 0 ? Math.round(((metrics.device_stats?.tablet || 0) / totalDevices) * 100) : 0;

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Controle de Acessos"
            headerSubtitle="Monitoramento de acessos, telas visitadas e atividades de usuários logados."
            headerIcon="fas fa-user-clock"
            headerActions={
                <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                        onClick={() => applyFilters(filterState)}
                        disabled={isRefreshing}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all shadow-xs cursor-pointer"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 text-slate-400 ${isRefreshing ? 'animate-spin' : ''}`} />
                        Atualizar
                    </button>
                    <button
                        onClick={handleExportCsv}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-emerald-700 transition-all shadow-sm shadow-emerald-200 cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Exportar CSV
                    </button>
                </div>
            }
        >
            <Head title="Controle de Acessos — Painel Admin" />

            <div className="space-y-6 w-full">
                {/* ── 1. Barra de Seleção Rápida de Período ───────────────────────── */}
                <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                            Período:
                        </span>
                        {[
                            { id: 'today', label: 'Hoje' },
                            { id: 'yesterday', label: 'Ontem' },
                            { id: '7d', label: 'Últimos 7 dias' },
                            { id: '30d', label: 'Últimos 30 dias' },
                            { id: 'this_month', label: 'Este Mês' },
                            { id: 'all', label: 'Todo o Período' },
                            { id: 'custom', label: 'Personalizado' },
                        ].map((btn) => (
                            <button
                                key={btn.id}
                                onClick={() => handlePeriodChange(btn.id)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                    filterState.period === btn.id
                                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                {btn.label}
                            </button>
                        ))}
                    </div>

                    {filterState.period === 'custom' && (
                        <div className="flex items-center gap-2">
                            <input
                                type="date"
                                value={filterState.date_start}
                                onChange={(e) => setFilterState({ ...filterState, date_start: e.target.value })}
                                className="px-3 py-1 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                            />
                            <span className="text-xs text-slate-400">até</span>
                            <input
                                type="date"
                                value={filterState.date_end}
                                onChange={(e) => setFilterState({ ...filterState, date_end: e.target.value })}
                                className="px-3 py-1 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                            />
                            <button
                                onClick={() => applyFilters(filterState)}
                                className="px-3 py-1 bg-indigo-600 text-white rounded-xl text-xs font-bold"
                            >
                                Filtrar
                            </button>
                        </div>
                    )}
                </div>

                {/* ── 2. Cards de Métricas Consolidadas ───────────────────────── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Total de Acessos */}
                    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden group hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                                Total de Acessos
                            </span>
                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Activity className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-slate-800">
                            {Number(metrics.total_accesses || 0).toLocaleString('pt-BR')}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 font-medium">
                            Páginas e rotas visualizadas no período
                        </p>
                    </div>

                    {/* Usuários Únicos */}
                    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden group hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                                Usuários Ativos
                            </span>
                            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Users className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-slate-800">
                            {Number(metrics.unique_users || 0).toLocaleString('pt-BR')}
                        </div>
                        <p className="text-[11px] text-emerald-600 font-bold mt-1">
                            Usuários distintos que navegaram
                        </p>
                    </div>

                    {/* Média por Usuário */}
                    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden group hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                                Média / Usuário
                            </span>
                            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Layers className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-slate-800">
                            {Number(metrics.avg_per_user || 0).toLocaleString('pt-BR')}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 font-medium">
                            Visualizações médias por usuário ativo
                        </p>
                    </div>

                    {/* Dispositivos */}
                    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden group hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                                Dispositivos
                            </span>
                            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Smartphone className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="flex items-center gap-3 text-sm font-black text-slate-800 mt-1">
                            <div className="flex items-center gap-1.5" title="Computadores">
                                <Monitor className="w-4 h-4 text-slate-400" />
                                <span>{desktopPct}%</span>
                            </div>
                            <span className="text-slate-200">|</span>
                            <div className="flex items-center gap-1.5" title="Celulares">
                                <Smartphone className="w-4 h-4 text-purple-500" />
                                <span>{mobilePct}%</span>
                            </div>
                            {tabletPct > 0 && (
                                <>
                                    <span className="text-slate-200">|</span>
                                    <div className="flex items-center gap-1.5" title="Tablets">
                                        <Tablet className="w-4 h-4 text-slate-400" />
                                        <span>{tabletPct}%</span>
                                    </div>
                                </>
                            )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2 font-medium">
                            Proporção de acesso Desktop vs Mobile
                        </p>
                    </div>
                </div>

                {/* ── 3. Gráficos & Painel de Insights ───────────────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Gráfico Temporal */}
                    <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-base font-black text-slate-800">
                                    Volume Diário de Acessos
                                </h3>
                                <p className="text-xs text-slate-400 font-medium">
                                    Total de páginas navegadas e usuários únicos ao longo dos dias
                                </p>
                            </div>
                            <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black uppercase tracking-wider border border-indigo-100">
                                Tendência
                            </span>
                        </div>

                        <div className="h-64 w-full">
                            {metrics.timeline && metrics.timeline.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={metrics.timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                                            </linearGradient>
                                            <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                                        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} allowDecimals={false} />
                                        <RechartsTooltip
                                            content={({ active, payload, label }) => {
                                                if (active && payload && payload.length) {
                                                    const fullDate = payload[0]?.payload?.full_date || label;
                                                    return (
                                                        <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl text-xs space-y-1 border border-slate-800">
                                                            <div className="font-bold text-slate-300">{fullDate}</div>
                                                            <div className="text-indigo-400 font-black">
                                                                Total de Acessos: {payload[0]?.value}
                                                            </div>
                                                            <div className="text-emerald-400 font-bold">
                                                                Usuários Únicos: {payload[1]?.value}
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            }}
                                        />
                                        <Legend
                                            verticalAlign="top"
                                            align="right"
                                            wrapperStyle={{ paddingBottom: '10px', fontSize: '11px' }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="total"
                                            name="Visualizações"
                                            stroke="#6366f1"
                                            strokeWidth={3}
                                            fillOpacity={1}
                                            fill="url(#colorTotal)"
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="unique_users"
                                            name="Usuários Únicos"
                                            stroke="#10b981"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill="url(#colorUsers)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                                    Nenhum acesso registrado no intervalo selecionado.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Top Telas / Páginas Mais Visitadas */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-base font-black text-slate-800">
                                    Páginas Mais Visitadas
                                </h3>
                                <Globe className="w-4 h-4 text-slate-400" />
                            </div>

                            <div className="space-y-3">
                                {metrics.top_pages && metrics.top_pages.length > 0 ? (
                                    metrics.top_pages.map((p, idx) => (
                                        <div key={idx} className="group">
                                            <div className="flex items-center justify-between text-xs mb-1">
                                                <button
                                                    onClick={() => handleFilterChange('path', p.path)}
                                                    className="font-bold text-slate-700 hover:text-indigo-600 truncate max-w-[200px] text-left transition-colors"
                                                    title={p.path}
                                                >
                                                    {p.title}
                                                </button>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-black text-slate-800">{p.total}</span>
                                                    <span className="text-[10px] text-slate-400 font-medium">({p.percentage}%)</span>
                                                </div>
                                            </div>
                                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                                <div
                                                    className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                                                    style={{ width: `${p.percentage}%` }}
                                                />
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-8 text-center text-slate-400 text-xs">
                                        Nenhuma página registrada.
                                    </div>
                                )}
                            </div>
                        </div>

                        {metrics.top_users && metrics.top_users.length > 0 && (
                            <div className="mt-5 pt-4 border-t border-slate-100">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
                                    Usuários Mais Frequentes:
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                    {metrics.top_users.slice(0, 4).map((u) => (
                                        <button
                                            key={u.user_id}
                                            onClick={() => handleFilterChange('user_id', u.user_id)}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 rounded-lg border border-slate-200 text-[11px] font-bold transition-all"
                                            title={`Filtrar apenas ${u.name} (${u.total} acessos)`}
                                        >
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                            {u.name} ({u.total})
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* ── 4. Barra de Filtros Interativos ───────────────────────────── */}
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-black text-slate-700 uppercase tracking-wider">
                            <Filter className="w-3.5 h-3.5 text-indigo-600" />
                            Filtrar Acessos
                        </div>
                        {(filterState.search || filterState.user_id || filterState.device_type !== 'all' || filterState.path !== 'all') && (
                            <button
                                onClick={handleClearFilters}
                                className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 transition-colors"
                            >
                                <X className="w-3.5 h-3.5" />
                                Limpar Filtros
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {/* Busca textual */}
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                            <input
                                type="text"
                                placeholder="Buscar por Nome, E-mail, IP..."
                                value={filterState.search}
                                onChange={(e) => setFilterState({ ...filterState, search: e.target.value })}
                                onKeyDown={handleSearchKeyDown}
                                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                            />
                        </div>

                        {/* Dropdown de Usuário */}
                        <div>
                            <select
                                value={filterState.user_id}
                                onChange={(e) => handleFilterChange('user_id', e.target.value)}
                                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 bg-slate-50/50 text-slate-700 font-medium"
                            >
                                <option value="">Todos os Usuários</option>
                                {usersList.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Dropdown de Dispositivo */}
                        <div>
                            <select
                                value={filterState.device_type}
                                onChange={(e) => handleFilterChange('device_type', e.target.value)}
                                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 bg-slate-50/50 text-slate-700 font-medium"
                            >
                                <option value="all">Todos os Dispositivos</option>
                                <option value="desktop">Computador (Desktop)</option>
                                <option value="mobile">Celular (Mobile)</option>
                                <option value="tablet">Tablet</option>
                            </select>
                        </div>

                        {/* Dropdown de Tela / Página */}
                        <div>
                            <select
                                value={filterState.path}
                                onChange={(e) => handleFilterChange('path', e.target.value)}
                                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 bg-slate-50/50 text-slate-700 font-medium"
                            >
                                <option value="all">Todas as Telas</option>
                                {pathsList.map((p, idx) => (
                                    <option key={idx} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* ── 5. Tabela Detalhada de Acessos ───────────────────────────── */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                                Registros de Navegação
                            </h3>
                            <p className="text-[11px] text-slate-400 font-medium">
                                Exibindo {logs.data?.length || 0} de {logs.total || 0} acessos encontrados
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                    <th className="py-3 px-5">Data & Hora</th>
                                    <th className="py-3 px-5">Usuário Logado</th>
                                    <th className="py-3 px-5">Tela / Página Acessada</th>
                                    <th className="py-3 px-5">Dispositivo & Sistema</th>
                                    <th className="py-3 px-5">IP / Latência</th>
                                    <th className="py-3 px-5 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {logs.data && logs.data.length > 0 ? (
                                    logs.data.map((log) => (
                                        <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                                            {/* Data & Hora */}
                                            <td className="py-3.5 px-5 whitespace-nowrap">
                                                <div className="font-bold text-slate-700">{log.created_at_fmt}</div>
                                                <div className="text-[10px] text-slate-400 font-medium">{log.created_at_diff}</div>
                                            </td>

                                            {/* Usuário Logado */}
                                            <td className="py-3.5 px-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center text-[10px] font-black text-slate-500">
                                                        {log.photo_url ? (
                                                            <img src={log.photo_url} alt={log.user_name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            log.user_name.substring(0, 2).toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-black text-slate-800 truncate hover:text-indigo-600 cursor-pointer"
                                                             onClick={() => handleOpenUserTimeline(log.user_id, log.user_name)}>
                                                            {log.user_name}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 truncate flex items-center gap-1.5">
                                                            <span>{log.user_email}</span>
                                                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                                            <span className="font-mono text-indigo-600 font-bold">{log.composer_code}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Tela / Página Acessada */}
                                            <td className="py-3.5 px-5">
                                                <div className="flex items-center gap-2">
                                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider shrink-0 ${
                                                        log.method === 'POST' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                                                    }`}>
                                                        {log.method}
                                                    </span>
                                                    <span className="font-black text-slate-800 truncate" title={log.path}>
                                                        {log.page_title}
                                                    </span>
                                                </div>
                                                <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5" title={log.path}>
                                                    {log.path}
                                                </div>
                                            </td>

                                            {/* Dispositivo & Sistema */}
                                            <td className="py-3.5 px-5 whitespace-nowrap">
                                                <div className="flex items-center gap-2 text-slate-700 font-bold">
                                                    {log.device_type === 'mobile' ? (
                                                        <Smartphone className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                                    ) : log.device_type === 'tablet' ? (
                                                        <Tablet className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                                    ) : (
                                                        <Monitor className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                                    )}
                                                    <span>{log.browser}</span>
                                                    <span className="text-slate-300">/</span>
                                                    <span className="text-slate-500 font-medium">{log.platform}</span>
                                                </div>
                                            </td>

                                            {/* IP / Latência */}
                                            <td className="py-3.5 px-5 whitespace-nowrap">
                                                <div className="font-mono text-[11px] text-slate-600 font-medium">
                                                    {log.ip_address}
                                                </div>
                                                {log.duration_ms !== null && (
                                                    <div className="text-[10px] text-slate-400">
                                                        {log.duration_ms} ms
                                                    </div>
                                                )}
                                            </td>

                                            {/* Ações */}
                                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        onClick={() => handleFilterChange('user_id', log.user_id)}
                                                        className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 rounded-lg text-[10px] font-bold transition-all"
                                                        title="Filtrar todas as sessões deste usuário"
                                                    >
                                                        Filtrar
                                                    </button>
                                                    <button
                                                        onClick={() => handleOpenUserTimeline(log.user_id, log.user_name)}
                                                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-all"
                                                        title="Ver linha do tempo completa deste usuário"
                                                    >
                                                        <History className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="py-12 text-center text-slate-400">
                                            <Activity className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                            <p className="font-bold">Nenhum registro de acesso encontrado.</p>
                                            <p className="text-[11px] mt-0.5">Tente ajustar os filtros ou selecionar outro período.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginação */}
                    {logs.links && logs.links.length > 3 && (
                        <div className="p-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                            <span className="text-xs text-slate-500 font-medium">
                                Página {logs.current_page} de {logs.last_page} ({logs.total} acessos no total)
                            </span>
                            <div className="flex items-center gap-1">
                                {logs.links.map((link, i) => (
                                    <button
                                        key={i}
                                        disabled={!link.url}
                                        onClick={() => link.url && router.get(link.url, {}, { preserveScroll: true, preserveState: true })}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                            link.active
                                                ? 'bg-indigo-600 text-white shadow-xs'
                                                : link.url
                                                    ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ── 6. Modal de Histórico Individual do Usuário ───────────────── */}
            {selectedUserModal && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Header do Modal */}
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm">
                                    {selectedUserModal.photo_url ? (
                                        <img src={selectedUserModal.photo_url} alt="" className="w-full h-full rounded-full object-cover" />
                                    ) : (
                                        (selectedUserModal.name || 'U').substring(0, 2).toUpperCase()
                                    )}
                                </div>
                                <div>
                                    <h4 className="font-black text-slate-800 text-base leading-tight">
                                        {selectedUserModal.name}
                                    </h4>
                                    <p className="text-xs text-slate-400 font-medium">
                                        {selectedUserModal.email} • {selectedUserModal.composer_code}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => setSelectedUserModal(null)}
                                className="w-8 h-8 rounded-full bg-slate-200/60 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Conteúdo / Linha do Tempo */}
                        <div className="p-5 overflow-y-auto flex-1 space-y-4">
                            {isLoadingTimeline ? (
                                <div className="py-16 text-center text-slate-400 text-xs">
                                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
                                    Carregando histórico completo...
                                </div>
                            ) : userTimelineLogs.length > 0 ? (
                                <div className="relative pl-6 border-l-2 border-indigo-100 space-y-4">
                                    {userTimelineLogs.map((item, idx) => (
                                        <div key={idx} className="relative group">
                                            <div className="absolute -left-[31px] top-1 w-3 h-3 rounded-full bg-indigo-500 ring-4 ring-white" />
                                            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs space-y-1">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-black text-slate-800">
                                                        {item.page_title}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-medium">
                                                        {new Date(item.created_at).toLocaleString('pt-BR')}
                                                    </span>
                                                </div>
                                                <div className="text-[11px] font-mono text-slate-500 truncate">
                                                    {item.path}
                                                </div>
                                                <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-400">
                                                    <span>{item.device_type}</span>
                                                    <span>•</span>
                                                    <span>{item.browser}</span>
                                                    <span>•</span>
                                                    <span>IP: {item.ip_address}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-12 text-center text-slate-400 text-xs">
                                    Nenhum registro histórico recente encontrado para este usuário.
                                </div>
                            )}
                        </div>

                        {/* Rodapé do Modal */}
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs text-slate-400 font-medium">
                                Linha do tempo individual
                            </span>
                            <button
                                onClick={() => setSelectedUserModal(null)}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-indigo-700 transition-all"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
