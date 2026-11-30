/**
 * TopMídia CanvasEngine
 * Motor gráfico para renderização de mídias sociais (Feed 1:1 e Stories 9:16)
 * com parametrização visual idêntica à referência:
 * - Fonte "Sunset Brush Font" no título e assinaturas.
 * - Título no canto superior esquerdo ocupando 50% da largura com rotação e brush streak.
 * - Badge "compositor principal" removido.
 * - Quando 2 compositores: ambas as fotos com exatamente o mesmo tamanho.
 * - Quando 3+ compositores: o usuário logado que está gerando a mídia ganha destaque visual proeminente.
 * - Pill badge com link de perfil (https://compositor.top/p/{slug}) abaixo de cada compositor.
 */

import {
    calculateTemplateLayout,
    TEMPLATES_CONFIG,
    TEMPLATE_IDS,
    validateLayout,
    computeMagneticGuides,
    TEMPLATE_ENGINE_VERSION,
} from './TemplateLayoutEngine.js';

// Helper para carregar as fontes Sunset Brush e Playball dinamicamente
let fontLoadPromise = null;
export const ensureFontLoaded = () => {
    if (!fontLoadPromise) {
        fontLoadPromise = (async () => {
            try {
                if (typeof window !== 'undefined' && 'fonts' in document) {
                    const sunsetFont = new FontFace('Sunset Brush', 'url(/fonts/SunsetBrush.ttf)');
                    const playballFont = new FontFace('Playball', 'url(/fonts/Playball.ttf)');
                    const montserratBold = new FontFace('Montserrat', 'url(/fonts/Montserrat-Bold.ttf)', { weight: '100 700', style: 'normal' });
                    const montserratBlack = new FontFace('Montserrat', 'url(/fonts/Montserrat-Black.ttf)', { weight: '800 900', style: 'normal' });
                    const montserratItalic = new FontFace('Montserrat', 'url(/fonts/Montserrat-Black.ttf)', { weight: '100 900', style: 'italic' });
                    const [loadedSunset, loadedPlayball, loadedBold, loadedBlack, loadedItalic] = await Promise.all([
                        sunsetFont.load().catch(e => console.warn('[TopMidia] Erro ao carregar Sunset Brush:', e)),
                        playballFont.load().catch(e => console.warn('[TopMidia] Erro ao carregar Playball:', e)),
                        montserratBold.load().catch(e => console.warn('[TopMidia] Erro ao carregar Montserrat Bold:', e)),
                        montserratBlack.load().catch(e => console.warn('[TopMidia] Erro ao carregar Montserrat Black:', e)),
                        montserratItalic.load().catch(e => console.warn('[TopMidia] Erro ao carregar Montserrat Italic:', e)),
                    ]);
                    if (loadedSunset) document.fonts.add(loadedSunset);
                    if (loadedPlayball) document.fonts.add(loadedPlayball);
                    if (loadedBold) document.fonts.add(loadedBold);
                    if (loadedBlack) document.fonts.add(loadedBlack);
                    if (loadedItalic) document.fonts.add(loadedItalic);
                    await document.fonts.ready;
                }
            } catch (e) {
                console.warn('[TopMidia] Aviso ao carregar fontes:', e);
            }
        })();
    }
    return fontLoadPromise;
};

