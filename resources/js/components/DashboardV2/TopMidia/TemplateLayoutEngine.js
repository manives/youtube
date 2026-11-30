/**
 * TemplateLayoutEngine.js
 * 
 * Motor Unificado e Compartilhado de Templates de Posicionamento para:
 * - Gerador de Mídias Sociais (CanvasEngine.js / GenerateImageModal.jsx)
 * - Estúdio de Criação de Vídeos Musicais (VideoCanvasEngine.js / GenerateVideoModal.jsx)
 * 
 * Suporte completo a:
 * - 5 Templates: Clássico, Cinema, Central, Destaque, Grade
 * - 4 Formatos: 1:1 Feed (1080x1080), 4:5 Retrato (1080x1350), 9:16 Story/Reels (1080x1920), 16:9 Paisagem (1920x1080)
 * - Distribuição inteligente de 1 até 15 compositores
 * - Algoritmo Multi-Etapa de Auto-Fit com limites mínimos de segurança
 * - Validação automática contra sobreposição (validateLayout)
 * - Assistência de alinhamento magnético para arrasto manual
 */

import { FORMAT_CONFIGS, normalizeFormat, isSameComposer } from './CanvasEngine.js';

/**
 * Versão do esquema de templates para preservação de retrocompatibilidade
 */
export const TEMPLATE_ENGINE_VERSION = 1;

/**
 * Definições e metadados dos 5 Templates de Posicionamento
 */
export const TEMPLATES_CONFIG = {
    classico: {
        id: 'classico',
        name: 'Clássico',
        description: 'Destaque harmônico com coautores organizados na base',
        icon: 'fa-wand-magic-sparkles',
        mode: 'featured',
        highlightScaleFactor: 1.25,
        defaultLogoAlign: 'right',
        defaultTitlePosition: 'top-left',
    },
    cinema: {
        id: 'cinema',
        name: 'Cinema',
        description: 'Composição cinematográfica com respiro para a arte de fundo',
        icon: 'fa-film',
        mode: 'cinema',
        highlightScaleFactor: 1.15,
        defaultLogoAlign: 'right',
        defaultTitlePosition: 'top-left',
    },
    central: {
        id: 'central',
        name: 'Central',
        description: 'Simetria e alinhamento central elegante',
        icon: 'fa-bullseye',
        mode: 'featured',
        highlightScaleFactor: 1.20,
        defaultLogoAlign: 'center',
        defaultTitlePosition: 'center',
    },
    destaque: {
        id: 'destaque',
        name: 'Destaque',
        description: 'Ênfase máxima no autor principal com coautores compactos',
        icon: 'fa-star',
        mode: 'featured',
        highlightScaleFactor: 1.45,
        defaultLogoAlign: 'right',
        defaultTitlePosition: 'top-left',
    },
    grade: {
        id: 'grade',
        name: 'Grade',
        description: 'Distribuição em grade democrática para bandas e parcerias',
        icon: 'fa-table-cells-large',
        mode: 'grid',
        highlightScaleFactor: 1.05,
        defaultLogoAlign: 'right',
        defaultTitlePosition: 'top-left',
    },
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES_CONFIG);

/**
 * Partição inteligente de linhas para compositores secundários (1 a 14)
 * Retorna array onde cada item é a quantidade de colunas daquela linha
 */
export function getSecondaryRowSplits(m, isTall = false, isLandscape = false) {
    if (m <= 0) return [];
    if (m === 1) return [1];
    if (m === 2) return [2];
    if (m === 3) return [3];
    if (m === 4) return isLandscape ? [4] : [2, 2];
    if (m === 5) return isLandscape ? [5] : [3, 2];
    if (m === 6) return [3, 3];
    if (m === 7) return [4, 3];
    if (m === 8) return [4, 4];
    if (m === 9) return isTall ? [3, 3, 3] : [5, 4];
    if (m === 10) return isTall ? [4, 3, 3] : [5, 5];
    if (m === 11) return [4, 4, 3];
    if (m === 12) return [4, 4, 4];
    if (m === 13) return [5, 4, 4];
    if (m === 14) return [5, 5, 4];
    return [5, 5, 5];
}

/**
 * Partição inteligente de linhas para modo Grade (1 a 15)
 */
export function getGridRowSplits(n, isTall = false, isLandscape = false) {
    if (n <= 0) return [];
    if (n === 1) return [1];
    if (n === 2) return [2];
    if (n === 3) return isTall ? [1, 2] : [3];
    if (n === 4) return [2, 2];
    if (n === 5) return isLandscape ? [5] : [3, 2];
    if (n === 6) return isLandscape ? [6] : [3, 3];
    if (n === 7) return [4, 3];
    if (n === 8) return [4, 4];
    if (n === 9) return [3, 3, 3];
    if (n === 10) return isTall ? [4, 3, 3] : [5, 5];
    if (n === 11) return [4, 4, 3];
    if (n === 12) return [4, 4, 4];
    if (n === 13) return [5, 4, 4];
    if (n === 14) return [5, 5, 4];
    if (n === 15) return isTall ? [3, 3, 3, 3, 3] : [5, 5, 5];
    return [5, 5, 5];
}

