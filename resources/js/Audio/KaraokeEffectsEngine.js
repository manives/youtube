/**
 * KaraokeEffectsEngine.js
 * 
 * Motor de Efeitos Vocais em Tempo Real, Monitoramento e Mixagem Offline para Karaokê.
 * - Suporta Reverb convolutivo procedural (sem necessidade de arquivos de áudio externos).
 * - Suporta Delay estéreo com feedback controlado e atenuação natural.
 * - Monitoramento ao vivo da voz com efeitos aplicados diretamente nos fones de ouvido.
 * - Gravação da voz limpa do microfone para pós-parametrização flexível.
 * - Renderização offline com OfflineAudioContext para o botão "Download Mix".
 */

import { SoundTouch } from 'soundtouchjs';

export const VOICE_PRESETS = {
    seco: { label: 'Seco', reverb: 0, delay: 0 },
    estudio: { label: 'Estúdio', reverb: 20, delay: 15 },
    ambiente: { label: 'Ambiente', reverb: 40, delay: 25 },
    show: { label: 'Show', reverb: 65, delay: 40 },
};

/**
 * Gera proceduralmente um buffer de resposta ao impulso (Impulse Response) para reverb natural.
 */
function createReverbImpulse(audioCtx, duration = 2.2, decay = 2.5) {
    const sampleRate = audioCtx.sampleRate || 44100;
    const length = Math.floor(sampleRate * duration);
    const impulse = audioCtx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
        const t = i / length;
        const envelope = Math.pow(1 - t, decay);
        left[i] = (Math.random() * 2 - 1) * envelope;
        right[i] = (Math.random() * 2 - 1) * envelope;
    }
    return impulse;
}

/**
 * Converte um AudioBuffer para um arquivo WAV estéreo 16-bit PCM.
 */
export function audioBufferToWav(buffer) {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;
    const length = buffer.length;
    const dataSize = length * blockAlign;
    const headerSize = 44;
    const totalSize = headerSize + dataSize;
    const arrayBuffer = new ArrayBuffer(totalSize);
    const view = new DataView(arrayBuffer);

    function writeString(offset, string) {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    }

    // RIFF chunk descriptor
    writeString(0, 'RIFF');
    view.setUint32(4, totalSize - 8, true);
    writeString(8, 'WAVE');

    // fmt sub-chunk
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, format, true); // AudioFormat
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);

    // data sub-chunk
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    // Interleave samples
    const channels = [];
    for (let i = 0; i < numChannels; i++) {
        channels.push(buffer.getChannelData(i));
    }

    let offset = 44;
    for (let i = 0; i < length; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
            let sample = channels[ch][i];
            sample = Math.max(-1, Math.min(1, sample));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
            offset += 2;
        }
    }

    return new Blob([arrayBuffer], { type: 'audio/wav' });
}

class KaraokeEffectsEngine {
    constructor() {
        this.audioCtx = null;
        this.stream = null;
        this.sourceNode = null;
        this.vocalGain = null;
        this.delayNode = null;
        this.delayFeedback = null;
        this.delayWetGain = null;
        this.reverbConvolver = null;
        this.reverbWetGain = null;
        this.monitorMasterGain = null;
        this.analyserNode = null;

        // Nós para a Prévia de Mixagem (Voz gravada + efeitos)
        this.previewSourceNode = null;
        this.previewVocalGain = null;
        this.previewDelayNode = null;
        this.previewDelayFeedback = null;
        this.previewDelayWetGain = null;
        this.previewReverbConvolver = null;
        this.previewReverbWetGain = null;
        this.previewMasterGain = null;

        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.isRecording = false;

        this.currentSettings = {
            voicePreset: 'estudio',
            reverb: 20,
            delay: 15,
            voiceVolume: 80,
            playbackVolume: 70,
            monitorVoice: false,
        };
    }

    /**
     * Inicializa ou reativa o AudioContext
     */
    getAudioContext() {
        if (!this.audioCtx || this.audioCtx.state === 'closed') {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.audioCtx = new AudioCtx();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
        }
        return this.audioCtx;
    }

