import ClippingWorker from '@/workers/clippingWorker.js?worker';
import { detectClipping } from './clippingDetector';
import { calculateTruePeak } from './truePeak';
import { calculateDcOffset } from './dcOffset';
import { reconstructClippedAudio } from './declipper';
import { applyVoiceCleanup, applyTrimSilence, applyDeclick } from './experimentalFilters';

let currentWorker = null;
let currentRequestId = 0;

/**
 * Cria ou obtém uma instância ativa do Web Worker
 */
export function getOrCreateWorker() {
    if (!currentWorker) {
        try {
            currentWorker = new ClippingWorker();
        } catch (e) {
            console.warn('[ClippingWorkerBridge] Falha ao inicializar Worker via ?worker, tentando new Worker():', e);
            try {
                currentWorker = new Worker(new URL('../../workers/clippingWorker.js', import.meta.url), { type: 'module' });
            } catch (e2) {
                console.warn('[ClippingWorkerBridge] Web Workers indisponíveis neste contexto, executando fallback local:', e2);
                currentWorker = null;
            }
        }
    }
    return currentWorker;
}

/**
 * Termina o Web Worker atual para liberar memória ou cancelar tarefas
 */
export function terminateWorker() {
    if (currentWorker) {
        currentWorker.terminate();
        currentWorker = null;
    }
}

/**
 * Executa análise de áudio via Web Worker (com fallback transparente para thread principal sem travar)
 */
export function analyzeAudioAsync(channels, sampleRate, duration, options = {}, onProgress) {
    return new Promise((resolve, reject) => {
        const worker = getOrCreateWorker();
        const reqId = ++currentRequestId;

        // Se Web Worker estiver disponível
        if (worker) {
            const handleMessage = (e) => {
                const { id, type, percent, message, result, error } = e.data;
                if (id !== reqId) return;

                if (type === 'PROGRESS') {
                    if (onProgress) onProgress({ percent, message });
                } else if (type === 'ANALYZE_COMPLETE') {
                    worker.removeEventListener('message', handleMessage);
                    worker.removeEventListener('error', handleError);

                    // Reconstruir Float32Arrays dos buffers transferidos
                    const peaks = {
                        minPeaks: new Float32Array(result.waveformPeaks.minPeaks),
                        maxPeaks: new Float32Array(result.waveformPeaks.maxPeaks),
                        step: result.waveformPeaks.step,
                        totalBins: result.waveformPeaks.totalBins
                    };

                    resolve({
                        ...result,
                        waveformPeaks: peaks
                    });
                } else if (type === 'ERROR') {
                    worker.removeEventListener('message', handleMessage);
                    worker.removeEventListener('error', handleError);
                    reject(new Error(error || 'Erro no processamento do áudio'));
                }
            };

            const handleError = (err) => {
                worker.removeEventListener('message', handleMessage);
                worker.removeEventListener('error', handleError);
                reject(err);
            };

            worker.addEventListener('message', handleMessage);
            worker.addEventListener('error', handleError);

            // Clonar Float32Arrays para não desanexar os originais
            const clonedChannels = channels.map(ch => new Float32Array(ch));

            worker.postMessage({
                id: reqId,
                type: 'ANALYZE',
                payload: {
                    channels: clonedChannels,
                    sampleRate,
                    duration,
                    options
                }
            }, clonedChannels.map(ch => ch.buffer));

        } else {
            // Fallback assíncrono via microtasks para não travar a UI
            setTimeout(() => {
                try {
                    if (onProgress) onProgress({ percent: 25, message: 'Detectando sequências de clipping...' });
                    const clippingResult = detectClipping(channels, sampleRate, options);

                    if (onProgress) onProgress({ percent: 55, message: 'Calculando True Peak (4x oversampling)...' });
                    const truePeakResult = calculateTruePeak(channels);

                    if (onProgress) onProgress({ percent: 80, message: 'Calculando DC Offset...' });
                    const dcResult = calculateDcOffset(channels);

                    // Geração simplificada de peaks para fallback
                    const step = Math.max(1, Math.floor(channels[0].length / 4000));
                    const totalBins = Math.ceil(channels[0].length / step);
                    const minPeaks = new Float32Array(totalBins);
                    const maxPeaks = new Float32Array(totalBins);

                    for (let bin = 0; bin < totalBins; bin++) {
                        const start = bin * step;
                        const end = Math.min(channels[0].length, start + step);
                        let min = 1.0, max = -1.0;
                        for (let i = start; i < end; i++) {
                            for (let ch = 0; ch < channels.length; ch++) {
                                const v = channels[ch][i];
                                if (v < min) min = v;
                                if (v > max) max = v;
                            }
                        }
                        minPeaks[bin] = min;
                        maxPeaks[bin] = max;
                    }

                    if (onProgress) onProgress({ percent: 100, message: 'Análise concluída.' });

                    resolve({
                        duration,
                        sampleRate,
                        channels: channels.length,
                        totalSamples: channels[0].length,
                        ...clippingResult,
                        ...truePeakResult,
                        dcOffset: dcResult,
                        waveformPeaks: { minPeaks, maxPeaks, step, totalBins }
                    });
                } catch (e) {
                    reject(e);
                }
            }, 10);
        }
    });
}