/**
 * Partição inteligente de linhas para modo Cinema (1 a 15)
 * Garante alinhamento horizontal em linha única na base da tela para até 5 compositores (e até 6 em landscape)
 */
export function getCinemaRowSplits(n, isTall = false, isLandscape = false) {
    if (n <= 0) return [];
    if (n <= 5) return [n];
    if (n === 6) return isLandscape ? [6] : [3, 3];
    if (n === 7) return [4, 3];
    if (n === 8) return [4, 4];
    if (n === 9) return [5, 4];
    if (n === 10) return [5, 5];
    return getGridRowSplits(n, isTall, isLandscape);
}

/**
 * Testa colisão / sobreposição entre dois retângulos com margem de segurança
 */
export function boxesCollide(a, b, margin = 2) {
    if (!a || !b) return false;
    return !(
        a.x + a.width + margin <= b.x ||
        b.x + b.width + margin <= a.x ||
        a.y + a.height + margin <= b.y ||
        b.y + b.height + margin <= a.y
    );
}

/**
 * Busca posição customizada em customPositions de maneira tolerante a IDs, Nomes e BoundingBox IDs
 */
export const getCompCustomPos = (customPositions, comp) => {
    if (!customPositions || !comp) return null;

    if (comp.id !== undefined && comp.id !== null) {
        if (customPositions[comp.id]) return customPositions[comp.id];
        if (customPositions[String(comp.id)]) return customPositions[String(comp.id)];
        if (customPositions[`composer_${comp.id}`]) return customPositions[`composer_${comp.id}`];
    }

    if (comp.name) {
        if (customPositions[comp.name]) return customPositions[comp.name];
        if (customPositions[`composer_${comp.name}`]) return customPositions[`composer_${comp.name}`];
    }

    for (const key of Object.keys(customPositions)) {
        if (key.includes(String(comp.id)) || (comp.name && key.includes(comp.name))) {
            return customPositions[key];
        }
    }

    return null;
};

/**
 * Busca posição customizada em customPositions por slot visual (slot_0, slot_1, etc.)
 */
export const getSlotCustomPos = (customPositions, slotIndex, fallbackComp = null) => {
    if (!customPositions || typeof customPositions !== 'object') return null;

    const slotKey = `slot_${slotIndex}`;
    if (customPositions[slotKey]) return customPositions[slotKey];
    if (customPositions[`composer_slot_${slotIndex}`]) return customPositions[`composer_slot_${slotIndex}`];

    const hasAnySlotKey = Object.keys(customPositions).some(k => k.startsWith('slot_') || k.startsWith('composer_slot_'));
    if (!hasAnySlotKey && fallbackComp) {
        return getCompCustomPos(customPositions, fallbackComp);
    }

    return null;
};

/**
 * Resolve e ordena compositores identificando o destaque e preservando coautores
 */
export function resolveActiveComposers({
    composers = [],
    baseHighlightId = null,
    baseHighlightName = null,
    activeHighlightId = null,
    activeHighlightName = null,
}) {
    if (!composers || composers.length === 0) return { activeHighlightComp: null, orderedComposers: [] };

    let baseHighlightComp = null;
    if (baseHighlightId) {
        baseHighlightComp = composers.find(c => c.id && String(c.id) === String(baseHighlightId));
    }
    if (!baseHighlightComp && baseHighlightName) {
        baseHighlightComp = composers.find(c => isSameComposer(c, { name: baseHighlightName }));
    }
    if (!baseHighlightComp) {
        baseHighlightComp = composers.find(c => c.is_main) || composers[0];
    }

    let activeHighlightComp = null;
    if (activeHighlightId) {
        activeHighlightComp = composers.find(c => c.id && String(c.id) === String(activeHighlightId));
    }
    if (!activeHighlightComp && activeHighlightName) {
        activeHighlightComp = composers.find(c => isSameComposer(c, { name: activeHighlightName }));
    }
    if (!activeHighlightComp) {
        activeHighlightComp = composers.find(c => c.is_current_user) || baseHighlightComp;
    }

    // Ordenação: slot 0 é sempre o activeHighlightComp; os demais na sequência estável
    const remaining = composers.filter(c => !isSameComposer(c, activeHighlightComp));
    const orderedComposers = [activeHighlightComp, ...remaining];

    return { activeHighlightComp, baseHighlightComp, orderedComposers };
}

/**
 * Calcula determinística e proporcionalmente o layout completo de um template
 * 
 * @param {Object} params
 * @returns {Object} Layout calculado com posições de título, logo, compositores e bounding boxes
 */
