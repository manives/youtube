import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { 
    Users, 
    Search, 
    CreditCard, 
    QrCode, 
    Calendar, 
    Coins, 
    CheckCircle2, 
    XCircle, 
    AlertCircle, 
    Clock, 
    DollarSign, 
    ShieldCheck, 
    ArrowRight 
} from 'lucide-react';
import Swal from 'sweetalert2';

function formatMoney(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

export default function SubscriptionsIndex({ 
    auth, 
    subscriptions = { data: [] }, 
    kpis = {}, 
    filters = {} 
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        router.get('/admin/subscriptions', {
            search,
            status: statusFilter,
        }, { preserveState: true });
    };

    const handleCancelAdmin = (sub) => {
        Swal.fire({
            title: `Cancelar Assinatura de ${sub.user?.name}?`,
            text: 'Deseja interromper renovações e cancelar esta assinatura administrativamente?',
            icon: 'warning',
            input: 'text',
            inputPlaceholder: 'Motivo do cancelamento administrativo...',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, cancelar assinatura',
            cancelButtonText: 'Voltar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(`/admin/subscriptions/${sub.id}/cancel`, {
                    reason: result.value || 'Cancelamento administrativo manual',
                }, {
                    onSuccess: () => {
                        Swal.fire('Cancelada!', 'A assinatura foi cancelada.', 'success');
                    },
                });
            }
        });
    };

    return (
        <AuthenticatedLayout 
            user={auth.user}
            header="Assinaturas de Usuários"
            headerSubtitle="Acompanhe assinantes ativos, renovações PagBank e faturamento recorrente."
            headerActions={
                <a
                    href="/admin/subscription-plans"
                    className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-black text-white text-xs font-black uppercase tracking-widest inline-flex items-center gap-2 shadow-md transition-all active:scale-[0.98]"
                >
                    <span>Gerenciar Pacotes de Planos</span>
                    <ArrowRight className="w-4 h-4 text-emerald-400" />
                </a>
            }
        >
            <Head title="Assinaturas de Usuários — Painel Administrativo" />

            <div className="space-y-6">
                {/* KPIs Financeiros */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total de Contratos</span>
                        <div className="text-2xl font-black text-slate-900 mt-1">{kpis.total || 0}</div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Ativas Hoje</span>
                        <div className="text-2xl font-black text-emerald-600 mt-1">{kpis.active || 0}</div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Recorrência no Cartão</span>
                        <div className="text-2xl font-black text-indigo-600 mt-1">{kpis.card || 0}</div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Ciclos em Pix</span>
                        <div className="text-2xl font-black text-teal-600 mt-1">{kpis.pix || 0}</div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs col-span-2 sm:col-span-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">MRR Ativo</span>
                        <div className="text-2xl font-black text-slate-900 mt-1">{formatMoney(kpis.monthly_mrr)}</div>
                    </div>
                </div>

                {/* Barra de Busca e Filtro */}
                <form onSubmit={handleSearchSubmit} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="relative w-full sm:w-80">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Buscar por nome ou e-mail..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:border-slate-400 bg-slate-50 focus:bg-white"
                        />
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        {['all', 'active', 'scheduled_downgrade', 'canceled'].map((st) => (
                            <button
                                key={st}
                                type="button"
                                onClick={() => {
                                    setStatusFilter(st);
                                    router.get('/admin/subscriptions', { search, status: st }, { preserveState: true });
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
                                    statusFilter === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {st === 'all' ? 'Todas' : (st === 'active' ? 'Ativas' : (st === 'scheduled_downgrade' ? 'Downgrade' : 'Canceladas'))}
                            </button>
                        ))}
                    </div>
                </form>

                {/* Tabela de Assinaturas */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                <th className="px-6 py-4">Assinante</th>
                                <th className="px-6 py-4">Plano</th>
                                <th className="px-6 py-4">Valor Mensal</th>
                                <th className="px-6 py-4">Franquia</th>
                                <th className="px-6 py-4">Pagamento</th>
                                <th className="px-6 py-4">Ciclo Vigente</th>
                                <th className="px-6 py-4 text-center">Status</th>
                                <th className="px-6 py-4 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {subscriptions.data.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-slate-400 text-sm">
                                        Nenhuma assinatura encontrada com os filtros selecionados.
                                    </td>
                                </tr>
                            ) : (
                                subscriptions.data.map((sub) => {
                                    const isCard = sub.payment_method === 'credit_card';
                                    const isPix = sub.payment_method === 'pix';
                                    const isActive = sub.status === 'active';

                                    return (
                                        <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="font-black text-sm text-slate-900">{sub.user?.name || 'Usuário'}</div>
                                                <span className="text-[11px] text-slate-400">{sub.user?.email}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-slate-800">{sub.plan?.name}</div>
                                                {sub.next_plan && (
                                                    <span className="text-[10px] text-amber-700 block font-semibold">
                                                        Próximo: {sub.next_plan?.name}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="font-black text-slate-900">{formatMoney(sub.price)}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center gap-1 font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                                                    <Coins className="w-3 h-3" />
                                                    {sub.credits_allocated} cr
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                                                    {isPix ? <QrCode className="w-3.5 h-3.5 text-teal-600" /> : <CreditCard className="w-3.5 h-3.5 text-indigo-600" />}
                                                    {isPix ? 'PIX' : `Cartão ${sub.card_last_four ? '•••• ' + sub.card_last_four : ''}`}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="block text-slate-800">
                                                    {sub.current_cycle_ends_at ? new Date(sub.current_cycle_ends_at).toLocaleDateString('pt-BR') : '—'}
                                                </span>
                                                <span className="text-[10px] text-slate-400">
                                                    Início: {sub.current_cycle_start ? new Date(sub.current_cycle_start).toLocaleDateString('pt-BR') : '—'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                                    isActive 
                                                        ? 'bg-emerald-100 text-emerald-800' 
                                                        : sub.status === 'scheduled_downgrade' 
                                                            ? 'bg-amber-100 text-amber-800' 
                                                            : 'bg-slate-100 text-slate-700'
                                                }`}>
                                                    {sub.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                {sub.status !== 'canceled' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCancelAdmin(sub)}
                                                        className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-[10px] uppercase transition-colors cursor-pointer"
                                                    >
                                                        Cancelar
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
