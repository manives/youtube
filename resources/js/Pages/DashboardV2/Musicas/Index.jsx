import React, { useState, useRef, useEffect } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/DashboardV2/Pagination';
import IndicatorModal from '@/Components/DashboardV2/Modals/IndicatorModal';
import InvitePartnerModal, { getUnregisteredComposers } from '@/components/DashboardV2/Modals/InvitePartnerModal';
import CadastralPendenciesModal from '@/components/DashboardV2/Modals/CadastralPendenciesModal';
import MusicChangeHistoryModal from '@/components/DashboardV2/Modals/MusicChangeHistoryModal';
import ShareProposalReviewModal from '@/components/DashboardV2/Modals/ShareProposalReviewModal';
import MusicCoverImage from '@/Components/Common/MusicCoverImage';

/**
 * Converte o campo 'composers' (seja array de objetos, string, ou null)
 * em uma string legível. Isso evita o React error #31
 * (Objects are not valid as a React child).
 */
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
        // Caso seja um objeto simples (não-array)
        if (typeof composers === 'object' && composers.name) return composers.name;
        return '—';
    } catch (e) {
        return '—';
    }
}

function getInitials(name) {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const STATUS_LABELS = {
    draft:            { label: 'Rascunho',             color: 'bg-amber-100 text-amber-700 border-amber-200',   badgeOnMedia: 'bg-amber-500 text-white shadow-md border border-white/20' },
    in_analysis:      { label: 'Aguardando Aprovação', color: 'bg-orange-100 text-orange-700 border-orange-200', badgeOnMedia: 'bg-orange-500 text-white shadow-md border border-white/20' },
    revision_pending: { label: 'Aguardando Aprovação', color: 'bg-orange-100 text-orange-700 border-orange-200', badgeOnMedia: 'bg-orange-500 text-white shadow-md border border-white/20' },
    published:        { label: 'Publicada',            color: 'bg-emerald-100 text-emerald-700 border-emerald-200', badgeOnMedia: 'bg-emerald-600 text-white shadow-md border border-white/30' },
    pending:          { label: 'Pendente',             color: 'bg-sky-100 text-sky-700 border-sky-200',       badgeOnMedia: 'bg-sky-600 text-white shadow-md border border-white/20' },
    rejected:         { label: 'Reprovada',            color: 'bg-rose-100 text-rose-700 border-rose-200',     badgeOnMedia: 'bg-rose-600 text-white shadow-md border border-white/20' },
};

export default function Index({ user, musicas, categories, composers = [], partnerComposers = [], totalTracksCount }) {
    const effectivePartners = (partnerComposers && partnerComposers.length > 0)
        ? partnerComposers
        : (composers || []).filter(c => (c.id ?? null) !== user?.id && (c.track_count ?? 0) > 0);
    const totalCount = totalTracksCount || musicas?.total || (musicas?.data ? musicas.data.length : (Array.isArray(musicas) ? musicas.length : 0));
    const [filter, setFilter] = useState(() => {
        const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
        return {
            q: params.get('q') || '',
            category: params.get('category') || '',
            composer: params.get('composer') || '',
            status: params.get('status') || '',
        };
    });
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'grid'
    const [localMusicas, setLocalMusicas] = useState(musicas);

    useEffect(() => {
        setLocalMusicas(musicas);
    }, [musicas]);

    const handleMusicRestored = (updatedMusic) => {
        if (updatedMusic) {
            setLocalMusicas(prev => {
                if (!prev) return prev;
                const updateItem = (item) => {
                    if (item.id === updatedMusic.id) {
                        return {
                            ...item,
                            ...updatedMusic,
                            title: updatedMusic.title ?? item.title,
                            category: updatedMusic.category || item.category,
                            composers: updatedMusic.composers || item.composers,
                            cover_image: updatedMusic.cover_image || item.cover_image,
                            cover_image_url: updatedMusic.cover_image_url || item.cover_image_url,
                            track_type: updatedMusic.track_type || item.track_type,
                            duration: updatedMusic.duration ?? item.duration,
                            status: updatedMusic.status || item.status,
                            logs_count: (item.logs_count || 0) + 1,
                            change_logs_count: (item.change_logs_count || 0) + 1,
                        };
                    }
                    return item;
                };

                if (prev.data && Array.isArray(prev.data)) {
                    return {
                        ...prev,
                        data: prev.data.map(updateItem)
                    };
                } else if (Array.isArray(prev)) {
                    return prev.map(updateItem);
                }
                return prev;
            });

            setSelectedMusicForHistory(prev => {
                if (prev && prev.id === updatedMusic.id) {
                    return { ...prev, ...updatedMusic, title: updatedMusic.title ?? prev.title };
                }
                return prev;
            });
        }

        router.reload({ preserveScroll: true });
    };
    const [deletingId, setDeletingId] = useState(null);
    const [playingId, setPlayingId] = useState(null);
    const [selectedMusicForIndicators, setSelectedMusicForIndicators] = useState(null);
    const [isIndicatorModalOpen, setIsIndicatorModalOpen] = useState(false);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);
    const [inviteModalData, setInviteModalData] = useState(null);
    const [pendenciesModalData, setPendenciesModalData] = useState(null);
    const [selectedMusicForHistory, setSelectedMusicForHistory] = useState(null);
    const [selectedMusicForProposalReview, setSelectedMusicForProposalReview] = useState(null);

    const handleEditClick = (music) => {
        if (music.has_active_license) {
            window.Swal.fire({
                title: 'Edição bloqueada',
                html: `
                    <p class="text-slate-600 text-sm leading-relaxed">
                        Esta música já possui uma <strong>licença ativa</strong>. Para manter a integridade contratual da licença, ela não pode ser editada.
                    </p>`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-music mr-2"></i>Nova Música',
                cancelButtonText: '<i class="fas fa-check mr-2"></i>Entendi',
                buttonsStyling: false,
                customClass: {
                    popup: 'rounded-[30px] p-6',
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md mr-2',
                    cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-2.5 rounded-xl font-bold transition-all',
                },
            }).then((result) => {
                if (result.isConfirmed) {
                    router.visit('/escritorio-virtual/musicas/novo');
                }
            });
            return;
        }
        router.visit(`/escritorio-virtual/musicas/${music.id}/editar`);
    };

    const [isLoadingAudio, setIsLoadingAudio] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const audioRef = useRef(null);
    const blobCache = useRef({});

    // Função para baixar áudio como Blob (evita problemas de Range/Seek no artisan serve)
    const fetchAsBlobURL = async (url) => {
        if (!url) return null;
        if (blobCache.current[url]) return blobCache.current[url];
        
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error('Network error');
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            blobCache.current[url] = blobUrl;
            return blobUrl;
        } catch (e) {
            console.warn("Fallback para URL original", e);
            return url;
        }
    };

    // Inicializar audioRef se necessário
    useEffect(() => {
        if (!audioRef.current) {
            audioRef.current = new Audio();
            
            const audio = audioRef.current;

            const onTimeUpdate = () => setCurrentTime(audio.currentTime);
            const onLoadedMetadata = () => setDuration(audio.duration || 0);
            const onPlay = () => setIsAudioPlaying(true);
            const onPause = () => setIsAudioPlaying(false);
            const onEnded = () => {
                setPlayingId(null);
                setIsAudioPlaying(false);
                setCurrentTime(0);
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
                audioRef.current = null;
                // Limpar cache de blobs ao desmontar
                Object.values(blobCache.current).forEach(url => URL.revokeObjectURL(url));
            };
        }
    }, []);

    const handlePlayToggle = async (music) => {
        const audio = audioRef.current;
        if (!audio) return;

        // Se clicar na que está tocando agora -> alterna play/pause
        if (playingId === music.id) {
            if (audio.paused) {
                audio.play().catch(e => console.error("Erro ao retomar áudio", e));
            } else {
                audio.pause();
            }
            return;
        }

        // Se clicar em uma NOVA música
        const audioUrl = music.audio_file_url || music.pre_guia_file_url;
        if (!audioUrl) {
            alert('Esta música ainda não possui um arquivo de áudio carregado.');
            return;
        }

        setIsLoadingAudio(true);
        audio.pause();
        setCurrentTime(0);
        setDuration(0);
        setPlayingId(music.id);

        const finalUrl = await fetchAsBlobURL(audioUrl);
        audio.src = finalUrl;
        audio.load();
        
        audio.play()
            .then(() => setIsLoadingAudio(false))
            .catch(e => {
                console.error("Erro ao tocar áudio", e);
                setIsLoadingAudio(false);
            });
    };

    const handleFilterChange = (key, value) => {
        const newFilter = { ...filter, [key]: value };
        setFilter(newFilter);

        const urlParams = new URLSearchParams(window.location.search);
        const queryParams = {};

        // Preserva o modo de visualização do escritório virtual (?v=musicas) se existir
        const vParam = urlParams.get('v');
        if (vParam) {
            queryParams.v = vParam;
        }

        Object.keys(newFilter).forEach((k) => {
            if (newFilter[k]) {
                queryParams[k] = newFilter[k];
            }
        });

        router.get(window.location.pathname, queryParams, {
            preserveState: true,
            replace: true,
        });
    };

    const handleDelete = (id) => {
        if (!confirm('Tem certeza que deseja remover esta música?')) return;
        setDeletingId(id);
        router.delete(`/escritorio-virtual/musicas/${id}`, {
            onFinish: () => setDeletingId(null),
        });
    };

    const tracks = localMusicas?.data || (Array.isArray(localMusicas) ? localMusicas : []);
    const isEmpty = tracks.length === 0;

    const headerActions = (
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end flex-wrap">
            <div className="bg-white border border-slate-100 p-1.5 rounded-2xl flex items-center shadow-sm">
                <button 
                    onClick={() => setViewMode('list')}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
                    title="Visualização em Lista"
                >
                    <i className="fas fa-list-ul text-sm"></i>
                </button>
                <button 
                    onClick={() => setViewMode('grid')}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
                    title="Visualização em Grade"
                >
                    <i className="fas fa-th-large text-sm"></i>
                </button>
            </div>

            <Link 
                href={route('dashboard.musicas.history')}
                className="hidden sm:flex bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl font-semibold transition-all shadow-sm items-center gap-2"
                title="Histórico de Curadoria"
            >
                <i className="fas fa-history"></i>
                <span>Histórico</span>
            </Link>

            <Link
                href="/escritorio-virtual/musicas/novo"
                className="inline-flex items-center justify-center gap-2 bg-indigo-600 text-white px-4 sm:px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all flex-1 sm:flex-none"
            >
                <i className="fas fa-plus"></i>
                Nova Música
            </Link>
        </div>
    );

    return (
        <AuthenticatedLayout user={user} header="Minhas Músicas" headerActions={headerActions}>
            <Head title="Minhas Músicas" />

            {/* Content Below */}

            {/* ── Filtros ── */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-6 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center">
                <div className="relative flex-1 min-w-0">
                    <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                    <input
                        type="text"
                        placeholder="Buscar música..."
                        value={filter.q}
                        onChange={e => handleFilterChange('q', e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
                    />
                </div>
                <select
                    value={filter.category}
                    onChange={e => handleFilterChange('category', e.target.value)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 bg-white w-full sm:w-auto min-w-0"
                >
                    <option value="">Todas as categorias</option>
                    {(categories || []).map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                </select>
                <select
                    value={filter.composer}
                    onChange={e => handleFilterChange('composer', e.target.value)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 bg-white w-full sm:w-auto min-w-0"
                >
                    <option value="">Todos os compositores {totalCount > 0 ? `(${totalCount})` : ''}</option>
                    {(composers || []).map((comp, idx) => (
                        <option key={idx} value={comp.name}>
                            {comp.name} {comp.track_count !== undefined && comp.track_count !== null ? `(${comp.track_count})` : ''}
                        </option>
                    ))}
                </select>
                <select
                    value={filter.status}
                    onChange={e => handleFilterChange('status', e.target.value)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 bg-white w-full sm:w-auto min-w-0"
                >
                    <option value="">Todos os status</option>
                    <option value="published">Publicadas</option>
                    <option value="draft">Rascunhos</option>
                    <option value="pending">Pendentes</option>
                    <option value="chorus_review">⚠️ Revisão de Refrão</option>
                </select>
            </div>

            {/* ── Compositores em Parceria (Avatares com Badge Verde conforme Mockup) ── */}
            {effectivePartners.length > 0 && (
                <div className="mb-6 -mt-2">
                    <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto pt-5 pb-3 px-4 no-scrollbar">
                        {effectivePartners.map((partner, pIdx) => {
                            const isSelected = filter.composer === partner.name;
                            return (
                                <button
                                    key={partner.id ? `partner-${partner.id}` : `partner-name-${pIdx}`}
                                    type="button"
                                    onClick={() => handleFilterChange('composer', isSelected ? '' : partner.name)}
                                    className={`flex flex-col items-center group shrink-0 focus:outline-none transition-all ${
                                        isSelected ? 'scale-105' : 'hover:scale-105'
                                    }`}
                                    title={`${partner.name} (${partner.track_count} ${partner.track_count === 1 ? 'música em parceria' : 'músicas em parceria'}) - Clique para filtrar`}
                                >
                                    <div className={`relative rounded-full transition-all ${
                                        isSelected 
                                            ? 'ring-4 ring-emerald-500 ring-offset-2 shadow-lg shadow-emerald-500/30' 
                                            : 'group-hover:ring-3 group-hover:ring-emerald-400/80 group-hover:ring-offset-1'
                                    }`}>
                                        {partner.photo_url ? (
                                            <img
                                                src={partner.photo_url}
                                                alt={partner.name}
                                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-white shadow-md bg-slate-100"
                                                onError={(e) => {
                                                    e.target.style.display = 'none';
                                                    if (e.target.nextSibling) {
                                                        e.target.nextSibling.classList.remove('hidden');
                                                        e.target.nextSibling.classList.add('flex');
                                                    }
                                                }}
                                            />
                                        ) : null}
                                        <div
                                            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 text-white font-black text-sm sm:text-base flex items-center justify-center border-2 border-white shadow-md ${
                                                partner.photo_url ? 'hidden' : 'flex'
                                            }`}
                                        >
                                            {getInitials(partner.name)}
                                        </div>

                                        {/* Badge verde com ícone de disco e quantidade na borda direita do avatar */}
                                        <span 
                                            className="absolute -right-2 top-1/2 -translate-y-1/2 bg-[#bbf7d0] border border-emerald-300 text-emerald-950 text-xs font-black px-1.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm pointer-events-none"
                                            title={`${partner.track_count} músicas em parceria`}
                                        >
                                            <i className="fas fa-compact-disc text-[10px] text-emerald-700"></i>
                                            <span>{partner.track_count}</span>
                                        </span>
                                    </div>
                                    {/* Pílula / tag de nome abaixo do avatar (cor amarela/bege conforme mockup) */}
                                    <span className={`mt-2 text-xs font-bold px-3 py-0.5 rounded-full shadow-xs max-w-[105px] truncate text-center transition-all ${
                                        isSelected 
                                            ? 'bg-emerald-600 text-white border border-emerald-600 font-extrabold shadow-sm' 
                                            : 'bg-[#fae8b6] text-slate-900 border border-[#f5d990] group-hover:bg-[#f8e2a6]'
                                    }`}>
                                        {partner.name}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Lista de Músicas ── */}
            {isEmpty ? (
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-16 text-center">
                    <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                        <i className="fas fa-compact-disc text-4xl text-indigo-300"></i>
                    </div>
                    <h3 className="text-xl font-black text-slate-700">Nenhuma música encontrada</h3>
                </div>
            ) : viewMode === 'list' ? (
                <div className="grid gap-4">
                    {tracks.map(music => {
                        const statusInfo = STATUS_LABELS[music.status] || STATUS_LABELS.draft;
                        const composersText = formatComposers(music.composers);

                        return (
                            <div
                                key={music.id}
                                className="group bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden hover:border-indigo-100 hover:shadow-md transition-all"
                            >
                                {/* Top Progress Bar (List View) */}
                                {playingId === music.id && (
                                    <div className="absolute top-0 left-0 right-0 h-[3px] bg-slate-100/50 z-50 overflow-hidden">
                                        <div 
                                            className="h-full bg-gradient-to-r from-[#1bcc00] to-[#22ff00] transition-all duration-300 ease-linear"
                                            style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                                        />
                                    </div>
                                )}

                                <div className="flex items-center gap-3 sm:gap-5 flex-1 min-w-0 w-full sm:w-auto">
                                    {/* Capa / Icon with Play Button Overlay */}
                                    <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden flex-shrink-0 bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center shadow-sm group/play-list cursor-pointer" onClick={() => handlePlayToggle(music)}>
                                        {music.cover_image ? (
                                            <MusicCoverImage
                                                track={music}
                                                alt={music.title}
                                                className="w-full h-full object-cover"
                                                sizes="(max-width: 640px) 56px, 64px"
                                            />
                                        ) : (
                                            <i className="fas fa-music text-indigo-400 text-xl"></i>
                                        )}

                                        {/* Overlay Play Button */}
                                        <div className={`absolute inset-0 flex items-center justify-center transition-all bg-black/30 backdrop-blur-[1px] ${playingId === music.id && isAudioPlaying ? 'opacity-100' : 'opacity-0 group-hover/play-list:opacity-100'}`}>
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-transform ${playingId === music.id && isAudioPlaying ? 'bg-emerald-500 scale-90' : 'bg-white text-indigo-600 scale-75 group-hover/play-list:scale-90'}`}>
                                                {isLoadingAudio && playingId === music.id ? (
                                                    <i className="fas fa-spinner fa-spin text-xs"></i>
                                                ) : (
                                                    <i className={`fas ${playingId === music.id && isAudioPlaying ? 'fa-pause' : 'fa-play'} text-xs ${playingId === music.id && isAudioPlaying ? '' : 'ml-0.5'}`}></i>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Infos */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="font-black text-slate-800 text-base truncate">{music.title || 'Sem título'}</h3>
                                            {music.is_guest_proposal_only ? (
                                                <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center gap-1 shadow-xs">
                                                    <i className="fas fa-envelope-open-text text-[10px]"></i> Convite de Coautoria
                                                </span>
                                            ) : (
                                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${statusInfo.color}`}>
                                                    {statusInfo.label}
                                                </span>
                                            )}
                                            {music.needs_chorus_review ? (
                                                <span 
                                                    className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-300 flex items-center gap-1 shadow-xs"
                                                    title="Esta música possui solicitação de revisão de refrão enviada aos administradores."
                                                >
                                                    <i className="fas fa-exclamation-triangle text-amber-500 text-[10px]"></i> Refrão
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="text-sm text-slate-500 font-medium mt-0.5 truncate">
                                            <i className="fas fa-user mr-1.5 text-slate-300"></i>
                                            {composersText}
                                        </p>
                                        <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400 font-medium flex-wrap">
                                            {music.category?.name && (
                                                <span>
                                                    <i className="fas fa-tag mr-1"></i>
                                                    {music.category.name}
                                                </span>
                                            )}
                                            {music.duration && (
                                                <span>
                                                    <i className="fas fa-clock mr-1"></i>
                                                    {music.duration}
                                                </span>
                                            )}
                                            {music.track_type && (
                                                <span className="capitalize">
                                                    <i className="fas fa-compact-disc mr-1"></i>
                                                    {music.track_type === 'pre-guia' ? 'Pré-guia' : 'Produzida'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Ações */}
                                <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                                    {/* Se o usuário NÃO é compositor oficial e está apenas convidado para uma proposta de percentual */}
                                    {music.is_guest_proposal_only ? (
                                        <>
                                            {music.pending_share_proposal && (() => {
                                                const myApproval = music.pending_share_proposal.approvals?.find(a => a.user_id == user?.id);
                                                const alreadyVoted = myApproval && myApproval.status !== 'pending';
                                                return (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedMusicForProposalReview(music)}
                                                        className={`px-3.5 py-2 rounded-xl active:scale-95 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md shrink-0 ${
                                                            alreadyVoted
                                                                ? 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/20'
                                                                : 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20 animate-pulse'
                                                        }`}
                                                        title={alreadyVoted ? 'Acompanhar o andamento da aprovação dos percentuais' : 'Clique para avaliar e responder ao convite de coautoria'}
                                                    >
                                                        <i className={`fas ${alreadyVoted ? 'fa-eye' : 'fa-user-check'} text-sm`}></i>
                                                        <span className="hidden sm:inline">{alreadyVoted ? 'Acompanhar Aprovação' : 'Avaliar Proposta'}</span>
                                                    </button>
                                                );
                                            })()}
                                        </>
                                    ) : (
                                        <>
                                            {/* Botão Convidar Parceiro */}
                                            {(() => {
                                                const unregistered = getUnregisteredComposers(music.composers, user.id);
                                                if (unregistered.length === 0) return null;
                                                return (
                                                    <button
                                                        type="button"
                                                        onClick={() => setInviteModalData({ title: music.title, unregistered })}
                                                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md shadow-emerald-100 shrink-0"
                                                        title="Convidar parceiros não cadastrados"
                                                    >
                                                        <i className="fab fa-whatsapp text-sm"></i>
                                                        <span className="hidden sm:inline">Convidar Parceiro</span>
                                                    </button>
                                                );
                                            })()}

                                            {/* Botão Pendências Cadastrais */}
                                            {music.has_cadastral_pendencies && (
                                                <button
                                                    type="button"
                                                    onClick={() => setPendenciesModalData({ title: music.title, pendingPartners: music.pending_partners || [] })}
                                                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 shrink-0"
                                                    title="Visualizar pendências cadastrais dos parceiros da obra"
                                                >
                                                    <i className="fas fa-user-clock text-sm"></i>
                                                    <span className="hidden sm:inline">Pendências Cadastrais</span>
                                                </button>
                                            )}
                                            {/* Botão Aguardando / Acompanhar Aprovação de Percentuais */}
                                            {music.pending_share_proposal && (() => {
                                                const myApproval = music.pending_share_proposal.approvals?.find(a => a.user_id == user?.id);
                                                const alreadyVoted = myApproval && myApproval.status !== 'pending';
                                                return (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedMusicForProposalReview(music)}
                                                        className={`px-3.5 py-2 rounded-xl active:scale-95 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md shrink-0 ${
                                                            alreadyVoted
                                                                ? 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/20'
                                                                : 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20 animate-pulse'
                                                        }`}
                                                        title={alreadyVoted ? 'Acompanhar o andamento da aprovação dos percentuais' : 'Clique para avaliar e responder à proposta de novos percentuais'}
                                                    >
                                                        <i className={`fas ${alreadyVoted ? 'fa-eye' : 'fa-user-check'} text-sm`}></i>
                                                        <span className="hidden sm:inline">{alreadyVoted ? 'Acompanhar Aprovação' : 'Aguardando Aprovação'}</span>
                                                    </button>
                                                );
                                            })()}

                                            {/* Botão LOG - Exibido SOMENTE se existirem alterações registradas */}
                                            {(music.logs_count > 0 || music.change_logs_count > 0) && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedMusicForHistory(music)}
                                                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-xs shrink-0"
                                                    title="Visualizar histórico completo de alterações (LOG) e opções de restauração"
                                                >
                                                    <i className="fas fa-history text-xs text-indigo-500"></i>
                                                    <span>LOG</span>
                                                    <span className="text-[9px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-full font-black">
                                                        {music.logs_count || music.change_logs_count}
                                                    </span>
                                                </button>
                                            )}

                                            {music.track_type === 'produzida' && (
                                                <button
                                                    onClick={() => {
                                                        setSelectedMusicForIndicators(music);
                                                        setIsIndicatorModalOpen(true);
                                                    }}
                                                    className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center hover:bg-amber-100 transition-colors"
                                                    title="Indicadores de Obra"
                                                >
                                                    <i className="fa-solid fa-chart-line text-sm"></i>
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleEditClick(music)}
                                                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                                                    music.has_active_license
                                                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                                        : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                                                }`}
                                                title={music.has_active_license ? 'Licenciada — edição bloqueada' : 'Editar'}
                                            >
                                                <i className={`fas ${music.has_active_license ? 'fa-lock' : 'fa-pen'} text-sm`}></i>
                                            </button>
                                            <button
                                                onClick={() => handleDelete(music.id)}
                                                disabled={deletingId === music.id}
                                                className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center hover:bg-rose-100 transition-colors disabled:opacity-50"
                                                title="Remover"
                                            >
                                                {deletingId === music.id
                                                    ? <i className="fas fa-spinner fa-spin text-sm"></i>
                                                    : <i className="fas fa-trash-alt text-sm"></i>
                                                }
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                /* Grid View with Vinyl Mockup */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {tracks.map(music => {
                        const composersText = formatComposers(music.composers);
                        const statusInfo = STATUS_LABELS[music.status] || STATUS_LABELS.draft;

                        return (
                            <div key={music.id} className="group/vinyl-card flex flex-col gap-2">
                                {/* Vinyl Mockup Root - Adaptado para o Grid */}
                                <div className={`vinyl-mockup-root-grid group/vinyl cursor-pointer aspect-square relative flex items-center justify-center overflow-visible ${playingId === music.id && isAudioPlaying ? 'is-playing' : ''}`}>
                                    {/* O Disco de Vinil Original */}
                                    <div className="vinyl-disc-wrapper z-10 [--disc-offset:10px] group-hover/vinyl:[--disc-offset:35px] group-hover/vinyl:rotate-[25deg]">
                                        <div className="relative w-full h-full drop-shadow-2xl">
                                            <img src="/images/disco-vinil.svg" className="w-full h-full object-contain" alt="Vinyl" />
                                            
                                            {/* Selo Central (Label) - SVG Chapado Estilo Sticker */}
                                            <div className="vinyl-label">
                                                <svg viewBox="0 0 100 100" className="w-full h-full select-none" preserveAspectRatio="xMidYMid meet">
                                                    <g transform="rotate(90 50 50)">
                                                        {/* Fundo do Selo */}
                                                        <circle cx="50" cy="50" r="50" fill="white" />
                                                        
                                                        {/* Título da Música */}
                                                        <text 
                                                            x="50" 
                                                            y="22" 
                                                            textAnchor="middle" 
                                                            fontSize="7.5" 
                                                            fontWeight="900" 
                                                            fill="black" 
                                                            fontFamily="Inter, sans-serif"
                                                            className="uppercase"
                                                        >
                                                            {music.title?.length > 18 ? music.title.substring(0,18) + '...' : (music.title || 'Sua Obra')}
                                                        </text>

                                                        {/* Gênero */}
                                                        <text 
                                                            x="50" 
                                                            y="30" 
                                                            textAnchor="middle" 
                                                            fontSize="5.5" 
                                                            fontWeight="700" 
                                                            fill="#94a3b8" 
                                                            fontFamily="Inter, sans-serif"
                                                            className="uppercase"
                                                        >
                                                            {music.category?.name || 'Gênero'}
                                                        </text>

                                                        {/* Furo Central (Decorativo) */}
                                                        <circle cx="50" cy="50" r="4" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="0.5" />

                                                        {/* Logo Compositor Top */}
                                                        <image 
                                                            href="/images/logocompositortop.svg" 
                                                            x="25" 
                                                            y="58" 
                                                            width="50" 
                                                            height="15" 
                                                            opacity="0.8"
                                                        />

                                                        {/* Compositores */}
                                                        <text 
                                                            x="50" 
                                                            y="82" 
                                                            textAnchor="middle" 
                                                            fontSize="4" 
                                                            fontWeight="700" 
                                                            fill="black" 
                                                            fontFamily="Inter, sans-serif"
                                                        >
                                                            {composersText?.length > 25 ? composersText.substring(0,25) + '...' : (composersText || user.name)}
                                                        </text>
                                                    </g>
                                                </svg>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {/* Capa / Sleeve */}
                                    <div className="vinyl-sleeve z-20 transform -translate-x-[20px] transition-all duration-700 ease-out group-hover/vinyl:-translate-x-[45px]">
                                        <div className="vinyl-sleeve-inner aspect-square shadow-xl relative overflow-hidden bg-white border border-slate-100">
                                            {/* Top Progress Bar - Only visible when playing */}
                                            {playingId === music.id && (
                                                <div className="absolute top-0 left-0 right-0 h-[3px] bg-slate-100/50 z-50 overflow-hidden">
                                                    <div 
                                                        className="h-full bg-gradient-to-r from-[#1bcc00] to-[#22ff00] transition-all duration-300 ease-linear"
                                                        style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                                                    />
                                                </div>
                                            )}
                                            
                                            {music.cover_image ? (
                                                <MusicCoverImage 
                                                    track={music} 
                                                    className="vinyl-cover-img" 
                                                    alt={music.title || "Cover"} 
                                                    sizes="(max-width: 768px) 100vw, 400px" 
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white/50">
                                                    <i className="fas fa-compact-disc text-6xl opacity-20"></i>
                                                </div>
                                            )}

                                            {/* Play Button - Centralized */}
                                            <div className="absolute inset-x-0 top-[20%] bottom-[35%] flex items-center justify-center z-40">
                                                <button 
                                                    type="button"
                                                    onClick={() => handlePlayToggle(music)}
                                                    className={`w-12 h-12 rounded-full backdrop-blur-md border flex items-center justify-center transition-all duration-300 shadow-xl ${playingId === music.id ? (isAudioPlaying ? 'bg-emerald-600 text-white border-emerald-500 shadow-emerald-500/50' : 'bg-amber-500 text-white border-amber-400') : 'bg-white/20 border-white/30 text-white group-hover/vinyl:bg-indigo-600 group-hover/vinyl:scale-110 group-hover/vinyl:border-indigo-500 group-hover/vinyl:shadow-indigo-500/50'}`}
                                                    title={playingId === music.id && isAudioPlaying ? "Pausar" : "Ouvir Obra"}
                                                >
                                                    {isLoadingAudio && playingId === music.id ? (
                                                        <i className="fas fa-spinner fa-spin text-lg"></i>
                                                    ) : (
                                                        <i className={`fas ${playingId === music.id && isAudioPlaying ? 'fa-pause' : 'fa-play'} text-lg ${playingId === music.id && isAudioPlaying ? '' : 'ml-0.5'}`}></i>
                                                    )}
                                                </button>
                                            </div>

                                            {/* Status Badge - Top Left */}
                                            <div className="absolute top-3 left-3 z-40 flex flex-col gap-1 items-start">
                                                <span className={`text-[8px] font-black px-2.5 py-1 rounded-full shadow-md border border-white/20 backdrop-blur-xs flex items-center gap-1.5 ${statusInfo.badgeOnMedia || 'bg-emerald-600 text-white'}`}>
                                                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                                                    <span>{statusInfo.label.toUpperCase()}</span>
                                                </span>
                                                {music.needs_chorus_review ? (
                                                    <span 
                                                        className="text-[8px] font-black px-2 py-0.5 rounded-full shadow-md border border-amber-400/40 bg-amber-500 text-white flex items-center gap-1"
                                                        title="Esta música possui solicitação de revisão de refrão enviada aos administradores."
                                                    >
                                                        <i className="fas fa-exclamation-triangle text-[7px]"></i>
                                                        <span>REFRÃO</span>
                                                    </span>
                                                ) : null}
                                            </div>

                                            {/* Action Buttons - Appear on Hover over sleeve */}
                                            <div className="absolute top-3 right-3 z-40 flex flex-col gap-2 opacity-0 group-hover/vinyl:opacity-100 transition-all duration-300 translate-x-4 group-hover/vinyl:translate-x-0">
                                                {/* Se o usuário NÃO é compositor oficial e está apenas convidado para uma proposta */}
                                                {music.is_guest_proposal_only ? (
                                                    <>
                                                        {music.pending_share_proposal && (() => {
                                                            const myApproval = music.pending_share_proposal.approvals?.find(a => a.user_id == user?.id);
                                                            const alreadyVoted = myApproval && myApproval.status !== 'pending';
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setSelectedMusicForProposalReview(music);
                                                                    }}
                                                                    className={`w-8 h-8 rounded-xl text-white flex items-center justify-center shadow-lg transition-all active:scale-90 ${
                                                                        alreadyVoted
                                                                            ? 'bg-indigo-500 hover:bg-indigo-600'
                                                                            : 'bg-amber-500 hover:bg-amber-600 animate-bounce'
                                                                    }`}
                                                                    title={alreadyVoted ? 'Acompanhar aprovação dos percentuais' : 'Convite de coautoria recebido - Clique para avaliar'}
                                                                >
                                                                    <i className={`fas ${alreadyVoted ? 'fa-eye' : 'fa-user-check'} text-xs`}></i>
                                                                </button>
                                                            );
                                                        })()}
                                                    </>
                                                ) : (
                                                    <>
                                                        {(() => {
                                                            const unregistered = getUnregisteredComposers(music.composers, user.id);
                                                            if (unregistered.length === 0) return null;
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setInviteModalData({ title: music.title, unregistered });
                                                                    }}
                                                                    className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg hover:bg-emerald-600 transition-all active:scale-90"
                                                                    title="Convidar parceiros não cadastrados (WhatsApp)"
                                                                >
                                                                    <i className="fab fa-whatsapp text-xs"></i>
                                                                </button>
                                                            );
                                                        })()}
                                                        {music.has_cadastral_pendencies && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setPendenciesModalData({ title: music.title, pendingPartners: music.pending_partners || [] });
                                                                }}
                                                                className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-lg hover:bg-amber-600 transition-all active:scale-90"
                                                                title="Pendências Cadastrais dos parceiros"
                                                            >
                                                                <i className="fas fa-user-clock text-xs"></i>
                                                            </button>
                                                        )}
                                                        {music.pending_share_proposal && (() => {
                                                            const myApproval = music.pending_share_proposal.approvals?.find(a => a.user_id == user?.id);
                                                            const alreadyVoted = myApproval && myApproval.status !== 'pending';
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setSelectedMusicForProposalReview(music);
                                                                    }}
                                                                    className={`w-8 h-8 rounded-xl text-white flex items-center justify-center shadow-lg transition-all active:scale-90 ${
                                                                        alreadyVoted
                                                                            ? 'bg-indigo-500 hover:bg-indigo-600'
                                                                            : 'bg-amber-500 hover:bg-amber-600 animate-bounce'
                                                                    }`}
                                                                    title={alreadyVoted ? 'Acompanhar aprovação dos percentuais' : 'Aprovação de percentuais pendente - Clique para responder'}
                                                                >
                                                                    <i className={`fas ${alreadyVoted ? 'fa-eye' : 'fa-user-check'} text-xs`}></i>
                                                                </button>
                                                            );
                                                        })()}
                                                        {(music.logs_count > 0 || music.change_logs_count > 0) && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedMusicForHistory(music);
                                                                }}
                                                                className="w-8 h-8 rounded-xl bg-white/90 backdrop-blur-sm text-slate-700 flex items-center justify-center shadow-lg hover:bg-slate-800 hover:text-white transition-all active:scale-90"
                                                                title="Histórico de alterações (LOG)"
                                                            >
                                                                <i className="fas fa-history text-[10px]"></i>
                                                            </button>
                                                        )}
                                                        {music.track_type === 'produzida' && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedMusicForIndicators(music);
                                                                    setIsIndicatorModalOpen(true);
                                                                }}
                                                                className="w-8 h-8 rounded-xl bg-white/90 backdrop-blur-sm text-amber-600 flex items-center justify-center shadow-lg hover:bg-amber-600 hover:text-white transition-all active:scale-90"
                                                                title="Indicadores"
                                                            >
                                                                <i className="fa-solid fa-chart-line text-[10px]"></i>
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleEditClick(music); }}
                                                            className={`w-8 h-8 rounded-xl backdrop-blur-sm flex items-center justify-center shadow-lg transition-all active:scale-90 ${
                                                                music.has_active_license
                                                                    ? 'bg-white/90 text-slate-400 cursor-not-allowed'
                                                                    : 'bg-white/90 text-indigo-600 hover:bg-indigo-600 hover:text-white'
                                                            }`}
                                                            title={music.has_active_license ? 'Licenciada — edição bloqueada' : 'Editar'}
                                                        >
                                                            <i className={`fas ${music.has_active_license ? 'fa-lock' : 'fa-pen'} text-[10px]`}></i>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(music.id)}
                                                            className="w-8 h-8 rounded-xl bg-white/90 backdrop-blur-sm text-rose-500 flex items-center justify-center shadow-lg hover:bg-rose-500 hover:text-white transition-all active:scale-90"
                                                            title="Remover"
                                                        >
                                                            <i className="fas fa-trash-alt text-[10px]"></i>
                                                        </button>
                                                    </>
                                                )}
                                            </div>

                                            {/* Simple Indicator of Category - Top Right (Visible when not hovering/buttons not showing) */}
                                            <div className="absolute top-3 right-3 z-30 group-hover/vinyl:opacity-0 transition-opacity">
                                                <div className="w-6 h-6 rounded-lg bg-black/20 backdrop-blur-sm flex items-center justify-center text-white/70">
                                                    <i className="fas fa-tag text-[8px]"></i>
                                                </div>
                                            </div>

                                            {/* Overlay Content Bottom */}
                                            <div className="absolute inset-x-0 bottom-0 p-4 pt-10 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end">
                                                <span className="text-[7px] font-black text-indigo-300 uppercase tracking-widest mb-0.5">
                                                    {music.category?.name || 'Música'}
                                                </span>
                                                <h4 className="text-sm font-black text-white truncate drop-shadow-md tracking-tight leading-tight">
                                                    {music.title || 'Sem título'}
                                                </h4>
                                                <p className="text-[9px] font-bold text-white/60 truncate mt-1 uppercase tracking-tighter">
                                                    {composersText}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── Paginação ── */}
            {localMusicas?.links && <Pagination links={localMusicas.links} />}

            {/* ── Modal de Indicadores (IA) ── */}
            <IndicatorModal 
                music={selectedMusicForIndicators}
                isOpen={isIndicatorModalOpen}
                onClose={() => setIsIndicatorModalOpen(false)}
            />

            {/* ── Modal de Convite de Parceiro ── */}
            <InvitePartnerModal 
                isOpen={!!inviteModalData}
                onClose={() => setInviteModalData(null)}
                musicTitle={inviteModalData?.title}
                unregisteredComposers={inviteModalData?.unregistered || []}
            />

            {/* ── Modal de Pendências Cadastrais ── */}
            <CadastralPendenciesModal
                isOpen={!!pendenciesModalData}
                onClose={() => setPendenciesModalData(null)}
                musicTitle={pendenciesModalData?.title}
                pendingPartners={pendenciesModalData?.pendingPartners || []}
            />

            {/* ── Modal de Histórico de Alterações (LOG) ── */}
            <MusicChangeHistoryModal
                isOpen={!!selectedMusicForHistory}
                onClose={() => setSelectedMusicForHistory(null)}
                musicId={selectedMusicForHistory?.id}
                musicTitle={selectedMusicForHistory?.title}
                onRestored={handleMusicRestored}
            />

            {/* ── Modal de Revisão/Votação de Proposta de Percentuais (Aguardando Aprovação) ── */}
            <ShareProposalReviewModal
                isOpen={!!selectedMusicForProposalReview}
                onClose={() => setSelectedMusicForProposalReview(null)}
                music={selectedMusicForProposalReview}
                proposal={selectedMusicForProposalReview?.pending_share_proposal}
                currentUserId={user?.id}
                onVoted={() => {
                    router.reload({ only: ['musicas'] });
                }}
            />

            <style>{`
                /* GRID VINYL MOCKUP */
                .vinyl-mockup-root-grid {
                    width: 100%;
                    max-width: 300px;
                    margin: 0 auto;
                    perspective: 1200px;
                    overflow: visible;
                }

                .vinyl-sleeve {
                    position: relative;
                    width: 80%;
                    z-index: 20;
                    margin-left: 20px;
                }

                .vinyl-sleeve-inner {
                    border-radius: 6px;
                    box-shadow: 0 5px 15px rgba(0,0,0,0.2);
                    display: flex;
                    flex-direction: column;
                }

                .vinyl-cover-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .vinyl-disc-wrapper {
                    position: absolute;
                    right: 0;
                    top: 5%;
                    bottom: 5%;
                    width: 78%;
                    aspect-ratio: 1/1;
                    z-index: 10;
                    transform: translateX(var(--disc-offset, 10px)) rotate(0deg);
                    transition: all 0.7s cubic-bezier(0.4, 0, 0.2, 1);
                }

                /* O disco só gira se a classe is-playing estiver presente */
                .is-playing .vinyl-disc-wrapper {
                    animation: spinDiscListing 20s linear infinite;
                    --disc-offset: 35px !important;
                    transform: translateX(var(--disc-offset)) rotate(25deg);
                }

                .is-playing .vinyl-sleeve {
                    transform: translateX(-45px) !important;
                }

                .vinyl-label {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    width: 32%;
                    height: 32%;
                    border-radius: 50%;
                    z-index: 15;
                    overflow: hidden;
                    container-type: size;
                    container-name: vinyl-label;
                }

                @keyframes spinDiscListing {
                    from { transform: translateX(var(--disc-offset, 10px)) rotate(0deg); }
                    to { transform: translateX(var(--disc-offset, 10px)) rotate(360deg); }
                }

                /* Sincronização de animação para is-playing */
                .is-playing .vinyl-disc-wrapper {
                    animation: spinDiscListing 20s linear infinite;
                }

                .group-hover\/vinyl .vinyl-sleeve,
                .is-playing .vinyl-sleeve {
                    transform: translateX(-45px);
                }

                .group-hover\/vinyl .vinyl-disc-wrapper {
                    --disc-offset: 35px;
                    rotate: 25deg;
                }
            `}</style>
        </AuthenticatedLayout>
    );
}
