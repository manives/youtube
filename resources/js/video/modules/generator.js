import {
    getImagePosition,
    getCoverPosition,
    drawImageWithZoom,
    calculateSmoothZoom,
    easeInOutCubic,
    easeInOutQuad,
    applyTransition,
    waitForVideoSeek,
    getRandomTransition,
    createGradientImage,
    fileToImage,
    urlToImage,
    log,
    wrapTextBottomUp,
    secondsToTimeFormat
} from './utils.js';
import {
    drawLiquidBlobs,
    drawCosmicVoyage,
    drawOverlappingWaves,
    drawEqualizerBars,
    drawStaticGradient,
    drawLinearScroll,
    drawRadialPulse,
    drawMeshGradient,
    drawPlasmaWaves,
    drawParticlesFlow,
    drawGeometricZoom,
    drawNeonLines,
    drawBokehBlur,
    drawAuroraBorealis
} from './animations.js';
import {
    renderFinalFrame,
    drawTemplateLogo,
    drawCaptions,
    drawSubtitle,
    renderTextsWithAnimation
} from './templates.js';
import {
    startSpeechRecognition,
    stopSpeechRecognition,
    getSubtitleAtTime,
    subtitlesData
} from './speech.js';
import { AssetCache, loadBitmap, getCachedBitmap, drawImageFast, smoothZoom, RenderConfig, renderVideo, applyFilmGrain, transitionFade, transitionSlideLeft, renderTurboFrame, drawImageFit } from './engine-pro.js';
import { exportVideoWithMuxer } from './render-engine-muxer.js';

// v1.383: Banco de Frases de Autoajuda para o Modal de Progresso
const MOTIVATIONAL_PHRASES = [
    "Acredite no seu potencial.",
    "Cada passo importa.",
    "Você está fazendo um ótimo trabalho.",
    "Falta pouco pra acabar!",
    "Respire fundo, estamos quase lá.",
    "Seu 'hit' está ficando incrível!",
    "O sucesso é a soma de pequenos esforços.",
    "Grandes coisas levam tempo.",
    "Continue assim, o resultado vai valer a pena!",
    "Você é capaz de coisas incríveis.",
    "A persistência é o caminho do êxito.",
    "Transforme seus sonhos em realidade.",
    "Um vídeo impecável exige paciência.",
    "Quase pronto para brilhar nas redes!",
    "A criatividade não tem limites.",
    "Seu talento é único.",
    "O mundo precisa da sua arte.",
    "Falta só um pouquinho para o xeque-mate!",
    "Mantenha o foco, o vídeo está saindo.",
    "Cada frame é um detalhe de amor.",
    "Estamos processando sua obra-prima.",
    "O melhor ainda está por vir.",
    "Não pare agora, você está quase lá.",
    "A jornada é tão importante quanto o destino.",
    "Siga em frente, o sucesso te espera.",
    "Estamos caprichando nos detalhes por você.",
    "Sua música merece esse vídeo épico.",
    "Falta menos do que faltava antes!",
    "Aguente firme, a mágica está acontecendo.",
    "Você é o compositor do seu destino.",
    "O compositor top nunca desiste.",
    "Prepare-se para colher os frutos.",
    "Seu esforço será recompensado.",
    "A excelência está nos detalhes.",
    "Quase lá... mantenha a expectativa alta!",
    "Um momento de espera, uma vida de sucesso.",
    "A tecnologia está trabalhando para o seu talento.",
    "Seu vídeo vai causar um impacto positivo.",
    "Fique orgulhoso do que você está criando.",
    "A dedicação é o segredo do hit.",
    "Estamos quase entregando seu presente.",
    "Sintonize na sua melhor versão.",
    "Falta muito pouco mesmo!",
    "O tempo voa quando criamos algo bom.",
    "Sinta orgulho da sua caminhada.",
    "Você é o mestre da sua criatividade.",
    "O vídeo está ficando com uma cara profissional!",
    "Quase saindo do forno!",
    "Acredite, vai ficar maravilhoso.",
    "Parabéns pela iniciativa de criar!"
];

class MotivationManager {
    constructor() {
        this.phrases = [...MOTIVATIONAL_PHRASES];
        this.usedPhrases = [];
        this.container = null;
        this.intervalId = null;
    }
    start() {
        this.container = document.getElementById('modalMotivationalMessage');
        if (!this.container) return;
        this.update();
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = setInterval(() => this.update(), 8000);
    }
    stop() {
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = null;
        if (this.container) {
            this.container.style.opacity = 0;
            setTimeout(() => { this.container.textContent = ''; }, 500);
        }
    }
    update() {
        if (this.phrases.length === 0) {
            this.phrases = [...this.usedPhrases];
            this.usedPhrases = [];
        }
        const randomIndex = Math.floor(Math.random() * this.phrases.length);
        const phrase = this.phrases.splice(randomIndex, 1)[0];
        this.usedPhrases.push(phrase);
        if (this.container) {
            this.container.style.opacity = 0;
            setTimeout(() => {
                this.container.textContent = phrase;
                this.container.style.opacity = 1;
            }, 500);
        }
    }
}
const motivationManager = new MotivationManager();


// v1.390: exportLiteral — IDENTICAL LOOP STRUCTURE TO test-muxer.blade.php
// Only difference: renderFrame uses real imageStartTimes/imageDurations instead of fixed slot timing
async function exportLiteral({
    canvas,
    audioBuffer,
    images,
    imageStartTimes,
    imageDurations,
    onProgress
}) {
    const Mp4Muxer = window.Mp4Muxer;
    if (!Mp4Muxer) throw new Error('Mp4Muxer not loaded.');
    console.log('🚀 exportLiteral v1.394 — CLONE TEST-MUXER (+ Smoothing:Low)');


    // --- IDENTICAL to test-muxer ---
    function drawImageFit(img) {
        if (!img) return;
        const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    }

    function renderFrame(time) {
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Find which image to show based on real timing slots
        let index = 0;
        for (let j = 0; j < imageStartTimes.length; j++) {
            if (time >= imageStartTimes[j]) index = j;
            else break;
        }

        const currentEntry = images[index];
        const img = currentEntry.img || currentEntry;
        const startTime = imageStartTimes[index];
        const dur = imageDurations[index];
        const local = time - startTime;
        const TRANSITION_DUR = Math.min(1.0, dur * 0.25); // transition is 25% of dur or max 1s

        if (local < (dur - TRANSITION_DUR)) {
            ctx.globalAlpha = 1;
            drawImageFit(img);
        } else {
            const progress = (local - (dur - TRANSITION_DUR)) / TRANSITION_DUR;
            ctx.globalAlpha = 1 - progress;
            drawImageFit(img);
            if (images[index + 1]) {
                const nextEntry = images[index + 1];
                const nextImg = nextEntry.img || nextEntry;
                ctx.globalAlpha = progress;
                drawImageFit(nextImg);
            }
        }
        ctx.globalAlpha = 1;
    }

    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low'; // v1.394: High quality is 3-5x slower.
    const duration = audioBuffer.duration;
    const fps = 30;
    const totalFrames = Math.floor(duration * fps);

    const target = new Mp4Muxer.ArrayBufferTarget();
    const muxer = new Mp4Muxer.Muxer({
        target: target,
        video: { codec: 'avc', width: canvas.width, height: canvas.height, frameRate: fps },
        audio: { codec: 'aac', sampleRate: audioBuffer.sampleRate, numberOfChannels: audioBuffer.numberOfChannels },
        fastStart: 'in-memory'
    });

    const videoEncoder = new VideoEncoder({
        output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
        error: (e) => console.error(e)
    });
    videoEncoder.configure({
        codec: 'avc1.640033', // v1.395: High Profile Level 5.1 (Hardware Accelerated on Mac)
        width: canvas.width,
        height: canvas.height,
        bitrate: 50_000_000,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware'
    });

    const audioEncoder = new AudioEncoder({
        output: (chunk, metadata) => muxer.addAudioChunk(chunk, metadata),
        error: (e) => console.error(e)
    });
    audioEncoder.configure({ codec: 'mp4a.40.2', sampleRate: audioBuffer.sampleRate, numberOfChannels: audioBuffer.numberOfChannels, bitrate: 128_000 });

    // --- IDENTICAL LOOP to test-muxer ---
    for (let i = 0; i < totalFrames; i++) {
        renderFrame(i / fps);
        // Exact parity with test-muxer original speed: Direct zero-copy canvas
        const frame = new VideoFrame(canvas, { timestamp: (i * 1_000_000) / fps, duration: 1_000_000 / fps });
        videoEncoder.encode(frame, { keyFrame: i % 60 === 0 });
        frame.close();

        // Backpressure: yield if GPU queue is backed up
        if (videoEncoder.encodeQueueSize > 30) {
            await new Promise(resolve => setTimeout(resolve, 0));
        }

        if (i % 30 === 0) {
            const progress = i / totalFrames;
            if (onProgress) {
                // Throttle progress updates a bit to not hang the main thread
                onProgress(progress, `Renderizando Vídeo...`);
            }
        }
    }




    console.log('[⏱] Loop done, starting videoEncoder.flush()...');
    const t_flush_video_start = performance.now();
    await videoEncoder.flush();
    console.log(`[⏱] videoEncoder.flush() DONE in ${((performance.now() - t_flush_video_start) / 1000).toFixed(2)}s`);

    const t_audio_start = performance.now();
    const sampleSize = 1024;
    for (let offset = 0; offset < audioBuffer.length; offset += sampleSize) {
        const length = Math.min(sampleSize, audioBuffer.length - offset);
        const data = new Float32Array(length * audioBuffer.numberOfChannels);
        for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
            const chData = audioBuffer.getChannelData(c);
            for (let s = 0; s < length; s++) data[s * audioBuffer.numberOfChannels + c] = chData[offset + s];
        }
        const ad = new AudioData({
            format: 'f32', sampleRate: audioBuffer.sampleRate, numberOfFrames: length,
            numberOfChannels: audioBuffer.numberOfChannels, timestamp: (offset * 1_000_000) / audioBuffer.sampleRate, data
        });
        audioEncoder.encode(ad);
        ad.close();
    }
    console.log(`[⏱] audio encode loop done in ${((performance.now() - t_audio_start) / 1000).toFixed(2)}s, flushing audio...`);
    const t_audio_flush = performance.now();
    await audioEncoder.flush();
    console.log(`[⏱] audioEncoder.flush() DONE in ${((performance.now() - t_audio_flush) / 1000).toFixed(2)}s`);

    // v1.395: Must close encoders to prevent hardware lockup/leakage (causing extreme slowness on repeat)
    videoEncoder.close();
    audioEncoder.close();

    const t_finalize = performance.now();
    muxer.finalize();
    console.log(`[⏱] muxer.finalize() DONE in ${((performance.now() - t_finalize) / 1000).toFixed(2)}s`);

    const { buffer } = target;
    return new Blob([buffer], { type: 'video/mp4' });
}


