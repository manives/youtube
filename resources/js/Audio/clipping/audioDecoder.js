/**
 * Audio Decoder utilizando Web Audio API nativa
 * Converte qualquer arquivo de áudio (MP3, WAV, FLAC, OGG, AAC) em PCM Float32Array
 */

let sharedAudioContext = null;

export function getAudioContext() {
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            throw new Error('Web Audio API não é suportada neste navegador.');
        }
        sharedAudioContext = new AudioContextClass();
    }
    if (sharedAudioContext.state === 'suspended') {
        sharedAudioContext.resume().catch(() => {});
    }
    return sharedAudioContext;
}

/**
 * Decodifica um arquivo de áudio ou ArrayBuffer para PCM
 * 
 * @param {File|Blob|ArrayBuffer|string} input - Arquivo, Buffer ou URL
 * @param {function} onProgress - Callback de progresso opcional
 * @returns {Promise<object>} { audioBuffer, channels, sampleRate, duration, numberOfChannels, fileName, fileSize }
 */
export async function decodeAudioToPcm(input, onProgress) {
    const ctx = getAudioContext();
    let arrayBuffer;
    let fileName = 'audio';
    let fileSize = 0;

    if (input instanceof File || input instanceof Blob) {
        fileName = input.name || 'audio.wav';
        fileSize = input.size || 0;
        if (onProgress) onProgress({ phase: 'reading', percent: 20, message: 'Lendo arquivo local...' });
        arrayBuffer = await input.arrayBuffer();
    } else if (typeof input === 'string') {
        // É uma URL
        fileName = input.split('/').pop().split('?')[0] || 'audio.mp3';
        if (onProgress) onProgress({ phase: 'fetching', percent: 15, message: 'Baixando áudio...' });
        const response = await fetch(input, { credentials: 'same-origin' });
        if (!response.ok) {
            throw new Error(`Falha ao carregar áudio (${response.status} ${response.statusText})`);
        }
        const blob = await response.blob();
        fileSize = blob.size;
        arrayBuffer = await blob.arrayBuffer();
    } else if (input instanceof ArrayBuffer) {
        arrayBuffer = input;
        fileSize = input.byteLength;
    } else {
        throw new Error('Tipo de entrada inválido para decodificação de áudio.');
    }

    if (onProgress) onProgress({ phase: 'decoding', percent: 50, message: 'Decodificando PCM...' });

    // Clonar o buffer porque decodeAudioData pode desanexar (detach) o ArrayBuffer original
    const bufferCopy = arrayBuffer.slice(0);

    let audioBuffer;
    try {
        audioBuffer = await ctx.decodeAudioData(bufferCopy);
    } catch (err) {
        throw new Error(`Erro ao decodificar áudio. Certifique-se de que o arquivo não está corrompido. (${err.message || err})`);
    }

    if (onProgress) onProgress({ phase: 'extracting', percent: 90, message: 'Extraindo canais PCM...' });

    const numberOfChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const duration = audioBuffer.duration;
    const channels = [];

    for (let ch = 0; ch < numberOfChannels; ch++) {
        channels.push(audioBuffer.getChannelData(ch));
    }

    if (onProgress) onProgress({ phase: 'ready', percent: 100, message: 'PCM pronto para análise.' });

    return {
        audioBuffer,
        channels,
        sampleRate,
        duration,
        numberOfChannels,
        fileName,
        fileSize,
    };
}
