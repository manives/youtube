import {
    renderTopMidiaCanvas,
    loadImage,
    ensureFontLoaded,
    isSameComposer,
    normalizeComposerString,
    THEME_PRESETS,
    extractDominantCoverColor,
} from '../components/DashboardV2/TopMidia/CanvasEngine';

export const PROMOTER_IMAGE_FORMATS = ['1:1', '4:5', '9:16', '16:9'];

const DEFAULT_FILTERS = {
    exposure: 0,
    contrast: 0,
    saturation: 0,
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
};

const hasCustomFilters = (f) => {
    if (!f || typeof f !== 'object') return false;
    return Object.values(f).some((val) => Number(val) !== 0);
};

const isComposerMatchingUser = (comp, user) => {
    if (!comp || !user) return false;
    if (comp.id !== undefined && comp.id !== null && user.id !== undefined && user.id !== null) {
        if (String(comp.id) === String(user.id)) return true;
    }

    const cName = normalizeComposerString(comp.name);
    if (!cName) return false;

    if (user.nome_artistico && normalizeComposerString(user.nome_artistico) === cName) return true;
    if (user.name && normalizeComposerString(user.name) === cName) return true;
    if (user.nome_artistico_normalizado && normalizeComposerString(user.nome_artistico_normalizado) === cName) return true;

    return false;
};

/**
 * Carrega a logomarca branca oficial da plataforma (reaproveitável em lotes).
 */
export async function loadTopMidiaPlatformLogo() {
    return await loadImage('/images/logo-branca-1000.svg');
}

/**
 * Resolve o estado do formato informado com a mesma lógica de herança do GenerateImageModal.jsx.
 */
export function resolveTopMidiaFormatState(music, format = '1:1') {
    const serverStates = music?.topmidia_settings?.format_states || null;
    const vidStates = music?.topmidia_video_settings?.video_format_states || null;

    const rawFmt = serverStates?.[format] || vidStates?.[format] || {};

    let filters = {
        ...DEFAULT_FILTERS,
        ...(rawFmt.filters || {}),
    };
    let theme = rawFmt.theme || null;

    // Herança inteligente de filtros e tema a partir de outros formatos caso este não tenha customização própria
    ['1:1', '16:9', '9:16', '4:5'].forEach((fmt) => {
        if (!hasCustomFilters(filters)) {
            if (hasCustomFilters(serverStates?.[fmt]?.filters)) {
                filters = { ...DEFAULT_FILTERS, ...serverStates[fmt].filters };
            } else if (hasCustomFilters(vidStates?.[fmt]?.filters)) {
                filters = { ...DEFAULT_FILTERS, ...vidStates[fmt].filters };
            }
        }
        if (!theme || theme.id === 'purple') {
            if (serverStates?.[fmt]?.theme && serverStates[fmt].theme.id !== 'purple') {
                theme = serverStates[fmt].theme;
            } else if (vidStates?.[fmt]?.theme && vidStates[fmt].theme.id !== 'purple') {
                theme = vidStates[fmt].theme;
            }
        }
    });

    return {
        positionTemplateId: rawFmt.position_template_id || rawFmt.positionTemplateId || 'classico',
        customPositions: rawFmt.customPositions ? { ...rawFmt.customPositions } : {},
        titlePosition: rawFmt.titlePosition || 'top-left',
        titleScale: rawFmt.titleScale !== undefined ? rawFmt.titleScale : 1.0,
        secondaryScaleRatio: rawFmt.secondaryScaleRatio !== undefined ? rawFmt.secondaryScaleRatio : 0.60,
        composersScale: rawFmt.composersScale !== undefined ? rawFmt.composersScale : 1.0,
        showLogo: rawFmt.showLogo !== undefined ? rawFmt.showLogo : true,
        logoAlign: rawFmt.logoAlign || 'right',
        bgZoom: rawFmt.bgZoom !== undefined ? rawFmt.bgZoom : 1.0,
        bgPanX: rawFmt.bgPanX !== undefined ? rawFmt.bgPanX : 0,
        bgPanY: rawFmt.bgPanY !== undefined ? rawFmt.bgPanY : 0,
        filters,
        theme,
        hasExplicitTheme: Boolean(rawFmt.theme || (theme && theme.id !== 'purple')),
    };
}

