/**
 * RENDER ENGINE PRO — HIGH PERFORMANCE EXPORT PIPELINE
 * Integrated into Compositor Top
 */

// --------------------------------------------------
// CONFIG
// --------------------------------------------------
export const RenderConfig = {
    fps: 30,
    bitrate: 50_000_000,
    hardwareAcceleration: "no-preference"
};

// --------------------------------------------------
// GLOBAL STATE CACHE (v1.0)
// --------------------------------------------------
export const AssetCache = {
    bitmaps: new Map(),
    texts: new Map(),
    clear() {
        this.bitmaps.forEach(b => b.close());
        this.bitmaps.clear();
        this.texts.clear();
    }
};

// --------------------------------------------------
// BITMAP LOADER (FAST DRAW)
// --------------------------------------------------
export function getCachedBitmap(id) {
    return AssetCache.bitmaps.get(id);
}

export async function loadBitmap(id, source) {
    const cached = AssetCache.bitmaps.get(id);
    if (cached) return cached;

    try {
        if (source instanceof HTMLImageElement && !source.complete) {
            await new Promise((resolve, reject) => {
                source.onload = resolve;
                source.onerror = reject;
            });
        }

        const bitmap = await createImageBitmap(source);
        AssetCache.bitmaps.set(id, bitmap);
        return bitmap;
    } catch (e) {
        console.error(`[EnginePro] Failed to load bitmap for ${id}:`, e);
        return source;
    }
}

// --------------------------------------------------
// TEXT PREPROCESSOR (NO MEASURE DURING RENDER)
// --------------------------------------------------
export function preprocessText(id, ctx, text, maxWidth) {
    if (AssetCache.texts.has(id))
        return AssetCache.texts.get(id);

    const words = text.split(" ");
    const lines = [];
    let line = "";

    for (let w of words) {
        const test = line + w + " ";
        if (ctx.measureText(test).width > maxWidth && line) {
            lines.push(line.trim());
            line = w + " ";
        } else line = test;
    }

    if (line) lines.push(line.trim());

    AssetCache.texts.set(id, lines);
    return lines;
}

// --------------------------------------------------
// ZOOM
// --------------------------------------------------
export function smoothZoom(t) {
    // Parity with previous calculateSmoothZoom: 1.3 -> 1.0
    return 1.3 - (0.3 * Math.max(0, Math.min(1, t)));
}

// --------------------------------------------------
// DRAW IMAGE FAST
// --------------------------------------------------
export function drawImageFast(ctx, img, pos, zoom, panX, panY) {
    const w = pos.drawWidth * zoom;
    const h = pos.drawHeight * zoom;

    const cx = pos.drawX + pos.drawWidth / 2 + (panX || 0) * pos.drawWidth;
    const cy = pos.drawY + pos.drawHeight / 2 + (panY || 0) * pos.drawHeight;

    // v1.333: Optimized - setting smoothing quality outside the loop
    ctx.imageSmoothingEnabled = true;

    ctx.drawImage(
        img,
        cx - w / 2,
        cy - h / 2,
        w,
        h
    );
}

// --------------------------------------------------
// ANTI-BANDING: Film grain dithering to prevent VP9 color banding on gradients
// --------------------------------------------------
let _noiseCanvas = null;
let _noiseCtx = null;

