/**
 * RENDER ENGINE MUXER — HIGH PERFORMANCE DETERMINISTIC EXPORT
 * 
 * v1.349 — THREAD STABILITY + AGGRESSIVE YIELD
 * Optimized for Mac thread stability. Prevents main thread starvation on long videos.
 */
export async function exportVideoWithMuxer({
    canvas,
    audioBuffer,
    duration,
    fps = 30,
    bitrate = 50_000_000,
    renderFrameFn,
    checkCancelled,
    onProgress
}) {
    const totalFrames = Math.floor(duration * fps);
    let encoderError = null;

    const Mp4Muxer = window.Mp4Muxer;
    if (!Mp4Muxer) throw new Error('Mp4Muxer not loaded.');

    const updateLog = (msg, progress) => {
        if (checkCancelled && checkCancelled()) throw new Error('CANCELLED');
        if (onProgress) onProgress(progress, msg);
    };

    // 1. Setup Muxer (1:1 Parity)
    const target = new Mp4Muxer.ArrayBufferTarget();
    const muxer = new Mp4Muxer.Muxer({
        target,
        video: { codec: 'avc', width: canvas.width, height: canvas.height, frameRate: fps },
        audio: audioBuffer ? {
            codec: 'aac',
            sampleRate: audioBuffer.sampleRate,
            numberOfChannels: audioBuffer.numberOfChannels
        } : undefined,
        fastStart: 'in-memory'
    });

    // 2. Setup Video Encoder (Stable Fallback)
    const videoEncoder = new VideoEncoder({
        output: (chunk, metadata) => {
            try {
                muxer.addVideoChunk(chunk, metadata);
            } catch (err) {
                console.error('[Engine-Diag] Error adding video chunk!', err);
                encoderError = err;
            }
        },
        error: (e) => {
            console.error('[Engine-Diag] VideoEncoder Async Error!', e);
            encoderError = e;
        }
    });

    videoEncoder.configure({
        codec: 'avc1.640033', // v1.349: High Profile 5.1 (Hardware Accelerated on Mac)
        width: canvas.width,
        height: canvas.height,
        bitrate: bitrate,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware'
    });

    // 3. Video Loop (Exact test-muxer Parity)
    console.log('[Engine-Diag] Starting Video Phase (v1.365 RAW PARITY)...');
    for (let i = 0; i < totalFrames; i++) {
        await renderFrameFn(i / fps);

        const frame = new VideoFrame(canvas, { timestamp: (i * 1_000_000) / fps, duration: 1_000_000 / fps });

        if (encoderError) throw encoderError;
        videoEncoder.encode(frame, { keyFrame: i % 60 === 0 });
        frame.close();

        // Exact test-muxer backpressure
        if (videoEncoder.encodeQueueSize > 30) {
            await new Promise(resolve => setTimeout(resolve, 0));
        }

        // Exact test-muxer UI log
        if (i % 30 === 0) {
            updateLog(`Renderizando Vídeo... ${(i / totalFrames * 100).toFixed(0)}%`, i / totalFrames);
        }
    }

    console.log('[Engine-Diag] Flushing Video...');
    await videoEncoder.flush();
    videoEncoder.close();

    // 4. Audio Loop (Managed Flow)
    if (audioBuffer) {
        console.log('[Engine-Diag] Starting Audio Phase...');
        const audioEncoder = new AudioEncoder({
            output: (chunk, metadata) => muxer.addAudioChunk(chunk, metadata),
            error: (e) => console.error(e)
        });
        audioEncoder.configure({
            codec: 'mp4a.40.2',
            sampleRate: audioBuffer.sampleRate,
            numberOfChannels: audioBuffer.numberOfChannels,
            bitrate: 128_000
        });

        const sampleSize = 1024;
        for (let offset = 0; offset < audioBuffer.length; offset += sampleSize) {
            const length = Math.min(sampleSize, audioBuffer.length - offset);
            const data = new Float32Array(length * audioBuffer.numberOfChannels);
            for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
                const chData = audioBuffer.getChannelData(c);
                for (let s = 0; s < length; s++) {
                    data[s * audioBuffer.numberOfChannels + c] = chData[offset + s];
                }
            }
            const ad = new AudioData({
                format: 'f32',
                sampleRate: audioBuffer.sampleRate,
                numberOfFrames: length,
                numberOfChannels: audioBuffer.numberOfChannels,
                timestamp: (offset * 1_000_000) / audioBuffer.sampleRate,
                data
            });
            audioEncoder.encode(ad);
            ad.close();

            if (audioEncoder.encodeQueueSize > 50) {
                await new Promise(r => setTimeout(r, 0));
            }

            if (offset % (sampleSize * 100) === 0) {
                const p = 0.90 + (offset / audioBuffer.length) * 0.09;
                updateLog(`Processando Áudio... ${((offset / audioBuffer.length) * 100).toFixed(0)}%`, p);
            }
        }
        await audioEncoder.flush();
        audioEncoder.close();
    }

    // 5. Finalization
    console.log('[Engine-Diag] Finalizing Engine...');
    muxer.finalize();
    const { buffer } = target;
    console.log('[Engine-Diag] Export Complete! Size:', (buffer.byteLength / 1024 / 1024).toFixed(2), 'MB');

    return new Blob([buffer], { type: 'video/mp4' });
}
