/**
 * CustomTemplateManager.js
 * 
 * Gerenciador de Templates de Posicionamento Customizados e Área Temporária (Rascunhos):
 * - Conversão de configurações de preview em templates reutilizáveis.
 * - Área temporária (Rascunho): um salvamento só pode ser convertido em template quando contiver
 *   as configurações dos 4 formatos obrigatórios (1:1, 4:5, 9:16, 16:9).
 * - Separação estrita entre templates de Imagem e templates de Vídeo (com suporte aos elementos extras de vídeo:
 *   barra de progresso, equalizador, letras).
 * - Herança cruzada: configurações do gerador de imagens servem como base para o estúdio de vídeos.
 * - Geração de snapshots proporcionais para renderização fiel dos cards de templates em SVG.
 * - Sincronização híbrida resiliente: LocalStorage (reativo e instantâneo) + Banco de Dados (servidor via API).
 */

import axios from 'axios';
import { FORMAT_CONFIGS, normalizeFormat } from './CanvasEngine.js';

export const ALL_FORMATS = ['1:1', '4:5', '9:16', '16:9'];

export const STORAGE_KEYS = {
    TEMPLATES_IMAGE: 'topmidia_custom_templates_image',
    TEMPLATES_VIDEO: 'topmidia_custom_templates_video',
    DRAFT_IMAGE: 'topmidia_template_draft_image',
    DRAFT_VIDEO: 'topmidia_template_draft_video',
};

/**
 * Obtém token CSRF de forma segura
 */
const getCsrfToken = () => {
    if (typeof document === 'undefined') return '';
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
};

/**
 * Normaliza e gera um snapshot vetorial proporcional (0.0 a 1.0) para renderização
 * fiel do diagrama SVG no card do template
 */
