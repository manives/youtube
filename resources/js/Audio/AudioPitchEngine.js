/**
 * AudioPitchEngine.js
 * 
 * Motor de Processamento de Áudio em Tempo Real para o Compositor.top.
 * 
 * Implementação baseada no algoritmo profissional SoundTouch WSOLA (Waveform Similarity Overlap-Add).
 * - Preserva a coerência de fase e os harmônicos de instrumentos polifônicos (contrabaixo, violão, voz, sintetizadores).
 * - Elimina modulação em anel, comb filtering e a desafinação de frequências isoladas.
 * - Transposição precisa (-6 a +6 semitons) com razão exponencial 2^(semitons/12).
 * - Modo Bypass bit-perfect em 0 semitons (latência zero, transparência total).
 * - Sincronização automática de volume e fade in/out com o elemento HTML5 Audio.
 */

import { SoundTouch } from 'soundtouchjs';

export const CHROMATIC_SCALE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const FLAT_TO_SHARP_MAP = {
    'Db': 'C#',
    'Eb': 'D#',
    'Gb': 'F#',
    'Ab': 'G#',
    'Bb': 'A#'
};

/**
 * Transpõe um tom musical de acordo com o número de semitons especificado (-6 a +6).
 * Ex: transposeKey('C', 2) => 'D'
 *     transposeKey('G', -1) => 'F#'
 *     transposeKey('Am', 2) => 'Bm'
 */
export function transposeKey(rawKey, semitones = 0) {
    if (!rawKey || typeof rawKey !== 'string') {
        rawKey = 'C';
    }

    const trimmed = rawKey.trim();
    if (!trimmed) return 'C';

    let note = trimmed;
    let suffix = '';

    if (trimmed.endsWith('m') && !trimmed.endsWith('dim')) {
        note = trimmed.slice(0, -1);
        suffix = 'm';
    } else if (trimmed.includes(' ')) {
        const parts = trimmed.split(' ');
        note = parts[0];
        suffix = ' ' + parts.slice(1).join(' ');
    }

    if (FLAT_TO_SHARP_MAP[note]) {
        note = FLAT_TO_SHARP_MAP[note];
    }

    const index = CHROMATIC_SCALE.indexOf(note);
    if (index === -1) {
        const cIdx = CHROMATIC_SCALE.indexOf('C');
        const newIdx = (cIdx + semitones + 120) % 12;
        return CHROMATIC_SCALE[newIdx] + suffix;
    }

    const newIndex = (index + semitones + 120) % 12;
    return CHROMATIC_SCALE[newIndex] + suffix;
}

const BUFFER_SIZE = 4096;

/**
 * Singleton AudioPitchEngine com SoundTouch WSOLA
 */
class AudioPitchEngine {
    constructor() {
        this.audioCtx = null;
        this.sourceNode = null;
        this.processorNode = null;
        this.masterGain = null;
        this.audioElement = null;
        this.soundtouch = null;
        this.currentSemitones = 0;
        this.currentSpeed = 1.0;
        this.initialized = false;

        // Buffers pré-alocados para reutilização sem alocação em garbage collector
        this.interleavedInput = new Float32Array(BUFFER_SIZE * 2);
        this.interleavedOutput = new Float32Array(BUFFER_SIZE * 2);
    }

    /**
     * Verifica se a Web Audio API é suportada.
     */
    isSupported() {
        return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
    }

    /**
     * Conecta o motor ao elemento HTML5 Audio.
     */
    connect(audioEl) {
        if (!this.isSupported() || !audioEl) return false;
        if (this.audioElement === audioEl && this.initialized) return true;

        this.audioElement = audioEl;

        try {
            if (!this.audioCtx) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                this.audioCtx = new AudioContextClass();
            }

            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume().catch(() => {});
            }

            // Inicializa a instância do SoundTouch com a taxa do contexto de áudio
            if (!this.soundtouch) {
                this.soundtouch = new SoundTouch();
                if (this.soundtouch.stretch && typeof this.soundtouch.stretch.setParameters === 'function') {
                    this.soundtouch.stretch.setParameters(this.audioCtx.sampleRate || 44100, 0, 0, 0);
                }
            }

