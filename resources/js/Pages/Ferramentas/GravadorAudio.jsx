import React, { useState, useRef, useEffect, useCallback } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import {
    Mic,
    Square,
    Play,
    Pause,
    Volume2,
    VolumeX,
    Download,
    Trash2,
    RefreshCw,
    AlertTriangle,
    CheckCircle2,
    Clock,
    HardDrive,
    Sliders,
    Edit3,
    Info,
    Radio,
    Sparkles,
    Disc,
    Scissors,
    Layers,
    ArrowRight,
    Loader2
} from 'lucide-react';
import AudioCropModal from './AudioCropModal';
import { EXPORT_FORMATS, exportAndDownloadAudio } from '@/Audio/clipping/audioExporter';
import { decodeAudioToPcm } from '@/Audio/clipping/audioDecoder';

export default function GravadorAudio({ auth, initialRecordings = [], maxFileSizeMb = 200 }) {
    // Lista de gravações salvas no servidor
    const [recordings, setRecordings] = useState(initialRecordings);
    const [isLoadingList, setIsLoadingList] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Estados de exportação/conversão multi-formato por gravação
    const [selectedFormats, setSelectedFormats] = useState({});
    const [exportingRecordingId, setExportingRecordingId] = useState(null);
    const [exportProgress, setExportProgress] = useState(0);
    const [exportPhase, setExportPhase] = useState('');

    // Estados da máquina de captura:
    // 'idle' | 'requesting' | 'recording' | 'paused' | 'processing' | 'uploading' | 'saved' | 'error'
    const [recordState, setRecordState] = useState('idle');
    const [statusMessage, setStatusMessage] = useState('');
    const [uploadProgress, setUploadProgress] = useState(0);
    const [recordingTime, setRecordingTime] = useState(0);
    const [recordingTitle, setRecordingTitle] = useState('');

    // Estado do Modal de Crop / Recorte
    const [isCropModalOpen, setIsCropModalOpen] = useState(false);
    const [cropTargetRecording, setCropTargetRecording] = useState(null);

    // Referências de hardware/áudio
    const mediaStreamRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const chunksRef = useRef([]);
    const timerIntervalRef = useRef(null);
    const animationFrameRef = useRef(null);
    const canvasRef = useRef(null);

    // Armazenamento temporário em memória para resiliência de upload
    const temporaryBlobRef = useRef(null);
    const lastDurationRef = useRef(0);

    // Player de Áudio integrado para reproduzir gravações do servidor
    const [playingRecordingId, setPlayingRecordingId] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audioCurrentTime, setAudioCurrentTime] = useState(0);
    const [audioDuration, setAudioDuration] = useState(0);
    const [audioVolume, setAudioVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const audioPlayerRef = useRef(null);

    // Formatação de segundos para hh:mm:ss ou mm:ss
    const formatSeconds = useCallback((sec) => {
        if (isNaN(sec) || !isFinite(sec) || sec < 0) return '00:00';
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = Math.floor(sec % 60);
        if (h > 0) {
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }, []);

    // Formatação de bytes para tamanho legível
    const formatBytes = useCallback((bytes) => {
        if (!bytes || bytes <= 0) return '0 B';
        const units = ['B', 'KB', 'MB', 'GB'];
        const p = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
        return `${(bytes / Math.pow(1024, p)).toFixed(1).replace('.', ',')} ${units[p]}`;
    }, []);

    // Atualiza a lista de gravações consultando o backend
    const fetchRecordings = useCallback(async () => {
        try {
            setIsLoadingList(true);
            const res = await axios.get('/api/recordings');
            if (res.data?.success && Array.isArray(res.data.recordings)) {
                setRecordings(res.data.recordings);
            }
        } catch (err) {
            console.error('Erro ao buscar gravações:', err);
        } finally {
            setIsLoadingList(false);
        }
    }, []);

    // Sincroniza o estado de gravações sempre que as props do Inertia forem atualizadas
    useEffect(() => {
        if (Array.isArray(initialRecordings)) {
            setRecordings(initialRecordings);
        }
    }, [initialRecordings]);

    // Atualiza a lista automaticamente ao montar e ao restaurar do histórico do navegador (bfcache ou popstate)
    useEffect(() => {
        fetchRecordings();

        const handleRestore = () => {
            fetchRecordings();
        };

        window.addEventListener('pageshow', handleRestore);
        window.addEventListener('popstate', handleRestore);

        return () => {
            window.removeEventListener('pageshow', handleRestore);
            window.removeEventListener('popstate', handleRestore);
        };
    }, [fetchRecordings]);

    // Limpeza de recursos de áudio e visualização
    const cleanupMedia = useCallback(() => {
        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
        }
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => {
                try {
                    track.stop();
                } catch (e) {
                    // Ignore
                }
            });
            mediaStreamRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            try {
                audioContextRef.current.close();
            } catch (e) {
                // Ignore
            }
            audioContextRef.current = null;
        }
        analyserRef.current = null;
    }, []);

    // Executa o envio (multipart/form-data) para o backend
    const uploadRecording = async (blob, durationSeconds) => {
        try {
            setRecordState('uploading');
            setStatusMessage('Enviando gravação para o servidor com segurança...');
            setUploadProgress(0);

            const formData = new FormData();
            const extension = blob.type.includes('ogg') ? 'ogg' : 'webm';
            const rawTitle = recordingTitle.trim();
            const now = new Date();
            const defaultTitle =
                rawTitle ||
                `Gravação ${now.toLocaleDateString('pt-BR')} ${now.toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                })}`;

            formData.append('audio', blob, `gravacao-${Date.now()}.${extension}`);
            formData.append('duration', durationSeconds);
            formData.append('file_name', defaultTitle);
            formData.append(
                'metadata',
                JSON.stringify({
                    mimeType: blob.type,
                    fileSize: blob.size,
                    recordedAt: now.toISOString(),
                })
            );

            const response = await axios.post('/api/recordings', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        setUploadProgress(percent);
                    }
                },
            });

            if (response.data?.success) {
                setRecordState('saved');
                setStatusMessage('Gravação salva com sucesso no servidor!');
                setUploadProgress(100);

                // Libera Blob temporário da memória (Seção 19)
                temporaryBlobRef.current = null;
                chunksRef.current = [];
                setRecordingTitle('');

                // Atualiza lista de gravações
                if (response.data.recording) {
                    setRecordings((prev) => [response.data.recording, ...prev]);
                } else {
                    fetchRecordings();
                }

                // Sincroniza props do Inertia no histórico da página
                router.reload({ only: ['initialRecordings'], preserveState: true, preserveScroll: true });

                // Notificação de sucesso
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Gravação enviada e armazenada com sucesso!',
                    showConfirmButton: false,
                    timer: 3500,
                    timerProgressBar: true,
                });

                // Volta ao estado idle após alguns instantes
                setTimeout(() => {
                    setRecordState('idle');
                    setRecordingTime(0);
                    setStatusMessage('');
                    setUploadProgress(0);
                }, 3000);
            } else {
                throw new Error(response.data?.message || 'Erro inesperado na resposta do servidor.');
            }
        } catch (err) {
            console.error('Falha no upload da gravação:', err);
            // Preserva o Blob na memória para retentativa (Seção 18)
            setRecordState('error');
            const errorMsg = err.response?.data?.message || err.message || 'Não foi possível salvar sua gravação.';
            setStatusMessage(errorMsg);

            Swal.fire({
                icon: 'error',
                title: 'Não foi possível salvar sua gravação',
                text: errorMsg,
                footer: 'Sua gravação está preservada na memória. Clique em "Tentar novamente" para reenviar.',
                confirmButtonColor: '#4f46e5',
                confirmButtonText: 'OK',
            });
        }
    };

    // Loop de renderização no Canvas do visualizador de áudio
    const startVisualizer = (analyser) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const draw = () => {
            animationFrameRef.current = requestAnimationFrame(draw);
            analyser.getByteFrequencyData(dataArray);

            const width = canvas.width;
            const height = canvas.height;

            ctx.clearRect(0, 0, width, height);

            // Fundo suave translúcido
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, width, height);

            const barWidth = (width / bufferLength) * 2.2;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                const barHeight = (dataArray[i] / 255) * height * 0.85;

                // Gradiente vibrante (Indigo -> Roxo -> Rosa)
                const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
                gradient.addColorStop(0, '#6366f1');
                gradient.addColorStop(0.6, '#8b5cf6');
                gradient.addColorStop(1, '#ec4899');

                ctx.fillStyle = gradient;

                const y = height - barHeight;
                ctx.beginPath();
                ctx.roundRect
                    ? ctx.roundRect(x, y, barWidth - 1.5, barHeight, [2, 2, 0, 0])
                    : ctx.fillRect(x, y, barWidth - 1.5, barHeight);
                ctx.fill();

                x += barWidth;
            }
        };

        draw();
    };

    // Inicia a captura de áudio da aba via getDisplayMedia
    const handleStartRecording = async () => {
        try {
            if (!navigator.mediaDevices?.getDisplayMedia) {
                Swal.fire({
                    icon: 'error',
                    title: 'Navegador incompatível',
                    text: 'Seu navegador não suporta a captura de áudio de telas ou abas via Web API (getDisplayMedia). Utilize uma versão recente do Google Chrome, Edge ou Brave.',
                    confirmButtonColor: '#4f46e5',
                });
                return;
            }

            setRecordState('requesting');
            setStatusMessage('Selecione a aba desejada no navegador e marque a opção "Compartilhar áudio"...');

            const displayStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    displaySurface: 'browser',
                },
                audio: {
                    suppressLocalAudioPlayback: false,
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: false,
                },
                systemAudio: 'include',
                surfaceSwitching: 'include',
                selfBrowserSurface: 'exclude',
            });

            // Valida se o usuário incluiu a trilha de áudio
            const audioTracks = displayStream.getAudioTracks();
            if (!audioTracks || audioTracks.length === 0) {
                displayStream.getTracks().forEach((t) => t.stop());
                setRecordState('idle');
                setStatusMessage('');

                Swal.fire({
                    icon: 'warning',
                    title: 'Nenhum áudio selecionado!',
                    html: `
                        <div class="text-left text-sm text-slate-600 space-y-3">
                            <p>Para gravar o áudio da aba, você <b>deve marcar a caixinha "Compartilhar áudio da aba"</b> (ou <i>"Also share tab audio"</i>) na janela do navegador.</p>
                            <div class="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs flex items-start gap-2">
                                <span class="font-bold text-base">⚠️</span>
                                <span>No Chrome/Edge: clique na aba "Aba do Chrome", escolha a aba e ative a opção no rodapé da caixa de diálogo.</span>
                            </div>
                        </div>
                    `,
                    confirmButtonColor: '#4f46e5',
                    confirmButtonText: 'Entendi, tentar novamente',
                });
                return;
            }

            // Interrompe a trilha de vídeo para economizar processamento e memória
            const videoTracks = displayStream.getVideoTracks();
            videoTracks.forEach((vt) => {
                try {
                    vt.stop();
                } catch (e) {
                    // Ignore
                }
            });

            // Cria um MediaStream contendo exclusivamente as trilhas de áudio
            const audioOnlyStream = new MediaStream(audioTracks);
            mediaStreamRef.current = audioOnlyStream;

            // Se o usuário clicar em "Interromper compartilhamento" na barra nativa do navegador
            audioTracks[0].onended = () => {
                handleStopRecording();
            };

            // Configuração do Analyser e Web Audio API para o visualizador
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const audioCtx = new AudioCtx();
            audioContextRef.current = audioCtx;

            const source = audioCtx.createMediaStreamSource(audioOnlyStream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 128;
            analyser.smoothingTimeConstant = 0.8;
            source.connect(analyser);
            analyserRef.current = analyser;

            startVisualizer(analyser);

            const supportedTypes = [
                'audio/webm;codecs=opus',
                'audio/webm',
                'audio/ogg;codecs=opus',
                'audio/ogg',
            ];
            const mimeType = supportedTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';

            chunksRef.current = [];
            const recorder = new MediaRecorder(audioOnlyStream, mimeType ? { mimeType } : undefined);
            mediaRecorderRef.current = recorder;

            recorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            recorder.onstop = () => {
                setRecordState('processing');
                setStatusMessage('Processando e consolidando arquivo de áudio...');

                const compiledBlob = new Blob(chunksRef.current, {
                    type: recorder.mimeType || mimeType || 'audio/webm',
                });

                temporaryBlobRef.current = compiledBlob;
                const duration = lastDurationRef.current;

                uploadRecording(compiledBlob, duration);
            };

            recorder.start(1000);
            setRecordState('recording');
            setStatusMessage('Gravando áudio da aba em tempo real...');
            setRecordingTime(0);

            const startTime = Date.now();
            timerIntervalRef.current = setInterval(() => {
                const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
                setRecordingTime(elapsedSec);
                lastDurationRef.current = elapsedSec;
            }, 500);
        } catch (err) {
            console.error('Erro ao iniciar captura:', err);
            cleanupMedia();
            setRecordState('idle');
            setStatusMessage('');

            if (err.name !== 'NotAllowedError') {
                Swal.fire({
                    icon: 'error',
                    title: 'Falha ao acessar áudio',
                    text: err.message || 'Não foi possível capturar o áudio da aba.',
                    confirmButtonColor: '#4f46e5',
                });
            }
        }
    };

    // Pausar gravação
    const handlePauseRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.pause();
            setRecordState('paused');
            setStatusMessage('Gravação pausada.');
        }
    };

    // Retomar gravação
    const handleResumeRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
            mediaRecorderRef.current.resume();
            setRecordState('recording');
            setStatusMessage('Gravando áudio da aba em tempo real...');
        }
    };

    // Finalizar gravação
    const handleStopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            try {
                mediaRecorderRef.current.stop();
            } catch (e) {
                console.error(e);
            }
        }
        cleanupMedia();
    };

    // Cancelar e descartar gravação atual sem salvar
    const handleCancelRecording = () => {
        Swal.fire({
            title: 'Descartar gravação?',
            text: 'O áudio capturado até o momento será perdido.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, descartar',
            cancelButtonText: 'Continuar gravando',
        }).then((result) => {
            if (result.isConfirmed) {
                if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                    mediaRecorderRef.current.ondataavailable = null;
                    mediaRecorderRef.current.onstop = null;
                    try {
                        mediaRecorderRef.current.stop();
                    } catch (e) {
                        // Ignore
                    }
                }
                cleanupMedia();
                chunksRef.current = [];
                temporaryBlobRef.current = null;
                setRecordState('idle');
                setRecordingTime(0);
                setStatusMessage('');
            }
        });
    };

    // Tentar novamente o upload da gravação em memória
    const handleRetryUpload = () => {
        if (temporaryBlobRef.current) {
            uploadRecording(temporaryBlobRef.current, lastDurationRef.current);
        } else {
            Swal.fire({
                icon: 'warning',
                title: 'Gravação não encontrada na memória',
                text: 'Não há gravação temporária salva para reenviar.',
                confirmButtonColor: '#4f46e5',
            });
            setRecordState('idle');
        }
    };

    // Baixar cópia de emergência caso o servidor esteja inacessível
    const handleDownloadEmergencyBackup = () => {
        if (!temporaryBlobRef.current) return;
        const url = URL.createObjectURL(temporaryBlobRef.current);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup_gravacao_${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    // Abrir modal de corte
    const handleOpenCrop = (recording) => {
        if (audioPlayerRef.current) {
            audioPlayerRef.current.pause();
            setIsPlaying(false);
        }
        setCropTargetRecording(recording);
        setIsCropModalOpen(true);
    };

    // Callback após salvar recorte
    const handleCropSaved = (savedRecording, mode) => {
        if (mode === 'replace') {
            setRecordings((prev) =>
                prev.map((r) => (r.id === savedRecording.id ? savedRecording : r))
            );
        } else {
            setRecordings((prev) => [savedRecording, ...prev]);
        }
        router.reload({ only: ['initialRecordings'], preserveState: true, preserveScroll: true });
    };

    // Enviar diretamente para a ferramenta Separador de Stems
    const handleSendToStems = (recording) => {
        router.visit(`/ferramentas/separador-stems?recording_id=${recording.id}`);
    };

    // Alterar formato de exportação selecionado para uma gravação
    const handleFormatChange = (recordingId, formatKey) => {
        setSelectedFormats((prev) => ({
            ...prev,
            [recordingId]: formatKey,
        }));
    };

    // Converter e baixar gravação no formato escolhido (MP3 320/256/192/128 kbps, WAV 16/24/32-bit ou Original)
    const handleDownloadRecording = async (recording) => {
        if (!recording || exportingRecordingId) return;

        const formatKey = selectedFormats[recording.id] || 'mp3_320';

        // Caso o usuário escolha o arquivo original bruto sem recodificação
        if (formatKey === 'original') {
            const a = document.createElement('a');
            a.href = `/api/recordings/${recording.id}/download`;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                if (document.body.contains(a)) document.body.removeChild(a);
            }, 1000);
            return;
        }

        const formatObj = EXPORT_FORMATS.find((f) => f.key === formatKey) || EXPORT_FORMATS[0];

        try {
            setExportingRecordingId(recording.id);
            setExportProgress(5);
            setExportPhase('Carregando...');

            const streamUrl = recording.stream_url || `/api/recordings/${recording.id}/stream`;

            // 1. Baixa e decodifica o áudio em PCM Float32Array
            const decoded = await decodeAudioToPcm(streamUrl, ({ percent }) => {
                setExportProgress(Math.max(5, Math.round((percent || 0) * 0.4)));
            });

            // 2. Codifica no formato selecionado (MP3 ou WAV) e dispara o download
            setExportPhase(`Exportando ${formatObj.extension.toUpperCase()}`);
            const result = await exportAndDownloadAudio({
                channels: decoded.channels,
                sampleRate: decoded.sampleRate,
                fileName: recording.file_name || `gravacao-${recording.id}`,
                formatKey,
                suffix: '',
                onProgress: ({ percent }) => {
                    setExportProgress(40 + Math.round((percent || 0) * 0.6));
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
            console.error('Erro ao converter e baixar gravação:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Exportação',
                text: `Não foi possível converter o áudio: ${err.message || 'Erro desconhecido'}`,
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setExportingRecordingId(null);
            setExportProgress(0);
            setExportPhase('');
        }
    };

    // Renomear uma gravação salva no backend
    const handleRenameRecording = async (recording) => {
        const { value: newName } = await Swal.fire({
            title: 'Renomear gravação',
            input: 'text',
            inputValue: recording.file_name,
            inputPlaceholder: 'Digite o novo nome...',
            showCancelButton: true,
            confirmButtonColor: '#4f46e5',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Salvar',
            cancelButtonText: 'Cancelar',
            inputValidator: (val) => {
                if (!val || !val.trim()) {
                    return 'O nome da gravação não pode ficar vazio.';
                }
            },
        });

        if (newName && newName.trim() !== recording.file_name) {
            try {
                const res = await axios.patch(`/api/recordings/${recording.id}`, {
                    file_name: newName.trim(),
                });
                if (res.data?.success) {
                    setRecordings((prev) =>
                        prev.map((r) => (r.id === recording.id ? { ...r, file_name: newName.trim() } : r))
                    );
                    router.reload({ only: ['initialRecordings'], preserveState: true, preserveScroll: true });
                    Swal.fire({
                        toast: true,
                        position: 'top-end',
                        icon: 'success',
                        title: 'Nome atualizado com sucesso!',
                        showConfirmButton: false,
                        timer: 2500,
                    });
                }
            } catch (err) {
                Swal.fire('Erro', 'Não foi possível renomear a gravação.', 'error');
            }
        }
    };

    // Excluir gravação do servidor
    const handleDeleteRecording = (recording) => {
        Swal.fire({
            title: 'Excluir esta gravação?',
            text: `A gravação "${recording.file_name}" será removida permanentemente do servidor.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir definitivamente',
            cancelButtonText: 'Cancelar',
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    if (playingRecordingId === recording.id && audioPlayerRef.current) {
                        audioPlayerRef.current.pause();
                        setPlayingRecordingId(null);
                        setIsPlaying(false);
                    }

                    const res = await axios.delete(`/api/recordings/${recording.id}`);
                    if (res.data?.success) {
                        setRecordings((prev) => prev.filter((r) => r.id !== recording.id));
                        router.reload({ only: ['initialRecordings'], preserveState: true, preserveScroll: true });
                        Swal.fire({
                            toast: true,
                            position: 'top-end',
                            icon: 'success',
                            title: 'Gravação excluída com sucesso.',
                            showConfirmButton: false,
                            timer: 2500,
                        });
                    }
                } catch (err) {
                    Swal.fire('Erro', 'Não foi possível excluir a gravação do servidor.', 'error');
                }
            }
        });
    };

    // Reproduzir / Pausar áudio protegido da lista
    const handleTogglePlay = (recording) => {
        const audio = audioPlayerRef.current;
        if (!audio) return;

        if (playingRecordingId === recording.id) {
            if (isPlaying) {
                audio.pause();
                setIsPlaying(false);
            } else {
                audio.play();
                setIsPlaying(true);
            }
        } else {
            setPlayingRecordingId(recording.id);
            setAudioDuration(recording.duration || 0);
            setAudioCurrentTime(0);
            audio.src = `/api/recordings/${recording.id}/stream`;
            audio.load();
            audio
                .play()
                .then(() => {
                    setIsPlaying(true);
                })
                .catch((e) => {
                    console.error('Erro ao reproduzir áudio:', e);
                    setIsPlaying(false);
                });
        }
    };

    // Eventos do elemento de áudio (resolvendo problema do Infinity:NaN:NaN)
    const handleAudioTimeUpdate = () => {
        if (audioPlayerRef.current) {
            setAudioCurrentTime(audioPlayerRef.current.currentTime);
        }
    };

    const handleAudioLoadedMetadata = () => {
        if (audioPlayerRef.current) {
            const rawDur = audioPlayerRef.current.duration;
            if (isFinite(rawDur) && !isNaN(rawDur) && rawDur > 0) {
                setAudioDuration(rawDur);
            } else {
                const currentRec = recordings.find((r) => r.id === playingRecordingId);
                setAudioDuration(currentRec?.duration || 0);
            }
        }
    };

    const handleAudioEnded = () => {
        setIsPlaying(false);
        setAudioCurrentTime(0);
    };

    const handleSeek = (e) => {
        const newTime = parseFloat(e.target.value);
        if (audioPlayerRef.current && !isNaN(newTime)) {
            audioPlayerRef.current.currentTime = newTime;
            setAudioCurrentTime(newTime);
        }
    };

    const handleVolumeChange = (e) => {
        const vol = parseFloat(e.target.value);
        setAudioVolume(vol);
        if (audioPlayerRef.current) {
            audioPlayerRef.current.volume = vol;
            setIsMuted(vol === 0);
        }
    };

    const handleToggleMute = () => {
        if (!audioPlayerRef.current) return;
        if (isMuted) {
            audioPlayerRef.current.muted = false;
            setIsMuted(false);
        } else {
            audioPlayerRef.current.muted = true;
            setIsMuted(true);
        }
    };

    // Limpeza de componentes no unmount
    useEffect(() => {
        return () => {
            cleanupMedia();
            if (audioPlayerRef.current) {
                audioPlayerRef.current.pause();
                audioPlayerRef.current.src = '';
            }
        };
    }, [cleanupMedia]);

    // Gravação atualmente ativa no player
    const activeRecording = recordings.find((r) => r.id === playingRecordingId);
    const activeDuration =
        isFinite(audioDuration) && audioDuration > 0
            ? audioDuration
            : activeRecording?.duration || 0;

    // Filtragem de gravações para a busca
    const filteredRecordings = recordings.filter((r) => {
        if (!searchTerm.trim()) return true;
        const term = searchTerm.toLowerCase();
        return (
            (r.file_name && r.file_name.toLowerCase().includes(term)) ||
            (r.formatted_duration && r.formatted_duration.includes(term))
        );
    });

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-600 text-white rounded-xl shadow-md shadow-indigo-100 flex items-center justify-center">
                                <Radio className="w-5 h-5 animate-pulse" />
                            </span>
                            <div>
                                <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                                    Gravador de Áudio da Aba
                                    <span className="px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase bg-indigo-50 text-indigo-700 border border-indigo-200/80 rounded-full">
                                        Admin
                                    </span>
                                </h1>
                                <p className="text-xs text-slate-500 font-medium">
                                    Capture áudio direto de abas do navegador, corte trechos desejados e separe stems com IA
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-600 bg-white/80 backdrop-blur px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
                        <HardDrive className="w-4 h-4 text-indigo-600" />
                        <span>Armazenamento Privado</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-semibold text-slate-700">Até {maxFileSizeMb} MB</span>
                    </div>
                </div>
            }
        >
            <Head title="Gravador de Áudio da Aba | Compositor.top" />

            {/* Elemento de áudio oculto para streaming das gravações salvas */}
            <audio
                ref={audioPlayerRef}
                onTimeUpdate={handleAudioTimeUpdate}
                onLoadedMetadata={handleAudioLoadedMetadata}
                onEnded={handleAudioEnded}
                preload="metadata"
                className="hidden"
            />

            {/* Modal de Crop / Recorte de Áudio */}
            {isCropModalOpen && cropTargetRecording && (
                <AudioCropModal
                    isOpen={isCropModalOpen}
                    onClose={() => {
                        setIsCropModalOpen(false);
                        setCropTargetRecording(null);
                    }}
                    recording={cropTargetRecording}
                    onSaved={handleCropSaved}
                />
            )}

            <div className="py-6 space-y-6">
                {/* CARD PRINCIPAL: GRAVADOR E VISUALIZADOR */}
                <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
                    {/* Header do Card */}
                    <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-50/50 via-white to-indigo-50/20">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold">
                                <Mic className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Estúdio de Captura & Gravação
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Grave áudios de canais do YouTube, plataformas de streaming ou DAWs web diretamente
                                </p>
                            </div>
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-2 self-start sm:self-auto">
                            {recordState === 'idle' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                                    Pronto para gravar
                                </span>
                            )}
                            {recordState === 'requesting' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                                    Selecionando aba...
                                </span>
                            )}
                            {recordState === 'recording' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 animate-pulse">
                                    <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                                    Gravando áudio
                                </span>
                            )}
                            {recordState === 'paused' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                    <Pause className="w-3 h-3 text-amber-600" />
                                    Pausado
                                </span>
                            )}
                            {(recordState === 'processing' || recordState === 'uploading') && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    <RefreshCw className="w-3 h-3 animate-spin text-indigo-600" />
                                    {recordState === 'uploading' ? `Enviando (${uploadProgress}%)` : 'Processando'}
                                </span>
                            )}
                            {recordState === 'saved' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    Salvo com sucesso
                                </span>
                            )}
                            {recordState === 'error' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                    <AlertTriangle className="w-3 h-3 text-rose-600" />
                                    Erro no salvamento
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Área Central: Visualizador & Cronômetro */}
                    <div className="p-6 space-y-6">
                        {/* Campo de Título da Gravação */}
                        <div className="max-w-xl mx-auto">
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                Identificação da gravação (opcional)
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={recordingTitle}
                                    onChange={(e) => setRecordingTitle(e.target.value)}
                                    disabled={recordState === 'recording' || recordState === 'uploading'}
                                    placeholder="Ex: Gravação da Referência - Música 01"
                                    className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 disabled:opacity-60"
                                />
                                <Edit3 className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
                            </div>
                        </div>

                        {/* Visualizador de Onda Sonora (Canvas) */}
                        <div className="relative w-full max-w-3xl mx-auto h-36 bg-slate-50 rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col items-center justify-center p-3 shadow-inner">
                            <canvas
                                ref={canvasRef}
                                width={800}
                                height={140}
                                className="w-full h-full object-cover rounded-xl"
                            />

                            {/* Overlay de Tempo e Status quando gravando */}
                            {(recordState === 'recording' || recordState === 'paused') && (
                                <div className="absolute top-3 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-lg border border-slate-200/60 shadow-xs flex items-center gap-2">
                                    <span
                                        className={`w-2.5 h-2.5 rounded-full ${
                                            recordState === 'recording' ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'
                                        }`}
                                    />
                                    <span className="text-xs font-mono font-bold text-slate-800 tracking-wider">
                                        {formatSeconds(recordingTime)}
                                    </span>
                                </div>
                            )}

                            {/* Mensagem quando em Idle */}
                            {recordState === 'idle' && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-slate-50/70 backdrop-blur-[2px]">
                                    <Disc className="w-8 h-8 text-indigo-400/80 mb-2 animate-spin-slow" />
                                    <p className="text-xs font-semibold text-slate-600">
                                        Visualizador de sinal aguardando início da captura
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                        As frequências sonoras da aba aparecerão aqui em tempo real
                                    </p>
                                </div>
                            )}

                            {/* Barra de Progresso de Upload */}
                            {recordState === 'uploading' && (
                                <div className="absolute inset-0 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 space-y-3">
                                    <RefreshCw className="w-7 h-7 text-indigo-600 animate-spin" />
                                    <div className="w-full max-w-md space-y-1 text-center">
                                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                                            <span>Enviando gravação para o servidor...</span>
                                            <span>{uploadProgress}%</span>
                                        </div>
                                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-indigo-600 transition-all duration-300 rounded-full"
                                                style={{ width: `${uploadProgress}%` }}
                                            />
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-slate-400">
                                        Não feche a página até a confirmação do salvamento definitivo.
                                    </p>
                                </div>
                            )}

                            {/* Estado de Sucesso */}
                            {recordState === 'saved' && (
                                <div className="absolute inset-0 bg-emerald-50/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
                                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
                                        <CheckCircle2 className="w-6 h-6" />
                                    </div>
                                    <h4 className="text-sm font-bold text-emerald-900">Gravação salva com sucesso!</h4>
                                    <p className="text-xs text-emerald-700 mt-0.5">
                                        O arquivo está armazenado no servidor e disponível na sua lista abaixo.
                                    </p>
                                </div>
                            )}

                            {/* Estado de Erro no Upload (Seção 18) */}
                            {recordState === 'error' && (
                                <div className="absolute inset-0 bg-rose-50/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
                                    <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-2">
                                        <AlertTriangle className="w-6 h-6" />
                                    </div>
                                    <h4 className="text-sm font-bold text-rose-900">Não foi possível salvar sua gravação</h4>
                                    <p className="text-xs text-rose-700 mt-0.5 max-w-sm">
                                        {statusMessage || 'Houve uma falha ao enviar o arquivo para o servidor.'}
                                    </p>
                                    <div className="flex items-center gap-2 mt-3">
                                        <button
                                            onClick={handleRetryUpload}
                                            className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <RefreshCw className="w-3.5 h-3.5" />
                                            Tentar novamente
                                        </button>
                                        <button
                                            onClick={handleDownloadEmergencyBackup}
                                            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                                            title="Baixar arquivo da memória antes de sair"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            Baixar cópia local
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Botões de Ação e Controle */}
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                            {/* Iniciar Gravação */}
                            {recordState === 'idle' && (
                                <button
                                    onClick={handleStartRecording}
                                    className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm rounded-xl shadow-md shadow-indigo-100 flex items-center gap-2 transition-all transform hover:-translate-y-0.5 cursor-pointer"
                                >
                                    <Mic className="w-4 h-4" />
                                    <span>Iniciar Gravação da Aba</span>
                                </button>
                            )}

                            {/* Controles durante gravação */}
                            {(recordState === 'recording' || recordState === 'paused') && (
                                <>
                                    {recordState === 'recording' ? (
                                        <button
                                            onClick={handlePauseRecording}
                                            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                                        >
                                            <Pause className="w-4 h-4" />
                                            <span>Pausar</span>
                                        </button>
                                    ) : (
                                        <button
                                            onClick={handleResumeRecording}
                                            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                                        >
                                            <Play className="w-4 h-4" />
                                            <span>Retomar</span>
                                        </button>
                                    )}

                                    <button
                                        onClick={handleStopRecording}
                                        className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm rounded-xl shadow-md shadow-rose-100 flex items-center gap-2 transition-all transform hover:-translate-y-0.5 cursor-pointer"
                                    >
                                        <Square className="w-4 h-4 fill-white" />
                                        <span>Finalizar e Salvar</span>
                                    </button>

                                    <button
                                        onClick={handleCancelRecording}
                                        className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                                    >
                                        Descartar
                                    </button>
                                </>
                            )}
                        </div>

                        {/* Guia Rápido de Instruções */}
                        <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 max-w-3xl mx-auto flex items-start gap-3 text-xs text-slate-600">
                            <Info className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                            <div className="space-y-1">
                                <p className="font-bold text-slate-800">Como funciona a captura de áudio:</p>
                                <ol className="list-decimal list-inside space-y-0.5 text-slate-600">
                                    <li>Clique em <b>Iniciar Gravação da Aba</b>.</li>
                                    <li>
                                        Na janela do navegador, clique na aba desejada (ex: YouTube, player web, etc.) e{' '}
                                        <b>certifique-se de marcar "Compartilhar áudio da aba"</b>.
                                    </li>
                                    <li>
                                        Ao clicar em <b>Finalizar e Salvar</b>, o arquivo de áudio é enviado diretamente ao
                                        servidor e fica salvo permanentemente na sua conta.
                                    </li>
                                </ol>
                            </div>
                        </div>
                    </div>
                </div>

                {/* SEÇÃO: MINHAS GRAVAÇÕES (Seção 11 do prompt) */}
                <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
                    {/* Header da lista de gravações */}
                    <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                                <Radio className="w-4 h-4" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                                    Minhas gravações
                                    <span className="px-2 py-0.5 text-[11px] font-bold bg-slate-100 text-slate-700 rounded-full">
                                        {recordings.length}
                                    </span>
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Gravações armazenadas com segurança no backend da aplicação
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {/* Campo de Busca */}
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar por título..."
                                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 w-44 sm:w-56"
                            />

                            {/* Botão de Atualizar Lista */}
                            <button
                                onClick={fetchRecordings}
                                disabled={isLoadingList}
                                className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer border border-slate-200"
                                title="Atualizar lista de gravações"
                            >
                                <RefreshCw className={`w-4 h-4 ${isLoadingList ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                    </div>

                    {/* Barra do Player Ativo (se houver áudio selecionado) */}
                    {playingRecordingId && (
                        <div className="px-6 py-3.5 bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/80 border-b border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <button
                                    onClick={() => {
                                        const curr = recordings.find((r) => r.id === playingRecordingId);
                                        if (curr) handleTogglePlay(curr);
                                    }}
                                    className="w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer transition-colors"
                                >
                                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
                                </button>
                                <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-800 truncate">
                                        {activeRecording?.file_name || 'Gravação'}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-500">
                                        {formatSeconds(audioCurrentTime)} / {formatSeconds(activeDuration)}
                                    </div>
                                </div>
                            </div>

                            {/* Barra de Progresso e Controle de Volume */}
                            <div className="flex items-center gap-4 flex-1 max-w-lg">
                                <input
                                    type="range"
                                    min="0"
                                    max={activeDuration || 0}
                                    step="0.1"
                                    value={audioCurrentTime}
                                    onChange={handleSeek}
                                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                />

                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        onClick={handleToggleMute}
                                        className="text-slate-500 hover:text-slate-800 p-1 cursor-pointer"
                                    >
                                        {isMuted || audioVolume === 0 ? (
                                            <VolumeX className="w-4 h-4" />
                                        ) : (
                                            <Volume2 className="w-4 h-4" />
                                        )}
                                    </button>
                                    <input
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.05"
                                        value={isMuted ? 0 : audioVolume}
                                        onChange={handleVolumeChange}
                                        className="w-16 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Lista / Tabela de Gravações */}
                    <div className="divide-y divide-slate-100">
                        {filteredRecordings.length === 0 ? (
                            <div className="py-12 px-4 text-center">
                                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                                    <Mic className="w-6 h-6" />
                                </div>
                                <h4 className="text-sm font-bold text-slate-800">
                                    {searchTerm ? 'Nenhuma gravação encontrada para esta busca' : 'Nenhuma gravação salva ainda'}
                                </h4>
                                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                                    {searchTerm
                                        ? 'Verifique o termo digitado ou limpe o campo de busca.'
                                        : 'Inicie a captura de uma aba no estúdio acima para gerar sua primeira gravação.'}
                                </p>
                            </div>
                        ) : (
                            filteredRecordings.map((recording) => {
                                const isThisPlaying = playingRecordingId === recording.id && isPlaying;
                                const isThisActive = playingRecordingId === recording.id;
                                const isThisExporting = exportingRecordingId === recording.id;
                                const createdDate = recording.created_at ? new Date(recording.created_at) : new Date();
                                const currentFormatKey = selectedFormats[recording.id] || 'mp3_320';
                                const currentFormatObj =
                                    EXPORT_FORMATS.find((f) => f.key === currentFormatKey) || EXPORT_FORMATS[0];
                                const originalExt = (
                                    recording.storage_path?.split('.').pop() ||
                                    (recording.mime_type?.includes('wav') ? 'wav' : 'webm')
                                ).toUpperCase();
                                const formatBadge =
                                    currentFormatKey === 'original'
                                        ? originalExt
                                        : currentFormatObj.extension.toUpperCase();

                                return (
                                    <div
                                        key={recording.id}
                                        className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                                            isThisActive ? 'bg-indigo-50/40' : 'hover:bg-slate-50/70'
                                        }`}
                                    >
                                        {/* Informações da Gravação */}
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <button
                                                onClick={() => handleTogglePlay(recording)}
                                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                                    isThisPlaying
                                                        ? 'bg-indigo-600 text-white shadow-sm'
                                                        : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
                                                }`}
                                                title={isThisPlaying ? 'Pausar' : 'Reproduzir'}
                                            >
                                                {isThisPlaying ? (
                                                    <Pause className="w-4 h-4" />
                                                ) : (
                                                    <Play className="w-4 h-4 fill-indigo-700 ml-0.5" />
                                                )}
                                            </button>

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-bold text-slate-900 truncate">
                                                        {recording.file_name}
                                                    </span>
                                                    <button
                                                        onClick={() => handleRenameRecording(recording)}
                                                        className="text-slate-400 hover:text-indigo-600 p-0.5 rounded cursor-pointer transition-colors"
                                                        title="Editar nome"
                                                    >
                                                        <Edit3 className="w-3 h-3" />
                                                    </button>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                                                    <span className="flex items-center gap-1 font-medium">
                                                        <Clock className="w-3 h-3 text-slate-400" />
                                                        {createdDate.toLocaleDateString('pt-BR')} •{' '}
                                                        {createdDate.toLocaleTimeString('pt-BR', {
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        })}
                                                    </span>
                                                    <span className="text-slate-300">•</span>
                                                    <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                                        {recording.formatted_duration || formatSeconds(recording.duration)}
                                                    </span>
                                                    <span className="text-slate-300">•</span>
                                                    <span className="text-slate-600 font-medium">
                                                        {recording.formatted_file_size || formatBytes(recording.file_size)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Ações: Reproduzir, Recortar (Crop), Separar Stems, Baixar, Excluir */}
                                        <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-auto shrink-0">
                                            {/* Reproduzir / Pausar */}
                                            <button
                                                onClick={() => handleTogglePlay(recording)}
                                                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer ${
                                                    isThisPlaying
                                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                                                }`}
                                            >
                                                {isThisPlaying ? (
                                                    <>
                                                        <Pause className="w-3.5 h-3.5" />
                                                        <span>Pausar</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Play className="w-3.5 h-3.5" />
                                                        <span>Reproduzir</span>
                                                    </>
                                                )}
                                            </button>

                                            {/* Cortar / Recortar (Crop) */}
                                            <button
                                                onClick={() => handleOpenCrop(recording)}
                                                className="px-3 py-1.5 text-xs font-semibold bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                                title="Recortar trecho deste áudio"
                                            >
                                                <Scissors className="w-3.5 h-3.5 text-indigo-600" />
                                                <span>Recortar</span>
                                            </button>

                                            {/* Separar Stems com IA */}
                                            <button
                                                onClick={() => handleSendToStems(recording)}
                                                className="px-3 py-1.5 text-xs font-semibold bg-white hover:bg-purple-50 text-purple-700 border border-purple-200 rounded-xl transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                                title="Separar vocais e instrumentos usando IA"
                                            >
                                                <Layers className="w-3.5 h-3.5 text-purple-600" />
                                                <span>Separar Stems</span>
                                            </button>

                                            {/* Seletor de Formato + Botão Baixar */}
                                            <div className="flex items-center gap-1">
                                                <select
                                                    value={currentFormatKey}
                                                    disabled={isThisExporting || Boolean(exportingRecordingId)}
                                                    onChange={(e) => handleFormatChange(recording.id, e.target.value)}
                                                    className="px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer disabled:opacity-50"
                                                    title="Escolher formato do arquivo para download"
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
                                                    <optgroup label="Arquivo de Captura">
                                                        <option value="original">
                                                            Original ({originalExt}) — Sem Conversão
                                                        </option>
                                                    </optgroup>
                                                </select>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDownloadRecording(recording)}
                                                    disabled={isThisExporting || Boolean(exportingRecordingId)}
                                                    className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600 rounded-xl transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                                    title="Converter e baixar gravação no formato selecionado"
                                                >
                                                    {isThisExporting ? (
                                                        <>
                                                            <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                                                            <span>
                                                                {exportPhase || 'Exportando'} ({exportProgress}%)
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Download className="w-3.5 h-3.5" />
                                                            <span>Baixar ({formatBadge})</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>

                                            {/* Excluir */}
                                            <button
                                                onClick={() => handleDeleteRecording(recording)}
                                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                                                title="Excluir gravação do servidor"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
