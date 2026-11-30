/**
 * PRO RENDER LITE
 * Specialized version for the experimental test page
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

export function renderFrame(ctx, canvas, time, images, audioDuration, textData = {}) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (images.length === 0) {
        renderPlaceholder(ctx, canvas);
        return false;
    }

    ctx.fillStyle = '#0b0404';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const totalSlide = RenderConfig.imgDuration + RenderConfig.transitionDuration;
    const index = Math.floor(time / totalSlide);

    if (index >= images.length) {
        if (images.length > 0) drawImageFit(ctx, canvas, images[images.length - 1]);
        renderCommonTexts(ctx, canvas, textData);
        renderCaptions(ctx, canvas, time, textData.captions || [], audioDuration);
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
    renderCommonTexts(ctx, canvas, textData);
    renderCaptions(ctx, canvas, time, textData.captions || [], audioDuration);
    return true;
}

function renderPlaceholder(ctx, canvas) {
    const cx = canvas.width / 2;
    const cy = canvas.height * 0.45;
    const contentWidth = canvas.width * 0.8;
    const margin = (canvas.width - contentWidth) / 2;

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(margin, canvas.height * 0.25, contentWidth, canvas.height * 0.5, 20);
    ctx.fill();

    const iw = contentWidth * 0.4;
    const ih = iw * 0.75;
    ctx.strokeStyle = RenderConfig.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - (iw / 2), cy - (ih / 2), iw, ih);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = RenderConfig.accent;
    ctx.font = `bold ${canvas.width * 0.05}px "Outfit", sans-serif`;
    ctx.fillText("AGUARDANDO IMAGENS", cx, cy + (ih * 0.8));

    ctx.fillStyle = 'white';
    ctx.font = `500 ${canvas.width * 0.035}px "Outfit", sans-serif`;
    ctx.fillText("Selecione os arquivos no painel ao lado", cx, cy + (ih * 1.2));
}

export function renderCommonTexts(ctx, canvas, textData) {
    if (!textData) return;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'black';
    ctx.textAlign = 'center';

    const refSize = Math.min(canvas.width, canvas.height);

    // 1. Hit Text (Top Center)
    if (textData.hitText?.visible) {
        const fontSize = refSize * 0.06;
        ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
        ctx.fillStyle = RenderConfig.accent;
        const y = canvas.height * 0.25;
        ctx.strokeText(textData.hitText.text, canvas.width / 2, y);
        ctx.fillText(textData.hitText.text, canvas.width / 2, y);

        // 2. Music Name (Below Hit Text)
        if (textData.musicName?.visible && textData.musicName.text) {
            const musicFontSize = fontSize * 1.2;
            ctx.font = `bold ${musicFontSize}px "Outfit", sans-serif`;
            ctx.fillStyle = 'white';
            const my = y + fontSize * 1.5;
            ctx.strokeText(textData.musicName.text, canvas.width / 2, my);
            ctx.fillText(textData.musicName.text, canvas.width / 2, my);
        }
    }

    // 3. Phone (Bottom Left)
    if (textData.phone?.visible) {
        const phoneFontSize = refSize * 0.045;
        ctx.font = `bold ${phoneFontSize}px "Outfit", sans-serif`;
        ctx.fillStyle = 'white';
        ctx.textAlign = 'left';
        const phoneX = canvas.width * 0.08;
        const phoneY = canvas.height * 0.92;

        const fullPhone = `${textData.phone.prefix} ${textData.phone.code} ${textData.phone.number}`;
        ctx.strokeText(fullPhone, phoneX, phoneY);
        ctx.fillText(fullPhone, phoneX, phoneY);
    }

    // 4. Composers (Bottom Right)
    if (textData.composers?.visible && textData.composers.text) {
        const compFontSize = refSize * 0.035;
        ctx.font = `italic 600 ${compFontSize}px "Outfit", sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.textAlign = 'right';
        const compX = canvas.width * 0.92;
        const compY = canvas.height * 0.92;

        const composersFormatted = textData.composers.text.replace(/,\s*/g, ' / ');
        ctx.strokeText(composersFormatted, compX, compY);
        ctx.fillText(composersFormatted, compX, compY);
    }

    ctx.restore();
}

export function renderCaptions(ctx, canvas, time, lines, duration) {
    if (!lines || lines.length === 0) return;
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