// Global state for generation
export let currentGeneration = window.currentGeneration || {
    isGenerating: false,
    cancel: false,
    cancelled: false,
    canvas: null,
    videoStream: null,
    videoWriter: null,
    audioDestination: null,
    source: null,
    recorder: null,
    animationFrame: null,
    isFinished: false,
    timedOut: false,
    safetyTimeout: null
};

// Ensure sync
if (!window.currentGeneration) window.currentGeneration = currentGeneration;

// Função auxiliar para encontrar qual imagem mostrar baseado no tempo (Context-aware wrapper)
function getImageIndexForTime(currentTime, Context) {
    const { useMultipleImages, timing, range, images } = Context;
    const { imageStartTimes } = timing;
    const { start: clampedStart } = range;
    const loadedImages = images;

    if (!useMultipleImages || imageStartTimes.length === 0) return 0;

    // v5.4 FIX: Converter tempo absoluto (currentTime) para tempo relativo ao clip
    const relativeTime = currentTime - clampedStart;

    // v1.12: Otimização de busca e garantia de borda
    const lastIdx = imageStartTimes.length - 1;
    if (relativeTime >= imageStartTimes[lastIdx]) {
        return Math.min(lastIdx, loadedImages.length - 1);
    }

    // Busca eficiente
    const idx = imageStartTimes.findIndex((startTime, i) => {
        const nextStartTime = imageStartTimes[i + 1] || Infinity;
        return relativeTime >= startTime && relativeTime < nextStartTime;
    });

    const result = idx >= 0 ? Math.min(idx, loadedImages.length - 1) : 0;
    return result;
}

// Helper para preencher gaps instrumentais
export function fillInstrumentalGaps(captions) {
    const audioEl = document.getElementById('audioPlayer') || document.querySelector('audio');
    const duration = window.audioDuration || audioEl?.duration || 0;
    const INSTRUMENTAL_PLACEHOLDER = window.INSTRUMENTAL_PLACEHOLDER || 'INSTRUMENTAL';

    if (!captions || captions.length === 0) {
        if (duration > 0) {
            console.log('[fillInstrumentalGaps] No captions provided, creating single instrumental slot for full duration:', duration);
            return [{
                text: INSTRUMENTAL_PLACEHOLDER,
                start_time: 0,
                end_time: duration
            }];
        }
        return [];
    }

    const sorted = [...captions].sort((a, b) => a.start_time - b.start_time);
    const filled = [];
    const GAP_THRESHOLD = 0.5;

    if (sorted[0].start_time > GAP_THRESHOLD) {
        filled.push({
            text: INSTRUMENTAL_PLACEHOLDER,
            start_time: 0,
            end_time: sorted[0].start_time
        });
    }

    for (let i = 0; i < sorted.length; i++) {
        filled.push(sorted[i]);

        if (i < sorted.length - 1) {
            const currentEnd = sorted[i].end_time;
            const nextStart = sorted[i + 1].start_time;

            if (nextStart - currentEnd > GAP_THRESHOLD) {
                filled.push({
                    text: INSTRUMENTAL_PLACEHOLDER,
                    start_time: currentEnd,
                    end_time: nextStart
                });
            }
        }
    }

    if (filled.length > 0) {
        const lastEnd = filled[filled.length - 1].end_time;
        if (duration && (duration - lastEnd) > GAP_THRESHOLD) {
            filled.push({
                text: INSTRUMENTAL_PLACEHOLDER,
                start_time: lastEnd,
                end_time: duration
            });
        }
    }

    return filled;
}

