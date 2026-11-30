import { linearToDb } from './audioMath';

/**
 * Calcula o DC Offset dos canais de áudio
 * 
 * @param {Float32Array[]} channels 
 * @returns {object} { channelOffsets, overallMean, overallDbfs, isAbnormal, abnormalWarning }
 */
export function calculateDcOffset(channels) {
    const numChannels = channels.length;
    const totalSamples = channels[0]?.length || 0;

    if (totalSamples === 0) {
        return {
            channelOffsets: [],
            overallMean: 0,
            overallDbfs: -140,
            overallPercent: 0,
            isAbnormal: false,
        };
    }

    const channelOffsets = [];
    let sumTotal = 0;

    for (let ch = 0; ch < numChannels; ch++) {
        const data = channels[ch];
        let chSum = 0;

        for (let i = 0; i < totalSamples; i++) {
            chSum += data[i];
        }

        const mean = chSum / totalSamples;
        const absMean = Math.abs(mean);
        const dbfs = linearToDb(absMean);
        const percent = absMean * 100;

        sumTotal += mean;

        channelOffsets.push({
            channel: ch,
            channelLabel: numChannels === 1 ? 'Mono' : (ch === 0 ? 'L' : 'R'),
            mean,
            absMean,
            dbfs,
            percent,
            isAbnormal: absMean > 0.001 || dbfs > -40, // Mais de 0.1% ou > -40 dBFS
        });
    }

    const overallMean = sumTotal / numChannels;
    const overallAbsMean = Math.abs(overallMean);
    const overallDbfs = linearToDb(overallAbsMean);
    const overallPercent = overallAbsMean * 100;
    const isAbnormal = overallAbsMean > 0.001 || overallDbfs > -40;

    return {
        channelOffsets,
        overallMean,
        overallAbsMean,
        overallDbfs,
        overallPercent,
        isAbnormal,
        abnormalWarning: isAbnormal ? 'DC Offset anormal detectado (> -40 dBFS). Recomenda-se filtro passa-altas.' : null,
    };
}
