import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconPicker from '@/components/IconPicker';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import { Head, useForm, router } from '@inertiajs/react';
import { 
    Plus, 
    Trash2, 
    Edit2, 
    FolderPlus, 
    Music, 
    Search, 
    Check, 
    X, 
    ChevronDown, 
    ChevronRight, 
    Layers, 
    EyeOff
} from 'lucide-react';
import Swal from 'sweetalert2';

/**
 * Calcula estilo e cor com contraste ideal para o ícone do gênero.
 * Se a cor de fundo for branca, muito clara ou vazia, aplica um tom cinza elegante (#64748b)
 * e borda sutil (#e2e8f0), evitando o aspecto de "branco no branco".
 */
export function getIconColorStyle(bgColor) {
    if (!bgColor) {
        return { backgroundColor: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' };
    }
    
    let hex = String(bgColor).trim().replace('#', '');
    if (hex.length === 3) {
        hex = hex.split('').map(c => c + c).join('');
    }
    
    // Branco ou quase branco
    if (hex.toLowerCase() === 'ffffff' || hex.toLowerCase() === 'fff' || hex.toLowerCase() === 'white') {
        return { 
            backgroundColor: '#f8fafc', 
            color: '#64748b', 
            border: '1px solid #e2e8f0' 
        };
    }
    
    // Cálculo de luminância relativa YIQ
    if (hex.length === 6) {
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        
        if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
            const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
            if (yiq >= 195) {
                return { 
                    backgroundColor: `#${hex}`, 
                    color: '#475569', 
                    border: '1px solid #cbd5e1' 
                };
            }
        }
    }
    
    return { 
        backgroundColor: `#${hex}`, 
        color: '#ffffff' 
    };
}

