/**
 * AudioValidator (v12.0 - Local Signal Engine)
 * Classificação baseada em análise espectral e dinâmica (Heurística de Precisão).
 * 100% Local: Zero dependência de servidores externos ou modelos pesados.
 */

let essentiaInstance = null;

export default class AudioValidator {
    /**
     * Inicializa o motor Essentia local com fallback seguro
     */
    static async initialize() {
        try {
            if (!window.Essentia || !window.EssentiaWASM) {
                console.log("Sistema: Inicializando motor de sinal local...");
                const loadScript = (url) => new Promise((res, rej) => {
                    const s = document.createElement('script'); 
                    s.src = url; 
                    s.onload = res; 
                    s.onerror = () => rej(new Error(`Falha ao carregar script Essentia: ${url}`)); 
                    document.head.appendChild(s);
                });
                await Promise.all([
                    loadScript('/vendor/essentia/essentia.js-core.js'),
                    loadScript('/vendor/essentia/essentia-wasm.web.js')
                ]);
            }

            let wasm = window.EssentiaWASM;
            if (typeof wasm === 'function') wasm = await window.EssentiaWASM();
            return new window.Essentia(wasm);
        } catch (initErr) {
            console.warn("Módulo Essentia WASM não carregado, utilizando analisador nativo Web Audio:", initErr);
            return null;
        }
    }

    static async analyze(file, type = 'audio', isInstrumental = false) {
        console.group(`[AudioValidator Local Signal] ${file.name}`);
        
        let audioCtx = null;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) {
                throw new Error("Seu navegador não suporta Web Audio API para análise de áudio. Recomendamos o uso de navegadores modernos como Chrome, Safari ou Edge.");
            }
            audioCtx = new AudioContextClass();
            
            let arrayBuffer;
            try {
                arrayBuffer = await file.arrayBuffer();
            } catch (err) {
                throw new Error(`Não foi possível ler os dados do arquivo "${file.name}". O arquivo pode estar inacessível.`);
            }

            let audioBuffer;
            try {
                audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
            } catch (err) {
                throw new Error(`O arquivo "${file.name}" não pôde ser decodificado. O formato pode estar corrompido ou incompatível. Formatos recomendados: MP3, WAV, M4A ou AAC.`);
            }
            
            // 1. Extração de Dados
            const duration = audioBuffer.duration;
            if (!duration || duration <= 0) {
                throw new Error(`O arquivo "${file.name}" está vazio ou não possui duração de áudio válida.`);
            }

            if (duration < 5) {
                throw new Error(`O áudio enviado é muito curto (${duration.toFixed(1)}s). A duração mínima aceita é de 5 segundos.`);
            }

            const channelData = audioBuffer.getChannelData(0);
            if (!channelData || channelData.length === 0) {
                throw new Error(`Nenhum sinal sonoro detectado no canal de áudio do arquivo "${file.name}".`);
            }
            
            // 2. Análise Técnica Atômica
            const bitrate = Math.round((file.size * 8) / duration / 1000);
            const reasons = [];

            if (bitrate < 48) {
                reasons.push(`Taxa de bits (bitrate) excessivamente baixa (${bitrate} kbps). Envie um arquivo com pelo menos 48 kbps para garantir a qualidade.`);
            }
            
            // Proteção: Converter apenas uma parte do áudio se for muito longo (evita estouro de memória)
            // Analisamos no máximo os primeiros 60 segundos
            const maxSamples = Math.min(channelData.length, audioBuffer.sampleRate * 60);
            const truncatedData = channelData.slice(0, maxSamples);
            
            let peakAmplitude = 0;
            let consecutiveClipped = 0;
            let clippedSequences = 0;
            let totalClippedSamples = 0;
            const CLIP_THRESHOLD = 0.9985; // ~ -0.013 dBFS

            for (let i = 0; i < truncatedData.length; i++) {
                const absVal = Math.abs(truncatedData[i]);
                if (absVal > peakAmplitude) {
                    peakAmplitude = absVal;
                }
                if (absVal >= CLIP_THRESHOLD) {
                    consecutiveClipped++;
                    totalClippedSamples++;
                    if (consecutiveClipped === 3) {
                        // 3 ou mais amostras consecutivas no teto digital caracterizam flat-top clipping
                        clippedSequences++;
                    }
                } else {
                    consecutiveClipped = 0;
                }
            }

            let avgRMS = 0;
            let maxRMS = peakAmplitude;
            let deltaRMS = 0;
            let avgZCR = 0;
            let silenceRatio = 0;
            let aiLabel = "MISTO";

            const essentia = await this.initialize();