// Helper para carregar imagens assincronamente
export const loadImage = (src) => {
    return new Promise((resolve) => {
        if (!src) {
            resolve(null);
            return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => {
            console.warn('[TopMidia] Erro ao carregar imagem:', src);
            resolve(null);
        };
        img.src = src;
    });
};

/**
 * Desenha uma imagem preenchendo o canvas estilo 'object-fit: cover'
 * com suporte aos 7 filtros fotográficos e controle de zoom e reposicionamento (pan)
 * com limitação matemática estrita que impede qualquer borda vazia.
 */
const drawCoverImage = (ctx, img, x, y, width, height, filters = {}, bgZoom = 1.0, bgPanX = 0, bgPanY = 0) => {
    if (!img) {
        const grad = ctx.createLinearGradient(x, y, x + width, y + height);
        grad.addColorStop(0, '#1e1b4b');
        grad.addColorStop(0.5, '#312e81');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, width, height);
        return;
    }

    const zoom = Math.max(1.0, Number(bgZoom) || 1.0);
    const imgRatio = img.width / img.height;
    const targetRatio = width / height;
    let baseSw, baseSh;

    if (imgRatio > targetRatio) {
        baseSh = img.height;
        baseSw = img.height * targetRatio;
    } else {
        baseSw = img.width;
        baseSh = img.width / targetRatio;
    }

    // O zoom reduz a janela de recorte na imagem de origem, ampliando o enquadramento no canvas
    const sw = baseSw / zoom;
    const sh = baseSh / zoom;

    // Centro padrão da imagem
    const defaultSx = (img.width - sw) / 2;
    const defaultSy = (img.height - sh) / 2;

    // Folga máxima para deslocamento nas extremidades (nunca ultrapassa os limites da imagem)
    const maxSlackX = (img.width - sw) / 2;
    const maxSlackY = (img.height - sh) / 2;

    // Normaliza panX e panY entre -1 e 1
    const clampedPanX = Math.max(-1, Math.min(1, Number(bgPanX) || 0));
    const clampedPanY = Math.max(-1, Math.min(1, Number(bgPanY) || 0));

    // sx e sy finais, garantindo matematicamente que fiquem entre 0 e (img.width - sw) e 0 e (img.height - sh)
    let sx = defaultSx + (clampedPanX * maxSlackX);
    let sy = defaultSy + (clampedPanY * maxSlackY);

    sx = Math.max(0, Math.min(img.width - sw, sx));
    sy = Math.max(0, Math.min(img.height - sh, sy));

    const exposure = Number(filters?.exposure) || 0;
    const contrast = Number(filters?.contrast) || 0;
    const saturation = Number(filters?.saturation) || 0;
    const temperature = Number(filters?.temperature) || 0;
    const tint = Number(filters?.tint) || 0;
    const highlights = Number(filters?.highlights) || 0;
    const shadows = Number(filters?.shadows) || 0;

    ctx.save();

    // 1. Filtros CSS diretos acelerados por hardware:
    // Exposição (brightness), Contraste (contrast), Saturação (saturate), Matiz (hue-rotate)
    const brightnessVal = Math.max(0, 1 + (exposure / 100));
    const contrastVal = Math.max(0, 1 + (contrast / 100));
    const saturateVal = Math.max(0, 1 + (saturation / 100));
    const hueVal = tint * 1.8;

    const filterList = [
        `brightness(${brightnessVal})`,
        `contrast(${contrastVal})`,
        `saturate(${saturateVal})`,
        `hue-rotate(${hueVal}deg)`,
    ];

    try {
        ctx.filter = filterList.join(' ');
    } catch (e) {
        // Fallback caso ctx.filter não seja suportado em browsers legados
    }

    ctx.drawImage(img, sx, sy, sw, sh, x, y, width, height);
    ctx.filter = 'none';
    ctx.restore();

    // 2. Temperatura: Calidez âmbar/quente (+) ou Frieza ciano/azul (-)
    if (temperature !== 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        if (temperature > 0) {
            const alpha = Math.min(0.55, (temperature / 100) * 0.45);
            ctx.fillStyle = `rgba(255, 140, 20, ${alpha})`;
        } else {
            const alpha = Math.min(0.55, (Math.abs(temperature) / 100) * 0.45);
            ctx.fillStyle = `rgba(20, 140, 255, ${alpha})`;
        }
        ctx.fillRect(x, y, width, height);
        ctx.restore();
    }

    // 3. Altas Luzes (Highlights): Realce via 'screen' ou atenuação via 'multiply'
    if (highlights !== 0) {
        ctx.save();
        if (highlights > 0) {
            ctx.globalCompositeOperation = 'screen';
            const alpha = Math.min(0.5, (highlights / 100) * 0.4);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        } else {
            ctx.globalCompositeOperation = 'multiply';
            const alpha = Math.min(0.4, (Math.abs(highlights) / 100) * 0.35);
            ctx.fillStyle = `rgba(180, 180, 180, ${1 - alpha})`;
        }
        ctx.fillRect(x, y, width, height);
        ctx.restore();
    }

    // 4. Sombras (Shadows): Abertura via 'screen' ou aprofundamento via 'multiply'
    if (shadows !== 0) {
        ctx.save();
        if (shadows > 0) {
            ctx.globalCompositeOperation = 'screen';
            const alpha = Math.min(0.45, (shadows / 100) * 0.4);
            ctx.fillStyle = `rgba(80, 80, 90, ${alpha})`;
        } else {
            ctx.globalCompositeOperation = 'multiply';
            const alpha = Math.min(0.55, (Math.abs(shadows) / 100) * 0.45);
            ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
        }
        ctx.fillRect(x, y, width, height);
        ctx.restore();
    }

    // 5. Vinheta suave e adaptativa ao formato (preserva a iluminação e vivacidade dos atores em 16:9, 9:16 e 1:1)
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    ctx.scale(width / 2, height / 2);
    const vignette = ctx.createRadialGradient(0, 0, 0.45, 0, 0, 1.25);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0.0)');
    vignette.addColorStop(0.60, 'rgba(10, 5, 25, 0.12)');
    vignette.addColorStop(0.85, 'rgba(10, 5, 25, 0.35)');
    vignette.addColorStop(1, 'rgba(5, 2, 15, 0.60)');
    ctx.fillStyle = vignette;
    ctx.fillRect(-1.5, -1.5, 3, 3);
    ctx.restore();

    ctx.save();
    const topGrad = ctx.createLinearGradient(0, y, 0, y + height * 0.35);
    topGrad.addColorStop(0, 'rgba(10, 6, 25, 0.42)');
    topGrad.addColorStop(1, 'rgba(10, 6, 25, 0.0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(x, y, width, height * 0.35);
    ctx.restore();
};

/**
 * Desenha uma pincelada orgânica estilizada atrás de uma linha de texto,
 * com extremidades rasgadas e brilho neon configurado conforme o tema ativo
 */
