
import { getImagePosition, drawImageWithZoom, wrapText, wrapTextBottomUp, log } from './utils.js';
import { TEXT_ANIMATIONS } from './text-animations.js';
import { preprocessText } from './engine-pro.js';

// v1.110: Helper unificado para quebra de linha (agora global)
export function getUniversalWrappedLines(ctx, text, maxWidth) {
    if (!text) return [];
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    words.forEach(word => {
        const testLine = currentLine + (currentLine ? ' ' : '') + word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    });
    if (currentLine) lines.push(currentLine);
    return lines;
}

// Util: quebra de texto em linhas (alinhamento left)
export function wrapTextLeft(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let cur = "";
    for (let w of words) {
        let test = cur ? (cur + " " + w) : w;
        if (ctx.measureText(test).width > maxWidth && cur) {
            lines.push(cur);
            cur = w;
        } else {
            cur = test;
        }
    }
    if (cur) lines.push(cur);
    return lines;
}

export function wrapTextCenter(ctx, text, maxWidth) {
    return wrapTextLeft(ctx, text, maxWidth);
}

export function renderUniversalStack(ctx, width, height, texts, config = {}) {
    if (!ctx || !texts) return;

    try {
        const fontSize = height * 0.025; // 2.5% da altura
        const fontFamily = texts.fontFamily || 'Outfit, Arial, sans-serif';
        const maxWidth = width * 0.9;
        const animationProgress = config.animationProgress !== undefined ? config.animationProgress : 1.0;
        const textColor = config.textColor || '#ffffff';
        const shadowColor = config.shadowColor || 'rgba(0,0,0,0.8)';
        const globalAlpha = config.alpha !== undefined ? config.alpha : 1.0;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top'; // v5.9: Fix baseline for predictable hitboxes
        const isExport = config.isExport === true;
        ctx.globalAlpha = globalAlpha * (config.useAnimation ? animationProgress : 1.0);

        // ============================================================
        // CONSTRUIR PILHA DE SEGMENTOS
        // ============================================================
        const textSegments = [];

        // 1. Texto de Chamada ("Achou seu hit?")
        if (texts.showHit && texts.hitText) {
            const size = (texts.hitTextSize || 50) * (fontSize / 50);
            textSegments.push({ id: 'hitText', type: 'wrapped', text: texts.hitText, size: size, gap: size * 0.4 });
        }

        // 2. Nome da Música (Centro do Bloco)
        if (texts.showMusicName && texts.musicName) {
            const size = (texts.musicNameSize || 70) * (fontSize / 50);
            textSegments.push({ id: 'musicName', type: 'wrapped', text: texts.musicName.toUpperCase(), size: size, gap: size * 0.4 });
        }

        // 3. Telefone (Escalável)
        if (texts.showPhone) {
            const phoneText = ((texts.prefix || '') + ' ' + (texts.telefone || texts.phone || '')).trim();
            const size = (texts.phoneSize || 50) * (fontSize / 50);
            textSegments.push({ id: 'phone', type: 'phone', text: phoneText, size: size, gap: size * 1.2 });
        }

        // 4. Compositores (Base do Bloco)
        if (texts.showComposers && texts.compositores) {
            const size = (texts.composersSize || 40) * (fontSize / 50);
            textSegments.push({ id: 'composers', type: 'wrapped', text: texts.compositores, size: size, gap: 0 });
        }

        // Diagnóstico rápido se estiver vazio (v11.5)
        if (textSegments.length === 0) {
            if (!window._universalStackWarn) {
                console.warn('[renderUniversalStack] Sem segmentos para desenhar:', texts);
                window._universalStackWarn = true;
                setTimeout(() => window._universalStackWarn = false, 5000);
            }
            ctx.restore();
            return;
        }

        // Medir altura total do bloco para posicionamento
        let totalContentHeight = 0;
        textSegments.forEach((seg, i) => {
            ctx.font = `bold ${seg.size}px ${fontFamily}`;
            if (seg.type === 'wrapped') {
                // v1.0: Using EnginePro preprocessText for line caching
                const cacheId = `${seg.id}_${seg.text}_${maxWidth}_${seg.size}_${fontFamily}`;
                const lines = preprocessText(cacheId, ctx, seg.text, maxWidth);
                seg.calculatedLines = lines;
                seg.height = lines.length * (seg.size * 1.2);
            } else if (seg.type === 'phone') {
                let currentSize = seg.size;
                ctx.font = `bold ${currentSize}px ${fontFamily}`;
                let m = ctx.measureText(seg.text);
                if (m.width > maxWidth) {
                    currentSize = seg.size * (maxWidth / m.width);
                }
                seg.finalSize = currentSize;
                seg.height = currentSize * 1.2;
            }
            totalContentHeight += Math.max(0, seg.height) + (i < textSegments.length - 1 ? seg.gap : 0);
        });
        window.lastTextSegments = textSegments;

        // Safety Scale
        const maxHeightAllowed = height * 0.45;
        let finalScale = 1.0;
        if (totalContentHeight > 0 && totalContentHeight > maxHeightAllowed) {
            finalScale = maxHeightAllowed / totalContentHeight;
        }

        // Garantir que a escala é válida
        if (isNaN(finalScale) || !isFinite(finalScale) || finalScale <= 0) {
            finalScale = 1.0;
        }


        // Posição Vertical
        const scaledHeight = totalContentHeight * finalScale;
        const position = texts.textPosition || 'base';
        let startY;

        if (position === 'topo') {
            startY = height * 0.15 + 50;
        } else if (position === 'centro') {
            startY = (height / 2) - (scaledHeight / 2);
        } else {
            startY = (height * 0.85 - 50) - scaledHeight;
        }

        // Aplicar Offset Global (Legacy)
        if (texts.yOffset) {
            startY += texts.yOffset * height;
        }

        // Aplicar Transformações
        const baseX = width / 2;
        const baseY = startY;

        ctx.translate(baseX, baseY);

        if (config.useAnimation) {
            const isEntry = config.isEntryPhase !== undefined ? config.isEntryPhase : (animationProgress < 1.0);
            const animationType = isEntry ? 'entry' : 'exit';
            const selectedAnimation = config[`${animationType}Animation`] || (isEntry ? 'slideZoomRight' : 'fadeOut');

            let animTransform = { translateX: 0, translateY: 0, scaleX: 1, scaleY: 1, rotation: 0, alpha: 1 };

            if (TEXT_ANIMATIONS && TEXT_ANIMATIONS[animationType] && TEXT_ANIMATIONS[animationType][selectedAnimation]) {
                const animFunc = TEXT_ANIMATIONS[animationType][selectedAnimation].func;
                animTransform = animFunc(animationProgress, width, height);
            } else if (window.TEXT_ANIMATIONS && window.TEXT_ANIMATIONS[animationType] && window.TEXT_ANIMATIONS[animationType][selectedAnimation]) {
                // Fallback to window global if available
                const animFunc = window.TEXT_ANIMATIONS[animationType][selectedAnimation].func;
                animTransform = animFunc(animationProgress, width, height);
            } else {
                const textOffsetX = width * 0.5 * (1 - animationProgress);
                const textScale = 0.3 + (0.7 * animationProgress);
                animTransform = { translateX: textOffsetX, translateY: 0, scaleX: textScale, scaleY: textScale, rotation: 0, alpha: 1 };
            }

            ctx.translate(animTransform.translateX, animTransform.translateY);
            if (animTransform.rotation) ctx.rotate(animTransform.rotation * Math.PI / 180);
            ctx.scale(animTransform.scaleX * finalScale, (animTransform.scaleY || animTransform.scaleX) * finalScale);
            ctx.globalAlpha = ctx.globalAlpha * animTransform.alpha;
        } else {
            ctx.scale(finalScale, finalScale);
        }

        // DESENHAR SEGMENTOS
        let currentStackY = 0;
        textSegments.forEach(seg => {
            ctx.save();
            // Aplicar Offset Individual do Segmento (v5.8)
            const segYOffset = parseFloat(texts[seg.id + 'YOffset']) || 0;
            const segOffset = segYOffset * (height / (finalScale || 1));
            ctx.translate(0, segOffset);

            // Salvar Bounding Box para Interação (Global Coords)
            seg.globalY = startY + (currentStackY * finalScale) + (segOffset * finalScale);
            seg.globalHeight = (seg.height * finalScale) * 0.85;

            if (seg.type === 'wrapped') {
                ctx.font = `bold ${seg.size}px ${fontFamily}`;
                const strokeWidth = seg.size * 0.08;
                seg.calculatedLines.forEach((line, li) => {
                    const y = currentStackY + li * (seg.size * 1.2);
                    ctx.strokeStyle = '#000000';
                    ctx.lineWidth = strokeWidth;
                    ctx.lineJoin = 'round';
                    ctx.lineCap = 'round';
                    ctx.strokeText(line, 0, y);
                    ctx.fillStyle = textColor;
                    ctx.fillText(line, 0, y);
                });
            } else if (seg.type === 'phone') {
                ctx.font = `bold ${seg.finalSize}px ${fontFamily}`;
                const strokeWidth = seg.finalSize * 0.08;
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = strokeWidth;
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                ctx.strokeText(seg.text, 0, currentStackY);
                ctx.fillStyle = textColor;
                ctx.fillText(seg.text, 0, currentStackY);
            }

            // v5.10: Draw Hover/Drag Border (Skip on Export)
            if (!isExport && typeof window.hoveredTextSegment !== 'undefined' && window.hoveredTextSegment === seg.id) {
                const boxH = seg.height * 0.85;
                const visualW = (seg.type === 'wrapped' || seg.type === 'phone') ? (maxWidth / (finalScale || 1)) * 1.1 : (maxWidth / (finalScale || 1));
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                ctx.lineWidth = 2 / (finalScale || 1);
                ctx.setLineDash([5 / (finalScale || 1), 5 / (finalScale || 1)]);
                ctx.strokeRect(-visualW / 2, currentStackY, visualW, boxH);
                ctx.setLineDash([]);
            }

            currentStackY += seg.height + (seg.gap || 0);
            ctx.restore();
        });

        ctx.restore();
    } catch (err) {
        console.error('[renderUniversalStack] ERRO CRÍTICO:', err);
        ctx.restore();
    }
}

