import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { 
    Plus, 
    FileText, 
    ShieldCheck, 
    Clock, 
    Trash2, 
    Edit, 
    Search,
    AlertCircle,
    CheckCircle2,
    RefreshCw,
    History,
    CheckSquare,
    Square,
    Copy,
    Image as ImageIcon,
    Eye,
    Printer,
    GitCompare,
    Sparkles,
    Download
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';
import FinancialWarningBanner from './FinancialWarningBanner';
import ContractPreviewModal from './ContractPreviewModal';

const EditoraContractsIndex = ({ auth, versions = [], trashed_versions = [], active_versions = {}, stats = {}, user_branding = {} }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [selectedTrashedIds, setSelectedTrashedIds] = useState([]);
    const [previewContract, setPreviewContract] = useState(null);

    const filteredVersions = versions.filter(v => {
        const term = searchTerm.toLowerCase();
        return (
            (v.title && v.title.toLowerCase().includes(term)) ||
            (v.version && v.version.toLowerCase().includes(term)) ||
            (v.context_key && v.context_key.toLowerCase().includes(term))
        );
    });

    const filteredTrashed = trashed_versions.filter(v => {
        const term = searchTerm.toLowerCase();
        return (
            (v.title && v.title.toLowerCase().includes(term)) ||
            (v.version && v.version.toLowerCase().includes(term)) ||
            (v.context_key && v.context_key.toLowerCase().includes(term))
        );
    });

    const toggleSelection = (id) => {
        setSelectedIds(prev => 
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const toggleTrashedSelection = (id) => {
        setSelectedTrashedIds(prev => 
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const handleBatchAction = (action, isTrash = false) => {
        const ids = isTrash ? selectedTrashedIds : selectedIds;
        if (!ids.length) return;

        Swal.fire({
            title: 'Confirmar ação?',
            text: `Deseja realmente aplicar esta ação a ${ids.length} contrato(s)?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#4f3af6',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, executar',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('editora.contracts.batch'), {
                    ids: ids,
                    action: action
                }, {
                    onSuccess: () => {
                        if (isTrash) setSelectedTrashedIds([]);
                        else setSelectedIds([]);
                        Swal.fire({
                            icon: 'success',
                            title: 'Sucesso!',
                            text: 'Operação concluída com êxito.',
                            toast: true,
                            position: 'top-end',
                            showConfirmButton: false,
                            timer: 3000
                        });
                    }
                });
            }
        });
    };

    const deleteVersion = (id) => {
        Swal.fire({
            title: 'Mover para lixeira?',
            text: 'O rascunho de contrato poderá ser restaurado futuramente se necessário.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, mover',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('editora.contracts.destroy'), { id }, {
                    onSuccess: () => {
                        Swal.fire({
                            icon: 'success',
                            title: 'Movido para a lixeira',
                            toast: true,
                            position: 'top-end',
                            showConfirmButton: false,
                            timer: 3000
                        });
                    }
                });
            }
        });
    };

    const restoreVersion = (id) => {
        router.post(route('editora.contracts.restore'), { id }, {
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: 'Restaurado com sucesso!',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        });
    };

    const copyContextKey = (key) => {
        if (!key) return;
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

    const handleCompareSelected = () => {
        if (selectedIds.length !== 2) {
            Swal.fire({
                icon: 'info',
                title: 'Selecione 2 versões',
                text: 'Para comparar, selecione exatamente duas versões de contratos na tabela.',
                confirmButtonColor: '#4f3af6'
            });
            return;
        }
        router.visit(route('editora.contracts.compare', [selectedIds[0], selectedIds[1]]));
    };

    const activeContract = active_versions.contrato;

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Gerador de Contratos"
            headerSubtitle="GESTÃO E GERADOR DE INSTRUMENTOS CONTRATUAIS DA EDITORA"
            headerIcon="fas fa-file-signature"
            headerActions={
                <div className="flex items-center gap-2">
                    <Link 
                        href={route('editora.contracts.create')}
                        className="group relative px-6 py-3 bg-[#4f3af6] hover:bg-[#3d2db8] text-white rounded-xl shadow-[0_4px_12px_rgba(79,58,246,0.25)] hover:shadow-[0_6px_16px_rgba(79,58,246,0.35)] transition-all flex items-center font-bold text-sm tracking-wide active:scale-95"
                    >
                        <Plus className="w-5 h-5 mr-2" />
                        Novo Contrato
                        
                        {/* Efeito Shine */}
                        <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-in-out"></div>
                        </div>
                    </Link>
                </div>
            }
        >
            <Head title="Gerador de Contratos" />

            <div className="text-slate-700">
                <div className="max-w-7xl mx-auto">
                    {/* Alerta de Valores Financeiros */}
                    <div className="mb-6">
                        <FinancialWarningBanner compact={true} />
                    </div>

                    {/* Active Versions Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                        {/* Contrato Ativo / Publicado */}
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                <FileText className="w-32 h-32 -mr-8 -mt-8" />
                            </div>
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl">
                                    <FileText className="w-6 h-6" />
                                </div>
                                <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">
                                    {activeContract?.title || 'Contrato Vigente'}
                                </h3>
                            </div>
                            {activeContract ? (
                                <div className="flex items-end justify-between">
                                    <div>
                                        <div className="text-4xl font-black text-slate-900 mb-1">v{activeContract.version}</div>
                                        <div className="text-slate-400 text-xs">Publicado em {new Date(activeContract.published_at).toLocaleDateString('pt-BR')}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button 
                                            type="button"
                                            onClick={() => setPreviewContract(activeContract)}
                                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-lg transition-colors flex items-center gap-1"
                                            title="Pré-visualizar PDF do Contrato"
                                        >
                                            <Eye className="w-3.5 h-3.5" />
                                            Ver
                                        </button>
                                        <Link 
                                            href={route('editora.contracts.edit', activeContract.id)}
                                            className="text-indigo-600 font-bold text-sm hover:underline"
                                        >
                                            Editar
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-slate-400 italic text-sm">Nenhum contrato publicado no momento.</div>
                            )}
                        </div>

                        {/* Total de Contratos Cadastrados */}
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                <ShieldCheck className="w-32 h-32 -mr-8 -mt-8" />
                            </div>
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-2xl">
                                    <ShieldCheck className="w-6 h-6" />
                                </div>
                                <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">
                                    Modelos de Contratos
                                </h3>
                            </div>
                            <div className="flex items-end justify-between">
                                <div>
                                    <div className="text-4xl font-black text-slate-900 mb-1">{stats.total || versions.length}</div>
                                    <div className="text-slate-400 text-xs">Modelos e versões gerenciados</div>
                                </div>
                                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg">
                                    {stats.published || 0} Ativos
                                </span>
                            </div>
                        </div>

                        {/* Rascunhos em Preparação */}
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                <Clock className="w-32 h-32 -mr-8 -mt-8" />
                            </div>
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2.5 bg-amber-50 text-amber-600 rounded-2xl">
                                    <Clock className="w-6 h-6" />
                                </div>
                                <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">
                                    Rascunhos em Andamento
                                </h3>
                            </div>
                            <div className="flex items-end justify-between">
                                <div>
                                    <div className="text-4xl font-black text-slate-900 mb-1">{stats.draft || 0}</div>
                                    <div className="text-slate-400 text-xs">Versões pendentes de publicação</div>
                                </div>
                                <span className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-lg">
                                    Em elaboração
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Filters & Search Bar */}
                    <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 mb-8 flex flex-wrap gap-4 items-center animate-in fade-in slide-in-from-top-4 duration-500">
                        <div className="relative flex-1 min-w-[300px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input 
                                type="text" 
                                placeholder="Buscar contratos por título, versão ou chave..."
                                className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 text-sm text-slate-700 placeholder:text-slate-400 font-medium outline-none"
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

                    {/* Batch Actions Bar */}
                    {selectedIds.length > 0 && (
                        <div className="mb-4 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-300">
                            <span className="text-sm font-bold text-indigo-900">
                                {selectedIds.length} {selectedIds.length === 1 ? 'contrato selecionado' : 'contratos selecionados'}
                            </span>
                            <div className="flex items-center gap-3">
                                {selectedIds.length === 2 && (
                                    <button
                                        type="button"
                                        onClick={handleCompareSelected}
                                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                                    >
                                        <GitCompare className="w-3.5 h-3.5" />
                                        Comparar 2 Versões
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleBatchAction('publish')}
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                                >
                                    Publicar Selecionados
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleBatchAction('trash')}
                                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold transition-all"
                                >
                                    Mover para Lixeira
                                </button>
                            </div>
                        </div>
                    )}

                    {/* History Table */}
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden mb-10">
                        <div className="px-10 py-8 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
                            <div className="flex items-center gap-4 w-full md:w-auto">
                                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 flex-shrink-0">
                                    <History className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 uppercase tracking-tight whitespace-nowrap">Modelos Contratuais Gerados</h3>
                                    <p className="text-xs text-slate-400">Gerador de instrumentos contratuais com timbragem e papel moeda da editora</p>
                                </div>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left whitespace-nowrap">
                                <thead>
                                    <tr className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        <th className="px-6 py-5 w-10">
                                            <button 
                                                onClick={() => {
                                                    if (selectedIds.length === filteredVersions.length) setSelectedIds([]);
                                                    else setSelectedIds(filteredVersions.map(v => v.id));
                                                }}
                                                className="text-slate-400 hover:text-slate-600 transition-colors"
                                            >
                                                {selectedIds.length > 0 && selectedIds.length === filteredVersions.length ? (
                                                    <CheckSquare className="w-4 h-4 text-indigo-600" />
                                                ) : (
                                                    <Square className="w-4 h-4" />
                                                )}
                                            </button>
                                        </th>
                                        <th className="px-6 py-5">Contrato</th>
                                        <th className="px-6 py-5">Versão</th>
                                        <th className="px-6 py-5">Identidade Visual</th>
                                        <th className="px-6 py-5">Status</th>
                                        <th className="px-10 py-5 text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {filteredVersions.length > 0 ? (
                                        filteredVersions.map((version) => (
                                            <tr key={version.id} className="hover:bg-slate-50/80 transition-colors group">
                                                <td className="px-6 py-6">
                                                    <button 
                                                        onClick={() => toggleSelection(version.id)}
                                                        className={`transition-colors ${selectedIds.includes(version.id) ? 'text-indigo-600' : 'text-slate-300 group-hover:text-slate-400'}`}
                                                    >
                                                        {selectedIds.includes(version.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                                                    </button>
                                                </td>
                                                <td className="px-6 py-6">
                                                    <div className="flex flex-col">
                                                        <span className="font-black text-slate-800 text-sm whitespace-normal">{version.title || 'Contrato da Editora'}</span>
                                                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                                            <span className="px-2 py-0.5 rounded-[4px] text-[8px] font-black uppercase tracking-widest bg-indigo-600 text-white">
                                                                Contrato
                                                            </span>
                                                            <span className="px-2 py-0.5 rounded-[4px] text-[8px] font-black uppercase tracking-widest bg-slate-100 text-slate-600">
                                                                Editora
                                                            </span>
                                                            {version.context_key && (
                                                                <button
                                                                    onClick={() => copyContextKey(version.context_key)}
                                                                    className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-indigo-600 transition-colors ml-1"
                                                                    title="Copiar Context Key"
                                                                >
                                                                    <Copy className="w-2.5 h-2.5" />
                                                                    {version.context_key}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-6 font-black text-slate-700 text-sm">v{version.version}</td>
                                                <td className="px-6 py-6">
                                                    <div className="flex items-center gap-2">
                                                        {version.custom_logo_path ? (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                <ImageIcon className="w-3 h-3" /> Logo Própria
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-slate-50 text-slate-400">
                                                                Logo Padrão
                                                            </span>
                                                        )}

                                                        {version.custom_watermark_path && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                                                <Sparkles className="w-3 h-3" /> Marca d'água
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-6">
                                                    {version.published_at ? (
                                                        <span className="flex items-center text-xs font-bold text-green-600">
                                                            <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Publicado
                                                        </span>
                                                    ) : (
                                                        <span className="flex items-center text-xs font-bold text-amber-600">
                                                            <Clock className="w-3.5 h-3.5 mr-1" /> Rascunho
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-10 py-6 text-right">
                                                    <div className="flex justify-end items-center gap-1">
                                                        {/* Botão Pré-visualizar em PDF */}
                                                        <button 
                                                            type="button"
                                                            onClick={() => setPreviewContract(version)}
                                                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                                            title="Pré-visualizar Contrato em PDF"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>

                                                        {/* Download PDF via mPDF */}
                                                        <a 
                                                            href={route('editora.contracts.preview-pdf', { id: version.id, download: 1 })}
                                                            download
                                                            className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all"
                                                            title="Baixar PDF com Timbragem"
                                                        >
                                                            <Download className="w-4 h-4" />
                                                        </a>

                                                        {/* Editar */}
                                                        <Link 
                                                            href={route('editora.contracts.edit', version.id)}
                                                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                                            title="Editar Contrato"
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
                                                    <p className="text-sm font-bold">Nenhum contrato encontrado</p>
                                                    <p className="text-xs text-slate-400 mt-1">Clique em "Novo Contrato" para criar o primeiro contrato da editora.</p>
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
                                    <h3 className="font-black text-slate-600 uppercase tracking-tight">Lixeira (Rascunhos de Contratos Excluídos)</h3>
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
                                            <th className="px-4 py-4">Contrato</th>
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
                                                        <span className="font-bold text-slate-600 text-xs">{version.title || 'Contrato'}</span>
                                                        <span className="w-fit px-1.5 py-0.5 rounded-[4px] text-[8px] font-black uppercase tracking-widest mt-1 bg-slate-100 text-slate-500">
                                                            Contrato Editora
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

                {/* Modal de Pré-visualização de PDF Padrão da Plataforma */}
                {previewContract && (
                    <ContractPreviewModal
                        isOpen={Boolean(previewContract)}
                        onClose={() => setPreviewContract(null)}
                        contractId={previewContract.id}
                        version={previewContract.version}
                        useSavedPdf={true}
                        contentHtml={previewContract.content_html}
                        title={previewContract.title}
                        customLogoPath={previewContract.custom_logo_path}
                        customWatermarkPath={previewContract.custom_watermark_path}
                        customWatermarkOrientation={previewContract.custom_watermark_orientation || 'diagonal'}
                        customWatermarkOpacity={previewContract.custom_watermark_opacity ?? 8}
                    />
                )}
            </div>
        </AuthenticatedLayout>
    );
};

export default EditoraContractsIndex;