    /**
     * Conecta o stream do microfone e configura a cadeia de efeitos vocais em tempo real.
     */
    connectStream(stream, initialSettings = {}) {
        this.currentSettings = { ...this.currentSettings, ...initialSettings };
        this.stream = stream;
        const ctx = this.getAudioContext();

        // Desconectar nós anteriores se existirem
        this.disconnectNodes();

        try {
            this.sourceNode = ctx.createMediaStreamSource(stream);

            // 1. Ganho de voz (Vocal Gain)
            this.vocalGain = ctx.createGain();
            this.vocalGain.gain.value = (this.currentSettings.voiceVolume / 100) * 1.3;

            // 2. Delay & Feedback
            this.delayNode = ctx.createDelay(1.5);
            this.delayFeedback = ctx.createGain();
            this.delayWetGain = ctx.createGain();

            const dSec = 0.05 + (this.currentSettings.delay / 100) * 0.35;
            this.delayNode.delayTime.value = dSec;
            this.delayFeedback.gain.value = (this.currentSettings.delay / 100) * 0.42;
            this.delayWetGain.gain.value = (this.currentSettings.delay / 100) * 0.55;

            // Loop de Feedback do Delay
            this.sourceNode.connect(this.delayNode);
            this.delayNode.connect(this.delayFeedback);
            this.delayFeedback.connect(this.delayNode);
            this.delayNode.connect(this.delayWetGain);

            // 3. Convolver (Reverb com impulso natural)
            this.reverbConvolver = ctx.createConvolver();
            this.reverbConvolver.buffer = createReverbImpulse(ctx, 2.2, 2.5);
            this.reverbWetGain = ctx.createGain();
            this.reverbWetGain.gain.value = (this.currentSettings.reverb / 100) * 0.70;

            this.sourceNode.connect(this.reverbConvolver);
            this.reverbConvolver.connect(this.reverbWetGain);

            // 4. Ganho Mestre de Monitoramento
            this.monitorMasterGain = ctx.createGain();
            this.monitorMasterGain.gain.value = this.currentSettings.monitorVoice ? 1.0 : 0.0;

            // Enviar caminho seco (Dry)
            this.sourceNode.connect(this.vocalGain);
            this.vocalGain.connect(this.monitorMasterGain);

            // Enviar caminhos molhados (Wet)
            this.delayWetGain.connect(this.monitorMasterGain);
            this.reverbWetGain.connect(this.monitorMasterGain);

            // Conectar aos alto-falantes / fones
            this.monitorMasterGain.connect(ctx.destination);

            return true;
        } catch (err) {
            console.error('[KaraokeEffectsEngine] Erro ao conectar stream de áudio:', err);
            return false;
        }
    }

    /**
     * Atualiza os parâmetros de efeitos em tempo real
     */
    updateSettings(newSettings = {}) {
        this.currentSettings = { ...this.currentSettings, ...newSettings };
        const ctx = this.audioCtx;
        if (!ctx) return;

        const now = ctx.currentTime;

        // ─── Atualização dos nós do Microfone (Monitoramento ao vivo) ───
        if (this.monitorMasterGain) {
            const targetVal = this.currentSettings.monitorVoice ? 1.0 : 0.0;
            this.monitorMasterGain.gain.setTargetAtTime(targetVal, now, 0.03);
        }

        // Volume da Voz (Live Mic)
        if (this.vocalGain) {
            const voiceVal = ((this.currentSettings.voiceVolume ?? 80) / 100) * 1.3;
            this.vocalGain.gain.setTargetAtTime(voiceVal, now, 0.03);
        }

        // Reverb (Live Mic)
        if (this.reverbWetGain) {
            const revVal = ((this.currentSettings.reverb ?? 20) / 100) * 0.70;
            this.reverbWetGain.gain.setTargetAtTime(revVal, now, 0.03);
        }

        // Delay (Live Mic)
        if (this.delayNode && this.delayFeedback && this.delayWetGain) {
            const dSec = 0.05 + ((this.currentSettings.delay ?? 15) / 100) * 0.35;
            const fbVal = ((this.currentSettings.delay ?? 15) / 100) * 0.42;
            const wetVal = ((this.currentSettings.delay ?? 15) / 100) * 0.55;

            this.delayNode.delayTime.setTargetAtTime(dSec, now, 0.03);
            this.delayFeedback.gain.setTargetAtTime(fbVal, now, 0.03);
            this.delayWetGain.gain.setTargetAtTime(wetVal, now, 0.03);
        }

        // ─── Atualização dos nós da Prévia da Mixagem (Mixagem Corrente) ───
        if (this.previewVocalGain) {
            const voiceVal = ((this.currentSettings.voiceVolume ?? 80) / 100) * 1.3;
            this.previewVocalGain.gain.setTargetAtTime(voiceVal, now, 0.03);
        }

        if (this.previewReverbWetGain) {
            const revVal = ((this.currentSettings.reverb ?? 20) / 100) * 0.75;
            this.previewReverbWetGain.gain.setTargetAtTime(revVal, now, 0.03);
        }

        if (this.previewDelayNode && this.previewDelayFeedback && this.previewDelayWetGain) {
            const delayVal = ((this.currentSettings.delay ?? 15) / 100);
            const dSec = 0.05 + delayVal * 0.35;
            const fbVal = delayVal * 0.45;
            const wetVal = delayVal * 0.60;

            this.previewDelayNode.delayTime.setTargetAtTime(dSec, now, 0.03);
            this.previewDelayFeedback.gain.setTargetAtTime(fbVal, now, 0.03);
            this.previewDelayWetGain.gain.setTargetAtTime(wetVal, now, 0.03);
        }
    }

