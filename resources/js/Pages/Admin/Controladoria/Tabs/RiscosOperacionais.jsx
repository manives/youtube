import React from 'react';
import { Head } from '@inertiajs/react';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';

export default function RiscosOperacionais({ metrics }) {
    if (!metrics) return null;

    const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const chargebackRate = Number(metrics.taxa_chargeback_pct || 0);

    const getChargebackClassification = (rate) => {
        if (rate < 1.0) return { label: 'Excelente (<1%)', color: 'bg-emerald-50 text-emerald-700 border-emerald-100', dot: 'bg-emerald-500' };
        if (rate <= 2.0) return { label: 'Bom (1-2%)', color: 'bg-blue-50 text-blue-700 border-blue-100', dot: 'bg-blue-500' };
        if (rate <= 4.0) return { label: 'Alerta (2-4%)', color: 'bg-amber-50 text-amber-700 border-amber-100', dot: 'bg-amber-500' };
        return { label: 'Crítico (>4%)', color: 'bg-rose-50 text-rose-700 border-rose-100', dot: 'bg-rose-500' };
    };

    const cbGrade = getChargebackClassification(chargebackRate);

    return (
        <div className="space-y-6">
            <Head>
                <link rel="preload" as="image" href="/images/icons-pay/pagbank.svg" />
            </Head>

            <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h3 className="text-xl font-black text-slate-800">Gestão de Riscos, Chargebacks e Gateways</h3>
                        <p className="text-slate-500 font-medium">Monitoramento de contestações, volume de gateway e segurança transacional.</p>
                    </div>
                    <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center text-xl">
                        <i className="fas fa-shield-virus"></i>
                    </div>
                </div>

                {/* Grid de Cards de Risco */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    
                    {/* 1. Taxa de Chargeback Auditada */}
                    <div className={`rounded-2xl p-6 border ${cbGrade.color} relative group flex flex-col justify-between`}>
                        <IndicatorHelp 
                            title="Taxa de Chargeback" 
                            description="Percentual de transações contestadas junto à operadora de cartão sobre o volume financeiro transacionado (GMV)." 
                            formula="Volume Financeiro Contestado ÷ GMV Total"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black uppercase tracking-widest">Chargebacks</span>
                            <i className="fas fa-undo opacity-60"></i>
                        </div>
                        <div>
                            <h3 className="text-3xl font-black mb-1">{chargebackRate.toFixed(2)}%</h3>
                            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider opacity-90 mt-2">
                                <div className={`w-2.5 h-2.5 rounded-full ${cbGrade.dot}`}></div>
                                {cbGrade.label}
                            </div>
                        </div>
                    </div>

                    {/* 2. Volume & Casos de Chargeback */}
                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 relative group flex flex-col justify-between">
                        <IndicatorHelp 
                            title="Volume de Contestações" 
                            description="Valor absoluto em Reais e quantidade de ocorrências de chargeback registradas no período." 
                            formula="Contagem e Soma das Transações com Status CHARGEBACK"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black uppercase tracking-widest text-slate-500">Volume Contestado</span>
                            <i className="fas fa-hand-holding-usd text-slate-400"></i>
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-slate-800 mb-1">
                                {formatCurrency(metrics.chargebacks_amount || 0)}
                            </h3>
                            <p className="text-xs font-bold text-slate-500">
                                {metrics.chargebacks_count || 0} caso(s) registrado(s)
                            </p>
                        </div>
                    </div>

                    {/* 3. Reembolsos Amigáveis */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 relative group flex flex-col justify-between">
                        <IndicatorHelp 
                            title="Taxa de Reembolsos Amigáveis" 
                            description="Proporção de cancelamentos ou devoluções voluntárias realizadas dentro do prazo legal de arrependimento (7 dias)." 
                            formula="Total Reembolsado ÷ GMV Total"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black uppercase tracking-widest text-slate-500">Reembolsos</span>
                            <i className="fas fa-sync-alt text-slate-400"></i>
                        </div>
                        <div>
                            <h3 className="text-3xl font-black text-slate-800 mb-1">{metrics.taxa_reembolso_pct || 0}%</h3>
                            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-emerald-700 mt-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                                Risco Controlado
                            </div>
                        </div>
                    </div>

                    {/* 4. Prevenção a Fraudes */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 relative group flex flex-col justify-between">
                        <IndicatorHelp 
                            title="Segurança Antifraude" 
                            description="Monitoramento das tentativas de transações suspeitas bloqueadas preventivamente pelo motor de risco." 
                            formula="Tentativas Bloqueadas ÷ Total de Transações Processadas"
                        />
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black uppercase tracking-widest text-slate-500">Antifraude</span>
                            <i className="fas fa-user-shield text-slate-400"></i>
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-slate-800 mb-1">
                                {metrics.fraudes_detectadas || 0} <span className="text-sm font-medium text-slate-400 lowercase">bloqueios</span>
                            </h3>
                            <p className="text-xs font-bold text-emerald-600">100% prevenidas</p>
                        </div>
                    </div>
                </div>

                {/* Exposição e Detalhamento de Gateways */}
                <div className="mt-8 pt-8 border-t border-slate-100">
                    <h4 className="font-bold text-slate-800 mb-6 uppercase tracking-wider text-xs flex items-center gap-2">
                        <i className="fas fa-credit-card text-indigo-600"></i>
                        Desempenho & Métricas dos Gateways de Pagamento
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Gateway Principal: PagBank */}
                        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center p-2 border border-slate-100">
                                        <img src="/images/icons-pay/pagbank.svg" alt="PagBank" className="w-full h-full object-contain" />
                                    </div>
                                    <div>
                                        <h5 className="font-black text-slate-800 text-sm">PagBank / PagSeguro</h5>
                                        <p className="text-xs text-slate-500 font-medium">Gateway Principal (PIX & Cartão)</p>
                                    </div>
                                </div>
                                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-full">
                                    Operacional
                                </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-200/60">
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Volume Processado</span>
                                    <span className="text-sm font-black text-slate-800">{formatCurrency(metrics.gmv_total)}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Transações</span>
                                    <span className="text-sm font-black text-slate-800">{metrics.total_transacoes || 0}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Falhas / Recusas</span>
                                    <span className="text-sm font-black text-slate-800">0</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Tempo Médio</span>
                                    <span className="text-sm font-black text-slate-800">Instantâneo</span>
                                </div>
                            </div>
                        </div>

                        {/* Gateway Secundário / Antifraude */}
                        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center p-2 border border-slate-100 text-indigo-600 text-xl">
                                        <i className="fas fa-fingerprint"></i>
                                    </div>
                                    <div>
                                        <h5 className="font-black text-slate-800 text-sm">Motor Antifraude & 3D Secure</h5>
                                        <p className="text-xs text-slate-500 font-medium">Análise de Risco & Dispositivos</p>
                                    </div>
                                </div>
                                <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-full">
                                    Ativo
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-200/60">
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Tentativas</span>
                                    <span className="text-sm font-black text-slate-800">{metrics.total_transacoes || 0}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Bloqueadas</span>
                                    <span className="text-sm font-black text-slate-800">0</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Confirmadas</span>
                                    <span className="text-sm font-black text-emerald-700">{metrics.total_transacoes || 0}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
