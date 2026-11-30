/**
 * RENDER ENGINE LITE — HIGH PERFORMANCE PREVIEW (v1.0)
 * Optimized for Compositor Top
 */

import * as animations from './animations.js';

// --------------------------------------------------
// CONFIG
// --------------------------------------------------
export const LiteRenderConfig = {
    imgDuration: 5,
    transitionDuration: 1,
    accent: '#d97706',
    muted: '#6b7280'
};

// Reference width for normalizing pixel units (design units)
const DESIGN_REF_WIDTH = 1080;

/**
 * Normalizes a pixel value based on the design reference width.
 * This ensures that borders, shadows, and paddings look identical
 * across different export resolutions (480p, 720p, 1080p).
 */
function getRel(val, canvasRef) {
    return (val / DESIGN_REF_WIDTH) * canvasRef.width;
}

export function hexToRgba(hex, opacityPercentage) {
    let _hex = hex.replace('#', '');
    if (_hex.length === 3) _hex = _hex.split('').map(c => c + c).join('');
    const r = parseInt(_hex.substring(0, 2), 16) || 0;
    const g = parseInt(_hex.substring(2, 4), 16) || 0;
    const b = parseInt(_hex.substring(4, 6), 16) || 0;
    const a = (opacityPercentage / 100).toFixed(2);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function getActiveWordTransform(type, time, start, speed, canvasRef) {
    const p = Math.min(1, (time - start) / (speed || 0.3));
    if (p < 0) return { alpha: 1, scale: 1, y: 0 };

    switch (type) {
        case 'pop':
            // Rubber-band pop
            const scale = p < 0.5 ? 1 + (p * 0.4) : 1.2 - ((p - 0.5) * 0.4);
            return { alpha: 1, scale: scale, y: 0 };
        case 'bounce':
            // Scale bounce intensity with design ref (20px at 1080p)
            const y = Math.abs(Math.sin(p * Math.PI)) * -getRel(20, canvasRef);
            return { alpha: 1, scale: 1, y: y };
        case 'fade':
            return { alpha: p, scale: 1, y: 0 };
        default:
            return { alpha: 1, scale: 1, y: 0 };
    }
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, isExport = false) {
    const font = ctx.font;

    // Check cache
    if (isExport && captionCache.text === text && captionCache.maxWidth === maxWidth && captionCache.font === font) {
        captionCache.lines.forEach(l => {
            ctx.strokeText(l, x, y);
            ctx.fillText(l, x, y);
            y -= lineHeight;
        });
        return;
    }

    const words = text.split(' ');
    let line = '';
    let lines = [];
    for (let n = 0; n < words.length; n++) {
        let testLine = line + words[n] + ' ';
        // Use cached width for wrap calculation too
        let metricsWidth = getCachedTextWidth(ctx, testLine, font);
        if (metricsWidth > maxWidth && n > 0) {
            lines.push(line);
            line = words[n] + ' ';
        } else {
            line = testLine;
        }
    }
    lines.push(line);

    // Update cache if exporting
    if (isExport) {
        captionCache = { text, maxWidth, font, lines: [...lines] };
    }

    for (let i = lines.length - 1; i >= 0; i--) {
        ctx.strokeText(lines[i], x, y);
        ctx.fillText(lines[i], x, y);
        y -= lineHeight;
    }
}

export function drawImageFit(ctx, canvas, img, alpha = 1, additionalScale = 1, style = null, options = {}) {
    if (!img || typeof img === 'string' || !(img instanceof HTMLImageElement || img instanceof HTMLCanvasElement || img instanceof ImageBitmap || img instanceof VideoFrame || img instanceof OffscreenCanvas)) return;
    ctx.save();
    ctx.globalAlpha = alpha;

        // Apply Filters from style - DISABLED DURING EXPORT FOR SPEED
        if (style && !options.isExport) {
            let filters = [];
            const exposure = style.exposure || 0;
            const contrastOffset = style.contrast || 0;
            const saturationOffset = style.saturation || 0;
            const temp = style.temp || 0;
            const tint = style.tint || 0;
            const highlights = style.highlights || 0;
            const shadows = style.shadows || 0;

            const brightness = 100 + exposure;
            const contrast = 100 + contrastOffset;
            const saturation = 100 + saturationOffset;

            if (brightness !== 100) filters.push(`brightness(${brightness}%)`);
            if (contrast !== 100) filters.push(`contrast(${contrast}%)`);
            if (saturation !== 100) filters.push(`saturate(${saturation}%)`);

            // Mimic generator.js highlights/shadows math mapping
            if (highlights !== 0) filters.push(`brightness(${100 + (highlights / 3)}%)`);
            if (shadows !== 0) filters.push(`contrast(${100 + (shadows / 3)}%)`);

            if (temp !== 0) {
                if (temp > 0) filters.push(`sepia(${temp / 2}%) saturate(${100 + temp / 2}%) hue-rotate(-${temp / 10}deg)`);
                else filters.push(`saturate(${100 + Math.abs(temp) / 2}%) hue-rotate(${Math.abs(temp) / 2}deg)`);
            }
            if (tint !== 0) filters.push(`hue-rotate(${tint}deg)`);

            if (style.grayscale) filters.push(`grayscale(${style.grayscale}%)`);
            if (style.invert) filters.push(`invert(${style.invert}%)`);

            if (filters.length > 0) ctx.filter = filters.join(' ');
        }

    const itemScale = (style && style.scale !== undefined) ? style.scale / 100 : (style && style.zoom !== undefined ? style.zoom : 1);
    const itemX = (style && style.x !== undefined) ? (style.x / 100) * canvas.width : 0;
    const itemY = (style && style.y !== undefined) ? (style.y / 100) * canvas.height : 0;
    const itemRot = (style && style.rotation !== undefined) ? (style.rotation * Math.PI / 180) : 0;

    const baseScale = Math.max(canvas.width / img.width, canvas.height / img.height);
    const finalScale = baseScale * additionalScale * itemScale;

    const w = img.width * finalScale;
    const h = img.height * finalScale;

    ctx.translate(canvas.width / 2 + itemX, canvas.height / 2 + itemY);
    if (itemRot) ctx.rotate(itemRot);

    // Apply Mirroring / Flip
    const flipX = style && style.flipX ? -1 : 1;
    const flipY = style && style.flipY ? -1 : 1;
    if (flipX !== 1 || flipY !== 1) {
        ctx.scale(flipX, flipY);
    }

    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
}

function renderTransition(ctx, canvas, nextImg, type, progress, additionalScale = 1, style = null, options = {}) {
    ctx.globalAlpha = 1; // Transitions handle their own alpha if needed

    switch (type) {
        case 'fade':
            drawImageFit(ctx, canvas, nextImg, progress, additionalScale, style, options);
            break;
        case 'slide_left':
            ctx.translate(canvas.width * (1 - progress), 0);
            drawImageFit(ctx, canvas, nextImg, 1, additionalScale, style, options);
            break;
        case 'slide_right':
            ctx.translate(-canvas.width * (1 - progress), 0);
            drawImageFit(ctx, canvas, nextImg, 1, additionalScale, style, options);
            break;
        case 'slide_up':
            ctx.translate(0, canvas.height * (1 - progress));
            drawImageFit(ctx, canvas, nextImg, 1, additionalScale, style, options);
            break;
        case 'slide_down':
            ctx.translate(0, -canvas.height * (1 - progress));
            drawImageFit(ctx, canvas, nextImg, 1, additionalScale, style, options);
            break;
        case 'zoom_in':
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.scale(0.8 + 0.2 * progress, 0.8 + 0.2 * progress);
            ctx.translate(-canvas.width / 2, -canvas.height / 2);
            drawImageFit(ctx, canvas, nextImg, progress, additionalScale, style, options);
            break;
        case 'zoom_out':
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.scale(1.2 - 0.2 * progress, 1.2 - 0.2 * progress);
            ctx.translate(-canvas.width / 2, -canvas.height / 2);
            drawImageFit(ctx, canvas, nextImg, progress, additionalScale, style, options);
            break;
        case 'wipe_left':
            ctx.beginPath();
            ctx.rect(canvas.width * (1 - progress), 0, canvas.width * progress, canvas.height);
            ctx.clip();
            drawImageFit(ctx, canvas, nextImg, 1, additionalScale, style, options);
            break;
        case 'wipe_right':
            ctx.beginPath();
            ctx.rect(0, 0, canvas.width * progress, canvas.height);
            ctx.clip();
            drawImageFit(ctx, canvas, nextImg, 1, additionalScale, style, options);
            break;
        default:
            drawImageFit(ctx, canvas, nextImg, progress, additionalScale, style, options);
    }
}

// Image catch to prevent flickering and ensure avatars are ready
const avatarImageCache = {};

// Text measurement cache for export performance
const textWidthCache = new Map();
const textRegionCache = new Map(); // Multi-layer cache for entire text blocks
const elementCache = new Map(); // Cache for expensive rendered elements (avatars, stamps)

function getCachedTextWidth(ctx, text, font) {
    const key = `${text}_${font}`;
    if (textWidthCache.has(key)) return textWidthCache.get(key);
    const width = ctx.measureText(text).width;
    textWidthCache.set(key, width);
    return width;
}

// Optimization for multi-layer text (avoids mutual invalidation)
const multiLayerCache = new Map();

function getLayerCache(layerId, text, maxWidth, font) {
    const key = `${layerId}_${maxWidth}_${font}_${text}`;
    return multiLayerCache.get(key);
}

function setLayerCache(layerId, text, maxWidth, font, data) {
    const key = `${layerId}_${maxWidth}_${font}_${text}`;
    // Limit cache size to prevent memory leaks in very long sessions
    if (multiLayerCache.size > 100) multiLayerCache.clear();
    multiLayerCache.set(key, data);
}

// Performance monitoring
let lastLogTime = 0;
let framesSinceLastLog = 0;

/**
 * Renders the background for 'templates' mode (Static Image or Advanced Gradient)
 */
function renderTemplatesBackground(ctx, canvas, time, textData, options, audioData) {
    const w = canvas.width;
    const h = canvas.height;
    const templateConfig = options.templateConfig || {};
    const bgType = templateConfig.type || 'static';

    // Normalized volume for animations
    const volume = audioData ? (Array.from(audioData).reduce((a, b) => a + b, 0) / (audioData.length * 255)) : 0;

    if (bgType === 'static') {
        // Fundo Com Imagem (Templates)
        const bgImg = templateConfig.image; // Should be an HTMLImageElement or similar
        const canvasColor = templateConfig.canvasColor || '#0b1220';

        // Fill background color first
        ctx.fillStyle = canvasColor;
        ctx.fillRect(0, 0, w, h);

        if (bgImg && (bgImg.complete || bgImg instanceof ImageBitmap || bgImg instanceof OffscreenCanvas)) {
            // Robustly resolve scale (Percentage 110 or Multiplier 1.1)
            let rawScale = templateConfig.scale !== undefined ? templateConfig.scale : (templateConfig.staticScale || 110);
            const scale = (rawScale > 5) ? rawScale / 100 : rawScale;

            // Manual Pos from UI (stored as -100 to 100 percentages)
            let offsetX = (templateConfig.offsetX || 0);
            let offsetY = (templateConfig.offsetY || 0);

            // Apply wave animation if enabled
            if (templateConfig.animation && templateConfig.animation.waves) {
                const intensity = templateConfig.animation.intensity || 1.0;
                // Use background persistent time for editor preview, or standard timeline for export
                const waveTime = (options.isExport === false && options.liveBgTime !== undefined) ? options.liveBgTime : time;
                offsetX += Math.sin(waveTime * 1.5) * (1.5 * intensity); // Adjusted for % space
                offsetY += Math.cos(waveTime * 1.2) * (1.5 * intensity);
            }

            // Convert percentages to pixels relative to canvas size
            const pixelOffsetX = (offsetX / 100) * w;
            const pixelOffsetY = (offsetY / 100) * h;

            // Simple cover-style positioning with offset
            const baseScale = Math.max(w / bgImg.width, h / bgImg.height);
            const finalScale = baseScale * scale;
            const dw = bgImg.width * finalScale;
            const dh = bgImg.height * finalScale;

            ctx.save();
            ctx.translate(w / 2 + pixelOffsetX, h / 2 + pixelOffsetY);

            // Apply Rotation
            if (templateConfig.rotation) {
                ctx.rotate(templateConfig.rotation * Math.PI / 180);
            }

            // Apply Mirroring / Flip
            const flipX = templateConfig.flipX ? -1 : 1;
            const flipY = templateConfig.flipY ? -1 : 1;
            if (flipX !== 1 || flipY !== 1) {
                ctx.scale(flipX, flipY);
            }

            // Apply Image Adjustments via Canvas Filter - DISABLED DURING EXPORT FOR SPEED
            if (templateConfig.adjusts && !options.isExport) {
                const adj = templateConfig.adjusts;
                const filters = [];

                if (adj.exposure !== 0) filters.push(`brightness(${100 + adj.exposure}%)`);
                if (adj.contrast !== 0) filters.push(`contrast(${100 + adj.contrast}%)`);
                if (adj.saturation !== 0) filters.push(`saturate(${100 + adj.saturation}%)`);

                // Highlights and shadows mapping
                if (adj.highlights !== 0) filters.push(`brightness(${100 + (adj.highlights / 3)}%)`);
                if (adj.shadows !== 0) filters.push(`contrast(${100 + (adj.shadows / 3)}%)`);

                if (adj.temp !== 0) {
                    if (adj.temp > 0) filters.push(`sepia(${adj.temp / 2}%) saturate(${100 + adj.temp / 2}%) hue-rotate(-${adj.temp / 10}deg)`);
                    else filters.push(`saturate(${100 + Math.abs(adj.temp) / 2}%) hue-rotate(${Math.abs(adj.temp) / 2}deg)`);
                }
                if (adj.tint !== 0) filters.push(`hue-rotate(${adj.tint}deg)`);

                if (filters.length > 0) {
                    ctx.filter = filters.join(' ');
                }
            }

            ctx.drawImage(bgImg, -dw / 2, -dh / 2, dw, dh);
            ctx.restore();
            ctx.filter = 'none'; // reset just in case
        }
    } else {
        // Fundo com Cores (Advanced Gradient)
        const gradData = templateConfig.gradient || { stops: [], animationId: 'static', gradientType: 'linear', speed: 1.0, intensity: 1.0 };
        const animId = gradData.animationId;

        const params = {
            stops: gradData.stops,
            speed: gradData.speed,
            intensity: gradData.intensity,
            gradientType: gradData.gradientType || 'linear',
            centerX: gradData.centerX,
            centerY: gradData.centerY,
            angle: gradData.angle || 0
        };

        const funcName = {
            'static': 'drawStaticGradient',
            'linear_scroll': 'drawLinearScroll',
            'radial_pulse': 'drawRadialPulse',
            'mesh_gradient': 'drawMeshGradient',
            'plasma_waves': 'drawPlasmaWaves',
            'particles_flow': 'drawParticlesFlow',
            'geometric_zoom': 'drawGeometricZoom',
            'neon_lines': 'drawNeonLines',
            'bokeh_blur': 'drawBokehBlur',
            'aurora_borealis': 'drawAuroraBorealis'
        }[animId] || 'drawStaticGradient';

        if (animations[funcName]) {
            animations[funcName](ctx, w, h, params, volume, 0, time);
        }
    }
}
export function renderFrame(ctx, canvas, time, images, audioDuration, textData, options) {
    const { isExport, logoImage, logoSettings, stamp, audioData, audioProfile } = options;
    const regions = [];

    // Clear caches once at start of export
    // V4.20: Unified Overlay Baking (UOB)
    if (isExport && time === 0) {
        textWidthCache.clear();
        multiLayerCache.clear();
        elementCache.clear();

        // Bake HUD once for the whole export
        const uobCanvas = new OffscreenCanvas(canvas.width, canvas.height);
        const uobCtx = uobCanvas.getContext('2d');
        
        // 1. Logo
        if (logoImage && logoSettings?.visible !== false) {
            renderLogo(uobCtx, canvas, logoImage, logoSettings, 0, audioDuration, { ...options, isExport: true });
        }
        
        // 2. Common Texts (Hit, Music, Phone, Composers)
        renderCommonTexts(uobCtx, canvas, 0, textData, audioDuration, true, audioData, audioProfile);
        
        // 3. Stamps
        if (textData.stamps && textData.stamps.length > 0) {
            renderStamps(uobCtx, canvas, 0, textData, true);
        }
        
        elementCache.set('uob_backdrop', uobCanvas);
        console.log("[V4.20] Unified Overlay Baked successfully.");
    }

    if (isExport && time === 0) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'low'; // Fast resample during export
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. SURGICAL LAYER GATING (Pre-check visibility)
    const settings = textData.captions || {};
    const hasCaptions = settings.visible !== false && (settings.lines || []).length > 0;
    const hasCommonTexts = textData.hitText?.visible !== false || 
                           textData.music?.visible !== false || 
                           textData.phone?.visible !== false || 
                           textData.composer?.visible !== false;
    const hasLogo = options.logoImage && options.logoSettings?.visible !== false;
    const hasWaveform = options.audioData || (options.audioProfile && options.audioProfile.length > 0);

    // LAYER 1: BACKGROUND (Template or Images)
    if (options.currentMode === 'image' || options.currentMode === 'video_with_captions') {
        const totalSlides = (images || []).length;
        if (totalSlides > 0) {
            const imgDuration = LiteRenderConfig.imgDuration;
            const transDuration = LiteRenderConfig.transitionDuration;
            
            let currentImgIndex = 0;
            let nextImgIndex = 0;
            let slideProgress = 0;
            let isInTransition = false;
            let effectiveImgDuration = imgDuration;

            if (options.currentMode === 'video_with_captions') {
                const audioTime = time + (options.audioStart || 0);
                currentImgIndex = images.findIndex(img => audioTime >= img.startTime && audioTime < img.endTime);
                if (currentImgIndex === -1) {
                    // Fallback to first image if before start, or last if after end
                    if (images.length > 0 && audioTime < images[0].startTime) currentImgIndex = 0;
                    else if (images.length > 0 && audioTime >= images[images.length - 1].endTime) currentImgIndex = images.length - 1;
                    else currentImgIndex = 0; // Default to first if no match
                }

                const currentImg = images[currentImgIndex];
                effectiveImgDuration = currentImg.duration || imgDuration;
                slideProgress = audioTime - currentImg.startTime;
                
                nextImgIndex = (currentImgIndex + 1) % totalSlides;
                isInTransition = slideProgress > (effectiveImgDuration - transDuration);
            } else {
                // Modo Slideshow de Mídias (Respeita durações individuais v1.0)
                let accum = 0;
                let foundMid = false;
                for (let i = 0; i < totalSlides; i++) {
                    const dur = parseFloat(images[i].duration || imgDuration);
                    if (time >= accum && time < accum + dur) {
                        currentImgIndex = i;
                        slideProgress = time - accum;
                        effectiveImgDuration = dur;
                        foundMid = true;
                        break;
                    }
                    accum += dur;
                }

                // Fallback para a última se ultrapassar o tempo total acumulado
                if (!foundMid) {
                    currentImgIndex = totalSlides - 1;
                    const lastDur = parseFloat(images[currentImgIndex].duration || imgDuration);
                    slideProgress = time - (accum - lastDur);
                    effectiveImgDuration = lastDur;
                }

                nextImgIndex = (currentImgIndex + 1) % totalSlides;
                isInTransition = slideProgress > (effectiveImgDuration - transDuration);
            }

            // LAYER 1: BACKGROUND (Ken Burns / Zoom logic)
            const zoomInEnabled = textData.zoomInEnabled || false;
            let currentZoom = 1.0;
            let nextZoom = 1.0;
            let currentKBStyle = null;
            let nextKBStyle = null;

            if (zoomInEnabled) {
                const totalVisibleTime = effectiveImgDuration + transDuration;
                const config = window.zoomEffectsConfig || { effects: [] };
                const activeEffects = (config.effects || []).filter(e => e.active);
                
                const dirMults = {
                    tl: { x: 15,  y: 15 },
                    t:  { x: 0,   y: 15 },
                    tr: { x: -15, y: 15 },
                    r:  { x: -15, y: 0 },
                    br: { x: -15, y: -15 },
                    b:  { x: 0,   y: -15 },
                    bl: { x: 15,  y: -15 },
                    l:  { x: 15,  y: 0 }
                };

                const getKBData = (idx, timeVisible) => {
                    if (activeEffects.length === 0) return { zoom: 1, x: 0, y: 0 };
                    
                    // Deterministic choice based on index
                    const effect = activeEffects[idx % activeEffects.length];
                    const progress = Math.min(1, timeVisible / totalVisibleTime);
                    const mult = dirMults[effect.dir] || { x: 0, y: 0 };
                    
                    let zoom, x, y;
                    if (effect.type === 'in') {
                        zoom = 1.3 - (0.3 * progress);
                        x = mult.x * (1 - progress);
                        y = mult.y * (1 - progress);
                    } else {
                        zoom = 1.0 + (0.3 * progress);
                        x = mult.x * progress;
                        y = mult.y * progress;
                    }
                    return { zoom, x, y };
                };

                const currentKB = getKBData(currentImgIndex, slideProgress + transDuration);
                currentZoom = currentKB.zoom;
                currentKBStyle = { x: currentKB.x, y: currentKB.y };

                if (isInTransition) {
                    const nextKB = getKBData(nextImgIndex, slideProgress - (effectiveImgDuration - transDuration));
                    nextZoom = nextKB.zoom;
                    nextKBStyle = { x: nextKB.x, y: nextKB.y };
                }
            }

            const mergeKB = (baseStyle, kbStyle) => {
                if (!kbStyle) return baseStyle;
                const s = baseStyle ? { ...baseStyle } : {};
                s.x = (s.x || 0) + kbStyle.x;
                s.y = (s.y || 0) + kbStyle.y;
                return s;
            };

            if (isInTransition && images[nextImgIndex]) {
                const transProgress = (slideProgress - (effectiveImgDuration - transDuration)) / transDuration;
                drawImageFit(ctx, canvas, images[currentImgIndex].img || images[currentImgIndex], 1, currentZoom, mergeKB(images[currentImgIndex].style, currentKBStyle), options);
                renderTransition(ctx, canvas, images[nextImgIndex].img || images[nextImgIndex], images[nextImgIndex].transition || 'fade', transProgress, nextZoom, mergeKB(images[nextImgIndex].style, nextKBStyle), options);
            } else {
                drawImageFit(ctx, canvas, images[currentImgIndex].img || images[currentImgIndex], 1, currentZoom, mergeKB(images[currentImgIndex].style, currentKBStyle), options);
            }
        }
    } else {
        renderTemplatesBackground(ctx, canvas, time, textData, options, audioData);
    }

    // --- 2. FOREGROUND LAYER (V4.20 SURGICAL PATH) ---
    if (isExport) {
        // Draw pre-baked HUD
        const uobBackdrop = elementCache.get('uob_backdrop');
        if (uobBackdrop) ctx.drawImage(uobBackdrop, 0, 0);

        // Draw ONLY the dynamic overlays (Captions and simplified Waveform)
        if (hasCaptions) {
            renderCaptions(ctx, canvas, time, textData, audioDuration, true, options.audioStart || 0, options);
        }

        if (hasWaveform) {
            // V4.20: Force "progress_flat" mode during export for speed (it's the most efficient)
            const exportWaveSettings = { ...(textData.waveform || {}), style: 'progress_flat' };
            renderWaveform(ctx, canvas, time, audioDuration, time / audioDuration, exportWaveSettings, options.audioData, options.audioProfile, { ...options, isExport: true });
        }
        
        return { active: time < audioDuration };
    }

    // --- 2. PREVIEW PATH (Normal Rendering) ---
    if (hasCommonTexts) {
        const textRegions = renderCommonTexts(ctx, canvas, time, textData, audioDuration, isExport, audioData, audioProfile);
        regions.push(...textRegions);
    }
    
    if (textData.stamps && textData.stamps.length > 0) {
        const stampRegions = renderStamps(ctx, canvas, time, textData, isExport);
        stampRegions.forEach(r => regions.push({ ...r, id: 'stamp' }));
    }

    if (hasCaptions) {
        const captionRegions = renderCaptions(ctx, canvas, time, textData, audioDuration, isExport, options.audioStart || 0, options);
        regions.push(...captionRegions);
    }

    if (hasLogo) {
        if (!options.isExport && time % 5 < 0.1) console.log("[PRO] Renderizando Logo - Visible:", options.logoSettings?.visible, "Image:", !!options.logoImage);
        const logoRegion = renderLogo(ctx, canvas, options.logoImage, options.logoSettings, time, audioDuration, options);
        if (logoRegion) regions.push(logoRegion);
    } else {
        if (!options.isExport && textData.stamps?.length > 0 && (time % 5 < 0.1)) console.warn("[PRO] Logo ocultado - hasLogo:", hasLogo, "Image:", !!options.logoImage, "Visible:", options.logoSettings?.visible);
    }

    if (hasWaveform) {
        const waveRegion = renderWaveform(ctx, canvas, time, audioDuration, time / audioDuration, textData.waveform || {}, options.audioData, options.audioProfile, { ...options, isExport });
        if (waveRegion) regions.push(waveRegion);
    }

    // --- 3. EDITOR FEEDBACK (Only in Preview) ---

    // Safety Margin (Editing only)
    let hasViolation = false;
    if (!isExport) {
        // ALWAYS check for violations even if not drawing the lines
        const marginCheck = checkSafetyMargin(canvas, regions);
        hasViolation = marginCheck.violation;

        if (options.showSafetyMargin || hasViolation) {
            drawSafetyMargin(ctx, canvas, regions, time, marginCheck);
        }

        // Feedback visual do Drag - CALL AT THE END for absolute coordinates on top of all layers
        regions.forEach(rect => {
            const settingsId = rect.id === 'phoneText' ? 'phone' : rect.id;
            
            // Resolve settings based on region ID
            let itemSettings = null;
            if (rect.id === 'logo') itemSettings = logoSettings;
            else if (rect.id === 'stamp') itemSettings = options.stamp; // Note: stamp settings are usually per-item, but here we might have a global one or its handled in renderStamps
            else if (textData) itemSettings = textData[settingsId];

            if (itemSettings && (itemSettings.isDragging || itemSettings.isHovered || itemSettings.isSelected)) {
                let isCenterY = itemSettings.y === 0.5;
                let axis = 'both';

                // Special case for composers group centering
                if (rect.id === 'composers' && rect.meta) {
                    const snapY = 0.5 + rect.meta.topOffsetRel - (rect.meta.groupHeightRel / 2);
                    isCenterY = Math.abs(itemSettings.y - snapY) < (10 / canvas.height); // 10px threshold
                    axis = 'y'; // Composers only drag vertically in this layout logic
                } else if (['hitText', 'musicName', 'phoneText'].includes(rect.id)) {
                    axis = 'y';
                }

                drawDragFeedback(ctx, canvas, itemSettings, rect, {
                    axis: axis,
                    isCenterX: itemSettings.x === 0.5,
                    isCenterY: isCenterY
                });
            }
        });
    }

    return { active: time < audioDuration, regions, hasViolation };
}

function getElementTransform(time, itemData, globalConfig, audioDuration, firstCaptionTime) {
    const entranceDuration = 1.0;
    const exitDuration = 1.0;
    const permanentTransform = { alpha: 1, x: 0, y: 0, scale: 1, p: 1, isExit: false };

    // 1. Priority: Fixed/Permanent
    if (itemData && itemData.permanent) return permanentTransform;
    
    // 2. Priority: Hidden (If NOT visible and NOT permanent)
    if (itemData && itemData.visible === false) return { alpha: 0, x: 0, y: 0, scale: 0, p: 0, isExit: true };

    // 3. intro-only / global Duration logic
    // Map duration: firstCaptionTime (if exists) or global duration or audio end
    const duration = (firstCaptionTime && firstCaptionTime > 0) ? firstCaptionTime : (globalConfig.duration || audioDuration);
    const totalDuration = duration + entranceDuration + exitDuration;

    if (time < entranceDuration) {
        const p = time / entranceDuration;
        const t = getAnimationTransform(globalConfig.entrance || 'none', p);
        t.p = p;
        t.isExit = false;
        return t;
    } else if (time > entranceDuration + duration) {
        const exitProgress = (time - (entranceDuration + duration)) / exitDuration;
        const p = Math.min(1, exitProgress);
        const t = getAnimationTransform(globalConfig.exit || 'none', p, true);
        t.p = p;
        t.isExit = true;
        return t;
    } else if (time > totalDuration) {
        return { alpha: 0, x: 0, y: 0, scale: 0, p: 0, isExit: true };
    }

    return permanentTransform;
}

// Helper for safety margin scaling
function getMargin(canvas) {
    return canvas.width * 0.03;
}

// 1. Logic check
function checkSafetyMargin(canvas, regions) {
    const margin = getMargin(canvas);
    let violation = false;
    const violatingRegions = [];

    regions.forEach(r => {
        if (isNaN(r.x) || isNaN(r.y) || isNaN(r.w) || isNaN(r.h) || !isFinite(r.x) || !isFinite(r.y)) return;
        if (r.w <= 0 || r.h <= 0) return;

        if (r.x < margin || (r.x + r.w) > (canvas.width - margin) ||
            r.y < margin || (r.y + r.h) > (canvas.height - margin)) {
            violation = true;
            violatingRegions.push(r);
        }
    });

    return { violation, violatingRegions, margin };
}

// 2. Drawing logic
function drawSafetyMargin(ctx, canvas, regions, time, marginCheck) {
    const { violation, violatingRegions, margin } = marginCheck;
    const innerW = canvas.width - (margin * 2);
    const innerH = canvas.height - (margin * 2);

    // Pulse effect
    let pulseSpeed = 8;
    if (violation) pulseSpeed = 15; // Faster blink on violation
    const pulse = (Math.sin(time * pulseSpeed) + 1) / 2; // 0 to 1

    ctx.save();
    ctx.setLineDash([getRel(20, canvas), getRel(10, canvas)]);
    ctx.lineWidth = getRel(4, canvas);

    // Main boundary
    if (violation) {
        // Agressive RED blink for violation
        ctx.strokeStyle = `rgba(255, 60, 60, ${0.4 + (pulse * 0.6)})`;
    } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    }
    ctx.strokeRect(margin, margin, innerW, innerH);

    // Highlight violators
    violatingRegions.forEach(r => {
        ctx.strokeStyle = `rgba(255, 60, 60, ${0.5 + (pulse * 0.5)})`;
        ctx.setLineDash([getRel(10, canvas), getRel(5, canvas)]);
        ctx.lineWidth = getRel(6, canvas);
        ctx.strokeRect(r.x, r.y, r.w, r.h);
    });

    ctx.restore();
    return violation;
}

