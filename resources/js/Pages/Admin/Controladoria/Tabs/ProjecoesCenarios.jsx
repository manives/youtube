import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';
import { router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';

export default function ProjecoesCenarios({ metrics }) {
    if (!metrics) return null;

    const [cenario, setCenario] = useState('realista'); // conservador, realista, agressivo
    const [horizonte, setHorizonte] = useState(12); // 6, 12, 24 meses
    const [selectedMetric, setSelectedMetric] = useState('receita'); // receita, lucro, caixa, gmv, reservas

    const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const initialGrowth = metrics.financial_params?.growth || {
        conservador: 1.05,
        realista: 1.15,
        agressivo: 1.30
    };

    const [growthParams, setGrowthParams] = useState(initialGrowth);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);

    // Obtém as séries de projeção prontas do backend
    const projecoesData = metrics.projecoes_multiplas?.[cenario] || {};
    const fullSeries = horizonte === 6 
        ? (projecoesData.series_6m || []) 
        : (horizonte === 12 ? (projecoesData.series_12m || []) : (projecoesData.series_24m || []));

    const finalValue = fullSeries[fullSeries.length - 1]?.[selectedMetric] || 0;

    const metricConfig = {
        receita: { label: 'Receita da Plataforma', color: '#4F46E5', icon: 'fas fa-coins' },
        lucro: { label: 'Lucro Projetado', color: '#10B981', icon: 'fas fa-chart-line' },
        caixa: { label: 'Caixa / Disponibilidade', color: '#3B82F6', icon: 'fas fa-vault' },
        gmv: { label: 'Volume Bruto (GMV)', color: '#8B5CF6', icon: 'fas fa-globe' },
        reservas: { label: 'Reservas Técnicas', color: '#F59E0B', icon: 'fas fa-piggy-bank' },
    };

    const handleSaveParams = () => {
        setLoading(true);
        router.post(route('admin.controladoria.params.update'), {
            growth: growthParams
        }, {
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: 'Taxas Atualizadas',
                    text: 'As taxas de crescimento dos cenários foram salvas com sucesso.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
                setIsEditing(false);
            },
            onError: () => Swal.fire('Erro', 'Ocorreu um problema ao salvar as taxas.', 'error'),
            onFinish: () => setLoading(false)
        });
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h3 className="text-xl font-black text-slate-800">Projeções Financeiras & Modelagem de Cenários</h3>
                        <p className="text-slate-500 font-medium">Simulação preditiva de Receita, Lucro, Caixa, GMV e Reservas em 6, 12 e 24 meses.</p>
                    </div>
                    
                    {/* Controles de Cenário e Horizonte */}
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Cenários */}
                        <div className="bg-slate-100 p-1 rounded-xl flex">
                            {['conservador', 'realista', 'agressivo'].map(c => (
                                <button 
                                    key={c}
                                    onClick={() => setCenario(c)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider capitalize transition-all ${
                                        cenario === c ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>

                        {/* Horizonte */}
                        <div className="bg-slate-100 p-1 rounded-xl flex">
                            {[
                                { val: 6, label: '6 Meses' },
                                { val: 12, label: '12 Meses' },
                                { val: 24, label: '24 Meses' },
                            ].map(h => (
                                <button 
                                    key={h.val}
                                    onClick={() => setHorizonte(h.val)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all ${
                                        horizonte === h.val ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    {h.label}
                                </button>
                            ))}
                        </div>

                        {/* Botão de Configuração */}
                        <button
                            onClick={() => setIsEditing(!isEditing)}
                            className={`p-2.5 rounded-xl transition-all border ${
                                isEditing ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-200 text-slate-500 hover:text-indigo-600 hover:bg-slate-50'
                            }`}
                            title="Ajustar Taxas de Crescimento"
                        >
                            <i className="fas fa-cog text-sm"></i>
                        </button>
                    </div>
                </div>

                {/* Edição de Parâmetros de Crescimento */}
                {isEditing && (
                    <div className="mb-8 p-6 bg-slate-50 rounded-2xl border border-slate-200 animate-in fade-in slide-in-from-top-2">
                        <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <i className="fas fa-sliders-h text-indigo-600"></i> Parâmetros de Crescimento Anual
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                            {['conservador', 'realista', 'agressivo'].map(c => (
                                <div key={c}>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 capitalize">{c}</label>
                                    <div className="relative">
                                        <input 
                                            type="number" 
                                            step="0.01"
                                            value={growthParams[c]}
                                            onChange={e => setGrowthParams(prev => ({...prev, [c]: Number(e.target.value)}))}
                                            className="w-full border-slate-200 rounded-xl text-sm font-bold text-slate-800 bg-white focus:ring-indigo-500 focus:border-indigo-500"
                                        />
                                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                            <span className="text-slate-400 text-xs font-bold">x</span>
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-wider">
                                        {((growthParams[c] - 1) * 100).toFixed(1)}% ao ano
                                    </p>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end">
                            <button 
                                onClick={handleSaveParams}
                                disabled={loading}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded-xl transition-colors flex items-center gap-2 shadow-sm"
                            >
                                {loading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>}
                                Salvar Taxas
                            </button>
                        </div>
                    </div>
                )}

                {/* Aviso quando o histórico financeiro estiver zerado */}
                {metrics.gmv_total === 0 && metrics.receita_plataforma === 0 && (
                    <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                            <i className="fas fa-info-circle"></i>
                        </div>
                        <p className="text-xs font-semibold text-slate-600">
                            A base histórica não possui transações no período selecionado. Os valores projetados partem de <strong>R$ 0,00</strong> e serão modelados automaticamente conforme novos pagamentos forem registrados.
                        </p>
                    </div>
                )}

                {/* Seletores de Métrica da Projeção */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
                    {Object.entries(metricConfig).map(([key, conf]) => {
                        const isSelected = selectedMetric === key;
                        const metricVal = fullSeries[fullSeries.length - 1]?.[key] || 0;
                        return (
                            <button
                                key={key}
                                onClick={() => setSelectedMetric(key)}
                                className={`p-4 rounded-2xl border text-left transition-all relative ${
                                    isSelected 
                                        ? 'bg-slate-900 border-slate-900 text-white shadow-lg' 
                                        : 'bg-white border-slate-100 hover:border-slate-200 text-slate-800'
                                }`}
                            >
                                <div className="flex items-center gap-2 mb-2">
                                    <i className={`${conf.icon} text-xs ${isSelected ? 'text-indigo-400' : 'text-indigo-600'}`}></i>
                                    <span className={`text-[10px] font-black uppercase tracking-wider ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                                        {conf.label}
                                    </span>
                                </div>
                                <h4 className="text-lg font-black">{formatCurrency(metricVal)}</h4>
                                <span className={`text-[10px] font-bold block mt-1 ${isSelected ? 'text-indigo-300' : 'text-slate-400'}`}>
                                    Em {horizonte} meses
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Gráfico de Área da Projeção */}
                <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={fullSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={metricConfig[selectedMetric].color} stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor={metricConfig[selectedMetric].color} stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="mes_label" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(val) => `R$${val}`} />
                            <RechartsTooltip 
                                formatter={(val) => [formatCurrency(val), metricConfig[selectedMetric].label]}
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                            />
                            <Area 
                                type="monotone" 
                                dataKey={selectedMetric} 
                                name={metricConfig[selectedMetric].label} 
                                stroke={metricConfig[selectedMetric].color} 
                                strokeWidth={3} 
                                fillOpacity={1} 
                                fill="url(#colorMetric)" 
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