// Função base de renderização - adaptada para canvas existente
// Função para renderizar textos com animações de entrada
export function renderTextsWithAnimation(ctx, canvas, composersText, phoneText, width, height, opts = {}) {
    const animationProgress = opts.animationProgress || 1;
    // v3.0: Sanitized for Surgical Path - Removed DOM fallbacks
    const entryAnimation = opts.entryAnimation || 'slideZoomRight';
    const exitAnimation = opts.exitAnimation || 'fadeOut';

    // v3.0: Usar flag explícita para determinar fase (ao invés de comparar progress)
    const isEntryPhase = opts.isEntryPhase !== undefined ? opts.isEntryPhase : (animationProgress < 1.0);

    // Preparar objeto de textos compatível com o motor universal
    const texts = {
        hitText: opts.hitText,
        showHit: opts.showHitText !== false,
        musicName: opts.musicName,
        showMusicName: opts.showMusicName !== false,
        prefix: opts.phonePrefix || '', // Note: No exportação passamos phoneText já formatado, mas o motor aceita phone puramente
        telefone: phoneText, // No export, phoneText já vem com prefixo e tudo
        showPhone: opts.showPhoneText !== false,
        compositores: composersText,
        showComposers: opts.showComposersText !== false,
        fontFamily: opts.fontFamily,
        textPosition: opts.textPosition || 'base',
        // Optional direct overrides
        hitTextSize: opts.hitTextSize,
        musicNameSize: opts.musicNameSize,
        phoneSize: opts.phoneSize,
        composersSize: opts.composersSize,
        yOffset: opts.yOffset
    };

    // Chamar motor universal com animação habilitada
    renderUniversalStack(ctx, width, height, texts, {
        useAnimation: true,
        animationProgress: animationProgress,
        isEntryPhase: isEntryPhase,
        entryAnimation: entryAnimation,
        exitAnimation: exitAnimation,
        textColor: opts.textColor || "#ffffff",
        alpha: 1.0, // Alpha é controlado pela animação agora
        isExport: opts.isExport
    });
}

