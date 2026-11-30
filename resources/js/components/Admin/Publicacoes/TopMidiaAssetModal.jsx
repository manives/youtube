import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';

export default function TopMidiaAssetModal({
    isOpen,
    onClose,
    onSelectAssets,
    currentMediaUrls = [],
}) {
    // Estados de Carregamento e Dados
    const [isLoading, setIsLoading] = useState(true);
    const [tracks, setTracks] = useState([]);
    const [stats, setStats] = useState({ total_tracks: 0, total_videos: 0, total_images: 0 });
    const [isProcessingSelection, setIsProcessingSelection] = useState(false);
    const [processingStatus, setProcessingStatus] = useState('');

    // Estados de Filtro
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedMediaType, setSelectedMediaType] = useState('all'); // 'all' | 'video' | 'image'
    const [selectedFormat, setSelectedFormat] = useState('all'); // 'all' | '1:1' | '4:5' | '9:16' | '16:9'

    // Seleção múltipla de assets: Map de id -> objeto asset
    const [selectedAssets, setSelectedAssets] = useState(new Map());

    // Lightbox / Pré-visualização de Mídia
    const [previewItem, setPreviewItem] = useState(null); // { type: 'video' | 'image', url: string, title: string, subtitle?: string }

    // Fecha o modal garantindo que o scroll do body seja restaurado
    const handleClose = () => {
        if (typeof document !== 'undefined') {
            document.body.style.overflow = '';
        }
        setPreviewItem(null);
        onClose();
    };

    // Garante que o scroll do body seja liberado ao desmontar o componente
    useEffect(() => {
        return () => {
            if (typeof document !== 'undefined') {
                document.body.style.overflow = '';
            }
        };
    }, []);

    // Bloqueia a rolagem do body enquanto o modal estiver aberto e configura atalho ESC
    useEffect(() => {
        if (typeof document === 'undefined') return;

        if (isOpen) {
            const originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';

            const handleKeyDown = (e) => {
                if (e.key === 'Escape' && !isProcessingSelection) {
                    if (previewItem) {
                        setPreviewItem(null);
                    } else {
                        handleClose();
                    }
                }
            };

            window.addEventListener('keydown', handleKeyDown);

            return () => {
                window.removeEventListener('keydown', handleKeyDown);
                document.body.style.overflow = originalOverflow === 'hidden' ? '' : (originalOverflow || '');
            };
        } else {
            document.body.style.overflow = '';
        }
    }, [isOpen, previewItem, isProcessingSelection]);

    // Carregar dados da API ao abrir ou mudar busca/tipo
    useEffect(() => {
        if (!isOpen) return;

        let isMounted = true;
        const fetchAssets = async () => {
            setIsLoading(true);
            try {
                const params = new URLSearchParams();
                if (searchQuery.trim()) params.append('search', searchQuery.trim());
                if (selectedMediaType !== 'all') params.append('media_type', selectedMediaType);
                if (selectedFormat !== 'all') params.append('format', selectedFormat);

                const res = await window.axios.get(`/api/admin/publications/topmidia-assets?${params.toString()}`);
                if (isMounted && res.data?.success) {
                    setTracks(res.data.tracks || []);
                    setStats(res.data.stats || { total_tracks: 0, total_videos: 0, total_images: 0 });
                }
            } catch (err) {
                console.error('[TopMidiaAssetModal] Erro ao carregar assets:', err);
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        const timer = setTimeout(() => {
            fetchAssets();
        }, searchQuery ? 300 : 0);

        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, [isOpen, searchQuery, selectedMediaType, selectedFormat]);

    // Alternar seleção de um asset
    const handleToggleAsset = (asset, track) => {
        setSelectedAssets((prev) => {
            const next = new Map(prev);
            const assetKey = asset.id;
            if (next.has(assetKey)) {
                next.delete(assetKey);
            } else {
                next.set(assetKey, { ...asset, trackData: track });
            }
            return next;
        });
    };

    // Confirmar e adicionar todos os assets selecionados (sem reprocessamento: conteúdo pronto do TopMídia)
    const handleConfirmSelection = async () => {
        if (selectedAssets.size === 0) return;

        setIsProcessingSelection(true);
        const resolvedUrls = [];
        const assetsList = Array.from(selectedAssets.values());
        const videoAssets = [];
        const composerIds = [];
        const composerHandles = [];
        let trackTitle = '';

        try {
            for (let i = 0; i < assetsList.length; i++) {
                const item = assetsList[i];
                const track = item.trackData || {};
                if (track.title && !trackTitle) {
                    trackTitle = track.title;
                }

                // Coletar IDs de compositores
                if (item.composer_ids && Array.isArray(item.composer_ids)) {
                    composerIds.push(...item.composer_ids);
                } else if (item.composer_id && isFinite(item.composer_id)) {
                    composerIds.push(Number(item.composer_id));
                } else if (track.composer_ids && Array.isArray(track.composer_ids)) {
                    composerIds.push(...track.composer_ids);
                }

                // Coletar handles de compositores para marcação
                if (item.composer_handle) {
                    composerHandles.push(item.composer_handle);
                } else if (item.composers_handles && Array.isArray(item.composers_handles)) {
                    composerHandles.push(...item.composers_handles);
                } else if (track.composers_handles && Array.isArray(track.composers_handles)) {
                    composerHandles.push(...track.composers_handles);
                }

                // URL direta já pronta da TopMídia
                const mediaUrl = item.url || item.preview_url || item.cover_image_url;
                if (mediaUrl) {
                    resolvedUrls.push(mediaUrl);
                }

                if (item.type === 'video') {
                    videoAssets.push(item);
                }
            }

            const uniqueUrls = Array.from(new Set(resolvedUrls));
            const uniqueComposerIds = Array.from(new Set(composerIds.filter(Boolean).map(Number)));
            const uniqueComposerHandles = Array.from(new Set(composerHandles.filter(Boolean)));

            // Notifica o componente pai com as URLs e metadados de vídeo/compositores
            onSelectAssets(uniqueUrls, {
                hasVideo: videoAssets.length > 0,
                videoAssets,
                composerIds: uniqueComposerIds,
                composerHandles: uniqueComposerHandles,
                trackTitle,
            });

            setSelectedAssets(new Map());
            handleClose();

            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3500,
                timerProgressBar: true,
                didOpen: () => {
                    if (typeof document !== 'undefined') {
                        document.body.style.overflow = '';
                    }
                },
                didClose: () => {
                    if (typeof document !== 'undefined') {
                        document.body.style.overflow = '';
                    }
                },
            });
            Toast.fire({
                icon: 'success',
                title: `${uniqueUrls.length} mídia(s) do TopMídia anexada(s) à publicação!`,
            });
        } catch (err) {
            console.error('[TopMidiaAssetModal] Erro ao processar seleção:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Importar Mídias',
                text: err.message || 'Houve uma falha ao preparar os arquivos do TopMídia.',
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setIsProcessingSelection(false);
            setProcessingStatus('');
        }
    };

    // Adição rápida de um único asset (1-clique - sem reprocessamento: conteúdo pronto do TopMídia)
    const handleAddSingleAsset = async (asset, track) => {
        setIsProcessingSelection(true);
        try {
            const finalUrl = asset.url || asset.preview_url || asset.cover_image_url;
            if (!finalUrl) {
                throw new Error('Mídia selecionada não possui uma URL válida.');
            }

            const composerIds = [];
            if (asset.composer_ids && Array.isArray(asset.composer_ids)) {
                composerIds.push(...asset.composer_ids);
            } else if (asset.composer_id && isFinite(asset.composer_id)) {
                composerIds.push(Number(asset.composer_id));
            } else if (track.composer_ids && Array.isArray(track.composer_ids)) {
                composerIds.push(...track.composer_ids);
            }

            const composerHandles = [];
            if (asset.composer_handle) {
                composerHandles.push(asset.composer_handle);
            } else if (asset.composers_handles && Array.isArray(asset.composers_handles)) {
                composerHandles.push(...asset.composers_handles);
            } else if (track.composers_handles && Array.isArray(track.composers_handles)) {
                composerHandles.push(...track.composers_handles);
            }

            const isVideo = asset.type === 'video';

            onSelectAssets([finalUrl], {
                hasVideo: isVideo,
                videoAssets: isVideo ? [asset] : [],
                composerIds: Array.from(new Set(composerIds.filter(Boolean).map(Number))),
                composerHandles: Array.from(new Set(composerHandles.filter(Boolean))),
                trackTitle: track?.title || asset.track_title || '',
            });

            handleClose();

            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
                didOpen: () => {
                    if (typeof document !== 'undefined') {
                        document.body.style.overflow = '';
                    }
                },
                didClose: () => {
                    if (typeof document !== 'undefined') {
                        document.body.style.overflow = '';
                    }
                },
            });
            Toast.fire({
                icon: 'success',
                title: `Mídia "${asset.format_label || asset.label}" adicionada à publicação!`,
            });
        } catch (err) {
            console.error('[TopMidiaAssetModal] Erro ao adicionar mídia única:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Anexar Mídia',
                text: err.message || 'Falha ao processar o asset selecionado.',
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setIsProcessingSelection(false);
            setProcessingStatus('');
        }
    };

    // Verifica se um asset já está na publicação
    const isAssetAlreadyAttached = (assetUrl) => {
        if (!assetUrl) return false;
        return currentMediaUrls.some((u) => u.includes(assetUrl) || assetUrl.includes(u));
    };

    // Contadores dos selecionados
    const selectedVideosCount = useMemo(() => {
        return Array.from(selectedAssets.values()).filter((a) => a.type === 'video').length;
    }, [selectedAssets]);

    const selectedImagesCount = useMemo(() => {
        return Array.from(selectedAssets.values()).filter((a) => a.type === 'image').length;
    }, [selectedAssets]);

    const modalMarkup = (
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
            onClick={(e) => {
                if (e.target === e.currentTarget && !isProcessingSelection) {
                    handleClose();
                }
            }}
        >
            <div
                className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[92vh] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* ── Topo do Modal ── */}
                <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-4 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-purple-50/40">
                    <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white flex items-center justify-center text-xl shadow-md shadow-indigo-600/25">
                            <i className="fas fa-photo-film"></i>
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-lg font-black text-slate-800">
                                    Biblioteca de Mídias TopMídia
                                </h2>
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700">
                                    Assets Oficiais
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium">
                                Selecione vídeos promocionais (MP4) ou imagens diagramadas para anexar diretamente à publicação.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isProcessingSelection}
                        className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
                        title="Fechar"
                    >
                        <i className="fas fa-times text-sm"></i>
                    </button>
                </div>

                {/* ── Barra de Busca e Filtros ── */}
                <div className="p-4 sm:px-6 bg-slate-50/80 border-b border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    {/* Campo de Busca */}
                    <div className="relative flex-1">
                        <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar por título da música ou nome do compositor..."
                            className="w-full pl-9 pr-4 py-2 bg-white rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-xs font-semibold text-slate-800 transition-all placeholder:text-slate-400"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                            >
                                <i className="fas fa-times-circle"></i>
                            </button>
                        )}
                    </div>

                    {/* Filtro por Tipo de Mídia */}
                    <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl shadow-2xs self-start md:self-auto">
                        <button
                            type="button"
                            onClick={() => setSelectedMediaType('all')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                selectedMediaType === 'all'
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                        >
                            <i className="fas fa-layer-group text-[11px]"></i>
                            <span>Todos</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelectedMediaType('video')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                selectedMediaType === 'video'
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                        >
                            <i className="fas fa-video text-[11px]"></i>
                            <span>Vídeos</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
                                {stats.total_videos}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelectedMediaType('image')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                selectedMediaType === 'image'
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                        >
                            <i className="fas fa-image text-[11px]"></i>
                            <span>Imagens</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
                                {stats.total_images}
                            </span>
                        </button>
                    </div>

                    {/* Filtro por Formato (Aspect Ratio) */}
                    <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 text-xs">
                        {[
                            { id: 'all', label: 'Todos Formatos' },
                            { id: '1:1', label: '1:1 Feed' },
                            { id: '4:5', label: '4:5 Retrato' },
                            { id: '9:16', label: '9:16 Reels' },
                            { id: '16:9', label: '16:9 Paisagem' },
                        ].map((fmt) => (
                            <button
                                key={fmt.id}
                                type="button"
                                onClick={() => setSelectedFormat(fmt.id)}
                                className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] whitespace-nowrap transition-all cursor-pointer border ${
                                    selectedFormat === fmt.id
                                        ? 'bg-indigo-50 border-indigo-400 text-indigo-700 shadow-2xs'
                                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100'
                                }`}
                            >
                                {fmt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Lista de Músicas e Seus Assets ── */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                    {isLoading ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-3 text-indigo-600">
                            <i className="fas fa-spinner fa-spin text-3xl"></i>
                            <span className="text-xs font-bold text-slate-600">
                                Carregando biblioteca TopMídia...
                            </span>
                        </div>
                    ) : tracks.length === 0 ? (
                        <div className="py-16 text-center text-slate-400 space-y-3">
                            <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto text-2xl">
                                <i className="fas fa-photo-film"></i>
                            </div>
                            <h3 className="text-sm font-bold text-slate-700">Nenhum asset encontrado</h3>
                            <p className="text-xs text-slate-400 max-w-md mx-auto">
                                Nenhuma música corresponde aos filtros selecionados. Tente ajustar a busca ou os formatos.
                            </p>
                        </div>
                    ) : (
                        tracks.map((track) => {
                            const availableVideos = track.videos || [];
                            const availableImages = track.images || [];

                            // Se ambos os tipos estiverem vazios com os filtros aplicados, pula
                            if (availableVideos.length === 0 && availableImages.length === 0) {
                                return null;
                            }

                            return (
                                <div
                                    key={track.id}
                                    className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs hover:border-slate-300 transition-all space-y-4"
                                >
                                    {/* Cabeçalho da Obra Musical */}
                                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 flex-wrap">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-900 shrink-0 shadow-xs border border-slate-200">
                                                {track.cover_image_url ? (
                                                    <img
                                                        src={track.cover_image_url}
                                                        alt={track.title}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-500">
                                                        <i className="fas fa-music text-sm"></i>
                                                    </div>
                                                )}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h3 className="text-sm font-black text-slate-800">
                                                        {track.title}
                                                    </h3>
                                                    {track.genre_name && (
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
                                                            {track.genre_name}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                                                    <i className="fas fa-user-pen text-slate-400 text-[10px]"></i>
                                                    <span>{track.composers_text}</span>
                                                </p>
                                            </div>
                                        </div>

                                        {/* Badges de Disponibilidade */}
                                        <div className="flex items-center gap-2">
                                            {availableVideos.length > 0 && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                                    <i className="fas fa-video text-[10px]"></i>
                                                    <span>{availableVideos.length} vídeo(s)</span>
                                                </span>
                                            )}
                                            {availableImages.length > 0 && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                    <i className="fas fa-image text-[10px]"></i>
                                                    <span>{availableImages.length} imagem(ns)</span>
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* SEÇÃO 1: VÍDEOS PROMOCIONAIS */}
                                    {availableVideos.length > 0 && (
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                                                <i className="fas fa-clapperboard text-purple-600 text-xs"></i>
                                                <span>Vídeos Promocionais Prontos (MP4)</span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                                {availableVideos.map((video) => {
                                                    const isSelected = selectedAssets.has(video.id);
                                                    const isAttached = isAssetAlreadyAttached(video.url);

                                                    return (
                                                        <div
                                                            key={video.id}
                                                            className={`relative rounded-2xl border p-3 flex flex-col justify-between transition-all group ${
                                                                isSelected
                                                                    ? 'bg-purple-50/70 border-purple-500 shadow-md ring-2 ring-purple-400'
                                                                    : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200 hover:border-slate-300'
                                                            }`}
                                                        >
                                                            {/* Preview de Vídeo */}
                                                            <div className="relative rounded-xl overflow-hidden aspect-video bg-slate-900 border border-slate-200 mb-2.5">
                                                                <video
                                                                    src={video.url}
                                                                    muted
                                                                    preload="metadata"
                                                                    className="w-full h-full object-cover"
                                                                />
                                                                <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setPreviewItem({
                                                                                type: 'video',
                                                                                url: video.url,
                                                                                title: `${track.title} - ${video.format_label}`,
                                                                                subtitle: `Destaque: ${video.composer_name} (${video.duration_label})`,
                                                                            })
                                                                        }
                                                                        className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-purple-700 flex items-center justify-center shadow-lg transition-transform hover:scale-110 cursor-pointer"
                                                                        title="Assistir prévia com áudio"
                                                                    >
                                                                        <i className="fas fa-play text-xs ml-0.5"></i>
                                                                    </button>
                                                                </div>

                                                                {/* Badges de Formato e Duração */}
                                                                <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                                                                    <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-black/75 text-white backdrop-blur-xs">
                                                                        {video.format}
                                                                    </span>
                                                                    <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-purple-600/90 text-white backdrop-blur-xs">
                                                                        {video.duration_label}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {/* Info do Vídeo */}
                                                            <div className="space-y-1 mb-2.5">
                                                                <div className="text-xs font-black text-slate-800 truncate">
                                                                    {video.format_label}
                                                                </div>
                                                                <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                                                                    <i className="fas fa-user-circle text-[10px]"></i>
                                                                    <span>{video.composer_name}</span>
                                                                </div>
                                                            </div>

                                                            {/* Ações de Seleção */}
                                                            <div className="pt-2 border-t border-slate-200/60 flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleAsset(video, track)}
                                                                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                                                        isSelected
                                                                            ? 'bg-purple-600 text-white shadow-xs'
                                                                            : 'bg-white hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200'
                                                                    }`}
                                                                >
                                                                    <i className={`fas ${isSelected ? 'fa-check-circle' : 'fa-plus'} text-[11px]`}></i>
                                                                    <span>{isSelected ? 'Selecionado' : 'Selecionar'}</span>
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleAddSingleAsset(video, track)}
                                                                    className="py-1.5 px-2.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-all cursor-pointer border border-indigo-200"
                                                                    title="Adicionar imediatamente este vídeo à publicação"
                                                                >
                                                                    <i className="fas fa-paper-plane text-[10px]"></i>
                                                                </button>
                                                            </div>

                                                            {isAttached && (
                                                                <div className="mt-1.5 text-center text-[10px] font-bold text-emerald-600 flex items-center justify-center gap-1">
                                                                    <i className="fas fa-circle-check"></i>
                                                                    <span>Já anexado na campanha</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* SEÇÃO 2: IMAGENS & ARTES DIAGRAMADAS */}
                                    {availableImages.length > 0 && (
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                                                <i className="fas fa-image text-indigo-600 text-xs"></i>
                                                <span>Imagens e Artes de Divulgação (PNG/JPG)</span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                                {availableImages.map((img) => {
                                                    const isSelected = selectedAssets.has(img.id);
                                                    const isCover = img.subtype === 'cover';
                                                    const isAttached = isCover && isAssetAlreadyAttached(img.url);

                                                    return (
                                                        <div
                                                            key={img.id}
                                                            className={`relative rounded-2xl border p-3 flex flex-col justify-between transition-all group ${
                                                                isSelected
                                                                    ? 'bg-indigo-50/70 border-indigo-500 shadow-md ring-2 ring-indigo-400'
                                                                    : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200 hover:border-slate-300'
                                                            }`}
                                                        >
                                                            {/* Preview de Imagem */}
                                                            <div className="relative rounded-xl overflow-hidden aspect-square bg-slate-900 border border-slate-200 mb-2.5">
                                                                {img.preview_url ? (
                                                                    <img
                                                                        src={img.preview_url}
                                                                        alt={img.label}
                                                                        className="w-full h-full object-cover"
                                                                    />
                                                                ) : (
                                                                    <div className="w-full h-full flex items-center justify-center text-slate-500">
                                                                        <i className="fas fa-image text-2xl"></i>
                                                                    </div>
                                                                )}

                                                                {/* Overlay para Zoom */}
                                                                <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setPreviewItem({
                                                                                type: 'image',
                                                                                url: img.preview_url || img.url,
                                                                                title: `${track.title} - ${img.format_label}`,
                                                                                subtitle: img.label,
                                                                            })
                                                                        }
                                                                        className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-indigo-700 flex items-center justify-center shadow-md transition-transform hover:scale-110 cursor-pointer"
                                                                        title="Ampliar imagem"
                                                                    >
                                                                        <i className="fas fa-search-plus text-xs"></i>
                                                                    </button>
                                                                </div>

                                                                {/* Badges de Formato e Tipo */}
                                                                <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                                                                    <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-black/75 text-white backdrop-blur-xs">
                                                                        {img.format}
                                                                    </span>
                                                                    {isCover ? (
                                                                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-sky-600/90 text-white backdrop-blur-xs">
                                                                            Capa HD
                                                                        </span>
                                                                    ) : (
                                                                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-indigo-600/90 text-white backdrop-blur-xs">
                                                                            TopMídia
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Info da Imagem */}
                                                            <div className="space-y-1 mb-2.5">
                                                                <div className="text-xs font-black text-slate-800 truncate">
                                                                    {img.format_label}
                                                                </div>
                                                                <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                                                                    <i className="fas fa-tag text-[10px]"></i>
                                                                    <span>{img.label}</span>
                                                                </div>
                                                            </div>

                                                            {/* Ações de Seleção */}
                                                            <div className="pt-2 border-t border-slate-200/60 flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleAsset(img, track)}
                                                                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                                                        isSelected
                                                                            ? 'bg-indigo-600 text-white shadow-xs'
                                                                            : 'bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200'
                                                                    }`}
                                                                >
                                                                    <i className={`fas ${isSelected ? 'fa-check-circle' : 'fa-plus'} text-[11px]`}></i>
                                                                    <span>{isSelected ? 'Selecionado' : 'Selecionar'}</span>
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleAddSingleAsset(img, track)}
                                                                    className="py-1.5 px-2.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-all cursor-pointer border border-indigo-200"
                                                                    title="Adicionar imediatamente esta imagem à publicação"
                                                                >
                                                                    <i className="fas fa-paper-plane text-[10px]"></i>
                                                                </button>
                                                            </div>

                                                            {isAttached && (
                                                                <div className="mt-1.5 text-center text-[10px] font-bold text-emerald-600 flex items-center justify-center gap-1">
                                                                    <i className="fas fa-circle-check"></i>
                                                                    <span>Já anexado na campanha</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* ── Barra Inferior de Ações e Confirmação de Seleção Múltipla ── */}
                <div className="p-4 sm:px-6 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="text-xs text-slate-600 font-semibold flex items-center gap-2 flex-1 min-w-0">
                        {selectedAssets.size > 0 ? (
                            <>
                                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-black shadow-xs shrink-0">
                                    {selectedAssets.size}
                                </span>
                                <span className="truncate">
                                    <strong>{selectedAssets.size} asset(s) selecionado(s):</strong>{' '}
                                    {selectedVideosCount > 0 && `${selectedVideosCount} vídeo(s)`}
                                    {selectedVideosCount > 0 && selectedImagesCount > 0 && ', '}
                                    {selectedImagesCount > 0 && `${selectedImagesCount} imagem(ns)`}
                                </span>
                            </>
                        ) : (
                            <span className="text-slate-400 leading-relaxed">
                                Clique em "Selecionar" nos cards para selecionar múltiplos assets ou no ícone de envio rápido para adicionar diretamente.
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
                        {selectedAssets.size > 0 && (
                            <button
                                type="button"
                                onClick={() => setSelectedAssets(new Map())}
                                disabled={isProcessingSelection}
                                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                                Limpar
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isProcessingSelection}
                            className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                            Cancelar
                        </button>

                        <button
                            type="button"
                            onClick={handleConfirmSelection}
                            disabled={selectedAssets.size === 0 || isProcessingSelection}
                            className="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:via-purple-500 hover:to-pink-500 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                        >
                            {isProcessingSelection ? (
                                <>
                                    <i className="fas fa-spinner fa-spin text-sm shrink-0"></i>
                                    <span className="whitespace-nowrap">{processingStatus || 'Processando...'}</span>
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-check-double text-sm shrink-0"></i>
                                    <span className="whitespace-nowrap">Anexar Selecionados ({selectedAssets.size})</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Modal Lightbox de Pré-visualização com Áudio / Imagem Grande ── */}
            {previewItem && (
                <div
                    className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn"
                    onClick={() => setPreviewItem(null)}
                >
                    <div
                        className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden max-w-2xl w-full p-4 space-y-3 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-800">
                            <div>
                                <h4 className="text-sm font-bold text-white">{previewItem.title}</h4>
                                {previewItem.subtitle && (
                                    <p className="text-xs text-slate-400">{previewItem.subtitle}</p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewItem(null)}
                                className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
                            >
                                <i className="fas fa-times text-xs"></i>
                            </button>
                        </div>

                        <div className="rounded-2xl overflow-hidden bg-black flex items-center justify-center max-h-[65vh]">
                            {previewItem.type === 'video' ? (
                                <video
                                    src={previewItem.url}
                                    controls
                                    autoPlay
                                    className="max-h-[60vh] w-auto max-w-full"
                                />
                            ) : (
                                <img
                                    src={previewItem.url}
                                    alt={previewItem.title}
                                    className="max-h-[60vh] w-auto max-w-full object-contain"
                                />
                            )}
                        </div>

                        <div className="pt-2 flex justify-end">
                            <button
                                type="button"
                                onClick={() => {
                                    onSelectAssets([previewItem.url]);
                                    handleClose();
                                }}
                                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-md"
                            >
                                <i className="fas fa-check text-xs"></i>
                                <span>Anexar esta Mídia à Publicação</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    if (!isOpen || typeof document === 'undefined') {
        return null;
    }

    return createPortal(modalMarkup, document.body);
}
