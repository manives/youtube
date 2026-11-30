import React, { useState, useEffect } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import Swal from 'sweetalert2';
import {
    Ticket,
    Tag,
    Plus,
    Sparkles,
    Search,
    Filter,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Clock,
    Copy,
    Check,
    Trash2,
    Power,
    Layers,
    Eye,
    RefreshCw,
    SlidersHorizontal,
    Calendar,
    DollarSign,
    Percent,
    ShoppingBag,
    Info,
    ExternalLink,
    X,
    ClipboardCheck
} from 'lucide-react';

export default function CouponsIndex({
    auth,
    coupons = { data: [], links: [] },
    kpis = { total: 0, ativos: 0, utilizados: 0, inativos: 0, expirados: 0 },
    filters = {},
    recentGenerated = [],
}) {
    // Estado de filtros
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [tipoFilter, setTipoFilter] = useState(filters.tipo || 'all');
    const [perPage, setPerPage] = useState(filters.per_page || 25);
    const [sortField, setSortField] = useState(filters.sort_field || 'created_at');
    const [sortDirection, setSortDirection] = useState(filters.sort_direction || 'desc');

    // Estado de seleção em lote
    const [selectedIds, setSelectedIds] = useState([]);
    const [copiedCode, setCopiedCode] = useState(null);

    // Modais
    const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
    const [isSingleModalOpen, setIsSingleModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedCoupon, setSelectedCoupon] = useState(null);
    const [isSuccessBatchModalOpen, setIsSuccessBatchModalOpen] = useState(false);
    const [latestGeneratedCodes, setLatestGeneratedCodes] = useState(recentGenerated || []);

    // Abrir modal de cupons recém-gerados se houver
    useEffect(() => {
        if (recentGenerated && recentGenerated.length > 0) {
            setLatestGeneratedCodes(recentGenerated);
            setIsSuccessBatchModalOpen(true);
        }
    }, [recentGenerated]);

    // Formulário de Geração em Lote
    const batchForm = useForm({
        quantidade: 10,
        tipo: 'percentual',
        percentual: 10,
        valor: 10.00,
        data_validade: '',
    });

    // Formulário de Criação Individual
    const singleForm = useForm({
        codigo: '',
        tipo: 'percentual',
        percentual: 10,
        valor: 10.00,
        data_validade: '',
        ativo: true,
    });

    // Submissão dos filtros para a URL
    const applyFilters = (newParams = {}) => {
        const query = {
            search: newParams.search !== undefined ? newParams.search : search,
            status: newParams.status !== undefined ? newParams.status : statusFilter,
            tipo: newParams.tipo !== undefined ? newParams.tipo : tipoFilter,
            per_page: newParams.per_page !== undefined ? newParams.per_page : perPage,
            sort_field: newParams.sort_field !== undefined ? newParams.sort_field : sortField,
            sort_direction: newParams.sort_direction !== undefined ? newParams.sort_direction : sortDirection,
        };

        router.get(route('admin.cupons.index'), query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const handleClearFilters = () => {
        setSearch('');
        setStatusFilter('all');
        setTipoFilter('all');
        router.get(route('admin.cupons.index'), {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    // Alternar ordenação
    const handleSort = (field) => {
        const newDirection = sortField === field && sortDirection === 'asc' ? 'desc' : 'asc';
        setSortField(field);
        setSortDirection(newDirection);
        applyFilters({ sort_field: field, sort_direction: newDirection });
    };

    // Seleção em lote
    const handleSelectAll = (e) => {
        if (e.target.checked) {
            const allIds = coupons.data.map((c) => c.id);
            setSelectedIds(allIds);
        } else {
            setSelectedIds([]);
        }
    };

    const handleToggleSelect = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const isCouponUsed = (coupon) => Boolean(coupon?.utilizado_em) || coupon?.status === 'used';

    // Copiar código individual
    const handleCopyCode = (codigo) => {
        navigator.clipboard.writeText(codigo);
        setCopiedCode(codigo);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    // Copiar códigos selecionados em lote (ignorando cupons já utilizados)
    const handleCopySelectedCodes = () => {
        const selectedCoupons = coupons.data.filter(
            (c) => selectedIds.includes(c.id) && !isCouponUsed(c)
        );
        if (selectedCoupons.length === 0) return;

        const codesText = selectedCoupons.map((c) => c.codigo).join('\n');
        navigator.clipboard.writeText(codesText);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `${selectedCoupons.length} código(s) copiado(s)!`,
            showConfirmButton: false,
            timer: 2500,
        });
    };

    // Invalidação individual (toggle status)
    const handleToggleCoupon = (coupon) => {
        if (coupon.utilizado_em) {
            Swal.fire({
                icon: 'warning',
                title: 'Cupom já Utilizado',
                text: 'Este cupom já foi utilizado em um pagamento e não pode ter seu status alterado.',
                confirmButtonColor: '#4f46e5',
            });
            return;
        }

        const actionText = coupon.ativo ? 'inativar' : 'ativar';
        Swal.fire({
            title: `Deseja ${actionText} o cupom?`,
            text: `Código: ${coupon.codigo}`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: coupon.ativo ? '#ef4444' : '#10b981',
            cancelButtonColor: '#64748b',
            confirmButtonText: `Sim, ${actionText}!`,
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('admin.cupons.toggle', coupon.id), {}, {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            toast: true,
                            position: 'top-end',
                            icon: 'success',
                            title: `Cupom ${actionText === 'inativar' ? 'inativado' : 'ativado'} com sucesso!`,
                            showConfirmButton: false,
                            timer: 2000,
                        });
                    },
                });
            }
        });
    };

    // Inativação em lote
    const handleBatchInactivate = () => {
        if (selectedIds.length === 0) return;

        Swal.fire({
            title: 'Inativar cupons selecionados?',
            text: `Você está prestes a inativar ${selectedIds.length} cupom(ns). Cupons já utilizados não serão alterados.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, inativar selecionados!',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(
                    route('admin.cupons.batch-inactivate'),
                    { ids: selectedIds },
                    {
                        preserveScroll: true,
                        onSuccess: () => {
                            setSelectedIds([]);
                            Swal.fire({
                                icon: 'success',
                                title: 'Cupons Inativados!',
                                text: 'Os cupons selecionados foram desativados com sucesso.',
                                confirmButtonColor: '#4f46e5',
                            });
                        },
                    }
                );
            }
        });
    };

    // Ativação em lote
    const handleBatchActivate = () => {
        if (selectedIds.length === 0) return;

        Swal.fire({
            title: 'Ativar cupons selecionados?',
            text: `Você está prestes a ativar ${selectedIds.length} cupom(ns). Cupons já utilizados permanecerão como utilizados.`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#10b981',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, ativar selecionados!',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(
                    route('admin.cupons.batch-activate'),
                    { ids: selectedIds },
                    {
                        preserveScroll: true,
                        onSuccess: () => {
                            setSelectedIds([]);
                            Swal.fire({
                                icon: 'success',
                                title: 'Cupons Ativados!',
                                text: 'Os cupons selecionados foram ativados com sucesso.',
                                confirmButtonColor: '#4f46e5',
                            });
                        },
                    }
                );
            }
        });
    };

    // Exclusão individual
    const handleDeleteCoupon = (coupon) => {
        if (coupon.utilizado_em) {
            Swal.fire({
                icon: 'error',
                title: 'Não é possível excluir',
                text: 'Cupons já utilizados não podem ser excluídos para manter o histórico financeiro.',
                confirmButtonColor: '#4f46e5',
            });
            return;
        }

        Swal.fire({
            title: 'Excluir este cupom?',
            text: `O cupom ${coupon.codigo} será removido definitivamente.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir!',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('admin.cupons.destroy', coupon.id), {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            toast: true,
                            position: 'top-end',
                            icon: 'success',
                            title: 'Cupom excluído com sucesso!',
                            showConfirmButton: false,
                            timer: 2000,
                        });
                    },
                });
            }
        });
    };

    // Exclusão em lote
    const handleBatchDelete = () => {
        if (selectedIds.length === 0) return;

        Swal.fire({
            title: 'Excluir cupons não utilizados?',
            text: `Serão excluídos os cupons selecionados que ainda não foram utilizados (${selectedIds.length} selecionados).`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir não utilizados!',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(
                    route('admin.cupons.batch-destroy'),
                    { ids: selectedIds },
                    {
                        preserveScroll: true,
                        onSuccess: () => {
                            setSelectedIds([]);
                            Swal.fire({
                                icon: 'success',
                                title: 'Excluídos!',
                                text: 'Cupons não utilizados foram excluídos com sucesso.',
                                confirmButtonColor: '#4f46e5',
                            });
                        },
                    }
                );
            }
        });
    };

    // Submissão da Geração em Lote
    const handleBatchSubmit = (e) => {
        e.preventDefault();
        batchForm.post(route('admin.cupons.generate-batch'), {
            preserveScroll: true,
            onSuccess: () => {
                setIsBatchModalOpen(false);
                batchForm.reset();
            },
        });
    };

    // Submissão da Criação Individual
    const handleSingleSubmit = (e) => {
        e.preventDefault();
        singleForm.post(route('admin.cupons.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setIsSingleModalOpen(false);
                singleForm.reset();
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Cupom criado com sucesso!',
                    showConfirmButton: false,
                    timer: 2500,
                });
            },
        });
    };

    // Formatação de data
    const formatDate = (dateString, includeTime = false) => {
        if (!dateString) return '-';
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return '-';
            return new Intl.DateTimeFormat('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
            }).format(date);
        } catch {
            return '-';
        }
    };

    // Badge visual de status
    const renderStatusBadge = (coupon) => {
        switch (coupon.status) {
            case 'used':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        <ShoppingBag className="w-3 h-3" />
                        Utilizado
                    </span>
                );
            case 'reserved':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock className="w-3 h-3 animate-spin" />
                        Reservado
                    </span>
                );
            case 'expired':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                        <AlertTriangle className="w-3 h-3" />
                        Expirado
                    </span>
                );
            case 'inactive':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircle className="w-3 h-3" />
                        Inativo
                    </span>
                );
            case 'active':
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Ativo
                    </span>
                );
        }
    };

    const isAllSelected = coupons.data.length > 0 && selectedIds.length === coupons.data.length;
    const hasCopyableSelected = coupons.data.some(
        (c) => selectedIds.includes(c.id) && !isCouponUsed(c)
    );

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Gestão de Cupons"
            headerSubtitle="Gerencie, pesquise, gere cupons em lote e invalide cupons promocionais da plataforma."
            headerActions={
                <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                        onClick={() => setIsSingleModalOpen(true)}
                        className="px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider shadow-xs active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5 text-slate-500" />
                        <span>Novo Cupom</span>
                    </button>

                    <button
                        onClick={() => setIsBatchModalOpen(true)}
                        className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                        <span>Gerar em Lote</span>
                    </button>
                </div>
            }
        >
            <Head title="Gestão de Cupons de Desconto - Admin" />

            <div className="space-y-6">
                {/* 1. KPIs */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl shrink-0">
                            <Ticket className="w-6 h-6" />
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Total de Cupons</span>
                            <span className="text-2xl font-black text-slate-800">{kpis.total || 0}</span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0">
                            <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Cupons Ativos</span>
                            <span className="text-2xl font-black text-emerald-600">{kpis.ativos || 0}</span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl shrink-0">
                            <ShoppingBag className="w-6 h-6" />
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Utilizados</span>
                            <span className="text-2xl font-black text-blue-600">{kpis.utilizados || 0}</span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-xl shrink-0">
                            <XCircle className="w-6 h-6" />
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Inativos / Expirados</span>
                            <span className="text-2xl font-black text-slate-700">{(kpis.inativos || 0) + (kpis.expirados || 0)}</span>
                        </div>
                    </div>
                </div>

                {/* 2. Barra de Filtros e Busca */}
                <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-100 shadow-xs space-y-4">
                    <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                        {/* Campo de Busca */}
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Pesquisar por código (ex: CT...) ou dados de quem utilizou..."
                                className="w-full pl-11 pr-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                            />
                        </div>

                        {/* Filtro de Status */}
                        <div className="w-full md:w-44">
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    applyFilters({ status: e.target.value });
                                }}
                                className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                            >
                                <option value="all">Todos os Status</option>
                                <option value="active">Ativos (Disponíveis)</option>
                                <option value="used">Utilizados</option>
                                <option value="reserved">Reservados</option>
                                <option value="inactive">Inativos</option>
                                <option value="expired">Expirados</option>
                            </select>
                        </div>

                        {/* Filtro de Tipo */}
                        <div className="w-full md:w-40">
                            <select
                                value={tipoFilter}
                                onChange={(e) => {
                                    setTipoFilter(e.target.value);
                                    applyFilters({ tipo: e.target.value });
                                }}
                                className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                            >
                                <option value="all">Todos os Tipos</option>
                                <option value="percentual">Percentual (%)</option>
                                <option value="valor_fixo">Valor Fixo (R$)</option>
                            </select>
                        </div>

                        {/* Itens por página */}
                        <div className="w-full md:w-28">
                            <select
                                value={perPage}
                                onChange={(e) => {
                                    setPerPage(Number(e.target.value));
                                    applyFilters({ per_page: Number(e.target.value) });
                                }}
                                className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                            >
                                <option value={15}>15 itens</option>
                                <option value={25}>25 itens</option>
                                <option value={50}>50 itens</option>
                                <option value={100}>100 itens</option>
                            </select>
                        </div>

                        {/* Botão Buscar */}
                        <button
                            type="submit"
                            className="px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all shadow-xs active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                            <Search className="w-3.5 h-3.5" />
                            <span>Filtrar</span>
                        </button>

                        {/* Botão Limpar */}
                        {(search || statusFilter !== 'all' || tipoFilter !== 'all') && (
                            <button
                                type="button"
                                onClick={handleClearFilters}
                                className="px-3 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1 cursor-pointer shrink-0"
                                title="Limpar Filtros"
                            >
                                <X className="w-3.5 h-3.5" />
                                <span>Limpar</span>
                            </button>
                        )}
                    </form>

                    {/* 3. Barra de Ações em Lote (Sticky/Condicional) */}
                    {selectedIds.length > 0 && (
                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    {selectedIds.length} selecionado(s)
                                </span>
                                <span className="text-xs text-slate-400">Ações disponíveis para a seleção:</span>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                                {hasCopyableSelected && (
                                    <button
                                        onClick={handleCopySelectedCodes}
                                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                        title="Copiar lista de códigos selecionados não utilizados"
                                    >
                                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                                        <span>Copiar Códigos</span>
                                    </button>
                                )}

                                <button
                                    onClick={handleBatchInactivate}
                                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                    title="Inativar cupons selecionados"
                                >
                                    <Power className="w-3.5 h-3.5 text-rose-600" />
                                    <span>Inativar Selecionados</span>
                                </button>

                                <button
                                    onClick={handleBatchActivate}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                    title="Ativar cupons selecionados"
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Ativar Selecionados</span>
                                </button>

                                <button
                                    onClick={handleBatchDelete}
                                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                    title="Excluir cupons não utilizados"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Excluir Não Usados</span>
                                </button>

                                <button
                                    onClick={() => setSelectedIds([])}
                                    className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-600 transition-colors font-medium cursor-pointer"
                                >
                                    Desmarcar
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* 4. Tabela de Cupons */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-black uppercase tracking-wider text-slate-500">
                                    <th className="py-4 pl-6 pr-3 w-10">
                                        <input
                                            type="checkbox"
                                            checked={isAllSelected}
                                            onChange={handleSelectAll}
                                            className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                        />
                                    </th>
                                    <th
                                        onClick={() => handleSort('codigo')}
                                        className="py-4 px-4 cursor-pointer hover:text-indigo-600 transition-colors select-none"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <span>Código</span>
                                            <SlidersHorizontal className="w-3 h-3 opacity-40" />
                                        </div>
                                    </th>
                                    <th
                                        onClick={() => handleSort('percentual_desconto')}
                                        className="py-4 px-4 cursor-pointer hover:text-indigo-600 transition-colors select-none"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <span>Desconto</span>
                                            <SlidersHorizontal className="w-3 h-3 opacity-40" />
                                        </div>
                                    </th>
                                    <th
                                        onClick={() => handleSort('ativo')}
                                        className="py-4 px-4 cursor-pointer hover:text-indigo-600 transition-colors select-none"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <span>Status</span>
                                            <SlidersHorizontal className="w-3 h-3 opacity-40" />
                                        </div>
                                    </th>
                                    <th
                                        onClick={() => handleSort('data_validade')}
                                        className="py-4 px-4 cursor-pointer hover:text-indigo-600 transition-colors select-none"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <span>Validade</span>
                                            <SlidersHorizontal className="w-3 h-3 opacity-40" />
                                        </div>
                                    </th>
                                    <th
                                        onClick={() => handleSort('utilizado_em')}
                                        className="py-4 px-4 cursor-pointer hover:text-indigo-600 transition-colors select-none"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <span>Utilização</span>
                                            <SlidersHorizontal className="w-3 h-3 opacity-40" />
                                        </div>
                                    </th>
                                    <th
                                        onClick={() => handleSort('created_at')}
                                        className="py-4 px-4 cursor-pointer hover:text-indigo-600 transition-colors select-none"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <span>Criado em</span>
                                            <SlidersHorizontal className="w-3 h-3 opacity-40" />
                                        </div>
                                    </th>
                                    <th className="py-4 px-6 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                                {coupons.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center text-slate-400">
                                            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                                                <Ticket className="w-8 h-8 opacity-40" />
                                            </div>
                                            <p className="text-sm font-bold text-slate-600">Nenhum cupom encontrado</p>
                                            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                                                Ajuste os filtros de pesquisa ou crie novos cupons utilizando os botões de ação acima.
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    coupons.data.map((coupon) => {
                                        const isSelected = selectedIds.includes(coupon.id);
                                        const isCopied = copiedCode === coupon.codigo;
                                        const isUsed = isCouponUsed(coupon);

                                        return (
                                            <tr
                                                key={coupon.id}
                                                className={`transition-colors ${
                                                    isSelected ? 'bg-indigo-50/40' : 'hover:bg-slate-50/60'
                                                }`}
                                            >
                                                {/* Checkbox */}
                                                <td className="py-3.5 pl-6 pr-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleToggleSelect(coupon.id)}
                                                        className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                    />
                                                </td>

                                                {/* Código com botão copiar */}
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-black text-sm text-slate-900 tracking-wider">
                                                            {coupon.codigo}
                                                        </span>
                                                        {!isUsed && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopyCode(coupon.codigo)}
                                                                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                                                                    isCopied
                                                                        ? 'bg-emerald-500 text-white shadow-xs'
                                                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700'
                                                                }`}
                                                                title="Copiar código"
                                                            >
                                                                {isCopied ? (
                                                                    <Check className="w-3.5 h-3.5" />
                                                                ) : (
                                                                    <Copy className="w-3.5 h-3.5" />
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Desconto */}
                                                <td className="py-3.5 px-4">
                                                    {coupon.tipo_desconto === 'percentual' ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                                                            <Percent className="w-3 h-3" />
                                                            {coupon.formatted_discount} OFF
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                                                            <DollarSign className="w-3 h-3" />
                                                            {coupon.formatted_discount} OFF
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Status */}
                                                <td className="py-3.5 px-4">
                                                    {renderStatusBadge(coupon)}
                                                </td>

                                                {/* Validade */}
                                                <td className="py-3.5 px-4 text-slate-600">
                                                    {coupon.data_validade ? (
                                                        <span className="flex items-center gap-1.5 text-xs">
                                                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                                            {formatDate(coupon.data_validade)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400 text-xs italic">Sem validade</span>
                                                    )}
                                                </td>

                                                {/* Utilização */}
                                                <td className="py-3.5 px-4">
                                                    {coupon.utilizado_em ? (
                                                        <div>
                                                            <div className="font-semibold text-slate-800 flex items-center gap-1">
                                                                <ShoppingBag className="w-3 h-3 text-blue-500" />
                                                                {formatDate(coupon.utilizado_em, true)}
                                                            </div>
                                                            {coupon.payment && (
                                                                <div className="text-[11px] text-slate-400 truncate max-w-[150px]">
                                                                    {coupon.payment.customer_name || coupon.payment.customer_email || `Pagamento #${coupon.payment.id}`}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : coupon.reservado_ate ? (
                                                        <div className="text-amber-600 text-xs flex items-center gap-1">
                                                            <Clock className="w-3 h-3" />
                                                            Reservado até {formatDate(coupon.reservado_ate, true)}
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400 text-xs">-</span>
                                                    )}
                                                </td>

                                                {/* Criado em */}
                                                <td className="py-3.5 px-4 text-slate-500 text-xs">
                                                    {formatDate(coupon.created_at, true)}
                                                </td>

                                                {/* Ações */}
                                                <td className="py-3.5 px-6 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {/* Botão Ver Detalhes */}
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedCoupon(coupon);
                                                                setIsDetailModalOpen(true);
                                                            }}
                                                            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer"
                                                            title="Ver detalhes"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>

                                                        {/* Botão Toggle Status */}
                                                        {!coupon.utilizado_em && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleCoupon(coupon)}
                                                                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                                                                    coupon.ativo
                                                                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-600'
                                                                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600'
                                                                }`}
                                                                title={coupon.ativo ? 'Inativar cupom' : 'Ativar cupom'}
                                                            >
                                                                <Power className="w-4 h-4" />
                                                            </button>
                                                        )}

                                                        {/* Botão Excluir */}
                                                        {!coupon.utilizado_em && !coupon.payment_id && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteCoupon(coupon)}
                                                                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-all cursor-pointer"
                                                                title="Excluir cupom"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginação */}
                    <DataTablePagination pagination={coupons} />
                </div>
            </div>

            {/* ================= MODAL: GERAÇÃO EM LOTE ================= */}
            {isBatchModalOpen && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100">
                        <ModalHeader
                            title="Gerar Cupons em Lote"
                            subtitle="Crie múltiplos cupons com códigos únicos e seguros."
                            icon={Sparkles}
                            iconBgColor="bg-indigo-50"
                            iconTextColor="text-indigo-600"
                            onClose={() => setIsBatchModalOpen(false)}
                        />

                        <form onSubmit={handleBatchSubmit} className="p-6 space-y-5">
                            {/* Quantidade */}
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                    Quantidade de Cupons a Gerar
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        min="1"
                                        max="1000"
                                        value={batchForm.data.quantidade}
                                        onChange={(e) => batchForm.setData('quantidade', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-black text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                                        required
                                    />
                                    <div className="flex gap-1 shrink-0">
                                        {[10, 25, 50, 100].map((qty) => (
                                            <button
                                                key={qty}
                                                type="button"
                                                onClick={() => batchForm.setData('quantidade', qty)}
                                                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                                    Number(batchForm.data.quantidade) === qty
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                                }`}
                                            >
                                                +{qty}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                {batchForm.errors.quantidade && (
                                    <p className="text-rose-500 text-xs mt-1 font-semibold">{batchForm.errors.quantidade}</p>
                                )}
                            </div>

                            {/* Tipo de Desconto */}
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                    Tipo de Desconto
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => batchForm.setData('tipo', 'percentual')}
                                        className={`p-3.5 rounded-2xl border-2 flex items-center justify-center gap-2.5 font-bold text-xs transition-all cursor-pointer ${
                                            batchForm.data.tipo === 'percentual'
                                                ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 shadow-xs'
                                                : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-600'
                                        }`}
                                    >
                                        <Percent className="w-4 h-4" />
                                        <span>Percentual (%)</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => batchForm.setData('tipo', 'valor_fixo')}
                                        className={`p-3.5 rounded-2xl border-2 flex items-center justify-center gap-2.5 font-bold text-xs transition-all cursor-pointer ${
                                            batchForm.data.tipo === 'valor_fixo'
                                                ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 shadow-xs'
                                                : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-600'
                                        }`}
                                    >
                                        <DollarSign className="w-4 h-4" />
                                        <span>Valor Fixo (R$)</span>
                                    </button>
                                </div>
                            </div>

                            {/* Valor ou Percentual */}
                            {batchForm.data.tipo === 'percentual' ? (
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                        Percentual de Desconto (%)
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            max="100"
                                            value={batchForm.data.percentual}
                                            onChange={(e) => batchForm.setData('percentual', e.target.value)}
                                            className="w-full px-4 py-2.5 pr-10 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-black text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                                            required
                                        />
                                        <Percent className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
                                    </div>
                                    <div className="flex gap-1.5 mt-2">
                                        {[10, 15, 20, 50, 100].map((pct) => (
                                            <button
                                                key={pct}
                                                type="button"
                                                onClick={() => batchForm.setData('percentual', pct)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                                    Number(batchForm.data.percentual) === pct
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                                }`}
                                            >
                                                {pct}%
                                            </button>
                                        ))}
                                    </div>
                                    {batchForm.errors.percentual && (
                                        <p className="text-rose-500 text-xs mt-1 font-semibold">{batchForm.errors.percentual}</p>
                                    )}
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                        Valor em Reais (R$)
                                    </label>
                                    <div className="relative">
                                        <span className="text-slate-400 font-bold text-xs absolute left-4 top-1/2 -translate-y-1/2">
                                            R$
                                        </span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            value={batchForm.data.valor}
                                            onChange={(e) => batchForm.setData('valor', e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-black text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                                            required
                                        />
                                    </div>
                                    <div className="flex gap-1.5 mt-2">
                                        {[10, 25, 50, 100].map((v) => (
                                            <button
                                                key={v}
                                                type="button"
                                                onClick={() => batchForm.setData('valor', v)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                                    Number(batchForm.data.valor) === v
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                                }`}
                                            >
                                                R$ {v}
                                            </button>
                                        ))}
                                    </div>
                                    {batchForm.errors.valor && (
                                        <p className="text-rose-500 text-xs mt-1 font-semibold">{batchForm.errors.valor}</p>
                                    )}
                                </div>
                            )}

                            {/* Data de Validade */}
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                    Data de Validade (Opcional)
                                </label>
                                <input
                                    type="date"
                                    min={new Date().toISOString().split('T')[0]}
                                    value={batchForm.data.data_validade}
                                    onChange={(e) => batchForm.setData('data_validade', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                                />
                                <div className="flex gap-1.5 mt-2">
                                    {[
                                        { label: '+30 dias', days: 30 },
                                        { label: '+90 dias', days: 90 },
                                        { label: '+1 ano', days: 365 },
                                    ].map((opt) => (
                                        <button
                                            key={opt.days}
                                            type="button"
                                            onClick={() => {
                                                const d = new Date();
                                                d.setDate(d.getDate() + opt.days);
                                                batchForm.setData('data_validade', d.toISOString().split('T')[0]);
                                            }}
                                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                    {batchForm.data.data_validade && (
                                        <button
                                            type="button"
                                            onClick={() => batchForm.setData('data_validade', '')}
                                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 transition-all cursor-pointer"
                                        >
                                            Limpar
                                        </button>
                                    )}
                                </div>
                                {batchForm.errors.data_validade && (
                                    <p className="text-rose-500 text-xs mt-1 font-semibold">{batchForm.errors.data_validade}</p>
                                )}
                            </div>

                            {/* Resumo Dinâmico */}
                            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900 flex items-start gap-3">
                                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                                <div>
                                    <span className="font-bold block">Resumo do Lote:</span>
                                    Serão gerados <span className="font-black">{batchForm.data.quantidade || 0}</span> cupom(ns) com{' '}
                                    <span className="font-black">
                                        {batchForm.data.tipo === 'percentual'
                                            ? `${batchForm.data.percentual}% de desconto`
                                            : `R$ ${Number(batchForm.data.valor || 0).toFixed(2)} de desconto`}
                                    </span>
                                    {batchForm.data.data_validade
                                        ? ` válidos até ${formatDate(batchForm.data.data_validade)}.`
                                        : ' sem data limite de validade.'}
                                </div>
                            </div>

                            {/* Ações do Modal */}
                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsBatchModalOpen(false)}
                                    className="px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={batchForm.processing}
                                    className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    {batchForm.processing ? (
                                        <>
                                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                            <span>Gerando...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                                            <span>Confirmar e Gerar</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================= MODAL: NOVO CUPOM AVULSO ================= */}
            {isSingleModalOpen && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100">
                        <ModalHeader
                            title="Novo Cupom Avulso"
                            subtitle="Crie um cupom individual customizado ou com código automático."
                            icon={Plus}
                            iconBgColor="bg-slate-100"
                            iconTextColor="text-slate-700"
                            onClose={() => setIsSingleModalOpen(false)}
                        />

                        <form onSubmit={handleSingleSubmit} className="p-6 space-y-4">
                            {/* Código Customizado (Opcional) */}
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                    Código do Cupom (Deixe em branco para gerar automático)
                                </label>
                                <input
                                    type="text"
                                    placeholder="Ex: PROMO2026, VIP100, etc."
                                    value={singleForm.data.codigo}
                                    onChange={(e) => singleForm.setData('codigo', e.target.value.toUpperCase())}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-mono font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                                />
                                {singleForm.errors.codigo && (
                                    <p className="text-rose-500 text-xs mt-1 font-semibold">{singleForm.errors.codigo}</p>
                                )}
                            </div>

                            {/* Tipo de Desconto */}
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                    Tipo de Desconto
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => singleForm.setData('tipo', 'percentual')}
                                        className={`p-3 rounded-2xl border-2 flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                                            singleForm.data.tipo === 'percentual'
                                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                                : 'border-slate-200 bg-slate-50 text-slate-600'
                                        }`}
                                    >
                                        <Percent className="w-3.5 h-3.5" />
                                        <span>Percentual (%)</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => singleForm.setData('tipo', 'valor_fixo')}
                                        className={`p-3 rounded-2xl border-2 flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                                            singleForm.data.tipo === 'valor_fixo'
                                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                                : 'border-slate-200 bg-slate-50 text-slate-600'
                                        }`}
                                    >
                                        <DollarSign className="w-3.5 h-3.5" />
                                        <span>Valor Fixo (R$)</span>
                                    </button>
                                </div>
                            </div>

                            {/* Valor ou Percentual */}
                            {singleForm.data.tipo === 'percentual' ? (
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                        Percentual de Desconto (%)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        max="100"
                                        value={singleForm.data.percentual}
                                        onChange={(e) => singleForm.setData('percentual', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                                        required
                                    />
                                    {singleForm.errors.percentual && (
                                        <p className="text-rose-500 text-xs mt-1 font-semibold">{singleForm.errors.percentual}</p>
                                    )}
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                        Valor em Reais (R$)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={singleForm.data.valor}
                                        onChange={(e) => singleForm.setData('valor', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                                        required
                                    />
                                    {singleForm.errors.valor && (
                                        <p className="text-rose-500 text-xs mt-1 font-semibold">{singleForm.errors.valor}</p>
                                    )}
                                </div>
                            )}

                            {/* Data de Validade */}
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                    Data de Validade (Opcional)
                                </label>
                                <input
                                    type="date"
                                    min={new Date().toISOString().split('T')[0]}
                                    value={singleForm.data.data_validade}
                                    onChange={(e) => singleForm.setData('data_validade', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden"
                                />
                            </div>

                            {/* Status Inicial */}
                            <div className="flex items-center gap-2 pt-2">
                                <input
                                    type="checkbox"
                                    id="single_ativo"
                                    checked={singleForm.data.ativo}
                                    onChange={(e) => singleForm.setData('ativo', e.target.checked)}
                                    className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                />
                                <label htmlFor="single_ativo" className="text-xs font-bold text-slate-700 cursor-pointer">
                                    Cupom ativo para uso imediato
                                </label>
                            </div>

                            {/* Ações do Modal */}
                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsSingleModalOpen(false)}
                                    className="px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={singleForm.processing}
                                    className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Criar Cupom</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================= MODAL: DETALHES DO CUPOM ================= */}
            {isDetailModalOpen && selectedCoupon && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100">
                        <ModalHeader
                            title={`Cupom: ${selectedCoupon.codigo}`}
                            subtitle={`ID #${selectedCoupon.id} • Criado em ${formatDate(selectedCoupon.created_at, true)}`}
                            icon={Ticket}
                            iconBgColor="bg-indigo-50"
                            iconTextColor="text-indigo-600"
                            onClose={() => setIsDetailModalOpen(false)}
                        />

                        <div className="p-6 space-y-4">
                            {/* Card de Destaque */}
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                                <div>
                                    <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                                        Desconto Concedido
                                    </span>
                                    <span className="text-2xl font-black text-indigo-600">
                                        {selectedCoupon.formatted_discount}
                                    </span>
                                </div>
                                <div>
                                    {renderStatusBadge(selectedCoupon)}
                                </div>
                            </div>

                            {/* Metadados do Cupom */}
                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100">
                                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Tipo de Desconto</span>
                                    <span className="font-bold text-slate-700">
                                        {selectedCoupon.tipo_desconto === 'percentual' ? 'Percentual (%)' : 'Valor Fixo (R$)'}
                                    </span>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100">
                                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Validade</span>
                                    <span className="font-bold text-slate-700">
                                        {selectedCoupon.data_validade ? formatDate(selectedCoupon.data_validade) : 'Sem validade'}
                                    </span>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100">
                                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Status Ativo</span>
                                    <span className={`font-bold ${selectedCoupon.ativo ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        {selectedCoupon.ativo ? 'Sim (Habilitado)' : 'Não (Inativado)'}
                                    </span>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100">
                                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Utilizado em</span>
                                    <span className="font-bold text-slate-700">
                                        {selectedCoupon.utilizado_em ? formatDate(selectedCoupon.utilizado_em, true) : 'Não utilizado'}
                                    </span>
                                </div>
                            </div>

                            {/* Informações do Pagamento se Vinculado */}
                            {selectedCoupon.payment && (
                                <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-2">
                                    <div className="flex items-center gap-2 text-blue-900 font-bold text-xs">
                                        <ShoppingBag className="w-4 h-4 text-blue-600" />
                                        <span>Dados do Pagamento Vinculado</span>
                                    </div>
                                    <div className="text-xs text-slate-700 space-y-1">
                                        <div><span className="text-slate-400">Cliente:</span> {selectedCoupon.payment.customer_name || '-'}</div>
                                        <div><span className="text-slate-400">E-mail:</span> {selectedCoupon.payment.customer_email || '-'}</div>
                                        <div><span className="text-slate-400">ID Pagamento:</span> #{selectedCoupon.payment.id}</div>
                                        <div><span className="text-slate-400">Status do Pagamento:</span> <span className="font-bold">{selectedCoupon.payment.status}</span></div>
                                    </div>
                                </div>
                            )}

                            {/* Ações */}
                            <div
                                className={`flex items-center pt-3 border-t border-slate-100 ${
                                    isCouponUsed(selectedCoupon) ? 'justify-end' : 'justify-between'
                                }`}
                            >
                                {!isCouponUsed(selectedCoupon) && (
                                    <button
                                        type="button"
                                        onClick={() => handleCopyCode(selectedCoupon.codigo)}
                                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                                        <span>Copiar Código</span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setIsDetailModalOpen(false)}
                                    className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer"
                                >
                                    Fechar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ================= MODAL: SUCESSO PÓS-GERAÇÃO EM LOTE ================= */}
            {isSuccessBatchModalOpen && latestGeneratedCodes.length > 0 && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100">
                        <ModalHeader
                            title="Cupons Gerados com Sucesso!"
                            subtitle={`${latestGeneratedCodes.length} código(s) gerado(s) prontos para distribuição.`}
                            icon={ClipboardCheck}
                            iconBgColor="bg-emerald-50"
                            iconTextColor="text-emerald-600"
                            onClose={() => setIsSuccessBatchModalOpen(false)}
                        />

                        <div className="p-6 space-y-4">
                            <p className="text-xs text-slate-500">
                                Você pode copiar a lista completa de códigos abaixo para colar em planilhas ou enviar aos usuários:
                            </p>

                            <div className="max-h-56 overflow-y-auto p-3.5 rounded-2xl bg-slate-50 border border-slate-200 font-mono text-xs font-bold text-slate-800 space-y-1">
                                {latestGeneratedCodes.map((code, idx) => (
                                    <div key={idx} className="flex items-center justify-between py-0.5">
                                        <span>{code}</span>
                                        <button
                                            type="button"
                                            onClick={() => handleCopyCode(code)}
                                            className="text-[10px] text-slate-400 hover:text-indigo-600 font-sans cursor-pointer"
                                        >
                                            Copiar
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => {
                                        navigator.clipboard.writeText(latestGeneratedCodes.join('\n'));
                                        Swal.fire({
                                            toast: true,
                                            position: 'top-end',
                                            icon: 'success',
                                            title: 'Todos os códigos foram copiados!',
                                            showConfirmButton: false,
                                            timer: 2000,
                                        });
                                    }}
                                    className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                                >
                                    <Copy className="w-3.5 h-3.5 text-indigo-200" />
                                    <span>Copiar Todos os Códigos</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setIsSuccessBatchModalOpen(false)}
                                    className="px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                                >
                                    Concluir
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