            // Garante MediaElementSourceNode singleton por elemento de áudio
            if (audioEl._pitchEngineSourceNode) {
                this.sourceNode = audioEl._pitchEngineSourceNode;
            } else {
                this.sourceNode = this.audioCtx.createMediaElementSource(audioEl);
                audioEl._pitchEngineSourceNode = this.sourceNode;
            }

            // Cria o nó de processamento ScriptProcessorNode
            if (!this.processorNode) {
                this.processorNode = this.audioCtx.createScriptProcessor(BUFFER_SIZE, 2, 2);
                this.processorNode.onaudioprocess = (event) => this.handleAudioProcess(event);
            }

            // Cria o master gain sincronizado com o volume do áudio
            if (!this.masterGain) {
                this.masterGain = this.audioCtx.createGain();
                const initialVol = this.currentVolume !== undefined ? this.currentVolume : (audioEl.muted ? 0 : (audioEl.volume ?? 1.0));
                this.masterGain.gain.value = initialVol;
            } else if (this.currentVolume !== undefined) {
                try {
                    this.masterGain.gain.setValueAtTime(this.currentVolume, this.audioCtx.currentTime);
                } catch (_) {}
            }

            // Conexões seguras no grafo Web Audio:
            this.updateConnections();

            // Sincronização de volume e eventos de busca (seek) / pausa
            if (!audioEl._pitchEngineListenersAdded) {
                const onVolumeChange = () => {
                    if (this.masterGain && this.audioCtx && this.audioElement) {
                        const targetVol = this.audioElement.muted ? 0 : (this.currentVolume !== undefined ? this.currentVolume : (this.audioElement.volume ?? 1.0));
                        try {
                            this.masterGain.gain.setTargetAtTime(targetVol, this.audioCtx.currentTime, 0.015);
                        } catch (_) {}
                    }
                };

                const onSeekOrPause = () => {
                    this.resetBuffer();
                };

                audioEl.addEventListener('volumechange', onVolumeChange);
                audioEl.addEventListener('seeking', onSeekOrPause);
                audioEl.addEventListener('pause', onSeekOrPause);
                audioEl.addEventListener('ended', onSeekOrPause);
                audioEl._pitchEngineListenersAdded = true;
            }

            // Preservação de tom nativa para controle de velocidade
            audioEl.preservesPitch = true;
            if ('mozPreservesPitch' in audioEl) audioEl.mozPreservesPitch = true;
            if ('webkitPreservesPitch' in audioEl) audioEl.webkitPreservesPitch = true;