const drawLineBrushStroke = (ctx, x, y, width, height, theme = null) => {
    ctx.save();

    const glowColor = theme?.glow || 'rgba(168, 85, 247, 0.95)';
    const brushColor = theme?.brush || 'rgba(126, 34, 206, 0.72)';
    const accentGlow = theme?.accent || 'rgba(192, 38, 211, 0.45)';

    // Pincelada Principal no Tema
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 28;
    ctx.fillStyle = brushColor;

    ctx.beginPath();
    // Extremidade esquerda com cerdas rasgadas
    ctx.moveTo(x - 28, y + height * 0.45);
    ctx.lineTo(x - 12, y + height * 0.15);
    ctx.lineTo(x - 20, y + height * 0.05);
    ctx.lineTo(x + 5, y - 3);
    // Borda superior irregular
    ctx.lineTo(x + width * 0.4, y - 5);
    ctx.lineTo(x + width * 0.8, y + 2);
    ctx.lineTo(x + width + 18, y - 2);
    // Extremidade direita com cerdas
    ctx.lineTo(x + width + 35, y + height * 0.35);
    ctx.lineTo(x + width + 22, y + height * 0.65);
    ctx.lineTo(x + width + 30, y + height * 0.9);
    // Borda inferior
    ctx.lineTo(x + width * 0.75, y + height + 6);
    ctx.lineTo(x + width * 0.3, y + height + 4);
    ctx.lineTo(x - 5, y + height + 3);
    ctx.lineTo(x - 24, y + height * 0.75);
    ctx.closePath();
    ctx.fill();

    // Destaque interno de brilho neon
    ctx.shadowBlur = 12;
    ctx.fillStyle = accentGlow;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + height * 0.35);
    ctx.lineTo(x + width * 0.5, y + 2);
    ctx.lineTo(x + width + 12, y + height * 0.4);
    ctx.lineTo(x + width * 0.6, y + height * 0.8);
    ctx.lineTo(x + 5, y + height * 0.75);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
};

/**
 * Desenha a marca branca da compositor.top (/images/logo-branca-1000.svg)
 * com 30% da largura da imagem, margem de respiro de 10% e área protegida de 30px.
 * O alinhamento fica estritamente restrito aos slots: esquerda, centro e direita.
 */
const drawLogo = (ctx, logoImg, canvasWidth, canvasHeight, align = 'right', customPos = null) => {
    if (!logoImg) return null;

    // Margem de respiro de 10% da resolução:
    // Horizontal (X): 10% da largura da imagem (192px em 16:9, 108px em 1:1)
    // Vertical (Y): 10% da altura da imagem (108px em 16:9, 108px em 1:1)
    const isLandscape = canvasWidth > canvasHeight;
    // Na resolução 16:9 (paisagem), o tamanho da logo é reduzido em 25% (de 30% para 22.5% da largura)
    const logoRatio = isLandscape ? (0.30 * 0.75) : 0.30;
    const marginX = canvasWidth * 0.10;
    const marginY = canvasHeight * 0.10;
    const logoW = canvasWidth * logoRatio;
    const aspectRatio = logoImg.width ? (logoImg.height / logoImg.width) : 0.16;
    const logoH = logoW * aspectRatio;

    const leftX = marginX;
    const centerX = (canvasWidth - logoW) / 2;
    const rightX = canvasWidth - marginX - logoW;

    let x;
    let y = marginY;

    if (customPos && typeof customPos.x === 'number') {
        // Movimentação livre pelo Canvas respeitando os limites da imagem
        x = Math.max(0, Math.min(canvasWidth - logoW, customPos.x));
        y = typeof customPos.y === 'number'
            ? Math.max(0, Math.min(canvasHeight - logoH, customPos.y))
            : marginY;
    } else {
        if (align === 'left') {
            x = leftX;
        } else if (align === 'center') {
            x = centerX;
        } else {
            // right (padrão no canto superior direito)
            x = rightX;
        }
    }

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
    ctx.drawImage(logoImg, x, y, logoW, logoH);
    ctx.restore();

    return {
        id: 'logo',
        type: 'logo',
        x,
        y,
        width: logoW,
        height: logoH,
        protectedMargin: 30, // 30px de área protegida
    };
};

/**
 * Desenha o título com a fonte "Sunset Brush Font" e subtítulo/gênero.
 * O container do título é fixo em 50% da largura da imagem (preservando a quebra de linhas original)/**
 * Renderiza o título e o gênero musical com a fonte 'Sunset Brush' e rotação de -5.5 graus.
 * O redimensionamento (titleScale) aumenta proporcionalmente o nome da música e o gênero.
 * RESTRIÇÃO CRÍTICA: Não posiciona o título em cima da logomarca (detecção de colisão ativa).
 */
