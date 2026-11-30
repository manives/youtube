import React from 'react';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';

export default function InteligenciaMercado({ metrics }) {
    if (!metrics) return null;

    const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const generoData = metrics.receita_por_genero || [];
    const estadoData = metrics.receita_por_estado || [];
    const topCompositores = metrics.top_compositores || [];
    const concentracao = metrics.concentracao_financeira || {};

    return (
        <div className="space-y-6">
            {/* Top Cards: CAC, LTV, MRR, Conversão, Churn */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                
                {/* 1. CAC Promoter */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between relative group">
                    <IndicatorHelp 
                        title="CAC Promoter" 
                        description="Custo médio de aquisição por novo promoter ativo integrado na rede de divulgação." 
                        formula="Despesas com Marketing ÷ Novos Promoters Ativos"
                    />
                    <div className="flex justify-between items-start mb-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-base">
                            <i className="fas fa-bullhorn"></i>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">Aquisição</span>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">CAC Promoter</p>
                        <h4 className="text-xl font-black text-slate-800">{formatCurrency(metrics.cac_promoter)}</h4>
                    </div>
                </div>

                {/* 2. LTV Compositor */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between relative group">
                    <IndicatorHelp 
                        title="LTV Compositor Monetizado" 
                        description="Valor total médio estimado que um compositor com obras licenciadas gera em receita para a plataforma ao longo de 12 meses." 
                        formula="Receita Média por Autor Monetizado × 12 Meses"
                    />
                    <div className="flex justify-between items-start mb-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-base">
                            <i className="fas fa-gem"></i>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">Lifetime</span>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">LTV Compositor</p>
                        <h4 className="text-xl font-black text-slate-800">{formatCurrency(metrics.ltv_compositor)}</h4>
                    </div>
                </div>

                {/* 3. Taxa de Conversão */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between relative group">
                    <IndicatorHelp 
                        title="Taxa de Conversão" 
                        description="Proporção de audições de músicas que são efetivamente convertidas em contratos de licenciamento pagos." 
                        formula="(Licenciamentos Pagos ÷ Total de Escutas/Plays) × 100"
                    />
                    <div className="flex justify-between items-start mb-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-base">
                            <i className="fas fa-filter"></i>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">Funil</span>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Conversão</p>
                        <h4 className="text-xl font-black text-slate-800">{Number(metrics.taxa_conversao_pct).toFixed(2)}%</h4>
                    </div>
                </div>

                {/* 4. Receita Recorrente (MRR) */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between relative group">
                    <IndicatorHelp 
                        title="Receita Recorrente Mensal (MRR)" 
                        description="Receita mensal previsível gerada por assinaturas ativas de planos ou serviços continuados." 
                        formula="Σ (Planos de Assinatura Ativos Recorrentes)"
                    />
                    <div className="flex justify-between items-start mb-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-base">
                            <i className="fas fa-redo"></i>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">MRR</span>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Recorrente (MRR)</p>
                        <h4 className="text-xl font-black text-slate-800">{formatCurrency(metrics.mrr_recorrente)}</h4>
                    </div>
                </div>

                {/* 5. Churn Financeiro */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between relative group">
                    <IndicatorHelp 
                        title="Churn Financeiro" 
                        description="Volume de receita perdida no período em virtude de cancelamentos ou descontinuidade de planos." 
                        formula="Receita Perdida por Desistências no Período"
                    />
                    <div className="flex justify-between items-start mb-3">
                        <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-base">
                            <i className="fas fa-user-minus"></i>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">0% Perda</span>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Churn Financeiro</p>
                        <h4 className="text-xl font-black text-slate-800">{formatCurrency(metrics.churn_financeiro)}</h4>
                    </div>
                </div>
            </div>

            {/* Gêneros Musicais & Distribuição Geográfica */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* 1. Receita por Gênero Musical */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                <i className="fas fa-music text-indigo-600"></i>
                                Receita por Gênero Musical
                            </h3>
                            <p className="text-xs font-semibold text-slate-400">Desempenho comercial por estilo de composição</p>
                        </div>
                    </div>

                    <div className="space-y-3.5">
                        {generoData.length > 0 ? (
                            generoData.map((g, idx) => (
                                <div key={idx} className="p-3.5 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors">
                                    <div className="flex justify-between items-center mb-1.5">
                                        <span className="font-bold text-slate-800 text-sm">{g.genero}</span>
                                        <div className="text-right">
                                            <span className="font-black text-slate-900 text-sm">{formatCurrency(g.valor)}</span>
                                            <span className="text-[11px] text-slate-400 font-bold ml-2">({g.participacao_pct}%)</span>
                                        </div>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-2">
                                        <div 
                                            className="h-2 rounded-full transition-all duration-500" 
                                            style={{ width: `${g.participacao_pct}%`, backgroundColor: g.cor || '#4F46E5' }}
                                        ></div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                <i className="fas fa-music text-slate-300 text-2xl mb-2 block"></i>
                                <p className="text-xs font-bold text-slate-400">Nenhum faturamento por gênero registrado no período.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. Receita por Estado (UF) */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                <i className="fas fa-map-marker-alt text-emerald-600"></i>
                                Distribuição por Estado (UF)
                            </h3>
                            <p className="text-xs font-semibold text-slate-400">Origem geográfica do faturamento da plataforma</p>
                        </div>
                    </div>

                    <div className="space-y-3.5">
                        {estadoData.length > 0 ? (
                            estadoData.map((uf, idx) => (
                                <div key={idx} className="flex justify-between items-center p-3.5 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 font-black text-xs flex items-center justify-center shadow-sm">
                                            {uf.uf}
                                        </span>
                                        <div>
                                            <h4 className="font-bold text-slate-800 text-sm">{uf.estado}</h4>
                                            <p className="text-[10px] text-slate-400 font-medium">Participação regional</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="font-black text-slate-900 text-sm">{formatCurrency(uf.valor)}</span>
                                        <p className="text-[10px] text-emerald-600 font-bold">{uf.participacao_pct}% do total</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                <i className="fas fa-map-marked-alt text-slate-300 text-2xl mb-2 block"></i>
                                <p className="text-xs font-bold text-slate-400">Nenhum faturamento por estado registrado no período.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Concentração Financeira & Top Compositores */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 1. Curva de Concentração (Pareto) */}
                <div className="bg-slate-900 rounded-[30px] p-8 shadow-xl relative overflow-hidden flex flex-col justify-between text-white">
                    <IndicatorHelp 
                        title="Concentração Financeira (Curva ABC)" 
                        description="Mede o percentual do faturamento gerado pelos maiores compositores da plataforma, permitindo avaliar o risco de dependência de receita." 
                        formula="Faturamento dos Top N Compositores ÷ GMV Total"
                    />
                    <div className="absolute top-0 right-0 w-36 h-36 bg-purple-500 rounded-full mix-blend-screen filter blur-2xl opacity-20"></div>
                    
                    <div>
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <span className="text-xs font-black uppercase tracking-widest text-indigo-300 block mb-1">Risco & Diversificação</span>
                                <h3 className="text-xl font-black">Concentração de Receita</h3>
                            </div>
                            <span className="bg-white/10 text-indigo-200 text-xs font-bold px-3 py-1 rounded-full">
                                {concentracao.grau_concentracao || 'Moderado'}
                            </span>
                        </div>

                        <p className="text-xs text-slate-300 font-medium mb-6 leading-relaxed">
                            {concentracao.descricao || 'Distribuição de receita entre os principais criadores.'}
                        </p>

                        <div className="space-y-4">
                            <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                                <div className="flex justify-between text-xs font-bold mb-1.5">
                                    <span>Top 10 Compositores</span>
                                    <span className="text-indigo-300 font-black">{concentracao.top10_pct ?? 0}%</span>
                                </div>
                                <div className="w-full bg-slate-800 rounded-full h-2">
                                    <div className="bg-indigo-400 h-2 rounded-full transition-all duration-500" style={{ width: `${concentracao.top10_pct ?? 0}%` }}></div>
                                </div>
                            </div>

                            <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                                <div className="flex justify-between text-xs font-bold mb-1.5">
                                    <span>Top 20 Compositores</span>
                                    <span className="text-emerald-300 font-black">{concentracao.top20_pct ?? 0}%</span>
                                </div>
                                <div className="w-full bg-slate-800 rounded-full h-2">
                                    <div className="bg-emerald-400 h-2 rounded-full transition-all duration-500" style={{ width: `${concentracao.top20_pct ?? 0}%` }}></div>
                                </div>
                            </div>

                            <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                                <div className="flex justify-between text-xs font-bold mb-1.5">
                                    <span>Top 50 Compositores</span>
                                    <span className="text-purple-300 font-black">{concentracao.top50_pct ?? 0}%</span>
                                </div>
                                <div className="w-full bg-slate-800 rounded-full h-2">
                                    <div className="bg-purple-400 h-2 rounded-full transition-all duration-500" style={{ width: `${concentracao.top50_pct ?? 0}%` }}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Top 20 Compositores por Receita */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100 lg:col-span-2">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                <i className="fas fa-trophy text-amber-500"></i>
                                Top Compositores (Mais Rentáveis)
                            </h3>
                            <p className="text-xs font-semibold text-slate-400">Ranking dos criadores com maior volume de licenciamento gerado</p>
                        </div>
                    </div>

                    {topCompositores.length > 0 && topCompositores.some(c => c.receita_gerada > 0) ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                                        <th className="pb-3">Rank</th>
                                        <th className="pb-3">Compositor</th>
                                        <th className="pb-3">Licenciamentos</th>
                                        <th className="pb-3 text-right">Receita Gerada</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs">
                                    {topCompositores.map((c) => (
                                        <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="py-3">
                                                <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-[11px] ${
                                                    c.rank === 1 ? 'bg-amber-100 text-amber-800' : (c.rank === 2 ? 'bg-slate-200 text-slate-700' : (c.rank === 3 ? 'bg-amber-50 text-amber-700' : 'text-slate-400'))
                                                }`}>
                                                    {c.rank}
                                                </span>
                                            </td>
                                            <td className="py-3 font-bold text-slate-800">
                                                {c.name}
                                                <span className="block text-[10px] text-slate-400 font-normal">{c.email}</span>
                                            </td>
                                            <td className="py-3 font-semibold text-slate-600">
                                                {c.licenciamentos_count} obras
                                            </td>
                                            <td className="py-3 text-right font-black text-slate-900">
                                                {formatCurrency(c.receita_gerada)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            <i className="fas fa-trophy text-slate-300 text-2xl mb-2 block"></i>
                            <p className="text-xs font-bold text-slate-400">Nenhum compositor com licenciamentos faturados no período.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