/**
 * Renderiza a arte oficial do TopMídia (padrão 1:1) em um canvas offscreen e retorna um Blob JPEG.
 *
 * @param {object} music Objeto da música enriquecida (cover_url, enriched_composers, topmidia_settings, ...)
 * @param {object|null} highlightUser Usuário dono da campanha (destacado se for compositor da obra)
 * @param {object|null} preloadedAssets Opcional: { cover, composers, logo } para evitar recarregar imagens
 * @param {object} options Opcional: { isPromoter, format, quality, exportScale }
 * @returns {Promise<Blob|null>}
 */
export async function renderTopMidia1x1ShareBlob(music, highlightUser = null, preloadedAssets = null, options = {}) {
    if (typeof document === 'undefined' || !music) return null;

    const isPromoter = Boolean(options?.isPromoter);
    const targetFormat = options?.format || '1:1';
    const quality = typeof options?.quality === 'number' ? options.quality : 0.88;
    const exportScale = typeof options?.exportScale === 'number' ? options.exportScale : 1;

    await ensureFontLoaded();

    const state = resolveTopMidiaFormatState(music, targetFormat);
    const savedBaseId = music.topmidia_settings?.admin_highlight_id || null;
    const savedBaseName = music.topmidia_settings?.admin_highlight_name || null;

    let composersList = [];
    let baseComp = null;

    if (!isPromoter) {
        composersList = (music.enriched_composers || []).map((c) => ({
            ...c,
            profile_url: c.profile_url || `https://compositor.top/p/${c.slug || ''}`,
            is_current_user: false,
        }));

        // Resolve o compositor base do template salvo pelo admin
        if (savedBaseId) {
            baseComp = composersList.find((c) => c.id && String(c.id) === String(savedBaseId));
        }
        if (!baseComp && savedBaseName) {
            baseComp = composersList.find((c) => isSameComposer(c, { name: savedBaseName }));
        }
        if (!baseComp) {
            baseComp = composersList.find((c) => c.is_main) || composersList[0] || null;
        }

        // Se o usuário informado faz parte da obra, ele assume o destaque proeminente; senão usa baseComp
        const matchedOwner = highlightUser
            ? composersList.find((c) => isComposerMatchingUser(c, highlightUser))
            : null;

        const activeHighlight = matchedOwner || baseComp;
        composersList.forEach((c) => {
            c.is_current_user = activeHighlight ? isSameComposer(c, activeHighlight) : Boolean(c.is_main);
        });
    }

    // Carregar imagens (ou reaproveitar já carregadas no modal TopMídia / lote)
    let coverImg = preloadedAssets?.cover ?? null;
    let logoImg = preloadedAssets?.logo ?? null;
    let compImgs = preloadedAssets?.composers ?? null;

    if (!coverImg) {
        const coverUrl = music.cover_url || music.cover_image_url;
        if (coverUrl) {
            coverImg = await loadImage(coverUrl);
        }
    }
    if (!logoImg) {
        logoImg = await loadTopMidiaPlatformLogo();
    }

    if (!isPromoter && !compImgs) {
        compImgs = {};
        await Promise.all(
            composersList.map(async (comp) => {
                if (!comp.photo) return;
                const loaded = await loadImage(comp.photo);
                if (loaded) {
                    if (comp.id) compImgs[comp.id] = loaded;
                    if (comp.name) compImgs[comp.name] = loaded;
                }
            })
        );
    }

    let finalTheme = state.theme || THEME_PRESETS[0];
    if (coverImg && !state.hasExplicitTheme) {
        const dominant = extractDominantCoverColor(coverImg);
        if (dominant) {
            finalTheme = dominant;
        }
    }

    const customTitle = music.topmidia_settings?.custom_title || music.title || '';
    const customSubtitle = isPromoter
        ? ''
        : (music.topmidia_settings?.custom_subtitle
            || (music.genre_name ? `UMA CANÇÃO • ${music.genre_name}` : 'UMA CANÇÃO, MUITAS HISTÓRIAS'));

    const offscreenCanvas = document.createElement('canvas');

    await renderTopMidiaCanvas(offscreenCanvas, {
        music,
        format: targetFormat,
        templateId: state.positionTemplateId,
        titlePosition: state.titlePosition,
        titleScale: state.titleScale,
        subtitleText: customSubtitle,
        customTitle,
        composers: isPromoter ? [] : composersList,
        secondaryScaleRatio: state.secondaryScaleRatio,
        composersScale: state.composersScale,
        showLogo: isPromoter ? true : state.showLogo,
        logoAlign: state.logoAlign,
        filters: state.filters,
        bgZoom: state.bgZoom,
        bgPanX: state.bgPanX,
        bgPanY: state.bgPanY,
        theme: finalTheme,
        coverImageObj: coverImg,
        composerImageObjs: isPromoter ? {} : (compImgs || {}),
        logoImageObj: logoImg,
        customPositions: state.customPositions,
        magneticGuides: [],
        baseHighlightId: isPromoter ? null : (baseComp?.id || null),
        baseHighlightName: isPromoter ? null : (baseComp?.name || null),
        isPromoter,
        exportScale,
    });

    return await new Promise((resolve) => {
        if (typeof offscreenCanvas.toBlob === 'function') {
            offscreenCanvas.toBlob((blob) => resolve(blob || null), 'image/jpeg', quality);
        } else {
            resolve(null);
        }
    });
}