const drawSunsetBrushTitle = (ctx, title, subtitle, canvasWidth, position = 'top-left', titleScale = 1.0, customPos = null, logoBox = null, canvasHeight = null, theme = null) => {
    ctx.save();

    const scale = Math.max(0.20, Math.min(1.40, Number(titleScale) || 1.0));
    // Container fixo em 50% da largura conforme regra de diagramação
    const maxWidth = canvasWidth * 0.50;
    const angle = -5.5 * (Math.PI / 180);

    const marginX = canvasWidth * 0.10;
    const marginY = (canvasHeight || canvasWidth) * 0.10;
    let originX, originY;

    if (customPos && typeof customPos.x === 'number' && typeof customPos.y === 'number') {
        originX = customPos.x;
        originY = customPos.y;
    } else if (position === 'top-right') {
        originX = canvasWidth - marginX - maxWidth;
        originY = marginY + 10;
    } else if (position === 'center') {
        originX = Math.round((canvasWidth - maxWidth) / 2);
        originY = marginY + 10;
    } else {
        // top-left (padrão)
        originX = marginX;
        originY = marginY + 10;
    }

    const words = (title || 'Título da Música').split(' ');
    const lines = [];
    let currentLine = '';

    const baseFontSize = words.length <= 2 ? 86 : (words.length <= 4 ? 74 : 62);
    const fontSize = Math.round(baseFontSize * scale);
    ctx.font = `${fontSize}px 'Sunset Brush', 'Sunset Brush Font', cursive, sans-serif`;

    for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = fontSize * 1.05;
    let totalBlockHeight = lines.length * lineHeight;
    if (subtitle) {
        const subSpacing = Math.round(20 * scale);
        const subFontSize = Math.max(11, Math.round(15 * scale));
        totalBlockHeight += subSpacing + subFontSize + 12;
    }

    // RESTRIÇÃO: Auto-evitação da logomarca apenas quando a posição NÃO for personalizada pelo usuário
    if (!customPos && logoBox) {
        const pMargin = logoBox.protectedMargin || 30;
        const logoL = logoBox.x - pMargin;
        const logoR = logoBox.x + logoBox.width + pMargin;
        const logoT = logoBox.y - pMargin;
        const logoB = logoBox.y + logoBox.height + pMargin;

        const titleL = originX;
        const titleR = originX + maxWidth;
        const titleT = originY;
        const titleB = originY + totalBlockHeight;

        // Se houver qualquer sobreposição com a logomarca e sua área protegida
        if (titleL < logoR && titleR > logoL && titleT < logoB && titleB > logoT) {
            // Empurra o título para baixo da logomarca com margem de respiro
            originY = Math.max(originY, logoB + 14);
        }
    }

    ctx.translate(originX, originY);
    ctx.rotate(angle);

    let maxLineWidth = 0;

    // Desenha uma pincelada atrás de cada linha de texto proporcional ao novo tamanho
    lines.forEach((line, index) => {
        const lineY = index * lineHeight;
        const metrics = ctx.measureText(line);
        if (metrics.width > maxLineWidth) maxLineWidth = metrics.width;
        const lineWidth = Math.min(maxWidth, metrics.width);
        drawLineBrushStroke(ctx, 0, lineY + Math.round(6 * scale), lineWidth, fontSize * 0.72, theme);
    });

    // Renderiza as linhas do texto em Sunset Brush com glow vibrante
    ctx.textBaseline = 'top';
    const textGlow = theme?.glow || 'rgba(168, 85, 247, 0.95)';
    lines.forEach((line, index) => {
        const lineY = index * lineHeight;

        ctx.save();
        ctx.shadowColor = textGlow;
        ctx.shadowBlur = Math.round(24 * scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(line, 0, lineY);
        ctx.restore();

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = Math.round(8 * scale);
        ctx.shadowOffsetX = Math.round(3 * scale);
        ctx.shadowOffsetY = Math.round(4 * scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(line, 0, lineY);
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(line, 0, lineY);
    });

    // Subtítulo (gênero / tagline) escalonado proporcionalmente logo abaixo do título
    if (subtitle) {
        const subSpacing = Math.round(20 * scale);
        const subY = lines.length * lineHeight + subSpacing;
        const subFontSize = Math.max(11, Math.round(15 * scale));
        const subTracking = Math.max(2, Math.round(4 * scale));
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = '#f8fafc';
        ctx.font = `800 ${subFontSize}px 'Montserrat', -apple-system, sans-serif`;
        ctx.letterSpacing = `${subTracking}px`;
        ctx.fillText(subtitle.toUpperCase(), 4, subY);
        const subMetrics = ctx.measureText(subtitle.toUpperCase());
        if (subMetrics.width > maxLineWidth) maxLineWidth = subMetrics.width;
        ctx.restore();
    }

    ctx.restore();

    const actualWidth = Math.min(maxWidth, Math.max(maxLineWidth, 140));

    return {
        id: 'title',
        type: 'title',
        x: originX,
        y: originY,
        width: actualWidth,
        height: totalBlockHeight,
    };
};

/**
 * Desenha borda circular de pincelada (brush border) para as fotos dos compositores,
 * com o visual de cerdas rasgadas e brilho neon no tema ativo
 */
const drawCircularBrushBorder = (ctx, cx, cy, radius, isHighlighted = false, theme = null) => {
    ctx.save();

    const brushColor = isHighlighted 
        ? (theme?.accent || 'rgba(236, 72, 153, 0.95)') 
        : (theme?.primary || 'rgba(168, 85, 247, 0.95)');
    const glowColor = isHighlighted 
        ? (theme?.glow || 'rgba(244, 114, 182, 0.95)') 
        : (theme?.glow || 'rgba(192, 132, 252, 0.9)');
    const accentColor = theme?.dark || 'rgba(126, 34, 206, 0.85)';

    // Glow externo intenso
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = isHighlighted ? 30 : 20;

    // Escala proporcional dos traços do brush para manter harmonia mesmo com 15 compositores
    const strokeScale = Math.max(0.40, Math.min(1.0, radius / 120));

    // 1. Cerdas e pinceladas dinâmicas ao redor da circunferência
    const segments = 24;
    const angleStep = (Math.PI * 2) / segments;

    for (let i = 0; i < segments; i++) {
        const a1 = i * angleStep;
        const a2 = (i + 1.25) * angleStep;
        const jitter = ((i % 3) - 1) * 3 * strokeScale;
        const r1 = radius + 6 * strokeScale + jitter;

        ctx.beginPath();
        ctx.arc(cx, cy, r1, a1, a2);
        ctx.strokeStyle = i % 2 === 0 ? brushColor : accentColor;
        ctx.lineWidth = (7 + (i % 4)) * strokeScale;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Cerdas salientes estilizadas a cada 3 segmentos
        if (i % 3 === 0) {
            const bristleAngle = a1 + angleStep * 0.5;
            const bristleLen = (8 + ((i * 7) % 8)) * strokeScale;
            const bx1 = cx + Math.cos(bristleAngle) * (radius + 4 * strokeScale);
            const by1 = cy + Math.sin(bristleAngle) * (radius + 4 * strokeScale);
            const bx2 = cx + Math.cos(bristleAngle) * (radius + 4 * strokeScale + bristleLen);
            const by2 = cy + Math.sin(bristleAngle) * (radius + 4 * strokeScale + bristleLen);

            ctx.beginPath();
            ctx.moveTo(bx1, by1);
            ctx.lineTo(bx2, by2);
            ctx.strokeStyle = glowColor;
            ctx.lineWidth = 2.5 * strokeScale;
            ctx.stroke();
        }
    }

    // 2. Anel interno branco puro
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 2 * strokeScale, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = (isHighlighted ? 4.5 : 3.5) * strokeScale;
    ctx.stroke();

    ctx.restore();
};

/**
 * Desenha foto circular com borda de brush neon
 */
const drawBrushCircularAvatar = (ctx, img, fallbackText, cx, cy, radius, isHighlighted = false, theme = null) => {
    // 1. Desenha borda de pincelada externa
    drawCircularBrushBorder(ctx, cx, cy, radius, isHighlighted, theme);

    // 2. Recorte circular e foto
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (img) {
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, cx - radius, cy - radius, radius * 2, radius * 2);
    } else {
        const grad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
        grad.addColorStop(0, theme?.primary || '#4f46e5');
        grad.addColorStop(1, theme?.dark || '#312e81');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(radius * 0.7)}px 'Playball', cursive, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const initial = (fallbackText || 'C').charAt(0).toUpperCase();
        ctx.fillText(initial, cx, cy);
    }

    ctx.restore();
};