export function applyFilmGrain(ctx, width, height, intensity = 6) {
    // Create noise canvas once and reuse
    if (!_noiseCanvas || _noiseCanvas.width !== width || _noiseCanvas.height !== height) {
        _noiseCanvas = new OffscreenCanvas(width, height);
        _noiseCtx = _noiseCanvas.getContext('2d');
    }

    const imageData = _noiseCtx.createImageData(width, height);
    const data = imageData.data;

    // Generate subtle noise - only needs to be slightly varied per frame
    // Using a stride of 4 pixels for performance (noise at 1/4 resolution is sufficient)
    // v2.1: Refined for clarity - 1:1 pixel grain avoids blocky pixelation
    const stride = 1;
    for (let y = 0; y < height; y += stride) {
        for (let x = 0; x < width; x += stride) {
            const noise = (Math.random() - 0.5) * intensity * 15; // Reduced intensity
            const r = 128 + noise;

            // Fill the stride block with the same noise value
            for (let dy = 0; dy < stride && y + dy < height; dy++) {
                for (let dx = 0; dx < stride && x + dx < width; dx++) {
                    const idx = ((y + dy) * width + (x + dx)) * 4;
                    data[idx] = r;
                    data[idx + 1] = r;
                    data[idx + 2] = r;
                    data[idx + 3] = 255; // Opaque on the noise canvas for full control
                }
            }
        }
    }

    _noiseCtx.putImageData(imageData, 0, 0);

    // Overlay the noise using soft-light blend mode for subtle effect
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.05; // Reduced from 0.12 to avoid grain becoming noise
    ctx.drawImage(_noiseCanvas, 0, 0);
    ctx.restore();
}

// --------------------------------------------------
// EASING FUNCTIONS (Parity with utils.js)
// --------------------------------------------------
export function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// --------------------------------------------------
// TRANSITIONS (v3.0: High Quality Parity with Preview)
// --------------------------------------------------
export function transitionFade(ctx, a, b, p, posA, posB, zoomA = 1, zoomB = 1, panAX = 0, panAY = 0, panBX = 0, panBY = 0) {
    const fadeP = easeInOutQuad(p);

    // Cross-fade to avoid ghosting or sudden jumps
    ctx.save();
    ctx.globalAlpha = 1 - fadeP;
    drawImageFast(ctx, a, posA, zoomA, panAX, panAY);

    ctx.globalAlpha = fadeP;
    drawImageFast(ctx, b, posB, zoomB, panBX, panBY);
    ctx.restore();
}

export function transitionSlideLeft(ctx, a, b, p, posA, posB, width, zoomA = 1, zoomB = 1, panAX = 0, panAY = 0, panBX = 0, panBY = 0) {
    const easedP = easeInOutCubic(p);
    const slide = width * easedP;

    ctx.save();
    ctx.translate(-slide, 0);
    drawImageFast(ctx, a, posA, zoomA, panAX, panAY);
    ctx.restore();

    ctx.save();
    ctx.translate(width - slide, 0);
    drawImageFast(ctx, b, posB, zoomB, panBX, panBY);
    ctx.restore();
}

// --------------------------------------------------
// TEXT DRAW (CACHE)
// --------------------------------------------------
export function drawLines(ctx, lines, x, y, lineHeight) {
    for (let i = 0; i < lines.length; i++)
        ctx.fillText(lines[i], x, y + i * lineHeight);
}

// --------------------------------------------------
// STATIC LAYER PRECOMPUTE
// --------------------------------------------------
export function buildStaticLayer(width, height, drawFn) {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d", { alpha: false });
    drawFn(ctx, width, height);
    return canvas;
}

// --------------------------------------------------
// FRAME QUEUE
// --------------------------------------------------
class FrameQueue {
    constructor() {
        this.q = [];
    }
    push(frame) {
        this.q.push(frame);
    }
    shift() {
        return this.q.shift();
    }
    get size() {
        return this.q.length;
    }
}