// v2.49: Função ASSÍNCRONA para renderizar frame baseado no tempo atual
export async function renderFrameSync(currentTime, Context, ctxArg = null) {
    try {
        const canvas = currentGeneration.canvas;
        if (!canvas) return;
        const ctx = ctxArg || canvas.getContext('2d', { alpha: false });

        // v1.398: Surgical Path - Formatting debug info only once
        if (currentTime < Context.range.start + 0.1 && !renderFrameSync._debugLogged) {
            console.log('[RenderPro] Starting Frame Rendering with Surgical Path...');
            renderFrameSync._debugLogged = true;
        }

        // v7.11: Volume e Beat Pré-calculados (Usar tempo RELATIVO para escala)
        const clampedStart = Context.range.start;
        const relativeTime = currentTime - clampedStart;
        const exportFPS = Context.fps || 30;
        const frameIdx = Math.floor(relativeTime * exportFPS);
        const currentVol = (window._precomputedVols && window._precomputedVols[frameIdx]) || 0;
        const frameBeat = (window._precomputedBeats && window._precomputedBeats[frameIdx]) || 0;

        // v7.11: Preparar variáveis de texto
        const composersTextForVideo = Context.texts.composers.replace(/,\s*/g, ' / ') || '';
        const phoneTextForVideo = `${Context.texts.phonePrefix} ${Context.texts.countryCode} ${Context.texts.phone}`;

        // Step 1: Background Layer
        const templateConfigForBg = Context.templateConfig || window.templateConfig;
        const canvasBg = (templateConfigForBg?.background?.canvasBgColor) || Context.texts.bgColor || '#0b1220';
        ctx.fillStyle = canvasBg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (Context.activeTab === 'templates') {
            // v4.23: Render Template Engine in Export mode
            const templateConfig = Context.templateConfig || window.templateConfig;
            if (templateConfig) {
                const bgConfig = templateConfig.background; // Changed from window.templateConfig.background
                // v6.20: Fallback seguro para modo de fundo (default: animation)
                const bgMode = bgConfig.mode || 'animation';
                if (currentTime < 0.05) log(`[RenderDebug] Template Background Mode: ${bgMode}`);

                if (bgConfig.element && bgMode === 'manual') {
                    const el = bgConfig.element;
                    if (bgConfig.manualType === 'video') {
                        if (el.duration > 0) {
                            const loopTime = currentTime % el.duration;
                            if (Math.abs(el.currentTime - loopTime) > 0.15) {
                                el.currentTime = loopTime;
                                await waitForVideoSeek(el, loopTime);
                            }
                            ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
                        }
                    } else {
                        if (el.complete) ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
                    }
                } else if (bgMode === 'static' && (bgConfig.staticElement || bgConfig.staticUrl)) {
                    // v1.174: Final Fixed Template Background logic
                    const img = bgConfig.staticElement;
                    if (img && (img.complete || img.naturalWidth > 0)) {
                        const topMarginPx = Math.floor(canvas.height * (Context.topMargin || 0));

                        if (!Context._bgPosCache || Context._bgPosCache.img !== img || Context._bgPosCache.margin !== topMarginPx) {
                            Context._bgPosCache = {
                                img: img,
                                margin: topMarginPx,
                                pos: getCoverPosition(img, canvas.width, canvas.height)
                            };
                        }
                        const pos = Context._bgPosCache.pos;

                        if (topMarginPx > 0) {
                            const canvasBg = bgConfig.canvasBgColor || Context.texts.bgColor || '#0b1220';
                            ctx.fillStyle = canvasBg;
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                        }

                        // v5.29: Apply Scale and dragging offsets Proportional to 1080p base
                        const scale = bgConfig.staticScale || 1.0;
                        const sWidth = pos.drawWidth * scale; // getCoverPosition already scales for canvas
                        const sHeight = pos.drawHeight * scale;

                        const offsetX = (bgConfig.offsetX || 0) * (canvas.width / 1080);
                        const offsetY = (bgConfig.offsetY || 0) * (canvas.height / 1920);

                        // Centering logic matching PreviewRenderer exactly
                        let drawX = (canvas.width - sWidth) / 2 + offsetX;
                        let drawY = (canvas.height - sHeight) / 2 + offsetY;

                        // v5.80: Animações Smooth Move com Intensidade
                        if (bgConfig.smoothMove) {
                            const intensity = bgConfig.smoothIntensity || 1.0;
                            drawX += Math.cos(currentTime * 1.8) * (25 * intensity);
                            drawY += Math.sin(currentTime * 1.5) * (20 * intensity);
                        }

                        if (currentTime < 0.05) {
                            log(`[RenderDebug] Static BG -> drawX: ${Math.round(drawX)}, drawY: ${Math.round(drawY)}, size: ${Math.round(sWidth)}x${Math.round(sHeight)}`);
                            if (!img.complete) log(`[RenderWarning] Background image NOT complete at draw time!`);
                        }

                        ctx.save();
                        const entryAnim = bgConfig.entryAnimation || 'none';
                        const entryDuration = 1.2;
                        if (entryAnim !== 'none' && currentTime < entryDuration) {
                            const p = currentTime / entryDuration;
                            if (entryAnim === 'fade') {
                                ctx.globalAlpha *= p;
                            } else if (entryAnim === 'zoom') {
                                const zoomScale = 1.0 + (0.1 * (1 - p));
                                ctx.translate(canvas.width / 2, canvas.height / 2);
                                ctx.scale(zoomScale, zoomScale);
                                ctx.translate(-canvas.width / 2, -canvas.height / 2);
                                ctx.globalAlpha *= p;
                            }
                        }

                        // v1.171: Aplicar Filtros e Ajustes no Export
                        let filters = [];
                        if (bgConfig.exposure !== 0) filters.push(`brightness(${1 + (bgConfig.exposure || 0) / 100})`);
                        if (bgConfig.contrast !== 0) filters.push(`contrast(${1 + (bgConfig.contrast || 0) / 100})`);
                        if (bgConfig.saturation !== 0) filters.push(`saturate(${1 + (bgConfig.saturation || 0) / 100})`);
                        if (bgConfig.highlights !== 0) filters.push(`brightness(${1 + (bgConfig.highlights || 0) / 300})`);
                        if (bgConfig.shadows !== 0) filters.push(`contrast(${1 + (bgConfig.shadows || 0) / 300})`);

                        ctx.save();
                        if (filters.length > 0) ctx.filter = filters.join(' ');

                        // v1.330: Direct sync cache access to eliminate micro-tasks
                        const bitmap = getCachedBitmap(`bg_${bgConfig.staticUrl || 'local'}`) || await loadBitmap(`bg_${bgConfig.staticUrl || 'local'}`, img);
                        ctx.drawImage(bitmap, drawX, drawY, sWidth, sHeight);

                        ctx.restore();

                        // Temperature / Tint via overlays
                        const temp = bgConfig.temp || 0;
                        const tint = bgConfig.tint || 0;

                        if (temp !== 0 || tint !== 0) {
                            ctx.globalCompositeOperation = 'soft-light';
                            if (temp > 0) {
                                ctx.fillStyle = `rgba(255, 160, 0, ${temp / 250})`;
                                ctx.fillRect(drawX, drawY, sWidth, sHeight);
                            } else if (temp < 0) {
                                ctx.fillStyle = `rgba(0, 100, 255, ${-temp / 250})`;
                                ctx.fillRect(drawX, drawY, sWidth, sHeight);
                            }

                            if (tint > 0) {
                                ctx.fillStyle = `rgba(255, 0, 255, ${tint / 300})`;
                                ctx.fillRect(drawX, drawY, sWidth, sHeight);
                            } else if (tint < 0) {
                                ctx.fillStyle = `rgba(0, 255, 0, ${-tint / 300})`;
                                ctx.fillRect(drawX, drawY, sWidth, sHeight);
                            }
                        }
                        ctx.restore();
                        ctx.restore();
                    } else {
                        ctx.fillStyle = Context.texts.bgColor || '#000';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                    }
                } else if (bgMode === 'animation') {
                    const animId = bgConfig.animationId;
                    const animParams = bgConfig.params || {};

                    if (animId === 'liquid_blobs' && typeof drawLiquidBlobs === 'function') {
                        drawLiquidBlobs(ctx, canvas.width, canvas.height, animParams, currentVol, frameBeat, currentTime);
                    } else if (animId === 'cosmic_voyage' && typeof drawCosmicVoyage === 'function') {
                        drawCosmicVoyage(ctx, canvas.width, canvas.height, animParams, currentVol, frameBeat, currentTime);
                    } else if (animId === 'overlapping_waves' && typeof drawOverlappingWaves === 'function') {
                        drawOverlappingWaves(ctx, canvas.width, canvas.height, animParams, currentVol, frameBeat, currentTime);
                    } else if (animId === 'equalizer_bars' && typeof drawEqualizerBars === 'function') {
                        // Simular espectro completo (64 bandas) baseado no volume e beat
                        const barCount = 64;
                        const simulatedData = new Uint8Array(barCount);
                        const smoothing = animParams.smoothing || 0.7;
                        const baseGain = 0.6; // Reduzido para evitar clipagem excessiva

                        for (let i = 0; i < barCount; i++) {
                            const n = i / barCount;
                            let val = 0;

                            if (n < 0.2) { // Graves
                                val = (currentVol * 255) + (frameBeat * 255 * 0.5);
                            } else if (n < 0.6) { // Médios
                                val = (currentVol * 255) * (1 - (n - 0.2) * 2);
                            } else { // Agudos - Boosted to 0.4
                                val = (currentVol * 255 * 0.4);
                            }

                            // Jitter controlado pela suavização
                            const jitter = 0.3 * (1 - smoothing);
                            val *= (1 - jitter + jitter * Math.sin(currentTime * 10 + i * 0.5));

                            simulatedData[i] = Math.min(255, Math.max(0, val));
                        }
                        drawEqualizerBars(ctx, canvas.width, canvas.height, animParams, simulatedData, currentTime);
                    } else {
                        // v8.0: New Gradient Animations
                        const gradParams = {
                            stops: bgConfig.gradientStops || [],
                            speed: bgConfig.speed || 1.0,
                            intensity: bgConfig.intensity || 1.0,
                            gradientType: bgConfig.gradientType || 'linear',
                            centerX: bgConfig.centerX !== undefined ? bgConfig.centerX : 50,
                            centerY: bgConfig.centerY !== undefined ? bgConfig.centerY : 50
                        };

                        const animationsList = {
                            'static': drawStaticGradient,
                            'linear_scroll': drawLinearScroll,
                            'radial_pulse': drawRadialPulse,
                            'mesh_gradient': drawMeshGradient,
                            'plasma_waves': drawPlasmaWaves,
                            'particles_flow': drawParticlesFlow,
                            'geometric_zoom': drawGeometricZoom,
                            'neon_lines': drawNeonLines,
                            'bokeh_blur': drawBokehBlur,
                            'aurora_borealis': drawAuroraBorealis
                        };

                        const animFunc = animationsList[animId];
                        if (typeof animFunc === 'function') {
                            animFunc(ctx, canvas.width, canvas.height, gradParams, currentVol, frameBeat, currentTime);
                        }
                    }
                } else if (bgMode === 'color') {
                    ctx.fillStyle = bgConfig.color || '#0b1220';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                }

                // v5.0: Render Logo usando função unificada
                const logo = templateConfig.logo;
                if (logo && logo.url && logo.visible) {
                    const logoBitmap = Context._prewarmedLogoBitmap;
                    if (logoBitmap) {
                        drawTemplateLogo(ctx, logo, logoBitmap, canvas.width, canvas.height, currentTime);
                    }
                }

                if (templateConfig.captions && templateConfig.captions.enabled && templateConfig.captions.visible !== false) {
                    const captionsToUse = (Context.captions && Context.captions.length > 0) ? Context.captions : Context.subtitlesData;
                    drawCaptions(ctx, canvas.width, canvas.height, currentTime, {
                        isExport: true,
                        captions: captionsToUse,
                        config: templateConfig.captions
                    });
                }

                // v5.46: Renderizar Mostrador de Progresso (Waveform) no Export
                if (templateConfig.waveform && templateConfig.waveform.enabled) {
                    const totalDur = Context.range.duration || 0;
                    // O tempo atual no export já é absoluto, mas o mostrador mostra o progresso do clip
                    const relativeTimeForWave = currentTime - Context.range.start;

                    window.drawAudioWaveform(
                        ctx,
                        canvas.width,
                        canvas.height,
                        relativeTimeForWave,
                        totalDur,
                        templateConfig.waveform
                    );
                }
            }
        } else if ((Context.activeTab === 'image' || Context.activeTab === 'video_with_captions') && Context.images.length > 0) {
            const loadedImages = Context.images;
            const backgroundImages = Context.backgroundImages;
            const imageStartTimes = Context.timing.imageStartTimes;
            const imageDurations = Context.timing.imageDurations;
            const duration = Context.range.duration;
            const clampedStart = Context.range.start;

            const getImageIndexForTimeInner = (time) => {
                const relTime = time - clampedStart;
                const idx = imageStartTimes.findIndex((st, i) => {
                    const nextSt = imageStartTimes[i + 1] || Infinity;
                    return relTime >= st - 0.001 && relTime < nextSt;
                });
                return idx >= 0 ? Math.min(idx, loadedImages.length - 1) : 0;
            };

            const getTimeInCurrentImageInner = (time, idx) => {
                return (time - clampedStart) - imageStartTimes[idx];
            };

            let imageIndex = getImageIndexForTimeInner(currentTime);
            let timeInCurrentImage = getTimeInCurrentImageInner(currentTime, imageIndex);

            // Debug: Log image selection every 60 frames (once per second at 60fps)
            const relTime = currentTime - clampedStart;
            if (Math.floor(relTime * 60) % 60 === 0) {
                console.log(`[ImageSelection] t=${relTime.toFixed(2)}s -> Image ${imageIndex} (${timeInCurrentImage.toFixed(2)}s into image)`);
            }

            // v5.5 Safeguard
            if (!backgroundImages[imageIndex]) {
                if (backgroundImages && backgroundImages.length > 0) {
                    imageIndex = 0;
                    timeInCurrentImage = currentTime - (clampedStart + (imageStartTimes[0] || 0));
                } else {
                    return;
                }
            }

            const currentImageDuration = imageDurations[imageIndex];

            // Função auxiliar para calcular zoom unificado
            const getUnifiedZoomProgress = (idx, time) => {
                if (!backgroundImages[idx]) return 0;

                const start = imageStartTimes[idx];
                const dur = imageDurations[idx];
                const transIn = idx > 0 && backgroundImages[idx - 1] ? (backgroundImages[idx - 1].transitionDuration || 1.0) : 0;
                const transOut = (idx < loadedImages.length - 1 && backgroundImages[idx] && (backgroundImages[idx].transitionType || backgroundImages[idx].transition) !== 'none') ? (backgroundImages[idx].transitionDuration || 1.0) : 0;

                const totalStart = start - transIn;
                const totalVisibleDur = dur + transIn + transOut;

                const progress = Math.max(0, Math.min(((time - clampedStart) - totalStart) / (totalVisibleDur || 1), 1));
                return progress;
            };

            const currentTransitionDuration = backgroundImages[imageIndex]?.transitionDuration || 1.0;
            const currentTransitionType = backgroundImages[imageIndex]?.transitionType || backgroundImages[imageIndex]?.transition || 'fade';
            const hasTransition = currentTransitionType !== 'none';
            const isInTransition = hasTransition && timeInCurrentImage >= (currentImageDuration - currentTransitionDuration) && imageIndex < loadedImages.length - 1;

            if (isInTransition) {
                const transitionProgress = (timeInCurrentImage - (currentImageDuration - currentTransitionDuration)) / currentTransitionDuration;
                const nextIndex = imageIndex + 1;

                let source1 = loadedImages[imageIndex].img;
                if (loadedImages[imageIndex].useVideo) {
                    const v1 = loadedImages[imageIndex].video;
                    if (v1 && v1.duration > 0) {
                        const vTime = Math.min(timeInCurrentImage, v1.duration - 0.01);
                        if (!Context.isPlayback) {
                            await waitForVideoSeek(v1, vTime);
                        } else {
                            if (Math.abs(v1.currentTime - vTime) > 0.5) v1.currentTime = vTime;
                        }
                        source1 = v1;
                    }
                }

                let source2 = loadedImages[nextIndex].img;
                const timeInNextImage = getTimeInCurrentImageInner(currentTime, nextIndex);
                if (loadedImages[nextIndex].useVideo) {
                    const v2 = loadedImages[nextIndex].video;
                    if (v2 && v2.duration > 0) {
                        const vTime = Math.max(0, Math.min(timeInNextImage, v2.duration - 0.01));
                        if (!Context.isPlayback) {
                            await waitForVideoSeek(v2, vTime);
                        } else {
                            if (Math.abs(v2.currentTime - vTime) > 0.5) v2.currentTime = vTime;
                        }
                        source2 = v2;
                    }
                }

                const currentImagePosition = backgroundImages[imageIndex]?.alignment || backgroundImages[imageIndex]?.position || 'center-center';
                const nextImagePosition = backgroundImages[nextIndex]?.alignment || backgroundImages[nextIndex]?.position || 'center-center';

                // v1.380: Maintain extreme performance in transitions
                if (!Context._imgPosCache) Context._imgPosCache = {};
                const key1 = `img_${imageIndex}_${canvas.width}_${canvas.height}_${currentImagePosition}`;
                const key2 = `img_${nextIndex}_${canvas.width}_${canvas.height}_${nextImagePosition}`;

                if (!Context._imgPosCache[key1] && source1) Context._imgPosCache[key1] = getImagePosition(source1, canvas, currentImagePosition, null);
                if (!Context._imgPosCache[key2] && source2) Context._imgPosCache[key2] = getImagePosition(source2, canvas, nextImagePosition, null);

                const pos1 = Context._imgPosCache[key1];
                const pos2 = Context._imgPosCache[key2];

                const zoomProgress1 = getUnifiedZoomProgress(imageIndex, currentTime);
                const zoomProgress2 = getUnifiedZoomProgress(nextIndex, currentTime);

                const manualZoom1 = backgroundImages[imageIndex]?.manualZoom || 1.0;
                const manualZoom2 = backgroundImages[nextIndex]?.manualZoom || 1.0;
                const manualPanX1 = backgroundImages[imageIndex]?.manualPanX || 0;
                const manualPanY1 = backgroundImages[imageIndex]?.manualPanY || 0;
                const manualPanX2 = backgroundImages[nextIndex]?.manualPanX || 0;
                const manualPanY2 = backgroundImages[nextIndex]?.manualPanY || 0;

                if (source1 || source2) {
                    // v1.0: EnginePro Transitions
                    // v1.398: Surgical Path - Using pre-warmed bitmap
                    const bitmap1 = loadedImages[imageIndex].bitmap;
                    const bitmap2 = loadedImages[nextIndex].bitmap;
                    const currentTransitionTypePro = backgroundImages[imageIndex]?.transitionType || backgroundImages[imageIndex]?.transition || 'fade';

                    if (currentTransitionTypePro === 'fade' || currentTransitionTypePro === 'none') {
                        transitionFade(ctx, bitmap1 || bitmap2, bitmap2 || bitmap1, transitionProgress, pos1, pos2);
                    } else if (currentTransitionTypePro === 'slideLeft' || currentTransitionTypePro === 'slide-left') {
                        transitionSlideLeft(ctx, bitmap1 || bitmap2, bitmap2 || bitmap1, transitionProgress, pos1, pos2, canvas.width);
                    } else {
                        // Fallback to legacy for other types
                        applyTransition(ctx, source1 || source2, source2 || source1, transitionProgress, currentTransitionType, pos1, pos2, zoomProgress1, zoomProgress2, manualZoom1, manualZoom2, manualPanX1, manualPanY1, manualPanX2, manualPanY2);
                    }
                }
            } else {
                let source = loadedImages[imageIndex].img;
                if (loadedImages[imageIndex].useVideo) {
                    const v = loadedImages[imageIndex].video;
                    if (v && v.duration > 0) {
                        const vTime = Math.min(timeInCurrentImage, v.duration - 0.01);
                        if (!Context.isPlayback) {
                            await waitForVideoSeek(v, vTime);
                        } else {
                            if (Math.abs(v.currentTime - vTime) > 0.5) v.currentTime = vTime;
                        }
                        source = v;
                    }
                }

                const currentImagePosition = backgroundImages[imageIndex]?.alignment || backgroundImages[imageIndex]?.position || 'center-center';

                // v1.380: Crucial performance cache. Avoid re-calculating dimensions 60 times a second.
                if (!Context._imgPosCache) Context._imgPosCache = {};
                const cacheKey = `img_${imageIndex}_${canvas.width}_${canvas.height}_${currentImagePosition}`;

                let pos;
                if (Context._imgPosCache[cacheKey]) {
                    pos = Context._imgPosCache[cacheKey];
                } else {
                    pos = getImagePosition(source, canvas, currentImagePosition, null);
                    Context._imgPosCache[cacheKey] = pos;
                }

                const zoomProgress = getUnifiedZoomProgress(imageIndex, currentTime);
                const manualZoom = backgroundImages[imageIndex]?.manualZoom || 1.0;
                const manualPanX = backgroundImages[imageIndex]?.manualPanX || 0;
                const manualPanY = backgroundImages[imageIndex]?.manualPanY || 0;

                if (source) {
                    // v1.0: Using Render Engine Pro for fast image rendering
                    // v1.398: Surgical Path - Using pre-warmed bitmap
                    const bitmap = loadedImages[imageIndex].bitmap;
                    if (bitmap) {
                        drawImageFast(ctx, bitmap, pos, smoothZoom(zoomProgress) * manualZoom, manualPanX, manualPanY);
                    }
                }
            }
        } else if (Context.images.length === 1) {
            const loadedImages = Context.images;
            const duration = Context.range.duration;
            const clampedStart = Context.range.start;
            let source = loadedImages[0].img;
            if (loadedImages[0].useVideo) {
                const v = loadedImages[0].video;
                if (v && v.duration > 0) {
                    const vTime = Math.min(currentTime, v.duration - 0.01);
                    await waitForVideoSeek(v, vTime);
                    source = v;
                }
            }
            const firstImagePosition = Context.backgroundImages[0]?.alignment || Context.backgroundImages[0]?.position || 'center-center';
            const pos = getImagePosition(source, canvas, firstImagePosition, Context.posCache);
            const zoomProgress = duration > 0
                ? Math.max(0, Math.min(((currentTime - clampedStart) / duration), 1))
                : 0;

            if (source) {
                const manualZoom = Context.backgroundImages[0]?.manualZoom || 1.0;
                const manualPanX = Context.backgroundImages[0]?.manualPanX || 0;
                const manualPanY = Context.backgroundImages[0]?.manualPanY || 0;
                drawImageWithZoom(ctx, source, pos, zoomProgress, manualZoom, manualPanX, manualPanY);
            }
        }

        // Desenhar Legendas (IA)
        const isCaptionsMode = (Context.activeTab === 'video_with_captions');
        if (isCaptionsMode && Context.images.length > 0) {
            // Usa wrapper outer para obter index correto no contexto da timeline
            const captionIdx = getImageIndexForTime(currentTime, Context);
            const captionText = Context.backgroundImages[captionIdx]?.caption;
            const INSTRUMENTAL_PLACEHOLDER = window.INSTRUMENTAL_PLACEHOLDER || 'INSTRUMENTAL';

            if (captionText && captionText !== INSTRUMENTAL_PLACEHOLDER && window.templateConfig?.captions?.visible !== false) {
                const fontSize = canvas.width * 0.045;
                ctx.save();
                ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';

                const x = canvas.width / 2;
                const y = canvas.height * 0.90;
                const maxWidth = canvas.width * 0.70;
                const lineHeight = fontSize * 1.25;

                // v1.385: Performance: Removed heavy shadowBlur. Added pure stroke.
                ctx.lineWidth = canvas.width * 0.005;
                ctx.strokeStyle = '#000';
                ctx.fillStyle = '#fff';

                // Usar função de utilidades
                wrapTextBottomUp(ctx, captionText, x, y, maxWidth, lineHeight, 0, true);

                ctx.restore();
            }
        }

        const margin = canvas.width * 0.05;
        const acesseLogoWidth = canvas.width * 0.45; // Increased by 50% (from 0.30)
        const hitmakerLogoWidth = canvas.width * 0.20;

        const acesseLogo = window._acesseLogoPreloaded;
        const hitmakerLogo = window._hitmakerLogoPreloaded;

        let logoHeight = 0;
        if (acesseLogo && acesseLogo.complete && acesseLogo.naturalWidth > 0) {
            logoHeight = acesseLogoWidth * (acesseLogo.naturalHeight / acesseLogo.naturalWidth);
        } else if (hitmakerLogo && hitmakerLogo.complete && hitmakerLogo.naturalWidth > 0) {
            logoHeight = hitmakerLogoWidth * (hitmakerLogo.naturalHeight / hitmakerLogo.naturalWidth);
        }

        if (acesseLogo && acesseLogo.complete && acesseLogo.naturalWidth > 0) {
            ctx.save();
            ctx.globalAlpha = 0.7;
            // v6.0 Performance: Removed shadowOffsetX/Y for Export. It's too slow on 1080p canvas loops.
            ctx.drawImage(acesseLogo, margin, margin, acesseLogoWidth, logoHeight);
            ctx.restore();
        }

        if (hitmakerLogo && hitmakerLogo.complete && hitmakerLogo.naturalWidth > 0) {
            ctx.save();
            ctx.globalAlpha = 0.7;
            // v6.0 Performance: Removed shadowOffsetX/Y
            ctx.drawImage(hitmakerLogo, canvas.width - hitmakerLogoWidth - margin, margin, hitmakerLogoWidth, logoHeight);
            ctx.restore();
        }

        const minVideoDurationForFinalFrame = 2.0;

        if (isFinalFrame && Context.range.duration >= minVideoDurationForFinalFrame) {
            // v1.398: Surgical Path - Pass pre-collected bgColor and fontFamily
            renderFinalFrame(ctx, canvas, canvas.width, canvas.height, currentTime - (videoEndTime - finalFrameDuration), finalFrameDuration, Context.activeTab, Context.images, Context.backgroundImages, Context.texts.bgColor, Context.dom?.textFontFamily);
        } else {
            const animIn = 1.0;
            const animOut = 1.0;
            const timeInClip = currentTime - clampedStart;
            let textAnimationProgress = 0;
            const textDisplayDuration = Context.texts.displayDuration || 0;

            if (textDisplayDuration === 0) {
                textAnimationProgress = Math.min(1, timeInClip / animIn);
            } else {
                let effectiveDur = textDisplayDuration;
                let effectiveAnimIn = animIn;
                let effectiveAnimOut = animOut;

                const totalNeeded = animIn + textDisplayDuration + animOut;
                if (totalNeeded > Context.range.duration) {
                    const ratio = Context.range.duration / totalNeeded;
                    effectiveAnimIn *= ratio;
                    effectiveAnimOut *= ratio;
                    effectiveDur *= ratio;
                }

                const stableStart = effectiveAnimIn;
                const stableEnd = stableStart + effectiveDur;
                const fadeOutEnd = stableEnd + effectiveAnimOut;

                if (timeInClip <= stableStart) {
                    textAnimationProgress = timeInClip / (effectiveAnimIn || 0.1);
                } else if (timeInClip <= stableEnd) {
                    textAnimationProgress = 1;
                } else if (timeInClip <= fadeOutEnd) {
                    textAnimationProgress = 1 - (timeInClip - stableEnd) / (effectiveAnimOut || 0.1);
                } else {
                    textAnimationProgress = 0;
                }
            }

            if (textAnimationProgress > 0) {
                const stableStart = animIn;
                const isEntryPhase = timeInClip <= stableStart;

                // v1.398: Surgical Path - Using pre-read DOM values from Context
                const textEntryAnimation = Context.dom?.textEntryAnimation || 'slideZoomRight';
                const textExitAnimation = Context.dom?.textExitAnimation || 'fadeOut';
                const textPosition = Context.dom?.textPosition || 'base';
                const fontFamily = Context.dom?.textFontFamily || 'Outfit';
                
                const showHitText = Context.texts.showHit;
                const showPhoneText = Context.texts.showPhone;
                const showComposersText = Context.texts.showComposers;
                const showMusicName = Context.texts.showMusicName;
                const hitText = Context.texts.hit;
                const musicName = Context.texts.musicName;

                renderTextsWithAnimation(ctx, canvas, composersTextForVideo, phoneTextForVideo, canvas.width, canvas.height, {
                    animationProgress: textAnimationProgress,
                    isEntryPhase: isEntryPhase,
                    hitText: hitText,
                    showHitText: showHitText,
                    showPhoneText: showPhoneText,
                    showComposersText: showComposersText,
                    musicName: musicName,
                    showMusicName: showMusicName,
                    logoOpacity: 0.7,
                    showContactBg: false,
                    showComposersBg: false,
                    currentTime: currentTime,
                    textPosition: textPosition,
                    fontFamily: fontFamily,
                    entryAnimation: textEntryAnimation,
                    exitAnimation: textExitAnimation,
                    isExport: true,
                    textColor: Context.dom.textColor || '#ffffff'
                });
            }

            const isSubtitlesEnabled = Context.dom?.enableAutoSubtitles || false;
            if (isSubtitlesEnabled) {
                const subtitle = getSubtitleAtTime(currentTime, Context.subtitlesData);

                if (subtitle) {
                    const refSize = Math.min(canvas.width, canvas.height);
                    const bandH = canvas.height / 5;
                    const band4Top = 3 * bandH;
                    const compBoxPadding = Math.round(refSize * 0.015);
                    const composersBoxBottom = band4Top + bandH - compBoxPadding;

                    drawSubtitle(ctx, subtitle, canvas.width, canvas.height, composersBoxBottom, currentTime);
                }
            }

            const fadeDur = 2.5;
            let visualFadeAlpha = 0;

            if (Context.fadein && relativeTime < fadeDur) {
                visualFadeAlpha = 1 - (relativeTime / fadeDur);
            } else if (Context.fadeout && relativeTime > (Context.range.duration - fadeDur)) {
                visualFadeAlpha = (relativeTime - (Context.range.duration - fadeDur)) / fadeDur;
            }

            if (visualFadeAlpha > 0) {
                ctx.save();
                ctx.globalAlpha = Math.max(0, Math.min(1, visualFadeAlpha));
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.restore();
            }
        }

        // v2.1: Removed applyFilmGrain anti-banding dithering due to massive CPU/GPU lockup (2M ops per frame)
        // Performance first.

    } catch (e) {
        console.error("Error in renderFrameSync:", e);
    }
}

