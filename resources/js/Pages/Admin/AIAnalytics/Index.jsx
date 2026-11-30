import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
    Cell,
    PieChart,
    Pie,
    Legend
} from 'recharts';
import axios from 'axios';
import Swal from 'sweetalert2';

const CATEGORY_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

export default function AIAnalyticsIndex({
    auth,
    providers = [],
    openrouter = {},
    internal_usage = {},
    usd_to_brl_rate = 5.65,
    last_sync: initialLastSync = '',
}) {
    const [liveData, setLiveData] = useState({
        providers,
        openrouter,
        internal_usage,
        usd_to_brl_rate,
        last_sync: initialLastSync,
    });
    const [isSyncing, setIsSyncing] = useState(false);

    const handleSync = async () => {
        setIsSyncing(true);
        try {
            const response = await axios.get(route('admin.ai-analytics.sync'));
            if (response.data?.success && response.data?.data) {
                setLiveData(response.data.data);
                const Toast = Swal.mixin({
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 2500,
                    timerProgressBar: true,
                });
                Toast.fire({
                    icon: 'success',
                    title: 'Saldos de IA sincronizados em tempo real!',
                });
            }
        } catch (error) {
            Swal.fire({
                title: 'Erro na Sincronização',
                text: 'Não foi possível consultar os servidores do provedor de IA no momento.',
                icon: 'error',
            });
        } finally {
            setIsSyncing(false);
        }
    };

    const routerData = liveData.openrouter || {};
    const internal = liveData.internal_usage || {};
    const dailyTrends = internal.daily_trends || [];
    const categoryBreakdown = internal.category_breakdown || [];
    const recentGenerations = internal.recent_generations || [];

    const formatUSD = (val) => `$ ${Number(val || 0).toFixed(2)}`;
    const formatBRL = (val) => `R$ ${Number(val || 0).toFixed(2)}`;

    return (
        <AuthenticatedLayout auth={auth}>
            <Head title="Consumo e Monitoramento de IA" />

            <div className="w-full space-y-8 animate-fadeIn">
                {/* HEADER */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 sm:p-8 rounded-[32px] border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100/60 flex items-center justify-center text-indigo-600 text-2xl shadow-xs">
                            <i className="fas fa-brain"></i>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-black text-slate-800 tracking-tight">
                                    Consumo e Monitoramento de IA
                                </h1>
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-600 border border-emerald-100">
                                    Live
                                </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-400 mt-0.5">
                                Acompanhe o saldo real nos provedores (OpenRouter/APIs), consumo em USD/BRL e métricas de utilização.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-right hidden md:block">
                            <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Última checagem</span>
                            <span className="text-xs font-black text-slate-700 font-mono">{liveData.last_sync}</span>
                        </div>
                        <button
                            onClick={handleSync}
                            disabled={isSyncing}
                            className="px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider shadow-md active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                            <i className={`fas fa-sync-alt text-xs ${isSyncing ? 'fa-spin text-indigo-400' : ''}`}></i>
                            <span>{isSyncing ? 'Sincronizando...' : 'Atualizar Saldo'}</span>
                        </button>
                    </div>
                </div>

                {/* ALERTA DE SALDO BAIXO */}
                {routerData.is_low_balance && routerData.connected && (
                    <div className="bg-amber-500/10 border-2 border-amber-500/30 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                        <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center text-lg shrink-0">
                                <i className="fas fa-exclamation-triangle"></i>
                            </div>
                            <div>
                                <h3 className="text-sm font-black text-amber-900">Atenção: Saldo de IA abaixo do recomendado</h3>
                                <p className="text-xs font-bold text-amber-800/80 mt-0.5">
                                    O saldo restante no OpenRouter é de apenas <strong>{formatUSD(routerData.remaining_balance)}</strong> ({formatBRL(routerData.remaining_balance_brl)}). Recarregue a conta para evitar interrupções nas gerações de capas e campanhas.
                                </p>
                            </div>
                        </div>
                        <a
                            href="https://openrouter.ai/credits"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shrink-0 transition-all inline-flex items-center gap-2 shadow-xs"
                        >
                            <span>Recarregar no OpenRouter</span>
                            <i className="fas fa-external-link-alt text-[10px]"></i>
                        </a>
                    </div>
                )}

                {/* KPIS PRINCIPAIS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* 1. Saldo Disponível */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs flex flex-col justify-between group hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Saldo Restante</span>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                                routerData.is_low_balance ? 'bg-amber-50 text-amber-500' : 'bg-emerald-50 text-emerald-500'
                            }`}>
                                <i className="fas fa-wallet"></i>
                            </div>
                        </div>
                        <div>
                            <div className="text-3xl font-black text-slate-900 font-mono tracking-tight">
                                {formatUSD(routerData.remaining_balance)}
                            </div>
                            <span className="text-xs font-bold text-emerald-600 font-mono mt-1 block">
                                ~ {formatBRL(routerData.remaining_balance_brl)}
                            </span>
                        </div>
                    </div>

                    {/* 2. Consumo Hoje */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs flex flex-col justify-between group hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Consumo Hoje</span>
                            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg">
                                <i className="fas fa-calendar-day"></i>
                            </div>
                        </div>
                        <div>
                            <div className="text-3xl font-black text-slate-900 font-mono tracking-tight">
                                {formatUSD(routerData.usage_daily)}
                            </div>
                            <span className="text-xs font-bold text-slate-400 font-mono mt-1 block">
                                ~ {formatBRL(routerData.usage_daily_brl)} hoje
                            </span>
                        </div>
                    </div>

                    {/* 3. Consumo Mensal */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs flex flex-col justify-between group hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Consumo no Mês</span>
                            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-lg">
                                <i className="fas fa-chart-line"></i>
                            </div>
                        </div>
                        <div>
                            <div className="text-3xl font-black text-purple-600 font-mono tracking-tight">
                                {formatUSD(routerData.usage_monthly)}
                            </div>
                            <span className="text-xs font-bold text-slate-400 font-mono mt-1 block">
                                ~ {formatBRL(routerData.usage_monthly_brl)} acumulado
                            </span>
                        </div>
                    </div>

                    {/* 4. Total de Créditos Comprados vs Usados */}
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs flex flex-col justify-between group hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Recarregado</span>
                            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg">
                                <i className="fas fa-receipt"></i>
                            </div>
                        </div>
                        <div>
                            <div className="text-3xl font-black text-slate-900 font-mono tracking-tight">
                                {formatUSD(routerData.total_credits)}
                            </div>
                            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                        routerData.usage_percentage > 85 ? 'bg-rose-500' : 'bg-indigo-500'
                                    }`}
                                    style={{ width: `${Math.min(100, routerData.usage_percentage || 0)}%` }}
                                ></div>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-400 font-mono mt-1">
                                <span>Gasto: {formatUSD(routerData.total_usage)}</span>
                                <span>{routerData.usage_percentage}% usado</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* GRÁFICOS INTERATIVOS */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Gráfico 1: Evolução Temporal de Gerações */}
                    <div className="lg:col-span-8 bg-white p-6 sm:p-7 rounded-3xl border border-slate-100 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-black text-slate-800">Gerações de IA nos Últimos 14 Dias</h3>
                                <p className="text-xs font-semibold text-slate-400">Volume de requisições de criação de capas e campanhas</p>
                            </div>
                            <span className="px-3 py-1 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-full text-[10px] font-black uppercase tracking-wider">
                                Atividade Diária
                            </span>
                        </div>

                        <div className="h-72 w-full pt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={dailyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorGens" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="date"
                                        tickLine={false}
                                        axisLine={false}
                                        tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tickLine={false}
                                        axisLine={false}
                                        tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                                    />
                                    <RechartsTooltip
                                        contentStyle={{
                                            backgroundColor: '#1e293b',
                                            borderRadius: '16px',
                                            border: 'none',
                                            color: '#fff',
                                            fontSize: '12px',
                                            fontWeight: 700,
                                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                                        }}
                                        formatter={(val, name) => [val, name === 'generations' ? 'Gerações com IA' : 'Créditos Cobrados']}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="generations"
                                        name="generations"
                                        stroke="#6366f1"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorGens)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Gráfico 2: Distribuição por Tipo de Recurso */}
                    <div className="lg:col-span-4 bg-white p-6 sm:p-7 rounded-3xl border border-slate-100 shadow-xs space-y-4 flex flex-col justify-between">
                        <div>
                            <h3 className="text-base font-black text-slate-800">Distribuição por Serviço</h3>
                            <p className="text-xs font-semibold text-slate-400">Participação de cada ferramenta de IA</p>
                        </div>

                        <div className="h-56 w-full flex items-center justify-center">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={categoryBreakdown}
                                        dataKey="count"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={50}
                                        outerRadius={80}
                                        paddingAngle={5}
                                    >
                                        {categoryBreakdown.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip
                                        contentStyle={{
                                            backgroundColor: '#1e293b',
                                            borderRadius: '16px',
                                            border: 'none',
                                            color: '#fff',
                                            fontSize: '11px',
                                            fontWeight: 700,
                                        }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-100">
                            {categoryBreakdown.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="w-2.5 h-2.5 rounded-full"
                                            style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                                        ></span>
                                        <span className="font-bold text-slate-600">{item.name}</span>
                                    </div>
                                    <span className="font-black text-slate-800 font-mono">{item.count} usos</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* PAINEL DE PROVEDORES DE IA */}
                <div className="space-y-4">
                    <h3 className="text-lg font-black text-slate-800 tracking-tight">Provedores e Motores de IA Integrados</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {(liveData.providers || []).map((provider, i) => (
                            <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs space-y-4 flex flex-col justify-between">
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-700 text-xl">
                                            <i className={provider.icon}></i>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                            provider.badge_color === 'emerald'
                                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                                : provider.badge_color === 'amber'
                                                ? 'bg-amber-50 text-amber-600 border border-amber-100'
                                                : 'bg-rose-50 text-rose-600 border border-rose-100'
                                        }`}>
                                            <i className="fas fa-circle text-[6px] mr-1.5 align-middle"></i>
                                            {provider.status_label}
                                        </span>
                                    </div>

                                    <div>
                                        <h4 className="text-base font-black text-slate-800">{provider.name}</h4>
                                        <p className="text-xs font-semibold text-slate-400 mt-0.5">{provider.description}</p>
                                    </div>

                                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] space-y-1">
                                        <span className="block font-bold text-slate-400 uppercase text-[9px] tracking-wider">Modelos Ativos:</span>
                                        <span className="font-mono font-bold text-slate-700 block truncate">{provider.models}</span>
                                    </div>
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                                    <span className="font-bold text-slate-400">Saldo / Conta:</span>
                                    <span className="font-black text-slate-800 font-mono">{provider.balance_info}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* HISTÓRICO DE GERAÇÕES RECENTES */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
                    <div className="p-6 sm:p-7 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-black text-slate-800">Últimas Atividades de IA na Plataforma</h3>
                            <p className="text-xs font-semibold text-slate-400">Histórico de requisições disparadas por usuários</p>
                        </div>
                        <span className="text-xs font-bold text-slate-400 font-mono">
                            {recentGenerations.length} registros recentes
                        </span>
                    </div>

                    {recentGenerations.length === 0 ? (
                        <div className="p-12 text-center text-slate-400 space-y-2">
                            <i className="fas fa-history text-3xl text-slate-300"></i>
                            <p className="text-xs font-bold">Nenhuma geração recente registrada.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                                    <tr>
                                        <th className="py-3.5 px-6">Usuário</th>
                                        <th className="py-3.5 px-6">Serviço de IA</th>
                                        <th className="py-3.5 px-6">Descrição</th>
                                        <th className="py-3.5 px-6">Créditos</th>
                                        <th className="py-3.5 px-6">Data / Hora</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                                    {recentGenerations.map((gen) => (
                                        <tr key={gen.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="py-4 px-6">
                                                <div>
                                                    <span className="font-black text-slate-800 block">{gen.user_name}</span>
                                                    <span className="text-[10px] text-slate-400">{gen.user_email}</span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-600 border border-indigo-100">
                                                    {gen.category_label}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 max-w-xs truncate text-slate-600 text-[11px]">
                                                {gen.description}
                                            </td>
                                            <td className="py-4 px-6 font-mono font-black text-amber-600">
                                                -{gen.amount} cr
                                            </td>
                                            <td className="py-4 px-6 font-mono text-[11px] text-slate-400">
                                                <div>{gen.date}</div>
                                                <span className="text-[9px] text-slate-400 font-sans">{gen.time_ago}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