// Helper for animations
function getAnimationTransform(type, progress, isExit = false) {
    const p = isExit ? 1 - progress : progress;
    const invP = 1 - p;

    // Easing helpers
    const bounceEase = (t) => {
        if (t < (1 / 2.75)) return 7.5625 * t * t;
        else if (t < (2 / 2.75)) return 7.5625 * (t -= (1.5 / 2.75)) * t + 0.75;
        else if (t < (2.5 / 2.75)) return 7.5625 * (t -= (2.25 / 2.75)) * t + 0.9375;
        else return 7.5625 * (t -= (2.625 / 2.75)) * t + 0.984375;
    };
    const elasticEase = (t) => {
        const c4 = (2 * Math.PI) / 3;
        return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    };

    switch (type) {
        case 'fade':
            return { alpha: p, x: 0, y: 0, scale: 1, rotate: 0 };
        case 'slide_left':
            return { alpha: p, x: invP * -200, y: 0, scale: 1, rotate: 0 };
        case 'slide_right':
            return { alpha: p, x: invP * 200, y: 0, scale: 1, rotate: 0 };
        case 'slide_up':
            return { alpha: p, x: 0, y: invP * -100, scale: 1, rotate: 0 };
        case 'slide_down':
            return { alpha: p, x: 0, y: invP * 100, scale: 1, rotate: 0 };
        case 'zoom_in':
            return { alpha: p, x: 0, y: 0, scale: 0.5 + p * 0.5, rotate: 0 };
        case 'zoom_out':
            return { alpha: p, x: 0, y: 0, scale: 1.5 - p * 0.5, rotate: 0 };
        case 'zoom_out_large':
            return { alpha: p, x: 0, y: 0, scale: 2 - p, rotate: 0 };
        case 'zoom_in_large':
            return { alpha: p, x: 0, y: 0, scale: p * 2, rotate: 0 };
        case 'rotate_in':
            return { alpha: p, x: 0, y: 0, scale: p, rotate: invP * Math.PI };
        case 'rotate_out':
            return { alpha: p, x: 0, y: 0, scale: p, rotate: invP * -Math.PI };
        case 'bounce_in':
        case 'bounce_out':
            const bp = bounceEase(p);
            return { alpha: p, x: 0, y: (1 - bp) * -100, scale: bp, rotate: 0 };
        case 'elastic_in':
        case 'elastic_out':
            const ep = elasticEase(p);
            return { alpha: p, x: 0, y: 0, scale: ep, rotate: 0 };
        case 'spiral_in':
        case 'spiral_out':
            return { alpha: p, x: 0, y: 0, scale: p, rotate: invP * Math.PI * 2 };
        case 'slide_zoom_left':
            return { alpha: p, x: invP * -200, y: 0, scale: 0.8 + p * 0.2, rotate: 0 };
        case 'slide_zoom_right':
            return { alpha: p, x: invP * 200, y: 0, scale: 0.8 + p * 0.2, rotate: 0 };
        case 'slide_zoom_up':
            return { alpha: p, x: 0, y: invP * -100, scale: 0.8 + p * 0.2, rotate: 0 };
        case 'slide_zoom_down':
            return { alpha: p, x: 0, y: invP * 100, scale: 0.8 + p * 0.2, rotate: 0 };
        case 'swing_in':
        case 'swing_out':
            return { alpha: p, x: 0, y: 0, scale: 1, rotate: Math.sin(p * Math.PI * 2) * 0.2 };
        case 'roll_in':
        case 'roll_out':
            return { alpha: p, x: invP * -300, y: 0, scale: p, rotate: invP * Math.PI * 2 };
        case 'lightspeed_in':
        case 'lightspeed_out':
            return { alpha: p, x: invP * 400, y: 0, scale: 1, rotate: 0 };
        case 'flip_3d':
            return { alpha: p, x: 0, y: 0, scaleX: Math.cos(invP * Math.PI), scaleY: 1 };
        case 'dissolve':
            return { alpha: p, x: (Math.random() - 0.5) * invP * 20, y: (Math.random() - 0.5) * invP * 20, scale: 1 };
        default:
            return { alpha: 1, x: 0, y: 0, scale: 1 };
    }
}

