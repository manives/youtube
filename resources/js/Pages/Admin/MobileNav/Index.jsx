import React, { useState, useMemo, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Swal from 'sweetalert2';

export default function MobileNavIndex({
    roles = [],
    configsMap = {},
    availableRoutes = [],
    suggestedRoutes = [],
    specialActions = [],
    curatedIcons = [],
    auth
}) {
    // 1. Role selecionada atualmente para edição
    const initialRole = roles.length > 0 ? (roles[0].slug || roles[0]) : 'compositor';
    const [selectedRole, setSelectedRole] = useState(initialRole);

    // 2. Estado local dos itens sendo editados para o perfil ativo
    const [roleItems, setRoleItems] = useState(() => {
        return configsMap[initialRole]?.items || [];
    });

    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Mockup active tab preview
    const [mockupActiveIndex, setMockupActiveIndex] = useState(0);

    // Role Search & Category Filter State
    const [roleSearch, setRoleSearch] = useState('');
    const [selectedRoleCategory, setSelectedRoleCategory] = useState('todos');

    // Icon Selector Modal State
    const [isIconModalOpen, setIsIconModalOpen] = useState(false);
    const [activeIconSlotIndex, setActiveIconSlotIndex] = useState(null);
    const [iconSearch, setIconSearch] = useState('');
    const [iconCategory, setIconCategory] = useState('sugeridos'); // 'sugeridos' | 'todos' | 'solid' | 'regular' | 'brands'
    const [visibleIconCount, setVisibleIconCount] = useState(120);
    const [allIcons, setAllIcons] = useState([]);

    // Carregar biblioteca completa de ícones FontAwesome (2.700+ ícones)
    useEffect(() => {
        const loadIcons = () => {
            if (window.FontAwesomeIcons) {
                const solid = (window.FontAwesomeIcons.solid || []).map(i => i.replace('fa-classic ', ''));
                const regular = (window.FontAwesomeIcons.regular || []).map(i => i.replace('fa-classic ', ''));
                const brands = (window.FontAwesomeIcons.brands || []).map(i => i.replace('fa-classic ', ''));
                
                const combined = [...solid, ...regular, ...brands];
                setAllIcons([...new Set(combined)]);
            }
        };

        if (window.FontAwesomeIcons) {
            loadIcons();
        } else {
            const script = document.createElement('script');
            script.src = '/js/fontawesome-icons.js';
            script.onload = loadIcons;
            document.body.appendChild(script);
        }
    }, []);

    // Copy Modal State
    const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
    const [copySourceRole, setCopySourceRole] = useState('');

    // Atualiza o estado local quando o admin troca de role
    useEffect(() => {
        if (configsMap[selectedRole]) {
            setRoleItems(JSON.parse(JSON.stringify(configsMap[selectedRole].items || [])));
            setHasUnsavedChanges(false);
            setMockupActiveIndex(0);
        }
    }, [selectedRole, configsMap]);

    const categoryDefinitions = [
        { id: 'todos', label: 'Todos os Perfis', icon: 'fas fa-th-large' },
        { id: 'artistico', label: 'Carreira Artística', icon: 'fas fa-music' },
        { id: 'gestao', label: 'Gestão & Negócios', icon: 'fas fa-chart-line' },
        { id: 'rifas', label: 'Sistema de Rifas', icon: 'fas fa-ticket-alt' },
        { id: 'admin', label: 'Administração', icon: 'fas fa-shield-alt' },
    ];

    // Role display info helper
    const getRoleInfo = (slug) => {
        const found = roles.find(r => (r.slug || r) === slug);
        const name = found?.name || slug;
        const category = found?.category || 'outros';
        const icon = found?.icon || 'fas fa-user';
        return { slug, name, category, icon };
    };

    const filteredRoles = useMemo(() => {
        return roles.filter(role => {
            const matchesCat = selectedRoleCategory === 'todos' || (role.category || 'outros') === selectedRoleCategory;
            const matchesSearch = !roleSearch.trim() || 
                (role.name || '').toLowerCase().includes(roleSearch.toLowerCase().trim()) || 
                (role.slug || '').toLowerCase().includes(roleSearch.toLowerCase().trim());
            return matchesCat && matchesSearch;
        });
    }, [roles, selectedRoleCategory, roleSearch]);

    // Handler para alterar campos de um slot
    const handleUpdateSlot = (index, field, value) => {
        setRoleItems(prev => {
            const updated = [...prev];
            if (field === 'is_special' && value === true) {
                // Desativa special dos outros itens para garantir apenas 1 botão de destaque
                updated.forEach((item, i) => {
                    item.is_special = (i === index);
                });
            } else {
                updated[index] = { ...updated[index], [field]: value };
            }
            return updated;
        });
        setHasUnsavedChanges(true);
    };

    // Adicionar novo slot (máximo 5)
    const handleAddSlot = () => {
        if (roleItems.length >= 5) {
            Swal.fire({
                icon: 'warning',
                title: 'Limite atingido',
                text: 'A barra de ferramentas mobile comporta no máximo 5 itens para garantir perfeita ergonomia.',
                confirmButtonColor: '#6366f1'
            });
            return;
        }
        setRoleItems(prev => [
            ...prev,
            {
                name: 'Novo Item',
                icon: 'fas fa-star',
                href: '/escritorio-virtual',
                action: null,
                is_special: false
            }
        ]);
        setHasUnsavedChanges(true);
    };

    // Remover slot
    const handleRemoveSlot = (index) => {
        if (roleItems.length <= 1) {
            Swal.fire({
                icon: 'warning',
                title: 'Mínimo de 1 item',
                text: 'A barra deve conter pelo menos 1 item.',
                confirmButtonColor: '#6366f1'
            });
            return;
        }
        setRoleItems(prev => prev.filter((_, i) => i !== index));
        setHasUnsavedChanges(true);
        if (mockupActiveIndex >= roleItems.length - 1) {
            setMockupActiveIndex(0);
        }
    };

    // Mover Slot para cima ou para baixo
    const handleMoveSlot = (index, direction) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= roleItems.length) return;
        setRoleItems(prev => {
            const updated = [...prev];
            const temp = updated[index];
            updated[index] = updated[targetIndex];
            updated[targetIndex] = temp;
            return updated;
        });
        setHasUnsavedChanges(true);
    };

    // Salvar configuração
    const handleSave = () => {
        setIsSaving(true);
        router.post(route('admin.mobile-nav.store'), {
            role_slug: selectedRole,
            items: roleItems
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setIsSaving(false);
                setHasUnsavedChanges(false);
                Swal.fire({
                    icon: 'success',
                    title: 'Salvo com sucesso!',
                    text: `A barra mobile do perfil '${getRoleInfo(selectedRole).name}' foi atualizada.`,
                    timer: 2000,
                    showConfirmButton: false
                });
            },
            onError: (errors) => {
                setIsSaving(false);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao salvar',
                    text: Object.values(errors)[0] || 'Verifique os campos preenchidos.',
                    confirmButtonColor: '#6366f1'
                });
            }
        });
    };

    // Restaurar padrões
    const handleReset = () => {
        Swal.fire({
            title: 'Restaurar Padrão?',
            text: `Deseja restaurar a barra do perfil '${getRoleInfo(selectedRole).name}' para a configuração original de fábrica?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            confirmButtonText: 'Sim, restaurar',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('admin.mobile-nav.reset'), {
                    role_slug: selectedRole
                }, {
                    preserveScroll: true,
                    onSuccess: () => {
                        setHasUnsavedChanges(false);
                    }
                });
            }
        });
    };

    // Copiar de outro perfil
    const handleCopy = () => {
        if (!copySourceRole) return;
        router.post(route('admin.mobile-nav.copy'), {
            from_role_slug: copySourceRole,
            to_role_slug: selectedRole
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setIsCopyModalOpen(false);
                setHasUnsavedChanges(false);
            }
        });
    };

    // Base list according to category
    const baseIconsForCategory = useMemo(() => {
        if (iconCategory === 'sugeridos') {
            return curatedIcons;
        }
        if (allIcons.length === 0) {
            return curatedIcons;
        }
        if (iconCategory === 'solid') {
            return allIcons.filter(icon => icon.startsWith('fa-solid') || icon.startsWith('fas '));
        }
        if (iconCategory === 'regular') {
            return allIcons.filter(icon => icon.startsWith('fa-regular') || icon.startsWith('far '));
        }
        if (iconCategory === 'brands') {
            return allIcons.filter(icon => icon.startsWith('fa-brands') || icon.startsWith('fab '));
        }
        return allIcons;
    }, [iconCategory, allIcons, curatedIcons]);

    // Filtered by search query
    const filteredIcons = useMemo(() => {
        if (!iconSearch.trim()) return baseIconsForCategory;
        const q = iconSearch.toLowerCase().trim();
        return baseIconsForCategory.filter(icon => icon.toLowerCase().includes(q));
    }, [baseIconsForCategory, iconSearch]);

    // Paginated icons for smooth rendering performance
    const paginatedIcons = useMemo(() => {
        return filteredIcons.slice(0, visibleIconCount);
    }, [filteredIcons, visibleIconCount]);

    // Reset pagination on category or search change
    useEffect(() => {
        setVisibleIconCount(120);
    }, [iconCategory, iconSearch]);

    // Handle scroll to load more
    const handleIconScroll = (e) => {
        const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
        if (scrollTop + clientHeight >= scrollHeight - 150) {
            setVisibleIconCount(prev => Math.min(prev + 120, filteredIcons.length));
        }
    };

    const activeRoleData = getRoleInfo(selectedRole);
    const hasCustomConfig = configsMap[selectedRole]?.has_custom;

    return (
        <AuthenticatedLayout>
            <Head title="Configuração da Barra Mobile" />

            <div className="max-w-[1600px] mx-auto pb-20 space-y-8">
                
                {/* ── HEADER ── */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 bg-white p-5 sm:p-8 rounded-[32px] border border-slate-100 shadow-sm">
                    <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl sm:text-2xl shadow-inner shrink-0 mt-0.5 sm:mt-0">
                            <i className="fas fa-mobile-alt"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                                    Área Administrativa
                                </span>
                                {hasCustomConfig ? (
                                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                                        <i className="fas fa-check-circle"></i> Customizado
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                                        Padrão do Sistema
                                    </span>
                                )}
                            </div>
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-800 tracking-tight mt-1">
                                Barra de Ferramentas Mobile
                            </h1>
                            <p className="text-xs sm:text-sm font-semibold text-slate-400 mt-0.5">
                                Configure e personalize a barra de navegação inferior exclusiva para cada perfil do sistema.
                            </p>
                        </div>
                    </div>

                    <div className="w-full md:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0">
                        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2.5">
                            <button
                                type="button"
                                onClick={() => setIsCopyModalOpen(true)}
                                className="px-3.5 sm:px-4 py-2.5 bg-slate-50 text-slate-700 hover:bg-slate-100 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider border border-slate-200/80 transition-all flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] whitespace-nowrap"
                                title="Copiar configuração de outro perfil"
                            >
                                <i className="fas fa-copy text-indigo-500"></i>
                                <span>Copiar Perfil</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleReset}
                                className="px-3.5 sm:px-4 py-2.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] whitespace-nowrap"
                                title="Restaurar padrão do sistema"
                            >
                                <i className="fas fa-undo"></i>
                                <span>Restaurar</span>
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] whitespace-nowrap"
                        >
                            {isSaving ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>}
                            <span>Salvar Alterações</span>
                        </button>
                    </div>
                </div>

                {/* ── SELECTOR DE PERFIS (CATEGORIZADO & PESQUISÁVEL) ── */}
                <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                                Selecione o perfil ({roles.length} identidades no sistema):
                            </span>
                            <h3 className="text-sm font-black text-slate-700 mt-1 flex items-center gap-2">
                                Editando agora: 
                                <span className="text-indigo-600 font-extrabold inline-flex items-center gap-1.5 bg-indigo-50 px-3 py-1 rounded-xl">
                                    <i className={`${activeRoleData.icon} text-xs`}></i>
                                    {activeRoleData.name}
                                </span>
                            </h3>
                        </div>

                        {/* Campo de pesquisa de perfis */}
                        <div className="relative w-full md:w-auto md:min-w-[260px]">
                            <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                            <input
                                type="text"
                                placeholder="Pesquisar perfil (ex: cantor, rifas, admin)..."
                                value={roleSearch}
                                onChange={(e) => setRoleSearch(e.target.value)}
                                className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                            />
                            {roleSearch && (
                                <button
                                    type="button"
                                    onClick={() => setRoleSearch('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Categorias de Perfis */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-slate-100">
                        {categoryDefinitions.map(cat => {
                            const count = cat.id === 'todos' ? roles.length : roles.filter(r => r.category === cat.id).length;
                            const isActive = selectedRoleCategory === cat.id;

                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setSelectedRoleCategory(cat.id)}
                                    className={`px-3 py-1.5 rounded-xl font-black text-[11px] uppercase tracking-wider whitespace-nowrap transition-all flex items-center gap-1.5 ${
                                        isActive
                                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                                    }`}
                                >
                                    <i className={`${cat.icon} text-xs`}></i>
                                    <span>{cat.label}</span>
                                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200/60 text-slate-600'}`}>
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Grid de Perfis */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 max-h-56 overflow-y-auto custom-scrollbar p-1">
                        {filteredRoles.map((role) => {
                            const slug = role.slug || role;
                            const name = role.name || slug;
                            const icon = role.icon || 'fas fa-user';
                            const isSelected = selectedRole === slug;
                            const isCustom = configsMap[slug]?.has_custom;

                            return (
                                <button
                                    key={slug}
                                    type="button"
                                    onClick={() => setSelectedRole(slug)}
                                    className={`p-3 rounded-2xl font-bold text-xs transition-all flex items-center gap-2.5 text-left border ${
                                        isSelected
                                            ? 'bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-900/20 scale-[1.02]'
                                            : 'bg-slate-50 hover:bg-white text-slate-700 border-slate-200/60 hover:border-indigo-300 hover:shadow-sm'
                                    }`}
                                >
                                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs shrink-0 ${
                                        isSelected ? 'bg-white/10 text-indigo-300' : 'bg-white text-indigo-600 border border-slate-100 shadow-sm'
                                    }`}>
                                        <i className={icon}></i>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="font-black truncate text-[11px] leading-tight">{name}</div>
                                        <div className="flex items-center gap-1 mt-0.5">
                                            {isCustom ? (
                                                <span className={`text-[8px] font-black uppercase px-1 rounded ${isSelected ? 'bg-emerald-500/30 text-emerald-300' : 'bg-emerald-100 text-emerald-700'}`}>
                                                    Custom
                                                </span>
                                            ) : (
                                                <span className="text-[8px] font-bold uppercase text-slate-400">
                                                    Padrão
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}

                        {filteredRoles.length === 0 && (
                            <div className="col-span-full py-8 text-center text-slate-400 text-xs font-bold">
                                <i className="fas fa-search text-2xl mb-1 opacity-40"></i>
                                <p>Nenhum perfil encontrado para "{roleSearch}".</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* ── WORKSPACE: BUILDER + MOCKUP PREVIEW ── */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                    
                    {/* ══ LADO ESQUERDO: CONFIGURADOR DE SLOTS (COL 7) ══ */}
                    <div className="xl:col-span-7 space-y-6">
                        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-slate-100 shadow-sm space-y-6">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                <div>
                                    <h3 className="text-lg font-black text-slate-800">
                                        Slots da Barra ({roleItems.length}/5)
                                    </h3>
                                    <p className="text-xs text-slate-400 font-semibold">
                                        Perfil: <strong className="text-indigo-600">{activeRoleData.name}</strong>
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleAddSlot}
                                    disabled={roleItems.length >= 5}
                                    className="px-4 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 disabled:opacity-40 rounded-xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-1.5"
                                >
                                    <i className="fas fa-plus"></i> Adicionar Slot
                                </button>
                            </div>

                            {/* Alerta de alterações não salvas */}
                            {hasUnsavedChanges && (
                                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-amber-800 text-xs font-bold animate-in fade-in">
                                    <div className="flex items-center gap-2">
                                        <i className="fas fa-exclamation-circle text-amber-500 text-sm"></i>
                                        <span>Existem alterações não salvas neste perfil.</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleSave}
                                        className="px-3 py-1 bg-amber-500 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-amber-600 transition-all"
                                    >
                                        Salvar Agora
                                    </button>
                                </div>
                            )}

                            {/* Lista de Slots */}
                            <div className="space-y-4">
                                {roleItems.map((slot, index) => {
                                    const isSpecial = Boolean(slot.is_special);
                                    const isTooLong = (slot.name || '').length > 12;

                                    return (
                                        <div
                                            key={index}
                                            className={`p-5 rounded-3xl border transition-all ${
                                                isSpecial
                                                    ? 'bg-gradient-to-r from-amber-50/50 to-orange-50/30 border-amber-200 shadow-sm'
                                                    : 'bg-slate-50/50 border-slate-200/80 hover:border-indigo-200'
                                            }`}
                                        >
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 pb-3 mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-7 h-7 rounded-xl bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0">
                                                        {index + 1}
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-black text-slate-800 text-sm">
                                                            {slot.name || `Slot ${index + 1}`}
                                                        </span>
                                                        {isSpecial && (
                                                            <span className="px-2 py-0.5 bg-amber-500 text-white text-[9px] font-black uppercase tracking-widest rounded-md shadow-sm">
                                                                Botão FAB Destaque
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Controles de Ordem e Exclusão */}
                                                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleMoveSlot(index, -1)}
                                                        disabled={index === 0}
                                                        className="w-8 h-8 rounded-lg bg-white text-slate-500 hover:text-indigo-600 disabled:opacity-30 border border-slate-200 flex items-center justify-center text-xs transition-all"
                                                        title="Mover para a esquerda/cima"
                                                    >
                                                        <i className="fas fa-arrow-up"></i>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleMoveSlot(index, 1)}
                                                        disabled={index === roleItems.length - 1}
                                                        className="w-8 h-8 rounded-lg bg-white text-slate-500 hover:text-indigo-600 disabled:opacity-30 border border-slate-200 flex items-center justify-center text-xs transition-all"
                                                        title="Mover para a direita/baixo"
                                                    >
                                                        <i className="fas fa-arrow-down"></i>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveSlot(index)}
                                                        className="w-8 h-8 rounded-lg bg-white text-rose-500 hover:bg-rose-500 hover:text-white border border-rose-200 flex items-center justify-center text-xs transition-all ml-1"
                                                        title="Remover Slot"
                                                    >
                                                        <i className="fas fa-trash-alt"></i>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Campos do Slot */}
                                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                                                
                                                {/* 1. Nome / Label */}
                                                <div className="sm:col-span-4 space-y-1.5">
                                                    <div className="flex items-center justify-between">
                                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                            Rótulo / Nome
                                                        </label>
                                                        <span className={`text-[9px] font-bold ${isTooLong ? 'text-amber-500' : 'text-slate-300'}`}>
                                                            {(slot.name || '').length}/12
                                                        </span>
                                                    </div>
                                                    <input
                                                        type="text"
                                                        value={slot.name || ''}
                                                        maxLength={20}
                                                        onChange={(e) => handleUpdateSlot(index, 'name', e.target.value)}
                                                        placeholder="Ex: Início, Notas..."
                                                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                                                    />
                                                    {isTooLong && (
                                                        <span className="text-[9px] text-amber-600 font-semibold block leading-tight">
                                                            Nomes longos podem truncar no mobile.
                                                        </span>
                                                    )}
                                                </div>

                                                {/* 2. Ícone */}
                                                <div className="sm:col-span-3 space-y-1.5">
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                                                        Ícone
                                                    </label>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setActiveIconSlotIndex(index);
                                                            setIsIconModalOpen(true);
                                                        }}
                                                        className="w-full px-3 py-2 bg-white border border-slate-200 hover:border-indigo-400 rounded-xl flex items-center justify-between gap-2 transition-all group"
                                                    >
                                                        <div className="flex items-center gap-2 truncate">
                                                            <i className={`${slot.icon} text-indigo-600 text-sm`}></i>
                                                            <span className="text-[10px] font-bold text-slate-600 truncate">
                                                                {(slot.icon || '').replace('fas fa-', '')}
                                                            </span>
                                                        </div>
                                                        <i className="fas fa-pencil-alt text-[10px] text-slate-300 group-hover:text-indigo-500"></i>
                                                    </button>
                                                </div>

                                                {/* 3. Destino / URL ou Ação */}
                                                <div className="sm:col-span-5 space-y-1.5">
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                                                        Destino / Ação
                                                    </label>
                                                    <select
                                                        value={slot.action ? `action:${slot.action}` : (slot.href || '')}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            if (val.startsWith('action:')) {
                                                                handleUpdateSlot(index, 'action', val.replace('action:', ''));
                                                                handleUpdateSlot(index, 'href', null);
                                                            } else {
                                                                handleUpdateSlot(index, 'href', val);
                                                                handleUpdateSlot(index, 'action', null);
                                                            }
                                                        }}
                                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                                                    >
                                                        <optgroup label="✨ Ações Especiais">
                                                            {specialActions.map(action => (
                                                                <option key={action.id} value={`action:${action.id}`}>
                                                                    ⚡ {action.name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                        <optgroup label="📌 Rotas Sugeridas">
                                                            {suggestedRoutes.map(r => (
                                                                <option key={r.url} value={r.url}>
                                                                    {r.name} ({r.url})
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                        <optgroup label="🌐 Todas as Rotas do Sistema">
                                                            {availableRoutes.map(url => (
                                                                <option key={url} value={url}>
                                                                    {url}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    </select>
                                                </div>
                                            </div>

                                            {/* Switch de Botão Central Especial / Destaque */}
                                            <div className="mt-4 pt-3 border-t border-slate-200/50 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <i className={`fas fa-gem ${isSpecial ? 'text-amber-500' : 'text-slate-300'} text-xs`}></i>
                                                    <span className="text-xs font-bold text-slate-600">
                                                        Destacar como botão circular central (FAB)
                                                    </span>
                                                </div>
                                                <label className="relative inline-flex items-center cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSpecial}
                                                        onChange={(e) => handleUpdateSlot(index, 'is_special', e.target.checked)}
                                                        className="sr-only peer"
                                                    />
                                                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                                                </label>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* ══ LADO DIREITO: MOCKUP INTERATIVO DO SMARTPHONE (COL 5) ══ */}
                    <div className="xl:col-span-5 flex flex-col items-center justify-center sticky top-6">
                        <div className="text-center mb-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full inline-flex items-center gap-1.5 shadow-sm">
                                <i className="fas fa-eye"></i> Mockup Preview em Tempo Real
                            </span>
                            <h4 className="text-sm font-black text-slate-700 mt-1">
                                Visualização Mobile para: <span className="text-indigo-600">{activeRoleData.name}</span>
                            </h4>
                        </div>

                        {/* Smartphone Device Frame */}
                        <div className="w-[340px] sm:w-[370px] h-[680px] bg-slate-900 rounded-[50px] p-3 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] border-4 border-slate-800 relative flex flex-col overflow-hidden">
                            
                            {/* Dynamic Island / Notch */}
                            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-50 flex items-center justify-end pr-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-700"></div>
                            </div>

                            {/* Inner Screen */}
                            <div className="w-full h-full bg-slate-50 rounded-[40px] overflow-hidden flex flex-col relative">
                                
                                {/* Status Bar */}
                                <div className="h-10 pt-2 px-6 flex items-center justify-between text-[11px] font-black text-slate-800 shrink-0 select-none">
                                    <span>09:41</span>
                                    <div className="flex items-center gap-1.5 text-[10px]">
                                        <i className="fas fa-signal"></i>
                                        <i className="fas fa-wifi"></i>
                                        <i className="fas fa-battery-full text-xs"></i>
                                    </div>
                                </div>

                                {/* Simulated App Body */}
                                <div className="flex-1 p-5 overflow-y-auto space-y-4 no-scrollbar pb-24">
                                    {/* App Header simulation */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center shadow-md">
                                                CT
                                            </div>
                                            <div>
                                                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 leading-none">Compositor Top</div>
                                                <div className="text-xs font-black text-slate-800">{activeRoleData.name}</div>
                                            </div>
                                        </div>
                                        <div className="w-8 h-8 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center text-slate-400 text-xs">
                                            <i className="fas fa-bell"></i>
                                        </div>
                                    </div>

                                    {/* Simulated Banner Card */}
                                    <div className="p-4 rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-xl shadow-indigo-200">
                                        <span className="text-[9px] font-black uppercase tracking-widest text-indigo-200 bg-white/10 px-2 py-0.5 rounded-full">
                                            Área de Trabalho
                                        </span>
                                        <h3 className="font-black text-base mt-2">Visão Geral</h3>
                                        <p className="text-[11px] text-indigo-100 opacity-80 mt-0.5">
                                            Simulação interativa dos botões de navegação.
                                        </p>
                                    </div>

                                    {/* Simulated Content Cards */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="p-3.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                                            <i className="fas fa-music text-indigo-500 mb-1.5"></i>
                                            <div className="text-[10px] font-black text-slate-400 uppercase">Músicas</div>
                                            <div className="text-base font-black text-slate-800">24</div>
                                        </div>
                                        <div className="p-3.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                                            <i className="fas fa-coins text-amber-500 mb-1.5"></i>
                                            <div className="text-[10px] font-black text-slate-400 uppercase">Créditos</div>
                                            <div className="text-base font-black text-slate-800">1.250</div>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm space-y-2">
                                        <div className="h-3 bg-slate-100 rounded-full w-2/3"></div>
                                        <div className="h-2.5 bg-slate-100 rounded-full w-full"></div>
                                        <div className="h-2.5 bg-slate-100 rounded-full w-4/5"></div>
                                    </div>
                                </div>

                                {/* ── THE LIVE BOTTOM NAV (RENDERED INSIDE PHONE MOCKUP) ── */}
                                <div className="absolute bottom-0 inset-x-0 bg-white/90 backdrop-blur-xl border-t border-slate-100 px-1 pb-3 pt-1 z-30 rounded-b-[40px]">
                                    <div className="flex justify-around items-end h-14 w-full">
                                        {roleItems.map((item, idx) => {
                                            const isActive = mockupActiveIndex === idx;
                                            const isSpecial = Boolean(item.is_special);

                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => setMockupActiveIndex(idx)}
                                                    className="relative flex-1 flex flex-col items-center justify-center transition-all focus:outline-none"
                                                >
                                                    {isSpecial ? (
                                                        <div className="absolute -top-[48px] text-white w-[54px] h-[54px] rounded-full flex items-center justify-center shadow-xl shadow-amber-500/50 border-4 border-white bg-amber-500 active:scale-95 transition-transform z-10">
                                                            <i className={`${item.icon || 'fas fa-star'} text-xl`}></i>
                                                        </div>
                                                    ) : (
                                                        <div className={`flex flex-col items-center justify-center w-full transition-all ${isActive ? 'text-indigo-600 font-black' : 'text-slate-400 font-bold'}`}>
                                                            <div className={`text-base mb-0.5 transition-transform ${isActive ? 'scale-110' : ''}`}>
                                                                <i className={item.icon || 'fas fa-circle'}></i>
                                                            </div>
                                                            <span className="text-[8px] tracking-tight uppercase truncate max-w-[56px] text-center">
                                                                {item.name || 'Item'}
                                                            </span>
                                                            {isActive && (
                                                                <div className="absolute top-0 w-6 h-0.5 bg-indigo-600 rounded-b-full shadow-[0_2px_8px_rgba(79,70,229,0.4)]"></div>
                                                            )}
                                                        </div>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    
                                    {/* Home Indicator Bar */}
                                    <div className="w-28 h-1 bg-slate-300 rounded-full mx-auto mt-2"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ══ MODAL DE SELEÇÃO DE ÍCONES (2.700+ ÍCONES COM CATEGORIAS) ══ */}
            {isIconModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
                    <div className="relative w-full max-w-2xl bg-white rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
                        <ModalHeader
                            title="Selecionar Ícone"
                            subtitle={`Biblioteca completa com ${allIcons.length > 0 ? allIcons.length : '2.700+'} ícones`}
                            icon="fas fa-icons"
                            onClose={() => setIsIconModalOpen(false)}
                            roundedTop="rounded-t-[32px]"
                        />

                        {/* Top Filters & Search */}
                        <div className="p-5 border-b border-slate-100 space-y-3 bg-slate-50/50">
                            {/* Search bar */}
                            <div className="relative">
                                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                <input
                                    type="text"
                                    placeholder="Pesquise por nome em inglês ou português (ex: music, coins, star, users, heart)..."
                                    value={iconSearch}
                                    onChange={(e) => setIconSearch(e.target.value)}
                                    className="w-full pl-10 pr-10 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                                />
                                {iconSearch && (
                                    <button
                                        type="button"
                                        onClick={() => setIconSearch('')}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 w-6 h-6 flex items-center justify-center"
                                    >
                                        <i className="fas fa-times text-xs"></i>
                                    </button>
                                )}
                            </div>

                            {/* Category Filter Tabs */}
                            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                                {[
                                    { id: 'sugeridos', label: '🌟 Populares', count: curatedIcons.length },
                                    { id: 'todos', label: `🗂️ Todos (${allIcons.length > 0 ? allIcons.length : '2.7k'})` },
                                    { id: 'solid', label: '🏷️ Sólidos' },
                                    { id: 'regular', label: '📄 Linhas (Regular)' },
                                    { id: 'brands', label: '🌐 Marcas' },
                                ].map(cat => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setIconCategory(cat.id)}
                                        className={`px-3 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-wider whitespace-nowrap transition-all ${
                                            iconCategory === cat.id
                                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                                        }`}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>

                            {/* Quick Search Tag Chips */}
                            <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[10px] text-slate-400 font-bold">
                                <span>Atalhos:</span>
                                {['music', 'video', 'coins', 'file', 'user', 'bell', 'star', 'chart', 'shield', 'check'].map(tag => (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => {
                                            setIconSearch(tag);
                                            setIconCategory('todos');
                                        }}
                                        className="px-2 py-0.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 rounded-md text-[9px] font-bold text-slate-600 transition-colors"
                                    >
                                        #{tag}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Status bar */}
                        <div className="px-6 py-2 bg-slate-100/70 border-b border-slate-200/60 flex items-center justify-between text-[10px] font-bold text-slate-500">
                            <span>Exibindo {paginatedIcons.length} de {filteredIcons.length} ícones</span>
                            {activeIconSlotIndex !== null && (
                                <span className="flex items-center gap-1.5">
                                    Atual: <i className={`${roleItems[activeIconSlotIndex]?.icon} text-indigo-600`}></i> 
                                    <strong className="text-slate-700">{roleItems[activeIconSlotIndex]?.icon}</strong>
                                </span>
                            )}
                        </div>

                        {/* Grid with Infinite Scroll */}
                        <div 
                            className="p-5 overflow-y-auto custom-scrollbar flex-1 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5 max-h-[460px]"
                            onScroll={handleIconScroll}
                        >
                            {paginatedIcons.map((iconClass) => {
                                const isSelected = activeIconSlotIndex !== null && roleItems[activeIconSlotIndex]?.icon === iconClass;
                                const cleanName = iconClass.replace(/^(fa-solid|fa-regular|fa-brands|fas|far|fab) fa-/, '');

                                return (
                                    <button
                                        key={iconClass}
                                        type="button"
                                        onClick={() => {
                                            if (activeIconSlotIndex !== null) {
                                                handleUpdateSlot(activeIconSlotIndex, 'icon', iconClass);
                                            }
                                            setIsIconModalOpen(false);
                                        }}
                                        className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 border transition-all group ${
                                            isSelected
                                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-200 scale-105'
                                                : 'bg-white hover:bg-indigo-50/80 text-slate-600 hover:text-indigo-600 border-slate-100 hover:border-indigo-200 shadow-sm'
                                        }`}
                                        title={iconClass}
                                    >
                                        <i className={`${iconClass} text-lg transition-transform group-hover:scale-110`}></i>
                                        <span className="text-[8px] font-bold truncate max-w-full text-center leading-tight">
                                            {cleanName}
                                        </span>
                                    </button>
                                );
                            })}

                            {filteredIcons.length === 0 && (
                                <div className="col-span-full py-12 text-center text-slate-400">
                                    <i className="fas fa-search text-3xl mb-2 opacity-40"></i>
                                    <p className="text-xs font-bold">Nenhum ícone encontrado para "{iconSearch}"</p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (activeIconSlotIndex !== null) {
                                                handleUpdateSlot(activeIconSlotIndex, 'icon', `fas fa-${iconSearch.trim()}`);
                                            }
                                            setIsIconModalOpen(false);
                                        }}
                                        className="mt-3 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-colors"
                                    >
                                        Usar como classe personalizada: "fas fa-{iconSearch.trim()}"
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ══ MODAL DE COPIAR CONFIGURAÇÃO ══ */}
            {isCopyModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
                    <div className="relative w-full max-w-md bg-white rounded-[32px] shadow-2xl overflow-hidden">
                        <ModalHeader
                            title="Copiar Configuração"
                            subtitle={`Duplicar itens para '${activeRoleData.name}'`}
                            icon="fas fa-clone"
                            onClose={() => setIsCopyModalOpen(false)}
                            roundedTop="rounded-t-[32px]"
                        />
                        <div className="p-6 space-y-4">
                            <label className="text-xs font-bold text-slate-600 block">
                                Selecione o perfil de origem:
                            </label>
                            <select
                                value={copySourceRole}
                                onChange={(e) => setCopySourceRole(e.target.value)}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500/20"
                            >
                                <option value="">-- Escolha um perfil de origem --</option>
                                {['artistico', 'gestao', 'rifas', 'admin', 'outros'].map(catKey => {
                                    const catRoles = roles.filter(r => (r.slug || r) !== selectedRole && (r.category || 'outros') === catKey);
                                    if (catRoles.length === 0) return null;
                                    const catDef = categoryDefinitions.find(c => c.id === catKey);
                                    return (
                                        <optgroup key={catKey} label={`✦ ${catDef?.label || 'Outros'}`}>
                                            {catRoles.map(r => {
                                                const slug = r.slug || r;
                                                const name = r.name || slug;
                                                const isCustom = configsMap[slug]?.has_custom;
                                                return (
                                                    <option key={slug} value={slug}>
                                                        {name} {isCustom ? '✨ (Customizado)' : ''}
                                                    </option>
                                                );
                                            })}
                                        </optgroup>
                                    );
                                })}
                            </select>

                            <button
                                type="button"
                                disabled={!copySourceRole}
                                onClick={handleCopy}
                                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-200 transition-all disabled:opacity-40"
                            >
                                Confirmar e Copiar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
