import React from 'react';
import { 
    X, CreditCard, Music, DollarSign, Building, Users, 
    RotateCcw, Calendar, CheckCircle2, Clock, XCircle, AlertCircle, FileText
} from 'lucide-react';

export default function TransactionDetailModal({ isOpen, onClose, transaction, onOpenRefund }) {
    if (!isOpen || !transaction) return null;

    const isEligible = transaction.is_eligible_for_refund;
    const splitSnapshot = transaction.financial_split_snapshot || {};
    const refunds = transaction.refunds || [];

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-sm overflow-hidden">
            <div className="relative w-full max-w-4xl bg-white dark:bg-slate-800 rounded-3xl sm:rounded-[32px] shadow-2xl border border-slate-200/80 dark:border-slate-700 overflow-hidden flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] animate-in fade-in zoom-in-95 duration-200">
                
                {/* Header do Modal */}
                <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/90 shrink-0">
                    <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-xs border border-indigo-100/60 dark:border-indigo-800/40">
                            <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                <h3 className="text-sm sm:text-base md:text-lg font-black text-slate-900 dark:text-white truncate max-w-[200px] sm:max-w-none" title={`Pedido #${transaction.order_id}`}>
                                    Pedido #{transaction.order_id}
                                </h3>
                                {transaction.type && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 shrink-0">
                                        {transaction.type}
                                    </span>
                                )}
                            </div>
                            {transaction.uuid && (
                                <p className="text-[10px] sm:text-[11px] text-slate-400 font-mono truncate mt-0.5 max-w-[220px] sm:max-w-none" title={`UUID: ${transaction.uuid}`}>
                                    UUID: {transaction.uuid}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        {isEligible && (
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onOpenRefund?.(transaction);
                                }}
                                className="px-2.5 sm:px-3.5 py-1.5 text-[10px] sm:text-xs font-black text-white bg-red-600 hover:bg-red-700 active:scale-95 rounded-xl sm:rounded-2xl shadow-sm transition-all flex items-center gap-1.5 shrink-0 uppercase tracking-wider"
                                title="Solicitar estorno desta transação"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Estornar</span>
                                <span className="sm:hidden">Estorno</span>
                            </button>
                        )}
                        <button 
                            type="button"
                            onClick={onClose}
                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-all cursor-pointer shrink-0"
                            title="Fechar modal"
                            aria-label="Fechar"
                        >
                            <X className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                    </div>
                </div>

                {/* Conteúdo do Modal (Scrollável Internamente) */}
                <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 flex-1 overflow-y-auto custom-scrollbar">
                    
                    {/* Resumo Financeiro Superior */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                        <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700 rounded-2xl">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">Valor Bruto</span>
                            <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                                R$ {transaction.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                        <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700 rounded-2xl">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">Status Pagamento</span>
                            <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 uppercase block">
                                {transaction.payment_status || transaction.status}
                            </span>
                        </div>
                        <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700 rounded-2xl">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">Data da Operação</span>
                            <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                                {new Date(transaction.created_at).toLocaleString('pt-BR')}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                        {/* Dados do Pagamento */}
                        <div className="p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                            <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                                <CreditCard className="w-4 h-4 text-indigo-500" /> Dados do Pagamento
                            </h4>
                            <div className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
                                <div className="py-2 flex justify-between items-center gap-2">
                                    <span className="text-slate-500 shrink-0">Método:</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate text-right">{transaction.payment_method || '—'}</span>
                                </div>
                                <div className="py-2 flex justify-between items-center gap-2">
                                    <span className="text-slate-500 shrink-0">Gateway:</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-200 uppercase truncate text-right">{transaction.gateway || '—'}</span>
                                </div>
                                <div className="py-2 flex justify-between items-center gap-2">
                                    <span className="text-slate-500 shrink-0">Charge ID:</span>
                                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate text-right max-w-[180px] sm:max-w-[240px]" title={transaction.gateway_charge_id}>
                                        {transaction.gateway_charge_id || '—'}
                                    </span>
                                </div>
                                <div className="py-2 flex justify-between items-center gap-2">
                                    <span className="text-slate-500 shrink-0">Comprador:</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate text-right max-w-[180px] sm:max-w-[240px]" title={transaction.buyer?.name || transaction.metadata?.customer_name}>
                                        {transaction.buyer?.name || transaction.metadata?.customer_name || '—'}
                                    </span>
                                </div>
                                <div className="py-2 flex justify-between items-center gap-2">
                                    <span className="text-slate-500 shrink-0">E-mail:</span>
                                    <span className="text-slate-700 dark:text-slate-300 truncate text-right max-w-[180px] sm:max-w-[240px]" title={transaction.buyer?.email || transaction.metadata?.customer_email}>
                                        {transaction.buyer?.email || transaction.metadata?.customer_email || '—'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Aquisição / Obra */}
                        <div className="p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                            <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                                <Music className="w-4 h-4 text-indigo-500" /> Aquisição / Obra
                            </h4>
                            <div className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
                                {transaction.items && transaction.items.length > 0 ? (
                                    transaction.items.map((item, idx) => (
                                        <div key={idx} className="py-2 space-y-1">
                                            <div className="flex justify-between items-start gap-2 font-bold text-slate-800 dark:text-slate-200">
                                                <span className="min-w-0 flex-1">{item.description}</span>
                                                <span className="shrink-0">R$ {item.total_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            {item.licensing_type && (
                                                <span className="inline-block text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-md font-bold">
                                                    Tipo: {item.licensing_type}
                                                </span>
                                            )}
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-2 text-slate-400">Nenhum item discriminado</div>
                                )}

                                <div className="py-2 flex justify-between items-center gap-2">
                                    <span className="text-slate-500 shrink-0">Janela Cancelamento:</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-200 text-right">
                                        {transaction.cancellation_window_days || 7} dias ({transaction.is_cancellation_window_open ? 'Aberta' : 'Expirada'})
                                    </span>
                                </div>
                                <div className="py-2 flex justify-between items-center gap-2">
                                    <span className="text-slate-500 shrink-0">Prazo Limite:</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-200 text-right">
                                        {transaction.cancellation_deadline ? new Date(transaction.cancellation_deadline).toLocaleString('pt-BR') : '—'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Distribuição Interna (Split Imutável) */}
                    <div className="p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                        <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-emerald-500" /> Distribuição Interna (Split Compositor.top)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                            <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                                    <Building className="w-3.5 h-3.5 text-cyan-500" /> Plataforma
                                </div>
                                <div className="text-base font-black text-slate-900 dark:text-white">
                                    R$ {((splitSnapshot.platform_amount ?? (transaction.amount * 0.10))).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </div>
                            </div>

                            <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                                    <Music className="w-3.5 h-3.5 text-emerald-500" /> Compositores
                                </div>
                                <div className="text-base font-black text-slate-900 dark:text-white">
                                    R$ {((splitSnapshot.composer_amount ?? (transaction.amount * 0.80))).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </div>
                            </div>

                            <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                                    <Users className="w-3.5 h-3.5 text-blue-500" /> Promoter
                                </div>
                                <div className="text-base font-black text-slate-900 dark:text-white">
                                    R$ {((splitSnapshot.promoter_amount ?? (transaction.amount * 0.10))).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Histórico de Estornos */}
                    <div className="p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                        <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                            <RotateCcw className="w-4 h-4 text-red-500" /> Histórico de Estornos
                        </h4>

                        {refunds.length > 0 ? (
                            <div className="overflow-x-auto rounded-xl border border-slate-200/60 dark:border-slate-700">
                                <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                                    <thead className="bg-white dark:bg-slate-800 font-bold border-b border-slate-200/80 dark:border-slate-700 text-slate-500 uppercase text-[10px] tracking-wider">
                                        <tr>
                                            <th className="py-2.5 px-3">Data</th>
                                            <th className="py-2.5 px-3">UUID</th>
                                            <th className="py-2.5 px-3">Tipo</th>
                                            <th className="py-2.5 px-3">Valor</th>
                                            <th className="py-2.5 px-3">Motivo</th>
                                            <th className="py-2.5 px-3">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                                        {refunds.map((ref) => (
                                            <tr key={ref.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                                <td className="py-2.5 px-3 whitespace-nowrap font-medium">
                                                    {new Date(ref.created_at).toLocaleString('pt-BR')}
                                                </td>
                                                <td className="py-2.5 px-3 font-mono text-[10px]">
                                                    {ref.uuid.substring(0, 8)}...
                                                </td>
                                                <td className="py-2.5 px-3 font-bold">
                                                    {ref.refund_type}
                                                </td>
                                                <td className="py-2.5 px-3 font-black text-red-600 dark:text-red-400">
                                                    R$ {ref.requested_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                </td>
                                                <td className="py-2.5 px-3 max-w-[150px] truncate" title={ref.reason_description || ref.reason_code}>
                                                    {ref.reason_code}
                                                </td>
                                                <td className="py-2.5 px-3">
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                                                        {ref.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 py-1">Nenhum estorno realizado para esta transação.</p>
                        )}
                    </div>

                </div>

                {/* Footer do Modal */}
                <div className="flex items-center justify-end px-4 sm:px-6 py-3.5 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2.5 text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-2xl transition-all"
                    >
                        Fechar
                    </button>
                </div>

            </div>
        </div>
    );
}