/**
 * Renders all stamps and returns their interaction regions
 */
function renderStamps(ctx, canvas, time, textData, isExport = false) {
    const regions = [];
    if (!textData.stamps || textData.stamps.length === 0) return regions;

    textData.stamps.forEach(stamp => {
        const region = renderStamp(ctx, canvas, stamp, time, { isExport });
        if (region) regions.push(region);
    });

    return regions;
}

export function renderStamp(ctx, canvas, stamp, time = 0, options = {}) {
    if (!stamp || !stamp.visible || !stamp.image) return null;

    const sW = stamp.image.width;
    const sH = stamp.image.height;
    if (sW === 0 || sH === 0) return null;

    const aspect = sW / sH;

    // Normalização: x, y e scale já chegam normalizados (0-1)
    let baseWidth = stamp.scale * canvas.width;
    let baseHeight = baseWidth / aspect;

    let pWidth = baseWidth;
    let pHeight = baseHeight;
    let pX = stamp.x * canvas.width;
    let pY = stamp.y * canvas.height;

    // --- ANIMATIONS ---
    const animType = stamp.animation || 'none';
    const animSpeed = stamp.animationSpeed || 1.0;
    const t = time * animSpeed;

    if (animType === 'waves') {
        pX += Math.sin(t * 2) * getRel(30, canvas);
        pY += Math.cos(t * 1.5) * getRel(20, canvas);
    } else if (animType === 'pulse') {
        const pulse = 1 + Math.sin(t * 3) * 0.15;
        pWidth *= pulse;
        pHeight *= pulse;
    } else if (animType === 'floating') {
        pY += Math.sin(t * 2.5) * getRel(40, canvas);
    }

    const isExport = options.isExport;

    const drawX = pX - pWidth / 2;
    const drawY = pY - pHeight / 2;

    // --- CACHED RENDERING (Export Only) ---
    if (isExport) {
        const shadow = stamp.shadow || {};
        // OPT: Faster cache key without JSON.stringify
        const shadowKey = `${shadow.color || 'b'}_${shadow.blur || 0}_${shadow.x || 0}_${shadow.y || 0}_${shadow.opacity || 0}`;
        const cacheKey = `stamp_${stamp.id || stamp.image.src || 'u'}_${baseWidth.toFixed(0)}_${shadowKey}`;
        
        let cached = elementCache.get(cacheKey);
        if (!cached) {
            const shadowBlur = shadow.blur ? getRel(shadow.blur, canvas) : (stamp.shadowBlur ? getRel(stamp.shadowBlur, canvas) : 0);
            const padding = (shadowBlur * 2) + 20;
            const off = document.createElement('canvas');
            off.width = baseWidth + padding * 2;
            off.height = baseHeight + padding * 2;
            const octx = off.getContext('2d');

            if (shadow.opacity > 0 || shadow.blur > 0) {
                octx.shadowColor = hexToRgba(shadow.color || '#000000', shadow.opacity !== undefined ? shadow.opacity : 50);
                octx.shadowBlur = shadowBlur;
                octx.shadowOffsetX = getRel(shadow.x || 0, canvas);
                octx.shadowOffsetY = getRel(shadow.y || 0, canvas);
            } else if (stamp.shadowBlur > 0) {
                octx.shadowColor = stamp.shadowColor || 'black';
                octx.shadowBlur = shadowBlur;
            }

            octx.drawImage(stamp.image, padding, padding, baseWidth, baseHeight);
            elementCache.set(cacheKey, off);
            cached = off;
        }

        ctx.save();
        // --- ROTATION & SPINNING ---
        let totalRotation = (stamp.rotation || 0) * Math.PI / 180;
        if (animType === 'spinning') totalRotation += t * 2;

        if (totalRotation !== 0) {
            ctx.translate(pX, pY);
            ctx.rotate(totalRotation);
            ctx.translate(-pX, -pY);
        }

        ctx.globalAlpha = stamp.opacity || 1.0;
        // Adjust for padding in cached canvas
        const shadowBlur = shadow.blur ? getRel(shadow.blur, canvas) : (stamp.shadowBlur ? getRel(stamp.shadowBlur, canvas) : 0);
        const padding = (shadowBlur * 2) + 20;
        
        // Scale handling for pulse animation
        const scaleMult = pWidth / baseWidth;
        const finalW = cached.width * scaleMult;
        const finalH = cached.height * scaleMult;
        
        ctx.drawImage(cached, pX - (finalW / 2), pY - (finalH / 2), finalW, finalH);
        ctx.restore();
    } else {
        // Standard code for Preview (Slower but live)
        ctx.save();

        const shadow = stamp.shadow;
        if (shadow && (shadow.opacity > 0 || shadow.blur > 0)) {
            ctx.shadowColor = hexToRgba(shadow.color || '#000000', shadow.opacity !== undefined ? shadow.opacity : 50);
            ctx.shadowBlur = getRel(shadow.blur || 0, canvas);
            ctx.shadowOffsetX = getRel(shadow.x || 0, canvas);
            ctx.shadowOffsetY = getRel(shadow.y || 0, canvas);
        } else if (stamp.shadowBlur > 0) {
            ctx.shadowColor = stamp.shadowColor || 'black';
            ctx.shadowBlur = getRel(stamp.shadowBlur, canvas);
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
        }

        let totalRotation = (stamp.rotation || 0) * Math.PI / 180;
        if (animType === 'spinning') totalRotation += t * 2;

        if (totalRotation !== 0) {
            ctx.translate(pX, pY);
            ctx.rotate(totalRotation);
            ctx.translate(-pX, -pY);
        }

        ctx.globalAlpha = stamp.opacity || 1.0;
        ctx.drawImage(stamp.image, drawX, drawY, pWidth, pHeight);
        ctx.restore();
    }

    // Return region for hit-testing
    return {
        id: 'stamp',
        x: drawX,
        y: drawY,
        w: pWidth,
        h: pHeight
    };
}