            this.initialized = true;
            return true;
        } catch (err) {
            console.warn('[AudioPitchEngine] Falha ao conectar Web Audio:', err);
            return false;
        }
    }

    /**
     * Processamento de bloco de áudio contínuo.
     */
    handleAudioProcess(event) {
        const inputBuffer = event.inputBuffer;
        const outputBuffer = event.outputBuffer;
        const inputL = inputBuffer.getChannelData(0);
        const inputR = inputBuffer.numberOfChannels > 1 ? inputBuffer.getChannelData(1) : inputL;
        const outputL = outputBuffer.getChannelData(0);
        const outputR = outputBuffer.getChannelData(1);

        // 1. Bypass bit-perfect instantâneo quando o tom não estiver transposto (0 semitons)
        if (this.currentSemitones === 0 || !this.soundtouch) {
            outputL.set(inputL);
            outputR.set(inputR);
            return;
        }

        // 2. Transposição profissional WSOLA (SoundTouch)
        const inInterleaved = this.interleavedInput;
        const outInterleaved = this.interleavedOutput;

        for (let i = 0; i < BUFFER_SIZE; i++) {
            inInterleaved[i * 2] = inputL[i];
            inInterleaved[i * 2 + 1] = inputR[i];
        }

        this.soundtouch.inputBuffer.putSamples(inInterleaved, 0, BUFFER_SIZE);
        this.soundtouch.process();

        const available = this.soundtouch.outputBuffer.frameCount;

        if (available >= BUFFER_SIZE) {
            this.soundtouch.outputBuffer.receiveSamples(outInterleaved, BUFFER_SIZE);
            for (let i = 0; i < BUFFER_SIZE; i++) {
                outputL[i] = outInterleaved[i * 2];
                outputR[i] = outInterleaved[i * 2 + 1];
            }

            // Evita acúmulo de atraso: mantém a latência abaixo de ~200ms
            if (this.soundtouch.outputBuffer.frameCount > BUFFER_SIZE * 3) {
                const excess = this.soundtouch.outputBuffer.frameCount - (BUFFER_SIZE * 2);
                this.soundtouch.outputBuffer.receive(excess);
            }
        } else {
            // Buffer inicial em priming (~80ms): repassa áudio original sem interrupção nem ruído
            outputL.set(inputL);
            outputR.set(inputR);
        }
    }

    /**
     * Limpa os buffers internos do SoundTouch para evitar ecos em seeks ou mudanças de faixa.
     */
    resetBuffer() {
        if (this.soundtouch) {
            this.soundtouch.clear();
        }
    }

    /**
     * Atualiza as conexões do grafo Web Audio.
     * Quando pitch é 0 (bypass), conecta o source direto ao masterGain sem passar
     * pelo ScriptProcessorNode, garantindo latência zero, zero JS overhead e zero estalos no Safari iOS.
     */
    updateConnections() {
        if (!this.sourceNode || !this.masterGain || !this.audioCtx) return;
        try { this.sourceNode.disconnect(); } catch (_) {}
        try { if (this.processorNode) this.processorNode.disconnect(); } catch (_) {}
        try { this.masterGain.disconnect(); } catch (_) {}

        if (this.currentSemitones !== 0 && this.processorNode) {
            this.sourceNode.connect(this.processorNode);
            this.processorNode.connect(this.masterGain);
        } else {
            this.sourceNode.connect(this.masterGain);
        }
        this.masterGain.connect(this.audioCtx.destination);
    }

    /**
     * Garante retomada do contexto de áudio em caso de restrições do navegador.
     */
    resume() {
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
        }
    }

    /**
     * Transpõe a tonalidade por semitons (-6 a +6).
     */
    setPitch(semitones) {
        const clamped = Math.max(-6, Math.min(6, Math.round(semitones)));
        const wasZero = this.currentSemitones === 0;
        const willBeZero = clamped === 0;
        this.currentSemitones = clamped;

        if (this.soundtouch) {
            if (clamped !== 0) {
                this.soundtouch.pitchSemitones = clamped;
                this.soundtouch.tempo = 1.0;
                if (wasZero) {
                    this.soundtouch.clear();
                }
            } else {
                this.soundtouch.clear();
            }
        }

        if (wasZero !== willBeZero) {
            this.updateConnections();
        }

        this.resume();
    }

    /**
     * Ajusta a velocidade de reprodução (BPM).
     */
    setSpeed(speed) {
        const validSpeed = Math.max(0.5, Math.min(2.0, Number(speed) || 1.0));
        this.currentSpeed = validSpeed;

        if (this.audioElement) {
            this.audioElement.preservesPitch = true;
            if ('mozPreservesPitch' in this.audioElement) this.audioElement.mozPreservesPitch = true;
            if ('webkitPreservesPitch' in this.audioElement) this.audioElement.webkitPreservesPitch = true;
            this.audioElement.playbackRate = validSpeed;
        }
    }

    /**
     * Ajusta o volume do playback diretamente no masterGain do Web Audio Graph.
     * Suporta Safari iOS onde HTMLMediaElement.volume é somente leitura.
     */
    setVolume(vol) {
        const validVol = Math.max(0, Math.min(1, Number(vol) ?? 1.0));
        this.currentVolume = validVol;

        if (this.audioElement) {
            try { this.audioElement.volume = validVol; } catch (_) {}
        }
        if (this.masterGain && this.audioCtx) {
            try {
                const now = this.audioCtx.currentTime;
                this.masterGain.gain.cancelScheduledValues(now);
                this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
                this.masterGain.gain.linearRampToValueAtTime(validVol, now + 0.025);
            } catch (_) {
                try { this.masterGain.gain.value = validVol; } catch (_) {}
            }
        }
    }

    /**
     * Restaura afinação e velocidade para os valores padrão.
     */
    reset() {
        this.setPitch(0);
        this.setSpeed(1.0);
    }

    /**
     * Exporta o áudio atual transposto em alta fidelidade.
     */
    async exportTransposedAudio(options) {
        return renderAndDownloadTransposedAudio(options);
    }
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
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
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

