import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { usePage } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function VideoQueueMonitoringModal({
    isOpen,
    onClose,
    onQueueUpdated = null,
    onActiveQueueCountChange = null,
    isAdmin = null,
}) {
    const pageProps = usePage()?.props || {};
    const pageUser = pageProps.auth?.user || pageProps.user;
    const pageActiveRole = pageProps.auth?.activeRole || pageProps.activeRole;

    const userIsAdmin = isAdmin !== null
        ? Boolean(isAdmin)
        : Boolean(
            pageProps.isAdmin ||
            ['admin', 'super-admin'].includes(pageActiveRole) ||
            pageUser?.is_admin ||
            ['admin', 'super-admin'].includes(pageUser?.role) ||
            pageUser?.roles?.some(r => ['admin', 'super-admin'].includes(r?.slug || r?.name))
        );

    const [serverIsAdmin, setServerIsAdmin] = useState(null);
    const effectiveIsAdmin = serverIsAdmin !== null ? serverIsAdmin : userIsAdmin;

    const [jobs, setJobs] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0,
    });
    const [globalActiveQueueCount, setGlobalActiveQueueCount] = useState(0);
    const [activeProcessingJob, setActiveProcessingJob] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState('all');

    // Filtro por nome da música (também aceita formato ou #ID)
    const [trackSearch, setTrackSearch] = useState('');
    const [debouncedTrackSearch, setDebouncedTrackSearch] = useState('');

    // Filtro por compositor (autocomplete e/ou texto parcial a partir de 3 caracteres)
    const [composerSearch, setComposerSearch] = useState('');
    const [debouncedComposerSearch, setDebouncedComposerSearch] = useState('');
    const [selectedComposer, setSelectedComposer] = useState(null);
    const [composerResults, setComposerResults] = useState([]);
    const [isSearchingComposers, setIsSearchingComposers] = useState(false);
    const [showComposerDropdown, setShowComposerDropdown] = useState(false);
    const [composerSelectedIndex, setComposerSelectedIndex] = useState(-1);

    const [retryingJobId, setRetryingJobId] = useState(null);
    const [actionJobId, setActionJobId] = useState(null);
    const [isCancellingAll, setIsCancellingAll] = useState(false);
    const [expandedErrorId, setExpandedErrorId] = useState(null);
    const [workerLastContact, setWorkerLastContact] = useState(null);
    const [isDev, setIsDev] = useState(false);
    const [isWorkerStarting, setIsWorkerStarting] = useState(false);

    const pollingTimerRef = useRef(null);
    const latestQueueRequestIdRef = useRef(0);
    const composerDropdownRef = useRef(null);
    const composerItemRefs = useRef([]);
    const composerInputRef = useRef(null);
    const onActiveQueueCountChangeRef = useRef(onActiveQueueCountChange);

    useEffect(() => {
        onActiveQueueCountChangeRef.current = onActiveQueueCountChange;
    }, [onActiveQueueCountChange]);

    // Debounce do filtro por nome da música
    useEffect(() => {
        const trimmed = trackSearch.trim();
        if (trimmed === '') {
            setDebouncedTrackSearch('');
            return;
        }
        const timer = setTimeout(() => {
            setDebouncedTrackSearch(trimmed);
        }, 300);
        return () => clearTimeout(timer);
    }, [trackSearch]);

    // Debounce do filtro parcial por compositor (somente a partir de 3 caracteres)
    useEffect(() => {
        if (selectedComposer) {
            setDebouncedComposerSearch('');
            return;
        }
        const trimmed = composerSearch.trim();
        if (trimmed.length < 3) {
            setDebouncedComposerSearch('');
            return;
        }
        const timer = setTimeout(() => {
            setDebouncedComposerSearch(trimmed);
        }, 300);
        return () => clearTimeout(timer);
    }, [composerSearch, selectedComposer]);

    // Autocomplete de compositores na plataforma a partir de 3 caracteres
    useEffect(() => {
        if (!isOpen || selectedComposer) {
            setComposerResults([]);
            setIsSearchingComposers(false);
            return;
        }

        const query = composerSearch.trim();
        if (query.length < 3) {
            setComposerResults([]);
            setIsSearchingComposers(false);
            return;
        }

        let cancelled = false;
        setIsSearchingComposers(true);

        const timer = setTimeout(() => {
            axios.get('/api/users/search', { params: { q: query } })
                .then((res) => {
                    if (cancelled) return;
                    const users = Array.isArray(res.data) ? res.data : [];
                    const normalizedQ = query.toLowerCase();
                    const matchesPromoter = effectiveIsAdmin && 'promoter'.includes(normalizedQ);
                    const nextResults = matchesPromoter
                        ? [
                            {
                                id: 'promoter',
                                name: 'Promoter (Sem Fotos/URLs)',
                                nome_artistico: 'Promoter (Sem Fotos/URLs)',
                                email: 'Vídeos promocionais sem fotos/URLs',
                                isPromoter: true,
                            },
                            ...users,
                        ]
                        : users;
                    setComposerResults(nextResults);
                })
                .catch((err) => {
                    if (cancelled) return;
                    console.error('[QueueMonitoring] Erro ao buscar compositores:', err);
                    setComposerResults([]);
                })
                .finally(() => {
                    if (!cancelled) {
                        setIsSearchingComposers(false);
                    }
                });
        }, 300);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [isOpen, composerSearch, selectedComposer]);

    // Resetar índice de navegação por teclado ao atualizar resultados
    useEffect(() => {
        setComposerSelectedIndex(-1);
    }, [composerResults]);

    // Auto-scroll para item selecionado pelo teclado no dropdown
    useEffect(() => {
        if (composerSelectedIndex >= 0 && composerItemRefs.current[composerSelectedIndex]) {
            composerItemRefs.current[composerSelectedIndex]?.scrollIntoView({
                block: 'nearest',
                behavior: 'smooth',
            });
        }
    }, [composerSelectedIndex]);

    // Fechar dropdown de compositores ao clicar fora
    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (e) => {
            if (composerDropdownRef.current && !composerDropdownRef.current.contains(e.target)) {
                setShowComposerDropdown(false);
                setComposerSelectedIndex(-1);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const showQueueToast = (icon, title) => {
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3500,
            timerProgressBar: true,
            background: '#0f172a',
            color: '#f8fafc',
        });
        Toast.fire({ icon, title });
    };

    const fetchQueueData = useCallback(async (showLoading = false) => {
        const requestId = ++latestQueueRequestIdRef.current;
        if (showLoading) setIsLoading(true);
        try {
            const params = {};
            if (activeFilter !== 'all') {
                params.status = activeFilter;
            }
            if (debouncedTrackSearch !== '') {
                params.track_search = debouncedTrackSearch;
            }
            if (selectedComposer) {
                params.composer_id = String(selectedComposer.id);
            } else if (debouncedComposerSearch.length >= 3) {
                params.composer_search = debouncedComposerSearch;
            }

            const res = await axios.get('/escritorio-virtual/topmidia/queue-monitoring', { params });
            if (requestId !== latestQueueRequestIdRef.current) return;

            if (res.data?.success) {
                setJobs(res.data.jobs || []);
                if (res.data.stats) {
                    setStats(res.data.stats);
                }

                const activeCount = typeof res.data.active_queue_count === 'number'
                    ? res.data.active_queue_count
                    : ((res.data.stats?.pending || 0) + (res.data.stats?.processing || 0));
                setGlobalActiveQueueCount(activeCount);
                if (onActiveQueueCountChangeRef.current) {
                    onActiveQueueCountChangeRef.current(activeCount);
                }

                if (res.data.active_processing_job !== undefined) {
                    setActiveProcessingJob(res.data.active_processing_job);
                }
                if (res.data.worker_last_contact !== undefined) {
                    setWorkerLastContact(res.data.worker_last_contact);
                }
                if (res.data.is_dev !== undefined) {
                    setIsDev(Boolean(res.data.is_dev));
                }
                if (res.data.is_admin !== undefined) {
                    setServerIsAdmin(Boolean(res.data.is_admin));
                }
            }
        } catch (err) {
            if (requestId !== latestQueueRequestIdRef.current) return;
            console.error('[QueueMonitoring] Falha ao carregar fila:', err);
        } finally {
            if (showLoading && requestId === latestQueueRequestIdRef.current) {
                setIsLoading(false);
            }
        }
    }, [activeFilter, debouncedTrackSearch, selectedComposer, debouncedComposerSearch]);

    useEffect(() => {
        if (!isOpen) {
            if (pollingTimerRef.current) clearInterval(pollingTimerRef.current);
            setShowComposerDropdown(false);
            return;
        }

        fetchQueueData(true);

        // Polling contínuo a cada 4 segundos respeitando os filtros ativos
        pollingTimerRef.current = setInterval(() => {
            fetchQueueData(false);
        }, 4000);

        return () => {
            if (pollingTimerRef.current) clearInterval(pollingTimerRef.current);
        };
    }, [isOpen, fetchQueueData]);

    const handleSelectComposer = (composer) => {
        setSelectedComposer(composer);
        setComposerSearch('');
        setDebouncedComposerSearch('');
        setComposerResults([]);
        setShowComposerDropdown(false);
        setComposerSelectedIndex(-1);
    };

    const handleClearComposer = () => {
        setSelectedComposer(null);
        setComposerSearch('');
        setDebouncedComposerSearch('');
        setComposerResults([]);
        setShowComposerDropdown(false);
        setComposerSelectedIndex(-1);
        setTimeout(() => {
            composerInputRef.current?.focus();
        }, 0);
    };

    const handleClearAllFilters = () => {
        setTrackSearch('');
        setDebouncedTrackSearch('');
        setComposerSearch('');
        setDebouncedComposerSearch('');
        setSelectedComposer(null);
        setComposerResults([]);
        setShowComposerDropdown(false);
        setComposerSelectedIndex(-1);
        setActiveFilter('all');
    };

    const handleComposerKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            if (!showComposerDropdown && composerResults.length > 0) {
                setShowComposerDropdown(true);
                setComposerSelectedIndex(0);
                e.preventDefault();
                return;
            }
            if (showComposerDropdown && composerResults.length > 0) {
                e.preventDefault();
                setComposerSelectedIndex((prev) => (prev < composerResults.length - 1 ? prev + 1 : 0));
            }
        } else if (e.key === 'ArrowUp') {
            if (showComposerDropdown && composerResults.length > 0) {
                e.preventDefault();
                setComposerSelectedIndex((prev) => (prev > 0 ? prev - 1 : composerResults.length - 1));
            }
        } else if (e.key === 'Enter') {
            if (showComposerDropdown && composerSelectedIndex >= 0 && composerResults[composerSelectedIndex]) {
                e.preventDefault();
                handleSelectComposer(composerResults[composerSelectedIndex]);
            } else {
                // Fecha o dropdown e aplica imediatamente o filtro textual parcial (>= 3 caracteres)
                setShowComposerDropdown(false);
                setComposerSelectedIndex(-1);
                const trimmed = composerSearch.trim();
                if (trimmed.length >= 3) {
                    setDebouncedComposerSearch(trimmed);
                }
            }
        } else if (e.key === 'Escape') {
            setShowComposerDropdown(false);
            setComposerSelectedIndex(-1);
        }
    };

    const handleRetryJob = async (jobId) => {
        setRetryingJobId(jobId);
        try {
            const res = await axios.post(`/escritorio-virtual/topmidia/retry-job/${jobId}`);
            if (res.data?.success) {
                await fetchQueueData(false);
                if (onQueueUpdated) onQueueUpdated();
            }
        } catch (err) {
            console.error('[QueueMonitoring] Erro ao retentar job:', err);
        } finally {
            setRetryingJobId(null);
        }
    };

    const handleCancelJob = async (job) => {
        const isProc = job.status === 'processing';
        const confirm = await Swal.fire({
            title: isProc ? 'Cancelar Renderização?' : 'Cancelar Vídeo na Fila?',
            text: isProc
                ? `A renderização de "${job.track_title}" (${job.format} • ${job.composer_name}) será interrompida imediatamente no servidor e no Worker Local Remotion.`
                : `Deseja remover "${job.track_title}" (${job.format} • ${job.composer_name}) da fila de renderização?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: isProc ? 'Sim, Interromper Agora' : 'Sim, Cancelar',
            cancelButtonText: 'Manter na Fila',
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#475569',
            background: '#0f172a',
            color: '#f8fafc',
            customClass: { popup: 'rounded-3xl border border-slate-700' },
        });

        if (!confirm.isConfirmed) return;

        setActionJobId(job.id);
        try {
            const res = await axios.post(`/escritorio-virtual/topmidia/cancel-job/${job.id}`);
            if (res.data?.success) {
                showQueueToast('success', res.data.message || 'Processamento cancelado!');
                await fetchQueueData(false);
                if (onQueueUpdated) onQueueUpdated();
            }
        } catch (err) {
            Swal.fire({
                title: 'Erro ao Cancelar',
                text: err.response?.data?.error || 'Não foi possível cancelar o processamento.',
                icon: 'error',
                background: '#0f172a',
                color: '#f8fafc',
                customClass: { popup: 'rounded-3xl border border-slate-700' },
            });
        } finally {
            setActionJobId(null);
        }
    };

    const handleCancelAllActive = async () => {
        const activeCount = globalActiveQueueCount;
        if (activeCount <= 0) return;

        const confirm = await Swal.fire({
            title: 'Cancelar Toda a Fila Ativa?',
            text: `Todos os ${activeCount} vídeo(s) na fila ou em renderização serão cancelados e o Worker Local Remotion interromperá o processamento atual imediatamente.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: `Sim, Cancelar ${activeCount} Vídeo(s)`,
            cancelButtonText: 'Voltar',
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#475569',
            background: '#0f172a',
            color: '#f8fafc',
            customClass: { popup: 'rounded-3xl border border-slate-700' },
        });

        if (!confirm.isConfirmed) return;

        setIsCancellingAll(true);
        try {
            const res = await axios.post('/escritorio-virtual/topmidia/cancel-active-jobs');
            if (res.data?.success) {
                showQueueToast('success', res.data.message || 'Fila ativa cancelada com sucesso!');
                await fetchQueueData(false);
                if (onQueueUpdated) onQueueUpdated();
            }
        } catch (err) {
            Swal.fire({
                title: 'Erro ao Cancelar Fila',
                text: err.response?.data?.error || 'Não foi possível cancelar os vídeos ativos.',
                icon: 'error',
                background: '#0f172a',
                color: '#f8fafc',
                customClass: { popup: 'rounded-3xl border border-slate-700' },
            });
        } finally {
            setIsCancellingAll(false);
        }
    };

    const handleDeleteJob = async (job) => {
        const isComp = job.status === 'completed';
        const targetName = job.composer_name || (job.composer_id === 'promoter' ? 'Promoter' : 'este compositor');
        const confirm = await Swal.fire({
            title: isComp ? 'Excluir Vídeo Gerado?' : 'Remover Registro da Fila?',
            text: isComp
                ? `O vídeo "${job.track_title}" (${job.format}) gerado para ${targetName} será excluído permanentemente do servidor. Os vídeos dos outros compositores permanecerão intactos.`
                : `Deseja remover este registro (#${job.id}) do histórico da fila?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: isComp ? 'Sim, Excluir Vídeo' : 'Sim, Remover',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#475569',
            background: '#0f172a',
            color: '#f8fafc',
            customClass: { popup: 'rounded-3xl border border-slate-700' },
        });

        if (!confirm.isConfirmed) return;

        setActionJobId(job.id);
        try {
            const res = await axios.delete(`/escritorio-virtual/topmidia/delete-job/${job.id}`);
            if (res.data?.success) {
                showQueueToast('success', res.data.message || 'Vídeo excluído com sucesso!');
                await fetchQueueData(false);
                if (onQueueUpdated) onQueueUpdated();
            }
        } catch (err) {
            Swal.fire({
                title: 'Erro ao Excluir',
                text: err.response?.data?.error || 'Não foi possível excluir o vídeo.',
                icon: 'error',
                background: '#0f172a',
                color: '#f8fafc',
                customClass: { popup: 'rounded-3xl border border-slate-700' },
            });
        } finally {
            setActionJobId(null);
        }
    };

    const handleStartWorker = async (action = 'start') => {
        setIsWorkerStarting(true);
        try {
            const res = await axios.post('/escritorio-virtual/topmidia/start-worker', { action });
            if (res.data?.success) {
                const Toast = Swal.mixin({
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3500,
                    timerProgressBar: true,
                });
                Toast.fire({
                    icon: 'success',
                    title: res.data.message || 'Worker local ativado com sucesso!',
                });
                await fetchQueueData(false);
            }
        } catch (err) {
            Swal.fire({
                title: 'Erro ao ativar worker',
                text: err.response?.data?.message || 'Falha ao iniciar o processo do worker local.',
                icon: 'error',
                customClass: { popup: 'rounded-3xl' }
            });
        } finally {
            setIsWorkerStarting(false);
        }
    };

    const handleDirectDownload = async (url, filename) => {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = blobUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(blobUrl);
            }, 10000);
        } catch (e) {
            window.open(url, '_blank');
        }
    };

    const getWorkerStatusInfo = () => {
        const activeJob = activeProcessingJob || jobs.find(j => j.status === 'processing');
        const isCurrentlyProcessing = Boolean(activeJob);

        if (!workerLastContact || !workerLastContact.timestamp) {
            if (isCurrentlyProcessing) {
                return {
                    isOnline: true,
                    label: 'Worker Renderizando',
                    subtext: activeJob ? `${activeJob.track_title} (${activeJob.format})` : 'Processando vídeo...',
                    color: 'emerald',
                };
            }
            return {
                isOnline: false,
                label: 'Worker Inativo',
                subtext: 'Nenhum contato recente registrado',
                color: 'rose',
            };
        }

        const contactDate = new Date(workerLastContact.timestamp);
        const diffSeconds = Math.max(0, Math.floor((Date.now() - contactDate.getTime()) / 1000));

        // Se o worker está renderizando, se há job com status 'processing' ou se o último contato foi recente
        if (workerLastContact.action === 'rendering' || isCurrentlyProcessing || diffSeconds <= 90) {
            let label = 'Worker Ativo (Online)';
            let subtext = diffSeconds < 5 ? 'Ativo agora mesmo' : `Último contato há ${diffSeconds}s`;

            if (workerLastContact.action === 'rendering' || isCurrentlyProcessing) {
                const percentText = (workerLastContact.progress !== undefined && workerLastContact.progress !== null)
                    ? ` (${workerLastContact.progress}%)` 
                    : '';
                label = `Worker Renderizando${percentText}`;
                subtext = activeJob 
                    ? `${activeJob.composer_name} • ${activeJob.format} (${activeJob.duration}s)` 
                    : 'Processando vídeo neste momento';
            }

            return {
                isOnline: true,
                label,
                subtext,
                color: 'emerald',
            };
        } else if (diffSeconds <= 300) {
            const mins = Math.floor(diffSeconds / 60);
            return {
                isOnline: false,
                label: 'Worker Ausente',
                subtext: `Último contato há ${mins} min`,
                color: 'amber',
            };
        } else {
            // Garante exibição no fuso horário de Brasília (America/Sao_Paulo)
            const timeStr = contactDate.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const dateStr = contactDate.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
            return {
                isOnline: false,
                label: 'Worker Inativo / Parado',
                subtext: `Último contato: ${dateStr} ${timeStr}`,
                color: 'rose',
            };
        }
    };

    if (!isOpen) return null;

    const filteredJobs = activeFilter === 'all' 
        ? jobs 
        : jobs.filter(j => j.status === activeFilter);

    const composerTrimmedLen = composerSearch.trim().length;
    const isComposerFilterActive = Boolean(selectedComposer) || debouncedComposerSearch.length >= 3;
    const hasTextOrComposerFilter = Boolean(debouncedTrackSearch) || isComposerFilterActive;
    const hasAnyInputOrFilter = Boolean(trackSearch.trim()) || Boolean(composerSearch.trim()) || Boolean(selectedComposer) || activeFilter !== 'all';
    const activeTabTotal = activeFilter === 'all' ? (stats.total || 0) : (stats[activeFilter] || 0);

    const workerStatus = getWorkerStatusInfo();

    const modalContent = (
        <div className="fixed inset-0 z-[99999] overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-fade-in">
                
                {/* Header */}
                <div className="p-5 sm:p-6 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-900/30 text-white text-lg shrink-0">
                            <i className="fas fa-list-check"></i>
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-lg sm:text-xl font-black text-white">
                                    Monitoramento da Fila de Vídeos
                                </h2>
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                    Em tempo real
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Esteira de renderização e acompanhamento dos vídeos processados
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 flex-wrap sm:flex-nowrap">
                        {/* Botão de Ativação do Worker (Ambiente de Desenvolvimento - Apenas Admin/Super Admin) */}
                        {effectiveIsAdmin && isDev && (
                            <button
                                type="button"
                                onClick={() => handleStartWorker(workerStatus.isOnline ? 'restart' : 'start')}
                                disabled={isWorkerStarting}
                                title={workerStatus.isOnline ? "Reiniciar worker local em background" : "Ativar worker local Remotion em background"}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50 shrink-0 ${
                                    workerStatus.isOnline
                                        ? 'bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 hover:border-indigo-500/60'
                                        : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-indigo-900/40 animate-pulse'
                                }`}
                            >
                                <i className={`fas ${isWorkerStarting ? 'fa-spinner fa-spin' : (workerStatus.isOnline ? 'fa-arrows-rotate' : 'fa-play')} text-[10px]`}></i>
                                <span>{isWorkerStarting ? 'Iniciando...' : (workerStatus.isOnline ? 'Reiniciar Worker' : 'Ativar Worker')}</span>
                            </button>
                        )}

                        {/* Indicador em Tempo Real do Worker (Visível Apenas para Admin e Super Admin) */}
                        {effectiveIsAdmin && (
                            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                                workerStatus.isOnline 
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
                                    : workerStatus.color === 'amber'
                                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                            }`} title={`Worker ID: ${workerLastContact?.worker_id || 'N/A'}`}>
                                <span className="relative flex h-2.5 w-2.5">
                                    {workerStatus.isOnline && (
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    )}
                                    <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                                        workerStatus.isOnline 
                                            ? 'bg-emerald-500' 
                                            : workerStatus.color === 'amber'
                                            ? 'bg-amber-400' 
                                            : 'bg-rose-500'
                                    }`}></span>
                                </span>
                                <div className="flex flex-col text-left leading-tight">
                                    <span className="font-extrabold text-[11px]">{workerStatus.label}</span>
                                    <span className="text-[9px] opacity-80">{workerStatus.subtext}</span>
                                </div>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => fetchQueueData(true)}
                            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                            title="Atualizar agora"
                        >
                            <i className={`fas fa-rotate text-sm ${isLoading ? 'animate-spin text-purple-400' : ''}`}></i>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                            title="Fechar"
                        >
                            <i className="fas fa-times text-sm"></i>
                        </button>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-4 sm:p-6 bg-slate-950/30 border-b border-slate-800/80">
                    <button
                        type="button"
                        onClick={() => setActiveFilter('all')}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            activeFilter === 'all'
                                ? 'bg-purple-600/15 border-purple-500/50 shadow-lg shadow-purple-950/40'
                                : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                        }`}
                    >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total</div>
                        <div className="text-xl font-black text-white mt-1">{stats.total}</div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveFilter('pending')}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            activeFilter === 'pending'
                                ? 'bg-blue-600/15 border-blue-500/50 shadow-lg shadow-blue-950/40'
                                : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                        }`}
                    >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                            Iniciado (Fila)
                        </div>
                        <div className="text-xl font-black text-blue-300 mt-1">{stats.pending}</div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveFilter('processing')}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            activeFilter === 'processing'
                                ? 'bg-amber-600/15 border-amber-500/50 shadow-lg shadow-amber-950/40'
                                : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                        }`}
                    >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
                            Em Andamento
                        </div>
                        <div className="text-xl font-black text-amber-300 mt-1">{stats.processing}</div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveFilter('failed')}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            activeFilter === 'failed'
                                ? 'bg-rose-600/15 border-rose-500/50 shadow-lg shadow-rose-950/40'
                                : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                        }`}
                    >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                            Falha
                        </div>
                        <div className="text-xl font-black text-rose-300 mt-1">{stats.failed}</div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveFilter('completed')}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer col-span-2 sm:col-span-1 ${
                            activeFilter === 'completed'
                                ? 'bg-emerald-600/15 border-emerald-500/50 shadow-lg shadow-emerald-950/40'
                                : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                        }`}
                    >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                            Concluído
                        </div>
                        <div className="text-xl font-black text-emerald-300 mt-1">{stats.completed}</div>
                    </button>
                </div>

                {/* Barra de Filtros (Música + Compositor) e Ação Rápida de Cancelamento em Massa */}
                <div className="relative z-30 px-4 sm:px-6 py-3.5 bg-slate-950/50 border-b border-slate-800/80 space-y-2.5">
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
                        {/* Filtro por Nome da Música (também aceita formato ou #ID) */}
                        <div className="relative flex-1 min-w-0">
                            <i className={`fas fa-music absolute left-3.5 top-1/2 -translate-y-1/2 text-xs transition-colors ${trackSearch.trim() ? 'text-purple-400' : 'text-slate-500'}`}></i>
                            <input
                                type="text"
                                value={trackSearch}
                                onChange={(e) => setTrackSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        setDebouncedTrackSearch(trackSearch.trim());
                                    }
                                }}
                                placeholder="Filtrar por nome da música, formato (1:1, 9:16) ou #ID..."
                                className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 focus:border-purple-500/70 focus:ring-2 focus:ring-purple-500/20 text-xs font-medium text-slate-100 placeholder:text-slate-500 outline-none transition-all"
                            />
                            {trackSearch && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTrackSearch('');
                                        setDebouncedTrackSearch('');
                                    }}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 text-xs transition-colors cursor-pointer"
                                    title="Limpar filtro de música"
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            )}
                        </div>

                        {/* Filtro por Compositor (nome, artístico ou e-mail a partir de 3 caracteres + autocomplete) */}
                        <div className="relative flex-1 min-w-0" ref={composerDropdownRef}>
                            {selectedComposer ? (
                                <div className={`w-full px-3 py-1.5 min-h-[38px] rounded-xl border flex items-center justify-between gap-2.5 transition-all ${
                                    selectedComposer.isPromoter
                                        ? 'bg-amber-500/15 border-amber-500/40'
                                        : 'bg-purple-500/15 border-purple-500/40'
                                }`}>
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        {selectedComposer.isPromoter ? (
                                            <div className="w-6 h-6 rounded-lg bg-amber-500/25 text-amber-300 flex items-center justify-center shrink-0 text-[10px]">
                                                <i className="fas fa-bullhorn"></i>
                                            </div>
                                        ) : (selectedComposer.photo_url || selectedComposer.photo) ? (
                                            <img
                                                src={selectedComposer.photo_url || selectedComposer.photo}
                                                alt={selectedComposer.nome_artistico || selectedComposer.name}
                                                className="w-6 h-6 rounded-lg object-cover border border-purple-400/40 shrink-0"
                                            />
                                        ) : (
                                            <div className="w-6 h-6 rounded-lg bg-purple-600/40 text-purple-200 font-black text-[10px] flex items-center justify-center shrink-0">
                                                {(selectedComposer.nome_artistico || selectedComposer.name || '?')[0].toUpperCase()}
                                            </div>
                                        )}
                                        <div className="min-w-0 leading-tight">
                                            <div className="text-xs font-bold text-white truncate">
                                                {selectedComposer.nome_artistico || selectedComposer.name}
                                            </div>
                                            {selectedComposer.email && (
                                                <div className="text-[10px] text-slate-300/80 truncate">
                                                    {selectedComposer.email}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleClearComposer}
                                        className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
                                        title="Remover filtro de compositor"
                                    >
                                        <i className="fas fa-times text-xs"></i>
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <i className={`fas fa-user-pen absolute left-3.5 top-1/2 -translate-y-1/2 text-xs transition-colors ${composerTrimmedLen >= 3 ? 'text-purple-400' : 'text-slate-500'}`}></i>
                                    <input
                                        ref={composerInputRef}
                                        type="text"
                                        value={composerSearch}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setComposerSearch(val);
                                            if (val.trim().length >= 3) {
                                                setShowComposerDropdown(true);
                                            } else {
                                                setShowComposerDropdown(false);
                                                setComposerResults([]);
                                            }
                                        }}
                                        onFocus={() => {
                                            if (composerSearch.trim().length >= 3) {
                                                setShowComposerDropdown(true);
                                            }
                                        }}
                                        onKeyDown={handleComposerKeyDown}
                                        placeholder="Compositor: nome ou e-mail (mín. 3 caracteres)..."
                                        className="w-full pl-9 pr-16 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 focus:border-purple-500/70 focus:ring-2 focus:ring-purple-500/20 text-xs font-medium text-slate-100 placeholder:text-slate-500 outline-none transition-all"
                                    />

                                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                                        {isSearchingComposers && (
                                            <i className="fas fa-circle-notch fa-spin text-purple-400 text-xs"></i>
                                        )}
                                        {!isSearchingComposers && composerTrimmedLen > 0 && composerTrimmedLen < 3 && (
                                            <span
                                                className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30"
                                                title="Digite pelo menos 3 caracteres para filtrar por compositor"
                                            >
                                                {composerTrimmedLen}/3
                                            </span>
                                        )}
                                        {composerSearch && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setComposerSearch('');
                                                    setDebouncedComposerSearch('');
                                                    setComposerResults([]);
                                                    setShowComposerDropdown(false);
                                                }}
                                                className="w-5 h-5 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 text-xs transition-colors cursor-pointer"
                                                title="Limpar filtro de compositor"
                                            >
                                                <i className="fas fa-times"></i>
                                            </button>
                                        )}
                                    </div>

                                    {/* Dropdown de Autocomplete de Compositores (a partir de 3 caracteres) */}
                                    {showComposerDropdown && composerTrimmedLen >= 3 && (
                                        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden max-h-72 flex flex-col">
                                            {isSearchingComposers ? (
                                                <div className="p-5 text-center flex flex-col items-center justify-center">
                                                    <i className="fas fa-circle-notch fa-spin text-purple-400 text-base mb-1.5"></i>
                                                    <p className="text-xs font-bold text-slate-200">Buscando compositores...</p>
                                                    <p className="text-[10px] text-slate-400 mt-0.5">Pesquisando por nome, artístico ou e-mail</p>
                                                </div>
                                            ) : composerResults.length > 0 ? (
                                                <>
                                                    <div className="px-3 py-1.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                                                        <span>Selecione um compositor ou pressione Enter para filtro parcial</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowComposerDropdown(false)}
                                                            className="text-slate-400 hover:text-white font-bold cursor-pointer ml-2"
                                                        >
                                                            Fechar
                                                        </button>
                                                    </div>
                                                    <div className="overflow-y-auto p-1.5 space-y-1">
                                                        {composerResults.map((comp, idx) => {
                                                            const isHighlighted = idx === composerSelectedIndex;
                                                            const displayName = comp.nome_artistico || comp.name;
                                                            const photoSrc = comp.photo_url || comp.photo;

                                                            return (
                                                                <button
                                                                    key={comp.id}
                                                                    ref={(el) => { composerItemRefs.current[idx] = el; }}
                                                                    type="button"
                                                                    onMouseDown={(e) => e.preventDefault()}
                                                                    onMouseEnter={() => setComposerSelectedIndex(idx)}
                                                                    onClick={() => handleSelectComposer(comp)}
                                                                    className={`w-full flex items-center justify-between gap-2.5 p-2 rounded-xl text-left transition-all cursor-pointer border ${
                                                                        isHighlighted
                                                                            ? 'bg-purple-600/20 border-purple-500/40'
                                                                            : 'bg-transparent border-transparent hover:bg-slate-800/80'
                                                                    }`}
                                                                >
                                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                                        {comp.isPromoter ? (
                                                                            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-300 flex items-center justify-center shrink-0 text-xs">
                                                                                <i className="fas fa-bullhorn"></i>
                                                                            </div>
                                                                        ) : photoSrc ? (
                                                                            <img
                                                                                src={photoSrc}
                                                                                alt={displayName}
                                                                                className="w-8 h-8 rounded-xl object-cover border border-slate-700 shrink-0"
                                                                            />
                                                                        ) : (
                                                                            <div className="w-8 h-8 rounded-xl bg-purple-600/25 border border-purple-500/30 text-purple-300 font-black text-xs flex items-center justify-center shrink-0">
                                                                                {(displayName || '?')[0].toUpperCase()}
                                                                            </div>
                                                                        )}
                                                                        <div className="min-w-0">
                                                                            <div className="text-xs font-bold text-white truncate">
                                                                                {displayName}
                                                                            </div>
                                                                            <div className="text-[10px] text-slate-400 truncate">
                                                                                {!comp.isPromoter && comp.nome_artistico && comp.name && comp.nome_artistico !== comp.name
                                                                                    ? `${comp.name} • ${comp.email || ''}`
                                                                                    : (comp.email || '')}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                                                                        isHighlighted
                                                                            ? 'bg-purple-600 text-white'
                                                                            : 'bg-slate-800 text-slate-300'
                                                                    }`}>
                                                                        Filtrar
                                                                    </span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </>
                                            ) : (
                                                <div className="p-4 text-center space-y-1.5">
                                                    <p className="text-xs font-bold text-slate-300">
                                                        Nenhum compositor cadastrado encontrado para &ldquo;{composerSearch.trim()}&rdquo;
                                                    </p>
                                                    <p className="text-[10px] text-slate-400">
                                                        A fila continua filtrada automaticamente pelo texto digitado.
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowComposerDropdown(false)}
                                                        className="mt-1 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
                                                    >
                                                        Fechar sugestão
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Botões de Limpar Filtros e Cancelar Fila Ativa */}
                        <div className="flex items-center gap-2 shrink-0">
                            {hasAnyInputOrFilter && (
                                <button
                                    type="button"
                                    onClick={handleClearAllFilters}
                                    className="px-3 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                    title="Limpar todos os filtros ativos"
                                >
                                    <i className="fas fa-filter-circle-xmark text-xs"></i>
                                    <span>Limpar</span>
                                </button>
                            )}

                            {effectiveIsAdmin && globalActiveQueueCount > 0 && (
                                <button
                                    type="button"
                                    onClick={handleCancelAllActive}
                                    disabled={isCancellingAll}
                                    className="px-3.5 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-300 hover:text-rose-200 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                                    title="Cancelar todos os vídeos pendentes e interromper a renderização atual no Worker Local"
                                >
                                    <i className={`fas ${isCancellingAll ? 'fa-spinner fa-spin' : 'fa-ban'} text-xs`}></i>
                                    <span>
                                        {isCancellingAll
                                            ? 'Cancelando Fila...'
                                            : `Cancelar Fila Ativa (${globalActiveQueueCount})`}
                                    </span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Linha auxiliar: aviso de mínimo de 3 caracteres ou resumo de resultados filtrados */}
                    {(!selectedComposer && composerTrimmedLen > 0 && composerTrimmedLen < 3) ? (
                        <div className="flex items-center gap-1.5 text-[11px] text-amber-300/90">
                            <i className="fas fa-circle-info text-[10px]"></i>
                            <span>
                                Digite pelo menos <strong>3 caracteres</strong> para filtrar pelo nome ou e-mail do compositor (faltam {3 - composerTrimmedLen}).
                            </span>
                        </div>
                    ) : (hasTextOrComposerFilter || activeTabTotal > filteredJobs.length) ? (
                        <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] text-slate-400">
                            <div className="flex items-center gap-2 flex-wrap">
                                {hasTextOrComposerFilter && (
                                    <span className="inline-flex items-center gap-1 text-purple-300 font-semibold">
                                        <i className="fas fa-filter text-[10px]"></i>
                                        Filtros ativos
                                    </span>
                                )}
                                {debouncedTrackSearch && (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-slate-200">
                                        Música: <strong>{debouncedTrackSearch}</strong>
                                    </span>
                                )}
                                {selectedComposer ? (
                                    <span className="px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-200">
                                        Compositor: <strong>{selectedComposer.nome_artistico || selectedComposer.name}</strong>
                                    </span>
                                ) : debouncedComposerSearch.length >= 3 ? (
                                    <span className="px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-200">
                                        Compositor contém: <strong>{debouncedComposerSearch}</strong>
                                    </span>
                                ) : null}
                            </div>
                            <span className="text-slate-400 font-semibold">
                                {activeTabTotal > filteredJobs.length
                                    ? `Exibindo ${filteredJobs.length} mais recentes de ${activeTabTotal} vídeo(s)`
                                    : `${filteredJobs.length} vídeo(s) encontrado(s)`}
                            </span>
                        </div>
                    ) : null}
                </div>

                {/* Lista de Jobs com Esteira de Progresso */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5">
                    {filteredJobs.length === 0 ? (
                        <div className="text-center py-16 text-slate-500">
                            <i className={`fas ${hasTextOrComposerFilter ? 'fa-magnifying-glass' : 'fa-video-slash'} text-4xl mb-3 opacity-40`}></i>
                            <p className="text-sm font-bold text-slate-400">
                                {hasTextOrComposerFilter
                                    ? 'Nenhum vídeo encontrado para os filtros aplicados'
                                    : 'Nenhum vídeo nesta categoria'}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                {hasTextOrComposerFilter
                                    ? 'Tente ajustar o nome da música, o compositor/e-mail ou limpe os filtros.'
                                    : 'Os vídeos renderizados e adicionados à fila aparecerão aqui automaticamente.'}
                            </p>
                            {hasAnyInputOrFilter && (
                                <button
                                    type="button"
                                    onClick={handleClearAllFilters}
                                    className="mt-4 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer"
                                >
                                    <i className="fas fa-filter-circle-xmark text-xs"></i>
                                    <span>Limpar filtros</span>
                                </button>
                            )}
                        </div>
                    ) : (
                        filteredJobs.map((job) => {
                            const isPending = job.status === 'pending';
                            const isProcessing = job.status === 'processing';
                            const isCompleted = job.status === 'completed';
                            const isFailed = job.status === 'failed';

                            return (
                                <div
                                    key={job.id}
                                    className={`bg-slate-950/60 border rounded-2xl p-4 transition-all hover:bg-slate-950/90 ${
                                        isFailed
                                            ? 'border-rose-900/50 bg-rose-950/10'
                                            : isProcessing
                                            ? 'border-purple-500/40 shadow-md shadow-purple-950/30'
                                            : 'border-slate-800'
                                    }`}
                                >
                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                        
                                        {/* Informações da Obra e Compositor */}
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            {job.cover_image ? (
                                                <img
                                                    src={job.cover_image}
                                                    alt={job.track_title}
                                                    className="w-13 h-13 rounded-xl object-cover border border-slate-700 shadow-md flex-shrink-0"
                                                />
                                            ) : (
                                                <div className="w-13 h-13 rounded-xl bg-slate-800 flex items-center justify-center text-slate-500 border border-slate-700 flex-shrink-0">
                                                    <i className="fas fa-music text-lg"></i>
                                                </div>
                                            )}

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <h4 className="text-sm font-black text-white truncate">
                                                        {job.track_title}
                                                    </h4>
                                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${job.composer_id === 'promoter' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-purple-500/10 text-purple-300 border-purple-500/20'}`}>
                                                        {job.format}
                                                    </span>
                                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300">
                                                        {job.duration}s
                                                    </span>
                                                    {job.composer_id === 'promoter' && (
                                                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider">
                                                            Promoter
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 flex-wrap">
                                                    <span className="truncate max-w-[220px]" title={job.composer_name}>
                                                        <i className={`fas ${job.composer_id === 'promoter' ? 'fa-bullhorn text-amber-400' : 'fa-user-pen text-purple-400'} text-[10px] mr-1`}></i>
                                                        {job.composer_name}
                                                    </span>
                                                    {job.composer_email && (
                                                        <>
                                                            <span className="hidden sm:inline text-slate-600">•</span>
                                                            <span className="hidden sm:inline text-[11px] text-slate-500 truncate max-w-[200px]" title={job.composer_email}>
                                                                {job.composer_email}
                                                            </span>
                                                        </>
                                                    )}
                                                    <span className="text-slate-600">•</span>
                                                    <span className="text-[11px] text-slate-500">
                                                        #{job.id}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Esteira de Progresso Visual */}
                                        <div className="flex-1 max-w-md px-2">
                                            <div className="flex items-center justify-between relative">
                                                {/* Linha Conectora de Fundo */}
                                                <div className="absolute top-1/2 left-4 right-4 h-0.5 -translate-y-1/2 bg-slate-800 z-0"></div>
                                                
                                                {/* Linha Conectora de Progresso */}
                                                <div
                                                    className={`absolute top-1/2 left-4 h-0.5 -translate-y-1/2 z-0 transition-all duration-300 ${
                                                        isCompleted ? 'right-4 bg-emerald-500' : isProcessing ? 'right-1/2 bg-purple-500' : isFailed ? 'right-4 bg-rose-500' : 'w-0 bg-blue-500'
                                                    }`}
                                                ></div>

                                                {/* Estágio 1: Iniciado */}
                                                <div className="relative z-10 flex flex-col items-center">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-md ${
                                                        isPending
                                                            ? 'bg-blue-600 text-white ring-4 ring-blue-500/20 animate-pulse'
                                                            : 'bg-emerald-600 text-white'
                                                    }`}>
                                                        <i className="fas fa-file-arrow-up text-[10px]"></i>
                                                    </div>
                                                    <span className="text-[10px] font-bold mt-1 text-slate-400">
                                                        Iniciado
                                                    </span>
                                                </div>

                                                {/* Estágio 2: Em Andamento */}
                                                <div className="relative z-10 flex flex-col items-center">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-md ${
                                                        isProcessing
                                                            ? 'bg-purple-600 text-white ring-4 ring-purple-500/20'
                                                            : isCompleted
                                                            ? 'bg-emerald-600 text-white'
                                                            : isFailed
                                                            ? 'bg-rose-900 text-rose-300'
                                                            : 'bg-slate-800 text-slate-500'
                                                    }`}>
                                                        <i className={`fas ${isProcessing ? 'fa-spinner fa-spin' : isFailed ? 'fa-triangle-exclamation' : 'fa-film'} text-[10px]`}></i>
                                                    </div>
                                                    <span className={`text-[10px] font-bold mt-1 ${isProcessing ? 'text-purple-400' : 'text-slate-400'}`}>
                                                        Em Andamento
                                                    </span>
                                                </div>

                                                {/* Estágio 3: Concluído ou Falha */}
                                                <div className="relative z-10 flex flex-col items-center">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-md ${
                                                        isCompleted
                                                            ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/20'
                                                            : isFailed
                                                            ? 'bg-rose-600 text-white ring-4 ring-rose-500/20'
                                                            : 'bg-slate-800 text-slate-500'
                                                    }`}>
                                                        <i className={`fas ${isCompleted ? 'fa-check' : isFailed ? 'fa-xmark' : 'fa-circle-dot'} text-[10px]`}></i>
                                                    </div>
                                                    <span className={`text-[10px] font-bold mt-1 ${isCompleted ? 'text-emerald-400' : isFailed ? 'text-rose-400' : 'text-slate-500'}`}>
                                                        {isFailed ? 'Falha' : 'Concluído'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Ações e Download */}
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            {isCompleted && (
                                                <>
                                                    {job.output_url && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const safeName = (job.track_title || 'video')
                                                                    .toLowerCase()
                                                                    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                                                                    .replace(/[^a-z0-9]/g, '_')
                                                                    .replace(/_+/g, '_');
                                                                const fmtName = job.format.replace(':', 'x');
                                                                handleDirectDownload(job.output_url, `${safeName}_${fmtName}_${job.duration}s.mp4`);
                                                            }}
                                                            className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                                                        >
                                                            <i className="fas fa-download text-xs"></i>
                                                            <span>Baixar</span>
                                                        </button>
                                                    )}

                                                    {effectiveIsAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteJob(job)}
                                                            disabled={actionJobId === job.id}
                                                            className="px-3 py-2 rounded-xl bg-rose-600/15 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 hover:text-rose-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                                                            title="Excluir este vídeo gerado permanentemente do servidor"
                                                        >
                                                            <i className={`fas ${actionJobId === job.id ? 'fa-spinner fa-spin' : 'fa-trash-can'} text-xs`}></i>
                                                            <span className="hidden sm:inline">Excluir</span>
                                                        </button>
                                                    )}
                                                </>
                                            )}

                                            {isFailed && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => setExpandedErrorId(expandedErrorId === job.id ? null : job.id)}
                                                        className="px-2.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 font-bold text-xs flex items-center gap-1 transition-all cursor-pointer"
                                                        title="Ver mensagem de erro"
                                                    >
                                                        <i className="fas fa-circle-exclamation text-xs"></i>
                                                        <span>Erro</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleRetryJob(job.id)}
                                                        disabled={retryingJobId === job.id}
                                                        className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-purple-900/40 cursor-pointer disabled:opacity-50"
                                                    >
                                                        <i className={`fas fa-rotate text-xs ${retryingJobId === job.id ? 'fa-spin' : ''}`}></i>
                                                        <span>Tentar Novamente</span>
                                                    </button>

                                                    {effectiveIsAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteJob(job)}
                                                            disabled={actionJobId === job.id}
                                                            className="p-2 rounded-xl bg-rose-600/15 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 hover:text-rose-200 transition-all cursor-pointer disabled:opacity-50"
                                                            title="Remover registro de falha"
                                                        >
                                                            <i className={`fas ${actionJobId === job.id ? 'fa-spinner fa-spin' : 'fa-trash-can'} text-xs`}></i>
                                                        </button>
                                                    )}
                                                </>
                                            )}

                                            {isProcessing && (
                                                <>
                                                    <div className="px-3 py-1.5 rounded-xl bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs font-semibold flex items-center gap-2">
                                                        <i className="fas fa-cog fa-spin text-xs text-purple-400"></i>
                                                        <span className="hidden sm:inline">Renderizando...</span>
                                                    </div>

                                                    {effectiveIsAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCancelJob(job)}
                                                            disabled={actionJobId === job.id}
                                                            className="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-300 hover:text-rose-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                                                            title="Interromper renderização agora no servidor e no Worker Local (Apenas Administradores)"
                                                        >
                                                            <i className={`fas ${actionJobId === job.id ? 'fa-spinner fa-spin' : 'fa-stop'} text-[10px]`}></i>
                                                            <span>Cancelar</span>
                                                        </button>
                                                    )}
                                                </>
                                            )}

                                            {isPending && (
                                                <>
                                                    <div className="px-3 py-1.5 rounded-xl bg-blue-950/40 border border-blue-500/30 text-blue-300 text-xs font-semibold flex items-center gap-2">
                                                        <i className="fas fa-clock text-xs text-blue-400"></i>
                                                        <span className="hidden sm:inline">{effectiveIsAdmin ? 'Aguardando Worker...' : 'Aguardando na fila...'}</span>
                                                    </div>

                                                    {effectiveIsAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCancelJob(job)}
                                                            disabled={actionJobId === job.id}
                                                            className="px-3 py-1.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/30 border border-rose-500/35 text-rose-300 hover:text-rose-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                                                            title="Remover vídeo da fila de processamento (Apenas Administradores)"
                                                        >
                                                            <i className={`fas ${actionJobId === job.id ? 'fa-spinner fa-spin' : 'fa-xmark'} text-xs`}></i>
                                                            <span>Cancelar</span>
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Detalhe do Erro Expandido */}
                                    {isFailed && expandedErrorId === job.id && (
                                        <div className="mt-3 pt-3 border-t border-rose-900/40 text-xs text-rose-300 bg-rose-950/30 p-3 rounded-xl font-mono break-all">
                                            <div className="font-bold text-rose-400 mb-1 flex items-center gap-1.5 font-sans">
                                                <i className="fas fa-bug"></i>
                                                Detalhes da Falha Reportada pelo Worker:
                                            </div>
                                            {job.error_message || 'Erro desconhecido durante o pipeline de renderização Remotion.'}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end text-xs text-slate-400">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-all cursor-pointer"
                    >
                        Fechar Janela
                    </button>
                </div>
            </div>
        </div>
    );

    return typeof document !== 'undefined'
        ? createPortal(modalContent, document.body)
        : null;
}
