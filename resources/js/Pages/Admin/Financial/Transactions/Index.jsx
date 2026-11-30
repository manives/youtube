import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import RefundModal from './RefundModal';
import TransactionDetailModal from './TransactionDetailModal';
import { 
    DollarSign, RotateCcw, Filter, Search, Calendar,
    CheckCircle2, Clock, XCircle, AlertCircle, Eye, ArrowUpDown,
    ShieldAlert, RefreshCw, ShoppingCart, Music, Tag
} from 'lucide-react';

export default function Index({ auth, transactions, filters, stats }) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [selectedType, setSelectedType] = useState(filters?.type || 'all');
    const [selectedPaymentStatus, setSelectedPaymentStatus] = useState(filters?.payment_status || 'all');
    const [selectedStatus, setSelectedStatus] = useState(filters?.status || 'all');
    const [onlyAvailableRefunds, setOnlyAvailableRefunds] = useState(filters?.only_available_refunds === '1' || filters?.only_available_refunds === true);
    const [startDate, setStartDate] = useState(filters?.start_date || '');
    const [endDate, setEndDate] = useState(filters?.end_date || '');

    const [selectedTxForRefund, setSelectedTxForRefund] = useState(null);
    const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);

    const [selectedTxForDetail, setSelectedTxForDetail] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const handleOpenDetail = (tx) => {
        setSelectedTxForDetail(tx);
        setIsDetailModalOpen(true);
    };

    const applyFilters = (customFilters = {}) => {
        const params = {
            search: searchTerm,
            type: selectedType,
            payment_status: selectedPaymentStatus,
            status: selectedStatus,
            only_available_refunds: onlyAvailableRefunds ? '1' : '',
            start_date: startDate,
            end_date: endDate,
            ...customFilters
        };

        // Remove chaves vazias ou 'all'
        Object.keys(params).forEach(key => {
            if (params[key] === '' || params[key] === 'all') {
                delete params[key];
            }
        });

        router.get(route('admin.financial.transactions.index'), params, {
            preserveState: true,
            preserveScroll: true
        });
    };

    const handleQuickFilter = (availableOnly) => {
        setOnlyAvailableRefunds(availableOnly);
        applyFilters({ only_available_refunds: availableOnly ? '1' : '' });
    };

    const handleOpenRefund = (tx) => {
        setSelectedTxForRefund(tx);
        setIsRefundModalOpen(true);
    };

    const getStatusBadge = (status) => {
        const s = (status || '').toUpperCase();
        switch (s) {
            case 'PAID':
            case 'COMPLETED':
            case 'APPROVED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                        <CheckCircle2 className="w-3 h-3" /> Pago
                    </span>
                );
            case 'REFUNDED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/60">
                        <RotateCcw className="w-3 h-3" /> Estornado
                    </span>
                );
            case 'PARTIALLY_REFUNDED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60">
                        <RotateCcw className="w-3 h-3" /> Parcialmente Estornado
                    </span>
                );
            case 'PENDING':
            case 'WAITING':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        <Clock className="w-3 h-3" /> Pendente
                    </span>
                );
            case 'CANCELED':
            case 'CANCELLED':
            case 'DECLINED':
            case 'FAILED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                        <XCircle className="w-3 h-3" /> Cancelado
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                        {status}
                    </span>
                );
        }
    };

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Transações"
            headerSubtitle="Gestão centralizada de todas as transações, compras e operações de estorno."
            headerActions={
                <button
                    onClick={() => handleQuickFilter(!onlyAvailableRefunds)}
                    className={`px-4 py-2.5 text-xs font-bold rounded-2xl transition-all flex items-center gap-2 shadow-sm border ${
                        onlyAvailableRefunds 
                            ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-amber-500/20' 
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                    }`}
                >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {onlyAvailableRefunds ? '✓ Somente Estornos Disponíveis' : 'Filtrar Estornos Disponíveis'}
                </button>
            }
        >
            <Head title="Transações & Estornos" />

            <div className="space-y-6 max-w-7xl mx-auto py-2">

                {/* Cards de Métricas e Resumo */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Volume Total Transacionado</span>
                        <div className="text-2xl font-black text-slate-800 dark:text-white mt-1">
                            R$ {(stats?.total_volume || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                    </div>

                    <div className="p-5 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Total Estornado</span>
                        <div className="text-2xl font-black text-red-500 dark:text-red-400 mt-1">
                            R$ {(stats?.total_refunded || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                    </div>

                    <div className="p-5 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Total de Transações</span>
                        <div className="text-2xl font-black text-slate-800 dark:text-white mt-1">
                            {stats?.count_total || 0}
                        </div>
                    </div>

                    <div className="p-5 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Elegíveis p/ Estorno</span>
                        <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                            {stats?.count_available_refunds || 0}
                        </div>
                    </div>
                </div>

                {/* Barra de Filtros */}
                <div className="p-5 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        {/* Busca Texto */}
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                placeholder="Buscar ID, Pedido, Cliente..."
                                className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-800 dark:text-slate-200"
                            />
                        </div>

                        {/* Tipo de Transação */}
                        <div>
                            <select
                                value={selectedType}
                                onChange={(e) => setSelectedType(e.target.value)}
                                className="w-full px-3 py-2.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 font-medium"
                            >
                                <option value="all">Todos os Tipos</option>
                                <option value="LICENSING">Licenciamento Musical</option>
                                <option value="CREDIT_PURCHASE">Recarga de Créditos</option>
                                <option value="PRODUCT">Produto</option>
                                <option value="SERVICE">Serviço</option>
                                <option value="OTHER">Outros</option>
                            </select>
                        </div>

                        {/* Status da Transação / Pagamento */}
                        <div>
                            <select
                                value={selectedPaymentStatus}
                                onChange={(e) => setSelectedPaymentStatus(e.target.value)}
                                className="w-full px-3 py-2.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 font-medium"
                            >
                                <option value="all">Status: Todos</option>
                                <option value="PAID">Pago / Concluído</option>
                                <option value="WAITING">Aguardando Pagamento</option>
                                <option value="REFUNDED">Estornado</option>
                                <option value="PARTIALLY_REFUNDED">Estornado Parcialmente</option>
                                <option value="CANCELED">Cancelado / Recusado</option>
                            </select>
                        </div>

                        {/* Botão de Filtrar */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => applyFilters()}
                                className="flex-1 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-700 rounded-2xl shadow-sm transition-all"
                            >
                                Aplicar Filtros
                            </button>
                            <button
                                onClick={() => {
                                    setSearchTerm('');
                                    setSelectedType('all');
                                    setSelectedPaymentStatus('all');
                                    setSelectedStatus('all');
                                    setOnlyAvailableRefunds(false);
                                    setStartDate('');
                                    setEndDate('');
                                    router.get(route('admin.financial.transactions.index'));
                                }}
                                className="px-3 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl transition-all"
                                title="Limpar Filtros"
                            >
                                Limpar
                            </button>
                        </div>
                    </div>
                </div>

                {/* Tabela de Transações */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto w-full">
                        <table className="w-full min-w-[1150px] text-left text-xs text-slate-600 dark:text-slate-300">
                            <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-700 uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-3.5 w-24">Data</th>
                                    <th className="py-3 px-3.5 w-44">Transação</th>
                                    <th className="py-3 px-3.5 w-44">Comprador</th>
                                    <th className="py-3 px-3.5">Produto / Serviço</th>
                                    <th className="py-3 px-3.5 w-28">Valor</th>
                                    <th className="py-3 px-3.5 w-24">Pagamento</th>
                                    <th className="py-3 px-3.5 w-28">Status</th>
                                    <th className="py-3 px-3.5 w-28 text-center">Elegibilidade</th>
                                    <th className="py-3 px-3.5 w-32 text-right sticky right-0 bg-slate-50 dark:bg-slate-900/90 shadow-sm">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 font-medium">
                                {transactions.data && transactions.data.length > 0 ? (
                                    transactions.data.map((tx) => {
                                        const isEligible = tx.is_eligible_for_refund;
                                        const reason = tx.ineligibility_reason;
                                        const productDesc = tx.items?.[0]?.description || (tx.type === 'LICENSING' ? 'Licença Musical' : 'Aquisição');

                                        return (
                                            <tr key={tx.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-700/30 transition-colors group">
                                                <td className="py-3 px-3.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                    {new Date(tx.created_at).toLocaleDateString('pt-BR')} <br />
                                                    <span className="text-[10px] text-slate-400">
                                                        {new Date(tx.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </td>

                                                <td className="py-3 px-3.5 whitespace-nowrap">
                                                    <span className="font-mono font-semibold text-slate-900 dark:text-white block truncate max-w-[170px]" title={tx.order_id}>
                                                        {tx.order_id || `TRX-${tx.id}`}
                                                    </span>
                                                    <span className="block text-[10px] text-slate-400 font-mono">
                                                        {tx.uuid.substring(0, 8)}...
                                                    </span>
                                                </td>

                                                <td className="py-3 px-3.5">
                                                    <div className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]" title={tx.buyer?.name || tx.metadata?.customer_name}>
                                                        {tx.buyer?.name || tx.metadata?.customer_name || 'Comprador Anônimo'}
                                                    </div>
                                                    <div className="text-[11px] text-slate-400 truncate max-w-[160px]">
                                                        {tx.buyer?.email || tx.metadata?.customer_email || '—'}
                                                    </div>
                                                </td>

                                                <td className="py-3 px-3.5">
                                                    <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-medium">
                                                        {tx.type === 'LICENSING' ? (
                                                            <Music className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                                        ) : (
                                                            <ShoppingCart className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                        )}
                                                        <span className="truncate max-w-[200px]" title={productDesc}>
                                                            {productDesc}
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] text-slate-400 block mt-0.5">
                                                        {tx.type}
                                                    </span>
                                                </td>

                                                <td className="py-3 px-3.5 whitespace-nowrap">
                                                    <div className="font-bold text-slate-900 dark:text-white">
                                                        R$ {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                    </div>
                                                    {(tx.total_refunded_amount || 0) > 0 && (
                                                        <div className="text-[10px] text-red-500 font-semibold">
                                                            -R$ {tx.total_refunded_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-3 px-3.5 whitespace-nowrap">
                                                    <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 rounded font-semibold text-[11px]">
                                                        {tx.payment_method || 'PIX'}
                                                    </span>
                                                </td>

                                                <td className="py-3 px-3.5 whitespace-nowrap">
                                                    {getStatusBadge(tx.payment_status || tx.status)}
                                                </td>

                                                <td className="py-3 px-3.5 text-center whitespace-nowrap">
                                                    {isEligible ? (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
                                                            ✓ Elegível
                                                        </span>
                                                    ) : (
                                                        <span 
                                                            className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 cursor-help"
                                                            title={reason || 'Não elegível'}
                                                        >
                                                            <AlertCircle className="w-3 h-3 text-slate-400" />
                                                            {reason && reason.length > 15 ? reason.substring(0, 15) + '...' : reason || 'Inapto'}
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="py-3 px-3.5 text-right whitespace-nowrap sticky right-0 bg-white/95 dark:bg-slate-800/95 group-hover:bg-slate-50/95 dark:group-hover:bg-slate-700/90 shadow-sm transition-colors">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {isEligible && (
                                                            <button
                                                                onClick={() => handleOpenRefund(tx)}
                                                                className="px-2.5 py-1 text-xs font-bold text-white bg-red-600 hover:bg-red-700 active:scale-95 rounded-lg shadow-sm transition-all flex items-center gap-1"
                                                                title="Solicitar Estorno Financeiro"
                                                            >
                                                                <RotateCcw className="w-3 h-3" />
                                                                ESTORNAR
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => handleOpenDetail(tx)}
                                                            className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-all flex items-center gap-1 border border-slate-200 dark:border-slate-700"
                                                            title="Ver Detalhes da Transação"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                            VER
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="9" className="py-8 text-center text-slate-400">
                                            Nenhuma transação financeira encontrada para os critérios selecionados.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginação */}
                    {transactions.links && (
                        <div className="p-4 border-t border-slate-100 dark:border-slate-700">
                            <DataTablePagination pagination={transactions} />
                        </div>
                    )}
                </div>
            </div>

            {/* Modal de Solicitação de Estorno */}
            <RefundModal
                isOpen={isRefundModalOpen}
                onClose={() => setIsRefundModalOpen(false)}
                transaction={selectedTxForRefund}
                onSuccess={() => applyFilters()}
            />

            {/* Modal de Detalhamento da Transação */}
            <TransactionDetailModal
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                transaction={selectedTxForDetail}
                onOpenRefund={(tx) => handleOpenRefund(tx)}
            />
        </AuthenticatedLayout>
    );
}