// Função para desenhar a logo com animações - v5.80
// v5.81: Sanitized for isolated rendering
export function drawTemplateLogo(ctx, logo, img, canvasWidth, canvasHeight, currentTime = 0, previewState = null) {
    if (!logo.visible || !img || !img.complete) return;

    let lw = logo.width * canvasWidth;
    let lh = lw / (logo.aspectRatio || (img.naturalWidth / img.naturalHeight));
    let lx = logo.x * canvasWidth - lw / 2;
    let ly = logo.y * canvasHeight;

    // v5.80: Animações Smooth Move com Intensidade
    if (logo.smoothMove) {
        const intensity = logo.smoothIntensity || 1.0;
        lx += Math.sin(currentTime * 2.5) * (20 * intensity);
        ly += Math.cos(currentTime * 2.0) * (15 * intensity);
    }

    ctx.save();

    // v5.60: Animação de Entrada
    const entryAnim = logo.entryAnimation || 'none';
    const entryDuration = 1.0; // 1 segundo
    if (entryAnim !== 'none' && currentTime < entryDuration) {
        const p = currentTime / entryDuration; // progress 0 to 1
        if (entryAnim === 'fade') {
            ctx.globalAlpha *= p;
        } else if (entryAnim === 'zoom') {
            const scale = 0.5 + (0.5 * p);
            ctx.translate(lx + lw / 2, ly + lh / 2);
            ctx.scale(scale, scale);
            ctx.translate(-(lx + lw / 2), -(ly + lh / 2));
            ctx.globalAlpha *= p;
        } else if (entryAnim === 'slide_up') {
            ly += (1 - p) * 100;
            ctx.globalAlpha *= p;
        } else if (entryAnim === 'slide_down') {
            ly -= (1 - p) * 100;
            ctx.globalAlpha *= p;
        }
    }

    // Aplicar Opacidade
    ctx.globalAlpha *= (logo.opacity !== undefined ? logo.opacity : 0.95);

    // v5.1: Efeito de Sombra (se configurado ou padrão suave)
    // v6.0 Performance: Removing shadowBlur for Export since it lags 60% of rendering time
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;

    // v5.0: Bordas Arredondadas (Se aplicável)
    if (logo.borderRadius > 0) {
        // v1.140: Corrigido fórmula de arredondamento. 50% agora é círculo (radius = min_dim / 2)
        const radius = Math.min(lw, lh) * (logo.borderRadius / 100);
        ctx.beginPath();
        ctx.moveTo(lx + radius, ly);
        ctx.arcTo(lx + lw, ly, lx + lw, ly + radius, radius);
        ctx.arcTo(lx + lw, ly + lh, lx + lw - radius, ly + lh, radius);
        ctx.arcTo(lx, ly + lh, lx, ly + lh - radius, radius);
        ctx.arcTo(lx, ly, lx + radius, ly, radius);
        ctx.closePath();
        ctx.clip();
    }

    ctx.drawImage(img, lx, ly, lw, lh);

    // v5.7: Indicadores de Snap ao Centro (Migrado da engine legada)
    if (previewState && previewState.isDraggingLogo) {
        if (previewState.isLogoSnappedX || previewState.isLogoSnappedY) {
            ctx.restore(); // Restore to clean state for lines
            ctx.save();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);

            if (logo.borderRadius > 0) {
                const radius = Math.min(lw, lh) * (logo.borderRadius / 100);
                ctx.beginPath();
                ctx.moveTo(lx + radius, ly);
                ctx.arcTo(lx + lw, ly, lx + lw, ly + radius, radius);
                ctx.arcTo(lx + lw, ly + lh, lx + lw - radius, ly + lh, radius);
                ctx.arcTo(lx, ly + lh, lx, ly + lh - radius, radius);
                ctx.arcTo(lx, ly, lx + lw, ly, radius);
                ctx.closePath();
                ctx.stroke();
            } else {
                ctx.strokeRect(lx, ly, lw, lh);
            }

            // v5.8: Tooltip "Centro"
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            const label = (previewState.isLogoSnappedX && previewState.isLogoSnappedY) ? 'CENTRO PERFEITO' : 'CENTRO';
            ctx.fillText(label, lx + lw / 2, ly - 10);
        }
    }

    ctx.restore();
}