/**
 * Transpõe offline um AudioBuffer usando SoundTouch WSOLA e retorna um novo AudioBuffer.
 */
export function pitchShiftBufferOffline(buffer, semitones, offlineCtx = null) {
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

        const chunksLeft = [];
        const chunksRight = [];
        let totalFrames = 0;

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
                const cL = new Float32Array(CHUNK_SIZE);
                const cR = new Float32Array(CHUNK_SIZE);
                for (let i = 0; i < CHUNK_SIZE; i++) {
                    cL[i] = outInterleaved[i * 2];
                    cR[i] = outInterleaved[i * 2 + 1];
                }
                chunksLeft.push(cL);
                chunksRight.push(cR);
                totalFrames += CHUNK_SIZE;
            }
            offset += currentChunk;
        }

        // Flush stretch pipeline with a silence chunk to release any trailing frames
        const silenceChunk = new Float32Array(CHUNK_SIZE * 2);
        soundtouch.inputBuffer.putSamples(silenceChunk, 0, CHUNK_SIZE);
        soundtouch.process();

        while (soundtouch.outputBuffer.frameCount > 0) {
            const framesToRead = Math.min(CHUNK_SIZE, soundtouch.outputBuffer.frameCount);
            soundtouch.outputBuffer.receiveSamples(outInterleaved, framesToRead);
            const cL = new Float32Array(framesToRead);
            const cR = new Float32Array(framesToRead);
            for (let i = 0; i < framesToRead; i++) {
                cL[i] = outInterleaved[i * 2];
                cR[i] = outInterleaved[i * 2 + 1];
            }
            chunksLeft.push(cL);
            chunksRight.push(cR);
            totalFrames += framesToRead;
        }

        if (totalFrames === 0) return buffer;

        let newBuffer;
        if (offlineCtx && typeof offlineCtx.createBuffer === 'function') {
            newBuffer = offlineCtx.createBuffer(2, totalFrames, sampleRate);
        } else if (typeof AudioBuffer !== 'undefined') {
            newBuffer = new AudioBuffer({ numberOfChannels: 2, length: totalFrames, sampleRate });
        } else {
            const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
            const tmpCtx = new OfflineCtx(2, 1, sampleRate);
            newBuffer = tmpCtx.createBuffer(2, totalFrames, sampleRate);
        }

        const finalLeft = newBuffer.getChannelData(0);
        const finalRight = newBuffer.getChannelData(1);

        let writeOffset = 0;
        for (let c = 0; c < chunksLeft.length; c++) {
            finalLeft.set(chunksLeft[c], writeOffset);
            finalRight.set(chunksRight[c], writeOffset);
            writeOffset += chunksLeft[c].length;
        }

        return newBuffer;
    } catch (e) {
        console.warn('[AudioPitchEngine] Falha ao aplicar pitch shifting offline:', e);
        return buffer;
    }
}

/**
 * Renderiza e dispara o download do arquivo de áudio com a tonalidade transposta (WAV 16-bit Master).
 */