export function renderCommonTexts(ctx, canvas, time, textData, audioDuration, isExport, audioData, audioProfile) {
    if (!textData) return [];

    const regions = [];
    ctx.save();

    const visibility = textData.global?.duration || 0;
    const entranceType = textData.global?.entrance || 'none';
    const exitType = textData.global?.exit || 'none';
    const fontFamily = textData.global?.font || 'Outfit';

    const entranceDuration = 1.0;
    const exitDuration = 1.0;

    // Global settings for elements follow-intro logic
    const globalConfig = {
        duration: visibility,
        entrance: entranceType,
        exit: exitType
    };
    const firstCaptionTime = textData.firstCaptionStartTime || visibility || 0;


    const refSize = Math.min(canvas.width, canvas.height);

    const getAlignX = (align) => {
        if (align === 'left') return canvas.width * 0.08;
        if (align === 'right') return canvas.width * 0.92;
        return canvas.width / 2;
    };

    // Function to draw and capture region
    const drawTextLayer = (id, text, x, y, fontSize, align, style = 'bold', italic = false, isElementPermanent = false, skipRegion = false) => {
        if (!text) return;

        const mapId = id === 'phoneText' ? 'phone' : id;
        const styleData = textData[mapId] || {};

        // Calculate specific transform for this element
        const transform = getElementTransform(time, styleData, globalConfig, audioDuration, firstCaptionTime);

        // If alpha is 0, don't draw
        if (transform.alpha === 0) return;

        ctx.save();
        ctx.textAlign = align;
        ctx.font = `${italic ? 'italic ' : ''}${style} ${fontSize}px "${fontFamily}", sans-serif`;
        ctx.globalAlpha = transform.alpha;

        let displayEx = text;
        if (entranceType === 'typewriter' && transform.p < 1 && !transform.isExit) {
            const count = Math.floor(text.length * transform.p);
            displayEx = text.substring(0, count);
        }

        ctx.textBaseline = 'middle'; // For better vertical centering
        ctx.translate(x + transform.x, y + transform.y);
        if (transform.rotate) ctx.rotate(transform.rotate);

        const scaleX = transform.scaleX !== undefined ? transform.scaleX : transform.scale;
        const scaleY = transform.scaleY !== undefined ? transform.scaleY : transform.scale;
        ctx.scale(scaleX, scaleY);

        // --- Custom Drop Shadow & Stroke ---
        // OPT: Cache shadows and strokes for speed while preserving quality
        if (styleData && styleData.shadow) {
            if (styleData.shadow.opacity > 0) {
                ctx.shadowColor = parseHex(styleData.shadow.color, styleData.shadow.opacity);
                ctx.shadowBlur = getRel(styleData.shadow.blur, canvas);
                ctx.shadowOffsetX = getRel(styleData.shadow.x, canvas);
                ctx.shadowOffsetY = getRel(styleData.shadow.y, canvas);
            } else if (isExport) {
                // Ensure reset during export
                ctx.shadowBlur = 0;
            }
        }

        let hasStroke = false;
        if (styleData && styleData.stroke) {
            if (styleData.stroke.width > 0 && styleData.stroke.opacity > 0) {
                ctx.lineWidth = getRel(styleData.stroke.width * 2, canvas);
                ctx.strokeStyle = parseHex(styleData.stroke.color, styleData.stroke.opacity);
                ctx.lineJoin = (styleData.stroke.rounded === undefined || styleData.stroke.rounded) ? 'round' : 'miter';
                ctx.strokeText(displayEx, 0, 0);
                hasStroke = true;
            }
        }


        // Disable shadow before fill so thick borders don't cast muddy shadows back over the text
        if (hasStroke) {
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
        }

        ctx.fillText(displayEx, 0, 0);

        // Calculate region for drag and drop (Skip complex measure during export if not needed for regions)
        if (!isExport && !skipRegion) {
            const textWidth = getCachedTextWidth(ctx, text, ctx.font);
            let rx = 0;
            if (align === 'center') rx = -textWidth / 2;
            else if (align === 'right') rx = -textWidth;

            const rect = {
                id,
                x: x + transform.x + rx,
                y: y + transform.y - fontSize / 2, // Centered on middle baseline
                w: textWidth,
                h: fontSize
            };
            regions.push(rect);
        }
        ctx.restore();
    };

    // 1. Hit Text & Music Name (Grouped Cache)
    if (textData.hitText?.visible || textData.musicName?.visible || textData.hitText?.permanent || textData.musicName?.permanent) {
        // Normal render - not export, compute regions for hit-testing
        const innerRegions = renderCommonTextsAtInternal(ctx, canvas, textData, { hitOnly: true }, false, time, audioDuration, firstCaptionTime, globalConfig);
        regions.push(...innerRegions);
    }

    // 2. Phone (Independent Cache)
    if (textData.phone?.visible || textData.phone?.permanent) {
        const innerRegions = renderCommonTextsAtInternal(ctx, canvas, textData, { phoneOnly: true }, false, time, audioDuration, firstCaptionTime, globalConfig);
        regions.push(...innerRegions);
    }

    // 4. Composers (Advanced)
    if (textData.composers?.visible && textData.composers.items && textData.composers.items.length > 0) {
        let maxMeasuredWidth = 0;
        let groupMinX = Infinity;
        let groupMaxX = -Infinity;
        let groupMinY = Infinity;
        let groupMaxY = -Infinity;

        const { items, style } = textData.composers;
        const compFontSize = textData.composers.fontSize ? getRel(textData.composers.fontSize, canvas) : (refSize * 0.035);
        const y = canvas.height * (textData.composers.y || 0.90);

        const avatarSizeMultiplier = style.avatarSizeMultiplier !== undefined ? style.avatarSizeMultiplier : 1.0;
        const avatarSize = (refSize * 0.12) * avatarSizeMultiplier;
        const spacing = avatarSize * 1.5;

        // --- Multi-line Wrap Logic ---
        const maxRowWidth = canvas.width * 0.9; // 90% of width
        const itemsPerRow = Math.max(1, Math.floor(maxRowWidth / spacing));

        const rows = [];
        for (let i = 0; i < items.length; i += itemsPerRow) {
            rows.push(items.slice(i, i + itemsPerRow));
        }

        const rowHeight = (style.showAvatars !== false)
            ? (avatarSize * 1.2 + compFontSize * (style.avatarNameMargin || 1.0) + compFontSize)
            : (compFontSize * 1.5);

        rows.forEach((row, rowIdx) => {
            const currentY = y + (rowIdx * rowHeight);
            const rowW = (row.length - 1) * spacing + avatarSize;

            const align = textData.composers.align || 'center';
            let rowStartX;
            if (align === 'left') {
                rowStartX = canvas.width * 0.08 + avatarSize / 2;
            } else if (align === 'right') {
                rowStartX = canvas.width * 0.92 - rowW + avatarSize / 2;
            } else {
                rowStartX = (canvas.width - rowW) / 2 + avatarSize / 2;
            }

            row.forEach((comp, idx) => {
                const x = rowStartX + idx * spacing;

                // Draw Avatar (Conditional)
                if (style.showAvatars !== false) {
                    const transform = getElementTransform(time, textData.composers, globalConfig, audioDuration, firstCaptionTime);
                    if (transform.alpha > 0) {
                        ctx.save();
                        ctx.globalAlpha *= transform.alpha;

                        ctx.globalAlpha = transform.alpha;
                        ctx.translate(transform.x, transform.y);

                        const scaleX = transform.scaleX !== undefined ? transform.scaleX : transform.scale;
                        const scaleY = transform.scaleY !== undefined ? transform.scaleY : transform.scale;
                        ctx.scale(scaleX, scaleY);
                        if (transform.rotate) ctx.rotate(transform.rotate);

                        if (comp.avatar) {
                            // Use cache if available
                            let img = avatarImageCache[comp.avatar];

                            if (!img) {
                                img = new Image();
                                img.src = comp.avatar;
                                avatarImageCache[comp.avatar] = img;
                                img.onload = () => {
                                    if (window.refreshPreview) window.refreshPreview();
                                };
                            }

                            if (img.complete && img.naturalWidth > 0) {
                                ctx.save();
                                
                                const avatarRadiusVal = style.avatarRadius !== undefined ? style.avatarRadius : 50;
                                const r = avatarRadiusVal > 0 ? (avatarSize / 2) * (avatarRadiusVal / 50) : 0;
                                const dx = x - avatarSize / 2;
                                const dy = currentY - avatarSize * 1.5;

                                if (isExport) {
                                    const stroke = style.stroke || {};
                                    const strokeKey = `${stroke.color || 'w'}_${stroke.width || 0}_${stroke.style || 's'}`;
                                    const cacheKey = `avatar_${comp.avatar}_${avatarSize.toFixed(0)}_${avatarRadiusVal}_${style.shadowBlur || 0}_${style.shadowColor || 'n'}_${strokeKey}`;
                                    
                                    let cached = elementCache.get(cacheKey);
                                    if (!cached) {
                                        const shadowBlur = style.shadowBlur > 0 ? getRel(style.shadowBlur, canvas) : 0;
                                        const padding = shadowBlur + 10;
                                        const off = document.createElement('canvas');
                                        off.width = avatarSize + padding * 2;
                                        off.height = avatarSize + padding * 2;
                                        const octx = off.getContext('2d');
                                        
                                        const ldx = padding;
                                        const ldy = padding;
                                        const lr = avatarRadiusVal > 0 ? (avatarSize / 2) * (avatarRadiusVal / 50) : 0;

                                        if (style.shadowBlur > 0) {
                                            octx.shadowColor = style.shadowColor || 'black';
                                            octx.shadowBlur = shadowBlur;
                                        }

                                        octx.save();
                                        octx.beginPath();
                                        if (lr > 0) octx.roundRect(ldx, ldy, avatarSize, avatarSize, lr);
                                        else octx.rect(ldx, ldy, avatarSize, avatarSize);
                                        octx.clip();
                                        octx.drawImage(img, ldx, ldy, avatarSize, avatarSize);
                                        octx.restore();

                                        const stroke = style.stroke || {};
                                        const borderWidth = typeof style.borderWidth !== 'undefined' ? style.borderWidth : (stroke.width || 0);
                                        if (borderWidth > 0) {
                                            octx.strokeStyle = style.borderColor || stroke.color || '#ffffff';
                                            const relW = getRel(borderWidth, canvas);
                                            octx.lineWidth = relW;
                                            octx.shadowBlur = 0;

                                            const borderStyle = stroke.style || 'solid';
                                            if (borderStyle === 'double') {
                                                octx.lineWidth = relW * 0.25;
                                                octx.beginPath();
                                                if (lr > 0) octx.roundRect(ldx, ldy, avatarSize, avatarSize, lr);
                                                else octx.rect(ldx, ldy, avatarSize, avatarSize);
                                                octx.stroke();

                                                const innerGap = relW * 0.75;
                                                octx.lineWidth = relW * 0.25;
                                                octx.beginPath();
                                                if (lr > 0) octx.roundRect(ldx + innerGap/2, ldy + innerGap/2, avatarSize - innerGap, avatarSize - innerGap, Math.max(0, lr - innerGap/2));
                                                else octx.rect(ldx + innerGap/2, ldy + innerGap/2, avatarSize - innerGap, avatarSize - innerGap);
                                                octx.stroke();
                                            } else {
                                                if (borderStyle === 'dashed') octx.setLineDash([relW * 2, relW]);
                                                else if (borderStyle === 'dotted') octx.setLineDash([relW, relW]);
                                                else octx.setLineDash([]);

                                                octx.beginPath();
                                                if (lr > 0) octx.roundRect(ldx, ldy, avatarSize, avatarSize, lr);
                                                else octx.rect(ldx, ldy, avatarSize, avatarSize);
                                                octx.stroke();
                                            }
                                        }
                                        elementCache.set(cacheKey, off);
                                        cached = off;
                                    }
                                    const shadowBlur = style.shadowBlur > 0 ? getRel(style.shadowBlur, canvas) : 0;
                                    const padding = shadowBlur + 10;
                                    ctx.drawImage(cached, dx - padding, dy - padding);
                                } else {
                                    // PREVIEW LOGIC
                                    if (style.shadowBlur > 0) {
                                        ctx.shadowColor = style.shadowColor || 'black';
                                        ctx.shadowBlur = getRel(style.shadowBlur, canvas);
                                    } else {
                                        ctx.shadowBlur = 0;
                                    }

                                    ctx.save();
                                    ctx.beginPath();
                                    if (r > 0) ctx.roundRect(dx, dy, avatarSize, avatarSize, r);
                                    else ctx.rect(dx, dy, avatarSize, avatarSize);
                                    ctx.clip();
                                    ctx.drawImage(img, dx, dy, avatarSize, avatarSize);
                                    ctx.restore();

                                    const stroke = style.stroke || {};
                                    const borderWidth = typeof style.borderWidth !== 'undefined' ? style.borderWidth : (stroke.width || 0);
                                    if (borderWidth > 0) {
                                        ctx.strokeStyle = style.borderColor || stroke.color || '#ffffff';
                                        const relW = getRel(borderWidth, canvas);
                                        ctx.lineWidth = relW;
                                        ctx.shadowBlur = 0;
                                        const borderStyle = stroke.style || 'solid';
                                        if (borderStyle === 'double') {
                                            ctx.lineWidth = relW * 0.25;
                                            ctx.beginPath();
                                            if (r > 0) ctx.roundRect(dx, dy, avatarSize, avatarSize, r);
                                            else ctx.rect(dx, dy, avatarSize, avatarSize);
                                            ctx.stroke();
                                            const innerGap = relW * 0.75;
                                            ctx.lineWidth = relW * 0.25;
                                            ctx.beginPath();
                                            if (r > 0) ctx.roundRect(dx + innerGap/2, dy + innerGap/2, avatarSize - innerGap, avatarSize - innerGap, Math.max(0, r - innerGap/2));
                                            else ctx.rect(dx + innerGap/2, dy + innerGap/2, avatarSize - innerGap, avatarSize - innerGap);
                                            ctx.stroke();
                                        } else {
                                            if (borderStyle === 'dashed') ctx.setLineDash([relW * 2, relW]);
                                            else if (borderStyle === 'dotted') ctx.setLineDash([relW, relW]);
                                            else ctx.setLineDash([]);
                                            ctx.beginPath();
                                            if (r > 0) ctx.roundRect(dx, dy, avatarSize, avatarSize, r);
                                            else ctx.rect(dx, dy, avatarSize, avatarSize);
                                            ctx.stroke();
                                        }
                                    }
                                }
                                ctx.restore();
                            }
                        } else {
                            ctx.save();
                            const avatarRadiusVal = style.avatarRadius !== undefined ? style.avatarRadius : 50;
                            const r = avatarRadiusVal > 0 ? (avatarSize / 2) * (avatarRadiusVal / 50) : 0;
                            const dx = x - avatarSize / 2;
                            const dy = currentY - avatarSize * 1.5;

                            ctx.beginPath();
                            if (r > 0) ctx.roundRect(dx, dy, avatarSize, avatarSize, r);
                            else ctx.rect(dx, dy, avatarSize, avatarSize);
                            ctx.fillStyle = '#f1f5f9';
                            ctx.fill();

                            const stroke = style.stroke || {};
                            const borderWidth = typeof style.borderWidth !== 'undefined' ? style.borderWidth : (stroke.width || 0);
                            if (borderWidth > 0) {
                                ctx.strokeStyle = style.borderColor || stroke.color || '#ffffff';
                                ctx.lineWidth = getRel(borderWidth, canvas);
                                ctx.stroke();
                            }
                            ctx.restore();
                        }
                        ctx.restore();
                    }
                }

                let compMinX = x;
                let compMaxX = x;
                let compMinY = currentY;
                let compMaxY = currentY;

                if (style.showAvatars !== false) {
                    compMinX = x - avatarSize / 2;
                    compMaxX = x + avatarSize / 2;
                    compMinY = currentY - avatarSize * 1.5;
                    compMaxY = currentY - avatarSize * 0.5; // bottom of avatar
                }

                // Draw Name Artistic (Multi-line support)
                if (comp.name) {
                    ctx.fillStyle = textData.composers.color || 'white';
                    ctx.shadowBlur = 0;

                    // Adjust Y if avatars are hidden
                    let nameY = (style.showAvatars !== false)
                        ? (currentY - avatarSize / 2) + (compFontSize * (style.avatarNameMargin || 1.0))
                        : currentY;

                    if (style.showAvatars === false) {
                        compMinY = nameY - compFontSize / 2;
                        compMaxY = nameY + compFontSize / 2;
                    }

                    const displayFont = `600 ${compFontSize}px "${fontFamily}", sans-serif`;

                    const words = comp.name.trim().split(/\s+/);
                    if (words.length > 2) {
                        // Split after 2nd word
                        const line1 = words.slice(0, 2).join(' ');
                        const line2 = words.slice(2).join(' ');

                        ctx.save();
                        ctx.font = displayFont;
                        const width1 = getCachedTextWidth(ctx, line1, ctx.font);
                        const width2 = getCachedTextWidth(ctx, line2, ctx.font);
                        ctx.restore();

                        compMinX = Math.min(compMinX, x - width1 / 2, x - width2 / 2);
                        compMaxX = Math.max(compMaxX, x + width1 / 2, x + width2 / 2);

                        drawTextLayer(`composers`, line1, x, nameY, compFontSize, 'center', '600', false, textData.composers.permanent, true);
                        drawTextLayer(`composers`, line2, x, nameY + (compFontSize * 1.1), compFontSize, 'center', '600', false, textData.composers.permanent, true);
                        compMaxY = Math.max(compMaxY, nameY + (compFontSize * 1.1) + compFontSize / 2);
                    } else {
                        ctx.save();
                        ctx.font = displayFont;
                        const width = getCachedTextWidth(ctx, comp.name, ctx.font);
                        ctx.restore();

                        compMinX = Math.min(compMinX, x - width / 2);
                        compMaxX = Math.max(compMaxX, x + width / 2);

                        drawTextLayer(`composers`, comp.name, x, nameY, compFontSize, 'center', '600', false, textData.composers.permanent, true);
                        compMaxY = Math.max(compMaxY, nameY + compFontSize / 2);
                    }
                }

                groupMinX = Math.min(groupMinX, compMinX);
                groupMaxX = Math.max(groupMaxX, compMaxX);
                groupMinY = Math.min(groupMinY, compMinY);
                groupMaxY = Math.max(groupMaxY, compMaxY);

                // Capture region for drag & drop (whole group uses 'composers' ID)
                // REMOVED individual regions, we calculate a unified one below
            });
        });

        // Generate a single unified bounding box for all composers
        if (!isExport) {
            const groupWidth = groupMaxX - groupMinX;
            const groupHeight = groupMaxY - groupMinY;
            const groupTransform = getElementTransform(time, textData.composers, globalConfig, audioDuration, firstCaptionTime);
            const topOffsetRel = (y - groupMinY) / canvas.height;

            regions.push({
                id: 'composers',
                x: groupMinX + groupTransform.x,
                y: groupMinY + groupTransform.y,
                w: groupWidth,
                h: groupHeight,
                // Store metadata for feedback loop
                meta: {
                    topOffsetRel: topOffsetRel,
                    groupHeightRel: groupHeight / canvas.height,
                    rowsCount: rows.length
                }
            });
        }
    }

    ctx.restore();
    return regions;
}

