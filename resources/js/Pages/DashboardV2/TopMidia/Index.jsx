import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/DashboardV2/Pagination';
import MusicCoverImage from '@/Components/Common/MusicCoverImage';
import GenerateImageModal from '@/components/DashboardV2/TopMidia/GenerateImageModal';
import GenerateVideoModal from '@/components/DashboardV2/TopMidia/GenerateVideoModal';
import VideoQueueMonitoringModal from '@/components/DashboardV2/TopMidia/VideoQueueMonitoringModal';
import {
    renderTopMidiaAllPromoterBlobs,
    loadTopMidiaPlatformLogo,
} from '@/Utils/topMidiaShareImage';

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

const STATUS_LABELS = {
    draft:            { label: 'Rascunho',             color: 'bg-amber-100 text-amber-700 border-amber-200' },
    in_analysis:      { label: 'Aguardando Aprovação', color: 'bg-orange-100 text-orange-700 border-orange-200' },
    revision_pending: { label: 'Aguardando Aprovação', color: 'bg-orange-100 text-orange-700 border-orange-200' },
    published:        { label: 'Publicada',            color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    pending:          { label: 'Pendente',             color: 'bg-sky-100 text-sky-700 border-sky-200' },
    rejected:         { label: 'Reprovada',            color: 'bg-rose-100 text-rose-700 border-rose-200' },
};

const checkHasImageAssets = (music) => {
    if (music?.has_image_assets !== undefined) {
        return Boolean(music.has_image_assets);
    }
    return Boolean(
        music?.topmidia_settings?.format_states &&
        typeof music.topmidia_settings.format_states === 'object' &&
        Object.keys(music.topmidia_settings.format_states).length > 0
    );
};

const checkHasVideoAssets = (music) => {
    if (music?.has_video_assets !== undefined) {
        return Boolean(music.has_video_assets);
    }
    if (!music?.topmidia_videos || typeof music.topmidia_videos !== 'object') {
        return false;
    }
    return Object.values(music.topmidia_videos).some(compVideos =>
        compVideos && typeof compVideos === 'object' && Object.keys(compVideos).length > 0
    );
};

const checkHasPromoterVideo = (music) => {
    if (music?.has_promoter_videos !== undefined) {
        return Boolean(music.has_promoter_videos);
    }
    if (!music?.topmidia_videos || typeof music.topmidia_videos !== 'object') {
        return false;
    }
    const promoterVideos = music.topmidia_videos['promoter'];
    if (!promoterVideos || typeof promoterVideos !== 'object') {
        return false;
    }
    const requiredFormats = ['1:1', '4:5', '9:16', '16:9'];
    return requiredFormats.every(fmt => {
        const fmtData = promoterVideos[fmt];
        if (!fmtData || typeof fmtData !== 'object') return false;
        return Object.values(fmtData).some(vid => Boolean(vid?.url));
    });
};

export default function Index({
    user,
    musicas,
    categories = [],
    composers = [],
    isAdmin = false,
    activeRole,
    isCompositor = false,
    isPromoter = false,
    activeQueueCount = 0,
    activePromoterQueueCount = 0,
    mediaStats = null,
}) {
    const isPromoterOnly = Boolean(isPromoter && !isAdmin);
    const isCompositorProfile = Boolean(isCompositor || activeRole === 'compositor' || (!isAdmin && !isPromoter));
    const showBulkPromoterButtons = Boolean(isAdmin && !isCompositorProfile);
    const canManageMedia = Boolean(!isPromoterOnly);
    const [filter, setFilter] = useState(() => {
        const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
        return {
            q: params.get('q') || '',
            category: params.get('category') || '',
            composer: params.get('composer') || '',
            status: params.get('status') || '',
            media_status: params.get('media_status') || '',
        };
    });

    const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'
    const [selectedMusicForImage, setSelectedMusicForImage] = useState(null);
    const [imageModalMode, setImageModalMode] = useState('composer'); // 'composer' | 'promoter'
    const [selectedMusicForVideo, setSelectedMusicForVideo] = useState(null);
    const [videoModalMode, setVideoModalMode] = useState('composer'); // 'composer' | 'promoter'
    const [settingsOverrides, setSettingsOverrides] = useState({});
    const [renderingTrackIds, setRenderingTrackIds] = useState(new Set());
    const [renderingPromoterTrackIds, setRenderingPromoterTrackIds] = useState(new Set());
    const [isQueueingAllPromoters, setIsQueueingAllPromoters] = useState(false);
    const [isGeneratingAllPromoterImages, setIsGeneratingAllPromoterImages] = useState(false);
    const [promoterImagesBatchProgress, setPromoterImagesBatchProgress] = useState(null);
    const cancelPromoterImagesRef = useRef(false);
    const [queueCount, setQueueCount] = useState(activeQueueCount);

    const handleActiveQueueCountChange = useCallback((count) => {
        if (typeof count === 'number') {
            setQueueCount(count);
        }
    }, []);

    // Recarrega o estado autoritativo da fila e das músicas a partir do servidor
    const reloadQueueState = () => {
        router.reload({
            only: ['musicas', 'activeQueueCount', 'activePromoterQueueCount', 'mediaStats'],
            preserveScroll: true,
            preserveState: true,
            onSuccess: (page) => {
                if (typeof page?.props?.activeQueueCount === 'number') {
                    setQueueCount(page.props.activeQueueCount);
                }
            },
        });
    };

    // Sincroniza selectedMusicForVideo quando a lista de músicas for atualizada
    useEffect(() => {
        if (selectedMusicForVideo) {
            const list = musicas?.data || (Array.isArray(musicas) ? musicas : []);
            const fresh = list.find(m => m.id === selectedMusicForVideo.id);
            if (fresh) {
                const overrides = settingsOverrides[fresh.id] || {};
                setSelectedMusicForVideo({
                    ...fresh,
                    ...overrides,
                });
            }
        }
    }, [musicas]);

    // Dispara download dos vídeos para promoter já gerados nas 4 resoluções
    const handleDownloadPromoterVideos = async (music) => {
        const promoterVideos = music?.topmidia_videos?.['promoter'];
        if (!promoterVideos) return;

        const allFormats = ['1:1', '4:5', '9:16', '16:9'];
        const toDownload = [];
        allFormats.forEach(fmt => {
            const fmtData = promoterVideos[fmt];
            if (fmtData) {
                const vid = fmtData[15] || fmtData[40] || Object.values(fmtData)[0];
                if (vid?.url) {
                    toDownload.push({ format: fmt, url: vid.url });
                }
            }
        });

        if (toDownload.length === 0) {
            Swal.fire({
                title: 'Vídeos Não Encontrados',
                text: 'Nenhum vídeo para promoter finalizado foi encontrado para esta obra.',
                icon: 'info',
            });
            return;
        }

        const safeTitle = (music.title || 'video')
            .toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]/g, '_')
            .replace(/_+/g, '_');

        for (let i = 0; i < toDownload.length; i++) {
            const item = toDownload[i];
            const fmtClean = item.format.replace(':', '-');
            const filename = `${safeTitle}_promoter_${fmtClean}.mp4`;
            try {
                const resp = await fetch(item.url);
                const blob = await resp.blob();
                const blobUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = blobUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(blobUrl);
                await new Promise(r => setTimeout(r, 600));
            } catch (e) {
                console.error('Erro no download:', e);
                window.open(item.url, '_blank');
            }
        }
    };

    // Enfileira vídeos de promoter para uma música específica (4 resoluções)
    const handleQueuePromoterVideo = async (music) => {
        const musicId = music.id;
        setRenderingPromoterTrackIds(prev => new Set(prev).add(musicId));
        try {
            const res = await axios.post(`/escritorio-virtual/topmidia/queue-promoter/${musicId}`);
            if (res.data?.success) {
                if (typeof res.data?.active_queue_count === 'number') {
                    setQueueCount(res.data.active_queue_count);
                }
                reloadQueueState();
                await Swal.fire({
                    title: 'Fila Criada!',
                    text: res.data.message || '4 vídeos para promoter (1:1, 4:5, 9:16, 16:9) foram adicionados à fila de renderização!',
                    icon: 'success',
                    confirmButtonColor: '#d97706',
                });
            }
        } catch (err) {
            setRenderingPromoterTrackIds(prev => {
                const next = new Set(prev);
                next.delete(musicId);
                return next;
            });
            console.error('[TopMidia] Erro ao enfileirar vídeo promoter:', err);
            const errorMsg = err.response?.data?.error || err.message || 'Erro ao enfileirar vídeos para promoter.';
            Swal.fire({
                title: 'Erro ao Enfileirar',
                text: errorMsg,
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        }
    };

    // Clique no botão Promoter do card de cada música
    const handlePromoterButtonClick = (music) => {
        const isRendering = Boolean(music.has_promoter_job_in_progress || renderingPromoterTrackIds.has(music.id));
        if (isRendering) {
            Swal.fire({
                title: 'Renderização em Andamento',
                text: 'Os vídeos para promoter desta música estão sendo renderizados pelo Worker Local Remotion. Acompanhe o progresso na fila!',
                icon: 'info',
                confirmButtonColor: '#d97706',
            });
            return;
        }

        // Abre diretamente o modal no modo Promoter com opção de download por resolução exatamente como para o compositor
        handleOpenVideoModal(music, 'promoter');
    };

    // Geração em massa de vídeos para promoter para todas as músicas
    const handleGenerateAllPromoterVideos = async () => {
        const result = await Swal.fire({
            title: 'Gerar Vídeos para Todos os Promoters?',
            text: 'Deseja adicionar à fila de renderização todas as 4 resoluções (1:1, 4:5, 9:16, 16:9) somente com legenda e sem fotos/URLs de compositores para todas as músicas que possuem áudio na plataforma?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, Gerar Todos na Fila',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#d97706',
            cancelButtonColor: '#64748b',
        });

        if (!result.isConfirmed) return;

        setIsQueueingAllPromoters(true);
        try {
            const res = await axios.post('/escritorio-virtual/topmidia/queue-all-promoters');
            if (res.data?.success) {
                const totalJobs = res.data.jobs_count || res.data.total_jobs || 0;
                if (typeof res.data?.active_queue_count === 'number') {
                    setQueueCount(res.data.active_queue_count);
                }
                reloadQueueState();

                await Swal.fire({
                    title: 'Fila Criada com Sucesso!',
                    text: res.data.message || `${totalJobs} vídeos para promoter foram adicionados à fila!`,
                    icon: 'success',
                    confirmButtonColor: '#d97706',
                });
            }
        } catch (err) {
            console.error('[TopMidia] Erro ao enfileirar vídeos de todos os promoters:', err);
            const errorMsg = err.response?.data?.error || err.message || 'Erro ao enfileirar vídeos.';
            Swal.fire({
                title: 'Erro ao Enfileirar',
                text: errorMsg,
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setIsQueueingAllPromoters(false);
        }
    };

    // Geração em massa de imagens exclusivas para Promoter (4 resoluções: apenas logomarca da plataforma e nome da música)
    const handleGenerateAllPromoterImages = async () => {
        if (isGeneratingAllPromoterImages) return;

        setIsGeneratingAllPromoterImages(true);
        try {
            const targetRes = await axios.get('/escritorio-virtual/topmidia/promoter-images-targets');
            const allTracks = targetRes.data?.tracks || [];
            const missingTracks = allTracks.filter(t => !t.has_promoter_images);

            if (allTracks.length === 0) {
                setIsGeneratingAllPromoterImages(false);
                await Swal.fire({
                    title: 'Nenhuma Música Encontrada',
                    text: 'Não há músicas elegíveis na plataforma para geração de imagens para promoters.',
                    icon: 'info',
                    confirmButtonColor: '#059669',
                });
                return;
            }

            const hasPartialMissing = missingTracks.length > 0 && missingTracks.length < allTracks.length;
            const confirmResult = await Swal.fire({
                title: 'Gerar Todas as Imagens para Promoter?',
                html: `Serão geradas as <strong>4 resoluções (1:1, 4:5, 9:16 e 16:9)</strong> contendo <strong>apenas a logomarca da plataforma e o nome da música</strong> (sem fotos ou URLs de compositores), incluindo a imagem <strong>1:1</strong> usada automaticamente nas campanhas dos promoters.<br/><br/><span style="font-size:12px;color:#64748b;">Total na plataforma: <b>${allTracks.length}</b> músicas • Pendentes: <b>${missingTracks.length}</b></span>`,
                icon: 'question',
                showCancelButton: true,
                showDenyButton: hasPartialMissing,
                confirmButtonText: `Gerar Todas (${allTracks.length})`,
                denyButtonText: `Apenas Pendentes (${missingTracks.length})`,
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#059669',
                denyButtonColor: '#d97706',
                cancelButtonColor: '#64748b',
            });

            if (!confirmResult.isConfirmed && !confirmResult.isDenied) {
                setIsGeneratingAllPromoterImages(false);
                return;
            }

            const targetTracks = confirmResult.isDenied ? missingTracks : allTracks;
            cancelPromoterImagesRef.current = false;

            setPromoterImagesBatchProgress({
                current: 0,
                total: targetTracks.length,
                currentTitle: 'Carregando recursos gráficos...',
                succeeded: 0,
                failed: 0,
            });

            const sharedLogo = await loadTopMidiaPlatformLogo();
            const fieldMap = {
                '1:1': 'image_1_1',
                '4:5': 'image_4_5',
                '9:16': 'image_9_16',
                '16:9': 'image_16_9',
            };

            let succeeded = 0;
            let failed = 0;

            for (let i = 0; i < targetTracks.length; i++) {
                if (cancelPromoterImagesRef.current) break;

                const track = targetTracks[i];
                setPromoterImagesBatchProgress({
                    current: i + 1,
                    total: targetTracks.length,
                    currentTitle: track.title || `Música #${track.id}`,
                    succeeded,
                    failed,
                });

                try {
                    const blobs = await renderTopMidiaAllPromoterBlobs(track, { logo: sharedLogo });
                    const fd = new FormData();
                    let attached = 0;
                    Object.entries(fieldMap).forEach(([fmt, field]) => {
                        if (blobs[fmt]) {
                            fd.append(field, blobs[fmt], `topmidia_promoter_${track.id}_${fmt.replace(':', '-')}.jpg`);
                            attached++;
                        }
                    });

                    if (attached === 0) {
                        failed++;
                        continue;
                    }

                    const saveRes = await axios.post(
                        `/escritorio-virtual/topmidia/save-promoter-images/${track.id}`,
                        fd,
                        { headers: { 'Content-Type': 'multipart/form-data' } }
                    );

                    if (saveRes.data?.success) {
                        succeeded++;
                    } else {
                        failed++;
                    }
                } catch (trackErr) {
                    console.error(`[TopMidia] Erro ao gerar imagens promoter para música #${track.id}:`, trackErr);
                    failed++;
                }

                setPromoterImagesBatchProgress({
                    current: i + 1,
                    total: targetTracks.length,
                    currentTitle: track.title || `Música #${track.id}`,
                    succeeded,
                    failed,
                });
            }

            const wasCancelled = cancelPromoterImagesRef.current;
            setPromoterImagesBatchProgress(null);
            reloadQueueState();

            await Swal.fire({
                title: wasCancelled ? 'Geração Interrompida' : 'Imagens para Promoter Geradas!',
                text: wasCancelled
                    ? `Processo interrompido: ${succeeded} música(s) concluída(s)${failed > 0 ? ` e ${failed} falha(s)` : ''}.`
                    : `${succeeded} de ${targetTracks.length} música(s) tiveram as 4 imagens exclusivas para Promoter geradas e salvas com sucesso!${failed > 0 ? ` (${failed} falha(s))` : ''}`,
                icon: failed > 0 && succeeded === 0 ? 'error' : (wasCancelled || failed > 0 ? 'warning' : 'success'),
                confirmButtonColor: '#059669',
            });
        } catch (err) {
            setPromoterImagesBatchProgress(null);
            console.error('[TopMidia] Erro ao gerar todas as imagens para promoter:', err);
            const errorMsg = err.response?.data?.error || err.message || 'Erro ao gerar imagens para promoters.';
            Swal.fire({
                title: 'Erro ao Gerar Imagens',
                text: errorMsg,
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setIsGeneratingAllPromoterImages(false);
        }
    };

    // Atualiza configurações salvas em tempo real no estado do Index
    const handleSettingsUpdated = (musicId, newSettings, type = 'image') => {
        setSettingsOverrides(prev => ({
            ...prev,
            [musicId]: {
                ...prev[musicId],
                ...(type === 'video'
                    ? { topmidia_video_settings: newSettings }
                    : { topmidia_settings: newSettings }),
            }
        }));

        if (type === 'image') {
            setSelectedMusicForImage(prev => {
                if (prev && prev.id === musicId) {
                    return {
                        ...prev,
                        topmidia_settings: newSettings,
                    };
                }
                return prev;
            });
        }

        if (type === 'video') {
            setSelectedMusicForVideo(prev => {
                if (prev && prev.id === musicId) {
                    return {
                        ...prev,
                        topmidia_video_settings: newSettings,
                    };
                }
                return prev;
            });
        }
    };

    const handleOpenImageModal = (music, mode = null) => {
        const overrides = settingsOverrides[music.id] || {};
        let currentMusic = {
            ...music,
            ...overrides,
        };
        if (isAdmin && typeof window !== 'undefined') {
            try {
                const raw = localStorage.getItem(`topmidia_state_${music.id}`);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        currentMusic.topmidia_settings = {
                            ...(currentMusic.topmidia_settings || {}),
                            format_states: parsed,
                        };
                    }
                }
            } catch (_) {}
        }
        setImageModalMode(isPromoterOnly ? 'promoter' : (mode || 'composer'));
        setSelectedMusicForImage(currentMusic);
    };

    const handleOpenVideoModal = (music, mode = 'composer') => {
        const overrides = settingsOverrides[music.id] || {};
        let currentMusic = {
            ...music,
            ...overrides,
        };
        if (isAdmin && typeof window !== 'undefined') {
            try {
                const raw = localStorage.getItem(`topmidia_video_state_${music.id}`);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        currentMusic.topmidia_video_settings = {
                            ...(currentMusic.topmidia_video_settings || {}),
                            video_format_states: parsed,
                        };
                    }
                }
            } catch (_) {}
        }
        setVideoModalMode(mode);
        setSelectedMusicForVideo(currentMusic);
    };

    const handleCloseImageModal = () => {
        setSelectedMusicForImage(null);
        setImageModalMode('composer');
        router.reload({
            only: ['musicas', 'mediaStats'],
            preserveScroll: true,
            preserveState: true,
        });
    };

    const handleCloseVideoModal = () => {
        setSelectedMusicForVideo(null);
        setVideoModalMode('composer');
        reloadQueueState();
    };
    const [showQueueModal, setShowQueueModal] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            return params.get('openQueue') === '1';
        }
        return false;
    });

    // Mantém a contagem exibida sempre sincronizada com o valor autoritativo do servidor
    useEffect(() => {
        setQueueCount(activeQueueCount);
    }, [activeQueueCount]);

    // Sincroniza faixas em processamento com os dados vindos do servidor
    useEffect(() => {
        const list = musicas?.data || (Array.isArray(musicas) ? musicas : []);
        if (activeQueueCount === 0) {
            setRenderingTrackIds(new Set());
            setRenderingPromoterTrackIds(new Set());
        } else {
            setRenderingTrackIds(() => {
                const next = new Set();
                list.forEach(m => {
                    if (m.has_video_job_in_progress) {
                        next.add(m.id);
                    }
                });
                return next;
            });
            setRenderingPromoterTrackIds(() => {
                const next = new Set();
                list.forEach(m => {
                    if (m.has_promoter_job_in_progress) {
                        next.add(m.id);
                    }
                });
                return next;
            });
        }
    }, [musicas, activeQueueCount]);

    const handleVideoQueueCreated = (musicId, queueInfo = null) => {
        const isMetaObject = queueInfo && typeof queueInfo === 'object';
        const queueType = isMetaObject ? (queueInfo.type || 'composer') : 'composer';
        const serverActiveCount = isMetaObject ? queueInfo.activeQueueCount : null;

        if (queueType === 'promoter') {
            setRenderingPromoterTrackIds(prev => new Set(prev).add(musicId));
        } else {
            setRenderingTrackIds(prev => new Set(prev).add(musicId));
        }

        if (typeof serverActiveCount === 'number') {
            setQueueCount(serverActiveCount);
        }

        reloadQueueState();
    };

    // Polling automático enquanto houver vídeos sendo renderizados na fila
    useEffect(() => {
        const hasJobs = queueCount > 0 || activePromoterQueueCount > 0 || renderingTrackIds.size > 0 || renderingPromoterTrackIds.size > 0;
        if (!hasJobs) return;

        const interval = setInterval(() => {
            reloadQueueState();
        }, 4000);

        return () => clearInterval(interval);
    }, [queueCount, activePromoterQueueCount, renderingTrackIds.size, renderingPromoterTrackIds.size]);

    // Executa busca com debounce ou ao submeter filtros
    const handleFilterChange = (key, value) => {
        const newFilters = { ...filter, [key]: value };
        setFilter(newFilters);

        const params = new URLSearchParams();
        Object.keys(newFilters).forEach(k => {
            if (newFilters[k]) params.set(k, newFilters[k]);
        });

        router.get('/escritorio-virtual/topmidia', Object.fromEntries(params.entries()), {
            preserveState: true,
            replace: true,
        });
    };

    const handleClearFilters = () => {
        setFilter({ q: '', category: '', composer: '', status: '', media_status: '' });
        router.get('/escritorio-virtual/topmidia', {}, { preserveState: true, replace: true });
    };

    const musicList = musicas?.data || (Array.isArray(musicas) ? musicas : []);

    return (
        <AuthenticatedLayout user={user} header="TopMídia" toolSlug="topmidia">
            <Head title="TopMídia • Gerador de Mídias Sociais" />

            <div className="space-y-6">
                
                {/* Banner de Boas-Vindas e Apresentação do Recurso */}
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-purple-950 p-6 sm:p-8 text-white shadow-xl border border-indigo-500/20">
                    <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
                    <div className="relative z-10 space-y-5">
                        {/* Linha 1: Badges, Título e Descrição */}
                        <div className="space-y-2 max-w-4xl">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-3 py-1 rounded-full bg-indigo-500/30 text-indigo-300 text-xs font-black uppercase tracking-wider border border-indigo-400/30 shadow-sm">
                                    Ferramentas • TopMídia
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-400/30">
                                    {isPromoterOnly ? 'Área de Download' : 'Painel de Criação'}
                                </span>
                                {isPromoterOnly && activePromoterQueueCount > 0 && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-bold border border-amber-400/40 animate-pulse">
                                        <i className="fas fa-spinner fa-spin text-[10px]"></i>
                                        <span>Gerando vídeos promocionais</span>
                                    </span>
                                )}
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                                {isPromoterOnly ? 'Divulgue as Músicas da Plataforma nas Redes Sociais' : 'Impulsione Suas Músicas nas Redes Sociais'}
                            </h1>
                            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                                {isPromoterOnly
                                    ? 'Baixe as artes e vídeos oficiais das músicas diagramadas para divulgar nas suas redes sociais, feed e stories do Instagram, TikTok e WhatsApp.'
                                    : 'Crie artes e vídeos profissionais para o Feed e Stories do Instagram, TikTok e WhatsApp em poucos segundos. Selecione uma música abaixo e clique em Gerar Imagens ou Gerar Vídeo.'}
                            </p>
                        </div>

                        {/* Linha 2: Botões de Ação na Linha de Baixo */}
                        <div className="pt-3 border-t border-indigo-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 flex-wrap">
                                {showBulkPromoterButtons && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={handleGenerateAllPromoterImages}
                                            disabled={isGeneratingAllPromoterImages}
                                            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border border-emerald-400/50 text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/40 active:scale-95 disabled:opacity-50"
                                            title="Gerar imagens exclusivas para promoters (4 resoluções, apenas logomarca da plataforma e nome da música) para todas as músicas"
                                        >
                                            <i className={`fas ${isGeneratingAllPromoterImages ? 'fa-spinner fa-spin' : 'fa-images'} text-emerald-200`}></i>
                                            <span>{isGeneratingAllPromoterImages ? 'Gerando Imagens...' : 'Gerar Todas as Imagens para Promoter'}</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleGenerateAllPromoterVideos}
                                            disabled={isQueueingAllPromoters}
                                            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 border border-amber-400/50 text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-orange-950/40 active:scale-95 disabled:opacity-50"
                                            title="Enfileirar geração de vídeos para promoters (4 resoluções) para todas as músicas da plataforma"
                                        >
                                            <i className={`fas ${isQueueingAllPromoters ? 'fa-spinner fa-spin' : 'fa-bullhorn'} text-amber-200`}></i>
                                            <span>{isQueueingAllPromoters ? 'Enfileirando...' : 'Gerar Todos os Vídeos para Promoters'}</span>
                                        </button>
                                    </>
                                )}

                                {!isPromoterOnly && (
                                    <button
                                        type="button"
                                        onClick={() => setShowQueueModal(true)}
                                        className="px-4 py-2.5 rounded-2xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-400/40 text-purple-200 hover:text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-950/40"
                                    >
                                        <i className="fas fa-list-check text-purple-300"></i>
                                        <span>Monitorar Fila de Vídeos</span>
                                        {queueCount > 0 && (
                                            <span className="flex items-center gap-1 text-[10px] bg-purple-500 text-white px-2 py-0.5 rounded-full font-black animate-pulse">
                                                {queueCount}
                                            </span>
                                        )}
                                    </button>
                                )}
                            </div>

                            <div className="flex bg-slate-800/80 p-1.5 rounded-2xl border border-slate-700/80 shadow-inner self-start sm:self-auto shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                                        viewMode === 'list'
                                            ? 'bg-indigo-600 text-white shadow-md'
                                            : 'text-slate-400 hover:text-white'
                                    }`}
                                    title="Modo Lista"
                                >
                                    <i className="fas fa-list"></i>
                                    <span className="hidden sm:inline">Lista</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                                        viewMode === 'grid'
                                            ? 'bg-indigo-600 text-white shadow-md'
                                            : 'text-slate-400 hover:text-white'
                                    }`}
                                    title="Modo Grade"
                                >
                                    <i className="fas fa-grid-2"></i>
                                    <span className="hidden sm:inline">Grade</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Barra de Filtros e Pesquisa */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5 space-y-4">
                    {/* Chips Rápidos de Status das Mídias (ocultos para Promoter, que só visualiza mídias prontas ou em geração) */}
                    {!isPromoterOnly && mediaStats && (
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
                            <span className="text-slate-400 font-bold text-[11px] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1.5">
                                <i className="fas fa-layer-group text-indigo-500"></i> Status de Mídia:
                            </span>
                            <button
                                type="button"
                                onClick={() => handleFilterChange('media_status', '')}
                                className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 border text-xs cursor-pointer ${
                                    !filter.media_status
                                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                        : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                            >
                                <span>Todas</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                                    !filter.media_status ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                                }`}>
                                    {mediaStats.total}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleFilterChange('media_status', 'missing_any')}
                                className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 border text-xs cursor-pointer ${
                                    filter.media_status === 'missing_any'
                                        ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                                        : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                                }`}
                                title="Músicas que ainda não geraram imagens ou vídeos"
                            >
                                <i className="fas fa-triangle-exclamation text-xs text-amber-500"></i>
                                <span>Sem Imagem ou Vídeo</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                                    filter.media_status === 'missing_any' ? 'bg-white/25 text-white' : 'bg-amber-200/80 text-amber-900'
                                }`}>
                                    {mediaStats.missing_any}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleFilterChange('media_status', 'missing_images')}
                                className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 border text-xs cursor-pointer ${
                                    filter.media_status === 'missing_images'
                                        ? 'bg-amber-700 text-white border-amber-700 shadow-sm'
                                        : 'bg-white hover:bg-amber-50 text-amber-800 border-amber-300'
                                }`}
                                title="Músicas sem imagens diagramadas"
                            >
                                <i className="fas fa-image text-xs text-amber-500"></i>
                                <span>Sem Imagens</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                                    filter.media_status === 'missing_images' ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-900'
                                }`}>
                                    {mediaStats.missing_images}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleFilterChange('media_status', 'missing_videos')}
                                className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 border text-xs cursor-pointer ${
                                    filter.media_status === 'missing_videos'
                                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                                        : 'bg-white hover:bg-rose-50 text-rose-800 border-rose-300'
                                }`}
                                title="Músicas sem vídeos gerados"
                            >
                                <i className="fas fa-video-slash text-xs text-rose-500"></i>
                                <span>Sem Vídeos</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                                    filter.media_status === 'missing_videos' ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-900'
                                }`}>
                                    {mediaStats.missing_videos}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleFilterChange('media_status', 'complete')}
                                className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 border text-xs cursor-pointer ${
                                    filter.media_status === 'complete'
                                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                        : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}
                                title="Músicas com todas as mídias prontas"
                            >
                                <i className="fas fa-circle-check text-xs text-emerald-500"></i>
                                <span>Mídias Completas</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                                    filter.media_status === 'complete' ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                    {mediaStats.complete}
                                </span>
                            </button>
                        </div>
                    )}

                    <div className={`grid grid-cols-1 sm:grid-cols-2 ${isPromoterOnly ? 'lg:grid-cols-3' : 'lg:grid-cols-5 pt-2 border-t border-slate-100'} gap-3.5`}>
                        
                        {/* Busca por Título */}
                        <div className="relative">
                            <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                            <input
                                type="text"
                                value={filter.q}
                                onChange={(e) => handleFilterChange('q', e.target.value)}
                                placeholder="Buscar por título ou autor..."
                                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                            />
                        </div>

                        {/* Filtro por Gênero / Categoria */}
                        <div>
                            <select
                                value={filter.category}
                                onChange={(e) => handleFilterChange('category', e.target.value)}
                                className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                            >
                                <option value="">Todos os Gêneros</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro por Status da Obra (apenas Admin / Compositor) */}
                        {!isPromoterOnly && (
                            <div>
                                <select
                                    value={filter.status}
                                    onChange={(e) => handleFilterChange('status', e.target.value)}
                                    className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                                >
                                    <option value="">Todos os Status</option>
                                    <option value="published">Publicadas</option>
                                    <option value="in_analysis">Em Análise</option>
                                    <option value="pending">Pendentes</option>
                                </select>
                            </div>
                        )}

                        {/* Filtro por Status da Mídia (apenas Admin / Compositor) */}
                        {!isPromoterOnly && (
                            <div>
                                <select
                                    value={filter.media_status}
                                    onChange={(e) => handleFilterChange('media_status', e.target.value)}
                                    className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white font-medium text-slate-700"
                                >
                                    <option value="">Todas as Mídias</option>
                                    <option value="missing_any">⚠️ Sem Imagem ou Vídeo</option>
                                    <option value="missing_images">🖼️ Sem Imagens</option>
                                    <option value="missing_videos">🎥 Sem Vídeos</option>
                                    <option value="missing_both">❌ Sem Nenhuma Mídia</option>
                                    <option value="has_images">✓ Com Imagens Geradas</option>
                                    <option value="has_videos">✓ Com Vídeos Gerados</option>
                                    <option value="complete">✨ Mídias Completas</option>
                                </select>
                            </div>
                        )}

                        {/* Botão Limpar Filtros */}
                        <div className="flex items-center gap-2">
                            {(filter.q || filter.category || filter.composer || filter.status || filter.media_status) && (
                                <button
                                    type="button"
                                    onClick={handleClearFilters}
                                    className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <i className="fas fa-filter-circle-xmark text-xs"></i>
                                    <span>Limpar Filtros</span>
                                </button>
                            )}
                        </div>

                    </div>
                </div>

                {/* Listagem de Músicas */}
                {musicList.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto text-2xl ${isPromoterOnly && activePromoterQueueCount > 0 ? 'bg-amber-50 text-amber-500' : 'bg-indigo-50 text-indigo-500'}`}>
                            <i className={`fas ${isPromoterOnly && activePromoterQueueCount > 0 ? 'fa-spinner fa-spin' : 'fa-compact-disc'}`}></i>
                        </div>
                        {isPromoterOnly && activePromoterQueueCount > 0 ? (
                            <>
                                <div>
                                    <span className="inline-flex items-center gap-2 text-xs font-bold px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-300 animate-pulse">
                                        <i className="fas fa-spinner fa-spin text-amber-500"></i>
                                        <span>Gerando vídeos promocionais</span>
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 max-w-md mx-auto">
                                    Os materiais promocionais estão sendo processados neste momento. Assim que forem finalizados, as músicas aparecerão automaticamente aqui para download.
                                </p>
                            </>
                        ) : (
                            <>
                                <h3 className="text-base font-bold text-slate-800">
                                    Nenhuma música encontrada
                                </h3>
                                <p className="text-xs text-slate-500 max-w-md mx-auto">
                                    {isPromoterOnly
                                        ? 'No momento ainda não há músicas com imagens e vídeos promocionais liberados para download.'
                                        : 'Não encontramos obras com os filtros selecionados. Tente limpar os filtros para visualizar todas as músicas disponíveis para geração de mídia.'}
                                </p>
                            </>
                        )}
                    </div>
                ) : viewMode === 'list' ? (
                    /* MODO LISTA */
                    <div className="space-y-3">
                        {musicList.map((music) => {
                            const statusInfo = STATUS_LABELS[music.status] || { label: music.status, color: 'bg-slate-100 text-slate-600' };
                            const composersText = formatComposers(music.enriched_composers || music.composers);
                            const hasImageAssets = checkHasImageAssets(music);
                            const hasVideoAssets = checkHasVideoAssets(music);
                            const isVideoRendering = Boolean(music.has_video_job_in_progress || renderingTrackIds.has(music.id));
                            const isPromoterRendering = Boolean(music.has_promoter_job_in_progress || renderingPromoterTrackIds.has(music.id));
                            const hasPromoterVideo = Boolean(checkHasPromoterVideo(music) && !isPromoterRendering);
                            const hasPromoterOk = music.has_promoter_ok !== undefined
                                ? Boolean(music.has_promoter_ok && !isPromoterRendering)
                                : Boolean(hasImageAssets && hasPromoterVideo);
                            const isMissingImages = !hasImageAssets;
                            const isMissingVideos = !hasVideoAssets && !isVideoRendering;
                            const isMissingBoth = isMissingImages && isMissingVideos;
                            const isMissingAny = isMissingImages || isMissingVideos;

                            return (
                                <div
                                    key={music.id}
                                    className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group ${
                                        isPromoterOnly
                                            ? (hasPromoterOk
                                                ? 'border-slate-200/90 border-l-4 border-l-emerald-500 hover:border-emerald-300'
                                                : 'border-slate-200/90 border-l-4 border-l-amber-400 hover:border-amber-300')
                                            : isMissingBoth
                                                ? 'border-slate-200/90 border-l-4 border-l-amber-500 hover:border-amber-300'
                                                : isMissingAny
                                                    ? 'border-slate-200/90 border-l-4 border-l-amber-400 hover:border-indigo-200'
                                                    : 'border-slate-200/90 border-l-4 border-l-emerald-500 hover:border-emerald-300'
                                    }`}
                                >
                                    {/* Capa e Dados da Obra */}
                                    <div className="flex items-center gap-4 min-w-0 flex-1">
                                        <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden flex-shrink-0 bg-slate-100 border border-slate-200/80 shadow-xs">
                                            {music.cover_image ? (
                                                <MusicCoverImage
                                                    track={music}
                                                    alt={music.title}
                                                    className="w-full h-full object-cover"
                                                    sizes="64px"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-indigo-50 text-indigo-400">
                                                    <i className="fas fa-music text-xl"></i>
                                                </div>
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h3 className="font-black text-slate-900 text-sm sm:text-base truncate">
                                                    {music.title || 'Sem título'}
                                                </h3>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusInfo.color}`}>
                                                    {statusInfo.label}
                                                </span>

                                                {/* Badges de Status de Imagem */}
                                                {hasImageAssets ? (
                                                    <span
                                                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                        title="Imagens diagramadas e geradas com sucesso"
                                                    >
                                                        <i className="fas fa-image text-emerald-500"></i>
                                                        <span>Imagens Geradas</span>
                                                    </span>
                                                ) : !isPromoterOnly ? (
                                                    <span
                                                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs"
                                                        title="Esta música ainda não possui imagens para redes sociais geradas"
                                                    >
                                                        <i className="fas fa-triangle-exclamation text-amber-500"></i>
                                                        <span>Sem Imagens</span>
                                                    </span>
                                                ) : null}

                                                {/* Badges de Status de Vídeo do Compositor (ocultos para Promoter) */}
                                                {!isPromoterOnly && (
                                                    isVideoRendering ? (
                                                        <span
                                                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 animate-pulse"
                                                            title="Vídeo em fila ou processamento de render"
                                                        >
                                                            <i className="fas fa-spinner fa-spin text-purple-500"></i>
                                                            <span>Renderizando Vídeo...</span>
                                                        </span>
                                                    ) : hasVideoAssets ? (
                                                        <span
                                                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200"
                                                            title="Vídeo promocional gerado e pronto"
                                                        >
                                                            <i className="fas fa-video text-purple-500"></i>
                                                            <span>Vídeo Gerado</span>
                                                        </span>
                                                    ) : (
                                                        <span
                                                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-300 shadow-2xs"
                                                            title="Esta música ainda não possui vídeo promocional gerado"
                                                        >
                                                            <i className="fas fa-video-slash text-rose-500"></i>
                                                            <span>Sem Vídeo</span>
                                                        </span>
                                                    )
                                                )}

                                                {/* Badges de Status Promoter */}
                                                {isAdmin && music.has_promoter_images && (
                                                    <span
                                                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200"
                                                        title="4 resoluções de imagens exclusivas para Promoter geradas e prontas"
                                                    >
                                                        <i className="fas fa-images text-teal-500"></i>
                                                        <span>Imagens Promoter</span>
                                                    </span>
                                                )}

                                                {isPromoterRendering ? (
                                                    <span
                                                        className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-300 animate-pulse"
                                                        title="Vídeos promocionais em processamento na fila de renderização"
                                                    >
                                                        <i className="fas fa-spinner fa-spin text-amber-500"></i>
                                                        <span>Gerando vídeos promocionais</span>
                                                    </span>
                                                ) : hasPromoterOk ? (
                                                    <span
                                                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200"
                                                        title="Imagens e vídeos promocionais (4 resoluções sem fotos e URLs) gerados e prontos"
                                                    >
                                                        <i className="fas fa-bullhorn text-amber-500"></i>
                                                        <span>Promoter OK</span>
                                                    </span>
                                                ) : null}
                                            </div>

                                            <p className="text-xs text-slate-500 font-medium mt-0.5 truncate flex items-center gap-1.5">
                                                <i className="fas fa-user-pen text-slate-400 text-[10px]"></i>
                                                <span>{composersText}</span>
                                            </p>

                                            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400 font-medium flex-wrap">
                                                {music.category?.name && (
                                                    <span className="flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md text-slate-600 font-bold">
                                                        <i className="fas fa-tag text-[9px]"></i>
                                                        {music.category.name}
                                                    </span>
                                                )}
                                                {music.duration && (
                                                    <span>
                                                        <i className="fas fa-clock mr-1 text-slate-300"></i>
                                                        {music.duration}
                                                    </span>
                                                )}
                                                {!isPromoterOnly && isMissingBoth && (
                                                    <span className="text-[10px] font-bold text-amber-600 flex items-center gap-1">
                                                        <i className="fas fa-circle-exclamation text-[10px]"></i>
                                                        Mídias pendentes
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Botões de Ação */}
                                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center flex-wrap justify-end">
                                        {/* Botão 1: Imagens Promocionais */}
                                        {canManageMedia ? (
                                            <button
                                                type="button"
                                                onClick={() => handleOpenImageModal(music)}
                                                className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md ${
                                                    hasImageAssets
                                                        ? 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white shadow-emerald-600/20'
                                                        : 'bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white shadow-indigo-600/20 ring-2 ring-amber-400/70 ring-offset-1'
                                                }`}
                                                title={hasImageAssets ? "Baixar ou editar imagens promocionais em alta resolução" : "Atenção: imagens ainda não geradas para esta música"}
                                            >
                                                <i className={`fas ${hasImageAssets ? 'fa-cloud-arrow-down' : 'fa-wand-magic-sparkles'} text-sm`}></i>
                                                <span>{hasImageAssets ? 'Baixar Imagens Promocionais' : 'Gerar Imagens'}</span>
                                                {!hasImageAssets && (
                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-normal bg-amber-400 text-slate-900 leading-none">
                                                        Pendente
                                                    </span>
                                                )}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={!hasImageAssets}
                                                onClick={() => hasImageAssets && handleOpenImageModal(music)}
                                                className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all ${
                                                    hasImageAssets
                                                        ? 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 active:scale-95 text-white shadow-md shadow-emerald-600/20 cursor-pointer'
                                                        : 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60'
                                                }`}
                                                title={hasImageAssets ? "Baixar imagens promocionais em alta resolução" : "Artes ainda não geradas para esta música"}
                                            >
                                                <i className={`fas ${hasImageAssets ? 'fa-cloud-arrow-down' : 'fa-lock'} text-sm`}></i>
                                                <span>{hasImageAssets ? 'Baixar Imagens Promocionais' : 'Imagens Indisponíveis'}</span>
                                            </button>
                                        )}

                                        {/* Botão 2: Vídeo do Compositor (Púrpura original • Oculto para o perfil Promoter) */}
                                        {!isPromoterOnly && (
                                            canManageMedia ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenVideoModal(music)}
                                                    className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md ${
                                                        hasVideoAssets
                                                            ? 'bg-gradient-to-r from-purple-700 to-fuchsia-800 hover:from-purple-600 hover:to-fuchsia-700 text-white shadow-purple-700/20'
                                                            : isVideoRendering
                                                                ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white animate-pulse shadow-sky-600/20'
                                                                : 'bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white shadow-purple-600/20 ring-2 ring-rose-400/70 ring-offset-1'
                                                    }`}
                                                    title={hasVideoAssets ? "Visualizar, editar ou baixar vídeo promocional" : isVideoRendering ? "Vídeo sendo renderizado" : "Atenção: vídeo ainda não gerado para esta música"}
                                                >
                                                    <i className={`fas ${hasVideoAssets ? 'fa-circle-play' : isVideoRendering ? 'fa-spinner fa-spin' : 'fa-video'} text-sm`}></i>
                                                    <span>{hasVideoAssets ? 'Baixar Vídeo Promocional' : isVideoRendering ? 'Processando...' : 'Gerar Vídeo'}</span>
                                                    {!hasVideoAssets && !isVideoRendering && (
                                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-normal bg-rose-400 text-white leading-none">
                                                            Pendente
                                                        </span>
                                                    )}
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={!hasVideoAssets}
                                                    onClick={() => hasVideoAssets && handleOpenVideoModal(music)}
                                                    className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all ${
                                                        hasVideoAssets
                                                            ? 'bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 active:scale-95 text-white shadow-md shadow-purple-600/20 cursor-pointer'
                                                            : 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60'
                                                    }`}
                                                    title={hasVideoAssets ? "Visualizar e baixar vídeo promocional" : "Vídeo promocional ainda não gerado"}
                                                >
                                                    <i className={`fas ${hasVideoAssets ? 'fa-circle-play' : 'fa-lock'} text-sm`}></i>
                                                    <span>{hasVideoAssets ? 'Baixar Vídeo Promocional' : 'Vídeo Indisponível'}</span>
                                                </button>
                                            )
                                        )}

                                        {/* Botão 3: Vídeo Promoter (Visível para Promoter como "Baixar Vídeo Promocional" e para Admin como gestão Promoter) */}
                                        {(isPromoterOnly || isAdmin) && (
                                            <button
                                                type="button"
                                                disabled={isPromoterRendering || (isPromoterOnly && !hasPromoterVideo)}
                                                onClick={() => handlePromoterButtonClick(music)}
                                                className={`px-3.5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all active:scale-95 shadow-md ${
                                                    isPromoterRendering
                                                        ? 'bg-amber-600/80 text-white animate-pulse shadow-amber-600/20 cursor-wait'
                                                        : hasPromoterVideo
                                                            ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-amber-600/20 cursor-pointer'
                                                            : isPromoterOnly
                                                                ? 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60 shadow-none'
                                                                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white shadow-amber-500/20 ring-2 ring-amber-300/60 ring-offset-1 cursor-pointer'
                                                }`}
                                                title={
                                                    isPromoterOnly
                                                        ? (isPromoterRendering ? 'Gerando vídeos promocionais...' : 'Baixar vídeo promocional nas 4 resoluções')
                                                        : (hasPromoterOk ? 'Vídeo promoter pronto nas 4 resoluções - clique para baixar ou regerar' : isPromoterRendering ? 'Vídeos promocionais em processamento' : 'Gerar vídeos para promoter (4 resoluções sem fotos e URLs dos compositores)')
                                                }
                                            >
                                                <i className={`fas ${isPromoterRendering ? 'fa-spinner fa-spin' : (isPromoterOnly ? 'fa-circle-play' : 'fa-bullhorn')} text-sm`}></i>
                                                <span>
                                                    {isPromoterRendering
                                                        ? 'Gerando...'
                                                        : isPromoterOnly
                                                            ? 'Baixar Vídeo Promocional'
                                                            : (hasPromoterOk ? 'Promoter (OK)' : 'Vídeo Promoter')}
                                                </span>
                                                {isAdmin && !hasPromoterOk && !isPromoterRendering && (
                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-normal bg-white/20 text-white leading-none">
                                                        Novo
                                                    </span>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    /* MODO GRADE (CARDS) */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {musicList.map((music) => {
                            const statusInfo = STATUS_LABELS[music.status] || { label: music.status, color: 'bg-slate-100 text-slate-600' };
                            const composersText = formatComposers(music.enriched_composers || music.composers);
                            const hasImageAssets = checkHasImageAssets(music);
                            const hasVideoAssets = checkHasVideoAssets(music);
                            const isVideoRendering = Boolean(music.has_video_job_in_progress || renderingTrackIds.has(music.id));
                            const isPromoterRendering = Boolean(music.has_promoter_job_in_progress || renderingPromoterTrackIds.has(music.id));
                            const hasPromoterVideo = Boolean(checkHasPromoterVideo(music) && !isPromoterRendering);
                            const hasPromoterOk = music.has_promoter_ok !== undefined
                                ? Boolean(music.has_promoter_ok && !isPromoterRendering)
                                : Boolean(hasImageAssets && hasPromoterVideo);
                            const isMissingImages = !hasImageAssets;
                            const isMissingVideos = !hasVideoAssets && !isVideoRendering;
                            const isMissingBoth = isMissingImages && isMissingVideos;
                            const isMissingAny = isMissingImages || isMissingVideos;

                            return (
                                <div
                                    key={music.id}
                                    className={`bg-white rounded-3xl border overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col group ${
                                        isPromoterOnly
                                            ? 'border-slate-200/90'
                                            : isMissingBoth
                                                ? 'border-slate-200/90 ring-1 ring-amber-300'
                                                : isMissingAny
                                                    ? 'border-slate-200/90 ring-1 ring-amber-200'
                                                    : 'border-slate-200/90'
                                    }`}
                                >
                                    {/* Capa do Card */}
                                    <div className="relative aspect-video w-full overflow-hidden bg-slate-900 flex items-center justify-center">
                                        {music.cover_image ? (
                                            <MusicCoverImage
                                                track={music}
                                                alt={music.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-900 to-purple-900 text-indigo-300 text-3xl">
                                                <i className="fas fa-music"></i>
                                            </div>
                                        )}

                                        <div className="absolute top-3 right-3 flex items-center gap-1.5 flex-wrap justify-end">
                                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-md backdrop-blur-md ${statusInfo.color}`}>
                                                {statusInfo.label}
                                            </span>
                                        </div>

                                        {music.category?.name && (
                                            <div className="absolute bottom-3 left-3">
                                                <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-black/60 text-white backdrop-blur-sm border border-white/20">
                                                    {music.category.name}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Informações */}
                                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                                        <div>
                                            <h3 className="font-black text-slate-900 text-base line-clamp-1">
                                                {music.title || 'Sem título'}
                                            </h3>
                                            <p className="text-xs text-slate-500 font-medium mt-1 line-clamp-1">
                                                <i className="fas fa-user-pen mr-1 text-slate-400"></i>
                                                {composersText}
                                            </p>

                                            {/* Status de Mídia na Grade */}
                                            <div className="flex items-center gap-1.5 flex-wrap pt-2.5">
                                                {hasImageAssets ? (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                                        <i className="fas fa-image text-emerald-500"></i> Imagens Geradas
                                                    </span>
                                                ) : !isPromoterOnly ? (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 flex items-center gap-1">
                                                        <i className="fas fa-triangle-exclamation text-amber-500"></i> Sem Imagens
                                                    </span>
                                                ) : null}

                                                {!isPromoterOnly && (
                                                    isVideoRendering ? (
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1 animate-pulse">
                                                            <i className="fas fa-spinner fa-spin text-purple-500"></i> Renderizando
                                                        </span>
                                                    ) : hasVideoAssets ? (
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                                                            <i className="fas fa-video text-purple-500"></i> Vídeo OK
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-300 flex items-center gap-1">
                                                            <i className="fas fa-video-slash text-rose-500"></i> Sem Vídeo
                                                        </span>
                                                    )
                                                )}

                                                {isAdmin && music.has_promoter_images && (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1">
                                                        <i className="fas fa-images text-teal-500"></i> Imagens Promoter
                                                    </span>
                                                )}

                                                {isPromoterRendering ? (
                                                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-300 flex items-center gap-1.5 animate-pulse">
                                                        <i className="fas fa-spinner fa-spin text-amber-500"></i> Gerando vídeos promocionais
                                                    </span>
                                                ) : hasPromoterOk ? (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                                                        <i className="fas fa-bullhorn text-amber-500"></i> Promoter OK
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>

                                        {/* Botões de Ação na Grade */}
                                        <div className="space-y-2 pt-2 border-t border-slate-100">
                                            {/* Botão 1: Imagens Promocionais */}
                                            {canManageMedia ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenImageModal(music)}
                                                    className={`w-full py-2.5 px-3 rounded-xl font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer ${
                                                        hasImageAssets
                                                            ? 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white shadow-emerald-600/20'
                                                            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20 ring-2 ring-amber-400/70'
                                                    }`}
                                                    title={hasImageAssets ? "Baixar ou editar imagens promocionais" : "Gerar imagens (pendente)"}
                                                >
                                                    <i className={`fas ${hasImageAssets ? 'fa-cloud-arrow-down' : 'fa-wand-magic-sparkles'} text-xs`}></i>
                                                    <span>{hasImageAssets ? 'Baixar Imagens Promocionais' : 'Gerar Imagens'}</span>
                                                    {!hasImageAssets && (
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-300"></span>
                                                    )}
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={!hasImageAssets}
                                                    onClick={() => hasImageAssets && handleOpenImageModal(music)}
                                                    className={`w-full py-2.5 px-3 rounded-xl font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                                                        hasImageAssets
                                                            ? 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 active:scale-95 text-white shadow-md shadow-emerald-600/20 cursor-pointer'
                                                            : 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60'
                                                    }`}
                                                    title={hasImageAssets ? "Baixar imagens promocionais" : "Artes ainda não geradas"}
                                                >
                                                    <i className={`fas ${hasImageAssets ? 'fa-cloud-arrow-down' : 'fa-lock'} text-xs`}></i>
                                                    <span>{hasImageAssets ? 'Baixar Imagens Promocionais' : 'Imagens Indisponíveis'}</span>
                                                </button>
                                            )}

                                            {/* Botão 2: Vídeo do Compositor (Púrpura original • Oculto para o perfil Promoter) */}
                                            {!isPromoterOnly && (
                                                canManageMedia ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenVideoModal(music)}
                                                        className={`w-full py-2.5 px-3 rounded-xl font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer ${
                                                            hasVideoAssets
                                                                ? 'bg-gradient-to-r from-purple-700 to-fuchsia-800 hover:from-purple-600 hover:to-fuchsia-700 text-white shadow-purple-700/20'
                                                                : isVideoRendering
                                                                    ? 'bg-sky-600 text-white animate-pulse'
                                                                    : 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-600/20 ring-2 ring-rose-400/70'
                                                        }`}
                                                        title={hasVideoAssets ? "Visualizar, editar ou baixar vídeo promocional" : isVideoRendering ? "Processando vídeo" : "Gerar vídeo (pendente)"}
                                                    >
                                                        <i className={`fas ${hasVideoAssets ? 'fa-circle-play' : isVideoRendering ? 'fa-spinner fa-spin' : 'fa-video'} text-xs`}></i>
                                                        <span>{hasVideoAssets ? 'Baixar Vídeo Promocional' : isVideoRendering ? 'Processando...' : 'Gerar Vídeo'}</span>
                                                        {!hasVideoAssets && !isVideoRendering && (
                                                            <span className="w-1.5 h-1.5 rounded-full bg-rose-300"></span>
                                                        )}
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={!hasVideoAssets}
                                                        onClick={() => hasVideoAssets && handleOpenVideoModal(music)}
                                                        className={`w-full py-2.5 px-3 rounded-xl font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                                                            hasVideoAssets
                                                                ? 'bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 active:scale-95 text-white shadow-md shadow-purple-600/20 cursor-pointer'
                                                                : 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60'
                                                        }`}
                                                        title={hasVideoAssets ? "Visualizar e baixar vídeo promocional" : "Vídeo ainda não gerado"}
                                                    >
                                                        <i className={`fas ${hasVideoAssets ? 'fa-circle-play' : 'fa-lock'} text-xs`}></i>
                                                        <span>{hasVideoAssets ? 'Baixar Vídeo Promocional' : 'Vídeo Indisponível'}</span>
                                                    </button>
                                                )
                                            )}

                                            {/* Botão 3: Vídeo Promoter (Para Promoter como "Baixar Vídeo Promocional" e para Admin como gestão Promoter) */}
                                            {(isPromoterOnly || isAdmin) && (
                                                <button
                                                    type="button"
                                                    disabled={isPromoterRendering || (isPromoterOnly && !hasPromoterVideo)}
                                                    onClick={() => handlePromoterButtonClick(music)}
                                                    className={`w-full py-2.5 px-3 rounded-xl font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 ${
                                                        isPromoterRendering
                                                            ? 'bg-amber-600/80 text-white animate-pulse shadow-amber-600/20 cursor-wait'
                                                            : hasPromoterVideo
                                                                ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-amber-600/20 cursor-pointer'
                                                                : isPromoterOnly
                                                                    ? 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60 shadow-none'
                                                                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white shadow-amber-500/20 ring-1 ring-amber-300 cursor-pointer'
                                                    }`}
                                                    title={
                                                        isPromoterOnly
                                                            ? (isPromoterRendering ? 'Gerando vídeos promocionais...' : 'Baixar vídeo promocional nas 4 resoluções')
                                                            : (hasPromoterOk ? 'Vídeos para promoter prontos nas 4 resoluções - clique para baixar ou regerar' : isPromoterRendering ? 'Vídeos promocionais em processamento' : 'Gerar vídeos para promoter (4 resoluções sem fotos e URLs dos compositores)')
                                                    }
                                                >
                                                    <i className={`fas ${isPromoterRendering ? 'fa-spinner fa-spin' : (isPromoterOnly ? 'fa-circle-play' : 'fa-bullhorn')} text-xs`}></i>
                                                    <span>
                                                        {isPromoterRendering
                                                            ? 'Gerando...'
                                                            : isPromoterOnly
                                                                ? 'Baixar Vídeo Promocional'
                                                                : (hasPromoterOk ? 'Promoter (OK)' : 'Vídeo Promoter')}
                                                    </span>
                                                    {isAdmin && !hasPromoterOk && !isPromoterRendering && (
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-200"></span>
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Paginação */}
                {musicas?.links && musicas.links.length > 3 && (
                    <div className="pt-4">
                        <Pagination links={musicas.links} />
                    </div>
                )}

            </div>

            {/* Modal de Geração de Imagens */}
            <GenerateImageModal
                isOpen={!!selectedMusicForImage}
                onClose={handleCloseImageModal}
                music={selectedMusicForImage}
                isAdmin={isAdmin}
                isCompositor={isCompositorProfile}
                isPromoter={isPromoterOnly}
                initialMode={imageModalMode}
                hasGeneratedImages={selectedMusicForImage ? checkHasImageAssets(selectedMusicForImage) : false}
                currentUser={user}
                onSettingsUpdated={handleSettingsUpdated}
                onPromoterImagesUpdated={() => reloadQueueState()}
            />

            {/* Modal de Geração de Vídeo */}
            <GenerateVideoModal
                isOpen={!!selectedMusicForVideo}
                onClose={handleCloseVideoModal}
                onQueueCreated={handleVideoQueueCreated}
                music={selectedMusicForVideo}
                isAdmin={isAdmin}
                hasGeneratedVideos={selectedMusicForVideo ? checkHasVideoAssets(selectedMusicForVideo) : false}
                currentUser={user}
                initialMode={videoModalMode}
                onSettingsUpdated={handleSettingsUpdated}
            />

            {/* Modal de Monitoramento da Fila de Vídeos Remotion */}
            <VideoQueueMonitoringModal
                isOpen={showQueueModal}
                isAdmin={isAdmin}
                onClose={() => {
                    setShowQueueModal(false);
                    reloadQueueState();
                }}
                onActiveQueueCountChange={handleActiveQueueCountChange}
                onQueueUpdated={() => {
                    setRenderingTrackIds(new Set());
                    setRenderingPromoterTrackIds(new Set());
                    reloadQueueState();
                }}
            />

            {/* Modal de Progresso em Lote: Gerar Todas as Imagens para Promoter */}
            {promoterImagesBatchProgress && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-md w-full p-6 text-white shadow-2xl space-y-5">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25 shrink-0">
                                <i className="fas fa-images text-white text-lg animate-pulse"></i>
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-base font-black text-white leading-tight">
                                    Gerando Imagens para Promoter
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    4 resoluções (1:1, 4:5, 9:16 e 16:9) • Logomarca + Nome da Música
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-emerald-300 truncate max-w-[240px]" title={promoterImagesBatchProgress.currentTitle}>
                                    {promoterImagesBatchProgress.currentTitle}
                                </span>
                                <span className="text-slate-300 font-mono shrink-0">
                                    {promoterImagesBatchProgress.current} / {promoterImagesBatchProgress.total}
                                </span>
                            </div>

                            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                                <div
                                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                                    style={{
                                        width: `${promoterImagesBatchProgress.total > 0
                                            ? Math.round((promoterImagesBatchProgress.current / promoterImagesBatchProgress.total) * 100)
                                            : 0}%`
                                    }}
                                />
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                                <span>
                                    <i className="fas fa-check-circle text-emerald-400 mr-1"></i>
                                    Concluídas: <strong className="text-white">{promoterImagesBatchProgress.succeeded}</strong>
                                </span>
                                {promoterImagesBatchProgress.failed > 0 && (
                                    <span>
                                        <i className="fas fa-exclamation-triangle text-rose-400 mr-1"></i>
                                        Falhas: <strong className="text-rose-300">{promoterImagesBatchProgress.failed}</strong>
                                    </span>
                                )}
                                <span className="font-mono font-bold text-emerald-400">
                                    {promoterImagesBatchProgress.total > 0
                                        ? Math.round((promoterImagesBatchProgress.current / promoterImagesBatchProgress.total) * 100)
                                        : 0}%
                                </span>
                            </div>
                        </div>

                        <div className="flex justify-end pt-2 border-t border-slate-800">
                            <button
                                type="button"
                                onClick={() => { cancelPromoterImagesRef.current = true; }}
                                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/70 text-slate-300 hover:text-rose-200 border border-slate-700 hover:border-rose-500/40 text-xs font-bold transition-all cursor-pointer"
                            >
                                Cancelar Lote
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

        </AuthenticatedLayout>
    );
}