// v6.20: Função para desenhar ícone de nota musical (Colcheia)
function drawInstrumentalIcon(ctx, x, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(x, y); // Centralizar
    const scale = size / 100; // Normalizar para base 100
    ctx.scale(scale, scale);
    ctx.translate(-50, -50); // Centralizar no path

    // Desenhar Colcheia (Eighth Note)
    ctx.beginPath();
    // Haste
    ctx.moveTo(65, 10);
    ctx.lineTo(65, 75);
    // Cabeça da nota
    ctx.ellipse(50, 80, 18, 12, -0.3, 0, Math.PI * 2);
    // Bandeira
    ctx.moveTo(65, 10);
    ctx.bezierCurveTo(65, 30, 90, 40, 90, 60); // Curva da bandeira
    ctx.lineTo(90, 45); // Espessura
    ctx.bezierCurveTo(90, 25, 75, 20, 65, 10);
    ctx.fill();

    // Sombra suave para destacar
    // v6.0 Performance: Removing shadowBlur for Export
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.stroke(); // Opcional para definição

    ctx.restore();
}

export function drawCaptions(ctx, width, height, time, options = {}) {
    // v3.0: Sanitized - Prioritize passed config, fallback only if specifically allowed
    const config = options.config;
    const captionsToUse = options.captions || [];
    if (!config || !captionsToUse || captionsToUse.length === 0) return;

    if (config.visible === false) return;

    // v5.14: Support both snake_case and camelCase for timestamps (resilience)
    const getStartTime = (c) => (typeof c.startTime !== 'undefined' ? c.startTime : c.start_time);
    const getEndTime = (c) => (typeof c.endTime !== 'undefined' ? c.endTime : c.end_time);

    // Find active caption
    const activeCaption = captionsToUse.find(c => {
        const start = getStartTime(c);
        const end = getEndTime(c);
        return time >= start && time < end;
    });

    if (!activeCaption) return;

    // v6.20: Substituir texto placeholder por ícone musical
    // v6.21: Melhorar detecção de texto instrumental (Case Insensitive e Tolerante)
    const rawText = activeCaption.text ? String(activeCaption.text) : '';
    // Remover espaços extras e pontuação simples para comparação
    const cleanText = rawText.trim().toUpperCase().replace(/[.,;!]/g, '');

    // Check 1: Texto exato 'INSTRUMENTAL'
    // Check 2: Placeholder original
    // Check 3: Variantes comuns como "Instrumental." ou " instrumental "
    // Check 4: Contém 'INSTRUMENTAL' como palavra isolada (Extra safety for export)
    const isInstrumental = cleanText === 'INSTRUMENTAL' ||
        rawText === (typeof INSTRUMENTAL_PLACEHOLDER !== 'undefined' ? INSTRUMENTAL_PLACEHOLDER : 'INSTRUMENTAL') ||
        cleanText.includes('INSTRUMENTAL');

    if (isInstrumental) {
        const color = config.color || '#ffffff';
        // Responsive Settings - Base size increased for better visibility
        const baseSize = Math.max(24, width * 0.075);
        const iconSize = baseSize * 2.0; // Ícone maior que o texto base
        const yPos = (config.y || 0.8) * height; // Posição Y configurada

        drawInstrumentalIcon(ctx, width / 2, yPos, iconSize, color);
        return;
    }

    const fontName = config.fontFamily || config.font || 'Outfit';
    const style = config.animation || 'none';

    // v5.12: Correctly interpret 'mode' ('phrase' vs 'word')
    const isFullMode = (config.mode === 'phrase' || config.mode === 'full' || config.fullMode === true || !config.mode);


    const textColor = config.color || '#ffffff';
    const isBold = config.isBold !== false;
    const textCase = config.textCase || 'uppercase';

    // v5.12: Default Font Size 70% if not set
    if (typeof config.fontSize === 'undefined') config.fontSize = 70;
    const fontSizeMultiplier = (config.fontSize || 70) / 100;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Responsive Settings - Base size increased for better visibility
    const baseSize = Math.max(24, width * 0.075);
    const fontSize = baseSize * fontSizeMultiplier;
    const lineHeight = fontSize * 1.3;
    const maxLineWidth = width * 0.9;
    ctx.font = `${isBold ? 'bold' : ''} ${fontSize}px "${fontName}"`;

    // v6.25: Helper for words based on mode
    const getWords = (caption) => {
        // Se estiver em modo frase ou não houver palavras, usar o texto da frase
        if (isFullMode || !caption.words || caption.words.length === 0) {
            const parts = caption.text.trim().split(/\s+/);
            const startTime = getStartTime(caption);
            const endTime = getEndTime(caption);
            const totalDur = Math.max(0.1, endTime - startTime);
            const perWord = totalDur / parts.length;
            return parts.map((w, i) => ({
                text: w,
                start: startTime + (i * perWord),
                end: startTime + ((i + 1) * perWord)
            }));
        }
        // Caso contrário, usar as palavras já editadas
        return caption.words;
    };

    const rawWords = getWords(activeCaption);
    const spaceWidth = ctx.measureText(' ').width;

    // Layout Engine: Word Wrapping
    const lines = [];
    let currentLine = [];
    let currentLineW = 0;

    rawWords.forEach(wordObj => {
        const w = ctx.measureText(wordObj.text).width;
        if (currentLineW + w > maxLineWidth && currentLine.length > 0) {
            lines.push({ words: currentLine, width: currentLineW - spaceWidth });
            currentLine = [];
            currentLineW = 0;
        }
        currentLine.push({ ...wordObj, width: w });
        currentLineW += w + spaceWidth;
    });
    if (currentLine.length > 0) lines.push({ words: currentLine, width: currentLineW - spaceWidth });

    // Vertical Positioning
    if (typeof config.y === 'undefined') config.y = 0.8;
    const totalBlockHeight = lines.length * lineHeight;
    const blockCenterY = height * config.y;
    const startY = blockCenterY - (totalBlockHeight / 2) + (lineHeight / 2);

    // Common Styles
    ctx.fillStyle = textColor;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    // v6.0 Performance: Removing shadowBlur for Export
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    // v5.13: Draw Loop
    lines.forEach((lineObj, lineIdx) => {
        let currentX = (width - lineObj.width) / 2;
        const lineY = startY + (lineIdx * lineHeight);

        lineObj.words.forEach(word => {
            const isCurrent = time >= word.start && time < word.end;
            const isFuture = time < word.start;
            const textToDraw = textCase === 'uppercase' ? word.text.toUpperCase() : word.text;

            // v5.13: Centering for Word Mode (Always at blockCenterY)
            let drawX, drawY;
            if (!isFullMode && config.mode === 'word') {
                drawX = width / 2;
                drawY = blockCenterY;
            } else {
                drawX = currentX + (word.width / 2);
                drawY = lineY;
            }

            let shouldDraw = false;
            if (isFullMode) {
                shouldDraw = true;
            } else {
                shouldDraw = isCurrent;
            }

            // Style Overrides (Force draw all words for animations in full mode)
            if (isFullMode && ['pop', 'fade_in', 'slide_up', 'bounce', 'typewriter', 'elastic'].includes(style)) {
                shouldDraw = true;
            }

            if (shouldDraw) {
                ctx.fillText(textToDraw, drawX, drawY);
            }

            // Update X for next word
            currentX += word.width + spaceWidth;
        });
    });

    ctx.restore();
}

