import React, { useState } from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';

export default function DashboardExecutivo({ metrics, period, onPeriodChange }) {
    if (!metrics) return null;

    const [chartFilter, setChartFilter] = useState('all');

    const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const receitaChartData = metrics.grafico_receita_3_linhas || metrics.grafico_receita_mensal || [];
    const redeChartData = metrics.grafico_crescimento || [];

    // Consolidação dos dados da rede
    const ultimosMesesRede = redeChartData[redeChartData.length - 1] || {};
    const totalEntraram = redeChartData.reduce((acc, curr) => acc + (curr.entraram || (curr.autores + curr.promoters) || 0), 0);
    const totalSairam = redeChartData.reduce((acc, curr) => acc + (curr.sairam || curr.churn || 0), 0);
    const saldoRede = totalEntraram - totalSairam;

    return (
        <div className="space-y-6">
            {/* Top Cards Executivos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 1. GMV Total */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-xl hover:shadow-indigo-100 transition-all relative">
                    <IndicatorHelp 
                        title="GMV Total (Gross Merchandise Volume)" 
                        description="Volume total bruto transacionado dentro da plataforma por licenciamentos e serviços antes de quaisquer deduções de taxas ou repasses." 
                        formula="Σ (Valor Total de Todos os Pagamentos com Status PAID)"
                    />
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                            <i className="fas fa-globe text-xl"></i>
                        </div>
                        <span className="bg-indigo-50 text-indigo-700 text-xs font-black px-3 py-1 rounded-full">
                            {metrics.total_transacoes || 0} transações
                        </span>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">GMV Total</p>
                        <h3 className="text-2xl font-black text-slate-800">{formatCurrency(metrics.gmv_total)}</h3>
                    </div>
                </div>

                {/* 2. Receita Líquida da Plataforma */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-xl hover:shadow-emerald-100 transition-all relative">
                    <IndicatorHelp 
                        title="Receita Líquida da Plataforma" 
                        description="Faturamento que efetivamente permanece para a empresa após deduzir os repasses aos autores, comissões de promoters e impostos diretos."
                        formula="Receita Bruta da Plataforma - Impostos Diretos Incidentes" 
                    />
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                            <i className="fas fa-wallet text-xl"></i>
                        </div>
                        <span className="bg-emerald-50 text-emerald-700 text-xs font-black px-3 py-1 rounded-full">
                            Take Rate Líquido {metrics.take_rate_pct || metrics.margem_bruta_pct}%
                        </span>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Receita Líquida da Plataforma</p>
                        <h3 className="text-2xl font-black text-slate-800">{formatCurrency(metrics.receita_plataforma)}</h3>
                    </div>
                </div>

                {/* 3. Disponibilidade Financeira (Substitui Caixa Atual) */}
                {metrics.disponibilidade_financeira > 0 ? (
                    <div className="bg-slate-900 rounded-3xl p-6 shadow-xl shadow-slate-300 flex flex-col justify-between relative overflow-hidden group">
                        <IndicatorHelp 
                            title="Disponibilidade Financeira" 
                            description="Soma dos saldos imediatamente disponíveis em contas bancárias, gateway clearing (PagBank/Stripe), saldo PIX e aplicações financeiras líquidas." 
                            formula="Saldo Bancário + Saldo Gateway Clearing + Saldo PIX + Aplicações Financeiras"
                        />
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full mix-blend-screen filter blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
                        <div className="flex justify-between items-start mb-4 relative z-10">
                            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-white backdrop-blur-sm">
                                <i className="fas fa-vault text-xl"></i>
                            </div>
                            <span className="bg-white/10 text-indigo-300 text-xs font-bold px-3 py-1 rounded-full backdrop-blur-sm">
                                Liquidez Imediata
                            </span>
                        </div>
                        <div className="relative z-10">
                            <p className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-1">Disponibilidade Financeira</p>
                            <h3 className="text-2xl font-black text-white">{formatCurrency(metrics.disponibilidade_financeira)}</h3>
                        </div>
                    </div>
                ) : (
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between group relative">
                        <IndicatorHelp 
                            title="Contribuição Operacional" 
                            description="Resultado apurado após os custos diretamente associados à operação. Não inclui despesas operacionais ainda não registradas na base." 
                            formula="Receita Líquida - Despesas Operacionais Registradas"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                                <i className="fas fa-chart-line text-xl"></i>
                            </div>
                            <span className="bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full">
                                Operacional
                            </span>
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Contribuição Operacional</p>
                            <h3 className="text-2xl font-black text-slate-800">{formatCurrency(metrics.lucro_operacional)}</h3>
                        </div>
                    </div>
                )}

                {/* 4. ISP Score (Índice de Saúde da Plataforma) */}
                <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-3xl p-6 shadow-xl shadow-indigo-200 flex flex-col justify-between relative overflow-hidden group">
                    <IndicatorHelp 
                        title="ISP (Índice de Saúde da Plataforma)" 
                        description="Score ponderado de 0 a 100 calculado a partir de 6 pilares auditáveis: Liquidez (25%), Rentabilidade (20%), Crescimento (20%), Reservas (15%), Chargebacks (10%) e Sustentabilidade (10%)." 
                        formula="Σ (Peso_i × Nota_i)"
                    />
                    <div className="absolute -bottom-4 -right-4 text-white opacity-10">
                        <i className="fas fa-star text-8xl"></i>
                    </div>
                    <div className="flex justify-between items-start mb-4 relative z-10">
                        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-white backdrop-blur-sm">
                            <i className="fas fa-heartbeat text-xl"></i>
                        </div>
                        <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full backdrop-blur-sm">
                            {metrics.isp_status?.label || 'Saudável'}
                        </span>
                    </div>
                    <div className="relative z-10">
                        <p className="text-xs font-bold text-indigo-200 uppercase tracking-wider mb-1">ISP (Saúde Geral)</p>
                        <div className="flex items-baseline gap-2">
                            <h3 className="text-3xl font-black text-white">{metrics.isp_score}</h3>
                            <span className="text-indigo-200 font-medium">/ 100</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Gráficos Principais */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* 1. Evolução da Receita (3 Linhas: Bruta, Líquida, Projetada) */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                        <div>
                            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                <i className="fas fa-chart-area text-indigo-600"></i>
                                Evolução da Receita
                            </h3>
                            <p className="text-xs font-semibold text-slate-400">Comparativo entre Receita Bruta, Líquida e Projetada</p>
                        </div>
                        <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                            {['all', 'year', 'quarter'].map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setChartFilter(f)}
                                    className={`px-3 py-1 text-[11px] font-black rounded-lg capitalize transition-all ${
                                        chartFilter === f ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    {f === 'all' ? '6 Meses' : (f === 'year' ? 'Ano' : 'Trimestre')}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={receitaChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(val) => `R$${val}`} />
                                <RechartsTooltip 
                                    formatter={(value, name) => [formatCurrency(value), name]}
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                                />
                                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 700, paddingTop: '10px' }} />
                                <Line type="monotone" dataKey="receita_bruta" name="Receita Bruta" stroke="#4F46E5" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                <Line type="monotone" dataKey="receita_liquida" name="Receita Líquida" stroke="#10B981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                <Line type="monotone" dataKey="receita_projetada" name="Receita Projetada" stroke="#F59E0B" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* 2. Crescimento da Rede (Novos Compositores, Promoters, Inativos, Churn, Saldo) */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                <i className="fas fa-users text-emerald-600"></i>
                                Crescimento da Rede
                            </h3>
                            <p className="text-xs font-semibold text-slate-400">Entradas, inatividade e saldo líquido de membros</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">
                                +{totalEntraram} Entraram
                            </span>
                            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">
                                Saldo: {saldoRede}
                            </span>
                        </div>
                    </div>

                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={redeChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                <RechartsTooltip 
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                                    cursor={{ fill: '#f8fafc' }}
                                />
                                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 700, paddingTop: '10px' }} />
                                <Bar dataKey="autores" name="Novos Compositores" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={16} />
                                <Bar dataKey="promoters" name="Novos Promoters" fill="#10B981" radius={[4, 4, 0, 0]} barSize={16} />
                                <Bar dataKey="saldo" name="Crescimento Líquido" fill="#8B5CF6" radius={[4, 4, 0, 0]} barSize={16} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Mini Indicadores Executivos Auxiliares */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl p-5 border border-slate-100 flex items-center gap-4 relative group hover:shadow-md transition-shadow">
                    <IndicatorHelp 
                        title="EBITDA" 
                        description="Earnings Before Interest, Taxes, Depreciation, and Amortization. Avalia a geração de caixa operacional da plataforma." 
                        formula="Lucro Operacional + Depreciação + Amortização"
                    />
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg shrink-0">
                        <i className="fas fa-chart-bar"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">EBITDA</p>
                        <h4 className="text-lg font-black text-slate-800">{formatCurrency(metrics.ebitda)}</h4>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 flex items-center gap-4 relative group hover:shadow-md transition-shadow">
                    <IndicatorHelp 
                        title="Lucro Operacional" 
                        description="Lucro gerado unicamente pelas atividades operacionais da plataforma após custos fixos." 
                        formula="Receita Líquida - Despesas Operacionais Fixas"
                    />
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg shrink-0">
                        <i className="fas fa-bullseye"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lucro Operacional</p>
                        <h4 className="text-lg font-black text-slate-800">{formatCurrency(metrics.lucro_operacional)}</h4>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 flex items-center gap-4 relative group hover:shadow-md transition-shadow">
                    <IndicatorHelp 
                        title="Liquidez Corrente" 
                        description="Capacidade de cobrir obrigações e repasses de curto prazo com o ativo circulante e reservas disponíveis." 
                        formula="Ativo Circulante / Passivo Circulante"
                    />
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg shrink-0">
                        <i className="fas fa-shield-alt"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Liquidez Corrente</p>
                        <h4 className="text-lg font-black text-slate-800">{metrics.liquidez_corrente}x</h4>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 flex items-center gap-4 relative group hover:shadow-md transition-shadow">
                    <IndicatorHelp 
                        title="Runway Operacional" 
                        description="Tempo estimado de sobrevivência financeira com os recursos em caixa mantendo o ritmo de consumo atual." 
                        formula="Disponibilidade Financeira / Burn Rate Mensal"
                    />
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg shrink-0">
                        <i className="fas fa-road"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Runway</p>
                        <h4 className="text-lg font-black text-slate-800">{metrics.runway_meses} meses</h4>
                    </div>
                </div>
            </div>
        </div>
    );
}
