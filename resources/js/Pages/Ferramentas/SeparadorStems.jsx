import React, { useState, useRef, useEffect, useCallback } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { checkToolCredits, showInsufficientCreditsAlert, openToolRecharge } from '@/Utils/toolCredits';
import {
    Sliders,
    Music,
    Mic,
    Drum,
    Headphones,
    Play,
    Pause,
    Volume2,
    VolumeX,
    Download,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    Trash2,
    Archive,
    UploadCloud,
    Radio,
    Clock,
    Sparkles,
    FileAudio,
    ListMusic,
    ChevronRight,
    RotateCcw,
    ArrowUpRight,
    Coins,
    Receipt
} from 'lucide-react';

const STEM_CONFIG = {
    vocals: {
        label: 'Voz Principal & Coros',
        short: 'Vocais',
        icon: Mic,
        color: 'from-pink-500 to-rose-600',
        textColor: 'text-pink-500 dark:text-pink-400',
        bgColor: 'bg-pink-50 dark:bg-pink-950/40 border-pink-200 dark:border-pink-800/60',
        badgeColor: 'bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300',
    },
    drums: {
        label: 'Bateria & Percussão',
        short: 'Bateria',
        icon: Drum,
        color: 'from-amber-500 to-orange-600',
        textColor: 'text-amber-500 dark:text-amber-400',
        bgColor: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60',
        badgeColor: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    },
    bass: {
        label: 'Linha de Baixo & Sub',
        short: 'Baixo',
        icon: Radio,
        color: 'from-violet-500 to-purple-600',
        textColor: 'text-purple-500 dark:text-purple-400',
        bgColor: 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800/60',
        badgeColor: 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300',
    },
    other: {
        label: 'Harmonia & Sintetizadores',
        short: 'Instrumental',
        icon: Music,
        color: 'from-emerald-500 to-teal-600',
        textColor: 'text-emerald-500 dark:text-emerald-400',
        bgColor: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60',
        badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    },
};

function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatStatusMessage(msg) {
    if (!msg || typeof msg !== 'string') return '';
    return msg.replace(/\bEnviando\b/gi, 'Obtendo');
}

const BUSY_STATUSES = ['pending', 'downloading', 'processing', 'uploading'];

function isBusyStatus(status) {
    return BUSY_STATUSES.includes(status);
}

function getDefaultJob(jobsList) {
    if (!Array.isArray(jobsList) || jobsList.length === 0) return null;
    return jobsList.find((j) => isBusyStatus(j.status)) || jobsList[0];
}

function getBusyStatusBadgeLabel(status) {
    switch (status) {
        case 'pending':
            return 'Aguardando na Fila';
        case 'downloading':
            return 'Obtendo Áudio';
        case 'uploading':
            return 'Finalizando Stems';
        default:
            return 'Processando com IA';
    }
}

