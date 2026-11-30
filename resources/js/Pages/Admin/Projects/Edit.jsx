import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import { 
    Image, 
    Palette, 
    Share2, 
    Info, 
    Check, 
    ArrowLeft, 
    ExternalLink, 
    Sparkles, 
    Music, 
    Save, 
    Upload, 
    ClipboardPaste,
    Trash2, 
    Layers, 
    Star,
    Plus,
    Users,
    KeyRound,
    Lock,
    Unlock,
    Search,
    UserCheck,
    Eye,
    ChevronLeft,
    ChevronRight,
    Edit3,
    Download,
    X,
    Coins,
    SlidersHorizontal,
    Wand2,
    Maximize2,
    Monitor,
    Headphones,
    Link2,
    Loader2,
    ShieldCheck,
    Smartphone,
    Play,
    Pause,
    FileText,
    Volume2,
    Folder,
    Calendar,
    Paperclip,
    Disc,
    Clock,
    Radio,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';
import Swal from 'sweetalert2';
import axios from 'axios';
import PromptPresetMenu from '@/components/Common/PromptPresetMenu';
import { FOTO_REALISTA_8K_PROMPT } from '@/constants/promptPresets';

/**
 * Componente reutilizável de pesquisa e seleção de usuário/compositor com foto
 */
function UserPickerWithPhoto({
    label,
    description,
    roleTitle,
    selectedUser,
    onSelect,
    onClear,
    allComposers = []
}) {
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [isSelecting, setIsSelecting] = useState(!selectedUser);

    useEffect(() => {
        if (!isSelecting) return;

        const trimmed = searchQuery.trim();
        if (!trimmed) {
            setSearchResults(allComposers.slice(0, 8));
            return;
        }

        const q = trimmed.toLowerCase();
        const localMatches = allComposers.filter(comp =>
            (comp.name && comp.name.toLowerCase().includes(q)) ||
            (comp.nome_artistico && comp.nome_artistico.toLowerCase().includes(q)) ||
            (comp.email && comp.email.toLowerCase().includes(q))
        );
        setSearchResults(localMatches);

        setIsSearching(true);
        const timer = setTimeout(() => {
            axios.get('/api/users/search', { params: { q: trimmed } })
                .then(res => {
                    if (Array.isArray(res.data)) {
                        setSearchResults(res.data);
                    }
                })
                .catch(err => {
                    console.error('[UserPickerWithPhoto] Erro na busca:', err);
                })
                .finally(() => {
                    setIsSearching(false);
                });
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery, isSelecting, allComposers]);

    const getPhotoUrl = (u) => {
        const photo = u?.profile_photo || u?.photo;
        if (!photo) return '/images/user-music.svg';
        if (photo.startsWith('http://') || photo.startsWith('https://') || photo.startsWith('/')) {
            return photo;
        }
        return `/storage/${photo}`;
    };

    return (
        <div className="p-5 bg-slate-50/70 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                            {label}
                        </span>
                        {roleTitle && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-600 border border-indigo-100">
                                {roleTitle}
                            </span>
                        )}
                    </div>
                    {description && (
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            {description}
                        </p>
                    )}
                </div>
            </div>

            {selectedUser && !isSelecting ? (
                <div className="p-4 rounded-2xl bg-white border border-indigo-100/90 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-14 h-14 rounded-full overflow-hidden bg-slate-100 border-2 border-indigo-200 shadow-sm flex-shrink-0">
                            <img
                                src={getPhotoUrl(selectedUser)}
                                alt={selectedUser.name}
                                className="w-full h-full object-cover"
                                onError={(e) => { e.currentTarget.src = '/images/user-music.svg'; }}
                            />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-black text-slate-900 truncate">
                                    {selectedUser.nome_artistico || selectedUser.name}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700">
                                    <Check className="w-3 h-3" /> Selecionado
                                </span>
                            </div>
                            {selectedUser.nome_artistico && selectedUser.name !== selectedUser.nome_artistico && (
                                <span className="text-xs text-slate-500 font-medium block truncate">
                                    Nome: {selectedUser.name}
                                </span>
                            )}
                            <span className="text-xs text-slate-400 font-medium block truncate">
                                {selectedUser.email}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={() => {
                                setIsSelecting(true);
                                setSearchQuery('');
                            }}
                            className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                        >
                            <Search className="w-3.5 h-3.5 text-slate-400" />
                            Trocar
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                onClear();
                                setIsSelecting(true);
                                setSearchQuery('');
                            }}
                            className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remover
                        </button>
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Pesquisar compositor por nome, nome artístico ou e-mail..."
                            className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all shadow-sm"
                            autoFocus={isSelecting && selectedUser !== null}
                        />
                        {isSearching && (
                            <Loader2 className="w-4 h-4 text-indigo-500 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                        )}
                        {!isSearching && searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300 flex items-center justify-center absolute right-3.5 top-1/2 -translate-y-1/2 text-xs"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    {selectedUser && (
                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={() => setIsSelecting(false)}
                                className="text-xs text-slate-400 hover:text-slate-600 font-bold underline"
                            >
                                Cancelar alteração e manter atual
                            </button>
                        </div>
                    )}

                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {searchResults.length > 0 ? (
                            searchResults.map((comp) => {
                                const isCurrent = selectedUser?.id === comp.id;
                                return (
                                    <div
                                        key={comp.id}
                                        onClick={() => {
                                            onSelect(comp);
                                            setIsSelecting(false);
                                            setSearchQuery('');
                                        }}
                                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                                            isCurrent
                                                ? 'bg-indigo-50/70 border-indigo-300 shadow-sm'
                                                : 'bg-white hover:bg-indigo-50/30 border-slate-200/80 hover:border-indigo-200 shadow-sm'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                                                <img
                                                    src={getPhotoUrl(comp)}
                                                    alt={comp.name}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => { e.currentTarget.src = '/images/user-music.svg'; }}
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-black text-slate-800 truncate">
                                                        {comp.nome_artistico || comp.name}
                                                    </span>
                                                    {comp.nome_artistico && comp.name !== comp.nome_artistico && (
                                                        <span className="text-[10px] text-slate-400 truncate hidden sm:inline">
                                                            ({comp.name})
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] text-slate-400 block truncate">
                                                    {comp.email}
                                                </span>
                                            </div>
                                        </div>
                                        <div>
                                            {isCurrent ? (
                                                <span className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-black uppercase">
                                                    Atual
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white border border-slate-200 hover:border-indigo-600 text-[10px] font-black uppercase transition-all"
                                                >
                                                    Selecionar
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="py-6 text-center text-xs text-slate-400 font-medium">
                                Nenhum compositor encontrado para a busca.
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function Edit({ 
    user, 
    project: initialProject, 
    allComposers = [], 
    projectArts = [], 
    projectTracks = [],
    projectNotes = [],
    availableTracks: initialAvailableTracks = [],
    freeLimit = 2, 
    unlockCost = 50, 
    aiArtCost = 1, 
    aiEditCost = 1,
    userCredits = 0
}) {
    const [project, setProject] = useState(initialProject);
    const [activeTab, setActiveTab] = useState('identidade');
    const [isSaving, setIsSaving] = useState(false);

    // Estados da Galeria de Artes e Carrossel
    const [localArts, setLocalArts] = useState(projectArts);
    const [currentUserCredits, setCurrentUserCredits] = useState(userCredits);
    const [activeSlideIndex, setActiveSlideIndex] = useState(0);

    // Modais de IA e Desbloqueio
    const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);

    const defaultPromptBase = `PROJETO:
${initialProject.name}

OBJETIVO:
Atrair novos compositores.

PÚBLICO:
Compositores independentes.

CONCEITO:
Dois compositores criando uma música juntos através de um chat.

PERSONAGEM:
Néthone Carvalho, idealizador do projeto.

FORMATO:
1942 × 809 px

ESTILO:
Premium, cinematográfico, contemporâneo.

CORES:
Preto, dourado e verde.

HEADLINE:
Duas mentes. Uma canção.

CTA:
Faça parte.

ELEMENTOS:
Logo oficial do projeto, personagem com violão, smartphone mostrando conversa entre dois compositores.`;

    const [customPromptText, setCustomPromptText] = useState(defaultPromptBase);
    const [selectedArtForEdit, setSelectedArtForEdit] = useState(null);
    const [editPromptText, setEditPromptText] = useState('');
    const [isGeneratingAi, setIsGeneratingAi] = useState(false);
    const [isEditingAi, setIsEditingAi] = useState(false);
    const [isUnlockingSlider, setIsUnlockingSlider] = useState(false);

    // Imagens de Referência para a Geração com IA
    const [referenceImages, setReferenceImages] = useState([]);
    const [bannerImageError, setBannerImageError] = useState(false);
    const [previewViewportMode, setPreviewViewportMode] = useState('full'); // 'full' | '1024px'

    // Sincronizar artes ativas no slider
    const activeSliderArts = localArts.filter(a => a.is_active_in_slider);

    // Autoplay do carrossel de prévia
    useEffect(() => {
        if (activeSliderArts.length <= 1) return;
        const interval = setInterval(() => {
            setActiveSlideIndex(prev => (prev + 1) % activeSliderArts.length);
        }, 4000);
        return () => clearInterval(interval);
    }, [activeSliderArts.length]);

    // Estados para formulário
    const [formData, setFormData] = useState({
        name: initialProject.name || '',
        slug: initialProject.slug || '',
        description: initialProject.description || '',
        active: Boolean(initialProject.active),
        
        // Cores
        primary_color: initialProject.primary_color || '#6366f1',
        secondary_color: initialProject.secondary_color || '#8b5cf6',
        accent_color: initialProject.accent_color || '#f59e0b',
        
        // Cores do Menu e Acessibilidade
        menu_hover_color: initialProject.menu_hover_color || '#eef2ff',
        menu_hover_text_color: initialProject.menu_hover_text_color || '#4338ca',
        menu_active_color: initialProject.menu_active_color || '#e0e7ff',
        menu_active_text_color: initialProject.menu_active_text_color || '#3730a3',
        
        // Banner Overlay
        banner_overlay_color: initialProject.banner_overlay_color || '#000000',
        banner_overlay_opacity: initialProject.banner_overlay_opacity ?? 40,
        hero_show_overlay: initialProject.hero_show_overlay !== undefined ? Boolean(initialProject.hero_show_overlay) : true,
        hero_show_content: initialProject.hero_show_content !== undefined ? Boolean(initialProject.hero_show_content) : true,
        hero_show_stats: initialProject.hero_show_stats !== undefined ? Boolean(initialProject.hero_show_stats) : true,
        hero_banner_width: initialProject.hero_banner_width || 'grid',
        hero_banner_height_desktop: initialProject.hero_banner_height_desktop ?? 520,
        stats_position: initialProject.stats_position || 'bottom',
        stats_margin_top_desktop: initialProject.stats_margin_top_desktop ?? 0,
        stats_margin_bottom_desktop: initialProject.stats_margin_bottom_desktop ?? 0,
        stats_margin_top_mobile: initialProject.stats_margin_top_mobile ?? 0,
        stats_margin_bottom_mobile: initialProject.stats_margin_bottom_mobile ?? 0,
        stats_custom_plays: initialProject.stats_custom_plays ?? '',
        stats_custom_views: initialProject.stats_custom_views ?? '',
        stats_custom_licensing: initialProject.stats_custom_licensing ?? '',
        
        // Textos Institucionais / Hero
        hero_title: initialProject.hero_title || '',
        hero_subtitle: initialProject.hero_subtitle || '',
        hero_description: initialProject.hero_description || '',
        about_title: initialProject.about_title || '',
        about_subtitle: initialProject.about_subtitle || '',
        about_description: initialProject.about_description || '',
        
        // Seções Dinâmicas (Features / Destaques)
        features: Array.isArray(initialProject.features) && initialProject.features.length > 0
            ? initialProject.features 
            : [{ title: '', description: '', icon: 'fas fa-star' }],
            
        // Indicações
        referral_title: initialProject.referral_title || '',
        referral_description: initialProject.referral_description || '',
        referral_button_text: initialProject.referral_button_text || '',
        
        // Contatos e Redes
        whatsapp_number: initialProject.whatsapp_number || '',
        instagram_url: initialProject.instagram_url || '',
        youtube_url: initialProject.youtube_url || '',
        footer_text: initialProject.footer_text || '',

        // Configurações da tela de login
        login_position: initialProject.login_position || 'center',
        login_overlay_color: initialProject.login_overlay_color || '#000000',
        login_overlay_opacity: initialProject.login_overlay_opacity ?? 50,
        login_card_background: initialProject.login_card_background || '#ffffff',
        login_card_text_color: initialProject.login_card_text_color || '#1e293b',
        login_button_color: initialProject.login_button_color || '#6366f1',
        login_button_text_color: initialProject.login_button_text_color || '#ffffff',

        // Configurações da Roda de Composição
        roda_duracao: initialProject.roda_duracao ? String(initialProject.roda_duracao).replace('-', ':') : '01:00',
        roda_duracao_minutos: initialProject.roda_duracao_minutos ?? 60,
        roda_custo_participacao: initialProject.roda_custo_participacao ?? 0,
        roda_custo_guia: initialProject.roda_custo_guia ?? 0,
        roda_melodista_id: initialProject.roda_melodista_id || '',
        roda_gerente_id: initialProject.roda_gerente_id || '',
    });

    // Gestão da Aba 7: Roda de Composição
    const initialMelodista = initialProject.roda_melodista || initialProject.rodaMelodista || (initialProject.roda_melodista_id ? allComposers.find(c => Number(c.id) === Number(initialProject.roda_melodista_id)) : null);
    const initialGerente = initialProject.roda_gerente || initialProject.rodaGerente || (initialProject.roda_gerente_id ? allComposers.find(c => Number(c.id) === Number(initialProject.roda_gerente_id)) : null);

    const [selectedMelodista, setSelectedMelodista] = useState(initialMelodista);
    const [selectedGerente, setSelectedGerente] = useState(initialGerente);

    const DURATION_PRESETS = [
        { label: '30 min', value: '00:30', minutes: 30 },
        { label: '1 hora', value: '01:00', minutes: 60 },
        { label: '1h 30m', value: '01:30', minutes: 90 },
        { label: '2 horas', value: '02:00', minutes: 120 },
        { label: '2h 30m', value: '02:30', minutes: 150 },
        { label: '3 horas (Máx)', value: '03:00', minutes: 180 },
    ];

    const parseDurationToMinutes = (val) => {
        if (!val) return 0;
        const clean = String(val).trim().replace('-', ':');
        const parts = clean.split(':');
        if (parts.length === 2) {
            const h = parseInt(parts[0], 10) || 0;
            const m = parseInt(parts[1], 10) || 0;
            return h * 60 + m;
        }
        const num = parseInt(clean, 10);
        return isNaN(num) ? 0 : num;
    };

    const handleDurationChange = (val) => {
        let clean = val.replace(/[-]/g, ':').replace(/[^0-9:]/g, '');
        if (/^\d{3,4}$/.test(clean)) {
            clean = `${clean.slice(0, 2)}:${clean.slice(2, 4)}`;
        }
        const colonIndex = clean.indexOf(':');
        if (colonIndex !== -1) {
            clean = clean.slice(0, colonIndex + 1) + clean.slice(colonIndex + 1).replace(/:/g, '');
        }
        let mins = parseDurationToMinutes(clean);
        setFormData(prev => ({
            ...prev,
            roda_duracao: clean,
            roda_duracao_minutos: mins
        }));
    };

    const handleDurationBlur = () => {
        let raw = (formData.roda_duracao || '').trim();
        if (!raw) {
            setFormData(prev => ({ ...prev, roda_duracao: '01:00', roda_duracao_minutos: 60 }));
            return;
        }
        let mins = parseDurationToMinutes(raw);
        if (mins > 180) {
            mins = 180;
        }
        let h = Math.floor(mins / 60);
        let m = mins % 60;
        const normalized = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        setFormData(prev => ({
            ...prev,
            roda_duracao: normalized,
            roda_duracao_minutos: mins
        }));
    };

    const applyPresetDuration = (preset) => {
        setFormData(prev => ({
            ...prev,
            roda_duracao: preset.value,
            roda_duracao_minutos: preset.minutes
        }));
    };

    // Arquivos para upload
    const [logoIconFile, setLogoIconFile] = useState(null);
    const [logoHorizontalFile, setLogoHorizontalFile] = useState(null);
    const [bannerFile, setBannerFile] = useState(null);

    // Previews
    const [logoIconPreview, setLogoIconPreview] = useState(
        initialProject.logo_icon ? `/storage/${initialProject.logo_icon}` : (initialProject.logo ? `/storage/${initialProject.logo}` : null)
    );
    const [logoHorizontalPreview, setLogoHorizontalPreview] = useState(
        initialProject.logo_horizontal ? `/storage/${initialProject.logo_horizontal}` : (initialProject.logo ? `/storage/${initialProject.logo}` : null)
    );
    const [bannerPreview, setBannerPreview] = useState(
        initialProject.banner ? `/storage/${initialProject.banner}` : null
    );

    // Gestão de Compositores Vinculados
    const [projectComposers, setProjectComposers] = useState(initialProject.users || []);
    const [composerSearch, setComposerSearch] = useState('');
    const [hoveredLogoType, setHoveredLogoType] = useState('logo_icon');

    // Gestão da Aba 6: Vinculação de Músicas & Notas do LabHits
    const [musicSubTab, setMusicSubTab] = useState('produzidas'); // 'produzidas' | 'labhits'
    const [linkedTracks, setLinkedTracks] = useState(projectTracks?.length ? projectTracks : (initialProject.music_tracks || []));
    const [linkedNotes, setLinkedNotes] = useState(projectNotes?.length ? projectNotes : (initialProject.private_notes || []));
    const [availableTracks, setAvailableTracks] = useState(initialAvailableTracks || []);
    const [trackSearch, setTrackSearch] = useState('');
    const [noteSearch, setNoteSearch] = useState('');
    const [isSearchingTracks, setIsSearchingTracks] = useState(false);
    const [isAttachingTrack, setIsAttachingTrack] = useState(false);
    const [selectedNoteForModal, setSelectedNoteForModal] = useState(null);
    const [playingTrackId, setPlayingTrackId] = useState(null);
    const audioRef = React.useRef(null);

    const applyLogoFile = (file, type) => {
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            if (type === 'logo_icon') {
                setLogoIconFile(file);
                setLogoIconPreview(reader.result);
            } else if (type === 'logo_horizontal') {
                setLogoHorizontalFile(file);
                setLogoHorizontalPreview(reader.result);
            } else if (type === 'banner') {
                setBannerFile(file);
                setBannerPreview(reader.result);
                setBannerImageError(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleFileChange = (e, type) => {
        const file = e.target.files[0];
        if (!file) return;
        applyLogoFile(file, type);
    };

    const handlePasteClipboard = async (type) => {
        try {
            if (!navigator?.clipboard?.read) {
                Swal.fire({
                    icon: 'info',
                    title: 'Como colar imagem',
                    text: 'Seu navegador restringe a leitura direta da área de transferência. Selecione este quadro e use o atalho Ctrl+V (Windows) ou Cmd+V (Mac) para colar a imagem.',
                });
                return;
            }

            const items = await navigator.clipboard.read();
            let imageFound = false;

            for (const item of items) {
                const imageType = item.types.find(t => t.startsWith('image/'));
                if (imageType) {
                    const blob = await item.getType(imageType);
                    const ext = imageType.split('/')[1] || 'png';
                    const file = new File([blob], `logo_${type}_${Date.now()}.${ext}`, { type: imageType });
                    applyLogoFile(file, type);
                    imageFound = true;
                    Swal.fire({
                        icon: 'success',
                        title: 'Imagem Colada!',
                        text: type === 'logo_icon' ? 'Logo quadrada atualizada com sucesso.' : 'Logo horizontal atualizada com sucesso.',
                        timer: 1500,
                        showConfirmButton: false,
                        toast: true,
                        position: 'top-end'
                    });
                    break;
                }
            }

            if (!imageFound) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Nenhuma imagem na área de transferência',
                    text: 'Copie uma imagem primeiro (Print Screen, "Copiar Imagem" ou no Figma/Canva) e clique em Colar novamente.',
                });
            }
        } catch (err) {
            console.error('Clipboard error:', err);
            Swal.fire({
                icon: 'info',
                title: 'Atalho do Teclado',
                text: 'Clique neste quadro e use o atalho Ctrl+V (ou Cmd+V no Mac) para colar sua imagem.',
            });
        }
    };

    const handleContainerPaste = (e, type) => {
        const clipboardData = e.clipboardData || window.clipboardData;
        if (!clipboardData) return;

        const items = clipboardData.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const blob = items[i].getAsFile();
                if (blob) {
                    e.preventDefault();
                    e.stopPropagation();
                    const ext = blob.type.split('/')[1] || 'png';
                    const file = new File([blob], `pasted_${type}_${Date.now()}.${ext}`, { type: blob.type });
                    applyLogoFile(file, type);
                    Swal.fire({
                        icon: 'success',
                        title: 'Imagem Colada!',
                        text: type === 'logo_icon' ? 'Logo quadrada atualizada com sucesso.' : 'Logo horizontal atualizada com sucesso.',
                        timer: 1500,
                        showConfirmButton: false,
                        toast: true,
                        position: 'top-end'
                    });
                    break;
                }
            }
        }
    };

    const handleContainerDrop = (e, type) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const file = e.dataTransfer.files[0];
            if (file.type.startsWith('image/')) {
                applyLogoFile(file, type);
                Swal.fire({
                    icon: 'success',
                    title: 'Imagem Carregada!',
                    text: type === 'logo_icon' ? 'Logo quadrada atualizada.' : 'Logo horizontal atualizada.',
                    timer: 1500,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        }
    };

    useEffect(() => {
        const handleGlobalPaste = (e) => {
            if (activeTab !== 'identidade') return;
            const activeTag = document.activeElement?.tagName?.toLowerCase();
            if (activeTag === 'input' || activeTag === 'textarea') return;

            const clipboardData = e.clipboardData || window.clipboardData;
            if (!clipboardData) return;

            const items = clipboardData.items;
            if (!items) return;

            for (let i = 0; i < items.length; i++) {
                if (items[i].type.indexOf('image') !== -1) {
                    const blob = items[i].getAsFile();
                    if (blob) {
                        e.preventDefault();
                        const targetType = hoveredLogoType || 'logo_icon';
                        const ext = blob.type.split('/')[1] || 'png';
                        const file = new File([blob], `pasted_${targetType}_${Date.now()}.${ext}`, { type: blob.type });
                        applyLogoFile(file, targetType);
                        Swal.fire({
                            icon: 'success',
                            title: 'Imagem Colada!',
                            text: targetType === 'logo_icon' ? 'Logo quadrada atualizada com sucesso.' : 'Logo horizontal atualizada com sucesso.',
                            timer: 1500,
                            showConfirmButton: false,
                            toast: true,
                            position: 'top-end'
                        });
                        break;
                    }
                }
            }
        };

        window.addEventListener('paste', handleGlobalPaste);
        return () => window.removeEventListener('paste', handleGlobalPaste);
    }, [activeTab, hoveredLogoType]);

    // Handlers de Imagens de Referência para IA
    const handleAddReferenceImage = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        files.forEach(file => {
            if (referenceImages.length >= 4) {
                Swal.fire('Limite atingido', 'Você pode adicionar até 4 imagens de referência.', 'info');
                return;
            }
            const reader = new FileReader();
            reader.onload = () => {
                setReferenceImages(prev => {
                    if (prev.length >= 4) return prev;
                    return [
                        ...prev,
                        {
                            id: Date.now() + Math.random(),
                            file,
                            preview: reader.result,
                            name: file.name
                        }
                    ];
                });
            };
            reader.readAsDataURL(file);
        });
        e.target.value = '';
    };

    const handleRemoveReferenceImage = (id) => {
        setReferenceImages(prev => prev.filter(item => item.id !== id));
    };

    // Handlers de Artes IA, Carrossel e Desbloqueio
    const handleGenerateAiArt = async (e) => {
        e?.preventDefault();
        setIsGeneratingAi(true);
        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/generate-banner-art`, {
                custom_prompt: customPromptText,
                custom_images: referenceImages.map(r => r.preview),
            });

            if (res.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Banner Gerado com Sucesso!',
                    text: 'A nova arte foi criada pela IA e adicionada à sua galeria permanente.',
                    timer: 2500,
                    showConfirmButton: false,
                });
                if (res.data.arts) setLocalArts(res.data.arts);
                if (res.data.user_credits !== undefined) setCurrentUserCredits(res.data.user_credits);
                setIsGenerateModalOpen(false);
                setReferenceImages([]);
            }
        } catch (err) {
            Swal.fire('Erro ao Gerar', err.response?.data?.message || 'Falha na geração de arte com IA.', 'error');
        } finally {
            setIsGeneratingAi(false);
        }
    };

    const handleOpenEditModal = (art) => {
        setSelectedArtForEdit(art);
        setEditPromptText('');
        setIsEditModalOpen(true);
    };

    const handleExecuteEditAiArt = async (e) => {
        e?.preventDefault();
        if (!selectedArtForEdit || !editPromptText.trim()) return;

        setIsEditingAi(true);
        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/edit-banner-art`, {
                existing_art_url: selectedArtForEdit.art_url,
                edit_prompt: editPromptText,
            });

            if (res.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Arte Editada com Sucesso!',
                    text: 'A nova versão refinada pela IA foi salva na galeria.',
                    timer: 2500,
                    showConfirmButton: false,
                });
                if (res.data.arts) setLocalArts(res.data.arts);
                if (res.data.user_credits !== undefined) setCurrentUserCredits(res.data.user_credits);
                setIsEditModalOpen(false);
            }
        } catch (err) {
            Swal.fire('Erro ao Editar', err.response?.data?.message || 'Falha ao editar a arte com IA.', 'error');
        } finally {
            setIsEditingAi(false);
        }
    };

    const handleToggleSliderArt = async (art) => {
        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/toggle-slider-art`, {
                art_id: art.id
            });

            if (res.data.success) {
                if (res.data.arts) setLocalArts(res.data.arts);
                if (res.data.project) setProject(res.data.project);

                Swal.fire({
                    icon: 'success',
                    title: res.data.message,
                    timer: 1500,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        } catch (err) {
            if (err.response?.data?.require_unlock) {
                setIsUnlockModalOpen(true);
            } else {
                Swal.fire('Atenção', err.response?.data?.message || 'Não foi possível alterar status no carrossel.', 'warning');
            }
        }
    };

    const handleExecuteUnlock = async () => {
        setIsUnlockingSlider(true);
        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/unlock-hero-banner`);
            if (res.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Carrossel Desbloqueado!',
                    text: 'Agora você pode adicionar quantos banners desejar ao carrossel.',
                    timer: 3000,
                    showConfirmButton: false,
                });
                if (res.data.project) setProject(res.data.project);
                if (res.data.user_credits !== undefined) setCurrentUserCredits(res.data.user_credits);
                setIsUnlockModalOpen(false);
            }
        } catch (err) {
            Swal.fire('Erro no Desbloqueio', err.response?.data?.message || 'Falha ao desbloquear carrossel.', 'error');
        } finally {
            setIsUnlockingSlider(false);
        }
    };

    const handleDeleteArt = async (art) => {
        const confirm = await Swal.fire({
            title: 'Excluir esta Arte?',
            text: 'A imagem será removida permanentemente da galeria deste projeto.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar'
        });

        if (confirm.isConfirmed) {
            try {
                const res = await axios.delete(`/admin/project-settings/${project.id}/arts/${art.id}`);
                if (res.data.success) {
                    if (res.data.arts) setLocalArts(res.data.arts);
                    Swal.fire({
                        icon: 'success',
                        title: 'Arte Excluída!',
                        timer: 1500,
                        showConfirmButton: false,
                        toast: true,
                        position: 'top-end'
                    });
                }
            } catch (err) {
                Swal.fire('Erro', err.response?.data?.message || 'Não foi possível excluir a arte.', 'error');
            }
        }
    };

    const [uploadingManualBanner, setUploadingManualBanner] = useState(false);

    const handleManualBannerUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const uploadData = new FormData();
        uploadData.append('image', file);

        setUploadingManualBanner(true);
        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/upload-art`, uploadData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (res.data.success) {
                if (res.data.arts) setLocalArts(res.data.arts);
                if (res.data.project) setProject(res.data.project);
                Swal.fire({
                    icon: 'success',
                    title: 'Banner Adicionado!',
                    text: 'A imagem foi adicionada com sucesso à galeria do carrossel.',
                    timer: 2000,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        } catch (err) {
            Swal.fire('Erro no Upload', err.response?.data?.message || 'Falha ao enviar a imagem.', 'error');
        } finally {
            setUploadingManualBanner(false);
            e.target.value = '';
        }
    };

    const handleSaveArtLink = async (art, linkUrl) => {
        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/arts/${art.id}/link`, {
                link_url: linkUrl
            });
            if (res.data.success) {
                if (res.data.arts) setLocalArts(res.data.arts);
                Swal.fire({
                    icon: 'success',
                    title: 'Link Salvo!',
                    text: 'O link de destino deste banner foi salvo com sucesso.',
                    timer: 1500,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        } catch (err) {
            Swal.fire('Erro', 'Não foi possível salvar o link do banner.', 'error');
        }
    };

    // Features Handlers
    const handleAddFeature = () => {
        setFormData(prev => ({
            ...prev,
            features: [...prev.features, { title: '', description: '', icon: 'fas fa-star' }]
        }));
    };

    const handleRemoveFeature = (index) => {
        setFormData(prev => ({
            ...prev,
            features: prev.features.filter((_, i) => i !== index)
        }));
    };

    const handleFeatureChange = (index, field, value) => {
        setFormData(prev => {
            const updated = [...prev.features];
            updated[index] = { ...updated[index], [field]: value };
            return { ...prev, features: updated };
        });
    };

    // Compositores Handlers
    const handleAttachComposer = async (composerId) => {
        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/attach-composer`, {
                user_id: composerId
            });
            if (res.data.success && res.data.users) {
                setProjectComposers(res.data.users);
                // Notifica abas abertas (TopAgendas, etc.)
                try {
                    localStorage.setItem('topagendas_projects_updated', Date.now().toString());
                    if (window.BroadcastChannel) {
                        const bc = new BroadcastChannel('topagendas_channel');
                        bc.postMessage({ type: 'PROJECTS_UPDATED', projectId: project.id });
                        bc.close();
                    }
                } catch (_) {}
            }
        } catch (err) {
            Swal.fire('Erro', 'Não foi possível vincular o compositor.', 'error');
        }
    };

    const handleDetachComposer = async (composerId) => {
        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/detach-composer`, {
                user_id: composerId
            });
            if (res.data.success && res.data.users) {
                setProjectComposers(res.data.users);
                // Notifica abas abertas (TopAgendas, etc.)
                try {
                    localStorage.setItem('topagendas_projects_updated', Date.now().toString());
                    if (window.BroadcastChannel) {
                        const bc = new BroadcastChannel('topagendas_channel');
                        bc.postMessage({ type: 'PROJECTS_UPDATED', projectId: project.id });
                        bc.close();
                    }
                } catch (_) {}
            }
        } catch (err) {
            Swal.fire('Erro', 'Não foi possível desvincular o compositor.', 'error');
        }
    };

    // Músicas & Notas Handlers (Aba 6)
    const togglePlayTrack = (track) => {
        if (!track?.audio_file_url) return;
        if (playingTrackId === track.id) {
            if (audioRef.current) {
                audioRef.current.pause();
            }
            setPlayingTrackId(null);
        } else {
            setPlayingTrackId(track.id);
            if (audioRef.current) {
                audioRef.current.src = track.audio_file_url;
                audioRef.current.play().catch(e => console.error('Erro áudio:', e));
            }
        }
    };

    const handleAttachTrack = async (trackId) => {
        try {
            setIsAttachingTrack(true);
            const res = await axios.post(`/admin/project-settings/${project.id}/attach-track`, {
                track_id: trackId
            });
            if (res.data?.success) {
                setLinkedTracks(res.data.tracks);
                setAvailableTracks(prev => prev.filter(t => t.id !== trackId));
                Swal.fire({
                    title: 'Música Vinculada!',
                    text: res.data.message || 'Música vinculada ao projeto com sucesso.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        } catch (err) {
            Swal.fire('Erro', 'Não foi possível vincular a música ao projeto.', 'error');
        } finally {
            setIsAttachingTrack(false);
        }
    };

    const handleDetachTrack = async (trackId) => {
        const result = await Swal.fire({
            title: 'Desvincular Música?',
            text: 'A faixa deixará de ser associada a este projeto.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, desvincular',
            cancelButtonText: 'Cancelar'
        });

        if (!result.isConfirmed) return;

        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/detach-track`, {
                track_id: trackId
            });
            if (res.data?.success) {
                setLinkedTracks(res.data.tracks);
                fetchAvailableTracks(trackSearch);
                if (playingTrackId === trackId) {
                    if (audioRef.current) audioRef.current.pause();
                    setPlayingTrackId(null);
                }
                Swal.fire({
                    title: 'Música Desvinculada!',
                    text: res.data.message || 'Música desvinculada com sucesso.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        } catch (err) {
            Swal.fire('Erro', 'Não foi possível desvincular a música.', 'error');
        }
    };

    const fetchAvailableTracks = async (term = '') => {
        setIsSearchingTracks(true);
        try {
            const res = await axios.get(`/admin/project-settings/${project.id}/search-tracks`, {
                params: { search: term }
            });
            if (res.data?.success && res.data?.tracks) {
                setAvailableTracks(res.data.tracks);
            }
        } catch (err) {
            console.error('Erro ao buscar músicas:', err);
        } finally {
            setIsSearchingTracks(false);
        }
    };

    const handleAttachNote = async (noteId) => {
        try {
            setIsAttachingNote(true);
            const res = await axios.post(`/admin/project-settings/${project.id}/attach-note`, {
                note_id: noteId
            });
            if (res.data?.success) {
                setLinkedNotes(res.data.notes);
                setAvailableNotes(prev => prev.filter(n => n.id !== noteId));
                Swal.fire({
                    title: 'Nota Vinculada!',
                    text: res.data.message || 'Nota do LabHits vinculada ao projeto com sucesso.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        } catch (err) {
            Swal.fire('Erro', 'Não foi possível vincular a nota ao projeto.', 'error');
        } finally {
            setIsAttachingNote(false);
        }
    };

    const handleDetachNote = async (noteId) => {
        const result = await Swal.fire({
            title: 'Desvincular Nota?',
            text: 'A anotação do LabHits deixará de constar no fluxo de produção deste projeto.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, desvincular',
            cancelButtonText: 'Cancelar'
        });

        if (!result.isConfirmed) return;

        try {
            const res = await axios.post(`/admin/project-settings/${project.id}/detach-note`, {
                note_id: noteId
            });
            if (res.data?.success) {
                setLinkedNotes(res.data.notes);
                if (selectedNoteForModal && selectedNoteForModal.id === noteId) {
                    setSelectedNoteForModal(null);
                }
                Swal.fire({
                    title: 'Nota Desvinculada!',
                    text: res.data.message || 'Nota desvinculada com sucesso.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            }
        } catch (err) {
            Swal.fire('Erro', 'Não foi possível desvincular a nota.', 'error');
        }
    };

    // Debounce busca de faixas disponíveis
    useEffect(() => {
        const timer = setTimeout(() => {
            if (activeTab === 'vinculacao_musicas' && musicSubTab === 'produzidas') {
                fetchAvailableTracks(trackSearch);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [trackSearch, activeTab, musicSubTab]);

    const stripHtml = (html) => {
        if (!html) return '';
        return html.replace(/<[^>]*>?/gm, '').trim();
    };

    // Filtro em tempo real das notas do LabHits vinculadas ao projeto
    const filteredLinkedNotes = useMemo(() => {
        if (!noteSearch || !noteSearch.trim()) return linkedNotes;
        const q = noteSearch.toLowerCase().trim();
        return linkedNotes.filter(note => {
            const title = (note.title || '').toLowerCase();
            const content = stripHtml(note.content || '').toLowerCase();
            const composer = (note.user?.nome_artistico || note.user?.name || '').toLowerCase();
            const folder = (note.folder?.name || '').toLowerCase();
            return title.includes(q) || content.includes(q) || composer.includes(q) || folder.includes(q);
        });
    }, [linkedNotes, noteSearch]);

    const formatSeconds = (secs) => {
        if (!secs) return null;
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const formatDateTime = (dateStr) => {
        if (!dateStr) return '';
        try {
            return new Date(dateStr).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        } catch {
            return dateStr;
        }
    };

    const getProjectLogo = (itemProject = null) => {
        if (itemProject && itemProject.id && itemProject.id !== project.id) {
            if (itemProject.logo_url) return itemProject.logo_url;
            if (itemProject.logo_icon) return itemProject.logo_icon.startsWith('http') || itemProject.logo_icon.startsWith('/') ? itemProject.logo_icon : `/storage/${itemProject.logo_icon}`;
            if (itemProject.logo) return itemProject.logo.startsWith('http') || itemProject.logo.startsWith('/') ? itemProject.logo : `/storage/${itemProject.logo}`;
        }
        if (logoIconPreview) return logoIconPreview;
        if (project?.logo_url) return project.logo_url;
        if (project?.logo_icon) return project.logo_icon.startsWith('http') || project.logo_icon.startsWith('/') ? project.logo_icon : `/storage/${project.logo_icon}`;
        if (project?.logo) return project.logo.startsWith('http') || project.logo.startsWith('/') ? project.logo : `/storage/${project.logo}`;
        return '/images/logocompositortop.svg';
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        setIsSaving(true);

        const data = new FormData();
        Object.keys(formData).forEach(key => {
            if (key === 'features') {
                data.append('features', JSON.stringify(formData.features));
            } else if (['active', 'hero_show_overlay', 'hero_show_content', 'hero_show_stats'].includes(key)) {
                data.append(key, formData[key] ? '1' : '0');
            } else if (formData[key] !== null && formData[key] !== undefined) {
                data.append(key, formData[key]);
            }
        });

        if (logoIconFile) data.append('logo_icon', logoIconFile);
        if (logoHorizontalFile) data.append('logo_horizontal', logoHorizontalFile);
        if (bannerFile) data.append('banner', bannerFile);
        data.append('_method', 'PUT');

        try {
            const res = await axios.post(`/admin/project-settings/${project.id}`, data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Parametrização Salva!',
                    text: 'Todos os parâmetros do projeto foram atualizados no padrão React.',
                    timer: 2000,
                    showConfirmButton: false
                });
                if (res.data.project) {
                    setProject(res.data.project);
                    const updatedMel = res.data.project.roda_melodista || res.data.project.rodaMelodista;
                    if (updatedMel) setSelectedMelodista(updatedMel);
                    const updatedGer = res.data.project.roda_gerente || res.data.project.rodaGerente;
                    if (updatedGer) setSelectedGerente(updatedGer);
                }
            }
        } catch (err) {
            Swal.fire('Erro', err.response?.data?.message || 'Falha ao salvar configurações.', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const filteredAvailableComposers = allComposers.filter(comp => {
        const isAlreadyAttached = projectComposers.some(pc => pc.id === comp.id);
        if (isAlreadyAttached) return false;
        if (!composerSearch) return true;
        const q = composerSearch.toLowerCase();
        return (
            (comp.name && comp.name.toLowerCase().includes(q)) ||
            (comp.nome_artistico && comp.nome_artistico.toLowerCase().includes(q)) ||
            (comp.email && comp.email.toLowerCase().includes(q))
        );
    });

    return (
        <AuthenticatedLayout
            user={user}
            header={`Parametrização do Projeto: ${project.name}`}
            headerSubtitle="Configure todos os parâmetros de layout, marcas, músicas, blocos de conteúdo e login no padrão React."
            headerActions={
                <div className="flex items-center gap-3">
                    <Link
                        href="/admin/project-settings"
                        className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-bold transition-all flex items-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar
                    </Link>
                    <a
                        href={`/${project.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
                    >
                        <ExternalLink className="w-4 h-4" />
                        Ver Vitrine do Projeto
                    </a>
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-black transition-all flex items-center gap-2 shadow-md shadow-indigo-100 disabled:opacity-50"
                    >
                        <Save className="w-4 h-4" />
                        {isSaving ? 'Salvando...' : 'Salvar Alterações'}
                    </button>
                </div>
            }
        >
            <Head title={`Parametrização de ${project.name} | Escritório Virtual`} />

            <div className="space-y-6">
                {/* Abas de Navegação */}
                <div className="bg-white rounded-3xl p-2 border border-slate-100 shadow-sm flex flex-wrap gap-2">
                    <button
                        onClick={() => setActiveTab('identidade')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
                            activeTab === 'identidade'
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                    >
                        <Image className="w-4 h-4" />
                        1. Identidade & Logos
                    </button>
                    <button
                        onClick={() => setActiveTab('conteudo')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
                            activeTab === 'conteudo'
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                    >
                        <Info className="w-4 h-4" />
                        2. Blocos & Informações
                    </button>
                    <button
                        onClick={() => setActiveTab('compositores')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
                            activeTab === 'compositores'
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                    >
                        <Users className="w-4 h-4" />
                        3. Equipe & Compositores
                    </button>
                    <button
                        onClick={() => setActiveTab('contato')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
                            activeTab === 'contato'
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                    >
                        <Share2 className="w-4 h-4" />
                        4. Contatos & Redes
                    </button>
                    <button
                        onClick={() => setActiveTab('login')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
                            activeTab === 'login'
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                    >
                        <Lock className="w-4 h-4" />
                        5. Tela de Login Customizada
                    </button>
                    <button
                        onClick={() => setActiveTab('vinculacao_musicas')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
                            activeTab === 'vinculacao_musicas'
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                    >
                        <Music className="w-4 h-4" />
                        6. Vinculação de Músicas
                    </button>
                    <button
                        onClick={() => setActiveTab('roda_composicao')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
                            activeTab === 'roda_composicao'
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                    >
                        <Radio className="w-4 h-4" />
                        7. Roda de Composição
                    </button>
                </div>

                {/* Conteúdo da Aba 1: Identidade Visual & Logos */}
                {activeTab === 'identidade' && (
                    <div className="space-y-6">
                        {/* Logos Especificadas (Blocos 1 e 2 Lado a Lado) */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                            <div>
                                <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                                    <Sparkles className="w-5 h-5 text-indigo-600" />
                                    Logomarcas do Projeto
                                </h3>
                                <p className="text-xs text-slate-400 font-medium mt-1">
                                    Defina a marca nos dois formatos para aplicação perfeita na vitrine virtual.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {/* 1. Logo Quadrada / Ícone */}
                                <div 
                                    tabIndex={0}
                                    onMouseEnter={() => setHoveredLogoType('logo_icon')}
                                    onFocus={() => setHoveredLogoType('logo_icon')}
                                    onPaste={e => handleContainerPaste(e, 'logo_icon')}
                                    onDragOver={e => e.preventDefault()}
                                    onDrop={e => handleContainerDrop(e, 'logo_icon')}
                                    className="p-5 bg-slate-50/70 hover:bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 space-y-4 flex flex-col justify-between transition-all outline-none group"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                                                1. Logo Quadrada / Ícone (1:1)
                                            </label>
                                            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                                                Utilizada no botão animado do topo da vitrine, no miolo do disco de vinil e favicons.
                                            </p>
                                        </div>
                                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-white border border-slate-200/80 px-2 py-0.5 rounded-md hidden sm:inline-block shadow-2xs">
                                            Ctrl+V / Cmd+V
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div 
                                            className="w-20 h-20 rounded-2xl overflow-hidden bg-white border-2 border-dashed border-slate-200 group-hover:border-indigo-300 shadow-sm flex items-center justify-center p-1.5 flex-shrink-0 transition-colors"
                                            title="Clique ou arraste e solte para colar"
                                        >
                                            {logoIconPreview ? (
                                                <img src={logoIconPreview} alt="Logo Ícone" className="w-full h-full object-contain rounded-xl" />
                                            ) : (
                                                <Image className="w-8 h-8 text-slate-300" />
                                            )}
                                        </div>
                                        <div className="flex-1 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-sm active:scale-95 transition-all">
                                                    <Upload className="w-4 h-4 text-indigo-600" />
                                                    Escolher Imagem
                                                    <input 
                                                        type="file" 
                                                        accept="image/*" 
                                                        className="hidden" 
                                                        onChange={e => handleFileChange(e, 'logo_icon')} 
                                                    />
                                                </label>

                                                <button
                                                    type="button"
                                                    onClick={() => handlePasteClipboard('logo_icon')}
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-xs font-bold shadow-2xs active:scale-95 transition-all"
                                                    title="Colar imagem copiada da área de transferência (Ctrl+V / Cmd+V)"
                                                >
                                                    <ClipboardPaste className="w-4 h-4 text-indigo-600" />
                                                    <span>Colar Imagem</span>
                                                </button>
                                            </div>
                                            <span className="text-[10px] text-slate-400 block">
                                                PNG, SVG ou JPG (512x512px) • Cole direto com <b>Ctrl+V</b> / <b>Cmd+V</b>
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* 2. Logo Horizontal */}
                                <div 
                                    tabIndex={0}
                                    onMouseEnter={() => setHoveredLogoType('logo_horizontal')}
                                    onFocus={() => setHoveredLogoType('logo_horizontal')}
                                    onPaste={e => handleContainerPaste(e, 'logo_horizontal')}
                                    onDragOver={e => e.preventDefault()}
                                    onDrop={e => handleContainerDrop(e, 'logo_horizontal')}
                                    className="p-5 bg-slate-50/70 hover:bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 space-y-4 flex flex-col justify-between transition-all outline-none group"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                                                2. Logo Horizontal (Retangular)
                                            </label>
                                            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                                                Utilizada no modal institucional sobre o projeto, cabeçalho e rodapé.
                                            </p>
                                        </div>
                                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-white border border-slate-200/80 px-2 py-0.5 rounded-md hidden sm:inline-block shadow-2xs">
                                            Ctrl+V / Cmd+V
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div 
                                            className="w-32 sm:w-36 h-20 rounded-2xl overflow-hidden bg-white border-2 border-dashed border-slate-200 group-hover:border-indigo-300 shadow-sm flex items-center justify-center p-2 flex-shrink-0 transition-colors"
                                            title="Clique ou arraste e solte para colar"
                                        >
                                            {logoHorizontalPreview ? (
                                                <img src={logoHorizontalPreview} alt="Logo Horizontal" className="w-full h-full object-contain" />
                                            ) : (
                                                <Image className="w-8 h-8 text-slate-300" />
                                            )}
                                        </div>
                                        <div className="flex-1 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-sm active:scale-95 transition-all">
                                                    <Upload className="w-4 h-4 text-indigo-600" />
                                                    Escolher Imagem
                                                    <input 
                                                        type="file" 
                                                        accept="image/*" 
                                                        className="hidden" 
                                                        onChange={e => handleFileChange(e, 'logo_horizontal')} 
                                                    />
                                                </label>

                                                <button
                                                    type="button"
                                                    onClick={() => handlePasteClipboard('logo_horizontal')}
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-xs font-bold shadow-2xs active:scale-95 transition-all"
                                                    title="Colar imagem copiada da área de transferência (Ctrl+V / Cmd+V)"
                                                >
                                                    <ClipboardPaste className="w-4 h-4 text-indigo-600" />
                                                    <span>Colar Imagem</span>
                                                </button>
                                            </div>
                                            <span className="text-[10px] text-slate-400 block">
                                                PNG transparente ou SVG (800x250px) • Cole direto com <b>Ctrl+V</b> / <b>Cmd+V</b>
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Banner Hero Full Slider & Galeria Permanente de Artes IA */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6 lg:col-span-2">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                                <div>
                                    <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                                        <Layers className="w-5 h-5 text-indigo-600" />
                                        Banner Hero: Carrossel Dinâmico & Artes com IA
                                    </h3>
                                    <p className="text-xs text-slate-400 font-medium mt-1">
                                        Gere artes panorâmicas ultra-wide (1942×809px) com IA e gerencie as imagens ativas do carrossel.
                                    </p>
                                </div>

                                <div className="flex items-center gap-3">
                                    {/* Status de Desbloqueio do Carrossel */}
                                    {project.hero_banner_unlocked ? (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-600 border border-emerald-200">
                                            <Unlock className="w-3.5 h-3.5" />
                                            Carrossel Ilimitado Ativo
                                        </span>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                                                Ativos: <strong className="text-slate-800">{activeSliderArts.length} / {freeLimit}</strong> (Gratuito)
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setIsUnlockModalOpen(true)}
                                                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-[11px] font-black uppercase tracking-wider shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
                                            >
                                                <Coins className="w-3.5 h-3.5" />
                                                Desbloquear Ilimitado ({unlockCost} Créditos)
                                            </button>
                                        </div>
                                    )}

                                    {/* Botão de Geração com IA */}
                                    <button
                                        type="button"
                                        onClick={() => setIsGenerateModalOpen(true)}
                                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-200 flex items-center gap-2 active:scale-95 transition-all"
                                    >
                                        <Wand2 className="w-4 h-4" />
                                        Gerar Arte com IA
                                        <span className="bg-white/20 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                                            {aiArtCost} Crd
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* Preview Interativo do Carrossel Hero */}
                            <div className="p-5 bg-slate-900 rounded-3xl border border-slate-800 space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400 font-bold px-1">
                                    <div className="flex items-center gap-2">
                                        <span className="flex items-center gap-1.5 text-slate-200">
                                            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
                                            Prévia em Tempo Real da Vitrine
                                        </span>
                                        {activeSliderArts.length > 0 && (
                                            <span className="text-[11px] text-slate-500 font-medium">
                                                (Slide {activeSlideIndex + 1} de {activeSliderArts.length})
                                            </span>
                                        )}
                                    </div>

                                    {/* Alternador de Largura de Visualização (Full Width vs Grid max-w-7xl) */}
                                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
                                        <button
                                            type="button"
                                            onClick={() => setFormData(prev => ({ ...prev, hero_banner_width: 'full' }))}
                                            className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                                                formData.hero_banner_width === 'full' 
                                                    ? 'bg-indigo-600 text-white shadow-sm' 
                                                    : 'text-slate-400 hover:text-slate-200'
                                            }`}
                                        >
                                            <Maximize2 className="w-3 h-3" />
                                            Full Width
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(prev => ({ ...prev, hero_banner_width: 'grid' }))}
                                            className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                                                formData.hero_banner_width !== 'full' 
                                                    ? 'bg-indigo-600 text-white shadow-sm' 
                                                    : 'text-slate-400 hover:text-slate-200'
                                            }`}
                                        >
                                            <Monitor className="w-3 h-3" />
                                            Grid da Plataforma (max-w-7xl)
                                        </button>
                                    </div>
                                </div>

                                <div className={`w-full transition-all duration-500 mx-auto ${formData.hero_banner_width !== 'full' ? 'max-w-7xl' : 'max-w-full'}`}>
                                    <div 
                                        className="w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800/80 shadow-2xl relative flex items-center justify-center group"
                                        style={{ minHeight: '340px', height: `${Math.min(600, Math.max(340, formData.hero_banner_height_desktop || 520))}px` }}
                                    >
                                        {activeSliderArts.length > 0 ? (
                                            <>
                                                {activeSliderArts.map((art, idx) => (
                                                    <div 
                                                        key={art.id}
                                                        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                                                            idx === activeSlideIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                                        }`}
                                                    >
                                                        <img 
                                                            src={art.art_url} 
                                                            alt={`Banner ${idx + 1}`} 
                                                            className="w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-10000 ease-out" 
                                                        />
                                                    </div>
                                                ))}

                                                {/* Controles de Navegação */}
                                                {activeSliderArts.length > 1 && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => setActiveSlideIndex(prev => (prev === 0 ? activeSliderArts.length - 1 : prev - 1))}
                                                            className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-all z-30 cursor-pointer"
                                                        >
                                                            <ChevronLeft className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setActiveSlideIndex(prev => (prev + 1) % activeSliderArts.length)}
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-all z-30 cursor-pointer"
                                                        >
                                                            <ChevronRight className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                            </>
                                        ) : (bannerPreview && !bannerImageError) ? (
                                            <img 
                                                src={bannerPreview} 
                                                alt="Banner Hero" 
                                                className="w-full h-full object-cover" 
                                                onError={() => setBannerImageError(true)}
                                            />
                                        ) : (
                                            <div className="text-center p-6 space-y-2">
                                                <Sparkles className="w-8 h-8 text-indigo-400 mx-auto animate-pulse" />
                                                <h4 className="text-xs font-black text-slate-300">Nenhum banner ativo no carrossel</h4>
                                                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                                                    Gere artes panorâmicas com IA abaixo ou faça upload manual (1220 × 510 px) para montar seu carrossel moderno.
                                                </p>
                                            </div>
                                        )}

                                        {/* Overlay Visualizer Dinâmico (Apenas se a película estiver ativada) */}
                                        {formData.hero_show_overlay && (
                                            <>
                                                <div 
                                                    className="absolute inset-0 pointer-events-none transition-all z-10"
                                                    style={{
                                                        backgroundColor: formData.banner_overlay_color,
                                                        opacity: formData.banner_overlay_opacity / 100
                                                    }}
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-slate-950/70 z-10 pointer-events-none" />
                                            </>
                                        )}

                                        {/* Itens do Hero Sobrepostos em Tempo Real (Apenas se hero_show_content = true) */}
                                        {formData.hero_show_content && (
                                            <div className="absolute inset-0 z-20 flex flex-col justify-center items-center text-center p-4 sm:p-8 space-y-2 sm:space-y-3 pointer-events-none">
                                                <div className="inline-flex items-center gap-1.5 bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 px-3 py-1 rounded-full text-[10px] font-black tracking-wide uppercase shadow-sm backdrop-blur-md">
                                                    <Sparkles className="w-3 h-3 text-indigo-400" />
                                                    Hub Musical & Vitrine Oficial
                                                </div>

                                                <h2 className="text-lg sm:text-2xl md:text-3xl lg:text-4xl font-black text-white leading-tight drop-shadow-md max-w-2xl">
                                                    {formData.hero_title || formData.name || project.name}
                                                </h2>

                                                <p className="text-[10px] sm:text-xs md:text-sm text-slate-200 font-medium leading-relaxed drop-shadow-sm max-w-xl line-clamp-2">
                                                    {formData.hero_description || formData.description || 'Conectando os maiores compositores e obras exclusivas em um ecossistema musical de alto nível.'}
                                                </p>

                                                <div className="pt-1 sm:pt-2 flex items-center justify-center gap-2 sm:gap-3">
                                                    <span className="inline-flex items-center gap-1.5 bg-indigo-600 text-white font-black text-[10px] sm:text-xs px-4 sm:px-6 py-2 sm:py-2.5 rounded-full shadow-lg shadow-indigo-600/30">
                                                        <Headphones className="w-3.5 h-3.5" />
                                                        Acessar Vitrine
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 bg-slate-900/90 text-slate-200 border border-slate-700 font-bold text-[10px] sm:text-xs px-4 sm:px-5 py-2 sm:py-2.5 rounded-full backdrop-blur-md">
                                                        Área de Membros
                                                        <ChevronRight className="w-3.5 h-3.5" />
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Barra de Estatísticas em Tempo Real (Apenas se hero_show_stats = true) */}
                                        {formData.hero_show_stats && (
                                            <div 
                                                className={`absolute inset-x-4 z-20 flex items-center justify-center transition-all ${
                                                    formData.stats_position === 'top' 
                                                        ? 'top-4' 
                                                        : (formData.stats_position === 'center' ? 'top-1/2 -translate-y-1/2' : 'bottom-3')
                                                }`}
                                                style={{
                                                    marginTop: `${formData.stats_margin_top_desktop || 0}px`,
                                                    marginBottom: `${formData.stats_margin_bottom_desktop || 0}px`
                                                }}
                                            >
                                                <div className="bg-slate-950/85 backdrop-blur-xl border border-slate-800/90 px-4 sm:px-6 py-2 rounded-full flex items-center gap-3 sm:gap-4 text-[10px] sm:text-xs font-bold text-slate-300 shadow-2xl flex-wrap justify-center pointer-events-none">
                                                    <span className="flex items-center gap-1.5 text-emerald-400">
                                                        <Music className="w-3.5 h-3.5" />
                                                        {project.music_tracks?.length || 4} Músicas
                                                    </span>
                                                    <span className="text-slate-700">•</span>
                                                    <span className="flex items-center gap-1.5 text-indigo-400">
                                                        <Users className="w-3.5 h-3.5" />
                                                        {project.users?.length || 55} Compositores
                                                    </span>
                                                    <span className="text-slate-700">•</span>
                                                    <span className="flex items-center gap-1.5 text-sky-400">
                                                        <Headphones className="w-3.5 h-3.5" />
                                                        {formData.stats_custom_plays || 445} Audições Mês
                                                    </span>
                                                    <span className="text-slate-700">•</span>
                                                    <span className="flex items-center gap-1.5 text-amber-400">
                                                        <Eye className="w-3.5 h-3.5" />
                                                        {formData.stats_custom_views || 488} Views Dia
                                                    </span>
                                                    <span className="text-slate-700">•</span>
                                                    <span className="flex items-center gap-1.5 text-emerald-400">
                                                        <ShieldCheck className="w-3.5 h-3.5" />
                                                        {formData.stats_custom_licensing || 55} Licenciamentos
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Badges de Modo Ativo no Topo do Live Preview */}
                                        <div className="absolute top-3 left-3 z-30 flex items-center gap-2">
                                            {!formData.hero_show_content ? (
                                                <span className="bg-emerald-500/90 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
                                                    <Sparkles className="w-3 h-3" />
                                                    Modo Banner Limpo (Apenas Arte)
                                                </span>
                                            ) : (
                                                <span className="bg-indigo-600/90 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-md">
                                                    Textos & CTAs Ativos
                                                </span>
                                            )}
                                            {!formData.hero_show_overlay ? (
                                                <span className="bg-amber-500/90 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-md">
                                                    Sem Película (100% Puro)
                                                </span>
                                            ) : (
                                                <span className="bg-slate-800/90 backdrop-blur-md text-slate-300 text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-md border border-slate-700">
                                                    Película Ativa ({formData.banner_overlay_opacity}%)
                                                </span>
                                            )}
                                        </div>

                                        {/* Indicadores / Dots do Slider no Rodapé do Preview */}
                                        {activeSliderArts.length > 1 && (
                                            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-30">
                                                {activeSliderArts.map((_, dotIdx) => (
                                                    <button
                                                        key={dotIdx}
                                                        type="button"
                                                        onClick={() => setActiveSlideIndex(dotIdx)}
                                                        className={`h-1.5 rounded-full transition-all ${
                                                            dotIdx === activeSlideIndex ? 'w-6 bg-white' : 'w-2 bg-white/40'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                    <label className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 shadow-sm active:scale-95 transition-all ${uploadingManualBanner ? 'opacity-50 pointer-events-none' : ''}`}>
                                        {uploadingManualBanner ? (
                                            <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                                        ) : (
                                            <Upload className="w-4 h-4 text-indigo-400" />
                                        )}
                                        {uploadingManualBanner ? 'Enviando Banner...' : 'Upload Manual de Banner'}
                                        <input 
                                            type="file" 
                                            accept="image/*" 
                                            className="hidden" 
                                            disabled={uploadingManualBanner}
                                            onChange={handleManualBannerUpload} 
                                        />
                                    </label>
                                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                                        Formato Panorâmico: 1220 × 510 px
                                    </span>
                                </div>

                                {/* Opções de Parametrização do Banner Hero */}
                                <div className="space-y-4 pt-4 border-t border-slate-800">
                                    <h5 className="text-[11px] font-black text-slate-300 uppercase tracking-wider">
                                        Comportamento Visual do Hero
                                    </h5>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {/* Switch 1: Película de Contraste */}
                                        <div 
                                            onClick={() => setFormData(prev => ({ ...prev, hero_show_overlay: !prev.hero_show_overlay }))}
                                            className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                                                formData.hero_show_overlay 
                                                    ? 'bg-indigo-950/40 border-indigo-500/50 text-indigo-200' 
                                                    : 'bg-slate-800/40 border-slate-700 text-slate-400'
                                            }`}
                                        >
                                            <div className="space-y-0.5 pr-2">
                                                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                                                    Película de Contraste
                                                </div>
                                                <div className="text-[10px] text-slate-400">
                                                    {formData.hero_show_overlay ? 'Ativada (com gradiente)' : 'Desativada (Banner 100% Puro)'}
                                                </div>
                                            </div>
                                            <div className={`w-8 h-4 rounded-full transition-colors relative flex items-center px-0.5 shrink-0 ${
                                                formData.hero_show_overlay ? 'bg-indigo-600' : 'bg-slate-700'
                                            }`}>
                                                <div className={`w-3 h-3 rounded-full bg-white transition-transform ${
                                                    formData.hero_show_overlay ? 'translate-x-4' : 'translate-x-0'
                                                }`} />
                                            </div>
                                        </div>

                                        {/* Switch 2: Textos e Botões sobre o Banner */}
                                        <div 
                                            onClick={() => setFormData(prev => ({ ...prev, hero_show_content: !prev.hero_show_content }))}
                                            className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                                                formData.hero_show_content 
                                                    ? 'bg-indigo-950/40 border-indigo-500/50 text-indigo-200' 
                                                    : 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                                            }`}
                                        >
                                            <div className="space-y-0.5 pr-2">
                                                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                                                    {formData.hero_show_content ? 'Textos & CTAs Visíveis' : 'Modo Banner Limpo'}
                                                </div>
                                                <div className="text-[10px] text-slate-400">
                                                    {formData.hero_show_content ? 'Exibe título e botões' : 'Apenas a arte desenhada'}
                                                </div>
                                            </div>
                                            <div className={`w-8 h-4 rounded-full transition-colors relative flex items-center px-0.5 shrink-0 ${
                                                formData.hero_show_content ? 'bg-indigo-600' : 'bg-slate-700'
                                            }`}>
                                                <div className={`w-3 h-3 rounded-full bg-white transition-transform ${
                                                    formData.hero_show_content ? 'translate-x-4' : 'translate-x-0'
                                                }`} />
                                            </div>
                                        </div>

                                        {/* Switch 3: Estatísticas */}
                                        <div 
                                            onClick={() => setFormData(prev => ({ ...prev, hero_show_stats: !prev.hero_show_stats }))}
                                            className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                                                formData.hero_show_stats 
                                                    ? 'bg-indigo-950/40 border-indigo-500/50 text-indigo-200' 
                                                    : 'bg-slate-800/40 border-slate-700 text-slate-400'
                                            }`}
                                        >
                                            <div className="space-y-0.5 pr-2">
                                                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                                    <Star className="w-3.5 h-3.5 text-purple-400" />
                                                    Barra de Estatísticas
                                                </div>
                                                <div className="text-[10px] text-slate-400">
                                                    {formData.hero_show_stats ? 'Exibindo no hero' : 'Oculta na landing'}
                                                </div>
                                            </div>
                                            <div className={`w-8 h-4 rounded-full transition-colors relative flex items-center px-0.5 shrink-0 ${
                                                formData.hero_show_stats ? 'bg-indigo-600' : 'bg-slate-700'
                                            }`}>
                                                <div className={`w-3 h-3 rounded-full bg-white transition-transform ${
                                                    formData.hero_show_stats ? 'translate-x-4' : 'translate-x-0'
                                                }`} />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Controle de Altura do Banner no Desktop */}
                                    <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <div>
                                                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                                                    <Monitor className="w-3.5 h-3.5 text-indigo-400" />
                                                    Altura do Banner no Desktop
                                                </label>
                                                <span className="text-[10px] text-slate-400">
                                                    No mobile o banner sempre ocupará 100% da largura e todo o viewport da tela (100vh).
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    min="250"
                                                    max="900"
                                                    step="10"
                                                    value={formData.hero_banner_height_desktop}
                                                    onChange={e => setFormData(prev => ({ ...prev, hero_banner_height_desktop: Number(e.target.value) }))}
                                                    className="w-24 bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-indigo-300 text-center"
                                                />
                                                <span className="text-xs font-bold text-slate-400">px</span>
                                            </div>
                                        </div>
                                        <input
                                            type="range"
                                            min="300"
                                            max="850"
                                            step="10"
                                            value={formData.hero_banner_height_desktop}
                                            onChange={e => setFormData(prev => ({ ...prev, hero_banner_height_desktop: Number(e.target.value) }))}
                                            className="w-full accent-indigo-500 cursor-pointer"
                                        />
                                    </div>

                                    {/* Ajustes de Cor e Opacidade (Apenas se a película estiver ativada) */}
                                    {formData.hero_show_overlay && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                            <div>
                                                <label className="text-[11px] font-bold text-slate-300 block mb-1.5">Cor da Película</label>
                                                <div className="flex items-center gap-3">
                                                    <input 
                                                        type="color" 
                                                        value={formData.banner_overlay_color}
                                                        onChange={e => setFormData({ ...formData, banner_overlay_color: e.target.value })}
                                                        className="w-10 h-10 rounded-xl border border-slate-700 bg-slate-800 cursor-pointer p-0.5"
                                                    />
                                                    <input 
                                                        type="text" 
                                                        value={formData.banner_overlay_color}
                                                        onChange={e => setFormData({ ...formData, banner_overlay_color: e.target.value })}
                                                        className="w-24 px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs font-mono font-bold uppercase text-white"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <label className="text-[11px] font-bold text-slate-300">Opacidade da Película</label>
                                                    <span className="text-xs font-black text-indigo-400">{formData.banner_overlay_opacity}%</span>
                                                </div>
                                                <input 
                                                    type="range" 
                                                    min="0" 
                                                    max="100" 
                                                    value={formData.banner_overlay_opacity}
                                                    onChange={e => setFormData({ ...formData, banner_overlay_opacity: Number(e.target.value) })}
                                                    className="w-full accent-indigo-500 cursor-pointer"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Configurações Avançadas da Barra de Estatísticas */}
                                    {formData.hero_show_stats && (
                                        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 pt-3 mt-3">
                                            <h6 className="text-[11px] font-black text-indigo-300 uppercase tracking-wider flex items-center gap-2">
                                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                                Configuração da Barra de Estatísticas (Estilo Flutuante com 5 Indicadores)
                                            </h6>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-300 block mb-1">Posição Vertical no Hero</label>
                                                    <select
                                                        value={formData.stats_position}
                                                        onChange={e => setFormData({ ...formData, stats_position: e.target.value })}
                                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                                                    >
                                                        <option value="bottom">Inferior (Rodapé do Hero)</option>
                                                        <option value="center">Centro (Meio do Hero)</option>
                                                        <option value="top">Superior (Topo do Hero)</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-300 block mb-1 flex items-center gap-1">
                                                        <Monitor className="w-3 h-3 text-indigo-400" /> Margens Desktop (px)
                                                    </label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <div>
                                                            <span className="text-[9px] text-slate-400 block mb-0.5">Superior:</span>
                                                            <input
                                                                type="number"
                                                                placeholder="0 px"
                                                                value={formData.stats_margin_top_desktop}
                                                                onChange={e => setFormData({ ...formData, stats_margin_top_desktop: Number(e.target.value) })}
                                                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-200"
                                                            />
                                                        </div>
                                                        <div>
                                                            <span className="text-[9px] text-slate-400 block mb-0.5">Inferior:</span>
                                                            <input
                                                                type="number"
                                                                placeholder="0 px"
                                                                value={formData.stats_margin_bottom_desktop}
                                                                onChange={e => setFormData({ ...formData, stats_margin_bottom_desktop: Number(e.target.value) })}
                                                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-200"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-300 block mb-1 flex items-center gap-1">
                                                        <Smartphone className="w-3 h-3 text-indigo-400" /> Margens Mobile (px)
                                                    </label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <div>
                                                            <span className="text-[9px] text-slate-400 block mb-0.5">Superior:</span>
                                                            <input
                                                                type="number"
                                                                placeholder="0 px"
                                                                value={formData.stats_margin_top_mobile}
                                                                onChange={e => setFormData({ ...formData, stats_margin_top_mobile: Number(e.target.value) })}
                                                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-200"
                                                            />
                                                        </div>
                                                        <div>
                                                            <span className="text-[9px] text-slate-400 block mb-0.5">Inferior:</span>
                                                            <input
                                                                type="number"
                                                                placeholder="0 px"
                                                                value={formData.stats_margin_bottom_mobile}
                                                                onChange={e => setFormData({ ...formData, stats_margin_bottom_mobile: Number(e.target.value) })}
                                                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-200"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Métricas Extras Personalizadas */}
                                            <div className="pt-3 border-t border-slate-800/80">
                                                <span className="text-[10px] font-bold text-slate-400 block mb-2">
                                                    Valores dos Indicadores Extras (Opcional - caso queira personalizar os números da barra):
                                                </span>
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                    <div>
                                                        <label className="text-[9px] font-bold text-slate-400 block mb-1">Audições Mês</label>
                                                        <input
                                                            type="number"
                                                            placeholder="ex: 445"
                                                            value={formData.stats_custom_plays}
                                                            onChange={e => setFormData({ ...formData, stats_custom_plays: e.target.value ? Number(e.target.value) : '' })}
                                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-200"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-[9px] font-bold text-slate-400 block mb-1">Views Dia</label>
                                                        <input
                                                            type="number"
                                                            placeholder="ex: 488"
                                                            value={formData.stats_custom_views}
                                                            onChange={e => setFormData({ ...formData, stats_custom_views: e.target.value ? Number(e.target.value) : '' })}
                                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-200"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-[9px] font-bold text-slate-400 block mb-1">Licenciamentos</label>
                                                        <input
                                                            type="number"
                                                            placeholder="ex: 55"
                                                            value={formData.stats_custom_licensing}
                                                            onChange={e => setFormData({ ...formData, stats_custom_licensing: e.target.value ? Number(e.target.value) : '' })}
                                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-200"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Galeria Permanente de Artes do Projeto */}
                            <div className="space-y-4 pt-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                                            <Image className="w-4 h-4 text-indigo-600" />
                                            Galeria de Artes Geradas & Banco de Banners ({localArts.length})
                                        </h4>
                                        <p className="text-[11px] text-slate-400 font-medium">
                                            Todas as artes geradas permanecem salvas para você alternar ou editar a qualquer momento.
                                        </p>
                                    </div>
                                </div>

                                {localArts.length === 0 ? (
                                    <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-3">
                                        <Wand2 className="w-8 h-8 text-slate-300 mx-auto" />
                                        <p className="text-xs font-bold text-slate-600">Nenhuma arte gerada ainda para este projeto.</p>
                                        <button
                                            type="button"
                                            onClick={() => setIsGenerateModalOpen(true)}
                                            className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-black inline-flex items-center gap-2 transition-all"
                                        >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            Gerar Primeira Arte com IA
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {localArts.map((art) => (
                                            <div 
                                                key={art.id}
                                                className={`rounded-2xl border transition-all overflow-hidden bg-white shadow-sm flex flex-col justify-between ${
                                                    art.is_active_in_slider ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200'
                                                }`}
                                            >
                                                <div>
                                                    <div className="relative w-full h-32 bg-slate-900 overflow-hidden group">
                                                        <img 
                                                            src={art.art_url} 
                                                            alt="Arte" 
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                                                        />
                                                        <span className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-sm ${
                                                            art.is_active_in_slider 
                                                                ? 'bg-emerald-500 text-white' 
                                                                : 'bg-slate-900/80 text-slate-300 backdrop-blur-sm'
                                                        }`}>
                                                            {art.is_active_in_slider ? 'No Carrossel' : 'Disponível'}
                                                        </span>
                                                    </div>

                                                    <div className="p-3 space-y-2.5">
                                                        <p className="text-[10px] text-slate-400 font-mono line-clamp-2" title={art.prompt}>
                                                            {art.prompt || 'Arte gerada para o Banner Hero'}
                                                        </p>

                                                        {/* Campo de Link de Destino do Banner */}
                                                        <div className="space-y-1">
                                                            <div className="flex items-center justify-between">
                                                                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                                                    <Link2 className="w-2.5 h-2.5 text-indigo-500" />
                                                                    Link de Destino
                                                                </label>
                                                                {art.link_url && (
                                                                    <a 
                                                                        href={art.link_url} 
                                                                        target="_blank" 
                                                                        rel="noreferrer" 
                                                                        className="text-[9px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
                                                                    >
                                                                        Testar <ExternalLink className="w-2 h-2" />
                                                                    </a>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <input
                                                                    type="text"
                                                                    placeholder="https://... ou /pagina"
                                                                    defaultValue={art.link_url || ''}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === 'Enter') {
                                                                            e.preventDefault();
                                                                            handleSaveArtLink(art, e.currentTarget.value);
                                                                        }
                                                                    }}
                                                                    className="w-full px-2 py-1 text-[11px] font-mono rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-300"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        const input = e.currentTarget.previousElementSibling;
                                                                        handleSaveArtLink(art, input.value);
                                                                    }}
                                                                    className="px-2 py-1 bg-slate-100 hover:bg-indigo-600 hover:text-white rounded-lg text-[10px] font-bold text-slate-600 transition-all cursor-pointer flex-shrink-0"
                                                                    title="Salvar Link de Destino"
                                                                >
                                                                    Salvar
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="p-3 pt-0 border-t border-slate-100 flex items-center justify-between gap-2 mt-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleSliderArt(art)}
                                                        className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                                                            art.is_active_in_slider 
                                                                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200' 
                                                                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
                                                        }`}
                                                    >
                                                        {art.is_active_in_slider ? 'Remover do Slider' : 'Ativar no Slider'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenEditModal(art)}
                                                        className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all"
                                                        title="Editar com IA"
                                                    >
                                                        <Edit3 className="w-3.5 h-3.5" />
                                                    </button>

                                                    <a
                                                        href={art.art_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        download
                                                        className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all"
                                                        title="Baixar Imagem"
                                                    >
                                                        <Download className="w-3.5 h-3.5" />
                                                    </a>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteArt(art)}
                                                        className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-all"
                                                        title="Excluir Arte"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Paleta de Cores do Projeto */}
                            <div className="pt-6 border-t border-slate-100 space-y-4">
                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                                    <Palette className="w-4 h-4 text-indigo-600" />
                                    Paleta de Cores da Identidade Visual
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="p-3.5 bg-slate-50/70 rounded-2xl border border-slate-100">
                                        <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">Primária</span>
                                        <div className="flex items-center gap-2">
                                            <input 
                                                type="color" 
                                                value={formData.primary_color}
                                                onChange={e => setFormData({ ...formData, primary_color: e.target.value })}
                                                className="w-7 h-7 rounded-lg border-0 cursor-pointer p-0"
                                            />
                                            <span className="text-xs font-mono font-bold text-slate-700">{formData.primary_color}</span>
                                        </div>
                                    </div>
                                    <div className="p-3.5 bg-slate-50/70 rounded-2xl border border-slate-100">
                                        <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">Secundária</span>
                                        <div className="flex items-center gap-2">
                                            <input 
                                                type="color" 
                                                value={formData.secondary_color}
                                                onChange={e => setFormData({ ...formData, secondary_color: e.target.value })}
                                                className="w-7 h-7 rounded-lg border-0 cursor-pointer p-0"
                                            />
                                            <span className="text-xs font-mono font-bold text-slate-700">{formData.secondary_color}</span>
                                        </div>
                                    </div>
                                    <div className="p-3.5 bg-slate-50/70 rounded-2xl border border-slate-100">
                                        <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">Destaque (Accent)</span>
                                        <div className="flex items-center gap-2">
                                            <input 
                                                type="color" 
                                                value={formData.accent_color}
                                                onChange={e => setFormData({ ...formData, accent_color: e.target.value })}
                                                className="w-7 h-7 rounded-lg border-0 cursor-pointer p-0"
                                            />
                                            <span className="text-xs font-mono font-bold text-slate-700">{formData.accent_color}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Conteúdo da Aba 2: Blocos & Informações */}
                {activeTab === 'conteudo' && (
                    <div className="space-y-6 max-w-4xl">
                        {/* Textos Principais */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                            <div>
                                <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                                    <Info className="w-5 h-5 text-indigo-600" />
                                    Textos & Narrativa Institucional
                                </h3>
                                <p className="text-xs text-slate-400 font-medium mt-1">
                                    Configure as mensagens que os visitantes e cantores visualizarão.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div>
                                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Nome do Projeto</label>
                                    <input 
                                        type="text"
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Slug / URL da Rota</label>
                                    <input 
                                        type="text"
                                        disabled
                                        value={`/${formData.slug}`}
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold text-slate-400 cursor-not-allowed"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Título de Destaque (Hero)</label>
                                    <input 
                                        type="text"
                                        value={formData.hero_title}
                                        onChange={e => setFormData({ ...formData, hero_title: e.target.value })}
                                        placeholder="Ex: O Maior Encontro de Compositores do Brasil"
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Subtítulo / Descrição Rápida (Hero)</label>
                                    <textarea 
                                        rows="2"
                                        value={formData.hero_description}
                                        onChange={e => setFormData({ ...formData, hero_description: e.target.value })}
                                        placeholder="Apresentação curta das obras exclusivas do projeto..."
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Sobre o Projeto (Biografia Institucional)</label>
                                    <textarea 
                                        rows="4"
                                        value={formData.about_description}
                                        onChange={e => setFormData({ ...formData, about_description: e.target.value })}
                                        placeholder="História, proposta musical e objetivos do projeto..."
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Características do Projeto (Features) */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                                        <Star className="w-5 h-5 text-amber-500" />
                                        Destaques & Diferenciais do Projeto
                                    </h3>
                                    <p className="text-xs text-slate-400 font-medium mt-1">
                                        Blocos informativos exibidos em cards na vitrine virtual.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleAddFeature}
                                    className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                >
                                    <Plus className="w-4 h-4" />
                                    Adicionar Bloco
                                </button>
                            </div>

                            <div className="space-y-4">
                                {formData.features.map((feature, idx) => (
                                    <div key={idx} className="p-4 bg-slate-50/80 rounded-2xl border border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                                        <div className="sm:col-span-4">
                                            <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Título</label>
                                            <input
                                                type="text"
                                                value={feature.title || ''}
                                                onChange={e => handleFeatureChange(idx, 'title', e.target.value)}
                                                placeholder="Ex: Qualidade de Estúdio"
                                                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
                                            />
                                        </div>
                                        <div className="sm:col-span-7">
                                            <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">Descrição</label>
                                            <input
                                                type="text"
                                                value={feature.description || ''}
                                                onChange={e => handleFeatureChange(idx, 'description', e.target.value)}
                                                placeholder="Ex: Produções arranjadas pelos melhores músicos"
                                                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                                            />
                                        </div>
                                        <div className="sm:col-span-1 flex justify-end pt-4 sm:pt-0">
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveFeature(idx)}
                                                className="w-8 h-8 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-all"
                                                title="Remover Bloco"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Conteúdo da Aba 3: Equipe & Compositores */}
                {activeTab === 'compositores' && (
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6 max-w-4xl">
                        <div>
                            <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                                <Users className="w-5 h-5 text-indigo-600" />
                                Compositores Vinculados ao Projeto
                            </h3>
                            <p className="text-xs text-slate-400 font-medium mt-1">
                                As obras destes compositores alimentam automaticamente a vitrine virtual do projeto.
                            </p>
                        </div>

                        {/* Compositores Atuais */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                                Integrantes Atuais ({projectComposers.length})
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {projectComposers.map(comp => (
                                    <div key={comp.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-full overflow-hidden bg-white border border-slate-200 flex-shrink-0">
                                                <img 
                                                    src={comp.profile_photo ? (comp.profile_photo.startsWith('http') ? comp.profile_photo : `/storage/${comp.profile_photo}`) : '/images/user-music.svg'} 
                                                    alt={comp.name} 
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <span className="text-xs font-black text-slate-800 block truncate">
                                                    {comp.nome_artistico || comp.name}
                                                </span>
                                                <span className="text-[10px] text-slate-400 block truncate">{comp.email}</span>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleDetachComposer(comp.id)}
                                            className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-black uppercase tracking-wider transition-all"
                                        >
                                            Desvincular
                                        </button>
                                    </div>
                                ))}

                                {projectComposers.length === 0 && (
                                    <div className="col-span-2 py-8 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                        <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                        <span className="text-xs font-bold text-slate-400">Nenhum compositor vinculado até o momento.</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Adicionar Compositores */}
                        <div className="pt-6 border-t border-slate-100 space-y-3">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                                Adicionar Novo Compositor ao Projeto
                            </h4>
                            <div className="relative mb-3">
                                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={composerSearch}
                                    onChange={e => setComposerSearch(e.target.value)}
                                    placeholder="Buscar compositores por nome, nome artístico ou e-mail..."
                                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
                                {filteredAvailableComposers.slice(0, 10).map(comp => (
                                    <div key={comp.id} className="p-3 rounded-2xl bg-white border border-slate-100 hover:border-indigo-200 flex items-center justify-between gap-3 transition-all">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                                                <img 
                                                    src={comp.profile_photo ? (comp.profile_photo.startsWith('http') ? comp.profile_photo : `/storage/${comp.profile_photo}`) : '/images/user-music.svg'} 
                                                    alt={comp.name} 
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <span className="text-xs font-bold text-slate-700 block truncate">
                                                    {comp.nome_artistico || comp.name}
                                                </span>
                                                <span className="text-[10px] text-slate-400 block truncate">{comp.email}</span>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleAttachComposer(comp.id)}
                                            className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-600 text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1"
                                        >
                                            <Plus className="w-3 h-3" />
                                            Vincular
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Conteúdo da Aba 4: Contatos & Redes */}
                {activeTab === 'contato' && (
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6 max-w-4xl">
                        <div>
                            <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                                <Share2 className="w-5 h-5 text-indigo-600" />
                                Canais de Contato & Redes Oficiais
                            </h3>
                            <p className="text-xs text-slate-400 font-medium mt-1">
                                Facilite o contato de cantores, produtores e empresários interessados nas músicas do projeto.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div>
                                <label className="text-xs font-bold text-slate-700 block mb-1.5">WhatsApp Oficial</label>
                                <input 
                                    type="text"
                                    value={formData.whatsapp_number}
                                    onChange={e => setFormData({ ...formData, whatsapp_number: e.target.value })}
                                    placeholder="(11) 99999-9999"
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-700 block mb-1.5">Instagram (@ ou URL)</label>
                                <input 
                                    type="text"
                                    value={formData.instagram_url}
                                    onChange={e => setFormData({ ...formData, instagram_url: e.target.value })}
                                    placeholder="https://instagram.com/projeto"
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label className="text-xs font-bold text-slate-700 block mb-1.5">Canal no YouTube (URL)</label>
                                <input 
                                    type="text"
                                    value={formData.youtube_url}
                                    onChange={e => setFormData({ ...formData, youtube_url: e.target.value })}
                                    placeholder="https://youtube.com/@projeto"
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label className="text-xs font-bold text-slate-700 block mb-1.5">Texto do Rodapé</label>
                                <input 
                                    type="text"
                                    value={formData.footer_text}
                                    onChange={e => setFormData({ ...formData, footer_text: e.target.value })}
                                    placeholder="Todos os direitos reservados ao Projeto Musical."
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Conteúdo da Aba 5: Tela de Login Customizada */}
                {activeTab === 'login' && (
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6 max-w-4xl">
                        <div>
                            <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                                <Lock className="w-5 h-5 text-indigo-600" />
                                Parametrização da Tela de Login Exclusiva
                            </h3>
                            <p className="text-xs text-slate-400 font-medium mt-1">
                                Personalize o layout da tela de login do projeto acessível em /{formData.slug}/login.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div>
                                <label className="text-xs font-bold text-slate-700 block mb-1.5">Posição do Card de Login</label>
                                <select
                                    value={formData.login_position}
                                    onChange={e => setFormData({ ...formData, login_position: e.target.value })}
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:border-indigo-500"
                                >
                                    <option value="center">Centralizado</option>
                                    <option value="left">Alinhado à Esquerda</option>
                                    <option value="right">Alinhado à Direita</option>
                                </select>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs font-bold text-slate-700">Opacidade do Fundo ({formData.login_overlay_opacity}%)</label>
                                </div>
                                <input 
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={formData.login_overlay_opacity}
                                    onChange={e => setFormData({ ...formData, login_overlay_opacity: Number(e.target.value) })}
                                    className="w-full accent-indigo-600 cursor-pointer"
                                />
                            </div>

                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">Fundo do Card</span>
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="color" 
                                        value={formData.login_card_background}
                                        onChange={e => setFormData({ ...formData, login_card_background: e.target.value })}
                                        className="w-7 h-7 rounded-lg border-0 cursor-pointer p-0"
                                    />
                                    <span className="text-xs font-mono font-bold text-slate-700">{formData.login_card_background}</span>
                                </div>
                            </div>

                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">Botão de Login</span>
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="color" 
                                        value={formData.login_button_color}
                                        onChange={e => setFormData({ ...formData, login_button_color: e.target.value })}
                                        className="w-7 h-7 rounded-lg border-0 cursor-pointer p-0"
                                    />
                                    <span className="text-xs font-mono font-bold text-slate-700">{formData.login_button_color}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Conteúdo da Aba 6: Vinculação de Músicas & Fluxo de Produção */}
                {activeTab === 'vinculacao_musicas' && (
                    <div className="space-y-6">
                        {/* Header e Seleção de Sub-aba */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm flex-shrink-0">
                                        <Music className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-black text-slate-800">
                                            Vinculação de Músicas & Fluxo de Produção
                                        </h3>
                                        <p className="text-xs text-slate-400 font-medium mt-0.5">
                                            Vincule músicas já produzidas ao projeto ou exiba e gerencie notas do LabHits em processo de criação.
                                        </p>
                                    </div>
                                </div>

                                {/* Sub-abas de alternância */}
                                <div className="flex items-center bg-slate-100 p-1 rounded-2xl">
                                    <button
                                        type="button"
                                        onClick={() => setMusicSubTab('produzidas')}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
                                            musicSubTab === 'produzidas'
                                                ? 'bg-white text-indigo-600 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-800'
                                        }`}
                                    >
                                        <Disc className="w-4 h-4" />
                                        Músicas Produzidas
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                            musicSubTab === 'produzidas' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'
                                        }`}>
                                            {linkedTracks.length}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setMusicSubTab('labhits')}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
                                            musicSubTab === 'labhits'
                                                ? 'bg-white text-indigo-600 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-800'
                                        }`}
                                    >
                                        <FileText className="w-4 h-4" />
                                        Notas do LabHits
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                            musicSubTab === 'labhits' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'
                                        }`}>
                                            {linkedNotes.length}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* CONTEÚDO SUB-ABA 1: MÚSICAS PRODUZIDAS */}
                            {musicSubTab === 'produzidas' && (
                                <div className="pt-6 space-y-6">
                                    {/* Lista de Músicas Vinculadas */}
                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                                                    <Disc className="w-4 h-4 text-indigo-600" />
                                                    Músicas Produzidas Vinculadas a este Projeto ({linkedTracks.length})
                                                </h4>
                                                <p className="text-[11px] text-slate-400 mt-0.5">
                                                    Faixas produzidas e publicadas em vitrines que compõem o catálogo oficial de {project.name}.
                                                </p>
                                            </div>
                                        </div>

                                        {linkedTracks.length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {linkedTracks.map(track => {
                                                    const isPlaying = playingTrackId === track.id;
                                                    return (
                                                        <div 
                                                            key={track.id} 
                                                            className="p-4 rounded-2xl bg-slate-50/80 hover:bg-slate-50 border border-slate-200/80 transition-all flex items-center justify-between gap-4 group"
                                                        >
                                                            <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                                                {/* Capa com Player Overlay */}
                                                                <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-white border border-slate-200 flex-shrink-0 flex items-center justify-center">
                                                                    {track.cover_image_url ? (
                                                                        <img 
                                                                            src={track.cover_image_url} 
                                                                            alt={track.title} 
                                                                            className="w-full h-full object-cover" 
                                                                        />
                                                                    ) : (
                                                                        <img 
                                                                            src={getProjectLogo(track.project)} 
                                                                            alt={project.name} 
                                                                            className="w-full h-full object-cover"
                                                                            onError={(e) => { e.target.src = '/images/logocompositortop.svg'; }}
                                                                        />
                                                                    )}
                                                                    {track.audio_file_url && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => togglePlayTrack(track)}
                                                                            className={`absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/60 transition-all text-white ${
                                                                                isPlaying ? 'opacity-100 bg-indigo-900/70' : 'opacity-0 group-hover:opacity-100'
                                                                            }`}
                                                                            title={isPlaying ? 'Pausar áudio' : 'Ouvir áudio'}
                                                                        >
                                                                            {isPlaying ? (
                                                                                <Pause className="w-5 h-5 text-indigo-300" />
                                                                            ) : (
                                                                                <Play className="w-5 h-5 ml-0.5" />
                                                                            )}
                                                                        </button>
                                                                    )}
                                                                </div>

                                                                {/* Info da Música */}
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <h5 className="text-xs font-black text-slate-800 truncate" title={track.title}>
                                                                            {track.title}
                                                                        </h5>
                                                                        {track.category && (
                                                                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-700 text-[9px] font-black uppercase tracking-wider flex-shrink-0">
                                                                                {track.category.name}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                                                                        {track.uploader?.nome_artistico || track.uploader?.name || 'Compositor da Plataforma'}
                                                                    </p>
                                                                    <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-400">
                                                                        {track.duration && (
                                                                            <span>{formatSeconds(track.duration)}</span>
                                                                        )}
                                                                        <span className="capitalize">{track.status === 'published' ? 'Publicada' : 'Rascunho'}</span>
                                                                        {track.audio_file_url && (
                                                                            <span className="text-emerald-600 font-bold flex items-center gap-1">
                                                                                <Volume2 className="w-3 h-3" /> Áudio OK
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Ações */}
                                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                                {track.audio_file_url && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => togglePlayTrack(track)}
                                                                        className={`p-2 rounded-xl transition-all ${
                                                                            isPlaying
                                                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                                                : 'bg-white hover:bg-indigo-50 text-indigo-600 border border-slate-200'
                                                                        }`}
                                                                        title={isPlaying ? 'Pausar reprodução' : 'Reproduzir áudio'}
                                                                    >
                                                                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                                                    </button>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDetachTrack(track.id)}
                                                                    className="px-3 py-2 rounded-xl bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 hover:border-red-200 text-[10px] font-black uppercase tracking-wider transition-all"
                                                                    title="Desvincular esta música do projeto"
                                                                >
                                                                    Desvincular
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="p-8 text-center bg-slate-50/60 rounded-3xl border border-dashed border-slate-200">
                                                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3">
                                                    <Music className="w-6 h-6" />
                                                </div>
                                                <h5 className="text-xs font-black text-slate-700">
                                                    Nenhuma música produzida vinculada
                                                </h5>
                                                <p className="text-[11px] text-slate-400 max-w-sm mx-auto mt-1">
                                                    Este projeto ainda não possui faixas musicais produzidas vinculadas. Selecione e vincule músicas disponíveis abaixo.
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Buscar e Vincular Músicas Disponíveis */}
                                    <div className="pt-6 border-t border-slate-100 space-y-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div>
                                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                                                    Adicionar Música Produzida ao Projeto
                                                </h4>
                                                <p className="text-[11px] text-slate-400 mt-0.5">
                                                    Pesquise faixas produzidas e publicadas em vitrines para vincular a este projeto.
                                                </p>
                                            </div>
                                        </div>

                                        {/* Campo de Busca */}
                                        <div className="relative">
                                            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                value={trackSearch}
                                                onChange={e => setTrackSearch(e.target.value)}
                                                placeholder="Buscar música por título, gênero musical ou nome do compositor..."
                                                className="w-full pl-11 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
                                            />
                                            {isSearchingTracks && (
                                                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin absolute right-4 top-1/2 -translate-y-1/2" />
                                            )}
                                        </div>

                                        {/* Resultados de Músicas Disponíveis */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                                            {availableTracks.filter(t => !linkedTracks.some(lt => lt.id === t.id)).map(track => {
                                                const isPlaying = playingTrackId === track.id;
                                                return (
                                                    <div 
                                                        key={track.id} 
                                                        className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-indigo-200 hover:shadow-sm transition-all flex items-center justify-between gap-3"
                                                    >
                                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                                            <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-white border border-slate-200 flex-shrink-0 flex items-center justify-center">
                                                                {track.cover_image_url ? (
                                                                    <img src={track.cover_image_url} alt={track.title} className="w-full h-full object-cover" />
                                                                ) : (
                                                                    <img 
                                                                        src={getProjectLogo(track.project)} 
                                                                        alt={project.name} 
                                                                        className="w-full h-full object-cover"
                                                                        onError={(e) => { e.target.src = '/images/logocompositortop.svg'; }}
                                                                    />
                                                                )}
                                                                {track.audio_file_url && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => togglePlayTrack(track)}
                                                                        className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/60 transition-all text-white"
                                                                        title="Reproduzir"
                                                                    >
                                                                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className="text-xs font-black text-slate-800 truncate" title={track.title}>
                                                                        {track.title}
                                                                    </span>
                                                                    {track.category && (
                                                                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold truncate">
                                                                            {track.category.name}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span className="text-[10px] text-slate-400 block truncate">
                                                                    {track.uploader?.nome_artistico || track.uploader?.name || 'Compositor'}
                                                                </span>
                                                                {track.project && track.project.id !== project.id && (
                                                                    <span className="text-[9px] text-amber-600 font-bold block truncate">
                                                                        Vinculada a: {track.project.name}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            disabled={isAttachingTrack}
                                                            onClick={() => handleAttachTrack(track.id)}
                                                            className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-600 text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 flex-shrink-0 disabled:opacity-50"
                                                        >
                                                            <Plus className="w-3.5 h-3.5" />
                                                            Vincular
                                                        </button>
                                                    </div>
                                                );
                                            })}

                                            {availableTracks.filter(t => !linkedTracks.some(lt => lt.id === t.id)).length === 0 && (
                                                <div className="col-span-1 md:col-span-2 py-6 text-center text-slate-400 text-xs font-medium">
                                                    Nenhuma outra música publicada em vitrines encontrada.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* CONTEÚDO SUB-ABA 2: NOTAS DO LABHITS */}
                            {musicSubTab === 'labhits' && (
                                <div className="pt-6 space-y-6">
                                    {/* Cabeçalho e Busca nas Notas Vinculadas */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div>
                                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                                                <FileText className="w-4 h-4 text-indigo-600" />
                                                Notas do LabHits no Fluxo de Produção ({linkedNotes.length})
                                            </h4>
                                            <p className="text-[11px] text-slate-400 mt-0.5">
                                                Letras, rascunhos e gravações em desenvolvimento no LabHits vinculadas à produção deste projeto.
                                            </p>
                                        </div>

                                        {linkedNotes.length > 0 && (
                                            <div className="relative w-full sm:w-80">
                                                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                                <input
                                                    type="text"
                                                    value={noteSearch}
                                                    onChange={e => setNoteSearch(e.target.value)}
                                                    placeholder="Buscar nota vinculada por título, letra ou compositor..."
                                                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-400 placeholder:font-normal"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    {/* Lista de Notas Vinculadas ao Projeto */}
                                    {linkedNotes.length > 0 ? (
                                        filteredLinkedNotes.length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {filteredLinkedNotes.map(note => {
                                                    const hasAudio = note.attachments?.some(a => 
                                                        a.file_type?.includes('audio') || a.file_name?.match(/\.(mp3|wav|m4a|ogg|aac|webm)$/i)
                                                    );
                                                    return (
                                                        <div 
                                                            key={note.id}
                                                            className="p-5 rounded-2xl bg-slate-50/80 hover:bg-slate-50 border border-slate-200/80 transition-all flex flex-col justify-between space-y-3 relative group"
                                                            style={{
                                                                borderLeftWidth: '4px',
                                                                borderLeftColor: note.color || '#6366f1'
                                                            }}
                                                        >
                                                            <div>
                                                                <div className="flex items-start justify-between gap-3">
                                                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                                                        {/* Ícone padrão do projeto ocupando 100% da área sem borda preta */}
                                                                        <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-white border border-slate-200/80 flex-shrink-0 flex items-center justify-center shadow-xs">
                                                                            <img 
                                                                                src={getProjectLogo(note.project)} 
                                                                                alt={note.project?.name || project.name} 
                                                                                className="w-full h-full object-cover"
                                                                                onError={(e) => { e.target.src = '/images/logocompositortop.svg'; }}
                                                                            />
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <h5 className="text-xs font-black text-slate-800 truncate" title={note.title || 'Sem título'}>
                                                                                {note.title || '(Rascunho de Composição)'}
                                                                            </h5>
                                                                            <div className="flex items-center gap-2 mt-1">
                                                                                <span className="text-[10px] text-slate-500 font-bold truncate">
                                                                                    Por: {note.user?.nome_artistico || note.user?.name || 'Compositor'}
                                                                                </span>
                                                                                {note.folder && (
                                                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200 text-slate-600 text-[9px] font-bold">
                                                                                        <Folder className="w-2.5 h-2.5" />
                                                                                        {note.folder.name}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>

                                                                    <div className="flex items-center gap-1.5 flex-shrink-0">
                                                                        {hasAudio && (
                                                                            <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-700 text-[9px] font-black uppercase flex items-center gap-1" title="Contém áudio/gravação de guia">
                                                                                <Headphones className="w-3 h-3" /> Guia
                                                                            </span>
                                                                        )}
                                                                        {note.attachments?.length > 0 && !hasAudio && (
                                                                            <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-700 text-[9px] font-bold flex items-center gap-1">
                                                                                <Paperclip className="w-3 h-3" /> {note.attachments.length}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Trecho do conteúdo */}
                                                                <p className="text-[11px] text-slate-600 line-clamp-3 bg-white p-3 rounded-xl border border-slate-100 mt-2.5 whitespace-pre-line leading-relaxed font-normal">
                                                                    {stripHtml(note.content) || 'Nenhum texto na nota.'}
                                                                </p>
                                                            </div>

                                                            <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[10px] text-slate-400">
                                                                <span>Atualizado: {formatDateTime(note.updated_at)}</span>
                                                                <div className="flex items-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSelectedNoteForModal(note)}
                                                                        className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-black transition-all flex items-center gap-1"
                                                                    >
                                                                        <Eye className="w-3 h-3" /> Visualizar
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDetachNote(note.id)}
                                                                        className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-black transition-all"
                                                                    >
                                                                        Desvincular
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="p-8 text-center bg-slate-50/60 rounded-3xl border border-dashed border-slate-200">
                                                <p className="text-xs font-bold text-slate-500">
                                                    Nenhuma anotação vinculada encontrada para "{noteSearch}".
                                                </p>
                                            </div>
                                        )
                                    ) : (
                                        <div className="p-8 text-center bg-slate-50/60 rounded-3xl border border-dashed border-slate-200">
                                            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3">
                                                <FileText className="w-6 h-6" />
                                            </div>
                                            <h5 className="text-xs font-black text-slate-700">
                                                Nenhuma nota do LabHits vinculada
                                            </h5>
                                            <p className="text-[11px] text-slate-400 max-w-sm mx-auto mt-1">
                                                Apenas anotações e rascunhos do LabHits vinculados a este projeto são exibidos nesta listagem.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Conteúdo da Aba 7: Roda de Composição */}
                {activeTab === 'roda_composicao' && (
                    <div className="space-y-6 animate-in fade-in duration-200">
                        {/* Bloco 1: Duração da Roda */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                            <div>
                                <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-indigo-600" />
                                    1. Duração da Roda de Composição
                                </h4>
                                <p className="text-xs text-slate-400 font-medium mt-1">
                                    Informe a duração padrão no formato <span className="font-bold text-slate-600">HH:MM</span>. O tempo máximo permitido é estritamente de <span className="font-bold text-indigo-600">3 horas (03:00 / 180 min)</span>.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                <div className="lg:col-span-5 space-y-3">
                                    <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                                        Duração (HH:MM)
                                    </label>
                                    <div className="relative">
                                        <Clock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={formData.roda_duracao}
                                            onChange={e => handleDurationChange(e.target.value)}
                                            onBlur={handleDurationBlur}
                                            placeholder="Ex: 01:30"
                                            maxLength={5}
                                            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                                        />
                                    </div>
                                    <span className="text-[11px] text-slate-400 block">
                                        Digite no formato HH:MM (ex: 00:45, 01:30, 02:00, 03:00).
                                    </span>
                                </div>

                                <div className="lg:col-span-7 space-y-3">
                                    <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                                        Atalhos Rápidos de Duração
                                    </label>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                        {DURATION_PRESETS.map((preset) => {
                                            const isActive = formData.roda_duracao === preset.value || formData.roda_duracao_minutos === preset.minutes;
                                            return (
                                                <button
                                                    key={preset.value}
                                                    type="button"
                                                    onClick={() => applyPresetDuration(preset)}
                                                    className={`px-3 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-between border ${
                                                        isActive
                                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-200'
                                                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200/80'
                                                    }`}
                                                >
                                                    <span>{preset.label}</span>
                                                    <span className={`text-[10px] font-mono ${isActive ? 'text-indigo-200' : 'text-slate-400'}`}>
                                                        {preset.value}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Validação em Tempo Real */}
                            {formData.roda_duracao_minutos > 180 ? (
                                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-800 text-xs font-medium">
                                    <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                    <div>
                                        <strong className="font-black text-amber-900 block mb-0.5">
                                            Atenção: O tempo máximo é de três horas (03:00 / 180 minutos).
                                        </strong>
                                        A duração atual inserida ({formData.roda_duracao_minutos} minutos) ultrapassa o teto permitido de 180 minutos. Ao salvar, ela será ajustada para o limite máximo de 3 horas.
                                    </div>
                                </div>
                            ) : (
                                <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center gap-3 text-indigo-900 text-xs font-bold">
                                    <CheckCircle2 className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                                    <span>
                                        Duração configurada: <span className="font-black text-indigo-700">{formData.roda_duracao_minutos || 60} minutos</span> ({formData.roda_duracao || '01:00'}). Dentro do limite máximo permitido de 3 horas.
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Bloco 2: Custos e Investimentos (Participação e Guia) */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                            <div>
                                <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                                    <Coins className="w-4 h-4 text-indigo-600" />
                                    2. Custos e Investimentos da Roda
                                </h4>
                                <p className="text-xs text-slate-400 font-medium mt-1">
                                    Configure o custo de participação por compositor e o custo para produção da guia musical. Quando o valor for zero, a respectiva taxa é considerada 100% gratuita.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Custo de Participação */}
                                <div className="p-5 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-4 flex flex-col justify-between">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                                                Custo de Participação (Créditos)
                                            </label>
                                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600">
                                                Por Compositor
                                            </span>
                                        </div>
                                        <div className="relative">
                                            <Coins className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                value={formData.roda_custo_participacao}
                                                onChange={e => setFormData(prev => ({ ...prev, roda_custo_participacao: e.target.value }))}
                                                placeholder="0"
                                                className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-black text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all shadow-sm"
                                            />
                                        </div>
                                        <p className="text-[11px] text-slate-400 leading-relaxed">
                                            Valor cobrado em créditos para cada compositor ingressar na sessão.
                                        </p>
                                    </div>

                                    {/* Indicador Dinâmico: Zero = Gratuita */}
                                    {Number(formData.roda_custo_participacao) === 0 ? (
                                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0 animate-pulse" />
                                            <div>
                                                <span className="font-black text-emerald-900">Roda Gratuita:</span> Participação 100% livre de custo de créditos para os compositores.
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold flex items-center gap-2.5">
                                            <Coins className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                                            <div>
                                                Custo fixado em <span className="font-black text-indigo-700">{formData.roda_custo_participacao} créditos</span> por participante.
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Custo da Guia Musical */}
                                <div className="p-5 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-4 flex flex-col justify-between">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                                                Custo da Guia (R$)
                                            </label>
                                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600">
                                                Produção Musical
                                            </span>
                                        </div>
                                        <div className="relative">
                                            <Music className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={formData.roda_custo_guia}
                                                onChange={e => setFormData(prev => ({ ...prev, roda_custo_guia: e.target.value }))}
                                                placeholder="0.00"
                                                className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-black text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all shadow-sm"
                                            />
                                        </div>
                                        <p className="text-[11px] text-slate-400 leading-relaxed">
                                            Valor estimado para produção, arranjo e gravação da guia de demonstração.
                                        </p>
                                    </div>

                                    {/* Indicador Dinâmico: Zero = Gratuita */}
                                    {Number(formData.roda_custo_guia) === 0 ? (
                                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0 animate-pulse" />
                                            <div>
                                                <span className="font-black text-emerald-900">Guia Gratuita:</span> A produção musical da guia é 100% gratuita neste projeto.
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold flex items-center gap-2.5">
                                            <Headphones className="w-4 h-4 text-purple-600 flex-shrink-0" />
                                            <div>
                                                Custo da guia fixado em <span className="font-black text-purple-700">R$ {Number(formData.roda_custo_guia).toFixed(2)}</span>.
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Bloco 3: Responsáveis (Melodista e Gerente) com Pesquisa de Usuário com Foto */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                            <div>
                                <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                                    <Users className="w-4 h-4 text-indigo-600" />
                                    3. Melodista Responsável & Facilitador da Roda
                                </h4>
                                <p className="text-xs text-slate-400 font-medium mt-1">
                                    Defina os usuários com perfil de compositor encarregados da liderança musical e operacional das sessões. Ambos contam com pesquisa visual com foto em tempo real.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {/* Melodista Responsável */}
                                <UserPickerWithPhoto
                                    label="Melodista Responsável"
                                    roleTitle="Harmonia & Melodia"
                                    description="Compositor responsável por guiar as melodias, refrões e estrutura harmônica durante as sessões deste projeto."
                                    selectedUser={selectedMelodista}
                                    allComposers={allComposers}
                                    onSelect={(user) => {
                                        setSelectedMelodista(user);
                                        setFormData(prev => ({ ...prev, roda_melodista_id: user ? user.id : '' }));
                                    }}
                                    onClear={() => {
                                        setSelectedMelodista(null);
                                        setFormData(prev => ({ ...prev, roda_melodista_id: '' }));
                                    }}
                                />

                                {/* Facilitador da Roda */}
                                <UserPickerWithPhoto
                                    label="Facilitador da Roda"
                                    roleTitle="Coordenação & Mediação"
                                    description="Compositor responsável pela moderação da sessão, controle de presença e mediação do ambiente colaborativo."
                                    selectedUser={selectedGerente}
                                    allComposers={allComposers}
                                    onSelect={(user) => {
                                        setSelectedGerente(user);
                                        setFormData(prev => ({ ...prev, roda_gerente_id: user ? user.id : '' }));
                                    }}
                                    onClear={() => {
                                        setSelectedGerente(null);
                                        setFormData(prev => ({ ...prev, roda_gerente_id: '' }));
                                    }}
                                />
                            </div>
                        </div>

                        {/* Barra de Ações Salvar no Rodapé */}
                        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                                <Sparkles className="w-4 h-4 text-indigo-500" />
                                As configurações da Roda de Composição serão aplicadas a todas as novas sessões vinculadas a este projeto.
                            </div>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={isSaving}
                                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-black transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-100 disabled:opacity-50"
                            >
                                <Save className="w-4 h-4" />
                                {isSaving ? 'Salvando...' : 'Salvar Alterações'}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL 1: GERAÇÃO DE BANNER HERO COM IA (PROMPT BASE) */}
            {isGenerateModalOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => !isGeneratingAi && setIsGenerateModalOpen(false)}
                        aria-hidden="true"
                    />

                    <div 
                        className="relative bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 border border-slate-100"
                        role="dialog"
                        aria-modal="true"
                    >
                        <ModalHeader
                            title="Gerador de Banner Hero com IA"
                            subtitle={<span>Formato Panorâmico Ultra-wide: <strong>1942 × 809 px</strong></span>}
                            icon={Wand2}
                            iconBgColor="bg-gradient-to-br from-indigo-500 to-purple-600"
                            iconTextColor="text-white"
                            iconBorderColor="border-indigo-400/40"
                            onClose={() => !isGeneratingAi && setIsGenerateModalOpen(false)}
                        />

                        <form onSubmit={handleGenerateAiArt} className="p-6 sm:p-8 space-y-4 overflow-y-auto">
                            <div>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                                    <label className="text-xs font-bold text-slate-700">Prompt de Criação</label>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Estilos Rápidos:</span>
                                        <button
                                            type="button"
                                            onClick={() => setCustomPromptText(FOTO_REALISTA_8K_PROMPT)}
                                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-[10px] font-bold text-slate-600 hover:text-indigo-600 transition-all border border-slate-200"
                                        >
                                            📸 Foto Realista 8K
                                        </button>
                                        <PromptPresetMenu onSelectPreset={(prompt) => setCustomPromptText(prompt)} />
                                        <button
                                            type="button"
                                            onClick={() => setCustomPromptText(defaultPromptBase)}
                                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-[10px] font-bold text-slate-600 hover:text-indigo-600 transition-all border border-slate-200"
                                        >
                                            🏛️ Conceito Base
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCustomPromptText('')}
                                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-[10px] font-bold text-slate-600 hover:text-rose-600 transition-all border border-slate-200"
                                        >
                                            ✍️ Prompt Livre
                                        </button>
                                    </div>
                                </div>
                                <textarea
                                    rows="9"
                                    required
                                    placeholder="Descreva livremente a arte que deseja gerar para o banner hero..."
                                    value={customPromptText}
                                    onChange={e => setCustomPromptText(e.target.value)}
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-mono font-medium text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/50 leading-relaxed"
                                />
                                <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-200/60">
                                    <Sparkles className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                                    <span>
                                        <strong>Liberdade Total:</strong> Digite qualquer instrução. Para fotos reais, recomendamos incluir <em>"fotografia realista 8k, live action"</em>.
                                    </span>
                                </div>
                            </div>

                            {/* Seção: Imagens de Referência Multimodais */}
                            <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                            <Image className="w-4 h-4 text-indigo-600" />
                                            Imagens de Referência (Opcional)
                                        </label>
                                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                                            Envie fotos do artista/personagem (ex: Néthone Carvalho), conceito ou referências ({referenceImages.length}/4).
                                        </p>
                                    </div>

                                    {referenceImages.length < 4 && (
                                        <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 shadow-sm inline-flex items-center gap-1.5 active:scale-95 transition-all">
                                            <Plus className="w-3.5 h-3.5 text-indigo-600" />
                                            Adicionar Foto
                                            <input 
                                                type="file" 
                                                accept="image/*" 
                                                multiple
                                                className="hidden" 
                                                onChange={handleAddReferenceImage} 
                                            />
                                        </label>
                                    )}
                                </div>

                                {referenceImages.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                                        {referenceImages.map((img) => (
                                            <div key={img.id} className="relative group w-full h-20 rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shadow-sm">
                                                <img src={img.preview} alt="Referência" className="w-full h-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveReferenceImage(img.id)}
                                                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-all shadow"
                                                    title="Remover Imagem"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                                <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5 text-[8px] text-slate-200 truncate text-center font-mono">
                                                    {img.name}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200/60 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <Coins className="w-5 h-5 text-amber-600 flex-shrink-0" />
                                    <div>
                                        <span className="text-xs font-bold text-amber-900 block">Custo de Geração: {aiArtCost} Crédito</span>
                                        <span className="text-[10px] text-amber-700">Seu saldo atual: <strong>{currentUserCredits} crédito(s)</strong></span>
                                    </div>
                                </div>
                                {currentUserCredits < aiArtCost && (
                                    <span className="text-[11px] font-black text-rose-600 uppercase tracking-wider">
                                        Saldo Insuficiente
                                    </span>
                                )}
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={isGeneratingAi}
                                    onClick={() => setIsGenerateModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isGeneratingAi || currentUserCredits < aiArtCost}
                                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-200 flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    {isGeneratingAi ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            Gerando Arte com IA...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-4 h-4" />
                                            Gerar Imagem Panorâmica
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL 2: EDIÇÃO / REFINAMENTO DE ARTE COM IA */}
            {isEditModalOpen && selectedArtForEdit && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => !isEditingAi && setIsEditModalOpen(false)}
                        aria-hidden="true"
                    />

                    <div 
                        className="relative bg-white w-full max-w-xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 border border-slate-100"
                        role="dialog"
                        aria-modal="true"
                    >
                        <ModalHeader
                            title="Editar Arte com IA"
                            subtitle="Refine detalhes mantendo a essência e formato 1942×809px."
                            icon={Edit3}
                            iconBgColor="bg-slate-100"
                            iconTextColor="text-slate-700"
                            iconBorderColor="border-slate-200"
                            onClose={() => !isEditingAi && setIsEditModalOpen(false)}
                        />

                        <form onSubmit={handleExecuteEditAiArt} className="p-6 sm:p-8 space-y-4 overflow-y-auto">
                            {/* Prévia da Arte Selecionada */}
                            <div className="w-full h-32 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
                                <img src={selectedArtForEdit.art_url} alt="Arte Original" className="w-full h-full object-cover" />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                                    O que você deseja alterar ou ajustar nesta imagem?
                                </label>
                                <textarea
                                    rows="4"
                                    required
                                    value={editPromptText}
                                    onChange={e => setEditPromptText(e.target.value)}
                                    placeholder="Ex: Altere o tom da iluminação para dourado suave, remova o smartphone e aumente o contraste de fundo..."
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                                />
                            </div>

                            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200/60 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <Coins className="w-5 h-5 text-amber-600 flex-shrink-0" />
                                    <div>
                                        <span className="text-xs font-bold text-amber-900 block">Custo de Edição: {aiEditCost} Crédito</span>
                                        <span className="text-[10px] text-amber-700">Seu saldo: <strong>{currentUserCredits} crédito(s)</strong></span>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={isEditingAi}
                                    onClick={() => setIsEditModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isEditingAi || currentUserCredits < aiEditCost}
                                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-200 flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    {isEditingAi ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            Editando com IA...
                                        </>
                                    ) : (
                                        <>
                                            <Wand2 className="w-4 h-4" />
                                            Confirmar Edição
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL 3: DESBLOQUEIO DE CARROSSEL ILIMITADO COM CRÉDITOS */}
            {isUnlockModalOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => !isUnlockingSlider && setIsUnlockModalOpen(false)}
                        aria-hidden="true"
                    />

                    <div 
                        className="relative bg-white w-full max-w-lg rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 border border-slate-100"
                        role="dialog"
                        aria-modal="true"
                    >
                        <ModalHeader
                            title="Desbloquear Carrossel Ilimitado"
                            subtitle="Expanda a galeria de banners de seu projeto sem restrições."
                            icon={Coins}
                            iconBgColor="bg-amber-50"
                            iconTextColor="text-amber-600"
                            iconBorderColor="border-amber-200/80"
                            onClose={() => !isUnlockingSlider && setIsUnlockModalOpen(false)}
                        />

                        <div className="p-6 sm:p-8 space-y-6 text-center overflow-y-auto">
                            <div className="space-y-2">
                                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                                    Atualmente o plano gratuito permite até <strong>{freeLimit} banners</strong> simultâneos no carrossel. Desbloqueie banners ilimitados para este projeto por <strong>{unlockCost} créditos</strong>.
                                </p>
                            </div>

                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-600">Seu Saldo de Créditos:</span>
                                <span className="font-black text-slate-800 font-mono text-sm">{currentUserCredits} créditos</span>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 w-full">
                                <button
                                    type="button"
                                    disabled={isUnlockingSlider}
                                    onClick={() => setIsUnlockModalOpen(false)}
                                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all whitespace-nowrap cursor-pointer"
                                >
                                    Agora Não
                                </button>
                                <button
                                    type="button"
                                    disabled={isUnlockingSlider || currentUserCredits < unlockCost}
                                    onClick={handleExecuteUnlock}
                                    className="w-full sm:flex-1 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                >
                                    {isUnlockingSlider ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Desbloqueando...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Unlock className="w-4 h-4 shrink-0" />
                                            <span>Desbloquear por {unlockCost} Créditos</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL: VISUALIZAR NOTA DO LABHITS */}
            {selectedNoteForModal && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => setSelectedNoteForModal(null)}
                        aria-hidden="true"
                    />

                    <div className="relative bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                        {/* Cabeçalho */}
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-3.5">
                                <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-white border border-slate-200/80 flex items-center justify-center shadow-sm flex-shrink-0">
                                    <img 
                                        src={getProjectLogo(selectedNoteForModal.project)} 
                                        alt={selectedNoteForModal.project?.name || project.name} 
                                        className="w-full h-full object-cover"
                                        onError={(e) => { e.target.src = '/images/logocompositortop.svg'; }}
                                    />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-base font-black text-slate-800 truncate" title={selectedNoteForModal.title}>
                                        {selectedNoteForModal.title || '(Rascunho de Composição)'}
                                    </h3>
                                    <p className="text-xs text-slate-400 font-medium truncate mt-0.5">
                                        Compositor: <strong>{selectedNoteForModal.user?.nome_artistico || selectedNoteForModal.user?.name || 'Desconhecido'}</strong>
                                        {selectedNoteForModal.folder && ` • Pasta: ${selectedNoteForModal.folder.name}`}
                                    </p>
                                </div>
                            </div>
                            <button 
                                type="button"
                                onClick={() => setSelectedNoteForModal(null)}
                                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-all flex-shrink-0"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Letra / Conteúdo */}
                        <div className="space-y-2">
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                                Letra / Composição do LabHits
                            </span>
                            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 font-sans text-xs text-slate-700 leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto">
                                {stripHtml(selectedNoteForModal.content) || '(Nenhum texto registrado nesta nota)'}
                            </div>
                        </div>

                        {/* Anexos de Áudio ou Arquivos */}
                        {selectedNoteForModal.attachments && selectedNoteForModal.attachments.length > 0 && (
                            <div className="space-y-3 pt-3 border-t border-slate-100">
                                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block flex items-center gap-1.5">
                                    <Headphones className="w-3.5 h-3.5 text-indigo-600" />
                                    Gravações & Anexos da Obra ({selectedNoteForModal.attachments.length})
                                </span>
                                <div className="space-y-2">
                                    {selectedNoteForModal.attachments.map(att => {
                                        const isAudio = att.file_type?.includes('audio') || att.file_name?.match(/\.(mp3|wav|m4a|ogg|aac|webm)$/i);
                                        return (
                                            <div key={att.id} className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-100/80 space-y-2">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-bold text-slate-700 truncate">{att.file_name}</span>
                                                    {att.file_url && (
                                                        <a 
                                                            href={att.file_url} 
                                                            target="_blank" 
                                                            rel="noreferrer"
                                                            className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-1 flex-shrink-0"
                                                        >
                                                            <ExternalLink className="w-3 h-3" /> Abrir arquivo
                                                        </a>
                                                    )}
                                                </div>
                                                {isAudio && att.file_url && (
                                                    <audio controls src={att.file_url} className="w-full h-8 mt-1" preload="none" />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Rodapé do Modal */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                            <span className="text-[10px] text-slate-400">
                                Atualizado em: {formatDateTime(selectedNoteForModal.updated_at)}
                            </span>
                            <div className="flex items-center gap-2">
                                {linkedNotes.some(ln => ln.id === selectedNoteForModal.id) ? (
                                    <button
                                        type="button"
                                        onClick={() => handleDetachNote(selectedNoteForModal.id)}
                                        className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-black transition-all"
                                    >
                                        Desvincular do Projeto
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            handleAttachNote(selectedNoteForModal.id);
                                            setSelectedNoteForModal(null);
                                        }}
                                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition-all flex items-center gap-1.5 shadow-sm"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Vincular ao Fluxo do Projeto
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setSelectedNoteForModal(null)}
                                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black transition-all"
                                >
                                    Fechar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* ELEMENTO DE ÁUDIO GLOBAL PARA PREVIEW DAS MÚSICAS */}
            <audio 
                ref={audioRef} 
                onEnded={() => setPlayingTrackId(null)} 
                onError={() => setPlayingTrackId(null)} 
                className="hidden" 
            />
        </AuthenticatedLayout>
    );
}
