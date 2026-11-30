import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import { 
    FolderKanban, 
    Plus, 
    Search, 
    Edit, 
    Users, 
    Music, 
    Eye, 
    Trash2, 
    Sliders, 
    CheckCircle2, 
    XCircle,
    ArrowUpRight,
    ExternalLink,
    X,
    Upload,
    Copy,
    Check,
    Sparkles
} from 'lucide-react';
import Swal from 'sweetalert2';
import axios from 'axios';

export default function ProjectsIndex({ user, projects: initialProjects = [], allComposers = [] }) {
    const [localProjects, setLocalProjects] = useState(initialProjects);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProject, setSelectedProject] = useState(null);
    const [isComposerModalOpen, setIsComposerModalOpen] = useState(false);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);

    // Sincronizar com props atualizadas
    React.useEffect(() => {
        setLocalProjects(initialProjects);
        if (selectedProject) {
            const updated = initialProjects.find(p => p.id === selectedProject.id);
            if (updated) {
                setSelectedProject(updated);
            }
        }
    }, [initialProjects]);

    const [projectForm, setProjectForm] = useState({
        id: null,
        name: '',
        slug: '',
        description: '',
        active: true,
        hero_title: '',
        hero_description: '',
    });

    const [duplicateForm, setDuplicateForm] = useState({
        sourceProject: null,
        name: '',
        slug: '',
        copy_logos: true,
        copy_banner: true,
        copy_colors: true,
        copy_content: true,
        copy_contacts: true,
        copy_features: true,
        copy_composers: true,
        copy_login_settings: true,
    });
    const [selectedComposerId, setSelectedComposerId] = useState('');
    const [loadingAction, setLoadingAction] = useState(false);

    // Busca de compositores com foto
    const [composerSearch, setComposerSearch] = useState('');
    const [composerResults, setComposerResults] = useState([]);
    const [isSearchingComposers, setIsSearchingComposers] = useState(false);
    const [showComposerDropdown, setShowComposerDropdown] = useState(false);
    const [composerSelectedIndex, setComposerSelectedIndex] = useState(-1);
    const composerItemRefs = useRef([]);

    // Efeito para debouncing da busca de compositores
    useEffect(() => {
        const query = (composerSearch || '').trim();
        if (query.length < 2) {
            setComposerResults([]);
            setIsSearchingComposers(false);
            setShowComposerDropdown(false);
            return;
        }

        setIsSearchingComposers(true);

        const delayDebounceFn = setTimeout(() => {
            axios.get('/api/users/search', { params: { q: query } })
                .then(res => {
                    setComposerResults(res.data || []);
                    setShowComposerDropdown(true);
                })
                .catch(err => {
                    console.error('[Composers Admin] Erro na busca:', err);
                    setComposerResults([]);
                })
                .finally(() => setIsSearchingComposers(false));
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [composerSearch]);

    // Resetar índice ao alterar resultados
    useEffect(() => {
        setComposerSelectedIndex(-1);
    }, [composerResults]);

    // Auto-scroll para item ativo
    useEffect(() => {
        if (composerSelectedIndex >= 0 && composerItemRefs.current[composerSelectedIndex]) {
            composerItemRefs.current[composerSelectedIndex]?.scrollIntoView({
                block: 'nearest',
                behavior: 'smooth'
            });
        }
    }, [composerSelectedIndex]);

    // Navegação por teclado
    const handleComposerKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            if (!showComposerDropdown && composerResults.length > 0) {
                setShowComposerDropdown(true);
                setComposerSelectedIndex(0);
                e.preventDefault();
                return;
            }
            if (showComposerDropdown && composerResults.length > 0) {
                e.preventDefault();
                setComposerSelectedIndex(prev => (prev < composerResults.length - 1 ? prev + 1 : 0));
            }
        } else if (e.key === 'ArrowUp') {
            if (showComposerDropdown && composerResults.length > 0) {
                e.preventDefault();
                setComposerSelectedIndex(prev => (prev > 0 ? prev - 1 : composerResults.length - 1));
            }
        } else if (e.key === 'Enter') {
            if (showComposerDropdown && composerSelectedIndex >= 0 && composerSelectedIndex < composerResults.length) {
                const composer = composerResults[composerSelectedIndex];
                const isAlreadyLinked = selectedProject?.users?.some(u => u.id === composer.id);
                if (!isAlreadyLinked && !loadingAction) {
                    e.preventDefault();
                    handleSelectAndAttachComposer(composer);
                }
            }
        } else if (e.key === 'Escape') {
            setShowComposerDropdown(false);
            setComposerSelectedIndex(-1);
        }
    };

    // Filtrar projetos pela busca
    const filteredProjects = localProjects.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.slug.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const openCreateModal = () => {
        setProjectForm({
            id: null,
            name: '',
            slug: '',
            description: '',
            active: true,
            hero_title: '',
            hero_description: '',
        });
        setIsProjectModalOpen(true);
    };

    const openEditModal = (project) => {
        setProjectForm({
            id: project.id,
            name: project.name,
            slug: project.slug,
            description: project.description || '',
            active: Boolean(project.active),
            hero_title: project.hero_title || '',
            hero_description: project.hero_description || '',
        });
        setIsProjectModalOpen(true);
    };

    const openDuplicateModal = (project) => {
        const baseSlug = `${project.slug}-copia`;
        setDuplicateForm({
            sourceProject: project,
            name: `${project.name} (Cópia)`,
            slug: baseSlug,
            copy_logos: true,
            copy_banner: true,
            copy_colors: true,
            copy_content: true,
            copy_contacts: true,
            copy_features: true,
            copy_composers: true,
            copy_login_settings: true,
        });
        setIsDuplicateModalOpen(true);
    };

    const handleExecuteDuplicate = async (e) => {
        e.preventDefault();
        if (!duplicateForm.sourceProject) return;

        setLoadingAction(true);
        try {
            const res = await axios.post(`/admin/project-settings/${duplicateForm.sourceProject.id}/duplicate`, duplicateForm);
            if (res.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Projeto Copiado!',
                    text: `O projeto "${duplicateForm.name}" foi criado com sucesso.`,
                    timer: 2500,
                    showConfirmButton: false
                });
                setIsDuplicateModalOpen(false);
                if (res.data.project) {
                    setLocalProjects(prev => [res.data.project, ...prev]);
                }
                // Notifica cross-tab e componentes em outras abas (TopAgendas, etc.)
                try {
                    localStorage.setItem('topagendas_projects_updated', Date.now().toString());
                    if (window.BroadcastChannel) {
                        const bc = new BroadcastChannel('topagendas_channel');
                        bc.postMessage({ type: 'PROJECTS_UPDATED', projectId: selectedProject.id });
                        bc.close();
                    }
                } catch (_) {}

                router.reload({ only: ['projects'] });
            }
        } catch (error) {
            Swal.fire('Erro ao Copiar', error.response?.data?.message || 'Não foi possível duplicar o projeto.', 'error');
        } finally {
            setLoadingAction(false);
        }
    };

    const handleSaveProject = async (e) => {
        e.preventDefault();
        setLoadingAction(true);
        try {
            if (projectForm.id) {
                await axios.put(`/admin/project-settings/${projectForm.id}`, projectForm);
                Swal.fire('Sucesso', 'Projeto atualizado com sucesso!', 'success');
            } else {
                await axios.post('/admin/project-settings', projectForm);
                Swal.fire('Sucesso', 'Projeto criado com sucesso!', 'success');
            }
            setIsProjectModalOpen(false);
            router.reload({ only: ['projects'] });
        } catch (error) {
            Swal.fire('Erro', error.response?.data?.message || 'Falha ao salvar projeto.', 'error');
        } finally {
            setLoadingAction(false);
        }
    };

    const openComposerModal = async (project) => {
        setSelectedProject(project);
        setComposerSearch('');
        setComposerResults([]);
        setShowComposerDropdown(false);
        setIsComposerModalOpen(true);
    };

    const handleSelectAndAttachComposer = async (composer) => {
        if (!composer || !selectedProject) return;
        setLoadingAction(true);
        try {
            const response = await axios.post(`/admin/project-settings/${selectedProject.id}/attach-composer`, {
                user_id: composer.id
            });
            
            const updatedUsers = response.data.users || [...(selectedProject.users || []), composer];
            
            // Atualizar o selectedProject e localProjects em memória imediatamente
            setSelectedProject(prev => prev ? { ...prev, users: updatedUsers } : prev);
            setLocalProjects(prev => prev.map(p => p.id === selectedProject.id ? { ...p, users: updatedUsers, users_count: updatedUsers.length } : p));

            Swal.fire({
                icon: 'success',
                title: 'Compositor Vinculado!',
                text: `${composer.nome_artistico || composer.name} foi adicionado ao projeto ${selectedProject.name}.`,
                timer: 2000,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
            setComposerSearch('');
            setShowComposerDropdown(false);

            // Notifica cross-tab e componentes em outras abas (TopAgendas, etc.)
            try {
                localStorage.setItem('topagendas_projects_updated', Date.now().toString());
                if (window.BroadcastChannel) {
                    const bc = new BroadcastChannel('topagendas_channel');
                    bc.postMessage({ type: 'PROJECTS_UPDATED', projectId: selectedProject.id });
                    bc.close();
                }
            } catch (_) {}

            router.reload({ only: ['projects'] });
        } catch (error) {
            Swal.fire('Erro', error.response?.data?.message || 'Falha ao vincular compositor.', 'error');
        } finally {
            setLoadingAction(false);
        }
    };

    const handleDetachComposer = async (composerId) => {
        if (!selectedProject) return;
        const result = await Swal.fire({
            title: 'Desvincular Compositor?',
            text: 'O compositor não fará mais parte da equipe deste projeto.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            confirmButtonText: 'Sim, desvincular',
            cancelButtonText: 'Cancelar'
        });

        if (result.isConfirmed) {
            setLoadingAction(true);
            try {
                const response = await axios.post(`/admin/project-settings/${selectedProject.id}/detach-composer`, {
                    user_id: composerId
                });
                
                const updatedUsers = response.data.users || (selectedProject.users || []).filter(u => u.id !== composerId);
                
                // Atualizar o selectedProject e localProjects em memória imediatamente
                setSelectedProject(prev => prev ? { ...prev, users: updatedUsers } : prev);
                setLocalProjects(prev => prev.map(p => p.id === selectedProject.id ? { ...p, users: updatedUsers, users_count: updatedUsers.length } : p));

                Swal.fire({
                    icon: 'success',
                    title: 'Desvinculado!',
                    text: 'Compositor desvinculado com sucesso.',
                    timer: 2000,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
                // Notifica cross-tab e componentes em outras abas (TopAgendas, etc.)
                try {
                    localStorage.setItem('topagendas_projects_updated', Date.now().toString());
                    if (window.BroadcastChannel) {
                        const bc = new BroadcastChannel('topagendas_channel');
                        bc.postMessage({ type: 'PROJECTS_UPDATED', projectId: selectedProject.id });
                        bc.close();
                    }
                } catch (_) {}

                router.reload({ only: ['projects'] });
            } catch (error) {
                Swal.fire('Erro', error.response?.data?.message || 'Falha ao desvincular compositor.', 'error');
            } finally {
                setLoadingAction(false);
            }
        }
    };

    return (
        <AuthenticatedLayout
            user={user}
            header="Gestão de Projetos da Plataforma"
        >
            <Head title="Projetos da Plataforma" />

            <div className="space-y-6">
                {/* Top Actions & Filters */}
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="relative w-full sm:w-80">
                        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Buscar projeto por nome ou slug..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                        />
                    </div>

                    <button
                        onClick={openCreateModal}
                        className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-black px-6 py-3 rounded-2xl shadow-md shadow-indigo-100 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        Novo Projeto
                    </button>
                </div>

                {/* Grid de Projetos */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredProjects.map((project) => (
                        <div 
                            key={project.id}
                            className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-3 mb-4">
                                    <div className="flex items-center gap-3">
                                        {project.logo ? (
                                            <img 
                                                src={`/storage/${project.logo}`} 
                                                alt="" 
                                                className="w-12 h-12 rounded-2xl object-contain bg-slate-50 border border-slate-100 p-1"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-lg border border-indigo-100">
                                                {project.name.substring(0, 2).toUpperCase()}
                                            </div>
                                        )}
                                        <div>
                                            <h3 className="font-black text-slate-800 text-sm">{project.name}</h3>
                                            <span className="text-[11px] font-mono text-indigo-600">/{project.slug}</span>
                                        </div>
                                    </div>

                                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                        project.active 
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                                    }`}>
                                        {project.active ? 'Ativo' : 'Inativo'}
                                    </span>
                                </div>

                                <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed font-medium">
                                    {project.description || 'Sem descrição informada.'}
                                </p>

                                {/* Badges de contagem */}
                                <div className="grid grid-cols-2 gap-2 mb-5">
                                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-center">
                                        <span className="text-[9px] uppercase font-black tracking-wider text-slate-400 block">Compositores</span>
                                        <span className="text-sm font-black text-slate-700">{project.users_count || project.users?.length || 0}</span>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-center">
                                        <span className="text-[9px] uppercase font-black tracking-wider text-slate-400 block">Músicas</span>
                                        <span className="text-sm font-black text-slate-700">{project.music_tracks_count || 0}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Botões de Ação */}
                            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                    <a
                                        href={`/${project.slug}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-all border border-slate-100"
                                        title="Ver Vitrine Pública"
                                    >
                                        <Eye className="w-4 h-4" />
                                    </a>
                                    <button
                                        onClick={() => openComposerModal(project)}
                                        className="w-9 h-9 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 flex items-center justify-center transition-all border border-indigo-100"
                                        title="Vincular Compositores"
                                    >
                                        <Users className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => openDuplicateModal(project)}
                                        className="w-9 h-9 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-600 flex items-center justify-center transition-all border border-amber-100"
                                        title="Copiar Projeto"
                                    >
                                        <Copy className="w-4 h-4" />
                                    </button>
                                </div>

                                <Link
                                    href={`/admin/project-settings/${project.id}/edit`}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-indigo-100 transition-all active:scale-95"
                                >
                                    <Edit className="w-3.5 h-3.5" />
                                    Configurar
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>

                {filteredProjects.length === 0 && (
                    <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200 p-8">
                        <FolderKanban className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                        <h3 className="text-sm font-bold text-slate-700">Nenhum projeto localizado</h3>
                        <p className="text-xs text-slate-400 mt-1">Crie um novo projeto ou ajuste os termos da pesquisa.</p>
                    </div>
                )}
            </div>

            {/* Modal de Criação/Edição de Projeto */}
            {isProjectModalOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                    {/* Backdrop cobrindo toda a tela (inclusive a sidebar) */}
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => setIsProjectModalOpen(false)}
                        aria-hidden="true"
                    />

                    {/* Conteúdo do Modal */}
                    <div 
                        className="relative bg-white w-full max-w-lg rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 border border-slate-100"
                        role="dialog"
                        aria-modal="true"
                    >
                        <ModalHeader
                            title={projectForm.id ? 'Editar Projeto' : 'Novo Projeto Musical'}
                            subtitle={projectForm.id ? 'Atualize as informações principais do projeto.' : 'Cadastre um novo projeto parceiro ou marca na plataforma.'}
                            icon={FolderKanban}
                            iconBgColor="bg-indigo-50"
                            iconTextColor="text-indigo-600"
                            iconBorderColor="border-indigo-100/60"
                            onClose={() => setIsProjectModalOpen(false)}
                        />

                        <form onSubmit={handleSaveProject} className="p-6 sm:p-8 space-y-4 overflow-y-auto">
                            <div>
                                <label className="text-xs font-bold text-slate-700 block mb-1">Nome do Projeto</label>
                                <input
                                    type="text"
                                    required
                                    value={projectForm.name}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setProjectForm({
                                            ...projectForm,
                                            name: val,
                                            slug: projectForm.id ? projectForm.slug : val.toLowerCase().replace(/[^a-z0-9]/g, '')
                                        });
                                    }}
                                    placeholder="Ex: Eu Mais Um"
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-700 block mb-1">Slug da Rota (/slug)</label>
                                <input
                                    type="text"
                                    required
                                    value={projectForm.slug}
                                    onChange={(e) => setProjectForm({ ...projectForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })}
                                    placeholder="eumaisum"
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-700 block mb-1">Descrição</label>
                                <textarea
                                    rows="3"
                                    value={projectForm.description}
                                    onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                                    placeholder="Descrição detalhada sobre os objetivos e diretrizes do projeto..."
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <input
                                    type="checkbox"
                                    id="projActive"
                                    checked={projectForm.active}
                                    onChange={(e) => setProjectForm({ ...projectForm, active: e.target.checked })}
                                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                                />
                                <label htmlFor="projActive" className="text-xs font-bold text-slate-700 cursor-pointer">
                                    Projeto Ativo na Plataforma
                                </label>
                            </div>

                            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsProjectModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={loadingAction}
                                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md shadow-indigo-100 flex items-center gap-2 active:scale-95 transition-all"
                                >
                                    {loadingAction ? 'Salvando...' : 'Salvar Projeto'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal de Cópia / Duplicação Seletiva de Projeto */}
            {isDuplicateModalOpen && duplicateForm.sourceProject && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => setIsDuplicateModalOpen(false)}
                        aria-hidden="true"
                    />

                    <div 
                        className="relative bg-white w-full max-w-xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 border border-slate-100"
                        role="dialog"
                        aria-modal="true"
                    >
                        <ModalHeader
                            title="Copiar Projeto"
                            subtitle={
                                <span>
                                    Origem: <strong className="text-slate-700">{duplicateForm.sourceProject.name}</strong>
                                </span>
                            }
                            icon={Copy}
                            iconBgColor="bg-amber-50"
                            iconTextColor="text-amber-600"
                            iconBorderColor="border-amber-100/60"
                            onClose={() => setIsDuplicateModalOpen(false)}
                        />

                        <form onSubmit={handleExecuteDuplicate} className="p-6 sm:p-8 space-y-6 overflow-y-auto">
                            {/* Identificação do Novo Projeto */}
                            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                <div>
                                    <label className="text-xs font-bold text-slate-700 block mb-1">Nome do Novo Projeto</label>
                                    <input
                                        type="text"
                                        required
                                        value={duplicateForm.name}
                                        onChange={(e) => setDuplicateForm({ ...duplicateForm, name: e.target.value })}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-700 block mb-1">Novo Slug (URL da Rota)</label>
                                    <input
                                        type="text"
                                        required
                                        value={duplicateForm.slug}
                                        onChange={(e) => setDuplicateForm({ ...duplicateForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '') })}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                                    />
                                </div>
                            </div>

                            {/* O que deseja levar das configurações? */}
                            <div>
                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3">
                                    O que deseja levar das configurações?
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {/* 1. Logos */}
                                    <label className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 flex items-start gap-3 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={duplicateForm.copy_logos}
                                            onChange={(e) => setDuplicateForm({ ...duplicateForm, copy_logos: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 block">Logomarcas</span>
                                            <span className="text-[10px] text-slate-400">Logo horizontal e ícone 1:1</span>
                                        </div>
                                    </label>

                                    {/* 2. Banner */}
                                    <label className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 flex items-start gap-3 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={duplicateForm.copy_banner}
                                            onChange={(e) => setDuplicateForm({ ...duplicateForm, copy_banner: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 block">Banner Hero & Overlay</span>
                                            <span className="text-[10px] text-slate-400">Imagem de capa e opacidade</span>
                                        </div>
                                    </label>

                                    {/* 3. Cores */}
                                    <label className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 flex items-start gap-3 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={duplicateForm.copy_colors}
                                            onChange={(e) => setDuplicateForm({ ...duplicateForm, copy_colors: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 block">Paleta de Cores</span>
                                            <span className="text-[10px] text-slate-400">Cores primária, destaque e menu</span>
                                        </div>
                                    </label>

                                    {/* 4. Conteúdo */}
                                    <label className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 flex items-start gap-3 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={duplicateForm.copy_content}
                                            onChange={(e) => setDuplicateForm({ ...duplicateForm, copy_content: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 block">Textos & Biografia</span>
                                            <span className="text-[10px] text-slate-400">Títulos Hero e descrição Sobre</span>
                                        </div>
                                    </label>

                                    {/* 5. Diferenciais */}
                                    <label className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 flex items-start gap-3 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={duplicateForm.copy_features}
                                            onChange={(e) => setDuplicateForm({ ...duplicateForm, copy_features: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 block">Diferenciais (Cards)</span>
                                            <span className="text-[10px] text-slate-400">Blocos de destaques (features)</span>
                                        </div>
                                    </label>

                                    {/* 6. Compositores */}
                                    <label className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 flex items-start gap-3 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={duplicateForm.copy_composers}
                                            onChange={(e) => setDuplicateForm({ ...duplicateForm, copy_composers: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 block">Equipe de Compositores</span>
                                            <span className="text-[10px] text-slate-400">Vincular os mesmos membros</span>
                                        </div>
                                    </label>

                                    {/* 7. Contatos */}
                                    <label className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 flex items-start gap-3 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={duplicateForm.copy_contacts}
                                            onChange={(e) => setDuplicateForm({ ...duplicateForm, copy_contacts: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 block">Contatos & Redes</span>
                                            <span className="text-[10px] text-slate-400">WhatsApp, Instagram e YouTube</span>
                                        </div>
                                    </label>

                                    {/* 8. Login Settings */}
                                    <label className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 flex items-start gap-3 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={duplicateForm.copy_login_settings}
                                            onChange={(e) => setDuplicateForm({ ...duplicateForm, copy_login_settings: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-slate-800 block">Tela de Login</span>
                                            <span className="text-[10px] text-slate-400">Estilo e cores do login</span>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsDuplicateModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={loadingAction}
                                    className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-xs font-black shadow-md shadow-amber-100 transition-all disabled:opacity-50 flex items-center gap-2"
                                >
                                    <Copy className="w-4 h-4" />
                                    {loadingAction ? 'Copiando...' : 'Confirmar e Criar Projeto'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal de Vínculo de Compositores */}
            {isComposerModalOpen && selectedProject && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => setIsComposerModalOpen(false)}
                        aria-hidden="true"
                    />

                    <div 
                        className="relative bg-white w-full max-w-xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 border border-slate-100"
                        role="dialog"
                        aria-modal="true"
                    >
                        <ModalHeader
                            title="Compositores do Projeto"
                            subtitle={`Membros vinculados a ${selectedProject.name}`}
                            icon={Users}
                            iconBgColor="bg-indigo-50"
                            iconTextColor="text-indigo-600"
                            iconBorderColor="border-indigo-100/60"
                            onClose={() => setIsComposerModalOpen(false)}
                        />

                        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto">

                        {/* Adicionar novo compositor com Autocomplete & Foto */}
                        <div className="bg-indigo-50/50 rounded-3xl p-5 border border-indigo-100 space-y-3">
                            <label className="text-xs font-black uppercase tracking-wider text-indigo-900 block">
                                Vincular Compositor
                            </label>
                            
                            <div className="relative">
                                <div className="flex flex-col sm:flex-row items-center gap-3">
                                    <div className="relative flex-1 w-full">
                                        <Search className="w-4 h-4 text-slate-300 absolute left-4 top-1/2 -translate-y-1/2" />
                                        <input 
                                            type="text"
                                            className="w-full bg-white border border-indigo-100 rounded-2xl pl-11 pr-10 py-3 font-bold text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100/50 transition-all placeholder:text-slate-300"
                                            placeholder="Buscar compositor por nome ou artístico..."
                                            value={composerSearch}
                                            onChange={e => {
                                                const val = e.target.value;
                                                setComposerSearch(val);
                                                if (val.trim().length >= 2) {
                                                    setIsSearchingComposers(true);
                                                    setShowComposerDropdown(true);
                                                } else {
                                                    setIsSearchingComposers(false);
                                                    setShowComposerDropdown(false);
                                                    setComposerResults([]);
                                                }
                                            }}
                                            onFocus={() => { 
                                                if (composerResults.length > 0 || isSearchingComposers || (composerSearch && composerSearch.trim().length >= 2)) {
                                                    setShowComposerDropdown(true); 
                                                } 
                                            }}
                                            onKeyDown={handleComposerKeyDown}
                                        />
                                        {isSearchingComposers && (
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                                                <i className="fas fa-circle-notch fa-spin text-indigo-500 text-xs"></i>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Dropdown de resultados com Fotos */}
                                {showComposerDropdown && (
                                    <div className="absolute z-[60] left-0 right-0 mt-2 p-2 bg-white border border-slate-100 rounded-2xl shadow-2xl shadow-indigo-200/50 max-h-64 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                                        {isSearchingComposers ? (
                                            <div className="p-6 text-center flex flex-col items-center justify-center animate-in fade-in duration-150">
                                                <div className="w-10 h-10 bg-indigo-50/80 rounded-xl flex items-center justify-center mx-auto mb-2 border border-indigo-100/90 shadow-2xs">
                                                    <i className="fas fa-circle-notch fa-spin text-indigo-600 text-base"></i>
                                                </div>
                                                <p className="text-slate-700 font-black text-xs tracking-wide">Buscando compositor...</p>
                                                <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-widest font-bold">Pesquisando na plataforma...</p>
                                            </div>
                                        ) : composerResults.length > 0 ? (
                                            <div className="space-y-1">
                                                {composerResults.map((composer, idx) => {
                                                    const isAlreadyLinked = selectedProject.users?.some(u => u.id === composer.id);
                                                    const isSelected = idx === composerSelectedIndex;
                                                    return (
                                                        <button
                                                            key={composer.id}
                                                            ref={el => composerItemRefs.current[idx] = el}
                                                            type="button"
                                                            disabled={isAlreadyLinked || loadingAction}
                                                            onMouseEnter={() => setComposerSelectedIndex(idx)}
                                                            onClick={() => handleSelectAndAttachComposer(composer)}
                                                            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left group cursor-pointer ${
                                                                isAlreadyLinked 
                                                                    ? 'opacity-40 cursor-not-allowed bg-slate-50' 
                                                                    : isSelected
                                                                        ? 'bg-indigo-50/90 border border-indigo-200 ring-2 ring-indigo-400/20'
                                                                        : 'hover:bg-indigo-50/70 border border-transparent'
                                                            }`}
                                                        >
                                                            <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-100 border-2 border-white shadow-sm ring-1 ring-slate-200 flex-shrink-0 flex items-center justify-center">
                                                                {composer.photo ? (
                                                                    <img src={composer.photo} alt="" className="w-full h-full object-cover" />
                                                                ) : composer.profile_photo ? (
                                                                    <img src={`/storage/${composer.profile_photo}`} alt="" className="w-full h-full object-cover" />
                                                                ) : (
                                                                    <span className="text-xs font-black text-indigo-600">
                                                                        {composer.name?.substring(0, 2).toUpperCase()}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className={`font-bold text-xs uppercase tracking-wide truncate transition-colors ${
                                                                    isSelected ? 'text-indigo-600' : 'text-slate-800 group-hover:text-indigo-600'
                                                                }`}>
                                                                    {composer.nome_artistico || composer.name}
                                                                </div>
                                                                {composer.nome_artistico && composer.nome_artistico !== composer.name && (
                                                                    <div className="text-[10px] text-slate-400 font-medium truncate">{composer.name}</div>
                                                                )}
                                                            </div>
                                                            <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
                                                                isSelected && !isAlreadyLinked
                                                                    ? 'bg-indigo-600 text-white'
                                                                    : 'bg-slate-50 text-slate-400 group-hover:bg-indigo-600 group-hover:text-white'
                                                            }`}>
                                                                {isAlreadyLinked ? (
                                                                    <span className="text-[10px] font-black text-slate-400">OK</span>
                                                                ) : (
                                                                    <Plus className="w-3.5 h-3.5" />
                                                                )}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="p-4 text-center animate-in fade-in duration-150">
                                                <p className="text-slate-400 font-bold text-xs">Nenhum compositor encontrado</p>
                                                <p className="text-[10px] text-slate-300 mt-0.5 uppercase tracking-widest font-black">Tente buscar por outro nome</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Lista de compositores já vinculados com Fotos */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                                Membros Atuais ({selectedProject.users?.length || 0})
                            </h4>

                            {(!selectedProject.users || selectedProject.users.length === 0) ? (
                                <div className="py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                    <p className="text-xs font-bold text-slate-500">Nenhum compositor vinculado a este projeto.</p>
                                </div>
                            ) : (
                                <div className="max-h-60 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-50">
                                    {selectedProject.users.map((composer) => (
                                        <div key={composer.id} className="pt-2 flex items-center justify-between gap-3 group">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-full overflow-hidden bg-indigo-50 border-2 border-indigo-100 shadow-sm flex items-center justify-center font-black text-xs text-indigo-700 flex-shrink-0">
                                                    {composer.profile_photo ? (
                                                        <img src={`/storage/${composer.profile_photo}`} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        composer.name?.substring(0, 2).toUpperCase()
                                                    )}
                                                </div>
                                                <div className="truncate">
                                                    <div className="font-bold text-xs text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                                                        {composer.nome_artistico || composer.name}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 font-mono truncate">{composer.email}</div>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleDetachComposer(composer.id)}
                                                className="text-rose-500 hover:text-rose-700 text-xs font-bold p-2 hover:bg-rose-50 rounded-xl transition-all"
                                                title="Desvincular do projeto"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setIsComposerModalOpen(false)}
                                className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black transition-colors"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            </div>,
            document.body
        )}
        </AuthenticatedLayout>
    );
}