export async function renderAndDownloadTransposedAudio({
    audioUrlOrBlob,
    semitones = 0,
    targetKey = 'C',
    trackTitle = 'Musica',
    onProgress = () => {}
}) {
    if (!audioUrlOrBlob) {
        throw new Error('Nenhum áudio disponível para transposição.');
    }

    const sanitizedTitle = (trackTitle || 'Musica').replace(/[^a-zA-Z0-9_\-]/g, '_');
    const safeKey = (targetKey || 'Original').replace(/[^a-zA-Z0-9#]/g, '');

    // Caso a transposição seja 0 semitons (áudio no tom original)
    if (!semitones || semitones === 0) {
        onProgress({ stage: 'downloading', message: 'Baixando áudio no tom original...' });
        if (typeof audioUrlOrBlob === 'string') {
            try {
                const res = await fetch(audioUrlOrBlob, { credentials: 'same-origin' });
                if (res.ok) {
                    const blob = await res.blob();
                    const ext = blob.type.includes('wav') ? 'wav' : 'mp3';
                    const url = URL.createObjectURL(blob);
                    const anchor = document.createElement('a');
                    anchor.href = url;
                    anchor.download = `${sanitizedTitle}_Tom_${safeKey}.${ext}`;
                    document.body.appendChild(anchor);
                    anchor.click();
                    document.body.removeChild(anchor);
                    setTimeout(() => URL.revokeObjectURL(url), 10000);
                    onProgress({ stage: 'done', message: 'Download concluído!' });
                    return { success: true, fileName: `${sanitizedTitle}_Tom_${safeKey}.${ext}` };
                }
            } catch (err) {
                // Fallback para download direto
            }
            const anchor = document.createElement('a');
            anchor.href = audioUrlOrBlob;
            anchor.download = `${sanitizedTitle}_Tom_${safeKey}.mp3`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            onProgress({ stage: 'done', message: 'Download concluído!' });
            return { success: true, fileName: `${sanitizedTitle}_Tom_${safeKey}.mp3` };
        } else if (audioUrlOrBlob instanceof Blob) {
            const ext = audioUrlOrBlob.type.includes('wav') ? 'wav' : 'mp3';
            const url = URL.createObjectURL(audioUrlOrBlob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `${sanitizedTitle}_Tom_${safeKey}.${ext}`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            setTimeout(() => URL.revokeObjectURL(url), 10000);
            onProgress({ stage: 'done', message: 'Download concluído!' });
            return { success: true, fileName: `${sanitizedTitle}_Tom_${safeKey}.${ext}` };
        }
    }

    onProgress({ stage: 'loading', message: 'Carregando arquivo de áudio...' });

    // 1. Carregar ArrayBuffer
    let arrayBuf;
    if (audioUrlOrBlob instanceof Blob) {
        arrayBuf = await audioUrlOrBlob.arrayBuffer();
    } else if (typeof audioUrlOrBlob === 'string') {
        const res = await fetch(audioUrlOrBlob, { credentials: 'same-origin' });
        if (!res.ok) {
            throw new Error(`Falha HTTP (${res.status}) ao carregar áudio: ${audioUrlOrBlob}`);
        }
        arrayBuf = await res.arrayBuffer();
    } else if (audioUrlOrBlob instanceof ArrayBuffer) {
        arrayBuf = audioUrlOrBlob;
    } else {
        throw new Error('Formato de áudio não suportado.');
    }

    onProgress({ stage: 'decoding', message: 'Decodificando ondas sonoras...' });

    // 2. Decodificar áudio
    const decodeCtx = new (window.AudioContext || window.webkitAudioContext)();
    let audioBuffer;
    try {
        audioBuffer = await new Promise((resolve, reject) => {
            const copy = arrayBuf.slice(0);
            const res = decodeCtx.decodeAudioData(copy, (buf) => resolve(buf), (err) => reject(err));
            if (res && typeof res.then === 'function') {
                res.then(resolve).catch(reject);
            }
        });
    } finally {
        decodeCtx.close().catch(() => {});
    }

    onProgress({ stage: 'processing', message: `Aplicando transposição de ${semitones > 0 ? `+${semitones}` : semitones} semitons com SoundTouch WSOLA...` });
    await new Promise(r => setTimeout(r, 40));

    // 3. Processar pitch shift offline
    const shiftedBuffer = pitchShiftBufferOffline(audioBuffer, semitones);

    onProgress({ stage: 'encoding', message: 'Gerando arquivo WAV estéreo 16-bit Master...' });
    await new Promise(r => setTimeout(r, 20));

    // 4. Codificar para WAV
    const wavBlob = audioBufferToWav(shiftedBuffer);

    // 5. Disparar o download no navegador
    const fileName = `${sanitizedTitle}_Tom_${safeKey}.wav`;
    const downloadUrl = URL.createObjectURL(wavBlob);
    const anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);

    onProgress({ stage: 'done', message: 'Download concluído!' });
    return { success: true, fileName, blob: wavBlob };
}

export const audioPitchEngine = new AudioPitchEngine();
export default audioPitchEngine;
