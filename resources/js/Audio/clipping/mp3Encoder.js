import { Mp3Encoder } from '@breezystack/lamejs';

/**
 * Reamostrador linear rápido caso a taxa do arquivo seja superior a 48.000 Hz
 * (padrão MP3 MPEG-1 suporta até 48kHz: 48000, 44100, 32000, etc.)
 */
function resampleIfNeeded(channels, sampleRate) {
    const validMp3Rates = [48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000];
    if (validMp3Rates.includes(sampleRate)) {
        return { channels, sampleRate };
    }

    // Se for superior a 48kHz (ex: 88.2kHz, 96kHz, 192kHz) ou taxa incomum:
    // Escolhe 44100 se for múltiplo de 44.1, senão 48000
    const targetRate = (sampleRate % 44100 === 0) ? 44100 : 48000;
    const ratio = targetRate / sampleRate;
    const targetLength = Math.round(channels[0].length * ratio);

    const resampled = [];
    for (let ch = 0; ch < channels.length; ch++) {
        const src = channels[ch];
        const dst = new Float32Array(targetLength);
        for (let i = 0; i < targetLength; i++) {
            const srcIdx = i / ratio;
            const i0 = Math.floor(srcIdx);
            const i1 = Math.min(src.length - 1, i0 + 1);
            const frac = srcIdx - i0;
            dst[i] = src[i0] * (1 - frac) + src[i1] * frac;
        }
        resampled.push(dst);
    }

    return { channels: resampled, sampleRate: targetRate };
}

/**
 * Codifica canais Float32Array em arquivo MP3 no navegador de forma assíncrona.
 * Usa processamento em lotes não bloqueante para manter a interface fluida (sem travar).
 * 
 * @param {Float32Array[]} channels - Array com os buffers de cada canal (1 para Mono, 2 para Estéreo)
 * @param {number} sampleRate - Taxa de amostragem original
 * @param {number} kbps - Taxa de bits do MP3 (128, 192, 256, 320)
 * @param {Function} [onProgress] - Callback opcional para progresso ({ percent: 0..100 })
 * @returns {Promise<{ blob: Blob, url: string, sizeBytes: number }>}
 */
export async function encodeMp3(channels, sampleRate, kbps = 320, onProgress = null) {
    if (!channels || channels.length === 0) {
        throw new Error('Nenhum dado de áudio fornecido para codificação MP3.');
    }

    // Garantir taxa compatível com especificação MPEG Audio Layer 3
    const { channels: workingChannels, sampleRate: actualRate } = resampleIfNeeded(channels, sampleRate);
    const numChannels = Math.min(2, workingChannels.length);
    const numSamples = workingChannels[0].length;

    const encoder = new Mp3Encoder(numChannels, actualRate, kbps);
    const mp3Chunks = [];

    // Tamanho do bloco LAME (1152) multiplicado por 8 para equilíbrio perfeito entre velocidade e responsividade
    const CHUNK_SIZE = 1152 * 8; // 9216 amostras (~0.2s de áudio por lote)
    const leftSource = workingChannels[0];
    const rightSource = numChannels > 1 ? workingChannels[1] : null;

    let processedSamples = 0;

    for (let i = 0; i < numSamples; i += CHUNK_SIZE) {
        const currentBatchSize = Math.min(CHUNK_SIZE, numSamples - i);

        // Conversão float32 para int16 sob demanda
        const leftInt16 = new Int16Array(currentBatchSize);
        for (let j = 0; j < currentBatchSize; j++) {
            const s = Math.max(-1, Math.min(1, leftSource[i + j]));
            leftInt16[j] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        let mp3buf;
        if (numChannels === 2 && rightSource) {
            const rightInt16 = new Int16Array(currentBatchSize);
            for (let j = 0; j < currentBatchSize; j++) {
                const s = Math.max(-1, Math.min(1, rightSource[i + j]));
                rightInt16[j] = s < 0 ? s * 0x8000 : s * 0x7FFF;
            }
            mp3buf = encoder.encodeBuffer(leftInt16, rightInt16);
        } else {
            mp3buf = encoder.encodeBuffer(leftInt16);
        }

        if (mp3buf && mp3buf.length > 0) {
            mp3Chunks.push(mp3buf);
        }

        processedSamples += currentBatchSize;

        // Atualizar progresso e ceder a thread principal a cada 4 lotes (~36k amostras)
        if (i % (CHUNK_SIZE * 4) === 0 || processedSamples >= numSamples) {
            const percent = Math.min(99, Math.round((processedSamples / numSamples) * 100));
            if (onProgress) {
                onProgress({ percent });
            }
            // Yield na event loop para manter o navegador 100% responsivo
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
    }

    // Finalizar codificador LAME
    const finalBuffer = encoder.flush();
    if (finalBuffer && finalBuffer.length > 0) {
        mp3Chunks.push(finalBuffer);
    }

    if (onProgress) {
        onProgress({ percent: 100 });
    }

    const blob = new Blob(mp3Chunks, { type: 'audio/mp3' });
    const url = URL.createObjectURL(blob);
    const sizeBytes = mp3Chunks.reduce((acc, chunk) => acc + chunk.length, 0);

    return {
        blob,
        url,
        sizeBytes,
    };
}