/**
 * Desenha o Pill Badge com link de perfil https://compositor.top/p/{slug}
 */
const drawProfileLinkPill = (ctx, url, cx, cy, theme = null, textScale = 1.0) => {
    ctx.save();
    const clampedScale = Math.max(0.60, Math.min(1.0, Number(textScale) || 1.0));
    const height = Math.round(30 * clampedScale);
    const text = url || 'https://compositor.top';
    const fontSize = Math.max(8.5, Math.round(11 * clampedScale));
    ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
    const textWidth = ctx.measureText(text).width;
    const minW = Math.round(180 * clampedScale);
    const width = Math.min(Math.round(330 * clampedScale), Math.max(textWidth + Math.round(44 * clampedScale), minW));
    const radius = height / 2;
    const x = cx - width / 2;
    const y = cy - height / 2;

    // Sombra do pill
    ctx.shadowColor = 'rgba(0, 0, 0, 0.70)';
    ctx.shadowBlur = 12 * clampedScale;
    ctx.shadowOffsetY = 4 * clampedScale;

    // Fundo do pill
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, width, height, radius);
    } else {
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + width, y, x + width, y + height, radius);
        ctx.arcTo(x + width, y + height, x, y + height, radius);
        ctx.arcTo(x, y + height, x, y, radius);
        ctx.arcTo(x, y, x + width, y, radius);
        ctx.closePath();
    }
    ctx.fillStyle = 'rgba(20, 10, 44, 0.92)';
    ctx.fill();

    // Borda neon no tema
    ctx.strokeStyle = theme?.glow || 'rgba(192, 132, 252, 0.70)';
    ctx.lineWidth = 1.8 * clampedScale;
    ctx.stroke();

    ctx.shadowColor = 'transparent';

    // Ícone de link 🔗
    ctx.fillStyle = theme?.glow || '#e9d5ff';
    ctx.font = `${Math.round(12 * clampedScale)}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔗', x + Math.round(10 * clampedScale), cy);

    // Texto da URL
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
    ctx.fillText(text, x + Math.round(26 * clampedScale), cy);

    ctx.restore();
    return width;
};

/**
 * Desenha o card do compositor com foto em borda de brush, nome script em Playball e pill badge
 */
const drawComposerBlock = (ctx, comp, img, cx, cy, radius, isHighlighted = false, slotIndex = 0, theme = null, textScale = 1.0) => {
    const clampedScale = Math.max(0.60, Math.min(1.0, Number(textScale) || 1.0));

    // 1. Foto circular com anéis e cerdas de brush
    drawBrushCircularAvatar(ctx, img, comp.name, cx, cy, radius, isHighlighted, theme);

    // 2. Nome do compositor com a fonte Playball (Google Fonts)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#ffffff';
    const baseFontSize = isHighlighted ? 44 : (radius >= 110 ? 38 : Math.max(26, Math.round(radius * 0.36)));
    const nameFontSize = Math.max(14, Math.round(baseFontSize * clampedScale));
    ctx.font = `${nameFontSize}px 'Playball', 'Caveat', cursive, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const nameY = cy + radius + Math.round(12 * clampedScale);
    ctx.fillText(comp.name || 'Compositor', cx, nameY);
    ctx.restore();

    // 3. Pill Badge com a URL de perfil https://compositor.top/p/{slug}
    const pillY = nameY + nameFontSize + Math.round(12 * clampedScale);
    const profileUrl = comp.profile_url || `https://compositor.top/p/${comp.slug || 'perfil'}`;
    const pillWidth = drawProfileLinkPill(ctx, profileUrl, cx, pillY, theme, clampedScale);

    const totalHeight = (pillY + 16 * clampedScale) - (cy - radius);
    const totalWidth = Math.max((radius + 18) * 2, pillWidth);

    const compIdentifier = comp.id || comp.name || 'comp';
    return {
        id: `composer_slot_${slotIndex}`,
        type: 'composer',
        slotIndex,
        slotKey: `slot_${slotIndex}`,
        composerId: compIdentifier,
        composerName: comp.name,
        cx,
        cy,
        radius,
        pillWidth,
        pillY,
        nameY,
        textScale: clampedScale,
        x: cx - totalWidth / 2,
        y: cy - radius - 15,
        width: totalWidth,
        height: totalHeight + 15,
    };
};