// Helper to render static blocks (extracted to allow caching for extreme performance)
// isExport=true: skips region computation (used when drawing to offscreen cache or full export)
// isExport=false (default): computes regions so texts are hoverable/draggable in preview
function renderCommonTextsAtInternal(ctx, canvas, textData, filter = {}, isExport = false, time = 0, audioDuration = 0, firstCaptionTime = 0, globalConfig = {}) {
    const refSize = Math.sqrt(canvas.width * canvas.height);
    const fontFamily = globalConfig.font || 'Outfit';
    const regions = [];

    const getAlignX = (align) => {
        if (align === 'left') return canvas.width * 0.08;
        if (align === 'right') return canvas.width * 0.92;
        return canvas.width / 2;
    };

    const drawTextLayer = (id, text, x, y, fontSize, align, style = 'bold', italic = false, isElementPermanent = false, skipRegion = false) => {
        if (!text) return;

        const mapId = id === 'phoneText' ? 'phone' : id;
        const styleData = textData[mapId] || {};

        // Calculate specific transform for this element
        const transform = getElementTransform(time, styleData, globalConfig, audioDuration, firstCaptionTime);

        // If alpha is 0, don't draw
        if (transform.alpha === 0) return;

        ctx.save();
        ctx.textAlign = align;
        ctx.font = `${italic ? 'italic ' : ''}${style} ${fontSize}px "${fontFamily}", sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = transform.alpha;
        ctx.translate(x + transform.x, y + transform.y);

        if (transform.scale) {
             const sx = transform.scaleX !== undefined ? transform.scaleX : transform.scale;
             const sy = transform.scaleY !== undefined ? transform.scaleY : transform.scale;
             ctx.scale(sx, sy);
        }
        if (transform.rotate) ctx.rotate(transform.rotate);


        if (styleData && styleData.shadow) {
            if (styleData.shadow.opacity > 0) {
                ctx.shadowColor = parseHex(styleData.shadow.color, styleData.shadow.opacity);
                ctx.shadowBlur = getRel(styleData.shadow.blur, canvas);
                ctx.shadowOffsetX = getRel(styleData.shadow.x, canvas);
                ctx.shadowOffsetY = getRel(styleData.shadow.y, canvas);
            }
        }

        let hasStroke = false;
        if (styleData && styleData.stroke) {
            if (styleData.stroke.width > 0 && styleData.stroke.opacity > 0) {
                ctx.lineWidth = getRel(styleData.stroke.width * 2, canvas);
                ctx.strokeStyle = parseHex(styleData.stroke.color, styleData.stroke.opacity);
                ctx.lineJoin = (styleData.stroke.rounded === undefined || styleData.stroke.rounded) ? 'round' : 'miter';
                ctx.strokeText(text, 0, 0);
                hasStroke = true;
            }
        }

        if (hasStroke) {
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
        }

        ctx.fillText(text, 0, 0);

        // Compute regions for hit-testing in preview mode
        if (!isExport && !skipRegion) {
            const textWidth = getCachedTextWidth(ctx, text, ctx.font);
            let rx = 0;
            if (align === 'center') rx = -textWidth / 2;
            else if (align === 'right') rx = -textWidth;

            regions.push({
                id,
                x: x + rx,
                y: y - fontSize / 2,
                w: textWidth,
                h: fontSize
            });
        }

        ctx.restore();
    };

    if (filter.hitOnly && textData.hitText?.visible) {
        ctx.fillStyle = textData.hitText.color || LiteRenderConfig.accent;
        const fontSize = textData.hitText.fontSize ? getRel(textData.hitText.fontSize, canvas) : (refSize * 0.06);
        const y = canvas.height * (textData.hitText.y || 0.72);
        const align = textData.hitText.align || 'center';
        drawTextLayer('hitText', textData.hitText.text, getAlignX(align), y, fontSize, align, 'bold', false, true);

        if (textData.musicName?.visible && textData.musicName.text) {
            ctx.fillStyle = textData.musicName.color || 'white';
            const musicFontSize = textData.musicName.fontSize ? getRel(textData.musicName.fontSize, canvas) : (fontSize * 1.2);
            const my = canvas.height * (textData.musicName.y || 0.78);
            const mAlign = textData.musicName.align || 'center';
            drawTextLayer('musicName', textData.musicName.text, getAlignX(mAlign), my, musicFontSize, mAlign, 'bold', false, true);
        }
    }

    if (filter.phoneOnly && textData.phone?.visible) {
        ctx.fillStyle = textData.phone.color || 'white';
        const phoneFontSize = textData.phone.fontSize ? getRel(textData.phone.fontSize, canvas) : (refSize * 0.045);
        const pAlign = textData.phone.align || 'center';
        const phoneX = getAlignX(pAlign);
        const phoneY = canvas.height * (textData.phone.y || 0.84);
        const fullPhone = `${textData.phone.prefix} ${textData.phone.code} ${textData.phone.number}`;
        drawTextLayer('phoneText', fullPhone, phoneX, phoneY, phoneFontSize, pAlign, 'bold', false, true);
    }

    return regions;
}

/**
 * Helper to parse hex colors with alpha
 */
const parseHex = (hex, alpha) => {
    let color = String(hex).replace('#', '');
    if (color.length === 3) color = color.split('').map(c => c + c).join('');

    const r = parseInt(color.substring(0, 2), 16) || 0;
    const g = parseInt(color.substring(2, 4), 16) || 0;
    const b = parseInt(color.substring(4, 6), 16) || 0;

    let a;
    if (color.length === 8) {
        a = parseInt(color.substring(6, 8), 16) / 255;
    } else {
        a = (alpha !== undefined ? alpha : 100) / 100;
    }

    return `rgba(${r},${g},${b},${Math.min(1, a).toFixed(2)})`;
};

export function renderCaptions(ctx, canvas, time, textData, duration, isExport = false, audioStart = 0, options = {}) {
    const audioTime = time + audioStart;
    const settings = textData.captions || {};
    if (settings.visible === false) return [];

    const lines = settings.lines || [];
    if (!lines || lines.length === 0) return [];

    const format = settings.format || 'phrases';
    const activeStyle = settings.activeWord || {};

    let linesToDraw = [];
    let globalAlpha = 1;
    let allWords = [];
    let effectiveAudioTime = audioTime;

    if (format === 'full') {
        const firstLine = lines[0];
        if (firstLine && audioTime < firstLine.startTime) return [];

        linesToDraw = lines;
        lines.forEach(l => {
            if (l.words) allWords.push(...l.words);
        });

        const lastLine = lines[lines.length - 1];
        const lastEndTime = (format === 'full') ? (duration + audioStart) : ((typeof lastLine === 'object' && lastLine.endTime) ? lastLine.endTime : (duration + audioStart));
        if (audioTime > lastEndTime) {
            globalAlpha = Math.max(0, 1 - (audioTime - lastEndTime) * 2.0);
        }
    } else {
        // phrases / words
        let currentLine = lines.find(l => audioTime >= l.startTime && audioTime <= l.endTime);

        // Fallback for live editing: Show first caption if paused and none found
        if (!currentLine && !isExport && options.forceShowCaptions && lines.length > 0) {
            currentLine = lines[0];
            effectiveAudioTime = (currentLine.startTime + currentLine.endTime) / 2;
        }

        if (currentLine) {
            if (format === 'words' && currentLine.words) {
                const word = currentLine.words.find(w => effectiveAudioTime >= w.start && effectiveAudioTime <= w.end);
                if (word) linesToDraw = [{ text: word.text, words: [word] }];
            } else {
                linesToDraw = [currentLine];
                if (currentLine.words) allWords = currentLine.words;
            }
        }
    }

    if (linesToDraw.length === 0 && format !== 'full') return [];
    if (globalAlpha <= 0) return [];

    const regions = [];
    const fontSize = Math.round(settings.fontSize ? (canvas.width * (settings.fontSize / 700)) : (canvas.width * 0.055));
    const fontFamily = settings.fontFamily || 'Outfit';
    const isBold = settings.bold !== false;
    const baseFont = `${isBold ? 'bold ' : ''}${fontSize}px "${fontFamily}", sans-serif`;

    ctx.save();
    ctx.globalAlpha = globalAlpha;

    const activeFontSize = fontSize * (activeStyle.fontSizeMultiplier || 1.1);
    const activeFont = baseFont.replace(`${fontSize}px`, `${activeFontSize}px`);

    ctx.font = baseFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const yPos = settings.y !== undefined ? (settings.y * canvas.height) : (canvas.height * 0.82);
    const maxWidth = canvas.width * 0.85;
    const lineSpacing = settings.lineSpacing !== undefined ? settings.lineSpacing : 1.35;
    const lineHeight = fontSize * lineSpacing;

    let currentY = yPos;
    const drawLines = [...linesToDraw].reverse();

    // Pre-calculate all wrapped lines and their word index positions
    const allDrawData = [];
    let wordGlobalIndex = 0;
    drawLines.forEach(lineObj => {
        const rawText = typeof lineObj === 'object' ? (lineObj.text || '') : (lineObj || '');
        let text = rawText;
        if (!text) return;

        if (settings.textCase === 'uppercase') text = text.toUpperCase();
        else if (settings.textCase === 'lowercase') text = text.toLowerCase();

        const wordsInLine = typeof lineObj === 'object' ? (lineObj.words || []) : [];
        const wrappedLines = wrapTextToLines(ctx, text, maxWidth);

        let wordCounter = 0;
        const lineStartIndices = wrappedLines.map(lText => {
            const start = wordCounter;
            wordCounter += (lText ? lText.split(' ').length : 0);
            return start;
        });

        // For each wrapped line, collect the Y and word-index state
        const reversedWrapped = [...wrappedLines].reverse();
        reversedWrapped.forEach((lText, i) => {
            const originalIndex = reversedWrapped.length - 1 - i;
            allDrawData.push({
                lText,
                y: currentY - (i * lineHeight),
                wordsInLine,
                wordStartIndex: lineStartIndices[originalIndex]
            });
        });

        currentY -= (wrappedLines.length * lineHeight);
    });

    // ---- PASS 1: Draw all strokes first ----
    allDrawData.forEach(({ lText, y, wordsInLine, wordStartIndex }) => {
        const phraseState = { wordIndex: wordStartIndex };
        drawStyledLine(ctx, canvas, lText, canvas.width / 2, y, fontSize, baseFont, wordsInLine, allWords, effectiveAudioTime, activeStyle, isExport, 'stroke', settings.color || 'white', phraseState, settings, { ...options, activeFontSize, activeFont });
    });

    // ---- PASS 2: Draw all fills (active + normal) ----
    allDrawData.forEach(({ lText, y, wordsInLine, wordStartIndex }) => {
        const phraseState = { wordIndex: wordStartIndex };
        drawStyledLine(ctx, canvas, lText, canvas.width / 2, y, fontSize, baseFont, wordsInLine, allWords, effectiveAudioTime, activeStyle, isExport, 'fill', settings.color || 'white', phraseState, settings, { ...options, activeFontSize, activeFont });
    });

    ctx.restore();

    if (!isExport) {
        const totalBlockHeight = yPos - currentY;
        const rect = {
            id: 'captions',
            x: (canvas.width / 2) - (maxWidth / 2),
            y: currentY,
            w: maxWidth,
            h: totalBlockHeight,
            r: 0
        };
        regions.push(rect);

        if (settings.isDragging || settings.isHovered) {
            drawDragFeedback(ctx, canvas, settings, rect, {
                isCenterY: settings.y === 0.5
            });
        }
    }

    return regions;
}

function wrapTextToLines(ctx, text, maxWidth) {
    const font = ctx.font;
    const cacheKey = `wrap_${text}_${maxWidth}_${font}`;
    if (textWidthCache.has(cacheKey)) return textWidthCache.get(cacheKey);

    const words = text.split(' ');
    let line = '';
    let lines = [];
    for (let n = 0; n < words.length; n++) {
        let testLine = line + words[n] + ' ';
        if (getCachedTextWidth(ctx, testLine, font) > maxWidth && n > 0) {
            lines.push(line.trim());
            line = words[n] + ' ';
        } else {
            line = testLine;
        }
    }
    lines.push(line.trim());
    textWidthCache.set(cacheKey, lines);
    return lines;
}

function drawStyledLine(ctx, canvasRef, lineText, x, y, fontSize, baseFont, wordsInLine, globalWords, time, activeStyle, isExport, pass = 'both', defaultColor = 'white', phraseState = { wordIndex: 0 }, captionSettings = {}, options = {}) {
    const activeFont = options.activeFont || baseFont;
    const activeFontSize = options.activeFontSize || fontSize;
    const words = lineText.split(' ');
    const baseSpaceWidth = getCachedTextWidth(ctx, ' ', baseFont);
    const spaceWidth = baseSpaceWidth * (captionSettings.wordSpacing !== undefined ? captionSettings.wordSpacing : 1.0);
    const measurementIndex = phraseState.wordIndex; 

    const wordWidthMap = words.map((w) => {
        const wordsToSearch = (wordsInLine.length > 0 ? wordsInLine : globalWords);
        const wordData = wordsToSearch[phraseState.wordIndex];

        // Optimized activity check
        const isActive = wordData && time >= wordData.start && time <= wordData.end;

        phraseState.wordIndex++;

        // EXTREME OPTIMIZATION: Check for pre-calculated width map in options
        let wWidth;
        if (options.preCalculatedWords && options.preCalculatedWords[w]) {
            wWidth = isActive ? options.preCalculatedWords[w].active : options.preCalculatedWords[w].normal;
        } else {
            wWidth = getCachedTextWidth(ctx, w, isActive ? activeFont : baseFont);
        }
        
        return { width: wWidth, active: isActive, data: wordData, text: w };
    });

    phraseState.wordIndex = measurementIndex; 
    
    let totalLineWidth = wordWidthMap.reduce((acc, w, idx) => acc + w.width + (idx < words.length - 1 ? spaceWidth : 0), 0);

    const maxWidthAllowable = canvasRef.width * 0.85;
    const lineScale = (totalLineWidth > maxWidthAllowable) ? (maxWidthAllowable / totalLineWidth) : 1;
    let currentX = x - (totalLineWidth * lineScale) / 2;

    // Pass 1: Draw all non-active words
    wordWidthMap.forEach((wordInfo) => {
        if (wordInfo.active) {
            currentX += (wordInfo.width + spaceWidth) * lineScale;
            phraseState.wordIndex++; 
            return;
        }

        const w = wordInfo.text;
        phraseState.wordIndex++; // Track global state

        const wordWidthScaled = wordInfo.width * lineScale;
        const wordCenterX = currentX + wordWidthScaled / 2;

        const isFill = (pass === 'fill' || pass === 'both');
        const isStroke = (pass === 'stroke' || pass === 'both');

        if (isStroke) {
            const captStroke = captionSettings.stroke || {};
            let strokeColor = captStroke.color || captionSettings.strokeColor || '#000000';
            let strokeWidth = (captStroke.width !== undefined) ? captStroke.width : (captionSettings.strokeWidth !== undefined ? captionSettings.strokeWidth : 6);
            const strokeOpacity = captStroke.opacity !== undefined ? captStroke.opacity : 100;
            if (strokeOpacity <= 0) strokeWidth = 0;
            if (strokeWidth > 0) {
                ctx.save();
                ctx.translate(wordCenterX, y);
                ctx.scale(lineScale, lineScale);
                ctx.font = baseFont;
                ctx.strokeStyle = captStroke.opacity !== undefined ? parseHex(strokeColor, strokeOpacity) : strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.lineJoin = captStroke.rounded !== false ? 'round' : 'miter';
                ctx.strokeText(w, 0, 0);
                ctx.restore();
            }
        }
        if (isFill) {
            const captShadow = captionSettings.shadow || {};
            ctx.save();
            ctx.translate(wordCenterX, y);
            ctx.scale(lineScale, lineScale);
            ctx.font = baseFont;
            ctx.fillStyle = defaultColor;
            if (captShadow.opacity > 0) {
                ctx.shadowColor = parseHex(captShadow.color || '#000000', captShadow.opacity);
                ctx.shadowBlur = getRel(captShadow.blur || 0, canvasRef);
                ctx.shadowOffsetX = getRel(captShadow.x || 0, canvasRef);
                ctx.shadowOffsetY = getRel(captShadow.y || 0, canvasRef);
            }
            ctx.fillText(w, 0, 0);
            ctx.restore();
        }
        currentX += (wordInfo.width + spaceWidth) * lineScale;
    });

    // Pass 2: Draw the active word on top
    phraseState.wordIndex = measurementIndex; // Reset for second pass
    currentX = x - (totalLineWidth * lineScale) / 2;

    wordWidthMap.forEach((wordInfo) => {
        if (!wordInfo.active) {
            currentX += (wordInfo.width + spaceWidth) * lineScale;
            phraseState.wordIndex++;
            return;
        }

        const wordData = wordInfo.data;
        const w = wordInfo.text;
        phraseState.wordIndex++; // Track global state

        const wordWidthScaled = wordInfo.width * lineScale;
        const wordCenterX = currentX + wordWidthScaled / 2;

        const isFill = (pass === 'fill' || pass === 'both');
        const isStroke = (pass === 'stroke' || pass === 'both');

        if (pass === 'stroke') {
            const activeShadow = activeStyle.shadow || {};
            if (!isExport && activeShadow.opacity > 0) {
                ctx.save();
                ctx.translate(wordCenterX, y);
                ctx.scale(lineScale, lineScale);
                ctx.shadowColor = parseHex(activeShadow.color || '#000000', activeShadow.opacity);
                ctx.shadowBlur = getRel(activeShadow.blur || 15, canvasRef);
                ctx.shadowOffsetX = getRel(activeShadow.x || 0, canvasRef);
                ctx.shadowOffsetY = getRel(activeShadow.y || 2, canvasRef);
                ctx.restore();
            }
        }

        ctx.save();
        ctx.translate(wordCenterX, y);
        ctx.scale(lineScale, lineScale);

        if (!isExport && activeStyle.entrance !== 'none') {
            const anim = getActiveWordTransform(activeStyle.entrance, time, wordData.start, activeStyle.animSpeed, canvasRef);
            ctx.translate(0, anim.y);
            ctx.scale(anim.scale, anim.scale);
            ctx.globalAlpha *= anim.alpha;
        }
        ctx.font = activeFont;
        ctx.fillStyle = activeStyle.color || LiteRenderConfig.accent;

        const activeShadow = activeStyle.shadow || {};
        if (!isExport && activeShadow.opacity > 0) {
            ctx.shadowColor = parseHex(activeShadow.color || '#000000', activeShadow.opacity);
            ctx.shadowBlur = getRel(activeShadow.blur || 0, canvasRef);
            ctx.shadowOffsetX = getRel(activeShadow.x || 0, canvasRef);
            ctx.shadowOffsetY = getRel(activeShadow.y || 0, canvasRef);
        }

        if (isStroke) {
            const captStroke = captionSettings.stroke || {};
            let strokeColor = captStroke.color || captionSettings.strokeColor || '#000000';
            let strokeWidth = (captStroke.width !== undefined) ? captStroke.width : (captionSettings.strokeWidth !== undefined ? captionSettings.strokeWidth : 6);
            const strokeOpacity = captStroke.opacity !== undefined ? captStroke.opacity : 100;
            if (strokeOpacity <= 0) strokeWidth = 0;
            if (activeStyle.stroke) {
                if (activeStyle.stroke.width > 0 && activeStyle.stroke.opacity > 0) {
                    strokeColor = parseHex(activeStyle.stroke.color, activeStyle.stroke.opacity);
                    strokeWidth = activeStyle.stroke.width;
                } else if (activeStyle.stroke.width === 0) {
                    strokeWidth = 0;
                }
            }
            if (strokeWidth > 0) {
                ctx.strokeStyle = (activeStyle.stroke) ? strokeColor : (captStroke.opacity !== undefined ? parseHex(strokeColor, strokeOpacity) : strokeColor);
                ctx.lineWidth = strokeWidth;
                ctx.lineJoin = 'round';
                ctx.strokeText(w, 0, 0);
            }
        }

        if (isFill) {
            ctx.fillText(w, 0, 0);
        }

        ctx.restore();
        currentX += (wordInfo.width + spaceWidth) * lineScale;
    });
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

    const iw = contentWidth * 0.2;
    const ih = iw * 0.75;
    const ix = cx - (iw / 2);
    const iy = cy - (ih / 2);

    // Corpo da Claquete
    ctx.strokeStyle = LiteRenderConfig.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(ix, iy, iw, ih);

    // Topo da Claquete (Parte que abre)
    ctx.fillStyle = LiteRenderConfig.accent;
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(ix + iw, iy - (ih * 0.2));
    ctx.lineTo(ix + iw, iy);
    ctx.lineTo(ix, iy + (ih * 0.2));
    ctx.closePath();
    ctx.fill();

    // Detalhes (listras da claquete)
    ctx.strokeStyle = '#0b0404';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
        const step = (iw / 5) * i;
        ctx.beginPath();
        ctx.moveTo(ix + step, iy + (ih * 0.05));
        ctx.lineTo(ix + step + 5, iy + (ih * 0.15));
        ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = LiteRenderConfig.accent;
    ctx.font = `bold ${canvas.width * 0.025}px "Outfit", sans-serif`;
    ctx.fillText("AGUARDANDO CONTEÚDO", cx, cy + (ih * 1.2));
}


function drawDragFeedback(ctx, canvas, settings, rect, options = { axis: 'both' }) {
    const isDragging = settings.isDragging || false;
    const isHovered = settings.isHovered || false;
    const isSelected = settings.isSelected || false;

    if (!isDragging && !isHovered && !isSelected) return;

    // Apply uniform padding as per latest visual reference
    const padding = getRel(10, canvas);
    const x = rect.x - padding;
    const y = rect.y - padding;
    const w = rect.w + padding * 2;
    const h = rect.h + padding * 2;
    const r = rect.r ? rect.r + padding : 0;

    const centerX = x + w / 2;

    ctx.save();

    if (isDragging) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = getRel(3, canvas);
        ctx.setLineDash([getRel(10, canvas), getRel(5, canvas)]);
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = getRel(10, canvas);
    } else if (isSelected) {
        // Selected/Focused state - Solid white border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = getRel(3, canvas);
        ctx.setLineDash([]); // Solid
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.shadowBlur = getRel(8, canvas);
    } else {
        // Hover state - Subtle orange
        ctx.strokeStyle = 'rgba(255, 152, 0, 0.4)';
        ctx.lineWidth = getRel(4, canvas);
        ctx.setLineDash([]);
    }

    ctx.beginPath();
    if (r && r > 0) {
        ctx.roundRect(x, y, w, h, r);
    } else {
        ctx.rect(x, y, w, h);
    }
    ctx.stroke();

    // Centro indicators - ONLY during drag
    if (isDragging) {
        const isCenterX = options.isCenterX !== undefined ? options.isCenterX : (settings.x === 0.5);
        const isCenterY = options.isCenterY !== undefined ? options.isCenterY : (settings.y === 0.5);

        let label = '';
        if (options.axis === 'y') {
            if (isCenterY) label = 'CENTRO PERFEITO';
        } else {
            if (isCenterX && isCenterY) label = 'CENTRO PERFEITO';
            else if (isCenterX) label = 'CENTRO H';
            else if (isCenterY) label = 'CENTRO V';
        }

        if (label) {
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${getRel(24, canvas)}px "Outfit", sans-serif`;
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(0,0,0,0.8)';
            ctx.shadowBlur = getRel(6, canvas);
            ctx.fillText(label, centerX, y - getRel(20, canvas));
        }
    }
    ctx.restore();
}

