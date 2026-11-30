import React, { useState, useEffect } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import IconPicker from '@/components/IconPicker';
import { 
    Plus, 
    Search, 
    Sparkles, 
    Crown, 
    Sliders, 
    Coins, 
    Check, 
    Edit, 
    Trash2, 
    Power, 
    X, 
    Layers, 
    DollarSign, 
    Users,
    ChevronUp,
    ChevronDown,
    ArrowUpDown,
    GripVertical
} from 'lucide-react';
import Swal from 'sweetalert2';

function formatMoney(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

export default function PlansIndex({ 
    auth, 
    plans = [], 
    features = [], 
    kpis = {}, 
    filters = {} 
}) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null);
    const [search, setSearch] = useState(filters.search || '');
    const [typeFilter, setTypeFilter] = useState(filters.type || 'all');
    const [plansList, setPlansList] = useState(plans);

    useEffect(() => {
        setPlansList(plans);
    }, [plans]);

    // Estado dos recursos selecionados no modal de cadastro
    const [selectedFeatureCredits, setSelectedFeatureCredits] = useState({});
    const [bulkCreditValue, setBulkCreditValue] = useState('');

    const { data, setData, post, put, processing, reset, errors } = useForm({
        name: '',
        description: '',
        icon: 'fas fa-crown',
        badge: '',
        price: 49.90,
        is_custom: false,
        applicability: 'all',
        applicability_label: 'Todos os Usuários',
        total_credits: 50,
        features: [],
        order: 1,
        active: true,
    });

    const calculateMonthlyPrice = (creditsMap) => {
        let sum = 0;
        features.forEach(feat => {
            const qty = Number(creditsMap[feat.id] ?? 0);
            const unitPrice = parseFloat(feat.price_per_credit) || 0;
            sum += qty * unitPrice;
        });
        return parseFloat(sum.toFixed(2));
    };

    const openCreateModal = () => {
        setEditingPlan(null);
        reset();
        setBulkCreditValue('');
        const initialFeat = {};
        features.forEach(f => {
            initialFeat[f.id] = f.default_credits || 10;
        });
        setSelectedFeatureCredits(initialFeat);
        const initialTotal = Object.values(initialFeat).reduce((acc, v) => acc + v, 0);
        const initialPrice = calculateMonthlyPrice(initialFeat);

        setData({
            name: '',
            description: '',
            icon: 'fas fa-crown',
            badge: '',
            price: initialPrice,
            is_custom: false,
            applicability: 'all',
            applicability_label: 'Todos os Compositores',
            total_credits: initialTotal,
            features: [],
            order: plans.length + 1,
            active: true,
        });
        setIsModalOpen(true);
    };

    const openEditModal = (plan) => {
        setEditingPlan(plan);
        setBulkCreditValue('');
        const featMap = {};
        (plan.features || []).forEach(f => {
            featMap[f.feature_id] = f.credits;
        });
        setSelectedFeatureCredits(featMap);

        const calculatedPrice = calculateMonthlyPrice(featMap);
        const savedPrice = parseFloat(plan.price) || 0;
        const initialPrice = savedPrice > 0 ? savedPrice : calculatedPrice;

        setData({
            name: plan.name || '',
            description: plan.description || '',
            icon: plan.icon || 'fas fa-crown',
            badge: plan.badge || '',
            price: initialPrice,
            is_custom: Boolean(plan.is_custom),
            applicability: plan.applicability || 'all',
            applicability_label: plan.applicability_label || 'Todos os Usuários',
            total_credits: plan.total_credits || 0,
            features: plan.features || [],
            order: plan.order || 1,
            active: Boolean(plan.active),
        });
        setIsModalOpen(true);
    };

    const applyValueToAll = (val) => {
        const num = Math.max(0, parseInt(val, 10) || 0);
        setBulkCreditValue(String(num));

        const updated = {};
        features.forEach(f => {
            const max = f.max_credits || 1000;
            updated[f.id] = Math.min(num, max);
        });
        setSelectedFeatureCredits(updated);

        const total = Object.values(updated).reduce((acc, v) => acc + v, 0);
        const calculatedPrice = calculateMonthlyPrice(updated);

        setData(prev => ({
            ...prev,
            total_credits: total,
            price: calculatedPrice,
        }));
    };

    const handleApplyToAll = () => {
        if (bulkCreditValue === '' || isNaN(bulkCreditValue)) return;
        applyValueToAll(bulkCreditValue);
    };

    const handleFeatureQtyChange = (featureId, qty) => {
        const feat = features.find(f => f.id === featureId);
        const num = Math.max(0, parseInt(qty, 10) || 0);

        setSelectedFeatureCredits(prev => {
            const updated = { ...prev, [featureId]: num };
            // Recalcula créditos totais e preço mensal
            const total = Object.values(updated).reduce((acc, v) => acc + v, 0);
            const calculatedPrice = calculateMonthlyPrice(updated);

            setData(prevData => ({
                ...prevData,
                total_credits: total,
                price: calculatedPrice,
            }));
            return updated;
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Constrói array de features com nome e ícone
        const featuresArray = [];
        Object.entries(selectedFeatureCredits).forEach(([featId, qty]) => {
            const f = features.find(item => item.id == featId);
            if (f && qty > 0) {
                featuresArray.push({
                    feature_id: f.id,
                    name: f.name,
                    icon: f.icon,
                    slug: f.slug,
                    credits: qty,
                });
            }
        });

        const payload = {
            ...data,
            features: featuresArray,
        };

        if (editingPlan) {
            router.put(`/admin/subscription-plans/${editingPlan.id}`, payload, {
                onSuccess: () => {
                    setIsModalOpen(false);
                    Swal.fire('Atualizado!', 'Plano atualizado com sucesso.', 'success');
                },
            });
        } else {
            router.post('/admin/subscription-plans', payload, {
                onSuccess: () => {
                    setIsModalOpen(false);
                    Swal.fire('Criado!', 'Novo plano cadastrado com sucesso.', 'success');
                },
            });
        }
    };

    const handleToggle = (plan) => {
        router.post(`/admin/subscription-plans/${plan.id}/toggle`, {}, {
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    title: plan.active ? 'Desativado!' : 'Ativado!',
                    text: `O plano foi ${plan.active ? 'desativado' : 'ativado'} com sucesso.`,
                    icon: 'success',
                    timer: 1500,
                    showConfirmButton: false,
                });
            },
        });
    };

    const handleDelete = (plan) => {
        Swal.fire({
            title: `Excluir "${plan.name}"?`,
            text: 'Esta ação removerá o plano das opções disponíveis para novos assinantes.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(`/admin/subscription-plans/${plan.id}`, {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire('Excluído!', 'O plano foi excluído com sucesso.', 'success');
                    },
                });
            }
        });
    };

    const [draggedPlanId, setDraggedPlanId] = useState(null);
    const [dragOverPlanId, setDragOverPlanId] = useState(null);

    const handleDragStart = (e, planId) => {
        setDraggedPlanId(planId);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(planId));
    };

    const handleDragOver = (e, planId) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverPlanId !== planId) {
            setDragOverPlanId(planId);
        }
    };

    const handleDragEnter = (e, targetPlanId) => {
        e.preventDefault();
        if (!draggedPlanId || draggedPlanId === targetPlanId) return;

        const fromIndex = plansList.findIndex(p => p.id === draggedPlanId);
        const toIndex = plansList.findIndex(p => p.id === targetPlanId);
        if (fromIndex === -1 || toIndex === -1) return;

        const newPlans = [...plansList];
        const [draggedItem] = newPlans.splice(fromIndex, 1);
        newPlans.splice(toIndex, 0, draggedItem);

        const updatedWithOrder = newPlans.map((p, idx) => ({
            ...p,
            order: idx + 1,
        }));

        setPlansList(updatedWithOrder);
    };

    const handleDragEnd = () => {
        if (!draggedPlanId) return;
        setDraggedPlanId(null);
        setDragOverPlanId(null);

        // Salva a nova ordem de exibição no servidor
        const orders = plansList.map((p, idx) => ({
            id: p.id,
            order: idx + 1,
        }));

        router.post('/admin/subscription-plans/reorder', { orders }, {
            preserveScroll: true,
            onError: () => {
                setPlansList(plans);
                Swal.fire('Erro!', 'Não foi possível salvar a nova ordem dos planos.', 'error');
            },
        });
    };

    const handleMovePlan = (planId, direction) => {
        const currentIndex = plansList.findIndex(p => p.id === planId);
        if (currentIndex === -1) return;
        const targetIndex = currentIndex + direction;
        if (targetIndex < 0 || targetIndex >= plansList.length) return;

        const newPlans = [...plansList];
        const [moved] = newPlans.splice(currentIndex, 1);
        newPlans.splice(targetIndex, 0, moved);

        const updatedWithOrder = newPlans.map((p, idx) => ({
            ...p,
            order: idx + 1,
        }));

        setPlansList(updatedWithOrder);

        const orders = updatedWithOrder.map(p => ({
            id: p.id,
            order: p.order,
        }));

        router.post('/admin/subscription-plans/reorder', { orders }, {
            preserveScroll: true,
            onError: () => {
                setPlansList(plans);
                Swal.fire('Erro!', 'Não foi possível atualizar a ordem dos planos.', 'error');
            },
        });
    };

    const filteredPlans = plansList.filter((p) => {
        const matchesSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
        const matchesType = typeFilter === 'all' || 
            (typeFilter === 'custom' && p.is_custom) || 
            (typeFilter === 'fixed' && !p.is_custom);
        return matchesSearch && matchesType;
    });

    return (
        <AuthenticatedLayout 
            user={auth.user}
            header="Planos de Assinatura"
            headerSubtitle="Gestão de planos fixos e personalizados."
            headerActions={
                <div className="flex items-center gap-3">
                    <a
                        href="/admin/subscriptions"
                        className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider hover:bg-slate-50 transition-colors shadow-2xs"
                    >
                        Ver Assinaturas de Usuários
                    </a>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-black text-white text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-md transition-all active:scale-[0.98] cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Novo Pacote</span>
                    </button>
                </div>
            }
        >
            <Head title="Gestão de Planos de Assinatura — Painel Administrativo" />

            <div className="space-y-6">
                {/* KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total de Planos</span>
                        <div className="text-2xl font-black text-slate-900 mt-1">{kpis.total_plans || 0}</div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Planos Ativos</span>
                        <div className="text-2xl font-black text-emerald-600 mt-1">{kpis.active_plans || 0}</div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Planos Personalizados</span>
                        <div className="text-2xl font-black text-indigo-600 mt-1">{kpis.custom_plans || 0}</div>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Assinantes Ativos</span>
                        <div className="text-2xl font-black text-amber-600 mt-1">{kpis.active_subscribers || 0}</div>
                    </div>
                </div>

                {/* Barra de Filtros */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="relative w-full sm:w-80">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Buscar planos por nome..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:border-slate-400 bg-slate-50 focus:bg-white"
                        />
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={() => setTypeFilter('all')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
                                typeFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            Todos
                        </button>
                        <button
                            type="button"
                            onClick={() => setTypeFilter('fixed')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
                                typeFilter === 'fixed' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            Preço Fixo
                        </button>
                        <button
                            type="button"
                            onClick={() => setTypeFilter('custom')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
                                typeFilter === 'custom' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            Personalizado
                        </button>
                    </div>
                </div>

                {/* Tabela de Planos */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                <th className="px-4 py-4 text-center w-28">Ordem</th>
                                <th className="px-6 py-4">Plano</th>
                                <th className="px-6 py-4">Tipo & Preço</th>
                                <th className="px-6 py-4">Franquia</th>
                                <th className="px-6 py-4">Aplicabilidade</th>
                                <th className="px-6 py-4 text-center">Status</th>
                                <th className="px-6 py-4 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {filteredPlans.map((plan, index) => (
                                <tr 
                                    key={plan.id}
                                    draggable
                                    onDragStart={(e) => handleDragStart(e, plan.id)}
                                    onDragOver={(e) => handleDragOver(e, plan.id)}
                                    onDragEnter={(e) => handleDragEnter(e, plan.id)}
                                    onDragEnd={handleDragEnd}
                                    className={`transition-all select-none ${
                                        draggedPlanId === plan.id
                                            ? 'opacity-40 bg-indigo-50/70 border-y-2 border-indigo-400 scale-[0.99] shadow-inner'
                                            : dragOverPlanId === plan.id
                                                ? 'bg-indigo-50/40 border-t-2 border-indigo-500'
                                                : 'hover:bg-slate-50/70'
                                    }`}
                                >
                                    <td className="px-4 py-4 text-center">
                                        <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-2 py-1 shadow-xs group">
                                            <div 
                                                className="cursor-grab active:cursor-grabbing text-slate-400 group-hover:text-indigo-600 transition-colors p-0.5" 
                                                title="Arraste para reordenar"
                                            >
                                                <GripVertical className="w-4 h-4" />
                                            </div>
                                            <span className="text-xs font-black text-slate-700 w-5 text-center">
                                                #{plan.order ?? index + 1}
                                            </span>
                                            <div className="flex flex-col gap-0.5 border-l border-slate-200 pl-1">
                                                <button
                                                    type="button"
                                                    disabled={index === 0}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleMovePlan(plan.id, -1);
                                                    }}
                                                    className="w-4 h-3.5 rounded flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                                                    title="Mover para cima"
                                                >
                                                    <ChevronUp className="w-3 h-3" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={index === filteredPlans.length - 1}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleMovePlan(plan.id, 1);
                                                    }}
                                                    className="w-4 h-3.5 rounded flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                                                    title="Mover para baixo"
                                                >
                                                    <ChevronDown className="w-3 h-3" />
                                                </button>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center text-lg shrink-0">
                                                <i className={plan.icon || 'fas fa-crown'} />
                                            </div>
                                            <div>
                                                <div className="font-black text-sm text-slate-900 flex items-center gap-2">
                                                    <span>{plan.name}</span>
                                                    {plan.badge && (
                                                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                                            {plan.badge}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[11px] text-slate-500 block truncate max-w-xs">{plan.description}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        {plan.is_custom ? (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-black text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                                                <Sliders className="w-3.5 h-3.5" /> Sob Medida (Dinâmico)
                                            </span>
                                        ) : (
                                            <span className="font-black text-slate-900 text-sm">
                                                {formatMoney(plan.price)}<span className="text-[10px] font-bold text-slate-400">/mês</span>
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="font-black text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                                            <Coins className="w-3.5 h-3.5" />
                                            {plan.is_custom ? 'Customizável' : `${plan.total_credits} créditos`}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-slate-600 font-semibold">{plan.applicability_label || 'Todos'}</span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <button
                                            type="button"
                                            onClick={() => handleToggle(plan)}
                                            className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer ${
                                                plan.active ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                            }`}
                                        >
                                            {plan.active ? 'Ativo' : 'Inativo'}
                                        </button>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(plan)}
                                                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                                                title="Editar Pacote"
                                            >
                                                <Edit className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(plan)}
                                                className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                                                title="Excluir Pacote"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* MODAL DE CRIAÇÃO / EDIÇÃO DE PLANO */}
                {isModalOpen && (
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
                        <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
                            <ModalHeader
                                title={editingPlan ? 'Editar Pacote de Assinatura' : 'Cadastrar Novo Pacote de Assinatura'}
                                subtitle="Defina valores, aplicabilidade e composição de recursos com créditos."
                                icon={data.icon || 'fas fa-crown'}
                                iconBgColor="bg-amber-50"
                                iconTextColor="text-amber-600"
                                onClose={() => setIsModalOpen(false)}
                            />

                            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5 flex-1">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                                    {/* Nome */}
                                    <div>
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                            Nome do Plano *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Ex: Plano Hitmaker Pro"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                        />
                                    </div>

                                    {/* Ícone com IconPicker */}
                                    <div>
                                        <IconPicker
                                            label="Ícone (FontAwesome Class)"
                                            value={data.icon}
                                            onChange={(newIcon) => setData('icon', newIcon)}
                                            placeholder="Pesquise ou digite a classe. Ex: fas fa-crown"
                                        />
                                    </div>
                                </div>

                                {/* Descrição */}
                                <div>
                                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                        Descrição / Resumo do Plano
                                    </label>
                                    <textarea
                                        rows={2}
                                        placeholder="Breve descrição dos benefícios para o assinante..."
                                        value={data.description}
                                        onChange={(e) => setData('description', e.target.value)}
                                        className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:border-indigo-500 bg-white"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                    {/* Toggle Plano Personalizado */}
                                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                                        <div>
                                            <span className="block text-xs font-black text-slate-900">Plano Personalizado?</span>
                                            <span className="text-[10px] text-slate-500">Customizável pelo cliente no checkout</span>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={data.is_custom}
                                            onChange={(e) => setData('is_custom', e.target.checked)}
                                            className="w-5 h-5 rounded-md text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                                        />
                                    </div>

                                    {/* Preço Mensal */}
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
                                                Preço Mensal (R$) *
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const calculated = calculateMonthlyPrice(selectedFeatureCredits);
                                                    setData('price', calculated);
                                                }}
                                                className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                                                title="Recalcular a partir da soma dos créditos × valor unitário de cada ferramenta"
                                            >
                                                Sincronizar soma
                                            </button>
                                        </div>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={data.price}
                                            onChange={(e) => setData('price', parseFloat(e.target.value) || 0)}
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                        />
                                        <p className="text-[10px] text-slate-500 mt-1">
                                            Formado pela soma: <strong className="text-emerald-700 font-bold">{formatMoney(calculateMonthlyPrice(selectedFeatureCredits))}</strong>/mês
                                        </p>
                                    </div>

                                    {/* Badge */}
                                    <div>
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                            Badge / Destaque
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Ex: Mais Popular"
                                            value={data.badge}
                                            onChange={(e) => setData('badge', e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                        />
                                    </div>

                                    {/* Ordem de Exibição */}
                                    <div>
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                            Ordem de Exibição
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={data.order}
                                            onChange={(e) => setData('order', parseInt(e.target.value, 10) || 1)}
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                            placeholder="1"
                                        />
                                        <p className="text-[10px] text-slate-400 mt-1">Posição (1 = primeiro)</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Aplicabilidade */}
                                    <div>
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                            Aplicabilidade (Regra de Negócio)
                                        </label>
                                        <select
                                            value={data.applicability}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                const labels = {
                                                    all: 'Todos os Usuários',
                                                    compositor: 'Compositores e Letristas',
                                                    produtor: 'Produtores Musicais',
                                                    editora: 'Editoras Musicais',
                                                };
                                                setData(prev => ({
                                                    ...prev,
                                                    applicability: val,
                                                    applicability_label: labels[val] || 'Geral',
                                                }));
                                            }}
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                        >
                                            <option value="all">Todos os Usuários</option>
                                            <option value="compositor">Compositores e Letristas</option>
                                            <option value="produtor">Produtores Musicais</option>
                                            <option value="editora">Editoras Musicais</option>
                                        </select>
                                    </div>

                                    {/* Label da Aplicabilidade */}
                                    <div>
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                            Rótulo Exibido no Card
                                        </label>
                                        <input
                                            type="text"
                                            value={data.applicability_label}
                                            onChange={(e) => setData('applicability_label', e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                        />
                                    </div>
                                </div>

                                {/* Composição de Recursos e Créditos */}
                                <div className="pt-3 border-t border-slate-100">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                                        <div>
                                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                                                Recursos Incluídos e Quantidades de Créditos
                                            </h4>
                                            <p className="text-[10px] text-slate-500">Defina quantos créditos este plano libera por ferramenta.</p>
                                        </div>
                                        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                                            <span className="text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                                                Total: {data.total_credits} créditos
                                            </span>
                                            <span className="text-xs font-black text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-lg shadow-xs flex items-center gap-1.5">
                                                <span className="text-[10px] uppercase font-bold text-emerald-600">Valor Mensal:</span>
                                                <span>{formatMoney(calculateMonthlyPrice(selectedFeatureCredits))}/mês</span>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Opção para aplicar valor a todos de uma única vez */}
                                    <div className="mb-3 p-2.5 bg-slate-50 border border-slate-200/90 rounded-2xl flex flex-wrap items-center justify-between gap-2.5">
                                        <div className="flex items-center gap-2">
                                            <div className="w-7 h-7 rounded-xl bg-indigo-50 border border-indigo-200/70 text-indigo-600 flex items-center justify-center shrink-0">
                                                <Sliders className="w-3.5 h-3.5" />
                                            </div>
                                            <div>
                                                <span className="block text-xs font-bold text-slate-800">
                                                    Aplicar a todos os recursos
                                                </span>
                                                <span className="text-[10px] text-slate-500">
                                                    Preencha todos os campos com um mesmo valor
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 flex-wrap">
                                            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1 shadow-xs focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    placeholder="0"
                                                    value={bulkCreditValue}
                                                    onChange={(e) => setBulkCreditValue(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            handleApplyToAll();
                                                        }
                                                    }}
                                                    className="w-14 text-center text-xs font-black text-slate-900 border-none p-0 focus:outline-none focus:ring-0 bg-transparent"
                                                />
                                                <span className="text-[10px] font-bold text-slate-400 select-none">cr</span>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={handleApplyToAll}
                                                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                                title="Aplicar quantidade digitada a todos os campos"
                                            >
                                                <Check className="w-3.5 h-3.5" />
                                                <span>Aplicar a Todos</span>
                                            </button>

                                            {/* Atalhos rápidos de valores frequentes */}
                                            <div className="hidden sm:flex items-center gap-1 pl-2 border-l border-slate-200">
                                                {[0, 5, 10, 15, 20, 50].map((presetVal) => (
                                                    <button
                                                        key={presetVal}
                                                        type="button"
                                                        onClick={() => applyValueToAll(presetVal)}
                                                        className="px-2 py-0.5 rounded-lg bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 border border-slate-200 text-[10px] font-black transition-colors cursor-pointer"
                                                        title={`Definir ${presetVal} créditos para todas as ferramentas`}
                                                    >
                                                        {presetVal}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                                        {features.map((feat) => {
                                            const qty = selectedFeatureCredits[feat.id] ?? 0;
                                            const unitPrice = parseFloat(feat.price_per_credit) || 0;
                                            const subtotal = qty * unitPrice;

                                            return (
                                                <div key={feat.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs hover:border-slate-300 transition-colors">
                                                    <div className="flex items-center gap-2.5 truncate">
                                                        <i className={`${feat.icon || 'fas fa-star'} text-slate-500 text-sm shrink-0`} />
                                                        <div className="truncate">
                                                            <span className="font-semibold text-slate-800 truncate block">{feat.name}</span>
                                                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium mt-0.5">
                                                                <span className="bg-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded text-[9px] font-bold">
                                                                    {formatMoney(unitPrice)}/cr
                                                                </span>
                                                                <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-[9px] font-bold">
                                                                    {feat.action_cost ?? 1} cr/ação
                                                                </span>
                                                                <span>•</span>
                                                                <span>Subtotal: <strong className="text-slate-900 font-bold">{formatMoney(subtotal)}</strong></span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={feat.max_credits || 1000}
                                                            value={qty}
                                                            onChange={(e) => handleFeatureQtyChange(feat.id, e.target.value)}
                                                            className="w-16 px-2 py-1 text-center rounded-lg border border-slate-200 text-xs font-black bg-white focus:border-indigo-500"
                                                        />
                                                        <span className="text-[10px] font-bold text-slate-400">cr</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Rodapé do Modal */}
                                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                                    >
                                        {editingPlan ? 'Salvar Alterações' : 'Cadastrar Pacote'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