/**
 * Desenha guias magnéticas de alinhamento ao arrastar elementos
 */
const drawMagneticGuides = (ctx, guides, canvasWidth, canvasHeight) => {
    if (!guides || guides.length === 0) return;

    ctx.save();
    ctx.strokeStyle = '#38bdf8'; // Ciano neon
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 6]);
    ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
    ctx.shadowBlur = 8;

    guides.forEach(g => {
        ctx.beginPath();
        if (g.type === 'vertical') {
            ctx.moveTo(g.x, 0);
            ctx.lineTo(g.x, canvasHeight);
        } else if (g.type === 'horizontal') {
            ctx.moveTo(0, g.y);
            ctx.lineTo(canvasWidth, g.y);
        }
        ctx.stroke();
    });

    ctx.restore();
};

/**
 * Configurações e proporções dos 4 formatos suportados:
 * 1:1 (Feed Quadrado), 4:5 (Feed Retrato), 9:16 (Stories/Reels), 16:9 (Paisagem/Vídeo)
 */
export const FORMAT_CONFIGS = {
    '1:1': {
        id: '1:1',
        label: 'Feed Quadrado',
        sublabel: '1080 x 1080 px',
        width: 1080,
        height: 1080,
        aspectRatio: '1/1',
        aspectClass: 'w-full max-w-[420px] aspect-square',
    },
    '4:5': {
        id: '4:5',
        label: 'Feed Retrato',
        sublabel: '1080 x 1350 px',
        width: 1080,
        height: 1350,
        aspectRatio: '4/5',
        aspectClass: 'h-full max-h-[460px] aspect-[4/5]',
    },
    '9:16': {
        id: '9:16',
        label: 'Story / Reels',
        sublabel: '1080 x 1920 px',
        width: 1080,
        height: 1920,
        aspectRatio: '9/16',
        aspectClass: 'h-full max-h-[480px] aspect-[9/16]',
    },
    '16:9': {
        id: '16:9',
        label: 'Paisagem / Banner',
        sublabel: '1920 x 1080 px',
        width: 1920,
        height: 1080,
        aspectRatio: '16/9',
        aspectClass: 'w-full max-w-[500px] aspect-[16/9]',
    },
};

export const normalizeFormat = (fmt) => {
    if (fmt === 'feed') return '1:1';
    if (fmt === 'story') return '9:16';
    if (FORMAT_CONFIGS[fmt]) return fmt;
    return '1:1';
};

/**
 * Normaliza strings para comparação flexível de nomes de compositores (sem acentos e minúsculas)
 */
export const normalizeComposerString = (str) => {
    if (!str) return '';
    return str
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
};

/**
 * Compara se dois objetos de compositor referem-se à mesma pessoa
 */
export const isSameComposer = (c1, c2) => {
    if (!c1 || !c2) return false;
    if (c1.id !== undefined && c1.id !== null && c2.id !== undefined && c2.id !== null) {
        if (String(c1.id) === String(c2.id)) return true;
    }
    const n1 = normalizeComposerString(c1.name);
    const n2 = normalizeComposerString(c2.name);
    return !!(n1 && n2 && n1 === n2);
};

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
        const normTarget = normalizeComposerString(comp.name);
        for (const key of Object.keys(customPositions)) {
            const cleanKey = key.replace(/^composer_/, '');
            if (normalizeComposerString(cleanKey) === normTarget) {
                return customPositions[key];
            }
        }
    }
    return null;
};

