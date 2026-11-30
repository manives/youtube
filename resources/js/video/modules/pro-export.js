/**
 * PRO ENGINE EXPORTER
 * Orchestrates Mp4Muxer and WebCodecs for high-speed MP4 generation
 */

import { renderFrame } from './pro-render-lite.js';

export async function exportVideo({
    canvas,
    audioBuffer,
    images,
    textData,
    templateConfig,
    currentMode,
    logoImage,
    logoSettings,
    fps = 30,
    bitrate = 25000000,
    audioSpectrumMap = [], // New: Pre-analyzed RMS levels
    audioFadeIn = true,
    audioFadeOut = true,
    audioStart = 0,
    audioEnd = null,
    watermarkLeft = null,
    watermarkRight = null,
    onProgress,
    onStatusChange
}) {
    const exportStartTime = Date.now();
    const getElapsedStr = () => `[${((Date.now() - exportStartTime) / 1000).toFixed(1)}s]`;
    if (!audioBuffer || (images.length === 0 && currentMode !== 'templates')) {
        throw new Error("Missing assets for export");
    }

    if (onStatusChange) {
        if (currentMode === 'templates') {
            onStatusChange("🚀 Iniciando motor PRO: Renderizando template dinâmico...");
        } else {
            onStatusChange(`📦 Preparando assets: ${images.length} imagens carregadas...`);
        }
    }

    const duration = (audioEnd !== null ? audioEnd : audioBuffer.duration) - audioStart;
    const totalFrames = Math.floor(duration * fps);

    // 0. Ensure even dimensions (WebCodecs/Hardware requirement)
    const exportWidth = canvas.width % 2 === 0 ? canvas.width : canvas.width - 1;
    const exportHeight = canvas.height % 2 === 0 ? canvas.height : canvas.height - 1;

    if (onStatusChange) onStatusChange(`[1/5] 📦 Inicializando motor MP4...`);
    const target = new Mp4Muxer.ArrayBufferTarget();
    const muxer = new Mp4Muxer.Muxer({
        target,
        video: { codec: 'avc', width: exportWidth, height: exportHeight, frameRate: fps },
        audio: { codec: 'aac', sampleRate: audioBuffer.sampleRate, numberOfChannels: audioBuffer.numberOfChannels },
        fastStart: 'in-memory'
    });

    if (onStatusChange) onStatusChange(`[2/5] 🎥 Buscando suporte da Placa de Vídeo (WebCodecs)...`);
    const configs = [
        {
            codec: 'avc1.4d0029', // Main Profile, Level 4.1 (Stable)
            width: exportWidth,
            height: exportHeight,
            bitrate: 6_000_000, 
            framerate: fps,
            hardwareAcceleration: 'prefer-hardware'
        },
        {
            codec: 'avc1.640033', // High Profile fallback
            width: exportWidth,
            height: exportHeight,
            bitrate: 15_000_000,
            framerate: fps,
            hardwareAcceleration: 'prefer-hardware'
        },
        {
            codec: 'avc1.640028', // High Profile, Level 4.1
            width: exportWidth,
            height: exportHeight,
            bitrate: 25_000_000,
            framerate: fps,
            hardwareAcceleration: 'prefer-hardware'
        },
        {
            codec: 'avc1.4d0028', // Main Profile, Level 4.1
            width: exportWidth,
            height: exportHeight,
            bitrate: 15_000_000,
            framerate: fps,
            hardwareAcceleration: 'allow-hardware'
        }
    ];

    let vEnc = null;
    let successfulConfig = null;

    let processedVideoFrames = 0;
    let encodedVideoFrames = 0;

    let stallProgressOffset = 0;

    const updateVideoProgress = () => {
        if (!onProgress || totalFrames === 0) return;
        const fedPct = (processedVideoFrames / totalFrames) * 45;
        const encPct = (encodedVideoFrames / totalFrames) * 45;
        let basePct = fedPct + encPct;
        
        // v1.334: Add incremental offset for stalled state to give visual feedback
        let totalPct = Math.min(99.9, Math.round(basePct + stallProgressOffset));

        // v4.22: Reduce DOM update frequency to every 60 frames (2s) to avoid layout thrashing
        const shouldUpdate = totalPct === 90 || processedVideoFrames % 60 === 0 || encodedVideoFrames % 60 === 0 || stallProgressOffset > 0;
        if (shouldUpdate) {
            const elapsed = (Date.now() - exportStartTime) / 1000;
            onProgress(totalPct, elapsed);
        }

        if (processedVideoFrames === totalFrames && encodedVideoFrames < totalFrames && onStatusChange) {
            // v4.22: Even less frequent status updates during finalization
            if (encodedVideoFrames % 90 === 0 || encodedVideoFrames === totalFrames - 1) {
                onStatusChange(`${getElapsedStr()} ⏳ Processando vídeo: ${totalPct}% concluído...`);
            }
        }
    };

    const handleVideoOutput = (chunk, meta) => {
        muxer.addVideoChunk(chunk, meta);
        encodedVideoFrames++;
        stallProgressOffset = 0; // Reset offset when we actually get a frame
        lastEncodedTime = Date.now(); // Track last activity
        updateVideoProgress();
    };

    let lastEncodedTime = Date.now();
    let stallCheckInterval = setInterval(() => {
        if (processedVideoFrames > 0 && processedVideoFrames === totalFrames && encodedVideoFrames < totalFrames) {
            const timeSinceLastChunk = Date.now() - lastEncodedTime;
            // v1.334: Increment progress slightly every 5s during stall to show it's not frozen
            if (timeSinceLastChunk > 5000) {
                stallProgressOffset += 0.1;
                if (onStatusChange) {
                    const currentPct = Math.min(99.9, Math.round((encodedVideoFrames / totalFrames) * 90 + stallProgressOffset));
                    onStatusChange(`${getElapsedStr()} ⚠️ Encoder finalizando... (${currentPct}%) Aguardando hardware...`);
                }
                updateVideoProgress();
            }
        }
    }, 5000);

    if (onStatusChange) onStatusChange(`[3/4] 🛠️ Configurando Placa de Vídeo...`);
    for (const config of configs) {
        try {
            // v4.30: MacOS Safari bug - isConfigSupported hangs indefinitely on certain configs.
            const supportTask = VideoEncoder.isConfigSupported(config);
            const timeoutTask = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1000));
            const support = await Promise.race([supportTask, timeoutTask]);

            if (support.supported) {
                vEnc = new VideoEncoder({
                    output: (chunk, metadata) => {
                        muxer.addVideoChunk(chunk, metadata);
                        encodedVideoFrames++;
                        if (encodedVideoFrames % 120 === 0) console.log(`[Export] Encoder Flush: Encoded ${encodedVideoFrames} frames`);
                        stallProgressOffset = 0;
                        lastEncodedTime = Date.now();
                        updateVideoProgress();
                    },
                    error: (e) => {
                        console.error("VideoEncoder Error:", e);
                        if (onStatusChange) onStatusChange(`❌ ERRO NO ENCODER: ${e.message}`);
                    }
                });
                vEnc.configure(config);
                successfulConfig = config;
                console.log(`[Export] Encoder configured with: ${config.codec}`);
                break;
            }
        } catch (e) {
            console.warn(`[Export] Config ${config.codec} timeout/failed:`, e);
            continue;
        }
    }

    if (!vEnc) {
        if (onStatusChange) onStatusChange(`⚠️ Hardware não suportado. Usando modo de segurança da CPU...`);
        vEnc = new VideoEncoder({
            output: (chunk, metadata) => {
                muxer.addVideoChunk(chunk, metadata);
                encodedVideoFrames++;
                stallProgressOffset = 0;
                lastEncodedTime = Date.now();
                updateVideoProgress();
            },
            error: e => console.error("Fallback Encoder Error:", e)
        });
        const ultraSafeConfig = {
            codec: 'avc1.42E01E',
            width: exportWidth,
            height: exportHeight,
            bitrate: 2000000,
            framerate: fps
        };
        vEnc.configure(ultraSafeConfig);
        successfulConfig = ultraSafeConfig;
    }

    if (onStatusChange) onStatusChange(`[4/4] 🎵 Configurando Áudio e Iniciando Exportação...`);
    const aEnc = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: e => console.error("AudioEncoder Error:", e)
    });
    aEnc.configure({
        codec: 'mp4a.40.2',
        sampleRate: audioBuffer.sampleRate,
        numberOfChannels: audioBuffer.numberOfChannels,
        bitrate: 128000
    });
    let thumbnailDataUrl = null;
    try {
        // v4.22: Pre-convert all images to ImageBitmap (MASSIVE Canvas performance boost)
        // v4.28: Removed `createImageBitmap` optimizations entirely.
        // Mac WebKit has a critical bug that causes Promises to hang indefinitely 
        // when decoding certain incomplete `HTMLImageElement` sources, causing the 0:00 stall.
        // We will pass the raw HTMLImageElements directly to ctx.drawImage() which is 100% stable.
        const optimizedImages = images;
        let optimizedLogo = logoImage;

        // OPT: Standard Canvas for stability on some drivers
        let renderCanvas;
        if (typeof OffscreenCanvas !== 'undefined') {
            renderCanvas = new OffscreenCanvas(exportWidth, exportHeight);
        } else {
            renderCanvas = document.createElement('canvas');
            renderCanvas.width = exportWidth;
            renderCanvas.height = exportHeight;
            renderCanvas.style.display = 'none';
            document.body.appendChild(renderCanvas);
        }

        // v4.27: Removed `desynchronized: true` & `willReadFrequently: false`.
        // On Mac Safari/WebKit, combining desynchronized with WebCodecs VideoFrame
        // creates a fatal GPU Fence Deadlock where the frame is never committed!
        const ctx = renderCanvas.getContext('2d', { alpha: false });
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'low'; // v4.24: Faster than medium, sufficient for export

        const hasWatermarkLeft = !!(watermarkLeft && watermarkLeft.complete && watermarkLeft.naturalWidth > 0);
        const hasWatermarkRight = !!(watermarkRight && watermarkRight.complete && watermarkRight.naturalWidth > 0);
        const margin = exportWidth * 0.05;
        const leftWidth = exportWidth * 0.45;
        const rightWidth = exportWidth * 0.20;

        // Pre-allocate audio data buffer to avoid GC pressure
        const exportAudioData = new Uint8Array(128);

        // --- SURGICAL PRE-MEASURING (Subtitles) ---
        const preCalculatedWords = {};
        const captionSettings = textData.captions || {};
        if (captionSettings.visible !== false && captionSettings.lines) {
            const fontSize = Math.round(captionSettings.fontSize ? (exportWidth * (captionSettings.fontSize / 700)) : (exportWidth * 0.055));
            const fontFamily = captionSettings.fontFamily || 'Outfit';
            const isBold = captionSettings.bold !== false;
            const baseFont = `${isBold ? 'bold ' : ''}${fontSize}px "${fontFamily}", sans-serif`;
            
            const activeStyle = captionSettings.activeWord || {};
            const activeFontSize = fontSize * (activeStyle.fontSizeMultiplier || 1.1);
            const activeFont = baseFont.replace(`${fontSize}px`, `${activeFontSize}px`);

            // Temporary context for measuring
            const mCtx = renderCanvas.getContext('2d');
            
            captionSettings.lines.forEach(line => {
                const text = (typeof line === 'object' ? line.text : line) || '';
                text.split(' ').forEach(word => {
                    if (!preCalculatedWords[word]) {
                        mCtx.font = baseFont;
                        const normalW = mCtx.measureText(word).width;
                        mCtx.font = activeFont;
                        const activeW = mCtx.measureText(word).width;
                        preCalculatedWords[word] = { normal: normalW, active: activeW };
                    }
                });
            });
        }

        let totalRenderTime = 0;
        let totalWaitTime = 0;

        if (onStatusChange) onStatusChange(`[5/5] 🎥 Iniciando Renderização e Compressão (${fps}fps)...`);

        // v4.26: Memory-Safe Backpressure (150 frames max in-flight = ~1GB RAM)
        // Set to 150 to prevent deadlocking Apple's heavy PIPELINE lookahead buffers!
        for (let i = 0; i < totalFrames; i++) {
            const frameStartTime = performance.now();
            
            // v4.26: The Holy Grail - STRICT `while` Backpressure logic
            while (vEnc.encodeQueueSize >= 150) {
                const waitStart = performance.now();
                await new Promise(r => setTimeout(r, 5)); 
                totalWaitTime += (performance.now() - waitStart);
            }
            
            if (i % 60 === 0) {
                // Micro-yield to keep browser UI alive
                await new Promise(r => setTimeout(r, 0));
            }

            const time = i / fps;

            if (audioSpectrumMap.length > 0) {
                const frameIndex = Math.floor((time + audioStart) * 60);
                const rms = audioSpectrumMap[frameIndex] || 0;
                // Re-use pre-allocated buffer
                for (let j = 0; j < 128; j++) {
                    exportAudioData[j] = Math.max(0, rms - (j * 0.5));
                }
            }

            const renderTime = (i === totalFrames - 1) ? duration : time;

            // Render to our detached context
            renderFrame(ctx, renderCanvas, renderTime, optimizedImages, duration, textData, {
                isExport: true,
                currentMode,
                templateConfig,
                logoImage: optimizedLogo,
                logoSettings,
                audioData: exportAudioData, 
                audioStart,
                templateConfig,
                preCalculatedWords
            });

            const renderEnd = performance.now();
            totalRenderTime += (renderEnd - frameStartTime);

            if (i % 60 === 0) {
                const avgRender = (totalRenderTime / (i + 1)).toFixed(2);
                const avgWait = (totalWaitTime / (i + 1)).toFixed(2);
                console.log(`[V4.22] Frame ${i}/${totalFrames} | Render Avg: ${avgRender}ms | Wait Avg: ${avgWait}ms | Queue: ${vEnc.encodeQueueSize}`);
            }

            // Capture thumbnail from the first frame
            if (i === 0) {
                try {
                    // v4.31: MacOS Safari Bug - `OffscreenCanvas.convertToBlob` freezes the Promise indefinitely,
                    // hanging the entire video export at exactly 0:00!
                    if (typeof renderCanvas.toDataURL === 'function') {
                        thumbnailDataUrl = renderCanvas.toDataURL('image/jpeg', 0.5);
                    } else {
                        // Manually copy the OffscreenCanvas to a standard HTML Canvas synchronously
                        const tmpCanvas = document.createElement('canvas');
                        tmpCanvas.width = renderCanvas.width;
                        tmpCanvas.height = renderCanvas.height;
                        const tmpCtx = tmpCanvas.getContext('2d', { alpha: false });
                        tmpCtx.drawImage(renderCanvas, 0, 0);
                        thumbnailDataUrl = tmpCanvas.toDataURL('image/jpeg', 0.5);
                    }
                } catch (e) {
                    console.warn("[Export] Thumbnail capture failed:", e);
                }
            }

            // Watermarks
            if (hasWatermarkLeft) {
                const h = leftWidth * (watermarkLeft.naturalHeight / watermarkLeft.naturalWidth);
                ctx.save();
                ctx.globalAlpha = 0.7;
                ctx.drawImage(watermarkLeft, margin, margin, leftWidth, h);
                ctx.restore();
            }

            if (hasWatermarkRight) {
                const h = rightWidth * (watermarkRight.naturalHeight / watermarkRight.naturalWidth);
                ctx.save();
                ctx.globalAlpha = 0.7;
                ctx.drawImage(watermarkRight, exportWidth - rightWidth - margin, margin, rightWidth, h);
                ctx.restore();
            }

            // Create frame from the detached canvas - Match test-muxer EXACTLY
            const frame = new VideoFrame(renderCanvas, {
                timestamp: (i * 1000000) / fps,
                duration: 1000000 / fps
            });
            
            vEnc.encode(frame, { keyFrame: i % 60 === 0 });
            frame.close();

            processedVideoFrames = i + 1;
            updateVideoProgress();
        }
        
        // Clean up internal detached canvas
        if (renderCanvas && typeof renderCanvas.remove === 'function') {
            renderCanvas.remove();
        }

        if (onStatusChange) onStatusChange("📥 Descarregando quadros pendentes do encoder para a memória...");
        await vEnc.flush();

        if (onStatusChange) onStatusChange("🎵 Processando mixagem e efeitos da trilha de áudio...");

        const sampleSize = 1024;
        const audioStartOffset = Math.floor(audioStart * audioBuffer.sampleRate);
        const audioEndOffset = Math.floor((audioEnd !== null ? audioEnd : audioBuffer.duration) * audioBuffer.sampleRate);
        const totalAudioSamples = audioEndOffset - audioStartOffset;

        const channels = [];
        for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
            channels.push(audioBuffer.getChannelData(c));
        }

        const fadeSamples = 3.0 * audioBuffer.sampleRate;

        for (let offset = 0; offset < totalAudioSamples; offset += sampleSize) {
            const length = Math.min(sampleSize, totalAudioSamples - offset);
            const data = new Float32Array(length * audioBuffer.numberOfChannels);

            for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
                const chData = channels[c];
                for (let s = 0; s < length; s++) {
                    let sampleIndex = offset + s;
                    let originalSample = chData[audioStartOffset + sampleIndex];
                    let multiplier = 1.0;

                    if (audioFadeIn && sampleIndex < fadeSamples) {
                        multiplier = sampleIndex / fadeSamples;
                    } else if (audioFadeOut && (totalAudioSamples - sampleIndex) < fadeSamples) {
                        multiplier = (totalAudioSamples - sampleIndex) / fadeSamples;
                        if (multiplier < 0) multiplier = 0;
                    }
                    data[s * audioBuffer.numberOfChannels + c] = originalSample * multiplier;
                }
            }

            const ad = new AudioData({
                format: 'f32',
                sampleRate: audioBuffer.sampleRate,
                numberOfFrames: length,
                numberOfChannels: audioBuffer.numberOfChannels,
                timestamp: (offset * 1000000) / audioBuffer.sampleRate,
                data
            });

            aEnc.encode(ad);
            ad.close();

            if (offset % (sampleSize * 100) === 0) {
                const audioPct = 90 + Math.round((offset / totalAudioSamples) * 10);
                const elapsed = (Date.now() - exportStartTime) / 1000;
                if (onProgress) onProgress(audioPct, elapsed);
                if (onStatusChange) onStatusChange(`${getElapsedStr()} ⏳ Processando áudio: ${audioPct}% concluído...`);
            }
        }

        if (onStatusChange) onStatusChange(`${getElapsedStr()} ✅ Finalizando contêiner MP4 e gerando arquivo de saída...`);
        await aEnc.flush();

    } catch (err) {
        console.error("Export Error:", err);
        throw err;
    } finally {
        if (typeof stallCheckInterval !== 'undefined') clearInterval(stallCheckInterval);
        if (onStatusChange) onStatusChange("Liberando recursos de hardware...");
        try {
            if (vEnc && vEnc.state !== 'closed') vEnc.close();
        } catch (e) { console.warn("Error closing vEnc:", e); }
        try {
            if (aEnc && aEnc.state !== 'closed') aEnc.close();
        } catch (e) { console.warn("Error closing aEnc:", e); }

        muxer.finalize();
    }

    return {
        blob: new Blob([target.buffer], { type: 'video/mp4' }),
        thumbnail: thumbnailDataUrl
    };
}
