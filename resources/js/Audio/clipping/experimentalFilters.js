import { dbToLinear } from './audioMath';

/**
 * Filtro Passa-Altas Biquad (~80 Hz) para limpeza de voz e remoção de ruídos subsônicos
 */
export function applyVoiceCleanup(channels, sampleRate) {
    const cutoff = 80; // 80 Hz cutoff
    const q = 0.7071; // Butterworth Q factor

    const omega = 2 * Math.PI * cutoff / sampleRate;
    const alpha = Math.sin(omega) / (2 * q);
    const cosw = Math.cos(omega);

    const b0 = (1 + cosw) / 2;
    const b1 = -(1 + cosw);
    const b2 = (1 + cosw) / 2;
    const a0 = 1 + alpha;
    const a1 = -2 * cosw;
    const a2 = 1 - alpha;

    // Normalizar coeficientes
    const nb0 = b0 / a0;
    const nb1 = b1 / a0;
    const nb2 = b2 / a0;
    const na1 = a1 / a0;
    const na2 = a2 / a0;

    return channels.map(channel => {
        const out = new Float32Array(channel.length);
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;

        for (let i = 0; i < channel.length; i++) {
            const x0 = channel[i];
            const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
            out[i] = y0;
            x2 = x1;
            x1 = x0;
            y2 = y1;
            y1 = y0;
        }

        return out;
    });
}

/**
 * Remove silêncio digital absoluto do início e do fim (< -60 dBFS)
 */
export function applyTrimSilence(channels, sampleRate, thresholdDb = -60) {
    const threshold = dbToLinear(thresholdDb);
    const totalSamples = channels[0]?.length || 0;
    const numChannels = channels.length;

    let start = 0;
    let end = totalSamples - 1;

    // Achar primeiro sample acima do limiar
    for (let i = 0; i < totalSamples; i++) {
        let hasSignal = false;
        for (let ch = 0; ch < numChannels; ch++) {
            if (Math.abs(channels[ch][i]) > threshold) {
                hasSignal = true;
                break;
            }
        }
        if (hasSignal) {
            start = Math.max(0, i - Math.floor(sampleRate * 0.05)); // Margem de 50ms
            break;
        }
    }

    // Achar último sample acima do limiar
    for (let i = totalSamples - 1; i >= start; i--) {
        let hasSignal = false;
        for (let ch = 0; ch < numChannels; ch++) {
            if (Math.abs(channels[ch][i]) > threshold) {
                hasSignal = true;
                break;
            }
        }
        if (hasSignal) {
            end = Math.min(totalSamples - 1, i + Math.floor(sampleRate * 0.05)); // Margem de 50ms
            break;
        }
    }

    if (start >= end) {
        return channels; // Nenhum áudio significativo encontrado, não recorta
    }

    // Aplicar fade-in e fade-out suave de 5ms nas pontas
    const fadeSamples = Math.min(Math.floor(sampleRate * 0.005), Math.floor((end - start) / 4));

    return channels.map(channel => {
        const sliced = channel.slice(start, end + 1);
        for (let i = 0; i < fadeSamples; i++) {
            const factor = i / fadeSamples;
            sliced[i] *= factor;
            sliced[sliced.length - 1 - i] *= factor;
        }
        return sliced;
    });
}

/**
 * Remove estalos e impulsos transitórios anômalos de 1-2 samples (De-click)
 */
export function applyDeclick(channels, sampleRate) {
    return channels.map(channel => {
        const out = new Float32Array(channel);
        const len = channel.length;

        for (let i = 2; i < len - 2; i++) {
            const p = out[i];
            const prev1 = out[i - 1];
            const prev2 = out[i - 2];
            const next1 = out[i + 1];
            const next2 = out[i + 2];

            // Estimativa linear dos vizinhos
            const predicted = (prev1 + next1) * 0.5;
            const delta = Math.abs(p - predicted);
            const localEnergy = (Math.abs(prev2 - prev1) + Math.abs(next2 - next1)) * 0.5 + 0.005;

            // Se for um salto abrupto isolado mais de 5x maior que a dinâmica local
            if (delta > 0.08 && delta > localEnergy * 4.5) {
                out[i] = predicted;
            }
        }

        return out;
    });
}
