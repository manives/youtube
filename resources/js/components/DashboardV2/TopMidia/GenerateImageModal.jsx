import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import {
    renderTopMidiaCanvas,
    loadImage,
    ensureFontLoaded,
    FORMAT_CONFIGS,
    normalizeFormat,
    isSameComposer,
    normalizeComposerString,
    THEME_PRESETS,
    hexToTheme,
    extractDominantCoverColor,
    getCustomThemes,
    saveCustomTheme,
    removeCustomTheme,
    validateLayout,
    computeMagneticGuides,
    TEMPLATES_CONFIG,
    TEMPLATE_IDS,
    getCustomTemplateById,
    applyCustomTemplateToFormat,
} from './CanvasEngine';
import TemplateSelector from './TemplateSelector';
import AccordionSection from './AccordionSection';
import TemplateDraftModal from './TemplateDraftModal';
import { checkToolCredits } from '@/Utils/toolCredits';
import {
    renderTopMidia1x1ShareBlob,
    renderTopMidiaAllPromoterBlobs,
} from '../../../Utils/topMidiaShareImage';

/**
 * Exibe alertas elegantes no padrão do sistema com SweetAlert2 estilizado
 */
const showSystemAlert = ({ title = 'Atenção', text, icon = 'info', timer = null }) => {
    return Swal.fire({
        title,
        text,
        icon,
        timer,
        showConfirmButton: !timer,
        buttonsStyling: false,
        customClass: {
            confirmButton: icon === 'success'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md cursor-pointer'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md cursor-pointer',
            popup: 'rounded-[30px] p-6 bg-slate-900 text-slate-100 border border-slate-800 shadow-2xl',
            title: 'text-white font-black text-lg',
            htmlContainer: 'text-slate-300 text-sm',
        }
    });
};

/**
 * Verifica se o compositor da música corresponde ao usuário atualmente logado
 */
const isComposerCurrentUser = (comp, user) => {
    if (!comp || !user) return false;
    if (comp.id && user.id && String(comp.id) === String(user.id)) return true;

    const cName = normalizeComposerString(comp.name);
    if (!cName) return false;

    if (user.nome_artistico && normalizeComposerString(user.nome_artistico) === cName) return true;
    if (user.name && normalizeComposerString(user.name) === cName) return true;
    if (user.nome_artistico_normalizado && normalizeComposerString(user.nome_artistico_normalizado) === cName) return true;

    return false;
};

const DEFAULT_FILTERS = {
    exposure: 0,
    contrast: 0,
    saturation: 0,
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
};

const getDefaultFormatState = () => ({
    positionTemplateId: 'classico',
    position_template_id: 'classico',
    position_template_version: 1,
    customPositions: {},
    titlePosition: 'top-left',
    titleScale: 1.0,
    secondaryScaleRatio: 0.60,
    composersScale: 1.0,
    showLogo: true,
    logoAlign: 'right',
    filters: { ...DEFAULT_FILTERS },
    bgZoom: 1.0,
    bgPanX: 0,
    bgPanY: 0,
    theme: THEME_PRESETS[0],
});

const hasCustomFilters = (f) => {
    if (!f || typeof f !== 'object') return false;
    return Object.values(f).some(val => Number(val) !== 0);
};

const loadInitialFormatStates = (music, canEdit = false) => {
    const initial = {
        '1:1': getDefaultFormatState(),
        '4:5': getDefaultFormatState(),
        '9:16': getDefaultFormatState(),
        '16:9': getDefaultFormatState(),
    };

    const serverStates = music?.topmidia_settings?.format_states || null;
    let localStates = null;
    if (canEdit && typeof window !== 'undefined') {
        try {
            const raw = localStorage.getItem(`topmidia_state_${music?.id}`);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    localStates = parsed;
                }
            }
        } catch (e) {}
    }

    // Unificação inteligente:
    // Se localStates existir no navegador do admin, compara timestamps.
    // Se o servidor tiver um timestamp mais recente (e.g. editado por outro admin), usa o do servidor.
    // Caso contrário ou em caso de empate/ausência de timestamp, localStates tem prioridade total
    // para preservar rigorosamente qualquer edição que acabou de ser feita nesta máquina.
    let savedStates = serverStates;
    if (localStates) {
        const localTime = localStates._saved_at ? new Date(localStates._saved_at).getTime() : 0;
        const serverTime = music?.topmidia_settings?.updated_at ? new Date(music.topmidia_settings.updated_at).getTime() : 0;

        if (serverTime > localTime && localTime > 0) {
            savedStates = serverStates;
        } else {
            savedStates = localStates;
        }
    }

    if (savedStates && typeof savedStates === 'object') {
        Object.keys(initial).forEach((fmt) => {
            if (savedStates[fmt]) {
                initial[fmt] = {
                    ...initial[fmt],
                    ...savedStates[fmt],
                    positionTemplateId: savedStates[fmt].position_template_id || savedStates[fmt].positionTemplateId || 'classico',
                    position_template_id: savedStates[fmt].position_template_id || savedStates[fmt].positionTemplateId || 'classico',
                    position_template_version: 1,
                    customPositions: savedStates[fmt].customPositions ? { ...savedStates[fmt].customPositions } : {},
                    titlePosition: savedStates[fmt].titlePosition || 'top-left',
                    titleScale: savedStates[fmt].titleScale !== undefined ? savedStates[fmt].titleScale : 1.0,
                    secondaryScaleRatio: savedStates[fmt].secondaryScaleRatio !== undefined ? savedStates[fmt].secondaryScaleRatio : 0.60,
                    composersScale: savedStates[fmt].composersScale !== undefined ? savedStates[fmt].composersScale : 1.0,
                    showLogo: savedStates[fmt].showLogo !== undefined ? savedStates[fmt].showLogo : true,
                    logoAlign: savedStates[fmt].logoAlign || 'right',
                    bgZoom: savedStates[fmt].bgZoom !== undefined ? savedStates[fmt].bgZoom : 1.0,
                    bgPanX: savedStates[fmt].bgPanX !== undefined ? savedStates[fmt].bgPanX : 0,
                    bgPanY: savedStates[fmt].bgPanY !== undefined ? savedStates[fmt].bgPanY : 0,
                    theme: savedStates[fmt].theme || THEME_PRESETS[0],
                    filters: {
                        ...DEFAULT_FILTERS,
                        ...(savedStates[fmt].filters || {}),
                    },
                };
            }
        });
    }

    // Herança inteligente de vivacidade (filtros) e tema se algum formato estiver zerado:
    const vidStates = music?.topmidia_video_settings?.video_format_states || null;
    let referenceFilters = null;
    let referenceTheme = null;

    ['1:1', '16:9', '9:16', '4:5'].forEach((fmt) => {
        if (!referenceFilters) {
            if (hasCustomFilters(savedStates?.[fmt]?.filters)) {
                referenceFilters = { ...savedStates[fmt].filters };
            } else if (hasCustomFilters(vidStates?.[fmt]?.filters)) {
                referenceFilters = { ...vidStates[fmt].filters };
            }
        }
        if (!referenceTheme) {
            if (savedStates?.[fmt]?.theme && savedStates[fmt].theme.id !== 'purple') {
                referenceTheme = savedStates[fmt].theme;
            } else if (vidStates?.[fmt]?.theme && vidStates[fmt].theme.id !== 'purple') {
                referenceTheme = vidStates[fmt].theme;
            }
        }
    });

    if (referenceFilters || referenceTheme) {
        Object.keys(initial).forEach((fmt) => {
            if (referenceFilters && !hasCustomFilters(initial[fmt].filters)) {
                initial[fmt].filters = { ...referenceFilters };
            }
            if (referenceTheme && (!initial[fmt].theme || initial[fmt].theme.id === 'purple')) {
                initial[fmt].theme = referenceTheme;
            }
        });
    }

    return initial;
};