/**
 * Busca posição customizada em customPositions por slot visual (slot_0, slot_1, etc.),
 * com fallback transparente para posições legadas salvas por compositor
 */
export const getSlotCustomPos = (customPositions, slotIndex, fallbackComp = null) => {
    if (!customPositions || typeof customPositions !== 'object') return null;
    const slotKey = `slot_${slotIndex}`;
    if (customPositions[slotKey]) return customPositions[slotKey];
    if (customPositions[`composer_slot_${slotIndex}`]) return customPositions[`composer_slot_${slotIndex}`];

    // Se customPositions já possui QUALQUER chave moderna de slot ('slot_0', 'slot_1', etc.),
    // NUNCA fazer fallback para IDs/nomes de compositores, pois isso causa vazamento de coordenadas
    // entre slots diferentes quando um compositor é colocado em destaque e arrastado.
    const hasAnySlotKey = Object.keys(customPositions).some(k => k.startsWith('slot_') || k.startsWith('composer_slot_'));
    if (!hasAnySlotKey && fallbackComp) {
        return getCompCustomPos(customPositions, fallbackComp);
    }
    return null;
};

/**
 * Resolve e calcula coordenadas dos compositores garantindo margem mínima de 30px,
 * escala proporcional dos coautores nos 4 formatos de tela, e INVERSÃO INTELIGENTE DE POSIÇÕES (SWAP)
 * baseada em SLOTS VISUAIS ESTÁVEIS (slot_0 = Destaque, slot_1..N = Coautores).
 * 
 * Agora conectado diretamente ao TemplateLayoutEngine.js unificado, suportando:
 * - 1 a 15 compositores
 * - Todos os 5 templates de posicionamento
 * - 4 formatos determinísticos
 * - Preservação estrita de customPositions (arraste manual)
 */
export const calculateComposerCoordinates = ({
    composers = [],
    format = '1:1',
    templateId = 'classico',
    secondaryScaleRatio = 0.60,
    customPositions = {},
    canvasWidth = 1080,
    canvasHeight = 1080,
    baseHighlightId = null,
    baseHighlightName = null,
    activeHighlightId = null,
    activeHighlightName = null,
    composersScale = 1.0,
    titlePosition = 'top-left',
    titleScale = 1.0,
    showLogo = true,
    logoAlign = 'right',
    theme = null,
}) => {
    const layout = calculateTemplateLayout({
        canvasWidth,
        canvasHeight,
        format,
        templateId: templateId || 'classico',
        titlePosition,
        titleScale,
        showLogo,
        logoAlign,
        composers,
        baseHighlightId,
        baseHighlightName,
        activeHighlightId,
        activeHighlightName,
        secondaryScaleRatio,
        composersScale,
        customPositions,
        theme,
    });

    return layout.composers;
};

/**
 * Função principal de renderização do TopMídia com super-sampling 2x (Ultra HD / sem serrilhado)
 * com suporte aos 4 formatos (1:1, 4:5, 9:16, 16:9) e aos 7 filtros de imagem de fundo
 */
