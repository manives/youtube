import React, { useState, useRef, useEffect } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import IconPicker from '@/components/IconPicker';
import { 
    Plus, 
    Search, 
    Wrench, 
    Coins, 
    Check, 
    Edit2, 
    Trash2, 
    Power, 
    MoreVertical, 
    Sliders, 
    Layers, 
    Info, 
    Sparkles, 
    ArrowUpDown,
    CheckCircle2,
    XCircle,
    RotateCcw
} from 'lucide-react';
import Swal from 'sweetalert2';

function formatMoney(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

const PRESET_ICONS = [
    { icon: 'fas fa-video', label: 'Vídeo' },
    { icon: 'fas fa-layer-group', label: 'Stems / Camadas' },
    { icon: 'fas fa-guitar', label: 'Instrumento' },
    { icon: 'fas fa-music', label: 'Melodia / Música' },
    { icon: 'fas fa-wave-square', label: 'Onda Sonora' },
    { icon: 'fas fa-sliders', label: 'Afinador / Sliders' },
    { icon: 'fas fa-stopwatch', label: 'Metrônomo' },
    { icon: 'fas fa-book-open', label: 'Rimas / Livro' },
    { icon: 'fas fa-microphone', label: 'Microfone' },
    { icon: 'fas fa-chart-line', label: 'Análise' },
    { icon: 'fas fa-file-signature', label: 'Contrato' },
    { icon: 'fas fa-lightbulb', label: 'Ideia / Sacada' },
    { icon: 'fas fa-calendar-check', label: 'Agenda / Roda' },
    { icon: 'fas fa-palette', label: 'Artes / Design' },
    { icon: 'fas fa-brain', label: 'IA Geral' },
    { icon: 'fas fa-robot', label: 'Robô IA' },
    { icon: 'fas fa-wand-magic-sparkles', label: 'Mágica' },
    { icon: 'fas fa-compact-disc', label: 'Disco / Obra' },
];

export default function SubscriptionFeaturesIndex({
    auth,
    features = [],
    kpis = {},
    filters = {}
}) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingFeature, setEditingFeature] = useState(null);
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [activeDropdownId, setActiveDropdownId] = useState(null);
    const dropdownRef = useRef({});

    // Fechar dropdown ao clicar fora
    useEffect(() => {
        if (!activeDropdownId) return;
        const handleClickOutside = (e) => {
            const el = dropdownRef.current[activeDropdownId];
            if (el && el.contains(e.target)) return;
            setActiveDropdownId(null);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [activeDropdownId]);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        slug: '',
        description: '',
        icon: 'fas fa-wrench',
        price_per_credit: 0.50,
        action_cost: 1,
        min_credits: 0,
        max_credits: 300,
        default_credits: 10,
        order: 1,
        active: true,
    });

    const openCreateModal = () => {
        setEditingFeature(null);
        reset();
        clearErrors();
        const maxOrder = features.length > 0 ? Math.max(...features.map(f => f.order || 0)) : 0;
        setData({
            name: '',
            slug: '',
            description: '',
            icon: 'fas fa-wrench',
            price_per_credit: 0.50,
            action_cost: 1,
            min_credits: 0,
            max_credits: 300,
            default_credits: 10,
            order: maxOrder + 1,
            active: true,
        });
        setIsModalOpen(true);
    };

    const openEditModal = (feature) => {
        setActiveDropdownId(null);
        setEditingFeature(feature);
        clearErrors();
        setData({
            name: feature.name || '',
            slug: feature.slug || '',
            description: feature.description || '',
            icon: feature.icon || 'fas fa-wrench',
            price_per_credit: parseFloat(feature.price_per_credit) || 0.50,
            action_cost: feature.action_cost !== undefined && feature.action_cost !== null ? parseInt(feature.action_cost, 10) : 1,
            min_credits: feature.min_credits ?? 0,
            max_credits: feature.max_credits ?? 300,
            default_credits: feature.default_credits ?? 10,
            order: feature.order ?? 0,
            active: Boolean(feature.active),
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingFeature(null);
        reset();
        clearErrors();
    };

    const handleNameChange = (val) => {
        setData(prev => {
            const next = { ...prev, name: val };
            // Se estiver criando nova ferramenta e o slug ainda for correspondente ao nome anterior, atualiza automaticamente
            if (!editingFeature) {
                const autoSlug = val
                    .toLowerCase()
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)+/g, '');
                next.slug = autoSlug;
            }
            return next;
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingFeature) {
            put(route('admin.subscriptions.features.update', editingFeature.id), {
                onSuccess: () => {
                    closeModal();
                    Swal.fire({
                        title: 'Sucesso!',
                        text: 'Ferramenta atualizada com sucesso.',
                        icon: 'success',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                },
            });
        } else {
            post(route('admin.subscriptions.features.store'), {
                onSuccess: () => {
                    closeModal();
                    Swal.fire({
                        title: 'Sucesso!',
                        text: 'Nova ferramenta cadastrada com sucesso.',
                        icon: 'success',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                },
            });
        }
    };

    const handleToggle = (feature) => {
        setActiveDropdownId(null);
        router.post(route('admin.subscriptions.features.toggle', feature.id), {}, {
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    title: feature.active ? 'Desativada!' : 'Ativada!',
                    text: `A ferramenta "${feature.name}" foi ${feature.active ? 'desativada' : 'ativada'}.`,
                    icon: 'success',
                    timer: 1500,
                    showConfirmButton: false,
                });
            },
        });
    };

    const handleDelete = (feature) => {
        setActiveDropdownId(null);
        Swal.fire({
            title: 'Excluir Ferramenta?',
            text: `Tem certeza que deseja excluir "${feature.name}"? Esta ação removerá a ferramenta da plataforma.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('admin.subscriptions.features.destroy', feature.id), {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            title: 'Excluída!',
                            text: 'A ferramenta foi removida com sucesso.',
                            icon: 'success',
                            timer: 1500,
                            showConfirmButton: false,
                        });
                    },
                });
            }
        });
    };

    // Filtros em memória
    const filteredFeatures = features.filter((feat) => {
        const query = search.toLowerCase();
        const matchesSearch = !search ||
            feat.name.toLowerCase().includes(query) ||
            feat.slug.toLowerCase().includes(query) ||
            (feat.description && feat.description.toLowerCase().includes(query)) ||
            feat.price_per_credit.toString().includes(query) ||
            (feat.action_cost !== undefined && feat.action_cost !== null && feat.action_cost.toString().includes(query));

        const matchesStatus =
            statusFilter === 'all' ? true :
            statusFilter === 'active' ? feat.active :
            !feat.active;

        return matchesSearch && matchesStatus;
    });

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Ferramentas & Custos"
            headerSubtitle="Cadastre novas ferramentas da plataforma e gerencie o custo unitário por crédito."
            headerActions={
                <button
                    onClick={openCreateModal}
                    className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Nova Ferramenta</span>
                </button>
            }
        >
            <Head title="Gestão de Ferramentas & Custo por Crédito" />

            <div className="space-y-6 animate-fadeIn pb-12">
                {/* KPIS */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl shrink-0">
                            <i className="fas fa-screwdriver-wrench"></i>
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Total de Ferramentas</span>
                            <span className="text-2xl font-black text-slate-800">{kpis.total || features.length}</span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0">
                            <i className="fas fa-circle-check"></i>
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Ferramentas Ativas</span>
                            <span className="text-2xl font-black text-emerald-600">
                                {kpis.active ?? features.filter(f => f.active).length}
                            </span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center text-xl shrink-0">
                            <i className="fas fa-coins"></i>
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Menor Custo / Crédito</span>
                            <span className="text-2xl font-black text-amber-500 font-mono">
                                {formatMoney(kpis.min_price || 0.20)}
                            </span>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl shrink-0">
                            <i className="fas fa-gem"></i>
                        </div>
                        <div>
                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Maior Custo / Crédito</span>
                            <span className="text-2xl font-black text-purple-600 font-mono">
                                {formatMoney(kpis.max_price || 2.00)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* FILTROS E BUSCA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar por nome, slug, custo ou descrição..."
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200/70 rounded-xl text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                    </div>

                    <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/70 shrink-0">
                        <button
                            type="button"
                            onClick={() => setStatusFilter('all')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                statusFilter === 'all'
                                    ? 'bg-white text-slate-800 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Todas ({features.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('active')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                statusFilter === 'active'
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Ativas ({features.filter(f => f.active).length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('inactive')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                statusFilter === 'inactive'
                                    ? 'bg-slate-700 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Inativas ({features.filter(f => !f.active).length})
                        </button>
                    </div>
                </div>

                {/* TABELA DE LISTAGEM */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
                    {filteredFeatures.length === 0 ? (
                        <div className="p-16 text-center text-slate-400 space-y-3">
                            <div className="w-16 h-16 rounded-3xl bg-slate-50 text-slate-300 flex items-center justify-center mx-auto text-2xl">
                                <i className="fas fa-screwdriver-wrench"></i>
                            </div>
                            <h3 className="text-base font-black text-slate-700">Nenhuma ferramenta encontrada</h3>
                            <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                {search || statusFilter !== 'all'
                                    ? 'Tente ajustar os filtros ou os termos de pesquisa informados.'
                                    : 'Cadastre a primeira ferramenta da plataforma e configure o custo por crédito.'}
                            </p>
                            <button
                                onClick={openCreateModal}
                                className="mt-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-2 cursor-pointer shadow-md shadow-indigo-600/20 active:scale-95 transition-all"
                            >
                                <Plus className="w-4 h-4" /> Nova Ferramenta
                            </button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-black uppercase tracking-wider text-slate-400">
                                        <th className="py-4 px-6 w-16 text-center"># Ordem</th>
                                        <th className="py-4 px-6">Ferramenta</th>
                                        <th className="py-4 px-6">Slug / Identificador</th>
                                        <th className="py-4 px-6">Custo por Crédito</th>
                                        <th className="py-4 px-6">Custo (Cr)</th>
                                        <th className="py-4 px-6">Franquia (Min / Padrão / Máx)</th>
                                        <th className="py-4 px-6 text-center">Status</th>
                                        <th className="py-4 px-6 text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs">
                                    {filteredFeatures.map((feat) => {
                                        const price = parseFloat(feat.price_per_credit) || 0;
                                        return (
                                            <tr key={feat.id} className="hover:bg-slate-50/60 transition-colors group">
                                                <td className="py-4 px-6 text-center">
                                                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-slate-100 text-slate-600 font-black text-xs">
                                                        {feat.order ?? feat.id}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center gap-3.5">
                                                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0 ${
                                                            feat.active 
                                                                ? 'bg-indigo-50 text-indigo-600 border border-indigo-100/70' 
                                                                : 'bg-slate-100 text-slate-400 border border-slate-200/50'
                                                        }`}>
                                                            <i className={feat.icon || 'fas fa-wrench'}></i>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-black text-slate-800 text-sm tracking-tight flex items-center gap-2">
                                                                <span className="truncate">{feat.name}</span>
                                                                {!feat.active && (
                                                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-bold">
                                                                        Inativa
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-[11px] text-slate-400 font-medium truncate max-w-xs mt-0.5">
                                                                {feat.description || 'Sem descrição cadastrada'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-700 font-mono text-xs font-bold rounded-lg border border-slate-200/60">
                                                        {feat.slug}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-100/70">
                                                        <Coins className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                        <span className="font-black text-emerald-700 font-mono text-sm">
                                                            {formatMoney(price)}
                                                        </span>
                                                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600/80">/ crédito</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-100/70">
                                                        <span className="font-black text-indigo-700 font-mono text-sm">
                                                            {feat.action_cost ?? 1}
                                                        </span>
                                                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600/80">Cr / ação</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex flex-col gap-0.5 text-slate-600">
                                                        <div className="font-bold text-slate-800">
                                                            Padrão: <span className="font-mono text-indigo-600">{feat.default_credits ?? 10} cr</span>
                                                        </div>
                                                        <div className="text-[11px] text-slate-400">
                                                            Min: {feat.min_credits ?? 0} cr • Máx: {feat.max_credits ?? 300} cr
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggle(feat)}
                                                        title={feat.active ? 'Clique para desativar' : 'Clique para ativar'}
                                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider cursor-pointer transition-all active:scale-95 ${
                                                            feat.active
                                                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/60'
                                                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                                                        }`}
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full ${feat.active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                                                        <span>{feat.active ? 'Ativa' : 'Inativa'}</span>
                                                    </button>
                                                </td>
                                                <td className="py-4 px-6 text-right">
                                                    <div className="relative inline-block text-left" ref={el => dropdownRef.current[feat.id] = el}>
                                                        <button
                                                            type="button"
                                                            onClick={() => setActiveDropdownId(activeDropdownId === feat.id ? null : feat.id)}
                                                            className="p-2 hover:bg-slate-100 text-slate-400 hover:text-indigo-600 rounded-xl transition-all cursor-pointer"
                                                        >
                                                            <MoreVertical className="w-4 h-4" />
                                                        </button>

                                                        {activeDropdownId === feat.id && (
                                                            <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEditModal(feat)}
                                                                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-left"
                                                                >
                                                                    <Edit2 className="w-3.5 h-3.5 text-indigo-600" />
                                                                    Editar Ferramenta
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggle(feat)}
                                                                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-left"
                                                                >
                                                                    <Power className={`w-3.5 h-3.5 ${feat.active ? 'text-amber-500' : 'text-emerald-500'}`} />
                                                                    {feat.active ? 'Desativar' : 'Ativar'}
                                                                </button>
                                                                <div className="h-px bg-slate-100 my-1"></div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDelete(feat)}
                                                                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                    Excluir
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* MODAL DE CADASTRO / EDIÇÃO */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col">
                        <ModalHeader
                            title={editingFeature ? 'Editar Ferramenta' : 'Nova Ferramenta'}
                            subtitle="Configure as informações da ferramenta, limites de franquia e o custo por crédito."
                            icon="fas fa-screwdriver-wrench"
                            iconBgColor="bg-indigo-50"
                            iconTextColor="text-indigo-600"
                            iconBorderColor="border-indigo-100"
                            onClose={closeModal}
                        />

                        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
                            {/* PRÉVIA VISUAL DO CARD DA FERRAMENTA */}
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl shrink-0 shadow-md shadow-indigo-600/20">
                                        <i className={data.icon || 'fas fa-wrench'}></i>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Pré-visualização</span>
                                        <h4 className="text-sm font-black text-slate-800 truncate">
                                            {data.name || 'Nome da Ferramenta'}
                                        </h4>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="px-2 py-0.5 rounded bg-white text-slate-600 font-mono text-[10px] font-bold border border-slate-200">
                                                {data.slug || 'slug-identificador'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 text-right shrink-0">
                                    <div>
                                        <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Custo Unitário</span>
                                        <div className="font-black text-emerald-600 font-mono text-base">
                                            {formatMoney(data.price_per_credit)}
                                        </div>
                                        <span className="text-[10px] text-slate-400 font-bold">/ crédito</span>
                                    </div>
                                    <div className="h-8 w-px bg-slate-200"></div>
                                    <div>
                                        <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Custo (Cr)</span>
                                        <div className="font-black text-indigo-600 font-mono text-base">
                                            {data.action_cost ?? 1} <span className="text-xs">Cr</span>
                                        </div>
                                        <span className="text-[10px] text-slate-400 font-bold">/ ação</span>
                                    </div>
                                </div>
                            </div>

                            {/* CAMPOS PRINCIPAIS: NOME E SLUG */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                                        Nome da Ferramenta <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={data.name}
                                        onChange={(e) => handleNameChange(e.target.value)}
                                        placeholder="Ex: TopMídia — Videoclipes IA"
                                        className={`w-full px-4 py-2.5 rounded-xl border text-xs font-bold text-slate-800 outline-none transition-all ${
                                            errors.name
                                                ? 'border-rose-400 focus:ring-2 focus:ring-rose-400 bg-rose-50/20'
                                                : 'border-slate-200 focus:ring-2 focus:ring-indigo-500 bg-slate-50/50'
                                        }`}
                                    />
                                    {errors.name && <p className="text-[11px] text-rose-500 font-bold mt-1">{errors.name}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                                        Identificador (Slug) <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={data.slug}
                                        onChange={(e) => setData('slug', e.target.value)}
                                        placeholder="Ex: topmidia"
                                        className={`w-full px-4 py-2.5 rounded-xl border font-mono text-xs font-bold text-slate-800 outline-none transition-all ${
                                            errors.slug
                                                ? 'border-rose-400 focus:ring-2 focus:ring-rose-400 bg-rose-50/20'
                                                : 'border-slate-200 focus:ring-2 focus:ring-indigo-500 bg-slate-50/50'
                                        }`}
                                    />
                                    {errors.slug && <p className="text-[11px] text-rose-500 font-bold mt-1">{errors.slug}</p>}
                                </div>
                            </div>

                            {/* CUSTOS (R$ e Cr) E ORDEM */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 flex flex-col justify-between">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-emerald-800 mb-1.5">
                                            Custo por Crédito (R$) <span className="text-rose-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-emerald-700">
                                                R$
                                            </span>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                value={data.price_per_credit}
                                                onChange={(e) => setData('price_per_credit', parseFloat(e.target.value) || 0)}
                                                placeholder="0.50"
                                                className={`w-full pl-10 pr-3 py-2.5 rounded-xl border text-sm font-black font-mono text-emerald-900 bg-white outline-none transition-all ${
                                                    errors.price_per_credit
                                                        ? 'border-rose-400 focus:ring-2 focus:ring-rose-400'
                                                        : 'border-emerald-200 focus:ring-2 focus:ring-emerald-500'
                                                }`}
                                            />
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-emerald-700/80 font-medium mt-1.5">
                                        Valor cobrado para cada unidade de crédito consumida ou contratada.
                                    </p>
                                    {errors.price_per_credit && (
                                        <p className="text-[11px] text-rose-500 font-bold mt-1">{errors.price_per_credit}</p>
                                    )}
                                </div>

                                <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex flex-col justify-between">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-indigo-800 mb-1.5">
                                            Custo (Cr) <span className="text-rose-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-indigo-700">
                                                Cr
                                            </span>
                                            <input
                                                type="number"
                                                min="0"
                                                value={data.action_cost}
                                                onChange={(e) => setData('action_cost', e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value) || 0))}
                                                placeholder="1"
                                                className={`w-full pl-10 pr-3 py-2.5 rounded-xl border text-sm font-black font-mono text-indigo-900 bg-white outline-none transition-all ${
                                                    errors.action_cost
                                                        ? 'border-rose-400 focus:ring-2 focus:ring-rose-400'
                                                        : 'border-indigo-200 focus:ring-2 focus:ring-indigo-500'
                                                }`}
                                            />
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-indigo-700/80 font-medium mt-1.5">
                                        Quanto deve ser cobrado por uso a cada ação dentro da ferramenta.
                                    </p>
                                    {errors.action_cost && (
                                        <p className="text-[11px] text-rose-500 font-bold mt-1">{errors.action_cost}</p>
                                    )}
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60 flex flex-col justify-between">
                                    <div>
                                        <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                                            Ordem de Exibição
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={data.order}
                                            onChange={(e) => setData('order', parseInt(e.target.value) || 0)}
                                            placeholder="1"
                                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                        />
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-medium mt-1.5">
                                        Define a posição nos menus, construtor de planos e tabelas.
                                    </p>
                                </div>
                            </div>

                            {/* SELETOR DE ÍCONE */}
                            <div className="space-y-2">
                                <IconPicker
                                    value={data.icon}
                                    onChange={(iconClass) => setData('icon', iconClass)}
                                    label="Ícone da Ferramenta"
                                    placeholder="Pesquise ou digite. Ex: fas fa-video"
                                />

                                {/* Presets Rápidos */}
                                <div className="pt-2">
                                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                                        Sugestões de Ícones Musicais & Multimídia:
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {PRESET_ICONS.map((p) => (
                                            <button
                                                key={p.icon}
                                                type="button"
                                                onClick={() => setData('icon', p.icon)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                                    data.icon === p.icon
                                                        ? 'bg-indigo-600 text-white shadow-xs'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                }`}
                                            >
                                                <i className={p.icon}></i>
                                                <span className="text-[10px]">{p.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* DESCRIÇÃO */}
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                                    Descrição da Ferramenta
                                </label>
                                <textarea
                                    rows="2"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="Descreva resumidamente o objetivo e recursos desta ferramenta na plataforma..."
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-slate-50/50 outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-none"
                                ></textarea>
                            </div>

                            {/* LIMITES DE FRANQUIA */}
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60 space-y-3">
                                <span className="block text-[11px] font-black uppercase tracking-wider text-slate-700">
                                    Parâmetros de Franquia & Créditos nos Pacotes
                                </span>
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                            Créditos Padrão
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={data.default_credits}
                                            onChange={(e) => setData('default_credits', parseInt(e.target.value) || 0)}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                            Mínimo Permitido
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={data.min_credits}
                                            onChange={(e) => setData('min_credits', parseInt(e.target.value) || 0)}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                            Máximo Permitido
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={data.max_credits}
                                            onChange={(e) => setData('max_credits', parseInt(e.target.value) || 1)}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* TOGGLE ATIVO */}
                            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
                                <div>
                                    <span className="block text-xs font-black text-slate-800">Ferramenta Ativa na Plataforma</span>
                                    <span className="text-[11px] text-slate-400 font-medium">
                                        Ferramentas inativas não aparecem para seleção em novos planos e no simulador.
                                    </span>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.active}
                                        onChange={(e) => setData('active', e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                                </label>
                            </div>

                            {/* BOTÕES DE AÇÃO DO MODAL */}
                            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    {processing ? (
                                        <>
                                            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                            <span>Salvando...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Check className="w-4 h-4" />
                                            <span>{editingFeature ? 'Salvar Alterações' : 'Cadastrar Ferramenta'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
