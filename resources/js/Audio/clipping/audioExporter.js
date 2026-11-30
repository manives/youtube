import { encodeWav, triggerBlobDownload } from './wavEncoder';
import { encodeMp3 } from './mp3Encoder';

export const EXPORT_FORMATS = [
    {
        key: 'mp3_320',
        label: 'MP3 320 kbps',
        sublabel: 'Alta Qualidade',
        group: 'MP3 (Comprimido)',
        extension: 'mp3',
        type: 'mp3',
        bitrate: 320,
        badge: 'Popular',
        desc: 'Fidelidade máxima para áudio distribuído ou reprodução cotidiana',
    },
    {
        key: 'mp3_256',
        label: 'MP3 256 kbps',
        sublabel: 'Qualidade Superior',
        group: 'MP3 (Comprimido)',
        extension: 'mp3',
        type: 'mp3',
        bitrate: 256,
        badge: 'Equilibrado',
        desc: 'Excelente balanço entre fidelidade e tamanho compacto',
    },
    {
        key: 'mp3_192',
        label: 'MP3 192 kbps',
        sublabel: 'Padrão Web',
        group: 'MP3 (Comprimido)',
        extension: 'mp3',
        type: 'mp3',
        bitrate: 192,
        badge: 'Leve',
        desc: 'Formato versátil para testes rápidos ou mensagens',
    },
    {
        key: 'mp3_128',
        label: 'MP3 128 kbps',
        sublabel: 'Compacto',
        group: 'MP3 (Comprimido)',
        extension: 'mp3',
        type: 'mp3',
        bitrate: 128,
        badge: 'Compacto',
        desc: 'Menor tamanho de arquivo para tráfego reduzido',
    },
    {
        key: 'wav_16',
        label: 'WAV 16-bit',
        sublabel: 'Qualidade CD (Lossless)',
        group: 'WAV (Sem Perdas)',
        extension: 'wav',
        type: 'wav',
        bitDepth: 16,
        badge: 'Padrão CD',
        desc: 'Áudio PCM linear não comprimido compatível com todos os reprodutores',
    },
    {
        key: 'wav_24',
        label: 'WAV 24-bit',
        sublabel: 'Estúdio Hi-Res (144 dB)',
        group: 'WAV (Sem Perdas)',
        extension: 'wav',
        type: 'wav',
        bitDepth: 24,
        badge: 'Alta Resolução',
        desc: 'Resolução profissional para pós-produção e masterização',
    },
    {
        key: 'wav_32',
        label: 'WAV 32-bit Float',
        sublabel: 'Ponto Flutuante (Headroom Total)',
        group: 'WAV (Sem Perdas)',
        extension: 'wav',
        type: 'wav',
        bitDepth: 32,
        badge: 'Float',
        desc: 'Máxima precisão de cálculo matemático sem risco de truncamento',
    },
];

/**
 * Detecta o formato inicial recomendado com base no arquivo de origem enviado pelo usuário
 */
export function detectDefaultFormat(fileName) {
    if (!fileName) return 'mp3_320';
    const lower = fileName.toLowerCase();
    if (lower.endsWith('.wav')) {
        return 'wav_16';
    }
    if (lower.endsWith('.mp3')) {
        return 'mp3_320';
    }
    // Outros formatos comprimidos comuns (ex: m4a, aac, ogg, webm) -> mp3_320
    return 'mp3_320';
}

/**
 * Executa a exportação do áudio corrigido no formato escolhido e dispara o download no navegador
 */
export async function exportAndDownloadAudio({
    channels,
    sampleRate,
    fileName = 'audio',
    formatKey = 'mp3_320',
    suffix = '_declipped',
    onProgress = null,
}) {
    const format = EXPORT_FORMATS.find((f) => f.key === formatKey) || EXPORT_FORMATS[0];
    const rawBaseName = fileName.replace(/\.(mp3|wav|webm|ogg|m4a|flac|aac)$/i, '');
    const baseName = rawBaseName.replace(/[/:\\*?<>|"]/g, '-').trim() || 'audio';
    const prefixSuffix = suffix ? `${suffix}_` : '_';

    let blob;
    let finalFileName = '';

    if (format.type === 'mp3') {
        const result = await encodeMp3(channels, sampleRate, format.bitrate, onProgress);
        blob = result.blob;
        finalFileName = `${baseName}${prefixSuffix}${format.bitrate}kbps.mp3`;
    } else if (format.type === 'wav') {
        if (onProgress) onProgress({ percent: 50 });
        const result = encodeWav(channels, sampleRate, format.bitDepth);
        blob = result.blob;
        const tag = format.bitDepth === 32 ? '32bit_float' : `${format.bitDepth}bit`;
        finalFileName = `${baseName}${prefixSuffix}${tag}.wav`;
        if (onProgress) onProgress({ percent: 100 });
    } else {
        throw new Error(`Formato de exportação não suportado: ${formatKey}`);
    }

    triggerBlobDownload(blob, finalFileName);

    return {
        fileName: finalFileName,
        blob,
        format,
    };
}
