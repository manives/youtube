import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';

export default function PlanejamentoFinanceiro({ metrics }) {
    if (!metrics) return null;

    const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const initialExpenses = metrics.financial_params?.expenses || {
        folha: 0,
        infra: 0,
        marketing: 0,
        compliance: 0,
        juridico: 0,
        ferramentas: 0,
        outros: 0
    };

    const [params, setParams] = useState(initialExpenses);
    const [loading, setLoading] = useState(false);

    const totalCustos = Object.values(params).reduce((a, b) => a + Number(b), 0);
    const margemContribuicao = metrics.margem_bruta_pct > 0 ? (metrics.margem_bruta_pct / 100) : 0.144;
    const breakEvenCalculado = margemContribuicao > 0 ? totalCustos / margemContribuicao : 0;
    const receitaAtual = metrics.receita_plataforma || 0;
    const atingido = receitaAtual >= breakEvenCalculado && breakEvenCalculado > 0;
    const progressoPct = breakEvenCalculado > 0 ? Math.min(100, (receitaAtual / breakEvenCalculado) * 100) : 100;

    const handleParamChange = (key, value) => {
        setParams(prev => ({ ...prev, [key]: Number(value) }));
    };

    const handleSave = () => {
        setLoading(true);
        router.post(route('admin.controladoria.params.update'), {
            expenses: params
        }, {
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: 'Parâmetros Salvos',
                    text: 'O Planejamento Financeiro e o Ponto de Equilíbrio foram atualizados com sucesso.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            },
            onError: () => {
                Swal.fire('Erro', 'Ocorreu um erro ao salvar os parâmetros. Tente novamente.', 'error');
            },
            onFinish: () => setLoading(false)
        });
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h3 className="text-xl font-black text-slate-800">Planejamento Orçamentário & Break-even</h3>
                        <p className="text-slate-500 font-medium">Dimensionamento de custos fixos, reserva de segurança e ponto de equilíbrio.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* Parâmetros Configuráveis */}
                    <div>
                        <h4 className="font-bold text-slate-800 mb-6 uppercase tracking-wider text-sm flex items-center gap-2">
                            <i className="fas fa-sliders-h text-indigo-600"></i>
                            Estrutura de Despesas Fixas Mensais
                        </h4>
                        
                        <div className="space-y-3">
                            {Object.entries(params).map(([key, val]) => (
                                <div key={key} className="flex items-center gap-4">
                                    <label className="w-1/3 text-xs font-bold text-slate-600 uppercase tracking-wider">
                                        {key}
                                    </label>
                                    <div className="w-2/3 relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <span className="text-slate-400 font-bold text-xs">R$</span>
                                        </div>
                                        <input
                                            type="number"
                                            value={val}
                                            onChange={(e) => handleParamChange(key, e.target.value)}
                                            className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-9 text-sm border-slate-200 rounded-xl bg-slate-50 text-slate-800 font-bold"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                        
                        <div className="mt-8 pt-6 border-t border-slate-100 space-y-4">
                            <div className="flex justify-between items-center bg-indigo-50 p-4 rounded-xl">
                                <span className="font-bold text-indigo-900 uppercase tracking-widest text-xs">Total Despesas Fixas</span>
                                <span className="text-xl font-black text-indigo-600">{formatCurrency(totalCustos)}</span>
                            </div>
                            
                            <button 
                                onClick={handleSave}
                                disabled={loading}
                                className="w-full flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-6 rounded-xl transition-colors uppercase text-xs tracking-wider shadow-sm"
                            >
                                {loading ? (
                                    <><i className="fas fa-spinner fa-spin"></i> Salvando...</>
                                ) : (
                                    <><i className="fas fa-save"></i> Salvar Parâmetros Orçamentários</>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Resultados Break-even e Indicadores Automatizados */}
                    <div>
                        <h4 className="font-bold text-slate-800 mb-6 uppercase tracking-wider text-sm flex items-center gap-2">
                            <i className="fas fa-bullseye text-emerald-600"></i>
                            Ponto de Equilíbrio & Reservas
                        </h4>
                        
                        <div className="space-y-6">
                            {/* Card Break-even */}
                            <div className="bg-slate-900 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
                                <IndicatorHelp 
                                    title="Break-even Financeiro (Receita Necessária)" 
                                    description="Faturamento mínimo que a plataforma precisa atingir para cobrir exatamente todas as suas despesas fixas operacionais com sua margem de contribuição atual." 
                                    formula="Despesas Fixas Mensais ÷ Margem de Contribuição (%)"
                                />
                                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500 rounded-full mix-blend-screen filter blur-3xl opacity-20"></div>
                                <div className="relative z-10">
                                    <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-2 block">
                                        Break-even Financeiro (Receita Necessária)
                                    </span>
                                    <h2 className="text-3xl font-black text-white mb-2">{formatCurrency(breakEvenCalculado)}</h2>
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                            atingido ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-300'
                                        }`}>
                                            <i className={`fas mr-1 ${atingido ? 'fa-check-circle' : 'fa-clock'}`}></i> 
                                            {atingido ? 'Ponto de Equilíbrio Atingido' : 'Em Busca do Equilíbrio'}
                                        </span>
                                        {metrics.dias_ate_breakeven !== null && !atingido && (
                                            <span className="text-xs text-slate-300 font-medium">
                                                ~{metrics.dias_ate_breakeven} dias no ritmo atual
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Card Reserva Ideal (6 Meses) */}
                            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm relative group">
                                <IndicatorHelp 
                                    title="Reserva Ideal de Segurança (6 Meses)" 
                                    description="Colchão de liquidez recomendado pelas melhores práticas de controladoria financeira corporativa para suportar 6 meses de operação sem novas entradas." 
                                    formula="Despesas Fixas Mensais × 6 Meses"
                                />
                                <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-1 block">
                                    Reserva Ideal de Segurança (6 Meses)
                                </span>
                                <h2 className="text-2xl font-black text-slate-800">{formatCurrency(totalCustos * 6)}</h2>
                                <p className="text-xs text-slate-400 font-semibold mt-1">Colchão de proteção patrimonial</p>
                            </div>

                            {/* Barra de Progresso vs Break-even */}
                            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">
                                        Progresso Atual vs Break-even
                                    </span>
                                    <span className="text-xs font-black text-indigo-600">{progressoPct.toFixed(1)}%</span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-3">
                                    <div 
                                        className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-3 rounded-full transition-all duration-500" 
                                        style={{ width: `${progressoPct}%` }}
                                    ></div>
                                </div>
                                <div className="flex justify-between items-center text-[11px] text-slate-400 font-bold mt-2">
                                    <span>Atual: {formatCurrency(receitaAtual)}</span>
                                    <span>Meta: {formatCurrency(breakEvenCalculado)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
