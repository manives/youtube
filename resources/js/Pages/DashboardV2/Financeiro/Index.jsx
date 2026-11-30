import React, { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/DashboardV2/Pagination';

export default function Index({ user, transactions, rechargeAmounts, currentFilters, stats }) {
    useEffect(() => {
        const handleCreditsUpdated = () => {
            router.reload({ only: ['user', 'transactions', 'stats'] });
        };
        window.addEventListener('creditsUpdated', handleCreditsUpdated);
        return () => window.removeEventListener('creditsUpdated', handleCreditsUpdated);
    }, []);

    const [filters, setFilters] = useState({
        start_date: currentFilters?.start_date || '',
        end_date: currentFilters?.end_date || '',
        type: currentFilters?.type || 'all',
        system: currentFilters?.system || 'all'
    });

    useEffect(() => {
        if (currentFilters) {
            setFilters(prev => ({
                ...prev,
                start_date: currentFilters.start_date || '',
                end_date: currentFilters.end_date || '',
                type: currentFilters.type || 'all',
                system: currentFilters.system || 'all'
            }));
        }
    }, [currentFilters]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const applyFilters = (e) => {
        e.preventDefault();
        router.get('/escritorio-virtual/extrato-creditos', filters, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleExport = (type) => {
        const queryParams = new URLSearchParams(filters).toString();
        const exportUrl = type === 'pdf' 
            ? `/escritorio-virtual/extrato-creditos/export-pdf?${queryParams}` 
            : `/escritorio-virtual/extrato-creditos/export-csv?${queryParams}`;
            
        window.open(exportUrl, '_blank');
    };

    const categoryNames = {
        'storage_fee': 'Manutenção',
        'video_generation': 'Hitmaker',
        'contract_generation': 'LiberaFácil',
        'sacadeiro': 'Sacadeiro',
        'recharge': 'Recarga',
        'topagenda_participacao': 'TopAgendas (Roda)',
        'topagenda_estorno_rodas': 'Estorno Roda (Exclusivo)',
        'topagenda_estorno_integral': 'Estorno Roda (Cancelamento)'
    };

    const categoryColors = {
        'storage_fee': 'bg-slate-100 text-slate-600',
        'video_generation': 'bg-sky-100 text-sky-700',
        'contract_generation': 'bg-pink-100 text-pink-700',
        'sacadeiro': 'bg-purple-100 text-purple-700',
        'recharge': 'bg-emerald-100 text-emerald-700',
        'topagenda_participacao': 'bg-indigo-100 text-indigo-700',
        'topagenda_estorno_rodas': 'bg-amber-100 text-amber-700',
        'topagenda_estorno_integral': 'bg-teal-100 text-teal-700'
    };

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Extrato de Créditos"
        >
            <Head title="Extrato de Créditos" />
                        

            <p className="text-slate-500 font-medium mb-6 -mt-2">
                Movimentação interna de créditos. Para cobranças em dinheiro (PIX/cartão), acesse{' '}
                <a href="/escritorio-virtual/extrato-financeiro" className="text-indigo-600 font-bold hover:underline">Pagamentos</a>.
            </p>

            <div className="flex flex-col md:flex-row gap-6 mb-8">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex-1 flex items-center justify-between">
                    <div>
                        <h4 className="text-slate-500 font-bold text-sm mb-1 uppercase tracking-widest">Saldo Atual</h4>
                        <div className="text-4xl font-black text-indigo-600 flex items-end gap-2">
                            {user.credits} <span className="text-lg font-bold text-slate-400 mb-1">Créditos</span>
                        </div>
                    </div>
                    <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center">
                        <i className="fas fa-coins text-3xl text-indigo-300"></i>
                    </div>
                </div>
                
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex-1 flex flex-col justify-center">
                    <p className="text-slate-600 font-medium mb-3">Seus créditos são universally aceitos no Hitmaker, LiberaFácil e Sacadeiro.</p>
                    <button onClick={() => window.dispatchEvent(new CustomEvent('openToolCreditsModal'))} className="bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl font-bold transition-colors w-fit shadow-md shadow-indigo-600/20">
                        <i className="fas fa-plus-circle mr-2"></i> Recarregar Saldo
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 mb-6">
                <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-4">
                    <div className="flex-1 min-w-[120px]">
                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">De:</label>
                        <input type="date" name="start_date" value={filters.start_date} onChange={handleFilterChange} className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" />
                    </div>
                    <div className="flex-1 min-w-[120px]">
                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Até:</label>
                        <input type="date" name="end_date" value={filters.end_date} onChange={handleFilterChange} className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" />
                    </div>
                    <div className="flex-1 min-w-[120px]">
                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Tipo:</label>
                        <div className="relative">
                            <select name="type" value={filters.type} onChange={handleFilterChange} className="w-full appearance-none border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white">
                                <option value="all">Todos</option>
                                <option value="credit">Entradas</option>
                                <option value="debit">Saídas</option>
                            </select>
                            <i className="fas fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none"></i>
                        </div>
                    </div>
                    <div className="flex-1 min-w-[120px]">
                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Sistema:</label>
                        <div className="relative">
                            <select name="system" value={filters.system} onChange={handleFilterChange} className="w-full appearance-none border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white">
                                <option value="all">Todos</option>
                                <option value="hitmaker">Hitmaker</option>
                                <option value="liberafacil">LiberaFácil</option>
                                <option value="sacadeiro">Sacadeiro</option>
                            </select>
                            <i className="fas fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none"></i>
                        </div>
                    </div>
                    <div>
                        <button type="submit" className="bg-slate-800 hover:bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold transition-colors">
                            <i className="fas fa-search mr-2"></i> Filtrar
                        </button>
                    </div>
                </form>
            </div>

            <div className="flex justify-between items-center mb-4 px-2">
                <h3 className="font-bold text-slate-800">Histórico de Transações</h3>
                <div className="flex gap-2">
                    <button onClick={() => handleExport('pdf')} className="w-10 h-10 rounded-full bg-white border border-slate-200 text-rose-500 flex items-center justify-center hover:bg-rose-50 transition-colors shadow-sm" title="Exportar PDF">
                        <i className="fas fa-file-pdf"></i>
                    </button>
                    <button onClick={() => handleExport('csv')} className="w-10 h-10 rounded-full bg-white border border-slate-200 text-emerald-500 flex items-center justify-center hover:bg-emerald-50 transition-colors shadow-sm" title="Exportar Excel">
                        <i className="fas fa-file-excel"></i>
                    </button>
                </div>
            </div>

            <div className="space-y-3">
                {transactions.data.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                        <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
                            <i className="fas fa-history"></i>
                        </div>
                        <h3 className="text-lg font-bold text-slate-700">Nenhuma transação encontrada</h3>
                        <p className="text-slate-500 mt-1 max-w-md mx-auto">Tente ajustar seus filtros ou realize sua primeira recarga para começar.</p>
                    </div>
                ) : (
                    transactions.data.map(txn => {
                        const isCredit = txn.type === 'credit';
                        const rechargeValue = txn.category === 'recharge' && txn.metadata?.payment_id ? rechargeAmounts[txn.metadata.payment_id] : null;

                        return (
                            <div key={txn.id} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4 transition-all hover:shadow-md border-l-4" style={{borderLeftColor: isCredit ? '#10b981' : '#f43f5e'}}>
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isCredit ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                                    <i className={`fas ${isCredit ? 'fa-arrow-down' : 'fa-arrow-up'} text-lg`}></i>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h4 className="font-bold text-slate-800 truncate">{txn.description}</h4>
                                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap ${categoryColors[txn.category] || 'bg-slate-100 text-slate-600'}`}>
                                            {categoryNames[txn.category] || txn.category}
                                        </span>
                                    </div>
                                    <div className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                                        <i className="far fa-calendar-alt"></i> 
                                        {new Date(txn.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                                    </div>
                                </div>
                                <div className={`font-black text-xl whitespace-nowrap ${isCredit ? 'text-emerald-500' : 'text-rose-500'}`}>
                                    {rechargeValue ? (
                                        `R$ ${parseFloat(rechargeValue).toLocaleString('pt-BR', {minimumFractionDigits: 2})}`
                                    ) : (
                                        `${isCredit ? '+' : '-'} ${txn.amount}`
                                    )}
                                </div>
                            </div>
                        )
                    })
                )}
            </div>

            <Pagination links={transactions.links} />

        </AuthenticatedLayout>
    );
}
