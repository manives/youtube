import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import Swal from 'sweetalert2';
import {
    Scissors,
    Play,
    Pause,
    Save,
    RotateCcw,
    X,
    Clock,
    Check,
    AlertCircle,
    Copy,
    RefreshCw,
    Download,
    Loader2
} from 'lucide-react';
import { encodeWav } from '@/Audio/clipping/wavEncoder';
import { EXPORT_FORMATS, exportAndDownloadAudio } from '@/Audio/clipping/audioExporter';

export default function AudioCropModal({ isOpen, onClose, recording, onSaved }) {
    if (!isOpen || !recording) return null;

    const [isLoadingAudio, setIsLoadingAudio] = useState(true);
    const [loadingMessage, setLoadingMessage] = useState('Carregando áudio do servidor...');
    const [audioBuffer, setAudioBuffer] = useState(null);
    const [audioDuration, setAudioDuration] = useState(0);

    // Tempos de início e fim do corte (em segundos)
    const [startTime, setStartTime] = useState(0);
    const [endTime, setEndTime] = useState(0);

    // Estado do preview de áudio
    const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
    const [currentPlayhead, setCurrentPlayhead] = useState(0);

    // Modo de salvamento: 'replace' (substituir atual) ou 'new' (criar nova gravação)
    const [saveMode, setSaveMode] = useState('replace');
    const [newTitle, setNewTitle] = useState(`${recording.file_name} (Recorte)`);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedFormat, setSelectedFormat] = useState('mp3_320');
    const [isExportingCrop, setIsExportingCrop] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);

    // Referências de Áudio e Canvas
    const audioContextRef = useRef(null);
    const sourceNodeRef = useRef(null);
    const playheadIntervalRef = useRef(null);
    const canvasRef = useRef(null);
    const playheadStartTimeRef = useRef(0);
    const playheadStartOffsetRef = useRef(0);
    const isDraggingRef = useRef(null); // 'start' | 'end' | 'playhead' | null

    // Formatação de segundos
    const formatTime = (sec) => {
        if (isNaN(sec) || !isFinite(sec) || sec < 0) return '00:00.0';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        const ms = Math.floor((sec % 1) * 10);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${ms}`;
    };

    // Parar reprodução do preview
    const stopPreview = useCallback(() => {
        if (sourceNodeRef.current) {
            try {
                sourceNodeRef.current.stop();
                sourceNodeRef.current.disconnect();
            } catch (e) {
                // Ignore
            }
            sourceNodeRef.current = null;
        }
        if (playheadIntervalRef.current) {
            clearInterval(playheadIntervalRef.current);
            playheadIntervalRef.current = null;
        }
        setIsPreviewPlaying(false);
    }, []);

    // Carregar e decodificar o arquivo de áudio
    useEffect(() => {
        let isMounted = true;

        async function loadAudio() {
            try {
                setIsLoadingAudio(true);
                setLoadingMessage('Baixando áudio original...');

                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                const audioCtx = new AudioCtx();
                audioContextRef.current = audioCtx;

                const response = await fetch(recording.stream_url);
                if (!response.ok) throw new Error('Não foi possível carregar o fluxo de áudio.');

                const arrayBuffer = await response.arrayBuffer();
                if (!isMounted) return;

                setLoadingMessage('Decodificando forma de onda...');
                const decoded = await audioCtx.decodeAudioData(arrayBuffer);
                if (!isMounted) return;

                const dur = decoded.duration;
                setAudioBuffer(decoded);
                setAudioDuration(dur);
                setStartTime(0);
                setEndTime(dur);
                setCurrentPlayhead(0);
                setIsLoadingAudio(false);
            } catch (err) {
                console.error('Erro ao decodificar áudio:', err);
                if (isMounted) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro ao carregar áudio',
                        text: 'Não foi possível decodificar a gravação para recorte.',
                        confirmButtonColor: '#4f46e5',
                    });
                    onClose();
                }
            }
        }

        loadAudio();

        return () => {
            isMounted = false;
            stopPreview();
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                try {
                    audioContextRef.current.close();
                } catch (e) {
                    // Ignore
                }
            }
        };
    }, [recording.stream_url, onClose, stopPreview]);

    // Desenhar a forma de onda e a área de seleção
    const drawWaveform = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !audioBuffer) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        const totalDuration = audioBuffer.duration;

        ctx.clearRect(0, 0, width, height);

        // Fundo suave
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, width, height);

        const channelData = audioBuffer.getChannelData(0);
        const numBars = Math.floor(width / 3.5);
        const samplesPerBar = Math.floor(channelData.length / numBars);

        const startX = (startTime / totalDuration) * width;
        const endX = (endTime / totalDuration) * width;
        const playheadX = (currentPlayhead / totalDuration) * width;

        // Desenhar barras de amplitude
        for (let i = 0; i < numBars; i++) {
            const x = (i / numBars) * width;
            let max = 0;
            const startSample = i * samplesPerBar;
            const endSample = Math.min(startSample + samplesPerBar, channelData.length);

            // Calcula o pico do bloco
            for (let s = startSample; s < endSample; s += 8) {
                const val = Math.abs(channelData[s]);
                if (val > max) max = val;
            }

            const barHeight = Math.max(2, max * (height * 0.85));
            const y = (height - barHeight) / 2;

            // Diferenciação de cor: dentro da seleção vs fora
            const isInsideSelection = x >= startX && x <= endX;

            if (isInsideSelection) {
                // Gradiente Índigo / Violeta vibrante para a área selecionada
                const grad = ctx.createLinearGradient(0, y, 0, y + barHeight);
                grad.addColorStop(0, '#6366f1');
                grad.addColorStop(1, '#8b5cf6');
                ctx.fillStyle = grad;
            } else {
                // Tom atenuado para o trecho que será cortado fora
                ctx.fillStyle = '#cbd5e1';
            }

            ctx.fillRect(x, y, 2.2, barHeight);
        }

        // Overlay sombreado nas áreas não selecionadas
        ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
        ctx.fillRect(0, 0, startX, height);
        ctx.fillRect(endX, 0, width - endX, height);

        // Linha e Marcador de Início (Verde)
        ctx.fillStyle = '#10b981';
        ctx.fillRect(startX - 1.5, 0, 3, height);
        ctx.beginPath();
        ctx.arc(startX, 10, 6, 0, Math.PI * 2);
        ctx.fill();

        // Linha e Marcador de Fim (Vermelho)
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(endX - 1.5, 0, 3, height);
        ctx.beginPath();
        ctx.arc(endX, height - 10, 6, 0, Math.PI * 2);
        ctx.fill();

        // Indicador de Playhead (Cursor de Reprodução Atual)
        if (currentPlayhead >= 0) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(playheadX - 1, 0, 2, height);
            ctx.beginPath();
            ctx.arc(playheadX, height / 2, 4, 0, Math.PI * 2);
            ctx.fill();
        }
    }, [audioBuffer, startTime, endTime, currentPlayhead]);

    // Redesenha a waveform sempre que os tempos mudam
    useEffect(() => {
        drawWaveform();
    }, [drawWaveform]);

    // Iniciar / Pausar Preview da seleção de corte
    const handleTogglePreview = () => {
        if (!audioBuffer || !audioContextRef.current) return;

        if (isPreviewPlaying) {
            stopPreview();
            return;
        }

        const audioCtx = audioContextRef.current;
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        // Inicia a partir do ponto atual se estiver dentro do intervalo, ou do início do corte
        const playFrom =
            currentPlayhead >= startTime && currentPlayhead < endTime ? currentPlayhead : startTime;

        const durationToPlay = Math.max(0.05, endTime - playFrom);

        const source = audioCtx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioCtx.destination);

        source.onended = () => {
            stopPreview();
            setCurrentPlayhead(startTime);
        };

        source.start(0, playFrom, durationToPlay);
        sourceNodeRef.current = source;
        setIsPreviewPlaying(true);

        playheadStartTimeRef.current = audioCtx.currentTime;
        playheadStartOffsetRef.current = playFrom;

        playheadIntervalRef.current = setInterval(() => {
            const elapsed = audioCtx.currentTime - playheadStartTimeRef.current;
            const currentPos = playheadStartOffsetRef.current + elapsed;

            if (currentPos >= endTime) {
                stopPreview();
                setCurrentPlayhead(startTime);
            } else {
                setCurrentPlayhead(currentPos);
            }
        }, 30);
    };

    // Ajustes finos nos tempos de início e fim
    const adjustStartTime = (delta) => {
        const next = Math.max(0, Math.min(startTime + delta, endTime - 0.1));
        setStartTime(parseFloat(next.toFixed(2)));
        if (currentPlayhead < next) setCurrentPlayhead(next);
    };

    const adjustEndTime = (delta) => {
        const next = Math.min(audioDuration, Math.max(endTime + delta, startTime + 0.1));
        setEndTime(parseFloat(next.toFixed(2)));
        if (currentPlayhead > next) setCurrentPlayhead(next);
    };

    // Cliques e arrastes no Canvas da forma de onda
    const handleCanvasMouseDown = (e) => {
        const canvas = canvasRef.current;
        if (!canvas || !audioDuration) return;

        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickRatio = clickX / rect.width;
        const targetTime = clickRatio * audioDuration;

        const startX = (startTime / audioDuration) * rect.width;
        const endX = (endTime / audioDuration) * rect.width;

        // Verifica proximidade dos marcadores (raio de 12px)
        if (Math.abs(clickX - startX) <= 12) {
            isDraggingRef.current = 'start';
        } else if (Math.abs(clickX - endX) <= 12) {
            isDraggingRef.current = 'end';
        } else {
            // Posiciona o cursor de playhead
            isDraggingRef.current = 'playhead';
            setCurrentPlayhead(targetTime);
            if (isPreviewPlaying) {
                stopPreview();
            }
        }
    };

    const handleCanvasMouseMove = (e) => {
        if (!isDraggingRef.current) return;
        const canvas = canvasRef.current;
        if (!canvas || !audioDuration) return;

        const rect = canvas.getBoundingClientRect();
        const clickX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
        const targetTime = (clickX / rect.width) * audioDuration;

        if (isDraggingRef.current === 'start') {
            const newStart = Math.max(0, Math.min(targetTime, endTime - 0.2));
            setStartTime(parseFloat(newStart.toFixed(2)));
        } else if (isDraggingRef.current === 'end') {
            const newEnd = Math.min(audioDuration, Math.max(targetTime, startTime + 0.2));
            setEndTime(parseFloat(newEnd.toFixed(2)));
        } else if (isDraggingRef.current === 'playhead') {
            setCurrentPlayhead(targetTime);
        }
    };

    const handleCanvasMouseUp = () => {
        isDraggingRef.current = null;
    };

    // Executar e Salvar o Recorte
    const handleSaveCrop = async () => {
        if (!audioBuffer) return;

        const cutDuration = endTime - startTime;
        if (cutDuration < 0.2) {
            Swal.fire({
                icon: 'warning',
                title: 'Seleção muito curta',
                text: 'O trecho selecionado precisa ter pelo menos 0,2 segundos.',
                confirmButtonColor: '#4f46e5',
            });
            return;
        }

        try {
            setIsSaving(true);
            stopPreview();

            // 1. Extrai o trecho PCM correspondente das amostras
            const sampleRate = audioBuffer.sampleRate;
            const startSample = Math.max(0, Math.floor(startTime * sampleRate));
            const endSample = Math.min(audioBuffer.length, Math.floor(endTime * sampleRate));

            const slicedChannels = [];
            for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
                const orig = audioBuffer.getChannelData(c);
                slicedChannels.push(orig.slice(startSample, endSample));
            }

            // 2. Codifica instantaneamente em WAV 16-bit PCM puro (sem necessidade de ffmpeg no backend)
            const { blob: croppedWavBlob } = encodeWav(slicedChannels, sampleRate, 16);

            // 3. Monta o formulário de envio
            const formData = new FormData();
            formData.append('audio', croppedWavBlob, 'recorte.wav');
            formData.append('duration', cutDuration.toFixed(2));

            if (saveMode === 'replace') {
                formData.append('file_name', recording.file_name);
                const res = await axios.post(`/api/recordings/${recording.id}/replace`, formData);
                if (res.data?.success) {
                    Swal.fire({
                        toast: true,
                        position: 'top-end',
                        icon: 'success',
                        title: 'Gravação original atualizada com sucesso!',
                        showConfirmButton: false,
                        timer: 3000,
                    });
                    if (onSaved) onSaved(res.data.recording, 'replace');
                    onClose();
                }
            } else {
                const finalTitle = newTitle.trim() || `${recording.file_name} (Recorte)`;
                formData.append('file_name', finalTitle);
                const res = await axios.post('/api/recordings', formData);
                if (res.data?.success) {
                    Swal.fire({
                        toast: true,
                        position: 'top-end',
                        icon: 'success',
                        title: 'Novo arquivo recortado salvo com sucesso!',
                        showConfirmButton: false,
                        timer: 3000,
                    });
                    if (onSaved) onSaved(res.data.recording, 'new');
                    onClose();
                }
            }
        } catch (err) {
            console.error('Erro ao salvar recorte:', err);
            Swal.fire({
                icon: 'error',
                title: 'Falha ao salvar recorte',
                text: err.response?.data?.message || err.message || 'Ocorreu um erro ao enviar o arquivo recortado.',
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Baixar o trecho recortado diretamente no formato escolhido (MP3 / WAV)
    const handleDownloadCroppedAudio = async () => {
        if (!audioBuffer || isExportingCrop) return;

        const cutDuration = endTime - startTime;
        if (cutDuration < 0.2) {
            Swal.fire({
                icon: 'warning',
                title: 'Seleção muito curta',
                text: 'O trecho selecionado precisa ter pelo menos 0,2 segundos.',
                confirmButtonColor: '#4f46e5',
            });
            return;
        }

        try {
            setIsExportingCrop(true);
            setExportProgress(0);
            stopPreview();

            const sampleRate = audioBuffer.sampleRate;
            const startSample = Math.max(0, Math.floor(startTime * sampleRate));
            const endSample = Math.min(audioBuffer.length, Math.floor(endTime * sampleRate));

            const slicedChannels = [];
            for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
                const orig = audioBuffer.getChannelData(c);
                slicedChannels.push(orig.slice(startSample, endSample));
            }

            const baseTitle = saveMode === 'new' && newTitle.trim() ? newTitle.trim() : `${recording.file_name}_recorte`;
            const result = await exportAndDownloadAudio({
                channels: slicedChannels,
                sampleRate,
                fileName: baseTitle,
                formatKey: selectedFormat,
                suffix: '',
                onProgress: ({ percent }) => {
                    setExportProgress(percent);
                },
            });

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Download iniciado!',
                text: `${result.fileName} gerado com sucesso.`,
                showConfirmButton: false,
                timer: 3500,
                timerProgressBar: true,
            });
        } catch (err) {
            console.error('Erro ao exportar recorte:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Exportação',
                text: err.message || 'Não foi possível exportar o áudio recortado.',
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setIsExportingCrop(false);
            setExportProgress(0);
        }
    };

    const currentFormatObj = EXPORT_FORMATS.find((f) => f.key === selectedFormat) || EXPORT_FORMATS[0];

    return createPortal(
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn"
            onMouseUp={handleCanvasMouseUp}
        >
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]">
                {/* Modal Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-2.5">
                        <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                            <Scissors className="w-5 h-5" />
                        </span>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Recortar Áudio
                            </h3>
                            <p className="text-xs text-slate-500 truncate max-w-md">
                                {recording.file_name}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={isSaving}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 space-y-6 overflow-y-auto flex-1">
                    {isLoadingAudio ? (
                        <div className="py-16 flex flex-col items-center justify-center space-y-3">
                            <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
                            <p className="text-sm font-semibold text-slate-700">{loadingMessage}</p>
                            <p className="text-xs text-slate-400">Processando áudio localmente no navegador...</p>
                        </div>
                    ) : (
                        <>
                            {/* Waveform Canvas Interativo */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                                        Total: <strong className="text-slate-800">{formatTime(audioDuration)}</strong>
                                    </span>

                                    <div className="flex items-center gap-3">
                                        <span className="flex items-center gap-1 text-emerald-700 font-medium">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                                            Início: {formatTime(startTime)}
                                        </span>
                                        <span className="flex items-center gap-1 text-rose-700 font-medium">
                                            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                                            Fim: {formatTime(endTime)}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold border border-indigo-200/80">
                                            Corte: {formatTime(endTime - startTime)}
                                        </span>
                                    </div>
                                </div>

                                <div className="relative border border-slate-200/90 rounded-2xl overflow-hidden bg-slate-50 shadow-inner select-none cursor-crosshair">
                                    <canvas
                                        ref={canvasRef}
                                        width={800}
                                        height={130}
                                        className="w-full h-32 block"
                                        onMouseDown={handleCanvasMouseDown}
                                        onMouseMove={handleCanvasMouseMove}
                                    />
                                </div>
                                <p className="text-[11px] text-slate-400 text-center">
                                    Dica: Clique ou arraste os marcadores verde (início) e vermelho (fim) diretamente na forma de onda.
                                </p>
                            </div>

                            {/* Controles de Ajuste Fino e Reprodução */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/70 items-center">
                                {/* Ponto de Início */}
                                <div className="space-y-1.5 text-center sm:text-left">
                                    <label className="text-xs font-bold text-slate-700 block">
                                        Ponto de Início
                                    </label>
                                    <div className="text-base font-mono font-bold text-emerald-700">
                                        {formatTime(startTime)}
                                    </div>
                                    <div className="flex items-center gap-1 justify-center sm:justify-start">
                                        <button
                                            onClick={() => adjustStartTime(-1)}
                                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                                        >
                                            -1s
                                        </button>
                                        <button
                                            onClick={() => adjustStartTime(-0.1)}
                                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                                        >
                                            -0.1s
                                        </button>
                                        <button
                                            onClick={() => adjustStartTime(0.1)}
                                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                                        >
                                            +0.1s
                                        </button>
                                        <button
                                            onClick={() => adjustStartTime(1)}
                                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                                        >
                                            +1s
                                        </button>
                                    </div>
                                </div>

                                {/* Botão Central: Ouvir Recorte */}
                                <div className="flex flex-col items-center justify-center space-y-1">
                                    <button
                                        onClick={handleTogglePreview}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer ${
                                            isPreviewPlaying
                                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                        }`}
                                    >
                                        {isPreviewPlaying ? (
                                            <>
                                                <Pause className="w-4 h-4" />
                                                <span>Pausar Preview</span>
                                            </>
                                        ) : (
                                            <>
                                                <Play className="w-4 h-4 fill-white ml-0.5" />
                                                <span>Ouvir Seleção</span>
                                            </>
                                        )}
                                    </button>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                        Cursor: {formatTime(currentPlayhead)}
                                    </span>
                                </div>

                                {/* Ponto de Fim */}
                                <div className="space-y-1.5 text-center sm:text-right">
                                    <label className="text-xs font-bold text-slate-700 block">
                                        Ponto de Término
                                    </label>
                                    <div className="text-base font-mono font-bold text-rose-700">
                                        {formatTime(endTime)}
                                    </div>
                                    <div className="flex items-center gap-1 justify-center sm:justify-end">
                                        <button
                                            onClick={() => adjustEndTime(-1)}
                                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                                        >
                                            -1s
                                        </button>
                                        <button
                                            onClick={() => adjustEndTime(-0.1)}
                                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                                        >
                                            -0.1s
                                        </button>
                                        <button
                                            onClick={() => adjustEndTime(0.1)}
                                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                                        >
                                            +0.1s
                                        </button>
                                        <button
                                            onClick={() => adjustEndTime(1)}
                                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                                        >
                                            +1s
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Opções de Salvamento */}
                            <div className="space-y-3 pt-2">
                                <label className="text-xs font-bold text-slate-700 block">
                                    Como deseja salvar o recorte?
                                </label>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <label
                                        className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                                            saveMode === 'replace'
                                                ? 'bg-indigo-50/50 border-indigo-300 ring-2 ring-indigo-500/20'
                                                : 'bg-white border-slate-200 hover:border-slate-300'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="saveMode"
                                            value="replace"
                                            checked={saveMode === 'replace'}
                                            onChange={() => setSaveMode('replace')}
                                            className="mt-0.5 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                        />
                                        <div className="text-xs">
                                            <span className="font-bold text-slate-800 block">
                                                Substituir Gravação Original
                                            </span>
                                            <span className="text-slate-500">
                                                Aplica o corte diretamente e atualiza a gravação existente.
                                            </span>
                                        </div>
                                    </label>

                                    <label
                                        className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                                            saveMode === 'new'
                                                ? 'bg-indigo-50/50 border-indigo-300 ring-2 ring-indigo-500/20'
                                                : 'bg-white border-slate-200 hover:border-slate-300'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="saveMode"
                                            value="new"
                                            checked={saveMode === 'new'}
                                            onChange={() => setSaveMode('new')}
                                            className="mt-0.5 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                        />
                                        <div className="text-xs">
                                            <span className="font-bold text-slate-800 block">
                                                Salvar como Nova Gravação
                                            </span>
                                            <span className="text-slate-500">
                                                Mantém a gravação original intacta e cria um novo arquivo.
                                            </span>
                                        </div>
                                    </label>
                                </div>

                                {saveMode === 'new' && (
                                    <div className="pt-1">
                                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                                            Título da nova gravação:
                                        </label>
                                        <input
                                            type="text"
                                            value={newTitle}
                                            onChange={(e) => setNewTitle(e.target.value)}
                                            placeholder="Digite o título da nova gravação..."
                                            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                                        />
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                    <button
                        onClick={onClose}
                        disabled={isSaving || isExportingCrop}
                        className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                    >
                        Cancelar
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Download Direto do Recorte em Múltiplos Formatos */}
                        <div className="flex items-center gap-1.5">
                            <select
                                value={selectedFormat}
                                disabled={isLoadingAudio || isSaving || isExportingCrop}
                                onChange={(e) => setSelectedFormat(e.target.value)}
                                className="px-2.5 py-2 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer disabled:opacity-50"
                                title="Formato para baixar o recorte"
                            >
                                <optgroup label="Arquivos MP3 (Comprimido)">
                                    {EXPORT_FORMATS.filter((f) => f.type === 'mp3').map((fmt) => (
                                        <option key={fmt.key} value={fmt.key}>
                                            {fmt.label} — {fmt.sublabel}
                                        </option>
                                    ))}
                                </optgroup>
                                <optgroup label="Arquivos WAV (Sem Perdas)">
                                    {EXPORT_FORMATS.filter((f) => f.type === 'wav').map((fmt) => (
                                        <option key={fmt.key} value={fmt.key}>
                                            {fmt.label} — {fmt.sublabel}
                                        </option>
                                    ))}
                                </optgroup>
                            </select>

                            <button
                                type="button"
                                onClick={handleDownloadCroppedAudio}
                                disabled={isLoadingAudio || isSaving || isExportingCrop}
                                className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                                title="Baixar trecho selecionado no formato escolhido"
                            >
                                {isExportingCrop ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>Exportando ({exportProgress}%)...</span>
                                    </>
                                ) : (
                                    <>
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Baixar Recorte ({currentFormatObj.extension.toUpperCase()})</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <button
                            onClick={handleSaveCrop}
                            disabled={isLoadingAudio || isSaving || isExportingCrop}
                            className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-100 flex items-center gap-2 transition-all transform hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
                        >
                            {isSaving ? (
                                <>
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    <span>Processando e salvando...</span>
                                </>
                            ) : (
                                <>
                                    <Save className="w-4 h-4" />
                                    <span>
                                        {saveMode === 'replace' ? 'Salvar e Substituir' : 'Salvar Novo Arquivo'}
                                    </span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
