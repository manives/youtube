import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import { Head, useForm, router } from '@inertiajs/react';
import { Plus, Trash2, Edit2, Save, Folder, X, AlertTriangle } from 'lucide-react';
import Swal from 'sweetalert2';

export default function SettingGroupsIndex({ auth, groups }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState(null);

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        description: ''
    });

    const openCreateModal = () => {
        clearErrors();
        reset();
        setEditingGroup(null);
        setIsModalOpen(true);
    };

    const openEditModal = (group) => {
        clearErrors();
        setData({
            name: group.name,
            description: group.description || ''
        });
        setEditingGroup(group);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        reset();
        clearErrors();
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        
        if (editingGroup) {
            put(route('admin.setting-groups.update', editingGroup.id), {
                onSuccess: () => closeModal()
            });
        } else {
            post(route('admin.setting-groups.store'), {
                onSuccess: () => closeModal()
            });
        }
    };

    const handleDelete = (group) => {
        if (group.settings_count > 0) {
            Swal.fire('Atenção', 'Não é possível excluir um grupo que possui parâmetros vinculados.', 'warning');
            return;
        }

        Swal.fire({
            title: 'Você tem certeza?',
            text: `Deseja realmente excluir o grupo "${group.name}"?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                destroy(route('admin.setting-groups.destroy', group.id));
            }
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Grupos de Parâmetros"
            headerSubtitle="Gerencie os grupos utilizados para categorizar os parâmetros globais."
            headerActions={
                <button
                    onClick={openCreateModal}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    Novo Grupo
                </button>
            }
        >
            <Head title="Grupos de Parâmetros" />

            <div className="space-y-6">
                <div className="bg-white overflow-hidden shadow-sm sm:rounded-3xl border border-slate-100 p-6 sm:p-8">
                    {/* Tabela de Grupos */}
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-slate-50">
                                    <tr>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-black text-slate-500 uppercase tracking-wider">Grupo</th>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-black text-slate-500 uppercase tracking-wider">Chave (Slug)</th>
                                        <th scope="col" className="px-6 py-4 text-center text-xs font-black text-slate-500 uppercase tracking-wider">Parâmetros Vinculados</th>
                                        <th scope="col" className="px-6 py-4 text-right text-xs font-black text-slate-500 uppercase tracking-wider">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {groups.map((group) => (
                                        <tr key={group.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center">
                                                        <Folder className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-slate-800">{group.name}</div>
                                                        {group.description && <div className="text-xs font-medium text-slate-500">{group.description}</div>}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 font-mono text-xs font-bold border border-slate-200">
                                                    {group.slug}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <div className={`inline-flex items-center justify-center min-w-[2rem] px-2 py-1 rounded-full text-xs font-bold ${group.settings_count > 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                                                    {group.settings_count}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <button
                                                    onClick={() => openEditModal(group)}
                                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors ml-2"
                                                    title="Editar Grupo"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                
                                                <button
                                                    onClick={() => handleDelete(group)}
                                                    disabled={group.settings_count > 0}
                                                    className={`p-2 rounded-lg transition-colors ml-2 ${group.settings_count > 0 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'}`}
                                                    title={group.settings_count > 0 ? "Não é possível excluir (possui parâmetros)" : "Excluir Grupo"}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    
                                    {groups.length === 0 && (
                                        <tr>
                                            <td colSpan="4" className="px-6 py-12 text-center text-slate-500">
                                                Nenhum grupo cadastrado.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

            {/* Modal de Criação/Edição */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-[32px] shadow-xl w-full max-w-lg overflow-hidden border border-slate-100">
                        <ModalHeader
                            title={editingGroup ? 'Editar Grupo' : 'Novo Grupo'}
                            subtitle="Gerencie os grupos de agrupamento de configurações da plataforma."
                            icon={Folder}
                            onClose={closeModal}
                        />
                        
                        <form onSubmit={handleSubmit} className="p-6">
                            {editingGroup && (
                                <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-800">
                                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
                                    <div className="text-sm font-medium">
                                        Se você alterar o nome do grupo, o slug também mudará e os parâmetros que já usam este grupo serão atualizados automaticamente.
                                    </div>
                                </div>
                            )}

                            <div className="space-y-5">
                                <div>
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nome do Grupo</label>
                                    <input
                                        type="text"
                                        value={data.name}
                                        onChange={e => setData('name', e.target.value)}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                        placeholder="Ex: Integração Gateway"
                                        required
                                    />
                                    {errors.name && <p className="mt-2 text-sm text-rose-500 font-medium">{errors.name}</p>}
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Descrição <span className="text-slate-400 normal-case font-bold">(Opcional)</span></label>
                                    <textarea
                                        value={data.description}
                                        onChange={e => setData('description', e.target.value)}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white resize-none h-24"
                                        placeholder="Breve descrição do propósito deste grupo..."
                                    ></textarea>
                                    {errors.description && <p className="mt-2 text-sm text-rose-500 font-medium">{errors.description}</p>}
                                </div>
                            </div>
                            
                            <div className="mt-8 flex items-center justify-end gap-3 pt-5 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-5 py-2.5 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 border border-transparent rounded-xl font-bold text-sm text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-all shadow-sm"
                                >
                                    <Save className="w-4 h-4" />
                                    {processing ? 'Salvando...' : 'Salvar Grupo'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
