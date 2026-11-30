/**
 * PRO ENGINE RENDERER
 * Specialized for high-performance preview and export
 */

export const RenderConfig = {
    imgDuration: 3,
    transitionDuration: 1,
    accent: '#d97706',
    muted: '#6b7280'
};

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let lines = [];
    for (let n = 0; n < words.length; n++) {
        let testLine = line + words[n] + ' ';
        let metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            lines.push(line);
            line = words[n] + ' ';
        } else {
            line = testLine;
        }
    }
    lines.push(line);

    // Draw lines bottom-up starting from y
    for (let i = lines.length - 1; i >= 0; i--) {
        ctx.strokeText(lines[i], x, y);
        ctx.fillText(lines[i], x, y);
        y -= lineHeight;
    }
}

export function drawImageFit(ctx, canvas, img) {
    if (!img) return;
    const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
}

export function renderPlaceholder(ctx, canvas) {
    const contentWidth = canvas.width * 0.3;
    const margin = (canvas.width - contentWidth) / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cx = canvas.width / 2;
    const cy = canvas.height * 0.45;
    const iw = contentWidth * 0.6;
    const ih = iw * 0.75;

    ctx.strokeStyle = RenderConfig.accent;
    ctx.lineWidth = Math.max(2, iw * 0.04);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Image Icon
    ctx.strokeRect(cx - (iw / 2), cy - (ih / 2), iw, ih);
    ctx.beginPath();
    ctx.arc(cx - (iw * 0.22), cy - (ih * 0.18), iw * 0.13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - (iw / 2), cy + (ih / 2));
    ctx.lineTo(cx - (iw * 0.18), cy - (ih * 0.05));
    ctx.lineTo(cx + (iw * 0.12), cy + (ih * 0.15));
    ctx.lineTo(cx + (iw * 0.38), cy - (ih * 0.15));
    ctx.lineTo(cx + (iw / 2), cy + (ih / 2));
    ctx.stroke();

    // High-Def Text (Single Line)
    ctx.fillStyle = RenderConfig.accent;
    ctx.font = `bold ${contentWidth * 0.12}px "Outfit", sans-serif`;
    ctx.fillText("AGUARDANDO IMAGENS", cx, cy + (ih * 0.95));

    ctx.fillStyle = RenderConfig.muted;
    ctx.font = `500 ${contentWidth * 0.08}px "Outfit", sans-serif`;
    ctx.fillText("Selecione os arquivos ao lado", cx, cy + (ih * 1.3));
}

export function renderFrame(ctx, canvas, time, images, captions = [], audioDuration = 10) {
    // Clear for transparency
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (images.length === 0) {
        renderPlaceholder(ctx, canvas);
        return false;
    }

    // Set real background for video content
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const totalSlide = RenderConfig.imgDuration + RenderConfig.transitionDuration;
    const index = Math.floor(time / totalSlide);

    if (index >= images.length) {
        if (images.length > 0) drawImageFit(ctx, canvas, images[images.length - 1]);
        renderCaptions(ctx, canvas, time, captions, audioDuration);
        return false;
    }

    const img = images[index];
    const local = time % totalSlide;

    if (local < RenderConfig.imgDuration) {
        ctx.globalAlpha = 1;
        drawImageFit(ctx, canvas, img);
    } else {
        const progress = (local - RenderConfig.imgDuration) / RenderConfig.transitionDuration;
        ctx.globalAlpha = 1;
        drawImageFit(ctx, canvas, img);
        if (images[index + 1]) {
            ctx.globalAlpha = progress;
            drawImageFit(ctx, canvas, images[index + 1]);
        }
    }

    ctx.globalAlpha = 1;
    renderCaptions(ctx, canvas, time, captions, audioDuration);
    return true;
}

export function renderCaptions(ctx, canvas, time, lines, duration) {
    if (lines.length === 0) return;

    const lineIdx = Math.min(lines.length - 1, Math.floor((time / duration) * lines.length));
    const currentLine = lines[lineIdx];

    const fontSize = canvas.width * 0.055;
    ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 8;
    ctx.fillStyle = 'white';

    wrapText(ctx, currentLine, canvas.width / 2, canvas.height * 0.82, canvas.width * 0.85, fontSize * 1.2);
}
