import React, { useState, useEffect, useRef } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import { 
    ShieldCheck, 
    Search, 
    Plus, 
    MoreVertical, 
    Edit2, 
    Trash2,
    Eye,
    EyeOff,
    XCircle,
    Check
} from 'lucide-react';
import Swal from 'sweetalert2';
import axios from 'axios';

export default function Index({ auth, roles: initialRoles, permissions }) {
    const [rolesList, setRolesList] = useState(initialRoles.data || []);
    const [pagination, setPagination] = useState(initialRoles);
    const [loading, setLoading] = useState(false);

    // Filters
    const [filters, setFilters] = useState({
        id: '',
        nome: '',
        descricao: '',
        status: '',
        permissoes: ''
    });

    // Modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        id: null,
        name: '',
        description: '',
        permissions: [] // IDs
    });

    // Active dropdown ID
    const [activeDropdownId, setActiveDropdownId] = useState(null);
    const dropdownBtnRefs = useRef({});

    useEffect(() => {
        if (!activeDropdownId) return;
        const handleClickOutside = (e) => {
            const btn = dropdownBtnRefs.current[activeDropdownId];
            if (btn && btn.contains(e.target)) return;
            setActiveDropdownId(null);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [activeDropdownId]);

    // Apply Filters
    const applyFilters = async (url = '/admin/roles') => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.id) params.append('filter_id', filters.id);
            if (filters.nome) params.append('filter_nome', filters.nome);
            if (filters.descricao) params.append('filter_descricao', filters.descricao);
            if (filters.status) params.append('filter_status', filters.status);
            if (filters.permissoes) params.append('filter_permissoes', filters.permissoes);
            
            const separator = url.includes('?') ? '&' : '?';
            const response = await axios.get(`${url}${separator}${params.toString()}`, {
                headers: { 
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-No-Loader': 'true'
                }
            });
            if (response.data.success) {
                setRolesList(response.data.roles.data || []);
                setPagination(response.data.roles);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const delayDebounce = setTimeout(() => {
            applyFilters();
        }, 300);
        return () => clearTimeout(delayDebounce);
    }, [filters]);

    // Form Handlers
    const openCreateModal = () => {
        setFormData({
            id: null,
            name: '',
            description: '',
            permissions: []
        });
        setIsEditing(false);
        setIsModalOpen(true);
    };

    const openEditModal = async (role) => {
        setLoading(true);
        setActiveDropdownId(null);
        try {
            const response = await axios.get(`/admin/roles/${role.id}`);
            if (response.data.success) {
                setFormData({
                    id: response.data.role.id,
                    name: response.data.role.name,
                    description: response.data.role.description || '',
                    permissions: response.data.role.permissions || []
                });
                setIsEditing(true);
                setIsModalOpen(true);
            }
        } catch (err) {
            console.error(err);
            Swal.fire('Erro', 'Não foi possível carregar os dados do papel.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handlePermissionToggle = (permId) => {
        setFormData(prev => {
            const perms = [...prev.permissions];
            if (perms.includes(permId)) {
                return { ...prev, permissions: perms.filter(id => id !== permId) };
            } else {
                return { ...prev, permissions: [...perms, permId] };
            }
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (isEditing) {
                const response = await axios.put(`/admin/roles/${formData.id}`, formData);
                if (response.data.success) {
                    Swal.fire('Sucesso', 'Papel atualizado com sucesso!', 'success');
                    setIsModalOpen(false);
                    applyFilters();
                }
            } else {
                const response = await axios.post('/admin/roles', formData);
                if (response.data.success) {
                    Swal.fire('Sucesso', 'Papel criado com sucesso!', 'success');
                    setIsModalOpen(false);
                    applyFilters();
                }
            }
        } catch (err) {
            console.error(err);
            const errs = err.response?.data?.errors;
            const errMsg = errs ? Object.values(errs).flat().join('\n') : 'Falha na comunicação com o servidor.';
            Swal.fire('Erro de Validação', errMsg, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (role) => {
        setActiveDropdownId(null);
        Swal.fire({
            title: 'Excluir Papel',
            text: `Deseja realmente remover o papel ${role.name}?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#d33',
            reverseButtons: true
        }).then(async (result) => {
            if (result.isConfirmed) {
                setLoading(true);
                try {
                    const response = await axios.delete(`/admin/roles/${role.id}`);
                    if (response.status === 200 || response.data.success) {
                        Swal.fire('Removido!', 'O papel foi excluído.', 'success');
                        applyFilters();
                    }
                } catch (err) {
                    console.error(err);
                    Swal.fire('Erro', 'Falha ao excluir papel. Pode estar em uso.', 'error');
                } finally {
                    setLoading(false);
                }
            }
        });
    };

    const toggleStatus = async (role) => {
        setActiveDropdownId(null);
        Swal.fire({
            title: 'Confirmar alteração',
            text: 'Deseja alterar o status deste papel?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, alterar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#3085d6',
            reverseButtons: true
        }).then(async (result) => {
            if (result.isConfirmed) {
                setLoading(true);
                try {
                    const response = await axios.post(`/admin/roles/${role.id}/toggle-status`);
                    if (response.data.success) {
                        Swal.fire('Sucesso!', response.data.message, 'success');
                        applyFilters();
                    }
                } catch (err) {
                    console.error(err);
                    Swal.fire('Erro', 'Falha ao alterar status.', 'error');
                } finally {
                    setLoading(false);
                }
            }
        });
    };

    // Agrupar permissões por módulo para visualização limpa
    const groupedPermissions = permissions.reduce((acc, perm) => {
        const mod = perm.module || 'Geral';
        if (!acc[mod]) acc[mod] = [];
        acc[mod].push(perm);
        return acc;
    }, {});

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Papéis e Permissões"
            headerActions={
                <button 
                    onClick={openCreateModal}
                    className="bg-[#4f3af6] hover:bg-[#3d2db8] text-white font-bold py-2.5 px-6 rounded-xl flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(79,58,246,0.25)] hover:shadow-[0_6px_16px_rgba(79,58,246,0.35)] active:scale-95 transition-all"
                >
                    <Plus className="w-5 h-5" />
                    Novo Papel
                </button>
            }
        >
            <Head title="Papéis e Permissões" />

            <div className="text-slate-700 font-sans">
                <div className="space-y-6">

                    {/* Filters */}
                    <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 flex-1">
                            <div className="relative">
                                <input 
                                    type="text" 
                                    placeholder="ID..." 
                                    value={filters.id}
                                    onChange={e => setFilters(prev => ({ ...prev, id: e.target.value }))}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                />
                                <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            </div>
                            <div>
                                <input 
                                    type="text" 
                                    placeholder="Nome..." 
                                    value={filters.nome}
                                    onChange={e => setFilters(prev => ({ ...prev, nome: e.target.value }))}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                />
                            </div>
                            <div>
                                <input 
                                    type="text" 
                                    placeholder="Descrição..." 
                                    value={filters.descricao}
                                    onChange={e => setFilters(prev => ({ ...prev, descricao: e.target.value }))}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                />
                            </div>
                            <div>
                                <select 
                                    value={filters.status}
                                    onChange={e => setFilters(prev => ({ ...prev, status: e.target.value }))}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white appearance-none"
                                >
                                    <option value="">Status</option>
                                    <option value="ativo">Ativo</option>
                                    <option value="inativo">Inativo</option>
                                </select>
                            </div>
                            <div>
                                <select 
                                    value={filters.permissoes}
                                    onChange={e => setFilters(prev => ({ ...prev, permissoes: e.target.value }))}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white appearance-none"
                                >
                                    <option value="">Permissões</option>
                                    <option value="com_permissao">Com Permissão</option>
                                    <option value="sem_permissao">Sem Permissão</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Data Table */}
                    <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden relative">
                        {loading && (
                            <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center">
                                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        )}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50/50 border-b border-slate-100">
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">ID</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Nome / Descrição</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest text-center">Permissões</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest text-center">Usuários</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Status</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rolesList.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="py-12 text-center text-slate-500">
                                                <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                                <p className="font-medium">Nenhum papel encontrado.</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        rolesList.map(role => (
                                            <tr key={role.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors group">
                                                <td className="py-4 px-6">
                                                    <span className="text-sm font-black text-slate-800">#{role.id}</span>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                                            {role.name}
                                                        </span>
                                                        <span className="text-xs text-slate-500 truncate max-w-[250px]">{role.description || 'Sem descrição'}</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6 text-center">
                                                    <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold ${role.permissions_count > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                                                        {role.permissions_count || 0}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6 text-center">
                                                    <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-600">
                                                        {role.users_count || 0}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6">
                                                    {role.active ? (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-bold border border-emerald-100">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                                            Ativo
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold border border-rose-100">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div>
                                                            Inativo
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-4 px-6 text-right">
                                                    <div className="relative inline-block text-left" ref={el => dropdownBtnRefs.current[role.id] = el}>
                                                        <button 
                                                            onClick={() => setActiveDropdownId(activeDropdownId === role.id ? null : role.id)}
                                                            className="p-2 hover:bg-white text-slate-400 hover:text-indigo-600 rounded-xl transition-all hover:shadow-sm"
                                                        >
                                                            <MoreVertical className="w-5 h-5" />
                                                        </button>

                                                        {activeDropdownId === role.id && (
                                                            <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200">
                                                                <button 
                                                                    onClick={() => openEditModal(role)}
                                                                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                                                >
                                                                    <Edit2 className="w-4 h-4 text-indigo-500" />
                                                                    Editar
                                                                </button>
                                                                <button 
                                                                    onClick={() => toggleStatus(role)}
                                                                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                                                >
                                                                    {role.active ? (
                                                                        <><EyeOff className="w-4 h-4 text-rose-500" /> Desativar</>
                                                                    ) : (
                                                                        <><Eye className="w-4 h-4 text-emerald-500" /> Ativar</>
                                                                    )}
                                                                </button>
                                                                <div className="h-px bg-slate-100"></div>
                                                                <button 
                                                                    onClick={() => handleDelete(role)}
                                                                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                    Excluir
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        
                        {/* Pagination */}
                        <DataTablePagination 
                            pagination={pagination} 
                            onPageChange={(url) => applyFilters(url)} 
                        />
                    </div>
                </div>
            </div>

            {/* Create/Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
                    <div className="relative bg-white rounded-[32px] overflow-hidden shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-300">
                        <ModalHeader
                            title={isEditing ? 'Editar Papel' : 'Novo Papel'}
                            subtitle="Defina o nome e as permissões de acesso."
                            icon={isEditing ? Edit2 : Plus}
                            onClose={() => setIsModalOpen(false)}
                        />

                        <div className="p-6 md:p-8 overflow-y-auto">
                            <form id="roleForm" onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Nome do Papel <span className="text-rose-500">*</span></label>
                                        <input 
                                            type="text" 
                                            required
                                            value={formData.name}
                                            onChange={e => setFormData({...formData, name: e.target.value})}
                                            placeholder="Ex: Gerente Comercial"
                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Descrição</label>
                                        <input 
                                            type="text" 
                                            value={formData.description}
                                            onChange={e => setFormData({...formData, description: e.target.value})}
                                            placeholder="Ex: Acesso total ao módulo de vendas"
                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-slate-100">
                                    <div className="flex items-center justify-between mb-4">
                                        <h4 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                            <ShieldCheck className="w-5 h-5 text-indigo-600" />
                                            Permissões
                                        </h4>
                                        {(() => {
                                            const allPermissionsIds = permissions.map(p => p.id);
                                            const isAllSelected = allPermissionsIds.length > 0 && allPermissionsIds.every(id => formData.permissions.includes(id));
                                            return (
                                                <div className="flex items-center gap-4">
                                                    <div className="flex items-center gap-2">
                                                        <span 
                                                            className="text-xs font-bold text-slate-500 cursor-pointer select-none hover:text-slate-700 transition-colors"
                                                            onClick={() => {
                                                                if (isAllSelected) {
                                                                    setFormData(prev => ({ ...prev, permissions: [] }));
                                                                } else {
                                                                    setFormData(prev => ({ ...prev, permissions: allPermissionsIds }));
                                                                }
                                                            }}
                                                        >
                                                            Todas
                                                        </span>
                                                        <button 
                                                            type="button" 
                                                            role="switch"
                                                            aria-checked={isAllSelected}
                                                            onClick={() => {
                                                                if (isAllSelected) {
                                                                    setFormData(prev => ({ ...prev, permissions: [] }));
                                                                } else {
                                                                    setFormData(prev => ({ ...prev, permissions: allPermissionsIds }));
                                                                }
                                                            }} 
                                                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 ${isAllSelected ? 'bg-indigo-600' : 'bg-slate-300'}`}
                                                        >
                                                            <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isAllSelected ? 'translate-x-4' : 'translate-x-0'}`} />
                                                        </button>
                                                    </div>
                                                    <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-bold">
                                                        {formData.permissions.length} selecionadas
                                                    </span>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                    
                                    <div className="space-y-6">
                                        {Object.entries(groupedPermissions).map(([module, perms]) => {
                                            const modulePermIds = perms.map(p => p.id);
                                            const isModuleAllSelected = modulePermIds.length > 0 && modulePermIds.every(id => formData.permissions.includes(id));
                                            
                                            return (
                                                <div key={module} className="bg-slate-50/50 p-5 rounded-[24px] border border-slate-100">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <h5 className="font-bold text-slate-700 uppercase tracking-wider text-xs px-2">{module}</h5>
                                                        <div className="flex items-center gap-2 px-2">
                                                            <span 
                                                                className="text-[10px] font-bold text-slate-500 uppercase tracking-wide cursor-pointer select-none hover:text-slate-700 transition-colors"
                                                                onClick={() => {
                                                                    if (isModuleAllSelected) {
                                                                        setFormData(prev => ({
                                                                            ...prev,
                                                                            permissions: prev.permissions.filter(id => !modulePermIds.includes(id))
                                                                        }));
                                                                    } else {
                                                                        setFormData(prev => {
                                                                            const newPermissions = new Set([...prev.permissions, ...modulePermIds]);
                                                                            return { ...prev, permissions: Array.from(newPermissions) };
                                                                        });
                                                                    }
                                                                }}
                                                            >
                                                                Grupo
                                                            </span>
                                                            <button 
                                                                type="button" 
                                                                role="switch"
                                                                aria-checked={isModuleAllSelected}
                                                                onClick={() => {
                                                                    if (isModuleAllSelected) {
                                                                        setFormData(prev => ({
                                                                            ...prev,
                                                                            permissions: prev.permissions.filter(id => !modulePermIds.includes(id))
                                                                        }));
                                                                    } else {
                                                                        setFormData(prev => {
                                                                            const newPermissions = new Set([...prev.permissions, ...modulePermIds]);
                                                                            return { ...prev, permissions: Array.from(newPermissions) };
                                                                        });
                                                                    }
                                                                }}
                                                                className={`relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 ${isModuleAllSelected ? 'bg-indigo-500' : 'bg-slate-300'}`}
                                                            >
                                                                <span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isModuleAllSelected ? 'translate-x-3' : 'translate-x-0'}`} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                    {perms.map(perm => (
                                                        <label key={perm.id} className={`flex items-start gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer select-none ${formData.permissions.includes(perm.id) ? 'border-indigo-600 bg-white shadow-sm' : 'border-transparent hover:bg-slate-100'}`}>
                                                            <div className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded flex items-center justify-center transition-colors ${formData.permissions.includes(perm.id) ? 'bg-indigo-600 text-white' : 'bg-slate-200 border border-slate-300'}`}>
                                                                {formData.permissions.includes(perm.id) && <Check className="w-3.5 h-3.5" />}
                                                            </div>
                                                            <input 
                                                                type="checkbox" 
                                                                className="hidden"
                                                                checked={formData.permissions.includes(perm.id)}
                                                                onChange={() => handlePermissionToggle(perm.id)}
                                                            />
                                                            <div>
                                                                <p className={`font-bold text-sm leading-tight ${formData.permissions.includes(perm.id) ? 'text-indigo-900' : 'text-slate-700'}`}>{perm.name}</p>
                                                                <p className="text-xs text-slate-500 mt-0.5 leading-tight">{perm.description || perm.action}</p>
                                                            </div>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </form>
                        </div>
                        
                        <div className="p-6 md:p-8 border-t border-slate-100 bg-slate-50 rounded-b-[32px] flex items-center justify-end gap-3">
                            <button 
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="px-6 py-3 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-all"
                            >
                                Cancelar
                            </button>
                            <button 
                                type="submit"
                                form="roleForm"
                                disabled={loading}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
                            >
                                {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                                {isEditing ? 'Salvar Alterações' : 'Criar Papel'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