export default function SeparadorStems({
    auth,
    initialJobs = [],
    userMusics = [],
    userRecordings = [],
    preselectedRecordingId = null,
    isWorkerOnline = false,
    workerLastContact = null,
    stats = {}
}) {
    const pageProps = usePage()?.props || {};
    const effectiveAuth = auth || pageProps.auth || {};
    const { url } = usePage();

    // Helper reativo para extrair o recording_id da URL ou das props
    const getTargetRecordingId = useCallback(() => {
        if (preselectedRecordingId) return Number(preselectedRecordingId);
        if (url) {
            const match = url.match(/[?&]recording_id=([^&]+)/);
            if (match && match[1]) return Number(match[1]);
        }
        if (typeof window !== 'undefined') {
            const p = new URLSearchParams(window.location.search).get('recording_id');
            if (p) return Number(p);
        }
        return null;
    }, [preselectedRecordingId, url]);

    const targetRecordingId = getTargetRecordingId();

    const [jobs, setJobs] = useState(initialJobs);
    const [recordingsList, setRecordingsList] = useState(userRecordings);

    // Sempre exibe o último item da fila/histórico (priorizando item ativo em processamento),
    // mantendo a área direita dedicada ao acompanhamento do processamento ou mixer.
    const [activeJob, setActiveJob] = useState(() => getDefaultJob(initialJobs));

    const [workerOnline, setWorkerOnline] = useState(isWorkerOnline);
    const [sourceMode, setSourceMode] = useState(() => {
        return targetRecordingId ? 'recordings' : 'upload';
    }); // 'upload' | 'recordings' | 'catalog'

    // Upload state
    const [selectedFile, setSelectedFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    // Recordings state (Gravações da Aba)
    const [selectedRecordingId, setSelectedRecordingId] = useState(() => {
        return targetRecordingId || '';
    });
    const [previewingRecordingId, setPreviewingRecordingId] = useState(null);
    const recordingAudioRef = useRef(null);
    const recordingsListRef = useRef(userRecordings);
    const lastAppliedTargetIdRef = useRef(null);

    useEffect(() => {
        recordingsListRef.current = recordingsList;
    }, [recordingsList]);

    useEffect(() => {
        return () => {
            if (recordingAudioRef.current) {
                recordingAudioRef.current.pause();
            }
        };
    }, []);

    // Sincroniza jobs e gravações caso as props mudem
    useEffect(() => {
        if (Array.isArray(initialJobs)) {
            setJobs(initialJobs);
            setActiveJob((currentActive) => {
                if (initialJobs.length === 0) return null;
                if (!currentActive) return getDefaultJob(initialJobs);
                const match = initialJobs.find((j) => j.id === currentActive.id);
                return match || getDefaultJob(initialJobs);
            });
        }
    }, [initialJobs]);

    useEffect(() => {
        if (Array.isArray(userRecordings)) {
            setRecordingsList(userRecordings);
        }
    }, [userRecordings]);

    // Pré-seleciona a gravação recebida via URL/prop uma única vez por ID,
    // sem interferir no job exibido no painel de acompanhamento à direita.
    useEffect(() => {
        if (!targetRecordingId || lastAppliedTargetIdRef.current === targetRecordingId) {
            return;
        }
        lastAppliedTargetIdRef.current = targetRecordingId;

        setSourceMode('recordings');
        setSelectedRecordingId(Number(targetRecordingId));

        const targetRec = recordingsListRef.current.find(
            (r) => Number(r.id) === Number(targetRecordingId)
        );
        if (!targetRec) {
            axios.get('/api/recordings').then((res) => {
                if (res.data?.success && Array.isArray(res.data.recordings)) {
                    setRecordingsList(res.data.recordings);
                }
            }).catch(() => {});
        }

        // Scroll suave até o item da gravação na lista
        const scrollTimer = setTimeout(() => {
            const el = document.getElementById(`recording-item-${targetRecordingId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }, 150);

        return () => clearTimeout(scrollTimer);
    }, [targetRecordingId]);

    // Catalog state
    const [selectedTrackId, setSelectedTrackId] = useState('');
    const [selectedModel, setSelectedModel] = useState('htdemucs');

    // Mixer Player State
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [masterVolume, setMasterVolume] = useState(1);
    const [isMasterMuted, setIsMasterMuted] = useState(false);
    const [soloStem, setSoloStem] = useState(null); // null or 'vocals' | 'drums' | 'bass' | 'other'

    const [stemVolumes, setStemVolumes] = useState({
        vocals: 1,
        drums: 1,
        bass: 1,
        other: 1,
    });
    const [stemMutes, setStemMutes] = useState({
        vocals: false,
        drums: false,
        bass: false,
        other: false,
    });

    const audioRefs = {
        vocals: useRef(null),
        drums: useRef(null),
        bass: useRef(null),
        other: useRef(null),
    };

    const mixerSectionRef = useRef(null);
    const pollingIntervalRef = useRef(null);
    const jobsRef = useRef(jobs);
    useEffect(() => {
        jobsRef.current = jobs;
    }, [jobs]);

    // Polling contínuo da fila global sempre que houver alguma tarefa em processamento ou na fila
    const busyJobs = jobs.filter(j => isBusyStatus(j.status));
    const hasBusyJobs = busyJobs.length > 0;

    useEffect(() => {
        if (!hasBusyJobs) {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
            return;
        }

        const pollQueue = async () => {
            try {
                const res = await axios.get('/ferramentas/separador-stems/queue');
                if (res.data?.success && Array.isArray(res.data.jobs)) {
                    const freshJobs = res.data.jobs;
                    const prevJobs = jobsRef.current || [];

                    // Notifica sobre conclusão ou falha de tarefas que estavam em andamento
                    freshJobs.forEach(freshJob => {
                        const previous = prevJobs.find(j => j.id === freshJob.id);
                        if (previous && isBusyStatus(previous.status)) {
                            if (freshJob.status === 'completed') {
                                Swal.fire({
                                    toast: true,
                                    position: 'top-end',
                                    icon: 'success',
                                    title: 'Separação Concluída!',
                                    text: freshJob.original_filename,
                                    showConfirmButton: false,
                                    timer: 4000,
                                });
                            } else if (freshJob.status === 'failed') {
                                Swal.fire({
                                    icon: 'error',
                                    title: 'Falha no Processamento',
                                    text: freshJob.error_message || `Falha ao processar ${freshJob.original_filename}.`,
                                });
                            }
                        }
                    });

                    setJobs(freshJobs);

                    if (res.data.worker_online !== undefined) {
                        setWorkerOnline(res.data.worker_online);
                    }

                    // Sincroniza activeJob em tempo real mantendo o item selecionado pelo usuário
                    // ou assumindo o último da fila caso nenhum esteja ativo.
                    setActiveJob(currentActive => {
                        if (!currentActive) return getDefaultJob(freshJobs);
                        const updated = freshJobs.find(j => j.id === currentActive.id);
                        if (updated && (
                            updated.status !== currentActive.status ||
                            updated.progress !== currentActive.progress ||
                            updated.status_message !== currentActive.status_message ||
                            updated.error_message !== currentActive.error_message ||
                            JSON.stringify(updated.stems) !== JSON.stringify(currentActive.stems)
                        )) {
                            return updated;
                        }
                        return currentActive;
                    });
                }
            } catch (err) {
                console.error('[Stems] Erro no polling da fila de tarefas:', err);
            }
        };

        const timeoutId = setTimeout(pollQueue, 1000);
        pollingIntervalRef.current = setInterval(pollQueue, 2500);

        return () => {
            clearTimeout(timeoutId);
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
        };
    }, [hasBusyJobs]);

    // Manipula seleção de arquivos
    const handleFileSelect = (file) => {
        if (!file) return;
        const validExtensions = ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'mp4', 'wma'];
        const ext = file.name.split('.').pop()?.toLowerCase();
        if (!validExtensions.includes(ext)) {
            Swal.fire({
                icon: 'warning',
                title: 'Formato não suportado',
                text: 'Por favor, selecione um arquivo de áudio (MP3, WAV, FLAC, M4A, AAC ou OGG).',
            });
            return;
        }
        if (file.size > 104857600) {
            Swal.fire({
                icon: 'warning',
                title: 'Arquivo muito grande',
                text: 'O tamanho máximo permitido por arquivo é de 100MB.',
            });
            return;
        }
        setSelectedFile(file);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    };

    // Coloca um job recém-criado/reiniciado em foco imediato no painel direito
    const activateJobInPanel = (job, { alwaysScroll = false } = {}) => {
        if (!job) return;
        if (activeJob?.id !== job.id) {
            handleStopAll();
            setSoloStem(null);
            setDuration(0);
        }
        setActiveJob(job);
        if (mixerSectionRef.current) {
            if (alwaysScroll) {
                mixerSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
                const rect = mixerSectionRef.current.getBoundingClientRect();
                if (rect.top < 0 || rect.top > window.innerHeight * 0.65) {
                    mixerSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        }
    };

    // Enviar arquivo para processamento
    const handleStartUpload = async () => {
        if (!selectedFile) return;

        const hasCred = await checkToolCredits({
            toolSlug: 'separador-stems',
            toolName: 'Separador de Stems (IA)',
            user: auth?.user,
            pageProps: { auth },
        });
        if (!hasCred) return;

        const formData = new FormData();
        formData.append('audio', selectedFile);
        formData.append('model', selectedModel);

        setIsUploading(true);
        setUploadProgress(0);

        try {
            const res = await axios.post('/ferramentas/separador-stems/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (progressEvent) => {
                    const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percent);
                },
            });

            if (res.data?.success && res.data.job) {
                const newJob = res.data.job;
                setJobs(prev => [newJob, ...prev]);
                activateJobInPanel(newJob);
                setSelectedFile(null);

                if (typeof res.data.remaining_credits === 'number') {
                    window.dispatchEvent(new CustomEvent('toolCreditsUpdated', {
                        detail: { slug: 'separador-stems', credits: res.data.remaining_credits }
                    }));
                }
            }
        } catch (err) {
            if (err.response?.status === 402) {
                await showInsufficientCreditsAlert({
                    toolSlug: 'separador-stems',
                    requiredCredits: err.response.data?.required_credits || 1,
                    currentCredits: err.response.data?.current_credits ?? 0,
                    toolName: 'Separador de Stems (IA)',
                    customTitle: 'Saldo Insuficiente',
                });
                return;
            }
            Swal.fire({
                icon: 'error',
                title: 'Falha no Envio',
                text: err.response?.data?.error || 'Não foi possível enviar o arquivo de áudio.',
            });
        } finally {
            setIsUploading(false);
            setUploadProgress(0);
        }
    };

    // Enviar música do catálogo
    const handleStartFromCatalog = async () => {
        if (!selectedTrackId) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione uma Música',
                text: 'Escolha uma música da sua lista para realizar a separação dos stems.',
            });
            return;
        }

        const hasCred = await checkToolCredits({
            toolSlug: 'separador-stems',
            toolName: 'Separador de Stems (IA)',
            user: auth?.user,
            pageProps: { auth },
        });
        if (!hasCred) return;

        setIsUploading(true);
        try {
            const res = await axios.post('/ferramentas/separador-stems/from-track', {
                track_id: selectedTrackId,
                model: selectedModel,
            });

            if (res.data?.success && res.data.job) {
                const newJob = res.data.job;
                setJobs(prev => [newJob, ...prev]);
                activateJobInPanel(newJob);

                if (typeof res.data.remaining_credits === 'number') {
                    window.dispatchEvent(new CustomEvent('toolCreditsUpdated', {
                        detail: { slug: 'separador-stems', credits: res.data.remaining_credits }
                    }));
                }
            }
        } catch (err) {
            if (err.response?.status === 402) {
                await showInsufficientCreditsAlert({
                    toolSlug: 'separador-stems',
                    requiredCredits: err.response.data?.required_credits || 1,
                    currentCredits: err.response.data?.current_credits ?? 0,
                    toolName: 'Separador de Stems (IA)',
                    customTitle: 'Saldo Insuficiente',
                });
                return;
            }
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Enviar Música',
                text: err.response?.data?.error || 'Falha ao processar a música selecionada.',
            });
        } finally {
            setIsUploading(false);
        }
    };

    // Alternar preview do áudio da gravação
    const handleTogglePreviewRecording = (rec) => {
        if (!recordingAudioRef.current) return;
        if (previewingRecordingId === rec.id) {
            recordingAudioRef.current.pause();
            setPreviewingRecordingId(null);
        } else {
            setPreviewingRecordingId(rec.id);
            recordingAudioRef.current.src = rec.stream_url;
            recordingAudioRef.current.play().catch(e => console.error(e));
        }
    };

    // Enviar gravação de áudio da aba
    const handleStartFromRecording = async () => {
        if (!selectedRecordingId) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione uma Gravação',
                text: 'Escolha uma gravação da sua lista para realizar a separação dos stems.',
            });
            return;
        }

        const hasCred = await checkToolCredits({
            toolSlug: 'separador-stems',
            toolName: 'Separador de Stems (IA)',
            user: auth?.user,
            pageProps: { auth },
        });
        if (!hasCred) return;

        setIsUploading(true);
        try {
            const res = await axios.post('/ferramentas/separador-stems/from-recording', {
                recording_id: selectedRecordingId,
                model: selectedModel,
            });

            if (res.data?.success && res.data.job) {
                const newJob = res.data.job;
                setJobs((prev) => [newJob, ...prev]);
                activateJobInPanel(newJob);

                if (typeof res.data.remaining_credits === 'number') {
                    window.dispatchEvent(new CustomEvent('toolCreditsUpdated', {
                        detail: { slug: 'separador-stems', credits: res.data.remaining_credits }
                    }));
                }

                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Gravação enviada para a fila de separação!',
                    showConfirmButton: false,
                    timer: 3000,
                });
            }
        } catch (err) {
            if (err.response?.status === 402) {
                await showInsufficientCreditsAlert({
                    toolSlug: 'separador-stems',
                    requiredCredits: err.response.data?.required_credits || 1,
                    currentCredits: err.response.data?.current_credits ?? 0,
                    toolName: 'Separador de Stems (IA)',
                    customTitle: 'Saldo Insuficiente',
                });
                return;
            }
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Enviar Gravação',
                text: err.response?.data?.error || 'Falha ao processar a gravação selecionada.',
            });
        } finally {
            setIsUploading(false);
        }
    };

    // Retentar Job
    const handleRetryJob = async (jobId) => {
        try {
            const res = await axios.post(`/ferramentas/separador-stems/retry/${jobId}`);
            if (res.data?.success && res.data.job) {
                const updated = res.data.job;
                setJobs(prev => prev.map(j => (j.id === updated.id ? updated : j)));
                activateJobInPanel(updated);
            }
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Reiniciar',
                text: 'Não foi possível reiniciar o processamento da tarefa.',
            });
        }
    };

    // Excluir Job
    const handleDeleteJob = async (jobId) => {
        const targetJob = (jobsRef.current || jobs || []).find(j => j.id === jobId);
        const isAdmin = Boolean(
            auth?.user?.role === 'admin' ||
            auth?.user?.role === 'super-admin' ||
            auth?.user?.roles?.some(r => r.slug === 'admin' || r.slug === 'super-admin') ||
            pageProps?.auth?.activeRole === 'admin'
        );

        if (!isAdmin && targetJob && isBusyStatus(targetJob.status)) {
            Swal.fire({
                icon: 'info',
                title: 'Cancelamento Não Permitido',
                text: 'Tarefas em processamento na fila não podem ser canceladas e não há devolução de créditos.',
            });
            return;
        }

        const confirm = await Swal.fire({
            title: 'Excluir stems?',
            text: 'Os arquivos de stems e o pacote compactado serão removidos permanentemente.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
        });

        if (!confirm.isConfirmed) return;

        try {
            const res = await axios.delete(`/ferramentas/separador-stems/job/${jobId}`);
            if (res.data?.success) {
                const nextJobs = (jobsRef.current || []).filter(j => j.id !== jobId);
                setJobs(nextJobs);
                if (activeJob?.id === jobId) {
                    handleStopAll();
                    setSoloStem(null);
                    setDuration(0);
                    setActiveJob(getDefaultJob(nextJobs));
                }
                Swal.fire({
                    icon: 'success',
                    title: 'Excluído!',
                    text: 'Tarefa removida com sucesso.',
                    timer: 2000,
                    showConfirmButton: false,
                });
            }
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Excluir',
                text: 'Não foi possível remover a tarefa.',
            });
        }
    };

    // Selecionar tarefa do histórico/fila para ocupar a área de acompanhamento à direita
    const handleSelectJob = (job) => {
        activateJobInPanel(job, { alwaysScroll: true });
    };

    // Download robusto do arquivo ZIP de stems
    const handleDownloadZip = (e, job) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        if (!job?.id) return;
        const url = `/ferramentas/separador-stems/download-zip/${job.id}`;
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${job.original_filename.replace(/\.[^/.]+$/, '')}_stems.zip`);
        link.setAttribute('target', '_blank');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
            if (document.body.contains(link)) document.body.removeChild(link);
        }, 500);
    };

    // Download de um stem individual (WAV)
    const handleDownloadStem = (e, job, stemKey) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        if (!job?.id || !stemKey) return;
        const url = `/ferramentas/separador-stems/download/${job.id}/${stemKey}`;
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${job.original_filename.replace(/\.[^/.]+$/, '')}_${stemKey}.wav`);
        link.setAttribute('target', '_blank');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
            if (document.body.contains(link)) document.body.removeChild(link);
        }, 500);
    };

    // ─────────────────────────────────────────────────────────────
    // MOTOR DE ÁUDIO DO MIXER MULTI-STEM
    // ─────────────────────────────────────────────────────────────

    // Aplica volumes e mutes imediatos aos elementos <audio>
    const applyAudioState = (newSoloStem = soloStem) => {
        Object.keys(STEM_CONFIG).forEach(stem => {
            const el = audioRefs[stem]?.current;
            if (!el) return;

            let isMuted = stemMutes[stem];
            if (newSoloStem !== null) {
                isMuted = newSoloStem !== stem;
            }

            el.muted = isMasterMuted || Boolean(isMuted);
            el.volume = (stemVolumes[stem] ?? 1) * masterVolume;
        });
    };

    // Sincroniza volumes e mutes nos elementos <audio>
    useEffect(() => {
        applyAudioState(soloStem);
    }, [stemVolumes, stemMutes, soloStem, masterVolume, isMasterMuted]);

    const startAllAudio = (targetTime = currentTime) => {
        const playPromises = [];
        Object.values(audioRefs).forEach(ref => {
            const el = ref.current;
            if (el) {
                if (Math.abs(el.currentTime - targetTime) > 0.25) {
                    el.currentTime = targetTime;
                }
                playPromises.push(el.play().catch(err => {
                    console.warn('[Mixer] Aviso ao reproduzir elemento de áudio:', err);
                }));
            }
        });
        return Promise.all(playPromises).then(() => {
            setIsPlaying(true);
        });
    };

    const pauseAllAudio = () => {
        Object.values(audioRefs).forEach(ref => {
            if (ref.current) {
                ref.current.pause();
            }
        });
        setIsPlaying(false);
    };

    const handleToggleMasterPlay = () => {
        if (!activeJob?.stems) return;

        if (isPlaying) {
            pauseAllAudio();
        } else {
            startAllAudio();
        }
    };

    // Executa ou pausa um stem individualmente (modo solo com play imediato)
    const handlePlayStem = (stemKey) => {
        if (!activeJob?.stems) return;

        // Se este stem já estiver tocando isolado (solo), pausar a reprodução
        if (isPlaying && soloStem === stemKey) {
            pauseAllAudio();
            return;
        }

        // Ativa o solo para este stem
        setSoloStem(stemKey);
        applyAudioState(stemKey);

        // Inicia a execução imediatamente
        startAllAudio();
    };

    const handleStopAll = () => {
        Object.values(audioRefs).forEach(ref => {
            if (ref.current) {
                ref.current.pause();
                ref.current.currentTime = 0;
            }
        });
        setIsPlaying(false);
        setCurrentTime(0);
    };

    const handleSeek = (newTime) => {
        setCurrentTime(newTime);
        Object.values(audioRefs).forEach(ref => {
            if (ref.current) {
                ref.current.currentTime = newTime;
            }
        });
    };

    const handleStemTimeUpdate = (e) => {
        // Usa o evento do primeiro stem montado para sincronizar o relógio geral
        const time = e.target.currentTime;
        setCurrentTime(time);
        if (e.target.duration && !isNaN(e.target.duration)) {
            setDuration(e.target.duration);
        }
    };

    const handleStemEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
    };

    const toggleStemMute = (stem) => {
        setStemMutes(prev => ({ ...prev, [stem]: !prev[stem] }));
    };

    const toggleStemSolo = (stemKey) => {
        if (soloStem === stemKey) {
            // Desativa o solo (todos voltam a ser ouvidos)
            setSoloStem(null);
            applyAudioState(null);
        } else {
            // Ativa o solo para este stem
            setSoloStem(stemKey);
            applyAudioState(stemKey);

            // Se o mixer estiver pausado, inicia a reprodução imediatamente para o usuário ouvir o stem!
            if (!isPlaying) {
                startAllAudio();
            }
        }
    };

    const handleStemVolumeChange = (stem, val) => {
        setStemVolumes(prev => ({ ...prev, [stem]: parseFloat(val) }));
    };

    const hasActiveStems = Boolean(activeJob?.stems && Object.keys(activeJob.stems).length > 0);
    const isActiveJobBusy = Boolean(activeJob && isBusyStatus(activeJob.status));

    return (
        <AuthenticatedLayout user={auth?.user} header="Separador de Stems" toolSlug="separador-stems">
            <Head title="Separador de Stems por IA (Voz & Instrumentos) - Compositor.top" />

            {/* Player invisível para prévia rápida das gravações */}
            <audio
                ref={recordingAudioRef}
                className="hidden"
                onEnded={() => setPreviewingRecordingId(null)}
            />

            <div className="space-y-8">
                {/* ─── TOPO / CABEÇALHO ─── */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 md:p-8 rounded-3xl text-white shadow-2xl border border-indigo-900/40 relative overflow-hidden">
                    <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                    <div className="space-y-2 relative z-10">
                        <div className="flex items-center gap-2.5">
                            <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
                                <Sliders className="w-5 h-5" />
                            </span>
                            <span className="text-xs font-bold uppercase tracking-widest text-indigo-300">
                                Inteligência Artificial de Estúdio
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                            Separador de Stems de Áudio
                        </h1>
                        <p className="text-sm text-slate-300 max-w-2xl">
                            Isole vocais, bateria, baixo e instrumentos em faixas individuais de alta fidelidade com nossa rede neural de separação sonora.
                        </p>
                    </div>

                    {/* Grupo da Direita: Recarga, Extrato e Status do Worker Local */}
                    <div className="flex flex-wrap items-center gap-3 self-start md:self-auto relative z-10">
                        {/* Ações de Créditos da Ferramenta */}
                        <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md p-1.5 rounded-2xl border border-white/10">
                            <button
                                type="button"
                                onClick={() => openToolRecharge('separador-stems')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
                                title="Recarregar créditos via PIX"
                            >
                                <Coins className="w-3.5 h-3.5 text-slate-950" />
                                <span>Recarregar</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    window.dispatchEvent(new CustomEvent('openToolCreditsModal', {
                                        detail: { slug: 'separador-stems', mode: 'statement', viewMode: 'statement' }
                                    }));
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/10 text-xs font-bold transition-all cursor-pointer active:scale-95"
                                title="Acompanhar extrato de interações do Separador de Stems"
                            >
                                <Receipt className="w-3.5 h-3.5 text-indigo-300" />
                                <span>Extrato</span>
                            </button>
                        </div>

                        {/* Status do Worker Local */}
                        <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10">
                            <div className="relative flex h-3 w-3">
                                {workerOnline ? (
                                    <>
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                                    </>
                                ) : (
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400"></span>
                                )}
                            </div>
                            <div className="text-xs">
                                <div className="font-bold flex items-center gap-1.5 text-slate-200">
                                    {workerOnline ? 'Worker Local Ativo' : 'Worker em Fila'}
                                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                                </div>
                                <div className="text-slate-400 text-[11px]">
                                    {workerOnline ? 'Pronto para processamento' : 'Aguardando inicialização do worker'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ─── PAINEL PRINCIPAL DE ENVIO & PROCESSAMENTO ─── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* COLUNA ESQUERDA: Upload & Seleção */}
                    <div className="lg:col-span-5 space-y-6">
                        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <FileAudio className="w-4 h-4 text-indigo-500" />
                                    Origem do Áudio
                                </h2>

                                {/* Abas de Seleção: Upload vs Gravações vs Catálogo */}
                                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setSourceMode('upload')}
                                        className={`px-3 py-1.5 rounded-lg transition-all ${
                                            sourceMode === 'upload'
                                                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                        }`}
                                    >
                                        Upload
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSourceMode('recordings')}
                                        className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                                            sourceMode === 'recordings'
                                                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                        }`}
                                    >
                                        <Radio className="w-3.5 h-3.5" />
                                        <span>Gravações</span>
                                        {recordingsList.length > 0 && (
                                            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold">
                                                {recordingsList.length}
                                            </span>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSourceMode('catalog')}
                                        className={`px-3 py-1.5 rounded-lg transition-all ${
                                            sourceMode === 'catalog'
                                                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                        }`}
                                    >
                                        Catálogo
                                    </button>
                                </div>
                            </div>

                            {/* MODO 1: UPLOAD DIRETO */}
                            {sourceMode === 'upload' && (
                                <div className="space-y-4">
                                    <div
                                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                        onDragLeave={() => setIsDragging(false)}
                                        onDrop={handleDrop}
                                        className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
                                            isDragging
                                                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 scale-[0.99]'
                                                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-800/40'
                                        }`}
                                        onClick={() => document.getElementById('stem-audio-file-input')?.click()}
                                    >
                                        <input
                                            id="stem-audio-file-input"
                                            type="file"
                                            accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
                                            className="hidden"
                                            onChange={(e) => handleFileSelect(e.target.files[0])}
                                        />

                                        <div className="flex flex-col items-center justify-center space-y-3">
                                            <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-inner">
                                                <UploadCloud className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                                    Clique ou arraste seu áudio aqui
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                    Suporta MP3, WAV, FLAC, M4A, OGG (até 100MB)
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {selectedFile && (
                                        <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                                                    <Music className="w-4 h-4" />
                                                </div>
                                                <div className="truncate">
                                                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                        {selectedFile.name}
                                                    </p>
                                                    <p className="text-[11px] text-slate-500">
                                                        {formatBytes(selectedFile.size)}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
                                                className="text-slate-400 hover:text-rose-500 p-1 rounded-lg"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}

                                    {/* Barra de Progresso de Upload */}
                                    {isUploading && (
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                <span>Enviando áudio para o servidor...</span>
                                                <span>{uploadProgress}%</span>
                                            </div>
                                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                                <div
                                                    className="bg-indigo-600 h-full transition-all duration-300"
                                                    style={{ width: `${uploadProgress}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        disabled={!selectedFile || isUploading}
                                        onClick={handleStartUpload}
                                        className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold rounded-2xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                                    >
                                        {isUploading ? (
                                            <>
                                                <RefreshCw className="w-4 h-4 animate-spin" />
                                                Enviando arquivo...
                                            </>
                                        ) : (
                                            <>
                                                <Sliders className="w-4 h-4" />
                                                <span>Iniciar Separação de Stems</span>
                                                <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded-full font-bold ml-1">
                                                    1 cr
                                                </span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}

                            {/* MODO 2: GRAVAÇÕES DA ABA */}
                            {sourceMode === 'recordings' && (
                                <div className="space-y-4">
                                    {recordingsList.length > 0 ? (
                                        <div className="space-y-3">
                                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                                                Escolha uma das suas gravações da aba:
                                            </label>

                                            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                                                {recordingsList.map((r) => {
                                                    const isSelected = Number(selectedRecordingId) === Number(r.id);
                                                    const isPreviewing = previewingRecordingId === r.id;
                                                    return (
                                                        <div
                                                            key={r.id}
                                                            id={`recording-item-${r.id}`}
                                                            onClick={() => setSelectedRecordingId(r.id)}
                                                            className={`p-3 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                                                                isSelected
                                                                    ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                                                                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <input
                                                                    type="radio"
                                                                    name="selectedRecording"
                                                                    checked={isSelected}
                                                                    onChange={() => setSelectedRecordingId(r.id)}
                                                                    className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                                />
                                                                <div className="min-w-0">
                                                                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                                        {r.title || r.file_name}
                                                                    </p>
                                                                    <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                                        <span>{r.created_at}</span>
                                                                        <span>•</span>
                                                                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                                                                            {r.formatted_duration || formatTime(r.duration)}
                                                                        </span>
                                                                        <span>•</span>
                                                                        <span>{r.formatted_file_size}</span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleTogglePreviewRecording(r);
                                                                }}
                                                                className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                                                                    isPreviewing
                                                                        ? 'bg-indigo-600 text-white shadow-xs'
                                                                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                                                }`}
                                                                title={isPreviewing ? 'Pausar prévia' : 'Ouvir prévia'}
                                                            >
                                                                {isPreviewing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <button
                                                type="button"
                                                disabled={!selectedRecordingId || isUploading}
                                                onClick={handleStartFromRecording}
                                                className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold rounded-2xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                                            >
                                                {isUploading ? (
                                                    <>
                                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                                        Agendando na fila...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Sliders className="w-4 h-4" />
                                                        <span>Iniciar Separação de Stems</span>
                                                        <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded-full font-bold ml-1">
                                                            1 cr
                                                        </span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="text-center p-6 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                                            <Radio className="w-8 h-8 text-slate-400 mx-auto" />
                                            <div>
                                                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                    Nenhuma gravação de áudio encontrada
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                                                    Grave áudios de canais do YouTube, plataformas de streaming ou DAWs web no Gravador de Áudio.
                                                </p>
                                            </div>
                                            <a
                                                href="/ferramentas/gravador-audio"
                                                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-sm hover:bg-indigo-700 transition-colors"
                                            >
                                                <span>Abrir Gravador de Áudio</span>
                                                <ArrowUpRight className="w-3.5 h-3.5" />
                                            </a>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* MODO 3: CATÁLOGO DE MÚSICAS */}
                            {sourceMode === 'catalog' && (
                                <div className="space-y-4">
                                    {userMusics.length > 0 ? (
                                        <div className="space-y-3">
                                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                                                Escolha uma das suas músicas cadastradas:
                                            </label>
                                            <select
                                                value={selectedTrackId}
                                                onChange={(e) => setSelectedTrackId(e.target.value)}
                                                className="w-full text-xs font-medium rounded-2xl border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-3 focus:ring-2 focus:ring-indigo-500"
                                            >
                                                <option value="">Selecione uma música...</option>
                                                {userMusics.map(m => (
                                                    <option key={m.id} value={m.id}>
                                                        {m.title}
                                                    </option>
                                                ))}
                                            </select>

                                            <button
                                                type="button"
                                                disabled={!selectedTrackId || isUploading}
                                                onClick={handleStartFromCatalog}
                                                className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold rounded-2xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                                            >
                                                {isUploading ? (
                                                    <>
                                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                                        Agendando na fila...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Sliders className="w-4 h-4" />
                                                        <span>Iniciar Separação de Stems</span>
                                                        <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded-full font-bold ml-1">
                                                            1 cr
                                                        </span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="text-center p-6 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
                                            <ListMusic className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                            <p className="text-xs text-slate-500">
                                                Nenhuma música com áudio cadastrada ainda. Utilize o envio direto de arquivo por upload.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Informações sobre os 4 stems */}
                            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                                    Faixas extraídas automaticamente:
                                </p>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    {Object.entries(STEM_CONFIG).map(([key, item]) => {
                                        const IconComp = item.icon;
                                        return (
                                            <div key={key} className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800">
                                                <IconComp className={`w-3.5 h-3.5 ${item.textColor}`} />
                                                <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                                                    {item.short}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Estatísticas do Usuário */}
                        <div className="grid grid-cols-3 gap-3">
                            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
                                <div className="text-lg font-black text-slate-900 dark:text-white">
                                    {jobs.length}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">Total</div>
                            </div>
                            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
                                <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                                    {jobs.filter(j => j.status === 'completed').length}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">Concluídos</div>
                            </div>
                            <button
                                type="button"
                                disabled={busyJobs.length === 0}
                                onClick={() => busyJobs[0] && handleSelectJob(busyJobs[0])}
                                className={`p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center transition-colors ${
                                    busyJobs.length > 0
                                        ? 'cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-600'
                                        : 'cursor-default'
                                }`}
                                title={busyJobs.length > 0 ? 'Clique para acompanhar o último arquivo da fila' : undefined}
                            >
                                <div className="text-lg font-black text-indigo-600 dark:text-indigo-400">
                                    {busyJobs.length}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">Na Fila</div>
                            </button>
                        </div>
                    </div>

                    {/* COLUNA DIREITA: Área de Acompanhamento do Processamento / Player de Stems */}
                    <div ref={mixerSectionRef} className="lg:col-span-7 space-y-6">
                        {/* Faixa de retorno rápido para o processamento ativo caso o usuário esteja visualizando outro item */}
                        {busyJobs.length > 0 && !isActiveJobBusy && (
                            <div className="bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <RefreshCw className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-spin shrink-0" />
                                    <div className="min-w-0 text-xs">
                                        <span className="font-bold text-indigo-900 dark:text-indigo-200">
                                            Em processamento:
                                        </span>{' '}
                                        <span className="text-indigo-700 dark:text-indigo-300 truncate font-medium">
                                            {busyJobs[0].original_filename}
                                        </span>
                                        <span className="ml-1.5 font-bold text-indigo-600 dark:text-indigo-400">
                                            ({busyJobs[0].progress || 0}%)
                                        </span>
                                        {busyJobs.length > 1 && (
                                            <span className="ml-1.5 text-[11px] text-indigo-500 dark:text-indigo-400">
                                                +{busyJobs.length - 1} na fila
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleSelectJob(busyJobs[0])}
                                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                                >
                                    Acompanhar
                                </button>
                            </div>
                        )}

                        {/* CASO 1: Tarefa em Processamento / Na Fila */}
                        {isActiveJobBusy && (
                            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 text-center">
                                <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
                                    <RefreshCw className="w-8 h-8 animate-spin" />
                                </div>

                                <div className="space-y-2">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300">
                                        <Clock className="w-3.5 h-3.5" />
                                        {getBusyStatusBadgeLabel(activeJob.status)}
                                    </span>
                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white break-words">
                                        {activeJob.original_filename}
                                    </h3>
                                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                                        {formatStatusMessage(activeJob.status_message) || 'Aguardando o worker local extrair os 4 stems...'}
                                    </p>
                                </div>

                                {/* Barra de Progresso Real */}
                                <div className="max-w-md mx-auto space-y-2">
                                    <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                                        <span>Progresso da Separação</span>
                                        <span>{activeJob.progress || 0}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
                                        <div
                                            className="bg-gradient-to-r from-indigo-500 to-purple-600 h-full rounded-full transition-all duration-500"
                                            style={{ width: `${Math.max(5, activeJob.progress || 0)}%` }}
                                        />
                                    </div>
                                    <div className="flex justify-between text-[11px] pt-1">
                                        <span className={activeJob.status === 'downloading' ? 'font-bold text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}>
                                            Download
                                        </span>
                                        <span className={activeJob.status === 'processing' ? 'font-bold text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}>
                                            Rede Neural Demucs
                                        </span>
                                        <span className={activeJob.status === 'uploading' ? 'font-bold text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}>
                                            Obtendo
                                        </span>
                                    </div>
                                </div>

                                {/* Alternador rápido caso existam múltiplos itens ativos na fila */}
                                {busyJobs.length > 1 && (
                                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                            Itens ativos na fila ({busyJobs.length})
                                        </p>
                                        <div className="flex flex-wrap justify-center gap-2">
                                            {busyJobs.map((queuedJob) => {
                                                const isCurrent = queuedJob.id === activeJob.id;
                                                return (
                                                    <button
                                                        key={queuedJob.id}
                                                        type="button"
                                                        onClick={() => handleSelectJob(queuedJob)}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 max-w-[220px] cursor-pointer ${
                                                            isCurrent
                                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600'
                                                        }`}
                                                        title={queuedJob.original_filename}
                                                    >
                                                        <span className="truncate">{queuedJob.original_filename}</span>
                                                        <span className="shrink-0 opacity-85">
                                                            {queuedJob.progress ? `${queuedJob.progress}%` : 'Fila'}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* CASO 2: Tarefa Falhou */}
                        {activeJob && activeJob.status === 'failed' && (
                            <div className="bg-rose-50 dark:bg-rose-950/30 rounded-3xl p-6 sm:p-8 border border-rose-200 dark:border-rose-900/50 space-y-4 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                                    <AlertCircle className="w-7 h-7" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-base font-bold text-rose-900 dark:text-rose-200">
                                        Falha no processamento do áudio
                                    </h3>
                                    {activeJob.original_filename && (
                                        <p className="text-xs font-semibold text-rose-800 dark:text-rose-300 break-words">
                                            {activeJob.original_filename}
                                        </p>
                                    )}
                                    <p className="text-xs text-rose-600 dark:text-rose-400 max-w-md mx-auto">
                                        {activeJob.error_message || 'Ocorreu um erro ao separar as fontes de áudio.'}
                                    </p>
                                </div>
                                <div className="flex justify-center gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => handleRetryJob(activeJob.id)}
                                        className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow transition-all inline-flex items-center gap-2 cursor-pointer"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        Tentar Novamente
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* CASO 3: Stems Concluídos (MIXER DE ÁUDIO MULTI-STEM) */}
                        {hasActiveStems && activeJob.status === 'completed' && (
                            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6">
                                {/* Cabeçalho do Mixer */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="p-1.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 rounded-lg">
                                                <CheckCircle2 className="w-4 h-4" />
                                            </span>
                                            <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                                                {activeJob.original_filename}
                                            </h3>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1">
                                            Mixer Multi-Stem em tempo real (4 canais independentes)
                                        </p>
                                    </div>

                                    {/* Botão Baixar Todos em ZIP */}
                                    <button
                                        type="button"
                                        onClick={(e) => handleDownloadZip(e, activeJob)}
                                        className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold rounded-xl text-xs shadow-md transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                                        title="Baixar todos os stems em arquivo ZIP"
                                    >
                                        <Archive className="w-4 h-4" />
                                        Baixar Todos (ZIP)
                                    </button>
                                </div>

                                {/* Controles Master do Mixer */}
                                <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-3 shadow-inner">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <button
                                                type="button"
                                                onClick={handleToggleMasterPlay}
                                                className="w-11 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-all shadow-lg shadow-indigo-600/30 scale-100 active:scale-95 shrink-0"
                                                title={isPlaying ? "Pausar reprodução" : "Reproduzir todos"}
                                            >
                                                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                                            </button>
                                            <div className="min-w-0">
                                                <div className="text-xs font-bold text-slate-200 flex items-center gap-2 flex-wrap">
                                                    <span>
                                                        {soloStem
                                                            ? `Ouvindo apenas: ${STEM_CONFIG[soloStem]?.short || soloStem}`
                                                            : 'Reproduzir Todos em Sincronia'}
                                                    </span>
                                                    {soloStem && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSoloStem(null);
                                                                applyAudioState(null);
                                                            }}
                                                            className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-indigo-500/30 text-indigo-300 hover:bg-indigo-500/50 transition-all border border-indigo-400/30 shrink-0"
                                                            title="Desativar solo e ouvir todos os 4 canais juntos"
                                                        >
                                                            Ouvir Todos (Resetar Solo)
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="text-[11px] font-mono text-slate-400">
                                                    {formatTime(currentTime)} / {formatTime(duration)}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Volume Master */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setIsMasterMuted(!isMasterMuted)}
                                                className="text-slate-400 hover:text-white p-1"
                                                title={isMasterMuted ? "Desmutar Master" : "Mutar Master"}
                                            >
                                                {isMasterMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                                            </button>
                                            <input
                                                type="range"
                                                min="0"
                                                max="1"
                                                step="0.01"
                                                value={masterVolume}
                                                onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                                                className="w-20 accent-indigo-500 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                                                title="Volume Master"
                                            />
                                        </div>
                                    </div>

                                    {/* Seekbar Sincronizada */}
                                    <div className="pt-1">
                                        <input
                                            type="range"
                                            min="0"
                                            max={duration || 100}
                                            step="0.1"
                                            value={currentTime}
                                            onChange={(e) => handleSeek(parseFloat(e.target.value))}
                                            className="w-full accent-indigo-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
                                        />
                                    </div>
                                </div>

                                {/* LISTA DOS 4 CANAIS DE STEMS */}
                                <div className="space-y-3">
                                    {Object.entries(STEM_CONFIG).map(([stemKey, config], index) => {
                                        const stemData = activeJob.stems?.[stemKey];
                                        if (!stemData) return null;

                                        const isMuted = stemMutes[stemKey];
                                        const isSolo = soloStem === stemKey;
                                        const isStemAudible = soloStem !== null ? isSolo : !isMuted;
                                        const effectiveVolume = stemVolumes[stemKey] ?? 1;

                                        return (
                                            <div
                                                key={stemKey}
                                                className={`p-3 sm:p-4 rounded-2xl border transition-all ${
                                                    isSolo
                                                        ? 'ring-2 ring-indigo-500 bg-indigo-50/25 dark:bg-indigo-950/30 border-indigo-400 dark:border-indigo-600 shadow-sm'
                                                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                                }`}
                                            >
                                                {/* Áudio HTML invisível controlado pelo mixer */}
                                                <audio
                                                    ref={audioRefs[stemKey]}
                                                    src={stemData.url}
                                                    preload="auto"
                                                    onTimeUpdate={index === 0 ? handleStemTimeUpdate : undefined}
                                                    onEnded={index === 0 ? handleStemEnded : undefined}
                                                    onLoadedMetadata={index === 0 ? (e) => setDuration(e.target.duration) : undefined}
                                                />

                                                <div className="flex items-center justify-between gap-2 sm:gap-3 min-w-0">
                                                    {/* Lado Esquerdo: Botão Play/Solo + Informações */}
                                                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                                                        {/* Botão Play Individual: Executa apenas este canal em solo */}
                                                        <button
                                                            type="button"
                                                            onClick={() => handlePlayStem(stemKey)}
                                                            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all shrink-0 shadow-sm ${
                                                                isStemAudible && isPlaying
                                                                    ? 'bg-indigo-600 text-white shadow-indigo-600/30 scale-105'
                                                                    : `${config.bgColor} ${config.textColor} hover:scale-105 hover:bg-indigo-600 hover:text-white`
                                                            }`}
                                                            title={
                                                                isStemAudible && isPlaying
                                                                    ? `Pausar ${config.short}`
                                                                    : `Executar apenas ${config.short} (Solo)`
                                                            }
                                                        >
                                                            {isStemAudible && isPlaying ? (
                                                                <Pause className="w-4 h-4 fill-current" />
                                                            ) : (
                                                                <Play className="w-4 h-4 fill-current ml-0.5" />
                                                            )}
                                                        </button>

                                                        {/* Nome e Descrição da Faixa */}
                                                        <div
                                                            className="min-w-0 flex-1 cursor-pointer select-none"
                                                            onClick={() => handlePlayStem(stemKey)}
                                                            title={`Clique para executar apenas ${config.short}`}
                                                        >
                                                            <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 min-w-0">
                                                                <span className="truncate">{config.short}</span>
                                                                {isSolo && (
                                                                    <span className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 shrink-0">
                                                                        SOLO
                                                                    </span>
                                                                )}
                                                                {stemData.size && (
                                                                    <span className="text-[10px] text-slate-400 font-normal shrink-0">
                                                                        ({formatBytes(stemData.size)})
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500 truncate" title={config.label}>
                                                                {config.label}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Lado Direito: Controles (Solo, Mute, Volume e Download) */}
                                                    <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                                                        {/* Botão Solo */}
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleStemSolo(stemKey)}
                                                            className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all ${
                                                                isSolo
                                                                    ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-400/50'
                                                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600'
                                                            }`}
                                                            title={isSolo ? 'Desativar modo solo' : 'Ouvir somente este canal'}
                                                        >
                                                            SOLO
                                                        </button>

                                                        {/* Botão Mute */}
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleStemMute(stemKey)}
                                                            className={`p-1.5 rounded-lg transition-all ${
                                                                isMuted
                                                                    ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/60 dark:text-rose-400'
                                                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                                                            }`}
                                                            title={isMuted ? 'Desmutar canal' : 'Mutar canal'}
                                                        >
                                                            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                                        </button>

                                                        {/* Slider de Volume do Canal */}
                                                        <input
                                                            type="range"
                                                            min="0"
                                                            max="1"
                                                            step="0.01"
                                                            value={effectiveVolume}
                                                            onChange={(e) => handleStemVolumeChange(stemKey, e.target.value)}
                                                            className="w-12 sm:w-16 md:w-20 accent-indigo-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                                                            title="Volume do canal"
                                                        />

                                                        {/* Download Individual WAV */}
                                                        <button
                                                            type="button"
                                                            onClick={(e) => handleDownloadStem(e, activeJob, stemKey)}
                                                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition-all shrink-0 cursor-pointer"
                                                            title={`Baixar ${config.short} (.WAV)`}
                                                        >
                                                            <Download className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* CASO 3b: Concluído porém sem arquivos de stems disponíveis */}
                        {activeJob && activeJob.status === 'completed' && !hasActiveStems && (
                            <div className="bg-slate-50 dark:bg-slate-900/40 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-4">
                                <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                                    <AlertCircle className="w-7 h-7" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white break-words">
                                        {activeJob.original_filename}
                                    </h3>
                                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                                        Os arquivos de stems desta separação não estão disponíveis para reprodução.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleRetryJob(activeJob.id)}
                                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow transition-all inline-flex items-center gap-2 cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    Reprocessar
                                </button>
                            </div>
                        )}

                        {/* CASO 4: Nenhuma tarefa na fila ou no histórico ainda */}
                        {!activeJob && (
                            <div className="bg-slate-50 dark:bg-slate-900/40 rounded-3xl p-8 sm:p-12 border border-slate-200 dark:border-slate-800 text-center space-y-4">
                                <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 flex items-center justify-center mx-auto text-indigo-500">
                                    <Headphones className="w-8 h-8" />
                                </div>
                                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                                    Nenhum áudio em processamento ou reprodução
                                </h3>
                                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                                    Envie um arquivo, escolha uma gravação ou selecione uma música do catálogo no painel à esquerda para iniciar a separação dos stems.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* ─── HISTÓRICO DE PROCESSAMENTOS ─── */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div>
                            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <Clock className="w-4 h-4 text-indigo-500" />
                                Histórico de Separações
                            </h2>
                            <p className="text-xs text-slate-500">
                                Clique em qualquer item da fila ou do histórico para acompanhar o processamento ou abrir no mixer à direita.
                            </p>
                        </div>
                    </div>

                    {jobs.length > 0 ? (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {jobs.map((job) => {
                                const isSelected = activeJob?.id === job.id;
                                const isBusy = isBusyStatus(job.status);
                                const isDone = job.status === 'completed';

                                return (
                                    <div
                                        key={job.id}
                                        style={{ transform: 'none' }}
                                        className={`no-scale p-4 rounded-2xl transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                            isSelected
                                                ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 shadow-sm'
                                                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                                        }`}
                                    >
                                        {/* Área clicável do título e detalhes da música */}
                                        <div
                                            onClick={() => handleSelectJob(job)}
                                            className="flex items-center gap-3 overflow-hidden flex-1 min-w-0 cursor-pointer group select-none"
                                            title={
                                                isBusy
                                                    ? 'Clique para acompanhar o processamento no painel à direita'
                                                    : isDone
                                                        ? 'Clique para abrir e mixar no player de áudio'
                                                        : 'Clique para ver os detalhes desta tarefa'
                                            }
                                        >
                                            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-950 group-hover:text-indigo-600 transition-colors">
                                                <Music className="w-5 h-5" />
                                            </div>
                                            <div className="truncate">
                                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 transition-colors">
                                                    {job.original_filename}
                                                </div>
                                                <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                                                    <span>{new Date(job.created_at).toLocaleDateString('pt-BR')} às {new Date(job.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                                                    <span>•</span>
                                                    <span>Modelo: {job.model || 'htdemucs'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-end sm:self-auto">
                                            {/* Status Badge */}
                                            {isDone && (
                                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center gap-1">
                                                    <CheckCircle2 className="w-3 h-3" />
                                                    Concluído
                                                </span>
                                            )}
                                            {isBusy && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectJob(job)}
                                                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-100 hover:bg-indigo-200 text-indigo-800 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/80 dark:text-indigo-400 flex items-center gap-1 transition-colors cursor-pointer"
                                                    title="Clique para acompanhar o processamento no painel à direita"
                                                >
                                                    <RefreshCw className="w-3 h-3 animate-spin" />
                                                    {job.progress ? `${job.progress}%` : 'Na fila'}
                                                </button>
                                            )}
                                            {job.status === 'failed' && (
                                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 flex items-center gap-1">
                                                    <AlertCircle className="w-3 h-3" />
                                                    Falha
                                                </span>
                                            )}

                                            {/* Ações */}
                                            {isBusy && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectJob(job)}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-indigo-600 text-white shadow-sm'
                                                            : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300'
                                                    }`}
                                                    title="Exibir andamento no painel de acompanhamento"
                                                >
                                                    <RefreshCw className={`w-3.5 h-3.5 ${isSelected ? 'animate-spin' : ''}`} />
                                                    <span>{isSelected ? 'Acompanhando' : 'Acompanhar'}</span>
                                                </button>
                                            )}

                                            {isDone && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSelectJob(job)}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                                            isSelected
                                                                ? 'bg-indigo-600 text-white shadow-sm'
                                                                : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300'
                                                        }`}
                                                        title="Abrir no Mixer de Stems"
                                                    >
                                                        <Sliders className="w-3.5 h-3.5" />
                                                        <span>Mixer</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleDownloadZip(e, job)}
                                                        className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition-all cursor-pointer"
                                                        title="Baixar todos os stems em ZIP"
                                                    >
                                                        <Archive className="w-4 h-4" />
                                                    </button>
                                                </>
                                            )}

                                            {job.status === 'failed' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleRetryJob(job.id)}
                                                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                                                    title="Tentar novamente"
                                                >
                                                    <RotateCcw className="w-3.5 h-3.5" />
                                                    <span>Reprocessar</span>
                                                </button>
                                            )}

                                            {(!isBusyStatus(job.status) || auth?.user?.role === 'admin' || auth?.user?.role === 'super-admin') && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteJob(job.id)}
                                                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all cursor-pointer"
                                                    title="Excluir tarefa"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => handleSelectJob(job)}
                                                className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 transition-all cursor-pointer"
                                                title="Ver detalhes"
                                            >
                                                <ChevronRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-8 text-center bg-slate-50/50 dark:bg-slate-800/20 rounded-2xl border border-slate-100 dark:border-slate-800/80">
                            <Clock className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                            <p className="text-xs text-slate-500">
                                Você ainda não realizou nenhuma separação de áudio.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
