import React from 'react';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';

export default function SaudeFinanceira({ metrics }) {
    if (!metrics) return null;

    const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const getStatusColor = (value, thresholds) => {
        if (value >= thresholds.excellent) return 'bg-emerald-50 text-emerald-700 border-emerald-100';
        if (value >= thresholds.warning) return 'bg-amber-50 text-amber-700 border-amber-100';
        return 'bg-rose-50 text-rose-700 border-rose-100';
    };

    const getStatusIcon = (value, thresholds) => {
        if (value >= thresholds.excellent) return '🟢 Saudável / Excelente';
        if (value >= thresholds.warning) return '🟡 Moderado / Atenção';
        return '🔴 Baixo / Requer Ajuste';
    };

    return (
        <div className="space-y-8">
            <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h3 className="text-xl font-black text-slate-800">Saúde Financeira e Margens</h3>
                        <p className="text-slate-500 font-medium">Modelagem contábil de eficiência operacional, margens e lucratividade.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    
                    {/* 1. Margem Bruta (Take Rate / GMV) */}
                    <div className={`rounded-2xl p-6 border ${getStatusColor(metrics.margem_bruta_pct, { excellent: 12, warning: 8 })} flex flex-col justify-between relative group`}>
                        <IndicatorHelp 
                            title="Margem Bruta (Take Rate)" 
                            description="Percentual de captura retido pela plataforma sobre o total de volume financeiro transacionado (GMV)." 
                            formula="Receita da Plataforma ÷ GMV Total"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black uppercase tracking-widest">Margem Bruta</span>
                            <i className="fas fa-percentage opacity-60"></i>
                        </div>
                        <div>
                            <h3 className="text-3xl font-black mb-2">{Number(metrics.margem_bruta_pct).toFixed(2)}%</h3>
                            <span className="text-[11px] font-black uppercase tracking-wider opacity-90">
                                {getStatusIcon(metrics.margem_bruta_pct, { excellent: 12, warning: 8 })}
                            </span>
                        </div>
                    </div>

                    {/* 2. Margem Líquida */}
                    <div className={`rounded-2xl p-6 border ${getStatusColor(metrics.margem_liquida_pct, { excellent: 20, warning: 10 })} flex flex-col justify-between relative group`}>
                        <IndicatorHelp 
                            title="Margem Líquida" 
                            description="Percentual da receita da plataforma que é efetivamente convertido em Lucro Líquido final após todos os custos." 
                            formula="Lucro Líquido ÷ Receita da Plataforma"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black uppercase tracking-widest">Margem Líquida</span>
                            <i className="fas fa-filter opacity-60"></i>
                        </div>
                        <div>
                            <h3 className="text-3xl font-black mb-2">{Number(metrics.margem_liquida_pct).toFixed(2)}%</h3>
                            <span className="text-[11px] font-black uppercase tracking-wider opacity-90">
                                {getStatusIcon(metrics.margem_liquida_pct, { excellent: 20, warning: 10 })}
                            </span>
                        </div>
                    </div>

                    {/* 3. EBITDA */}
                    <div className={`rounded-2xl p-6 border ${getStatusColor(metrics.ebitda_pct, { excellent: 25, warning: 12 })} flex flex-col justify-between relative group`}>
                        <IndicatorHelp 
                            title="EBITDA" 
                            description="Earnings Before Interest, Taxes, Depreciation, and Amortization. Avalia o potencial de geração de caixa das operações contínuas." 
                            formula="Lucro Operacional + Depreciação + Amortização"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black uppercase tracking-widest">EBITDA</span>
                            <i className="fas fa-chart-bar opacity-60"></i>
                        </div>
                        <div>
                            <h3 className="text-2xl font-black mb-1">{formatCurrency(metrics.ebitda)}</h3>
                            <p className="text-xs font-bold opacity-80">{Number(metrics.ebitda_pct).toFixed(2)}% da Receita</p>
                        </div>
                    </div>

                    {/* 4. Lucro Operacional */}
                    <div className={`rounded-2xl p-6 border ${getStatusColor(metrics.margem_operacional_pct, { excellent: 15, warning: 5 })} flex flex-col justify-between relative group`}>
                        <IndicatorHelp 
                            title="Lucro Operacional" 
                            description="Resultado obtido unicamente pelas operações contínuas da plataforma após deduzir custos fixos e despesas gerais." 
                            formula="Receita Líquida - Despesas Operacionais Fixas"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black uppercase tracking-widest">Lucro Operacional</span>
                            <i className="fas fa-bullseye opacity-60"></i>
                        </div>
                        <div>
                            <h3 className="text-2xl font-black mb-1">{formatCurrency(metrics.lucro_operacional)}</h3>
                            <p className="text-xs font-bold opacity-80">Margem: {Number(metrics.margem_operacional_pct).toFixed(2)}%</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Indicadores de Ticket Médio, Receita por Autor e Retenção */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-[24px] p-6 shadow-sm border border-slate-100 flex items-center gap-5 hover:shadow-lg transition-shadow relative group">
                    <IndicatorHelp 
                        title="Ticket Médio" 
                        description="Faturamento médio por transação concluída na plataforma." 
                        formula="GMV Total ÷ Número de Transações Pagas"
                    />
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0">
                        <i className="fas fa-receipt"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ticket Médio</p>
                        <h4 className="text-2xl font-black text-slate-800">{formatCurrency(metrics.ticket_medio)}</h4>
                        <p className="text-xs text-slate-400 font-semibold mt-0.5">Por compra realizada</p>
                    </div>
                </div>

                <div className="bg-white rounded-[24px] p-6 shadow-sm border border-slate-100 flex items-center gap-5 hover:shadow-lg transition-shadow relative group">
                    <IndicatorHelp 
                        title="Receita Média por Autor Monetizado" 
                        description="Média de faturamento gerado por autor com obras licenciadas e repasses no período (ARPU)." 
                        formula="Receita da Plataforma ÷ Quantidade de Autores com Repasses"
                    />
                    <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl shrink-0">
                        <i className="fas fa-user-tie"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rec. Média por Autor</p>
                        <h4 className="text-2xl font-black text-slate-800">{formatCurrency(metrics.receita_por_autor)}</h4>
                        <p className="text-xs text-slate-400 font-semibold mt-0.5">Autores com Repasse</p>
                    </div>
                </div>

                {/* Retenção: Se não houver histórico suficiente, exibe card informativo ou oculta */}
                <div className="bg-white rounded-[24px] p-6 shadow-sm border border-slate-100 flex items-center gap-5 hover:shadow-lg transition-shadow relative group">
                    <IndicatorHelp 
                        title="Retenção da Rede" 
                        description="Taxa de permanência e engajamento dos membros ativos após 90 dias do ingresso na plataforma." 
                        formula="Autores com Atividade > 90d ÷ Total Cadastrado no Período"
                    />
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl shrink-0">
                        <i className="fas fa-sync-alt"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Retenção da Rede</p>
                        {metrics.retencao_media_pct !== null ? (
                            <>
                                <h4 className="text-2xl font-black text-slate-800">{Number(metrics.retencao_media_pct).toFixed(2)}%</h4>
                                <p className="text-xs text-emerald-600 font-bold mt-0.5">Histórico consolidado</p>
                            </>
                        ) : (
                            <>
                                <h4 className="text-base font-black text-slate-500">Maturando</h4>
                                <p className="text-xs text-slate-400 font-semibold mt-0.5">Requer 90 dias de histórico</p>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