// --------------------------------------------------
// VIDEO EXPORT ENGINE (DETERMINISTIC)
// --------------------------------------------------
export async function renderVideo({
    canvas,
    duration,
    scene,
    renderFn,
    onProgress,
    trackWriter = null // v1.1: Allow external trackWriter for MediaRecorder sync
}) {
    const fps = RenderConfig.fps;
    const totalFrames = Math.floor(duration * fps);
    const queue = new FrameQueue();

    // v1.0: Use MediaStreamTrackGenerator if available (Chromium)
    const hasGenerator = typeof MediaStreamTrackGenerator !== 'undefined';
    let streamTrack = null;
    let internalWriter = null;

    // Use external if provided, otherwise create internal for legacy support
    const activeWriter = trackWriter || null;

    if (!activeWriter && hasGenerator) {
        streamTrack = new MediaStreamTrackGenerator({ kind: "video" });
        internalWriter = streamTrack.writable.getWriter();
    }

    const writerToUse = activeWriter || internalWriter;

    // Use WebCodecs for high performance encoding
    const encoder = new VideoEncoder({
        output: async (chunk) => {
            queue.push(chunk);
        },
        error: e => console.error("[EnginePro] Encoder error:", e)
    });

    encoder.configure({
        codec: "avc1.640033", // High profile, Level 5.1 (supports 1080p/4K)
        width: canvas.width,
        height: canvas.height,
        bitrate: RenderConfig.bitrate,
        framerate: fps,
        hardwareAcceleration: RenderConfig.hardwareAcceleration
    });

    // RENDER LOOP (DETERMINISTIC)
    for (let frame = 0; frame < totalFrames; frame++) {
        const time = frame / fps;

        await renderFn(time);

        const bitmap = await createImageBitmap(canvas);
        const videoFrame = new VideoFrame(bitmap, {
            timestamp: frame * 1_000_000 / fps // Microseconds
        });

        // Write raw frame to MediaStreamTrackGenerator (for MediaRecorder)
        // Don't await to prevent deadlock
        if (writerToUse) {
            writerToUse.write(videoFrame.clone()).catch(e =>
                console.error('[EnginePro] Write error:', e)
            );
        }

        // Encode for queue/future use
        encoder.encode(videoFrame);
        videoFrame.close();

        if (frame % 10 === 0 && onProgress)
            onProgress(frame / totalFrames);
    }

    await encoder.flush();
    encoder.close();

    if (internalWriter) {
        await internalWriter.close();
    }

    // Return the queue and the track for integration
    return { queue, streamTrack };
}

// --------------------------------------------------
// TURBO RENDER ENGINE (v1.334 — Parity with test-muxer)
// --------------------------------------------------
export function drawImageFit(ctx, canvas, img) {
    if (!img) return;

    // v1.342: Force numerical dimensions and prioritize videoWidth/naturalWidth
    let w = Number(img.videoWidth || img.naturalWidth || img.width || 0);
    let h = Number(img.videoHeight || img.naturalHeight || img.height || 0);

    if (w === 0 || h === 0) return;

    // Use exact background-size: cover logic
    const scale = Math.max(canvas.width / w, canvas.height / h);
    const dw = w * scale;
    const dh = h * scale;

    // Center the image
    const dx = (canvas.width - dw) / 2;
    const dy = (canvas.height - dh) / 2;

    ctx.drawImage(img, dx, dy, dw, dh);
}

export function renderTurboFrame(ctx, canvas, time, images, imgDuration, transitionDuration) {
    // 1. Background (Standard test-muxer dark gray)
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const totalSlide = (imgDuration || 3) + (transitionDuration || 1);
    const index = Math.floor(time / totalSlide);

    // Safety check
    if (!images || images.length === 0) return;

    const getDrawable = (asset) => {
        if (!asset) return null;
        if (typeof asset === 'object') {
            // v1.342: Respect useVideo flag if both present
            if (asset.useVideo && asset.video) return asset.video;
            return asset.img || asset.video;
        }
        return asset;
    };

    if (index >= images.length) {
        drawImageFit(ctx, canvas, getDrawable(images[images.length - 1]));
        return;
    }

    const imgA = getDrawable(images[index]);
    const local = time % totalSlide;

    if (local < imgDuration) {
        ctx.globalAlpha = 1;
        drawImageFit(ctx, canvas, imgA);
    } else {
        const progress = (local - imgDuration) / (transitionDuration || 0.001);

        // v1.342: Crossfade Opaque strategy (A at 1.0, B at progress) 
        // This ensures NO background gap during transition
        ctx.globalAlpha = 1;
        drawImageFit(ctx, canvas, imgA);

        const assetB = images[index + 1];
        if (assetB) {
            ctx.globalAlpha = progress;
            drawImageFit(ctx, canvas, getDrawable(assetB));
        }
    }

    // Reset state
    ctx.globalAlpha = 1;
}