/**
 * Renderiza a arte exclusiva de Promoter (somente logomarca da plataforma e nome da música)
 * em um formato específico ('1:1', '4:5', '9:16' ou '16:9').
 */
export async function renderTopMidiaPromoterBlob(music, format = '1:1', preloadedAssets = null, options = {}) {
    return await renderTopMidia1x1ShareBlob(music, null, preloadedAssets, {
        ...options,
        isPromoter: true,
        format,
        quality: typeof options?.quality === 'number' ? options.quality : 0.90,
        exportScale: typeof options?.exportScale === 'number' ? options.exportScale : 1,
    });
}

/**
 * Renderiza todas as 4 resoluções exclusivas para Promoter (1:1, 4:5, 9:16 e 16:9)
 * reaproveitando a capa e a logomarca pré-carregadas para máxima velocidade em lote.
 *
 * @returns {Promise<Record<string, Blob>>}
 */
export async function renderTopMidiaAllPromoterBlobs(music, preloadedAssets = null, options = {}) {
    if (typeof document === 'undefined' || !music) return {};

    await ensureFontLoaded();

    const coverUrl = music.cover_url || music.cover_image_url;
    const [coverImg, logoImg] = await Promise.all([
        preloadedAssets?.cover ? Promise.resolve(preloadedAssets.cover) : (coverUrl ? loadImage(coverUrl) : Promise.resolve(null)),
        preloadedAssets?.logo ? Promise.resolve(preloadedAssets.logo) : loadTopMidiaPlatformLogo(),
    ]);

    const sharedAssets = {
        cover: coverImg,
        logo: logoImg,
        composers: {},
    };

    const blobs = {};
    for (const fmt of PROMOTER_IMAGE_FORMATS) {
        const blob = await renderTopMidiaPromoterBlob(music, fmt, sharedAssets, options);
        if (blob) {
            blobs[fmt] = blob;
        }
    }

    return blobs;
}