// Main generation function
export async function generateVideoWithWebCodecs() {
    currentGeneration.isGenerating = true;
    motivationManager.start();
    AssetCache.clear(); // v1.0: Reset cache for new export

    // Configurar elementos UI
    const audioInput = document.getElementById('audioInput') || document.getElementById('audio');
    const compInput = document.getElementById('compositoresInput') || document.getElementById('compositores');
    const telefoneInput = document.getElementById('telefoneInput');
    const backgroundColorInput = document.getElementById('backgroundColor');
    const socialFormatSelect = document.getElementById('socialFormatSelect');
    const startBtn = document.getElementById('startBtn');

    // Helpers internos para DOM
    const getVideoDimensions = () => {
        if (!socialFormatSelect) return { width: 1080, height: 1920 };
        const val = socialFormatSelect.value;
        if (val === 'story') return { width: 1080, height: 1920 };
        if (val === 'feed') return { width: 1080, height: 1080 }; // ou 1080x1350
        if (val === 'landscape') return { width: 1920, height: 1080 };
        if (typeof VIDEO_FORMATS !== 'undefined') {
            const f = VIDEO_FORMATS.find(x => x.id === val);
            if (f) return { width: f.width, height: f.height };
        }
        return { width: 1080, height: 1920 };
    };

    const GenerationContext = {
        cancelled: false,
        activeTab: document.querySelector('input[name="backgroundType"]:checked')?.value || 'color',
        audioFile: audioInput.files[0],
        texts: {
            hit: document.getElementById('hitTextInput')?.value.trim() || 'Esse é o seu hit!',
            musicName: document.getElementById('musicNameInput')?.value.trim() || '',
            showMusicName: document.getElementById('showMusicName')?.checked !== false,
            phonePrefix: document.getElementById('phoneTextPrefix')?.value.trim() || 'Chama no PV',
            countryCode: document.getElementById('countryCode-telefone')?.textContent || '+55',
            phone: telefoneInput ? telefoneInput.value.trim() || '(99) 99999-9999' : '(99) 99999-9999',
            composers: compInput ? compInput.value || '' : '',
            showHit: document.getElementById('showHitText')?.checked !== false,
            showPhone: document.getElementById('showPhoneText')?.checked !== false,
            showComposers: document.getElementById('showComposersText')?.checked !== false,
            bgColor: backgroundColorInput ? backgroundColorInput.value : '#0b1220',
            displayDuration: window.getTextDisplayDuration ? window.getTextDisplayDuration() : 0
        },
        dom: {
            textEntryAnimation: document.getElementById('textEntryAnimation')?.value || 'slideZoomRight',
            textExitAnimation: document.getElementById('textExitAnimation')?.value || 'fadeOut',
            textFontFamily: document.getElementById('textFontFamily')?.value || 'Outfit',
            textPosition: 'base',
            enableAutoSubtitles: document.getElementById('enableAutoSubtitles')?.checked || false,
            textColor: document.getElementById('textColorInput')?.value || '#ffffff'
        },
        fadein: true,
        fadeout: true,
        useMultipleImages: (document.querySelector('input[name="backgroundType"]:checked')?.value === 'image' || document.querySelector('input[name="backgroundType"]:checked')?.value === 'video_with_captions') && (window.backgroundImages ? window.backgroundImages.length : 0) > 0,
        subtitlesData: (typeof window.subtitlesData !== 'undefined' ? [...window.subtitlesData] : []),
        useRandomTransitions: document.getElementById('randomTransitions')?.checked || false,
        range: { start: 0, end: 0, duration: 0 },
        backgroundImages: (typeof window.backgroundImages !== 'undefined' ? window.backgroundImages : []).map(img => ({ ...img })),
        images: [],
        captions: (typeof window.currentCaptions !== 'undefined' ? JSON.parse(JSON.stringify(window.currentCaptions)) : []),
        templateConfig: window.templateConfig ? {
            ...window.templateConfig,
            background: window.templateConfig.background ? { ...window.templateConfig.background } : null,
            logo: window.templateConfig.logo ? { ...window.templateConfig.logo } : null
        } : null,
        topMargin: 0,
        posCache: new Map(),
        timing: {
            imageStartTimes: [],
            imageDurations: []
        }
    };

    if (socialFormatSelect) {
        const formatId = socialFormatSelect.value;
        if (formatId === 'custom') GenerationContext.topMargin = 0.10;
        else if (typeof VIDEO_FORMATS !== 'undefined') {
            const f = VIDEO_FORMATS.find(x => x.id === formatId);
            if (f && f.topMargin) GenerationContext.topMargin = f.topMargin;
        }
    }

    let activeTabContainerId = 'backgroundColorContainer';
    if (GenerationContext.activeTab === 'image') activeTabContainerId = 'backgroundImagesOnlyContainer';
    else if (GenerationContext.activeTab === 'video_with_captions') activeTabContainerId = 'backgroundCaptionsContainer';
    else if (GenerationContext.activeTab === 'templates') activeTabContainerId = 'backgroundTemplatesContainer';

    const activeTabContainer = document.getElementById(activeTabContainerId);
    if (activeTabContainer) {
        const tabFadein = activeTabContainer.querySelector('.tab-fadein');
        const tabFadeout = activeTabContainer.querySelector('.tab-fadeout');
        GenerationContext.fadein = tabFadein ? tabFadein.checked : true;
        GenerationContext.fadeout = tabFadeout ? tabFadeout.checked : true;
    }

    currentGeneration.cancelled = false;
    log('🔒 Iniciando geração com Contexto Isolado (' + GenerationContext.activeTab + ')');

    const dimensions = getVideoDimensions();
    const canvas = document.getElementById('universalPreviewCanvas');
    if (!canvas) throw new Error('Preview canvas not found.');
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;


    // Pause preview renderer to avoid conflicts during export
    if (window.previewRenderer) window.previewRenderer.stop();

    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low'; // v1.389: 'low' is 3-5x faster on large canvases

    let rsStartVal = 0;
    let rsEndVal = 100;

    // Helper to get active range inputs based on tab
    const getActiveRangeValues = () => {
        let container = null;
        switch (GenerationContext.activeTab) {
            case 'color':
                // For color tab (solid color), it's the first tab-range-container that isn't inside other specific containers
                // But simplified: It's the one directly in the config panel, usually the first one found if we are careful.
                // Best guess based on HTML structure:
                container = document.querySelector('.tab-range-container');
                break;
            case 'image':
                container = document.querySelector('#backgroundImagesOnlyContainer .tab-range-container');
                break;
            case 'video_with_captions':
                container = document.getElementById('rangeCaptionsContainer');
                break;
            case 'templates':
                container = document.getElementById('rangeTemplatesContainer');
                break;
        }

        if (container) {
            const startInput = container.querySelector('.rs-start');
            const endInput = container.querySelector('.rs-end');
            if (startInput && endInput) {
                console.log(`[DEBUG] Found range inputs for tab ${GenerationContext.activeTab}:`, startInput.value, endInput.value);
                return {
                    start: parseFloat(startInput.value),
                    end: parseFloat(endInput.value)
                };
            }
        }

        // Fallback to modeRanges if DOM not found
        const ranges = (typeof modeRanges !== 'undefined') ? modeRanges : (window.modeRanges || {});
        if (ranges[GenerationContext.activeTab]) {
            console.log(`[DEBUG] Using modeRanges fallback for ${GenerationContext.activeTab}`, ranges[GenerationContext.activeTab]);
            return {
                start: parseFloat(ranges[GenerationContext.activeTab].start),
                end: parseFloat(ranges[GenerationContext.activeTab].end)
            };
        }

        return { start: 0, end: 100 }; // Final fallback
    };

    const rangeValues = getActiveRangeValues();
    rsStartVal = rangeValues.start;
    rsEndVal = rangeValues.end;

    log('Processando áudio...');
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await GenerationContext.audioFile.arrayBuffer();
    const decodedAudio = await audioContext.decodeAudioData(audioBuffer);
    const totalAudioDuration = decodedAudio.duration;

    const clampedStart = Math.min(Math.max(rsStartVal, 0), totalAudioDuration);
    const clampedEnd = Math.min(Math.max(rsEndVal, clampedStart + 0.1), totalAudioDuration);
    const exactDuration = clampedEnd - clampedStart;

    console.log('[DEBUG] Duration Calc:', {
        rsStartVal,
        rsEndVal,
        totalAudioDuration,
        clampedStart,
        clampedEnd,
        exactDuration,
        activeTab: GenerationContext.activeTab
    });

    // DEBUG REMOVED

    GenerationContext.range.start = clampedStart;
    GenerationContext.range.end = clampedEnd;
    GenerationContext.range.duration = exactDuration;

    if (GenerationContext.activeTab === 'image' || GenerationContext.activeTab === 'video_with_captions') {
        const bgImages = GenerationContext.backgroundImages;
        let cumulativeTime = 0;
        const fallbackDur = exactDuration / (bgImages.length || 1);
        let totalInputDuration = bgImages.reduce((sum, img) => sum + (parseFloat(img.duration) || fallbackDur), 0);
        // v1.165: Robust Universal normalization
        let scaleFactor = (totalInputDuration > 0)
            ? (exactDuration / totalInputDuration)
            : 1.0;

        bgImages.forEach((img, idx) => {
            const dur = (parseFloat(img.duration) || fallbackDur) * scaleFactor;
            GenerationContext.timing.imageStartTimes.push(cumulativeTime);
            GenerationContext.timing.imageDurations.push(dur);
            console.log(`[ImageTiming] Image ${idx}: start=${cumulativeTime.toFixed(2)}s, duration=${dur.toFixed(2)}s`);
            cumulativeTime += dur;
        });
        if (cumulativeTime < exactDuration && GenerationContext.timing.imageDurations.length > 0) {
            const adjustment = exactDuration - cumulativeTime;
            GenerationContext.timing.imageDurations[GenerationContext.timing.imageDurations.length - 1] += adjustment;
            console.log(`[ImageTiming] Adjusted last image duration by +${adjustment.toFixed(2)}s`);
        }
        console.log(`[Diag] Context Timing StartTimes: [${GenerationContext.timing.imageStartTimes.map(t => t.toFixed(1)).join('s, ')}s]`);
        console.log(`[Diag] Context Timing Durations: [${GenerationContext.timing.imageDurations.map(d => d.toFixed(1)).join('s, ')}s]`);
        console.log(`[ImageTiming] Total: ${bgImages.length} images, ${exactDuration.toFixed(2)}s duration`);
    }

    let loadedImages = [];
    const useMultipleImages = (GenerationContext.activeTab === 'image' || GenerationContext.activeTab === 'video_with_captions') && GenerationContext.backgroundImages.length > 0;

    await new Promise((resolve) => {
        const hitmakerImg = new Image();
        hitmakerImg.crossOrigin = 'anonymous';
        hitmakerImg.onload = () => {
            window._hitmakerLogoPreloaded = hitmakerImg;
            resolve();
        };
        hitmakerImg.onerror = resolve;
        hitmakerImg.src = 'images/logo-hitmakerstudio - white - large.svg';
    });
    await new Promise((resolve) => {
        const acesseImg = new Image();
        acesseImg.crossOrigin = 'anonymous';
        acesseImg.onload = () => {
            window._acesseLogoPreloaded = acesseImg;
            resolve();
        };
        acesseImg.onerror = resolve;
        acesseImg.src = 'images/acesse_compositor_top.svg';
    });

    if (useMultipleImages) {
        for (let i = 0; i < GenerationContext.backgroundImages.length; i++) {
            const bgImg = GenerationContext.backgroundImages[i];
            let img;
            const isPlaceholder = !bgImg.file && (!bgImg.url || bgImg.url.includes('placeholder'));

            if (bgImg.useVideo) {
                img = null;
            } else if (bgImg.file && bgImg.file instanceof Blob) {
                img = await fileToImage(bgImg.file);
            } else if (!isPlaceholder && bgImg.url) {
                try { img = await urlToImage(bgImg.url); }
                catch { img = await createGradientImage(bgImg.bgColors, dimensions.width, dimensions.height); }
            } else {
                img = await createGradientImage(bgImg.bgColors, dimensions.width, dimensions.height);
            }

            let videoEl = null;
            if (bgImg.useVideo && bgImg.videoUrl) {
                videoEl = document.createElement('video');
                videoEl.src = bgImg.videoUrl;
                videoEl.crossOrigin = 'anonymous';
                videoEl.muted = true;
                videoEl.preload = 'auto';
                await new Promise((resolve) => {
                    videoEl.onloadedmetadata = () => resolve();
                    videoEl.oncanplaythrough = () => resolve();
                    videoEl.onerror = resolve;
                    setTimeout(resolve, 8000);
                });
            }
            // v1.398: Pre-warm Bitmap for GPU (Surgical Path)
            const bitmap = await loadBitmap(`img_${i}`, img || videoEl);
            
            loadedImages.push({
                img: img,
                bitmap: bitmap, // Pre-warmed
                video: videoEl,
                useVideo: bgImg.useVideo && !!videoEl,
                transitionType: GenerationContext.useRandomTransitions ? getRandomTransition() : (bgImg.transitionType || bgImg.transition || 'fade')
            });
        }
        GenerationContext.images = loadedImages;
    }

    // v1.398: Pre-warm Logo for GPU
    if (GenerationContext.templateConfig?.logo?.url) {
        const logo = GenerationContext.templateConfig.logo;
        if (!window._templateLogoCache || window._templateLogoCache.src !== logo.url) {
            window._templateLogoCache = new Image();
            window._templateLogoCache.crossOrigin = 'anonymous';
            window._templateLogoCache.src = logo.url;
            await new Promise(r => {
                window._templateLogoCache.onload = r;
                window._templateLogoCache.onerror = r;
            });
        }
        GenerationContext._prewarmedLogoBitmap = await loadBitmap('template_logo', window._templateLogoCache);
    }

    // v1.173: Preload Template Background if needed
    if (GenerationContext.activeTab === 'templates' && GenerationContext.templateConfig?.background) {
        const bg = GenerationContext.templateConfig.background;
        if (bg.mode === 'static' && bg.staticUrl && (!bg.staticElement || !bg.staticElement.complete)) {
            try {
                log('⏳ Pré-carregando fundo estático do template...');
                bg.staticElement = await urlToImage(bg.staticUrl);
                log('✅ Fundo estático carregado com sucesso.');
            } catch (err) {
                console.error('Erro ao carregar fundo do template:', err);
            }
        } else if (bg.mode === 'manual' && bg.manualType === 'video' && bg.videoUrl) {
            // Already handled if it was in window.templateConfig.background.element, 
            // but ensuring reference if it's external
        }
    }

    let lastProgressUpdate = 0;
    const updateProgress = (pct, text) => {
        const now = Date.now();
        lastProgressUpdate = now;

        const modalProgressBar = document.getElementById('modalProgressBar');
        const modalProgressStatus = document.getElementById('modalProgressStatus');

        const percentFull = Math.min(100, Math.max(0, pct)).toFixed(0) + '%';

        if (modalProgressBar) modalProgressBar.style.width = '100%';
        if (modalProgressStatus && text) {
            // v1.382: Simplified status without percentage as per user request
            modalProgressStatus.textContent = text;
        }
    };

    const sampleRate = decodedAudio.sampleRate;
    const channelData = decodedAudio.getChannelData(0);
    const startSample = Math.floor(clampedStart * sampleRate);
    const requiredSamples = Math.ceil(exactDuration * sampleRate);

    console.log(`[Export-Diag] Audio Stats: Rate=${sampleRate}, Duration=${exactDuration}s, Start=${clampedStart}s`);
    console.log(`[Export-Diag] Samples: Start=${startSample}, Required=${requiredSamples}`);

    const endSample = Math.min(startSample + requiredSamples, channelData.length);
    const cutAudio = channelData.slice(startSample, endSample);

    if (document.getElementById('enableAutoSubtitles')?.checked && GenerationContext.audioFile) {
        try {
            if (window.audioPlayer) window.audioPlayer.currentTime = clampedStart;
            await startSpeechRecognition(window.audioPlayer, clampedStart, GenerationContext.audioFile);
        } catch (e) { console.error('Transcription error', e); }
    }

    // v1.345: Removed redundant renderFrameSync loop during setup.
    // This was slowing down the start and potentially causing hangs.
    console.log(`[Export-Diag] Skipping pre-render, starting main loop...`);

    // v1.360: CRITICAL - Use the live DOM canvas. 
    // Mac Hardware Encoders crash on Off-DOM (detached) canvases.
    // This exactly matches test-muxer.blade.php architecture.
    console.log(`[Export-Diag] Using DOM Canvas: ${canvas.width}x${canvas.height}`);
    currentGeneration.canvas = canvas;

    const fps = RenderConfig.fps;
    GenerationContext.fps = fps;

    // v3.0: High-performance Deterministic Export with WebCodecs + MP4-Muxer
    const numChannels = decodedAudio.numberOfChannels;
    const clipBuffer = audioContext.createBuffer(numChannels, requiredSamples, sampleRate);
    const fadeDur = 2.5; // matching visual fade duration
    const fadeSamples = Math.floor(fadeDur * sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = decodedAudio.getChannelData(channel);
        const clipChannelData = channelData.slice(startSample, startSample + requiredSamples);

        // v1.315: Apply Audio Fade In
        if (GenerationContext.fadein && fadeSamples > 0) {
            for (let i = 0; i < Math.min(fadeSamples, clipChannelData.length); i++) {
                clipChannelData[i] *= (i / fadeSamples);
            }
        }

        // v1.315: Apply Audio Fade Out
        if (GenerationContext.fadeout && fadeSamples > 0) {
            const startFadeOut = Math.max(0, clipChannelData.length - fadeSamples);
            for (let i = startFadeOut; i < clipChannelData.length; i++) {
                const relativeIdx = i - startFadeOut;
                clipChannelData[i] *= (1 - (relativeIdx / fadeSamples));
            }
        }

        clipBuffer.copyToChannel(clipChannelData, channel);
    }
    currentGeneration.audioBuffer = clipBuffer;

    return new Promise(async (resolve, reject) => {
        currentGeneration.isFinished = false;

        const finalize = async (finalBlob) => {
            if (currentGeneration.isFinished) return;
            currentGeneration.isFinished = true;

            if (!finalBlob || finalBlob.size === 0) {
                console.error('[Export] Final blob is empty or null');
                reject(new Error('Nenhum dado gerado. Verifique os arquivos selecionados.'));
                return;
            }

            console.log('[Export] Success! Blob size:', (finalBlob.size / 1024 / 1024).toFixed(2) + ' MB');
            const videoURL = URL.createObjectURL(finalBlob);

            // Cleanup
            if (window.previewRenderer) window.previewRenderer.start();
            currentGeneration.isGenerating = false;

            // v1.360: DO NOT remove the canvas, we are using the universal (DOM) one now
            updateProgress(100, 'Vídeo Gerado e Baixado!');
            motivationManager.stop();
            resolve(videoURL);
        };

        // v1.334: Integrated Turbo process (Removed setTimeout/AudioAnalyse)
        const fps = RenderConfig.fps;
        const totalF = Math.ceil(exactDuration * fps);
        updateProgress(35, 'Motores Turbo Ligados...');

        // v1.334: Ensure basic vols/beats exist for compatibility
        window._precomputedVols = new Float32Array(totalF + 1).fill(0.1);
        window._precomputedBeats = new Float32Array(totalF + 1).fill(0);

        const realGenerationStartTime = performance.now();
        try {
            const finalBlob = await exportVideoWithMuxer({
                canvas,
                audioBuffer: clipBuffer,
                duration: exactDuration,
                fps: fps,
                bitrate: 50_000_000, // Matching the fast High Profile setup
                renderFrameFn: async (time) => {
                    if (currentGeneration.cancelled) throw new Error('CANCELLED');
                    // v1.398: Surgical Path - Pass ctx to avoid internal getContext
                    await renderFrameSync(time + clampedStart, GenerationContext, ctx);
                },
                onProgress: (progress, status) => {
                    const percent = 35 + (progress * 65);
                    const elapsedReal = (performance.now() - realGenerationStartTime) / 1000;

                    let etaText = '';
                    if (progress > 0.05) {
                        const speed = progress / Math.max(0.1, elapsedReal);
                        const remainingProgress = 1 - progress;
                        const eta = (remainingProgress / speed).toFixed(1);
                        etaText = ` | Restam: ${eta}s`;
                    }

                    updateProgress(percent, status || `Exportando...`);

                    const elapsedVideo = progress * exactDuration;
                    const modalProgressTime = document.getElementById('modalProgressTime');
                    if (modalProgressTime) {
                        modalProgressTime.textContent = `${elapsedVideo.toFixed(1)}s / ${exactDuration.toFixed(1)}s | Clock: ${elapsedReal.toFixed(1)}s${etaText}`;
                    }
                }
            });

            await finalize(finalBlob);

        } catch (err) {
            motivationManager.stop(); // Stop on error
            console.error('[Export] CATCH ERROR:', err.message, err);
            if (err.message === 'CANCELLED') {
                log("Geração cancelada pelo usuário.");
            } else {
                console.error("Erro na exportação Pro:", err);
                updateProgress(0, "Erro Crítico na Exportação");
                reject(err);
            }
        }
    });
}
