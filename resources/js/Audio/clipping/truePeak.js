import { linearToDb } from './audioMath';

/**
 * Calcula True Peak (dBTP) com interpolação 4x oversampling (ITU-R BS.1770)
 * 
 * Avalia picos inter-sample utilizando interpolação cúbica Hermite / Catmull-Rom de alta precisão.
 * 
 * @param {Float32Array[]} channels 
 * @returns {object} { truePeakDbtp, truePeakLinear, hasInterSampleClipping, hasSampleClipping }
 */
export function calculateTruePeak(channels) {
    let globalMaxInterp = 0;
    let globalSampleMax = 0;

    const numChannels = channels.length;
    const totalSamples = channels[0]?.length || 0;

    for (let ch = 0; ch < numChannels; ch++) {
        const data = channels[ch];

        for (let i = 0; i < totalSamples; i++) {
            const p1 = data[i];
            const absP1 = Math.abs(p1);

            if (absP1 > globalSampleMax) {
                globalSampleMax = absP1;
            }
            if (absP1 > globalMaxInterp) {
                globalMaxInterp = absP1;
            }

            // Otimização: Interpolação inter-sample só pode produzir pico relevante se sample > 0.5 (-6 dBFS)
            if (absP1 >= 0.5 && i >= 1 && i <= totalSamples - 3) {
                const p0 = data[i - 1];
                const p2 = data[i + 1];
                const p3 = data[i + 2];

                // Coeficientes cúbicos Catmull-Rom
                const a0 = 2 * p1;
                const a1 = -p0 + p2;
                const a2 = 2 * p0 - 5 * p1 + 4 * p2 - p3;
                const a3 = -p0 + 3 * p1 - 3 * p2 + p3;

                // Avaliar frações 0.25, 0.50 e 0.75 (4x oversampling)
                for (let step = 1; step <= 3; step++) {
                    const t = step * 0.25;
                    const t2 = t * t;
                    const t3 = t2 * t;
                    const val = 0.5 * (a0 + a1 * t + a2 * t2 + a3 * t3);
                    const absVal = Math.abs(val);

                    if (absVal > globalMaxInterp) {
                        globalMaxInterp = absVal;
                    }
                }
            }
        }
    }

    const truePeakDbtp = linearToDb(globalMaxInterp);
    const samplePeakDbfs = linearToDb(globalSampleMax);
    const hasInterSampleClipping = truePeakDbtp > 0.001; // Ultrapassou 0 dBTP
    const hasSampleClipping = samplePeakDbfs >= -0.01;   // Sample atingiu 0 dBFS

    return {
        truePeakLinear: globalMaxInterp,
        truePeakDbtp: truePeakDbtp,
        samplePeakLinear: globalSampleMax,
        samplePeakDbfs: samplePeakDbfs,
        hasInterSampleClipping,
        hasSampleClipping,
        statusText: hasInterSampleClipping
            ? 'Inter-Sample Clipping'
            : (hasSampleClipping ? 'Clipping de Sample' : 'Dentro do Headroom')
    };
}
