import React from 'react';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';

export default function IndicadorISP({ metrics }) {
    if (!metrics) return null;

    const components = metrics.isp_components || [
        { name: 'Liquidez', weight: 25, score: 90, color: 'bg-blue-500', icon: 'fas fa-tint', formula: 'Disponibilidade ÷ Despesas Mensais' },
        { name: 'Rentabilidade', weight: 20, score: 85, color: 'bg-emerald-500', icon: 'fas fa-chart-line', formula: 'Lucro Líquido ÷ Receita da Plataforma' },
        { name: 'Crescimento', weight: 20, score: 95, color: 'bg-indigo-500', icon: 'fas fa-rocket', formula: 'GMV Atual ÷ GMV Período Anterior' },
        { name: 'Reservas', weight: 15, score: 80, color: 'bg-purple-500', icon: 'fas fa-piggy-bank', formula: 'Reserva Atual ÷ Reserva Ideal (6m)' },
        { name: 'Chargebacks', weight: 10, score: 88, color: 'bg-amber-500', icon: 'fas fa-shield-alt', formula: 'Volume Contestação ÷ GMV Total' },
        { name: 'Sustentabilidade', weight: 10, score: 85, color: 'bg-rose-500', icon: 'fas fa-leaf', formula: 'Média Ponderada dos Pilares Estruturais' },
    ];

    const ispScore = metrics.isp_score || 0;
    const ispStatus = metrics.isp_status || {
        label: ispScore >= 90 ? 'Excelente' : (ispScore >= 70 ? 'Saudável' : (ispScore >= 40 ? 'Atenção' : 'Crítica')),
        color: ispScore >= 90 ? 'text-indigo-400' : (ispScore >= 70 ? 'text-emerald-400' : (ispScore >= 40 ? 'text-amber-400' : 'text-rose-400')),
        icon: ispScore >= 90 ? '🏆' : (ispScore >= 70 ? '🟢' : (ispScore >= 40 ? '🟡' : '🔴'))
    };

    return (
        <div className="space-y-6">
            {/* Header Executivo do ISP */}
            <div className="bg-slate-900 rounded-[30px] p-8 shadow-xl relative overflow-hidden group">
                <IndicatorHelp 
                    title="ISP 2.0 (Índice de Saúde da Plataforma)" 
                    description="Score corporativo unificado de 0 a 100 que afere a maturidade e solvência do ecossistema a partir de 6 pilares ponderados com dados reais do Ledger." 
                    formula="Σ (Peso_i × Nota_i) onde i varia entre os 6 pilares"
                />
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500 rounded-full mix-blend-screen filter blur-3xl opacity-20"></div>
                
                <div className="flex flex-col md:flex-row items-center gap-12 relative z-10">
                    <div className="text-center md:text-left flex-shrink-0">
                        <span className="text-indigo-400 font-black uppercase tracking-widest text-xs mb-1 block">Metodologia Ponderada</span>
                        <h3 className="text-2xl font-black text-white mb-2">ISP Corporativo</h3>
                        <p className="text-indigo-200 font-medium text-xs mb-6 max-w-xs leading-relaxed">
                            Índice de Saúde da Plataforma calculado dinamicamente com base em liquidez, rentabilidade, crescimento e risco.
                        </p>
                        
                        <div className="inline-flex items-end gap-2 bg-white/10 px-7 py-4 rounded-3xl backdrop-blur-md border border-white/10 shadow-lg">
                            <span className="text-6xl font-black text-white">{ispScore}</span>
                            <span className="text-xl font-bold text-indigo-300 pb-2">/100</span>
                        </div>
                        
                        <div className="mt-4 flex items-center justify-center md:justify-start gap-2">
                            <span className="text-2xl">{ispStatus.icon}</span>
                            <span className={`text-xl font-black uppercase tracking-widest ${ispStatus.color}`}>
                                {ispStatus.label}
                            </span>
                        </div>
                    </div>

                    {/* Barras dos 6 Pilares */}
                    <div className="flex-1 w-full space-y-3">
                        {components.map((comp, idx) => (
                            <div key={idx} className="bg-white/5 rounded-2xl p-4 border border-white/5 backdrop-blur-sm hover:bg-white/10 transition-colors">
                                <div className="flex justify-between items-center mb-1.5">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-7 h-7 rounded-lg ${comp.color} flex items-center justify-center text-white text-xs shadow-sm`}>
                                            <i className={comp.icon}></i>
                                        </div>
                                        <div>
                                            <span className="text-white font-bold text-sm">{comp.name}</span>
                                            <span className="text-slate-400 text-[10px] ml-2 font-semibold">Peso {comp.weight}%</span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-white font-black text-sm">{comp.score}/100</span>
                                        <span className="text-slate-400 text-[10px] block font-medium">{comp.formula}</span>
                                    </div>
                                </div>
                                <div className="w-full bg-slate-800 rounded-full h-2 mt-2">
                                    <div 
                                        className={`${comp.color} h-2 rounded-full transition-all duration-500`} 
                                        style={{ width: `${Math.min(100, comp.score)}%` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            
            {/* Faixas de Classificação do ISP */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                    <span className="text-2xl mb-1 block">🏆</span>
                    <h4 className="font-black text-slate-800 text-lg">90 – 100</h4>
                    <p className="text-[10px] text-indigo-600 font-black uppercase tracking-widest mt-0.5">Excelente</p>
                    <p className="text-xs text-slate-400 font-medium mt-1">Sustentabilidade e caixa plenos</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                    <span className="text-2xl mb-1 block">🟢</span>
                    <h4 className="font-black text-slate-800 text-lg">70 – 89</h4>
                    <p className="text-[10px] text-emerald-600 font-black uppercase tracking-widest mt-0.5">Saudável</p>
                    <p className="text-xs text-slate-400 font-medium mt-1">Margens e liquidez equilibradas</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                    <span className="text-2xl mb-1 block">🟡</span>
                    <h4 className="font-black text-slate-800 text-lg">40 – 69</h4>
                    <p className="text-[10px] text-amber-600 font-black uppercase tracking-widest mt-0.5">Atenção</p>
                    <p className="text-xs text-slate-400 font-medium mt-1">Ponto de atenção em reservas</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                    <span className="text-2xl mb-1 block">🔴</span>
                    <h4 className="font-black text-slate-800 text-lg">0 – 39</h4>
                    <p className="text-[10px] text-rose-600 font-black uppercase tracking-widest mt-0.5">Crítica</p>
                    <p className="text-xs text-slate-400 font-medium mt-1">Risco imediato de insolvência</p>
                </div>
            </div>
        </div>
    );
}
