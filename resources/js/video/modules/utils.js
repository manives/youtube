
export function log(msg) {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`[VideoGenerator ${timestamp}] ${msg}`);
}

export function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${m}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`; // v1.138: Show milliseconds for precision
}

export function timeFormatToSeconds(timeStr) {
    if (!timeStr) return 0;
    const parts = timeStr.split(':');
    if (parts.length === 2) {
        return parseInt(parts[0]) * 60 + parseFloat(parts[1]);
    }
    return parseFloat(timeStr);
}

// v1.151: Utility for 'object-fit: cover' logic in Canvas
export function getCoverPosition(img, targetWidth, targetHeight) {
    const srcWidth = img.naturalWidth || img.videoWidth || img.width || 1080;
    const srcHeight = img.naturalHeight || img.videoHeight || img.height || 1920;
    const srcAspect = srcWidth / srcHeight;
    const targetAspect = targetWidth / targetHeight;

    let drawWidth, drawHeight;
    if (srcAspect > targetAspect) {
        drawHeight = targetHeight;
        drawWidth = srcWidth * (targetHeight / srcHeight);
    } else {
        drawWidth = targetWidth;
        drawHeight = srcHeight * (targetWidth / srcWidth);
    }
    const drawX = (targetWidth - drawWidth) / 2;
    const drawY = (targetHeight - drawHeight) / 2;
    return { drawX, drawY, drawWidth, drawHeight };
}

// Funções de easing para transições suaves
export function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function calculateSmoothZoom(progress) {
    // v6.0: Zoom Out (Standard Ken Burns) para paridade total com a prévia
    const t = Math.max(0, Math.min(1, progress));
    return 1.3 - (0.3 * t);
}

export function drawImageWithZoom(ctx, img, pos, zoomProgress, manualZoom = 1.0, manualPanX = 0, manualPanY = 0) {
    // v2.49: Disable zoom for video sources
    const isVideo = img instanceof HTMLVideoElement;
    let zoom = isVideo ? 1 : calculateSmoothZoom(zoomProgress);

    // v2.99: Multiplicar pelo zoom manual
    zoom *= manualZoom;

    const scaledWidth = pos.drawWidth * zoom;
    const scaledHeight = pos.drawHeight * zoom;

    // v3.10: Calcular Offset do Pan (baseado no tamanho original para paridade com CSS translate + scale)
    const offsetX = manualPanX * pos.drawWidth;
    const offsetY = manualPanY * pos.drawHeight;

    const centerX = pos.drawX + (pos.drawWidth / 2) + offsetX;
    const centerY = pos.drawY + (pos.drawHeight / 2) + offsetY;

    const scaledX = centerX - (scaledWidth / 2);
    const scaledY = centerY - (scaledHeight / 2);

    try {
        // v4.1: Garantir qualidade máxima para cada desenho
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        ctx.drawImage(
            img,
            scaledX,
            scaledY,
            scaledWidth,
            scaledHeight
        );
    } catch (e) {
        // console.warn('Erro ao desenhar imagem com zoom:', e);
    }
}

export function getImagePosition(bgImg, canvas, position, cache = null) {
    // v2.47 Safeguard: Ensure bgImg exists
    if (!bgImg) {
        return { drawX: 0, drawY: 0, drawWidth: canvas.width, drawHeight: canvas.height };
    }

    // v9.0: Cache Lookups to improve export fluidity
    let cacheKey = null;
    if (cache) {
        // Use src or a unique property to identify the image/video
        const src = bgImg.src || bgImg.currentSrc || (bgImg.dataset ? bgImg.dataset.src : '');
        cacheKey = `${src}_${canvas.width}x${canvas.height}_${position}`;
        if (cache.has(cacheKey)) return cache.get(cacheKey);
    }

    // Garantir que position seja válido
    if (!position || typeof position !== 'string') {
        position = 'center-center';
    }

    const canvasAspect = canvas.width / canvas.height;
    // v2.46: Handle both Image and Video elements
    const srcWidth = bgImg.naturalWidth || bgImg.videoWidth || bgImg.width || 1080;
    const srcHeight = bgImg.naturalHeight || bgImg.videoHeight || bgImg.height || 1920;

    // Fallback para evitar divisão por zero se dimensões forem 0
    if (srcHeight === 0) return { drawX: 0, drawY: 0, drawWidth: canvas.width, drawHeight: canvas.height };

    let drawWidth, drawHeight, drawX, drawY;

    const imgAspect = srcWidth / srcHeight;

    // Determine scaling to cover the canvas (Math.max of scale factors)
    if (imgAspect > canvasAspect) {
        // Image is wider than canvas: fill height
        drawHeight = canvas.height;
        drawWidth = canvas.height * imgAspect;
    } else {
        // Image is taller than canvas: fill width
        drawWidth = canvas.width;
        drawHeight = canvas.width / imgAspect;
    }

    // Posicionamento horizontal
    const parts = position.split('-');
    const vertical = parts[0] || 'center';
    const horizontal = parts[1] || 'center';

    if (horizontal === 'left') {
        drawX = 0;
    } else if (horizontal === 'right') {
        drawX = canvas.width - drawWidth;
    } else {
        drawX = (canvas.width - drawWidth) / 2;
    }

    // Posicionamento vertical
    if (vertical === 'top') {
        drawY = 0;
    } else if (vertical === 'bottom') {
        drawY = canvas.height - drawHeight;
    } else {
        drawY = (canvas.height - drawHeight) / 2;
    }

    const result = {
        drawX: drawX,
        drawY: drawY,
        drawWidth: drawWidth,
        drawHeight: drawHeight
    };

    if (cache && cacheKey) {
        cache.set(cacheKey, result);
    }

    return result;
}

export function applyTransition(ctx, img1, img2, progress, transitionType, pos1, pos2, zoomProgress1 = 1, zoomProgress2 = 0, manualZoom1 = 1.0, manualZoom2 = 1.0, manualPanX1 = 0, manualPanY1 = 0, manualPanX2 = 0, manualPanY2 = 0) {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;

    // Aplicar easing para suavizar todas as transições
    const easedProgress = easeInOutCubic(progress);
    const fadeProgress = easeInOutQuad(progress);

    switch (transitionType) {
        case 'none':
            // Sem transição - apenas mostrar a segunda imagem com zoom
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
            break;

        case 'fade':
            // Crossfade (v1.317: True cross-fading for better visual clarity)
            ctx.save();
            ctx.globalAlpha = 1 - fadeProgress;
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
            ctx.globalAlpha = fadeProgress;
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
            ctx.restore();
            break;

        case 'slideLeft':
        case 'slide-left':
        case 'slide_left':
            const slideL = w * easedProgress;
            ctx.save();
            ctx.translate(-slideL, 0);
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
            ctx.restore();

            ctx.save();
            ctx.translate(w - slideL, 0);
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
            ctx.restore();
            break;

        case 'slideRight':
        case 'slide-right':
        case 'slide_right':
            const slideR = w * easedProgress;
            ctx.save();
            ctx.translate(slideR, 0);
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
            ctx.restore();

            ctx.save();
            ctx.translate(-w + slideR, 0);
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
            ctx.restore();
            break;

        case 'slideUp':
        case 'slide-up':
        case 'slide_up':
            const slideU = h * easedProgress;
            ctx.save();
            ctx.translate(0, -slideU);
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
            ctx.restore();

            ctx.save();
            ctx.translate(0, h - slideU);
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
            ctx.restore();
            break;

        case 'slideDown':
        case 'slide-down':
        case 'slide_down':
            const slideD = h * easedProgress;
            ctx.save();
            ctx.translate(0, slideD);
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
            ctx.restore();

            ctx.save();
            ctx.translate(0, -h + slideD);
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
            ctx.restore();
            break;

        case 'zoom-in':
            ctx.globalAlpha = 1 - fadeProgress;
            {
                const zTrans1 = 1 + (0.5 * easedProgress);
                drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1 * zTrans1, manualPanX1, manualPanY1);
            }

            ctx.globalAlpha = fadeProgress;
            {
                const zTrans2 = 0.5 + (0.5 * easedProgress);
                drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2 * zTrans2, manualPanX2, manualPanY2);
            }
            ctx.globalAlpha = 1;
            break;

        case 'zoom-out':
            ctx.globalAlpha = 1 - fadeProgress;
            {
                const zTrans1 = 1 - (0.5 * easedProgress);
                drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1 * zTrans1, manualPanX1, manualPanY1);
            }

            ctx.globalAlpha = fadeProgress;
            {
                const zTrans2 = 1.5 - (0.5 * easedProgress);
                drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2 * zTrans2, manualPanX2, manualPanY2);
            }
            ctx.globalAlpha = 1;
            break;

        case 'wipeLeft':
        case 'wipe-left':
        case 'wipe_left':
            const wipeL = w * (1 - easedProgress);
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, wipeL, h);
            ctx.clip();
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
            ctx.restore();
            ctx.save();
            ctx.beginPath();
            ctx.rect(wipeL, 0, w - wipeL, h);
            ctx.clip();
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
            ctx.restore();
            break;

        case 'wipeRight':
        case 'wipe-right':
        case 'wipe_right':
            const wipeR = w * easedProgress;
            ctx.save();
            ctx.beginPath();
            ctx.rect(wipeR, 0, w - wipeR, h);
            ctx.clip();
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
            ctx.restore();
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, wipeR, h);
            ctx.clip();
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
            ctx.restore();
            break;

        default:
            // Fallback para fade suave
            ctx.globalAlpha = 1 - fadeProgress;
            drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1);
            ctx.globalAlpha = fadeProgress;
            drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2);
            ctx.globalAlpha = 1;
    }
}

// v2.49: Wait for video seek to complete (with safety timeout for Export Mode)
export async function waitForVideoSeek(v, targetTime) {
    return new Promise((resolve) => {
        let timeoutId;
        const onSeeked = () => {
            if (timeoutId) clearTimeout(timeoutId);
            v.removeEventListener('seeked', onSeeked);
            resolve();
        };

        // v2.49: Check if already there or very close
        if (Math.abs(v.currentTime - targetTime) < 0.05) {
            resolve();
            return;
        }

        v.addEventListener('seeked', onSeeked);
        v.currentTime = targetTime;

        // v3.0 Safety: If the DOM is blocked by the export loop and 'seeked' never fires,
        // force resolve to prevent the infinite freeze at 1%.
        timeoutId = setTimeout(() => {
            v.removeEventListener('seeked', onSeeked);
            resolve();
        }, 300); // 300ms maximum wait per frame
    });
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            ctx.fillText(line, x, y);
            line = words[n] + ' ';
            y += lineHeight;
        } else {
            line = testLine;
        }
    }
    ctx.fillText(line, x, y);
}

export function wrapTextBottomUp(ctx, text, x, bottomY, maxWidth, lineHeight, marginBottom, stroke = true) {
    const words = text.split(' ');
    const lines = [];
    let line = '';

    // Primeiro, quebrar o texto em linhas
    for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            lines.push(line.trim());
            line = words[n] + ' ';
        } else {
            line = testLine;
        }
    }
    if (line) lines.push(line.trim());

    // Desenhar linhas de baixo para cima
    const startY = bottomY - marginBottom;
    for (let i = lines.length - 1; i >= 0; i--) {
        const y = startY - (lines.length - 1 - i) * lineHeight;
        if (stroke) {
            ctx.lineJoin = 'round'; // v1.140: Arredondar bordas
            ctx.lineCap = 'round';
            ctx.strokeText(lines[i], x, y);
        }
        ctx.fillText(lines[i], x, y);
    }
}

export function fileToImage(file) {
    return new Promise((res, rej) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            res(img);
        };
        img.onerror = rej;
        img.src = url;
    });
}

export function urlToImage(url) {
    return new Promise((res, rej) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => res(img);
        img.onerror = () => rej(new Error(`Falha ao carregar imagem: ${url}`));
        img.src = url;
    });
}

// v1.157: Helper para gerar ID único (opcional, pode ser movido p utils)
function generateUniqueId() {
    return Math.random().toString(36).substr(2, 9);
}

// v1.157: Helper para criar cores aleatórias
export function generateRandomColor(exclude = []) {
    const colors = ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#9333ea', '#db2777', '#0891b2'];
    let color;
    do {
        color = colors[Math.floor(Math.random() * colors.length)];
    } while (exclude.includes(color));
    return color;
}

export function secondsToTimeFormat(seconds) {
    if (seconds < 60) {
        return `${Math.floor(seconds)}s`;
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Array of transition types
export const transitionTypes = [
    { value: 'none', label: 'Nenhuma' },
    { value: 'fade', label: 'Suave (Fade)' },
    { value: 'slideLeft', label: 'Deslizar Esq.' },
    { value: 'slideRight', label: 'Deslizar Dir.' },
    { value: 'slideUp', label: 'Deslizar Cima' },
    { value: 'slideDown', label: 'Deslizar Baixo' },
    { value: 'zoom-in', label: 'Zoom In' },
    { value: 'zoom-out', label: 'Zoom Out' },
    { value: 'wipeLeft', label: 'Wipe Esq.' },
    { value: 'wipeRight', label: 'Wipe Dir.' }
];

export function getRandomTransition() {
    return transitionTypes[Math.floor(Math.random() * transitionTypes.length)].value;
}

export function createGradientImage(bgColors, width, height) {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Use provided bgColors or fallback to default gradient
        const colors = bgColors || ['#4f46e5', '#7c3aed'];
        const gradient = ctx.createLinearGradient(0, 0, width, height);

        if (Array.isArray(colors) && colors.length >= 2) {
            gradient.addColorStop(0, colors[0]);
            gradient.addColorStop(1, colors[1]);
        } else {
            gradient.addColorStop(0, '#4f46e5');
            gradient.addColorStop(1, '#7c3aed');
        }

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        // Wait for image to fully load from data URL
        const img = new Image();
        img.onload = () => resolve(img);
        img.src = canvas.toDataURL('image/png');
    });
}