/**
 * Executa de-clipping e reconstrução de áudio via Web Worker
 */
export function declipAudioAsync(channels, sampleRate, clippingEvents, options = {}, experimental = {}, onProgress) {
    return new Promise((resolve, reject) => {
        const worker = getOrCreateWorker();
        const reqId = ++currentRequestId;

        if (worker) {
            const handleMessage = (e) => {
                const { id, type, percent, message, result, error } = e.data;
                if (id !== reqId) return;

                if (type === 'PROGRESS') {
                    if (onProgress) onProgress({ percent, message });
                } else if (type === 'DECLIP_COMPLETE') {
                    worker.removeEventListener('message', handleMessage);
                    worker.removeEventListener('error', handleError);

                    const repairedChannels = result.repairedChannels.map(buf => new Float32Array(buf));
                    const peaks = {
                        minPeaks: new Float32Array(result.waveformPeaks.minPeaks),
                        maxPeaks: new Float32Array(result.waveformPeaks.maxPeaks),
                        step: result.waveformPeaks.step,
                        totalBins: result.waveformPeaks.totalBins
                    };

                    resolve({
                        repairedChannels,
                        repairedCount: result.repairedCount,
                        newMetrics: result.newMetrics,
                        waveformPeaks: peaks
                    });
                } else if (type === 'ERROR') {
                    worker.removeEventListener('message', handleMessage);
                    worker.removeEventListener('error', handleError);
                    reject(new Error(error || 'Erro na reconstrução de áudio'));
                }
            };

            const handleError = (err) => {
                worker.removeEventListener('message', handleMessage);
                worker.removeEventListener('error', handleError);
                reject(err);
            };

            worker.addEventListener('message', handleMessage);
            worker.addEventListener('error', handleError);

            const clonedChannels = channels.map(ch => new Float32Array(ch));

            worker.postMessage({
                id: reqId,
                type: 'DECLIP',
                payload: {
                    channels: clonedChannels,
                    sampleRate,
                    clippingEvents,
                    options,
                    experimental
                }
            }, clonedChannels.map(ch => ch.buffer));

        } else {
            // Fallback assíncrono
            setTimeout(() => {
                try {
                    if (onProgress) onProgress({ percent: 25, message: 'Reconstruindo trechos danificados...' });
                    let { repairedChannels, repairedCount } = reconstructClippedAudio(channels, clippingEvents, options);

                    if (experimental?.voiceCleanup) {
                        repairedChannels = applyVoiceCleanup(repairedChannels, sampleRate);
                    }
                    if (experimental?.declick) {
                        repairedChannels = applyDeclick(repairedChannels, sampleRate);
                    }
                    if (experimental?.trimSilence) {
                        repairedChannels = applyTrimSilence(repairedChannels, sampleRate);
                    }

                    if (onProgress) onProgress({ percent: 85, message: 'Recalculando métricas...' });
                    const newClipping = detectClipping(repairedChannels, sampleRate, options);
                    const newTruePeak = calculateTruePeak(repairedChannels);
                    const newDc = calculateDcOffset(repairedChannels);

                    const step = Math.max(1, Math.floor(repairedChannels[0].length / 4000));
                    const totalBins = Math.ceil(repairedChannels[0].length / step);
                    const minPeaks = new Float32Array(totalBins);
                    const maxPeaks = new Float32Array(totalBins);

                    for (let bin = 0; bin < totalBins; bin++) {
                        const start = bin * step;
                        const end = Math.min(repairedChannels[0].length, start + step);
                        let min = 1.0, max = -1.0;
                        for (let i = start; i < end; i++) {
                            for (let ch = 0; ch < repairedChannels.length; ch++) {
                                const v = repairedChannels[ch][i];
                                if (v < min) min = v;
                                if (v > max) max = v;
                            }
                        }
                        minPeaks[bin] = min;
                        maxPeaks[bin] = max;
                    }

                    if (onProgress) onProgress({ percent: 100, message: 'Correção concluída.' });

                    resolve({
                        repairedChannels,
                        repairedCount,
                        newMetrics: {
                            ...newClipping,
                            ...newTruePeak,
                            dcOffset: newDc,
                        },
                        waveformPeaks: { minPeaks, maxPeaks, step, totalBins }
                    });
                } catch (e) {
                    reject(e);
                }
            }, 10);
        }
    });
}
