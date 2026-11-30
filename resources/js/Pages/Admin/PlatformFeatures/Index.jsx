import React, { useState, useEffect, useRef } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import { 
    Box, 
    Search, 
    Plus, 
    MoreVertical, 
    Edit2, 
    Trash2,
    Shield,
    XCircle
} from 'lucide-react';
import Swal from 'sweetalert2';
import axios from 'axios';

export default function Index({ auth, features: initialFeatures, roles }) {
    const [featuresList, setFeaturesList] = useState(initialFeatures.data || []);
    const [pagination, setPagination] = useState(initialFeatures);
    const [loading, setLoading] = useState(false);

    // Filters
    const [filters, setFilters] = useState({
        id: '',
        key: '',
        nome: '',
        descricao: ''
    });

    // Modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        id: null,
        key: '',
        name: '',
        description: '',
        roles: []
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
    const applyFilters = async (url = '/admin/platform-features') => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.id) params.append('filter_id', filters.id);
            if (filters.key) params.append('filter_key', filters.key);
            if (filters.nome) params.append('filter_nome', filters.nome);
            if (filters.descricao) params.append('filter_descricao', filters.descricao);
            
            const separator = url.includes('?') ? '&' : '?';
            const response = await axios.get(`${url}${separator}${params.toString()}`, {
                headers: { 
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-No-Loader': 'true'
                }
            });
            if (response.data.success) {
                setFeaturesList(response.data.features.data || []);
                setPagination(response.data.features);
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
            key: '',
            name: '',
            description: '',
            roles: []
        });
        setIsEditing(false);
        setIsModalOpen(true);
    };

    const openEditModal = async (feature) => {
        setLoading(true);
        setActiveDropdownId(null);
        try {
            const response = await axios.get(`/admin/platform-features/${feature.id}`);
            if (response.data.success) {
                setFormData({
                    id: response.data.feature.id,
                    key: response.data.feature.key,
                    name: response.data.feature.name,
                    description: response.data.feature.description || '',
                    roles: response.data.feature.roles || []
                });
                setIsEditing(true);
                setIsModalOpen(true);
            }
        } catch (err) {
            console.error(err);
            Swal.fire('Erro', 'Não foi possível carregar os dados da funcionalidade.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleRoleToggle = (roleId) => {
        setFormData(prev => {
            const roles = [...prev.roles];
            if (roles.includes(roleId)) {
                return { ...prev, roles: roles.filter(id => id !== roleId) };
            } else {
                return { ...prev, roles: [...roles, roleId] };
            }
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (isEditing) {
                const response = await axios.put(`/admin/platform-features/${formData.id}`, formData);
                if (response.data.success) {
                    Swal.fire('Sucesso', 'Funcionalidade atualizada com sucesso!', 'success');
                    setIsModalOpen(false);
                    applyFilters();
                }
            } else {
                const response = await axios.post('/admin/platform-features', formData);
                if (response.data.success) {
                    Swal.fire('Sucesso', 'Funcionalidade criada com sucesso!', 'success');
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

    const handleDelete = (feature) => {
        setActiveDropdownId(null);
        Swal.fire({
            title: 'Excluir Funcionalidade',
            text: `Deseja realmente remover a funcionalidade ${feature.name}?`,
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
                    const response = await axios.delete(`/admin/platform-features/${feature.id}`);
                    if (response.status === 200 || response.data.success) {
                        Swal.fire('Removida!', 'A funcionalidade foi excluída.', 'success');
                        applyFilters();
                    }
                } catch (err) {
                    console.error(err);
                    Swal.fire('Erro', 'Falha ao excluir funcionalidade.', 'error');
                } finally {
                    setLoading(false);
                }
            }
        });
    };

    return (
        <AuthenticatedLayout user={auth.user} header="Recursos da Plataforma">
            <Head title="Recursos da Plataforma" />

            <div className="text-slate-700 font-sans">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        

                        <button 
                            onClick={openCreateModal}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/10 active:scale-95 transition-all self-start lg:self-center"
                        >
                            <Plus className="w-5 h-5" />
                            Nova Funcionalidade
                        </button>
                    </div>

                    {/* Filters */}
                    <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 flex-1">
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
                                    placeholder="Chave (Key)..." 
                                    value={filters.key}
                                    onChange={e => setFilters(prev => ({ ...prev, key: e.target.value }))}
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                />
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
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Chave (Key)</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Nome</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest">Papéis Vinculados</th>
                                        <th className="py-4 px-6 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {featuresList.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="py-12 text-center text-slate-500">
                                                <Box className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                                <p className="font-medium">Nenhuma funcionalidade encontrada.</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        featuresList.map(feature => (
                                            <tr key={feature.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors group">
                                                <td className="py-4 px-6">
                                                    <span className="text-sm font-black text-slate-800">#{feature.id}</span>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span className="inline-block px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-mono font-bold">
                                                        {feature.key}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-slate-800">{feature.name}</span>
                                                        <span className="text-xs text-slate-500 truncate max-w-[250px]">{feature.description || 'Sem descrição'}</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex flex-wrap gap-1">
                                                        {feature.roles_list?.map(role => (
                                                            <span key={role.id} className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold uppercase tracking-wider text-[10px] rounded-lg">
                                                                {role.name}
                                                            </span>
                                                        ))}
                                                        {(!feature.roles_list || feature.roles_list.length === 0) && (
                                                            <span className="text-xs text-slate-400 italic">Nenhum</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6 text-right">
                                                    <div className="relative inline-block text-left" ref={el => dropdownBtnRefs.current[feature.id] = el}>
                                                        <button 
                                                            onClick={() => setActiveDropdownId(activeDropdownId === feature.id ? null : feature.id)}
                                                            className="p-2 hover:bg-white text-slate-400 hover:text-indigo-600 rounded-xl transition-all hover:shadow-sm"
                                                        >
                                                            <MoreVertical className="w-5 h-5" />
                                                        </button>

                                                        {activeDropdownId === feature.id && (
                                                            <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200">
                                                                <button 
                                                                    onClick={() => openEditModal(feature)}
                                                                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                                                >
                                                                    <Edit2 className="w-4 h-4 text-indigo-500" />
                                                                    Editar
                                                                </button>
                                                                <div className="h-px bg-slate-100"></div>
                                                                <button 
                                                                    onClick={() => handleDelete(feature)}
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
                    <div className="relative bg-white rounded-[32px] overflow-hidden shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-300">
                        <ModalHeader
                            title={isEditing ? 'Editar Funcionalidade' : 'Nova Funcionalidade'}
                            subtitle="Cadastre ou modifique chaves e permissões de recursos da plataforma."
                            icon={isEditing ? Edit2 : Plus}
                            onClose={() => setIsModalOpen(false)}
                        />

                        <div className="p-6 md:p-8 overflow-y-auto">
                            <form id="featureForm" onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 gap-6">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Chave (Key) <span className="text-rose-500">*</span></label>
                                        <input 
                                            type="text" 
                                            required
                                            value={formData.key}
                                            onChange={e => setFormData({...formData, key: e.target.value.toUpperCase()})}
                                            placeholder="EX: MUDAR_NOME"
                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Nome <span className="text-rose-500">*</span></label>
                                        <input 
                                            type="text" 
                                            required
                                            value={formData.name}
                                            onChange={e => setFormData({...formData, name: e.target.value})}
                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Descrição</label>
                                        <textarea 
                                            rows="3"
                                            value={formData.description}
                                            onChange={e => setFormData({...formData, description: e.target.value})}
                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-medium text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                        ></textarea>
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-slate-100">
                                    <h4 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                                        <Shield className="w-5 h-5 text-indigo-600" />
                                        Papéis com Acesso
                                    </h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {roles.map(role => (
                                            <label key={role.id} className={`flex items-start gap-3 p-4 rounded-2xl border-2 transition-all cursor-pointer select-none ${formData.roles.includes(role.id) ? 'border-indigo-600 bg-indigo-50/50' : 'border-slate-100 hover:border-slate-200 bg-white'}`}>
                                                <div className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded flex items-center justify-center transition-colors ${formData.roles.includes(role.id) ? 'bg-indigo-600 text-white' : 'bg-slate-100 border border-slate-200'}`}>
                                                    {formData.roles.includes(role.id) && <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>}
                                                </div>
                                                <input 
                                                    type="checkbox" 
                                                    className="hidden"
                                                    checked={formData.roles.includes(role.id)}
                                                    onChange={() => handleRoleToggle(role.id)}
                                                />
                                                <div>
                                                    <p className={`font-bold text-sm ${formData.roles.includes(role.id) ? 'text-indigo-900' : 'text-slate-700'}`}>{role.name}</p>
                                                    <p className="text-xs text-slate-500 mt-1">{role.description || 'Acesso restrito'}</p>
                                                </div>
                                            </label>
                                        ))}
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
                                form="featureForm"
                                disabled={loading}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
                            >
                                {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                                {isEditing ? 'Salvar Alterações' : 'Criar Funcionalidade'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
