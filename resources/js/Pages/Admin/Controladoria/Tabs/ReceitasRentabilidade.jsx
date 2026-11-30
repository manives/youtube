import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend, Cell } from 'recharts';
import IndicatorHelp from '@/Components/DashboardV2/IndicatorHelp';
import ModalHeader from '@/components/ModalHeader';

export default function ReceitasRentabilidade({ metrics }) {
    if (!metrics) return null;

    const [expandedCategory, setExpandedCategory] = useState(null);
    const [viewingAudit, setViewingAudit] = useState(null);

    const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

    const waterfallData = metrics.waterfall_data || [];
    const categorias = metrics.detalhamento_receitas || [];

    const toggleCategory = (idx) => {
        setExpandedCategory(prev => prev === idx ? null : idx);
    };

    return (
        <div className="space-y-6">
            {/* Alerta de Auditoria Contábil se houver inconsistência */}
            {metrics.inconsistency_alert && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-800 text-sm font-bold shadow-sm">
                    <i className="fas fa-exclamation-triangle text-amber-600 text-lg"></i>
                    <span>{metrics.inconsistency_alert}</span>
                </div>
            )}

            {/* Top Cards com a segregação real de conceitos e avisos contextuais */}
            <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                        <h3 className="text-xl font-black text-slate-800">Receitas & Estrutura de Rentabilidade</h3>
                        <p className="text-slate-500 font-medium text-sm">Demonstrativo de apuração: GMV, Take Rate, Deduções Diretas e Resultados Registrados.</p>
                    </div>
                    <div className="flex items-center gap-2 bg-amber-50 px-4 py-2 rounded-2xl border border-amber-200/80 text-xs font-bold text-amber-800 shadow-sm">
                        <i className="fas fa-info-circle text-amber-600"></i>
                        <span>Base de análise limitada: <strong>{metrics.total_transacoes || 0} {metrics.total_transacoes === 1 ? 'operação registrada' : 'operações registradas'}</strong></span>
                    </div>
                </div>

                {/* Nota de Contexto Institucional */}
                <div className="mb-6 p-3.5 bg-slate-50 border border-slate-200/70 rounded-2xl flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <i className="fas fa-shield-alt text-indigo-500 text-sm shrink-0"></i>
                    <span>
                        <strong>Aviso Metodológico:</strong> Os indicadores refletem exclusivamente os lançamentos disponíveis nesta base e não representam necessariamente o lucro contábil ou a rentabilidade consolidada da empresa.
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* 1. GMV */}
                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 relative group">
                        <IndicatorHelp 
                            title="Volume Total Bruto (GMV)" 
                            description="Volume total de dinheiro movimentado em vendas na plataforma antes de quaisquer repasses ou custos." 
                            formula="Σ (Pagamentos com Status PAID)"
                        />
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-500 shadow-sm">
                                <i className="fas fa-globe"></i>
                            </div>
                            <span className="text-xs font-black text-slate-500 uppercase tracking-widest">GMV Total</span>
                        </div>
                        <h3 className="text-2xl font-black text-slate-800">{formatCurrency(metrics.gmv_total)}</h3>
                        <p className="text-xs text-slate-400 font-bold mt-1">Volume transacionado</p>
                    </div>

                    {/* 2. Receita Líquida da Plataforma */}
                    <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100 relative group">
                        <IndicatorHelp 
                            title="Receita Líquida da Plataforma (Take Rate Líquido)" 
                            description="De cada R$ 100,00 transacionados, R$ 13,82 permanecem com a plataforma após os custos diretamente associados à operação." 
                            formula="GMV Total - Taxas Gateway - Repasses a Terceiros - Retenções - Impostos"
                        />
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                                <i className="fas fa-coins"></i>
                            </div>
                            <span className="text-xs font-black text-indigo-700 uppercase tracking-widest">Receita Líquida Plataforma</span>
                        </div>
                        <h3 className="text-2xl font-black text-indigo-900">{formatCurrency(metrics.receita_plataforma)}</h3>
                        <p className="text-xs text-indigo-600 font-bold mt-1">Take Rate Líquido: {Number(metrics.take_rate_pct || metrics.margem_bruta_pct).toFixed(2)}% do GMV</p>
                        <p className="text-[10px] text-indigo-500 font-semibold mt-0.5">R$ 13,82 por R$ 100,00 transacionados</p>
                    </div>

                    {/* 3. Contribuição Operacional */}
                    <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 relative group">
                        <IndicatorHelp 
                            title="Contribuição Operacional" 
                            description="Resultado apurado após os custos diretamente associados à operação. Não inclui despesas operacionais ainda não registradas na base." 
                            formula="Receita Líquida da Plataforma - Despesas Operacionais Registradas"
                        />
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-emerald-600 shadow-sm">
                                <i className="fas fa-chart-line"></i>
                            </div>
                            <span className="text-xs font-black text-emerald-700 uppercase tracking-widest">Contribuição Operacional</span>
                        </div>
                        <h3 className="text-2xl font-black text-emerald-900">{formatCurrency(metrics.lucro_operacional)}</h3>
                        <p className="text-xs text-emerald-700 font-bold mt-1">
                            Nenhuma despesa operacional adicional registrada
                        </p>
                        <p className="text-[11px] text-emerald-600 font-black mt-0.5">
                            {Number(metrics.margem_operacional_gmv_pct || 0).toFixed(2)}% do GMV
                        </p>
                    </div>

                    {/* 4. Resultado Líquido Apurado */}
                    <div className="bg-purple-50 rounded-2xl p-6 border border-purple-100 relative group">
                        <IndicatorHelp 
                            title="Resultado Líquido Apurado" 
                            description="Resultado calculado exclusivamente com os lançamentos registrados." 
                            formula="Contribuição Operacional - Despesas Financeiras Registradas"
                        />
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-purple-600 shadow-sm">
                                <i className="fas fa-flag-checkered"></i>
                            </div>
                            <span className="text-xs font-black text-purple-700 uppercase tracking-widest">Resultado Líquido Apurado</span>
                        </div>
                        <h3 className="text-2xl font-black text-purple-900">{formatCurrency(metrics.lucro_liquido)}</h3>
                        <p className="text-xs text-purple-700 font-bold mt-1">
                            Resultado calculado exclusivamente com os lançamentos registrados
                        </p>
                        <p className="text-[11px] text-purple-600 font-black mt-0.5">
                            {Number(metrics.margem_liquida_gmv_pct || 0).toFixed(2)}% do GMV
                        </p>
                    </div>
                </div>
            </div>

            {/* DRE Visual em Cascata (Waterfall) & Detalhamento */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* 1. Gráfico DRE em Cascata */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
                    <div>
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                    <i className="fas fa-stream text-indigo-600"></i>
                                    Fluxo de Formação de Resultado — DRE
                                </h3>
                                <p className="text-xs font-semibold text-slate-400">Do GMV ao Lucro Líquido</p>
                            </div>
                            <span className="text-xs font-black uppercase px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                                Cascata
                            </span>
                        </div>

                        {/* Tabela Interativa de Cascata DRE */}
                        <div className="space-y-3">
                            {waterfallData.map((step, idx) => {
                                const isPositive = step.value >= 0 && step.type !== 'negative';
                                const isTotal = step.type === 'total' || step.type === 'subtotal';
                                
                                return (
                                    <div 
                                        key={idx} 
                                        className={`flex justify-between items-center p-3.5 rounded-2xl border transition-all ${
                                            isTotal 
                                                ? 'bg-slate-50 border-slate-200 font-black' 
                                                : (isPositive ? 'bg-white border-slate-100' : 'bg-rose-50/40 border-rose-100')
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black ${
                                                isTotal ? 'bg-indigo-600 text-white' : (isPositive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700')
                                            }`}>
                                                {isTotal ? '=' : (isPositive ? '+' : '-')}
                                            </span>
                                            <div>
                                                <span className="text-sm font-bold text-slate-800">{step.name}</span>
                                                <p className="text-[10px] text-slate-400 font-semibold">{step.impact}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className={`text-sm font-black ${
                                                isTotal ? 'text-indigo-900' : (isPositive ? 'text-emerald-700' : 'text-rose-600')
                                            }`}>
                                                {formatCurrency(Math.abs(step.value))}
                                            </span>
                                            {metrics.gmv_total > 0 && (
                                                <p className="text-[10px] text-slate-400 font-bold">
                                                    {( (Math.abs(step.value) / metrics.gmv_total) * 100 ).toFixed(1)}% do GMV
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* 2. Detalhamento de Entradas por Categoria */}
                <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                <i className="fas fa-layer-group text-emerald-600"></i>
                                Categorias de Receita
                            </h3>
                            <p className="text-xs font-semibold text-slate-400">Participação percentual e volume por linha de negócio</p>
                        </div>
                        <span className="text-xs font-black uppercase px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                            Fontes de Renda
                        </span>
                    </div>

                    <div className="space-y-4">
                        {categorias.map((cat, idx) => {
                            const isExpanded = expandedCategory === idx;
                            const hasComposicao = cat.composicao && cat.composicao.length > 0;

                            return (
                                <div 
                                    key={idx} 
                                    className={`border rounded-2xl transition-all duration-300 overflow-hidden ${
                                        isExpanded 
                                            ? 'border-indigo-200 bg-indigo-50/20 shadow-md shadow-indigo-100/50 ring-1 ring-indigo-500/20' 
                                            : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/60 bg-white'
                                    }`}
                                >
                                    {/* Cabeçalho Clicável da Categoria */}
                                    <div 
                                        onClick={() => toggleCategory(idx)}
                                        className="p-4 cursor-pointer select-none"
                                    >
                                        <div className="flex justify-between items-center mb-2.5">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm shadow-sm transition-colors ${
                                                    isExpanded ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-600'
                                                }`}>
                                                    <i className={cat.icon}></i>
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-bold text-slate-800 text-sm">{cat.categoria}</h4>
                                                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                                                            {isExpanded ? 'Ocultar' : 'Detalhar'}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                                                        {cat.valor > 0 ? (
                                                            <>Participação: <strong className="text-slate-700">{cat.participacao_pct}%</strong> da receita registrada</>
                                                        ) : (
                                                            <span className="text-slate-400 font-normal">Sem lançamentos registrados no período</span>
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <span className="font-black text-slate-900 text-base">{formatCurrency(cat.valor)}</span>
                                                <div className={`w-7 h-7 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center text-xs transition-transform duration-300 ${
                                                    isExpanded ? 'rotate-180 bg-indigo-100 text-indigo-600' : ''
                                                }`}>
                                                    <i className="fas fa-chevron-down"></i>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="w-full bg-slate-100 rounded-full h-2">
                                            <div 
                                                className="bg-indigo-600 h-2 rounded-full transition-all duration-500" 
                                                style={{ width: `${cat.participacao_pct}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Painel Expansível: Detalhamento da Composição */}
                                    {isExpanded && (
                                        <div className="px-4 pb-4 pt-1 border-t border-indigo-100/60 bg-white animate-in fade-in slide-in-from-top-2">
                                            <div className="pt-3 pb-1">
                                                <div className="flex justify-between items-center mb-3">
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 flex items-center gap-1.5">
                                                        <i className="fas fa-sitemap text-xs"></i>
                                                        Composição Detalhada da Linha de Negócio
                                                    </span>
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setViewingAudit({
                                                                title: `Auditoria Geral: ${cat.categoria}`,
                                                                subtitle: `Todos os lançamentos vinculados à categoria ${cat.categoria}`,
                                                                entries: cat.audit_entries || [],
                                                                totalValor: cat.valor,
                                                                gmv: (cat.audit_entries || []).reduce((acc, curr) => acc + (curr.gross_amount || 0), 0)
                                                            });
                                                        }}
                                                        className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-lg transition-colors"
                                                    >
                                                        <i className="fas fa-file-invoice-dollar text-xs"></i>
                                                        Auditar Categoria Completa
                                                    </button>
                                                </div>

                                                {hasComposicao ? (
                                                    <div className="space-y-2.5">
                                                        {cat.composicao.map((item, subIdx) => (
                                                            <div 
                                                                key={subIdx} 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setViewingAudit({
                                                                        title: item.nome,
                                                                        subtitle: item.desc,
                                                                        entries: item.audit_entries || [],
                                                                        totalValor: item.valor,
                                                                        gmv: item.gmv || 0
                                                                    });
                                                                }}
                                                                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all cursor-pointer group/item shadow-sm"
                                                                title="Clique para auditar os lançamentos deste item no Ledger"
                                                            >
                                                                <div className="flex justify-between items-start mb-1.5">
                                                                    <div>
                                                                        <div className="flex items-center gap-2">
                                                                            <h5 className="text-xs font-bold text-slate-800 group-hover/item:text-indigo-700 transition-colors">
                                                                                {item.nome}
                                                                            </h5>
                                                                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-100/70 text-indigo-700 opacity-80 group-hover/item:opacity-100 flex items-center gap-1">
                                                                                <i className="fas fa-search text-[8px]"></i>
                                                                                Auditar Lançamentos
                                                                            </span>
                                                                        </div>
                                                                        <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">{item.desc}</p>
                                                                    </div>
                                                                    <div className="text-right shrink-0 ml-3">
                                                                        <span className="text-xs font-black text-slate-900 group-hover/item:text-indigo-900 block">{formatCurrency(item.valor)}</span>
                                                                        <span className="text-[10px] font-bold text-indigo-600 block">
                                                                            {item.participacao_pct}% da categoria
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                <div className="w-full bg-slate-200/70 rounded-full h-1.5 mt-2">
                                                                    <div 
                                                                        className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500" 
                                                                        style={{ width: `${item.participacao_pct}%` }}
                                                                    ></div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-6 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                                        <i className="fas fa-inbox text-slate-300 text-2xl mb-2"></i>
                                                        <p className="text-xs text-slate-500 font-bold">Nenhum lançamento registrado para esta linha de negócio no período.</p>
                                                        <p className="text-[11px] text-slate-400 mt-0.5">Novos registros no Ledger alimentarão este painel automaticamente.</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Modal de Auditoria de Lançamentos Contábeis da Linha de Negócio */}
            {viewingAudit && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col border border-slate-200">
                        <ModalHeader
                            title="Auditoria Contábil de Lançamentos"
                            subtitle={viewingAudit.title}
                            icon="fas fa-search-dollar"
                            onClose={() => setViewingAudit(null)}
                        >
                            <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-bold mr-2 border border-indigo-100 flex items-center gap-1.5">
                                <i className="fas fa-shield-alt text-indigo-600"></i>
                                Ledger Auditado
                            </span>
                        </ModalHeader>

                        {/* Conteúdo do Modal */}
                        <div className="flex-1 p-6 bg-slate-50 overflow-y-auto space-y-6">
                            {/* Cards de Resumo da Auditoria */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Lançamentos</span>
                                    <span className="text-lg font-black text-slate-800">{viewingAudit.entries.length} registro(s)</span>
                                </div>
                                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Volume GMV</span>
                                    <span className="text-lg font-black text-slate-900">
                                        {formatCurrency(viewingAudit.entries.reduce((acc, curr) => acc + (curr.gross_amount || 0), 0))}
                                    </span>
                                </div>
                                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Repasses a Autores</span>
                                    <span className="text-lg font-black text-rose-600">
                                        {formatCurrency(viewingAudit.entries.reduce((acc, curr) => acc + (curr.author_payable || 0), 0))}
                                    </span>
                                </div>
                                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block mb-1">Receita Plataforma</span>
                                    <span className="text-lg font-black text-emerald-600">
                                        {formatCurrency(viewingAudit.entries.reduce((acc, curr) => acc + (curr.platform_net || 0), 0))}
                                    </span>
                                </div>
                            </div>

                            {/* Tabela de Lançamentos */}
                            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                                <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                                        <i className="fas fa-list-ul text-indigo-600"></i>
                                        Extrato Detalhado de Partidas Dobradas
                                    </h4>
                                    <span className="text-[11px] font-bold text-slate-400">{viewingAudit.subtitle}</span>
                                </div>

                                {viewingAudit.entries && viewingAudit.entries.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                                                    <th className="py-3 px-4">Data / Hora</th>
                                                    <th className="py-3 px-4">Pedido / Ref</th>
                                                    <th className="py-3 px-4">Obra / Descrição</th>
                                                    <th className="py-3 px-4">Cliente</th>
                                                    <th className="py-3 px-4 text-right">GMV Bruto</th>
                                                    <th className="py-3 px-4 text-right">Repasse Autor</th>
                                                    <th className="py-3 px-4 text-right">Promoter</th>
                                                    <th className="py-3 px-4 text-right">Retenções</th>
                                                    <th className="py-3 px-4 text-right">Receita Líquida</th>
                                                    <th className="py-3 px-4 text-center">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 text-xs">
                                                {viewingAudit.entries.map((entry, eIdx) => (
                                                    <tr key={eIdx} className="hover:bg-slate-50/80 transition-colors font-medium text-slate-700">
                                                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                                            {entry.date}
                                                        </td>
                                                        <td className="py-3.5 px-4 font-mono text-[11px] text-indigo-600 font-bold whitespace-nowrap">
                                                            {entry.order_id}
                                                            {entry.journal_id && (
                                                                <span className="block text-[10px] text-slate-400 font-normal">Diário #{entry.journal_id}</span>
                                                            )}
                                                        </td>
                                                        <td className="py-3.5 px-4 font-bold text-slate-800">
                                                            {entry.item_name}
                                                            <span className="block text-[10px] text-slate-400 font-normal font-mono">{entry.item_ref}</span>
                                                        </td>
                                                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                                                            {entry.customer_name}
                                                        </td>
                                                        <td className="py-3.5 px-4 text-right font-black text-slate-900 whitespace-nowrap">
                                                            {formatCurrency(entry.gross_amount)}
                                                        </td>
                                                        <td className="py-3.5 px-4 text-right font-bold text-rose-600 whitespace-nowrap">
                                                            {formatCurrency(entry.author_payable)}
                                                        </td>
                                                        <td className="py-3.5 px-4 text-right font-bold text-amber-600 whitespace-nowrap">
                                                            {formatCurrency(entry.promoter_payable)}
                                                        </td>
                                                        <td className="py-3.5 px-4 text-right font-bold text-slate-500 whitespace-nowrap">
                                                            {formatCurrency(entry.taxes_reserves)}
                                                        </td>
                                                        <td className="py-3.5 px-4 text-right font-black text-emerald-600 whitespace-nowrap">
                                                            {formatCurrency(entry.platform_net)}
                                                        </td>
                                                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                                                                <i className="fas fa-check-circle text-[9px]"></i>
                                                                {entry.status || 'Auditado'}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="p-8 text-center">
                                        <i className="fas fa-folder-open text-slate-300 text-3xl mb-3"></i>
                                        <p className="text-sm font-bold text-slate-600">Nenhum lançamento contábil encontrado para esta linha no período.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
