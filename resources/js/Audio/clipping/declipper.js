import { dbToLinear, linearToDb } from './audioMath';

/**
 * Reconstrução e restauração de trechos clipados em Float32Array PCM
 * 
 * Implementa interpolação Hermite cúbica com modelagem de crista parabólica,
 * controle de saturação suave (soft saturation) e janelamento de transição contínua C1.
 * 
 * @param {Float32Array[]} channels - Canais originais
 * @param {object[]} clippingEvents - Lista de eventos detectados
 * @param {object} options - { contextWindow: 4, headroomCompensationDb: -0.5 }
 * @returns {object} { repairedChannels, repairedCount, maxPeakLinear, maxPeakDbfs }
 */
export function reconstructClippedAudio(channels, clippingEvents, options = {}) {
    const contextWindow = Math.max(1, Math.min(20, options.contextWindow ?? 4));
    const headroomDb = options.headroomCompensationDb ?? -0.5; // -0.5 dBFS padrão de proteção

    const numChannels = channels.length;
    const totalSamples = channels[0]?.length || 0;

    // Criar cópia profunda dos canais para não alterar o áudio original
    const repairedChannels = channels.map(ch => new Float32Array(ch));

    let repairedEventsCount = 0;

    for (const event of clippingEvents) {
        const ch = event.channel;
        if (ch >= numChannels) continue;

        const data = repairedChannels[ch];
        const s = event.startSample;
        const e = event.endSample;
        const L = e - s + 1;

        if (s <= 0 || e >= totalSamples - 1) continue;

        const K = Math.max(2, Math.min(contextWindow * 2, Math.min(s, totalSamples - 1 - e)));

        // 1. Obter contexto antes do clipping
        const y0 = data[s - 1];
        let m0 = 0;
        if (K > 1) {
            m0 = (data[s - 1] - data[s - K]) / (K - 1);
        }

        // 2. Obter contexto depois do clipping
        const y1 = data[e + 1];
        let m1 = 0;
        if (K > 1) {
            m1 = (data[e + K] - data[e + 1]) / (K - 1);
        }

        // Determinar polaridade do clipping
        const clipSign = (data[s] + data[e]) >= 0 ? 1 : -1;
        const delta = L + 1;

        // 3. Estimar a curva original para cada sample do intervalo
        for (let i = s; i <= e; i++) {
            // Posição normalizada no trecho (0 a 1)
            const u = (i - s + 1) / delta;
            const u2 = u * u;
            const u3 = u2 * u;

            // Polinômios base de Hermite cúbica
            const h00 = 2 * u3 - 3 * u2 + 1;
            const h10 = u3 - 2 * u2 + u;
            const h01 = -2 * u3 + 3 * u2;
            const h11 = u3 - u2;

            // Interpolação Hermite
            let yInterp = h00 * y0 + h10 * (m0 * delta) + h01 * y1 + h11 * (m1 * delta);

            // Modelagem de crista parabólica para restaurar a cúpula da onda clipada
            // Se as derivadas convergem (onda subindo antes e descendo depois), estimamos a altura perdida
            const slopeDiff = (clipSign > 0) ? (m0 - m1) : (m1 - m0);
            const estimatedCrestHeight = Math.max(0.015, Math.min(0.35, Math.abs(slopeDiff) * (L / 3.0)));
            const parabolicDome = clipSign * (1.0 + 4.0 * u * (1.0 - u) * estimatedCrestHeight);

            // Fusão ponderada da spline Hermite com a crista convexa
            let reconstructed = 0.5 * yInterp + 0.5 * parabolicDome;

            // Garantir que a onda reconstruída supere a parede reta do clipping na mesma polaridade
            if (clipSign > 0 && reconstructed < 1.0) {
                reconstructed = parabolicDome;
            } else if (clipSign < 0 && reconstructed > -1.0) {
                reconstructed = parabolicDome;
            }

            // Saturação suave (Soft Saturation) para evitar picos artificiais desproporcionais
            const absVal = Math.abs(reconstructed);
            if (absVal > 1.0) {
                const overshoot = absVal - 1.0;
                const maxOvershoot = 0.35; // Limite físico plausível de crista
                const limitedOvershoot = maxOvershoot * Math.tanh(overshoot / maxOvershoot);
                reconstructed = clipSign * (1.0 + limitedOvershoot);
            }

            // Suavização de transição nas bordas imediatas (Crossfade Hann com adjacentes)
            const edgeFade = Math.sin(u * Math.PI);
            data[i] = (1 - edgeFade) * (u < 0.5 ? y0 : y1) + edgeFade * reconstructed;
        }

        repairedEventsCount++;
    }

    // 4. Medição de pico pós-reconstrução e compensação de headroom
    let maxPeakLinear = 0;
    for (let ch = 0; ch < numChannels; ch++) {
        const d = repairedChannels[ch];
        for (let i = 0; i < totalSamples; i++) {
            const abs = Math.abs(d[i]);
            if (abs > maxPeakLinear) {
                maxPeakLinear = abs;
            }
        }
    }

    // Se houver compensação de headroom solicitada ou pico > 1.0
    if (headroomDb !== null && headroomDb !== undefined && maxPeakLinear > 0) {
        const targetLinear = dbToLinear(headroomDb);
        if (maxPeakLinear > targetLinear) {
            const gain = targetLinear / maxPeakLinear;
            for (let ch = 0; ch < numChannels; ch++) {
                const d = repairedChannels[ch];
                for (let i = 0; i < totalSamples; i++) {
                    d[i] *= gain;
                }
            }
            maxPeakLinear = targetLinear;
        }
    }

    return {
        repairedChannels,
        repairedCount: repairedEventsCount,
        maxPeakLinear,
        maxPeakDbfs: linearToDb(maxPeakLinear),
    };
}
