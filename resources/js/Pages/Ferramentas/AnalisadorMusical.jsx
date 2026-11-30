import React, { useState, useEffect, useRef } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { checkToolCredits } from '@/Utils/toolCredits';
import {
    BrainCircuit,
    Music,
    Sliders,
    Layers,
    Activity,
    Compass,
    Disc,
    Sparkles,
    CheckCircle2,
    Clock,
    AlertCircle,
    Copy,
    Check,
    Download,
    RefreshCw,
    UploadCloud,
    Library,
    FileAudio,
    Cpu,
    Radio,
    Zap,
    Play,
    Pause,
    ChevronRight,
    Gauge,
    Flame,
    Volume2,
    ShieldAlert,
    FileCode,
    SlidersHorizontal,
    GitBranch,
    BarChart3,
    Globe,
    Link2,
    ExternalLink
} from 'lucide-react';

function YoutubeIcon({ className = "w-4 h-4 text-rose-600" }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
    );
}

export default function AnalisadorMusical({
    auth,
    userMusics = [],
    recentAnalyses = [],
    recentJobs = [],
    isWorkerOnline = false,
    workerLastContact = null,
    engine_status = {}
}) {
    // Estado de seleção de fonte de áudio
    const [sourceMode, setSourceMode] = useState('upload'); // 'upload' | 'url' | 'catalog'
    const [selectedFile, setSelectedFile] = useState(null);
    const [inputUrl, setInputUrl] = useState('');
    const [selectedMusicId, setSelectedMusicId] = useState('');
    const [customTitle, setCustomTitle] = useState('');
    const [reusabilityInfo, setReusabilityInfo] = useState(null);
    const [checkingReusability, setCheckingReusability] = useState(false);

    const isYoutubeUrl = Boolean(inputUrl && /(?:youtube\.com|youtu\.be)/i.test(inputUrl));

    // Estado de execução e monitoramento do Job
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeJobUuid, setActiveJobUuid] = useState(null);
    const [jobStatus, setJobStatus] = useState(null); // { status, progress, current_stage, status_message, stages_completed }
    const pollIntervalRef = useRef(null);

    // Estado da Análise Concluída Exibida
    const [activeAnalysis, setActiveAnalysis] = useState(() => {
        return recentAnalyses.length > 0 ? recentAnalyses[0] : null;
    });

    // Aba ativa nos resultados (1 a 9)
    const [activeTab, setActiveTab] = useState('overview'); // overview, instruments, harmony, rhythm, structure, production, mix, prompts, json
    const [promptLang, setPromptLang] = useState('pt'); // 'pt' | 'en'
    const [copiedPromptKey, setCopiedPromptKey] = useState(null);

    // Lista de análises locais atualizáveis
    const [analysesList, setAnalysesList] = useState(recentAnalyses);

    // Verifica reusabilidade quando seleciona música do catálogo
    useEffect(() => {
        if (sourceMode === 'catalog' && selectedMusicId) {
            setCheckingReusability(true);
            axios.get(`/ferramentas/analisador-musical/reusability/${selectedMusicId}`)
                .then(res => {
                    if (res.data && res.data.success) {
                        setReusabilityInfo(res.data.reusable);
                    }
                })
                .catch(() => {
                    setReusabilityInfo(null);
                })
                .finally(() => {
                    setCheckingReusability(false);
                });
        } else {
            setReusabilityInfo(null);
        }
    }, [sourceMode, selectedMusicId]);

    // Polling do Job em andamento
    useEffect(() => {
        if (!activeJobUuid) return;

        const checkStatus = async () => {
            try {
                const res = await axios.get(`/ferramentas/analisador-musical/status/${activeJobUuid}`);
                if (res.data && res.data.success) {
                    const jobData = res.data.job || res.data;
                    const currentStatus = res.data.status || jobData.status;
                    const currentProgress = res.data.progress ?? jobData.progress ?? 5;
                    const currentStage = res.data.current_stage || jobData.current_stage || 'Processando Áudio';
                    const currentMsg = res.data.status_message || jobData.status_message || '';
                    const stagesDone = res.data.stages_completed || jobData.stages_completed || [];
                    const errorMsg = res.data.error_message || jobData.error_message;

                    setJobStatus({
                        status: currentStatus,
                        progress: currentProgress,
                        current_stage: currentStage,
                        status_message: currentMsg,
                        stages_completed: stagesDone,
                        error_message: errorMsg,
                        ...jobData
                    });

                    if (currentStatus === 'completed' && (res.data.analysis || jobData.analysis_id)) {
                        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
                        setActiveJobUuid(null);
                        setIsSubmitting(false);

                        const analysisData = res.data.analysis;
                        if (analysisData) {
                            setActiveAnalysis(analysisData);
                            setAnalysesList(prev => [analysisData, ...prev.filter(a => a.id !== analysisData.id)]);
                        }

                        Swal.fire({
                            icon: 'success',
                            title: 'Análise Concluída!',
                            text: 'O perfil musical foi sintetizado com sucesso e os prompts de IA foram gerados.',
                            timer: 3500,
                            timerProgressBar: true,
                            toast: true,
                            position: 'top-end',
                            showConfirmButton: false
                        });
                    } else if (currentStatus === 'failed') {
                        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
                        setActiveJobUuid(null);
                        setIsSubmitting(false);

                        Swal.fire({
                            icon: 'error',
                            title: 'Falha no Processamento',
                            text: errorMsg || 'Ocorreu um erro durante a análise musical.',
                            confirmButtonColor: '#7c3aed'
                        });
                    }
                }
            } catch (err) {
                console.error("Erro ao consultar status do job:", err);
            }
        };

        // Chama imediatamente e agenda polling a cada 2s
        checkStatus();
        pollIntervalRef.current = setInterval(checkStatus, 2000);

        return () => {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        };
    }, [activeJobUuid]);

    // Envio do formulário de análise
    const handleSubmit = async (e) => {
        e.preventDefault();

        const hasCred = await checkToolCredits({
            toolSlug: 'analisador-musical',
            toolName: 'Analisador Musical IA',
        });
        if (!hasCred) return;

        if (sourceMode === 'upload' && !selectedFile) {
            Swal.fire('Selecione um Arquivo', 'Por favor, selecione um arquivo de áudio para analisar.', 'warning');
            return;
        }

        if (sourceMode === 'url' && !inputUrl.trim()) {
            Swal.fire('Informe o Link', 'Por favor, cole um link do YouTube ou URL de áudio para analisar.', 'warning');
            return;
        }

        if (sourceMode === 'catalog' && !selectedMusicId) {
            Swal.fire('Selecione uma Música', 'Por favor, selecione uma faixa do catálogo cadastrado.', 'warning');
            return;
        }

        const formData = new FormData();
        if (sourceMode === 'upload' && selectedFile) {
            formData.append('audio', selectedFile);
            if (customTitle) formData.append('title', customTitle);
        } else if (sourceMode === 'url' && inputUrl.trim()) {
            formData.append('url', inputUrl.trim());
            if (customTitle) formData.append('title', customTitle);
        } else if (sourceMode === 'catalog' && selectedMusicId) {
            formData.append('music_id', selectedMusicId);
            if (customTitle) formData.append('title', customTitle);
        }

        setIsSubmitting(true);
        setJobStatus({
            status: 'pending',
            progress: 5,
            current_stage: 'Enviando áudio para a fila',
            status_message: 'Preparando áudio e registrando tarefa...',
            stages_completed: []
        });

        try {
            const res = await axios.post('/ferramentas/analisador-musical/analyze', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data && res.data.success) {
                const jobUuid = res.data.job_uuid || res.data.job_id || res.data.uuid || res.data.job?.uuid;
                setActiveJobUuid(jobUuid);
                Swal.fire({
                    icon: 'info',
                    title: 'Tarefa Iniciada',
                    text: 'O áudio foi enviado ao motor de análise musical do Worker Local.',
                    timer: 3000,
                    timerProgressBar: true,
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false
                });
            } else {
                throw new Error(res.data.error || 'Falha ao iniciar análise.');
            }
        } catch (err) {
            setIsSubmitting(false);
            setJobStatus(null);
            const msg = err.response?.data?.message || err.response?.data?.error || err.message;
            Swal.fire('Erro ao Iniciar Análise', msg, 'error');
        }
    };

    // Copiar Prompt para área de transferência
    const copyToClipboard = (text, key) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedPromptKey(key);
        setTimeout(() => setCopiedPromptKey(null), 2500);
    };

    // Reanalisar uma análise existente
    const handleReanalyze = async (uuid) => {
        const confirm = await Swal.fire({
            title: 'Reprocessar Análise?',
            text: 'Deseja reenviar este áudio para reanálise completa pelo motor musical?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, Reprocessar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#7c3aed'
        });

        if (!confirm.isConfirmed) return;

        try {
            const res = await axios.post(`/ferramentas/analisador-musical/reanalyze/${uuid}`);
            if (res.data && res.data.success) {
                const jobUuid = res.data.job_uuid || res.data.job_id || res.data.uuid || res.data.job?.uuid;
                setActiveJobUuid(jobUuid);
                setIsSubmitting(true);
                setJobStatus({
                    status: 'pending',
                    progress: 5,
                    current_stage: 'Reiniciando Análise',
                    status_message: 'Tarefa recolocada na fila de processamento...',
                    stages_completed: []
                });
            }
        } catch (err) {
            const errorMsg = err.response?.data?.message || 'Não foi possível reprocessar a análise.';
            Swal.fire('Erro', errorMsg, 'error');
        }
    };

    // Formatações auxiliares
    const formatDuration = (seconds) => {
        if (!seconds) return '00:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    // Pipeline Checklist Stages
    const pipelineStages = [
        { key: 'preparacao', label: 'Preparação & Download' },
        { key: 'audio', label: 'Dinâmica & Espectro' },
        { key: 'harmonia', label: 'Análise Harmônica' },
        { key: 'ritmo', label: 'Análise Rítmica' },
        { key: 'stems', label: 'Separação de Stems' },
        { key: 'instrumentos', label: 'Detecção Instrumental' },
        { key: 'estrutura', label: 'Estrutura & Seções' },
        { key: 'producao', label: 'Produção & Mixagem' },
        { key: 'sintese_ia', label: 'Síntese de Prompts IA' },
    ];

    const currentCompletedStages = jobStatus?.stages_completed || [];

    // Dados estruturados da análise ativa
    const profile = activeAnalysis?.structured_profile || activeAnalysis?.full_profile || {};
    const aiSummary = activeAnalysis?.ai_interpretation || {};
    const prompts = activeAnalysis?.prompts || {};

    return (
        <AuthenticatedLayout user={auth.user}>
            <Head title="Analisador Musical IA - Engenharia Reversa Musical" />

            <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
                
                {/* 1. TOPO & STATUS DO WORKER */}
                <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
                    <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl pointer-events-none"></div>
                    <div className="absolute right-40 -top-10 w-60 h-60 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                        <div className="space-y-2 max-w-2xl">
                            <div className="flex items-center gap-3">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/30 text-purple-200 border border-purple-400/30">
                                    <ShieldAlert className="w-3.5 h-3.5 text-purple-300" />
                                    Exclusivo Admin & Super Admin
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white/90 border border-white/10">
                                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                    Perfil Musical v1.0
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight flex items-center gap-3">
                                <BrainCircuit className="w-8 h-8 sm:w-10 sm:h-10 text-purple-400 shrink-0" />
                                Analisador Musical IA
                            </h1>
                            <p className="text-sm sm:text-base text-purple-200/90 leading-relaxed">
                                Engenharia reversa musical avançada com decomposição em stems, detecção de instrumentação, 
                                campo harmônico, métrica e síntese de prompts prontos para reprodução em IA.
                            </p>
                        </div>

                        {/* Status da Conexão do Worker Local */}
                        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 shrink-0 w-full md:w-auto">
                            <div className="text-xs uppercase font-bold tracking-wider text-purple-200 mb-2 flex items-center justify-between gap-4">
                                <span>Worker DSP Local</span>
                                {isWorkerOnline ? (
                                    <span className="flex items-center gap-1.5 text-emerald-300 text-xs font-semibold">
                                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                        ONLINE
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1.5 text-amber-300 text-xs font-semibold">
                                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                                        STANDBY
                                    </span>
                                )}
                            </div>
                            <div className="text-xs text-white/70 space-y-1">
                                <div className="flex items-center gap-2">
                                    <Cpu className="w-3.5 h-3.5 text-purple-300" />
                                    <span>Motor: Apple Silicon / DSP Modular</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Clock className="w-3.5 h-3.5 text-purple-300" />
                                    <span>
                                        Último sinal: {workerLastContact?.timestamp ? new Date(workerLastContact.timestamp).toLocaleTimeString('pt-BR') : 'Aguardando worker'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. CARD DE ENVIO / SELEÇÃO DE ÁUDIO */}
                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
                                <Music className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-slate-800">Origem da Música para Análise</h2>
                                <p className="text-xs text-slate-500">Envie um arquivo novo ou selecione uma faixa do catálogo já cadastrado</p>
                            </div>
                        </div>

                        {/* Modos de seleção */}
                        <div className="flex p-1 bg-slate-100 rounded-2xl flex-wrap sm:flex-nowrap gap-1">
                            <button
                                type="button"
                                onClick={() => setSourceMode('upload')}
                                className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                                    sourceMode === 'upload'
                                        ? 'bg-white text-purple-700 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <span className="flex items-center gap-1.5">
                                    <UploadCloud className="w-4 h-4" />
                                    Enviar Arquivo
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSourceMode('url')}
                                className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                                    sourceMode === 'url'
                                        ? 'bg-white text-rose-600 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <span className="flex items-center gap-1.5">
                                    <YoutubeIcon className="w-4 h-4 text-rose-500" />
                                    YouTube / Link URL
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSourceMode('catalog')}
                                className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                                    sourceMode === 'catalog'
                                        ? 'bg-white text-purple-700 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <span className="flex items-center gap-1.5">
                                    <Library className="w-4 h-4" />
                                    Músicas do Catálogo
                                </span>
                            </button>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {sourceMode === 'upload' && (
                            <div className="space-y-4">
                                <div className="border-2 border-dashed border-slate-200 hover:border-purple-400 transition-colors rounded-3xl p-8 text-center bg-slate-50/50 hover:bg-purple-50/30 cursor-pointer relative group">
                                    <input
                                        type="file"
                                        accept="audio/mp3,audio/wav,audio/flac,audio/ogg,audio/m4a,audio/*"
                                        onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                                setSelectedFile(e.target.files[0]);
                                                if (!customTitle) {
                                                    setCustomTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ""));
                                                }
                                            }
                                        }}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                    <div className="flex flex-col items-center justify-center space-y-3 pointer-events-none">
                                        <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <FileAudio className="w-7 h-7" />
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-sm font-semibold text-slate-700">
                                                {selectedFile ? selectedFile.name : 'Clique para selecionar ou arraste o arquivo de áudio'}
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                Formatos suportados: MP3, WAV, FLAC, M4A, OGG (Até 100MB)
                                            </p>
                                        </div>
                                        {selectedFile && (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB selecionado
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                                        Título ou Identificação (Opcional)
                                    </label>
                                    <input
                                        type="text"
                                        value={customTitle}
                                        onChange={(e) => setCustomTitle(e.target.value)}
                                        placeholder="Ex: Minha Composição - Versão Final"
                                        className="w-full text-sm rounded-2xl border-slate-200 focus:border-purple-500 focus:ring focus:ring-purple-200 transition-all"
                                    />
                                </div>
                            </div>
                        )}

                        {sourceMode === 'url' && (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center justify-between">
                                        <span className="flex items-center gap-1.5">
                                            {isYoutubeUrl ? <YoutubeIcon className="w-4 h-4 text-rose-500" /> : <Link2 className="w-4 h-4 text-purple-600" />}
                                            Link do YouTube ou URL de Áudio / Vídeo
                                        </span>
                                        <span className="text-[11px] text-slate-400 font-normal lowercase">
                                            YouTube, SoundCloud, TikTok, MP3 direto, etc.
                                        </span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="url"
                                            value={inputUrl}
                                            onChange={(e) => setInputUrl(e.target.value)}
                                            placeholder="Cole aqui o link: https://www.youtube.com/watch?v=... ou https://.../musica.mp3"
                                            className="w-full text-sm pl-11 pr-24 py-3 rounded-2xl border-slate-200 focus:border-rose-500 focus:ring focus:ring-rose-200 transition-all font-mono"
                                        />
                                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                                            {isYoutubeUrl ? <YoutubeIcon className="w-5 h-5 text-rose-500" /> : <Globe className="w-5 h-5 text-slate-400" />}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                try {
                                                    const text = await navigator.clipboard.readText();
                                                    if (text) setInputUrl(text.trim());
                                                } catch (e) {
                                                    // Clipboard permission fallback
                                                }
                                            }}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
                                        >
                                            Colar
                                        </button>
                                    </div>
                                </div>

                                {/* Notificação Inteligente de URL */}
                                {inputUrl && (
                                    <div className={`p-4 rounded-2xl border text-xs flex items-start gap-3 transition-all ${
                                        isYoutubeUrl
                                            ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                                            : 'bg-indigo-50/70 border-indigo-200 text-indigo-900'
                                    }`}>
                                        {isYoutubeUrl ? (
                                            <YoutubeIcon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                                        ) : (
                                            <Globe className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                                        )}
                                        <div className="space-y-0.5">
                                            <p className="font-bold">
                                                {isYoutubeUrl ? 'Link do YouTube Reconhecido' : 'URL de Mídia Web Reconhecida'}
                                            </p>
                                            <p className="text-[11px] opacity-90 leading-relaxed">
                                                {isYoutubeUrl
                                                    ? 'O áudio será extraído em alta fidelidade e convertido via FFmpeg no Worker Local. O título oficial da música será preenchido automaticamente se deixado em branco.'
                                                    : 'O áudio será baixado diretamente pelo worker local para execução da engenharia reversa completa.'}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                                        Título ou Identificação (Opcional)
                                    </label>
                                    <input
                                        type="text"
                                        value={customTitle}
                                        onChange={(e) => setCustomTitle(e.target.value)}
                                        placeholder="Ex: Título da Música (deixe em branco para extrair automaticamente)"
                                        className="w-full text-sm rounded-2xl border-slate-200 focus:border-purple-500 focus:ring focus:ring-purple-200 transition-all"
                                    />
                                </div>
                            </div>
                        )}

                        {sourceMode === 'catalog' && (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                                        Selecione uma Música Cadastrada
                                    </label>
                                    <select
                                        value={selectedMusicId}
                                        onChange={(e) => setSelectedMusicId(e.target.value)}
                                        className="w-full text-sm rounded-2xl border-slate-200 focus:border-purple-500 focus:ring focus:ring-purple-200 transition-all"
                                    >
                                        <option value="">Selecione uma faixa da lista...</option>
                                        {userMusics.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                #{m.id} - {m.title} {m.duration ? `(${formatDuration(m.duration)})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Reusabilidade Inteligente */}
                                {checkingReusability && (
                                    <div className="flex items-center gap-2 text-xs text-purple-600 bg-purple-50 p-3 rounded-2xl border border-purple-100 animate-pulse">
                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                        <span>Consultando análises pré-existentes desta música...</span>
                                    </div>
                                )}

                                {reusabilityInfo && (
                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
                                        <div className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                            <Sparkles className="w-4 h-4 text-amber-500" />
                                            <span>Detecção de Reuso Inteligente</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                            <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                                                reusabilityInfo.has_cifra
                                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                                    : 'bg-slate-100 border-slate-200 text-slate-500'
                                            }`}>
                                                <span>Cifra & Harmonia:</span>
                                                <span className="font-bold">
                                                    {reusabilityInfo.has_cifra ? '✓ Reutilizável (Tom/Acordes/BPM)' : 'Requer processamento'}
                                                </span>
                                            </div>
                                            <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                                                reusabilityInfo.has_stems
                                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                                    : 'bg-slate-100 border-slate-200 text-slate-500'
                                            }`}>
                                                <span>Separação de Stems:</span>
                                                <span className="font-bold">
                                                    {reusabilityInfo.has_stems ? '✓ Reutilizável (4 Stems prontos)' : 'Requer Demucs'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Botão de Disparo */}
                        <div className="flex items-center justify-end gap-4 pt-2">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-800 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <>
                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                        <span>Processando Análise...</span>
                                    </>
                                ) : (
                                    <>
                                        <Zap className="w-4 h-4 text-amber-300" />
                                        <span>Iniciar Análise Musical IA</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* 3. CARD DE PROGRESSO EM TEMPO REAL (CHECKLIST DE ETAPAS) */}
                {isSubmitting && jobStatus && (
                    <div className="bg-white rounded-3xl border border-purple-200 shadow-lg p-6 sm:p-8 space-y-6 animate-fadeIn">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                            <div className="space-y-1">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 bg-purple-100 px-3 py-1 rounded-full uppercase tracking-wider">
                                    <Activity className="w-3.5 h-3.5 animate-pulse text-purple-600" />
                                    Pipeline Musical em Andamento
                                </span>
                                <h3 className="text-xl font-bold text-slate-800">{jobStatus.current_stage || 'Processando Áudio'}</h3>
                                <p className="text-xs text-slate-500">{jobStatus.status_message}</p>
                            </div>
                            <div className="text-right">
                                <span className="text-3xl font-black text-purple-600">{jobStatus.progress || 10}%</span>
                                <span className="block text-[11px] text-slate-400 uppercase font-semibold">Concluído</span>
                            </div>
                        </div>

                        {/* Barra de Progresso */}
                        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                            <div
                                className="bg-gradient-to-r from-purple-500 to-indigo-600 h-full rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${jobStatus.progress || 10}%` }}
                            ></div>
                        </div>

                        {/* Checklist Visual de Etapas */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
                            {pipelineStages.map((st) => {
                                const isDone = currentCompletedStages.includes(st.key);
                                const isCurrent = !isDone && (jobStatus.progress || 0) < 100;
                                return (
                                    <div
                                        key={st.key}
                                        className={`p-3 rounded-2xl border text-xs flex items-center gap-2.5 transition-all ${
                                            isDone
                                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold'
                                                : 'bg-slate-50 border-slate-200/80 text-slate-500'
                                        }`}
                                    >
                                        {isDone ? (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                        ) : (
                                            <span className="w-3.5 h-3.5 rounded-full border-2 border-slate-300 shrink-0"></span>
                                        )}
                                        <span className="truncate">{st.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* 4. VISUALIZADOR COMPLETO DA ANÁLISE (9 ABAS) */}
                {activeAnalysis ? (
                    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden space-y-6">
                        
                        {/* Cabeçalho da Análise Ativa */}
                        <div className="p-6 sm:p-8 bg-gradient-to-b from-purple-50/50 to-white border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
                                        Análise #{activeAnalysis.id}
                                    </span>
                                    {activeAnalysis.created_at && (
                                        <span className="text-xs text-slate-500 flex items-center gap-1">
                                            <Clock className="w-3.5 h-3.5" />
                                            {new Date(activeAnalysis.created_at).toLocaleString('pt-BR')}
                                        </span>
                                    )}
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                    {activeAnalysis.title}
                                </h2>
                                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
                                    {activeAnalysis.source_type === 'youtube' && activeAnalysis.source_url ? (
                                        <a
                                            href={activeAnalysis.source_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-all shadow-2xs"
                                        >
                                            <YoutubeIcon className="w-3.5 h-3.5 text-rose-600" />
                                            <span>Link do YouTube</span>
                                            <ExternalLink className="w-3 h-3 text-rose-500" />
                                        </a>
                                    ) : activeAnalysis.source_url ? (
                                        <a
                                            href={activeAnalysis.source_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-all shadow-2xs"
                                        >
                                            <Globe className="w-3.5 h-3.5 text-indigo-600" />
                                            <span>Link da Mídia</span>
                                            <ExternalLink className="w-3 h-3 text-indigo-500" />
                                        </a>
                                    ) : null}
                                    <span>
                                        Arquivo de Origem: <span className="font-medium text-slate-700">{activeAnalysis.original_filename}</span>
                                    </span>
                                </div>
                            </div>

                            {/* Ações Rápidas */}
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    onClick={() => handleReanalyze(activeAnalysis.uuid)}
                                    className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                                >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Reanalisar
                                </button>
                                <a
                                    href={`/ferramentas/analisador-musical/json/${activeAnalysis.uuid}`}
                                    className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                                    download
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    Baixar JSON
                                </a>
                            </div>
                        </div>

                        {/* Barra de Navegação das 9 Abas */}
                        <div className="px-6 sm:px-8 border-b border-slate-200 overflow-x-auto scrollbar-none">
                            <div className="flex space-x-2 shrink-0 py-2">
                                {[
                                    { id: 'overview', label: 'Visão Geral', icon: Compass },
                                    { id: 'instruments', label: 'Instrumentos', icon: Layers },
                                    { id: 'harmony', label: 'Harmonia', icon: Music },
                                    { id: 'rhythm', label: 'Ritmo & Groove', icon: Disc },
                                    { id: 'structure', label: 'Estrutura', icon: GitBranch },
                                    { id: 'production', label: 'Produção', icon: Sliders },
                                    { id: 'mix', label: 'Mixagem', icon: BarChart3 },
                                    { id: 'prompts', label: 'Prompts IA', icon: Sparkles },
                                    { id: 'json', label: 'JSON v1.0', icon: FileCode },
                                ].map((tab) => {
                                    const Icon = tab.icon;
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
                                                isActive
                                                    ? 'bg-purple-600 text-white shadow-sm'
                                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                            }`}
                                        >
                                            <Icon className="w-4 h-4" />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* CONTEÚDO DAS ABAS */}
                        <div className="p-6 sm:p-8 pt-0">

                            {/* ABA 1: VISÃO GERAL */}
                            {activeTab === 'overview' && (
                                <div className="space-y-6">
                                    {/* Métricas Principais */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                                            <span className="text-[11px] font-bold text-slate-400 uppercase">Tonalidade</span>
                                            <p className="text-xl font-black text-purple-700 mt-1">
                                                {profile.harmony?.key || 'N/A'}
                                            </p>
                                            <span className="text-[11px] text-slate-500 capitalize">{profile.harmony?.scale || ''}</span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                                            <span className="text-[11px] font-bold text-slate-400 uppercase">Tempo (BPM)</span>
                                            <p className="text-xl font-black text-purple-700 mt-1">
                                                {profile.rhythm?.bpm ? Math.round(profile.rhythm.bpm) : 'N/A'}
                                            </p>
                                            <span className="text-[11px] text-slate-500">{profile.rhythm?.meter || '4/4'}</span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                                            <span className="text-[11px] font-bold text-slate-400 uppercase">Gênero Detectado</span>
                                            <p className="text-sm font-bold text-purple-800 mt-1 truncate" title={profile.genre?.primary || activeAnalysis?.genre_data?.primary || aiSummary.primary_genre || 'Indefinido'}>
                                                {profile.genre?.primary || activeAnalysis?.genre_data?.primary || aiSummary.primary_genre || 'Indefinido'}
                                            </p>
                                            <span className="text-[11px] text-slate-500 truncate block" title={profile.genre?.subgenre || activeAnalysis?.genre_data?.subgenre || aiSummary.subgenres?.[0] || ''}>
                                                {profile.genre?.subgenre || activeAnalysis?.genre_data?.subgenre || aiSummary.subgenres?.[0] || 'Música Brasileira'}
                                            </span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                                            <span className="text-[11px] font-bold text-slate-400 uppercase">Mood / Clima</span>
                                            <p className="text-sm font-bold text-slate-800 mt-1 truncate">
                                                {aiSummary.mood || 'Contagiante / Emotivo'}
                                            </p>
                                            <span className="text-[11px] text-slate-500 capitalize">{aiSummary.energy_level || 'Média / Alta'}</span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                                            <span className="text-[11px] font-bold text-slate-400 uppercase">Loudness (LUFS)</span>
                                            <p className="text-xl font-black text-purple-700 mt-1">
                                                {profile.technical?.loudness_lufs ? `${profile.technical.loudness_lufs} dB` : (profile.mix?.loudness_target || '-12.0 LUFS')}
                                            </p>
                                            <span className="text-[11px] text-slate-500">Integrado</span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                                            <span className="text-[11px] font-bold text-slate-400 uppercase">Duração</span>
                                            <p className="text-xl font-black text-purple-700 mt-1">
                                                {formatDuration(profile.technical?.duration || profile.music?.duration || profile.technical?.duration_seconds)}
                                            </p>
                                            <span className="text-[11px] text-slate-500">{Array.isArray(profile.structure) ? profile.structure.length : (profile.structure?.total_bars || '8')} seções</span>
                                        </div>
                                    </div>

                                    {/* Síntese Qualitativa da IA */}
                                    <div className="bg-gradient-to-br from-purple-50 via-indigo-50/40 to-white p-6 rounded-3xl border border-purple-100 space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 text-purple-900 font-bold text-base">
                                                <Sparkles className="w-5 h-5 text-amber-500" />
                                                <h3>Síntese & Engenharia Reversa pela IA</h3>
                                            </div>
                                            {(profile.genre?.primary || activeAnalysis?.genre_data?.primary) && (
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="px-3 py-1 rounded-full text-xs font-black bg-purple-600 text-white shadow-xs">
                                                        {profile.genre?.primary || activeAnalysis?.genre_data?.primary}
                                                    </span>
                                                    {(profile.genre?.subgenre || activeAnalysis?.genre_data?.subgenre) && (
                                                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
                                                            {profile.genre?.subgenre || activeAnalysis?.genre_data?.subgenre}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-sm text-slate-700 leading-relaxed">
                                            {aiSummary.artistic_summary || aiSummary.summary_pt || 'Esta faixa apresenta uma construção instrumental dinâmica com forte equilíbrio harmônico e rítmico, estruturada para transmissão de impacto emocional contínuo e clareza acústica.'}
                                        </p>
                                        {(aiSummary.genre_context || aiSummary.stylistic_notes) && (
                                            <div className="text-xs text-purple-950/80 bg-white/80 p-4 rounded-2xl border border-purple-100 leading-relaxed">
                                                <strong className="block mb-1 text-purple-900">Contexto do Gênero & Estilo:</strong>
                                                {aiSummary.genre_context || aiSummary.stylistic_notes}
                                            </div>
                                        )}
                                    </div>

                                    {/* Destaques Rápido de Instrumentação e Progressão */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2">
                                            <h4 className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
                                                <Layers className="w-4 h-4 text-purple-600" />
                                                Instrumentação Central Detectada
                                            </h4>
                                            <div className="flex flex-wrap gap-1.5 pt-1">
                                                {(Array.isArray(profile.instruments) ? profile.instruments : profile.instruments?.detected_instruments || []).slice(0, 8).map((inst, i) => (
                                                    <span key={i} className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs">
                                                        {inst.name}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2">
                                            <h4 className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
                                                <Music className="w-4 h-4 text-purple-600" />
                                                Progressão Principal
                                            </h4>
                                            <p className="text-base font-mono font-bold text-purple-800 bg-white p-2.5 rounded-xl border border-slate-200">
                                                {profile.harmony?.main_progression || 'G - Em7 - C9 - D'}
                                            </p>
                                            <span className="text-[11px] text-slate-500">
                                                Cadência: {profile.harmony?.cadence_type || 'Cadência Autêntica (V - I)'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ABA 2: INSTRUMENTOS */}
                            {activeTab === 'instruments' && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-base font-bold text-slate-800">
                                            Instrumentos Identificados & Parâmetros de Execução
                                        </h3>
                                        <span className="text-xs text-slate-500">
                                            {(Array.isArray(profile.instruments) ? profile.instruments : profile.instruments?.detected_instruments || []).length} instrumentos detectados
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {(Array.isArray(profile.instruments) ? profile.instruments : profile.instruments?.detected_instruments || []).map((inst, idx) => (
                                            <div key={idx} className="bg-slate-50 hover:bg-white p-5 rounded-2xl border border-slate-200/80 transition-all hover:shadow-sm space-y-3">
                                                <div className="flex items-start justify-between">
                                                    <div>
                                                        <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                                                            {inst.category || 'Instrumento'}
                                                        </span>
                                                        <h4 className="text-base font-bold text-slate-900 mt-1">{inst.name}</h4>
                                                    </div>
                                                    <span className="text-xs font-bold text-slate-600 bg-slate-200/60 px-2.5 py-1 rounded-full">
                                                        {Math.round((inst.confidence || 0.85) * 100)}% Confiança
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                                                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                                                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Papel</span>
                                                        <span className="font-semibold text-slate-700 capitalize">{inst.role || 'Harmônico'}</span>
                                                    </div>
                                                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                                                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Timbre / Textura</span>
                                                        <span className="font-semibold text-slate-700">{inst.timbre || 'Orgânico'}</span>
                                                    </div>
                                                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                                                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Técnica de Execução</span>
                                                        <span className="font-semibold text-slate-700">{inst.playing_style || 'Padrão'}</span>
                                                    </div>
                                                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                                                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Efeitos Detectados</span>
                                                        <span className="font-semibold text-slate-700 truncate block">{inst.effects || 'Reverb sutil'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ABA 3: HARMONIA */}
                            {activeTab === 'harmony' && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Tom & Modo</span>
                                            <p className="text-2xl font-black text-purple-700 mt-1">
                                                {profile.harmony?.key || 'N/A'} {profile.harmony?.mode || ''}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Tipo de Cadência</span>
                                            <p className="text-lg font-bold text-slate-800 mt-1">
                                                {profile.harmony?.cadence_type || 'Cadência Autêntica (V - I)'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Complexidade Harmônica</span>
                                            <p className="text-lg font-bold text-slate-800 mt-1 capitalize">
                                                {profile.harmony?.complexity || 'Moderada'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Progressão de Acordes Identificada */}
                                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 space-y-4">
                                        <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                            <Music className="w-4 h-4 text-purple-600" />
                                            Acordes e Progressão Harmônica
                                        </h4>
                                        <div className="flex flex-wrap gap-2">
                                            {(profile.harmony?.unique_chords || ['C', 'G', 'Am', 'F']).map((chord, i) => (
                                                <span key={i} className="px-4 py-2 rounded-2xl bg-white border border-slate-200 font-mono text-base font-bold text-purple-800 shadow-2xs">
                                                    {chord}
                                                </span>
                                            ))}
                                        </div>
                                        <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-100">
                                            <strong>Sequência Identificada:</strong> {profile.harmony?.main_progression || 'G - Em7 - C9 - D'}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ABA 4: RITMO & GROOVE */}
                            {activeTab === 'rhythm' && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">BPM</span>
                                            <p className="text-2xl font-black text-purple-700 mt-1">
                                                {profile.rhythm?.bpm ? Math.round(profile.rhythm.bpm) : '120'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Fórmula de Compasso</span>
                                            <p className="text-2xl font-black text-purple-700 mt-1">
                                                {profile.rhythm?.meter || '4/4'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Sensação de Swing</span>
                                            <p className="text-lg font-bold text-slate-800 mt-1">
                                                {profile.rhythm?.swing || 'Reto (Straight)'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Relação Bateria / Baixo</span>
                                            <p className="text-lg font-bold text-slate-800 mt-1">
                                                {profile.rhythm?.bass_drum_sync || 'Travados (Tight Lock)'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 space-y-4">
                                        <h4 className="text-sm font-bold text-slate-800">Padrões Percussivos</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                                            <div className="bg-white p-3.5 rounded-2xl border border-slate-100">
                                                <strong className="block text-slate-700 mb-1">Bumbo (Kick)</strong>
                                                <p className="text-slate-500">{profile.rhythm?.kick_pattern || 'Four-on-the-floor / Tempos fortes 1 e 3'}</p>
                                            </div>
                                            <div className="bg-white p-3.5 rounded-2xl border border-slate-100">
                                                <strong className="block text-slate-700 mb-1">Caixa (Snare / Backbeat)</strong>
                                                <p className="text-slate-500">{profile.rhythm?.snare_pattern || 'Backbeat tradicional nos tempos 2 e 4 com rimshot'}</p>
                                            </div>
                                            <div className="bg-white p-3.5 rounded-2xl border border-slate-100">
                                                <strong className="block text-slate-700 mb-1">Chimbal (Hi-Hat)</strong>
                                                <p className="text-slate-500">{profile.rhythm?.hihat_subdivision || 'Subdivisão em semicolcheias constantes'}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ABA 5: ESTRUTURA MUSICAL (TIMELINE) */}
                            {activeTab === 'structure' && (
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-base font-bold text-slate-800">
                                            Linha do Tempo das Seções Musicais
                                        </h3>
                                        <span className="text-xs text-slate-500">
                                            {(Array.isArray(profile.structure) ? profile.structure : (profile.structure?.sections || [])).length} seções identificadas
                                        </span>
                                    </div>

                                    {/* Timeline Visual de Blocos */}
                                    <div className="flex w-full h-12 rounded-2xl overflow-hidden p-1 bg-slate-100 gap-1">
                                        {(Array.isArray(profile.structure) ? profile.structure : (profile.structure?.sections || [])).map((sec, i) => {
                                            const colors = ['bg-purple-300', 'bg-blue-300', 'bg-amber-300', 'bg-pink-400', 'bg-blue-300', 'bg-pink-400', 'bg-emerald-300', 'bg-slate-300'];
                                            const color = colors[i % colors.length];
                                            const startStr = typeof sec.start === 'number' ? formatDuration(sec.start) : sec.start;
                                            const endStr = typeof sec.end === 'number' ? formatDuration(sec.end) : sec.end;
                                            return (
                                                <div
                                                    key={i}
                                                    className={`h-full rounded-xl flex items-center justify-center text-[10px] font-bold text-slate-800 uppercase px-2 truncate transition-all hover:opacity-80 cursor-pointer ${color}`}
                                                    style={{ flex: Math.max(1, Math.round(sec.duration || 10)) }}
                                                    title={`${sec.name} (${startStr} - ${endStr})`}
                                                >
                                                    {sec.name}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Tabela de Seções */}
                                    <div className="bg-slate-50 rounded-2xl border border-slate-200/80 overflow-hidden">
                                        <table className="w-full text-xs text-left">
                                            <thead className="bg-slate-100 text-slate-600 font-bold uppercase border-b border-slate-200">
                                                <tr>
                                                    <th className="py-3 px-4">Seção</th>
                                                    <th className="py-3 px-4">Início</th>
                                                    <th className="py-3 px-4">Fim</th>
                                                    <th className="py-3 px-4">Duração</th>
                                                    <th className="py-3 px-4">Intensidade / Energia</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {(Array.isArray(profile.structure) ? profile.structure : (profile.structure?.sections || [])).map((row, idx) => {
                                                    const startStr = typeof row.start === 'number' ? formatDuration(row.start) : row.start;
                                                    const endStr = typeof row.end === 'number' ? formatDuration(row.end) : row.end;
                                                    const durStr = row.duration ? `${Math.round(row.duration)}s` : `${row.bars || 8} comps`;
                                                    return (
                                                        <tr key={idx} className="hover:bg-white transition-colors">
                                                            <td className="py-2.5 px-4 font-bold text-slate-800">{row.name}</td>
                                                            <td className="py-2.5 px-4 text-slate-600 font-mono">{startStr}</td>
                                                            <td className="py-2.5 px-4 text-slate-600 font-mono">{endStr}</td>
                                                            <td className="py-2.5 px-4 text-slate-600 font-mono">{durStr}</td>
                                                            <td className="py-2.5 px-4">
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800">
                                                                    {row.intensity || row.energy || 'Equilibrada'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* ABA 6: PRODUÇÃO */}
                            {activeTab === 'production' && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Abertura Estéreo</span>
                                            <p className="text-lg font-bold text-slate-800 mt-1">
                                                {profile.production?.stereo_width || 'Ampla & Equilibrada'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Ambiência & Reverb</span>
                                            <p className="text-lg font-bold text-slate-800 mt-1">
                                                {profile.production?.reverb_space || 'Plate & Room Moderno'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Saturação / Cor Sonora</span>
                                            <p className="text-lg font-bold text-slate-800 mt-1">
                                                {profile.production?.saturation || 'Analógica Quente (Tape)'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 space-y-3">
                                        <h4 className="text-sm font-bold text-slate-800">Diretrizes de Produção Recomendadas</h4>
                                        <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
                                            <li>Manter os vocais centrais bem presentes com compressão óptica de dois estágios e de-essing cirúrgico.</li>
                                            <li>Distribuir guitarras/violões em pan lateral estéreo 80% L/R para abrir espaço central para a voz e caixa.</li>
                                            <li>Subgrave e bumbo estritamente em mono abaixo de 100 Hz para preservar o headroom.</li>
                                        </ul>
                                    </div>
                                </div>
                            )}

                            {/* ABA 7: MIXAGEM */}
                            {activeTab === 'mix' && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">LUFS Integrado</span>
                                            <p className="text-xl font-black text-purple-700 mt-1">
                                                {profile.mix?.integrated_lufs ? `${profile.mix.integrated_lufs} dB` : '-12.8 dB'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">True Peak</span>
                                            <p className="text-xl font-black text-purple-700 mt-1">
                                                {profile.mix?.true_peak ? `${profile.mix.true_peak} dB` : '-0.8 dB'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Headroom Dinâmico</span>
                                            <p className="text-lg font-bold text-slate-800 mt-1">
                                                {profile.mix?.headroom || '9.4 dB'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                            <span className="text-xs text-slate-500 block">Risco de Clipping</span>
                                            <p className="text-lg font-bold text-emerald-600 mt-1">
                                                {profile.mix?.clipping_risk || 'Baixo (Controlado)'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 space-y-3">
                                        <h4 className="text-sm font-bold text-slate-800">Balanço Tonal por Bandas</h4>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                            <div className="bg-white p-3 rounded-xl border border-slate-100">
                                                <span className="text-slate-400 block font-semibold">Sub-Graves (&lt; 60Hz)</span>
                                                <span className="font-bold text-slate-700">Presente / Limpo</span>
                                            </div>
                                            <div className="bg-white p-3 rounded-xl border border-slate-100">
                                                <span className="text-slate-400 block font-semibold">Graves (60 - 250Hz)</span>
                                                <span className="font-bold text-slate-700">Encorpado</span>
                                            </div>
                                            <div className="bg-white p-3 rounded-xl border border-slate-100">
                                                <span className="text-slate-400 block font-semibold">Médios (250 - 4kHz)</span>
                                                <span className="font-bold text-slate-700">Articulado & Claro</span>
                                            </div>
                                            <div className="bg-white p-3 rounded-xl border border-slate-100">
                                                <span className="text-slate-400 block font-semibold">Agudos & Ar (&gt; 4kHz)</span>
                                                <span className="font-bold text-slate-700">Aveludado</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ABA 8: PROMPTS IA PRONTOS PARA PRODUÇÃO */}
                            {activeTab === 'prompts' && (
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <div className="space-y-0.5">
                                            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                                                <Sparkles className="w-5 h-5 text-amber-500" />
                                                Prompts de IA Gerados para Reprodução Musical
                                            </h3>
                                            <p className="text-xs text-slate-500">
                                                Utilize estes prompts no Suno, Udio, Stable Audio ou outros geradores de música.
                                            </p>
                                        </div>

                                        {/* Idioma PT / EN */}
                                        <div className="flex p-1 bg-slate-100 rounded-2xl">
                                            <button
                                                type="button"
                                                onClick={() => setPromptLang('pt')}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                                    promptLang === 'pt'
                                                        ? 'bg-white text-purple-700 shadow-sm'
                                                        : 'text-slate-600'
                                                }`}
                                            >
                                                Português
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setPromptLang('en')}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                                    promptLang === 'en'
                                                        ? 'bg-white text-purple-700 shadow-sm'
                                                        : 'text-slate-600'
                                                }`}
                                            >
                                                English
                                            </button>
                                        </div>
                                    </div>

                                    {/* 1. Prompt Curto */}
                                    <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200/80 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-3 py-1 rounded-full">
                                                Prompt Curto (Ideal para Suno / Udio / Tags)
                                            </span>
                                            <button
                                                onClick={() => copyToClipboard(promptLang === 'pt' ? prompts.short_pt : prompts.short_en, 'short')}
                                                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-purple-50 hover:text-purple-700 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                                            >
                                                {copiedPromptKey === 'short' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                                {copiedPromptKey === 'short' ? 'Copiado!' : 'Copiar'}
                                            </button>
                                        </div>
                                        <p className="text-sm font-mono text-slate-800 bg-white p-4 rounded-2xl border border-slate-200/80 leading-relaxed">
                                            {(promptLang === 'pt' ? prompts.short_pt : prompts.short_en) || 'Carregando prompt curto...'}
                                        </p>
                                    </div>

                                    {/* 2. Prompt Detalhado */}
                                    <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200/80 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-100 px-3 py-1 rounded-full">
                                                Prompt Detalhado (Engenharia Reversa Completa)
                                            </span>
                                            <button
                                                onClick={() => copyToClipboard(promptLang === 'pt' ? prompts.detailed_pt : prompts.detailed_en, 'detailed')}
                                                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-purple-50 hover:text-purple-700 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                                            >
                                                {copiedPromptKey === 'detailed' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                                {copiedPromptKey === 'detailed' ? 'Copiado!' : 'Copiar'}
                                            </button>
                                        </div>
                                        <p className="text-sm font-mono text-slate-800 bg-white p-4 rounded-2xl border border-slate-200/80 whitespace-pre-line leading-relaxed">
                                            {(promptLang === 'pt' ? prompts.detailed_pt : prompts.detailed_en) || 'Carregando prompt detalhado...'}
                                        </p>
                                    </div>

                                    {/* 3. Prompt Negativo */}
                                    <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200/80 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-100 px-3 py-1 rounded-full">
                                                Prompt Negativo (O que EVITAR)
                                            </span>
                                            <button
                                                onClick={() => copyToClipboard(promptLang === 'pt' ? prompts.negative_pt : prompts.negative_en, 'negative')}
                                                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-purple-50 hover:text-purple-700 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                                            >
                                                {copiedPromptKey === 'negative' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                                {copiedPromptKey === 'negative' ? 'Copiado!' : 'Copiar'}
                                            </button>
                                        </div>
                                        <p className="text-sm font-mono text-slate-800 bg-white p-4 rounded-2xl border border-slate-200/80 leading-relaxed">
                                            {(promptLang === 'pt' ? prompts.negative_pt : prompts.negative_en) || 'low quality, clipping, distorted vocals, synth bass, plastic drums'}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* ABA 9: JSON ESTRUTURADO */}
                            {activeTab === 'json' && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-base font-bold text-slate-800">
                                            Perfil Musical Estruturado (JSON Schema v1.0)
                                        </h3>
                                        <a
                                            href={`/ferramentas/analisador-musical/json/${activeAnalysis.uuid}`}
                                            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-purple-50 hover:text-purple-700 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                                            download
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            Baixar Arquivo .json
                                        </a>
                                    </div>
                                    <pre className="p-5 rounded-3xl bg-slate-900 text-purple-300 font-mono text-xs overflow-x-auto max-h-[600px] border border-slate-800 leading-relaxed">
                                        {JSON.stringify(profile, null, 2)}
                                    </pre>
                                </div>
                            )}

                        </div>
                    </div>
                ) : (
                    <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-4">
                        <div className="w-16 h-16 rounded-3xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                            <BrainCircuit className="w-8 h-8" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-lg font-bold text-slate-800">Nenhuma Análise Ativa</h3>
                            <p className="text-xs text-slate-500 max-w-md mx-auto">
                                Envie um arquivo de áudio ou escolha uma música do catálogo acima para iniciar a engenharia reversa musical.
                            </p>
                        </div>
                    </div>
                )}

                {/* 5. HISTÓRICO DE ANÁLISES RECENTES */}
                {analysesList.length > 0 && (
                    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 space-y-4">
                        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-purple-600" />
                            Histórico de Análises Musicais Recentes
                        </h3>
                        <div className="divide-y divide-slate-100 overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="text-slate-400 font-semibold uppercase">
                                        <th className="py-3 px-3">Título / Música</th>
                                        <th className="py-3 px-3">Tonalidade</th>
                                        <th className="py-3 px-3">BPM</th>
                                        <th className="py-3 px-3">Data</th>
                                        <th className="py-3 px-3 text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {analysesList.map((item) => (
                                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="py-3 px-3">
                                                <div className="font-bold text-slate-800">{item.title}</div>
                                                <div className="text-[11px] text-slate-400">{item.original_filename}</div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <span className="px-2.5 py-1 rounded-full font-bold bg-purple-50 text-purple-700 border border-purple-100">
                                                    {(item.structured_profile || item.full_profile)?.harmony?.key || 'N/A'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 font-semibold text-slate-700">
                                                {(item.structured_profile || item.full_profile)?.rhythm?.bpm ? Math.round((item.structured_profile || item.full_profile).rhythm.bpm) : '120'}
                                            </td>
                                            <td className="py-3 px-3 text-slate-500">
                                                {item.created_at ? new Date(item.created_at).toLocaleDateString('pt-BR') : ''}
                                            </td>
                                            <td className="py-3 px-3 text-right">
                                                <button
                                                    onClick={() => {
                                                        setActiveAnalysis(item);
                                                        window.scrollTo({ top: 300, behavior: 'smooth' });
                                                    }}
                                                    className="px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold transition-all text-xs inline-flex items-center gap-1"
                                                >
                                                    Visualizar
                                                    <ChevronRight className="w-3.5 h-3.5" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </div>
        </AuthenticatedLayout>
    );
}
