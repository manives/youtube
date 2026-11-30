import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { 
    Plus, 
    FileCode, 
    Edit, 
    Trash2, 
    Layout, 
    Copy,
    Clipboard,
    BadgeCheck,
    AlertCircle,
    LayoutDashboard,
    Grid,
    List,
    Search
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';

const TemplatesIndex = ({ auth, templates }) => {
    const [viewMode, setViewMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('legal_templates_view_mode') || 'grid';
        }
        return 'grid';
    });

    const [filterType, setFilterType] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredTemplates = templates.filter(template => {
        // Filter by type
        let typeMatch = true;
        if (filterType !== 'all') {
            if (filterType === 'contrato') typeMatch = template.type.includes('contrato');
            else if (filterType === 'termo') typeMatch = template.type.includes('termo');
            else if (filterType === 'politica') typeMatch = template.type.includes('politica');
            else typeMatch = template.type === filterType;
        }

        // Filter by search query
        const query = searchQuery.toLowerCase().trim();
        const searchMatch = query === '' || 
                            template.title.toLowerCase().includes(query) || 
                            template.slug.toLowerCase().includes(query) || 
                            (template.description || '').toLowerCase().includes(query) ||
                            template.type.replace('_', ' ').toLowerCase().includes(query);

        return typeMatch && searchMatch;
    });

    const updateViewMode = (mode) => {
        setViewMode(mode);
        localStorage.setItem('legal_templates_view_mode', mode);
    };

    const handleDelete = (id) => {
        Swal.fire({
            title: 'Tem certeza?',
            text: "Você não poderá reverter esta ação!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#4f46e5',
            cancelButtonColor: '#f43f5e',
            confirmButtonText: 'Sim, excluir!',
            cancelButtonText: 'Cancelar',
            background: '#ffffff',
            customClass: {
                popup: 'rounded-3xl border border-slate-100 shadow-xl',
                title: 'text-slate-800 font-black',
                htmlContainer: 'text-slate-500 font-medium',
                confirmButton: 'rounded-xl font-bold px-6 py-3',
                cancelButton: 'rounded-xl font-bold px-6 py-3'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('admin.legal.templates.destroy', id));
            }
        });
    };

    const handleCopySlug = (slug) => {
        navigator.clipboard.writeText(slug);
        
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true,
            didOpen: (toast) => {
                toast.addEventListener('mouseenter', Swal.stopTimer)
                toast.addEventListener('mouseleave', Swal.resumeTimer)
            }
        });

        Toast.fire({
            icon: 'success',
            title: 'Slug copiado com sucesso!',
            background: '#ffffff',
            color: '#1e293b',
            iconColor: '#4f46e5',
            customClass: {
                popup: 'rounded-2xl border border-slate-100 shadow-xl'
            }
        });
    };

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Templates de Contrato"
            headerSubtitle="MODELOS REUTILIZÁVEIS PARA GERAÇÃO DE CONTRATOS DINÂMICOS"
            headerIcon="fas fa-file-signature"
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
                        href={route('admin.legal.templates.create')}
                        className="group relative px-5 py-2.5 bg-[#4f3af6] hover:bg-[#3d2db8] text-white rounded-xl shadow-[0_4px_12px_rgba(79,58,246,0.25)] hover:shadow-[0_6px_16px_rgba(79,58,246,0.35)] transition-all flex items-center font-bold text-xs tracking-wide active:scale-95"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Novo Template
                        
                        {/* Efeito Shine */}
                        <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-in-out"></div>
                        </div>
                    </Link>
                </div>
            }
        >
            <Head title="Templates de Contrato" />

            <div className="text-slate-700">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
                <div className="flex flex-wrap items-center gap-4 lg:gap-6 w-full justify-between">
                    {/* Filtro por Tipo */}
                    <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-slate-200 overflow-x-auto no-scrollbar">
                        {[
                            { id: 'all', label: 'Todos' },
                            { id: 'contrato', label: 'Contratos' },
                            { id: 'termo', label: 'Termos' },
                            { id: 'politica', label: 'Políticas' }
                        ].map(filter => (
                            <button 
                                key={filter.id}
                                onClick={() => setFilterType(filter.id)}
                                className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 whitespace-nowrap ${filterType === filter.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200">
                            <button 
                                onClick={() => updateViewMode('grid')}
                                className={`p-2 rounded-lg transition-colors duration-100 ${viewMode === 'grid' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                                title="Visualização em Grade"
                            >
                                <Grid className="w-5 h-5" />
                            </button>
                            <button 
                                onClick={() => updateViewMode('list')}
                                className={`p-2 rounded-lg transition-colors duration-100 ${viewMode === 'list' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                                title="Visualização em Lista"
                            >
                                <List className="w-5 h-5" />
                            </button>
                        </div>

                        <Link 
                            href={route('admin.legal.templates.create')}
                            className="flex items-center px-6 py-3 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 font-bold active:scale-95 whitespace-nowrap"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Novo Template
                        </Link>
                    </div>
                </div>
            </div>

            {/* Filters & Search Bar */}
            <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 mb-8 flex flex-wrap gap-4 items-center animate-in fade-in slide-in-from-top-4 duration-500">
                <div className="relative flex-1 min-w-[300px]">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                        type="text" 
                        placeholder="Buscar por título, slug, tipo ou descrição do template..."
                        className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 text-sm text-slate-700 placeholder:text-slate-400 font-medium font-['Outfit'] outline-none"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
                {searchQuery && (
                    <button 
                        onClick={() => setSearchQuery('')}
                        className="flex items-center px-4 py-3 bg-slate-50 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-2xl text-xs font-bold transition-all active:scale-95"
                    >
                        Limpar Busca
                    </button>
                )}
            </div>

            {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {filteredTemplates.map(template => (
                        <div key={template.id} className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 flex flex-col hover:shadow-md transition-all group">
                            <div className="flex justify-between items-start mb-6">
                                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                    <Layout className="w-6 h-6" />
                                </div>
                                <div className="flex gap-2">
                                    {!!template.is_mandatory && (
                                        <span className="px-2 py-1 bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest rounded-lg">
                                            Obrigatório
                                        </span>
                                    )}
                                    <span className={`px-2 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg ${template.is_active ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-slate-400'}`}>
                                        {template.is_active ? 'Ativo' : 'Inativo'}
                                    </span>
                                </div>
                            </div>

                            <h3 className="text-lg font-black text-slate-800 mb-1">{template.title}</h3>
                            <p className="text-slate-400 text-[10px] uppercase font-black tracking-widest mb-4">{template.type.replace('_', ' ')}</p>
                            
                            <p className="text-sm text-slate-500 mb-8 flex-grow leading-relaxed">
                                {template.description || 'Nenhuma descrição detalhada fornecida para este modelo.'}
                            </p>

                            <div className="flex justify-end items-center pt-6 border-t border-slate-50">
                                <div className="flex gap-1">
                                    <Link 
                                        href={route('admin.legal.templates.edit', template.id)} 
                                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                        title="Editar"
                                    >
                                        <Edit className="w-4 h-4" />
                                    </Link>
                                    <Link 
                                        href={route('admin.legal.templates.duplicate', template.id)} 
                                        method="post"
                                        as="button"
                                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                        title="Duplicar Template"
                                    >
                                        <Copy className="w-4 h-4" />
                                    </Link>
                                    <button 
                                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                        onClick={() => handleCopySlug(template.slug)}
                                        title="Copiar Slug (Identificador)"
                                    >
                                        <Clipboard className="w-4 h-4" />
                                    </button>
                                    <button 
                                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" 
                                        title="Excluir"
                                        onClick={() => handleDelete(template.id)}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {filteredTemplates.map(template => (
                        <div key={template.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex items-center justify-between hover:shadow-md transition-all group">
                            <div className="flex items-center gap-4">
                                <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0">
                                    <Layout className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-3">
                                        <h3 className="font-bold text-slate-800">{template.title}</h3>
                                        <div className="flex gap-1.5">
                                            {!!template.is_mandatory && (
                                                <span className="px-1.5 py-0.5 bg-red-50 text-red-600 text-[8px] font-black uppercase tracking-widest rounded">
                                                    Obrigatório
                                                </span>
                                            )}
                                            <span className={`px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest rounded ${template.is_active ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-slate-400'}`}>
                                                {template.is_active ? 'Ativo' : 'Inativo'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                        <span>{template.type.replace('_', ' ')}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-1">
                                <Link 
                                    href={route('admin.legal.templates.edit', template.id)} 
                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                    title="Editar"
                                >
                                    <Edit className="w-4 h-4" />
                                </Link>
                                <Link 
                                    href={route('admin.legal.templates.duplicate', template.id)} 
                                    method="post"
                                    as="button"
                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                    title="Duplicar Template"
                                >
                                    <Copy className="w-4 h-4" />
                                </Link>
                                <button 
                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                    onClick={() => handleCopySlug(template.slug)}
                                    title="Copiar Slug"
                                >
                                    <Clipboard className="w-4 h-4" />
                                </button>
                                <button 
                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" 
                                    title="Excluir"
                                    onClick={() => handleDelete(template.id)}
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {filteredTemplates.length === 0 && (
                <div className="text-center py-24 bg-white rounded-3xl border-2 border-dashed border-slate-200 mt-8 animate-in zoom-in duration-500">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <FileCode className="w-10 h-10 text-slate-300" />
                    </div>
                    <h3 className="text-slate-800 font-black text-xl mb-2">Nenhum template encontrado</h3>
                    <p className="text-slate-400 text-sm mb-8">Não existem modelos que correspondam ao filtro selecionado.</p>
                    <button 
                        onClick={() => setFilterType('all')}
                        className="inline-flex items-center px-8 py-4 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-600 hover:text-white transition-all font-bold border border-indigo-100"
                    >
                        Limpar Filtros
                    </button>
                </div>
            )}
            </div>
        </AuthenticatedLayout>
    );
};
export default TemplatesIndex;
