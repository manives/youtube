import { detectClipping } from '../Audio/clipping/clippingDetector';
import { calculateTruePeak } from '../Audio/clipping/truePeak';
import { calculateDcOffset } from '../Audio/clipping/dcOffset';
import { reconstructClippedAudio } from '../Audio/clipping/declipper';
import { applyVoiceCleanup, applyTrimSilence, applyDeclick } from '../Audio/clipping/experimentalFilters';

/**
 * Gera min/max peaks para renderização ultra-rápida no Canvas
 */
function generateWaveformPeaks(channels, targetBins = 4000) {
    const totalSamples = channels[0].length;
    const numChannels = channels.length;
    const step = Math.max(1, Math.floor(totalSamples / targetBins));
    const actualBins = Math.ceil(totalSamples / step);

    const minPeaks = new Float32Array(actualBins);
    const maxPeaks = new Float32Array(actualBins);

    for (let bin = 0; bin < actualBins; bin++) {
        const start = bin * step;
        const end = Math.min(totalSamples, start + step);
        let min = 1.0;
        let max = -1.0;

        for (let i = start; i < end; i++) {
            for (let ch = 0; ch < numChannels; ch++) {
                const val = channels[ch][i];
                if (val < min) min = val;
                if (val > max) max = val;
            }
        }

        minPeaks[bin] = min > 1.0 ? 0 : min;
        maxPeaks[bin] = max < -1.0 ? 0 : max;
    }

    return { minPeaks, maxPeaks, step, totalBins: actualBins };
}

self.onmessage = function (e) {
    const { id, type, payload } = e.data;

    try {
        if (type === 'ANALYZE') {
            const { channels, sampleRate, duration, options } = payload;

            self.postMessage({ id, type: 'PROGRESS', percent: 20, message: 'Detectando sequências de clipping...' });
            const clippingResult = detectClipping(channels, sampleRate, options);

            self.postMessage({ id, type: 'PROGRESS', percent: 50, message: 'Calculando True Peak (4x oversampling)...' });
            const truePeakResult = calculateTruePeak(channels);

            self.postMessage({ id, type: 'PROGRESS', percent: 75, message: 'Calculando DC Offset e balanço de canais...' });
            const dcOffsetResult = calculateDcOffset(channels);

            self.postMessage({ id, type: 'PROGRESS', percent: 90, message: 'Gerando cache gráfico de waveform...' });
            const waveformPeaks = generateWaveformPeaks(channels, 4000);

            const result = {
                duration,
                sampleRate,
                channels: channels.length,
                totalSamples: channels[0].length,
                ...clippingResult,
                ...truePeakResult,
                dcOffset: dcOffsetResult,
                waveformPeaks: {
                    minPeaks: waveformPeaks.minPeaks.buffer,
                    maxPeaks: waveformPeaks.maxPeaks.buffer,
                    step: waveformPeaks.step,
                    totalBins: waveformPeaks.totalBins
                }
            };

            self.postMessage(
                { id, type: 'ANALYZE_COMPLETE', result },
                [waveformPeaks.minPeaks.buffer, waveformPeaks.maxPeaks.buffer]
            );

        } else if (type === 'DECLIP') {
            const { channels, sampleRate, clippingEvents, options, experimental } = payload;

            self.postMessage({ id, type: 'PROGRESS', percent: 20, message: 'Reconstruindo cristas clipadas com splines...' });
            let { repairedChannels, repairedCount } = reconstructClippedAudio(channels, clippingEvents, options);

            // Aplicar extras experimentais se ativados
            if (experimental?.voiceCleanup) {
                self.postMessage({ id, type: 'PROGRESS', percent: 50, message: 'Aplicando filtro de limpeza de voz (Passa-Altas)...' });
                repairedChannels = applyVoiceCleanup(repairedChannels, sampleRate);
            }

            if (experimental?.declick) {
                self.postMessage({ id, type: 'PROGRESS', percent: 70, message: 'Removendo estalos transitórios...' });
                repairedChannels = applyDeclick(repairedChannels, sampleRate);
            }

            if (experimental?.trimSilence) {
                self.postMessage({ id, type: 'PROGRESS', percent: 85, message: 'Removendo silêncio das extremidades...' });
                repairedChannels = applyTrimSilence(repairedChannels, sampleRate);
            }

            self.postMessage({ id, type: 'PROGRESS', percent: 92, message: 'Recalculando métricas e forma de onda...' });
            const newClippingResult = detectClipping(repairedChannels, sampleRate, options);
            const newTruePeakResult = calculateTruePeak(repairedChannels);
            const newDcResult = calculateDcOffset(repairedChannels);
            const newWaveformPeaks = generateWaveformPeaks(repairedChannels, 4000);

            const result = {
                repairedChannels,
                repairedCount,
                newMetrics: {
                    ...newClippingResult,
                    ...newTruePeakResult,
                    dcOffset: newDcResult,
                },
                waveformPeaks: {
                    minPeaks: newWaveformPeaks.minPeaks.buffer,
                    maxPeaks: newWaveformPeaks.maxPeaks.buffer,
                    step: newWaveformPeaks.step,
                    totalBins: newWaveformPeaks.totalBins
                }
            };

            self.postMessage(
                { id, type: 'DECLIP_COMPLETE', result },
                [
                    ...repairedChannels.map(ch => ch.buffer),
                    newWaveformPeaks.minPeaks.buffer,
                    newWaveformPeaks.maxPeaks.buffer
                ]
            );
        }
    } catch (err) {
        self.postMessage({
            id,
            type: 'ERROR',
            error: err.message || 'Erro desconhecido durante processamento no Web Worker.'
        });
    }
};