export function calculateTemplateLayout({
    canvasWidth = 1080,
    canvasHeight = 1080,
    format = '1:1',
    templateId = 'classico',
    songTitle = '',
    subtitle = '',
    titlePosition = 'top-left',
    titleScale = 1.0,
    showLogo = true,
    logoAlign = 'right',
    composers = [],
    baseHighlightId = null,
    baseHighlightName = null,
    activeHighlightId = null,
    activeHighlightName = null,
    secondaryScaleRatio = 0.60,
    composersScale = 1.0,
    customPositions = {},
    theme = null,
}) {
    const normFormat = normalizeFormat(format);
    let tmplConfig = TEMPLATES_CONFIG[templateId];
    if (!tmplConfig) {
        tmplConfig = {
            id: templateId,
            name: 'Personalizado',
            description: 'Template de posicionamento personalizado',
            icon: 'fa-wand-magic-sparkles',
            mode: 'featured',
            highlightScaleFactor: 1.20,
            defaultLogoAlign: 'right',
            defaultTitlePosition: 'top-left',
            isCustom: true,
        };
    }

    const isLandscape = canvasWidth > canvasHeight;
    const isTall = canvasHeight > 1500;
    const isPortrait = canvasHeight > canvasWidth && !isTall;

    // 1. ÁREA SEGURA (Safe Area) proporcional (5% das bordas)
    const safeMarginX = Math.round(canvasWidth * 0.05);
    const safeMarginY = Math.round(canvasHeight * 0.05);
    const safeArea = {
        left: safeMarginX,
        top: safeMarginY,
        right: canvasWidth - safeMarginX,
        bottom: canvasHeight - safeMarginY,
        width: canvasWidth - safeMarginX * 2,
        height: canvasHeight - safeMarginY * 2,
    };

    // 2. LOGO BOX
    const logoRatio = isLandscape ? (0.30 * 0.75) : 0.30;
    const logoW = Math.round(canvasWidth * logoRatio);
    const logoH = Math.round(logoW * 0.16);

    let defaultLogoX;
    if (logoAlign === 'left') {
        defaultLogoX = safeArea.left;
    } else if (logoAlign === 'center') {
        defaultLogoX = Math.round((canvasWidth - logoW) / 2);
    } else {
        defaultLogoX = safeArea.right - logoW;
    }
    const defaultLogoY = safeArea.top;

    const customLogo = customPositions['logo'];
    const finalLogoX = (customLogo && typeof customLogo.x === 'number')
        ? Math.max(0, Math.min(canvasWidth - logoW, customLogo.x))
        : defaultLogoX;
    const finalLogoY = (customLogo && typeof customLogo.y === 'number')
        ? Math.max(0, Math.min(canvasHeight - logoH, customLogo.y))
        : defaultLogoY;

    const logoBox = {
        id: 'logo',
        type: 'logo',
        x: finalLogoX,
        y: finalLogoY,
        width: logoW,
        height: logoH,
        protectedMargin: 24,
    };

    // 3. TÍTULO BOX
    const normTitleScale = Math.max(0.20, Math.min(1.40, Number(titleScale) || 1.0));
    let titleW = Math.round(canvasWidth * (isLandscape ? 0.38 : (tmplConfig.id === 'central' ? 0.70 : 0.48)) * normTitleScale);
    let titleH = Math.round((isLandscape ? 130 : 150) * normTitleScale);

    let defaultTitleX;
    if (titlePosition === 'top-right' || (tmplConfig.id !== 'central' && logoAlign === 'left')) {
        defaultTitleX = safeArea.right - titleW;
    } else if (tmplConfig.id === 'central' || titlePosition === 'center') {
        defaultTitleX = Math.round((canvasWidth - titleW) / 2);
    } else {
        defaultTitleX = safeArea.left;
    }
    let defaultTitleY = safeArea.top + 10;

    // Se o logo estiver na mesma área horizontal do título e na mesma altura, afasta o título
    if (logoAlign === 'right' && defaultTitleX + titleW > logoBox.x - 20) {
        if (titlePosition !== 'top-right') {
            titleW = Math.min(titleW, Math.max(200, logoBox.x - defaultTitleX - 25));
        }
    }

    const customTitle = customPositions['title'];
    const finalTitleX = (customTitle && typeof customTitle.x === 'number')
        ? Math.max(0, Math.min(canvasWidth - titleW, customTitle.x))
        : defaultTitleX;
    const finalTitleY = (customTitle && typeof customTitle.y === 'number')
        ? Math.max(0, Math.min(canvasHeight - titleH, customTitle.y))
        : defaultTitleY;

    const titleBox = {
        id: 'title',
        type: 'title',
        x: finalTitleX,
        y: finalTitleY,
        width: titleW,
        height: titleH,
        scale: normTitleScale,
    };

    // 4. ÁREA DOS COMPOSITORES
    let compAreaTop = Math.max(titleBox.y + titleBox.height, logoBox.y + logoBox.height) + 18;
    let compAreaBottom = safeArea.bottom;
    let compAreaLeft = safeArea.left;
    let compAreaRight = safeArea.right;

    if (isLandscape && tmplConfig.id !== 'central' && tmplConfig.id !== 'cinema' && tmplConfig.mode !== 'cinema') {
        compAreaLeft = Math.round(canvasWidth * 0.46);
        compAreaTop = Math.max(safeArea.top + 20, logoBox.y + logoBox.height + 15);
    }

    const availableW = compAreaRight - compAreaLeft;
    const availableH = compAreaBottom - compAreaTop;

    // 5. RESOLUÇÃO DOS COMPOSITORES (1 a 15)
    const { activeHighlightComp, orderedComposers } = resolveActiveComposers({
        composers,
        baseHighlightId,
        baseHighlightName,
        activeHighlightId,
        activeHighlightName,
    });

    const total = orderedComposers.length;
    const calculatedComposers = [];
    const warnings = [];

    if (total === 0) {
        return {
            templateId: tmplConfig.id,
            templateVersion: TEMPLATE_ENGINE_VERSION,
            format: normFormat,
            canvasWidth,
            canvasHeight,
            safeArea,
            title: titleBox,
            logo: logoBox,
            composers: [],
            boundingBoxes: [titleBox, logoBox],
            validation: { valid: true, collisions: [], outOfBounds: [], warnings: [] },
        };
    }

    // Fatores de escala configuráveis
    const userScaleFactor = Math.max(0.50, Math.min(1.50, Number(composersScale) || 1.0));
    const clampedSecScale = Math.max(0.40, Math.min(0.80, Number(secondaryScaleRatio) || 0.60));

    let baseHighRadius = isLandscape ? 130 : (isTall ? 135 : 125);
    baseHighRadius = Math.round(baseHighRadius * userScaleFactor * (tmplConfig.highlightScaleFactor || 1.20));

    // CASO A: Apenas 1 Compositor
    if (total === 1) {
        const comp = orderedComposers[0];
        let defaultCx = isLandscape ? compAreaLeft + availableW * 0.50 : canvasWidth / 2;
        let r = Math.round(baseHighRadius * 1.15);
        const pillW = Math.min(260, r * 2);
        const bW = Math.max(r * 2 + 12, pillW);
        const bH = r * 2 + 48;
        let defaultCy = (tmplConfig.id === 'cinema' || tmplConfig.mode === 'cinema')
            ? Math.round(compAreaBottom - bH / 2 - 16)
            : compAreaTop + availableH * 0.50;

        const custom = getSlotCustomPos(customPositions, 0, comp);
        const cx = (custom?.x !== undefined) ? custom.x : defaultCx;
        const cy = (custom?.y !== undefined) ? custom.y : defaultCy;

        calculatedComposers.push({
            id: `composer_${comp?.id || 0}`,
            type: 'composer',
            comp,
            slotIndex: 0,
            slotKey: 'slot_0',
            cx,
            cy,
            radius: r,
            textScale: 1.0,
            isHighlight: false,
            isHighlighted: false,
            width: bW,
            height: bH,
            x: cx - bW / 2,
            y: cy - r - 10,
        });
    }

    // CASO CINEMA: Modo Cinema (2 a 15 Compositores alinhados horizontalmente na base da tela)
    else if (tmplConfig.id === 'cinema' || tmplConfig.mode === 'cinema') {
        const splits = getCinemaRowSplits(total, isTall, isLandscape);
        const rows = splits.length;
        const maxCols = Math.max(...splits);

        let highR = baseHighRadius;
        if (rows === 1) {
            highR = Math.round(baseHighRadius * (total <= 2 ? 0.95 : (total === 3 ? 0.85 : (total === 4 ? 0.76 : 0.68))));
        } else {
            highR = Math.round(baseHighRadius * (rows === 2 ? 0.60 : 0.48));
        }
        let secR = Math.round(highR * Math.max(0.72, clampedSecScale));
        let fitBoxes = [];

        // AUTO-FIT MULTI-ETAPAS PARA MODO CINEMA
        for (let attempt = 0; attempt < 10; attempt++) {
            let rowBoxes = [];
            let hasCollision = false;

            let curSecTextScale = Math.max(0.55, secR / 100);
            let secPillW = Math.min(210 * curSecTextScale, secR * 2);
            let secBW = Math.max(secR * 2 + 8, secPillW);
            let secBH = secR * 2 + Math.round(42 * curSecTextScale);

            let curHighTextScale = Math.max(0.65, highR / 110);
            let highPillW = Math.min(260 * curHighTextScale, highR * 2);
            let highBW = Math.max(highR * 2 + 12, highPillW);
            let highBH = highR * 2 + Math.round(46 * curHighTextScale);

            // Verifica largura máxima das linhas
            let maxRowElementsW = 0;
            for (let rIdx = 0; rIdx < rows; rIdx++) {
                let cCount = splits[rIdx];
                let rowW = (rIdx === 0)
                    ? (highBW + (cCount - 1) * secBW)
                    : (cCount * secBW);
                if (rowW > maxRowElementsW) maxRowElementsW = rowW;
            }

            let minGapX = 12;
            if (maxRowElementsW + (maxCols - 1) * minGapX > availableW) {
                highR = Math.max(38, Math.round(highR * 0.90));
                secR = Math.max(26, Math.round(secR * 0.88));
                continue;
            }

            let gapY = Math.max(14, 20);
            let totalRowsH = (rows === 1) ? Math.max(highBH, secBH) : (highBH + (rows - 1) * (secBH + gapY));
            if (totalRowsH > availableH) {
                highR = Math.max(38, Math.round(highR * 0.90));
                secR = Math.max(26, Math.round(secR * 0.88));
                continue;
            }

            // Ancoragem na base do Canvas / SafeArea (deixando a arte de fundo com total respiro)
            const bottomBaselineCy = Math.round(compAreaBottom - (rows === 1 ? Math.max(highBH, secBH) : secBH) / 2 - 16);

            let currentSlot = 0;

            for (let rowIdx = 0; rowIdx < rows; rowIdx++) {
                let colsInRow = splits[rowIdx];
                let isFirstRow = (rowIdx === 0);

                // No modo cinema com linha única, TODOS os compositores compartilham exatamente o mesmo cy
                let rowCy;
                if (rows === 1) {
                    rowCy = bottomBaselineCy;
                } else {
                    let offsetFromBottom = (rows - 1 - rowIdx);
                    rowCy = bottomBaselineCy - offsetFromBottom * (secBH + gapY);
                }

                let rowElementsW = isFirstRow
                    ? (highBW + (colsInRow - 1) * secBW)
                    : (colsInRow * secBW);

                let remainingW = availableW - rowElementsW;
                let gapX = Math.max(12, Math.min(36, remainingW / (colsInRow + 1)));
                let actualRowW = rowElementsW + (colsInRow - 1) * gapX;
                let rowStartX = compAreaLeft + (availableW - actualRowW) / 2;

                let currentX = rowStartX;

                for (let colIdx = 0; colIdx < colsInRow; colIdx++) {
                    let isHighlight = (isFirstRow && colIdx === 0);
                    let r = isHighlight ? highR : secR;
                    let bW = isHighlight ? highBW : secBW;
                    let bH = isHighlight ? highBH : secBH;
                    let textScale = isHighlight ? curHighTextScale : curSecTextScale;

                    let defaultCx = Math.round(currentX + bW / 2);
                    let defaultCy = rowCy;

                    let comp = orderedComposers[currentSlot];
                    const custom = getSlotCustomPos(customPositions, currentSlot, comp);
                    let cx = (custom?.x !== undefined) ? custom.x : defaultCx;
                    let cy = (custom?.y !== undefined) ? custom.y : defaultCy;

                    let itemBox = {
                        id: `composer_${comp?.id || currentSlot}`,
                        type: 'composer',
                        comp,
                        slotIndex: currentSlot,
                        slotKey: `slot_${currentSlot}`,
                        cx,
                        cy,
                        radius: r,
                        textScale,
                        isHighlight,
                        isHighlighted: isHighlight,
                        width: bW,
                        height: bH,
                        x: cx - bW / 2,
                        y: cy - r - 10,
                    };

                    if (boxesCollide(itemBox, titleBox, 2)) {
                        hasCollision = true;
                    }

                    rowBoxes.push(itemBox);
                    currentX += bW + gapX;
                    currentSlot++;
                }
            }

            for (let i = 0; i < rowBoxes.length; i++) {
                for (let j = i + 1; j < rowBoxes.length; j++) {
                    if (boxesCollide(rowBoxes[i], rowBoxes[j], 2)) {
                        hasCollision = true;
                        break;
                    }
                }
                if (hasCollision) break;
            }

            if (!hasCollision || attempt === 9) {
                fitBoxes = rowBoxes;
                break;
            }

            highR = Math.max(38, Math.round(highR * 0.90));
            secR = Math.max(26, Math.round(secR * 0.88));
        }

        calculatedComposers.push(...fitBoxes);
    }

    // CASO B: 2 Compositores (Slot 0 e Slot 1)
    else if (total === 2) {
        let r = Math.round(baseHighRadius * 0.95);
        let pillW = Math.min(240, r * 2);
        let bW = Math.max(r * 2 + 10, pillW);
        let bH = r * 2 + 46;
        let spacing = Math.max(bW + 24, r * 2 + 36);
        let totalW = spacing + bW;

        let startX = isLandscape
            ? compAreaLeft + (availableW - totalW) / 2 + bW / 2
            : (canvasWidth - totalW) / 2 + bW / 2;
        let defaultCy = compAreaTop + availableH * 0.50;

        let defaultCx0 = startX;
        let defaultCx1 = startX + spacing;

        const custom0 = getSlotCustomPos(customPositions, 0, orderedComposers[0]);
        const custom1 = getSlotCustomPos(customPositions, 1, orderedComposers[1]);

        let cx0 = (custom0?.x !== undefined) ? custom0.x : defaultCx0;
        let cy0 = (custom0?.y !== undefined) ? custom0.y : defaultCy;
        let cx1 = (custom1?.x !== undefined) ? custom1.x : defaultCx1;
        let cy1 = (custom1?.y !== undefined) ? custom1.y : defaultCy;

        // Salvaguarda anti-colisão entre os 2
        const minCenterDist = (r * 2) + 20;
        if (Math.hypot(cx0 - cx1, cy0 - cy1) < minCenterDist) {
            cx0 = defaultCx0;
            cy0 = defaultCy;
            cx1 = defaultCx1;
            cy1 = defaultCy;
        }

        calculatedComposers.push(
            {
                id: `composer_${orderedComposers[0]?.id || 0}`,
                type: 'composer',
                comp: orderedComposers[0],
                slotIndex: 0,
                slotKey: 'slot_0',
                cx: cx0,
                cy: cy0,
                radius: r,
                textScale: 1.0,
                isHighlight: true,
                isHighlighted: true,
                width: bW,
                height: bH,
                x: cx0 - bW / 2,
                y: cy0 - r - 10,
            },
            {
                id: `composer_${orderedComposers[1]?.id || 1}`,
                type: 'composer',
                comp: orderedComposers[1],
                slotIndex: 1,
                slotKey: 'slot_1',
                cx: cx1,
                cy: cy1,
                radius: r,
                textScale: 1.0,
                isHighlight: true,
                isHighlighted: true,
                width: bW,
                height: bH,
                x: cx1 - bW / 2,
                y: cy1 - r - 10,
            }
        );
    }

    // CASO C: Modo Grade (3 a 15 Compositores com distribuição em linhas balanceadas)
    else if (tmplConfig.mode === 'grid') {
        const splits = getGridRowSplits(total, isTall, isLandscape);
        const rows = splits.length;
        const maxCols = Math.max(...splits);

        let r = Math.round(baseHighRadius * (rows === 1 ? 0.90 : (rows === 2 ? 0.72 : (rows === 3 ? 0.54 : 0.44))));
        let fitBoxes = [];

        // AUTO-FIT MULTI-ETAPAS PARA GRADE
        for (let attempt = 0; attempt < 8; attempt++) {
            let rowBoxes = [];
            let currentTextScale = Math.max(0.60, r / 110);
            let pillW = Math.min(220 * currentTextScale, r * 2);
            let bW = Math.max(r * 2 + 8, pillW);
            let bH = r * 2 + Math.round(42 * currentTextScale);

            let gapX = Math.max(12, (availableW - maxCols * bW) / (maxCols + 1));
            let gapY = Math.max(14, (availableH - rows * bH) / (rows + 1));

            let totalGridH = rows * bH + (rows - 1) * gapY;
            if (totalGridH > availableH || (maxCols * bW + (maxCols - 1) * gapX) > availableW) {
                r = Math.max(32, Math.round(r * 0.90));
                continue;
            }

            let startGridY = compAreaTop + (availableH - totalGridH) / 2;
            let currentSlot = 0;
            let hasCollision = false;

            for (let rowIdx = 0; rowIdx < rows; rowIdx++) {
                let colsInRow = splits[rowIdx];
                let rowW = colsInRow * bW + (colsInRow - 1) * gapX;
                let rowStartX = compAreaLeft + (availableW - rowW) / 2;
                let rowY = startGridY + rowIdx * (bH + gapY);

                for (let colIdx = 0; colIdx < colsInRow; colIdx++) {
                    let defaultCx = Math.round(rowStartX + colIdx * (bW + gapX) + bW / 2);
                    let defaultCy = Math.round(rowY + r + 10);
                    let comp = orderedComposers[currentSlot];

                    const custom = getSlotCustomPos(customPositions, currentSlot, comp);
                    const cx = (custom?.x !== undefined) ? custom.x : defaultCx;
                    const cy = (custom?.y !== undefined) ? custom.y : defaultCy;

                    let itemBox = {
                        id: `composer_${comp?.id || currentSlot}`,
                        type: 'composer',
                        comp,
                        slotIndex: currentSlot,
                        slotKey: `slot_${currentSlot}`,
                        cx,
                        cy,
                        radius: r,
                        textScale: currentTextScale,
                        isHighlight: currentSlot === 0,
                        isHighlighted: currentSlot === 0,
                        width: bW,
                        height: bH,
                        x: cx - bW / 2,
                        y: cy - r - 10,
                    };

                    rowBoxes.push(itemBox);
                    currentSlot++;
                }
            }

            // Checagem de colisões internas
            for (let i = 0; i < rowBoxes.length; i++) {
                for (let j = i + 1; j < rowBoxes.length; j++) {
                    if (boxesCollide(rowBoxes[i], rowBoxes[j], 2)) {
                        hasCollision = true;
                        break;
                    }
                }
                if (hasCollision) break;
            }

            if (!hasCollision || attempt === 7) {
                fitBoxes = rowBoxes;
                break;
            }
            r = Math.max(32, Math.round(r * 0.88));
        }

        calculatedComposers.push(...fitBoxes);
    }

    // CASO D: Modo Destaque / Clássico / Cinema / Central (Slot 0 em Destaque + Slots 1..N-1 em Linhas Secundárias)
    else {
        const splits = getSecondaryRowSplits(total - 1, isTall, isLandscape);
        const rows = splits.length;
        const maxCols = Math.max(...splits);

        let highR = baseHighRadius;
        let secR = Math.round(highR * clampedSecScale);
        let fitBoxes = [];

        // AUTO-FIT MULTI-ETAPAS PARA DESTAQUE + SECUNDÁRIOS
        for (let attempt = 0; attempt < 10; attempt++) {
            let rowBoxes = [];
            let curSecTextScale = Math.max(0.60, secR / 100);
            let secPillW = Math.min(210 * curSecTextScale, secR * 2);
            let secBW = Math.max(secR * 2 + 8, secPillW);
            let secBH = secR * 2 + Math.round(42 * curSecTextScale);

            let highPillW = Math.min(260, highR * 2);
            let highBW = Math.max(highR * 2 + 12, highPillW);
            let highBH = highR * 2 + 46;

            // Posição de destaque conforme template
            let defaultHighCx, defaultHighCy;
            if (isLandscape) {
                defaultHighCx = Math.round(compAreaLeft + availableW * 0.50);
                defaultHighCy = Math.round(compAreaTop + highR + 10);
            } else if (isTall) {
                defaultHighCx = Math.round(canvasWidth / 2);
                defaultHighCy = Math.round(compAreaTop + availableH * 0.28);
            } else if (tmplConfig.id === 'central') {
                defaultHighCx = Math.round(canvasWidth / 2);
                defaultHighCy = Math.round(compAreaTop + highR + 15);
            } else {
                // 1:1 Feed ou 4:5 Retrato
                defaultHighCx = Math.round(canvasWidth * 0.70);
                defaultHighCy = Math.round(compAreaTop + highR + 20);
            }

            const customSlot0 = getSlotCustomPos(customPositions, 0, orderedComposers[0]);
            let cx0 = (customSlot0?.x !== undefined) ? customSlot0.x : defaultHighCx;
            let cy0 = (customSlot0?.y !== undefined) ? customSlot0.y : defaultHighCy;

            let highBox = {
                id: `composer_${orderedComposers[0]?.id || 0}`,
                type: 'composer',
                comp: orderedComposers[0],
                slotIndex: 0,
                slotKey: 'slot_0',
                cx: cx0,
                cy: cy0,
                radius: highR,
                textScale: 1.0,
                isHighlight: true,
                isHighlighted: true,
                width: highBW,
                height: highBH,
                x: cx0 - highBW / 2,
                y: cy0 - highR - 10,
            };

            // Área secundária abaixo do destaque
            let secAreaTop = Math.max(highBox.y + highBox.height + 16, compAreaTop + availableH * 0.44);
            let secAreaH = compAreaBottom - secAreaTop;

            let gapX = Math.max(10, (availableW - maxCols * secBW) / (maxCols + 1));
            let gapY = Math.max(12, (secAreaH - rows * secBH) / (rows + 1));
            let totalSecH = rows * secBH + (rows - 1) * gapY;

            if (totalSecH > secAreaH || (maxCols * secBW + (maxCols - 1) * gapX) > availableW) {
                highR = Math.max(55, Math.round(highR * 0.90));
                secR = Math.max(32, Math.round(secR * 0.88));
                continue;
            }

            let startSecY = secAreaTop + Math.max(0, (secAreaH - totalSecH) / 2);
            let currentSlot = 1;
            let hasCollision = false;

            for (let rowIdx = 0; rowIdx < rows; rowIdx++) {
                let colsInRow = splits[rowIdx];
                let rowW = colsInRow * secBW + (colsInRow - 1) * gapX;
                let rowStartX = compAreaLeft + (availableW - rowW) / 2;
                let rowY = startSecY + rowIdx * (secBH + gapY);

                for (let colIdx = 0; colIdx < colsInRow; colIdx++) {
                    let defaultCx = Math.round(rowStartX + colIdx * (secBW + gapX) + secBW / 2);
                    let defaultCy = Math.round(rowY + secR + 10);
                    let comp = orderedComposers[currentSlot];

                    const custom = getSlotCustomPos(customPositions, currentSlot, comp);
                    let cx = (custom?.x !== undefined) ? custom.x : defaultCx;
                    let cy = (custom?.y !== undefined) ? custom.y : defaultCy;

                    // Salvaguarda: se custom colidir diretamente com o destaque, restaura default
                    if (Math.hypot(cx - cx0, cy - cy0) < (highR + secR * 0.5)) {
                        cx = defaultCx;
                        cy = defaultCy;
                    }

                    let itemBox = {
                        id: `composer_${comp?.id || currentSlot}`,
                        type: 'composer',
                        comp,
                        slotIndex: currentSlot,
                        slotKey: `slot_${currentSlot}`,
                        cx,
                        cy,
                        radius: secR,
                        textScale: curSecTextScale,
                        isHighlight: false,
                        isHighlighted: false,
                        width: secBW,
                        height: secBH,
                        x: cx - secBW / 2,
                        y: cy - secR - 10,
                    };

                    if (boxesCollide(itemBox, highBox, 2)) {
                        hasCollision = true;
                    }
                    rowBoxes.push(itemBox);
                    currentSlot++;
                }
            }

            for (let i = 0; i < rowBoxes.length; i++) {
                for (let j = i + 1; j < rowBoxes.length; j++) {
                    if (boxesCollide(rowBoxes[i], rowBoxes[j], 2)) {
                        hasCollision = true;
                        break;
                    }
                }
                if (hasCollision) break;
            }

            if (!hasCollision || attempt === 9) {
                fitBoxes = [highBox, ...rowBoxes];
                break;
            }

            highR = Math.max(55, Math.round(highR * 0.88));
            secR = Math.max(32, Math.round(secR * 0.86));
        }

        calculatedComposers.push(...fitBoxes);
    }

    // 6. VALIDAÇÃO AUTOMÁTICA DO LAYOUT
    const allBoxes = [titleBox, ...(showLogo ? [logoBox] : []), ...calculatedComposers];
    const validation = validateLayout({
        canvasWidth,
        canvasHeight,
        safeArea,
        boxes: allBoxes,
    });

    return {
        templateId: tmplConfig.id,
        templateVersion: TEMPLATE_ENGINE_VERSION,
        format: normFormat,
        canvasWidth,
        canvasHeight,
        safeArea,
        areas: {
            titleArea: { x: titleBox.x, y: titleBox.y, width: titleBox.width, height: titleBox.height },
            logoArea: { x: logoBox.x, y: logoBox.y, width: logoBox.width, height: logoBox.height },
            composersArea: { x: compAreaLeft, y: compAreaTop, width: availableW, height: availableH },
        },
        title: titleBox,
        logo: logoBox,
        composers: calculatedComposers,
        boundingBoxes: allBoxes,
        validation,
    };
}

