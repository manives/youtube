import React, { useState, useMemo } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { 
    Layers, 
    Plus, 
    Edit2, 
    Copy, 
    Trash2, 
    Calendar, 
    CheckCircle2, 
    AlertCircle, 
    Search, 
    Filter, 
    ArrowRight, 
    GitMerge, 
    ShieldCheck, 
    Clock, 
    Check, 
    Sliders,
    Sparkles
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function RuleSetsIndex({ auth, ruleSets = [], bases = [], accounts = [] }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'

    // Resumo para os cards de estatísticas
    const stats = useMemo(() => {
        const total = ruleSets.length;
        const active = ruleSets.filter(r => r.is_active);
        const totalRules = ruleSets.reduce((acc, r) => acc + (r.rules_count ?? r.rules?.length ?? 0), 0);
        return {
            total,
            activeCount: active.length,
            activeSet: active[0] || null,
            totalRules
        };
    }, [ruleSets]);

    // Filtragem da lista
    const filteredRuleSets = useMemo(() => {
        return ruleSets.filter(set => {
            const matchesSearch = 
                (set.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                (set.version?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                (set.description?.toLowerCase() || '').includes(searchTerm.toLowerCase());

            if (!matchesSearch) return false;

            if (statusFilter === 'ACTIVE') return set.is_active;
            if (statusFilter === 'INACTIVE') return !set.is_active;

            return true;
        });
    }, [ruleSets, searchTerm, statusFilter]);

    // Criação de novo conjunto
    const handleCreateSet = () => {
        Swal.fire({
            title: 'Novo Conjunto de Regras',
            html: `
                <div class="text-left space-y-3 px-1">
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Nome do Conjunto</label>
                        <input id="swal-name" class="swal2-input !m-0 !w-full text-sm" placeholder="Ex: PLATFORM_V2 ou Padrão 2026">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Versão Única</label>
                        <input id="swal-version" class="swal2-input !m-0 !w-full text-sm" placeholder="Ex: v2.0.0">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Descrição (opcional)</label>
                        <textarea id="swal-desc" class="swal2-textarea !m-0 !w-full !h-20 text-xs" placeholder="Objetivo ou características deste conjunto de divisão..."></textarea>
                    </div>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Criar e Configurar Regras',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#4f46e5',
            preConfirm: () => {
                const name = document.getElementById('swal-name')?.value?.trim();
                const version = document.getElementById('swal-version')?.value?.trim();
                const description = document.getElementById('swal-desc')?.value?.trim();

                if (!name || !version) {
                    Swal.showValidationMessage('Nome e versão são obrigatórios.');
                    return false;
                }
                return { name, version, description };
            }
        }).then((result) => {
            if (result.isConfirmed) {
                Swal.fire({
                    title: 'Criando conjunto...',
                    text: 'Aguarde um instante...',
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });

                router.post('/admin/financial/rules', {
                    name: result.value.name,
                    version: result.value.version,
                    description: result.value.description,
                    is_active: false
                }, {
                    onError: (errors) => {
                        const msg = Object.values(errors).flat().join('<br>') || 'Erro ao criar conjunto.';
                        Swal.fire({
                            title: 'Erro ao criar',
                            html: msg,
                            icon: 'error',
                        });
                    }
                });
            }
        });
    };

    // Duplicação de conjunto
    const handleDuplicateSet = (set) => {
        const suggestedName = `${set.name} (Cópia)`;
        const suggestedVersion = `${set.version}-copia`;

        Swal.fire({
            title: 'Duplicar Conjunto de Regras',
            text: `Será criada uma réplica exata de "${set.name}" contendo todas as ${set.rules_count ?? set.rules?.length ?? 0} regras de distribuição clonadas.`,
            html: `
                <div class="text-left space-y-3 mt-4 px-1">
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Nome do Novo Conjunto</label>
                        <input id="swal-dup-name" class="swal2-input !m-0 !w-full text-sm" value="${suggestedName}">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Identificador de Versão</label>
                        <input id="swal-dup-version" class="swal2-input !m-0 !w-full text-sm" value="${suggestedVersion}">
                    </div>
                    <div class="pt-2">
                        <label class="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                            <input type="checkbox" id="swal-dup-open" class="rounded text-indigo-600 focus:ring-indigo-500" checked>
                            <span>Abrir tela de edição após duplicar</span>
                        </label>
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Confirmar Duplicação',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#4f46e5',
            focusConfirm: false,
            preConfirm: () => {
                const name = document.getElementById('swal-dup-name')?.value?.trim();
                const version = document.getElementById('swal-dup-version')?.value?.trim();
                const openEdit = document.getElementById('swal-dup-open')?.checked ?? true;

                if (!name || !version) {
                    Swal.showValidationMessage('Nome e versão são obrigatórios.');
                    return false;
                }
                return { name, version, openEdit };
            }
        }).then((result) => {
            if (result.isConfirmed) {
                Swal.fire({
                    title: 'Duplicando conjunto...',
                    text: 'Clonando regras e configurações...',
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });

                router.post(`/admin/financial/rules/${set.id}/duplicate`, {
                    name: result.value.name,
                    version: result.value.version,
                    stay_on_index: !result.value.openEdit,
                }, {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            title: 'Sucesso!',
                            text: 'Conjunto duplicado com sucesso!',
                            icon: 'success',
                            timer: 2000,
                            showConfirmButton: false,
                        });
                    },
                    onError: (errors) => {
                        const msg = Object.values(errors).flat().join('<br>') || 'Ocorreu um erro ao duplicar o conjunto.';
                        Swal.fire({
                            title: 'Erro ao duplicar',
                            html: msg,
                            icon: 'error',
                        });
                    }
                });
            }
        });
    };

    // Alternar status ativo/inativo
    const handleToggleStatus = (set) => {
        const actionText = set.is_active ? 'desativar' : 'ativar';
        Swal.fire({
            title: `Deseja ${actionText} este conjunto?`,
            text: set.is_active 
                ? 'Ao desativar, a plataforma precisará de outro conjunto ativo para processar novas liquidações.' 
                : 'Este conjunto se tornará a política ativa para divisão e repasses financeiros.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: `Sim, ${actionText}`,
            cancelButtonText: 'Cancelar',
            confirmButtonColor: set.is_active ? '#e11d48' : '#059669',
        }).then((result) => {
            if (result.isConfirmed) {
                router.put(`/admin/financial/rules/${set.id}`, {
                    name: set.name,
                    version: set.version,
                    description: set.description,
                    valid_from: set.valid_from,
                    valid_until: set.valid_until,
                    is_active: !set.is_active,
                }, {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            title: 'Status atualizado!',
                            icon: 'success',
                            toast: true,
                            position: 'top-end',
                            timer: 2500,
                            showConfirmButton: false,
                        });
                    }
                });
            }
        });
    };

    // Exclusão de conjunto inativo
    const handleDeleteSet = (set) => {
        if (set.is_active) {
            Swal.fire('Não permitido', 'Não é possível excluir o conjunto ativo e vigente. Desative-o primeiro.', 'error');
            return;
        }

        Swal.fire({
            title: 'Excluir Conjunto?',
            text: `Tem certeza que deseja excluir "${set.name} (${set.version})"? Esta ação pode ser revertida via lixeira do sistema.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#e11d48',
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(`/admin/financial/rules/${set.id}`, {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            title: 'Excluído!',
                            text: 'Conjunto de regras excluído com sucesso.',
                            icon: 'success',
                            toast: true,
                            position: 'top-end',
                            timer: 2500,
                            showConfirmButton: false,
                        });
                    }
                });
            }
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Regras da Plataforma"
            headerSubtitle="GERENCIAMENTO DE REGRAS DA PLATAFORMA"
            headerActions={
                <button
                    onClick={handleCreateSet}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-sm active:scale-95 transition-all cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    Novo Conjunto
                </button>
            }
        >
            <Head title="Regras da Plataforma" />

            <div className="space-y-6">
                {/* Cards de Resumo */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {/* Total de Conjuntos */}
                    <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm flex items-center justify-between">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                                Conjuntos Cadastrados
                            </span>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl font-black text-slate-900 tracking-tight">{stats.total}</span>
                                <span className="text-xs font-bold text-slate-400">versões</span>
                            </div>
                        </div>
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                            <Layers className="w-6 h-6" />
                        </div>
                    </div>

                    {/* Conjunto Vigente */}
                    <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm flex items-center justify-between">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                                Conjunto Ativo e Vigente
                            </span>
                            {stats.activeSet ? (
                                <div>
                                    <span className="text-base font-black text-slate-900 block truncate max-w-[200px]">
                                        {stats.activeSet.name}
                                    </span>
                                    <span className="inline-block mt-0.5 px-2 py-0.5 bg-emerald-50 text-emerald-700 font-mono text-[11px] font-bold rounded-lg border border-emerald-200">
                                        {stats.activeSet.version}
                                    </span>
                                </div>
                            ) : (
                                <span className="text-sm font-bold text-rose-500">Nenhum conjunto ativo</span>
                            )}
                        </div>
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${stats.activeSet ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'}`}>
                            <CheckCircle2 className="w-6 h-6" />
                        </div>
                    </div>

                    {/* Total de Regras */}
                    <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm flex items-center justify-between">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                                Regras de Distribuição
                            </span>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl font-black text-slate-900 tracking-tight">{stats.totalRules}</span>
                                <span className="text-xs font-bold text-slate-400">regras no total</span>
                            </div>
                        </div>
                        <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center">
                            <GitMerge className="w-6 h-6" />
                        </div>
                    </div>
                </div>

                {/* Barra de Filtros e Busca */}
                <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Busca */}
                    <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar por nome, versão ou descrição..."
                            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                        />
                    </div>

                    {/* Filtro de Status */}
                    <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-2xl border border-slate-200">
                        <button
                            onClick={() => setStatusFilter('ALL')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                statusFilter === 'ALL'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Todos ({ruleSets.length})
                        </button>
                        <button
                            onClick={() => setStatusFilter('ACTIVE')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                statusFilter === 'ACTIVE'
                                    ? 'bg-white text-emerald-700 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Ativos ({stats.activeCount})
                        </button>
                        <button
                            onClick={() => setStatusFilter('INACTIVE')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                statusFilter === 'INACTIVE'
                                    ? 'bg-white text-slate-800 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Inativos ({stats.total - stats.activeCount})
                        </button>
                    </div>
                </div>

                {/* Listagem em Tabela / Cards */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                    {filteredRuleSets.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/60">
                                        <th className="py-4 px-6 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                            Conjunto / Versão
                                        </th>
                                        <th className="py-4 px-6 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                            Status
                                        </th>
                                        <th className="py-4 px-6 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                            Período de Vigência
                                        </th>
                                        <th className="py-4 px-6 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                            Regras de Divisão
                                        </th>
                                        <th className="py-4 px-6 text-[10px] font-black uppercase tracking-wider text-slate-400 text-right">
                                            Ações
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-sm">
                                    {filteredRuleSets.map((set) => {
                                        const rulesCount = set.rules_count ?? set.rules?.length ?? 0;
                                        const uniqueBases = Array.from(new Set((set.rules || []).map(r => r.source_base).filter(Boolean)));

                                        return (
                                            <tr key={set.id} className="hover:bg-slate-50/60 transition-colors group">
                                                {/* Nome e Versão */}
                                                <td className="py-5 px-6">
                                                    <div className="flex items-start gap-3">
                                                        <div className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${set.is_active ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                                                            <Sliders className="w-4 h-4" />
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-black text-slate-900 text-sm">
                                                                    {set.name}
                                                                </span>
                                                                <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                                                                    {set.version}
                                                                </span>
                                                            </div>
                                                            {set.description && (
                                                                <p className="text-xs text-slate-500 font-medium mt-1 line-clamp-1 max-w-md">
                                                                    {set.description}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Status */}
                                                <td className="py-5 px-6 whitespace-nowrap">
                                                    <button
                                                        onClick={() => handleToggleStatus(set)}
                                                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                                            set.is_active
                                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                                                : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                                                        }`}
                                                        title="Clique para alternar o status"
                                                    >
                                                        <span className={`w-2 h-2 rounded-full ${set.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                                                        {set.is_active ? 'Ativo e Vigente' : 'Inativo'}
                                                    </button>
                                                </td>

                                                {/* Período de Vigência */}
                                                <td className="py-5 px-6 whitespace-nowrap">
                                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                                        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                                                        <span>
                                                            {set.valid_from ? new Date(set.valid_from).toLocaleDateString() : 'Início'} 
                                                            <span className="text-slate-400 font-normal mx-1">até</span> 
                                                            {set.valid_until ? new Date(set.valid_until).toLocaleDateString() : 'Infinito'}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Regras de Divisão */}
                                                <td className="py-5 px-6">
                                                    <div>
                                                        <span className="inline-flex items-center gap-1.5 font-bold text-xs text-slate-800">
                                                            <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-black text-[11px]">
                                                                {rulesCount}
                                                            </span>
                                                            regras configuradas
                                                        </span>
                                                        {uniqueBases.length > 0 && (
                                                            <div className="flex flex-wrap gap-1 mt-1.5">
                                                                {uniqueBases.slice(0, 3).map(base => (
                                                                    <span key={base} className="text-[10px] font-mono font-semibold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                                                                        {base}
                                                                    </span>
                                                                ))}
                                                                {uniqueBases.length > 3 && (
                                                                    <span className="text-[10px] font-bold text-slate-400 px-1 py-0.5">
                                                                        +{uniqueBases.length - 3}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Ações */}
                                                <td className="py-5 px-6 whitespace-nowrap text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        {/* Botão Editar (leva para a tela padrão de edição das regras) */}
                                                        <Link
                                                            href={`/admin/financial/rules/${set.id}/edit`}
                                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-xl font-bold text-xs transition-all shadow-xs active:scale-95"
                                                            title="Editar regras deste conjunto"
                                                        >
                                                            <Edit2 className="w-3.5 h-3.5" />
                                                            Editar
                                                        </Link>

                                                        {/* Botão Duplicar */}
                                                        <button
                                                            onClick={() => handleDuplicateSet(set)}
                                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 hover:bg-slate-900 text-slate-700 hover:text-white border border-slate-200 rounded-xl font-bold text-xs transition-all shadow-xs active:scale-95 cursor-pointer"
                                                            title="Duplicar conjunto e regras filhas"
                                                        >
                                                            <Copy className="w-3.5 h-3.5" />
                                                            Duplicar
                                                        </button>

                                                        {/* Botão Excluir (somente inativos) */}
                                                        {!set.is_active && (
                                                            <button
                                                                onClick={() => handleDeleteSet(set)}
                                                                className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                                                title="Excluir conjunto inativo"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-16 px-4">
                            <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-3xl flex items-center justify-center mx-auto mb-3">
                                <AlertCircle className="w-7 h-7" />
                            </div>
                            <h4 className="text-base font-black text-slate-800">Nenhum conjunto encontrado</h4>
                            <p className="text-xs text-slate-400 font-medium max-w-sm mx-auto mt-1 mb-5">
                                {searchTerm || statusFilter !== 'ALL'
                                    ? 'Não há conjuntos de regras que correspondam aos filtros selecionados.'
                                    : 'Comece criando o primeiro conjunto de regras de divisão da plataforma.'}
                            </p>
                            {searchTerm || statusFilter !== 'ALL' ? (
                                <button
                                    onClick={() => { setSearchTerm(''); setStatusFilter('ALL'); }}
                                    className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-200 transition-all"
                                >
                                    Limpar filtros
                                </button>
                            ) : (
                                <button
                                    onClick={handleCreateSet}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-indigo-700 shadow-sm transition-all"
                                >
                                    <Plus className="w-4 h-4" />
                                    Criar Primeiro Conjunto
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
