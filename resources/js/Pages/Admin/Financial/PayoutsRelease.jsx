import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { 
    Search, 
    Coins, 
    Clock, 
    User, 
    CheckCircle, 
    ChevronRight, 
    FileText, 
    AlertCircle, 
    X 
} from 'lucide-react';
import Swal from 'sweetalert2';

const calculateTimeRemaining = (createdAt) => {
    if (!createdAt) return '-';
    const createdDate = new Date(createdAt);
    const releaseDate = new Date(createdDate.getTime() + (30 * 24 * 60 * 60 * 1000));
    const now = new Date();
    const diffMs = releaseDate - now;

    if (diffMs <= 0) return "Disponível";

    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    return `${days}d - ${hours}h - ${minutes}m`;
};

export default function PayoutsRelease({ auth, transactions, filters, flash }) {
    const [searchTerm, setSearchTerm] = useState(filters?.q || '');
    const [filterCategory, setFilterCategory] = useState(filters?.category || 'all');
    const [startDate, setStartDate] = useState(filters?.start_date || '');
    const [endDate, setEndDate] = useState(filters?.end_date || '');
    const [isProcessing, setIsProcessing] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);

    // Detect and show flash messages from session
    useEffect(() => {
        if (flash?.success) {
            Swal.fire({
                title: 'Sucesso!',
                text: flash.success,
                icon: 'success',
                confirmButtonText: 'OK',
                confirmButtonColor: '#10b981',
                customClass: {
                    popup: 'rounded-[30px] p-6',
                    confirmButton: 'px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-md'
                }
            });
        }
        if (flash?.error) {
            Swal.fire({
                title: 'Erro',
                text: flash.error,
                icon: 'error',
                confirmButtonColor: '#4f46e5',
                customClass: {
                    popup: 'rounded-[30px] p-6'
                }
            });
        }
    }, [flash]);

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/admin/financeiro/efetivacao-licenciamentos', 
            { 
                q: searchTerm,
                category: filterCategory,
                start_date: startDate,
                end_date: endDate
            }, 
            { preserveState: true }
        );
    };

    const handleClearSearch = () => {
        setSearchTerm('');
        setFilterCategory('all');
        setStartDate('');
        setEndDate('');
        router.get('/admin/financeiro/efetivacao-licenciamentos', {}, { preserveState: true });
    };

    const handleReleasePayout = (txn) => {
        if (txn.wallet?.user && txn.wallet.user.kyc_score < 30) {
            Swal.fire({
                title: 'Erro de Conformidade',
                text: 'Usuário não possui o Score de KYC mínimo (30 pontos) para receber repasses.',
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#4f46e5',
                customClass: {
                    popup: 'rounded-[30px] p-6',
                    confirmButton: 'px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md'
                }
            });
            return;
        }

        const composerName = txn.wallet?.user?.nome_artistico || txn.wallet?.user?.name || 'Compositor';
        const formattedAmount = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(txn.amount);

        const remainingStr = calculateTimeRemaining(txn.created_at);

        Swal.fire({
            title: 'Confirmar Efetivação?',
            html: `<div class="text-left text-sm text-slate-650 space-y-3">
                <p>Você está prestes a transferir o valor de <strong class="text-emerald-600 font-bold">${formattedAmount}</strong> do saldo em processamento para o saldo disponível do compositor <strong>${composerName}</strong>.</p>
                <div class="bg-indigo-50 border border-indigo-100 rounded-xl p-3.5 flex items-start gap-3">
                    <i class="fas fa-clock text-indigo-500 mt-0.5 text-lg"></i>
                    <div>
                        <p class="text-[13px] text-indigo-900 font-bold">Liberação Automática: <span class="text-indigo-600 font-black">${remainingStr}</span></p>
                        <p class="text-[11px] text-indigo-700/80 mt-1 leading-tight">Ao confirmar, você estará antecipando este saldo manualmente.</p>
                    </div>
                </div>
                <p class="text-xs bg-slate-50 border border-slate-100 rounded-xl p-3 text-slate-500 font-medium">Esta operação contábil no ledger é definitiva e imutável. Certifique-se de que o licenciamento é devido;</p>
                <div class="mt-4">
                    <label class="block text-xs font-black text-slate-700 mb-1">Confirme sua senha de administrador:</label>
                    <div class="relative flex items-center">
                        <input type="password" id="admin_password" class="w-full h-[46px] border border-slate-200 rounded-2xl pl-4 pr-11 text-sm font-medium text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-slate-50/50 placeholder:text-slate-400 placeholder:font-normal" placeholder="Digite sua senha...">
                        <button type="button" onclick="const p = document.getElementById('admin_password'); const i = this.querySelector('i'); if(p.type==='password'){p.type='text'; i.classList.replace('fa-eye', 'fa-eye-slash');}else{p.type='password'; i.classList.replace('fa-eye-slash', 'fa-eye');}" class="absolute right-3 text-slate-400 hover:text-indigo-600 transition-colors p-1 flex items-center justify-center">
                            <i class="fas fa-eye text-lg"></i>
                        </button>
                    </div>
                </div>
            </div>`,
            icon: 'question',
            showCancelButton: true,
            showLoaderOnConfirm: true,
            confirmButtonText: 'Sim, Efetivar',
            cancelButtonText: 'Cancelar',
            preConfirm: () => {
                const pwd = document.getElementById('admin_password').value;
                if (!pwd) {
                    Swal.showValidationMessage('A senha é obrigatória');
                    return false;
                }
                
                return new Promise((resolve) => {
                    router.post(`/admin/financeiro/efetivacao-licenciamentos/${txn.id}/efetivar`, { password: pwd }, {
                        preserveState: true,
                        preserveScroll: true,
                        onError: (errors) => {
                            Swal.showValidationMessage(errors.password || 'A senha está incorreta.');
                            resolve(false);
                        },
                        onSuccess: () => {
                            resolve(true);
                        }
                    });
                });
            },
            confirmButtonColor: '#10b981', // emerald-500
            cancelButtonColor: '#94a3b8', // slate-400
            reverseButtons: true,
            allowOutsideClick: false,
            customClass: {
                popup: 'rounded-[30px] p-8 shadow-2xl border border-slate-100',
                title: 'text-xl font-black text-slate-800',
                confirmButton: 'px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md',
                cancelButton: 'px-6 py-2.5 rounded-xl font-bold text-xs text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 uppercase tracking-wider transition-all cursor-pointer mr-3',
                validationMessage: '!bg-[#ffdfdf] !text-[red] font-bold m-0 mt-4 shadow-none before:!bg-[red] before:!rounded-[30px] before:!border-none'
            },
            buttonsStyling: false
        }).then((result) => {
            if (result.isConfirmed && result.value === true) {
                setSelectedIds(prev => prev.filter(id => id !== txn.id));
            }
        });
    };

    const handleBatchRelease = () => {
        if (selectedIds.length === 0) return;

        const invalidTxns = transactions?.data?.filter(t => selectedIds.includes(t.id) && t.wallet?.user && t.wallet.user.kyc_score < 30);
        if (invalidTxns && invalidTxns.length > 0) {
            Swal.fire({
                title: 'Erro de Conformidade',
                text: 'Um ou mais usuários selecionados não possuem o Score de KYC mínimo (30 pontos) para receber repasses.',
                icon: 'error',
                confirmButtonText: 'OK',
                confirmButtonColor: '#4f46e5',
                customClass: {
                    popup: 'rounded-[30px] p-6',
                    confirmButton: 'px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md'
                }
            });
            return;
        }

        const totalAmount = transactions?.data
            ?.filter(t => selectedIds.includes(t.id))
            ?.reduce((sum, txn) => sum + Number(txn.amount), 0) || 0;
        
        const formattedTotal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalAmount);

        Swal.fire({
            title: 'Confirmar Efetivação em Lote?',
            html: `<div class="text-left text-sm text-slate-650 space-y-3">
                <p>Você está prestes a efetivar <strong>${selectedIds.length}</strong> transações selecionadas de uma vez no valor de <strong class="text-emerald-600">${formattedTotal}</strong>.</p>
                <p class="text-xs bg-slate-50 border border-slate-100 rounded-xl p-3 text-slate-500 font-medium">Esta operação contábil no ledger é definitiva e imutável. Certifique-se de que o licenciamento é devido;</p>
                <div class="mt-4">
                    <label class="block text-xs font-black text-slate-700 mb-1">Confirme sua senha de administrador:</label>
                    <div class="relative flex items-center">
                        <input type="password" id="admin_batch_password" class="w-full h-[46px] border border-slate-200 rounded-2xl pl-4 pr-11 text-sm font-medium text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-slate-50/50 placeholder:text-slate-400 placeholder:font-normal" placeholder="Digite sua senha...">
                        <button type="button" onclick="const p = document.getElementById('admin_batch_password'); const i = this.querySelector('i'); if(p.type==='password'){p.type='text'; i.classList.replace('fa-eye', 'fa-eye-slash');}else{p.type='password'; i.classList.replace('fa-eye-slash', 'fa-eye');}" class="absolute right-3 text-slate-400 hover:text-indigo-600 transition-colors p-1 flex items-center justify-center">
                            <i class="fas fa-eye text-lg"></i>
                        </button>
                    </div>
                </div>
            </div>`,
            icon: 'question',
            showCancelButton: true,
            showLoaderOnConfirm: true,
            confirmButtonText: 'Sim, Efetivar Lote',
            cancelButtonText: 'Cancelar',
            preConfirm: () => {
                const pwd = document.getElementById('admin_batch_password').value;
                if (!pwd) {
                    Swal.showValidationMessage('A senha é obrigatória');
                    return false;
                }
                
                return new Promise((resolve) => {
                    router.post(`/admin/financeiro/efetivacao-licenciamentos/batch-release`, { ids: selectedIds, password: pwd }, {
                        preserveState: true,
                        preserveScroll: true,
                        onError: (errors) => {
                            Swal.showValidationMessage(errors.password || 'A senha está incorreta.');
                            resolve(false);
                        },
                        onSuccess: () => {
                            resolve(true);
                        }
                    });
                });
            },
            confirmButtonColor: '#10b981',
            cancelButtonColor: '#94a3b8',
            reverseButtons: true,
            allowOutsideClick: false,
            customClass: {
                popup: 'rounded-[30px] p-8 shadow-2xl border border-slate-100',
                title: 'text-xl font-black text-slate-800',
                confirmButton: 'px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md',
                cancelButton: 'px-6 py-2.5 rounded-xl font-bold text-xs text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 uppercase tracking-wider transition-all cursor-pointer mr-3',
                validationMessage: '!bg-[#ffdfdf] !text-[red] font-bold m-0 mt-4 shadow-none before:!bg-[red] before:!rounded-[30px] before:!border-none'
            },
            buttonsStyling: false
        }).then((result) => {
            if (result.isConfirmed && result.value === true) {
                setSelectedIds([]);
            }
        });
    };

    const toggleSelectAll = (e) => {
        if (e.target.checked) {
            const allIds = transactions?.data?.map(t => t.id) || [];
            setSelectedIds(allIds);
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelect = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(i => i !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const selectedTotalAmount = transactions?.data
        ?.filter(t => selectedIds.includes(t.id))
        ?.reduce((sum, txn) => sum + Number(txn.amount), 0) || 0;
    
    const formattedSelectedTotal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(selectedTotalAmount);

    return (
        <AuthenticatedLayout header="Efetivar Saldo">
            <Head title="Efetivar Saldo (Licenciamentos)" />
            

            <div className="space-y-6 max-w-7xl mx-auto py-4">
                {/* Filter and Search Box */}
                <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
                    
                    <div className="flex items-center gap-2 mb-2">
                        <i className="fas fa-filter text-indigo-600 text-sm"></i>
                        <h3 className="font-black text-slate-800 text-xs uppercase tracking-widest">Filtros de Busca</h3>
                    </div>
                    
                    <form onSubmit={handleSearch} className="flex flex-col gap-4 w-full">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">De:</label>
                                <input 
                                    type="date" 
                                    value={startDate} 
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Até:</label>
                                <input 
                                    type="date" 
                                    value={endDate} 
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Categoria:</label>
                                <select 
                                    value={filterCategory} 
                                    onChange={(e) => setFilterCategory(e.target.value)}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                >
                                    <option value="all">Todas</option>
                                    <option value="lucky_unlock">Roleta</option>
                                    <option value="license">Licenciamento</option>
                                    <option value="audition">Audição</option>
                                    <option value="credits">Compra de Créditos</option>
                                    <option value="referral_bonus">Bônus de Indicação</option>
                                    <option value="other">Outros</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row md:items-center gap-4 mt-2">
                            <div className="relative flex-1">
                                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                                    <Search className="w-4 h-4" />
                                </span>
                                <input
                                    type="text"
                                    placeholder="Buscar por ID, nome do compositor ou e-mail..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full h-[46px] border border-slate-200 rounded-2xl pl-10 pr-10 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-slate-50/50"
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={handleClearSearch}
                                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <button
                                type="submit"
                                className="h-[46px] px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg transition-all active:scale-95 cursor-pointer shrink-0"
                            >
                                Filtrar Resultados
                            </button>
                        </div>
                    </form>
                </div>

                {selectedIds.length > 0 && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex items-center justify-between shadow-sm animate-fade-in">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-sm">
                                {selectedIds.length}
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-bold text-indigo-900">
                                    {selectedIds.length === 1 ? 'Transação selecionada' : 'Transações selecionadas'}
                                </span>
                                <span className="text-[11px] text-indigo-600/80 font-bold mt-0.5">
                                    Total a efetivar: <span className="text-indigo-700 font-black">{formattedSelectedTotal}</span>
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleBatchRelease}
                            disabled={isProcessing}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-md flex items-center gap-2"
                        >
                            <CheckCircle className="w-4 h-4" />
                            Efetivar Selecionados
                        </button>
                    </div>
                )}

                {/* Transactions Table Card */}
                <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-slate-450 font-black uppercase tracking-widest text-[9px]">
                                    <th className="px-6 py-4 w-[40px]">
                                        <input 
                                            type="checkbox" 
                                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                            onChange={toggleSelectAll}
                                            checked={transactions?.data?.length > 0 && selectedIds.length === transactions.data.length}
                                        />
                                    </th>
                                    <th className="px-6 py-4 w-[110px]">Transação</th>
                                    <th className="px-6 py-4">Compositor</th>
                                    <th className="px-6 py-4">Licenciamento / Obras</th>
                                    <th className="px-6 py-4 text-right">Valor Repasse</th>
                                    <th className="px-6 py-4 text-center">Prazo Liberação</th>
                                    <th className="px-6 py-4 text-center">Data Criação</th>
                                    <th className="px-6 py-4 text-center w-[160px]">Ação</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                                {transactions?.data?.length > 0 ? (
                                    transactions.data.map((txn) => {
                                        const composerName = txn.wallet?.user?.nome_artistico || txn.wallet?.user?.name || 'Compositor';
                                        const email = txn.wallet?.user?.email || '';
                                        const amountFormatted = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(txn.amount);
                                        const dateFormatted = txn.created_at ? new Date(txn.created_at).toLocaleString('pt-BR', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        }) : '-';

                                        return (
                                            <tr key={txn.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(txn.id) ? 'bg-indigo-50/30' : ''}`}>
                                                <td className="px-6 py-4">
                                                    <input 
                                                        type="checkbox" 
                                                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                        checked={selectedIds.includes(txn.id)}
                                                        onChange={() => toggleSelect(txn.id)}
                                                    />
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="font-mono bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg text-[10px] font-bold">
                                                        #{txn.id}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-500 shadow-sm shrink-0">
                                                            {txn.wallet?.user?.photo_url ? (
                                                                <img src={txn.wallet.user.photo_url} alt="" className="w-full h-full object-cover rounded-full" />
                                                            ) : (
                                                                <User className="w-4 h-4" />
                                                            )}
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <Link 
                                                                href={`/admin/usuarios/${txn.wallet?.user_id}/edit`}
                                                                className="text-slate-800 hover:text-indigo-600 font-black leading-tight transition-colors"
                                                            >
                                                                {composerName}
                                                            </Link>
                                                            <span className="text-[10px] text-slate-400 font-medium mt-0.5">{email}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col gap-0.5">
                                                        <span 
                                                            className="text-slate-700 truncate max-w-[280px]" 
                                                            title={txn.music_titles?.join(', ')}
                                                        >
                                                            {txn.music_titles?.length > 0 ? (
                                                                txn.music_titles.join(', ')
                                                            ) : (
                                                                <span className="text-slate-400 italic">Nenhuma música listada</span>
                                                            )}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 font-mono">
                                                            Ref: <span className="font-semibold text-slate-500">{txn.payment_ref || 'Lote avulso'}</span>
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className="text-emerald-600 font-black text-sm">
                                                        {amountFormatted}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="text-indigo-600 font-bold text-xs bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100/50 block whitespace-nowrap">
                                                        {calculateTimeRemaining(txn.created_at)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center text-slate-450 font-normal">
                                                    {dateFormatted}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleReleasePayout(txn)}
                                                        disabled={isProcessing}
                                                        className="bg-emerald-50 hover:bg-emerald-600 text-emerald-600 hover:text-white border border-emerald-100 px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 mx-auto"
                                                    >
                                                        <CheckCircle className="w-3.5 h-3.5" />
                                                        Efetivar
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-16 text-center text-slate-400">
                                            <div className="w-16 h-16 bg-slate-50 border border-slate-100 rounded-full flex items-center justify-center text-slate-350 mx-auto mb-4">
                                                <AlertCircle className="w-8 h-8" />
                                            </div>
                                            <h4 className="font-black text-slate-700 text-sm">Nenhum repasse pendente</h4>
                                            <p className="text-slate-400 font-medium text-xs mt-1 max-w-sm mx-auto">
                                                Não há splits contábeis de licenciamentos em processamento no momento ou a busca não retornou resultados.
                                            </p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Links */}
                    {transactions?.links && transactions.links.length > 3 && (
                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-center gap-1.5">
                            {transactions.links.map((link) => (
                                <Link
                                    key={link.label}
                                    href={link.url || '#'}
                                    disabled={!link.url}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`h-[34px] px-3.5 rounded-lg flex items-center justify-center text-xs font-bold transition-all border ${
                                        link.active
                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                        : link.url
                                            ? 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                                            : 'bg-slate-100 text-slate-350 border-slate-200/50 cursor-not-allowed'
                                    }`}
                                    preserveScroll
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