export default function GenerateImageModal({
    isOpen,
    onClose,
    music,
    isAdmin = false,
    isCompositor = false,
    isPromoter = false,
    initialMode = 'composer',
    currentUser = null,
    onSettingsUpdated = null,
    onPromoterImagesUpdated = null,
    hasGeneratedImages: hasGeneratedImagesProp = null,
}) {
    if (!isOpen || !music) return null;

    const hasGeneratedImages = hasGeneratedImagesProp !== null
        ? Boolean(hasGeneratedImagesProp)
        : Boolean(
            music?.has_image_assets !== undefined
                ? music.has_image_assets
                : (music?.topmidia_settings?.format_states &&
                   typeof music.topmidia_settings.format_states === 'object' &&
                   Object.keys(music.topmidia_settings.format_states).length > 0)
        );
    const canEdit = isAdmin ? true : !hasGeneratedImages;

    const isPromoterOnly = Boolean(isPromoter && !isAdmin);

    const canvasRef = useRef(null);
    const boundingBoxesRef = useRef([]);
    const dragStateRef = useRef(null);
    const autoSaveTimerRef = useRef(null);
    const baseHighlightIdRef = useRef(null);
    const baseHighlightNameRef = useRef(null);
    const hasExplicitThemeRef = useRef(false);
    const loadedMusicIdRef = useRef(null);
    const loadedAssetsMusicIdRef = useRef(null);

    // Estados por formato (1:1, 4:5, 9:16, 16:9)
    const [formatStates, setFormatStates] = useState(() => loadInitialFormatStates(music, canEdit));
    const [format, setFormat] = useState('1:1');

    // Estados de edição do formato ativo
    const [titlePosition, setTitlePosition] = useState('top-left');
    const [titleScale, setTitleScale] = useState(1.0);
    const [customSubtitle, setCustomSubtitle] = useState('UMA CANÇÃO, MUITAS HISTÓRIAS');
    const [customTitle, setCustomTitle] = useState(music.title || '');
    const customTitleRef = useRef(music.topmidia_settings?.custom_title || music.title || '');
    const customSubtitleRef = useRef('UMA CANÇÃO, MUITAS HISTÓRIAS');
    const [composersList, setComposersList] = useState([]);
    const [secondaryScaleRatio, setSecondaryScaleRatio] = useState(0.60);
    const [composersScale, setComposersScale] = useState(1.0);
    const [showLogo, setShowLogo] = useState(true);
    const [logoAlign, setLogoAlign] = useState('right');
    const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
    const [bgZoom, setBgZoom] = useState(1.0);
    const [bgPanX, setBgPanX] = useState(0);
    const [bgPanY, setBgPanY] = useState(0);
    const [currentTheme, setCurrentTheme] = useState(THEME_PRESETS[0]);
    const [customColorHex, setCustomColorHex] = useState('#a855f7');
    const [customThemes, setCustomThemes] = useState(() => getCustomThemes(music));
    const customThemesRef = useRef([]);
    const [customPositions, setCustomPositions] = useState({});
    const [positionTemplateId, setPositionTemplateId] = useState('classico');
    const [isCustomizing, setIsCustomizing] = useState(false);
    const [validationResult, setValidationResult] = useState(null);
    const [magneticGuides, setMagneticGuides] = useState([]);
    const [showDraftModal, setShowDraftModal] = useState(false);

    // Controle exclusivo de Accordion para os Parâmetros (apenas 1 aberto por vez)
    const [openSection, setOpenSection] = useState('template');
    const toggleSection = (sectionId) => {
        setOpenSection(prev => prev === sectionId ? null : sectionId);
    };

    const [isRendering, setIsRendering] = useState(true);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isDownloadingAll, setIsDownloadingAll] = useState(false);
    const [downloadAllProgress, setDownloadAllProgress] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveFeedback, setSaveFeedback] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [viewAsPromoter, setViewAsPromoter] = useState(() => (isAdmin || isPromoterOnly) && (isPromoterOnly || initialMode === 'promoter'));
    const [isGeneratingPromoterImages, setIsGeneratingPromoterImages] = useState(false);
    const isPromoterPreview = Boolean(isPromoterOnly || (isAdmin && viewAsPromoter));

    // Sincroniza temas personalizados globalmente quando atualizados
    useEffect(() => {
        const handleThemesUpdate = (e) => {
            if (Array.isArray(e.detail)) {
                setCustomThemes(e.detail);
                customThemesRef.current = e.detail;
            } else {
                const refreshed = getCustomThemes(music);
                setCustomThemes(refreshed);
                customThemesRef.current = refreshed;
            }
        };
        window.addEventListener('topmidia_custom_themes_updated', handleThemesUpdate);
        return () => window.removeEventListener('topmidia_custom_themes_updated', handleThemesUpdate);
    }, [music]);

    // Cache de imagens pré-carregadas
    const loadedImagesRef = useRef({
        cover: null,
        composers: {},
        logo: null,
    });

    // Inicializa valores da música e compositores ao abrir
    useEffect(() => {
        if (!isOpen || !music) {
            loadedMusicIdRef.current = null;
            return;
        }

        // Se já foi inicializado para esta música enquanto o modal está aberto, NÃO re-inicializa
        // (evita resetar o formato para '1:1' ou sobrescrever o estado ativo durante auto-save)
        if (loadedMusicIdRef.current === music.id) {
            return;
        }
        loadedMusicIdRef.current = music.id;

        const states = loadInitialFormatStates(music, canEdit);
        setFormatStates(states);

        const currentSaved = states['1:1'] || getDefaultFormatState();
        setFormat('1:1');
        setViewAsPromoter((isAdmin || isPromoterOnly) && (isPromoterOnly || initialMode === 'promoter'));
        const initialTitle = music.topmidia_settings?.custom_title || music.title || '';
        setCustomTitle(initialTitle);
        customTitleRef.current = initialTitle;

        const defaultSub = music.topmidia_settings?.custom_subtitle || (music.genre_name
            ? `UMA CANÇÃO • ${music.genre_name.toUpperCase()}`
            : 'UMA CANÇÃO, MUITAS HISTÓRIAS');
        setCustomSubtitle(defaultSub);
        customSubtitleRef.current = defaultSub;

        const loadedCustomThemes = getCustomThemes(music);
        setCustomThemes(loadedCustomThemes);
        customThemesRef.current = loadedCustomThemes;

        setTitlePosition(currentSaved.titlePosition || 'top-left');
        setTitleScale(currentSaved.titleScale !== undefined ? currentSaved.titleScale : 1.0);
        setSecondaryScaleRatio(currentSaved.secondaryScaleRatio !== undefined ? currentSaved.secondaryScaleRatio : 0.60);
        setComposersScale(currentSaved.composersScale !== undefined ? currentSaved.composersScale : 1.0);
        setShowLogo(currentSaved.showLogo !== undefined ? currentSaved.showLogo : true);
        setLogoAlign(currentSaved.logoAlign || 'right');
        setFilters(currentSaved.filters || { ...DEFAULT_FILTERS });
        setBgZoom(currentSaved.bgZoom !== undefined ? currentSaved.bgZoom : 1.0);
        setBgPanX(currentSaved.bgPanX !== undefined ? currentSaved.bgPanX : 0);
        setBgPanY(currentSaved.bgPanY !== undefined ? currentSaved.bgPanY : 0);
        const savedTheme = currentSaved.theme || THEME_PRESETS[0];
        setCurrentTheme(savedTheme);
        setCustomColorHex(savedTheme.primary || '#a855f7');
        setCustomPositions(currentSaved.customPositions || {});
        setPositionTemplateId(currentSaved.positionTemplateId || currentSaved.position_template_id || 'classico');

        // Armazena quem era o compositor de destaque no template original do admin
        const savedBaseId = music.topmidia_settings?.admin_highlight_id;
        const savedBaseName = music.topmidia_settings?.admin_highlight_name;

        const initialComposers = (music.enriched_composers || []).map(c => {
            return {
                ...c,
                profile_url: c.profile_url || `https://compositor.top/p/${c.slug || ''}`,
                is_current_user: isComposerCurrentUser(c, currentUser),
            };
        });

        // Resolve o compositor de destaque do template original do admin
        let baseComp = null;
        if (savedBaseId) {
            baseComp = initialComposers.find(c => c.id && String(c.id) === String(savedBaseId));
        }
        if (!baseComp && savedBaseName) {
            baseComp = initialComposers.find(c => isSameComposer(c, { name: savedBaseName }));
        }
        if (!baseComp) {
            baseComp = initialComposers.find(c => c.is_main) || initialComposers[0];
        }

        baseHighlightIdRef.current = baseComp?.id || null;
        baseHighlightNameRef.current = baseComp?.name || null;

        // Se o compositor estiver acessando (não-admin) e fizer parte da música:
        // ele assume o destaque proeminente de visualização (is_current_user: true)
        if (!isAdmin && currentUser) {
            const userComp = initialComposers.find(c => isComposerCurrentUser(c, currentUser));
            if (userComp) {
                initialComposers.forEach(c => {
                    c.is_current_user = isSameComposer(c, userComp);
                });
            }
        } else if (isAdmin) {
            // No modo admin, o destaque inicial visual padrão é o baseComp (ou quem tem is_main)
            initialComposers.forEach(c => {
                c.is_current_user = baseComp ? isSameComposer(c, baseComp) : !!c.is_main;
            });
        }

        setComposersList(initialComposers);

        return () => {
            loadedMusicIdRef.current = null;
        };
    }, [isOpen, music?.id, isAdmin, currentUser]);

    // Pré-carrega fontes e imagens (capa, logo, compositores)
    useEffect(() => {
        if (!isOpen || !music) {
            loadedAssetsMusicIdRef.current = null;
            return;
        }

        if (loadedAssetsMusicIdRef.current === music.id) {
            return;
        }
        loadedAssetsMusicIdRef.current = music.id;

        let isMounted = true;
        setIsRendering(true);

        const loadAllAssets = async () => {
            await ensureFontLoaded();

            const coverUrl = music.cover_url || music.cover_image_url;
            const coverImg = coverUrl ? await loadImage(coverUrl) : null;
            const logoImg = await loadImage('/images/logo-branca-1000.svg');

            const compImgs = {};
            for (const comp of (music.enriched_composers || [])) {
                if (comp.photo) {
                    const loaded = await loadImage(comp.photo);
                    if (comp.id) compImgs[comp.id] = loaded;
                    if (comp.name) compImgs[comp.name] = loaded;
                }
            }

            if (isMounted) {
                loadedImagesRef.current = {
                    cover: coverImg,
                    composers: compImgs,
                    logo: logoImg,
                };

                const currentSaved = formatStates[format] || getDefaultFormatState();
                if (coverImg && !currentSaved.theme && !hasExplicitThemeRef.current) {
                    const dominant = extractDominantCoverColor(coverImg);
                    if (dominant) {
                        setCurrentTheme(dominant);
                        setCustomColorHex(dominant.primary);
                    }
                }

                setIsRendering(false);
            }
        };

        loadAllAssets();

        return () => {
            isMounted = false;
            loadedAssetsMusicIdRef.current = null;
        };
    }, [isOpen, music?.id]);

    // Redesenha o canvas sempre que qualquer parâmetro visual mudar
    useEffect(() => {
        if (!isRendering && canvasRef.current) {
            renderTopMidiaCanvas(canvasRef.current, {
                music,
                format,
                templateId: positionTemplateId,
                titlePosition,
                titleScale,
                subtitleText: isPromoterPreview ? '' : customSubtitle,
                customTitle,
                composers: isPromoterPreview ? [] : composersList,
                secondaryScaleRatio,
                composersScale,
                showLogo: isPromoterPreview ? true : showLogo,
                logoAlign,
                filters,
                bgZoom,
                bgPanX,
                bgPanY,
                theme: currentTheme,
                coverImageObj: loadedImagesRef.current.cover,
                composerImageObjs: isPromoterPreview ? {} : loadedImagesRef.current.composers,
                logoImageObj: loadedImagesRef.current.logo,
                customPositions,
                magneticGuides,
                baseHighlightId: isPromoterPreview ? null : baseHighlightIdRef.current,
                baseHighlightName: isPromoterPreview ? null : baseHighlightNameRef.current,
                isPromoter: isPromoterPreview,
            }).then(boxes => {
                boundingBoxesRef.current = boxes || [];
                const normFmt = normalizeFormat(format);
                const conf = FORMAT_CONFIGS[normFmt] || FORMAT_CONFIGS['1:1'];
                const vRes = validateLayout({
                    canvasWidth: conf.width,
                    canvasHeight: conf.height,
                    boxes: boxes || [],
                });
                setValidationResult(vRes);
            });
        }
    }, [
        isRendering,
        format,
        positionTemplateId,
        titlePosition,
        titleScale,
        customSubtitle,
        customTitle,
        composersList,
        secondaryScaleRatio,
        composersScale,
        showLogo,
        logoAlign,
        filters,
        bgZoom,
        bgPanX,
        bgPanY,
        currentTheme,
        customPositions,
        magneticGuides,
        isPromoterPreview,
        music
    ]);

    // Renderiza e envia ao servidor as 4 resoluções exclusivas para Promoter (apenas logomarca + nome da música)
    const syncPromoterImagesToServer = async (targetMusic, assets = null, csrfTokenOverride = null) => {
        if (!targetMusic?.id || isPromoterPreview) return null;

        const blobs = await renderTopMidiaAllPromoterBlobs(targetMusic, assets || loadedImagesRef.current);
        const fieldMap = {
            '1:1': 'image_1_1',
            '4:5': 'image_4_5',
            '9:16': 'image_9_16',
            '16:9': 'image_16_9',
        };

        const fd = new FormData();
        let attachedCount = 0;
        Object.entries(fieldMap).forEach(([fmt, field]) => {
            if (blobs[fmt]) {
                fd.append(field, blobs[fmt], `topmidia_promoter_${targetMusic.id}_${fmt.replace(':', '-')}.jpg`);
                attachedCount++;
            }
        });

        if (attachedCount === 0) return null;

        const csrfToken = csrfTokenOverride || document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
        const res = await fetch(`/escritorio-virtual/topmidia/save-promoter-images/${targetMusic.id}`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'X-CSRF-TOKEN': csrfToken,
            },
            body: fd,
        });

        const json = await res.json();
        if (res.ok && json?.success) {
            targetMusic.has_promoter_images = Boolean(json.has_promoter_images);
            if (json.promoter_images) {
                targetMusic.topmidia_promoter_images = json.promoter_images;
            }
            if (onPromoterImagesUpdated) {
                onPromoterImagesUpdated(targetMusic.id, json);
            }
            return json;
        }
        return null;
    };

    // Salvamento síncrono/imediato no Banco de Dados com keepalive (usado para fechar o modal ou ações críticas)
    const flushSaveToDatabase = async (statesToSave) => {
        if (!canEdit) return;
        if (!isAdmin && isPromoterPreview) return;
        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            const adminHighlightId = baseHighlightIdRef.current || currentUser?.id;
            const adminHighlightName = baseHighlightNameRef.current || currentUser?.nome_artistico || currentUser?.name;

            const payloadData = {
                format_states: statesToSave,
                custom_title: customTitleRef.current !== undefined ? customTitleRef.current : customTitle,
                custom_subtitle: customSubtitleRef.current !== undefined ? customSubtitleRef.current : customSubtitle,
                custom_themes: customThemesRef.current?.length ? customThemesRef.current : customThemes,
                admin_highlight_id: adminHighlightId,
                admin_highlight_name: adminHighlightName,
            };

            if (music) {
                music.topmidia_settings = {
                    ...(music.topmidia_settings || {}),
                    ...payloadData,
                    updated_at: new Date().toISOString(),
                };
            }

            if (onSettingsUpdated) {
                onSettingsUpdated(music.id, music.topmidia_settings, 'image');
            }

            await fetch(`/escritorio-virtual/topmidia/save-settings/${music.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken || '',
                },
                body: JSON.stringify(payloadData),
                keepalive: true,
            });
        } catch (_) {}
    };

    // Fechamento seguro do modal com flush de qualquer salvamento pendente
    const handleClose = () => {
        loadedMusicIdRef.current = null;
        loadedAssetsMusicIdRef.current = null;
        if (autoSaveTimerRef.current) {
            clearTimeout(autoSaveTimerRef.current);
            autoSaveTimerRef.current = null;
            flushSaveToDatabase(formatStates);
        }
        onClose();
    };

    // Dispara salvamento com debounce automático no Banco de Dados
    const triggerAutoSaveToDatabase = (mergedStates, delay = 800) => {
        if (!canEdit) return;
        setIsSaving(true);
        setSaveFeedback('Salvando no banco...');

        // Atualização imediata em memória do objeto da música e notificação do componente pai
        if (music) {
            music.topmidia_settings = {
                ...(music.topmidia_settings || {}),
                format_states: mergedStates,
                custom_title: customTitleRef.current !== undefined ? customTitleRef.current : customTitle,
                custom_subtitle: customSubtitleRef.current !== undefined ? customSubtitleRef.current : customSubtitle,
                updated_at: new Date().toISOString(),
            };
        }
        if (onSettingsUpdated) {
            onSettingsUpdated(music.id, music.topmidia_settings, 'image');
        }

        if (autoSaveTimerRef.current) {
            clearTimeout(autoSaveTimerRef.current);
        }

        autoSaveTimerRef.current = setTimeout(async () => {
            try {
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
                const adminHighlightId = baseHighlightIdRef.current || currentUser?.id;
                const adminHighlightName = baseHighlightNameRef.current || currentUser?.nome_artistico || currentUser?.name;

                const response = await fetch(`/escritorio-virtual/topmidia/save-settings/${music.id}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken || '',
                    },
                    body: JSON.stringify({
                        format_states: mergedStates,
                        custom_title: customTitleRef.current !== undefined ? customTitleRef.current : customTitle,
                        custom_subtitle: customSubtitleRef.current !== undefined ? customSubtitleRef.current : customSubtitle,
                        custom_themes: customThemesRef.current?.length ? customThemesRef.current : customThemes,
                        admin_highlight_id: adminHighlightId,
                        admin_highlight_name: adminHighlightName,
                    }),
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    setSaveFeedback('✓ Salvo no banco de dados');
                    if (data.topmidia) {
                        music.topmidia_settings = data.topmidia;
                        if (onSettingsUpdated) {
                            onSettingsUpdated(music.id, data.topmidia, 'image');
                        }
                    }

                    // Sincroniza em segundo plano as imagens 1:1 de compositores e as 4 resoluções exclusivas para Promoter
                    (async () => {
                        try {
                            const targets = [{ key: 'default', user: null }];
                            const seenKeys = new Set(['default']);
                            for (const comp of (composersList || [])) {
                                if (comp?.id && !seenKeys.has(String(comp.id))) {
                                    seenKeys.add(String(comp.id));
                                    targets.push({ key: String(comp.id), user: comp });
                                }
                            }
                            for (const target of targets) {
                                const blob = await renderTopMidia1x1ShareBlob(music, target.user, loadedImagesRef.current);
                                if (!blob) continue;
                                const fd = new FormData();
                                fd.append('image', blob, `topmidia_1x1_${music.id}_${target.key}.jpg`);
                                fd.append('composer_key', target.key);
                                await fetch(`/escritorio-virtual/topmidia/save-rendered-image/${music.id}`, {
                                    method: 'POST',
                                    headers: {
                                        'Accept': 'application/json',
                                        'X-CSRF-TOKEN': csrfToken || '',
                                    },
                                    body: fd,
                                });
                            }

                            await syncPromoterImagesToServer(music, loadedImagesRef.current, csrfToken);
                        } catch (_) {}
                    })();
                } else {
                    setSaveFeedback('✓ Salvo localmente');
                }
            } catch (err) {
                setSaveFeedback('✓ Salvo localmente');
            } finally {
                setIsSaving(false);
                setTimeout(() => setSaveFeedback(''), 3500);
            }
        }, delay);
    };

    // Sincroniza estado ativo com o dicionário de formatStates e com o cache local + banco
    const persistActiveState = (newValues = {}, applyToAllFormats = false) => {
        if (!canEdit) return;

        setFormatStates(prev => {
            const currentFormatState = prev[format] || getDefaultFormatState();
            const currentActive = {
                ...currentFormatState,
                positionTemplateId: newValues.positionTemplateId !== undefined ? newValues.positionTemplateId : positionTemplateId,
                position_template_id: newValues.positionTemplateId !== undefined ? newValues.positionTemplateId : positionTemplateId,
                position_template_version: 1,
                customPositions: newValues.customPositions !== undefined ? newValues.customPositions : (currentFormatState.customPositions || customPositions),
                titlePosition: newValues.titlePosition !== undefined ? newValues.titlePosition : titlePosition,
                titleScale: newValues.titleScale !== undefined ? newValues.titleScale : titleScale,
                secondaryScaleRatio: newValues.secondaryScaleRatio !== undefined ? newValues.secondaryScaleRatio : secondaryScaleRatio,
                composersScale: newValues.composersScale !== undefined ? newValues.composersScale : composersScale,
                showLogo: newValues.showLogo !== undefined ? newValues.showLogo : showLogo,
                logoAlign: newValues.logoAlign !== undefined ? newValues.logoAlign : logoAlign,
                filters: newValues.filters !== undefined ? newValues.filters : filters,
                bgZoom: newValues.bgZoom !== undefined ? newValues.bgZoom : bgZoom,
                bgPanX: newValues.bgPanX !== undefined ? newValues.bgPanX : bgPanX,
                bgPanY: newValues.bgPanY !== undefined ? newValues.bgPanY : bgPanY,
                theme: newValues.theme !== undefined ? newValues.theme : currentTheme,
                ...newValues,
            };

            const updated = {
                ...prev,
                [format]: currentActive,
                _saved_at: new Date().toISOString(),
            };

            // Vivacidade e iluminação da foto sincronizam em todas as 4 resoluções
            if (newValues.filters !== undefined || applyToAllFormats) {
                const targetF = newValues.filters !== undefined ? newValues.filters : filters;
                Object.keys(updated).forEach(fmt => {
                    updated[fmt] = {
                        ...updated[fmt],
                        filters: { ...targetF },
                    };
                });
            }

            if (typeof window !== 'undefined') {
                try {
                    localStorage.setItem(`topmidia_state_${music.id}`, JSON.stringify(updated));
                } catch (e) {}
            }

            triggerAutoSaveToDatabase(updated, 800);
            return updated;
        });
    };

    // Alternância de Formato preservando rigorosamente o estado e edições de cada resolução
    const handleFormatChange = (newFmt) => {
        if (newFmt === format) return;

        if (canEdit) {
            // Modo Edição: persiste o formato atual e auto-salva antes da troca
            const currentActive = {
                ...(formatStates[format] || getDefaultFormatState()),
                positionTemplateId,
                position_template_id: positionTemplateId,
                position_template_version: 1,
                customPositions,
                titlePosition,
                titleScale,
                secondaryScaleRatio,
                composersScale,
                showLogo,
                logoAlign,
                filters,
                bgZoom,
                bgPanX,
                bgPanY,
                theme: currentTheme,
            };

            const updatedStates = {
                ...formatStates,
                [format]: currentActive,
            };
            setFormatStates(updatedStates);
            try {
                localStorage.setItem(`topmidia_state_${music.id}`, JSON.stringify(updatedStates));
            } catch (e) {}

            triggerAutoSaveToDatabase(updatedStates, 400);

            // Carrega o estado exatamente salvo para a nova resolução sem sobrescrever com o template
            const targetState = updatedStates[newFmt] || getDefaultFormatState();
            setFormat(newFmt);
            const targetTmplId = targetState.positionTemplateId || targetState.position_template_id || positionTemplateId || 'classico';
            setPositionTemplateId(targetTmplId);

            let targetPositions = targetState.customPositions;
            let targetTitlePos = targetState.titlePosition;
            let targetTitleScale = targetState.titleScale;
            let targetSecRatio = targetState.secondaryScaleRatio;
            let targetCompScale = targetState.composersScale;
            let targetLogoAlign = targetState.logoAlign;

            // Apenas se a resolução de destino for completamente nova (sem posições e sem inicialização) é que usamos o template de fallback:
            if (typeof targetTmplId === 'string' && targetTmplId.startsWith('custom_') && (!targetPositions || Object.keys(targetPositions).length === 0)) {
                const customTmpl = getCustomTemplateById(targetTmplId);
                const applied = customTmpl ? applyCustomTemplateToFormat(customTmpl, newFmt, composersList) : null;
                if (applied) {
                    targetPositions = applied.customPositions ? { ...applied.customPositions } : {};
                    if (targetTitlePos === undefined) targetTitlePos = applied.titlePosition || 'top-left';
                    if (targetTitleScale === undefined) targetTitleScale = applied.titleScale !== undefined ? applied.titleScale : 1.0;
                    if (targetSecRatio === undefined) targetSecRatio = applied.secondaryScaleRatio !== undefined ? applied.secondaryScaleRatio : 0.60;
                    if (targetCompScale === undefined) targetCompScale = applied.composersScale !== undefined ? applied.composersScale : 1.0;
                    if (targetLogoAlign === undefined) targetLogoAlign = applied.logoAlign || 'right';
                }
            }

            // Preserva e aplica fielmente todas as configurações e edições salvas da resolução destino:
            setCustomPositions(targetPositions || {});
            setTitlePosition(targetTitlePos || 'top-left');
            setTitleScale(targetTitleScale !== undefined ? targetTitleScale : 1.0);
            setSecondaryScaleRatio(targetSecRatio !== undefined ? targetSecRatio : 0.60);
            setComposersScale(targetCompScale !== undefined ? targetCompScale : 1.0);
            setLogoAlign(targetLogoAlign || 'right');
            setShowLogo(targetState.showLogo !== undefined ? targetState.showLogo : true);

            // Garante que o novo formato mantenha a vivacidade ativa calibrada
            const targetFilters = hasCustomFilters(targetState.filters)
                ? targetState.filters
                : (hasCustomFilters(filters) ? filters : { ...DEFAULT_FILTERS });
            setFilters(targetFilters);

            setBgZoom(targetState.bgZoom !== undefined ? targetState.bgZoom : 1.0);
            setBgPanX(targetState.bgPanX !== undefined ? targetState.bgPanX : 0);
            setBgPanY(targetState.bgPanY !== undefined ? targetState.bgPanY : 0);
            const targetTheme = targetState.theme || currentTheme || THEME_PRESETS[0];
            setCurrentTheme(targetTheme);
            setCustomColorHex(targetTheme.primary || '#a855f7');
            setMagneticGuides([]);
        } else {
            // Modo Compositor (Apenas visualização e download):
            const targetState = formatStates[newFmt] || getDefaultFormatState();
            setFormat(newFmt);
            const targetTmplId = targetState.positionTemplateId || targetState.position_template_id || 'classico';
            setPositionTemplateId(targetTmplId);

            let targetPositions = targetState.customPositions;
            let targetTitlePos = targetState.titlePosition;
            let targetTitleScale = targetState.titleScale;
            let targetSecRatio = targetState.secondaryScaleRatio;
            let targetCompScale = targetState.composersScale;
            let targetLogoAlign = targetState.logoAlign;

            if (typeof targetTmplId === 'string' && targetTmplId.startsWith('custom_') && (!targetPositions || Object.keys(targetPositions).length === 0)) {
                const customTmpl = getCustomTemplateById(targetTmplId);
                const applied = customTmpl ? applyCustomTemplateToFormat(customTmpl, newFmt, composersList) : null;
                if (applied) {
                    targetPositions = applied.customPositions ? { ...applied.customPositions } : {};
                    if (targetTitlePos === undefined) targetTitlePos = applied.titlePosition || 'top-left';
                    if (targetTitleScale === undefined) targetTitleScale = applied.titleScale !== undefined ? applied.titleScale : 1.0;
                    if (targetSecRatio === undefined) targetSecRatio = applied.secondaryScaleRatio !== undefined ? applied.secondaryScaleRatio : 0.60;
                    if (targetCompScale === undefined) targetCompScale = applied.composersScale !== undefined ? applied.composersScale : 1.0;
                    if (targetLogoAlign === undefined) targetLogoAlign = applied.logoAlign || 'right';
                }
            }

            setCustomPositions(targetPositions || {});
            setTitlePosition(targetTitlePos || 'top-left');
            setTitleScale(targetTitleScale !== undefined ? targetTitleScale : 1.0);
            setSecondaryScaleRatio(targetSecRatio !== undefined ? targetSecRatio : 0.60);
            setComposersScale(targetCompScale !== undefined ? targetCompScale : 1.0);
            setLogoAlign(targetLogoAlign || 'right');
            setShowLogo(targetState.showLogo !== undefined ? targetState.showLogo : true);
            setFilters(targetState.filters || { ...DEFAULT_FILTERS });
            setBgZoom(targetState.bgZoom !== undefined ? targetState.bgZoom : 1.0);
            setBgPanX(targetState.bgPanX !== undefined ? targetState.bgPanX : 0);
            setBgPanY(targetState.bgPanY !== undefined ? targetState.bgPanY : 0);
            const t = targetState.theme || currentTheme || THEME_PRESETS[0];
            setCurrentTheme(t);
            setCustomColorHex(t.primary || '#a855f7');
            setMagneticGuides([]);
        }
    };

    // Seleção de Template de Posicionamento aplicando como base determinística para todos os 4 formatos
    const handleSelectTemplate = (tmplId) => {
        setPositionTemplateId(tmplId);

        const allFormats = ['1:1', '4:5', '9:16', '16:9'];
        const updatedStates = { ...formatStates };

        if (typeof tmplId === 'string' && tmplId.startsWith('custom_')) {
            const customTmpl = getCustomTemplateById(tmplId);
            if (customTmpl) {
                allFormats.forEach(fmt => {
                    const appliedFmt = applyCustomTemplateToFormat(customTmpl, fmt, composersList);
                    const prevFmtState = updatedStates[fmt] || getDefaultFormatState();
                    if (appliedFmt) {
                        updatedStates[fmt] = {
                            ...prevFmtState,
                            positionTemplateId: tmplId,
                            position_template_id: tmplId,
                            position_template_version: 1,
                            customPositions: appliedFmt.customPositions ? { ...appliedFmt.customPositions } : {},
                            titlePosition: appliedFmt.titlePosition || 'top-left',
                            titleScale: appliedFmt.titleScale !== undefined ? appliedFmt.titleScale : 1.0,
                            composersScale: appliedFmt.composersScale !== undefined ? appliedFmt.composersScale : 1.0,
                            secondaryScaleRatio: appliedFmt.secondaryScaleRatio !== undefined ? appliedFmt.secondaryScaleRatio : 0.60,
                            logoAlign: appliedFmt.logoAlign || 'right',
                        };
                    } else {
                        updatedStates[fmt] = {
                            ...prevFmtState,
                            positionTemplateId: tmplId,
                            position_template_id: tmplId,
                            position_template_version: 1,
                            customPositions: {},
                        };
                    }
                });

                updatedStates._saved_at = new Date().toISOString();
                setFormatStates(updatedStates);

                // Aplica imediatamente para o formato ativo na tela
                const currentApplied = updatedStates[format] || getDefaultFormatState();
                setCustomPositions(currentApplied.customPositions ? { ...currentApplied.customPositions } : {});
                setTitlePosition(currentApplied.titlePosition || 'top-left');
                setTitleScale(currentApplied.titleScale !== undefined ? currentApplied.titleScale : 1.0);
                setComposersScale(currentApplied.composersScale !== undefined ? currentApplied.composersScale : 1.0);
                setSecondaryScaleRatio(currentApplied.secondaryScaleRatio !== undefined ? currentApplied.secondaryScaleRatio : 0.60);
                setLogoAlign(currentApplied.logoAlign || 'right');

                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem(`topmidia_state_${music.id}`, JSON.stringify(updatedStates));
                    } catch (e) {}
                }
                triggerAutoSaveToDatabase(updatedStates, 400);
                return;
            }
        }

        // Se for template padrão do sistema (classico, cinema, central, destaque, grade)
        allFormats.forEach(fmt => {
            const prevFmtState = updatedStates[fmt] || getDefaultFormatState();
            updatedStates[fmt] = {
                ...prevFmtState,
                positionTemplateId: tmplId,
                position_template_id: tmplId,
                position_template_version: 1,
                customPositions: {},
            };
        });

        updatedStates._saved_at = new Date().toISOString();
        setFormatStates(updatedStates);
        setCustomPositions({});
        if (typeof window !== 'undefined') {
            try {
                localStorage.setItem(`topmidia_state_${music.id}`, JSON.stringify(updatedStates));
            } catch (e) {}
        }
        triggerAutoSaveToDatabase(updatedStates, 400);
    };

    // Restaura coordenadas automáticas do template do formato atual
    const handleResetPositions = () => {
        if (typeof positionTemplateId === 'string' && positionTemplateId.startsWith('custom_')) {
            const customTmpl = getCustomTemplateById(positionTemplateId);
            const applied = customTmpl ? applyCustomTemplateToFormat(customTmpl, format, composersList) : null;
            if (applied) {
                const newPos = applied.customPositions ? { ...applied.customPositions } : {};
                const newTitlePos = applied.titlePosition || 'top-left';
                const newTitleScale = applied.titleScale !== undefined ? applied.titleScale : 1.0;
                const newCompScale = applied.composersScale !== undefined ? applied.composersScale : 1.0;
                const newSecScale = applied.secondaryScaleRatio !== undefined ? applied.secondaryScaleRatio : 0.60;
                const newLogoAlign = applied.logoAlign || 'right';

                setCustomPositions(newPos);
                setTitlePosition(newTitlePos);
                setTitleScale(newTitleScale);
                setComposersScale(newCompScale);
                setSecondaryScaleRatio(newSecScale);
                setLogoAlign(newLogoAlign);
                setMagneticGuides([]);

                persistActiveState({
                    customPositions: newPos,
                    titlePosition: newTitlePos,
                    titleScale: newTitleScale,
                    composersScale: newCompScale,
                    secondaryScaleRatio: newSecScale,
                    logoAlign: newLogoAlign,
                });
                return;
            }
        }

        setCustomPositions({});
        setMagneticGuides([]);
        persistActiveState({ customPositions: {} });
    };

    // Atualização de filtro individual sincronizada para toda a obra
    const handleFilterChange = (filterKey, value) => {
        const nextFilters = {
            ...filters,
            [filterKey]: Number(value),
        };
        setFilters(nextFilters);
        persistActiveState({ filters: nextFilters }, true);
    };

    // Reset de todos os 7 filtros sincronizado
    const handleResetFilters = () => {
        setFilters({ ...DEFAULT_FILTERS });
        persistActiveState({ filters: { ...DEFAULT_FILTERS } }, true);
    };

    // Drag & Drop Handlers com Snapping Magnético Center-to-Center
    const getCanvasCoords = (e) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const normFmt = normalizeFormat(format);
        const conf = FORMAT_CONFIGS[normFmt] || FORMAT_CONFIGS['1:1'];
        return {
            x: ((clientX - rect.left) / rect.width) * conf.width,
            y: ((clientY - rect.top) / rect.height) * conf.height,
        };
    };

    // Detecção Precisa de Clique e Hover com Prioridade Máxima na Logomarca e Avatares
    const findHitElement = (boxes, x, y) => {
        if (!boxes || boxes.length === 0) return null;

        // 1. Prioridade Absoluta: Logomarca (Camada Superior - nada fica por cima)
        const logoBox = boxes.find(b => b.type === 'logo' || b.id === 'logo');
        if (logoBox && x >= logoBox.x && x <= logoBox.x + logoBox.width && y >= logoBox.y && y <= logoBox.y + logoBox.height) {
            return logoBox;
        }

        // 2. Círculos dos Compositores (Avatar)
        // Usa distância euclidiana radial com tolerância de 16px ao redor da borda da pincelada
        const composerCircleHits = [];
        boxes.forEach(b => {
            if (b.type === 'composer' && b.cx !== undefined && b.cy !== undefined && b.radius) {
                const dist = Math.hypot(x - b.cx, y - b.cy);
                if (dist <= b.radius + 16) {
                    composerCircleHits.push({ box: b, dist });
                }
            }
        });

        if (composerCircleHits.length > 0) {
            // Em caso de proximidade extrema, o centro mais próximo do ponteiro tem prioridade 100%
            composerCircleHits.sort((a, b) => a.dist - b.dist);
            return composerCircleHits[0].box;
        }

        // 3. Labels dos Compositores (Nome e Pill Badge de URL)
        const composerLabelHits = [];
        boxes.forEach(b => {
            if (b.type === 'composer') {
                const pillW = b.pillWidth || (b.radius * 2);
                const halfPill = pillW / 2;
                const inLabelX = x >= b.cx - halfPill && x <= b.cx + halfPill;
                const inLabelY = y >= b.cy + b.radius && y <= b.y + b.height;
                if (inLabelX && inLabelY) {
                    const dist = Math.hypot(x - b.cx, y - b.cy);
                    composerLabelHits.push({ box: b, dist });
                }
            }
        });

        if (composerLabelHits.length > 0) {
            composerLabelHits.sort((a, b) => a.dist - b.dist);
            return composerLabelHits[0].box;
        }

        // 4. Terceira Prioridade: Outros elementos (Título)
        for (let i = boxes.length - 1; i >= 0; i--) {
            const b = boxes[i];
            if (b.type !== 'composer' && b.type !== 'logo' && b.id !== 'logo') {
                if (x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) {
                    return b;
                }
            }
        }

        return null;
    };

    const handlePointerDown = (e) => {
        if (!canEdit) return; // Apenas admin ou compositor em edição pode arrastar e reposicionar
        const { x, y } = getCanvasCoords(e);
        const boxes = boundingBoxesRef.current || [];
        const hit = findHitElement(boxes, x, y);
        if (hit) {
            dragStateRef.current = {
                box: hit,
                startX: x,
                startY: y,
                origElemX: hit.cx !== undefined ? hit.cx : hit.x,
                origElemY: hit.cy !== undefined ? hit.cy : hit.y,
            };
            setIsDragging(true);
        } else {
            // Fundo estático: não inicia arrasto livre da imagem de fundo
            dragStateRef.current = null;
        }
    };

    const handlePointerMove = (e) => {
        if (!canEdit) return;
        const { x, y } = getCanvasCoords(e);
        const canvas = canvasRef.current;

        if (!dragStateRef.current) {
            const boxes = boundingBoxesRef.current || [];
            const hit = findHitElement(boxes, x, y);
            if (canvas) canvas.style.cursor = hit ? 'grab' : 'default';
            return;
        }

        if (canvas) canvas.style.cursor = 'grabbing';

        const { box, startX, startY } = dragStateRef.current;
        const dx = x - startX;
        const dy = y - startY;

        const normFmt = normalizeFormat(format);
        const conf = FORMAT_CONFIGS[normFmt] || FORMAT_CONFIGS['1:1'];
        const cWidth = conf.width;
        const cHeight = conf.height;

        const { origElemX, origElemY } = dragStateRef.current;
        let targetX = origElemX + dx;
        let targetY = origElemY + dy;

        const guides = [];
        const isLandscape = cWidth > cHeight;
        const logoRatio = isLandscape ? (0.30 * 0.75) : 0.30;

        // Se estiver arrastando a LOGO: movimentação livre pelo Canvas com assistência magnética
        if (box.type === 'logo') {
            const logoW = box.width || (cWidth * logoRatio);
            const logoH = box.height || (logoW * 0.16);

            const snapThreshold = 18;
            const boxCenterX = targetX + logoW / 2;
            const boxCenterY = targetY + logoH / 2;

            if (Math.abs(boxCenterX - cWidth / 2) <= snapThreshold) {
                targetX = (cWidth - logoW) / 2;
                guides.push({ type: 'vertical', x: cWidth / 2 });
            }
            if (Math.abs(boxCenterY - cHeight / 2) <= snapThreshold) {
                targetY = (cHeight - logoH) / 2;
                guides.push({ type: 'horizontal', y: cHeight / 2 });
            }
        } else {
            // ATRAÇÃO MAGNÉTICA CENTER-TO-CENTER (Horizontal e Vertical)
            const boxW = box.width || 200;
            const boxH = box.height || 100;
            const boxCenterX = box.cx !== undefined ? targetX : (targetX + boxW / 2);
            const boxCenterY = box.cy !== undefined ? targetY : (targetY + boxH / 2);

            const snapThreshold = 18; // Tolerância magnética de 18px

            // Alvos de Snapping no Eixo X (Linha Guia Vertical)
            const snapTargetsX = [
                { x: cWidth / 2, id: 'canvas_center_x' }
            ];
            (boundingBoxesRef.current || []).forEach(other => {
                if (other.id !== box.id) {
                    const oCenterX = other.cx !== undefined ? other.cx : (other.x + other.width / 2);
                    snapTargetsX.push({ x: oCenterX, id: other.id });
                }
            });

            let bestTargetX = null;
            let minDiffX = snapThreshold + 1;
            for (const target of snapTargetsX) {
                const diff = Math.abs(boxCenterX - target.x);
                if (diff <= snapThreshold && diff < minDiffX) {
                    minDiffX = diff;
                    bestTargetX = target.x;
                }
            }

            if (bestTargetX !== null) {
                if (box.cx !== undefined) {
                    targetX = bestTargetX;
                } else {
                    targetX = bestTargetX - boxW / 2;
                }
                guides.push({ type: 'vertical', x: bestTargetX });
            }

            // Alvos de Snapping no Eixo Y (Linha Guia Horizontal)
            const snapTargetsY = [
                { y: cHeight / 2, id: 'canvas_center_y' }
            ];
            (boundingBoxesRef.current || []).forEach(other => {
                if (other.id !== box.id) {
                    const oCenterY = other.cy !== undefined ? other.cy : (other.y + other.height / 2);
                    snapTargetsY.push({ y: oCenterY, id: other.id });
                }
            });

            let bestTargetY = null;
            let minDiffY = snapThreshold + 1;
            for (const target of snapTargetsY) {
                const diff = Math.abs(boxCenterY - target.y);
                if (diff <= snapThreshold && diff < minDiffY) {
                    minDiffY = diff;
                    bestTargetY = target.y;
                }
            }

            if (bestTargetY !== null) {
                if (box.cy !== undefined) {
                    targetY = bestTargetY;
                } else {
                    targetY = bestTargetY - boxH / 2;
                }
                guides.push({ type: 'horizontal', y: bestTargetY });
            }
        }

        // BOUNDARY CLAMPING RIGOROSO: Nenhum elemento pode ser arrastado para fora da área da imagem
        if (box.type === 'composer') {
            const compRadius = box.radius || 120;
            const compWidth = box.width || (compRadius + 18) * 2;
            const compHeight = box.height || 260;
            const minCx = Math.max(compRadius + 10, compWidth / 2);
            const maxCx = cWidth - minCx;
            const minCy = compRadius + 15;
            const maxCy = cHeight - (compHeight - compRadius - 15);
            targetX = Math.max(minCx, Math.min(maxCx, targetX));
            targetY = Math.max(minCy, Math.min(maxCy, targetY));
        } else if (box.type === 'title') {
            const titleW = box.width || (cWidth * 0.50);
            const titleH = box.height || 180;
            targetX = Math.max(0, Math.min(cWidth - titleW, targetX));
            targetY = Math.max(0, Math.min(cHeight - titleH, targetY));
        } else if (box.type === 'logo') {
            const logoW = box.width || (cWidth * logoRatio);
            const logoH = box.height || (logoW * 0.16);
            targetX = Math.max(0, Math.min(cWidth - logoW, targetX));
            targetY = Math.max(0, Math.min(cHeight - logoH, targetY));
        }

        setMagneticGuides(guides);
        const roundedPos = { x: Math.round(targetX), y: Math.round(targetY) };
        const updatedPositions = { ...customPositions };

        if (box.type === 'composer') {
            const slotKey = box.slotKey || `slot_${box.slotIndex !== undefined ? box.slotIndex : 0}`;
            updatedPositions[slotKey] = roundedPos;
            // Remove chaves legadas de IDs ou nomes para impedir vazamento de coordenadas entre slots
            if (box.composerId && updatedPositions[box.composerId]) {
                delete updatedPositions[box.composerId];
            }
            if (box.id && box.id !== slotKey && updatedPositions[box.id]) {
                delete updatedPositions[box.id];
            }
        } else {
            updatedPositions[box.id] = roundedPos;
        }

        setCustomPositions(updatedPositions);
        persistActiveState({ customPositions: updatedPositions });
    };

    const handlePointerUp = () => {
        dragStateRef.current = null;
        setIsDragging(false);
        setMagneticGuides([]);
        if (canvasRef.current) canvasRef.current.style.cursor = 'default';
    };

    // Alterna o alinhamento da logo
    const handleLogoAlignChange = (alignment) => {
        setLogoAlign(alignment);
        if (alignment === 'left' && titlePosition === 'top-left') {
            setTitlePosition('top-right');
        } else if (alignment === 'right' && titlePosition === 'top-right') {
            setTitlePosition('top-left');
        }
        const updated = { ...customPositions };
        delete updated.logo;
        delete updated.title;
        setCustomPositions(updated);
        persistActiveState({ logoAlign: alignment, customPositions: updated });
    };

    // Alterna o posicionamento do título
    const handleTitlePositionChange = (newPos) => {
        setTitlePosition(newPos);
        if (newPos === 'top-left' && logoAlign === 'left') {
            setLogoAlign('right');
        } else if (newPos === 'top-right' && logoAlign === 'right') {
            setLogoAlign('left');
        }
        const updated = { ...customPositions };
        delete updated.title;
        setCustomPositions(updated);
        persistActiveState({ titlePosition: newPos, customPositions: updated });
    };

    // Alterna o destaque visual dos compositores
    const handleSetHighlight = (comp) => {
        if (!canEdit) return;
        setViewAsPromoter(false);
        setComposersList(prev => prev.map(c => ({
            ...c,
            is_current_user: isSameComposer(c, comp),
        })));
    };

    // Gera e salva as 4 resoluções exclusivas para Promoter (apenas logomarca da plataforma e nome da música)
    const handleGeneratePromoterImages = async () => {
        if (!isAdmin || isGeneratingPromoterImages) return;
        setIsGeneratingPromoterImages(true);
        try {
            // Garante que os ajustes atuais do formato ativo estejam refletidos em music.topmidia_settings
            const activeSnapshot = {
                ...(formatStates[format] || getDefaultFormatState()),
                positionTemplateId,
                position_template_id: positionTemplateId,
                position_template_version: 1,
                customPositions,
                titlePosition,
                titleScale,
                secondaryScaleRatio,
                composersScale,
                showLogo,
                logoAlign,
                filters,
                bgZoom,
                bgPanX,
                bgPanY,
                theme: currentTheme,
            };
            const mergedStates = {
                ...formatStates,
                [format]: activeSnapshot,
                _saved_at: new Date().toISOString(),
            };
            setFormatStates(mergedStates);
            await flushSaveToDatabase(mergedStates);

            const targetMusic = {
                ...music,
                topmidia_settings: {
                    ...(music.topmidia_settings || {}),
                    format_states: mergedStates,
                    custom_title: customTitleRef.current !== undefined ? customTitleRef.current : customTitle,
                    custom_subtitle: customSubtitleRef.current !== undefined ? customSubtitleRef.current : customSubtitle,
                },
            };

            const res = await syncPromoterImagesToServer(targetMusic, loadedImagesRef.current);
            if (!res?.success) {
                throw new Error(res?.error || 'Não foi possível salvar as imagens exclusivas para Promoter.');
            }

            showSystemAlert({
                title: 'Imagens para Promoter Geradas!',
                text: 'Todas as 4 resoluções (1:1, 4:5, 9:16 e 16:9) contendo apenas a logomarca da plataforma e o nome da música foram geradas e salvas com sucesso (incluindo a arte 1:1 usada automaticamente nas campanhas dos promoters).',
                icon: 'success',
                timer: 3500,
            });
        } catch (err) {
            console.error('[TopMidia] Erro ao gerar imagens para promoter:', err);
            showSystemAlert({
                title: 'Erro ao Gerar Imagens Promoter',
                text: err?.message || 'Não foi possível gerar as imagens exclusivas para Promoter. Tente novamente.',
                icon: 'error',
            });
        } finally {
            setIsGeneratingPromoterImages(false);
        }
    };

    // Salva estado e faz download imediato da imagem gerada no formato atual
    const handleDownload = async () => {
        if (canEdit && !isAdmin) {
            const hasCred = await checkToolCredits({
                toolSlug: 'topmidia',
                requiredCredits: 1,
                toolName: 'TopMídia — Imagens',
                user: currentUser,
            });
            if (!hasCred) return;
        }

        setIsDownloading(true);
        try {
            if (canEdit) {
                persistActiveState({
                    customPositions,
                    titlePosition,
                    titleScale,
                    secondaryScaleRatio,
                    composersScale,
                    showLogo,
                    logoAlign,
                    filters,
                    bgZoom,
                    bgPanX,
                    bgPanY,
                    theme: currentTheme,
                });
            }

            const canvas = canvasRef.current;
            if (!canvas) throw new Error('Canvas indisponível para exportação.');

            const normFmt = normalizeFormat(format);
            const fmtName = normFmt.replace(':', 'x');
            const sanitizedTitle = (customTitle || music.title || 'musica')
                .toLowerCase()
                .replace(/[^a-z0-9]/gi, '_');
            const fileName = isPromoterPreview
                ? `${sanitizedTitle}_promoter_${fmtName}.png`
                : `${sanitizedTitle}_${fmtName}.png`;

            const blob = await new Promise((resolve) => {
                if (typeof canvas.toBlob === 'function') {
                    canvas.toBlob(resolve, 'image/png');
                } else {
                    resolve(null);
                }
            });

            if (!blob) throw new Error('Falha ao gerar blob de imagem.');

            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = blobUrl;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(blobUrl);
            }, 10000);
        } catch (err) {
            console.error('[TopMidia] Erro no download:', err);
            showSystemAlert({
                title: 'Erro no Download',
                text: 'Não foi possível realizar o download da imagem. Tente novamente.',
                icon: 'error'
            });
        } finally {
            setIsDownloading(false);
        }
    };

    // Baixa todos os 4 formatos sequencialmente renderizados em background offscreen (SEM zip)
    const handleDownloadAll = async () => {
        if (isDownloadingAll) return;

        if (canEdit && !isAdmin) {
            const hasCred = await checkToolCredits({
                toolSlug: 'topmidia',
                requiredCredits: 1,
                toolName: 'TopMídia — Imagens',
                user: currentUser,
            });
            if (!hasCred) return;
        }

        setIsDownloadingAll(true);

        const sanitizedTitle = (customTitle || music.title || 'musica')
            .toLowerCase()
            .replace(/[^a-z0-9]/gi, '_');

        const allFormats = ['1:1', '4:5', '9:16', '16:9'];
        const offscreenCanvas = document.createElement('canvas');

        try {
            for (let i = 0; i < allFormats.length; i++) {
                const fmt = allFormats[i];
                setDownloadAllProgress({ current: i + 1, total: allFormats.length, format: fmt });

                const fmtState = (fmt === format)
                    ? {
                        positionTemplateId,
                        customPositions,
                        titlePosition,
                        titleScale,
                        secondaryScaleRatio,
                        composersScale,
                        showLogo,
                        logoAlign,
                        filters,
                        bgZoom,
                        bgPanX,
                        bgPanY,
                        theme: currentTheme,
                    }
                    : (formatStates[fmt] || getDefaultFormatState());

                await renderTopMidiaCanvas(offscreenCanvas, {
                    music,
                    format: fmt,
                    templateId: fmtState.positionTemplateId || fmtState.position_template_id || positionTemplateId,
                    titlePosition: fmtState.titlePosition || 'top-left',
                    titleScale: fmtState.titleScale !== undefined ? fmtState.titleScale : 1.0,
                    subtitleText: isPromoterPreview ? '' : customSubtitle,
                    customTitle,
                    composers: isPromoterPreview ? [] : composersList,
                    secondaryScaleRatio: fmtState.secondaryScaleRatio !== undefined ? fmtState.secondaryScaleRatio : 0.60,
                    composersScale: fmtState.composersScale !== undefined ? fmtState.composersScale : 1.0,
                    showLogo: isPromoterPreview ? true : (fmtState.showLogo !== undefined ? fmtState.showLogo : true),
                    logoAlign: fmtState.logoAlign || 'right',
                    filters: fmtState.filters || { ...DEFAULT_FILTERS },
                    bgZoom: fmtState.bgZoom !== undefined ? fmtState.bgZoom : 1.0,
                    bgPanX: fmtState.bgPanX !== undefined ? fmtState.bgPanX : 0,
                    bgPanY: fmtState.bgPanY !== undefined ? fmtState.bgPanY : 0,
                    theme: fmtState.theme || currentTheme,
                    coverImageObj: loadedImagesRef.current.cover,
                    composerImageObjs: isPromoterPreview ? {} : loadedImagesRef.current.composers,
                    logoImageObj: loadedImagesRef.current.logo,
                    customPositions: fmtState.customPositions || {},
                    magneticGuides: [],
                    baseHighlightId: isPromoterPreview ? null : baseHighlightIdRef.current,
                    baseHighlightName: isPromoterPreview ? null : baseHighlightNameRef.current,
                    isPromoter: isPromoterPreview,
                });

                const fmtName = fmt.replace(':', 'x');
                const fileName = isPromoterPreview
                    ? `${sanitizedTitle}_promoter_${fmtName}.png`
                    : `${sanitizedTitle}_${fmtName}.png`;

                const blob = await new Promise((resolve) => {
                    if (typeof offscreenCanvas.toBlob === 'function') {
                        offscreenCanvas.toBlob(resolve, 'image/png');
                    } else {
                        resolve(null);
                    }
                });

                const link = document.createElement('a');
                link.download = fileName;
                if (blob) {
                    const url = URL.createObjectURL(blob);
                    link.href = url;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    setTimeout(() => URL.revokeObjectURL(url), 5000);
                } else {
                    link.href = offscreenCanvas.toDataURL('image/png');
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                }

                // Pausa de 600ms para o navegador acionar o download sem bloquear por múltiplos downloads
                if (i < allFormats.length - 1) {
                    await new Promise(r => setTimeout(r, 600));
                }
            }

            showSystemAlert({
                title: 'Downloads Concluídos!',
                text: 'Todas as 4 resoluções de imagens foram baixadas com sucesso!',
                icon: 'success',
                timer: 3000,
            });
        } catch (err) {
            console.error('Erro ao baixar todas as resoluções:', err);
            showSystemAlert({
                title: 'Aviso de Download',
                text: 'Houve uma instabilidade ao baixar em lote. Você também pode baixar formato a formato.',
                icon: 'warning',
            });
        } finally {
            setIsDownloadingAll(false);
            setDownloadAllProgress(null);
        }
    };

    const currentConfig = FORMAT_CONFIGS[normalizeFormat(format)] || FORMAT_CONFIGS['1:1'];
    const activeHighlightComposer = composersList.find(c => c.is_current_user) || composersList[0];

    const modalContent = (
        <div className="fixed inset-0 z-[99999] overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
            <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
                
                {/* Header do Modal */}
                <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 flex-shrink-0">
                            <i className="fas fa-photo-film text-white text-lg"></i>
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                                    TopMídia Studio
                                </span>
                                {isPromoterOnly ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                                        <i className="fas fa-bullhorn text-[9px]"></i>
                                        Modo Promoter
                                    </span>
                                ) : isAdmin ? (
                                    <>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                            Modo Administrador
                                        </span>
                                        {viewAsPromoter && (
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                                                <i className="fas fa-bullhorn text-[9px]"></i>
                                                Prévia Promoter
                                            </span>
                                        )}
                                    </>
                                ) : canEdit ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                        Editor de Mídia
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                        Minha Mídia Personalizada
                                    </span>
                                )}
                                <span className="text-xs text-slate-400 font-medium truncate max-w-[180px] sm:max-w-xs">
                                    {music.title}
                                </span>
                            </div>
                            <h2 className="text-lg font-black text-white mt-0.5">
                                {isPromoterPreview ? 'Imagens Promocionais para Promoter' : 'Gerador de Mídias Sociais'}
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Indicador de Status do Auto-Save */}
                        {canEdit && (
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-900/80 border border-slate-700/60 shadow-inner">
                                {isSaving ? (
                                    <>
                                        <i className="fas fa-circle-notch fa-spin text-indigo-400 text-[11px]"></i>
                                        <span className="text-indigo-300 font-medium text-[11px]">Salvando no banco...</span>
                                    </>
                                ) : saveFeedback ? (
                                    <>
                                        <i className="fas fa-check text-emerald-400 text-[11px]"></i>
                                        <span className="text-emerald-400 font-medium text-[11px]">{saveFeedback}</span>
                                    </>
                                ) : (
                                    <>
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)] animate-pulse"></span>
                                        <span className="text-slate-400 text-[11px] font-medium hidden sm:inline">Auto-save ativo</span>
                                        <span className="text-slate-400 text-[11px] font-medium sm:hidden">Salvo</span>
                                    </>
                                )}
                            </div>
                        )}
                        <button
                            onClick={handleClose}
                            className="w-9 h-9 rounded-full bg-slate-800/60 hover:bg-slate-700/80 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                            title="Fechar modal"
                        >
                            <i className="fas fa-times"></i>
                        </button>
                    </div>
                </div>

                {/* Banner de Orientação */}
                <div className={`border-b px-6 py-2.5 flex items-center justify-between gap-3 flex-shrink-0 ${
                    isPromoterPreview
                        ? 'bg-gradient-to-r from-amber-900/40 via-orange-900/30 to-amber-900/40 border-amber-500/30 text-amber-200'
                        : 'bg-gradient-to-r from-indigo-900/50 via-purple-900/30 to-indigo-900/50 border-indigo-500/20 text-indigo-200'
                }`}>
                    <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                        <i className={`fas ${isPromoterPreview ? 'fa-bullhorn text-amber-400' : 'fa-sparkles text-amber-400 animate-pulse'} text-base flex-shrink-0`}></i>
                        <p className="font-semibold tracking-wide">
                            {isPromoterPreview
                                ? 'Versão exclusiva para Promoters: exibe apenas a logomarca da plataforma e o nome da música (sem fotos ou URLs de compositores).'
                                : canEdit
                                    ? 'Personalize template, enquadramento, cores e tipografia da sua arte. Suas alterações são salvas automaticamente.'
                                    : `Você (${activeHighlightComposer?.name || 'Compositor'}) está em destaque nesta arte. Escolha o formato e baixe em alta resolução.`}
                        </p>
                    </div>
                </div>

                {/* Conteúdo Principal: Coluna Esquerda com Rolagem Própria e Coluna Direita TRAVADA no Preview */}
                <div className="p-4 sm:p-6 overflow-hidden flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
                    
                    {/* Coluna Esquerda: Controles (5 colunas com rolagem independente) */}
                    <div className="lg:col-span-5 flex flex-col justify-between overflow-y-auto max-h-[calc(95vh-140px)] pr-2 sm:pr-3 space-y-5 custom-scrollbar">
                        <div className="space-y-4">
                            
                            {/* Seleção dos 4 Formatos Obrigatórios */}
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-indigo-300 mb-2">
                                    Formato da Mídia:
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { id: '1:1', label: '1:1 Feed', sub: '1080 x 1080' },
                                        { id: '4:5', label: '4:5 Retrato', sub: '1080 x 1350' },
                                        { id: '9:16', label: '9:16 Story/Reels', sub: '1080 x 1920' },
                                        { id: '16:9', label: '16:9 Paisagem', sub: '1920 x 1080' },
                                    ].map((fmtOption) => {
                                        const isSelected = format === fmtOption.id;
                                        return (
                                            <button
                                                key={fmtOption.id}
                                                type="button"
                                                onClick={() => handleFormatChange(fmtOption.id)}
                                                className={`p-2.5 rounded-2xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-lg shadow-indigo-500/15 ring-2 ring-indigo-500/50'
                                                        : 'bg-slate-800/50 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                                                }`}
                                            >
                                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                                                    isSelected ? 'bg-indigo-500 text-white shadow-md' : 'bg-slate-700 text-slate-300'
                                                }`}>
                                                    {fmtOption.id === '1:1' && <i className="fas fa-square text-xs"></i>}
                                                    {fmtOption.id === '4:5' && (
                                                        <span className="w-3 h-[15px] rounded-[2.5px] bg-current inline-block shadow-2xs" />
                                                    )}
                                                    {fmtOption.id === '9:16' && <i className="fas fa-mobile-screen text-xs"></i>}
                                                    {fmtOption.id === '16:9' && (
                                                        <span className="w-4 h-[9px] rounded-[2px] bg-current inline-block shadow-2xs" />
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs truncate">{fmtOption.label}</div>
                                                    <div className="text-[10px] text-slate-400 truncate">{fmtOption.sub}</div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Template de Posicionamento Compartilhado */}
                            {canEdit && (
                                <TemplateSelector
                                    activeTemplateId={positionTemplateId}
                                    onSelectTemplate={handleSelectTemplate}
                                    hasCustomOverrides={Object.keys(customPositions).length > 0}
                                    onResetPositions={handleResetPositions}
                                    isCustomizing={isCustomizing}
                                    onToggleCustomizing={() => setIsCustomizing(prev => !prev)}
                                    validation={validationResult}
                                    totalComposers={composersList.length}
                                    type="image"
                                    format={format}
                                    onOpenDraftModal={() => setShowDraftModal(true)}
                                    isOpen={openSection === 'template'}
                                    onToggle={() => toggleSection('template')}
                                />
                            )}

                            {/* MODO SOMENTE DOWNLOAD: Mensagem e Card de Destaque Próprio (quando já gerado) */}
                            {!canEdit && (
                                <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-4 space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                                        <i className="fas fa-circle-check text-emerald-400"></i>
                                        <span>Você está posicionado no destaque principal</span>
                                    </div>
                                    <p className="text-xs text-slate-300 leading-relaxed">
                                        Esta arte foi personalizada automaticamente para você com sua foto em evidência e seus parceiros de composição organizados harmonicamente.
                                    </p>
                                    <div className="text-[11px] text-slate-400">
                                        Alterne entre os 4 formatos acima e baixe suas imagens em ultra-alta definição (2x Super-Sampling) prontas para suas redes sociais.
                                    </div>
                                </div>
                            )}

                            {/* MODO EDITOR: Controles Avançados em Accordion (apenas 1 aberto por vez) */}
                            {canEdit && (
                                <>
                                    {/* 1. Controle de Zoom e Enquadramento da Imagem de Fundo */}
                                    <AccordionSection
                                        id="bgZoomPan"
                                        title="Enquadramento e Zoom do Fundo"
                                        icon="fa-magnifying-glass-plus"
                                        iconColor="text-indigo-400"
                                        accentColor="indigo"
                                        badge={`${Math.round(bgZoom * 100)}%`}
                                        isOpen={openSection === 'bgZoomPan'}
                                        onToggle={toggleSection}
                                        headerRight={
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setBgZoom(1.0);
                                                    setBgPanX(0);
                                                    setBgPanY(0);
                                                    persistActiveState({ bgZoom: 1.0, bgPanX: 0, bgPanY: 0 });
                                                }}
                                                className="text-[10px] text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer px-2 py-0.5 rounded-lg bg-slate-800/80 border border-slate-700/50"
                                                title="Centralizar enquadramento e redefinir zoom para 100%"
                                            >
                                                Centralizar
                                            </button>
                                        }
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                                <span>Zoom da Foto de Fundo:</span>
                                                <span className="text-indigo-400 font-mono font-bold">{Math.round(bgZoom * 100)}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="1.00"
                                                max="3.00"
                                                step="0.05"
                                                value={bgZoom}
                                                onChange={(e) => {
                                                    const val = parseFloat(e.target.value);
                                                    setBgZoom(val);
                                                    persistActiveState({ bgZoom: val });
                                                }}
                                                className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                            />
                                            <div className="flex justify-between text-[9px] text-slate-500 font-mono px-0.5">
                                                <span>100% (Padrão)</span>
                                                <span>200%</span>
                                                <span>300%</span>
                                            </div>
                                        </div>

                                        {/* Posição Horizontal (X) */}
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                                <span>Posição Horizontal (X):</span>
                                                <span className="text-indigo-400 font-mono font-bold">
                                                    {bgPanX === 0 ? 'Centro' : `${Math.round(bgPanX * 100)}%`}
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min="-1.00"
                                                max="1.00"
                                                step="0.02"
                                                value={bgPanX}
                                                onChange={(e) => {
                                                    const val = parseFloat(e.target.value);
                                                    setBgPanX(val);
                                                    persistActiveState({ bgPanX: val });
                                                }}
                                                className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                            />
                                            <div className="flex justify-between text-[9px] text-slate-500 font-mono px-0.5">
                                                <span>Esquerda (-100%)</span>
                                                <span>Centro</span>
                                                <span>Direita (+100%)</span>
                                            </div>
                                        </div>

                                        {/* Posição Vertical (Y) */}
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                                <span>Posição Vertical (Y):</span>
                                                <span className="text-indigo-400 font-mono font-bold">
                                                    {bgPanY === 0 ? 'Centro' : `${Math.round(bgPanY * 100)}%`}
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min="-1.00"
                                                max="1.00"
                                                step="0.02"
                                                value={bgPanY}
                                                onChange={(e) => {
                                                    const val = parseFloat(e.target.value);
                                                    setBgPanY(val);
                                                    persistActiveState({ bgPanY: val });
                                                }}
                                                className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                            />
                                            <div className="flex justify-between text-[9px] text-slate-500 font-mono px-0.5">
                                                <span>Cima (-100%)</span>
                                                <span>Centro</span>
                                                <span>Baixo (+100%)</span>
                                            </div>
                                        </div>
                                    </AccordionSection>

                                    {/* 2. Cor do Tema (Idêntico ao Estúdio de Vídeos Musicais) */}
                                    <AccordionSection
                                        id="theme"
                                        title="Cor do Tema"
                                        icon="fa-palette"
                                        iconColor="text-pink-400"
                                        accentColor="indigo"
                                        badge={
                                            <span className="flex items-center gap-1.5">
                                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: currentTheme.primary }} />
                                                <span className="truncate max-w-[80px]">{currentTheme.name || 'Personalizado'}</span>
                                            </span>
                                        }
                                        isOpen={openSection === 'theme'}
                                        onToggle={toggleSection}
                                        headerRight={
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const coverImg = loadedImagesRef.current.cover;
                                                    if (coverImg) {
                                                        const dominant = extractDominantCoverColor(coverImg);
                                                        if (dominant) {
                                                            const savedTheme = saveCustomTheme(dominant.primary, music);
                                                            const applied = savedTheme || dominant;
                                                            setCurrentTheme(applied);
                                                            setCustomColorHex(applied.primary);
                                                            hasExplicitThemeRef.current = true;
                                                            const updated = getCustomThemes(music);
                                                            setCustomThemes(updated);
                                                            customThemesRef.current = updated;
                                                            persistActiveState({ theme: applied });
                                                        }
                                                    }
                                                }}
                                                className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-950/40 border border-indigo-500/20 cursor-pointer transition-colors"
                                                title="Extrai e aplica a cor dominante da foto de capa"
                                            >
                                                <i className="fas fa-wand-magic-sparkles text-[9px]"></i>
                                                <span>Sugerir da Capa</span>
                                            </button>
                                        }
                                    >
                                        {/* Paleta Rápida de Cores */}
                                        <div className="flex items-center gap-2 flex-wrap pt-1">
                                            {THEME_PRESETS.map((t) => {
                                                const isSelected = currentTheme.id === t.id || currentTheme.primary?.toLowerCase() === t.primary?.toLowerCase();
                                                return (
                                                    <button
                                                        key={t.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setCurrentTheme(t);
                                                            setCustomColorHex(t.primary);
                                                            hasExplicitThemeRef.current = true;
                                                            persistActiveState({ theme: t });
                                                        }}
                                                        className={`w-7 h-7 rounded-full transition-all cursor-pointer relative flex items-center justify-center ${
                                                            isSelected ? 'scale-115 ring-2 ring-white shadow-lg' : 'hover:scale-105'
                                                        }`}
                                                        style={{ backgroundColor: t.primary }}
                                                        title={t.name}
                                                    >
                                                        {isSelected && (
                                                            <span className="w-2 h-2 rounded-full bg-white"></span>
                                                        )}
                                                    </button>
                                                );
                                            })}

                                            {/* Cores Personalizadas Adicionadas Permanentemente */}
                                            {customThemes.map((t) => {
                                                const isSelected = currentTheme.id === t.id || currentTheme.primary?.toLowerCase() === t.primary?.toLowerCase();
                                                return (
                                                    <div key={t.id || t.primary} className="relative group">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setCurrentTheme(t);
                                                                setCustomColorHex(t.primary);
                                                                hasExplicitThemeRef.current = true;
                                                                persistActiveState({ theme: t });
                                                            }}
                                                            className={`w-7 h-7 rounded-full transition-all cursor-pointer relative flex items-center justify-center ${
                                                                isSelected ? 'scale-115 ring-2 ring-white shadow-lg' : 'hover:scale-105'
                                                            }`}
                                                            style={{ backgroundColor: t.primary }}
                                                            title={`${t.name || 'Cor Personalizada'} (Salva Permanentemente)`}
                                                        >
                                                            {isSelected && (
                                                                <span className="w-2 h-2 rounded-full bg-white"></span>
                                                            )}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                const updated = removeCustomTheme(t.primary);
                                                                setCustomThemes(updated);
                                                                customThemesRef.current = updated;
                                                                if (isSelected) {
                                                                    setCurrentTheme(THEME_PRESETS[0]);
                                                                    setCustomColorHex(THEME_PRESETS[0].primary);
                                                                    persistActiveState({ theme: THEME_PRESETS[0] });
                                                                }
                                                            }}
                                                            className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-slate-900 border border-slate-700 rounded-full text-[8px] text-slate-400 hover:text-rose-400 hidden group-hover:flex items-center justify-center cursor-pointer transition-colors shadow-sm"
                                                            title="Remover esta cor permanente"
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                );
                                            })}

                                            {/* Color Picker Customizado */}
                                            <label className="w-7 h-7 rounded-full border border-slate-600 flex items-center justify-center cursor-pointer overflow-hidden hover:scale-105 transition-transform" title="Escolher cor personalizada (adiciona permanentemente aos temas)">
                                                <input
                                                    type="color"
                                                    value={customColorHex}
                                                    onChange={(e) => {
                                                        const hex = e.target.value;
                                                        setCustomColorHex(hex);
                                                        const savedTheme = saveCustomTheme(hex, music);
                                                        if (savedTheme) {
                                                            setCurrentTheme(savedTheme);
                                                            hasExplicitThemeRef.current = true;
                                                            const updated = getCustomThemes(music);
                                                            setCustomThemes(updated);
                                                            customThemesRef.current = updated;
                                                            persistActiveState({ theme: savedTheme });
                                                        }
                                                    }}
                                                    className="opacity-0 w-0 h-0 cursor-pointer"
                                                />
                                                <i className="fas fa-eye-dropper text-[10px] text-slate-300"></i>
                                            </label>
                                        </div>
                                    </AccordionSection>

                                    {/* 3. Ajustes do Título e Gênero */}
                                    <AccordionSection
                                        id="titleStyle"
                                        title="Título Sunset Brush"
                                        icon="fa-font"
                                        iconColor="text-indigo-400"
                                        accentColor="indigo"
                                        badge={`${Math.round(titleScale * 100)}%`}
                                        isOpen={openSection === 'titleStyle'}
                                        onToggle={toggleSection}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
                                                <span>Escala Proporcional:</span>
                                                <span className="text-indigo-300 font-bold">{Math.round(titleScale * 100)}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0.20"
                                                max="1.40"
                                                step="0.05"
                                                value={titleScale}
                                                onChange={(e) => {
                                                    const val = parseFloat(e.target.value);
                                                    setTitleScale(val);
                                                    persistActiveState({ titleScale: val });
                                                }}
                                                className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                                Posição Base:
                                            </label>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleTitlePositionChange('top-left')}
                                                    className={`py-1.5 px-2.5 rounded-xl text-xs font-bold transition-all border ${
                                                        titlePosition === 'top-left'
                                                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                                                            : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-white'
                                                    }`}
                                                >
                                                    <i className="fas fa-align-left mr-1.5 text-[11px]"></i>
                                                    Sup. Esquerdo
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleTitlePositionChange('top-right')}
                                                    className={`py-1.5 px-2.5 rounded-xl text-xs font-bold transition-all border ${
                                                        titlePosition === 'top-right'
                                                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                                                            : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-white'
                                                    }`}
                                                >
                                                    <i className="fas fa-align-right mr-1.5 text-[11px]"></i>
                                                    Sup. Direito
                                                </button>
                                            </div>
                                        </div>
                                    </AccordionSection>

                                    {/* 4. Marca Compositor.top Branca */}
                                    <AccordionSection
                                        id="logo"
                                        title="Marca compositor.top Branca"
                                        icon="fa-certificate"
                                        iconColor="text-indigo-400"
                                        accentColor="indigo"
                                        badge={showLogo ? (logoAlign === 'left' ? 'Esquerda' : logoAlign === 'center' ? 'Centro' : 'Direita') : 'Oculta'}
                                        badgeColor={showLogo ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}
                                        isOpen={openSection === 'logo'}
                                        onToggle={toggleSection}
                                    >
                                        <div className="flex items-center justify-between py-1">
                                            <span className="text-xs text-slate-300 font-medium">Exibir Logomarca na Arte:</span>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={showLogo}
                                                    onChange={(e) => {
                                                        const val = e.target.checked;
                                                        setShowLogo(val);
                                                        persistActiveState({ showLogo: val });
                                                    }}
                                                    className="sr-only peer"
                                                />
                                                <div className="w-8 h-4 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3.5 after:transition-all peer-checked:bg-indigo-600"></div>
                                            </label>
                                        </div>

                                        {showLogo && (
                                            <div className="space-y-2 pt-2 border-t border-slate-700/50">
                                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                                                    Alinhamento Horizontal:
                                                </div>
                                                <div className="grid grid-cols-3 gap-1.5">
                                                    {['left', 'center', 'right'].map((al) => (
                                                        <button
                                                            key={al}
                                                            type="button"
                                                            onClick={() => handleLogoAlignChange(al)}
                                                            className={`py-1.5 px-2 rounded-xl text-xs font-bold capitalize transition-all border ${
                                                                logoAlign === al
                                                                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                                                                    : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-white'
                                                            }`}
                                                        >
                                                            {al === 'left' ? 'Esquerda' : (al === 'center' ? 'Centro' : 'Direita')}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </AccordionSection>

                                    {/* 5. Textos Personalizados */}
                                    <AccordionSection
                                        id="texts"
                                        title="Textos Personalizados"
                                        icon="fa-pen-to-square"
                                        iconColor="text-indigo-400"
                                        accentColor="indigo"
                                        badge={customTitle ? 'Personalizado' : 'Padrão'}
                                        isOpen={openSection === 'texts'}
                                        onToggle={toggleSection}
                                    >
                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                Título na Arte:
                                            </label>
                                            <input
                                                type="text"
                                                value={customTitle}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setCustomTitle(val);
                                                    customTitleRef.current = val;
                                                    persistActiveState();
                                                }}
                                                className="dark-input w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                                                placeholder="Título da música"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                                Subtítulo / Tagline:
                                            </label>
                                            <input
                                                type="text"
                                                value={customSubtitle}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setCustomSubtitle(val);
                                                    customSubtitleRef.current = val;
                                                    persistActiveState();
                                                }}
                                                className="dark-input w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                                                placeholder="Ex: UMA CANÇÃO, MUITAS HISTÓRIAS"
                                            />
                                        </div>
                                    </AccordionSection>

                                    {/* 6. Destaque e Escala dos Coautores */}
                                    <AccordionSection
                                        id="composers"
                                        title={`Compositores (${composersList.length})`}
                                        icon="fa-users"
                                        iconColor="text-purple-400"
                                        accentColor="indigo"
                                        badge="Destaque e Escala"
                                        isOpen={openSection === 'composers'}
                                        onToggle={toggleSection}
                                    >
                                        {/* Escala Proporcional de Todos os Compositores */}
                                        <div>
                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
                                                <span>Tamanho das Fotos:</span>
                                                <span className="text-purple-300 font-bold">{Math.round(composersScale * 100)}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0.50"
                                                max="1.50"
                                                step="0.05"
                                                value={composersScale}
                                                onChange={(e) => {
                                                    const val = parseFloat(e.target.value);
                                                    setComposersScale(val);
                                                    persistActiveState({ composersScale: val });
                                                }}
                                                className="w-full accent-purple-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                            />
                                        </div>

                                        {composersList.length >= 3 && (
                                            <div>
                                                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
                                                    <span>Tamanho dos Coautores:</span>
                                                    <span className="text-purple-300 font-bold">{Math.round(secondaryScaleRatio * 100)}%</span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min="0.40"
                                                    max="0.80"
                                                    step="0.05"
                                                    value={secondaryScaleRatio}
                                                    onChange={(e) => {
                                                        const val = parseFloat(e.target.value);
                                                        setSecondaryScaleRatio(val);
                                                        persistActiveState({ secondaryScaleRatio: val });
                                                    }}
                                                    className="w-full accent-purple-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                                />
                                            </div>
                                        )}

                                        <div className="space-y-2 pt-1">
                                            {composersList.map((comp, idx) => (
                                                <div
                                                    key={idx}
                                                    onClick={() => handleSetHighlight(comp)}
                                                    className={`flex items-center justify-between p-2 rounded-xl border transition-all ${
                                                        comp.is_current_user
                                                            ? 'bg-purple-950/40 border-purple-500/60 ring-1 ring-purple-500/50 cursor-pointer'
                                                            : 'bg-slate-800/60 border-slate-700/50 cursor-pointer hover:bg-slate-800'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        {comp.photo ? (
                                                            <img src={comp.photo} alt={comp.name} className="w-7 h-7 rounded-full object-cover border border-purple-400/40" />
                                                        ) : (
                                                            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white">
                                                                {(comp.name || 'C').charAt(0)}
                                                            </div>
                                                        )}
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-slate-200 text-xs truncate" style={{ fontFamily: "'Playball', cursive" }}>
                                                                {comp.name}
                                                            </div>
                                                            <div className="text-[10px] text-indigo-400 truncate">
                                                                {comp.profile_url}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                                        comp.is_current_user
                                                            ? 'bg-pink-500 text-white shadow-xs'
                                                            : 'bg-slate-700 text-slate-400'
                                                    }`}>
                                                        {comp.is_current_user ? 'Destaque' : 'Destacar'}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </AccordionSection>

                                    {/* 7. Filtros Fotográficos da Imagem de Fundo (Vivacidade e Iluminação) */}
                                    <AccordionSection
                                        id="filters"
                                        title="Iluminação e Vivacidade"
                                        icon="fa-sliders"
                                        iconColor="text-indigo-400"
                                        accentColor="indigo"
                                        badge={hasCustomFilters(filters) ? 'Personalizado' : 'Padrão'}
                                        badgeColor={hasCustomFilters(filters) ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}
                                        isOpen={openSection === 'filters'}
                                        onToggle={toggleSection}
                                        headerRight={
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 hidden sm:inline" title="Ajustes de vivacidade aplicam-se a todas as resoluções da obra">
                                                    Todos os Formatos
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={handleResetFilters}
                                                    className="text-[10px] text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer px-2 py-0.5 rounded-lg bg-slate-800/80 border border-slate-700/50"
                                                    title="Zerar todos os filtros"
                                                >
                                                    Redefinir
                                                </button>
                                            </div>
                                        }
                                    >
                                        <div className="space-y-2.5 pt-1">
                                            {[
                                                { key: 'exposure', label: 'Exposição' },
                                                { key: 'contrast', label: 'Contraste' },
                                                { key: 'saturation', label: 'Saturação' },
                                                { key: 'temperature', label: 'Temperatura' },
                                                { key: 'tint', label: 'Matiz' },
                                                { key: 'highlights', label: 'Altas Luzes' },
                                                { key: 'shadows', label: 'Sombras' },
                                            ].map(({ key, label }) => {
                                                const val = filters[key] || 0;
                                                return (
                                                    <div key={key} className="space-y-0.5">
                                                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                                            <span>{label}</span>
                                                            <span className={`font-mono ${val !== 0 ? 'text-indigo-400' : 'text-slate-500'}`}>
                                                                {val > 0 ? `+${val}` : val}
                                                            </span>
                                                        </div>
                                                        <input
                                                            type="range"
                                                            min="-100"
                                                            max="100"
                                                            step="1"
                                                            value={val}
                                                            onChange={(e) => handleFilterChange(key, e.target.value)}
                                                            className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                                        />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </AccordionSection>
                                </>
                            )}

                        </div>

                        {/* Botões de Ação: Salvar e Download */}
                        <div className="pt-4 border-t border-slate-800/80 space-y-2 flex-shrink-0">
                            {canEdit && Object.keys(customPositions).length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleResetPositions}
                                    className="w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-all border border-slate-700 cursor-pointer"
                                >
                                    <i className="fas fa-rotate-left text-xs text-indigo-400"></i>
                                    Restaurar Posições Automáticas deste Formato
                                </button>
                            )}

                            {isAdmin && !isCompositor && (
                                <button
                                    type="button"
                                    onClick={handleGeneratePromoterImages}
                                    disabled={isRendering || isGeneratingPromoterImages || isDownloading || isDownloadingAll}
                                    className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-600 hover:from-amber-500 hover:to-orange-500 active:scale-[0.98] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-amber-600/25 transition-all disabled:opacity-50 cursor-pointer"
                                    title="Gera e salva as 4 resoluções (1:1, 4:5, 9:16 e 16:9) exclusivas para Promoter (apenas logomarca da plataforma e nome da música)"
                                >
                                    {isGeneratingPromoterImages ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin text-sm"></i>
                                            <span>Gerando Imagens para Promoter...</span>
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-bullhorn text-sm"></i>
                                            <span>Gerar Imagens para Promoter (4 Resoluções)</span>
                                        </>
                                    )}
                                </button>
                            )}

                            {/* Botão de Download de Todas as Resoluções com 1 Clique (Sequencial sem ZIP) */}
                            <button
                                type="button"
                                onClick={handleDownloadAll}
                                disabled={isRendering || isDownloading || isDownloadingAll}
                                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.98] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50 cursor-pointer"
                                title="Baixa todas as 4 resoluções (1:1, 4:5, 9:16 e 16:9) sequencialmente sem arquivo compactado zip"
                            >
                                {isDownloadingAll ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin text-sm"></i>
                                        <span>Baixando {downloadAllProgress?.current || 1} de {downloadAllProgress?.total || 4} resoluções...</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-layer-group text-sm"></i>
                                        <span>Baixar Todas as Resoluções (1 Clique)</span>
                                    </>
                                )}
                            </button>

                            {/* Botão de Download do Formato Atual */}
                            <button
                                type="button"
                                onClick={handleDownload}
                                disabled={isRendering || isDownloading || isDownloadingAll}
                                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:from-indigo-500 hover:to-purple-500 active:scale-[0.98] text-white font-black text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/30 transition-all disabled:opacity-50 cursor-pointer"
                            >
                                {isDownloading ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin text-base"></i>
                                        <span>Gerando Imagem Ultra HD...</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-cloud-arrow-down text-base"></i>
                                        <span>Baixar Imagem Atual ({format})</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Coluna Direita: Preview do Canvas TRAVADO NA ROLAGEM (Fixado e 100% visível) */}
                    <div className="lg:col-span-7 flex flex-col items-center justify-start bg-slate-950/60 border border-slate-800/80 rounded-3xl p-4 sm:p-5 min-h-[440px] max-h-[calc(95vh-140px)] lg:sticky lg:top-0 h-fit overflow-hidden">
                        
                        {/* Badges de Status e Resolução - Posicionados ACIMA do Preview */}
                        <div className="w-full flex items-center justify-between gap-2 flex-wrap mb-3 pb-2.5 border-b border-slate-800/80 flex-shrink-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700/80 text-[10px] font-bold text-slate-300 flex items-center gap-1.5 shadow-sm">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                                    Preview Fixo
                                </span>
                                <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700/80 text-[10px] font-bold text-indigo-400">
                                    {currentConfig.label} ({currentConfig.sublabel})
                                </span>
                            </div>
                            {canEdit && (
                                <span className="px-2.5 py-1 rounded-full bg-indigo-950/80 border border-indigo-500/30 text-[10px] font-semibold text-indigo-300 flex items-center gap-1">
                                    <i className="fas fa-arrows-up-down-left-right text-[9px] text-indigo-400"></i>
                                    Arraste para reposicionar
                                </span>
                            )}
                        </div>

                        {isRendering && (
                            <div className="w-full h-72 bg-slate-950/80 rounded-2xl flex flex-col items-center justify-center gap-3">
                                <i className="fas fa-spinner fa-spin text-indigo-400 text-3xl"></i>
                                <span className="text-xs text-slate-300 font-bold">Renderizando arte em alta resolução...</span>
                            </div>
                        )}

                        {/* Contêiner de Proporção Dinâmica para os 4 Formatos */}
                        <div className={`relative shadow-2xl rounded-2xl overflow-hidden border-2 border-slate-700/80 flex items-center justify-center bg-slate-900 transition-all ${currentConfig.aspectClass} ${isRendering ? 'hidden' : ''}`}>
                            <canvas
                                ref={canvasRef}
                                onMouseDown={handlePointerDown}
                                onMouseMove={handlePointerMove}
                                onMouseUp={handlePointerUp}
                                onMouseLeave={handlePointerUp}
                                onTouchStart={handlePointerDown}
                                onTouchMove={handlePointerMove}
                                onTouchEnd={handlePointerUp}
                                className={`w-full h-full object-contain select-none ${canEdit ? 'touch-none cursor-grab' : 'cursor-default'}`}
                            />
                        </div>

                    </div>

                </div>

                {isAdmin && (
                    <TemplateDraftModal
                        isOpen={showDraftModal}
                        onClose={() => setShowDraftModal(false)}
                        type="image"
                        activeFormat={format}
                        formatStates={formatStates}
                        currentPositions={customPositions}
                        currentTitlePosition={titlePosition}
                        currentTitleScale={titleScale}
                        currentComposersScale={composersScale}
                        currentSecondaryScaleRatio={secondaryScaleRatio}
                        currentLogoAlign={logoAlign}
                        boundingBoxes={boundingBoxesRef.current}
                        totalComposers={composersList.length}
                        onSwitchFormat={handleFormatChange}
                        onTemplateCreated={(newTmpl) => handleSelectTemplate(newTmpl.id)}
                    />
                )}

            </div>
        </div>
    );

    return typeof document !== 'undefined'
        ? createPortal(modalContent, document.body)
        : null;
}
