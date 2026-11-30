/**
 * LITERAL TEST-MUXER ENCAPSULATION
 * v1.369 — DRAIN VIA DEQUEUE EVENT, THEN FLUSH
 * 
 * The flush() call hangs on macOS when the encoder queue has many frames.
 * Solution: send all frames fast (like test-muxer), then wait for the queue
 * to drain to 0 via the 'dequeue' event, THEN call flush() with empty queue.
 * flush() with empty queue resolves instantly.
 */
export async function exportLiteral({
    canvas,
    audioBuffer,
    images,
    imageStartTimes,
    imageDurations,
    onProgress
}) {
    console.log("[Engine-Diag] Start literal export v1.369 (Drain-then-Flush).");
    const ctx = canvas.getContext('2d', { alpha: false });
    const Mp4Muxer = window.Mp4Muxer;
    if (!Mp4Muxer) throw new Error('Mp4Muxer not loaded.');

    const TRANSITION_DUR = 1.0;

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

    // Wait for encoder queue to reach 0 using dequeue events
    function drainViaDequeue(encoder) {
        return new Promise((resolve) => {
            function check() {
                if (encoder.encodeQueueSize === 0) {
                    resolve();
                    return;
                }
                encoder.addEventListener('dequeue', check, { once: true });
            }
            check();
        });
    }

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

    // EXACT COPY of test-muxer config
    const videoEncoder = new VideoEncoder({
        output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
        error: (e) => console.error("[Engine-Diag] Video Error:", e)
    });
    videoEncoder.configure({
        codec: 'avc1.4d002a',
        width: canvas.width,
        height: canvas.height,
        bitrate: 50_000_000,
        framerate: fps
    });

    const audioEncoder = new AudioEncoder({
        output: (chunk, metadata) => muxer.addAudioChunk(chunk, metadata),
        error: (e) => console.error("[Engine-Diag] Audio Error:", e)
    });
    audioEncoder.configure({
        codec: 'mp4a.40.2',
        sampleRate: audioBuffer.sampleRate,
        numberOfChannels: audioBuffer.numberOfChannels,
        bitrate: 128_000
    });

    // STEP 1: Send all frames fast (like test-muxer) — ~1.8s for 118s video
    console.log("[Engine-Diag] Video Pass. Total Frames:", totalFrames);
    for (let i = 0; i < totalFrames; i++) {
        renderFrame(i / fps);
        const bitmap = await createImageBitmap(canvas);
        const frame = new VideoFrame(bitmap, {
            timestamp: (i * 1_000_000) / fps,
            duration: 1_000_000 / fps
        });
        videoEncoder.encode(frame, { keyFrame: i % 60 === 0 });
        frame.close();
        bitmap.close();
        if (i % 20 === 0) {
            if (onProgress) onProgress(i / totalFrames, `Renderizando Vídeo: ${Math.round((i / totalFrames) * 100)}%`);
        }
    }

    // STEP 2: Wait for queue to drain to 0 via dequeue events (no flush yet)
    console.log("[Engine-Diag] Video Loop Done. Queue:", videoEncoder.encodeQueueSize, "Draining via dequeue...");
    if (onProgress) onProgress(0.99, 'Finalizando encoding...');
    await drainViaDequeue(videoEncoder);
    console.log("[Engine-Diag] Queue drained to 0. Now flushing (should be instant)...");

    // STEP 3: flush() with empty queue — resolves instantly
    await videoEncoder.flush();
    console.log("[Engine-Diag] Video Flush Done.");

    // Audio Pass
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
    }

    await audioEncoder.flush();
    console.log("[Engine-Diag] Audio Flush Done.");

    muxer.finalize();
    console.log("[Engine-Diag] Finalized. Returning blob.");

    const { buffer } = target;
    return new Blob([buffer], { type: 'video/mp4' });
}