    /**
     * Inicia a gravação da voz pura (dry) a partir do microfone
     */
    startVoiceRecording(stream) {
        this.recordedChunks = [];
        const recordStream = stream || this.stream;
        if (!recordStream) {
            console.warn('[KaraokeEffectsEngine] Nenhum stream para gravação.');
            return false;
        }

        try {
            const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : (MediaRecorder.isTypeSupported('audio/webm')
                    ? 'audio/webm'
                    : (MediaRecorder.isTypeSupported('audio/mp4')
                        ? 'audio/mp4'
                        : ''));

            const options = mimeType ? { mimeType } : {};
            this.mediaRecorder = new MediaRecorder(recordStream, options);

            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    this.recordedChunks.push(e.data);
                }
            };

            this.mediaRecorder.start(200); // Fatias de 200ms
            this.isRecording = true;
            return true;
        } catch (err) {
            console.error('[KaraokeEffectsEngine] Falha ao iniciar MediaRecorder:', err);
            this.isRecording = false;
            return false;
        }
    }

    /**
     * Para a gravação e retorna o Blob final de áudio gravado
     */
    stopVoiceRecording() {
        return new Promise((resolve) => {
            if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
                this.isRecording = false;
                const blob = this.recordedChunks.length > 0 
                    ? new Blob(this.recordedChunks, { type: this.mediaRecorder?.mimeType || 'audio/webm' }) 
                    : null;
                resolve(blob);
                return;
            }

            this.mediaRecorder.onstop = () => {
                this.isRecording = false;
                const type = this.mediaRecorder?.mimeType || 'audio/webm';
                const blob = new Blob(this.recordedChunks, { type });
                resolve(blob);
            };

            try {
                this.mediaRecorder.stop();
            } catch (err) {
                console.warn('[KaraokeEffectsEngine] Erro ao parar gravação:', err);
                resolve(null);
            }
        });
    }

    /**
     * Interrompe o monitoramento da voz
     */
    stopMonitoring() {
        this.currentSettings.monitorVoice = false;
        if (this.monitorMasterGain && this.audioCtx && this.audioCtx.state !== 'closed') {
            try {
                this.monitorMasterGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
            } catch (_) {}
        }
        this.disconnectNodes();
    }

    /**
     * Desconecta os nós do grafo de monitoramento
     */
    disconnectNodes() {
        try {
            if (this.sourceNode) this.sourceNode.disconnect();
            if (this.vocalGain) this.vocalGain.disconnect();
            if (this.delayNode) this.delayNode.disconnect();
            if (this.delayFeedback) this.delayFeedback.disconnect();
            if (this.delayWetGain) this.delayWetGain.disconnect();
            if (this.reverbConvolver) this.reverbConvolver.disconnect();
            if (this.reverbWetGain) this.reverbWetGain.disconnect();
            if (this.monitorMasterGain) this.monitorMasterGain.disconnect();
        } catch (e) {}
    }

    /**
     * Conecta o elemento HTML5 Audio da gravação de voz na cadeia de efeitos em tempo real (Reverb, Delay, Volume).
     */
    connectVoicePreview(audioEl, initialSettings = {}) {
        if (!audioEl) return false;
        this.currentSettings = { ...this.currentSettings, ...initialSettings };
        const ctx = this.getAudioContext();

        try {
            if (ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }

            if (!audioEl.crossOrigin && !audioEl.src?.startsWith('blob:')) {
                try {
                    audioEl.crossOrigin = 'anonymous';
                } catch (_) {}
            }

            // Garante volume máximo no elemento para controle total pelo GainNode do Web Audio
            try {
                audioEl.volume = 1.0;
                audioEl.muted = false;
            } catch (_) {}

            // Garante MediaElementSourceNode singleton por elemento de áudio
            if (audioEl._voiceFxSourceNode) {
                this.previewSourceNode = audioEl._voiceFxSourceNode;
            } else {
                this.previewSourceNode = ctx.createMediaElementSource(audioEl);
                audioEl._voiceFxSourceNode = this.previewSourceNode;
            }

            // Desconecta nós de prévia anteriores se existirem
            this.disconnectPreviewNodes();

            // 1. Ganho de voz (Vocal Gain)
            this.previewVocalGain = ctx.createGain();
            const voiceVal = ((this.currentSettings.voiceVolume ?? 80) / 100) * 1.3;
            this.previewVocalGain.gain.value = voiceVal;

            // 2. Delay & Feedback
            this.previewDelayNode = ctx.createDelay(1.5);
            this.previewDelayFeedback = ctx.createGain();
            this.previewDelayWetGain = ctx.createGain();

            const delayVal = ((this.currentSettings.delay ?? 15) / 100);
            const dSec = 0.05 + delayVal * 0.35;
            this.previewDelayNode.delayTime.value = dSec;
            this.previewDelayFeedback.gain.value = delayVal * 0.45;
            this.previewDelayWetGain.gain.value = delayVal * 0.60;

            // Roteamento do Delay a partir de previewVocalGain
            this.previewVocalGain.connect(this.previewDelayNode);
            this.previewDelayNode.connect(this.previewDelayFeedback);
            this.previewDelayFeedback.connect(this.previewDelayNode);
            this.previewDelayNode.connect(this.previewDelayWetGain);

            // 3. Reverb Convolver com impulso procedural estéreo
            this.previewReverbConvolver = ctx.createConvolver();
            this.previewReverbConvolver.buffer = createReverbImpulse(ctx, 2.2, 2.5);
            this.previewReverbWetGain = ctx.createGain();
            const reverbVal = ((this.currentSettings.reverb ?? 20) / 100);
            this.previewReverbWetGain.gain.value = reverbVal * 0.75;

            // Roteamento do Reverb a partir de previewVocalGain
            this.previewVocalGain.connect(this.previewReverbConvolver);
            this.previewReverbConvolver.connect(this.previewReverbWetGain);

            // 4. Ganho Mestre da Prévia
            this.previewMasterGain = ctx.createGain();
            this.previewMasterGain.gain.value = 1.0;

            // Conectar Dry (fonte -> vocalGain -> master)
            this.previewSourceNode.connect(this.previewVocalGain);
            this.previewVocalGain.connect(this.previewMasterGain);

            // Conectar Wet (Reverb + Delay)
            this.previewDelayWetGain.connect(this.previewMasterGain);
            this.previewReverbWetGain.connect(this.previewMasterGain);

            // Conectar ao destination (alto-falantes)
            this.previewMasterGain.connect(ctx.destination);

            return true;
        } catch (err) {
            console.warn('[KaraokeEffectsEngine] Erro ao conectar áudio da voz ao Web Audio FX:', err);
            return false;
        }
    }

    /**
     * Desconecta os nós da cadeia de efeitos de prévia
     */
    disconnectPreviewNodes() {
        try { if (this.previewVocalGain) this.previewVocalGain.disconnect(); } catch (_) {}
        try { if (this.previewDelayNode) this.previewDelayNode.disconnect(); } catch (_) {}
        try { if (this.previewDelayFeedback) this.previewDelayFeedback.disconnect(); } catch (_) {}
        try { if (this.previewDelayWetGain) this.previewDelayWetGain.disconnect(); } catch (_) {}
        try { if (this.previewReverbConvolver) this.previewReverbConvolver.disconnect(); } catch (_) {}
        try { if (this.previewReverbWetGain) this.previewReverbWetGain.disconnect(); } catch (_) {}
        try { if (this.previewMasterGain) this.previewMasterGain.disconnect(); } catch (_) {}
    }

    /**
     * Para a prévia da voz e desconecta os nós
     */
    stopVoicePreview() {
        this.disconnectPreviewNodes();
    }

    /**
     * Destrói e limpa os recursos
     */
    destroy() {
        this.disconnectNodes();
        this.disconnectPreviewNodes();
        if (this.audioCtx && this.audioCtx.state !== 'closed') {
            this.audioCtx.close().catch(() => {});
        }
        this.audioCtx = null;
        this.stream = null;
        this.isRecording = false;
    }

    /**
     * Aplica transposição de pitch offline no buffer usando SoundTouch WSOLA
     */
    pitchShiftBufferOffline(buffer, semitones, offlineCtx = null) {
        if (!semitones || semitones === 0) return buffer;
        try {
            const soundtouch = new SoundTouch();
            const sampleRate = buffer.sampleRate || 44100;
            if (soundtouch.stretch && typeof soundtouch.stretch.setParameters === 'function') {
                soundtouch.stretch.setParameters(sampleRate, 0, 0, 0);
            }
            soundtouch.pitchSemitones = semitones;
            soundtouch.tempo = 1.0;

            const numChannels = buffer.numberOfChannels;
            const length = buffer.length;
            const channel0 = buffer.getChannelData(0);
            const channel1 = numChannels > 1 ? buffer.getChannelData(1) : channel0;

            const CHUNK_SIZE = 4096;
            const interleaved = new Float32Array(CHUNK_SIZE * 2);
            const outInterleaved = new Float32Array(CHUNK_SIZE * 2);

            const outLeft = [];
            const outRight = [];

            let offset = 0;
            while (offset < length) {
                const currentChunk = Math.min(CHUNK_SIZE, length - offset);
                for (let i = 0; i < currentChunk; i++) {
                    interleaved[i * 2] = channel0[offset + i];
                    interleaved[i * 2 + 1] = channel1[offset + i];
                }
                soundtouch.inputBuffer.putSamples(interleaved, 0, currentChunk);
                soundtouch.process();

                while (soundtouch.outputBuffer.frameCount >= CHUNK_SIZE) {
                    soundtouch.outputBuffer.receiveSamples(outInterleaved, CHUNK_SIZE);
                    for (let i = 0; i < CHUNK_SIZE; i++) {
                        outLeft.push(outInterleaved[i * 2]);
                        outRight.push(outInterleaved[i * 2 + 1]);
                    }
                }
                offset += currentChunk;
            }

            // Flush stretch pipeline with a silence chunk
            const silenceChunk = new Float32Array(CHUNK_SIZE * 2);
            soundtouch.inputBuffer.putSamples(silenceChunk, 0, CHUNK_SIZE);
            soundtouch.process();

            while (soundtouch.outputBuffer.frameCount > 0) {
                const framesToRead = Math.min(CHUNK_SIZE, soundtouch.outputBuffer.frameCount);
                soundtouch.outputBuffer.receiveSamples(outInterleaved, framesToRead);
                for (let i = 0; i < framesToRead; i++) {
                    outLeft.push(outInterleaved[i * 2]);
                    outRight.push(outInterleaved[i * 2 + 1]);
                }
            }

            if (outLeft.length === 0) return buffer;

            let targetCtx = offlineCtx;
            let createdOwnCtx = false;
            if (!targetCtx) {
                targetCtx = new (window.AudioContext || window.webkitAudioContext)();
                createdOwnCtx = true;
            }

            const newBuffer = targetCtx.createBuffer(2, outLeft.length, sampleRate);
            newBuffer.getChannelData(0).set(new Float32Array(outLeft));
            newBuffer.getChannelData(1).set(new Float32Array(outRight));

            if (createdOwnCtx) {
                targetCtx.close().catch(() => {});
            }

            return newBuffer;
        } catch (e) {
            console.warn('[KaraokeEffectsEngine] Falha ao aplicar pitch shifting offline:', e);
            return buffer;
        }
    }

    /**
     * RENDERIZAÇÃO OFFLINE E DOWNLOAD DA MIXAGEM (Download Mix)
     * Combina o áudio do playback com a voz gravada e os efeitos aplicados.
     */
    async renderAndDownloadMix({
        playbackUrl,
        voiceBlobOrUrl,
        voiceSource: voiceInputSource,
        settings = {},
        voiceVolume,
        playbackVolume,
        reverb,
        delay,
        playbackSpeed,
        pitchSemitones,
        syncOffsetMs = 0,
        trackTitle = 'Minha_Musica',
        outputFilename,
        onProgress = () => {}
    }) {
        const effectiveVoice = voiceBlobOrUrl || voiceInputSource;
        if (!playbackUrl || !effectiveVoice) {
            throw new Error('Playback e áudio de voz são obrigatórios para exportar a mixagem.');
        }

        onProgress({ stage: 'loading', message: 'Carregando arquivos de áudio...' });

        // 1. Carregar e decodificar os buffers de áudio
        const decodeCtx = new (window.AudioContext || window.webkitAudioContext)();

        async function fetchAndDecode(target, label = 'áudio') {
            let arrayBuf;
            try {
                if (target instanceof Blob) {
                    arrayBuf = await target.arrayBuffer();
                } else if (typeof target === 'string') {
                    const res = await fetch(target);
                    if (!res.ok) {
                        throw new Error(`Falha HTTP (${res.status}) ao carregar ${label}: ${target}`);
                    }
                    arrayBuf = await res.arrayBuffer();
                } else if (target instanceof ArrayBuffer) {
                    arrayBuf = target;
                } else {
                    throw new Error(`Formato de ${label} não suportado para mixagem.`);
                }
                return await decodeCtx.decodeAudioData(arrayBuf);
            } catch (decodeErr) {
                console.error(`[KaraokeEffectsEngine] Erro ao decodificar ${label}:`, decodeErr);
                throw new Error(`Falha ao decodificar ${label}: ${decodeErr.message || decodeErr}`);
            }
        }

        const [playbackBuffer, voiceBuffer] = await Promise.all([
            fetchAndDecode(playbackUrl, 'playback'),
            fetchAndDecode(effectiveVoice, 'voz')
        ]);

        decodeCtx.close().catch(() => {});

        onProgress({ stage: 'processing', message: 'Processando efeitos e mixagem...' });

        const currentConf = {
            ...this.currentSettings,
            ...settings,
            ...(voiceVolume !== undefined ? { voiceVolume } : {}),
            ...(playbackVolume !== undefined ? { playbackVolume } : {}),
            ...(reverb !== undefined ? { reverb } : {}),
            ...(delay !== undefined ? { delay } : {}),
            ...(playbackSpeed !== undefined ? { playbackSpeed } : {}),
            ...(pitchSemitones !== undefined ? { pitchSemitones } : {}),
            ...(syncOffsetMs !== undefined ? { syncOffsetMs } : {}),
        };

        // 2. Determinar taxa e duração considerando offset de sincronização
        const sampleRate = playbackBuffer.sampleRate || 44100;
        const syncOffsetMsVal = Number(currentConf.syncOffsetMs) || 0;
        const syncOffsetSec = syncOffsetMsVal / 1000;

        let totalDuration = playbackBuffer.duration || 0;
        if (syncOffsetSec >= 0) {
            totalDuration = Math.max(totalDuration, (voiceBuffer.duration || 0) + syncOffsetSec);
        } else {
            const trimmedVoiceDuration = Math.max(0, (voiceBuffer.duration || 0) - Math.abs(syncOffsetSec));
            totalDuration = Math.max(totalDuration, trimmedVoiceDuration);
        }
        const totalSamples = Math.max(1, Math.ceil(totalDuration * sampleRate));

        // 3. Criar o OfflineAudioContext
        const offlineCtx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(
            2,
            totalSamples,
            sampleRate
        );

        const voiceVol = ((currentConf.voiceVolume ?? 100) / 100) * 1.25;
        const playVol = ((currentConf.playbackVolume ?? 100) / 100);
        const reverbVal = ((currentConf.reverb ?? 0) / 100);
        const delayVal = ((currentConf.delay ?? 0) / 100);

        // 4. Processar pitch do playback caso esteja transposto
        let effectivePlaybackBuffer = playbackBuffer;
        const pitchShift = currentConf.pitchSemitones || 0;
        if (pitchShift !== 0) {
            try {
                effectivePlaybackBuffer = this.pitchShiftBufferOffline(playbackBuffer, pitchShift, offlineCtx);
            } catch (pitchErr) {
                console.warn('[KaraokeEffectsEngine] Falha ao transpor pitch do playback offline:', pitchErr);
                effectivePlaybackBuffer = playbackBuffer;
            }
        }

        // Conectar Playback
        const playSource = offlineCtx.createBufferSource();
        playSource.buffer = effectivePlaybackBuffer;
        const playGain = offlineCtx.createGain();
        playGain.gain.value = playVol;
        playSource.connect(playGain);
        playGain.connect(offlineCtx.destination);

        // 5. Conectar Voz
        const voiceNode = offlineCtx.createBufferSource();
        voiceNode.buffer = voiceBuffer;

        // Dry Voice
        const voiceGain = offlineCtx.createGain();
        voiceGain.gain.value = voiceVol;
        voiceNode.connect(voiceGain);
        voiceGain.connect(offlineCtx.destination);

        // Delay Effect (se configurado)
        if (delayVal > 0.02) {
            const offlineDelay = offlineCtx.createDelay(1.5);
            const offlineDelayFb = offlineCtx.createGain();
            const offlineDelayWet = offlineCtx.createGain();

            offlineDelay.delayTime.value = 0.05 + delayVal * 0.35;
            offlineDelayFb.gain.value = delayVal * 0.42;
            offlineDelayWet.gain.value = delayVal * 0.55 * voiceVol;

            voiceNode.connect(offlineDelay);
            offlineDelay.connect(offlineDelayFb);
            offlineDelayFb.connect(offlineDelay);
            offlineDelay.connect(offlineDelayWet);
            offlineDelayWet.connect(offlineCtx.destination);
        }

        // Reverb Effect (se configurado)
        if (reverbVal > 0.02) {
            const offlineReverb = offlineCtx.createConvolver();
            offlineReverb.buffer = createReverbImpulse(offlineCtx, 2.2, 2.5);
            const offlineReverbWet = offlineCtx.createGain();
            offlineReverbWet.gain.value = reverbVal * 0.70 * voiceVol;

            voiceNode.connect(offlineReverb);
            offlineReverb.connect(offlineReverbWet);
            offlineReverbWet.connect(offlineCtx.destination);
        }

        // 6. Iniciar fontes com sincronização de latência
        playSource.start(0);

        if (syncOffsetSec >= 0) {
            // Atrasar voz: a voz entra após syncOffsetSec segundos
            voiceNode.start(syncOffsetSec, 0);
        } else {
            // Adiantar voz: compensa o atraso da gravação lendo o buffer vocal adiantado
            const leadSec = Math.abs(syncOffsetSec);
            const safeOffset = Math.min(leadSec, Math.max(0, (voiceBuffer.duration || 1) - 0.05));
            voiceNode.start(0, safeOffset);
        }

        onProgress({ stage: 'rendering', message: 'Renderizando áudio final em alta definição...' });
        const renderedBuffer = await offlineCtx.startRendering();

        // 7. Codificar para WAV estéreo 16-bit
        onProgress({ stage: 'encoding', message: 'Gerando arquivo WAV...' });
        const wavBlob = audioBufferToWav(renderedBuffer);

        // 8. Disparar o download no navegador
        const sanitizedTitle = (trackTitle || 'Minha_Musica').replace(/[^a-zA-Z0-9_-]/g, '_');
        const fileName = outputFilename || `${sanitizedTitle}_Mixagem_Karaoke.wav`;

        const downloadUrl = URL.createObjectURL(wavBlob);
        const anchor = document.createElement('a');
        anchor.href = downloadUrl;
        anchor.download = fileName;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);

        setTimeout(() => URL.revokeObjectURL(downloadUrl), 8000);

        onProgress({ stage: 'done', message: 'Download concluído!' });
        return { success: true, fileName, blob: wavBlob };
    }
}

// Singleton global
export const karaokeEffects = new KaraokeEffectsEngine();
export default karaokeEffects;
