import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import RefundModal from './RefundModal';
import { 
    DollarSign, ArrowLeft, RotateCcw, CheckCircle2, Clock, 
    XCircle, Shield, Building, Music, Users, FileText, 
    Calendar, User, CreditCard, Hash, History, AlertTriangle
} from 'lucide-react';

export default function Show({ auth, transaction }) {
    const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);

    const isEligible = transaction.is_eligible_for_refund;
    const splitSnapshot = transaction.financial_split_snapshot || {};
    const refunds = transaction.refunds || [];

    return (
        <AuthenticatedLayout user={auth.user} header={false}>
            <Head title={`Transação ${transaction.order_id} - Detalhes`} />

            <div className="py-2 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                
                {/* Topbar & Navegação */}
                <div className="flex items-center justify-between">
                    <Link
                        href={route('admin.financial.transactions.index')}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" /> Voltar para Transações
                    </Link>

                    {isEligible && (
                        <button
                            onClick={() => setIsRefundModalOpen(true)}
                            className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md shadow-red-600/20 transition-all flex items-center gap-1.5"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            SOLICITAR ESTORNO
                        </button>
                    )}
                </div>

                {/* Header do Card Principal */}
                <div className="p-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
                                {transaction.type}
                            </span>
                            <span className="text-xs text-slate-400 font-mono">
                                UUID: {transaction.uuid}
                            </span>
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                            Pedido #{transaction.order_id}
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Realizado em {new Date(transaction.created_at).toLocaleString('pt-BR')}
                        </p>
                    </div>

                    <div className="text-left md:text-right">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Valor Bruto</span>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">
                            R$ {transaction.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-xs font-semibold mt-1">
                            Status: <span className="text-emerald-600 dark:text-emerald-400 uppercase">{transaction.payment_status}</span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Seção 1: Dados do Pagamento */}
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-indigo-500" /> Dados do Pagamento
                        </h3>
                        <div className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
                            <div className="py-2.5 flex justify-between">
                                <span className="text-slate-500">Método de Pagamento:</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{transaction.payment_method}</span>
                            </div>
                            <div className="py-2.5 flex justify-between">
                                <span className="text-slate-500">Gateway:</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200 uppercase">{transaction.gateway}</span>
                            </div>
                            <div className="py-2.5 flex justify-between">
                                <span className="text-slate-500">Gateway Charge ID:</span>
                                <span className="font-mono text-slate-800 dark:text-slate-200">{transaction.gateway_charge_id || '—'}</span>
                            </div>
                            <div className="py-2.5 flex justify-between">
                                <span className="text-slate-500">Comprador:</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{transaction.buyer?.name || transaction.metadata?.customer_name}</span>
                            </div>
                            <div className="py-2.5 flex justify-between">
                                <span className="text-slate-500">E-mail:</span>
                                <span className="text-slate-800 dark:text-slate-200">{transaction.buyer?.email || transaction.metadata?.customer_email}</span>
                            </div>
                        </div>
                    </div>

                    {/* Seção 2: Aquisição & Licenciamento */}
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                            <Music className="w-4 h-4 text-indigo-500" /> Aquisição / Obra
                        </h3>
                        <div className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
                            {transaction.items && transaction.items.length > 0 ? (
                                transaction.items.map((item, idx) => (
                                    <div key={idx} className="py-2.5 space-y-1">
                                        <div className="flex justify-between font-semibold text-slate-800 dark:text-slate-200">
                                            <span>{item.description}</span>
                                            <span>R$ {item.total_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                        </div>
                                        {item.licensing_type && (
                                            <span className="inline-block text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded font-medium">
                                                Tipo: {item.licensing_type}
                                            </span>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <div className="py-2 text-slate-400">Nenhum item discriminado</div>
                            )}

                            <div className="py-2.5 flex justify-between">
                                <span className="text-slate-500">Janela de Cancelamento:</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                    {transaction.cancellation_window_days || 7} dias ({transaction.is_cancellation_window_open ? 'Aberta' : 'Expirada'})
                                </span>
                            </div>
                            <div className="py-2.5 flex justify-between">
                                <span className="text-slate-500">Prazo Limite:</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                    {transaction.cancellation_deadline ? new Date(transaction.cancellation_deadline).toLocaleString('pt-BR') : '—'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Seção 3: Distribuição Interna (Split Imutável) */}
                <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-emerald-500" /> Distribuição Interna (Split Compositor.top)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        O split econômico é processado exclusivamente dentro da plataforma e registrado no Ledger.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
                                <Building className="w-4 h-4 text-cyan-500" /> Plataforma
                            </div>
                            <div className="text-lg font-bold text-slate-900 dark:text-white">
                                R$ {((splitSnapshot.platform_amount ?? (transaction.amount * 0.10))).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </div>
                        </div>

                        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
                                <Music className="w-4 h-4 text-emerald-500" /> Compositores
                            </div>
                            <div className="text-lg font-bold text-slate-900 dark:text-white">
                                R$ {((splitSnapshot.composer_amount ?? (transaction.amount * 0.80))).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </div>
                        </div>

                        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
                                <Users className="w-4 h-4 text-blue-500" /> Promoter
                            </div>
                            <div className="text-lg font-bold text-slate-900 dark:text-white">
                                R$ {((splitSnapshot.promoter_amount ?? (transaction.amount * 0.10))).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Seção 4: Histórico de Estornos */}
                <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                        <RotateCcw className="w-4 h-4 text-red-500" /> Histórico de Estornos
                    </h3>

                    {refunds.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                                <thead className="bg-slate-50 dark:bg-slate-900/60 font-semibold border-b border-slate-200 dark:border-slate-700 text-slate-500">
                                    <tr>
                                        <th className="py-2.5 px-3">Data</th>
                                        <th className="py-2.5 px-3">UUID</th>
                                        <th className="py-2.5 px-3">Tipo</th>
                                        <th className="py-2.5 px-3">Valor</th>
                                        <th className="py-2.5 px-3">Motivo</th>
                                        <th className="py-2.5 px-3">Status</th>
                                        <th className="py-2.5 px-3">Solicitante</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                                    {refunds.map((ref) => (
                                        <tr key={ref.id}>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                {new Date(ref.created_at).toLocaleString('pt-BR')}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono text-[11px]">
                                                {ref.uuid.substring(0, 8)}...
                                            </td>
                                            <td className="py-2.5 px-3 font-semibold">
                                                {ref.refund_type}
                                            </td>
                                            <td className="py-2.5 px-3 font-bold text-red-600 dark:text-red-400">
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
                                            <td className="py-2.5 px-3">
                                                {ref.requester?.name || 'Sistema'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-xs text-slate-400 py-2">Nenhum estorno realizado para esta transação.</p>
                    )}
                </div>

            </div>

            {/* Modal de Solicitação de Estorno */}
            <RefundModal
                isOpen={isRefundModalOpen}
                onClose={() => setIsRefundModalOpen(false)}
                transaction={transaction}
                onSuccess={() => window.location.reload()}
            />
        </AuthenticatedLayout>
    );
}