export const generateTemplateSnapshot = ({
    format = '1:1',
    canvasWidth = 1080,
    canvasHeight = 1080,
    customPositions = {},
    titlePosition = 'top-left',
    titleScale = 1.0,
    composersScale = 1.0,
    secondaryScaleRatio = 0.60,
    logoAlign = 'right',
    boundingBoxes = null,
    totalComposers = 4,
    videoFields = {},
}) => {
    const w = canvasWidth || 1080;
    const h = canvasHeight || 1080;

    // Se temos boundingBoxes calculadas diretamente do canvas renderizado, usamos coordenadas exatas
    if (Array.isArray(boundingBoxes) && boundingBoxes.length > 0) {
        const titleBox = boundingBoxes.find(b => b.id === 'title' || b.type === 'title');
        const logoBox = boundingBoxes.find(b => b.id === 'logo' || b.type === 'logo');
        const highlightBox = boundingBoxes.find(b => b.isHighlight || b.slotIndex === 0);
        const secBoxes = boundingBoxes.filter(b => (b.type === 'composer' || (b.slotIndex !== undefined && b.slotIndex > 0)) && !b.isHighlight && b.slotIndex !== 0);
        const pbBox = boundingBoxes.find(b => b.id === 'progressBar');
        const eqBox = boundingBoxes.find(b => b.id === 'equalizer');
        const lyBox = boundingBoxes.find(b => b.id === 'lyrics');

        return {
            format,
            title: titleBox ? {
                x: +(titleBox.x / w).toFixed(4),
                y: +(titleBox.y / h).toFixed(4),
                w: +(titleBox.width / w).toFixed(4),
                h: +(titleBox.height / h).toFixed(4),
            } : null,
            logo: logoBox ? {
                x: +(logoBox.x / w).toFixed(4),
                y: +(logoBox.y / h).toFixed(4),
                w: +(logoBox.width / w).toFixed(4),
                h: +(logoBox.height / h).toFixed(4),
            } : null,
            highlight: highlightBox ? {
                cx: +(highlightBox.cx / w).toFixed(4),
                cy: +(highlightBox.cy / h).toFixed(4),
                r: +(highlightBox.radius / Math.min(w, h)).toFixed(4),
            } : null,
            secondary: secBoxes.map(b => ({
                cx: +(b.cx / w).toFixed(4),
                cy: +(b.cy / h).toFixed(4),
                r: +(b.radius / Math.min(w, h)).toFixed(4),
            })),
            progressBar: pbBox ? {
                x: +(pbBox.x / w).toFixed(4),
                y: +(pbBox.y / h).toFixed(4),
                w: +(pbBox.width / w).toFixed(4),
                h: +(pbBox.height / h).toFixed(4),
            } : null,
            equalizer: eqBox ? {
                x: +(eqBox.x / w).toFixed(4),
                y: +(eqBox.y / h).toFixed(4),
                w: +(eqBox.width / w).toFixed(4),
                h: +(eqBox.height / h).toFixed(4),
            } : null,
            lyrics: lyBox ? {
                x: +(lyBox.x / w).toFixed(4),
                y: +(lyBox.y / h).toFixed(4),
                w: +(lyBox.width / w).toFixed(4),
                h: +(lyBox.height / h).toFixed(4),
            } : null,
        };
    }

    // Fallback matemático inteligente com base nas customPositions e parâmetros de alinhamento
    const logoPos = customPositions['logo'];
    const titlePos = customPositions['title'];
    const slot0Pos = customPositions['slot_0'];

    const normTitleW = (format === '16:9' ? 0.38 : 0.48) * (titleScale || 1.0);
    const normTitleH = (format === '16:9' ? 0.12 : 0.14) * (titleScale || 1.0);

    const normTitleX = (titlePos && typeof titlePos.x === 'number')
        ? titlePos.x / w
        : (titlePosition === 'center' ? 0.5 - normTitleW / 2 : (titlePosition === 'top-right' ? 0.95 - normTitleW : 0.05));
    const normTitleY = (titlePos && typeof titlePos.y === 'number') ? titlePos.y / h : 0.06;

    const normLogoW = format === '16:9' ? 0.22 : 0.28;
    const normLogoH = normLogoW * 0.18;
    const normLogoX = (logoPos && typeof logoPos.x === 'number')
        ? logoPos.x / w
        : (logoAlign === 'left' ? 0.05 : (logoAlign === 'center' ? 0.5 - normLogoW / 2 : 0.95 - normLogoW));
    const normLogoY = (logoPos && typeof logoPos.y === 'number') ? logoPos.y / h : 0.05;

    const highCx = (slot0Pos && typeof slot0Pos.x === 'number') ? slot0Pos.x / w : 0.50;
    const highCy = (slot0Pos && typeof slot0Pos.y === 'number') ? slot0Pos.y / h : (format === '16:9' ? 0.55 : 0.50);
    const highR = (format === '16:9' ? 0.12 : 0.11) * (composersScale || 1.0);

    const secondary = [];
    const secCount = Math.max(1, Math.min(6, (totalComposers || 4) - 1));
    const secR = highR * (secondaryScaleRatio || 0.60);

    for (let i = 1; i <= secCount; i++) {
        const slotPos = customPositions[`slot_${i}`];
        if (slotPos && typeof slotPos.x === 'number' && typeof slotPos.y === 'number') {
            secondary.push({
                cx: +(slotPos.x / w).toFixed(4),
                cy: +(slotPos.y / h).toFixed(4),
                r: +secR.toFixed(4),
            });
        } else {
            const step = 0.80 / (secCount + 1);
            secondary.push({
                cx: +(0.10 + i * step).toFixed(4),
                cy: +(format === '16:9' ? 0.85 : 0.82).toFixed(4),
                r: +secR.toFixed(4),
            });
        }
    }

    // Elementos de vídeo
    let progressBar = null;
    let equalizer = null;
    let lyrics = null;

    if (videoFields && (videoFields.showProgressBar !== false || customPositions['progressBar'])) {
        const pbPos = customPositions['progressBar'];
        progressBar = {
            x: pbPos ? +(pbPos.x / w).toFixed(4) : 0.08,
            y: pbPos ? +(pbPos.y / h).toFixed(4) : 0.92,
            w: 0.84,
            h: 0.02,
        };
    }

    if (videoFields && (videoFields.showEqualizer || customPositions['equalizer'])) {
        const eqPos = customPositions['equalizer'];
        equalizer = {
            x: eqPos ? +(eqPos.x / w).toFixed(4) : 0.50,
            y: eqPos ? +(eqPos.y / h).toFixed(4) : 0.40,
            w: 0.35,
            h: 0.04,
        };
    }

    if (videoFields && (videoFields.showLyrics !== false || customPositions['lyrics'])) {
        const lyPos = customPositions['lyrics'];
        lyrics = {
            x: lyPos ? +(lyPos.x / w).toFixed(4) : 0.50,
            y: lyPos ? +(lyPos.y / h).toFixed(4) : 0.86,
            w: 0.80,
            h: 0.05,
        };
    }

    return {
        format,
        title: { x: +normTitleX.toFixed(4), y: +normTitleY.toFixed(4), w: +normTitleW.toFixed(4), h: +normTitleH.toFixed(4) },
        logo: { x: +normLogoX.toFixed(4), y: +normLogoY.toFixed(4), w: +normLogoW.toFixed(4), h: +normLogoH.toFixed(4) },
        highlight: { cx: +highCx.toFixed(4), cy: +highCy.toFixed(4), r: +highR.toFixed(4) },
        secondary,
        progressBar,
        equalizer,
        lyrics,
    };
};

