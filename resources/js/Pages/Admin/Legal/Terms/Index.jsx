import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { 
    FileText, 
    ShieldCheck, 
    Clock, 
    ChevronRight, 
    Edit,
    History,
    ExternalLink,
    LayoutDashboard,
    Trash2,
    RefreshCw,
    XCircle,
    CheckSquare,
    Square,
    AlertCircle,
    Search,
    Copy, Plus } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';

const TermsIndex = ({ auth, versions, trashed_versions = [], active_versions }) => {
    const [selectedIds, setSelectedIds] = useState([]);
    const [selectedTrashedIds, setSelectedTrashedIds] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    const filteredVersions = versions.filter(v => 
        (v.title?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.version?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.type?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const filteredTrashed = trashed_versions.filter(v => 
        (v.title?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.version?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.type?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const toggleSelection = (id) => {
        setSelectedIds(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const toggleTrashedSelection = (id) => {
        setSelectedTrashedIds(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const handleBatchAction = async (action, isTrashed = false) => {
        const ids = isTrashed ? selectedTrashedIds : selectedIds;
        if (ids.length === 0) return;



        router.post(route('admin.legal.terms.batch'), {
            ids,
            action
        }, {
            onSuccess: () => {
                if (isTrashed) setSelectedTrashedIds([]);
                else setSelectedIds([]);
                Swal.fire({
                    icon: 'success',
                    title: 'Ação concluída',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        });
    };

    const deleteVersion = async (id) => {
        const result = await Swal.fire({
            title: 'Mover para Lixeira?',
            text: 'Deseja mover este rascunho para a lixeira?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#6e57ab',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, mover',
            cancelButtonText: 'Cancelar'
        });

        if (result.isConfirmed) {
            router.post(route('admin.legal.terms.destroy'), { id }, {
                onSuccess: () => Swal.fire({
                    icon: 'success',
                    title: 'Movido para a lixeira',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                })
            });
        }
    };

    const restoreVersion = (id) => {
        router.post(route('admin.legal.terms.restore'), { id }, {
            onSuccess: () => Swal.fire({
                icon: 'success',
                title: 'Restaurado com sucesso',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            })
        });
    };

    const copyContextKey = (key) => {
        if (!key) {
            Swal.fire({
                icon: 'warning',
                title: 'Sem chave de contexto',
                text: 'Este documento não possui uma chave de contexto configurada.',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });
            return;
        }
        navigator.clipboard.writeText(key);
        Swal.fire({
            icon: 'success',
            title: 'Chave copiada!',
            text: `Chave: ${key}`,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000
        });
    };



    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Termos e Contratos"
            headerSubtitle="GERENCIE O VERSIONAMENTO LEGAL DA PLATAFORMA DE FORMA INDEPENDENTE"
            headerIcon="fas fa-file-contract"
            headerActions={
                <div className="flex items-center gap-3">
                    <Link 
                        href={route('admin.legal.dashboard')}
                        className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl transition-all font-semibold text-xs flex items-center gap-2 shadow-sm active:scale-95"
                    >
                        <LayoutDashboard className="w-4 h-4 text-indigo-600" />
                        Dashboard Jurídico
                    </Link>
                    <Link 
                        href={route('admin.legal.terms.create')}
                        className="group relative px-5 py-2.5 bg-[#4f3af6] hover:bg-[#3d2db8] text-white rounded-xl shadow-[0_4px_12px_rgba(79,58,246,0.25)] hover:shadow-[0_6px_16px_rgba(79,58,246,0.35)] transition-all flex items-center font-bold text-xs tracking-wide active:scale-95"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Novo Documento
                        
                        {/* Efeito Shine */}
                        <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-in-out"></div>
                        </div>
                    </Link>
                </div>
            }
        >
            <Head title="Termos e Contratos" />

            <div className="text-slate-700">
            <div className="max-w-7xl mx-auto">
                {/* Active Versions Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                    {/* Contracts Card */}
                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <FileText className="w-32 h-32 -mr-8 -mt-8" />
                        </div>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl">
                                <FileText className="w-6 h-6" />
                            </div>
                            <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">
                                {active_versions.contrato?.title || 'Políticas de Cookies'}
                            </h3>
                        </div>
                        {active_versions.contrato ? (
                            <div className="flex items-end justify-between">
                                <div>
                                    <div className="text-4xl font-black text-slate-900 mb-1">{active_versions.contrato.version}</div>
                                    <div className="text-slate-400 text-xs">Publicado em {new Date(active_versions.contrato.published_at).toLocaleDateString('pt-BR')}</div>
                                </div>
                                <Link 
                                    href={route('admin.legal.terms.edit', active_versions.contrato.id)}
                                    className="text-indigo-600 font-bold text-sm hover:underline"
                                >
                                    Editar nova versão
                                </Link>
                            </div>
                        ) : (
                            <div className="text-slate-400 italic text-sm">Nenhuma política de cookies ativa.</div>
                        )}
                    </div>

                    {/* Terms Card */}
                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <ShieldCheck className="w-32 h-32 -mr-8 -mt-8" />
                        </div>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl">
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">
                                {active_versions.termo?.title || 'Termos de Uso'}
                            </h3>
                        </div>
                        {active_versions.termo ? (
                            <div className="flex items-end justify-between">
                                <div>
                                    <div className="text-4xl font-black text-slate-900 mb-1">{active_versions.termo.version}</div>
                                    <div className="text-slate-400 text-xs">Publicado em {new Date(active_versions.termo.published_at).toLocaleDateString('pt-BR')}</div>
                                </div>
                                <Link 
                                    href={route('admin.legal.terms.edit', active_versions.termo.id)}
                                    className="text-blue-600 font-bold text-sm hover:underline"
                                >
                                    Editar nova versão
                                </Link>
                            </div>
                        ) : (
                            <div className="text-slate-400 italic text-sm">Nenhum termo ativo.</div>
                        )}
                    </div>

                    {/* Privacy Card */}
                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <History className="w-32 h-32 -mr-8 -mt-8" />
                        </div>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 bg-green-50 text-green-600 rounded-2xl">
                                <History className="w-6 h-6" />
                            </div>
                            <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">
                                {active_versions.politica?.title || 'Política de Privacidade'}
                            </h3>
                        </div>
                        {active_versions.politica ? (
                            <div className="flex items-end justify-between">
                                <div>
                                    <div className="text-4xl font-black text-slate-900 mb-1">{active_versions.politica.version}</div>
                                    <div className="text-slate-400 text-xs">Publicado em {new Date(active_versions.politica.published_at).toLocaleDateString('pt-BR')}</div>
                                </div>
                                <Link 
                                    href={route('admin.legal.terms.edit', active_versions.politica.id)}
                                    className="text-green-600 font-bold text-sm hover:underline"
                                >
                                    Editar nova versão
                                </Link>
                            </div>
                        ) : (
                            <div className="text-slate-400 italic text-sm">Nenhuma política ativa.</div>
                        )}
                    </div>
                </div>

                {/* Filters & Search Bar */}
                <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 mb-8 flex flex-wrap gap-4 items-center animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="relative flex-1 min-w-[300px]">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                            type="text" 
                            placeholder="Buscar documentos no histórico..."
                            className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 text-sm text-slate-700 placeholder:text-slate-400 font-medium font-['Outfit'] outline-none"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    {searchTerm && (
                        <button 
                            onClick={() => setSearchTerm('')}
                            className="flex items-center px-4 py-3 bg-slate-50 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-2xl text-xs font-bold transition-all active:scale-95"
                        >
                            Limpar Busca
                        </button>
                    )}
                </div>

                {/* History Table */}
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden mb-10">
                    <div className="px-10 py-8 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 flex-shrink-0">
                                <History className="w-5 h-5" />
                            </div>
                            <h3 className="font-black text-slate-800 uppercase tracking-tight whitespace-nowrap">Histórico de Documentos</h3>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left whitespace-nowrap">
                            <thead>
                                <tr className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                    <th className="px-10 py-5">Documento</th>
                                    <th className="px-6 py-5">Versão</th>
                                    <th className="px-6 py-5">Descrição</th>
                                    <th className="px-6 py-5">Status</th>
                                    <th className="px-10 py-5 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {filteredVersions.length > 0 ? (
                                    filteredVersions.map((version) => (
                                    <tr key={version.id} className="hover:bg-slate-50/80 transition-colors group">
                                        <td className="px-10 py-6">
                                            <div className="flex flex-col">
                                                <span className="font-black text-slate-800 text-sm whitespace-normal">{version.title || 'Documento Legal'}</span>
                                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                                    <span className={`px-1.5 py-0.5 rounded-[4px] text-[8px] font-black uppercase tracking-widest ${
                                                        version.type === 'contrato' ? 'bg-indigo-600 text-white' : 
                                                        version.type === 'cookies' ? 'bg-indigo-50 text-indigo-700' : 
                                                        version.type === 'termo' ? 'bg-blue-50 text-blue-700' : 
                                                        'bg-green-50 text-green-700'
                                                    }`}>
                                                        {version.type === 'contrato' ? 'Contrato' : 
                                                        version.type === 'cookies' ? 'Cookies' : 
                                                        version.type === 'termo' ? 'Termo' : 
                                                        'Política'}
                                                    </span>
                                                    <span className={`px-1.5 py-0.5 rounded-[4px] text-[8px] font-black uppercase tracking-widest ${
                                                        version.is_global ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-700'
                                                    }`}>
                                                        {version.is_global ? 'Global' : 'Específico'}
                                                    </span>
                                                    <span className={`px-1.5 py-0.5 rounded-[4px] text-[8px] font-black uppercase tracking-widest ${
                                                        version.is_v2_enabled ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
                                                    }`}>
                                                        {version.is_v2_enabled ? 'V2' : 'Legado'}
                                                    </span>
                                                    {version.context_key && (
                                                        <button
                                                            onClick={() => copyContextKey(version.context_key)}
                                                            className="px-1.5 py-0.5 rounded-[4px] text-[8px] font-black uppercase bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-all flex items-center gap-1 cursor-pointer"
                                                            title="Clique para copiar a chave de contexto"
                                                        >
                                                            <Copy className="w-2 h-2" />
                                                            {version.context_key}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-6 font-black text-slate-700 text-sm">v{version.version}</td>
                                        <td className="px-6 py-6">
                                            <div className="max-w-[200px] xl:max-w-xs truncate text-slate-500 text-xs">
                                                {version.description ? version.description.replace(/<[^>]*>/g, '') : 'Sem descrição.'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-6">
                                            {version.published_at ? (
                                                <span className="flex items-center text-xs font-bold text-green-600">
                                                    <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Ativo
                                                </span>
                                            ) : (
                                                <span className="flex items-center text-xs font-bold text-amber-600">
                                                    <Clock className="w-3.5 h-3.5 mr-1" /> Rascunho
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-10 py-6 text-right">
                                            <div className="flex justify-end gap-1">
                                                <Link 
                                                    href={route('admin.legal.terms.edit', version.id)}
                                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                                    title="Editar"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </Link>
                                                {!version.published_at && (
                                                    <button 
                                                        onClick={() => deleteVersion(version.id)}
                                                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                                                        title="Mover para Lixeira"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="px-8 py-12 text-center">
                                            <div className="flex flex-col items-center justify-center text-slate-400">
                                                <Search className="w-8 h-8 mb-2 opacity-20" />
                                                <p className="text-sm font-bold">Nenhum documento encontrado para "{searchTerm}"</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Trash Section */}
                {trashed_versions.length > 0 && (
                    <div className="bg-slate-100/50 rounded-3xl shadow-inner border border-slate-200 overflow-hidden animate-in fade-in duration-500">
                        <div className="px-8 py-6 border-b border-slate-200 bg-slate-200/30 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-slate-400 text-white rounded-xl">
                                    <Trash2 className="w-4 h-4" />
                                </div>
                                <h3 className="font-black text-slate-600 uppercase tracking-tight">Lixeira (Rascunhos Excluídos)</h3>
                            </div>
                            
                            {selectedTrashedIds.length > 0 && (
                                <div className="flex items-center gap-3 animate-in fade-in slide-in-from-right-4 duration-300">
                                    <span className="text-xs font-bold text-slate-500">{selectedTrashedIds.length} selecionados</span>
                                    <button 
                                        onClick={() => handleBatchAction('restore', true)}
                                        className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-sm"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5" />
                                        Restaurar Selecionados
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-slate-200/20 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                        <th className="px-8 py-4 w-10">
                                            <button 
                                                onClick={() => {
                                                    if (selectedTrashedIds.length === filteredTrashed.length) setSelectedTrashedIds([]);
                                                    else setSelectedTrashedIds(filteredTrashed.map(v => v.id));
                                                }}
                                                className="text-slate-400 hover:text-slate-600 transition-colors"
                                            >
                                                {selectedTrashedIds.length > 0 ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                                            </button>
                                        </th>
                                        <th className="px-4 py-4">Tipo</th>
                                        <th className="px-6 py-4">Versão</th>
                                        <th className="px-6 py-4">Excluído em</th>
                                        <th className="px-8 py-4 text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {filteredTrashed.map((version) => (
                                        <tr key={version.id} className="hover:bg-slate-200/40 transition-colors group">
                                            <td className="px-8 py-4">
                                                <button 
                                                    onClick={() => toggleTrashedSelection(version.id)}
                                                    className={`transition-colors ${selectedTrashedIds.includes(version.id) ? 'text-indigo-600' : 'text-slate-300 group-hover:text-slate-400'}`}
                                                >
                                                    {selectedTrashedIds.includes(version.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                                                </button>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-slate-600 text-xs">{version.title || 'Documento Legal'}</span>
                                                    <span className={`w-fit px-1.5 py-0.5 rounded-[4px] text-[8px] font-black uppercase tracking-widest mt-1 bg-slate-100 text-slate-500`}>
                                                        {version.type === 'contrato' ? 'Cookies' : 
                                                        version.type === 'termo' ? 'Termo' : 
                                                        'Política'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 font-black text-slate-500 text-sm opacity-60">v{version.version}</td>
                                            <td className="px-6 py-4 text-xs text-slate-400 font-medium">
                                                {new Date(version.deleted_at).toLocaleString('pt-BR')}
                                            </td>
                                            <td className="px-8 py-4 text-right">
                                                <div className="flex justify-end gap-1">
                                                    <button 
                                                        onClick={() => restoreVersion(version.id)}
                                                        className="flex items-center gap-2 px-4 py-2 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest"
                                                        title="Restaurar"
                                                    >
                                                        <RefreshCw className="w-3.5 h-3.5" />
                                                        Restaurar
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
            </div>
        </AuthenticatedLayout>
    );
};

export default TermsIndex;
