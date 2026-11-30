import React from 'react';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';

export default function LiquidezReservas({ metrics }) {
    if (!metrics) return null;

    const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const totalAtivosLiquidos = (metrics.caixa_disponivel || 0) + (metrics.total_reservas || 0);

    const pieData = [
        { 
            name: 'Disponibilidade Financeira', 
            natureza: 'Caixa Livre',
            value: metrics.caixa_disponivel || 0, 
            color: '#4F46E5',
            pct: totalAtivosLiquidos > 0 ? ((metrics.caixa_disponivel / totalAtivosLiquidos) * 100).toFixed(1) : '0.0'
        },
        { 
            name: 'Reserva Chargeback', 
            natureza: 'Segregação de Risco',
            value: metrics.reserva_chargeback || 0, 
            color: '#F59E0B',
            pct: totalAtivosLiquidos > 0 ? ((metrics.reserva_chargeback / totalAtivosLiquidos) * 100).toFixed(1) : '0.0'
        },
        { 
            name: 'Reserva Operacional', 
            natureza: 'Reserva de Continuidade',
            value: metrics.reserva_operacional || 0, 
            color: '#10B981',
            pct: totalAtivosLiquidos > 0 ? ((metrics.reserva_operacional / totalAtivosLiquidos) * 100).toFixed(1) : '0.0'
        },
        { 
            name: 'Fundos ESG / Social', 
            natureza: 'Fundo Social',
            value: metrics.fundos_esg || 0, 
            color: '#8B5CF6',
            pct: totalAtivosLiquidos > 0 ? ((metrics.fundos_esg / totalAtivosLiquidos) * 100).toFixed(1) : '0.0'
        },
    ];

    // Status do Índice de Cobertura de Liquidez
    const getStatusCobertura = (cobertura) => {
        if (cobertura >= 1.50) return { label: 'Confortável', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
        if (cobertura >= 1.20) return { label: 'Adequada', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
        if (cobertura >= 1.00) return { label: 'Atenção', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
        return { label: 'Insuficiente', bg: 'bg-rose-50 text-rose-700 border-rose-200' };
    };

    const statusCobertura = getStatusCobertura(metrics.liquidez_corrente || 1.21);

    return (
        <div className="space-y-6">
            
            {/* Top Cards de Liquidez (Linha 1) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                
                {/* 1. Posição Líquida de Liquidez */}
                <div className="bg-slate-900 rounded-[28px] p-6 shadow-xl shadow-slate-200 relative overflow-hidden flex flex-col justify-between group">
                    <IndicatorHelp 
                        title="Posição Líquida de Liquidez" 
                        description="Diferença entre todos os ativos de liquidez (caixa e reservas) e os passivos provisionados. Diferente da Liquidez Disponível, inclui as reservas segregadas." 
                        formula="Ativos Líquidos Totais (R$ 976,98) − Passivos Provisionados (R$ 804,23)"
                    />
                    <div className="absolute -top-10 -right-10 w-36 h-36 bg-indigo-500 rounded-full mix-blend-screen filter blur-2xl opacity-20"></div>
                    <div>
                        <div className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center text-indigo-300 mb-4">
                            <i className="fas fa-university text-lg"></i>
                        </div>
                        <p className="text-indigo-200 font-bold uppercase tracking-widest text-xs mb-1">Posição Líquida de Liquidez</p>
                        <h2 className="text-3xl font-black text-white">{formatCurrency(metrics.saldo_consolidado)}</h2>
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium mt-3">Ativos líquidos menos passivos provisionados</p>
                </div>

                {/* 2. Índice de Cobertura de Liquidez */}
                <div className="bg-white rounded-[28px] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group relative">
                    <IndicatorHelp 
                        title="Índice de Cobertura de Liquidez" 
                        description="Mede quantas vezes os ativos líquidos totais conseguem cobrir os passivos exigíveis." 
                        formula="Ativos Líquidos Totais ÷ Passivos Exigíveis"
                    />
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center text-lg">
                            <i className="fas fa-balance-scale"></i>
                        </div>
                        <span className={`text-xs font-black px-2.5 py-1 rounded-full border ${statusCobertura.bg}`}>
                            {statusCobertura.label}
                        </span>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Cobertura de Liquidez</p>
                        <h3 className="text-3xl font-black text-slate-800">
                            {metrics.liquidez_corrente}x
                            <span className="text-xs font-bold text-slate-400 ml-2 font-mono">({metrics.indice_cobertura_pct || '121.5'}%)</span>
                        </h3>
                        <p className="text-[11px] text-slate-400 font-semibold mt-1">Relação entre ativos e passivos</p>
                    </div>
                </div>

                {/* 3. Liquidez Disponível (Caixa Livre após Passivos) */}
                <div className="bg-white rounded-[28px] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group relative">
                    <IndicatorHelp 
                        title="Liquidez Disponível (Caixa Livre)" 
                        description="Representa o dinheiro livre após considerar os passivos provisionados. Reservas segregadas não são tratadas como caixa livre." 
                        formula="Disponibilidade Financeira (R$ 959,70) − Passivos Exigíveis (R$ 804,23)"
                    />
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center text-lg">
                            <i className="fas fa-wallet"></i>
                        </div>
                        <span className="text-xs font-black px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                            Caixa Livre
                        </span>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Liquidez Disponível</p>
                        <h3 className="text-3xl font-black text-emerald-900">{formatCurrency(metrics.liquidez_disponivel)}</h3>
                        <p className="text-[11px] text-slate-400 font-semibold mt-1">Livre após cobrir obrigações</p>
                    </div>
                </div>

                {/* 3b. Burn Rate Mensal */}
                <div className="bg-white rounded-[28px] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group relative">
                    <IndicatorHelp 
                        title="Burn Rate Mensal" 
                        description="Média mensal das despesas operacionais recorrentes registradas. Calculado somente quando houver histórico de despesas operacionais na base." 
                        formula="Despesas Operacionais Registradas ÷ Período"
                    />
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center text-lg">
                            <i className="fas fa-fire"></i>
                        </div>
                        {metrics.burn_rate_calculavel && (
                            <span className="text-xs font-black px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                                Mensal
                            </span>
                        )}
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Burn Rate</p>
                        <h3 className="text-2xl font-black text-slate-800">
                            {metrics.burn_rate_calculavel ? formatCurrency(metrics.burn_rate_mensal) : 'Não calculável'}
                        </h3>
                        <p className="text-[11px] text-slate-400 font-semibold mt-1">
                            {metrics.burn_rate_calculavel ? 'Consumo mensal projetado' : 'Sem despesas operacionais registradas'}
                        </p>
                    </div>
                </div>

                {/* 4. Runway Operacional */}
                <div className="bg-white rounded-[28px] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group relative">
                    <IndicatorHelp 
                        title="Runway Operacional" 
                        description="Estimativa de quantos meses a operação poderia sustentar seu consumo operacional atual utilizando recursos disponíveis. Calculado somente quando houver histórico de despesas operacionais." 
                        formula="Se Burn Rate > 0: Liquidez Disponível ÷ Burn Rate Médio Mensal | Sem dados: Não calculável"
                    />
                    <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center text-lg">
                            <i className="fas fa-road"></i>
                        </div>
                        <span className="text-xs font-black px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                            {metrics.burn_rate_calculavel ? 'Autonomia' : 'Informativo'}
                        </span>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Runway</p>
                        <h3 className="text-2xl font-black text-slate-800">
                            {metrics.burn_rate_calculavel && metrics.runway_meses 
                                ? `${metrics.runway_meses} meses` 
                                : 'Não calculável'}
                        </h3>
                        <p className="text-[11px] text-slate-400 font-semibold mt-1">
                            {metrics.burn_rate_calculavel 
                                ? 'Com base no burn rate registrado' 
                                : 'Sem despesas operacionais registradas'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Composição de Liquidez & Passivos (Linha 2) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Gráfico de Pizza de Composição dos Ativos */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100 lg:col-span-2">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                <i className="fas fa-chart-pie text-indigo-600"></i>
                                Composição dos Ativos de Liquidez
                            </h3>
                            <p className="text-xs font-semibold text-slate-400">Segregação entre disponibilidade de caixa livre e reservas técnicas</p>
                        </div>
                        <span className="text-xs font-black uppercase px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                            Ativos Totais: {formatCurrency(totalAtivosLiquidos)}
                        </span>
                    </div>
                    
                    <div className="flex flex-col md:flex-row items-center gap-8">
                        <div className="h-64 w-full md:w-1/2">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip 
                                        formatter={(value) => formatCurrency(value)}
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                                    />
                                    <Legend iconType="circle" layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '11px', fontWeight: 700 }}/>
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        
                        <div className="w-full md:w-1/2 space-y-3">
                            {pieData.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center p-3 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }}></div>
                                        <div>
                                            <span className="font-bold text-slate-800 text-xs block">{item.name}</span>
                                            <span className="text-[10px] text-slate-400 font-semibold">{item.natureza}</span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="font-black text-slate-900 text-sm block">{formatCurrency(item.value)}</span>
                                        <span className="text-[10px] text-indigo-600 font-bold">{item.pct}% dos ativos</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Passivos Provisionados */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
                    <div>
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-lg font-black text-slate-800">Passivos Provisionados</h3>
                                <p className="text-xs font-semibold text-slate-400">Obrigações devidas a terceiros</p>
                            </div>
                            <span className="text-xs font-black uppercase px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-100 whitespace-nowrap shrink-0">
                                Curto Prazo
                            </span>
                        </div>

                        <div className="space-y-3">
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Total Exigível</span>
                                <h4 className="text-2xl font-black text-rose-700">{formatCurrency(metrics.passivos_provisionados)}</h4>
                                <p className="text-xs text-slate-500 font-medium mt-1">Repasses de autores, promotores e impostos</p>
                            </div>

                            {/* Detalhamento das Obrigações */}
                            <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-2 text-xs">
                                <div className="flex justify-between items-center text-slate-600 font-medium">
                                    <span>• Compositores / Autores:</span>
                                    <strong className="text-slate-800">{formatCurrency(metrics.repasses_autores || 690.98)}</strong>
                                </div>
                                <div className="flex justify-between items-center text-slate-600 font-medium">
                                    <span>• Promotores / Divulgadores:</span>
                                    <strong className="text-slate-800">{formatCurrency(metrics.repasses_promoters || 95.97)}</strong>
                                </div>
                                <div className="flex justify-between items-center text-slate-600 font-medium">
                                    <span>• Impostos Provisionados:</span>
                                    <strong className="text-slate-800">{formatCurrency(metrics.impostos_diretos || 17.28)}</strong>
                                </div>
                            </div>

                            <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-100">
                                <span className="text-xs font-bold text-emerald-800 uppercase tracking-widest block mb-1">Índice de Cobertura</span>
                                <h4 className="text-lg font-black text-emerald-700">
                                    {metrics.passivos_provisionados > 0 
                                        ? `${((totalAtivosLiquidos / metrics.passivos_provisionados) * 100).toFixed(1)}%`
                                        : '100%'}
                                </h4>
                                <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Ativos líquidos suficientes para cobrir as obrigações provisionadas</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Linha 3: Painel de Reservas, Metas & Exposição de Risco */}
            <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                        <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                            <i className="fas fa-shield-alt text-indigo-600"></i>
                            Reservas, Metas & Exposição de Risco
                        </h3>
                        <p className="text-xs font-semibold text-slate-400">Proteção técnica segregada comparada com as respectivas bases de risco</p>
                    </div>
                    <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
                        <span>Reservas e Destinações: <strong className="text-indigo-700">{formatCurrency(metrics.total_reservas)}</strong></span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
                    {/* 1. Reserva de Chargeback */}
                    <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-100 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-xs font-black uppercase text-amber-700 tracking-wider">Reserva Chargeback</span>
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 whitespace-nowrap">
                                    Reserva de Risco
                                </span>
                            </div>
                            <h4 className="text-2xl font-black text-slate-900 mb-1">{formatCurrency(metrics.reserva_chargeback)}</h4>
                            <p className="text-xs text-slate-500 font-medium mb-4">
                                Exposição em risco (180d): <strong>{formatCurrency(metrics.exposicao_chargeback || 1000)}</strong>
                            </p>
                            <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-200/60 pt-3">
                                <div className="flex justify-between">
                                    <span>Meta Alvo (0,5%):</span>
                                    <strong className="text-slate-800">{formatCurrency(metrics.reserva_chargeback_alvo || 5.00)}</strong>
                                </div>
                                <div className="flex justify-between">
                                    <span>Cobertura da Meta:</span>
                                    <strong className="text-emerald-700">{metrics.reserva_chargeback_cobertura_pct || '103.6'}%</strong>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 2. Reserva Operacional */}
                    <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-100 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-xs font-black uppercase text-emerald-700 tracking-wider">Reserva Operacional</span>
                                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${
                                    metrics.burn_rate_calculavel 
                                        ? 'bg-indigo-100 text-indigo-800' 
                                        : 'bg-slate-200 text-slate-600'
                                }`}>
                                    {metrics.burn_rate_calculavel ? 'Reserva de Continuidade' : 'Dados insuficientes'}
                                </span>
                            </div>
                            <h4 className="text-2xl font-black text-slate-900 mb-1">{formatCurrency(metrics.reserva_operacional)}</h4>
                            <p className="text-xs text-slate-500 font-medium mb-4">
                                Meta: <strong>{metrics.burn_rate_calculavel ? `${metrics.reserva_operacional_meses_meta || 3} meses de Burn Rate` : 'Não calculável'}</strong>
                            </p>
                            <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-200/60 pt-3">
                                <div className="flex justify-between">
                                    <span>Burn Rate Médio:</span>
                                    <strong className="text-slate-800">
                                        {metrics.burn_rate_calculavel ? formatCurrency(metrics.burn_rate_mensal) : 'Não calculável'}
                                    </strong>
                                </div>
                                <div className="flex justify-between">
                                    <span>Status da Meta:</span>
                                    <span className={`font-semibold ${
                                        metrics.burn_rate_calculavel ? 'text-emerald-600' : 'text-slate-400'
                                    }`}>
                                        {metrics.burn_rate_calculavel ? `${metrics.reserva_operacional_cobertura_pct || 0}% da meta` : 'Dados insuficientes'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 3. Fundo ESG / Social */}
                    <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-100 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-xs font-black uppercase text-purple-700 tracking-wider">Fundo ESG / Social</span>
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 whitespace-nowrap">
                                    Destinação Restrita
                                </span>
                            </div>
                            <h4 className="text-2xl font-black text-slate-900 mb-1">{formatCurrency(metrics.fundos_esg)}</h4>
                            <p className="text-xs text-slate-500 font-medium mb-4">
                                Destinação: <strong>1% da margem líquida</strong>
                            </p>
                            <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-200/60 pt-3">
                                <div className="flex justify-between">
                                    <span>Finalidade:</span>
                                    <span className="text-slate-700 font-medium">Sustentabilidade Artística</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Segregação:</span>
                                    <strong className="text-purple-700">100% Provisionado</strong>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Nota de Alerta e Governança Financeira */}
                <div className="mt-6 p-4 bg-indigo-50/60 border border-indigo-100 rounded-2xl flex items-center gap-3 text-xs text-indigo-900 font-medium">
                    <i className="fas fa-info-circle text-indigo-600 text-base shrink-0"></i>
                    <span>
                        <strong>Diretriz de Liquidez:</strong> A cobertura de liquidez atual é de <strong>{metrics.liquidez_corrente}x ({metrics.status_cobertura_liquidez || 'Adequada'})</strong>, com <strong>{formatCurrency(metrics.liquidez_disponivel)}</strong> de liquidez disponível após a cobertura das obrigações provisionadas. O Runway será calculado automaticamente após o registro de histórico suficiente de despesas operacionais recorrentes.
                    </span>
                </div>
            </div>

        </div>
    );
}