export function drawSubtitle(ctx, subtitle, width, height, composersBoxBottom, currentTime = 0) {
    if (!subtitle) return;

    const text = typeof subtitle === 'string' ? subtitle : subtitle.text;
    if (!text || text.trim() === '') return;

    const wordsData = subtitle.words || [];
    const refSize = Math.min(width, height);
    const fontSize = Math.round(refSize * 0.035);
    const padding = Math.round(refSize * 0.02);
    const boxMargin = Math.round(refSize * 0.03);

    ctx.save();
    ctx.font = `bold ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'left'; // Mudado para left para facilitar desenho palavra por palavra
    ctx.textBaseline = 'top';

    const maxWidth = width * 0.85;
    const words = text.split(' ');
    const lines = [];
    let currentLine = [];
    let currentLineWidth = 0;
    const spaceWidth = ctx.measureText(' ').width;

    for (let i = 0; i < words.length; i++) {
        const wordText = words[i];
        const wordWidth = ctx.measureText(wordText).width;

        if (currentLineWidth + wordWidth > maxWidth && currentLine.length > 0) {
            lines.push({ words: currentLine, width: currentLineWidth - spaceWidth });
            currentLine = [];
            currentLineWidth = 0;
        }

        // Tentar associar palavra com metadata de tempo
        // Sincronização básica por índice se os textos baterem
        const wordMeta = (wordsData.length === words.length) ? wordsData[i] : null;

        currentLine.push({
            text: wordText,
            width: wordWidth,
            startTime: wordMeta ? wordMeta.start : null,
            endTime: wordMeta ? wordMeta.end : null
        });

        currentLineWidth += wordWidth + spaceWidth;
    }
    if (currentLine.length > 0) {
        lines.push({ words: currentLine, width: currentLineWidth - spaceWidth });
    }

    const lineHeight = fontSize * 1.3;
    const boxHeight = lines.length * lineHeight + padding * 2;
    let maxBoxWidth = 0;
    for (const line of lines) {
        if (line.width > maxBoxWidth) maxBoxWidth = line.width;
    }
    maxBoxWidth += padding * 2;

    const boxX = (width - maxBoxWidth) / 2;
    const boxY = composersBoxBottom + boxMargin;

    // Desenhar Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, maxBoxWidth, boxHeight, Math.round(refSize * 0.01));
    ctx.fill();

    // Desenhar Palavras
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        let startX = (width - line.width) / 2;
        const y = boxY + padding + i * lineHeight;

        for (const wordObj of line.words) {
            // Efeito Karaoke: destacar se o tempo atual estiver no range da palavra
            const wStart = (typeof wordObj.startTime !== 'undefined' && wordObj.startTime !== null) ? wordObj.startTime : wordObj.start;
            const wEnd = (typeof wordObj.endTime !== 'undefined' && wordObj.endTime !== null) ? wordObj.endTime : wordObj.end;

            const isHighlight = (typeof wStart !== 'undefined' && wStart !== null) &&
                currentTime >= wStart &&
                currentTime <= wEnd;

            // Outline/Sombra para melhor contraste
            ctx.strokeStyle = 'rgba(0,0,0,0.8)';
            ctx.lineWidth = Math.round(fontSize * 0.1);
            ctx.lineJoin = 'round'; // v1.140: Arredondar bordas
            ctx.lineCap = 'round';
            ctx.strokeText(wordObj.text, startX, y);

            ctx.fillStyle = isHighlight ? '#ffeb3b' : '#ffffff'; // Amarelo para destaque
            ctx.fillText(wordObj.text, startX, y);

            startX += wordObj.width + spaceWidth;
        }
    }
    ctx.restore();
}

// Função para renderizar frame final com texto de chamada
// v2.83: Agora aceita selectedBackgroundType como argumento para evitar leitura do DOM no loop
// v2.84: Sanitized for Surgical Path - Removed all DOM reads from loop
export function renderFinalFrame(ctx, canvas, width, height, timeInFrame, frameDuration, activeTab, loadedImages, backgroundImages, bgColor = '#000000', fontFamily = 'Outfit') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);

    // Se houver imagens, mostrar a última imagem com zoom final
    if (typeof loadedImages !== 'undefined' && loadedImages && loadedImages.length > 0) {
        const lastImg = loadedImages[loadedImages.length - 1].img;
        const lastImagePosition = (typeof backgroundImages !== 'undefined' && backgroundImages && backgroundImages.length > 0)
            ? (backgroundImages[backgroundImages.length - 1]?.position || 'center-center')
            : 'center-center';
        
        // v1.380: Maintain consistency with engine-pro.js
        const pos = getImagePosition(lastImg, canvas, lastImagePosition);
        // Zoom final: manter no tamanho original (zoomProgress = 1)
        drawImageWithZoom(ctx, lastImg, pos, 1);
    }

    // Texto de chamada centralizado
    const textLines = [
        "Acesse,",
        "www.compositor.top,",
        "e venha ser top também!"
    ];

    const refSize = Math.min(width, height);
    const fontSize = Math.max(24, Math.round(refSize * 0.04));
    const lineHeight = fontSize * 1.5;
    const textAreaWidth = width * 0.8;
    const textAreaX = width * 0.1;

    // Calcular altura total do texto
    const textStartY = height * 0.25;

    // Animação de fade in
    const fadeProgress = Math.min(timeInFrame / 0.5, 1);
    const textAlpha = fadeProgress;

    ctx.save();
    ctx.globalAlpha = textAlpha;
    ctx.font = `bold ${fontSize}px '${fontFamily}', Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const shadowColor = '#000000e8';
    const shadowOffsetX = 3;
    const shadowOffsetY = 3;

    let currentY = textStartY;
    const centerX = textAreaX + (textAreaWidth / 2);

    for (let line of textLines) {
        // Sombra
        ctx.fillStyle = shadowColor;
        ctx.fillText(line, centerX + shadowOffsetX, currentY + shadowOffsetY);
        // Texto
        ctx.fillStyle = "#ffffff";
        ctx.fillText(line, centerX, currentY);
        currentY += lineHeight;
    }

    ctx.restore();
}