            if (essentia) {
                try {
                    const signal = essentia.arrayToVector(truncatedData);
                    if (signal && signal.size() > 0) {
                        const frameSize = 2048;
                        const hopSize = 1024;
                        let totalZCR = 0;
                        let totalCentroid = 0;
                        let silenceCount = 0;
                        let numFrames = 0;
                        const rmsValues = [];
                        const zcrValues = [];

                        const floatArray = essentia.vectorToArray(signal);
                        
                        for (let i = 0; i < floatArray.length - frameSize; i += hopSize) {
                            const frameData = floatArray.slice(i, i + frameSize);
                            const frameVector = essentia.arrayToVector(frameData);
                            
                            const rms = essentia.RMS(frameVector).rms;
                            const zcr = essentia.ZeroCrossingRate(frameVector).zeroCrossingRate;
                            
                            let centroid = 0;
                            if (typeof essentia.SpectralCentroidTime === 'function') {
                                centroid = essentia.SpectralCentroidTime(frameVector).spectralCentroidTime;
                            }
                            
                            rmsValues.push(rms);
                            zcrValues.push(zcr);
                            totalZCR += zcr;
                            totalCentroid += centroid;
                            if (rms < 0.008) silenceCount++;
                            numFrames++;
                        }

                        if (numFrames > 0) {
                            avgZCR = totalZCR / numFrames;
                            const avgCentroid = totalCentroid / numFrames;
                            silenceRatio = silenceCount / numFrames;
                            
                            const zcrVariance = zcrValues.reduce((a, b) => a + Math.pow(b - avgZCR, 2), 0) / numFrames;
                            const zcrStdDev = Math.sqrt(zcrVariance);
                            
                            maxRMS = Math.max(...rmsValues);
                            const minRMS = Math.min(...rmsValues);
                            deltaRMS = maxRMS - minRMS;
                            avgRMS = rmsValues.reduce((a, b) => a + b, 0) / numFrames;

                            const isPureHarmonic = avgZCR < 0.029;
                            const hasHighNoiseness = avgZCR > 0.050; 
                            const isVeryDense = silenceRatio < 0.035; 
                            const isTextureStable = zcrStdDev < 0.025;

                            if (isPureHarmonic) {
                                aiLabel = "INSTRUMENTAL";
                            } else if (silenceRatio > 0.07 && (hasHighNoiseness && (deltaRMS > 0.20 || silenceRatio > 0.15))) {
                                if (avgCentroid > 2800 && silenceRatio < 0.12) {
                                    aiLabel = "INSTRUMENTAL";
                                } else {
                                    aiLabel = "VOZ";
                                }
                            } else if (isVeryDense && avgCentroid < 2700 && avgZCR < 0.028 && isTextureStable) {
                                aiLabel = "INSTRUMENTAL";
                            } else {
                                aiLabel = "MISTO";
                            }
                        }
                    }
                } catch (essentiaProcessErr) {
                    console.warn("Aviso ao processar Essentia, usando métricas nativas:", essentiaProcessErr);
                }
            }

            // Se Essentia não rodou ou não calculou RMS
            if (avgRMS === 0 && truncatedData.length > 0) {
                let sumSquares = 0;
                let zeroCrossings = 0;
                let silenceSamples = 0;
                for (let i = 0; i < truncatedData.length; i++) {
                    const sample = truncatedData[i];
                    sumSquares += sample * sample;
                    if (Math.abs(sample) < 0.008) silenceSamples++;
                    if (i > 0 && ((sample >= 0 && truncatedData[i - 1] < 0) || (sample < 0 && truncatedData[i - 1] >= 0))) {
                        zeroCrossings++;
                    }
                }
                avgRMS = Math.sqrt(sumSquares / truncatedData.length);
                maxRMS = peakAmplitude;
                deltaRMS = peakAmplitude - avgRMS;
                avgZCR = zeroCrossings / truncatedData.length;
                silenceRatio = silenceSamples / truncatedData.length;
            }

            // 1. Regra Global para Playback: Deve ser instrumental
            if (type === 'playback') {
                const fileNameLower = (file.name || '').toLowerCase();
                const hasPlaybackKeyword = fileNameLower.includes('playback') || 
                                           fileNameLower.includes('instrumental') || 
                                           fileNameLower.includes('backing') || 
                                           fileNameLower.includes('instru') || 
                                           fileNameLower.includes('sem voz') || 
                                           fileNameLower.includes('instrumento');

                const hasDrumsOrPercussion = avgZCR > 0.035 && silenceRatio < 0.15;
                const hasContinuousBase = avgZCR < 0.035 && silenceRatio < 0.15;
                const isRichInstrumental = deltaRMS > 0.12 && silenceRatio < 0.22;

                if (hasDrumsOrPercussion || hasContinuousBase || isRichInstrumental || hasPlaybackKeyword) {
                    aiLabel = "INSTRUMENTAL";
                }

                const isHighlyLikelyPureVocal = aiLabel === "VOZ" && 
                                                silenceRatio > 0.28 && 
                                                !hasPlaybackKeyword;

                if (isHighlyLikelyPureVocal) {
                    reasons.push(`Voz detectada no arquivo. O arquivo de playback deve ser estritamente instrumental.`);
                } else {
                    aiLabel = "INSTRUMENTAL";
                }
            }

            // 2. Validação Real de Saturação / Clipping Digital (Consistente com a ferramenta de Detecção de Clipping)
            // Faixas masterizadas atingem normalmente 0 dBFS (picos isolados em 0.99 - 1.0) sem saturação audível.
            // O clipping digital real é caracterizado por flat-topping (sequências consecutivas no teto digital)
            // ou overflow de amplitude acima de 1.0 (saturação severa).
            const hasSevereClipping = (clippedSequences >= 5 && totalClippedSamples >= 20) || (peakAmplitude > 1.05);
            if (hasSevereClipping) {
                reasons.push("Volume excessivamente alto (saturação/clipping detectado acima de 0dB). Sugerimos reduzir o ganho da gravação ou normalizar o áudio.");
            }

            const results = {
                passed: reasons.length === 0,
                reasons,
                duration,
                metrics: {
                    aiLabel,
                    signature: deltaRMS.toFixed(4),
                    dynamics: (silenceRatio * 100).toFixed(1) + "%",
                    bitrate: bitrate + "kbps",
                    rms: avgRMS.toFixed(4),
                    peak: maxRMS.toFixed(4),
                    noiseness: avgZCR.toFixed(4),
                    complexity: deltaRMS.toFixed(4)
                }
            };

            console.table(results.metrics);
            if (audioCtx) audioCtx.close();
            console.groupEnd();

            return results;

        } catch (error) {
            if (audioCtx) {
                try { audioCtx.close(); } catch (_) {}
            }
            console.error("Erro no processamento do áudio:", error);
            console.groupEnd();
            throw error;
        }
    }
}