/**
 * Retorna todos os templates personalizados salvos
 * @param {'image'|'video'|null} type
 */
export const getCustomTemplates = (type = null) => {
    if (typeof window === 'undefined') return [];

    const loadFromStorage = (key) => {
        try {
            const raw = localStorage.getItem(key);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (_) {}
        return [];
    };

    const imageTemplates = loadFromStorage(STORAGE_KEYS.TEMPLATES_IMAGE);
    const videoTemplates = loadFromStorage(STORAGE_KEYS.TEMPLATES_VIDEO);

    if (type === 'image') return imageTemplates;
    if (type === 'video') return videoTemplates;

    return [...imageTemplates, ...videoTemplates];
};

/**
 * Busca um template customizado por ID
 */
export const getCustomTemplateById = (templateId) => {
    if (!templateId) return null;
    const all = getCustomTemplates(null);
    return all.find(t => t.id === templateId) || null;
};

/**
 * Salva permanentemente um novo template personalizado
 */
export const saveCustomTemplate = async (template) => {
    if (!template || !template.id || !template.name) return false;
    const type = template.type === 'video' ? 'video' : 'image';
    const key = type === 'video' ? STORAGE_KEYS.TEMPLATES_VIDEO : STORAGE_KEYS.TEMPLATES_IMAGE;

    try {
        const current = getCustomTemplates(type);
        const filtered = current.filter(t => t.id !== template.id);
        const updated = [...filtered, template];

        if (typeof window !== 'undefined') {
            localStorage.setItem(key, JSON.stringify(updated));
            window.dispatchEvent(new CustomEvent('topmidia_custom_templates_updated', {
                detail: { type, templates: updated, template }
            }));
        }

        // Persiste assincronamente no servidor
        try {
            const csrfToken = getCsrfToken();
            await axios.post('/escritorio-virtual/topmidia/custom-templates', template, {
                headers: { 'X-CSRF-TOKEN': csrfToken }
            });
        } catch (serverErr) {
            console.warn('[CustomTemplateManager] Aviso: falha ao persistir no servidor, mantido localmente:', serverErr);
        }

        return true;
    } catch (err) {
        console.error('[CustomTemplateManager] Erro ao salvar template:', err);
        return false;
    }
};

/**
 * Remove um template personalizado
 */
export const deleteCustomTemplate = async (templateId, type = null) => {
    if (!templateId || typeof window === 'undefined') return false;

    const targetType = type || (templateId.includes('video') ? 'video' : 'image');
    const key = targetType === 'video' ? STORAGE_KEYS.TEMPLATES_VIDEO : STORAGE_KEYS.TEMPLATES_IMAGE;

    try {
        const current = getCustomTemplates(targetType);
        const updated = current.filter(t => t.id !== templateId);
        localStorage.setItem(key, JSON.stringify(updated));

        window.dispatchEvent(new CustomEvent('topmidia_custom_templates_updated', {
            detail: { type: targetType, templates: updated, deletedId: templateId }
        }));

        try {
            const csrfToken = getCsrfToken();
            await axios.delete(`/escritorio-virtual/topmidia/custom-templates/${templateId}?type=${targetType}`, {
                headers: { 'X-CSRF-TOKEN': csrfToken }
            });
        } catch (_) {}

        return true;
    } catch (err) {
        console.error('[CustomTemplateManager] Erro ao deletar template:', err);
        return false;
    }
};

/* =========================================================================
 * ÁREA TEMPORÁRIA / RASCUNHO DE TEMPLATES MULTI-FORMATO (1:1, 4:5, 9:16, 16:9)
 * ========================================================================= */

/**
 * Obtém o rascunho ativo da área temporária
 */
export const getTemplateDraft = (type = 'image') => {
    const key = type === 'video' ? STORAGE_KEYS.DRAFT_VIDEO : STORAGE_KEYS.DRAFT_IMAGE;
    const initial = {
        name: '',
        type,
        formats: {},
        previewSnapshot: {},
        updatedAt: null,
    };

    if (typeof window === 'undefined') return initial;

    try {
        const raw = localStorage.getItem(key);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                return {
                    name: parsed.name || '',
                    type,
                    formats: parsed.formats || {},
                    previewSnapshot: parsed.previewSnapshot || {},
                    updatedAt: parsed.updatedAt || null,
                };
            }
        }
    } catch (_) {}

    return initial;
};