function renderLogo(ctx, canvas, img, settings, time, audioDuration, options = {}) {
    if (!img || settings.visible === false) return;

    ctx.save();

    const isDragging = settings.isDragging || false;

    // Base position
    let x = (settings.x !== undefined) ? settings.x * canvas.width : canvas.width * 0.5;
    let y = (settings.y !== undefined) ? settings.y * canvas.height : canvas.height * 0.15;

    const scaleBase = settings.scale || 0.06;
    const w = canvas.width * scaleBase;
    const h = (img.height / img.width) * w;

    // --- ANIMATION LOGIC ---
    const entranceType = settings.entrance || 'none';
    const exitType = settings.exit || 'none';
    const animDuration = 1.0;

    let transform = { alpha: 1, x: 0, y: 0, scale: 1, rotate: 0 };

    if (entranceType !== 'none' && time < animDuration) {
        const p = time / animDuration;
        transform = getAnimationTransform(entranceType, p);
    } else if (exitType !== 'none' && time > (audioDuration - animDuration)) {
        const exitProgress = (time - (audioDuration - animDuration)) / animDuration;
        const p = Math.min(1, exitProgress);
        transform = getAnimationTransform(exitType, p, true);
    }

    if (transform.alpha <= 0) {
        ctx.restore();
        return;
    }

    ctx.globalAlpha *= (settings.opacity !== undefined ? settings.opacity : 1.0) * transform.alpha;
    x += transform.x;
    y += transform.y;

    if (transform.scale !== 1 || transform.scaleX !== undefined || transform.rotate) {
        ctx.translate(x, y);
        const sX = transform.scaleX !== undefined ? transform.scaleX : transform.scale;
        const sY = transform.scaleY !== undefined ? transform.scaleY : transform.scale;
        ctx.scale(sX, sY);
        if (transform.rotate) ctx.rotate(transform.rotate);
        ctx.translate(-x, -y);
    }
    // --- END ANIMATION LOGIC ---

    // Apply Floating (Waves) effect
    if (settings.float !== false) {
        const waveTime = (options.isExport === false && options.liveBgTime !== undefined) ? options.liveBgTime : time;
        const intensity = settings.floatIntensity || 1.0;
        const speed = 2.0; // rithmic speed
        x += Math.sin(waveTime * speed * 1.25) * getRel(20 * intensity, canvas);
        y += Math.cos(waveTime * speed) * getRel(15 * intensity, canvas);
    }

    const dx = x - w / 2;
    const dy = y - h / 2;
    const radiusVal = settings.radius || 0;
    const r = radiusVal > 0 ? (Math.min(w, h) / 2) * (radiusVal / 50) : 0;

    // Shadow Style - DISABLED DURING EXPORT
    if (settings.shadowBlur > 0 && !options.isExport) {
        ctx.shadowColor = settings.shadowColor || 'black';
        ctx.shadowBlur = getRel(settings.shadowBlur, canvas);
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    } else {
        ctx.shadowBlur = 0;
    }

    ctx.globalAlpha *= settings.opacity !== undefined ? settings.opacity : 1.0;

    // 1. Draw Image with Optional Clipping
    ctx.save();
    if (r > 0) {
        ctx.beginPath();
        ctx.roundRect(dx, dy, w, h, r);
        ctx.clip();
    }
    ctx.drawImage(img, dx, dy, w, h);
    ctx.restore();

    // 2. Draw Border (Stroke) ON TOP
    if (parseFloat(settings.borderWidth || 0) > 0.1) {
        ctx.save();
        ctx.globalAlpha *= (settings.borderOpacity !== undefined ? settings.borderOpacity : 1.0);
        ctx.strokeStyle = settings.borderColor || '#ffffff';
        const relW = getRel(settings.borderWidth, canvas);
        ctx.lineWidth = relW;

        if (settings.borderStyle === 'double') {
            // Implementation of Double Border
            // Outer line (width / 4)
            ctx.lineWidth = relW * 0.25;
            ctx.beginPath();
            if (r > 0) ctx.roundRect(dx, dy, w, h, r);
            else ctx.rect(dx, dy, w, h);
            ctx.stroke();

            // Inner line (width / 4) with a gap (width / 2)
            ctx.lineWidth = relW * 0.25;
            const innerGap = relW * 0.75; // Path offset
            ctx.beginPath();
            if (r > 0) ctx.roundRect(dx + innerGap / 2, dy + innerGap / 2, w - innerGap, h - innerGap, Math.max(0, r - innerGap / 2));
            else ctx.rect(dx + innerGap / 2, dy + innerGap / 2, w - innerGap, h - innerGap);
            ctx.stroke();
        } else {
            // Border Style implementation
            if (settings.borderStyle === 'dashed') {
                ctx.setLineDash([relW * 2, relW]);
            } else if (settings.borderStyle === 'dotted') {
                ctx.setLineDash([relW, relW]);
            } else {
                ctx.setLineDash([]); // Solid
            }

            ctx.beginPath();
            if (r > 0) {
                ctx.roundRect(dx, dy, w, h, r);
            } else {
                ctx.rect(dx, dy, w, h);
            }
            ctx.stroke();
        }
        ctx.restore();
    }

    ctx.restore();

    // Feedback visual do Drag - CALL AFTER RESTORE for absolute coordinates
    if (!options.isExport) {
        drawDragFeedback(ctx, canvas, settings, { x: dx, y: dy, w, h, r }, {
            isCenterX: settings.x === 0.5,
            isCenterY: settings.y === 0.5
        });
    }

    return { id: 'logo', x: dx, y: dy, w: w, h: h };
}

