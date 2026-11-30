import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import { 
    Music, 
    Search, 
    Filter, 
    Clock, 
    Database, 
    TrendingUp, 
    User, 
    DollarSign, 
    Activity, 
    FileText, 
    Settings, 
    Trash2, 
    Play, 
    Pause, 
    Volume2, 
    VolumeX, 
    ChevronRight, 
    ChevronDown,
    ChevronUp,
    SlidersHorizontal,
    ArrowLeft, 
    CheckCircle, 
    XCircle,
    Info,
    Sparkles,
    Calendar,
    Disc,
    Radio,
    AlertTriangle
} from 'lucide-react';
import Swal from 'sweetalert2';
import axios from 'axios';

const STATUS_LABELS = {
    draft:     { label: 'Rascunho',   color: 'bg-amber-50 text-amber-700 border-amber-200',   badgeOnMedia: 'bg-amber-500 text-white shadow-md border border-white/20' },
    published: { label: 'Publicada',  color: 'bg-emerald-50 text-emerald-700 border-emerald-200', badgeOnMedia: 'bg-emerald-600 text-white shadow-md border border-white/30' },
    pending:   { label: 'Pendente',   color: 'bg-sky-50 text-sky-700 border-sky-200',       badgeOnMedia: 'bg-sky-600 text-white shadow-md border border-white/20' },
    rejected:  { label: 'Reprovada',  color: 'bg-rose-50 text-rose-700 border-rose-200',     badgeOnMedia: 'bg-rose-600 text-white shadow-md border border-white/20' },
};

function formatComposers(composers) {
    try {
        if (!composers) return '—';
        if (typeof composers === 'string') return composers || '—';
        if (Array.isArray(composers)) {
            if (composers.length === 0) return '—';
            return composers
                .map(c => {
                    if (typeof c === 'string') return c;
                    if (c && typeof c === 'object') return c.name || '?';
                    return '?';
                })
                .filter(Boolean)
                .join(', ') || '—';
        }
        if (typeof composers === 'object' && composers.name) return composers.name;
        return '—';
    } catch (e) {
        return '—';
    }
}

function getComposersArtisticNames(music) {
    if (music.composers_pivot && music.composers_pivot.length > 0) {
        return music.composers_pivot
            .map(c => c.nome_artistico || c.name)
            .filter(Boolean)
            .join(', ');
    }
    // Fallback para campo legado composers
    const legacy = formatComposers(music.composers);
    if (legacy && legacy !== '—') {
        return legacy;
    }
    // Fallback para uploader
    if (music.uploader) {
        return music.uploader.nome_artistico || music.uploader.name;
    }
    return '—';
}