/**
 * Salva um formato específico na área temporária (Rascunho)
 */
export const saveFormatToDraft = ({
    type = 'image',
    format = '1:1',
    name = '',
    customPositions = {},
    titlePosition = 'top-left',
    titleScale = 1.0,
    composersScale = 1.0,
    secondaryScaleRatio = 0.60,
    logoAlign = 'right',
    videoFields = {},
    boundingBoxes = null,
    totalComposers = 4,
}) => {
    const normFmt = normalizeFormat(format);
    const currentDraft = getTemplateDraft(type);
    const key = type === 'video' ? STORAGE_KEYS.DRAFT_VIDEO : STORAGE_KEYS.DRAFT_IMAGE;
    const config = FORMAT_CONFIGS[normFmt] || FORMAT_CONFIGS['1:1'];

    // 1. Snapshot proporcional para renderização SVG
    const snapshot = generateTemplateSnapshot({
        format: normFmt,
        canvasWidth: config.width,
        canvasHeight: config.height,
        customPositions,
        titlePosition,
        titleScale,
        composersScale,
        secondaryScaleRatio,
        logoAlign,
        boundingBoxes,
        totalComposers,
        videoFields,
    });

    // 2. Parâmetros preservados do formato
    const formatConfig = {
        customPositions: { ...customPositions },
        titlePosition,
        titleScale: Number(titleScale) || 1.0,
        composersScale: Number(composersScale) || 1.0,
        secondaryScaleRatio: Number(secondaryScaleRatio) || 0.60,
        logoAlign,
        ...(type === 'video' ? {
            showProgressBar: videoFields.showProgressBar !== undefined ? videoFields.showProgressBar : true,
            progressBarOrientation: videoFields.progressBarOrientation || 'horizontal',
            progressDirection: videoFields.progressDirection || 'crescente',
            showEqualizer: videoFields.showEqualizer !== undefined ? videoFields.showEqualizer : true,
            showLyrics: videoFields.showLyrics !== undefined ? videoFields.showLyrics : true,
            lyricsMode: videoFields.lyricsMode || 'por_palavra',
            lyricsFontSize: videoFields.lyricsFontSize || 28,
        } : {})
    };

    const updatedDraft = {
        name: name || currentDraft.name || '',
        type,
        formats: {
            ...currentDraft.formats,
            [normFmt]: formatConfig,
        },
        previewSnapshot: {
            ...currentDraft.previewSnapshot,
            [normFmt]: snapshot,
        },
        updatedAt: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
        try {
            localStorage.setItem(key, JSON.stringify(updatedDraft));
            window.dispatchEvent(new CustomEvent('topmidia_template_draft_updated', {
                detail: { type, draft: updatedDraft, savedFormat: normFmt }
            }));
        } catch (_) {}
    }

    const configuredCount = Object.keys(updatedDraft.formats).length;
    const isComplete = ALL_FORMATS.every(f => !!updatedDraft.formats[f]);
    const missingFormats = ALL_FORMATS.filter(f => !updatedDraft.formats[f]);

    return {
        draft: updatedDraft,
        configuredCount,
        isComplete,
        missingFormats,
    };
};

