import React, { useState, useEffect } from 'react';
import { Download, Copy, FileSpreadsheet, Check, ListFilter, FileText, Loader2, Music, Sparkles } from 'lucide-react';
import { formatTime, formatDb } from '../../Audio/clipping/audioMath';
import { EXPORT_FORMATS, detectDefaultFormat, exportAndDownloadAudio } from '../../Audio/clipping/audioExporter';
import Swal from 'sweetalert2';

export default function ExportPanel({
    fileName = 'audio.wav',
    duration = 0,
    sampleRate = 44100,
    channels = 2,
    metrics = null,
    clippingEvents = [],
    repairedChannels = null,
    onOpenDetails = null,
}) {
    const [copiedReport, setCopiedReport] = useState(false);
    const [copiedCsv, setCopiedCsv] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [selectedFormat, setSelectedFormat] = useState(() => detectDefaultFormat(fileName));

    // Atualiza o formato sugerido caso o usuário troque o arquivo carregado
    useEffect(() => {
        if (fileName) {
            setSelectedFormat(detectDefaultFormat(fileName));
        }
    }, [fileName]);

    const handleCopyReport = () => {
        if (!metrics) return;

        const dcText = metrics.dcOffset?.overallDbfs !== undefined
            ? formatDb(metrics.dcOffset.overallDbfs, 'dBFS')
            : 'N/A';

        const report = `Detector de Clipping e De-Clipper - Relatório Técnico

Arquivo:
${fileName}

Duração:
${formatTime(duration)}

Sample Rate:
${sampleRate.toLocaleString()} Hz

Canais:
${channels}

True Peak:
${formatDb(metrics.truePeakDbtp, 'dBTP')}

Sample Peak:
${formatDb(metrics.samplePeakDbfs, 'dBFS')}

Sequências clipadas:
${metrics.clippedSequences || 0}

Samples clipados:
${metrics.clippedSamples || 0}

Maior sequência:
${metrics.largestClippingSequence || 0} samples

DC Offset:
${dcText}

Threshold:
${metrics.thresholdDbfs ? metrics.thresholdDbfs.toFixed(1) : '-0.1'} dBFS
`;

        navigator.clipboard.writeText(report);
        setCopiedReport(true);
        setTimeout(() => setCopiedReport(false), 2500);
    };

    const handleCopyCsv = () => {
        if (!clippingEvents || clippingEvents.length === 0) {
            navigator.clipboard.writeText('event_id,start_sample,end_sample,length_samples,start_time,end_time,duration_ms,channel,peak_dbfs\n');
            setCopiedCsv(true);
            setTimeout(() => setCopiedCsv(false), 2500);
            return;
        }

        const headers = 'event_id,start_sample,end_sample,length_samples,start_time,end_time,duration_ms,channel,peak_dbfs';
        const rows = clippingEvents.map(evt => 
            `${evt.id},${evt.startSample},${evt.endSample},${evt.lengthSamples},${evt.startTime.toFixed(4)},${evt.endTime.toFixed(4)},${evt.durationMs.toFixed(2)},${evt.channelLabel},${evt.peakDbfs.toFixed(2)}`
        );

        const csvContent = [headers, ...rows].join('\n');
        navigator.clipboard.writeText(csvContent);
        setCopiedCsv(true);
        setTimeout(() => setCopiedCsv(false), 2500);
    };

    const handleDownloadRepairedAudio = async () => {
        if (!repairedChannels || repairedChannels.length === 0) return;
        setIsExporting(true);
        setExportProgress(0);

        try {
            const result = await exportAndDownloadAudio({
                channels: repairedChannels,
                sampleRate,
                fileName,
                formatKey: selectedFormat,
                onProgress: ({ percent }) => {
                    setExportProgress(percent);
                },
            });

            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3500,
                timerProgressBar: true,
                background: '#ffffff',
                color: '#0f172a',
            });

            Toast.fire({
                icon: 'success',
                title: 'Download iniciado!',
                text: `${result.fileName} gerado com sucesso.`,
            });
        } catch (err) {
            console.error('Erro ao exportar áudio:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Exportação',
                text: `Não foi possível gerar o arquivo: ${err.message || 'Erro desconhecido'}`,
                background: '#ffffff',
                color: '#0f172a',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setIsExporting(false);
            setExportProgress(0);
        }
    };

    const currentFormatObj = EXPORT_FORMATS.find(f => f.key === selectedFormat) || EXPORT_FORMATS[0];

    return (
        <div className="w-full bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-4">
            {/* Botões de Ação para Relatório e Detalhes */}
            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                {onOpenDetails && (
                    <button
                        type="button"
                        onClick={onOpenDetails}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-200 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                        <ListFilter className="w-4 h-4 text-purple-600" />
                        Detalhes ({clippingEvents.length})
                    </button>
                )}

                <button
                    type="button"
                    onClick={handleCopyReport}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium border border-slate-200 transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95"
                >
                    {copiedReport ? <Check className="w-4 h-4 text-emerald-600" /> : <FileText className="w-4 h-4 text-slate-500" />}
                    {copiedReport ? 'Relatório Copiado!' : 'Copiar relatório'}
                </button>

                <button
                    type="button"
                    onClick={handleCopyCsv}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium border border-slate-200 transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95"
                >
                    {copiedCsv ? <Check className="w-4 h-4 text-emerald-600" /> : <FileSpreadsheet className="w-4 h-4 text-slate-500" />}
                    {copiedCsv ? 'CSV Copiado!' : 'Copiar CSV'}
                </button>
            </div>

            {/* Exportação de Áudio Corrigido (MP3 / WAV) */}
            {repairedChannels && (
                <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
                    <div className="relative">
                        <select
                            value={selectedFormat}
                            disabled={isExporting}
                            onChange={(e) => setSelectedFormat(e.target.value)}
                            className="px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 transition-all cursor-pointer disabled:opacity-50"
                        >
                            <optgroup label="Arquivos MP3 (Comprimido)">
                                {EXPORT_FORMATS.filter(f => f.type === 'mp3').map(fmt => (
                                    <option key={fmt.key} value={fmt.key}>
                                        {fmt.label} — {fmt.sublabel}
                                    </option>
                                ))}
                            </optgroup>
                            <optgroup label="Arquivos WAV (Sem Perdas)">
                                {EXPORT_FORMATS.filter(f => f.type === 'wav').map(fmt => (
                                    <option key={fmt.key} value={fmt.key}>
                                        {fmt.label} — {fmt.sublabel}
                                    </option>
                                ))}
                            </optgroup>
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={handleDownloadRepairedAudio}
                        disabled={isExporting}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-95 flex items-center gap-2 flex-shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {isExporting ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin text-white" />
                                <span>Exportando {currentFormatObj.extension.toUpperCase()} ({exportProgress}%)...</span>
                            </>
                        ) : (
                            <>
                                <Download className="w-4 h-4" />
                                <span>Baixar áudio corrigido ({currentFormatObj.extension.toUpperCase()})</span>
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
}