export default function Index({ auth, musicas: initialMusicas, categories, projects }) {
    // --- STATE VARIABLES ---
    const [viewMode, setViewMode] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768 ? 'grid' : 'list'));
    const [musicasList, setMusicasList] = useState(initialMusicas.data || []);
    const [pagination, setPagination] = useState(initialMusicas);
    const [loading, setLoading] = useState(false);
    const [selectedMusic, setSelectedMusic] = useState(null);
    const [musicDetail, setMusicDetail] = useState(null);
    const [activeTab, setActiveTab] = useState('caracteristicas'); // 'caracteristicas', 'compositores', 'licenciamento', 'ia'
    
    // Quick statistics
    const stats = useMemo(() => {
        const total = pagination.total || 0;
        const activeCount = musicasList.filter(m => m.is_active).length;
        const featuredCount = musicasList.filter(m => m.is_featured).length;
        const playSum = musicasList.reduce((sum, m) => sum + (m.play_count || 0), 0);
        return { total, activeCount, featuredCount, playSum };
    }, [musicasList, pagination.total]);

    // Filters state
    const [filters, setFilters] = useState({
        id: '',
        title: '',
        category: '',
        project: '',
        status: '',
        active: '',
        featured: '',
        landing: '',
        chorus_review: ''
    });

    const [showMoreFilters, setShowMoreFilters] = useState(() => {
        return Boolean(filters.project || filters.status || filters.active || filters.featured || filters.landing || filters.chorus_review);
    });

    const activeExtraFiltersCount = useMemo(() => {
        return [
            filters.project,
            filters.status,
            filters.active,
            filters.featured,
            filters.landing,
            filters.chorus_review
        ].filter(val => val !== '' && val !== undefined && val !== null).length;
    }, [filters]);

    // Dropdown Actions state
    const [activeDropdownId, setActiveDropdownId] = useState(null);
    const dropdownBtnRefs = useRef({});

    // Audio Player states
    const [playingMusicId, setPlayingMusicId] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [selectedAudioType, setSelectedAudioType] = useState('main'); // 'main', 'pre_guia', 'playback'
    const [isLoadingAudio, setIsLoadingAudio] = useState(false);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const audioRef = useRef(null);
    const blobCache = useRef({});

    // Fechar dropdown de ações ao clicar fora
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

    // Setup Audio Player
    useEffect(() => {
        audioRef.current = new Audio();
        const audio = audioRef.current;

        const onTimeUpdate = () => setCurrentTime(audio.currentTime);
        const onLoadedMetadata = () => setDuration(audio.duration || 0);
        const onPlay = () => setIsPlaying(true);
        const onPause = () => setIsPlaying(false);
        const onEnded = () => {
            setIsPlaying(false);
            setCurrentTime(0);
            setPlayingMusicId(null);
        };

        audio.addEventListener('timeupdate', onTimeUpdate);
        audio.addEventListener('loadedmetadata', onLoadedMetadata);
        audio.addEventListener('durationchange', onLoadedMetadata);
        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPause);
        audio.addEventListener('ended', onEnded);

        return () => {
            audio.removeEventListener('timeupdate', onTimeUpdate);
            audio.removeEventListener('loadedmetadata', onLoadedMetadata);
            audio.removeEventListener('durationchange', onLoadedMetadata);
            audio.removeEventListener('play', onPlay);
            audio.removeEventListener('pause', onPause);
            audio.removeEventListener('ended', onEnded);
            audio.pause();
            // Clean blob cache
            Object.values(blobCache.current).forEach(url => URL.revokeObjectURL(url));
        };
    }, []);

    // Atualizar volume do reprodutor
    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = isMuted ? 0 : volume;
        }
    }, [volume, isMuted]);

    // Baixar áudio como Blob e retornar Object URL para evitar problemas de Seek
    const fetchAsBlobURL = async (url) => {
        if (!url) return null;
        if (blobCache.current[url]) return blobCache.current[url];
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error('Erro na rede');
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            blobCache.current[url] = blobUrl;
            return blobUrl;
        } catch (e) {
            console.warn("Fallback para áudio original", e);
            return url;
        }
    };

    // Alternar reprodução de áudio
    const handleAudioPlayToggle = async (fileUrl) => {
        const audio = audioRef.current;
        if (!audio || !fileUrl) return;

        if (audio.src.includes(fileUrl) || (blobCache.current[fileUrl] && audio.src === blobCache.current[fileUrl])) {
            if (audio.paused) {
                audio.play().catch(err => console.error("Erro ao reproduzir", err));
            } else {
                audio.pause();
            }
            return;
        }

        setIsLoadingAudio(true);
        audio.pause();
        setCurrentTime(0);
        setDuration(0);

        const finalUrl = await fetchAsBlobURL(fileUrl);
        audio.src = finalUrl;
        audio.load();

        audio.play()
            .then(() => setIsLoadingAudio(false))
            .catch(err => {
                console.error("Erro ao reproduzir áudio", err);
                setIsLoadingAudio(false);
            });
    };

    // Controlar seek da barra de progresso do áudio
    const handleProgressChange = (e) => {
        const newTime = parseFloat(e.target.value);
        if (audioRef.current) {
            audioRef.current.currentTime = newTime;
            setCurrentTime(newTime);
        }
    };

    // Toast Notification helper
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true
    });

    // --- REQUISIÇÕES E NAVEGAÇÃO ---

    // Atualizar filtros e recarregar dados via AJAX
    const fetchFilteredData = async (updatedFilters = filters, page = 1) => {
        setLoading(true);
        try {
            const queryParams = new URLSearchParams();
            queryParams.append('page', page);
            
            Object.entries(updatedFilters).forEach(([key, val]) => {
                if (val !== '') {
                    queryParams.append(`filter_${key}`, val);
                }
            });

            const res = await axios.get(`/admin/musicas?${queryParams.toString()}`);
            if (res.data.success) {
                setMusicasList(res.data.musicas.data);
                setPagination(res.data.musicas);
            }
        } catch (err) {
            console.error("Erro ao filtrar músicas", err);
            Toast.fire({ icon: 'error', title: 'Erro ao recarregar a listagem' });
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (key, value) => {
        const updated = { ...filters, [key]: value };
        setFilters(updated);
        fetchFilteredData(updated, 1);
    };

    const clearFilters = () => {
        const cleared = {
            id: '',
            title: '',
            category: '',
            project: '',
            status: '',
            active: '',
            featured: '',
            landing: '',
            chorus_review: ''
        };
        setFilters(cleared);
        fetchFilteredData(cleared, 1);
    };

    // Carregar detalhes completos da música selecionada
    const selectMusicForManagement = async (music) => {
        setSelectedMusic(music);
        setActiveTab('caracteristicas');
        setSelectedAudioType('main');
        
        // Parar áudio anterior se houver
        if (audioRef.current) {
            audioRef.current.pause();
            setIsPlaying(false);
        }
        setPlayingMusicId(null);

        try {
            const res = await axios.get(`/admin/musicas/${music.id}`);
            if (res.data.success) {
                setMusicDetail(res.data.music);
            } else {
                Toast.fire({ icon: 'error', title: 'Erro ao carregar detalhes da música' });
            }
        } catch (err) {
            console.error("Erro ao buscar detalhes da música", err);
            Toast.fire({ icon: 'error', title: 'Música não encontrada no servidor' });
        }
    };

    // Salvar alteração simples (Switch toggles ou select box)
    const handleQuickUpdate = async (field, value) => {
        if (!selectedMusic) return;
        try {
            const payload = { [field]: value };
            const res = await axios.put(`/admin/musicas/${selectedMusic.id}`, payload);
            if (res.data.success) {
                Toast.fire({ icon: 'success', title: 'Música atualizada!' });
                
                // Atualizar estados locais
                const updated = res.data.music;
                setMusicDetail(prev => ({ ...prev, ...updated }));
                setMusicasList(prev => prev.map(m => m.id === selectedMusic.id ? { ...m, ...updated } : m));
            }
        } catch (err) {
            console.error("Erro ao atualizar propriedade da música", err);
            Toast.fire({ icon: 'error', title: 'Erro ao salvar alteração' });
        }
    };

    // Remover música (Soft Delete)
    const handleDeleteMusic = (musicId, musicTitle) => {
        Swal.fire({
            title: 'Excluir Música?',
            text: `Tem certeza que deseja enviar a música "${musicTitle}" para a lixeira? Essa ação respeita a deleção lógica da plataforma.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#94a3b8',
            confirmButtonText: 'Sim, Excluir',
            cancelButtonText: 'Cancelar',
            customClass: { popup: 'rounded-[30px]' }
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const res = await axios.delete(`/admin/musicas/${musicId}`);
                    if (res.data.success) {
                        Toast.fire({ icon: 'success', title: 'Música excluída com sucesso!' });
                        
                        // Se a música excluída era a atualmente selecionada, fecha o painel de detalhes
                        if (selectedMusic?.id === musicId) {
                            setSelectedMusic(null);
                            setMusicDetail(null);
                        }

                        // Parar reprodutor se necessário
                        if (audioRef.current) {
                            audioRef.current.pause();
                            setIsPlaying(false);
                        }

                        // Recarregar listagem
                        fetchFilteredData(filters, pagination.current_page);
                    }
                } catch (err) {
                    console.error("Erro ao deletar música", err);
                    Swal.fire('Erro', 'Ocorreu um erro ao excluir a música.', 'error');
                }
            }
        });
    };

    // Obter url do áudio dependendo da aba do player
    const getActiveAudioUrl = () => {
        if (!musicDetail) return null;
        if (selectedAudioType === 'main') return musicDetail.audio_file_url;
        if (selectedAudioType === 'pre_guia') return musicDetail.pre_guia_file_url;
        if (selectedAudioType === 'playback') return musicDetail.playback_file_url;
        return null;
    };

    // Formatadores de segundos para o player
    const formatTime = (secs) => {
        if (isNaN(secs)) return "0:00";
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // Reprodução rápida de áudio a partir da listagem / grade
    const handleQuickPlay = (music, e) => {
        if (e) e.stopPropagation();
        const audioUrl = music.audio_file_url || music.pre_guia_file_url || (music.audio_file ? `/storage/${music.audio_file}` : null) || (music.file_path ? `/storage/${music.file_path}` : null);
        if (!audioUrl) {
            Toast.fire({ icon: 'info', title: 'Áudio não disponível para prévia' });
            return;
        }
        if (playingMusicId === music.id && isPlaying) {
            if (audioRef.current) audioRef.current.pause();
            setIsPlaying(false);
        } else {
            setPlayingMusicId(music.id);
            handleAudioPlayToggle(audioUrl);
        }
    };

    // Helper para dropdown de ações flutuante (compartilhado entre Tabela e Grade)
    const renderActionDropdown = (music) => {
        if (activeDropdownId !== music.id || !dropdownBtnRefs.current[music.id]) return null;
        const rect = dropdownBtnRefs.current[music.id].getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const menuH = 150;
        const openUp = spaceBelow < menuH;
        const top = openUp ? rect.top - menuH - 4 : rect.bottom + 4;
        const right = Math.max(12, window.innerWidth - rect.right);
        return (
            <div
                style={{ position: 'fixed', top, right, zIndex: 9999, minWidth: 176 }}
                className="bg-white rounded-2xl p-2 border border-slate-100 shadow-2xl text-left space-y-0.5 select-none animate-in fade-in zoom-in-95 duration-150"
                onMouseDown={e => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={() => {
                        setActiveDropdownId(null);
                        selectMusicForManagement(music);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors cursor-pointer"
                >
                    <Info className="w-3.5 h-3.5 text-indigo-500" />
                    Ver Detalhes
                </button>
                <button
                    type="button"
                    onClick={async () => {
                        setActiveDropdownId(null);
                        const newVal = !music.is_active;
                        try {
                            const res = await axios.put(`/admin/musicas/${music.id}`, { is_active: newVal });
                            if (res.data.success) {
                                Toast.fire({ icon: 'success', title: newVal ? 'Música Ativada!' : 'Música Desativada!' });
                                setMusicasList(prev => prev.map(m => m.id === music.id ? { ...m, is_active: newVal } : m));
                            }
                        } catch (e) {
                            Toast.fire({ icon: 'error', title: 'Erro ao alternar status' });
                        }
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors cursor-pointer"
                >
                    {music.is_active ? (
                        <>
                            <XCircle className="w-3.5 h-3.5 text-rose-500" />
                            Desativar Faixa
                        </>
                    ) : (
                        <>
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                            Ativar Faixa
                        </>
                    )}
                </button>
                <a
                    href={`/escritorio-virtual/topmidia?track_id=${music.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full text-left px-3 py-2 hover:bg-purple-50 hover:text-purple-700 rounded-xl text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors cursor-pointer"
                >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-purple-500" />
                    Estúdio de Vídeo
                </a>
                <div className="border-t border-slate-50 my-1"></div>
                <button
                    type="button"
                    onClick={() => {
                        setActiveDropdownId(null);
                        handleDeleteMusic(music.id, music.title);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-rose-50 text-rose-600 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir Música
                </button>
            </div>
        );
    };

    return (
        <AuthenticatedLayout user={auth.user}>
            <Head title="Listagem de Músicas" />

            <div className="transition-all duration-300">
                
                {/* --- SEÇÃO LISTAGEM PRINCIPAL --- */}
                {!selectedMusic && (
                    <div className="max-w-7xl mx-auto space-y-6">
                        
                        {/* Barra de Ações Rápidas / Alternador de Visualização */}
                        <div className="flex items-center justify-between gap-4 px-1">
                            <div className="text-xs font-bold text-slate-500">
                                Exibindo <span className="text-slate-800 font-extrabold">{musicasList.length}</span> de <span className="text-slate-800 font-extrabold">{pagination.total || musicasList.length}</span> músicas
                            </div>
                            <div className="bg-white border border-slate-100 p-1 rounded-2xl flex items-center shadow-xs">
                                <button 
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${viewMode === 'list' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:bg-slate-50'}`}
                                    title="Visualização em Lista"
                                >
                                    <i className="fas fa-list-ul text-xs"></i>
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${viewMode === 'grid' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:bg-slate-50'}`}
                                    title="Visualização em Grade"
                                >
                                    <i className="fas fa-th-large text-xs"></i>
                                </button>
                            </div>
                        </div>

                        {/* Painel de Filtros Avançados */}
                        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 sm:p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                                <span className="font-bold text-slate-700 flex items-center gap-2 text-sm sm:text-base">
                                    <Filter className="w-4 h-4 text-slate-400" />
                                    Filtros Rápidos
                                </span>
                                <button 
                                    onClick={clearFilters}
                                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
                                >
                                    Limpar Filtros
                                </button>
                            </div>

                            {/* Os 3 primeiros campos de filtragem (sempre visíveis) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
                                <div className="relative">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                                    <input
                                        type="text"
                                        placeholder="Buscar por ID..."
                                        value={filters.id}
                                        onChange={(e) => handleFilterChange('id', e.target.value)}
                                        className="pl-9 pr-4 py-2.5 w-full rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all"
                                    />
                                </div>
                                <div className="relative">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                                    <input
                                        type="text"
                                        placeholder="Filtrar por título..."
                                        value={filters.title}
                                        onChange={(e) => handleFilterChange('title', e.target.value)}
                                        className="pl-9 pr-4 py-2.5 w-full rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <select
                                        value={filters.category}
                                        onChange={(e) => handleFilterChange('category', e.target.value)}
                                        className="py-2.5 w-full px-4 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium text-slate-650 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all appearance-none cursor-pointer"
                                    >
                                        <option value="">Todas as Categorias</option>
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Demais campos de filtragem (recolhíveis) */}
                            {showMoreFilters && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 pt-2 border-t border-slate-100/70 animate-in fade-in slide-in-from-top-1 duration-200">
                                    <div>
                                        <select
                                            value={filters.project}
                                            onChange={(e) => handleFilterChange('project', e.target.value)}
                                            className="py-2.5 w-full px-4 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium text-slate-650 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Todos os Projetos</option>
                                            {projects.map(proj => (
                                                <option key={proj.id} value={proj.id}>{proj.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <select
                                            value={filters.status}
                                            onChange={(e) => handleFilterChange('status', e.target.value)}
                                            className="py-2.5 w-full px-4 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium text-slate-650 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Todos os Status</option>
                                            <option value="draft">Rascunho</option>
                                            <option value="published">Publicada</option>
                                            <option value="pending">Pendente</option>
                                            <option value="rejected">Reprovada</option>
                                        </select>
                                    </div>
                                    <div>
                                        <select
                                            value={filters.active}
                                            onChange={(e) => handleFilterChange('active', e.target.value)}
                                            className="py-2.5 w-full px-4 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium text-slate-650 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Status Ativo/Inativo</option>
                                            <option value="1">Ativa</option>
                                            <option value="0">Inativa</option>
                                        </select>
                                    </div>
                                    <div>
                                        <select
                                            value={filters.featured}
                                            onChange={(e) => handleFilterChange('featured', e.target.value)}
                                            className="py-2.5 w-full px-4 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium text-slate-650 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Status Destaque</option>
                                            <option value="1">Em Destaque</option>
                                            <option value="0">Não Destacada</option>
                                        </select>
                                    </div>
                                    <div>
                                        <select
                                            value={filters.landing}
                                            onChange={(e) => handleFilterChange('landing', e.target.value)}
                                            className="py-2.5 w-full px-4 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium text-slate-650 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Exibir na Landing</option>
                                            <option value="1">Visível</option>
                                            <option value="0">Oculta</option>
                                        </select>
                                    </div>
                                    <div>
                                        <select
                                            value={filters.chorus_review}
                                            onChange={(e) => handleFilterChange('chorus_review', e.target.value)}
                                            className="py-2.5 w-full px-4 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium text-slate-650 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 focus:outline-none transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Revisão de Refrão</option>
                                            <option value="1">⚠️ Precisa Revisão</option>
                                            <option value="0">Sem Pendência</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {/* Botão para alternar exibição dos demais filtros */}
                            <div className="flex items-center justify-between pt-1">
                                <button
                                    type="button"
                                    onClick={() => setShowMoreFilters(prev => !prev)}
                                    className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/70 px-3.5 py-2 rounded-xl transition-all cursor-pointer active:scale-95 shadow-2xs"
                                >
                                    <SlidersHorizontal className="w-3.5 h-3.5" />
                                    <span>{showMoreFilters ? 'Menos filtros' : 'Mais opções de filtros'}</span>
                                    {showMoreFilters ? (
                                        <ChevronUp className="w-3.5 h-3.5" />
                                    ) : (
                                        <ChevronDown className="w-3.5 h-3.5" />
                                    )}
                                    {!showMoreFilters && activeExtraFiltersCount > 0 && (
                                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">
                                            {activeExtraFiltersCount}
                                        </span>
                                    )}
                                </button>

                                {activeExtraFiltersCount > 0 && (
                                    <span className="text-[11px] font-semibold text-slate-400">
                                        {activeExtraFiltersCount} filtro{activeExtraFiltersCount > 1 ? 's adicionais ativos' : ' adicional ativo'}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Listagem Tabela */}
                        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden relative min-h-[300px]">
                            
                            {/* Loader da tabela */}
                            {loading && (
                                <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] flex items-center justify-center z-30 transition-opacity duration-300">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                        <span className="text-xs font-bold text-slate-500">Filtrando músicas...</span>
                                    </div>
                                </div>
                            )}

                            {musicasList.length === 0 ? (
                                <div className="p-16 text-center">
                                    <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-100">
                                        <Music className="w-8 h-8 text-slate-400" />
                                    </div>
                                    <h3 className="font-bold text-slate-700 text-lg">Nenhuma música localizada</h3>
                                    <p className="text-slate-400 text-sm mt-1">Ajuste os filtros de pesquisa acima para tentar novamente.</p>
                                </div>
                            ) : viewMode === 'list' ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-slate-50 text-[10px] uppercase font-black tracking-widest text-slate-400 bg-slate-50/30">
                                                <th className="py-4 px-6 text-center w-16">ID</th>
                                                <th className="py-4 px-6">Música</th>
                                                <th className="py-4 px-6">Categoria</th>
                                                <th className="py-4 px-6">Projeto</th>
                                                <th className="py-4 px-6 text-center">Plays</th>
                                                <th className="py-4 px-6 text-center">Status</th>
                                                <th className="py-4 px-6 text-center">Destaque</th>
                                                <th className="py-4 px-6 text-center w-16">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {musicasList.map(music => {
                                                const statusObj = STATUS_LABELS[music.status] || STATUS_LABELS.draft;
                                                return (
                                                    <tr key={music.id} className="hover:bg-slate-50/40 transition-all group font-medium text-xs text-slate-600">
                                                        <td className="py-4 px-6 text-center font-bold text-slate-800">
                                                            #{music.id}
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <div className="flex items-center gap-3">
                                                                <div 
                                                                    onClick={(e) => handleQuickPlay(music, e)}
                                                                    className="relative w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center border border-slate-100 flex-shrink-0 cursor-pointer group/table-play shadow-xs"
                                                                    title={playingMusicId === music.id && isPlaying ? 'Pausar áudio' : 'Ouvir prévia'}
                                                                >
                                                                    {music.cover_image ? (
                                                                        <img src={`/storage/${music.cover_image}`} alt="" className="w-full h-full object-cover" />
                                                                    ) : (
                                                                        <Music className="w-5 h-5 text-indigo-400" />
                                                                    )}
                                                                    <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${
                                                                        playingMusicId === music.id && isPlaying ? 'opacity-100' : 'opacity-0 group-hover/table-play:opacity-100'
                                                                    }`}>
                                                                        {playingMusicId === music.id && isLoadingAudio ? (
                                                                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                                        ) : playingMusicId === music.id && isPlaying ? (
                                                                            <Pause className="w-3.5 h-3.5 text-white" />
                                                                        ) : (
                                                                            <Play className="w-3.5 h-3.5 text-white ml-0.5" />
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <div className="truncate max-w-[220px]">
                                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                                        <div 
                                                                            onClick={() => selectMusicForManagement(music)}
                                                                            className="font-bold text-slate-800 text-sm group-hover:text-indigo-650 hover:underline cursor-pointer transition-colors truncate"
                                                                        >
                                                                            {music.title}
                                                                        </div>
                                                                        {music.needs_chorus_review ? (
                                                                            <span 
                                                                                className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-300 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xs shrink-0"
                                                                                title={music.chorus_review_suggested_start ? `Revisão de refrão solicitada (${formatTime(music.chorus_review_suggested_start)})` : 'Revisão de refrão solicitada'}
                                                                            >
                                                                                <AlertTriangle className="w-3 h-3 text-amber-500" />
                                                                                Refrão
                                                                            </span>
                                                                        ) : null}
                                                                    </div>
                                                                    <div className="text-[10px] text-slate-450 truncate mt-0.5">
                                                                        Por: {getComposersArtisticNames(music)}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            {music.category ? (
                                                                <span className="font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl text-[10px]">
                                                                    {music.category.name}
                                                                </span>
                                                            ) : '—'}
                                                        </td>
                                                        <td className="py-4 px-6 font-bold text-slate-700 truncate max-w-[150px]">
                                                            {music.project ? music.project.name : '—'}
                                                        </td>
                                                        <td className="py-4 px-6 text-center font-bold text-slate-700">
                                                            <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-full text-[10px]">
                                                                <TrendingUp className="w-3 h-3 text-emerald-500" />
                                                                {music.play_count || 0}
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-6 text-center">
                                                            <span className={`inline-block border px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${statusObj.color}`}>
                                                                {statusObj.label}
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-6 text-center">
                                                            <div className="flex items-center justify-center gap-2">
                                                                {music.is_featured ? (
                                                                    <span className="bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 rounded-full text-[9px] font-black uppercase">Destaque</span>
                                                                ) : null}
                                                                {music.show_on_landing ? (
                                                                    <span className="bg-purple-50 text-purple-700 border border-purple-100 px-2 py-0.5 rounded-full text-[9px] font-black uppercase">Landing</span>
                                                                ) : null}
                                                                {!music.is_featured && !music.show_on_landing ? (
                                                                    <span className="text-slate-300">—</span>
                                                                ) : null}
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-6 text-center relative">
                                                            <button
                                                                ref={el => dropdownBtnRefs.current[music.id] = el}
                                                                onClick={() => setActiveDropdownId(activeDropdownId === music.id ? null : music.id)}
                                                                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                                                                title="Mais ações"
                                                            >
                                                                <i className="fas fa-ellipsis-v text-sm"></i>
                                                            </button>
                                                            {renderActionDropdown(music)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                /* Grade de Cards de Músicas */
                                <div className="p-4 sm:p-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
                                        {musicasList.map(music => {
                                            const statusObj = STATUS_LABELS[music.status] || STATUS_LABELS.draft;
                                            const isThisPlaying = playingMusicId === music.id && isPlaying;
                                            const isThisLoading = playingMusicId === music.id && isLoadingAudio;
                                            const coverSrc = music.cover_image 
                                                ? (music.cover_image.startsWith('http') ? music.cover_image : `/storage/${music.cover_image}`) 
                                                : music.cover_image_url;

                                            return (
                                                <div 
                                                    key={music.id}
                                                    className="group bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all duration-300 flex flex-col justify-between overflow-hidden relative"
                                                >
                                                    {/* Barra de progresso do áudio */}
                                                    {isThisPlaying && (
                                                        <div className="absolute top-0 left-0 right-0 h-1 bg-slate-100 z-30 overflow-hidden">
                                                            <div 
                                                                className="h-full bg-indigo-600 transition-all duration-300 ease-linear"
                                                                style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                                                            />
                                                        </div>
                                                    )}

                                                    {/* Área da Mídia / Capa */}
                                                    <div 
                                                        onClick={() => selectMusicForManagement(music)}
                                                        className="relative aspect-[4/3] bg-gradient-to-br from-indigo-50 to-purple-50 overflow-hidden group/media cursor-pointer"
                                                    >
                                                        {coverSrc ? (
                                                            <img 
                                                                src={coverSrc} 
                                                                alt={music.title} 
                                                                className="w-full h-full object-cover group-hover/media:scale-105 transition-transform duration-500" 
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center">
                                                                <Music className="w-12 h-12 text-indigo-300" />
                                                            </div>
                                                        )}

                                                        {/* Badges do Topo */}
                                                        <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2 z-10 pointer-events-none">
                                                            <span className="bg-black/65 backdrop-blur-md text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-sm border border-white/10">
                                                                #{music.id}
                                                            </span>
                                                            <div className="flex flex-col items-end gap-1">
                                                                <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider shadow-md backdrop-blur-xs flex items-center gap-1.5 ${statusObj.badgeOnMedia || 'bg-emerald-600 text-white border border-white/30'}`}>
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                                                                    <span>{statusObj.label}</span>
                                                                </span>
                                                                {music.needs_chorus_review ? (
                                                                    <span 
                                                                        className="bg-amber-500 text-white text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm border border-white/20 flex items-center gap-1"
                                                                        title={music.chorus_review_suggested_start ? `Revisão de refrão solicitada (${formatTime(music.chorus_review_suggested_start)})` : 'Revisão de refrão solicitada'}
                                                                    >
                                                                        <AlertTriangle className="w-2.5 h-2.5" />
                                                                        Refrão
                                                                    </span>
                                                                ) : null}
                                                                {music.is_featured ? (
                                                                    <span className="bg-amber-500 text-white text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm border border-white/20">
                                                                        Destaque
                                                                    </span>
                                                                ) : null}
                                                                {music.show_on_landing ? (
                                                                    <span className="bg-purple-600 text-white text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm border border-white/20">
                                                                        Landing
                                                                    </span>
                                                                ) : null}
                                                            </div>
                                                        </div>

                                                        {/* Botão Central de Play/Pause */}
                                                        <div className="absolute inset-0 bg-black/20 group-hover/media:bg-black/40 transition-all flex items-center justify-center">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => handleQuickPlay(music, e)}
                                                                className={`w-12 h-12 rounded-full flex items-center justify-center shadow-xl transition-all transform active:scale-90 cursor-pointer ${
                                                                    isThisPlaying 
                                                                        ? 'bg-emerald-500 text-white scale-105' 
                                                                        : 'bg-white/95 hover:bg-white text-indigo-600 hover:scale-110'
                                                                }`}
                                                                title={isThisPlaying ? 'Pausar áudio' : 'Ouvir prévia'}
                                                            >
                                                                {isThisLoading ? (
                                                                    <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                                                ) : isThisPlaying ? (
                                                                    <Pause className="w-5 h-5 text-white" />
                                                                ) : (
                                                                    <Play className="w-5 h-5 ml-0.5" />
                                                                )}
                                                            </button>
                                                        </div>

                                                        {/* Badge Categoria no rodapé da capa */}
                                                        {music.category?.name && (
                                                            <div className="absolute bottom-2.5 left-2.5 z-10 pointer-events-none">
                                                                <span className="bg-white/90 backdrop-blur-md text-slate-700 text-[10px] font-extrabold px-2.5 py-1 rounded-xl shadow-xs border border-white/40 flex items-center gap-1">
                                                                    <Disc className="w-3 h-3 text-indigo-500" />
                                                                    {music.category.name}
                                                                </span>
                                                            </div>
                                                        )}

                                                        {/* Badge Projeto no rodapé da capa */}
                                                        {music.project?.name && (
                                                            <div className="absolute bottom-2.5 right-2.5 z-10 pointer-events-none">
                                                                <span className="bg-indigo-600/90 backdrop-blur-md text-white text-[10px] font-extrabold px-2.5 py-1 rounded-xl shadow-xs flex items-center gap-1 max-w-[130px] truncate">
                                                                    <Radio className="w-3 h-3 text-indigo-200 shrink-0" />
                                                                    <span className="truncate">{music.project.name}</span>
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Detalhes do Card */}
                                                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                                        <div>
                                                            <h4 
                                                                onClick={() => selectMusicForManagement(music)}
                                                                className="font-black text-slate-800 text-sm hover:text-indigo-600 cursor-pointer transition-colors line-clamp-1"
                                                                title={music.title}
                                                            >
                                                                {music.title}
                                                            </h4>
                                                            <p className="text-[11px] text-slate-400 font-medium mt-1 line-clamp-1 flex items-center gap-1">
                                                                <User className="w-3 h-3 text-slate-300 shrink-0" />
                                                                <span className="truncate">Por: {getComposersArtisticNames(music)}</span>
                                                            </p>
                                                        </div>

                                                        {/* Linha de Indicadores */}
                                                        <div className="pt-2 border-t border-slate-50 flex items-center justify-between text-xs text-slate-500">
                                                            <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-600">
                                                                <TrendingUp className="w-3 h-3 text-emerald-500" />
                                                                <span>{music.play_count || 0} plays</span>
                                                            </div>
                                                            <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                                                music.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                                                            }`}>
                                                                <span className={`w-1.5 h-1.5 rounded-full ${music.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                                                                {music.is_active ? 'Ativa' : 'Inativa'}
                                                            </span>
                                                        </div>

                                                        {/* Botões de Ação */}
                                                        <div className="pt-1 flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => selectMusicForManagement(music)}
                                                                className="flex-1 py-2 px-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                                                            >
                                                                <Info className="w-3.5 h-3.5" />
                                                                Detalhes
                                                            </button>
                                                            <button
                                                                type="button"
                                                                ref={el => dropdownBtnRefs.current[music.id] = el}
                                                                onClick={() => setActiveDropdownId(activeDropdownId === music.id ? null : music.id)}
                                                                className="w-9 h-9 rounded-2xl border border-slate-200/80 hover:bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
                                                                title="Mais opções"
                                                            >
                                                                <i className="fas fa-ellipsis-v text-sm"></i>
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* Dropdown de Ações */}
                                                    {renderActionDropdown(music)}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Paginador */}
                            <DataTablePagination 
                                pagination={pagination} 
                                onPageChange={(url) => {
                                    const urlObj = new URL(url);
                                    fetchFilteredData(filters, urlObj.searchParams.get('page'));
                                }} 
                            />
                        </div>
                    </div>
                )}

                {/* --- SEÇÃO DETALHES COMPLETO (selectedMusic) --- */}
                {selectedMusic && (
                    <div className="max-w-7xl mx-auto space-y-6">
                        
                        {/* Breadcrumbs e Botão de Voltar */}
                        <div className="flex items-center justify-between gap-3 min-w-0">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 min-w-0 flex-1 truncate">
                                <span className="hover:text-indigo-600 cursor-pointer transition-colors shrink-0" onClick={() => { setSelectedMusic(null); setMusicDetail(null); }}>Músicas</span>
                                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300" />
                                <span className="text-slate-700 truncate">{selectedMusic.title}</span>
                            </div>
                            <button
                                onClick={() => { setSelectedMusic(null); setMusicDetail(null); }}
                                className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-600 hover:text-slate-900 transition-colors bg-white border border-slate-200/80 px-3 py-2 sm:px-4 sm:py-2 rounded-xl shadow-xs hover:shadow active:scale-95 shrink-0 cursor-pointer"
                                title="Voltar para a listagem"
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>Voltar</span>
                            </button>
                        </div>

                        {/* Top Header Card do Detalhe */}
                        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden">
                            {/* Gradiente sutil decorativo */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/40 rounded-full blur-3xl pointer-events-none"></div>

                            {/* Capa */}
                            <div className="w-28 h-28 md:w-32 md:h-32 rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center border border-slate-100 shadow-md flex-shrink-0">
                                {musicDetail?.cover_image ? (
                                    <img src={`/storage/${musicDetail.cover_image}`} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    <Music className="w-12 h-12 text-indigo-400" />
                                )}
                            </div>

                            {/* Informações centrais */}
                            <div className="flex-1 text-center md:text-left space-y-3">
                                <div>
                                    <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-tight">
                                        {selectedMusic.title}
                                    </h2>
                                    <div className="text-slate-450 text-sm mt-1.5 font-bold flex flex-wrap justify-center md:justify-start items-center gap-3">
                                        <span>ID: #{selectedMusic.id}</span>
                                        <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                        <span>Enviada por: {musicDetail?.uploader?.name || 'Compositor'}</span>
                                        {musicDetail?.project && (
                                            <>
                                                <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                                <span className="text-indigo-600 font-black">Projeto: {musicDetail.project.name}</span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap justify-center md:justify-start items-center gap-2">
                                    {musicDetail?.status && (
                                        <span className={`border px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${STATUS_LABELS[musicDetail.status]?.color || STATUS_LABELS.draft.color}`}>
                                            {STATUS_LABELS[musicDetail.status]?.label || musicDetail.status}
                                        </span>
                                    )}
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${musicDetail?.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                                        {musicDetail?.is_active ? 'Ativa no Sistema' : 'Inativa'}
                                    </span>
                                </div>
                            </div>

                            {/* Configurações Administrativas Diretas */}
                            <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 w-full md:w-auto md:min-w-[280px] grid grid-cols-2 gap-3 text-xs font-semibold text-slate-650 z-10">
                                <div className="flex flex-col gap-1">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Destaque</span>
                                    <label className="relative inline-flex items-center cursor-pointer mt-1">
                                        <input
                                            type="checkbox"
                                            className="sr-only peer"
                                            checked={musicDetail?.is_featured || false}
                                            onChange={(e) => handleQuickUpdate('is_featured', e.target.checked)}
                                        />
                                        <div className="w-9 h-5 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                                    </label>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Exibir Landing</span>
                                    <label className="relative inline-flex items-center cursor-pointer mt-1">
                                        <input
                                            type="checkbox"
                                            className="sr-only peer"
                                            checked={musicDetail?.show_on_landing || false}
                                            onChange={(e) => handleQuickUpdate('show_on_landing', e.target.checked)}
                                        />
                                        <div className="w-9 h-5 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                                    </label>
                                </div>
                                <div className="col-span-2 pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Categoria Principal</span>
                                    <select
                                        value={musicDetail?.category_id || ''}
                                        onChange={(e) => handleQuickUpdate('category_id', e.target.value)}
                                        className="py-1.5 px-3 w-full rounded-xl border border-slate-150 bg-white text-xs font-bold text-slate-700 focus:outline-none"
                                    >
                                        <option value="">Sem Categoria</option>
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="col-span-2 pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vincular a Projeto</span>
                                    <select
                                        value={musicDetail?.project_id || ''}
                                        onChange={(e) => handleQuickUpdate('project_id', e.target.value || null)}
                                        className="py-1.5 px-3 w-full rounded-xl border border-indigo-200 bg-indigo-50/30 text-xs font-bold text-indigo-900 focus:outline-none"
                                    >
                                        <option value="">Nenhum Projeto (Geral)</option>
                                        {projects.map(proj => (
                                            <option key={proj.id} value={proj.id}>{proj.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Corpo com Grid de Tabs */}
                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                            
                            {/* Menu de Tabs */}
                            <div className="lg:col-span-1 bg-white rounded-3xl border border-slate-100 p-4 shadow-sm h-fit space-y-1">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-3 mb-2 block">Menu do Analisador</span>
                                <button
                                    onClick={() => setActiveTab('caracteristicas')}
                                    className={`w-full text-left px-3 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'caracteristicas' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                >
                                    <FileText className="w-4 h-4" />
                                    Características & Player
                                </button>
                                <button
                                    onClick={() => setActiveTab('compositores')}
                                    className={`w-full text-left px-3 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'compositores' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                >
                                    <User className="w-4 h-4" />
                                    Compositores ({musicDetail?.composers_pivot?.length || 0})
                                </button>
                                <button
                                    onClick={() => setActiveTab('licenciamento')}
                                    className={`w-full text-left px-3 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'licenciamento' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                >
                                    <DollarSign className="w-4 h-4" />
                                    Licenciamento & Vendas ({musicDetail?.licensing_history?.length || 0})
                                </button>
                                <button
                                    onClick={() => setActiveTab('ia')}
                                    className={`w-full text-left px-3 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'ia' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                >
                                    <Sparkles className="w-4 h-4" />
                                    Análise de IA
                                </button>
                                <div className="border-t border-slate-100 my-2 pt-2"></div>
                                <button
                                    onClick={() => handleDeleteMusic(selectedMusic.id, selectedMusic.title)}
                                    className="w-full text-left px-3 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 transition-all"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Excluir da Plataforma
                                </button>
                            </div>

                            {/* Conteúdo da Tab Selecionada */}
                            <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-sm min-h-[400px] relative">
                                
                                {!musicDetail && (
                                    <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10 rounded-3xl">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                            <span className="text-xs font-bold text-slate-500">Buscando detalhes técnicos...</span>
                                        </div>
                                    </div>
                                )}

                                {musicDetail && (
                                    <div className="space-y-6 animate-in fade-in duration-200">
                                        
                                        {/* TAB 1: CARACTERÍSTICAS & PLAYER DE ÁUDIO */}
                                        {activeTab === 'caracteristicas' && (
                                            <div className="space-y-6">
                                                
                                                {/* Player de Áudio Integrado Premium */}
                                                <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-lg border border-slate-850 space-y-4">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                                                        <span className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-2">
                                                            <Radio className="w-4 h-4" />
                                                            Reprodutor de Áudio Integrado
                                                        </span>
                                                        
                                                        {/* Abas de tipo de áudio */}
                                                        <div className="flex bg-slate-850 p-1 rounded-xl border border-slate-800 text-[10px] font-black uppercase">
                                                            <button
                                                                onClick={() => { setSelectedAudioType('main'); handleAudioPlayToggle(musicDetail.audio_file_url); }}
                                                                disabled={!musicDetail.audio_file_url}
                                                                className={`px-3 py-1.5 rounded-lg transition-colors ${!musicDetail.audio_file_url ? 'opacity-40 cursor-not-allowed' : ''} ${selectedAudioType === 'main' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                                                            >
                                                                Áudio Guia
                                                            </button>
                                                            <button
                                                                onClick={() => { setSelectedAudioType('pre_guia'); handleAudioPlayToggle(musicDetail.pre_guia_file_url); }}
                                                                disabled={!musicDetail.pre_guia_file_url}
                                                                className={`px-3 py-1.5 rounded-lg transition-colors ${!musicDetail.pre_guia_file_url ? 'opacity-40 cursor-not-allowed' : ''} ${selectedAudioType === 'pre_guia' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                                                            >
                                                                Pré-Guia
                                                            </button>
                                                            <button
                                                                onClick={() => { setSelectedAudioType('playback'); handleAudioPlayToggle(musicDetail.playback_file_url); }}
                                                                disabled={!musicDetail.playback_file_url}
                                                                className={`px-3 py-1.5 rounded-lg transition-colors ${!musicDetail.playback_file_url ? 'opacity-40 cursor-not-allowed' : ''} ${selectedAudioType === 'playback' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                                                            >
                                                                Playback
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* Interface do Player */}
                                                    <div className="flex items-center gap-4">
                                                        
                                                        {/* Botão Play/Pause */}
                                                        <button
                                                            onClick={() => handleAudioPlayToggle(getActiveAudioUrl())}
                                                            disabled={!getActiveAudioUrl()}
                                                            className={`w-12 h-12 rounded-full bg-indigo-650 hover:bg-indigo-700 text-white flex items-center justify-center shadow-lg active:scale-95 transition-all flex-shrink-0 ${!getActiveAudioUrl() ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                        >
                                                            {isLoadingAudio ? (
                                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                            ) : isPlaying ? (
                                                                <Pause className="w-5 h-5 fill-current" />
                                                            ) : (
                                                                <Play className="w-5 h-5 fill-current ml-0.5" />
                                                            )}
                                                        </button>

                                                        {/* Barra de Progresso e Tempo */}
                                                        <div className="flex-1 space-y-1">
                                                            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                                                                <span>{formatTime(currentTime)}</span>
                                                                <span>{formatTime(duration)}</span>
                                                            </div>
                                                            <input
                                                                type="range"
                                                                min="0"
                                                                max={duration || 0}
                                                                value={currentTime}
                                                                onChange={handleProgressChange}
                                                                disabled={!getActiveAudioUrl()}
                                                                className="w-full h-1.5 rounded-lg bg-slate-800 accent-indigo-500 cursor-pointer focus:outline-none"
                                                            />
                                                        </div>

                                                        {/* Controle de Volume */}
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                onClick={() => setIsMuted(!isMuted)}
                                                                className="text-slate-400 hover:text-white transition-colors"
                                                            >
                                                                {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
                                                            </button>
                                                            <input
                                                                type="range"
                                                                min="0"
                                                                max="1"
                                                                step="0.1"
                                                                value={isMuted ? 0 : volume}
                                                                onChange={(e) => {
                                                                    setVolume(parseFloat(e.target.value));
                                                                    setIsMuted(false);
                                                                }}
                                                                className="w-16 h-1 rounded-lg bg-slate-800 accent-indigo-500 cursor-pointer"
                                                            />
                                                        </div>
                                                    </div>
                                                    
                                                    {/* Informações Adicionais da Faixa de áudio */}
                                                    <div className="text-[10px] text-slate-500 font-mono flex gap-4">
                                                        <span>Formato: {musicDetail.format || 'MP3'}</span>
                                                        <span>Tamanho: {musicDetail.file_size ? `${(musicDetail.file_size / 1024 / 1024).toFixed(2)} MB` : '—'}</span>
                                                        <span>Duração cadastrada: {musicDetail.duration || '—'}</span>
                                                    </div>
                                                </div>

                                                {/* Grid de Informações Técnicas */}
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/20">
                                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Especificações do Registro</div>
                                                        <div className="space-y-2 text-xs font-semibold text-slate-650">
                                                            <div className="flex justify-between py-1 border-b border-slate-50">
                                                                <span className="text-slate-400">Título Obra</span>
                                                                <span className="text-slate-850">{musicDetail.title}</span>
                                                            </div>
                                                            <div className="flex justify-between py-1 border-b border-slate-50">
                                                                <span className="text-slate-400">Tipo de Faixa</span>
                                                                <span className="text-slate-850 capitalize">{musicDetail.track_type || 'Artista'}</span>
                                                            </div>
                                                            <div className="flex justify-between py-1 border-b border-slate-50">
                                                                <span className="text-slate-400">Instrumental</span>
                                                                <span className="text-slate-850">{musicDetail.is_instrumental ? 'Sim' : 'Não'}</span>
                                                            </div>
                                                            <div className="flex justify-between py-1">
                                                                <span className="text-slate-400">Visualizações / Cliques</span>
                                                                <span className="text-slate-850">{musicDetail.play_count || 0} reproduções</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/20">
                                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Upload & Envio</div>
                                                        <div className="space-y-2 text-xs font-semibold text-slate-650">
                                                            <div className="flex justify-between py-1 border-b border-slate-50">
                                                                <span className="text-slate-400">Enviado por</span>
                                                                <span className="text-slate-850">{musicDetail.uploader ? musicDetail.uploader.name : '—'}</span>
                                                            </div>
                                                            <div className="flex justify-between py-1 border-b border-slate-50">
                                                                <span className="text-slate-400">Email do Compositor</span>
                                                                <span className="text-slate-850 font-mono">{musicDetail.uploader ? musicDetail.uploader.email : '—'}</span>
                                                            </div>
                                                            <div className="flex justify-between py-1 border-b border-slate-50">
                                                                <span className="text-slate-400">Data de Envio</span>
                                                                <span className="text-slate-850">{musicDetail.created_at ? new Date(musicDetail.created_at).toLocaleDateString() : '—'}</span>
                                                            </div>
                                                            <div className="flex justify-between py-1">
                                                                <span className="text-slate-400">Lançamentos Externos</span>
                                                                <span className="text-slate-850">{musicDetail.external_releases_count || 0} vezes</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Lyrics e Descrição */}
                                                <div className="space-y-4">
                                                    {musicDetail.description && (
                                                        <div>
                                                            <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-1.5">Descrição da Obra</h4>
                                                            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-xs font-medium text-slate-600 whitespace-pre-line leading-relaxed">
                                                                {musicDetail.description}
                                                            </div>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-1.5">Letra da Música</h4>
                                                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 text-[16px] font-medium text-slate-600 whitespace-pre-wrap leading-relaxed max-h-[300px] overflow-y-auto">
                                                            {musicDetail.lyrics ? musicDetail.lyrics.replace(/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/g, '\n$1') : 'Nenhuma letra cadastrada para esta obra.'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* TAB 2: COMPOSITORES */}
                                        {activeTab === 'compositores' && (
                                            <div className="space-y-4">
                                                <div className="flex items-center justify-between">
                                                    <h3 className="text-sm font-black text-slate-700 uppercase tracking-wider">
                                                        Divisão de Direitos Autorais (Splits)
                                                    </h3>
                                                    <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-xl text-[10px] font-black uppercase">
                                                        Total: {musicDetail.composers_pivot ? musicDetail.composers_pivot.reduce((sum, c) => sum + parseFloat(c.pivot.share || 0), 0).toFixed(2) : 100}%
                                                    </span>
                                                </div>

                                                {(!musicDetail.composers_pivot || musicDetail.composers_pivot.length === 0) ? (
                                                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-150">
                                                        <p className="text-slate-500 font-bold text-xs">Nenhum compositor vinculado via tabela pivot.</p>
                                                        <p className="text-slate-450 text-[10px] mt-1">Dados legados (JSON): {formatComposers(musicDetail.composers)}</p>
                                                    </div>
                                                ) : (
                                                    <div className="grid grid-cols-1 gap-3">
                                                        {musicDetail.composers_pivot.map(composer => (
                                                            <div key={composer.id} className="bg-slate-50/50 rounded-2xl border border-slate-100 p-4 flex items-center justify-between gap-4 font-semibold text-xs text-slate-600">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 border border-slate-100 flex-shrink-0 flex items-center justify-center font-bold text-slate-500">
                                                                        {composer.profile_photo ? (
                                                                            <img src={`/storage/${composer.profile_photo}`} alt="" className="w-full h-full object-cover" />
                                                                        ) : (
                                                                            composer.name.substring(0, 2).toUpperCase()
                                                                        )}
                                                                    </div>
                                                                    <div>
                                                                        <div className="font-bold text-slate-800 text-sm">{composer.name}</div>
                                                                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{composer.email}</div>
                                                                    </div>
                                                                </div>

                                                                <div className="text-right">
                                                                    <div className="text-indigo-650 font-black text-sm">{parseFloat(composer.pivot.share).toFixed(2)}%</div>
                                                                    <div className="text-[9px] uppercase font-black tracking-wider text-slate-400 mt-0.5">{composer.pivot.role || 'Compositor'}</div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* TAB 3: LICENCIAMENTO & CONTRATOS */}
                                        {activeTab === 'licenciamento' && (
                                            <div className="space-y-4">
                                                <h3 className="text-sm font-black text-slate-700 uppercase tracking-wider">
                                                    Histórico de Licenciamentos & Aquisições
                                                </h3>

                                                {(!musicDetail.licensing_history || musicDetail.licensing_history.length === 0) ? (
                                                    <div className="p-12 text-center bg-slate-50/50 rounded-3xl border border-dashed border-slate-200">
                                                        <DollarSign className="w-8 h-8 text-slate-350 mx-auto mb-2" />
                                                        <p className="text-slate-500 font-bold text-xs">Esta música ainda não foi licenciada.</p>
                                                        <p className="text-slate-400 text-[10px] mt-0.5">Assim que um promoter ou comprador licenciar esta faixa, os contratos aparecerão aqui.</p>
                                                    </div>
                                                ) : (
                                                    <div className="overflow-x-auto border border-slate-100 rounded-2xl shadow-sm">
                                                        <table className="w-full text-left border-collapse">
                                                            <thead>
                                                                <tr className="bg-slate-50/60 border-b border-slate-100 text-[9px] font-black uppercase tracking-wider text-slate-400">
                                                                    <th className="py-3 px-4">Comprador</th>
                                                                    <th className="py-3 px-4 text-center">Data</th>
                                                                    <th className="py-3 px-4 text-center">Tipo de Licença</th>
                                                                    <th className="py-3 px-4 text-right">Preço Pago</th>
                                                                    <th className="py-3 px-4 text-center">Status</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-slate-50 text-xs font-semibold text-slate-650">
                                                                {musicDetail.licensing_history.map(payment => (
                                                                    <tr key={payment.id} className="hover:bg-slate-50/20">
                                                                        <td className="py-3 px-4">
                                                                            <div className="font-bold text-slate-800">{payment.user ? payment.user.name : payment.customer_name}</div>
                                                                            <div className="text-[10px] text-slate-400 font-mono">{payment.user ? payment.user.email : payment.customer_email}</div>
                                                                        </td>
                                                                        <td className="py-3 px-4 text-center font-medium text-slate-500">
                                                                            {payment.paid_at ? new Date(payment.paid_at).toLocaleDateString() : new Date(payment.created_at).toLocaleDateString()}
                                                                        </td>
                                                                        <td className="py-3 px-4 text-center uppercase text-[10px] font-black text-indigo-650">
                                                                            {payment.pivot?.license_type || 'Exclusiva'}
                                                                        </td>
                                                                        <td className="py-3 px-4 text-right font-mono font-black text-slate-800">
                                                                            R$ {parseFloat(payment.pivot?.price || payment.amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                        </td>
                                                                        <td className="py-3 px-4 text-center">
                                                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${payment.status === 'PAID' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'}`}>
                                                                                {payment.status === 'PAID' ? 'Pago' : 'Pendente'}
                                                                            </span>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* TAB 4: ANÁLISE DE IA */}
                                        {activeTab === 'ia' && (
                                            <div className="space-y-6">
                                                <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
                                                    <Sparkles className="w-5 h-5 text-indigo-500" />
                                                    <h3 className="text-sm font-black text-slate-700 uppercase tracking-wider">
                                                        Relatório de Indicadores Analíticos (IA)
                                                    </h3>
                                                </div>

                                                {!musicDetail.indicator ? (
                                                    <div className="p-12 text-center bg-slate-50/50 rounded-3xl border border-dashed border-slate-200">
                                                        <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                                        <p className="text-slate-500 font-bold text-xs">Nenhum indicador gerado por Inteligência Artificial para esta música.</p>
                                                        <p className="text-slate-400 text-[10px] mt-0.5">Normalmente, faixas recém-carregadas ou rascunhos ainda não passaram pelo fluxo de análise automática.</p>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-6">
                                                        
                                                        {/* Status da análise */}
                                                        <div className="flex items-center gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-100 text-xs font-semibold">
                                                            <div className="flex flex-col gap-0.5">
                                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Status do Processamento IA</span>
                                                                <span className={`uppercase font-black tracking-wider text-[10px] ${musicDetail.indicator.status === 'completed' ? 'text-emerald-600' : 'text-amber-500'}`}>
                                                                    {musicDetail.indicator.status || 'Pendente'}
                                                                </span>
                                                            </div>
                                                            <div className="w-px h-6 bg-slate-200"></div>
                                                            <div className="flex flex-col gap-0.5">
                                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Identificador da Análise</span>
                                                                <span className="font-mono text-slate-500">#{musicDetail.indicator.id}</span>
                                                            </div>
                                                        </div>

                                                        {/* JSON Result parsed */}
                                                        {musicDetail.indicator.result ? (
                                                            <div className="space-y-6">
                                                                
                                                                {/* Resumos Gerais */}
                                                                {musicDetail.indicator.result.summary && (
                                                                    <div className="space-y-1.5">
                                                                        <h4 className="text-xs font-black text-slate-450 uppercase tracking-wider">Resumo do Potencial Comercial</h4>
                                                                        <p className="text-xs font-medium text-slate-650 bg-indigo-50/20 border border-indigo-50 rounded-2xl p-4 leading-relaxed font-sans">
                                                                            {musicDetail.indicator.result.summary}
                                                                        </p>
                                                                    </div>
                                                                )}

                                                                {/* Metadados Técnicos extraídos por IA */}
                                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                                                    {musicDetail.indicator.result.bpm && (
                                                                        <div className="border border-slate-100 rounded-2xl p-3 text-center bg-slate-50/30">
                                                                            <span className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">BPM</span>
                                                                            <span className="text-lg font-black text-slate-800 mt-1 block">{musicDetail.indicator.result.bpm}</span>
                                                                        </div>
                                                                    )}
                                                                    {musicDetail.indicator.result.key && (
                                                                        <div className="border border-slate-100 rounded-2xl p-3 text-center bg-slate-50/30">
                                                                            <span className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">Tom / Escala</span>
                                                                            <span className="text-lg font-black text-slate-800 mt-1 block">{musicDetail.indicator.result.key}</span>
                                                                        </div>
                                                                    )}
                                                                    {musicDetail.indicator.result.energy && (
                                                                        <div className="border border-slate-100 rounded-2xl p-3 text-center bg-slate-50/30">
                                                                            <span className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">Energia</span>
                                                                            <span className="text-lg font-black text-slate-800 mt-1 block">{Math.round(musicDetail.indicator.result.energy * 100)}%</span>
                                                                        </div>
                                                                    )}
                                                                    {musicDetail.indicator.result.danceability && (
                                                                        <div className="border border-slate-100 rounded-2xl p-3 text-center bg-slate-50/30">
                                                                            <span className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">Dançabilidade</span>
                                                                            <span className="text-lg font-black text-slate-800 mt-1 block">{Math.round(musicDetail.indicator.result.danceability * 100)}%</span>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {/* Público Alvo & Tags */}
                                                                {musicDetail.indicator.result.target_audience && (
                                                                    <div>
                                                                        <h4 className="text-xs font-black text-slate-450 uppercase tracking-wider mb-2">Público-Alvo Recomendado</h4>
                                                                        <div className="flex flex-wrap gap-2">
                                                                            {Array.isArray(musicDetail.indicator.result.target_audience) ? (
                                                                                musicDetail.indicator.result.target_audience.map((item, idx) => (
                                                                                    <span key={idx} className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-xl text-[10px] font-bold">
                                                                                        {item}
                                                                                    </span>
                                                                                ))
                                                                            ) : (
                                                                                <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-xl text-[10px] font-bold">
                                                                                    {musicDetail.indicator.result.target_audience}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className="text-xs font-medium text-slate-450 italic p-4">
                                                                Processamento concluído, mas nenhum metadado estruturado disponível no JSON do banco de dados.
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