/**
 * Remove um formato salvo no rascunho temporário
 */
export const removeFormatFromDraft = (type = 'image', format = '1:1') => {
    const normFmt = normalizeFormat(format);
    const draft = getTemplateDraft(type);
    const key = type === 'video' ? STORAGE_KEYS.DRAFT_VIDEO : STORAGE_KEYS.DRAFT_IMAGE;

    const newFormats = { ...draft.formats };
    delete newFormats[normFmt];

    const newSnapshots = { ...draft.previewSnapshot };
    delete newSnapshots[normFmt];

    const updatedDraft = {
        ...draft,
        formats: newFormats,
        previewSnapshot: newSnapshots,
        updatedAt: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
        try {
            localStorage.setItem(key, JSON.stringify(updatedDraft));
            window.dispatchEvent(new CustomEvent('topmidia_template_draft_updated', {
                detail: { type, draft: updatedDraft }
            }));
        } catch (_) {}
    }

    return updatedDraft;
};

/**
 * Limpa completamente o rascunho temporário
 */
export const clearTemplateDraft = (type = 'image') => {
    const key = type === 'video' ? STORAGE_KEYS.DRAFT_VIDEO : STORAGE_KEYS.DRAFT_IMAGE;
    const emptyDraft = {
        name: '',
        type,
        formats: {},
        previewSnapshot: {},
        updatedAt: null,
    };

    if (typeof window !== 'undefined') {
        try {
            localStorage.removeItem(key);
            window.dispatchEvent(new CustomEvent('topmidia_template_draft_updated', {
                detail: { type, draft: emptyDraft }
            }));
        } catch (_) {}
    }

    return emptyDraft;
};

/**
 * Captura em lote todas as 4 resoluções já salvas da obra para o rascunho temporário
 */
export const captureAllFormatsToDraft = ({
    type = 'image',
    name = '',
    formatStates = {},
    totalComposers = 4,
}) => {
    const currentDraft = getTemplateDraft(type);
    const newFormats = { ...currentDraft.formats };
    const newSnapshots = { ...currentDraft.previewSnapshot };

    ALL_FORMATS.forEach(fmt => {
        const state = formatStates[fmt];
        if (state) {
            const config = FORMAT_CONFIGS[fmt] || FORMAT_CONFIGS['1:1'];
            const customPositions = state.customPositions || {};
            const snapshot = generateTemplateSnapshot({
                format: fmt,
                canvasWidth: config.width,
                canvasHeight: config.height,
                customPositions,
                titlePosition: state.titlePosition || 'top-left',
                titleScale: state.titleScale || 1.0,
                composersScale: state.composersScale || 1.0,
                secondaryScaleRatio: state.secondaryScaleRatio || 0.60,
                logoAlign: state.logoAlign || 'right',
                totalComposers,
                videoFields: type === 'video' ? state : {},
            });

            newFormats[fmt] = {
                customPositions: { ...customPositions },
                titlePosition: state.titlePosition || 'top-left',
                titleScale: Number(state.titleScale) || 1.0,
                composersScale: Number(state.composersScale) || 1.0,
                secondaryScaleRatio: Number(state.secondaryScaleRatio) || 0.60,
                logoAlign: state.logoAlign || 'right',
                ...(type === 'video' ? {
                    showProgressBar: state.showProgressBar !== undefined ? state.showProgressBar : true,
                    progressBarOrientation: state.progressBarOrientation || 'horizontal',
                    progressDirection: state.progressDirection || 'crescente',
                    showEqualizer: state.showEqualizer !== undefined ? state.showEqualizer : true,
                    showLyrics: state.showLyrics !== undefined ? state.showLyrics : true,
                    lyricsMode: state.lyricsMode || 'por_palavra',
                    lyricsFontSize: state.lyricsFontSize || 28,
                } : {})
            };

            newSnapshots[fmt] = snapshot;
        }
    });

    const key = type === 'video' ? STORAGE_KEYS.DRAFT_VIDEO : STORAGE_KEYS.DRAFT_IMAGE;
    const updatedDraft = {
        name: name || currentDraft.name || '',
        type,
        formats: newFormats,
        previewSnapshot: newSnapshots,
        updatedAt: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
        try {
            localStorage.setItem(key, JSON.stringify(updatedDraft));
            window.dispatchEvent(new CustomEvent('topmidia_template_draft_updated', {
                detail: { type, draft: updatedDraft }
            }));
        } catch (_) {}
    }

    return updatedDraft;
};

