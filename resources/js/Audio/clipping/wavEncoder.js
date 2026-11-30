/**
 * WAV PCM / Float Encoder para navegador (16-bit, 24-bit e 32-bit float)
 * Converte Float32Array[] em Blob áudio/wav puro sem round-trips ao servidor.
 */

export function encodeWav(channels, sampleRate, bitDepth = 16) {
    const numChannels = channels.length;
    const numSamples = channels[0].length;
    const isFloat = bitDepth === 32;
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = numSamples * blockAlign;
    const bufferSize = 44 + dataSize;

    const buffer = new ArrayBuffer(bufferSize);
    const view = new DataView(buffer);

    // Escrever string ASCII
    function writeString(offset, string) {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    }

    // RIFF chunk descriptor
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');

    // fmt sub-chunk
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);           // SubChunk1Size (16 para PCM / Float linear)
    view.setUint16(20, isFloat ? 3 : 1, true); // 1 para PCM, 3 para IEEE Float
    view.setUint16(22, numChannels, true);  // NumChannels
    view.setUint32(24, sampleRate, true);   // SampleRate
    view.setUint32(28, byteRate, true);     // ByteRate
    view.setUint16(32, blockAlign, true);   // BlockAlign
    view.setUint16(34, bitDepth, true);     // BitsPerSample

    // data sub-chunk
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    // Intercalar amostras PCM dos canais
    let offset = 44;

    if (bitDepth === 16) {
        for (let i = 0; i < numSamples; i++) {
            for (let ch = 0; ch < numChannels; ch++) {
                let sample = channels[ch][i];
                // Limitar entre -1.0 e 1.0 para evitar wrap-around
                sample = Math.max(-1, Math.min(1, sample));
                // Converter para int16 (-32768 a 32767)
                const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
                view.setInt16(offset, intSample, true);
                offset += 2;
            }
        }
    } else if (bitDepth === 24) {
        for (let i = 0; i < numSamples; i++) {
            for (let ch = 0; ch < numChannels; ch++) {
                let sample = channels[ch][i];
                sample = Math.max(-1, Math.min(1, sample));
                const intSample = Math.round(sample < 0 ? sample * 0x800000 : sample * 0x7FFFFF);
                view.setUint8(offset, intSample & 0xFF);
                view.setUint8(offset + 1, (intSample >> 8) & 0xFF);
                view.setUint8(offset + 2, (intSample >> 16) & 0xFF);
                offset += 3;
            }
        }
    } else if (bitDepth === 32) {
        for (let i = 0; i < numSamples; i++) {
            for (let ch = 0; ch < numChannels; ch++) {
                view.setFloat32(offset, channels[ch][i], true);
                offset += 4;
            }
        }
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);

    return {
        blob,
        url,
        sizeBytes: bufferSize,
    };
}

/**
 * Dispara o download de um Blob no navegador
 */
export function triggerBlobDownload(blobOrUrl, filename) {
    const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        if (typeof blobOrUrl !== 'string') {
            URL.revokeObjectURL(url);
        }
    }, 1000);
}