/**
 * Validação rigorosa de posições: detecta elementos fora do canvas ou em sobreposição mútua
 */
export function validateLayout({
    canvasWidth = 1080,
    canvasHeight = 1080,
    safeArea = null,
    boxes = [],
}) {
    const collisions = [];
    const outOfBounds = [];
    const warnings = [];

    // Checagem de limites do Canvas
    boxes.forEach(box => {
        if (!box) return;
        const boxX = box.x !== undefined ? box.x : (box.cx !== undefined ? box.cx - (box.width || 0)/2 : 0);
        const boxY = box.y !== undefined ? box.y : (box.cy !== undefined ? box.cy - (box.height || 0)/2 : 0);
        const boxW = box.width || (box.radius ? box.radius * 2 : 100);
        const boxH = box.height || (box.radius ? box.radius * 2 : 100);

        if (boxX < 0 || boxY < 0 || boxX + boxW > canvasWidth || boxY + boxH > canvasHeight) {
            outOfBounds.push({
                id: box.id || box.slotKey || 'element',
                type: box.type || 'composer',
                x: boxX,
                y: boxY,
                width: boxW,
                height: boxH,
            });
        }
    });

    // Checagem de colisões par a par
    for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
            const b1 = boxes[i];
            const b2 = boxes[j];
            if (!b1 || !b2) continue;

            if (boxesCollide(b1, b2, 2)) {
                collisions.push({
                    a: b1.id || b1.slotKey || 'elem_a',
                    b: b2.id || b2.slotKey || 'elem_b',
                });
            }
        }
    }

    const valid = (collisions.length === 0 && outOfBounds.length === 0);

    if (collisions.length > 0) {
        warnings.push(`Existem ${collisions.length} sobreposição(ões) entre elementos no layout.`);
    }
    if (outOfBounds.length > 0) {
        warnings.push(`Existem ${outOfBounds.length} elemento(s) ultrapassando as bordas do canvas.`);
    }

    return {
        valid,
        collisions,
        outOfBounds,
        warnings,
    };
}