/**
 * Importa o layout do Gerador de Imagens como base para o rascunho do Estúdio de Vídeos.
 * Satisfaz a regra: "Logo as configurações do gerador de imagem deverão continuar servindo como base para o estúdio de vídeos."
 */
export const importImageBaseToVideoDraft = ({
    imageSource = null, // pode ser um template de imagem ou format_states de imagem
    totalComposers = 4,
}) => {
    const videoDraft = getTemplateDraft('video');
    const newFormats = { ...videoDraft.formats };
    const newSnapshots = { ...videoDraft.previewSnapshot };

    const sourceFormats = imageSource?.formats || imageSource || {};

    ALL_FORMATS.forEach(fmt => {
        const imgFmt = sourceFormats[fmt] || {};
        const config = FORMAT_CONFIGS[fmt] || FORMAT_CONFIGS['1:1'];

        // Se o formato de imagem possui dados, ou se não possuir, derivamos da melhor resolução disponível
        const fallbackFmt = sourceFormats['1:1'] || sourceFormats['4:5'] || {};
        const activeImg = imgFmt.customPositions ? imgFmt : fallbackFmt;

        const basePositions = activeImg.customPositions ? { ...activeImg.customPositions } : {};

        // Harmoniza posições padrão para os elementos visuais exclusivos de vídeo
        if (!basePositions['progressBar']) {
            basePositions['progressBar'] = {
                x: Math.round(config.width * 0.08),
                y: Math.round(config.height * 0.92),
            };
        }
        if (!basePositions['equalizer']) {
            basePositions['equalizer'] = {
                x: Math.round(config.width * 0.50),
                y: Math.round(config.height * 0.40),
            };
        }
        if (!basePositions['lyrics']) {
            basePositions['lyrics'] = {
                x: Math.round(config.width * 0.50),
                y: Math.round(config.height * 0.86),
            };
        }

        const videoFields = {
            showProgressBar: true,
            progressBarOrientation: 'horizontal',
            progressDirection: 'crescente',
            showEqualizer: true,
            showLyrics: true,
            lyricsMode: 'por_palavra',
            lyricsFontSize: 28,
        };

        const snapshot = generateTemplateSnapshot({
            format: fmt,
            canvasWidth: config.width,
            canvasHeight: config.height,
            customPositions: basePositions,
            titlePosition: activeImg.titlePosition || 'top-left',
            titleScale: activeImg.titleScale || 1.0,
            composersScale: activeImg.composersScale || 1.0,
            secondaryScaleRatio: activeImg.secondaryScaleRatio || 0.60,
            logoAlign: activeImg.logoAlign || 'right',
            totalComposers,
            videoFields,
        });

        newFormats[fmt] = {
            customPositions: basePositions,
            titlePosition: activeImg.titlePosition || 'top-left',
            titleScale: Number(activeImg.titleScale) || 1.0,
            composersScale: Number(activeImg.composersScale) || 1.0,
            secondaryScaleRatio: Number(activeImg.secondaryScaleRatio) || 0.60,
            logoAlign: activeImg.logoAlign || 'right',
            ...videoFields,
        };

        newSnapshots[fmt] = snapshot;
    });

    const updatedDraft = {
        ...videoDraft,
        name: videoDraft.name || (imageSource?.name ? `Vídeo • ${imageSource.name}` : 'Novo Template de Vídeo'),
        formats: newFormats,
        previewSnapshot: newSnapshots,
        updatedAt: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
        try {
            localStorage.setItem(STORAGE_KEYS.DRAFT_VIDEO, JSON.stringify(updatedDraft));
            window.dispatchEvent(new CustomEvent('topmidia_template_draft_updated', {
                detail: { type: 'video', draft: updatedDraft }
            }));
        } catch (_) {}
    }

    return updatedDraft;
};

