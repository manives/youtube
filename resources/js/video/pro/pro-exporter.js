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
    fps = 30,
    bitrate = 15000000,
    onProgress
}) {
    if (!audioBuffer || images.length === 0) throw new Error("Missing assets for export");

    const duration = audioBuffer.duration;
    const totalFrames = Math.floor(duration * fps);

    const target = new Mp4Muxer.ArrayBufferTarget();
    const muxer = new Mp4Muxer.Muxer({
        target,
        video: { codec: 'avc', width: canvas.width, height: canvas.height, frameRate: fps },
        audio: { codec: 'aac', sampleRate: audioBuffer.sampleRate, numberOfChannels: audioBuffer.numberOfChannels },
        fastStart: 'in-memory'
    });

    const vEnc = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: e => console.error("VideoEncoder Error:", e)
    });
    vEnc.configure({
        codec: 'avc1.640033',
        width: canvas.width,
        height: canvas.height,
        bitrate,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware'
    });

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

    // 1. Encode Video Frames
    for (let i = 0; i < totalFrames; i++) {
        const time = i / fps;
        renderFrame(canvas.getContext('2d'), canvas, time, images, duration, textData);

        const frame = new VideoFrame(canvas, {
            timestamp: (i * 1000000) / fps,
            duration: 1000000 / fps
        });

        vEnc.encode(frame, { keyFrame: i % 60 === 0 });
        frame.close();

        if (vEnc.encodeQueueSize > 30) {
            await new Promise(r => setTimeout(r, 0));
        }

        if (i % 10 === 0 && onProgress) {
            onProgress(Math.round((i / totalFrames) * 90));
        }
    }

    await vEnc.flush();

    // 2. Encode Audio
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
            timestamp: (offset * 1000000) / audioBuffer.sampleRate,
            data
        });
        aEnc.encode(ad);
        ad.close();
    }

    await aEnc.flush();

    vEnc.close();
    aEnc.close();
    muxer.finalize();

    return new Blob([target.buffer], { type: 'video/mp4' });
}