/**
 * Calcula guias magnéticas para snapping durante o arrasto manual
 */
export function computeMagneticGuides({
    targetBox,
    otherBoxes = [],
    canvasWidth = 1080,
    canvasHeight = 1080,
    snapThreshold = 18,
}) {
    if (!targetBox) return { guides: [], snappedX: null, snappedY: null };

    const guides = [];
    const isCenterBased = targetBox.cx !== undefined;
    const boxW = targetBox.width || (targetBox.radius ? targetBox.radius * 2 : 100);
    const boxH = targetBox.height || (targetBox.radius ? targetBox.radius * 2 : 100);
    const boxCenterX = isCenterBased ? targetBox.cx : (targetBox.x + boxW / 2);
    const boxCenterY = isCenterBased ? targetBox.cy : (targetBox.y + boxH / 2);

    // Alvos em X (Centro do canvas e centros dos outros elementos)
    const targetsX = [{ x: canvasWidth / 2, id: 'center_x' }];
    otherBoxes.forEach(ob => {
        if (!ob || ob.id === targetBox.id) return;
        const obCenterX = ob.cx !== undefined ? ob.cx : (ob.x + (ob.width || 0) / 2);
        if (isFinite(obCenterX)) targetsX.push({ x: obCenterX, id: ob.id });
    });

    let bestX = null;
    let minDiffX = snapThreshold + 1;
    targetsX.forEach(t => {
        const diff = Math.abs(boxCenterX - t.x);
        if (diff <= snapThreshold && diff < minDiffX) {
            minDiffX = diff;
            bestX = t.x;
        }
    });

    let snappedX = null;
    if (bestX !== null) {
        snappedX = isCenterBased ? bestX : Math.round(bestX - boxW / 2);
        guides.push({ type: 'vertical', x: bestX });
    }

    // Alvos em Y (Centro do canvas e centros dos outros elementos)
    const targetsY = [{ y: canvasHeight / 2, id: 'center_y' }];
    otherBoxes.forEach(ob => {
        if (!ob || ob.id === targetBox.id) return;
        const obCenterY = ob.cy !== undefined ? ob.cy : (ob.y + (ob.height || 0) / 2);
        if (isFinite(obCenterY)) targetsY.push({ y: obCenterY, id: ob.id });
    });

    let bestY = null;
    let minDiffY = snapThreshold + 1;
    targetsY.forEach(t => {
        const diff = Math.abs(boxCenterY - t.y);
        if (diff <= snapThreshold && diff < minDiffY) {
            minDiffY = diff;
            bestY = t.y;
        }
    });

    let snappedY = null;
    if (bestY !== null) {
        snappedY = isCenterBased ? bestY : Math.round(bestY - boxH / 2);
        guides.push({ type: 'horizontal', y: bestY });
    }

    return { guides, snappedX, snappedY };
}
