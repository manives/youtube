import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Swal from 'sweetalert2';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { ATMOSFERAS_OPTIONS, PALETAS_CATEGORIES } from '@/Data/artData';
import { renderTopMidia1x1ShareBlob } from '@/Utils/topMidiaShareImage';

function CampaignCardArtPreview({ src, title, artsCount = 1, variant = 'list', badgeLabel = null, onClick }) {
    const imgRef = useRef(null);
    const [status, setStatus] = useState('loading');

    useEffect(() => {
        if (!src) return;
        if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
            setStatus('loaded');
        } else {
            setStatus('loading');
        }
    }, [src]);

    if (!src) return null;

    const isGrid = variant === 'grid';

    return (
        <button
            type="button"
            onClick={onClick}
            title={artsCount > 1 ? `Ver galeria de artes (${artsCount})` : 'Ampliar arte da campanha'}
            className={
                isGrid
                    ? 'relative w-full h-44 rounded-xl overflow-hidden border border-slate-200/90 bg-slate-100/80 flex items-center justify-center shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group/art'
                    : 'relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-slate-200/90 bg-slate-100 shrink-0 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group/art'
            }
        >
            {status === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-100 animate-pulse">
                    <i className="fas fa-circle-notch fa-spin text-indigo-400 text-sm" />
                </div>
            )}

            {status === 'error' ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400 p-2">
                    <i className="fas fa-image text-base" />
                    <span className="text-[9px] font-semibold">Arte</span>
                </div>
            ) : (
                <img
                    ref={imgRef}
                    src={src}
                    alt={`Arte da campanha ${title}`}
                    loading="lazy"
                    onLoad={() => setStatus('loaded')}
                    onError={() => setStatus('error')}
                    className={`${isGrid ? 'w-full h-full object-contain group-hover/art:scale-[1.02]' : 'w-full h-full object-cover group-hover/art:scale-105'} transition-all duration-300 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
                />
            )}

            {status === 'loaded' && (
                <div className="absolute inset-0 bg-slate-900/45 opacity-0 group-hover/art:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="w-7 h-7 rounded-full bg-white/90 text-indigo-600 flex items-center justify-center shadow-sm">
                        <i className="fas fa-search-plus text-xs" />
                    </span>
                </div>
            )}

            {artsCount > 1 ? (
                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-slate-900/80 text-white text-[9px] font-bold flex items-center gap-1 backdrop-blur-xs">
                    <i className="fas fa-images text-[8px]" /> {artsCount}
                </span>
            ) : badgeLabel ? (
                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-indigo-900/85 text-white text-[8.5px] font-bold flex items-center gap-1 backdrop-blur-xs">
                    <i className="fas fa-photo-film text-[8px]" /> {badgeLabel}
                </span>
            ) : null}
        </button>
    );
}

const URL_FORBIDDEN_MESSAGE = 'Não é permitido adicionar URLs na mensagem, pois a única URL permitida é a URL da campanha, que será concatenada automaticamente à mensagem.';

const containsUrlPattern = (text) => {
    if (!text || !String(text).trim()) return false;
    const str = String(text);

    // 1. Protocolos explícitos (http://, https://, ftp://, mailto:, tel:, //dominio.tld)
    if (/(?:https?|ftps?)\s*:\s*\/\/|\b(?:mailto|tel)\s*:|(?:^|[\s([{"'<>])\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+/i.test(str)) {
        return true;
    }

    // 2. Prefixos www. (inclusive com espaços como "www . site")
    if (/(?:^|[\s([{"'<>])www\s*\.\s*[a-z0-9-]+/i.test(str)) {
        return true;
    }

    // 3. localhost com porta/caminho ou IPv4
    if (/\blocalhost(?::\d{2,5}|\/\S*)|\b(?:\d{1,3}\.){3}\d{1,3}\b/i.test(str)) {
        return true;
    }

    // 4. Qualquer domínio seguido de barra (ex.: exemplo.xyz/caminho)
    if (/(?:^|[\s([{"'<>@])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}\/\S*/i.test(str)) {
        return true;
    }

    // 5. Encurtadores e domínios populares de 2 letras
    if (/(?:^|[\s([{"'<>@])(?:(?:bit|ow|cutt|short|rebrand|tiny|rb)\.(?:ly|gy|cc|url)|(?:wa|t|fb)\.me|youtu\.be|goo\.gl|linktr\.ee|instagr\.am|is\.gd|spoti\.fi|lnkd\.in|amzn\.to|shorturl\.at|x\.com)(?=$|[\s)\].,!?;:"'<>\/?#])/i.test(str)) {
        return true;
    }

    // 6. Domínios com TLDs comuns sem espaços ao redor do ponto
    if (/(?:^|[\s([{"'<>@])[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:com|net|org|gov|edu|br|top|io|app|dev|co|tv|info|biz|xyz|online|site|store|shop|music|fm|ai|gg|page|link|live|club|vip|pro|art|blog|digital|tech|cloud|local|bio|social|click|promo|band|show|studio|media|video|audio|news|world|space|one|pt|uk|es|fr|de|mx|ar|cl|ca|au|us|eu|cc|ws|vc|sh)(?:\.[a-z]{2})?(?=$|[\s)\].,!?;:"'<>\/?#])/i.test(str)) {
        return true;
    }

    // 7. Tentativas ofuscadas com espaço antes do ponto (ex.: "meusite . com", "bit . ly")
    if (/(?:^|[\s([{"'<>@])[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\s+\.\s*(?:com|net|org|gov|edu|br|top|io|app|dev|co|tv|info|biz|xyz|online|site|store|shop|music|fm|ai|gg|page|link|live|club|vip|pro|bio|social|click|local|ly|me|be|ee|gl|pt|uk|es|us)(?:\s*\.\s*[a-z]{2})?(?=$|[\s)\].,!?;:"'<>\/?#])/i.test(str)) {
        return true;
    }

    return false;
};

const getDefaultShareMessage = (campaign) => {
    const campaignType = campaign?.campaign_type || 'vitrine';
    if (campaignType === 'promoter') {
        return '🚀 Venha fazer parte do time de Promoters Oficiais da Compositor Top! Tenha sua microfranquia musical e receba comissões divulgando todo o catálogo de composições. Cadastre-se gratuitamente:';
    }
    if (campaignType === 'genres') {
        const genresList = (campaign?.genres || []).map((g) => g.name || g).join(', ');
        return `🎵 Confira minha seleção especial de músicas nos estilos ${genresList || 'selecionados'} na minha Vitrine Oficial:`;
    }
    if (campaign?.featured_song) {
        return `🔥 Ouça agora em primeira mão a música "${campaign.featured_song.title}" na minha Vitrine Oficial:`;
    }
    return '✨ Conheça minha Vitrine Oficial de composições:';
};

const buildFullShareMessage = (messageText, publicUrl) => {
    const cleanMsg = String(messageText || '').trim();
    const cleanUrl = String(publicUrl || '').trim();
    if (!cleanMsg) return cleanUrl;
    if (!cleanUrl) return cleanMsg;
    return `${cleanMsg}\n\n${cleanUrl}`;
};

export default function CampanhasIndex({ auth, campaigns, stats, userSlug, userGenres = [], campaignTemplates = [], filters, active_role, isPromoter, aiArtCreditCost = 1, aiTitleCreditCost = 2, trashedCount = 0, statusCounts = {}, availableGenres = [] }) {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [titleError, setTitleError] = useState('');

    const [copySuccessCode, setCopySuccessCode] = useState(null);
    const [shareMessageDrafts, setShareMessageDrafts] = useState({});
    const [shareMessageSaved, setShareMessageSaved] = useState({});
    const [shareMessageErrors, setShareMessageErrors] = useState({});
    const [shareMessageStatus, setShareMessageStatus] = useState({});
    const [downloadingImageId, setDownloadingImageId] = useState(null);
    const shareMessageTimersRef = useRef({});
    const [topMidiaShareUrls, setTopMidiaShareUrls] = useState({});
    const [topMidiaLightbox, setTopMidiaLightbox] = useState(null);
    const topMidiaRenderInFlightRef = useRef(new Map());
    const topMidiaRenderedKeysRef = useRef(new Set());
    const [searchFilter, setSearchFilter] = useState(filters?.search || '');
    const [statusFilter, setStatusFilter] = useState(filters?.status || 'all');
    const [typeFilter, setTypeFilter] = useState(filters?.type || 'all');
    const isTrashView = statusFilter === 'trashed';

    useEffect(() => {
        return () => {
            Object.values(shareMessageTimersRef.current).forEach((timerId) => clearTimeout(timerId));
        };
    }, []);

    // Sync statusFilter and typeFilter when Inertia navigates
    useEffect(() => {
        setStatusFilter(filters?.status || 'all');
        setTypeFilter(filters?.type || 'all');
    }, [filters?.status, filters?.type]);

    // View Mode (Lista vs Grade) persistente no localStorage
    const [viewMode, setViewMode] = useState(() => {
        try {
            return localStorage.getItem('campanhas_view_mode') || 'list';
        } catch (e) {
            return 'list';
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('campanhas_view_mode', viewMode);
        } catch (e) {}
    }, [viewMode]);

    // Estado de expansão individual das campanhas
    const [expandedCampaignIds, setExpandedCampaignIds] = useState(new Set());

    // Estado de seleção múltipla para exclusão/restauração em lote
    const [selectedCampaignIds, setSelectedCampaignIds] = useState(new Set());
    const [isBulkProcessing, setIsBulkProcessing] = useState(false);

    useEffect(() => {
        setSelectedCampaignIds(new Set());
    }, [statusFilter, typeFilter]);

    useEffect(() => {
        const validIds = new Set((campaigns?.data || []).map((c) => c.id));
        setSelectedCampaignIds((prev) => {
            if (prev.size === 0) return prev;
            const next = new Set();
            prev.forEach((id) => {
                if (validIds.has(id)) next.add(id);
            });
            return next.size === prev.size ? prev : next;
        });
    }, [campaigns?.data]);

    const toggleSelectCampaign = (id) => {
        setSelectedCampaignIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const clearSelection = () => {
        setSelectedCampaignIds(new Set());
    };

    const toggleExpand = (id) => {
        setExpandedCampaignIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };


    // State do Modal de Opções de IA (Formato, Foto & Templates)
    const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
    const [selectedCampaignForArt, setSelectedCampaignForArt] = useState(null);
    const [zoomTemplate, setZoomTemplate] = useState(null);
    const [atmosphereSearch, setAtmosphereSearch] = useState('');

    // Audio Preview Player State & Refs
    const audioRef = useRef(null);
    const seekRailRef = useRef(null);  // ref to the progress rail div (for pointer seek)
    const isDraggingSeekRef = useRef(false);
    const currentAudioTrackRef = useRef(null); // ref to prevent race conditions when switching tracks
    const blobCacheRef = useRef({});
    const [isDraggingSeek, setIsDraggingSeek] = useState(false);
    const [isLoadingAudio, setIsLoadingAudio] = useState(false);
    const [playingTrackId, setPlayingTrackId] = useState(null);
    const [audioInstance, setAudioInstance] = useState(null);
    const [audioCurrentTime, setAudioCurrentTime] = useState(0);
    const [audioDuration, setAudioDuration] = useState(0);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);
    const [activePlayerTrack, setActivePlayerTrack] = useState(null);
    const [activePaletteCategory, setActivePaletteCategory] = useState(PALETAS_CATEGORIES[0]?.category || '');
    const [artOptions, setArtOptions] = useState({
        aspect_ratio: '1:1',
        include_profile_photo: false,
        musical_atmospheres: [],
        visual_palettes: [],
        selected_template_id: null,
    });

    // State do Modal de Prompt Livre
    const [isCustomPromptModalOpen, setIsCustomPromptModalOpen] = useState(false);
    const [customPromptCampaign, setCustomPromptCampaign] = useState(null);
    const [customPromptText, setCustomPromptText] = useState('');
    const [customPromptImages, setCustomPromptImages] = useState([]);
    const [includeLyrics, setIncludeLyrics] = useState(false);
    const [customPromptOptions, setCustomPromptOptions] = useState({
        aspect_ratio: '1:1',
        include_profile_photo: false,
    });

    // State do Modal de Prévia / Galeria da Arte Gerada
    const [artPreviewUrl, setArtPreviewUrl] = useState(null);
    const [activeGalleryCampaign, setActiveGalleryCampaign] = useState(null);
    const [galleryArts, setGalleryArts] = useState([]);
    const [generatingArtId, setGeneratingArtId] = useState(null);
    const [isMainImageLoading, setIsMainImageLoading] = useState(true);

    // State do Modal de Edição de Arte (Editar Arte -1 Crédito)
    const [isEditArtModalOpen, setIsEditArtModalOpen] = useState(false);
    const [editArtPrompt, setEditArtPrompt] = useState('');
    const [editingArt, setEditingArt] = useState(false);
    const [editArtTemplateId, setEditArtTemplateId] = useState(null);

    // Modal de Detalhes da Campanha / Audições
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [detailsCampaign, setDetailsCampaign] = useState(null);
    const [campaignPlays, setCampaignPlays] = useState([]);
    const [campaignTimeline, setCampaignTimeline] = useState([]);
    const [loadingDetails, setLoadingDetails] = useState(false);


    // Modal de Músicas Elegíveis
    const [musics, setMusics] = useState([]);
    const [loadingMusics, setLoadingMusics] = useState(false);
    const [musicSearch, setMusicSearch] = useState('');
    const [selectedMusic, setSelectedMusic] = useState(null);

    // State do Modal de Naming / Gerador de Títulos com IA
    const [isAiTitlesModalOpen, setIsAiTitlesModalOpen] = useState(false);
    const [isGeneratingTitles, setIsGeneratingTitles] = useState(false);
    const [aiTitleSuggestions, setAiTitleSuggestions] = useState([]);
    const [aiTitleWinner, setAiTitleWinner] = useState(null);
    const [selectedTitleTerritory, setSelectedTitleTerritory] = useState('all');

    // Sincronização em tempo real dos créditos do usuário
    const [userCredits, setUserCredits] = useState(() => auth.user?.credits || 0);

    useEffect(() => {
        const handleCreditsUpdated = (e) => {
            if (e?.detail?.credits !== undefined && e.detail.credits !== null) {
                const newCredits = Number(e.detail.credits);
                setUserCredits(newCredits);
                if (auth.user) {
                    auth.user.credits = newCredits;
                }
            }
        };
        window.addEventListener('creditsUpdated', handleCreditsUpdated);
        return () => window.removeEventListener('creditsUpdated', handleCreditsUpdated);
    }, [auth.user]);

    // State de busca de gêneros no modal
    const [genreSearch, setGenreSearch] = useState('');

    // Form de Criação de Campanha
    const { data, setData, post, processing, errors, reset } = useForm({
        title: '',
        destination: 'Instagram',
        campaign_type: 'song', // vitrine | song | promoter | genres
        featured_song_id: '',
        genre_ids: [],
    });

    // Detecta parâmetro na URL para abrir automaticamente o modal de captação de promoters
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const novaType = params.get('nova') || params.get('type');
            if (novaType === 'promoter') {
                setData('campaign_type', 'promoter');
                setData('featured_song_id', '');
                setData('genre_ids', []);
                setSelectedMusic(null);
                setIsCreateModalOpen(true);
            }
        }
    }, []);


    const destinations = [
        { name: 'Instagram', icon: 'fab fa-instagram' },
        { name: 'WhatsApp', icon: 'fab fa-whatsapp' },
        { name: 'TikTok', icon: 'fab fa-tiktok' },
        { name: 'YouTube', icon: 'fab fa-youtube' },
        { name: 'Facebook', icon: 'fab fa-facebook' },
        { name: 'Direto / Outros', icon: 'fas fa-link' },
    ];

    // Carregar Músicas Elegíveis para Seleção
    useEffect(() => {
        if (isCreateModalOpen) {
            fetchSelectableMusics(musicSearch);
        } else {
            setTitleError('');
            if (audioInstance) {
                audioInstance.pause();
                setPlayingTrackId(null);
            }
        }
    }, [isCreateModalOpen, musicSearch]);

    // Limpar áudio no unmount
    useEffect(() => {
        return () => {
            if (audioInstance) {
                audioInstance.pause();
            }
        };
    }, [audioInstance]);

    const fetchSelectableMusics = async (query = '') => {
        setLoadingMusics(true);
        try {
            const response = await fetch(`/escritorio-virtual/campanhas/selectable-musics?q=${encodeURIComponent(query)}`);
            if (response.ok) {
                const json = await response.json();
                setMusics(json.data || json);
            }
        } catch (err) {
            console.error('Erro ao buscar músicas elegíveis:', err);
        } finally {
            setLoadingMusics(false);
        }
    };

    const formatSeconds = (seconds) => {
        if (!seconds || isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    // ── GERAÇÃO DA CURVA DE RETENÇÃO DE AUDIÇÃO (RETENÇÃO X TEMPO DE DURAÇÃO) ──
    const getRetentionCurveData = (activeTrack, playsList, duration) => {
        if (!playsList || playsList.length === 0) return [];

        const trackPlays = playsList.filter(p => 
            (activeTrack?.id && (String(p.music_id) === String(activeTrack.id) || `play_${p.id}` === String(activeTrack.id))) ||
            (activeTrack?.music_id && String(p.music_id) === String(activeTrack.music_id)) ||
            (p.music_title && (p.music_title === activeTrack?.title || p.music_title === activeTrack?.music_title))
        );

        const targetList = trackPlays.length > 0 ? trackPlays : playsList;
        const total = targetList.length;
        if (total === 0) return [];

        const maxDuration = duration > 0 ? duration : Math.max(...targetList.map(p => p.duration_seconds || 0), 45);
        const steps = 10;
        const interval = maxDuration / steps;

        const curve = [];
        for (let i = 0; i <= steps; i++) {
            const timePoint = Math.round(i * interval);
            const count = targetList.filter(p => (p.duration_seconds || 0) >= timePoint).length;
            const retention = Math.round((count / total) * 100);

            curve.push({
                timePoint,
                timeLabel: formatSeconds(timePoint),
                retention,
                count,
                total,
            });
        }
        return curve;
    };

    const handleToggleAudioPreview = async (audioUrl, music) => {
        if (!audioUrl) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'warning',
                title: 'Áudio indisponível para esta faixa',
                showConfirmButton: false,
                timer: 2000,
            });
            return;
        }

        const trackId = typeof music === 'object' ? music.id : music;

        if (currentAudioTrackRef.current === trackId && playingTrackId === trackId) {
            if (audioRef.current) {
                if (audioRef.current.paused) {
                    audioRef.current.play().catch(() => {});
                } else {
                    audioRef.current.pause();
                }
            }
        } else {
            // Marca o novo track como ativo no ref
            currentAudioTrackRef.current = trackId;

            if (audioRef.current) {
                try {
                    audioRef.current.pause();
                    audioRef.current.src = '';
                    audioRef.current.load();
                } catch (_) {}
            }

            setPlayingTrackId(trackId);
            setActivePlayerTrack(typeof music === 'object' ? music : { id: trackId });
            setAudioCurrentTime(0);
            setAudioDuration(0);
            setIsLoadingAudio(true);

            // Carrega como Blob URL para garantir suporte completo a SEEK / currentTime (igual à vitrine pública)
            let blobUrl = blobCacheRef.current[audioUrl];
            if (!blobUrl) {
                try {
                    const cleanUrl = `${audioUrl}${audioUrl.includes('?') ? '&' : '?'}cb=${Date.now()}`;
                    const res = await fetch(cleanUrl);
                    if (res.ok) {
                        const blob = await res.blob();
                        blobUrl = URL.createObjectURL(blob);
                        blobCacheRef.current[audioUrl] = blobUrl;
                    } else {
                        blobUrl = audioUrl;
                    }
                } catch (err) {
                    console.warn('Fallback para URL direta:', err);
                    blobUrl = audioUrl;
                }
            }

            // Se o usuário clicou em outra música enquanto essa baixava, aborta
            if (currentAudioTrackRef.current !== trackId) return;

            const newAudio = new Audio(blobUrl);
            audioRef.current = newAudio;

            newAudio.addEventListener('timeupdate', () => {
                if (currentAudioTrackRef.current === trackId && !isDraggingSeekRef.current) {
                    setAudioCurrentTime(newAudio.currentTime);
                }
            });
            newAudio.addEventListener('loadedmetadata', () => {
                if (currentAudioTrackRef.current === trackId) {
                    setAudioDuration(newAudio.duration || 0);
                    setIsLoadingAudio(false);
                }
            });
            newAudio.addEventListener('play', () => {
                if (currentAudioTrackRef.current === trackId) {
                    setIsAudioPlaying(true);
                }
            });
            newAudio.addEventListener('pause', () => {
                if (currentAudioTrackRef.current === trackId) {
                    setIsAudioPlaying(false);
                }
            });
            newAudio.addEventListener('ended', () => {
                if (currentAudioTrackRef.current === trackId) {
                    setIsAudioPlaying(false);
                    setPlayingTrackId(null);
                    setAudioCurrentTime(0);
                }
            });
            newAudio.addEventListener('error', () => {
                if (currentAudioTrackRef.current === trackId) {
                    setIsAudioPlaying(false);
                    setIsLoadingAudio(false);
                    setPlayingTrackId(null);
                    Swal.fire({
                        toast: true,
                        position: 'top-end',
                        icon: 'error',
                        title: 'Erro ao carregar o áudio',
                        showConfirmButton: false,
                        timer: 2000,
                    });
                }
            });

            newAudio.play().catch(err => {
                console.error('Erro no play do áudio:', err);
                if (currentAudioTrackRef.current === trackId) {
                    setIsLoadingAudio(false);
                }
            });
        }
    };

    // ── Seek via Pointer Events (mesmo padrão da vitrine pública) ──────────────
    const calcSeekTime = (clientX) => {
        if (!seekRailRef.current || !audioDuration) return null;
        const rect = seekRailRef.current.getBoundingClientRect();
        const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
        return (x / rect.width) * audioDuration;
    };

    const handleSeekPointerDown = (e) => {
        if (!audioDuration) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        isDraggingSeekRef.current = true;
        setIsDraggingSeek(true);
        const t = calcSeekTime(e.clientX);
        if (t !== null && audioRef.current) {
            try {
                audioRef.current.currentTime = t;
            } catch (_) {}
            setAudioCurrentTime(t);
        }
    };

    const handleSeekPointerMove = (e) => {
        if (!isDraggingSeekRef.current) return;
        const t = calcSeekTime(e.clientX);
        if (t !== null && audioRef.current) {
            try {
                audioRef.current.currentTime = t;
            } catch (_) {}
            setAudioCurrentTime(t);
        }
    };

    const handleSeekPointerUp = (e) => {
        if (!isDraggingSeekRef.current) return;
        isDraggingSeekRef.current = false;
        setIsDraggingSeek(false);
        try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (_) {}
    };

    const handleTogglePreviewPlay = (e, music) => {
        e.stopPropagation();
        const audioUrl = music.audio_file_url || music.pre_guia_file_url;
        handleToggleAudioPreview(audioUrl, music);
    };

    const handleCreateSubmit = (e) => {
        e.preventDefault();

        if (!data.title || !data.title.trim()) {
            setTitleError('Por favor, informe o título da campanha.');
            return;
        }

        if (data.campaign_type === 'song' && !data.featured_song_id) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione uma Música',
                text: 'Por favor, escolha uma música em destaque para associar à campanha.',
                confirmButtonColor: '#4F46E5',
            });
            return;
        }

        if (data.campaign_type === 'genres' && (!data.genre_ids || data.genre_ids.length === 0)) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione os Gêneros',
                text: 'Por favor, escolha ao menos um gênero musical para a campanha.',
                confirmButtonColor: '#EC4899',
            });
            return;
        }

        post('/escritorio-virtual/campanhas', {
            onSuccess: () => {
                setIsCreateModalOpen(false);
                reset();
                setTitleError('');
                setSelectedMusic(null);
                if (audioInstance) {
                    audioInstance.pause();
                    setPlayingTrackId(null);
                }
                Swal.fire({
                    icon: 'success',
                    title: 'Campanha Criada!',
                    text: 'Sua campanha de divulgação foi gerada com sucesso.',
                    timer: 2000,
                    showConfirmButton: false,
                });
            },
        });
    };

    // ── GERADOR DE TÍTULOS COM IA (NAMING STRATEGIST) ──
    const handleOpenAiTitlesModal = async () => {
        const currentBalance = userCredits ?? auth.user?.credits ?? 0;
        if (currentBalance < aiTitleCreditCost) {
            setIsAiTitlesModalOpen(false);
            Swal.fire({
                icon: 'warning',
                title: 'Saldo Insuficiente',
                html: `Você possui <b>${currentBalance} crédito(s)</b> e a geração de títulos requer <b>${aiTitleCreditCost} crédito(s)</b>.`,
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-coins mr-1.5 text-amber-300"></i> Recarregar Créditos',
                cancelButtonText: '<i class="fas fa-arrow-left mr-1.5"></i> Entendi',
                buttonsStyling: false,
                customClass: {
                    container: '!z-[100000]',
                    popup: 'rounded-[28px] p-6 max-w-sm sm:max-w-md',
                    title: 'text-xl font-black text-slate-800 pt-2',
                    htmlContainer: 'text-sm text-slate-600 my-2',
                    actions: 'flex flex-col gap-2.5 w-full mt-5',
                    confirmButton: 'w-full py-3 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-black text-sm uppercase tracking-wide shadow-lg shadow-indigo-500/25 transition-all cursor-pointer inline-flex items-center justify-center',
                    cancelButton: 'w-full py-2.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 font-bold text-sm transition-all cursor-pointer inline-flex items-center justify-center border border-slate-200',
                },
            }).then((result) => {
                if (result.isConfirmed) {
                    window.dispatchEvent(new CustomEvent('openCreditModal'));
                }
            });
            return;
        }

        setIsAiTitlesModalOpen(true);
        if (aiTitleSuggestions.length === 0) {
            await fetchAiTitles();
        }
    };

    const fetchAiTitles = async () => {
        const currentBalance = userCredits ?? auth.user?.credits ?? 0;
        if (currentBalance < aiTitleCreditCost) {
            setIsAiTitlesModalOpen(false);
            Swal.fire({
                icon: 'warning',
                title: 'Saldo Insuficiente',
                html: `Você possui <b>${currentBalance} crédito(s)</b> e a geração de títulos requer <b>${aiTitleCreditCost} crédito(s)</b>.`,
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-coins mr-1.5 text-amber-300"></i> Recarregar Créditos',
                cancelButtonText: '<i class="fas fa-arrow-left mr-1.5"></i> Entendi',
                buttonsStyling: false,
                customClass: {
                    container: '!z-[100000]',
                    popup: 'rounded-[28px] p-6 max-w-sm sm:max-w-md',
                    title: 'text-xl font-black text-slate-800 pt-2',
                    htmlContainer: 'text-sm text-slate-600 my-2',
                    actions: 'flex flex-col gap-2.5 w-full mt-5',
                    confirmButton: 'w-full py-3 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-black text-sm uppercase tracking-wide shadow-lg shadow-indigo-500/25 transition-all cursor-pointer inline-flex items-center justify-center',
                    cancelButton: 'w-full py-2.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 font-bold text-sm transition-all cursor-pointer inline-flex items-center justify-center border border-slate-200',
                },
            }).then((result) => {
                if (result.isConfirmed) {
                    window.dispatchEvent(new CustomEvent('openCreditModal'));
                }
            });
            return;
        }

        setIsGeneratingTitles(true);
        try {
            const response = await axios.post('/escritorio-virtual/campanhas/generate-titles', {
                campaign_type: data.campaign_type,
                destination: data.destination,
                featured_song_id: data.featured_song_id || null,
                genre_ids: data.genre_ids || [],
            });

            if (response.data.success && response.data.data) {
                const resData = response.data.data;
                setAiTitleSuggestions(resData.titles || []);
                setAiTitleWinner(resData.winner || null);
                setSelectedTitleTerritory('all');
                if (typeof response.data.user_credits !== 'undefined') {
                    const newCredits = Number(response.data.user_credits);
                    if (auth.user) auth.user.credits = newCredits;
                    setUserCredits(newCredits);
                    window.dispatchEvent(new CustomEvent('creditsUpdated', {
                        detail: { credits: newCredits }
                    }));
                } else {
                    window.dispatchEvent(new CustomEvent('creditsUpdated'));
                }
            } else {
                throw new Error(response.data.error || 'Falha ao gerar títulos com IA.');
            }
        } catch (err) {
            console.error('Erro ao gerar títulos com IA:', err);
            const msg = err.response?.data?.error || err.message || 'Erro ao comunicar com o Agente de Naming.';
            if (aiTitleSuggestions.length === 0 || msg.toLowerCase().includes('saldo') || msg.toLowerCase().includes('crédito')) {
                setIsAiTitlesModalOpen(false);
            }
            Swal.fire({
                icon: 'error',
                title: 'Aviso',
                text: msg,
                confirmButtonColor: '#4F46E5',
                customClass: { container: '!z-[100000]' },
            });
        } finally {
            setIsGeneratingTitles(false);
        }
    };


    const handleSelectAiTitle = (titleName) => {
        setData('title', titleName);
        setTitleError('');
        setIsAiTitlesModalOpen(false);
        setIsCreateModalOpen(true);
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `Título "${titleName}" aplicado!`,
            showConfirmButton: false,
            timer: 2500,
            customClass: { container: '!z-[100000]' },
        });
    };


    const copyTextToClipboard = async (text) => {
        if (!text) return false;
        try {
            if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (_) {}

        try {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.setAttribute('readonly', '');
            textarea.style.position = 'fixed';
            textarea.style.top = '-9999px';
            textarea.style.left = '-9999px';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.focus();
            textarea.select();
            textarea.setSelectionRange(0, text.length);
            const ok = document.execCommand('copy');
            document.body.removeChild(textarea);
            if (ok) return true;
        } catch (_) {}

        try {
            if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (_) {}

        return false;
    };

    const ensureTopMidiaShareImage = async (campaign) => {
        if (!campaign || !campaign.featured_song) return null;
        const hasGeneratedArt = Boolean(
            campaign.generated_art_url || (campaign.arts && campaign.arts.length > 0)
        );
        if (hasGeneratedArt) return null;

        const song = campaign.featured_song;
        const usePromoterImage = Boolean(
            campaign.use_promoter_topmidia_image
            || String(campaign.owner_type || '').toUpperCase() === 'PROMOTER'
            || ['promoter', 'empresario', 'manager'].includes(active_role)
        );
        if (!song.has_topmidia_image_assets && !(usePromoterImage && song.cover_url)) return null;

        const version = song.topmidia_settings?.updated_at || 'v1';
        const cacheKey = `${song.id}_${usePromoterImage ? 'promoter' : (auth?.user?.id || 'default')}_${version}`;

        if (topMidiaRenderedKeysRef.current.has(cacheKey)) {
            return topMidiaShareUrls[campaign.id] || campaign.topmidia_share_image_url || null;
        }

        if (topMidiaRenderInFlightRef.current.has(cacheKey)) {
            const url = await topMidiaRenderInFlightRef.current.get(cacheKey);
            if (url) {
                setTopMidiaShareUrls((prev) => ({ ...prev, [campaign.id]: url }));
            }
            return url;
        }

        const taskPromise = (async () => {
            try {
                const blob = await renderTopMidia1x1ShareBlob(
                    song,
                    usePromoterImage ? null : (auth?.user || null),
                    null,
                    { isPromoter: usePromoterImage }
                );
                if (!blob) return null;

                const formData = new FormData();
                formData.append(
                    'image',
                    blob,
                    usePromoterImage ? `topmidia_1x1_promoter_track_${song.id}.jpg` : `topmidia_1x1_track_${song.id}.jpg`
                );

                const res = await axios.post(
                    `/escritorio-virtual/campanhas/${campaign.id}/topmidia-share-image`,
                    formData,
                    { headers: { 'Content-Type': 'multipart/form-data' } }
                );

                const savedUrl = res?.data?.share_image_url || null;
                if (savedUrl) {
                    topMidiaRenderedKeysRef.current.add(cacheKey);
                    setTopMidiaShareUrls((prev) => ({ ...prev, [campaign.id]: savedUrl }));
                }
                return savedUrl;
            } catch (err) {
                console.warn('[Campanhas] Não foi possível sincronizar imagem 1:1 do TopMídia:', err);
                return null;
            } finally {
                topMidiaRenderInFlightRef.current.delete(cacheKey);
            }
        })();

        topMidiaRenderInFlightRef.current.set(cacheKey, taskPromise);
        return await taskPromise;
    };

    // Sincroniza em segundo plano a imagem 1:1 do TopMídia para campanhas de música sem arte gerada
    useEffect(() => {
        const list = campaigns?.data || [];
        const pending = list.filter((c) => {
            const hasGeneratedArt = Boolean(c.generated_art_url || (c.arts && c.arts.length > 0));
            const canRender = Boolean(
                c.featured_song?.has_topmidia_image_assets
                || (c.use_promoter_topmidia_image && c.featured_song?.cover_url)
            );
            return !hasGeneratedArt && c.needs_topmidia_share_render && canRender;
        });

        if (pending.length === 0) return;

        let cancelled = false;
        (async () => {
            for (const camp of pending) {
                if (cancelled) break;
                await ensureTopMidiaShareImage(camp);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [campaigns?.data]);

    const getSavedShareMessage = (campaign) => {
        if (Object.prototype.hasOwnProperty.call(shareMessageSaved, campaign.id)) {
            return shareMessageSaved[campaign.id];
        }
        return campaign.share_message ?? getDefaultShareMessage(campaign);
    };

    const getCurrentShareMessage = (campaign) => {
        if (Object.prototype.hasOwnProperty.call(shareMessageDrafts, campaign.id)) {
            return shareMessageDrafts[campaign.id];
        }
        return getSavedShareMessage(campaign);
    };

    const saveShareMessage = async (campaign, rawText) => {
        const textValue = String(rawText ?? '');
        const trimmed = textValue.trim();

        if (trimmed !== '' && containsUrlPattern(trimmed)) {
            setShareMessageErrors((prev) => ({ ...prev, [campaign.id]: URL_FORBIDDEN_MESSAGE }));
            setShareMessageStatus((prev) => ({ ...prev, [campaign.id]: 'error' }));
            return false;
        }

        setShareMessageStatus((prev) => ({ ...prev, [campaign.id]: 'saving' }));
        setShareMessageErrors((prev) => {
            if (!prev[campaign.id]) return prev;
            const next = { ...prev };
            delete next[campaign.id];
            return next;
        });

        try {
            const response = await axios.post(`/escritorio-virtual/campanhas/${campaign.id}/share-message`, {
                share_message: trimmed,
            });
            const persisted = response?.data?.share_message ?? getDefaultShareMessage(campaign);
            setShareMessageSaved((prev) => ({ ...prev, [campaign.id]: persisted }));
            if (trimmed === '') {
                setShareMessageDrafts((prev) => ({ ...prev, [campaign.id]: persisted }));
            }
            setShareMessageStatus((prev) => ({ ...prev, [campaign.id]: 'saved' }));
            setTimeout(() => {
                setShareMessageStatus((prev) => (prev[campaign.id] === 'saved' ? { ...prev, [campaign.id]: 'idle' } : prev));
            }, 2500);
            return true;
        } catch (err) {
            const backendError =
                err?.response?.data?.errors?.share_message?.[0] ||
                err?.response?.data?.message ||
                'Não foi possível salvar a mensagem da campanha.';
            setShareMessageErrors((prev) => ({ ...prev, [campaign.id]: backendError }));
            setShareMessageStatus((prev) => ({ ...prev, [campaign.id]: 'error' }));
            return false;
        }
    };

    const handleShareMessageChange = (campaign, value) => {
        setShareMessageDrafts((prev) => ({ ...prev, [campaign.id]: value }));

        if (shareMessageTimersRef.current[campaign.id]) {
            clearTimeout(shareMessageTimersRef.current[campaign.id]);
            delete shareMessageTimersRef.current[campaign.id];
        }

        if (value.trim() !== '' && containsUrlPattern(value)) {
            setShareMessageErrors((prev) => ({ ...prev, [campaign.id]: URL_FORBIDDEN_MESSAGE }));
            setShareMessageStatus((prev) => ({ ...prev, [campaign.id]: 'error' }));
            return;
        }

        setShareMessageErrors((prev) => {
            if (!prev[campaign.id]) return prev;
            const next = { ...prev };
            delete next[campaign.id];
            return next;
        });
        setShareMessageStatus((prev) => ({ ...prev, [campaign.id]: 'idle' }));

        shareMessageTimersRef.current[campaign.id] = setTimeout(() => {
            delete shareMessageTimersRef.current[campaign.id];
            saveShareMessage(campaign, value);
        }, 900);
    };

    const handleShareMessageBlur = (campaign) => {
        if (shareMessageTimersRef.current[campaign.id]) {
            clearTimeout(shareMessageTimersRef.current[campaign.id]);
            delete shareMessageTimersRef.current[campaign.id];
        }

        const current = getCurrentShareMessage(campaign);
        if (current.trim() !== '' && containsUrlPattern(current)) {
            setShareMessageErrors((prev) => ({ ...prev, [campaign.id]: URL_FORBIDDEN_MESSAGE }));
            setShareMessageStatus((prev) => ({ ...prev, [campaign.id]: 'error' }));
            return;
        }

        const saved = getSavedShareMessage(campaign);
        if (current.trim() !== String(saved || '').trim()) {
            saveShareMessage(campaign, current);
        }
    };

    const handleRestoreDefaultShareMessage = (campaign) => {
        if (shareMessageTimersRef.current[campaign.id]) {
            clearTimeout(shareMessageTimersRef.current[campaign.id]);
            delete shareMessageTimersRef.current[campaign.id];
        }
        const defaultMsg = getDefaultShareMessage(campaign);
        setShareMessageDrafts((prev) => ({ ...prev, [campaign.id]: defaultMsg }));
        saveShareMessage(campaign, defaultMsg);
    };

    const handleShareCampaign = async (campaign) => {
        const draftMessage = getCurrentShareMessage(campaign);

        if (draftMessage.trim() !== '' && containsUrlPattern(draftMessage)) {
            setShareMessageErrors((prev) => ({ ...prev, [campaign.id]: URL_FORBIDDEN_MESSAGE }));
            setShareMessageStatus((prev) => ({ ...prev, [campaign.id]: 'error' }));
            setExpandedCampaignIds((prev) => {
                const next = new Set(prev);
                next.add(campaign.id);
                return next;
            });
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'warning',
                title: 'Remova URLs da mensagem',
                text: URL_FORBIDDEN_MESSAGE,
                showConfirmButton: false,
                timer: 4000,
                timerProgressBar: true,
            });
            return;
        }

        const cleanMessage = draftMessage.trim();
        const savedMessage = String(getSavedShareMessage(campaign) || '').trim();

        // Persiste alterações pendentes em paralelo sem perder o gesto do usuário no mobile
        if (cleanMessage !== savedMessage) {
            if (shareMessageTimersRef.current[campaign.id]) {
                clearTimeout(shareMessageTimersRef.current[campaign.id]);
                delete shareMessageTimersRef.current[campaign.id];
            }
            saveShareMessage(campaign, cleanMessage);
        }

        // Garante que a imagem 1:1 do TopMídia esteja sincronizada caso não haja arte gerada
        const hasGeneratedArt = Boolean(
            campaign.generated_art_url || (campaign.arts && campaign.arts.length > 0)
        );
        if (!hasGeneratedArt && campaign.featured_song?.has_topmidia_image_assets) {
            ensureTopMidiaShareImage(campaign);
        }

        const fullShareText = buildFullShareMessage(cleanMessage, campaign.public_url);
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;

        if (isMobile && typeof navigator !== 'undefined' && navigator.share) {
            try {
                await navigator.share({
                    title: campaign.title,
                    text: cleanMessage,
                    url: campaign.public_url,
                });
                return;
            } catch (err) {
                if (err?.name === 'AbortError') return;
            }
        }

        // Desktop ou Fallback: copia a mensagem concatenada com a URL da campanha
        const copied = await copyTextToClipboard(fullShareText);
        if (copied) {
            setCopySuccessCode(campaign.campaign_code);
            setTimeout(() => {
                setCopySuccessCode((prev) => (prev === campaign.campaign_code ? null : prev));
            }, 3000);

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Mensagem e link copiados!',
                text: 'Cole nas suas redes sociais para divulgar a campanha.',
                showConfirmButton: false,
                timer: 2800,
                timerProgressBar: true,
            });
        } else {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'Não foi possível copiar automaticamente.',
                showConfirmButton: false,
                timer: 2500,
            });
        }
    };

    const handleDownloadCampaignImage = async (campaign, initialImageUrl) => {
        if (downloadingImageId === campaign.id) return;
        setDownloadingImageId(campaign.id);

        try {
            let targetUrl = initialImageUrl;
            if (!targetUrl && campaign.featured_song?.has_topmidia_image_assets) {
                targetUrl = await ensureTopMidiaShareImage(campaign);
            }
            if (!targetUrl) {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'info',
                    title: 'Nenhuma imagem disponível para download.',
                    showConfirmButton: false,
                    timer: 2500,
                });
                return;
            }

            const baseName = `campanha-${(campaign.campaign_code || campaign.id).toString().toLowerCase()}`;
            try {
                const res = await fetch(targetUrl, { credentials: 'same-origin' });
                if (!res.ok) throw new Error('Falha ao baixar imagem');
                const blob = await res.blob();
                const mime = (blob.type || '').toLowerCase();
                const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
                const blobUrl = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = `${baseName}.${ext}`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
            } catch (_) {
                const link = document.createElement('a');
                link.href = targetUrl;
                link.download = `${baseName}.jpg`;
                link.target = '_blank';
                link.rel = 'noreferrer';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
        } finally {
            setDownloadingImageId(null);
        }
    };

    const renderShareMessageBlock = (item, compact = false) => {
        const draftMessage = getCurrentShareMessage(item);
        const savedMessage = getSavedShareMessage(item);
        const defaultMessage = getDefaultShareMessage(item);
        const messageError = shareMessageErrors[item.id] || '';
        const status = shareMessageStatus[item.id] || 'idle';
        const isDirty = draftMessage.trim() !== String(savedMessage || '').trim();
        const isDifferentFromDefault = draftMessage.trim() !== defaultMessage.trim();
        const previewText = draftMessage.trim();

        return (
            <div className="space-y-2.5 w-full min-w-0">
                {/* Campo editável da mensagem acima do card da URL */}
                <div>
                    <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                        <label
                            htmlFor={`campaign-share-msg-${item.id}`}
                            className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5"
                        >
                            <i className="fas fa-pen text-indigo-500 text-[9px]" />
                            <span>Mensagem de Divulgação</span>
                        </label>

                        {!isTrashView && (
                            <div className="flex items-center gap-2">
                                {status === 'saving' && (
                                    <span className="text-[10px] font-semibold text-indigo-600 flex items-center gap-1">
                                        <i className="fas fa-spinner fa-spin text-[9px]" /> Salvando...
                                    </span>
                                )}
                                {status === 'saved' && !isDirty && !messageError && (
                                    <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1">
                                        <i className="fas fa-check text-[9px]" /> Salvo
                                    </span>
                                )}
                                {isDirty && !messageError && status !== 'saving' && (
                                    <button
                                        type="button"
                                        onClick={() => handleShareMessageBlur(item)}
                                        className="px-2 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold transition-colors cursor-pointer"
                                    >
                                        Salvar
                                    </button>
                                )}
                                {isDifferentFromDefault && status !== 'saving' && (
                                    <button
                                        type="button"
                                        onClick={() => handleRestoreDefaultShareMessage(item)}
                                        className="text-[10px] font-semibold text-slate-400 hover:text-indigo-600 underline underline-offset-2 transition-colors cursor-pointer"
                                        title="Restaurar mensagem padrão da campanha"
                                    >
                                        Restaurar padrão
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <textarea
                        id={`campaign-share-msg-${item.id}`}
                        value={draftMessage}
                        onChange={(e) => handleShareMessageChange(item, e.target.value)}
                        onBlur={() => handleShareMessageBlur(item)}
                        disabled={isTrashView}
                        rows={compact ? 3 : 2}
                        maxLength={1500}
                        placeholder="Digite a mensagem que será compartilhada junto com o link da campanha (sem inserir URLs)..."
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-medium text-slate-700 leading-relaxed resize-y transition-all focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 ${
                            messageError
                                ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                                : 'border-slate-200 bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20'
                        }`}
                    />

                    {messageError && (
                        <p className="mt-1.5 text-[11px] font-semibold text-red-600 flex items-start gap-1.5 leading-snug" role="alert">
                            <i className="fas fa-exclamation-triangle mt-0.5 shrink-0" />
                            <span>{messageError}</span>
                        </p>
                    )}
                </div>

                {/* Card da URL exibindo a mensagem concatenada com a URL oficial da campanha (sem botão de copiar só a URL) */}
                <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 shadow-2xs space-y-1">
                    <div className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <i className="fas fa-share-nodes text-indigo-400 text-[9px]" />
                        <span>Mensagem Completa com URL da Campanha</span>
                    </div>
                    <div className="text-xs text-slate-700 whitespace-pre-line break-words leading-relaxed select-text">
                        {previewText && <span className="block">{previewText}</span>}
                        <span className={`${previewText ? 'mt-1.5 ' : ''}block font-mono text-[11px] font-semibold text-indigo-600 break-all`}>
                            {item.public_url}
                        </span>
                    </div>
                </div>
            </div>
        );
    };

    const handleToggleStatus = (id) => {
        router.post(`/escritorio-virtual/campanhas/${id}/toggle`, {}, {
            preserveScroll: true,
        });
    };

    const handleDelete = (id, title, isPermanent = false) => {
        const safeTitle = String(title || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        Swal.fire({
            title: isPermanent ? 'Excluir Permanentemente?' : 'Mover para Lixeira?',
            html: isPermanent
                ? `A campanha <strong>"${safeTitle}"</strong> e suas artes geradas serão removidas definitivamente.<br/><small style="color:#dc2626">Esta ação não poderá ser desfeita.</small>`
                : `A campanha <strong>"${safeTitle}"</strong> será desativada e movida para a Lixeira.<br/><small style="color:#64748b">Você poderá restaurá-la ou excluí-la definitivamente na Lixeira.</small>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#EF4444',
            cancelButtonColor: '#6B7280',
            confirmButtonText: isPermanent ? 'Sim, excluir permanentemente' : 'Sim, deletar',
            cancelButtonText: 'Cancelar',
            customClass: { container: '!z-[50000]' },
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(`/escritorio-virtual/campanhas/${id}`, {
                    data: isPermanent ? { permanent: true } : {},
                    preserveScroll: true,
                    onSuccess: () => {
                        setSelectedCampaignIds((prev) => {
                            if (!prev.has(id)) return prev;
                            const next = new Set(prev);
                            next.delete(id);
                            return next;
                        });
                    },
                });
            }
        });
    };

    const handleRestore = (id, title) => {
        Swal.fire({
            title: 'Restaurar Campanha?',
            text: `A campanha "${title}" será restaurada e ficará ativa novamente.`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#10B981',
            cancelButtonColor: '#6B7280',
            confirmButtonText: 'Sim, restaurar',
            cancelButtonText: 'Cancelar',
            customClass: { container: '!z-[50000]' },
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(`/escritorio-virtual/campanhas/${id}/restore`, {}, {
                    preserveScroll: true,
                });
            }
        });
    };

    const handleDuplicate = (id, title) => {
        Swal.fire({
            title: 'Duplicar Campanha?',
            text: `Será criada uma nova campanha com o mesmo escopo de "${title}". A nova campanha terá um link e código únicos.`,
            icon: 'info',
            showCancelButton: true,
            confirmButtonColor: '#4F46E5',
            cancelButtonColor: '#6B7280',
            confirmButtonText: 'Sim, duplicar',
            cancelButtonText: 'Cancelar',
            customClass: { container: '!z-[50000]' },
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(`/escritorio-virtual/campanhas/${id}/duplicate`, {}, {
                    preserveScroll: true,
                });
            }
        });
    };

    const toggleAtmosphere = (name) => {
        setArtOptions((prev) => {
            const exists = prev.musical_atmospheres.includes(name);
            if (exists) {
                return {
                    ...prev,
                    musical_atmospheres: prev.musical_atmospheres.filter((item) => item !== name)
                };
            }
            if (prev.musical_atmospheres.length >= 4) {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'info',
                    title: 'Você pode escolher no máximo 4 atmosferas.',
                    showConfirmButton: false,
                    timer: 2000,
                });
                return prev;
            }
            return {
                ...prev,
                musical_atmospheres: [...prev.musical_atmospheres, name]
            };
        });
    };

    const togglePalette = (paletteItem) => {
        setArtOptions((prev) => {
            const exists = prev.visual_palettes.some((p) => p.name === paletteItem.name);
            if (exists) {
                return {
                    ...prev,
                    visual_palettes: prev.visual_palettes.filter((p) => p.name !== paletteItem.name)
                };
            }
            if (prev.visual_palettes.length >= 2) {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'info',
                    title: 'Você pode escolher no máximo 2 paletas de cores.',
                    showConfirmButton: false,
                    timer: 2000,
                });
                return prev;
            }
            return {
                ...prev,
                visual_palettes: [...prev.visual_palettes, paletteItem]
            };
        });
    };

    // ── PASSO 1: ABRIR MODAL DE CONFIGURAÇÃO DE OPÇÕES DE ARTE DA IA ──
    const handleOpenArtOptionsModal = (campaign) => {
        setSelectedCampaignForArt(campaign);
        const filteredTemplates = campaignTemplates.filter((tpl) => tpl.type === (campaign?.target_type || 'SONG'));
        const firstTemplate = filteredTemplates[0];

        setArtOptions((prev) => ({
            ...prev,
            selected_template_id: firstTemplate ? firstTemplate.id : null,
            aspect_ratio: firstTemplate?.aspect_ratio || prev.aspect_ratio || '1:1',
        }));
        setIsOptionsModalOpen(true);
    };

    // Abre o zoom fechando o modal de opções (evita conflito de stacking context)
    const handleOpenZoom = (tpl, e) => {
        if (e) e.stopPropagation();
        setIsOptionsModalOpen(false);
        setZoomTemplate(tpl);
    };

    // Fecha o zoom e reabre o modal de opções
    const handleCloseZoom = () => {
        setZoomTemplate(null);
        setIsOptionsModalOpen(true);
    };

    // Seleciona o template a partir do zoom e reabre o modal de opções
    const handleSelectFromZoom = (tpl) => {
        setArtOptions((prev) => ({
            ...prev,
            selected_template_id: tpl.id,
            aspect_ratio: tpl.aspect_ratio || prev.aspect_ratio,
        }));
        setZoomTemplate(null);
        setIsOptionsModalOpen(true);
    };

    // ── PASSO 2: EXECUÇÃO DA GERAÇÃO DE ARTE DIRETA VIA IA (SEM SWEETALERT DE CARREGAMENTO) ──
    const handleConfirmGenerateArt = async () => {
        if (!selectedCampaignForArt || generatingArtId) return;
        const campaign = selectedCampaignForArt;

        setIsOptionsModalOpen(false);
        setGeneratingArtId(campaign.id);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Gerando sua arte' } }));
        }

        try {
            // Chamada direta via Axios (dispara o loader nativo do layout sem popups sobrepostos)
            const response = await axios.post(`/escritorio-virtual/campanhas/${campaign.id}/generate-art`, {
                aspect_ratio: artOptions.aspect_ratio,
                include_profile_photo: artOptions.include_profile_photo,
                musical_atmospheres: artOptions.musical_atmospheres,
                visual_palettes: artOptions.visual_palettes,
                template_id: artOptions.selected_template_id,
            });

            const json = response.data;

            if (json.success && json.art_url) {
                setArtPreviewUrl(json.art_url);
                setActiveGalleryCampaign(campaign);
                setGalleryArts(json.arts_history || campaign.arts || []);
                
                if (typeof json.user_credits !== 'undefined') {
                    const newCredits = Number(json.user_credits);
                    if (auth.user) auth.user.credits = newCredits;
                    setUserCredits(newCredits);
                    window.dispatchEvent(new CustomEvent('creditsUpdated', { detail: { credits: newCredits } }));
                } else {
                    window.dispatchEvent(new CustomEvent('creditsUpdated'));
                }

                // Recarregar os dados da página em segundo plano para atualizar os créditos e galerias
                router.reload({ preserveScroll: true });
            } else {
                throw new Error(json.error || 'Falha ao processar arte com IA.');
            }
        } catch (err) {
            console.error('Erro ao gerar arte com IA:', err);
            const errorMsg = err.response?.data?.error || err.response?.data?.message || err.message || 'Não foi possível gerar a arte no momento. Tente novamente mais tarde.';
            Swal.fire({
                icon: 'error',
                title: 'Erro na Geração',
                text: errorMsg,
                confirmButtonColor: '#4F46E5',
            });
        } finally {
            setGeneratingArtId(null);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: '' } }));
            }
        }
    };

    // Frases de destaque, CTAs e nomes de vitrine disponíveis para seleção aleatória
    const HIT_PHRASES = [
        'SEU HIT CHEGOU!', 'O HIT É SEU!', 'SEU NOVO HIT!', 'O HIT CHEGOU!',
        'SEU SOM, SEU HIT!', 'NASCEU UM HIT!', 'VEM AÍ SEU HIT!',
        'SEU SOM VAI BOMBAR!', 'TEM HIT NA ÁREA!', 'PREPARE-SE: É HIT!',
    ];
    const CTA_PHRASES = [
        'ASSEGURE JÁ SEU LICENCIAMENTO!', 'GARANTA JÁ SEU LICENCIAMENTO!',
        'LICENCIE SEU HIT AGORA!', 'PROTEJA SEU HIT!',
        'SEU HIT MERECE LICENCIAMENTO!', 'GARANTA O LICENCIAMENTO DO SEU HIT!',
        'SEU HIT, DEVIDAMENTE LICENCIADO!', 'NÃO DEIXE SEU HIT ESPERAR!',
        'LICENCIE AGORA. GARANTA SEU HIT!', 'SEU HIT ESTÁ PRONTO PARA SER LICENCIADO!',
    ];
    const VITRINE_NAMES = [
        'VITRINE DE SUCESSOS', 'VITRINE DOS HITS', 'VITRINE MUSICAL'
    ];

    // Frases de destaque, CTAs e ângulos para Promoters (Microfranquia Musical)
    const PROMOTER_HEADLINES = [
        'SEJA UM PROMOTER OFICIAL',
        'SUA MICROFRANQUIA MUSICAL',
        'LUCRE COM O MERCADO DA MÚSICA!',
        'TRANSFORME CONTATOS EM COMISSÕES',
        'GANHE COMISSÕES NO MERCADO MUSICAL',
        'SEJA UM PARCEIRO COMERCIAL',
        'CONECTE HITS E RECEBA COMISSÕES',
        'SEU NEGÓCIO NO MERCADO DA MÚSICA',
        'RENDA EXTRA COM MÚSICA',
        'VENDA HITS, GANHE COMISSÕES!',
        'ATIVE SUA MICROFRANQUIA DIGITAL',
        'FAÇA PARTE DOS BASTIDORES DA MÚSICA',
    ];
    const PROMOTER_CTA_PHRASES = [
        'CADASTRE-SE GRATUITAMENTE',
        'QUERO SER UM PROMOTER',
        'COMECE A LUCRAR AGORA',
        'ATIVE SUA MICROFRANQUIA',
        'GARANTA SUA VAGA GRÁTIS',
        'FAÇA SEU CADASTRO GRÁTIS',
        'ENTRE PARA A EQUIPE',
        'COMECE HOJE MESMO',
        'QUERO MINHA MICROFRANQUIA',
        'ACESSAR OPORTUNIDADE',
    ];
    const PROMOTER_ANGLES = [
        'gerenciando sua própria microfranquia musical digital e lucrando com licenciamentos.',
        'monetizando sua rede de contatos e conectando cantores aos maiores hits da plataforma.',
        'atuando como parceiro comercial estratégico nos bastidores da indústria da música com altas comissões.',
        'construindo um negócio lucrativo e escalável no mercado musical sem precisar ser artista.',
        'promovendo o catálogo oficial de hits e recebendo comissões por cada venda realizada.',
    ];

    const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // ── PASSO 1 (PROMPT LIVRE): ABRIR MODAL DE PROMPT LIVRE PERSONALIZADO ──
    const handleOpenCustomPromptModal = (campaign) => {
        setCustomPromptCampaign(campaign);
        setIncludeLyrics(false);

        const artistName  = auth.user.nome_artistico || auth.user.name;
        const hitPhrase   = pickRandom(HIT_PHRASES);
        const ctaPhrase   = pickRandom(CTA_PHRASES);

        let defaultPrompt = '';

        const isPromoter = campaign.campaign_type === 'promoter';
        const isGenres = campaign.campaign_type === 'genres' || campaign.target_type === 'GENRES';
        const isVitrine = !isPromoter && !isGenres && (campaign.campaign_type === 'vitrine' || campaign.target_type === 'PROFILE' || campaign.type === 'PROFILE' || campaign.type === 'vitrine' || campaign.type === 'VITRINE');

        if (isPromoter) {
            const promoterHeadline = pickRandom(PROMOTER_HEADLINES);
            const promoterCta      = pickRandom(PROMOTER_CTA_PHRASES);
            const promoterAngle    = pickRandom(PROMOTER_ANGLES);

            defaultPrompt =
                `Crie uma peça flyer publicitária e profissional convidando pessoas para atuarem como Promoters Oficiais na plataforma compositor.top, ${promoterAngle} ` +
                `Destaque visual atraente para oportunidades de ganhos, comissões sobre vendas, liberdade financeira e parceria de negócios no mercado musical ` +
                `selecionando a frase: "${promoterHeadline}" e o botão de CTA: "${promoterCta}".`;
        } else if (isGenres) {
            const genresList = (campaign.genres || []).map(g => g.name || g).join(', ') || 'gêneros selecionados';
            defaultPrompt =
                `Crie uma peça flyer musical, publicitária e profissional destacando minha seleção de músicas nos estilos ${genresList}. ${artistName}. ` +
                `Destaque visual temático, elegante e comercial para esses gêneros musicais, com efeitos visuais atraentes ` +
                `selecionando a frase: "${hitPhrase}" e o botão de CTA: "${ctaPhrase}".`;
        } else if (isVitrine) {


            const vitrineName = pickRandom(VITRINE_NAMES);
            defaultPrompt =
                `Crie uma peça flyer musical, publicitária, musical e profissional para a minha ${vitrineName}. ${artistName}. ` +
                `Destaque visual para as fontes não uma fonte com tamanho exagerado mas efeitos visuais atraentes e comerciais ` +
                `selecionando a frase: "${hitPhrase}" e o botão de CTA: "${ctaPhrase}".`;
        } else {
            const song        = campaign.featured_song;
            const songName    = song ? song.title : campaign.title;

            // Gêneros musicais do artista (vêm no perfil ou na música)
            const genres = (
                (song && song.genre ? [song.genre] : [])
                .concat(auth.user.genres ? auth.user.genres.map(g => g.name || g) : [])
            ).filter(Boolean);
            const genreStr = genres.length > 0 ? genres.slice(0, 3).join(', ') : 'musical';

            defaultPrompt =
                `Crie uma peça flyer ${genreStr}, publicitário, musical e profissional para a música "${songName}" de ${artistName}. ` +
                `Destaque visual para as fontes não uma fonte com tamanho exagerado mas efeitos visuais atraentes e comerciais ` +
                `selecionando a frase: "${hitPhrase}" e o botão de CTA: "${ctaPhrase}".`;
        }


        setCustomPromptOptions(prev => ({
            ...prev,
            include_profile_photo: isPromoter ? false : prev.include_profile_photo,
        }));

        setCustomPromptText(defaultPrompt);
        setIsCustomPromptModalOpen(true);
    };


    const handleCustomPromptImageAdd = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        if (customPromptImages.length + files.length > 3) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'info',
                title: 'Você pode anexar no máximo 3 imagens de referência.',
                showConfirmButton: false,
                timer: 2000,
            });
        }

        files.slice(0, 3 - customPromptImages.length).forEach((file) => {
            if (!file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                setCustomPromptImages((prev) => [...prev, event.target.result]);
            };
            reader.readAsDataURL(file);
        });

        e.target.value = '';
    };

    const handlePasteImageFromClipboard = (event) => {
        const clipboardItems = event.clipboardData ? event.clipboardData.items : null;
        if (!clipboardItems) return;

        let pasted = false;
        for (let i = 0; i < clipboardItems.length; i++) {
            const item = clipboardItems[i];
            if (item.type.indexOf('image') !== -1) {
                const file = item.getAsFile();
                if (!file) continue;

                setCustomPromptImages((prev) => {
                    if (prev.length >= 3) {
                        Swal.fire({
                            toast: true,
                            position: 'top-end',
                            icon: 'info',
                            title: 'Você pode anexar no máximo 3 imagens de referência.',
                            showConfirmButton: false,
                            timer: 2000,
                        });
                        return prev;
                    }
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        setCustomPromptImages((current) => [...current, e.target.result]);
                    };
                    reader.readAsDataURL(file);
                    return prev;
                });
                pasted = true;
            }
        }

        if (pasted) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Imagem colada da área de transferência!',
                showConfirmButton: false,
                timer: 2000,
                didOpen: () => {
                    const c = Swal.getContainer();
                    if (c) c.style.zIndex = '999999';
                }
            });
        }
    };

    const handleReadClipboardButton = async () => {
        try {
            if (!navigator.clipboard || !navigator.clipboard.read) {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'info',
                    title: 'Cole com Ctrl+V / Cmd+V dentro do campo de texto.',
                    showConfirmButton: false,
                    timer: 2500,
                    didOpen: () => {
                        const c = Swal.getContainer();
                        if (c) c.style.zIndex = '999999';
                    }
                });
                return;
            }

            const items = await navigator.clipboard.read();
            let found = false;

            for (const item of items) {
                for (const type of item.types) {
                    if (type.startsWith('image/')) {
                        const blob = await item.getType(type);
                        setCustomPromptImages((prev) => {
                            if (prev.length >= 3) {
                                Swal.fire({
                                    toast: true,
                                    position: 'top-end',
                                    icon: 'info',
                                    title: 'Você pode anexar no máximo 3 imagens de referência.',
                                    showConfirmButton: false,
                                    timer: 2000,
                                    didOpen: () => {
                                        const c = Swal.getContainer();
                                        if (c) c.style.zIndex = '999999';
                                    }
                                });
                                return prev;
                            }
                            const reader = new FileReader();
                            reader.onload = (e) => {
                                setCustomPromptImages((current) => [...current, e.target.result]);
                            };
                            reader.readAsDataURL(blob);
                            return prev;
                        });
                        found = true;
                    }
                }
            }

            if (found) {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Imagem colada da área de transferência!',
                    showConfirmButton: false,
                    timer: 2000,
                    didOpen: () => {
                        const c = Swal.getContainer();
                        if (c) c.style.zIndex = '999999';
                    }
                });
            } else {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'info',
                    title: 'Nenhuma imagem encontrada na área de transferência.',
                    showConfirmButton: false,
                    timer: 2000,
                    didOpen: () => {
                        const c = Swal.getContainer();
                        if (c) c.style.zIndex = '999999';
                    }
                });
            }
        } catch (err) {
            console.warn('Clipboard Read Error:', err);
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'info',
                title: 'Cole com Ctrl+V / Cmd+V dentro da caixa de texto.',
                showConfirmButton: false,
                timer: 2500,
                didOpen: () => {
                    const c = Swal.getContainer();
                    if (c) c.style.zIndex = '999999';
                }
            });
        }
    };

    const handleCustomPromptImageRemove = (index) => {
        setCustomPromptImages((prev) => prev.filter((_, i) => i !== index));
    };

    const validatePromptContactInfo = (text) => {
        if (!text) return null;
        const lower = text.toLowerCase();

        // E-mails convencionais e camuflados (user@domain.com, joaoarrobagmailcom, etc.)
        if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(lower) ||
            /[a-z0-9._%+-]+(?:arroba|\(arroba\)|\[arroba\])[a-z0-9.-]+(?:ponto|\.)[a-z]{2,}/i.test(lower) ||
            /[a-z0-9._%+-]+arroba[a-z0-9.-]+(gmail|hotmail|yahoo|outlook|live|icloud|bol|uol)/i.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir endereços de e-mail no prompt.';
        }

        // URLs / links
        if (/(https?:\/\/|www\.)[a-z0-9.-]+\.[a-z]{2,}/i.test(lower) ||
            /\b(facebook|instagram|tiktok|youtube|twitter|x\.com|linkedin|whatsapp|telegram|kwai|spotify|deezer)\.(com|com\.br|net|me|gg|link|app)\b/i.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir links ou URLs no prompt.';
        }

        // Perfis de redes sociais
        if (/(?:@|insta\s*:|instagram\s*:|fb\s*:|facebook\s*:|tiktok\s*:|zap\s*:|whats\s*:|whatsapp\s*:)\s*@?[a-z0-9._]{3,30}/i.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir nomes de perfil em redes sociais (@usuário) no prompt.';
        }

        // Números de telefone (dígitos)
        if (/(?:\+?55\s*)?(?:\(?\b[1-9]{2}\)?\s*)?(?:9\s*)?[6-9]\d{3}[-\s\.]?\d{4}\b/.test(lower) || /\b[6-9]\d{7,10}\b/.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir números de telefone no prompt.';
        }

        // Números de telefone por extenso em português (sequência contígua de 5 ou mais palavras de números)
        if (/(?:\b(?:zero|dois|duas|três|tres|quatro|cinco|seis|meia|sete|oito|nove|um|uma)\b[\s,\.-]*){5,}/i.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir números de telefone por extenso no prompt.';
        }

        return null;
    };

    // ── PASSO 2 (PROMPT LIVRE): SUBMETER DIRETO PARA A IA ──
    const handleConfirmGenerateCustomPromptArt = async () => {
        if (!customPromptCampaign || generatingArtId) return;
        if (!customPromptText.trim()) {
            Swal.fire({
                icon: 'warning',
                title: 'Prompt Vazio',
                text: 'Por favor, digite as instruções no campo de texto antes de confirmar.',
                confirmButtonColor: '#4F46E5',
            });
            return;
        }

        const contactError = validatePromptContactInfo(customPromptText);
        if (contactError) {
            Swal.fire({
                icon: 'warning',
                title: 'Dados de Contato Detectados',
                text: contactError,
                confirmButtonColor: '#4F46E5',
            });
            return;
        }

        const campaign = customPromptCampaign;

        // Montar prompt final — se `includeLyrics` estiver ativo, appenda a letra
        let finalPrompt = customPromptText.trim();
        if (includeLyrics && campaign.featured_song && campaign.featured_song.lyrics) {
            const lyrics = campaign.featured_song.lyrics.replace(/<[^>]+>/g, '').trim();
            finalPrompt +=
                `\n\nTambém adicione elementos dentro do contexto da letra da música na arte.\nSegue letra da música:\n${lyrics}`;
        }

        setIsCustomPromptModalOpen(false);
        setGeneratingArtId(campaign.id);

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Gerando arte via prompt livre...' } }));
        }

        try {
            const response = await axios.post(`/escritorio-virtual/campanhas/${campaign.id}/generate-art`, {
                custom_prompt: finalPrompt,
                custom_images: customPromptImages,
                aspect_ratio: customPromptOptions.aspect_ratio,
                include_profile_photo: customPromptOptions.include_profile_photo,
            });

            const json = response.data;

            if (json.success && json.art_url) {
                setArtPreviewUrl(json.art_url);
                setActiveGalleryCampaign(campaign);
                setGalleryArts(json.arts_history || campaign.arts || []);
                if (typeof json.user_credits !== 'undefined') {
                    const newCredits = Number(json.user_credits);
                    if (auth.user) auth.user.credits = newCredits;
                    setUserCredits(newCredits);
                    window.dispatchEvent(new CustomEvent('creditsUpdated', { detail: { credits: newCredits } }));
                } else {
                    window.dispatchEvent(new CustomEvent('creditsUpdated'));
                }
                router.reload({ preserveScroll: true });
            } else {
                throw new Error(json.error || 'Falha ao processar arte com IA.');
            }
        } catch (err) {
            console.error('Erro ao gerar arte com IA via prompt livre:', err);
            const errorMsg = err.response?.data?.error || err.response?.data?.message || err.message || 'Não foi possível gerar a arte no momento. Tente novamente mais tarde.';
            Swal.fire({
                icon: 'error',
                title: 'Erro na Geração',
                text: errorMsg,
                confirmButtonColor: '#4F46E5',
            });
        } finally {
            setGeneratingArtId(null);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: '' } }));
            }
        }
    };

    // ── ABRIR MODAL DE DETALHES / MÚSICAS CLICADAS E AUDIÇÕES ──
    const refreshDetailsData = async (campaignId, isSilent = false) => {
        if (!isSilent) {
            setLoadingDetails(true);
        }
        try {
            const response = await axios.get(`/escritorio-virtual/campanhas/${campaignId}/details`);
            if (response.data.success) {
                if (response.data.campaign) {
                    setDetailsCampaign(response.data.campaign);
                }
                setCampaignPlays(response.data.plays || []);
                setCampaignTimeline(response.data.timeline || []);
            }
        } catch (err) {
            console.error('Erro ao carregar detalhes da campanha:', err);
        } finally {
            if (!isSilent) {
                setLoadingDetails(false);
            }
        }
    };

    const handleOpenDetailsModal = async (campaign) => {
        setDetailsCampaign(campaign);
        setIsDetailsModalOpen(true);
        setCampaignPlays([]);
        setCampaignTimeline([]);
        await refreshDetailsData(campaign.id, false);
    };


    // Auto-refresh do modal de detalhes a cada 5 segundos enquanto estiver aberto
    useEffect(() => {
        if (!isDetailsModalOpen || !detailsCampaign?.id) return;

        const interval = setInterval(() => {
            refreshDetailsData(detailsCampaign.id, true);
        }, 5000);

        return () => clearInterval(interval);
    }, [isDetailsModalOpen, detailsCampaign?.id]);

    // ── ABRIR GALERIA DE HISTÓRICO DE ARTES DA CAMPANHA ──
    const handleOpenGalleryModal = (campaign) => {
        const history = campaign.arts || [];
        const initialUrl = campaign.generated_art_url || (history[0] ? history[0].art_url : null);
        setActiveGalleryCampaign(campaign);
        setGalleryArts(history);
        setArtPreviewUrl(initialUrl);
    };

    // ── ABRIR MODAL DE EDIÇÃO DE ARTE ──
    const handleOpenEditArtModal = () => {
        const isPromoter = activeGalleryCampaign?.campaign_type === 'promoter';
        const isGenres = activeGalleryCampaign?.campaign_type === 'genres';
        const userName = auth.user.nome_artistico || auth.user.name || 'Nome do Artista';
        const campaignSong = activeGalleryCampaign?.featured_song?.title
            || activeGalleryCampaign?.featuredSong?.title
            || 'Título da Música';
        const defaultPrompt = isPromoter
            ? 'Aplique os ajustes visuais mantendo o estilo de microfranquia e oportunidade musical para Promoters na compositor.top.'
            : (isGenres
                ? `Aplique os ajustes visuais mantendo a identidade visual e o destaque para os gêneros musicais selecionados.`
                : `Aplique a correção nos textos para: ${userName} e ${campaignSong}`);
        setEditArtPrompt(defaultPrompt);


        // Resolver o template_id a partir do item ativo na galeria
        const activeArtObj = galleryArts.find(a => a.art_url === artPreviewUrl);
        const templateIdToUse = activeArtObj ? activeArtObj.template_id : null;

        setEditArtTemplateId(templateIdToUse);
        setIsEditArtModalOpen(true);
    };

    // ── SUBMETER EDIÇÃO DE ARTE ──
    const handleSubmitEditArt = async () => {
        if (!activeGalleryCampaign || !artPreviewUrl) return;
        if (!editArtPrompt.trim()) {
            Swal.fire({
                icon: 'warning',
                title: 'Prompt Vazio',
                text: 'Digite a instrução de correção antes de continuar.',
                confirmButtonColor: '#4F46E5',
                customClass: { container: '!z-[50000]' },
            });
            return;
        }

        const contactError = validatePromptContactInfo(editArtPrompt);
        if (contactError) {
            Swal.fire({
                icon: 'warning',
                title: 'Dados de Contato Detectados',
                text: contactError,
                confirmButtonColor: '#4F46E5',
                customClass: { container: '!z-[50000]' },
            });
            return;
        }

        setEditingArt(true);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Editando arte com IA...' } }));
        }

        try {
            const response = await axios.post(
                `/escritorio-virtual/campanhas/${activeGalleryCampaign.id}/edit-art`,
                {
                    existing_art_url: artPreviewUrl,
                    edit_prompt: editArtPrompt,
                    template_id: editArtTemplateId,
                }
            );
            const json = response.data;
            if (json.success && json.art_url) {
                setArtPreviewUrl(json.art_url);
                setGalleryArts(json.arts_history || []);
                setIsEditArtModalOpen(false);
                if (typeof json.user_credits !== 'undefined') {
                    const newCredits = Number(json.user_credits);
                    if (auth.user) auth.user.credits = newCredits;
                    setUserCredits(newCredits);
                    window.dispatchEvent(new CustomEvent('creditsUpdated', { detail: { credits: newCredits } }));
                } else {
                    window.dispatchEvent(new CustomEvent('creditsUpdated'));
                }
                router.reload({ preserveScroll: true });
            } else {
                throw new Error(json.error || 'Falha ao editar arte.');
            }
        } catch (err) {
            const errorMsg = err.response?.data?.error || err.message || 'Não foi possível editar a arte no momento.';
            Swal.fire({
                icon: 'error',
                title: 'Erro na Edição',
                text: errorMsg,
                confirmButtonColor: '#4F46E5',
                customClass: { container: '!z-[50000]' },
            });
        } finally {
            setEditingArt(false);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: '' } }));
            }
        }
    };

    // ── EXCLUIR ARTE DO HISTÓRICO ──
    const handleDeleteArt = async (artItem, e) => {
        if (e) e.stopPropagation();
        if (!activeGalleryCampaign || !artItem) return;

        const result = await Swal.fire({
            title: 'Excluir esta arte?',
            text: 'A imagem será removida permanentemente da galeria da campanha.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#EF4444',
            cancelButtonColor: '#64748B',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            customClass: {
                container: '!z-[50000]',
            },
        });

        if (!result.isConfirmed) return;

        try {
            const response = await axios.delete(
                `/escritorio-virtual/campanhas/${activeGalleryCampaign.id}/arts/${artItem.id}`
            );
            const json = response.data;
            if (json.success) {
                const updatedHistory = json.arts_history || [];
                setGalleryArts(updatedHistory);

                // Se a imagem deletada for a atualmente exibida
                if (artPreviewUrl === artItem.art_url) {
                    const nextUrl = json.generated_art_url || (updatedHistory[0] ? updatedHistory[0].art_url : null);
                    setArtPreviewUrl(nextUrl);
                }

                // Se não restou nenhuma arte na galeria, fechar o modal
                if (updatedHistory.length === 0) {
                    setArtPreviewUrl(null);
                    setActiveGalleryCampaign(null);
                }

                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Arte excluída com sucesso!',
                    showConfirmButton: false,
                    timer: 2000,
                    customClass: {
                        container: '!z-[50000]',
                    },
                });

                router.reload({ preserveScroll: true });
            }
        } catch (err) {
            const errorMsg = err.response?.data?.error || err.message || 'Erro ao excluir arte.';
            Swal.fire({
                icon: 'error',
                title: 'Erro ao excluir',
                text: errorMsg,
                confirmButtonColor: '#4F46E5',
                customClass: {
                    container: '!z-[50000]',
                },
            });
        }
    };



    const filteredCampaigns = campaigns.data.filter((item) => {
        const matchesSearch = !searchFilter || 
            item.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
            item.campaign_code.toLowerCase().includes(searchFilter.toLowerCase()) ||
            item.destination.toLowerCase().includes(searchFilter.toLowerCase()) ||
            (item.featured_song && item.featured_song.title.toLowerCase().includes(searchFilter.toLowerCase())) ||
            (item.genres && item.genres.some(g => (g.name || g).toLowerCase().includes(searchFilter.toLowerCase())));
        
        // In trash view, server already filters, so skip status check
        const matchesStatus = isTrashView || statusFilter === 'all' || item.status === statusFilter;
        const matchesType   = typeFilter === 'all' || (item.campaign_type || 'vitrine') === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
    });

    const areAllExpanded = filteredCampaigns.length > 0 && filteredCampaigns.every(c => expandedCampaignIds.has(c.id));

    const toggleExpandAll = () => {
        if (areAllExpanded) {
            setExpandedCampaignIds(new Set());
        } else {
            setExpandedCampaignIds(new Set(filteredCampaigns.map(c => c.id)));
        }
    };

    const visibleCampaignIds = filteredCampaigns.map((c) => c.id);
    const selectedVisibleIds = visibleCampaignIds.filter((id) => selectedCampaignIds.has(id));
    const selectedCount = selectedVisibleIds.length;
    const areAllSelected = visibleCampaignIds.length > 0 && selectedCount === visibleCampaignIds.length;
    const areSomeSelected = selectedCount > 0 && selectedCount < visibleCampaignIds.length;

    const toggleSelectAll = () => {
        if (areAllSelected) {
            setSelectedCampaignIds((prev) => {
                const next = new Set(prev);
                visibleCampaignIds.forEach((id) => next.delete(id));
                return next;
            });
        } else {
            setSelectedCampaignIds((prev) => {
                const next = new Set(prev);
                visibleCampaignIds.forEach((id) => next.add(id));
                return next;
            });
        }
    };

    const handleBulkDelete = () => {
        if (selectedVisibleIds.length === 0 || isBulkProcessing) return;

        const count = selectedVisibleIds.length;
        const label = count === 1 ? '1 campanha selecionada' : `${count} campanhas selecionadas`;

        Swal.fire({
            title: isTrashView
                ? (count === 1 ? 'Excluir Campanha Permanentemente?' : `Excluir ${count} Campanhas Permanentemente?`)
                : (count === 1 ? 'Deletar Campanha Selecionada?' : `Deletar ${count} Campanhas Selecionadas?`),
            html: isTrashView
                ? `Você selecionou <strong>${label}</strong> para exclusão definitiva.<br/><small style="color:#dc2626">As campanhas e suas artes geradas serão removidas permanentemente. Esta ação não pode ser desfeita.</small>`
                : `Você selecionou <strong>${label}</strong>. Elas serão desativadas e movidas para a Lixeira.<br/><small style="color:#64748b">Você poderá restaurá-las ou excluí-las definitivamente na Lixeira.</small>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#EF4444',
            cancelButtonColor: '#6B7280',
            confirmButtonText: isTrashView ? `Sim, excluir (${count})` : `Sim, deletar (${count})`,
            cancelButtonText: 'Cancelar',
            customClass: { container: '!z-[50000]' },
        }).then((result) => {
            if (result.isConfirmed) {
                setIsBulkProcessing(true);
                router.post('/escritorio-virtual/campanhas/bulk-delete', {
                    ids: selectedVisibleIds,
                    permanent: isTrashView,
                }, {
                    preserveScroll: true,
                    onSuccess: () => {
                        setSelectedCampaignIds(new Set());
                    },
                    onFinish: () => {
                        setIsBulkProcessing(false);
                    },
                });
            }
        });
    };

    const handleBulkRestore = () => {
        if (!isTrashView || selectedVisibleIds.length === 0 || isBulkProcessing) return;

        const count = selectedVisibleIds.length;
        Swal.fire({
            title: count === 1 ? 'Restaurar Campanha Selecionada?' : `Restaurar ${count} Campanhas Selecionadas?`,
            text: count === 1
                ? 'A campanha selecionada será restaurada e ficará ativa novamente.'
                : `As ${count} campanhas selecionadas serão restauradas e ficarão ativas novamente.`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#10B981',
            cancelButtonColor: '#6B7280',
            confirmButtonText: `Sim, restaurar (${count})`,
            cancelButtonText: 'Cancelar',
            customClass: { container: '!z-[50000]' },
        }).then((result) => {
            if (result.isConfirmed) {
                setIsBulkProcessing(true);
                router.post('/escritorio-virtual/campanhas/bulk-restore', {
                    ids: selectedVisibleIds,
                }, {
                    preserveScroll: true,
                    onSuccess: () => {
                        setSelectedCampaignIds(new Set());
                    },
                    onFinish: () => {
                        setIsBulkProcessing(false);
                    },
                });
            }
        });
    };

    const headerActions = (
        <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#4f3af6] hover:bg-indigo-700 active:scale-[0.98] text-white font-extrabold text-xs tracking-wider uppercase shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
        >
            <i className="fas fa-plus" /> Nova Campanha
        </button>
    );

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Minhas Divulgações"
            headerSubtitle="GERENCIE SEUS LINKS E CAMPANHAS DE DIVULGAÇÃO."
            headerActions={headerActions}
        >
            <Head title="Minhas Divulgações — Compositor.Top" />

            <style>{`
                @keyframes musicBar1 {
                    0%, 100% { height: 30%; }
                    50% { height: 80%; }
                }
                @keyframes musicBar2 {
                    0%, 100% { height: 100%; }
                    50% { height: 30%; }
                }
                @keyframes musicBar3 {
                    0%, 100% { height: 50%; }
                    50% { height: 100%; }
                }
            `}</style>

            <div className="space-y-6">
                
                {/* ── Barra de Filtros ── */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center">
                    <div className="relative flex-1 min-w-0">
                        <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                        <input
                            type="text"
                            placeholder="Buscar campanha por título, música, código ou canal..."
                            value={searchFilter}
                            onChange={(e) => setSearchFilter(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 bg-white"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            const val = e.target.value;
                            setStatusFilter(val);
                            // For trashed/deleted we need server to apply onlyTrashed()
                            if (val === 'trashed' || (statusFilter === 'trashed' && val !== 'trashed')) {
                                router.get('/escritorio-virtual/campanhas', { status: val === 'trashed' ? 'trashed' : val, type: typeFilter !== 'all' ? typeFilter : undefined }, { preserveState: true, replace: true });
                            }
                        }}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 bg-white w-full sm:w-auto min-w-0"
                    >
                        <option value="all">Todos os status ({statusCounts.all ?? 0})</option>
                        <option value="active">Ativas ({statusCounts.active ?? 0})</option>
                        <option value="paused">Pausadas ({statusCounts.paused ?? 0})</option>
                        <option value="trashed">🗑️ Lixeira ({statusCounts.trashed ?? trashedCount})</option>
                    </select>

                    {/* Filtro por Tipo de Campanha */}
                    <select
                        value={typeFilter}
                        onChange={(e) => {
                            const val = e.target.value;
                            setTypeFilter(val);
                            router.get('/escritorio-virtual/campanhas', { status: statusFilter !== 'all' ? statusFilter : undefined, type: val !== 'all' ? val : undefined }, { preserveState: true, replace: true });
                        }}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 bg-white w-full sm:w-auto min-w-0"
                    >
                        <option value="all">Todos os tipos</option>
                        <option value="vitrine">🎭 Vitrine Musical</option>
                        <option value="song">🎵 Música Específica</option>
                        <option value="genres">🏷️ Gêneros Musicais</option>
                        <option value="promoter">🤝 Captação de Promoters</option>
                    </select>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                            <i className="fas fa-layer-group text-indigo-500" /> Total Campanhas
                        </div>
                        <div className="mt-2 text-3xl font-black text-slate-900">{stats.total_campaigns}</div>
                        <div className="mt-1 text-xs text-slate-400">Links ativos e pausados</div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                            <i className="fas fa-eye text-purple-500" /> Visualizações
                        </div>
                        <div className="mt-2 text-3xl font-black text-slate-900">{stats.total_views}</div>
                        <div className="mt-1 text-xs text-slate-400">Acessos à vitrine via link</div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                            <i className="fas fa-play text-emerald-500" /> Audições
                        </div>
                        <div className="mt-2 text-3xl font-black text-slate-900">{stats.total_plays}</div>
                        <div className="mt-1 text-xs text-slate-400">Plays rastreados</div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                            <i className="fas fa-handshake text-amber-500" /> Oportunidades
                        </div>
                        <div className="mt-2 text-3xl font-black text-slate-900">{stats.total_leads}</div>
                        <div className="mt-1 text-xs text-slate-400">Interesses gerados</div>
                    </div>
                </div>

                {/* Campanhas Table / Cards */}
                <div className={`bg-white rounded-3xl border shadow-sm overflow-hidden ${isTrashView ? 'border-red-200' : 'border-slate-100'}`}>
                    <div className={`p-4 sm:p-6 border-b flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${isTrashView ? 'border-red-100 bg-red-50/40' : 'border-purple-100 bg-purple-50/40'}`}>
                        <div>
                            {isTrashView ? (
                                <>
                                    <h2 className="text-xl font-bold text-red-800 flex items-center gap-2">
                                        <i className="fas fa-trash-alt text-red-500" /> Lixeira de Campanhas
                                    </h2>
                                    <p className="text-xs text-red-500 mt-1">Campanhas removidas. Você pode restaurá-las, duplicar o escopo ou excluí-las permanentemente.</p>
                                </>
                            ) : (
                                <>
                                    <h2 className="text-xl font-bold text-purple-800 flex items-center gap-2">
                                        <i className="fas fa-bullhorn text-purple-500" /> Suas Campanhas de Divulgação
                                    </h2>
                                    <p className="text-xs text-purple-500 mt-1">Acompanhe o desempenho de cada link gerado em tempo real</p>
                                </>
                            )}
                        </div>

                        {/* Controles de seleção, visualização: Lista / Grade e Expandir Tudo */}
                        {filteredCampaigns.length > 0 && (
                            <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end flex-wrap">
                                <button
                                    type="button"
                                    onClick={toggleSelectAll}
                                    className={`px-3.5 py-2 rounded-2xl border text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer ${
                                        areAllSelected || areSomeSelected
                                            ? isTrashView
                                                ? 'bg-red-50 border-red-300 text-red-700 hover:bg-red-100'
                                                : 'bg-indigo-50 border-indigo-300 text-indigo-700 hover:bg-indigo-100'
                                            : 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-700'
                                    }`}
                                    title={areAllSelected ? 'Desmarcar todas as campanhas visíveis' : 'Selecionar todas as campanhas visíveis'}
                                >
                                    <span
                                        className={`w-4 h-4 rounded flex items-center justify-center border transition-all ${
                                            areAllSelected || areSomeSelected
                                                ? isTrashView
                                                    ? 'bg-red-600 border-red-600 text-white'
                                                    : 'bg-indigo-600 border-indigo-600 text-white'
                                                : 'bg-white border-slate-300'
                                        }`}
                                    >
                                        {areAllSelected ? (
                                            <i className="fas fa-check text-[9px]" />
                                        ) : areSomeSelected ? (
                                            <i className="fas fa-minus text-[9px]" />
                                        ) : null}
                                    </span>
                                    <span>{areAllSelected ? 'Desmarcar Todas' : 'Selecionar Todas'}</span>
                                </button>

                                <div className="inline-flex p-1 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('list')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${viewMode === 'list' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
                                        title="Visualização em Lista"
                                    >
                                        <i className="fas fa-list-ul text-xs" />
                                        <span>Lista</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('grid')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${viewMode === 'grid' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
                                        title="Visualização em Grade"
                                    >
                                        <i className="fas fa-table-cells-large text-xs" />
                                        <span>Grade</span>
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={toggleExpandAll}
                                    className="px-3.5 py-2 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                                    title={areAllExpanded ? 'Recolher detalhes de todas as campanhas' : 'Expandir detalhes de todas as campanhas'}
                                >
                                    <i className={`fas ${areAllExpanded ? 'fa-compress-arrows-alt' : 'fa-expand-arrows-alt'} text-indigo-600 text-xs`} />
                                    <span>{areAllExpanded ? 'Recolher Tudo' : 'Expandir Tudo'}</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Barra de Ações em Lote quando há campanhas selecionadas */}
                    {selectedCount > 0 && (
                        <div className={`px-4 sm:px-6 py-3 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                            isTrashView
                                ? 'bg-red-50/90 border-red-200'
                                : 'bg-indigo-50/90 border-indigo-200'
                        }`}>
                            <div className="flex items-center gap-3 flex-wrap">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold shadow-2xs ${
                                    isTrashView
                                        ? 'bg-red-600 text-white'
                                        : 'bg-indigo-600 text-white'
                                }`}>
                                    <i className="fas fa-check-double text-[10px]" />
                                    {selectedCount === 1 ? '1 campanha selecionada' : `${selectedCount} campanhas selecionadas`}
                                </span>

                                {!areAllSelected && (
                                    <button
                                        type="button"
                                        onClick={toggleSelectAll}
                                        className={`text-xs font-bold underline underline-offset-2 cursor-pointer ${
                                            isTrashView ? 'text-red-700 hover:text-red-900' : 'text-indigo-700 hover:text-indigo-900'
                                        }`}
                                    >
                                        Selecionar todas ({visibleCampaignIds.length})
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={clearSelection}
                                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                                >
                                    Limpar seleção
                                </button>
                            </div>

                            <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end flex-wrap">
                                {isTrashView && (
                                    <button
                                        type="button"
                                        onClick={handleBulkRestore}
                                        disabled={isBulkProcessing}
                                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
                                    >
                                        <i className={`fas ${isBulkProcessing ? 'fa-spinner fa-spin' : 'fa-undo'} text-xs`} />
                                        <span>Restaurar ({selectedCount})</span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={handleBulkDelete}
                                    disabled={isBulkProcessing}
                                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
                                >
                                    <i className={`fas ${isBulkProcessing ? 'fa-spinner fa-spin' : 'fa-trash-alt'} text-xs`} />
                                    <span>
                                        {isTrashView
                                            ? `Excluir Permanentemente (${selectedCount})`
                                            : `Deletar Selecionadas (${selectedCount})`}
                                    </span>
                                </button>
                            </div>
                        </div>
                    )}

                    {filteredCampaigns.length === 0 ? (
                        <div className="py-16 px-4 text-center bg-white">
                            {isTrashView ? (
                                /* ── Lixeira vazia ── */
                                <>
                                    <div className="w-20 h-20 mx-auto rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-300 mb-4 text-4xl">
                                        <i className="fas fa-trash-alt" />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-500">Lixeira vazia</h3>
                                    <p className="text-slate-400 text-sm mt-1">Nenhuma campanha removida por aqui.</p>
                                </>
                            ) : (
                                /* ── Estado vazio normal ── */
                                <>
                                    <div className="w-20 h-20 mx-auto rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mb-4 text-3xl">
                                        <i className="fas fa-bullhorn" />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-800">Nenhuma campanha encontrada</h3>
                                    <p className="text-slate-500 text-sm max-w-md mx-auto mt-2">
                                        {campaigns.data.length === 0 ? 'Crie sua primeira campanha para destacar uma música na vitrine e compartilhar com link rastreável.' : 'Nenhuma campanha corresponde aos filtros selecionados.'}
                                    </p>
                                    {campaigns.data.length === 0 && (
                                        <button
                                            onClick={() => setIsCreateModalOpen(true)}
                                            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#4f3af6] hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition-all cursor-pointer"
                                        >
                                            <i className="fas fa-plus" /> Criar Primeira Campanha
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    ) : (
                        <div className={`p-3.5 sm:p-6 bg-slate-100/70 border-t border-slate-100 ${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5' : 'space-y-3.5 sm:space-y-4'}`}>
                            {filteredCampaigns.map((item) => {
                                const isExpanded = expandedCampaignIds.has(item.id);
                                const isSelected = selectedCampaignIds.has(item.id);
                                const artsCount = (item.arts && item.arts.length) || (item.generated_art_url ? 1 : 0);
                                const mainArtUrl = item.generated_art_url || (item.arts && item.arts[0] ? item.arts[0].art_url : null);
                                const fallbackTopMidiaUrl = !mainArtUrl
                                    ? (topMidiaShareUrls[item.id] || item.topmidia_share_image_url || null)
                                    : null;
                                const fallbackCoverUrl = !mainArtUrl && !fallbackTopMidiaUrl
                                    ? (item.fallback_cover_share_url || item.featured_song?.cover_url || null)
                                    : null;
                                const fallbackPreviewUrl = fallbackTopMidiaUrl || fallbackCoverUrl;
                                const isPromoterTopMidia = Boolean(item.use_promoter_topmidia_image);
                                const fallbackPreviewBadge = fallbackTopMidiaUrl
                                    ? (isPromoterTopMidia ? 'Promoter 1:1' : 'TopMídia 1:1')
                                    : (fallbackCoverUrl ? 'Capa 1:1' : null);
                                const downloadableArtUrl = mainArtUrl || fallbackPreviewUrl;
                                const canDownloadImage = Boolean(
                                    downloadableArtUrl || (!mainArtUrl && item.featured_song?.has_topmidia_image_assets)
                                );
                                const campaignType = item.campaign_type || 'vitrine';
                                const isPromoterCampaign = campaignType === 'promoter';
                                const isSongCampaign = campaignType === 'song';
                                const isGenresCampaign = campaignType === 'genres';

                                // Badges de tipo
                                const typeBadge = isPromoterCampaign
                                    ? { label: 'Promoters', icon: 'fas fa-handshake', cls: 'bg-orange-100 text-orange-700 border-orange-200' }
                                    : isGenresCampaign
                                        ? { label: 'Gêneros', icon: 'fas fa-tags', cls: 'bg-pink-100 text-pink-700 border-pink-200' }
                                        : isSongCampaign
                                            ? { label: 'Música', icon: 'fas fa-music', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' }
                                            : { label: 'Vitrine', icon: 'fas fa-store', cls: 'bg-violet-100 text-violet-700 border-violet-200' };

                                const cardTheme = isPromoterCampaign
                                    ? {
                                        border: 'border-orange-200/90',
                                        accentBorder: 'border-l-[5px] border-l-orange-500',
                                        gridAccentBorder: 'border-t-[5px] border-t-orange-500',
                                        headerBg: 'bg-orange-50/40',
                                    }
                                    : isGenresCampaign
                                        ? {
                                            border: 'border-pink-200/90',
                                            accentBorder: 'border-l-[5px] border-l-pink-500',
                                            gridAccentBorder: 'border-t-[5px] border-t-pink-500',
                                            headerBg: 'bg-pink-50/40',
                                        }
                                        : isSongCampaign
                                            ? {
                                                border: 'border-emerald-200/90',
                                                accentBorder: 'border-l-[5px] border-l-emerald-500',
                                                gridAccentBorder: 'border-t-[5px] border-t-emerald-500',
                                                headerBg: 'bg-emerald-50/40',
                                            }
                                            : {
                                                border: 'border-violet-200/90',
                                                accentBorder: 'border-l-[5px] border-l-violet-500',
                                                gridAccentBorder: 'border-t-[5px] border-t-violet-500',
                                                headerBg: 'bg-violet-50/30',
                                            };

                                /* ──────────────────────────────────────────────
                                   MODO GRADE (GRID VIEW)
                                ────────────────────────────────────────────── */
                                if (viewMode === 'grid') {
                                    return (
                                        <div
                                            key={item.id}
                                            className={`bg-white rounded-2xl sm:rounded-3xl border ${cardTheme.border} ${cardTheme.gridAccentBorder} shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between ${
                                                isSelected
                                                    ? isTrashView
                                                        ? 'ring-2 ring-red-500/80 ring-offset-1'
                                                        : 'ring-2 ring-indigo-500/80 ring-offset-1'
                                                    : ''
                                            }`}
                                        >
                                            {/* Topo do Card */}
                                            <div className={`p-4 sm:p-5 ${cardTheme.headerBg} border-b border-slate-100/80 space-y-2.5`}>
                                                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <button
                                                            type="button"
                                                            role="checkbox"
                                                            aria-checked={isSelected}
                                                            aria-label={`Selecionar campanha ${item.title}`}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleSelectCampaign(item.id);
                                                            }}
                                                            className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                                                isSelected
                                                                    ? isTrashView
                                                                        ? 'bg-red-600 border-red-600 text-white shadow-xs'
                                                                        : 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                                                                    : 'bg-white border-slate-300 hover:border-indigo-500'
                                                            }`}
                                                            title={isSelected ? 'Desmarcar campanha' : 'Selecionar campanha'}
                                                        >
                                                            {isSelected && <i className="fas fa-check text-[10px]" />}
                                                        </button>
                                                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                                                            {item.campaign_code}
                                                        </span>
                                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${typeBadge.cls}`}>
                                                            <i className={typeBadge.icon} /> {typeBadge.label}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                                                            <i className="fas fa-share-alt mr-1 text-slate-500" /> {item.destination}
                                                        </span>
                                                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${item.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                                            {item.status === 'active' ? '● Ativa' : '○ Pausada'}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div>
                                                    <h3 className="text-base font-bold text-slate-900 tracking-tight line-clamp-1" title={item.title}>
                                                        {item.title}
                                                    </h3>
                                                    <div className="mt-1 text-[11px] text-slate-500 truncate">
                                                        {item.featured_song ? (
                                                            <span className="text-indigo-600 font-semibold">
                                                                <i className="fas fa-music mr-1" /> Música: {item.featured_song.title}
                                                            </span>
                                                        ) : isGenresCampaign ? (
                                                            <span className="text-pink-700 font-semibold" title={(item.genres || []).map(g => g.name || g).join(', ')}>
                                                                <i className="fas fa-tags mr-1" /> Gêneros: {(item.genres || []).map(g => g.name || g).join(', ') || 'Gêneros selecionados'}
                                                            </span>
                                                        ) : (
                                                            <span className={isPromoterCampaign ? 'text-orange-700 font-semibold' : 'text-slate-600'}>
                                                                <i className={`${isPromoterCampaign ? 'fas fa-handshake mr-1' : 'fas fa-store mr-1'}`} />
                                                                {isPromoterCampaign ? 'Captação de Promoters' : 'Vitrine Geral'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Métricas Resumidas */}
                                            <div className="p-4 bg-white space-y-3 flex-1">
                                                <div 
                                                    onClick={() => handleOpenDetailsModal(item)}
                                                    className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-center cursor-pointer hover:bg-indigo-50/40 hover:border-indigo-100 transition-all"
                                                    title="Ver audiometria completa"
                                                >
                                                    <div>
                                                        <div className="text-sm font-black text-slate-900 leading-none">{item.views_count}</div>
                                                        <div className="text-[9px] uppercase font-bold text-slate-400 mt-1">Views</div>
                                                    </div>
                                                    {!isPromoterCampaign ? (
                                                        <div className="border-x border-slate-200/60">
                                                            <div className="text-sm font-black text-emerald-600 leading-none">{item.plays_count}</div>
                                                            <div className="text-[9px] uppercase font-bold text-slate-400 mt-1">Plays</div>
                                                        </div>
                                                    ) : (
                                                        <div className="border-x border-slate-200/60">
                                                            <div className="text-sm font-black text-slate-400 leading-none">—</div>
                                                            <div className="text-[9px] uppercase font-bold text-slate-400 mt-1">Plays</div>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <div className={`text-sm font-black leading-none ${isPromoterCampaign ? 'text-orange-600' : 'text-amber-600'}`}>{item.leads_count}</div>
                                                        <div className="text-[9px] uppercase font-bold text-slate-400 mt-1">
                                                            {isPromoterCampaign ? 'Promoters' : 'Leads'}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Detalhes Expandidos em Grade */}
                                                {isExpanded && (
                                                    <div className="space-y-3 pt-2 border-t border-slate-100 animate-in fade-in duration-200">
                                                        {mainArtUrl ? (
                                                            <CampaignCardArtPreview
                                                                src={mainArtUrl}
                                                                title={item.title}
                                                                artsCount={artsCount}
                                                                variant="grid"
                                                                onClick={() => handleOpenGalleryModal(item)}
                                                            />
                                                        ) : fallbackPreviewUrl ? (
                                                            <CampaignCardArtPreview
                                                                src={fallbackPreviewUrl}
                                                                title={item.featured_song?.title || item.title}
                                                                artsCount={0}
                                                                variant="grid"
                                                                badgeLabel={fallbackPreviewBadge}
                                                                onClick={() => setTopMidiaLightbox({
                                                                    url: fallbackPreviewUrl,
                                                                    title: item.title,
                                                                    songTitle: item.featured_song?.title || '',
                                                                    isCoverFallback: !fallbackTopMidiaUrl,
                                                                    isPromoterTopMidia,
                                                                })}
                                                            />
                                                        ) : null}

                                                        {canDownloadImage && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDownloadCampaignImage(item, downloadableArtUrl)}
                                                                disabled={downloadingImageId === item.id}
                                                                className="w-full px-3 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                                                                title="Baixar imagem da campanha"
                                                            >
                                                                <i className={`fas ${downloadingImageId === item.id ? 'fa-spinner fa-spin' : 'fa-download'} text-[11px]`} />
                                                                <span>{downloadingImageId === item.id ? 'Baixando...' : 'Download da Imagem'}</span>
                                                            </button>
                                                        )}

                                                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                                                            {renderShareMessageBlock(item, true)}
                                                        </div>

                                                        {!isTrashView ? (
                                                            <div className="grid grid-cols-2 gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleOpenCustomPromptModal(item)}
                                                                    disabled={generatingArtId === item.id}
                                                                    className="px-2.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-2xs hover:opacity-90 transition-all disabled:opacity-50"
                                                                >
                                                                    <i className="fas fa-wand-magic-sparkles text-[10px]" /> Arte IA
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleOpenDetailsModal(item)}
                                                                    className="px-2.5 py-2 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1.5 hover:bg-emerald-100 transition-all"
                                                                >
                                                                    <i className="fas fa-chart-pie text-[10px] text-emerald-600" /> Audiometria
                                                                </button>
                                                                {artsCount > 0 && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleOpenGalleryModal(item)}
                                                                        className="col-span-2 px-2.5 py-2 rounded-xl bg-purple-50 text-purple-900 border border-purple-200 font-bold text-[11px] flex items-center justify-center gap-1.5 hover:bg-purple-100 transition-all"
                                                                    >
                                                                        <i className="fas fa-images text-purple-600 text-[10px]" /> Ver Artes ({artsCount})
                                                                    </button>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className="grid grid-cols-2 gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRestore(item.id, item.title)}
                                                                    className="px-2.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1.5"
                                                                >
                                                                    <i className="fas fa-undo text-[10px]" /> Restaurar
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDuplicate(item.id, item.title)}
                                                                    className="px-2.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px] flex items-center justify-center gap-1.5"
                                                                >
                                                                    <i className="fas fa-copy text-[10px]" /> Duplicar
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Rodapé da Grade */}
                                            <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                    {!isTrashView ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleShareCampaign(item)}
                                                            className="px-2.5 py-1.5 rounded-lg bg-[#4f3af6] hover:bg-indigo-700 text-white font-bold text-[11px] transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
                                                            title="Compartilhar Nas Redes Sociais"
                                                        >
                                                            <i className={`fas ${copySuccessCode === item.campaign_code ? 'fa-check' : 'fa-share-nodes'} text-[10px] shrink-0`} />
                                                            <span className="truncate">{copySuccessCode === item.campaign_code ? 'Copiado!' : 'Compartilhar Nas Redes Sociais'}</span>
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRestore(item.id, item.title)}
                                                            className="px-2.5 py-1.5 rounded-lg border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold text-xs transition-all flex items-center gap-1 cursor-pointer"
                                                            title="Restaurar Campanha"
                                                        >
                                                            <i className="fas fa-undo text-[10px]" />
                                                            <span>Restaurar</span>
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1">
                                                    {!isTrashView ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleStatus(item.id)}
                                                                className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs transition-all cursor-pointer ${
                                                                    item.status === 'active'
                                                                        ? 'border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100'
                                                                        : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                                                }`}
                                                                title={item.status === 'active' ? 'Pausar Campanha' : 'Ativar Campanha'}
                                                            >
                                                                <i className={item.status === 'active' ? 'fas fa-pause text-[10px]' : 'fas fa-play text-[10px]'} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(item.id, item.title, false)}
                                                                className="w-7 h-7 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 flex items-center justify-center text-xs transition-all cursor-pointer"
                                                                title="Mover para Lixeira"
                                                            >
                                                                <i className="fas fa-trash-alt text-[10px]" />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(item.id, item.title, true)}
                                                            className="w-7 h-7 rounded-lg border border-red-200 text-red-600 bg-red-50/70 hover:bg-red-100 flex items-center justify-center text-xs transition-all cursor-pointer"
                                                            title="Excluir Permanentemente"
                                                        >
                                                            <i className="fas fa-trash-alt text-[10px]" />
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => toggleExpand(item.id)}
                                                        className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1 ${
                                                            isExpanded 
                                                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                                                                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
                                                        }`}
                                                        title={isExpanded ? 'Recolher detalhes' : 'Expandir detalhes'}
                                                    >
                                                        <span>{isExpanded ? 'Menos' : 'Mais'}</span>
                                                        <i className={`fas fa-chevron-down text-[9px] transition-transform ${isExpanded ? 'rotate-180 text-indigo-600' : 'text-slate-400'}`} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                }

                                /* ──────────────────────────────────────────────
                                   MODO LISTA (LIST VIEW)
                                ────────────────────────────────────────────── */
                                return (
                                    <div
                                        key={item.id}
                                        className={`bg-white rounded-2xl sm:rounded-3xl border ${cardTheme.border} ${cardTheme.accentBorder} shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col ${
                                            isSelected
                                                ? isTrashView
                                                    ? 'ring-2 ring-red-500/80 ring-offset-1'
                                                    : 'ring-2 ring-indigo-500/80 ring-offset-1'
                                                : ''
                                        }`}
                                    >
                                        {/* Barra Resumida (Compact Header) */}
                                        <div className={`p-4 sm:p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 lg:gap-6 ${cardTheme.headerBg}`}>
                                            {/* Checkbox + Badges e Título */}
                                            <div className="flex items-start gap-3 min-w-0 flex-1 w-full lg:w-auto">
                                                <button
                                                    type="button"
                                                    role="checkbox"
                                                    aria-checked={isSelected}
                                                    aria-label={`Selecionar campanha ${item.title}`}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        toggleSelectCampaign(item.id);
                                                    }}
                                                    className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                                        isSelected
                                                            ? isTrashView
                                                                ? 'bg-red-600 border-red-600 text-white shadow-xs'
                                                                : 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                                                            : 'bg-white border-slate-300 hover:border-indigo-500'
                                                    }`}
                                                    title={isSelected ? 'Desmarcar campanha' : 'Selecionar campanha'}
                                                >
                                                    {isSelected && <i className="fas fa-check text-[10px]" />}
                                                </button>
                                                <div className="space-y-1.5 min-w-0 flex-1">
                                                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
                                                            {item.campaign_code}
                                                        </span>
                                                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                                                            <i className="fas fa-share-alt mr-1 text-slate-500" /> {item.destination}
                                                        </span>
                                                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 shrink-0 ${typeBadge.cls}`}>
                                                            <i className={typeBadge.icon} /> {typeBadge.label}
                                                        </span>
                                                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${item.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                                            {item.status === 'active' ? '● Ativa' : '○ Pausada'}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center justify-between gap-2 pt-0.5">
                                                        <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
                                                            {item.title}
                                                        </h3>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Métricas Compactas */}
                                            <div 
                                                onClick={() => handleOpenDetailsModal(item)}
                                                className="flex items-center gap-4 sm:gap-6 py-2 px-3 sm:px-4 rounded-xl bg-white/95 border border-slate-200/80 shadow-2xs self-stretch lg:self-auto justify-around lg:justify-center cursor-pointer hover:bg-white hover:border-indigo-200 transition-all shrink-0"
                                                title="Clique para ver detalhamento de audiometria"
                                            >
                                                <div className="text-center">
                                                    <div className="text-sm sm:text-base font-black text-slate-900 leading-none">{item.views_count}</div>
                                                    <div className="text-[9px] uppercase font-bold text-slate-400 mt-0.5">Views</div>
                                                </div>
                                                {!isPromoterCampaign && (
                                                    <div className="text-center border-l border-slate-100 pl-4 sm:pl-6">
                                                        <div className="text-sm sm:text-base font-black text-emerald-600 leading-none">{item.plays_count}</div>
                                                        <div className="text-[9px] uppercase font-bold text-slate-400 mt-0.5">Plays</div>
                                                    </div>
                                                )}
                                                <div className="text-center border-l border-slate-100 pl-4 sm:pl-6">
                                                    <div className={`text-sm sm:text-base font-black leading-none ${isPromoterCampaign ? 'text-orange-600' : 'text-amber-600'}`}>{item.leads_count}</div>
                                                    <div className="text-[9px] uppercase font-bold text-slate-400 mt-0.5">
                                                        {isPromoterCampaign ? 'Promoters' : 'Leads'}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Ações Rápidas & Botão Expandir */}
                                            <div className="flex items-center gap-2 self-stretch lg:self-auto justify-between lg:justify-end shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/50">
                                                <div className="flex items-center gap-2">
                                                    {!isTrashView ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleShareCampaign(item)}
                                                            className="px-3.5 py-2 rounded-xl bg-[#4f3af6] hover:bg-indigo-700 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
                                                            title="Compartilhar Nas Redes Sociais"
                                                        >
                                                            <i className={`fas ${copySuccessCode === item.campaign_code ? 'fa-check' : 'fa-share-nodes'} text-xs`} />
                                                            <span>{copySuccessCode === item.campaign_code ? 'Copiado!' : 'Compartilhar Nas Redes Sociais'}</span>
                                                        </button>
                                                    ) : (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRestore(item.id, item.title)}
                                                                className="px-3 py-2 rounded-xl border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                                            >
                                                                <i className="fas fa-undo" /> Restaurar
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(item.id, item.title, true)}
                                                                className="p-2 rounded-xl border border-red-200 text-red-600 bg-red-50/70 hover:bg-red-100 text-xs font-bold transition-all cursor-pointer"
                                                                title="Excluir Permanentemente"
                                                            >
                                                                <i className="fas fa-trash-alt text-xs" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>

                                                {/* Botão de Expandir / Recolher */}
                                                <button
                                                    type="button"
                                                    onClick={() => toggleExpand(item.id)}
                                                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                                        isExpanded 
                                                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                                                            : 'bg-white hover:bg-slate-50 border-slate-200/90 text-slate-600 hover:text-slate-900 shadow-2xs'
                                                    }`}
                                                    title={isExpanded ? "Recolher detalhes da campanha" : "Expandir todas as informações e ações"}
                                                >
                                                    <span className="text-[11px] font-bold">{isExpanded ? 'Recolher' : 'Detalhes'}</span>
                                                    <i className={`fas fa-chevron-down text-[10px] transition-transform duration-200 ${isExpanded ? 'rotate-180 text-indigo-600' : 'text-slate-400'}`} />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Painel Expandido (Detailed Drawer) */}
                                        {isExpanded && (
                                            <div className="p-4 sm:p-6 bg-white border-t border-slate-100 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                                                {/* Imagem, Escopo, Download da Imagem & Mensagem + URL */}
                                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                                                    <div className="lg:col-span-5 flex items-start gap-3.5 min-w-0 w-full">
                                                        {mainArtUrl ? (
                                                            <CampaignCardArtPreview
                                                                src={mainArtUrl}
                                                                title={item.title}
                                                                artsCount={artsCount}
                                                                variant="list"
                                                                onClick={() => handleOpenGalleryModal(item)}
                                                            />
                                                        ) : fallbackPreviewUrl ? (
                                                            <CampaignCardArtPreview
                                                                src={fallbackPreviewUrl}
                                                                title={item.featured_song?.title || item.title}
                                                                artsCount={0}
                                                                variant="list"
                                                                badgeLabel={fallbackPreviewBadge}
                                                                onClick={() => setTopMidiaLightbox({
                                                                    url: fallbackPreviewUrl,
                                                                    title: item.title,
                                                                    songTitle: item.featured_song?.title || '',
                                                                    isCoverFallback: !fallbackTopMidiaUrl,
                                                                    isPromoterTopMidia,
                                                                })}
                                                            />
                                                        ) : null}

                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Escopo da Campanha</span>
                                                            </div>
                                                            {item.featured_song ? (
                                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-50/80 border border-indigo-100 text-indigo-900 text-xs font-semibold">
                                                                    <i className="fas fa-music text-indigo-600" />
                                                                    Música em Destaque: <span className="font-bold text-indigo-950">{item.featured_song.title}</span>
                                                                </div>
                                                            ) : isGenresCampaign ? (
                                                                <div className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-pink-50 border-pink-200 text-pink-900 text-xs font-medium">
                                                                    <i className="fas fa-tags text-pink-600 mr-0.5" />
                                                                    <span className="font-bold">Gêneros Filtrados:</span>
                                                                    {(item.genres && item.genres.length > 0) ? (
                                                                        item.genres.map((g, idx) => (
                                                                            <span key={g.id || idx} className="px-2 py-0.5 rounded-md bg-white border border-pink-200 text-pink-800 text-[11px] font-bold">
                                                                                {g.name || g}
                                                                            </span>
                                                                        ))
                                                                    ) : (
                                                                        <span className="text-pink-600 italic">Nenhum</span>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${isPromoterCampaign ? 'bg-orange-50 border-orange-200 text-orange-800' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                                                                    <i className={`${isPromoterCampaign ? 'fas fa-handshake text-orange-500' : 'fas fa-store text-slate-500'}`} />
                                                                    {isPromoterCampaign ? 'Campanha para Captação de Promoters' : 'Destaque: Minha Vitrine Geral'}
                                                                </div>
                                                            )}

                                                            {canDownloadImage && (
                                                                <div className="mt-2.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDownloadCampaignImage(item, downloadableArtUrl)}
                                                                        disabled={downloadingImageId === item.id}
                                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-xs shadow-2xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                                                                        title="Baixar imagem da campanha"
                                                                    >
                                                                        <i className={`fas ${downloadingImageId === item.id ? 'fa-spinner fa-spin' : 'fa-download'} text-[11px]`} />
                                                                        <span>{downloadingImageId === item.id ? 'Baixando...' : 'Download da Imagem'}</span>
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Campo Editável de Mensagem + Card da Mensagem Concatenada com a URL */}
                                                    <div className="lg:col-span-7 w-full min-w-0">
                                                        {renderShareMessageBlock(item, false)}
                                                    </div>
                                                </div>

                                                {/* Barra de Ações Expandidas */}
                                                <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                                                    {!isTrashView ? (
                                                        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                                                            {/* Gerar Arte com IA */}
                                                            <button
                                                                type="button"
                                                                onClick={() => handleOpenCustomPromptModal(item)}
                                                                disabled={generatingArtId === item.id}
                                                                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 active:scale-95 cursor-pointer"
                                                                title="Gerar imagem de divulgação com IA"
                                                            >
                                                                <i className="fas fa-wand-magic-sparkles text-xs" />
                                                                <span>Gerar Arte com IA</span>
                                                            </button>

                                                            {/* Galeria de Artes */}
                                                            {artsCount > 0 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleOpenGalleryModal(item)}
                                                                    className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 font-bold text-xs transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                                                    title="Ver artes geradas para esta campanha"
                                                                >
                                                                    <i className="fas fa-images text-purple-600" />
                                                                    <span>Artes ({artsCount})</span>
                                                                </button>
                                                            )}

                                                            {/* Audiometria Completa */}
                                                            <button
                                                                type="button"
                                                                onClick={() => handleOpenDetailsModal(item)}
                                                                className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold text-xs transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                                                title="Ver audiometria e detalhamento"
                                                            >
                                                                <i className="fas fa-chart-pie text-emerald-600" />
                                                                <span>Audiometria Completa</span>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDuplicate(item.id, item.title)}
                                                                className="px-3 py-2 rounded-xl border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                                                title="Criar nova campanha com o mesmo escopo"
                                                            >
                                                                <i className="fas fa-copy" /> Duplicar Escopo
                                                            </button>
                                                        </div>
                                                    )}

                                                    {/* Controles de Status e Exclusão */}
                                                    {!isTrashView && (
                                                        <div className="flex items-center gap-2 self-end sm:self-auto ml-auto">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleStatus(item.id)}
                                                                className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                                                    item.status === 'active'
                                                                        ? 'border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100'
                                                                        : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                                                }`}
                                                                title={item.status === 'active' ? 'Pausar Campanha' : 'Ativar Campanha'}
                                                            >
                                                                <i className={item.status === 'active' ? 'fas fa-pause text-xs' : 'fas fa-play text-xs'} />
                                                                <span>{item.status === 'active' ? 'Pausar' : 'Ativar'}</span>
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(item.id, item.title, false)}
                                                                className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition-all cursor-pointer"
                                                                title="Mover para Lixeira"
                                                            >
                                                                <i className="fas fa-trash-alt text-xs" />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* MODAL 1: CONFIGURAÇÕES DE GERAÇÃO DA ARTE (FORMATO, FOTO, ATMOSFERA E PALETA) */}
            {isOptionsModalOpen && selectedCampaignForArt && (
                <div className="fixed inset-0 z-[20000] flex items-center justify-center p-[18px] bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white border border-slate-100 rounded-3xl max-w-2xl w-full shadow-2xl text-slate-900 relative my-auto max-h-[calc(100vh-36px)] flex flex-col overflow-hidden">
                        <ModalHeader
                            title="Personalizar Arte para IA..."
                            subtitle="Escolha o template e o formato desejado para a sua arte."
                            icon="fas fa-wand-magic-sparkles"
                            onClose={() => setIsOptionsModalOpen(false)}
                        />
                        <div className="p-5 sm:p-8 space-y-6 flex-1 overflow-y-auto custom-scrollbar min-h-0">

                        <div className="space-y-6">
                            {/* Seleção do Template Visual */}
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Escolher Template Visual
                                    </label>
                                    <span className="text-[11px] text-indigo-600 font-semibold">
                                        Filtro: {selectedCampaignForArt?.target_type === 'PROFILE' ? 'Templates de Vitrine' : 'Templates de Música'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto p-2 bg-slate-50/60 rounded-2xl border border-slate-200/80">
                                    {/* Templates Cadastrados Filtrados por Tipo de Campanha */}
                                    {campaignTemplates
                                        .filter((tpl) => tpl.type === (selectedCampaignForArt?.target_type || 'SONG'))
                                        .map((tpl) => {
                                            const isSelected = artOptions.selected_template_id === tpl.id;
                                            const previewImg = (artOptions.include_profile_photo || artOptions.use_profile_photo)
                                                ? (tpl.image_url || tpl.image_url_without_character || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300')
                                                : (tpl.image_url_without_character || tpl.image_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300');

                                            return (
                                                <div
                                                    key={tpl.id}
                                                    onClick={() => setArtOptions({
                                                        ...artOptions,
                                                        selected_template_id: tpl.id,
                                                        aspect_ratio: tpl.aspect_ratio || artOptions.aspect_ratio
                                                    })}
                                                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${isSelected ? 'bg-indigo-50/90 border-indigo-500 text-indigo-950 font-bold shadow-sm ring-2 ring-indigo-500/20' : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'}`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-200 flex-shrink-0 border border-slate-200 relative group/thumb">
                                                            <img src={previewImg} alt={tpl.title} className="w-full h-full object-cover" />
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    handleOpenZoom(tpl, e);
                                                                }}
                                                                className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity"
                                                                title="Ampliar prévia do tema"
                                                            >
                                                                <i className="fas fa-search-plus" />
                                                            </button>
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center justify-between gap-1">
                                                                <span className="text-xs font-extrabold truncate">{tpl.title}</span>
                                                                {isSelected && <i className="fas fa-check-circle text-indigo-600 text-sm flex-shrink-0" />}
                                                            </div>
                                                            <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{tpl.description || 'Template exclusivo'}</p>
                                                            
                                                            <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-slate-100/80">
                                                                <span className="inline-block text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                                                    {tpl.aspect_ratio || '1:1'}
                                                                </span>
                                                                
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        handleOpenZoom(tpl, e);
                                                                    }}
                                                                    className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded-md transition-colors"
                                                                >
                                                                    <i className="fas fa-expand text-[9px]" />
                                                                    Ampliar Tema
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                </div>
                            </div>

                            {/* Seleção do Formato / Aspect Ratio */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                    1. Formato da Arte
                                </label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setArtOptions({ ...artOptions, aspect_ratio: '1:1' })}
                                        className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${artOptions.aspect_ratio === '1:1' ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <div className="w-7 h-7 mx-auto border-2 border-current rounded-lg mb-1 flex items-center justify-center text-[9px] font-black">1:1</div>
                                        <div className="text-xs font-bold">Quadrado</div>
                                        <div className="text-[10px] text-slate-400">Feed 1:1</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setArtOptions({ ...artOptions, aspect_ratio: '4:5' })}
                                        className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${artOptions.aspect_ratio === '4:5' ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <div className="w-6 h-7.5 mx-auto border-2 border-current rounded-md mb-1 flex items-center justify-center text-[9px] font-black">4:5</div>
                                        <div className="text-xs font-bold">Vertical Feed</div>
                                        <div className="text-[10px] text-slate-400">Instagram 4:5</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setArtOptions({ ...artOptions, aspect_ratio: '9:16' })}
                                        className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${artOptions.aspect_ratio === '9:16' ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <div className="w-5 h-8 mx-auto border-2 border-current rounded-md mb-1 flex items-center justify-center text-[8px] font-black">9:16</div>
                                        <div className="text-xs font-bold">Stories</div>
                                        <div className="text-[10px] text-slate-400">Stories / TikTok</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setArtOptions({ ...artOptions, aspect_ratio: '16:9' })}
                                        className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${artOptions.aspect_ratio === '16:9' ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <div className="w-8 h-5 mx-auto border-2 border-current rounded-md mb-2.5 flex items-center justify-center text-[8px] font-black">16:9</div>
                                        <div className="text-xs font-bold">Horizontal</div>
                                        <div className="text-[10px] text-slate-400">YouTube / Web</div>
                                    </button>
                                </div>
                            </div>

                            {/* Opção Usar Foto do Perfil */}
                            <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition-all duration-200 ${artOptions.include_profile_photo ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-200'}`}>
                                <div className="space-y-1.5 min-w-0 flex-1">
                                    <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                                        <i className={`fas ${artOptions.include_profile_photo ? 'fa-user-check text-indigo-600' : 'fa-user-circle text-slate-400'}`} />
                                        Usar Foto do Meu Perfil
                                    </div>
                                    {artOptions.include_profile_photo ? (
                                        <div className="flex items-start gap-2">
                                            <i className="fas fa-portrait text-indigo-500 text-xs mt-0.5 flex-shrink-0" />
                                            <p className="text-[11px] text-indigo-700 font-medium leading-relaxed">
                                                A IA usará a versão do template <strong>com uma pessoa</strong>, incorporando sua foto de perfil como referência visual para compor a arte.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="flex items-start gap-2">
                                            <i className="fas fa-image text-slate-400 text-xs mt-0.5 flex-shrink-0" />
                                            <p className="text-[11px] text-slate-500 leading-relaxed">
                                                A IA usará a versão <strong>abstrata do tema</strong>, sem figura humana — composta com elementos visuais harmônicos ao estilo do template.
                                            </p>
                                        </div>
                                    )}
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={artOptions.include_profile_photo}
                                        onChange={(e) => setArtOptions({ ...artOptions, include_profile_photo: e.target.checked })}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                </label>
                            </div>

                            {/* Alerta de Variabilidade e Exclusividade da IA */}
                            <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs flex items-start gap-3 shadow-sm">
                                <i className="fas fa-sparkles text-amber-600 text-base mt-0.5 flex-shrink-0" />
                                <div className="space-y-1 leading-relaxed">
                                    <strong className="font-bold text-amber-950 block">Artes Exclusivas e Generativas</strong>
                                    <p className="text-[11px] text-amber-800/90">
                                        Cada arte é gerada do zero pela IA e <strong>nunca se repete</strong>. Por ser um processo generativo criativo, os resultados visuais são únicos e podem apresentar variações ou estilos inesperados a cada geração.
                                    </p>
                                </div>
                            </div>

                            {/* Informações de Créditos - EXIBIDO SOMENTE NO DESKTOP */}
                            <div className={`hidden sm:flex p-4 rounded-2xl border items-center justify-between text-xs font-medium gap-3 ${auth.user.credits >= aiArtCreditCost ? 'bg-indigo-50/70 border-indigo-100 text-indigo-950' : 'bg-red-50 border-red-200 text-red-900'}`}>
                                <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                                    <i className={`fas ${auth.user.credits >= aiArtCreditCost ? 'fa-coins text-amber-500' : 'fa-exclamation-triangle text-red-500'}`} />
                                    <span>
                                        Custo: <strong>{aiArtCreditCost} crédito(s)</strong> <span className="opacity-80">(Seu saldo: <strong>{auth.user.credits || 0}</strong>)</span>
                                    </span>
                                </div>
                                {auth.user.credits < aiArtCreditCost && (
                                    <button
                                        type="button"
                                        onClick={() => window.dispatchEvent(new Event('openCreditModal'))}
                                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                        Comprar Créditos
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Botões de Ação */}
                        <div className="flex items-center justify-end pt-3 border-t border-slate-100 whitespace-nowrap shrink-0">
                            <button
                                type="button"
                                onClick={handleConfirmGenerateArt}
                                disabled={auth.user.credits < aiArtCreditCost || generatingArtId !== null}
                                className="w-full sm:w-auto px-6 py-3 sm:py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                <i className={`fas ${generatingArtId ? 'fa-spinner fa-spin' : 'fa-magic'}`} />
                                <span>{generatingArtId ? 'Gerando Arte...' : 'Gerar Arte (-1 Crédito)'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            )}

            {/* MODAL 2: LIGHTBOX DE AMPLIAÇÃO DO TEMA - abre após fechar o modal de opções para evitar conflito de stacking context */}
            {zoomTemplate && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl space-y-6 text-white relative max-h-[90vh] overflow-y-auto">
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-slate-800 pb-4 sticky top-0 bg-slate-900 z-10">
                            <div>
                                <h3 className="text-lg font-black text-white flex items-center gap-2">
                                    <i className="fas fa-eye text-indigo-400" />
                                    Prévia do Tema: {zoomTemplate.title}
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Compare abaixo as duas aplicações da arte gerada pela IA (com foto do artista e composição abstrata).
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleCloseZoom}
                                className="btn-close-modal shrink-0"
                                aria-label="Fechar"
                            >
                                <i className="fas fa-times" />
                            </button>
                        </div>

                        {/* Grid Comparativo 2 Colunas */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* VERSÃO 1: COM FOTO DO ARTISTA */}
                            <div className="space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col items-center">
                                <div className="w-full flex items-center justify-between">
                                    <span className="text-xs font-bold text-indigo-400 flex items-center gap-1.5 uppercase tracking-wider">
                                        <i className="fas fa-user-check text-indigo-500" /> Com Foto do Artista
                                    </span>
                                    <span className="text-[10px] font-mono bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded border border-indigo-800">
                                        Pessoa Presente
                                    </span>
                                </div>
                                <div className="w-full aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shadow-lg">
                                    <img
                                        src={zoomTemplate.image_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600'}
                                        alt="Versão Com Foto"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <p className="text-[11px] text-slate-400 text-center italic">
                                    Aplicado quando &quot;Usar Foto do Meu Perfil&quot; está ativada.
                                </p>
                            </div>

                            {/* VERSÃO 2: SEM FOTO DO ARTISTA */}
                            <div className="space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col items-center">
                                <div className="w-full flex items-center justify-between">
                                    <span className="text-xs font-bold text-purple-400 flex items-center gap-1.5 uppercase tracking-wider">
                                        <i className="fas fa-shapes text-purple-500" /> Sem Foto do Artista
                                    </span>
                                    <span className="text-[10px] font-mono bg-purple-950 text-purple-300 px-2 py-0.5 rounded border border-purple-800">
                                        Arte Abstrata
                                    </span>
                                </div>
                                <div className="w-full aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shadow-lg">
                                    <img
                                        src={zoomTemplate.image_url_without_character || zoomTemplate.image_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600'}
                                        alt="Versão Sem Foto"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <p className="text-[11px] text-slate-400 text-center italic">
                                    Aplicado quando &quot;Usar Foto do Meu Perfil&quot; está desativada.
                                </p>
                            </div>
                        </div>

                        {/* Rodapé */}
                        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                            <div className="text-xs text-slate-400">
                                Proporção: <strong className="text-white font-mono">{zoomTemplate.aspect_ratio || '1:1'}</strong>
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={handleCloseZoom}
                                    className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-bold transition-all cursor-pointer"
                                >
                                    Fechar
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSelectFromZoom(zoomTemplate)}
                                    className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
                                >
                                    <i className="fas fa-check-circle" />
                                    Usar Este Tema Na Arte
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL PROMPT LIVRE: ENVIAR PROMPT EM TEXTAREA DIRETAMENTE PARA A IA */}
            {isCustomPromptModalOpen && customPromptCampaign && (
                <div className="fixed inset-0 z-[20000] flex items-center justify-center p-[18px] bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white border border-slate-100 rounded-3xl max-w-xl w-full shadow-2xl text-slate-900 relative my-auto max-h-[calc(100vh-36px)] flex flex-col overflow-hidden">
                        <ModalHeader
                            title="Gerar Arte com Prompt Livre..."
                            subtitle="Escreva as instruções em texto para a IA gerar a imagem diretamente."
                            icon="fas fa-terminal"
                            iconBgColor="bg-amber-50"
                            iconTextColor="text-amber-500"
                            iconBorderColor="border-amber-100/60"
                            onClose={() => setIsCustomPromptModalOpen(false)}
                        />
                        <div className="p-5 sm:p-8 space-y-6 flex-1 overflow-y-auto custom-scrollbar min-h-0">

                        <div className="space-y-5">
                            {/* Textarea do Prompt */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                    Instruções da Arte (Prompt para a IA)
                                </label>
                                <textarea
                                    value={customPromptText}
                                    onChange={(e) => setCustomPromptText(e.target.value)}
                                    onPaste={handlePasteImageFromClipboard}
                                    rows={6}
                                    placeholder="Escreva aqui o prompt completo da arte... (Você pode colar imagens diretamente com Ctrl+V / Cmd+V)"
                                    className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none leading-relaxed font-mono"
                                />
                                <span className="text-[11px] text-slate-400 mt-1 block">
                                    Dica: Você pode colar imagens (Ctrl+V / Cmd+V) dentro da caixa de texto ou clicar no botão abaixo.
                                </span>
                            </div>

                            {/* Anexo de Imagens de Referência */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Imagens de Referência ({customPromptImages.length}/3)
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleReadClipboardButton}
                                        className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 cursor-pointer"
                                        title="Colar imagem copiada da área de transferência"
                                    >
                                        <i className="fas fa-paste" /> Colar Imagem Copiada
                                    </button>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                    {customPromptImages.map((dataUrl, idx) => (
                                        <div key={idx} className="relative w-16 h-16 rounded-xl border border-slate-200 overflow-hidden shadow-xs group">
                                            <img src={dataUrl} alt={`Anexo ${idx + 1}`} className="w-full h-full object-cover" />
                                            <button
                                                type="button"
                                                onClick={() => handleCustomPromptImageRemove(idx)}
                                                className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] shadow-sm hover:bg-red-700 transition-colors"
                                                title="Remover imagem"
                                            >
                                                <i className="fas fa-times" />
                                            </button>
                                        </div>
                                    ))}

                                    {customPromptImages.length < 3 && (
                                        <div className="flex items-center gap-2">
                                            <label className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 hover:bg-indigo-50/50 flex flex-col items-center justify-center text-slate-500 hover:text-indigo-600 transition-all cursor-pointer">
                                                <i className="fas fa-image text-sm" />
                                                <span className="text-[9px] font-bold mt-1">+ Anexar</span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    multiple
                                                    onChange={handleCustomPromptImageAdd}
                                                    className="hidden"
                                                />
                                            </label>

                                            <button
                                                type="button"
                                                onClick={handleReadClipboardButton}
                                                className="w-16 h-16 rounded-xl border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50 flex flex-col items-center justify-center text-indigo-600 transition-all cursor-pointer"
                                                title="Colar imagem copiada da área de transferência (Ctrl+V / Cmd+V)"
                                            >
                                                <i className="fas fa-paste text-sm" />
                                                <span className="text-[9px] font-bold mt-1">Colar</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Formato da Arte */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                    Formato da Arte
                                </label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setCustomPromptOptions({ ...customPromptOptions, aspect_ratio: '1:1' })}
                                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${customPromptOptions.aspect_ratio === '1:1' ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <div className="text-xs font-bold">1:1 Quadrado</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setCustomPromptOptions({ ...customPromptOptions, aspect_ratio: '4:5' })}
                                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${customPromptOptions.aspect_ratio === '4:5' ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <div className="text-xs font-bold">4:5 Feed</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setCustomPromptOptions({ ...customPromptOptions, aspect_ratio: '9:16' })}
                                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${customPromptOptions.aspect_ratio === '9:16' ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <div className="text-xs font-bold">9:16 Stories</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setCustomPromptOptions({ ...customPromptOptions, aspect_ratio: '16:9' })}
                                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${customPromptOptions.aspect_ratio === '16:9' ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <div className="text-xs font-bold">16:9 Horizontal</div>
                                    </button>
                                </div>
                            </div>

                            {/* Foto de Perfil (Oculto para campanhas de captação de Promoters) */}
                            {customPromptCampaign?.campaign_type !== 'promoter' && (
                                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                                    <div className="space-y-0.5">
                                        <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                                            <i className="fas fa-user-circle text-indigo-600" />
                                            Enviar Foto do Meu Perfil
                                        </div>
                                        <p className="text-[11px] text-slate-500">
                                            Enviar sua imagem de perfil como referência para a IA.
                                        </p>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={customPromptOptions.include_profile_photo}
                                            onChange={(e) => setCustomPromptOptions({ ...customPromptOptions, include_profile_photo: e.target.checked })}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                    </label>
                                </div>
                            )}


                            {/* Incluir Letra da Música */}
                            {customPromptCampaign?.featured_song?.lyrics && (
                                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-4">
                                    <div className="space-y-0.5">
                                        <div className="text-xs font-bold text-emerald-900 flex items-center gap-2">
                                            <i className="fas fa-music text-emerald-600" />
                                            Incorporar Letra da Música
                                        </div>
                                        <p className="text-[11px] text-emerald-700">
                                            A letra será enviada à IA para criar elementos visuais com o contexto da música.
                                        </p>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={includeLyrics}
                                            onChange={(e) => setIncludeLyrics(e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                                    </label>
                                </div>
                            )}

                            {/* Informações de Créditos - EXIBIDO SOMENTE NO DESKTOP */}
                            <div className={`hidden sm:flex p-4 rounded-2xl border items-center justify-between text-xs font-medium gap-3 ${auth.user.credits >= aiArtCreditCost ? 'bg-indigo-50/70 border-indigo-100 text-indigo-950' : 'bg-red-50 border-red-200 text-red-900'}`}>
                                <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                                    <i className={`fas ${auth.user.credits >= aiArtCreditCost ? 'fa-coins text-amber-500' : 'fa-exclamation-triangle text-red-500'}`} />
                                    <span>
                                        Custo: <strong>{aiArtCreditCost} crédito(s)</strong> <span className="opacity-80">(Seu saldo: <strong>{auth.user.credits || 0}</strong>)</span>
                                    </span>
                                </div>
                                {auth.user.credits < aiArtCreditCost && (
                                    <button
                                        type="button"
                                        onClick={() => window.dispatchEvent(new Event('openCreditModal'))}
                                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                        Comprar Créditos
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Botões de Ação */}
                        <div className="flex items-center justify-end pt-3 border-t border-slate-100 whitespace-nowrap shrink-0">
                            <button
                                type="button"
                                onClick={handleConfirmGenerateCustomPromptArt}
                                disabled={auth.user.credits < aiArtCreditCost || generatingArtId !== null || !customPromptText.trim()}
                                className="w-full sm:w-auto px-6 py-3 sm:py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                <i className={`fas ${generatingArtId ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`} />
                                <span>{generatingArtId ? 'Gerando Arte...' : 'Gerar Arte (-1 Crédito)'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            )}

            {/* MODAL 2: GALERIA E PRÉVIA DAS ARTES GERADAS */}
            {artPreviewUrl && (
                <div className="fixed inset-0 z-[25000] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
                    <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl text-slate-900 relative border border-slate-100 max-h-[90vh] flex flex-col overflow-hidden">
                        <ModalHeader
                            title={`Artes da Campanha ${activeGalleryCampaign ? `(${activeGalleryCampaign.title})` : ''}`}
                            subtitle="Marca compositor.top com margem de segurança e QR Code com cantos arredondados."
                            icon="fas fa-palette"
                            onClose={() => {
                                setArtPreviewUrl(null);
                                setActiveGalleryCampaign(null);
                            }}
                        />
                        <div className="p-6 sm:p-8 space-y-6 flex-1 overflow-y-auto custom-scrollbar">

                        {/* Visualizador Principal da Imagem (Full Bleed Adaptativo) */}
                        <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center shadow-inner min-h-[360px] p-2 group/preview">
                            {generatingArtId !== null || editingArt ? (
                                <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
                                    <div className="w-14 h-14 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin flex items-center justify-center">
                                        <i className="fas fa-wand-magic-sparkles text-indigo-400 text-lg" />
                                    </div>
                                    <p className="text-sm font-bold text-white">Criando nova arte com IA...</p>
                                    <p className="text-xs text-slate-400 max-w-xs">Aguarde alguns instantes enquanto nossa IA compõe a imagem em alta resolução.</p>
                                </div>
                            ) : artPreviewUrl ? (
                                <>
                                    {isMainImageLoading && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 backdrop-blur-xs z-10 space-y-3 p-6 text-center">
                                            <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin flex items-center justify-center">
                                                <i className="fas fa-palette text-indigo-400 text-base" />
                                            </div>
                                            <p className="text-xs font-bold text-slate-300 animate-pulse">Carregando imagem em alta resolução...</p>
                                        </div>
                                    )}
                                    <img
                                        src={artPreviewUrl}
                                        alt="Arte Gerada para Campanha"
                                        onLoad={() => setIsMainImageLoading(false)}
                                        onError={(e) => {
                                            setIsMainImageLoading(false);
                                            e.target.onerror = null;
                                            e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="%230f172a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="sans-serif" font-size="14">Carregando imagem...</text></svg>';
                                        }}
                                        className={`max-w-full h-auto max-h-[520px] object-contain rounded-xl shadow-lg transition-opacity duration-300 ${isMainImageLoading ? 'opacity-0' : 'opacity-100'}`}
                                    />
                                </>
                            ) : (
                                <div className="text-center p-8 text-slate-400 text-xs">
                                    <i className="fas fa-image text-3xl text-slate-600 mb-2 block" />
                                    Nenhuma arte gerada ainda.
                                </div>
                            )}

                            {/* Botão Excluir Arte no canto inferior esquerdo do preview */}
                            {!generatingArtId && !editingArt && (() => {
                                const activeItem = galleryArts.find(a => a.art_url === artPreviewUrl);
                                return activeItem ? (
                                    <button
                                        type="button"
                                        onClick={(e) => handleDeleteArt(activeItem, e)}
                                        className="absolute bottom-4 left-4 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-700/60 hover:border-red-500 text-red-100 text-[11px] font-bold shadow-lg backdrop-blur-sm transition-all cursor-pointer z-20"
                                        title="Excluir esta arte da galeria"
                                    >
                                        <i className="fas fa-trash-can text-red-400" />
                                        Excluir
                                    </button>
                                ) : null;
                            })()}

                            {/* Botão Editar Arte no canto inferior direito do preview */}
                            {!generatingArtId && (
                                <button
                                    type="button"
                                    onClick={handleOpenEditArtModal}
                                    disabled={editingArt || !artPreviewUrl}
                                    className="absolute bottom-4 right-4 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-slate-600 hover:border-indigo-400 text-white text-[11px] font-bold shadow-lg backdrop-blur-sm transition-all cursor-pointer disabled:opacity-40 z-20"
                                    title="Editar arte via IA"
                                >
                                    <i className={`fas ${editingArt ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'} text-indigo-400`} />
                                    Editar Arte
                                    <span className="text-[9px] text-slate-400 ml-0.5">(-1 créd.)</span>
                                </button>
                            )}
                        </div>

                        {/* Histórico / Galeria de Imagens Geradas nesta Campanha */}
                        {galleryArts && galleryArts.length > 0 && (
                            <div className="space-y-2 pt-2">
                                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                                    <span>Gerações Anteriores ({galleryArts.length})</span>
                                    <span className="text-[10px] text-slate-400 font-normal">Clique para alternar a imagem em destaque</span>
                                </div>

                                <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 px-1 scrollbar-thin">
                                    {galleryArts.map((artItem, idx) => (
                                        <div key={artItem.id || idx} className="relative group/thumb flex-shrink-0">
                                            <button
                                                onClick={() => {
                                                    if (artPreviewUrl !== artItem.art_url) {
                                                        setIsMainImageLoading(true);
                                                        setArtPreviewUrl(artItem.art_url);
                                                    }
                                                }}
                                                className={`relative block w-20 h-20 rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-slate-800 ${artPreviewUrl === artItem.art_url ? 'border-indigo-600 ring-2 ring-indigo-500/40 shadow-md scale-105' : 'border-slate-700 opacity-70 hover:opacity-100'}`}
                                            >
                                                <img
                                                    src={artItem.art_url}
                                                    alt={`Geração ${idx + 1}`}
                                                    className="w-full h-full object-cover bg-slate-200"
                                                    loading="lazy"
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                    }}
                                                />
                                                <span className="absolute bottom-1 right-1 bg-slate-900/80 text-white text-[9px] font-mono px-1 rounded">
                                                    {artItem.aspect_ratio || '1:1'}
                                                </span>
                                            </button>

                                            {/* Botão de exclusão individual na miniatura */}
                                            {artItem.id && !generatingArtId && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => handleDeleteArt(artItem, e)}
                                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 hover:bg-red-700 text-white text-[9px] flex items-center justify-center shadow-md opacity-0 group-hover/thumb:opacity-100 transition-all cursor-pointer z-10"
                                                    title="Excluir esta miniatura"
                                                >
                                                    <i className="fas fa-trash-can" />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Botões de Ação do Modal */}
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
                            {/* Esquerda: Copiar Link */}
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(artPreviewUrl);
                                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Link da imagem copiado!', showConfirmButton: false, timer: 2000 });
                                }}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-2 w-full sm:w-auto justify-center"
                            >
                                <i className="fas fa-link" /> Copiar Link da Arte
                            </button>

                            {/* Direita: Nova Arte + Fechar + Baixar */}
                            <div className="flex items-center gap-3 w-full sm:w-auto justify-end flex-wrap">
                                {/* Botão Nova Arte (Atalho direto para Gerar Arte com IA) */}
                                <button
                                    onClick={() => {
                                        const campaign = activeGalleryCampaign;
                                        setArtPreviewUrl(null);
                                        setActiveGalleryCampaign(null);
                                        if (campaign) {
                                            handleOpenCustomPromptModal(campaign);
                                        }
                                    }}
                                    disabled={generatingArtId !== null}
                                    className="px-4 py-2.5 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 hover:border-purple-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    title="Gerar uma nova arte com IA para esta campanha"
                                >
                                    <i className={`fas ${generatingArtId ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'} text-purple-600`} />
                                    Nova Arte
                                </button>


                                <button
                                    onClick={() => {
                                        setArtPreviewUrl(null);
                                        setActiveGalleryCampaign(null);
                                    }}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all cursor-pointer"
                                >
                                    Fechar
                                </button>

                                <a
                                    href={artPreviewUrl}
                                    download="arte-divulgacao-compositor-top.png"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer text-center"
                                >
                                    <i className="fas fa-download" /> Baixar Imagem PNG
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            )}

            {/* MODAL: PRÉVIA DA IMAGEM 1:1 DO TOPMÍDIA (USADA NO COMPARTILHAMENTO QUANDO NÃO HÁ ARTE GERADA) */}
            {topMidiaLightbox && (
                <div
                    className="fixed inset-0 z-[25000] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md"
                    onClick={() => setTopMidiaLightbox(null)}
                >
                    <div
                        className="bg-white rounded-3xl max-w-xl w-full shadow-2xl text-slate-900 relative border border-slate-100 max-h-[90vh] flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <ModalHeader
                            title={`Imagem de Compartilhamento (${topMidiaLightbox.songTitle || topMidiaLightbox.title})`}
                            subtitle={topMidiaLightbox.isCoverFallback
                                ? 'Imagem da capa da música no formato 1:1 selecionada automaticamente para o preview de compartilhamento.'
                                : topMidiaLightbox.isPromoterTopMidia
                                    ? 'Imagem 1:1 exclusiva para Promoter da área TopMídia (apenas logomarca da plataforma e nome da música).'
                                    : 'Imagem 1:1 da área TopMídia selecionada automaticamente para o preview de compartilhamento.'}
                            icon="fas fa-photo-film"
                            onClose={() => setTopMidiaLightbox(null)}
                        />
                        <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
                            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center p-2">
                                <img
                                    src={topMidiaLightbox.url}
                                    alt={topMidiaLightbox.songTitle || topMidiaLightbox.title}
                                    className="max-w-full h-auto max-h-[480px] object-contain rounded-xl shadow-lg"
                                />
                            </div>
                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setTopMidiaLightbox(null)}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all cursor-pointer"
                                >
                                    Fechar
                                </button>
                                <a
                                    href={topMidiaLightbox.url}
                                    download="topmidia-1x1-compositor-top.jpg"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
                                >
                                    <i className="fas fa-download" /> Baixar Imagem 1:1
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: DETALHAMENTO DA CAMPANHA (MÚSICAS CLICADAS & AUDIOMETRIA OU PERFORMANCE DE PROMOTERS) */}
            {isDetailsModalOpen && detailsCampaign && (() => {
                const isPromoterDetails = detailsCampaign.campaign_type === 'promoter';

                return (
                <div className="fixed inset-0 z-[25000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white border border-slate-100 rounded-3xl max-w-3xl w-full shadow-2xl text-slate-900 relative max-h-[90vh] flex flex-col overflow-hidden">
                        <ModalHeader
                            title={isPromoterDetails ? `Desempenho da Campanha (${detailsCampaign?.title || ''})` : `Detalhamento de Audições (${detailsCampaign?.title || ''})`}
                            subtitle={isPromoterDetails ? "Métricas de captação de promoters, visualizações de página e conversão de leads." : "Relatório em tempo real de músicas clicadas, modo de execução e duração ouvida."}
                            icon={isPromoterDetails ? "fas fa-users" : "fas fa-chart-pie"}
                            iconBgColor={isPromoterDetails ? "bg-orange-50" : "bg-emerald-50"}
                            iconTextColor={isPromoterDetails ? "text-orange-600" : "text-emerald-600"}
                            iconBorderColor={isPromoterDetails ? "border-orange-100/60" : "border-emerald-100/60"}
                            onClose={() => setIsDetailsModalOpen(false)}
                        />
                        <div className="p-6 sm:p-8 space-y-6 flex-1 overflow-y-auto custom-scrollbar">

                        {/* Cards Resumo */}
                        {isPromoterDetails ? (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-center shadow-xs">
                                    <div className="text-2xl font-black text-blue-900">{detailsCampaign.views_count || 0}</div>
                                    <div className="text-[10px] uppercase font-bold text-blue-700 mt-1 flex items-center justify-center gap-1.5">
                                        <i className="fas fa-eye text-blue-500" /> Visualizações (Views)
                                    </div>
                                </div>
                                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-center shadow-xs">
                                    <div className="text-2xl font-black text-amber-900">{detailsCampaign.leads_count || 0}</div>
                                    <div className="text-[10px] uppercase font-bold text-amber-700 mt-1 flex items-center justify-center gap-1.5">
                                        <i className="fas fa-user-plus text-amber-500" /> Leads (Cadastros)
                                    </div>
                                </div>
                                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center shadow-xs">
                                    <div className="text-2xl font-black text-emerald-900">
                                        {detailsCampaign.views_count > 0 
                                            ? ((detailsCampaign.leads_count / detailsCampaign.views_count) * 100).toFixed(1) 
                                            : '0.0'}%
                                    </div>
                                    <div className="text-[10px] uppercase font-bold text-emerald-700 mt-1 flex items-center justify-center gap-1.5">
                                        <i className="fas fa-arrow-trend-up text-emerald-500" /> Taxa de Conversão
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-3 gap-4">
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                                    <div className="text-2xl font-black text-slate-900">{detailsCampaign.views_count}</div>
                                    <div className="text-[10px] uppercase font-bold text-slate-500 mt-1">Visualizações (Views)</div>
                                </div>
                                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                                    <div className="text-2xl font-black text-emerald-700">{detailsCampaign.plays_count}</div>
                                    <div className="text-[10px] uppercase font-bold text-emerald-600 mt-1">Reproduções (Plays)</div>
                                </div>
                                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center">
                                    <div className="text-2xl font-black text-amber-700">{detailsCampaign.leads_count}</div>
                                    <div className="text-[10px] uppercase font-bold text-amber-600 mt-1">Leads (Cadastros)</div>
                                </div>
                            </div>
                        )}

                        {/* Conteúdo Específico: 2 Gráficos de Atividade para Promoters OU Histórico de Audiometria */}
                        {isPromoterDetails ? (
                            <div className="space-y-6">
                                {/* Gráfico 1: Atividade de Visualizações (Views) */}
                                <div className="bg-slate-50/80 border border-slate-200 rounded-3xl p-5 space-y-3 shadow-xs">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                                                <i className="fas fa-eye text-sm" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                                                    Evolução de Visualizações (Views)
                                                </h4>
                                                <p className="text-[11px] text-slate-500">
                                                    Acessos diários ao link da campanha desde o início ({detailsCampaign.created_at ? new Date(detailsCampaign.created_at).toLocaleDateString('pt-BR') : 'Lançamento'})
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs font-black text-blue-700 bg-blue-100/70 px-3 py-1 rounded-full border border-blue-200 font-mono">
                                                {detailsCampaign.views_count || 0} Total
                                            </span>
                                        </div>
                                    </div>

                                    <div className="h-44 w-full pt-2">
                                        {loadingDetails ? (
                                            <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                                                <i className="fas fa-circle-notch fa-spin mr-2 text-blue-600" /> Carregando métricas...
                                            </div>
                                        ) : campaignTimeline.length === 0 ? (
                                            <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                                                Nenhum dado de visualização registrado ainda.
                                            </div>
                                        ) : (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={campaignTimeline} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
                                                    <defs>
                                                        <linearGradient id="promoterViewsGrad" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} />
                                                    <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} tickLine={false} />
                                                    <RechartsTooltip
                                                        content={({ active, payload }) => {
                                                            if (active && payload && payload.length) {
                                                                const d = payload[0].payload;
                                                                return (
                                                                    <div className="bg-slate-900 border border-slate-700 p-2.5 rounded-xl shadow-xl text-xs space-y-1 text-white">
                                                                        <div className="font-bold flex items-center gap-1.5 text-slate-300">
                                                                            <i className="fas fa-calendar-day text-blue-400 text-[10px]" />
                                                                            {d.full_date}
                                                                        </div>
                                                                        <div className="text-blue-400 font-extrabold text-sm">
                                                                            {d.views} {d.views === 1 ? 'visualização' : 'visualizações'} no dia
                                                                        </div>
                                                                        <div className="text-[10px] text-slate-400">
                                                                            Acumulado até a data: {d.cumulative_views} views
                                                                        </div>
                                                                    </div>
                                                                );
                                                            }
                                                            return null;
                                                        }}
                                                    />
                                                    <Area
                                                        type="monotone"
                                                        dataKey="views"
                                                        stroke="#2563eb"
                                                        strokeWidth={2.5}
                                                        fillOpacity={1}
                                                        fill="url(#promoterViewsGrad)"
                                                    />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        )}
                                    </div>
                                </div>

                                {/* Gráfico 2: Atividade de Leads (Cadastros de Promoters) */}
                                <div className="bg-slate-50/80 border border-slate-200 rounded-3xl p-5 space-y-3 shadow-xs">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600">
                                                <i className="fas fa-user-plus text-sm" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                                                    Evolução de Cadastros (Leads)
                                                </h4>
                                                <p className="text-[11px] text-slate-500">
                                                    Novos parceiros cadastrados como promoters através deste link
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs font-black text-amber-700 bg-amber-100/70 px-3 py-1 rounded-full border border-amber-200 font-mono">
                                                {detailsCampaign.leads_count || 0} Total
                                            </span>
                                        </div>
                                    </div>

                                    <div className="h-44 w-full pt-2">
                                        {loadingDetails ? (
                                            <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                                                <i className="fas fa-circle-notch fa-spin mr-2 text-amber-600" /> Carregando métricas...
                                            </div>
                                        ) : campaignTimeline.length === 0 ? (
                                            <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                                                Nenhum cadastro de lead registrado ainda.
                                            </div>
                                        ) : (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={campaignTimeline} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
                                                    <defs>
                                                        <linearGradient id="promoterLeadsGrad" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                                                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} />
                                                    <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} tickLine={false} />
                                                    <RechartsTooltip
                                                        content={({ active, payload }) => {
                                                            if (active && payload && payload.length) {
                                                                const d = payload[0].payload;
                                                                return (
                                                                    <div className="bg-slate-900 border border-slate-700 p-2.5 rounded-xl shadow-xl text-xs space-y-1 text-white">
                                                                        <div className="font-bold flex items-center gap-1.5 text-slate-300">
                                                                            <i className="fas fa-calendar-day text-amber-400 text-[10px]" />
                                                                            {d.full_date}
                                                                        </div>
                                                                        <div className="text-amber-400 font-extrabold text-sm">
                                                                            {d.leads} {d.leads === 1 ? 'novo cadastro' : 'novos cadastros'} no dia
                                                                        </div>
                                                                        <div className="text-[10px] text-slate-400">
                                                                            Acumulado até a data: {d.cumulative_leads} leads
                                                                        </div>
                                                                    </div>
                                                                );
                                                            }
                                                            return null;
                                                        }}
                                                    />
                                                    <Area
                                                        type="monotone"
                                                        dataKey="leads"
                                                        stroke="#d97706"
                                                        strokeWidth={2.5}
                                                        fillOpacity={1}
                                                        fill="url(#promoterLeadsGrad)"
                                                    />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* Lista de Músicas Clicadas / Histórico de Audição */
                            <div className="space-y-3">
                                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                                    <span>Músicas Clicadas & Audiometria</span>
                                    <span className="text-[11px] font-normal text-slate-400">Total: {campaignPlays.length} registros</span>
                                </h4>

                                {loadingDetails ? (
                                    <div className="p-12 text-center text-slate-400">
                                        <i className="fas fa-circle-notch fa-spin text-2xl text-emerald-600 mb-2 block" />
                                        Carregando histórico de audições...
                                    </div>
                                ) : campaignPlays.length === 0 ? (
                                    <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-2">
                                        <i className="fas fa-headphones text-3xl text-slate-300" />
                                        <span>Nenhuma reprodução de áudio registrada para esta campanha ainda.</span>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                                        {campaignPlays.map((play) => {
                                            const isThisPlaying = playingTrackId === `play_${play.id}`;
                                            return (
                                                <div 
                                                    key={play.id} 
                                                    onClick={() => play.audio_url && handleToggleAudioPreview(play.audio_url, { id: `play_${play.id}`, title: play.music_title, cover_image: play.cover_image })}
                                                    className={`p-3.5 flex items-center justify-between gap-4 transition-colors cursor-pointer ${isThisPlaying ? 'bg-emerald-50/60' : 'hover:bg-slate-50'}`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        {/* Thumbnail com animação de barras quando tocando */}
                                                        <div className="relative w-11 h-11 rounded-xl bg-slate-900 overflow-hidden flex-shrink-0 shadow-xs border border-slate-200 group">
                                                            {play.cover_image ? (
                                                                <img 
                                                                    src={play.cover_image} 
                                                                    alt={play.music_title} 
                                                                    className="w-full h-full object-cover" 
                                                                    onError={(e) => {
                                                                        e.target.style.display = 'none';
                                                                    }}
                                                                />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center bg-slate-800">
                                                                    <i className="fas fa-music text-slate-400 text-xs" />
                                                                </div>
                                                            )}
                                                            {/* Overlay: Frequência Animada quando tocando / Estática no Pausado / Ícone Play no Hover */}
                                                            {play.audio_url && (
                                                                <div className={`absolute inset-0 flex items-center justify-center transition-all ${isThisPlaying ? 'bg-black/60 opacity-100' : 'bg-black/0 group-hover:bg-black/40 opacity-0 group-hover:opacity-100'}`}>
                                                                    {isThisPlaying ? (
                                                                        <div className="flex gap-[3px] items-end h-4">
                                                                            <div className={`w-[3px] bg-emerald-400 rounded-full ${isAudioPlaying ? 'animate-[musicBar1_0.8s_ease-in-out_infinite]' : ''}`} style={{ height: '60%' }} />
                                                                            <div className={`w-[3px] bg-emerald-400 rounded-full ${isAudioPlaying ? 'animate-[musicBar2_0.8s_ease-in-out_infinite_0.15s]' : ''}`} style={{ height: '100%' }} />
                                                                            <div className={`w-[3px] bg-emerald-400 rounded-full ${isAudioPlaying ? 'animate-[musicBar3_0.8s_ease-in-out_infinite_0.3s]' : ''}`} style={{ height: '40%' }} />
                                                                        </div>
                                                                    ) : (
                                                                        <i className="fas fa-play text-white text-xs ml-0.5 shadow-md" />
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="min-w-0">
                                                            <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-2">
                                                                <span>{play.music_title}</span>
                                                                {play.audio_url && (
                                                                    <span className={`text-xs ${isThisPlaying ? 'text-emerald-600 font-extrabold' : 'text-slate-400'}`}>
                                                                        <i className={`fas ${isThisPlaying ? (isAudioPlaying ? 'fa-volume-high animate-pulse' : 'fa-pause') : 'fa-circle-play'}`} />
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                                                <span><i className="fas fa-user text-[10px] text-slate-400 mr-1" />{play.listener_name}</span>
                                                                <span>•</span>
                                                                <span>{play.created_at}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3 text-right flex-shrink-0">
                                                        {/* Badge do Modo de Audição (15s ou 45s) */}
                                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black tracking-wide border ${play.audition_mode === '15s' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-indigo-50 text-indigo-800 border-indigo-200'}`}>
                                                            {play.audition_mode === '15s' ? '🔥 15s (Refrão)' : '💿 45s (Completo)'}
                                                        </span>

                                                        {/* Tempo Ouvido */}
                                                        <div className="min-w-[70px] text-right">
                                                            <div className="text-xs font-black text-slate-900 flex items-center justify-end gap-1">
                                                                <i className="fas fa-stopwatch text-emerald-600 text-[11px]" />
                                                                {play.duration_seconds}s
                                                            </div>
                                                            <div className="text-[9px] font-bold text-slate-400 uppercase">
                                                                {play.is_complete ? 'Completo' : 'Parcial'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}


                        {/* Barra de Player Flutuante com Gráfico da Curva de Execuções x Tempo */}
                        {playingTrackId && activePlayerTrack && (
                            <div className="sticky bottom-0 bg-slate-900 text-white rounded-2xl p-4 shadow-2xl border border-slate-800 space-y-4 z-30 animate-fadeIn">
                                {/* Gráfico de Curva de Retenção de Audição */}
                                <div className="bg-slate-950/80 rounded-xl p-3.5 border border-slate-800 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <i className="fas fa-chart-area text-emerald-400 text-xs animate-pulse" />
                                            <span className="text-xs font-bold text-slate-200">
                                                Curva de Retenção — {activePlayerTrack.title || activePlayerTrack.music_title || 'Música'}
                                            </span>
                                            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-mono border border-emerald-500/30">
                                                % Retenção x Tempo
                                            </span>
                                        </div>
                                        <div className="text-[10px] text-slate-400 font-mono">
                                            {(() => {
                                                const curveData = getRetentionCurveData(activePlayerTrack, campaignPlays, audioDuration);
                                                const totalAuditions = curveData[0]?.total || campaignPlays.length;
                                                return `${totalAuditions} ${totalAuditions === 1 ? 'audição' : 'audições'}`;
                                            })()}
                                        </div>
                                    </div>

                                    {/* Gráfico Recharts AreaChart */}
                                    <div className="h-28 w-full pt-1">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart 
                                                data={getRetentionCurveData(activePlayerTrack, campaignPlays, audioDuration)} 
                                                margin={{ top: 5, right: 10, left: -25, bottom: 0 }}
                                            >
                                                <defs>
                                                    <linearGradient id="retentionGrad" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
                                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                                <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={9} tickLine={false} />
                                                <YAxis stroke="#64748b" fontSize={9} domain={[0, 100]} unit="%" tickLine={false} />
                                                <RechartsTooltip
                                                    content={({ active, payload }) => {
                                                        if (active && payload && payload.length) {
                                                            const d = payload[0].payload;
                                                            return (
                                                                <div className="bg-slate-900 border border-slate-700 p-2.5 rounded-xl shadow-xl text-xs space-y-1">
                                                                    <div className="font-bold text-white flex items-center gap-1.5">
                                                                        <i className="fas fa-clock text-emerald-400 text-[10px]" />
                                                                        Tempo: {d.timeLabel}
                                                                    </div>
                                                                    <div className="text-emerald-400 font-extrabold text-sm">
                                                                        Retenção: {d.retention}%
                                                                    </div>
                                                                    <div className="text-[10px] text-slate-400">
                                                                        {d.count} de {d.total} ouvintes mantiveram a audição
                                                                    </div>
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    }}
                                                />
                                                <Area 
                                                    type="monotone" 
                                                    dataKey="retention" 
                                                    stroke="#10b981" 
                                                    strokeWidth={2.5} 
                                                    fillOpacity={1} 
                                                    fill="url(#retentionGrad)" 
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-9 h-9 rounded-lg bg-slate-800 overflow-hidden flex-shrink-0 border border-slate-700">
                                            {activePlayerTrack.cover_image ? (
                                                <img src={activePlayerTrack.cover_image} alt={activePlayerTrack.title || 'Música'} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                                                    <i className="fas fa-music" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-xs font-bold truncate text-white">
                                                {activePlayerTrack.title || activePlayerTrack.music_title || 'Música em Execução'}
                                            </div>
                                            <div className="text-[10px] text-emerald-400 flex items-center gap-1.5 mt-0.5">
                                                <div className="flex gap-[2px] items-end h-2.5">
                                                    <div className={`w-[2px] bg-emerald-400 rounded-full ${isAudioPlaying ? 'animate-[musicBar1_0.8s_ease-in-out_infinite]' : ''}`} style={{ height: '60%' }} />
                                                    <div className={`w-[2px] bg-emerald-400 rounded-full ${isAudioPlaying ? 'animate-[musicBar2_0.8s_ease-in-out_infinite_0.15s]' : ''}`} style={{ height: '100%' }} />
                                                    <div className={`w-[2px] bg-emerald-400 rounded-full ${isAudioPlaying ? 'animate-[musicBar3_0.8s_ease-in-out_infinite_0.3s]' : ''}`} style={{ height: '40%' }} />
                                                </div>
                                                <span>{isAudioPlaying ? 'Tocando prévia' : 'Pausado'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 flex-shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (audioRef.current) {
                                                    if (audioRef.current.paused) {
                                                        audioRef.current.play().catch(() => {});
                                                    } else {
                                                        audioRef.current.pause();
                                                    }
                                                }
                                            }}
                                            className="w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-md"
                                            title={isAudioPlaying ? 'Pausar' : 'Tocar'}
                                        >
                                            <i className={`fas ${isAudioPlaying ? 'fa-pause' : 'fa-play ml-0.5'} text-sm`} />
                                        </button>
                                    </div>
                                </div>

                                {/* Barra de Progresso — Pointer Events + Bolinha Verde */}
                                <div className="space-y-1">
                                    {/* Rail clicável */}
                                    <div
                                        ref={seekRailRef}
                                        className="relative w-full h-4 flex items-center cursor-pointer group/seek select-none touch-none"
                                        onPointerDown={handleSeekPointerDown}
                                        onPointerMove={handleSeekPointerMove}
                                        onPointerUp={handleSeekPointerUp}
                                        onPointerCancel={handleSeekPointerUp}
                                    >
                                        {/* Track de fundo */}
                                        <div className="absolute inset-y-0 my-auto w-full h-1.5 bg-slate-800 rounded-full" />
                                        {/* Progresso preenchido verde */}
                                        <div
                                            className="absolute inset-y-0 my-auto left-0 h-1.5 bg-emerald-500 rounded-full pointer-events-none transition-none shadow-xs"
                                            style={{ width: `${audioDuration > 0 ? Math.min(100, (audioCurrentTime / audioDuration) * 100) : 0}%` }}
                                        />
                                        {/* Bolinha verde com borda branca e hover zoom */}
                                        <div
                                            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-emerald-500 rounded-full shadow-md border-2 border-white pointer-events-none transition-transform group-hover/seek:scale-125 cursor-grab active:cursor-grabbing"
                                            style={{ left: `calc(${audioDuration > 0 ? Math.min(100, (audioCurrentTime / audioDuration) * 100) : 0}% - 8px)` }}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                                        <span>{formatSeconds(audioCurrentTime)}</span>
                                        <span>{isLoadingAudio ? 'Carregando...' : formatSeconds(audioDuration)}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex items-center justify-end pt-3 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={() => setIsDetailsModalOpen(false)}
                                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            );
            })()}



            {/* MODAL: EDITAR ARTE COM IA */}
            {isEditArtModalOpen && activeGalleryCampaign && (
                <div className="fixed inset-0 z-[30000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                    <div className="bg-white border border-slate-100 rounded-3xl max-w-xl w-full shadow-2xl text-slate-900 relative max-h-[90vh] flex flex-col overflow-hidden">
                        <ModalHeader
                            title="Editar Arte com IA"
                            subtitle="A imagem em destaque será enviada à IA junto com sua instrução de ajuste."
                            icon="fas fa-wand-magic-sparkles"
                            onClose={() => setIsEditArtModalOpen(false)}
                        />
                        <div className="p-6 sm:p-8 space-y-5 flex-1 overflow-y-auto custom-scrollbar">

                        {/* Preview Miniatura da Imagem Atual */}
                        <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                            <img
                                src={artPreviewUrl}
                                alt="Arte atual"
                                className="w-16 h-16 object-cover rounded-xl border border-slate-200 flex-shrink-0 shadow"
                            />
                            <div className="text-xs text-slate-500 leading-relaxed">
                                <strong className="text-slate-800 block mb-0.5">Imagem em destaque</strong>
                                Esta é a arte que será enviada para a IA realizar o ajuste. Selecione outra imagem da galeria antes de abrir este modal se desejar editar uma diferente.
                            </div>
                        </div>

                        {/* Campo de Prompt */}
                        <div className="space-y-2">
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                Instrução para a IA
                            </label>
                            <textarea
                                value={editArtPrompt}
                                onChange={(e) => setEditArtPrompt(e.target.value)}
                                rows={4}
                                placeholder="Descreva o que deseja corrigir ou ajustar na arte..."
                                className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-slate-50"
                            />

                            {/* Observação */}
                            <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-800">
                                <i className="fas fa-circle-info text-blue-400 mt-0.5 flex-shrink-0" />
                                <p className="leading-relaxed">
                                    Este campo é destinado a <strong>ajustes pontuais</strong> na arte existente. Basta descrever o que deseja alterar. Lembre-se: o resultado pode não corresponder exatamente ao esperado, pois a interpretação depende de como você se expressa para a IA e das capacidades do modelo no momento.
                                </p>
                            </div>
                        </div>

                        {/* Alerta de Créditos / Botão Comprar Créditos */}
                        {auth.user.credits < aiArtCreditCost && (
                            <div className="p-3.5 rounded-2xl border bg-red-50 border-red-200 text-red-900 flex items-center justify-between text-xs font-medium">
                                <div className="flex items-center gap-2">
                                    <i className="fas fa-exclamation-triangle text-red-500" />
                                    <span>
                                        Saldo insuficiente: <strong>{auth.user.credits || 0} crédito(s)</strong> (Necessário: {aiArtCreditCost})
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new Event('openCreditModal'))}
                                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[11px] font-bold transition-all shadow-sm cursor-pointer"
                                >
                                    Comprar Créditos
                                </button>
                            </div>
                        )}

                        {/* Rodapé */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                            <div className="text-xs text-slate-500 flex items-center gap-1.5">
                                <i className="fas fa-coins text-amber-500" />
                                Custo: <strong className="text-slate-700">{aiArtCreditCost} crédito(s)</strong>
                                <span className="text-slate-400">(Saldo: {auth.user.credits || 0})</span>
                            </div>

                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsEditArtModalOpen(false)}
                                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSubmitEditArt}
                                    disabled={editingArt || auth.user.credits < aiArtCreditCost}
                                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    <i className={`fas ${editingArt ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`} />
                                    {editingArt ? 'Gerando Correção...' : 'Gerar Correção'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            )}

            {/* MODAL 3: CRIAR NOVA CAMPANHA */}
            {isCreateModalOpen && (
                <div 
                    className="fixed inset-0 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
                    style={{ zIndex: 20000 }}
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !isAiTitlesModalOpen) {
                            setIsCreateModalOpen(false);
                        }
                    }}
                >
                    <div 
                        className="bg-white border border-slate-100 rounded-3xl max-w-2xl w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden text-slate-900 relative"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <ModalHeader
                            title="Criar Campanha de Divulgação"
                            subtitle="Gere um link com uma música em destaque, vitrine geral ou filtro por gêneros."
                            icon="fas fa-bullhorn"
                            onClose={() => setIsCreateModalOpen(false)}
                        />

                        <div className="p-6 sm:p-8 overflow-y-auto flex-1 custom-scrollbar">

                        <form onSubmit={handleCreateSubmit} className="space-y-5" noValidate>
                            {/* Nome da Campanha */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Título da Campanha
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleOpenAiTitlesModal}
                                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-[11px] shadow-sm transition-all cursor-pointer hover:shadow-indigo-500/20 active:scale-[0.98]"
                                    >
                                        <i className="fas fa-wand-magic-sparkles text-amber-300" /> Sugerir Nomes com IA
                                        <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full text-white font-black">{aiTitleCreditCost} cr</span>
                                    </button>
                                </div>
                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder={
                                            data.campaign_type === 'promoter'
                                                ? "Ex: RADAR DE HITS ou PONTE MUSICAL"
                                                : data.campaign_type === 'vitrine'
                                                    ? "Ex: VITRINE VIP ou ACERVO DE HITS"
                                                    : data.campaign_type === 'genres'
                                                        ? "Ex: ESPECIAL FORRÓ & PISEIRO ou CLÁSSICOS SERTANEJOS"
                                                        : "Ex: Lançamento Instagram Vaquejada"
                                        }
                                        value={data.title}
                                        onChange={(e) => {
                                            setData('title', e.target.value);
                                            if (titleError) setTitleError('');
                                        }}
                                        className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none transition-all text-sm pr-10 ${
                                            (titleError || errors.title)
                                                ? 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/20 focus:border-rose-600'
                                                : 'border-slate-200 focus:border-indigo-600'
                                        }`}
                                    />
                                    {data.title && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setData('title', '');
                                                if (titleError) setTitleError('');
                                            }}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs p-1 cursor-pointer"
                                            title="Limpar título"
                                        >
                                            <i className="fas fa-times" />
                                        </button>
                                    )}
                                </div>
                                {(titleError || errors.title) && (
                                    <p className="text-xs text-rose-600 font-bold mt-1.5 flex items-center gap-1.5 animate-in fade-in duration-150">
                                        <i className="fas fa-exclamation-circle text-rose-500" />
                                        <span>{titleError || errors.title}</span>
                                    </p>
                                )}

                                {/* Sugerir Nomes com IA no Mobile (Abaixo do Campo) */}
                                <div className="mt-2.5 sm:hidden">
                                    <button
                                        type="button"
                                        onClick={handleOpenAiTitlesModal}
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer hover:shadow-indigo-500/20 active:scale-[0.98]"
                                    >
                                        <i className="fas fa-wand-magic-sparkles text-amber-300" /> Sugerir Nomes com IA
                                        <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full text-white font-black">{aiTitleCreditCost} cr</span>
                                    </button>
                                </div>
                            </div>


                            {/* Destino da Divulgação */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                    Canal de Divulgação (Destino)
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {destinations.map((dest) => (
                                        <button
                                            key={dest.name}
                                            type="button"
                                            onClick={() => setData('destination', dest.name)}
                                            className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${data.destination === dest.name ? 'bg-indigo-50 border-indigo-500 text-indigo-900 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                                        >
                                            <i className={`${dest.icon} text-base`} />
                                            <span className="truncate">{dest.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Tipo de Campanha */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                    Objetivo da Campanha
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                    {/* 1. Uma Música Específica */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setData('campaign_type', 'song');
                                            setData('genre_ids', []);
                                        }}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                                            data.campaign_type === 'song'
                                                ? 'bg-indigo-50/80 border-indigo-500 text-indigo-950 ring-2 ring-indigo-500/20 shadow-sm'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:border-slate-300'
                                        }`}
                                    >
                                        <div>
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl mb-3 transition-transform group-hover:scale-105 shadow-sm ${
                                                data.campaign_type === 'song'
                                                    ? 'bg-indigo-600 text-white shadow-indigo-500/30'
                                                    : 'bg-white text-indigo-600 border border-indigo-100'
                                            }`}>
                                                <i className="fas fa-music" />
                                            </div>
                                            <div className={`font-bold text-sm leading-tight transition-colors ${
                                                data.campaign_type === 'song' ? 'text-indigo-950 font-black' : 'text-slate-900'
                                            }`}>
                                                Uma Música Específica
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1.5 leading-snug">
                                            Definir 1 música âncora no topo da vitrine.
                                        </p>
                                    </button>

                                    {/* 2. Minha Vitrine Geral */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setData('campaign_type', 'vitrine');
                                            setData('featured_song_id', '');
                                            setData('genre_ids', []);
                                            setSelectedMusic(null);
                                        }}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                                            data.campaign_type === 'vitrine'
                                                ? 'bg-purple-50/80 border-purple-500 text-purple-950 ring-2 ring-purple-500/20 shadow-sm'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:border-slate-300'
                                        }`}
                                    >
                                        <div>
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl mb-3 transition-transform group-hover:scale-105 shadow-sm ${
                                                data.campaign_type === 'vitrine'
                                                    ? 'bg-purple-600 text-white shadow-purple-500/30'
                                                    : 'bg-white text-purple-600 border border-purple-100'
                                            }`}>
                                                <i className="fas fa-store" />
                                            </div>
                                            <div className={`font-bold text-sm leading-tight transition-colors ${
                                                data.campaign_type === 'vitrine' ? 'text-purple-950 font-black' : 'text-slate-900'
                                            }`}>
                                                Minha Vitrine Geral
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1.5 leading-snug">
                                            Divulgar o perfil geral sem fixar uma faixa específica.
                                        </p>
                                    </button>

                                    {/* 3. Gêneros Musicais */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setData('campaign_type', 'genres');
                                            setData('featured_song_id', '');
                                            setSelectedMusic(null);
                                        }}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                                            data.campaign_type === 'genres'
                                                ? 'bg-pink-50/80 border-pink-500 text-pink-950 ring-2 ring-pink-500/20 shadow-sm'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:border-slate-300'
                                        }`}
                                    >
                                        <div>
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl mb-3 transition-transform group-hover:scale-105 shadow-sm ${
                                                data.campaign_type === 'genres'
                                                    ? 'bg-pink-600 text-white shadow-pink-500/30'
                                                    : 'bg-white text-pink-600 border border-pink-100'
                                            }`}>
                                                <i className="fas fa-tags" />
                                            </div>
                                            <div className={`font-bold text-sm leading-tight transition-colors ${
                                                data.campaign_type === 'genres' ? 'text-pink-950 font-black' : 'text-slate-900'
                                            }`}>
                                                Gêneros Musicais
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1.5 leading-snug">
                                            Filtrar a vitrine por um ou mais gêneros específicos.
                                        </p>
                                    </button>

                                    {/* 4. Captação Promoters */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setData('campaign_type', 'promoter');
                                            setData('featured_song_id', '');
                                            setData('genre_ids', []);
                                            setSelectedMusic(null);
                                        }}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                                            data.campaign_type === 'promoter'
                                                ? 'bg-orange-50/80 border-orange-500 text-orange-950 ring-2 ring-orange-500/20 shadow-sm'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:border-slate-300'
                                        }`}
                                    >
                                        <div>
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl mb-3 transition-transform group-hover:scale-105 shadow-sm ${
                                                data.campaign_type === 'promoter'
                                                    ? 'bg-orange-500 text-white shadow-orange-500/30'
                                                    : 'bg-white text-orange-500 border border-orange-100'
                                            }`}>
                                                <i className="fas fa-handshake" />
                                            </div>
                                            <div className={`font-bold text-sm leading-tight transition-colors ${
                                                data.campaign_type === 'promoter' ? 'text-orange-950 font-black' : 'text-slate-900'
                                            }`}>
                                                Captação Promoters
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1.5 leading-snug">
                                            Link rastreável para captação de promoters parceiros.
                                        </p>
                                    </button>
                                </div>
                            </div>

                            {/* Seleção de Gêneros Musicais — apenas para campanha de gêneros */}
                            {data.campaign_type === 'genres' && (
                                <div className="space-y-3 pt-2">
                                    <div className="flex items-center justify-between">
                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                            Selecione os Gêneros ({data.genre_ids?.length || 0} selecionado{data.genre_ids?.length === 1 ? '' : 's'})
                                        </label>
                                        <div className="flex items-center gap-2 text-xs">
                                            <button
                                                type="button"
                                                onClick={() => setData('genre_ids', availableGenres.map(g => g.id))}
                                                className="text-pink-600 hover:text-pink-800 font-bold hover:underline cursor-pointer"
                                            >
                                                Todos
                                            </button>
                                            <span className="text-slate-300">|</span>
                                            <button
                                                type="button"
                                                onClick={() => setData('genre_ids', [])}
                                                className="text-slate-500 hover:text-slate-700 font-semibold hover:underline cursor-pointer"
                                            >
                                                Limpar
                                            </button>
                                        </div>
                                    </div>

                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Buscar estilo musical..."
                                            value={genreSearch}
                                            onChange={(e) => setGenreSearch(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs placeholder-slate-400 focus:bg-white focus:outline-none focus:border-pink-500"
                                        />
                                        <i className="fas fa-search absolute left-3.5 top-3 text-slate-400 text-xs" />
                                        {genreSearch && (
                                            <button
                                                type="button"
                                                onClick={() => setGenreSearch('')}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs p-1 cursor-pointer"
                                                title="Limpar busca"
                                            >
                                                <i className="fas fa-times" />
                                            </button>
                                        )}
                                    </div>

                                    {availableGenres.length === 0 ? (
                                        <div className="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                                            Nenhum gênero identificado em suas músicas publicadas.
                                        </div>
                                    ) : (
                                        <div className="max-h-56 overflow-y-auto p-2 border border-slate-200 bg-slate-50 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-2 custom-scrollbar">
                                            {availableGenres
                                                .filter(g => !genreSearch || g.name.toLowerCase().includes(genreSearch.toLowerCase()))
                                                .map((genre) => {
                                                    const isSelected = (data.genre_ids || []).includes(genre.id);
                                                    return (
                                                        <button
                                                            key={genre.id}
                                                            type="button"
                                                            onClick={() => {
                                                                const current = data.genre_ids || [];
                                                                if (isSelected) {
                                                                    setData('genre_ids', current.filter(id => id !== genre.id));
                                                                } else {
                                                                    setData('genre_ids', [...current, genre.id]);
                                                                }
                                                            }}
                                                            className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                                                                isSelected
                                                                    ? 'bg-pink-50 border-pink-400 text-pink-950 font-bold shadow-xs'
                                                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/80'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
                                                                <span className={`w-4 h-4 rounded flex items-center justify-center text-[10px] border transition-colors ${isSelected ? 'bg-pink-600 text-white border-pink-600' : 'border-slate-300 bg-white'}`}>
                                                                    {isSelected && <i className="fas fa-check" />}
                                                                </span>
                                                                <span className="truncate text-xs">{genre.name}</span>
                                                            </div>
                                                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold ${isSelected ? 'bg-pink-200/70 text-pink-800' : 'bg-slate-100 text-slate-500'}`}>
                                                                {genre.track_count || 0} {genre.track_count === 1 ? 'música' : 'músicas'}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                        </div>
                                    )}

                                    {data.genre_ids && data.genre_ids.length > 0 && (
                                        <div className="p-3 bg-pink-50/70 border border-pink-200 rounded-xl flex items-center justify-between text-xs text-pink-950">
                                            <div className="flex items-center gap-2 font-medium truncate">
                                                <i className="fas fa-tags text-pink-600" />
                                                <span>Estilos selecionados: <strong>{availableGenres.filter(g => data.genre_ids.includes(g.id)).map(g => g.name).join(', ') || `${data.genre_ids.length} selecionado(s)`}</strong></span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Seleção de Música em Destaque — apenas para campanha de música */}
                            {data.campaign_type === 'song' && (
                                <div className="space-y-3 pt-2">
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Música em Destaque
                                    </label>

                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Buscar música por título..."
                                            value={musicSearch}
                                            onChange={(e) => setMusicSearch(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-600"
                                        />
                                        <i className="fas fa-search absolute left-3.5 top-3 text-slate-400 text-xs" />
                                    </div>

                                    <div className="max-h-56 overflow-y-auto border border-slate-200 bg-slate-50 rounded-xl divide-y divide-slate-200">
                                        {loadingMusics ? (
                                            <div className="p-4 text-center text-xs text-slate-500">Carregando músicas...</div>
                                        ) : musics.length === 0 ? (
                                            <div className="p-4 text-center text-xs text-slate-500">Nenhuma música encontrada.</div>
                                        ) : (
                                            musics.map((m) => (
                                                <div
                                                    key={m.id}
                                                    onClick={() => {
                                                        setData('featured_song_id', m.id);
                                                        setSelectedMusic(m);
                                                    }}
                                                    className={`p-3 flex items-center justify-between text-xs cursor-pointer hover:bg-indigo-50 transition-colors ${data.featured_song_id === m.id ? 'bg-indigo-100/70 text-indigo-950 font-bold' : 'text-slate-700'}`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0 flex-1 mr-2">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => handleTogglePreviewPlay(e, m)}
                                                            className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all shadow-sm cursor-pointer ${playingTrackId === m.id ? 'bg-indigo-600 text-white animate-pulse' : 'bg-white border border-slate-200 text-slate-700 hover:bg-indigo-600 hover:text-white'}`}
                                                            title={playingTrackId === m.id ? 'Pausar áudio' : 'Ouvir prévia'}
                                                        >
                                                            <i className={`fas ${playingTrackId === m.id ? 'fa-pause' : 'fa-play'} text-[10px]`} />
                                                        </button>

                                                        <div className="min-w-0 flex-1">
                                                            <div className="font-bold text-slate-900 truncate">{m.title}</div>
                                                            <div className="text-[10px] text-slate-500 truncate">{m.category?.name || 'Sem Gênero'}</div>
                                                        </div>
                                                    </div>

                                                    {data.featured_song_id === m.id && (
                                                        <i className="fas fa-check-circle text-indigo-600 text-sm flex-shrink-0" />
                                                    )}
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    {selectedMusic && (
                                        <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between text-xs text-indigo-900">
                                            <div className="flex items-center gap-2 font-medium">
                                                <i className="fas fa-star text-amber-500" />
                                                <span>Música selecionada: <strong>{selectedMusic.title}</strong></span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => handleTogglePreviewPlay(e, selectedMusic)}
                                                className="px-3 py-1 bg-indigo-600 text-white rounded-lg font-bold text-[10px] hover:bg-indigo-700 transition-colors flex items-center gap-1 cursor-pointer"
                                            >
                                                <i className={`fas ${playingTrackId === selectedMusic.id ? 'fa-pause' : 'fa-play'}`} />
                                                {playingTrackId === selectedMusic.id ? 'Pausar' : 'Ouvir'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Submit Button */}
                            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-6 py-2.5 rounded-xl bg-[#4f3af6] hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                                >
                                    {processing ? 'Gerando...' : 'Criar Campanha'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
            )}

            {/* MODAL 4: AGENTE DE NAMING — SUGESTÕES DE TÍTULOS COM IA */}
            {isAiTitlesModalOpen && (
                <div 
                    className="fixed inset-0 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in"
                    style={{ zIndex: 99999 }}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (e.target === e.currentTarget) {
                            setIsAiTitlesModalOpen(false);
                        }
                    }}
                >
                    <div 
                        className="bg-white border border-slate-100 rounded-3xl max-w-3xl w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden text-slate-900 relative"
                        style={{ zIndex: 100000 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <ModalHeader
                            title="Agente de Naming — Títulos com IA"
                            subtitle={`DNA estratégico para: ${data.campaign_type === 'promoter' ? 'Captação de Promoters' : (data.campaign_type === 'vitrine' ? 'Minha Vitrine Geral' : (data.campaign_type === 'genres' ? 'Gêneros Musicais' : 'Lançamento de Música'))}`}
                            icon="fas fa-wand-magic-sparkles"
                            onClose={() => setIsAiTitlesModalOpen(false)}
                        />


                        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar space-y-6">
                            {/* Header informativo com botão de recarregar */}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-gradient-to-r from-purple-50 via-indigo-50 to-amber-50 rounded-2xl border border-indigo-100/70">
                                <div className="space-y-1">
                                    <div className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
                                        <span>Conceitos Estratégicos Comerciais</span>
                                    </div>
                                    <p className="text-[11px] text-slate-600">
                                        Cada nome funciona como o DNA criativo da sua campanha publicitária. Escolha um para aplicar.
                                    </p>
                                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 pt-0.5">
                                        <span className="inline-flex items-center gap-1 text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-md font-bold">
                                            <i className="fas fa-coins text-amber-500" /> Custo: {aiTitleCreditCost} crédito(s)
                                        </span>
                                        <span className="text-slate-400">•</span>
                                        <span className="text-slate-600">
                                            Seu saldo: <strong className={userCredits >= aiTitleCreditCost ? 'text-emerald-700' : 'text-red-600'}>{userCredits ?? 0} crédito(s)</strong>
                                        </span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={fetchAiTitles}
                                    disabled={isGeneratingTitles || userCredits < aiTitleCreditCost}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50 flex-shrink-0"
                                >
                                    <i className={`fas fa-sync-alt ${isGeneratingTitles ? 'fa-spin' : ''}`} />
                                    {isGeneratingTitles ? 'Criando Nomes...' : `Gerar Novamente (${aiTitleCreditCost} cr)`}
                                </button>
                            </div>


                            {isGeneratingTitles ? (
                                /* Loading State */
                                <div className="py-16 px-4 text-center space-y-4">
                                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-2xl shadow-lg shadow-indigo-500/30 animate-bounce">
                                        <i className="fas fa-wand-magic-sparkles" />
                                    </div>
                                    <div className="space-y-1">
                                        <h4 className="text-base font-bold text-slate-800">
                                            Agente de Naming em Ação...
                                        </h4>
                                        <p className="text-xs text-slate-500 max-w-sm mx-auto">
                                            Explorando territórios conceituais, metáforas comerciais e gerando nomes memoráveis com alto poder de conversão.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Winner / Destaque Principal */}
                                    {aiTitleWinner && (
                                        <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/10 via-purple-500/10 to-indigo-500/10 border-2 border-amber-300/80 shadow-md relative overflow-hidden">
                                            <div className="absolute -right-6 -bottom-6 text-amber-500/10 text-9xl pointer-events-none">
                                                <i className="fas fa-trophy" />
                                            </div>
                                            <div className="relative z-10 space-y-3">
                                                <div className="flex items-center justify-between flex-wrap gap-2">
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500 text-white shadow-sm">
                                                        <i className="fas fa-crown text-[9px]" /> Escolha do Diretor de Criação
                                                    </span>
                                                    {aiTitleWinner.territory && (
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/80 border border-amber-200 text-amber-900">
                                                            Território: {aiTitleWinner.territory}
                                                        </span>
                                                    )}
                                                </div>

                                                <div>
                                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                                                        {aiTitleWinner.name}
                                                    </h3>
                                                    {aiTitleWinner.concept && (
                                                        <p className="text-xs font-semibold text-slate-700 mt-1">
                                                            {aiTitleWinner.concept}
                                                        </p>
                                                    )}
                                                </div>

                                                {aiTitleWinner.headline && (
                                                    <div className="p-3 rounded-xl bg-white/90 border border-amber-200/70 text-xs text-slate-800">
                                                        <span className="text-[10px] uppercase font-bold text-amber-600 block mb-0.5">Headline Sugerida:</span>
                                                        <span className="font-semibold italic">"{aiTitleWinner.headline}"</span>
                                                    </div>
                                                )}

                                                <div className="flex items-center justify-end pt-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSelectAiTitle(aiTitleWinner.name)}
                                                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white font-extrabold text-xs shadow-md shadow-indigo-500/20 transition-all cursor-pointer flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
                                                    >
                                                        <i className="fas fa-check-circle" /> Usar Nome Vencedor
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Lista de Sugestões */}
                                    {aiTitleSuggestions.length > 0 && (
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                                    Explorar Todas as Sugestões ({aiTitleSuggestions.length})
                                                </label>
                                                {selectedTitleTerritory !== 'all' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedTitleTerritory('all')}
                                                        className="text-[11px] text-indigo-600 font-bold hover:underline cursor-pointer"
                                                    >
                                                        Ver Todos
                                                    </button>
                                                )}
                                            </div>

                                            {/* Pílulas de Territórios */}
                                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar text-xs">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedTitleTerritory('all')}
                                                    className={`px-3 py-1 rounded-lg font-bold text-xs whitespace-nowrap transition-all cursor-pointer ${selectedTitleTerritory === 'all' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                                                >
                                                    Todos ({aiTitleSuggestions.length})
                                                </button>
                                                {Array.from(new Set(aiTitleSuggestions.map(t => t.territory).filter(Boolean))).map((terr) => (
                                                    <button
                                                        key={terr}
                                                        type="button"
                                                        onClick={() => setSelectedTitleTerritory(terr)}
                                                        className={`px-3 py-1 rounded-lg font-bold text-xs whitespace-nowrap transition-all cursor-pointer ${selectedTitleTerritory === terr ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                                                    >
                                                        {terr}
                                                    </button>
                                                ))}
                                            </div>

                                            {/* Grade de Títulos */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                                {aiTitleSuggestions
                                                    .filter(t => selectedTitleTerritory === 'all' || t.territory === selectedTitleTerritory)
                                                    .map((t, idx) => (
                                                        <div
                                                            key={idx}
                                                            onClick={() => handleSelectAiTitle(t.name)}
                                                            className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/60 hover:bg-indigo-50/60 hover:border-indigo-300 transition-all cursor-pointer group flex flex-col justify-between space-y-3 relative shadow-sm"
                                                        >
                                                            <div className="space-y-2">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-100/70 text-indigo-700 border border-indigo-200/60">
                                                                        {t.territory || 'Conceito'}
                                                                    </span>
                                                                    {t.score && (
                                                                        <span className="text-[10px] font-black text-amber-600 flex items-center gap-1">
                                                                            <i className="fas fa-star text-[9px]" /> {t.score}
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <h4 className="text-base font-black text-slate-900 group-hover:text-indigo-600 transition-colors">
                                                                    {t.name}
                                                                </h4>

                                                                {t.idea && (
                                                                    <p className="text-xs text-slate-600 leading-relaxed">
                                                                        {t.idea}
                                                                    </p>
                                                                )}

                                                                {t.copy_potential && (
                                                                    <div className="text-[11px] italic text-indigo-800 bg-white/80 p-2 rounded-lg border border-indigo-100">
                                                                        "{t.copy_potential}"
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <div className="pt-2 flex items-center justify-between border-t border-slate-200/60">
                                                                {t.metaphor ? (
                                                                    <span className="text-[10px] text-slate-400 truncate mr-2" title={t.metaphor}>
                                                                        <i className="fas fa-lightbulb text-amber-400 mr-1" /> {t.metaphor}
                                                                    </span>
                                                                ) : <div />}

                                                                <span className="text-xs font-bold text-indigo-600 group-hover:underline flex items-center gap-1 flex-shrink-0">
                                                                    Usar este <i className="fas fa-arrow-right text-[10px]" />
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Rodapé do Modal */}
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setIsAiTitlesModalOpen(false)}
                                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