function renderWaveform(ctx, canvas, time, duration, progress, settings, audioData = null, audioProfile = null, options = {}) {
    if (!settings.visible) return null;

    // Use dynamic settings or defaults
    const width = canvas.width * (settings.width ?? 0.94);
    const height = getRel(settings.height ?? 40, canvas);
    const x = canvas.width * (settings.x ?? 0.03);
    const y = canvas.height * (settings.y ?? 0.92);
    const tFontSize = getRel(settings.timeFontSize ?? 14, canvas);

    ctx.save();

    // Configurações básicas
    const pgColor = settings.progressColor || '#ffffff';
    const bgColor = settings.bgColor || 'rgba(0,0,0,0.3)';
    const style = settings.style || 'bar';

    // Helper for formatting time
    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = Math.round(seconds % 60);
        if (s === 60) return `${m + 1}:00`;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // Draw Time Labels (conditional)
    if (settings.showTimeLabels) {
        ctx.font = `600 ${tFontSize}px "Outfit", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';

        // Shadow for readability - DISABLED DURING EXPORT
        if (!options.isExport) {
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 4;
        } else {
            ctx.shadowBlur = 0;
        }

        // Start Time (current)
        ctx.fillStyle = settings.timeProgressColor || pgColor;
        ctx.fillText(formatTime(time), x, y - getRel(5, canvas));

        // End Time (total)
        ctx.fillStyle = settings.timeDurationColor || '#ffffff';
        ctx.textAlign = 'right';
        ctx.fillText(formatTime(duration), x + width, y - getRel(5, canvas));

        ctx.shadowBlur = 0;
    }

    if (style === 'bar') {
        const barCount = 40;
        const gap = getRel(4, canvas);
        const barWidth = (width - (gap * (barCount - 1))) / barCount;
        for (let i = 0; i < barCount; i++) {
            const barProgress = i / barCount;
            const isActive = progress >= barProgress;

            // Sample audio profile for this bar
            let hMult = 0.3;
            if (settings.showSpectrum && audioProfile && audioProfile.length > 0) {
                const sampleIdx = Math.floor(barProgress * audioProfile.length);
                hMult = 0.15 + (audioProfile[sampleIdx] / 255) * 0.85;
            }
            const bHeight = height * hMult;
            const bx = x + i * (barWidth + gap);
            const by = y + (height - bHeight) / 2;
            ctx.fillStyle = isActive ? pgColor : bgColor;
            ctx.beginPath();
            ctx.roundRect(bx, by, barWidth, bHeight, barWidth / 2);
            ctx.fill();
        }
    }
    else if (style === 'lines') {
        const lineY = y + height / 2;
        const thickness = getRel(4, canvas);

        const drawTimeline = (color, isProgress = false) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = thickness;
            ctx.lineCap = 'round';

            // Draw base line
            ctx.beginPath();
            ctx.moveTo(x, lineY);
            ctx.lineTo(x + width, lineY);
            ctx.stroke();

            // Overlay with reactive "spikes"
            if (settings.showSpectrum && audioProfile && audioProfile.length > 0) {
                ctx.lineWidth = getRel(2, canvas);
                ctx.beginPath();
                // ULTRA OPTIMIZATION: Even larger step for export to hit 5s target
                const step = options.isExport ? Math.max(1, Math.floor(audioProfile.length / 20)) : Math.max(1, Math.floor(audioProfile.length / 100));
                for (let i = 0; i < audioProfile.length; i += step) {
                    const px = x + (i / audioProfile.length) * width;
                    const h = (audioProfile[i] / 255) * (height / 2);
                    ctx.moveTo(px, lineY - h);
                    ctx.lineTo(px, lineY + h);
                }
                ctx.stroke();
            }
        };

        // Draw background layer
        drawTimeline(bgColor);

        // Draw progress layer with clipping
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, width * progress, height);
        ctx.clip();
        drawTimeline(pgColor, true);
        ctx.restore();
    }
    else if (style === 'dots') {
        const dotCount = 20;
        const dotY = y + height / 2;
        const spacing = width / (dotCount - 1);
        for (let i = 0; i < dotCount; i++) {
            const dotProgress = i / dotCount;
            const isActive = progress >= dotProgress;

            let val = 0.5;
            if (settings.showSpectrum && audioProfile && audioProfile.length > 0) {
                const sampleIdx = Math.floor(dotProgress * audioProfile.length);
                val = (audioProfile[sampleIdx] / 255);
            }
            const radius = Math.min(height / 3, getRel(4 + val * 6, canvas));
            const dx = x + i * spacing;
            ctx.fillStyle = isActive ? pgColor : bgColor;
            ctx.beginPath(); ctx.arc(dx, dotY, radius, 0, Math.PI * 2); ctx.fill();
        }
    }
    else if (style === 'wave') {
        const centerY = y + height / 2;
        ctx.lineWidth = getRel(3, canvas); ctx.lineJoin = 'round';

        const drawEnvelope = (color) => {
            ctx.strokeStyle = color;
            ctx.beginPath();
            if (settings.showSpectrum && audioProfile && audioProfile.length > 0) {
                const step = Math.max(1, Math.floor(audioProfile.length / width));
                for (let i = 0; i <= width; i++) {
                    const sampleIdx = Math.min(audioProfile.length - 1, Math.floor((i / width) * audioProfile.length));
                    const val = (audioProfile[sampleIdx] / 255) * (height / 2.5);
                    const wy = centerY + Math.sin(i * 0.05 + time * 2) * val;
                    if (i === 0) ctx.moveTo(x + i, wy);
                    else ctx.lineTo(x + i, wy);
                }
            } else {
                for (let i = 0; i <= width; i++) {
                    const wy = centerY + Math.sin(i * 0.05 + time * 2) * (height / 4);
                    if (i === 0) ctx.moveTo(x + i, wy);
                    else ctx.lineTo(x + i, wy);
                }
            }
            ctx.stroke();
        };

        drawEnvelope(bgColor);
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, width * progress, height); ctx.clip();
        drawEnvelope(pgColor);
        ctx.restore();
    }
    else if (style === 'progress_flat') {
        const h = getRel(8, canvas);
        const by = y + (height - h) / 2;

        ctx.fillStyle = bgColor;
        if (options.isExport) {
            ctx.rect(x, by, width, h);
            ctx.fill();
        } else {
            ctx.roundRect(x, by, width, h, h / 2);
            ctx.fill();
        }

        // Add subtle profile texture inside the base
        if (settings.showSpectrum && audioProfile && audioProfile.length > 0 && !options.isExport) {
            ctx.globalAlpha = 0.2;
            ctx.fillStyle = pgColor;
            const step = 4;
            for (let i = 0; i < width; i += step) {
                const sampleIdx = Math.floor((i / width) * audioProfile.length);
                const vh = (audioProfile[sampleIdx] / 255) * h;
                ctx.fillRect(x + i, by + (h - vh) / 2, 2, vh);
            }
            ctx.globalAlpha = 1.0;
        }

        ctx.fillStyle = pgColor;
        ctx.beginPath(); 
        if (options.isExport) {
            ctx.rect(x, by, width * progress, h);
            ctx.fill();
        } else {
            ctx.roundRect(x, by, width * progress, h, h / 2);
            ctx.fill();
        }
    }
    else if (style === 'reactive_bar') {
        const barCount = 32;
        const gap = getRel(6, canvas);
        const barWidth = (width - (gap * (barCount - 1))) / barCount;
        for (let i = 0; i < barCount; i++) {
            let val = 20;
            if (settings.showSpectrum) {
                if (audioData) {
                    const binIndex = Math.floor((i / barCount) * (audioData.length / 2));
                    val = audioData[binIndex];
                } else if (audioProfile && audioProfile.length > 0) {
                    const frameIdx = Math.floor(time * 60);
                    val = audioProfile[frameIdx] || 20;
                }
            }
            const h = (val / 255) * height * 1.5;
            const bx = x + i * (barWidth + gap);
            const by = y + (height - h) / 2;
            const barProgress = i / barCount;
            ctx.fillStyle = progress >= barProgress ? pgColor : bgColor;
            ctx.beginPath(); 
            if (options.isExport) {
                ctx.rect(bx, by, barWidth, h);
                ctx.fill();
            } else {
                ctx.roundRect(bx, by, barWidth, h, barWidth / 2);
                ctx.fill();
            }
        }
    }
    else if (style === 'reactive_wave') {
        const centerY = y + height / 2;
        const drawReactiveWave = (color) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = getRel(3, canvas);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            const step = 2;
            for (let i = 0; i <= width; i += step) {
                let offset = 0;
                if (settings.showSpectrum) {
                    if (audioData) {
                        const bin = Math.floor((i / width) * (audioData.length / 2));
                        offset = (audioData[bin] / 255) * (height / 2);
                    } else if (audioProfile && audioProfile.length > 0) {
                        const frameIdx = Math.floor(time * 60);
                        offset = (audioProfile[frameIdx] / 255) * (height / 2);
                    }
                }
                const smoothOffset = offset * (0.5 + Math.sin(i * 0.05 + time * 10) * 0.5);
                if (i === 0) ctx.moveTo(x + i, centerY - smoothOffset);
                else ctx.lineTo(x + i, centerY - smoothOffset);
            }
            for (let i = width; i >= 0; i -= step) {
                let offset = 0;
                if (settings.showSpectrum) {
                    if (audioData) {
                        const bin = Math.floor((i / width) * (audioData.length / 2));
                        offset = (audioData[bin] / 255) * (height / 2);
                    } else if (audioProfile && audioProfile.length > 0) {
                        const frameIdx = Math.floor(time * 60);
                        offset = (audioProfile[frameIdx] / 255) * (height / 2);
                    }
                }
                const smoothOffset = offset * (0.5 + Math.sin(i * 0.05 + time * 10) * 0.5);
                ctx.lineTo(x + i, centerY + smoothOffset);
            }
            ctx.closePath();
            ctx.fillStyle = bgColor; ctx.fill(); ctx.stroke();
        };

        drawReactiveWave(bgColor);
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, width * progress, height); ctx.clip();
        drawReactiveWave(pgColor);
        ctx.restore();
    }
    else if (style === 'reactive_circles') {
        const circleCount = 8;
        const spacing = width / circleCount;
        const centerY = y + height / 2;
        for (let i = 0; i < circleCount; i++) {
            let val = 50;
            if (settings.showSpectrum) {
                if (audioData) { val = audioData[i * 4] || 50; }
                else if (audioProfile && audioProfile.length > 0) {
                    const frameIdx = Math.floor(time * 60);
                    val = audioProfile[frameIdx] || 50;
                }
            }
            const baseRadius = getRel(10, canvas);
            const r = baseRadius + (val / 255) * (height / 2);
            const cx = x + (i * spacing) + (spacing / 2);
            const circleProgress = i / circleCount;
            ctx.beginPath(); ctx.arc(cx, centerY, r, 0, Math.PI * 2);
            ctx.strokeStyle = progress >= circleProgress ? pgColor : bgColor;
            ctx.lineWidth = getRel(2, canvas); ctx.stroke();
            ctx.fillStyle = bgColor; ctx.fill();
        }
    }
    else if (style === 'reactive_pulse') {
        let val = 0;
        if (settings.showSpectrum) {
            if (audioData) {
                const sum = audioData.slice(0, 10).reduce((a, b) => a + b, 0);
                val = sum / 10;
            } else if (audioProfile && audioProfile.length > 0) {
                const frameIdx = Math.floor(time * 60);
                val = audioProfile[frameIdx] || 0;
            }
        }
        const pulse = (val / 255) * height;
        ctx.fillStyle = pgColor;
        ctx.beginPath();
        const px = x + width / 2; const py = y + height / 2;
        ctx.arc(px, py, pulse + getRel(10, canvas), 0, Math.PI * 2);
        ctx.fill();
    }
    else if (style === 'reactive_spectrum') {
        const barCount = 20;
        const bWidth = width / barCount;
        ctx.fillStyle = pgColor;
        for (let i = 0; i < barCount; i++) {
            let v = 20;
            if (settings.showSpectrum) {
                if (audioData) v = audioData[i * 3] || 20;
                else if (audioProfile && audioProfile.length > 0) {
                    const frameIdx = Math.floor(time * 60);
                    v = audioProfile[frameIdx] || 20;
                }
            }
            const h = (v / 255) * height;
            const barProgress = i / barCount;
            ctx.fillStyle = progress >= barProgress ? pgColor : bgColor;
            ctx.fillRect(x + i * bWidth, y + height - h, bWidth - 2, h);
        }
    }
    else if (style === 'reactive_3d_circle') {
        const centerY = y + height / 2;
        const centerX = x + width / 2;
        const maxRadius = Math.min(width, height) * 0.8;

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 6 layers for 3D depth effect
        const layerCount = 6;
        for (let l = 0; l < layerCount; l++) {
            const layerProgress = l / (layerCount - 1);
            const opacity = 0.2 + (1 - layerProgress) * 0.6;

            // Vibrant Cyan-Purple Gradient (matching the reference image)
            const grad = ctx.createLinearGradient(centerX - maxRadius, centerY, centerX + maxRadius, centerY);
            grad.addColorStop(0, `rgba(0, 242, 254, ${opacity})`);
            grad.addColorStop(0.5, `rgba(112, 0, 255, ${opacity * 0.8})`);
            grad.addColorStop(1, `rgba(0, 242, 254, ${opacity})`);

            ctx.strokeStyle = grad;
            ctx.lineWidth = getRel(1 + (1 - layerProgress) * 3, canvas);

            ctx.beginPath();
            const segments = 120;
            for (let i = 0; i <= segments; i++) {
                const angle = (i / segments) * Math.PI * 2;

                // Frequency Reactivity
                let val = 0;
                if (settings.showSpectrum) {
                    if (audioData) {
                        const bin = Math.floor((i / segments) * (audioData.length / 3));
                        val = (audioData[bin] || 0) / 255;
                    } else if (audioProfile && audioProfile.length > 0) {
                        const frameIdx = Math.floor(time * 60);
                        val = (audioProfile[frameIdx] || 0) / 255;
                    }
                }

                // Wave distortion based on volume/frequency
                const layerPhase = l * (Math.PI / 4) + time * 0.5;
                const distortion = val * (height / 2.5) * (0.4 + Math.sin(angle * 6 + time * 4 + layerPhase) * 0.6);
                const radius = (maxRadius * 0.35) + distortion;

                // Perspective mapping (3D effect through aspect ratio flattening)
                const px = centerX + Math.cos(angle) * radius;
                const py = centerY + Math.sin(angle) * radius;

                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
        }
    }

    // Return bounding box for safety margin checks
    const labelPad = getRel(10, canvas);
    const totalY = settings.showTimeLabels ? y - tFontSize - labelPad : y;
    const totalHeight = settings.showTimeLabels ? height + tFontSize + labelPad : height;

    ctx.restore();

    const snapX = (1 - (settings.width ?? 0.94)) / 2;
    drawDragFeedback(ctx, canvas, settings, { x, y: totalY, w: width, h: totalHeight, r: 0 }, {
        isCenterX: Math.abs((settings.x ?? 0.03) - snapX) < (10 / canvas.width), // 10px snap
        isCenterY: Math.abs(settings.y - 0.5) < (10 / canvas.height)
    });

    return { id: 'waveform', x, y: totalY, w: width, h: totalHeight };
}