export const renderTopMidiaCanvas = async (canvas, {
    music,
    format = '1:1', // '1:1', '4:5', '9:16' ou '16:9'
    templateId = 'classico', // 'classico', 'cinema', 'central', 'destaque', 'grade'
    titlePosition = 'top-left', // 'top-left' ou 'top-right'
    titleScale = 1.0, // 0.20 a 1.40 (escala proporcional do título e gênero)
    subtitleText = '',
    customTitle = '',
    composers = [],
    secondaryScaleRatio = 0.60, // 0.40 a 0.80
    composersScale = 1.0, // Escala proporcional geral de todos os compositores (0.50 a 1.80)
    logoAlign = 'right', // 'left', 'center', 'right'
    showLogo = true,
    filters = {}, // { exposure, contrast, saturation, temperature, tint, highlights, shadows }
    bgZoom = 1.0,
    bgPanX = 0,
    bgPanY = 0,
    coverImageObj = null,
    composerImageObjs = {},
    logoImageObj = null,
    customPositions = {}, // { title: {x, y}, logo: {x, y}, [composerId]: {x, y} }
    magneticGuides = [], // [{ type: 'vertical', x }, { type: 'horizontal', y }]
    baseHighlightId = null,
    baseHighlightName = null,
    theme = null,
    isPromoter = false,
    exportScale = 2, // 2x super-sampling para máxima nitidez
}) => {
    if (!canvas) return [];

    await ensureFontLoaded();

    const ctx = canvas.getContext('2d');
    if (!ctx) return [];

    const actualShowLogo = isPromoter ? true : showLogo;
    const actualComposers = isPromoter ? [] : composers;

    const normFormat = normalizeFormat(format);
    const config = FORMAT_CONFIGS[normFormat] || FORMAT_CONFIGS['1:1'];
    const baseWidth = config.width;
    const baseHeight = config.height;

    // Resolução 2x ultra-nítida no buffer do Canvas (Retina / 4K / sem serrilhado)
    canvas.width = baseWidth * exportScale;
    canvas.height = baseHeight * exportScale;

    // Escala todas as operações de desenho mantendo sistema de coordenadas base
    ctx.setTransform(exportScale, 0, 0, exportScale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 1. Desenhar imagem de capa com filtros fotográficos, zoom, pan, vinheta cinematográfica e proteção de logo (paridade 1:1 com Estúdio de Vídeo)
    drawCoverImage(ctx, coverImageObj, 0, 0, baseWidth, baseHeight, filters, bgZoom, bgPanX, bgPanY);

    const boundingBoxes = [];

    // Pre-estimativa da posição da logo para proteção do título
    let estimatedLogoBox = null;
    if (actualShowLogo && logoImageObj) {
        const isLandscape = baseWidth > baseHeight;
        const logoRatio = isLandscape ? (0.30 * 0.75) : 0.30;
        const marginX = baseWidth * 0.10;
        const marginY = baseHeight * 0.10;
        const logoW = baseWidth * logoRatio;
        const aspectRatio = logoImageObj.width ? (logoImageObj.height / logoImageObj.width) : 0.16;
        const logoH = logoW * aspectRatio;
        const leftX = marginX;
        const centerX = (baseWidth - logoW) / 2;
        const rightX = baseWidth - marginX - logoW;

        const customLogoPos = customPositions['logo'];
        let lx, ly = marginY;
        if (customLogoPos && typeof customLogoPos.x === 'number') {
            lx = Math.max(0, Math.min(baseWidth - logoW, customLogoPos.x));
            ly = typeof customLogoPos.y === 'number'
                ? Math.max(0, Math.min(baseHeight - logoH, customLogoPos.y))
                : marginY;
        } else {
            lx = logoAlign === 'left' ? leftX : (logoAlign === 'center' ? centerX : rightX);
        }
        estimatedLogoBox = {
            id: 'logo',
            type: 'logo',
            x: lx,
            y: ly,
            width: logoW,
            height: logoH,
            protectedMargin: 30,
        };
    }

    // 3. Título da música em Sunset Brush (no modo Promoter exibe apenas o nome da música e a logomarca da plataforma)
    const title = customTitle || music?.title || 'Título da Música';
    const subtitle = isPromoter
        ? ''
        : (subtitleText || (music?.genre_name ? `UMA CANÇÃO • ${music.genre_name}` : 'UMA CANÇÃO, MUITAS HISTÓRIAS'));
    const titleBox = drawSunsetBrushTitle(ctx, title, subtitle, baseWidth, titlePosition, titleScale, customPositions['title'], estimatedLogoBox, baseHeight, theme);
    if (titleBox) boundingBoxes.push(titleBox);

    // 4. Renderização dos Compositores com Borda de Brush e Detecção de Colisão (omitidos no modo Promoter)
    if (!isPromoter && actualComposers.length > 0) {
        const composerCoordinates = calculateComposerCoordinates({
            composers: actualComposers,
            format: normFormat,
            templateId,
            secondaryScaleRatio,
            composersScale,
            customPositions,
            canvasWidth: baseWidth,
            canvasHeight: baseHeight,
            baseHighlightId,
            baseHighlightName,
            titlePosition,
            titleScale,
            showLogo: actualShowLogo,
            logoAlign,
            theme,
        });

        composerCoordinates.forEach(({ comp, cx, cy, radius, isHighlight, slotIndex, textScale }) => {
            const img = (comp.id && composerImageObjs[comp.id])
                || (comp.name && composerImageObjs[comp.name])
                || null;
            const box = drawComposerBlock(ctx, comp, img, cx, cy, radius, isHighlight, slotIndex !== undefined ? slotIndex : 0, theme, textScale || 1.0);
            if (box) boundingBoxes.push(box);
        });
    }

    // 5. Logo da compositor.top branca (RESTRIÇÃO CRÍTICA: Desenhada por ÚLTIMO para que NADA fique por cima da logo)
    let logoBox = null;
    if (actualShowLogo && logoImageObj) {
        logoBox = drawLogo(ctx, logoImageObj, baseWidth, baseHeight, logoAlign, customPositions['logo']);
        if (logoBox) boundingBoxes.push(logoBox);
    }

    // 6. Guias magnéticas de snapping (desenhadas durante o drag & drop)
    if (magneticGuides && magneticGuides.length > 0) {
        drawMagneticGuides(ctx, magneticGuides, baseWidth, baseHeight);
    }

    return boundingBoxes;
};

// Re-exportar utilitários de tema e layout para uso global
export { THEME_PRESETS, hexToTheme, extractDominantCoverColor, getCustomThemes, saveCustomTheme, removeCustomTheme } from './VideoCanvasEngine';
export {
    calculateTemplateLayout,
    TEMPLATES_CONFIG,
    TEMPLATE_IDS,
    validateLayout,
    computeMagneticGuides,
    TEMPLATE_ENGINE_VERSION,
} from './TemplateLayoutEngine.js';
export {
    getCustomTemplates,
    getCustomTemplateById,
    saveCustomTemplate,
    deleteCustomTemplate,
    applyCustomTemplateToFormat,
    ALL_FORMATS,
} from './CustomTemplateManager.js';