/**
 * CONVERTE O RASCUNHO EM UM TEMPLATE REUTILIZÁVEL DEFINITIVO
 * Regra obrigatória: "um salvamento só poderá ser convertido em um template quando o mesmo estiver
 * com todas as configurações dos formatos adicionados."
 */
export const convertDraftToTemplate = async (type = 'image', customName = '') => {
    const draft = getTemplateDraft(type);
    const missingFormats = ALL_FORMATS.filter(f => !draft.formats[f]);

    if (missingFormats.length > 0) {
        return {
            success: false,
            error: `Não é possível converter. Faltam os seguintes formatos no rascunho: ${missingFormats.join(', ')}. Adicione todos os 4 formatos para converter.`,
            missingFormats,
        };
    }

    const templateName = (customName || draft.name || '').trim() || (type === 'video' ? 'Meu Template de Vídeo' : 'Meu Template de Imagem');
    const templateId = `custom_${type}_${Date.now()}`;

    const newTemplate = {
        id: templateId,
        name: templateName,
        type,
        isCustom: true,
        createdAt: new Date().toISOString(),
        formats: { ...draft.formats },
        previewSnapshot: { ...draft.previewSnapshot },
    };

    // 1. Salva na lista permanente
    const saved = await saveCustomTemplate(newTemplate);
    if (!saved) {
        return { success: false, error: 'Falha ao salvar o template permanente no armazenamento.' };
    }

    // 2. Limpa a área temporária (Rascunho)
    clearTemplateDraft(type);

    return {
        success: true,
        template: newTemplate,
    };
};

/**
 * Aplica um template personalizado (ou imagem base) aos estados do formato ativo
 */
export const applyCustomTemplateToFormat = (template, format = '1:1', currentComposers = []) => {
    if (!template || !template.formats) return null;
    const normFmt = normalizeFormat(format);
    const fmtConfig = template.formats[normFmt] || template.formats['1:1'];
    if (!fmtConfig) return null;

    return {
        customPositions: { ...(fmtConfig.customPositions || {}) },
        titlePosition: fmtConfig.titlePosition || 'top-left',
        titleScale: fmtConfig.titleScale !== undefined ? fmtConfig.titleScale : 1.0,
        composersScale: fmtConfig.composersScale !== undefined ? fmtConfig.composersScale : 1.0,
        secondaryScaleRatio: fmtConfig.secondaryScaleRatio !== undefined ? fmtConfig.secondaryScaleRatio : 0.60,
        logoAlign: fmtConfig.logoAlign || 'right',
        // Propriedades adicionais de vídeo se existirem
        ...(fmtConfig.showProgressBar !== undefined ? {
            showProgressBar: fmtConfig.showProgressBar,
            progressBarOrientation: fmtConfig.progressBarOrientation || 'horizontal',
            progressDirection: fmtConfig.progressDirection || 'crescente',
            showEqualizer: fmtConfig.showEqualizer !== undefined ? fmtConfig.showEqualizer : true,
            showLyrics: fmtConfig.showLyrics !== undefined ? fmtConfig.showLyrics : true,
            lyricsMode: fmtConfig.lyricsMode || 'por_palavra',
            lyricsFontSize: fmtConfig.lyricsFontSize || 28,
        } : {})
    };
};
