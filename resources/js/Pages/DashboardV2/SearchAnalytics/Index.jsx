import React, { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { 
    Search, CheckCircle, XCircle, Filter, Clock, TrendingUp, 
    Download, RefreshCw, Info, Activity, Music, AlertCircle, Star,
    Battery, BatteryMedium, BatteryFull, Zap,
    ChevronDown, ChevronUp
} from 'lucide-react';
import { 
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area,
    Tooltip as RechartsTooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend
} from 'recharts';
import WordCloud3D from '@/Components/WordCloud3D';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function Index() {
    const { auth } = usePage().props;
    const [period, setPeriod] = useState('30d');
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [evolutionPeriod, setEvolutionPeriod] = useState('Mensal');
    const [expandedLists, setExpandedLists] = useState({});

    const toggleList = (listName) => {
        setExpandedLists(prev => ({ ...prev, [listName]: !prev[listName] }));
    };

    const fetchData = async (selectedPeriod = period) => {
        setLoading(true);
        try {
            const response = await axios.get(route('search-analytics.data'), { 
                params: { period: selectedPeriod, _t: new Date().getTime() } 
            });
            setData(response.data);
        } catch (error) {
            console.error(error);
            Swal.fire('Erro', 'Não foi possível carregar os dados.', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [period]);

    if (!data) {
        return (
            <AuthenticatedLayout user={auth.user}>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-200 border-t-green-600"></div>
                </div>
            </AuthenticatedLayout>
        );
    }

    const { 
        kpis, filters_used, evolution_chart, heatmap_data, 
        filters_distribution, success_rate, rankings, 
        word_cloud, top_words, filter_crossings, 
        most_found_songs, never_found_songs, insights 
    } = data;

    const COLORS = ['#16a34a', '#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];
    const DONUT_COLORS = ['#3b82f6', '#16a34a', '#eab308', '#f97316', '#64748b'];

    const headerActions = (
        <div className="flex flex-col md:flex-row justify-end items-center gap-4 bg-transparent">
            <select 
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="border-gray-200 text-gray-700 text-sm rounded-lg focus:ring-green-500 focus:border-green-500 shadow-sm font-medium py-2"
            >
                <option value="7d">Últimos 7 dias</option>
                <option value="30d">Últimos 30 dias</option>
                <option value="90d">Últimos 3 meses</option>
                <option value="12m">Últimos 12 meses</option>
            </select>
            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition shadow-sm">
                <Download size={16} /> <span className="hidden sm:inline">Exportar</span>
            </button>
            <button onClick={() => fetchData()} disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition shadow-sm disabled:opacity-50">
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
        </div>
    );

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Análise de Pesquisas"
            headerSubtitle="Entenda como os usuários estão buscando músicas na vitrine"
            headerActions={headerActions}
        >
            <Head title="Análise de Pesquisas" />
            
            <div className="space-y-8">
                
                {/* LINHA 1 - KPIs */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {[
                        { title: 'Total de Pesquisas', value: kpis.total_searches.toLocaleString('pt-BR'), icon: Search, color: 'text-gray-900', bg: 'bg-gray-50', iconColor: 'text-gray-500', sub: `↑ ${kpis.total_searches_growth}%`, subColor: 'text-green-600', subDesc: 'este mês' },
                        { title: 'Pesquisas com Resultado', value: kpis.searches_with_results_count?.toLocaleString('pt-BR') || 0, icon: CheckCircle, color: 'text-gray-900', bg: 'bg-green-50', iconColor: 'text-green-600', sub: `${kpis.searches_with_results}% do total`, subColor: 'text-green-600', subDesc: '' },
                        { title: 'Pesquisas sem Resultado', value: kpis.searches_without_results_count?.toLocaleString('pt-BR') || 0, icon: XCircle, color: 'text-gray-900', bg: 'bg-red-50', iconColor: 'text-red-500', sub: `${kpis.searches_without_results}% do total`, subColor: 'text-gray-500', subDesc: '' },
                        { title: 'Média de filtros', value: kpis.average_filters_used, valueSuffix: 'filtros', icon: Filter, color: 'text-gray-900', bg: 'bg-blue-50', iconColor: 'text-blue-500', sub: 'por pesquisa', subColor: 'text-gray-500', subDesc: '' },
                        { title: 'Tempo até encontrar', value: kpis.average_time_to_find === null ? 'Sem dados' : (kpis.average_time_to_find === 0 ? '< 1000ms' : (kpis.average_time_to_find < 1 ? `${Math.round(kpis.average_time_to_find * 1000)}ms` : `${kpis.average_time_to_find}s`)), icon: Clock, color: 'text-gray-900', bg: 'bg-amber-50', iconColor: 'text-amber-500', sub: `↓ ${kpis.average_time_to_find_growth}s`, subColor: 'text-green-600', subDesc: 'este mês' },
                        { title: 'Conversão em audição', value: `${kpis.conversion_rate}%`, icon: TrendingUp, color: 'text-gray-900', bg: 'bg-purple-50', iconColor: 'text-purple-500', sub: kpis.conversion_rate === 0 ? 'Sem conversões' : (kpis.conversion_rate < 30 ? 'Baixa' : (kpis.conversion_rate < 60 ? 'Média' : 'Alta')), subColor: kpis.conversion_rate === 0 ? 'text-gray-500' : (kpis.conversion_rate < 30 ? 'text-red-500' : (kpis.conversion_rate < 60 ? 'text-amber-500' : 'text-green-600')), subDesc: '' },
                    ].map((kpi, idx) => (
                        <div key={idx} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition">
                            <div className="flex items-center gap-3 mb-3">
                                <div className={`p-2 rounded-lg ${kpi.bg} ${kpi.iconColor}`}>
                                    <kpi.icon size={18} className="stroke-[2.5]" />
                                </div>
                                <h3 className="text-xs font-semibold text-gray-500 leading-tight">{kpi.title}</h3>
                            </div>
                            <div>
                                <div className="flex items-baseline gap-1">
                                    <span className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</span>
                                    {kpi.valueSuffix && <span className="text-xs font-medium text-gray-500">{kpi.valueSuffix}</span>}
                                </div>
                                <div className="mt-1 flex items-center gap-1 text-xs">
                                    <span className={`font-bold ${kpi.subColor}`}>{kpi.sub}</span>
                                    {kpi.subDesc && <span className="text-gray-400">{kpi.subDesc}</span>}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* LINHA 2 - Filtros e Evolução */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Filtros mais utilizados */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                Filtros mais utilizados <Info size={14} className="text-gray-400 cursor-help" />
                            </h3>
                            <div className="p-1 rounded bg-gray-50 text-gray-400 border border-gray-100"><BarChart size={14} /></div>
                        </div>
                        <div className="space-y-4">
                            {filters_used.map((filter, idx) => (
                                <div key={idx} className="flex items-center gap-4">
                                    <div className="w-24 text-sm font-medium text-gray-600">{filter.name}</div>
                                    <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden flex items-center relative group">
                                        <div 
                                            className="h-full bg-green-600 rounded-full transition-all duration-1000 ease-out"
                                            style={{ width: `${filter.percent}%` }}
                                        ></div>
                                    </div>
                                    <div className="text-right text-sm font-bold text-gray-900 whitespace-nowrap min-w-[3.5rem] flex items-center justify-end gap-1.5">
                                        <span className="text-gray-400 font-medium text-[11px] bg-gray-100 px-1.5 py-0.5 rounded-md">{filter.count}</span>
                                        {filter.percent}%
                                    </div>
                                </div>
                            ))}
                            <div className="flex justify-between text-[10px] text-gray-400 font-medium px-28 mt-2">
                                <span>0%</span>
                                <span>20%</span>
                                <span>40%</span>
                                <span>60%</span>
                                <span>80%</span>
                                <span>100%</span>
                            </div>
                        </div>
                    </div>

                    {/* Evolução das pesquisas */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                Evolução das pesquisas <Info size={14} className="text-gray-400 cursor-help" />
                            </h3>
                            <select 
                                value={evolutionPeriod}
                                onChange={(e) => setEvolutionPeriod(e.target.value)}
                                className="border-gray-200 text-gray-600 text-xs rounded-lg focus:ring-green-500 py-1"
                            >
                                <option>Diário</option>
                                <option>Semanal</option>
                                <option>Mensal</option>
                            </select>
                        </div>
                        <div className="flex-1 min-h-[250px] -ml-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={evolution_chart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#16a34a" stopOpacity={0.2}/>
                                            <stop offset="95%" stopColor="#16a34a" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(val) => val >= 1000 ? `${(val/1000)}K` : val} />
                                    <RechartsTooltip 
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        formatter={(value) => [value.toLocaleString('pt-BR'), 'Pesquisas']}
                                    />
                                    <Area type="monotone" dataKey="value" stroke="#16a34a" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* LINHA 3 - Heatmap e Donut */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Heatmap */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <h3 className="text-base font-bold text-gray-900 mb-6 flex items-center gap-2">
                            Horários com maior volume <Info size={14} className="text-gray-400 cursor-help" />
                        </h3>
                        <div className="flex flex-col h-[250px]">
                            {/* Headers das horas */}
                            <div className="flex ml-8 mb-2">
                                {['06h','08h','10h','12h','14h','16h','18h','20h','22h'].map(h => (
                                    <div key={h} className="flex-1 text-center text-[10px] font-bold text-gray-400">{h}</div>
                                ))}
                            </div>
                            
                            {/* Grid do Heatmap */}
                            <div className="flex-1 flex flex-col gap-1">
                                {['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(day => (
                                    <div key={day} className="flex-1 flex items-center gap-2">
                                        <div className="w-6 text-[11px] font-medium text-gray-500">{day}</div>
                                        <div className="flex-1 flex h-full gap-1">
                                            {heatmap_data.filter(d => d.day === day).map((slot, idx) => (
                                                <div 
                                                    key={idx} 
                                                    className="flex-1 rounded-sm cursor-pointer hover:ring-2 ring-green-600 ring-offset-1 transition"
                                                    style={{ 
                                                        backgroundColor: `rgba(22, 163, 74, ${Math.max(0.1, slot.intensity / 100)})`,
                                                    }}
                                                    title={`${slot.day} às ${slot.hour}: Intenso`}
                                                ></div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center justify-between mt-4 text-[10px] text-gray-400 font-medium px-8">
                                <span>Menor volume</span>
                                <div className="flex gap-1">
                                    <div className="w-4 h-2 bg-green-600 opacity-20 rounded-sm"></div>
                                    <div className="w-4 h-2 bg-green-600 opacity-40 rounded-sm"></div>
                                    <div className="w-4 h-2 bg-green-600 opacity-60 rounded-sm"></div>
                                    <div className="w-4 h-2 bg-green-600 opacity-80 rounded-sm"></div>
                                    <div className="w-4 h-2 bg-green-600 rounded-sm"></div>
                                </div>
                                <span>Maior volume</span>
                            </div>
                        </div>
                    </div>

                    {/* Distribuição por quantidade de filtros */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-6 flex items-center gap-2">
                            Distribuição por qtd. de filtros <Info size={14} className="text-gray-400 cursor-help" />
                        </h3>
                        <div className="flex-1 flex items-center relative">
                            <div className="w-1/2 h-[200px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={filters_distribution}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={50}
                                            outerRadius={75}
                                            paddingAngle={2}
                                            dataKey="value"
                                            stroke="none"
                                        >
                                            {filters_distribution.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip formatter={(val) => [`${val}%`, 'Pesquisas']} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="absolute inset-0 w-1/2 flex flex-col items-center justify-center pointer-events-none">
                                    <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Total</span>
                                    <span className="text-xs font-medium text-gray-900 text-center leading-tight">de pesquisas</span>
                                </div>
                            </div>
                            <div className="w-1/2 pl-4">
                                <ul className="space-y-3">
                                    {filters_distribution.map((item, idx) => (
                                        <li key={idx} className="flex items-center justify-between text-sm">
                                            <div className="flex items-center gap-2">
                                                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: DONUT_COLORS[idx] }}></span>
                                                <span className="text-gray-600 font-medium">{item.name}</span>
                                            </div>
                                            <span className="font-bold text-gray-900">{item.value}%</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>


                </div>

                {/* LINHA 4 - Tabelas de Ranking */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    
                    {/* Ranking Gêneros */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Ranking dos gêneros</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Gênero</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                        <th className="pb-2 font-medium text-right">Cresc.</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {rankings.genres.slice(0, expandedLists['genres'] ? rankings.genres.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold flex items-center gap-2">
                                                <span className="text-gray-400 text-xs w-2">{idx + 1}</span> {item.name}
                                            </td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches.toLocaleString('pt-BR')}</td>
                                            <td className="py-3 text-right text-green-600 font-bold text-xs">+{item.growth}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rankings.genres.length > 5 && (
                            <button onClick={() => toggleList('genres')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['genres'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todos <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Ranking Moods */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Ranking dos moods</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Mood</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                        <th className="pb-2 font-medium text-right">%</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {rankings.moods.slice(0, expandedLists['moods'] ? rankings.moods.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold">
                                                {item.emoji} {item.name}
                                            </td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches.toLocaleString('pt-BR')}</td>
                                            <td className="py-3 text-right text-gray-400 font-medium">{item.percent}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rankings.moods.length > 5 && (
                            <button onClick={() => toggleList('moods')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['moods'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todos <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Ranking Energia */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Ranking da energia</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Energia</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                        <th className="pb-2 font-medium text-right">%</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {rankings.energy.slice(0, expandedLists['energy'] ? rankings.energy.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold flex items-center gap-1.5">
                                                {item.icon === 'Zap' ? <Zap size={14} className="text-orange-500" /> : <BatteryMedium size={14} className="text-gray-400" />} {item.name}
                                            </td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches.toLocaleString('pt-BR')}</td>
                                            <td className="py-3 text-right text-gray-400 font-medium">{item.percent}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rankings.energy.length > 5 && (
                            <button onClick={() => toggleList('energy')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['energy'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todos <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Ranking Voz */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Voz mais pesquisada</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Voz</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                        <th className="pb-2 font-medium text-right">%</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {rankings.voice.slice(0, expandedLists['voice'] ? rankings.voice.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold flex items-center gap-1.5">
                                                <div className="w-3 h-3 rounded-full flex items-center justify-center bg-gray-100 text-[10px]">🎤</div> {item.name}
                                            </td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches.toLocaleString('pt-BR')}</td>
                                            <td className="py-3 text-right text-gray-400 font-medium">{item.percent}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rankings.voice.length > 5 && (
                            <button onClick={() => toggleList('voice')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['voice'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todos <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                </div>

                {/* LINHA 5 - Tabelas 2 e Word Cloud */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    
                    {/* Complexidade */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Complexidade desejada</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Complexidade</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                        <th className="pb-2 font-medium text-right">%</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {rankings.complexity.slice(0, expandedLists['complexity'] ? rankings.complexity.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold">{item.name}</td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches.toLocaleString('pt-BR')}</td>
                                            <td className="py-3 text-right text-gray-400 font-medium">{item.percent}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rankings.complexity.length > 5 && (
                            <button onClick={() => toggleList('complexity')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['complexity'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todos <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Duração */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Duração mais buscada</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Duração</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                        <th className="pb-2 font-medium text-right">%</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {rankings.duration.slice(0, expandedLists['duration'] ? rankings.duration.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold">{item.name}</td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches.toLocaleString('pt-BR')}</td>
                                            <td className="py-3 text-right text-gray-400 font-medium">{item.percent}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rankings.duration.length > 5 && (
                            <button onClick={() => toggleList('duration')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['duration'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todos <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Licenciamento */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Tipo de licenciamento</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Licenciamento</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                        <th className="pb-2 font-medium text-right">%</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {rankings.licensing.slice(0, expandedLists['licensing'] ? rankings.licensing.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold">{item.name}</td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches.toLocaleString('pt-BR')}</td>
                                            <td className="py-3 text-right text-gray-400 font-medium">{item.percent}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rankings.licensing.length > 5 && (
                            <button onClick={() => toggleList('licensing')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['licensing'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todos <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Word Cloud */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Palavras mais pesquisadas (letra)</h3>
                        <div className="flex-1 w-full">
                            <WordCloud3D words={word_cloud} radius={120} />
                        </div>
                    </div>
                </div>

                {/* LINHA 6 - Detalhes cruzados e Músicas */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    
                    {/* Top Palavras */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Top 10 palavras pesquisadas (letra)</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium w-6">#</th>
                                        <th className="pb-2 font-medium">Palavra</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {top_words.slice(0, expandedLists['top_words'] ? 10 : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-xs font-bold text-gray-400 w-6">{idx + 1}</td>
                                            <td className="py-3 text-gray-900 font-semibold">{item.word}</td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches.toLocaleString('pt-BR')}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {top_words.length > 5 && (
                            <button onClick={() => toggleList('top_words')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['top_words'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todas <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Cruzamento de Filtros */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Cruzamento de filtros mais comuns</h3>
                        <div className="flex-1 space-y-3">
                            {filter_crossings.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full py-8 text-center">
                                    <div className="bg-gray-50 rounded-full p-3 mb-2">
                                        <Filter size={20} className="text-gray-400" />
                                    </div>
                                    <p className="text-sm font-medium text-gray-500">Sem dados suficientes</p>
                                    <p className="text-xs text-gray-400 mt-1">Ainda não há buscas usando múltiplos filtros combinados.</p>
                                </div>
                            ) : (
                                filter_crossings.slice(0, expandedLists['filter_crossings'] ? filter_crossings.length : 5).map((cross, idx) => (
                                    <div key={idx} className="flex justify-between items-center gap-4 bg-gray-50/50 hover:bg-gray-50 transition p-3 rounded-xl border border-gray-100">
                                        <div className="flex flex-wrap gap-1">
                                            {cross.filters.map((f, i) => {
                                                const colorClass = f.color === 'green' ? 'bg-green-100 text-green-700' :
                                                                 f.color === 'blue' ? 'bg-blue-100 text-blue-700' :
                                                                 'bg-orange-100 text-orange-700';
                                                return (
                                                    <span key={i} className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${colorClass}`}>
                                                        {f.name}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                        <div className="text-right shrink-0">
                                            <div className="text-lg font-black text-gray-900">{cross.searches}</div>
                                            <div className="text-[10px] text-gray-500 font-medium leading-none">pesquisas</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        {filter_crossings.length > 5 && (
                            <button onClick={() => toggleList('filter_crossings')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['filter_crossings'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todos <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Músicas Mais Encontradas */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Músicas mais encontradas</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Música</th>
                                        <th className="pb-2 font-medium text-right">Aparições</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {most_found_songs.slice(0, expandedLists['most_found_songs'] ? most_found_songs.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold max-w-[140px] truncate" title={item.name}>{item.name}</td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.appearances.toLocaleString('pt-BR')}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {most_found_songs.length > 5 && (
                            <button onClick={() => toggleList('most_found_songs')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['most_found_songs'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todas <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Músicas Nunca Encontradas */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Músicas nunca encontradas</h3>
                        <div className="flex-1">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="text-gray-400 text-xs border-b border-gray-100">
                                        <th className="pb-2 font-medium">Música</th>
                                        <th className="pb-2 font-medium text-right">Pesquisas</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {never_found_songs.slice(0, expandedLists['never_found_songs'] ? never_found_songs.length : 5).map((item, idx) => (
                                        <tr key={idx} className="group hover:bg-gray-50 transition">
                                            <td className="py-3 text-gray-900 font-semibold max-w-[140px] truncate" title={item.name}>{item.name}</td>
                                            <td className="py-3 text-right text-gray-600 font-medium">{item.searches}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {never_found_songs.length > 5 && (
                            <button onClick={() => toggleList('never_found_songs')} className="w-full mt-4 py-2 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-100">
                                {expandedLists['never_found_songs'] ? (
                                    <>Ver menos <ChevronUp size={14} /></>
                                ) : (
                                    <>Ver todas <ChevronDown size={14} /></>
                                )}
                            </button>
                        )}
                    </div>

                </div>

                {/* LINHA 7 - INSIGHTS INTELIGENTES */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <div className="flex items-center gap-2 mb-5">
                        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                            Insights Inteligentes <Info size={14} className="text-gray-400 cursor-help" />
                        </h3>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 overflow-x-auto pb-1">
                        {insights.map((insight, idx) => {
                            const iconMap = {
                                TrendingUp: TrendingUp,
                                Activity:   Activity,
                                Music:      Music,
                                AlertCircle: AlertCircle,
                                Star:       Star,
                                Filter:     Filter,
                                Search:     Search,
                            };
                            const IconComp = iconMap[insight.icon] || Activity;

                            const theme = {
                                green:  { bg: 'bg-green-50',  icon: 'text-green-500' },
                                purple: { bg: 'bg-purple-50', icon: 'text-purple-500' },
                                orange: { bg: 'bg-orange-50', icon: 'text-orange-500' },
                                blue:   { bg: 'bg-blue-50',   icon: 'text-blue-500'   },
                                red:    { bg: 'bg-red-50',    icon: 'text-red-500'    },
                                gray:   { bg: 'bg-gray-50',   icon: 'text-gray-400'   },
                            }[insight.color] || { bg: 'bg-gray-50', icon: 'text-gray-400' };

                            return (
                                <div
                                    key={idx}
                                    className="flex items-start gap-3 flex-1 min-w-[180px] bg-gray-50/60 hover:bg-gray-100/60 transition rounded-xl p-4 border border-gray-100"
                                >
                                    <div className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${theme.bg}`}>
                                        <IconComp size={17} className={theme.icon} strokeWidth={2.2} />
                                    </div>
                                    <p className="text-sm font-medium text-gray-700 leading-snug pt-0.5">
                                        {insight.text}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>

            </div>
        </AuthenticatedLayout>
    );
}