export default function GenerosIndex({ auth, generos, mainGenresList, filters, stats }) {
    const generosList = Array.isArray(generos) ? generos : (generos?.data || []);
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [statusFilter, setStatusFilter] = useState(filters?.status || 'all');
    const [expandedGenres, setExpandedGenres] = useState(() => {
        const initial = {};
        generosList.forEach(g => {
            initial[g.id] = (filters?.search ? true : false);
        });
        return initial;
    });

    // Estados dos Modais
    const [isGenreModalOpen, setIsGenreModalOpen] = useState(false);
    const [isSubgenreModalOpen, setIsSubgenreModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);

    // Form para Gênero Principal
    const genreForm = useForm({
        name: '',
        description: '',
        icon: 'fas fa-guitar',
        color: '#4f46e5',
        sort_order: 0,
        is_active: true,
        parent_id: null,
    });

    // Form para Subgênero
    const subgenreForm = useForm({
        parent_id: '',
        name: '',
        description: '',
        icon: 'fas fa-music',
        color: '#64748b',
        sort_order: 0,
        is_active: true,
    });

    // Paleta de cores recomendadas
    const PRESET_COLORS = [
        '#4f46e5', '#3b82f6', '#06b6d4', '#10b981', 
        '#84cc16', '#eab308', '#f97316', '#ef4444', 
        '#ec4899', '#8b5cf6', '#64748b', '#0f172a'
    ];

    // Alternar visualização dos subgêneros de um gênero principal
    const toggleExpand = (genreId) => {
        setExpandedGenres(prev => ({
            ...prev,
            [genreId]: !prev[genreId]
        }));
    };

    const expandAll = () => {
        const next = {};
        generosList.forEach(g => { next[g.id] = true; });
        setExpandedGenres(next);
    };

    const collapseAll = () => {
        setExpandedGenres({});
    };

    // Aplicar filtros
    const handleFilterSubmit = (e) => {
        if (e) e.preventDefault();
        router.get(route('admin.generos.index'), {
            search: searchTerm,
            status: statusFilter
        }, { preserveState: true, replace: true });
    };

    // Abrir modal de criação de gênero principal
    const openCreateGenreModal = () => {
        genreForm.clearErrors();
        genreForm.reset();
        genreForm.setData({
            name: '',
            description: '',
            icon: 'fas fa-guitar',
            color: '#4f46e5',
            sort_order: (generos?.length || 0) + 1,
            is_active: true,
            parent_id: null,
        });
        setEditingItem(null);
        setIsGenreModalOpen(true);
    };

    // Abrir modal de edição de gênero principal
    const openEditGenreModal = (genre) => {
        genreForm.clearErrors();
        genreForm.setData({
            name: genre.name,
            description: genre.description || '',
            icon: genre.icon || 'fas fa-guitar',
            color: genre.color || '#4f46e5',
            sort_order: genre.sort_order || 0,
            is_active: Boolean(genre.is_active),
            parent_id: null,
        });
        setEditingItem(genre);
        setIsGenreModalOpen(true);
    };

    // Abrir modal de criação de subgênero
    const openCreateSubgenreModal = (preselectedParentId = null) => {
        subgenreForm.clearErrors();
        subgenreForm.reset();
        subgenreForm.setData({
            parent_id: preselectedParentId ? String(preselectedParentId) : (mainGenresList?.[0]?.id ? String(mainGenresList[0].id) : ''),
            name: '',
            description: '',
            icon: 'fas fa-music',
            color: '#64748b',
            sort_order: 0,
            is_active: true,
        });
        setEditingItem(null);
        setIsSubgenreModalOpen(true);
    };

    // Abrir modal de edição de subgênero
    const openEditSubgenreModal = (subgenre) => {
        subgenreForm.clearErrors();
        subgenreForm.setData({
            parent_id: String(subgenre.parent_id),
            name: subgenre.name,
            description: subgenre.description || '',
            icon: subgenre.icon || 'fas fa-music',
            color: subgenre.color || '#64748b',
            sort_order: subgenre.sort_order || 0,
            is_active: Boolean(subgenre.is_active),
        });
        setEditingItem(subgenre);
        setIsSubgenreModalOpen(true);
    };

    // Submissão do Gênero Principal
    const handleGenreSubmit = (e) => {
        e.preventDefault();
        if (editingItem) {
            genreForm.put(route('admin.generos.update', editingItem.id), {
                onSuccess: () => {
                    setIsGenreModalOpen(false);
                    Swal.fire({
                        icon: 'success',
                        title: 'Atualizado!',
                        text: 'Gênero musical atualizado com sucesso.',
                        timer: 2000,
                        showConfirmButton: false
                    });
                },
                onError: (errors) => {
                    const firstError = Object.values(errors)[0] || 'Erro ao atualizar gênero musical.';
                    Swal.fire({
                        icon: 'error',
                        title: 'Atenção',
                        text: firstError
                    });
                }
            });
        } else {
            genreForm.post(route('admin.generos.store'), {
                onSuccess: () => {
                    setIsGenreModalOpen(false);
                    Swal.fire({
                        icon: 'success',
                        title: 'Cadastrado!',
                        text: 'Gênero musical cadastrado com sucesso.',
                        timer: 2000,
                        showConfirmButton: false
                    });
                },
                onError: (errors) => {
                    const firstError = Object.values(errors)[0] || 'Erro ao cadastrar gênero musical.';
                    Swal.fire({
                        icon: 'error',
                        title: 'Atenção',
                        text: firstError
                    });
                }
            });
        }
    };

    // Submissão do Subgênero
    const handleSubgenreSubmit = (e) => {
        e.preventDefault();
        if (editingItem) {
            subgenreForm.put(route('admin.generos.update', editingItem.id), {
                onSuccess: () => {
                    setIsSubgenreModalOpen(false);
                    if (subgenreForm.data.parent_id) {
                        setExpandedGenres(prev => ({ ...prev, [subgenreForm.data.parent_id]: true }));
                    }
                    Swal.fire({
                        icon: 'success',
                        title: 'Atualizado!',
                        text: 'Subgênero atualizado com sucesso.',
                        timer: 2000,
                        showConfirmButton: false
                    });
                },
                onError: (errors) => {
                    const firstError = Object.values(errors)[0] || 'Erro ao atualizar subgênero.';
                    Swal.fire({
                        icon: 'error',
                        title: 'Atenção',
                        text: firstError
                    });
                }
            });
        } else {
            subgenreForm.post(route('admin.generos.store'), {
                onSuccess: () => {
                    setIsSubgenreModalOpen(false);
                    if (subgenreForm.data.parent_id) {
                        setExpandedGenres(prev => ({ ...prev, [subgenreForm.data.parent_id]: true }));
                    }
                    Swal.fire({
                        icon: 'success',
                        title: 'Cadastrado!',
                        text: 'Subgênero cadastrado com sucesso.',
                        timer: 2000,
                        showConfirmButton: false
                    });
                },
                onError: (errors) => {
                    const firstError = Object.values(errors)[0] || 'Erro ao cadastrar subgênero.';
                    Swal.fire({
                        icon: 'error',
                        title: 'Atenção',
                        text: firstError
                    });
                }
            });
        }
    };

    // Toggle de Status
    const handleToggleStatus = (item) => {
        router.post(route('admin.generos.toggle', item.id), {}, {
            preserveScroll: true
        });
    };

    // Exclusão com confirmação
    const handleDelete = (item, isSubgenre = false) => {
        if (!isSubgenre && item.children && item.children.length > 0) {
            Swal.fire({
                title: 'Atenção!',
                text: `O gênero "${item.name}" possui ${item.children.length} subgênero(s) vinculado(s). Exclua ou realoque os subgêneros primeiro.`,
                icon: 'warning',
                confirmButtonColor: '#4f46e5',
                confirmButtonText: 'Entendido'
            });
            return;
        }

        Swal.fire({
            title: `Excluir ${isSubgenre ? 'Subgênero' : 'Gênero'}?`,
            text: `Deseja realmente remover "${item.name}"?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('admin.generos.destroy', item.id), {
                    preserveScroll: true
                });
            }
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Gêneros & Subgêneros"
            headerSubtitle="Gestão hierárquica e categorização musical da plataforma."
            headerActions={
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => openCreateSubgenreModal()}
                        className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                        <FolderPlus className="w-4 h-4 text-indigo-400" />
                        <span className="hidden sm:inline">Novo</span> Subgênero
                    </button>
                    <button
                        onClick={openCreateGenreModal}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                        <Plus className="w-4 h-4" />
                        <span className="hidden sm:inline">Novo</span> Gênero Principal
                    </button>
                </div>
            }
        >
            <Head title="Gêneros & Subgêneros Musicais" />

            <div className="space-y-6 max-w-7xl mx-auto pb-28 sm:pb-20">
                {/* CARDS DE ESTATÍSTICAS */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                            <Layers className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Gêneros Principais</p>
                            <h3 className="text-2xl font-black text-slate-800">{stats?.total_generos || 0}</h3>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-600 shrink-0">
                            <Music className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Subgêneros</p>
                            <h3 className="text-2xl font-black text-slate-800">{stats?.total_subgeneros || 0}</h3>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                            <Check className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Categorias Ativas</p>
                            <h3 className="text-2xl font-black text-slate-800">{stats?.total_ativos || 0}</h3>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600 shrink-0">
                            <EyeOff className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Inativas</p>
                            <h3 className="text-2xl font-black text-slate-800">{stats?.total_inativos || 0}</h3>
                        </div>
                    </div>
                </div>

                {/* BARRA DE BUSCA E FILTROS */}
                <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
                    <form onSubmit={handleFilterSubmit} className="flex-1 w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                        {/* Campo de Busca */}
                        <div className="relative flex-1 min-w-0">
                            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Buscar por gênero ou subgênero..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-10 py-3 sm:py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchTerm('');
                                        router.get(route('admin.generos.index'), {
                                            search: '',
                                            status: statusFilter
                                        }, { preserveState: true, replace: true });
                                    }}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                                    title="Limpar busca"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        {/* Filtros e Botão */}
                        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    router.get(route('admin.generos.index'), {
                                        search: searchTerm,
                                        status: e.target.value
                                    }, { preserveState: true, replace: true });
                                }}
                                className="flex-1 sm:flex-initial px-4 py-3 sm:py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none cursor-pointer shrink-0"
                            >
                                <option value="all">Todos os Status</option>
                                <option value="active">Somente Ativos</option>
                                <option value="inactive">Somente Inativos</option>
                            </select>

                            <button
                                type="submit"
                                className="px-5 py-3 sm:py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all shrink-0 cursor-pointer shadow-xs active:scale-95 flex items-center justify-center gap-1.5"
                            >
                                <Search className="w-3.5 h-3.5 sm:hidden" />
                                <span>Filtrar</span>
                            </button>
                        </div>
                    </form>

                    {/* Ações de Expandir / Recolher */}
                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2.5 md:pt-0 border-t border-slate-100 md:border-0">
                        <button
                            type="button"
                            onClick={expandAll}
                            className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all cursor-pointer"
                        >
                            Expandir Todos
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                            type="button"
                            onClick={collapseAll}
                            className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all cursor-pointer"
                        >
                            Recolher
                        </button>
                    </div>
                </div>

                {/* LISTAGEM HIERÁRQUICA DE GÊNEROS E SUBGÊNEROS */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                    {generosList.length === 0 ? (
                        <div className="p-16 text-center">
                            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-400">
                                <Music className="w-8 h-8" />
                            </div>
                            <h3 className="text-lg font-black text-slate-700 uppercase tracking-tight">Nenhum gênero encontrado</h3>
                            <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                                Não encontramos nenhum gênero ou subgênero correspondente aos filtros aplicados.
                            </p>
                            <button
                                onClick={openCreateGenreModal}
                                className="mt-6 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/30 inline-flex items-center gap-2 cursor-pointer"
                            >
                                <Plus className="w-4 h-4" />
                                Cadastrar Primeiro Gênero
                            </button>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {generosList.map((genre) => {
                                const isExpanded = Boolean(expandedGenres[genre.id]);
                                const hasChildren = genre.children && genre.children.length > 0;

                                return (
                                    <div key={genre.id} className="transition-colors hover:bg-slate-50/50">
                                        {/* LINHA DO GÊNERO PRINCIPAL */}
                                        <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3.5 md:gap-4">
                                            {/* Informações Principais & Expand Button */}
                                            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleExpand(genre.id)}
                                                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                                                        hasChildren 
                                                            ? 'hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 cursor-pointer active:scale-95 bg-slate-50 sm:bg-transparent' 
                                                            : 'opacity-25 cursor-default'
                                                    }`}
                                                    disabled={!hasChildren}
                                                    title={hasChildren ? (isExpanded ? 'Recolher subgêneros' : 'Ver subgêneros') : 'Sem subgêneros'}
                                                >
                                                    {isExpanded ? (
                                                        <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                                                    ) : (
                                                        <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
                                                    )}
                                                </button>

                                                {/* Ícone com Cor Personalizada e Contraste Inteligente */}
                                                <div 
                                                    className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-xs shrink-0"
                                                    style={getIconColorStyle(genre.color)}
                                                >
                                                    <i className={`${genre.icon || 'fas fa-guitar'} text-sm`}></i>
                                                </div>

                                                {/* Nome, Slug e Descrição */}
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <h4 className="text-sm sm:text-base font-black text-slate-800 tracking-tight">
                                                            {genre.name}
                                                        </h4>
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-600 shrink-0">
                                                            /{genre.slug}
                                                        </span>
                                                        {genre.is_system && (
                                                            <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-purple-50 text-purple-600 border border-purple-200 shrink-0">
                                                                Sistema
                                                            </span>
                                                        )}
                                                    </div>
                                                    {genre.description && (
                                                        <p className="text-xs text-slate-500 truncate mt-0.5">
                                                            {genre.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Badges de Contagem, Status & Ações */}
                                            <div className="flex items-center justify-between md:justify-end gap-2 sm:gap-3 shrink-0 pt-2.5 md:pt-0 border-t border-slate-100/80 md:border-0 pl-11 md:pl-0">
                                                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                                    {/* Badge de Subgêneros */}
                                                    <button
                                                        type="button"
                                                        onClick={() => hasChildren && toggleExpand(genre.id)}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
                                                            hasChildren 
                                                                ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer' 
                                                                : 'bg-slate-100 text-slate-400 cursor-default'
                                                        }`}
                                                        disabled={!hasChildren}
                                                    >
                                                        <Music className="w-3.5 h-3.5 shrink-0" />
                                                        <span>{genre.children_count || genre.children?.length || 0} subgêneros</span>
                                                    </button>

                                                    {/* Badge de Status / Toggle */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleStatus(genre)}
                                                        className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                                                            genre.is_active
                                                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/60'
                                                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                                                        }`}
                                                        title="Clique para alterar o status"
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${genre.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                                                        <span>{genre.is_active ? 'Ativo' : 'Inativo'}</span>
                                                    </button>
                                                </div>

                                                {/* Ações do Gênero Principal */}
                                                <div className="flex items-center gap-1 bg-slate-50 sm:bg-transparent p-0.5 sm:p-0 rounded-xl">
                                                    <button
                                                        type="button"
                                                        onClick={() => openCreateSubgenreModal(genre.id)}
                                                        className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:bg-white sm:hover:bg-indigo-50 transition-all cursor-pointer active:scale-95"
                                                        title="Adicionar Subgênero neste gênero"
                                                    >
                                                        <Plus className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditGenreModal(genre)}
                                                        className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-blue-600 hover:bg-white sm:hover:bg-blue-50 transition-all cursor-pointer active:scale-95"
                                                        title="Editar Gênero"
                                                    >
                                                        <Edit2 className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(genre, false)}
                                                        className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-white sm:hover:bg-rose-50 transition-all cursor-pointer active:scale-95"
                                                        title="Excluir Gênero"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* ÁREA EXPANSÍVEL: LISTA DE SUBGÊNEROS */}
                                        {isExpanded && (
                                            <div className="bg-slate-50/80 px-3 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100">
                                                {genre.children && genre.children.length > 0 ? (
                                                    <div className="space-y-2.5">
                                                        <div className="flex items-center justify-between text-[11px] font-black text-slate-400 uppercase tracking-wider px-2 pb-1">
                                                            <span>Subgêneros ({genre.children.length})</span>
                                                            <span className="hidden sm:inline">Status & Ações</span>
                                                        </div>
                                                        {genre.children.map((sub) => (
                                                            <div 
                                                                key={sub.id}
                                                                className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/70 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:border-slate-300 transition-all"
                                                            >
                                                                {/* Identificação do Subgênero */}
                                                                <div className="flex items-center gap-3 min-w-0 flex-1 pl-1 sm:pl-2">
                                                                    <div className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></div>
                                                                    <div className="min-w-0 flex-1">
                                                                        <div className="flex items-center gap-2 flex-wrap">
                                                                            <h5 className="text-sm font-bold text-slate-800 tracking-tight">
                                                                                {sub.name}
                                                                            </h5>
                                                                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-500 shrink-0">
                                                                                /{sub.slug}
                                                                            </span>
                                                                        </div>
                                                                        {sub.description && (
                                                                            <p className="text-xs text-slate-400 truncate mt-0.5">
                                                                                {sub.description}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Status & Ações */}
                                                                <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0 pl-5 sm:pl-0 pt-2 sm:pt-0 border-t border-slate-100 sm:border-0">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleToggleStatus(sub)}
                                                                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 ${
                                                                            sub.is_active
                                                                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/60'
                                                                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                                                                        }`}
                                                                        title="Alterar status do subgênero"
                                                                    >
                                                                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${sub.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                                                                        <span>{sub.is_active ? 'Ativo' : 'Inativo'}</span>
                                                                    </button>

                                                                    <div className="flex items-center gap-1 bg-slate-50 sm:bg-transparent p-0.5 sm:p-0 rounded-xl">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => openEditSubgenreModal(sub)}
                                                                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-blue-600 hover:bg-white sm:hover:bg-blue-50 transition-all cursor-pointer active:scale-95"
                                                                            title="Editar Subgênero"
                                                                        >
                                                                            <Edit2 className="w-3.5 h-3.5" />
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleDelete(sub, true)}
                                                                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-white sm:hover:bg-rose-50 transition-all cursor-pointer active:scale-95"
                                                                            title="Excluir Subgênero"
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-6 px-4 text-xs text-slate-400 bg-white/60 rounded-2xl border border-dashed border-slate-200">
                                                        <p className="mb-2">Nenhum subgênero cadastrado neste gênero.</p>
                                                        <button 
                                                            type="button"
                                                            onClick={() => openCreateSubgenreModal(genre.id)}
                                                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold transition-all cursor-pointer active:scale-95"
                                                        >
                                                            <Plus className="w-3.5 h-3.5" />
                                                            Cadastrar Primeiro Subgênero
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Paginação */}
                    {generos?.links && (
                        <DataTablePagination pagination={generos} />
                    )}
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════ */}
            {/* MODAL: CRIAR / EDITAR GÊNERO PRINCIPAL                         */}
            {/* ═══════════════════════════════════════════════════════════════ */}
            {isGenreModalOpen && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
                    <div className="bg-white rounded-[32px] sm:rounded-[36px] shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[90vh] my-auto flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 relative z-[1001]">
                        {/* Modal Header */}
                        <div className="px-7 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                            <div className="flex items-center gap-3.5">
                                <div 
                                    className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-xs shrink-0"
                                    style={getIconColorStyle(genreForm.data.color)}
                                >
                                    <i className={`${genreForm.data.icon || 'fas fa-guitar'} text-base`}></i>
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-800 tracking-tight">
                                        {editingItem ? 'Editar Gênero Musical' : 'Novo Gênero Principal'}
                                    </h3>
                                    <p className="text-xs text-slate-400 font-medium">
                                        Categoria raiz que agrupará subgêneros e faixas musicais.
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsGenreModalOpen(false)}
                                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleGenreSubmit} className="p-7 sm:p-8 space-y-5 overflow-y-auto flex-1">
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                    Nome do Gênero <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Ex: Sertanejo, Gospel, Forró, Trap..."
                                    value={genreForm.data.name}
                                    onChange={(e) => genreForm.setData('name', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                                />
                                {genreForm.errors.name && (
                                    <p className="text-xs text-rose-500 mt-1 font-bold">{genreForm.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                    Descrição Breve
                                </label>
                                <textarea
                                    rows={2}
                                    placeholder="Breve descrição ou estilo musical..."
                                    value={genreForm.data.description}
                                    onChange={(e) => genreForm.setData('description', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                                />
                            </div>

                            {/* Seletor de Ícone FontAwesome com IconPicker em 100% da largura */}
                            <div className="w-full">
                                <IconPicker
                                    label="Ícone do Gênero"
                                    value={genreForm.data.icon}
                                    onChange={(newIcon) => genreForm.setData('icon', newIcon)}
                                />
                            </div>

                            {/* Cor e Cores Sugeridas */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                        Cor do Gênero
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="color"
                                            value={genreForm.data.color || '#4f46e5'}
                                            onChange={(e) => genreForm.setData('color', e.target.value)}
                                            className="w-10 h-10 rounded-2xl border border-slate-200 cursor-pointer p-0.5 bg-white shrink-0"
                                        />
                                        <input
                                            type="text"
                                            value={genreForm.data.color || '#4f46e5'}
                                            onChange={(e) => genreForm.setData('color', e.target.value)}
                                            className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                        Cores Sugeridas
                                    </label>
                                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                                        {PRESET_COLORS.map(c => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => genreForm.setData('color', c)}
                                                className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                                                    genreForm.data.color === c ? 'scale-125 ring-2 ring-indigo-500 ring-offset-2' : 'hover:scale-110'
                                                }`}
                                                style={{ backgroundColor: c }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Ordem de Exibição e Status Inicial */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                        Ordem de Exibição
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={genreForm.data.sort_order}
                                        onChange={(e) => genreForm.setData('sort_order', parseInt(e.target.value) || 0)}
                                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                        Status Inicial
                                    </label>
                                    <select
                                        value={genreForm.data.is_active ? '1' : '0'}
                                        onChange={(e) => genreForm.setData('is_active', e.target.value === '1')}
                                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none cursor-pointer"
                                    >
                                        <option value="1">Ativo (Visível)</option>
                                        <option value="0">Inativo (Oculto)</option>
                                    </select>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="pt-5 flex items-center justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsGenreModalOpen(false)}
                                    className="px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={genreForm.processing}
                                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/30 transition-all cursor-pointer active:scale-95"
                                >
                                    {genreForm.processing ? 'Salvando...' : (editingItem ? 'Atualizar Gênero' : 'Cadastrar Gênero')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════ */}
            {/* MODAL: CRIAR / EDITAR SUBGÊNERO                               */}
            {/* ═══════════════════════════════════════════════════════════════ */}
            {isSubgenreModalOpen && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
                    <div className="bg-white rounded-[32px] sm:rounded-[36px] shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[90vh] my-auto flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 relative z-[1001]">
                        {/* Modal Header */}
                        <div className="px-7 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                            <div className="flex items-center gap-3.5">
                                <div className="w-11 h-11 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-600 shadow-sm shrink-0">
                                    <FolderPlus className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-800 tracking-tight">
                                        {editingItem ? 'Editar Subgênero' : 'Novo Subgênero'}
                                    </h3>
                                    <p className="text-xs text-slate-400 font-medium">
                                        Vincule um subgênero específico a um gênero principal.
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsSubgenreModalOpen(false)}
                                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleSubgenreSubmit} className="p-7 sm:p-8 space-y-5 overflow-y-auto flex-1">
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                    Gênero Principal (Pai) <span className="text-rose-500">*</span>
                                </label>
                                <select
                                    required
                                    value={subgenreForm.data.parent_id}
                                    onChange={(e) => subgenreForm.setData('parent_id', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none cursor-pointer"
                                >
                                    <option value="" disabled>Selecione o Gênero Pai...</option>
                                    {mainGenresList.map(g => (
                                        <option key={g.id} value={g.id}>
                                            {g.name}
                                        </option>
                                    ))}
                                </select>
                                {subgenreForm.errors.parent_id && (
                                    <p className="text-xs text-rose-500 mt-1 font-bold">{subgenreForm.errors.parent_id}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                    Nome do Subgênero <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Ex: Universitário, Modão, Pentecostal, Trap Funk..."
                                    value={subgenreForm.data.name}
                                    onChange={(e) => subgenreForm.setData('name', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                                />
                                {subgenreForm.errors.name && (
                                    <p className="text-xs text-rose-500 mt-1 font-bold">{subgenreForm.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                    Descrição Breve
                                </label>
                                <textarea
                                    rows={2}
                                    placeholder="Breve contextualização ou características do subgênero..."
                                    value={subgenreForm.data.description}
                                    onChange={(e) => subgenreForm.setData('description', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                        Ordem de Exibição
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={subgenreForm.data.sort_order}
                                        onChange={(e) => subgenreForm.setData('sort_order', parseInt(e.target.value) || 0)}
                                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                                        Status Inicial
                                    </label>
                                    <select
                                        value={subgenreForm.data.is_active ? '1' : '0'}
                                        onChange={(e) => subgenreForm.setData('is_active', e.target.value === '1')}
                                        className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none cursor-pointer"
                                    >
                                        <option value="1">Ativo (Visível)</option>
                                        <option value="0">Inativo (Oculto)</option>
                                    </select>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="pt-5 flex items-center justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsSubgenreModalOpen(false)}
                                    className="px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={subgenreForm.processing}
                                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/30 transition-all cursor-pointer active:scale-95"
                                >
                                    {subgenreForm.processing ? 'Salvando...' : (editingItem ? 'Atualizar Subgênero' : 'Cadastrar Subgênero')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
