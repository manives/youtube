import { linearToDb, dbToLinear } from './audioMath';

/**
 * Detecta clipping digital em canais de áudio PCM Float32Array
 * 
 * @param {Float32Array[]} channels - Lista de canais PCM normalizados (-1.0 a +1.0)
 * @param {number} sampleRate - Taxa de amostragem (ex: 44100, 48000)
 * @param {object} options - Configurações { thresholdDbfs: -0.1 }
 * @returns {object} { clippingEvents, clippedSamples, clippedSequences, largestClippingSequence, samplePeakDbfs, samplePeakLinear }
 */
export function detectClipping(channels, sampleRate, options = {}) {
    const thresholdDbfs = options.thresholdDbfs ?? -0.1;
    const thresholdLinear = dbToLinear(thresholdDbfs);

    const clippingEvents = [];
    let totalClippedSamples = 0;
    let largestSequence = 0;
    let globalMaxLinear = 0;
    let nextEventId = 1;

    const numChannels = channels.length;
    const totalSamples = channels[0]?.length || 0;

    for (let ch = 0; ch < numChannels; ch++) {
        const data = channels[ch];
        let inClip = false;
        let seqStart = 0;
        let seqMaxLinear = 0;

        for (let i = 0; i < totalSamples; i++) {
            const abs = Math.abs(data[i]);
            if (abs > globalMaxLinear) {
                globalMaxLinear = abs;
            }

            // Considera clipping se amplitude atingir ou ultrapassar o threshold
            if (abs >= thresholdLinear) {
                totalClippedSamples++;
                if (!inClip) {
                    inClip = true;
                    seqStart = i;
                    seqMaxLinear = abs;
                } else {
                    if (abs > seqMaxLinear) {
                        seqMaxLinear = abs;
                    }
                }
            } else {
                if (inClip) {
                    const endSample = i - 1;
                    const lengthSamples = endSample - seqStart + 1;
                    if (lengthSamples > largestSequence) {
                        largestSequence = lengthSamples;
                    }

                    const startTime = seqStart / sampleRate;
                    const endTime = (endSample + 1) / sampleRate;
                    const durationMs = (lengthSamples / sampleRate) * 1000;
                    const peakDbfs = linearToDb(seqMaxLinear);

                    clippingEvents.push({
                        id: nextEventId++,
                        channel: ch,
                        channelLabel: numChannels === 1 ? 'Mono' : (ch === 0 ? 'Canal L' : 'Canal R'),
                        startSample: seqStart,
                        endSample: endSample,
                        lengthSamples: lengthSamples,
                        startTime: startTime,
                        endTime: endTime,
                        durationMs: durationMs,
                        peakLinear: seqMaxLinear,
                        peakDbfs: peakDbfs,
                    });

                    inClip = false;
                    seqMaxLinear = 0;
                }
            }
        }

        // Caso termine clippando no último sample
        if (inClip) {
            const endSample = totalSamples - 1;
            const lengthSamples = endSample - seqStart + 1;
            if (lengthSamples > largestSequence) {
                largestSequence = lengthSamples;
            }

            const startTime = seqStart / sampleRate;
            const endTime = totalSamples / sampleRate;
            const durationMs = (lengthSamples / sampleRate) * 1000;
            const peakDbfs = linearToDb(seqMaxLinear);

            clippingEvents.push({
                id: nextEventId++,
                channel: ch,
                channelLabel: numChannels === 1 ? 'Mono' : (ch === 0 ? 'Canal L' : 'Canal R'),
                startSample: seqStart,
                endSample: endSample,
                lengthSamples: lengthSamples,
                startTime: startTime,
                endTime: endTime,
                durationMs: durationMs,
                peakLinear: seqMaxLinear,
                peakDbfs: peakDbfs,
            });
        }
    }

    // Ordenar eventos cronologicamente por startTime
    clippingEvents.sort((a, b) => a.startTime - b.startTime || a.channel - b.channel);

    return {
        clippingEvents,
        clippedSamples: totalClippedSamples,
        clippedSequences: clippingEvents.length,
        largestClippingSequence: largestSequence,
        samplePeakLinear: globalMaxLinear,
        samplePeakDbfs: linearToDb(globalMaxLinear),
        thresholdDbfs,
        thresholdLinear,
    };
}
