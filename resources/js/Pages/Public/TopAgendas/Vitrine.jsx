import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import PurpuraAnimatedLogo from '@/components/PurpuraAnimatedLogo';
import MicroCheckoutModal from '@/components/DashboardV2/TopAgendas/MicroCheckoutModal';
import RegistrationInstructionModal from '@/components/DashboardV2/TopAgendas/RegistrationInstructionModal';
import CreditPurchaseModal from '@/components/DashboardV2/Modals/CreditPurchaseModal';
import { broadcastTopAgendaChange, subscribeTopAgendaSync } from '@/Utils/topAgendasSync';

const getComposerPhoto = (user) => {
    if (!user) return null;
    const photo = user.photo_url || user.profile_photo_url || user.photo || user.profile_photo;
    if (!photo || typeof photo !== 'string') return null;
    if (photo.startsWith('http://') || photo.startsWith('https://') || photo.startsWith('blob:') || photo.startsWith('data:')) {
        return photo;
    }
    const cleanPath = photo.replace(/^(\/|storage\/|public\/)+/, '');
    return `/storage/${cleanPath}`;
};

const renderProjectIcon = (proj) => {
    const rawIcon = proj.logo_icon || proj.logo_horizontal || proj.logo || proj.logo_url;
    let iconSrc = null;
    if (rawIcon && typeof rawIcon === 'string') {
        iconSrc = rawIcon.startsWith('http://') || rawIcon.startsWith('https://') || rawIcon.startsWith('/') 
            ? rawIcon 
            : `/storage/${rawIcon}`;
    }

    if (iconSrc) {
        return (
            <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0 p-1.5 overflow-hidden relative">
                <img
                    src={iconSrc}
                    alt=""
                    className="w-full h-full object-contain relative z-10"
                    onError={(e) => {
                        e.currentTarget.style.display = 'none';
                    }}
                />
                <i className="fas fa-music text-indigo-400/50 text-sm absolute"></i>
            </div>
        );
    }

    if (proj.slug === 'tophitsbrasil' || proj.name?.toLowerCase().includes('tophits')) {
        return (
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 p-[1.5px] shadow-md shadow-indigo-500/20 shrink-0">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                    <i className="fas fa-fire text-transparent bg-clip-text bg-gradient-to-tr from-amber-400 to-pink-500 text-sm"></i>
                </div>
            </div>
        );
    }

    return (
        <div className="w-11 h-11 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 text-sm shrink-0">
            <i className="fas fa-music"></i>
        </div>
    );
};

export default function Vitrine({
    rodas = { data: [] },
    total_ativas = 0,
    filtros = {},
    projetos = [],
    auth = {},
}) {
    const [selectedProject, setSelectedProject] = useState(filtros.project_id || '');
    const [selectedRoda, setSelectedRoda] = useState(null);
    const [microCheckoutAgenda, setMicroCheckoutAgenda] = useState(null);
    const [instructionAgenda, setInstructionAgenda] = useState(null);

    // Alternador de visualização: 'grid' (Cards) | 'calendario' (Google Agenda Style)
    const [viewMode, setViewMode] = useState('grid');
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const currentUser = auth?.user || null;
    const initialCredits = Number(currentUser?.credits || 0);
    const initialRodasCredits = Number(currentUser?.creditos_rodas || 0);
    const initialTotalCredits = Number(currentUser?.saldo_rodas_total ?? (initialCredits + initialRodasCredits));

    const [liveBalance, setLiveBalance] = useState({
        credits: initialCredits,
        creditos_rodas: initialRodasCredits,
        saldo_rodas_total: initialTotalCredits,
    });

    const syncLiveBalance = async () => {
        if (!currentUser) return liveBalance;
        try {
            const res = await axios.get('/credits/balance');
            if (res.data?.success) {
                const next = {
                    credits: Number(res.data.credits || 0),
                    creditos_rodas: Number(res.data.creditos_rodas || 0),
                    saldo_rodas_total: Number(res.data.saldo_rodas_total ?? (Number(res.data.credits || 0) + Number(res.data.creditos_rodas || 0))),
                };
                setLiveBalance(next);
                return next;
            }
        } catch {
            // Ignora e mantém saldo atual
        }
        return liveBalance;
    };

    useEffect(() => {
        if (currentUser) {
            syncLiveBalance();
        }
    }, [currentUser?.id]);

    // Mantém o projeto selecionado sincronizado caso a URL ou filtros mudem
    useEffect(() => {
        setSelectedProject(filtros.project_id ? String(filtros.project_id) : '');
    }, [filtros.project_id]);

    // Estado reativo em tempo real para os dados mutáveis (sem refresh ou reload de página)
    const [liveRodas, setLiveRodas] = useState(rodas);
    const [liveTotalAtivas, setLiveTotalAtivas] = useState(total_ativas);
    const [liveProjetos, setLiveProjetos] = useState(projetos);

    useEffect(() => { setLiveRodas(rodas); }, [rodas]);
    useEffect(() => { setLiveTotalAtivas(total_ativas); }, [total_ativas]);
    useEffect(() => { setLiveProjetos(projetos); }, [projetos]);

    const lastHashRef = useRef(null);
    const isFetchingRef = useRef(false);

    // Sincronização em tempo real de dados mutáveis (apenas JSON, sem dar refresh na página)
    const syncLiveData = useCallback(async () => {
        if (isFetchingRef.current) return;
        // Se estiver com modal de checkout aberto, não mexe no estado de fundo
        if (microCheckoutAgenda) return;

        isFetchingRef.current = true;
        try {
            const res = await axios.get('/topagendas/live-sync', {
                params: {
                    hash: lastHashRef.current || '',
                    project_id: selectedProject || '',
                },
            });

            if (res.data?.hash) {
                lastHashRef.current = res.data.hash;
            }

            if (res.data?.changed) {
                if (res.data.rodas) setLiveRodas(res.data.rodas);
                if (typeof res.data.total_ativas !== 'undefined') setLiveTotalAtivas(Number(res.data.total_ativas));
                if (res.data.projetos) setLiveProjetos(res.data.projetos);
            }
        } catch (_) {
            // Silencioso - mantém dados atuais
        } finally {
            isFetchingRef.current = false;
        }
    }, [microCheckoutAgenda, selectedProject]);

    useEffect(() => {
        // 1. Ouve alterações imediatas disparadas na mesma aba ou em outras abas locais
        const unsubscribe = subscribeTopAgendaSync(() => {
            syncLiveData();
        });

        // 2. Dispara verificação imediata ao focar na janela ou voltar para a aba
        const handleFocusOrVisibility = () => {
            if (document.visibilityState === 'visible') {
                syncLiveData();
            }
        };

        window.addEventListener('focus', handleFocusOrVisibility);
        document.addEventListener('visibilitychange', handleFocusOrVisibility);

        // 3. Heartbeat periódico ultraleve a cada 5 segundos para outros usuários/navegadores
        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                syncLiveData();
            }
        }, 5000);

        return () => {
            unsubscribe();
            window.removeEventListener('focus', handleFocusOrVisibility);
            document.removeEventListener('visibilitychange', handleFocusOrVisibility);
            clearInterval(intervalId);
        };
    }, [syncLiveData]);

    const handleQueroParticipar = async (roda) => {
        if (!currentUser) {
            // Se o usuário não tiver cadastro / não estiver logado, instrui a efetuar o cadastro na plataforma
            setInstructionAgenda(roda);
            return;
        }

        const isFacilitador = Number(roda.gerente_id) === Number(currentUser.id);
        if (isFacilitador) {
            Swal.fire({
                icon: 'info',
                title: 'Você é o Facilitador',
                text: 'Você abriu esta roda de composição e já faz parte dela como facilitador com isenção total de qualquer taxa. Não é necessário realizar checkout.',
                confirmButtonColor: '#4f46e5',
                confirmButtonText: 'Acessar no Escritório Virtual',
                showCancelButton: true,
                cancelButtonText: 'Fechar',
                background: '#0f172a',
                color: '#fff',
            }).then((result) => {
                if (result.isConfirmed) {
                    router.visit(`/escritorio-virtual/topagendas?agenda=${roda.id}`);
                }
            });
            return;
        }

        const participantes = roda.participantes_ativos || roda.participantesAtivos || roda.participantes || [];
        const isJaInscrito = participantes.some(p => {
            const pId = p.user_id || p.usuario?.id;
            return Number(pId) === Number(currentUser.id) && p.status === 'ativo';
        }) || (roda.minha_participacao && roda.minha_participacao.status === 'ativo');

        if (isJaInscrito) {
            Swal.fire({
                icon: 'info',
                title: 'Presença Já Confirmada',
                text: 'Você já faz parte desta roda de composição! Não é possível se inscrever mais de uma vez a não ser que cancele sua participação previamente.',
                confirmButtonColor: '#4f46e5',
                confirmButtonText: 'Ver no Calendário',
                showCancelButton: true,
                cancelButtonText: 'Fechar',
                background: '#0f172a',
                color: '#fff',
            }).then((result) => {
                if (result.isConfirmed) {
                    router.visit(`/escritorio-virtual/topagendas?agenda=${roda.id}`);
                }
            });
            return;
        }

        const isAdmin = Boolean(currentUser?.is_admin || ['admin', 'super-admin'].includes(auth?.activeRole) || currentUser?.roles?.some(r => ['admin', 'super-admin'].includes(r.slug || r.name)));

        // Administrador é isento de qualquer taxa
        if (isAdmin) {
            Swal.fire({
                icon: 'question',
                title: 'Confirmar Presença na Roda',
                html: `
                    <div class="text-left text-xs space-y-2 text-slate-300">
                        <p>Você está confirmando presença na roda: <strong>${roda.titulo}</strong>.</p>
                        <div class="p-3 bg-indigo-950/60 rounded-xl border border-indigo-500/30 text-indigo-200">
                            <i class="fas fa-shield-alt text-indigo-400 mr-1.5"></i>
                            <strong>Isenção de Taxa:</strong> Como administrador, você é isento de qualquer taxa ou débito de créditos.
                        </div>
                    </div>
                `,
                showCancelButton: true,
                confirmButtonColor: '#4f46e5',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Confirmar Presença (Gratuito)',
                cancelButtonText: 'Cancelar',
                background: '#0f172a',
                color: '#fff',
            }).then(async (result) => {
                if (!result.isConfirmed) return;
                try {
                    const res = await axios.post(`/escritorio-virtual/topagendas/${roda.id}/aceitar`);
                    if (res.data?.success) {
                        broadcastTopAgendaChange({ action: 'participacao_confirmada', agendaId: roda.id });
                        Swal.fire({
                            icon: 'success',
                            title: 'Presença Confirmada!',
                            text: res.data.message || 'Sua presença foi confirmada com isenção total de taxas.',
                            confirmButtonColor: '#4f46e5',
                            background: '#0f172a',
                            color: '#fff',
                        }).then(() => {
                            router.reload({ preserveScroll: true });
                        });
                    }
                } catch (err) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: err.response?.data?.message || 'Não foi possível confirmar participação.',
                        confirmButtonColor: '#4f46e5',
                        background: '#0f172a',
                        color: '#fff',
                    });
                }
            });
            return;
        }

        const balanceNow = await syncLiveBalance();
        const custo = Number(roda.custo_roda_creditos || 0);
        const disponivel = Number(balanceNow.saldo_rodas_total || 0);

        if (custo > 0 && disponivel < custo) {
            // Caso ele não tenha crédito e esteja cadastrado o sistema deverá abrir o checkout de aquisição de crédito padrão da plataforma
            window.dispatchEvent(new CustomEvent('openCreditModal', {
                detail: {
                    agendaContext: {
                        agendaId: roda.id,
                        titulo: roda.titulo,
                        required: custo,
                        available: disponivel,
                        missing: custo - disponivel,
                    },
                },
            }));
            return;
        }

        // Se ele tiver crédito exibe o micro checkout mostrando quanto tem de crédito, investimento e saldo restante
        setMicroCheckoutAgenda(roda);
    };

    useEffect(() => {
        const handleCreditsUpdated = async (e) => {
            const updated = await syncLiveBalance();
            const ctx = e?.detail?.agendaContext;
            if (ctx?.agendaId) {
                const allRodas = (liveRodas && liveRodas.data) || [];
                const targetRoda = allRodas.find(r => Number(r.id) === Number(ctx.agendaId));
                if (targetRoda) {
                    const custo = Number(targetRoda.custo_roda_creditos || 0);
                    const disponivel = Number(updated.saldo_rodas_total || 0);
                    if (disponivel >= custo) {
                        setTimeout(() => {
                            setMicroCheckoutAgenda(targetRoda);
                        }, 400);
                    }
                }
            }
        };

        window.addEventListener('creditsUpdated', handleCreditsUpdated);
        return () => window.removeEventListener('creditsUpdated', handleCreditsUpdated);
    }, [liveRodas]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setSelectedRoda(null);
                setMicroCheckoutAgenda(null);
                setInstructionAgenda(null);
            }
        };
        if (selectedRoda || microCheckoutAgenda || instructionAgenda) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleKeyDown);
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [selectedRoda, microCheckoutAgenda, instructionAgenda]);

    const handleToggleProject = (projectId) => {
        const nextProject = String(selectedProject) === String(projectId) ? '' : String(projectId);
        setSelectedProject(nextProject);
        router.get('/topagendas', nextProject ? { project_id: nextProject } : {}, {
            preserveState: true,
            replace: true,
        });
    };

    const handleClear = () => {
        setSelectedProject('');
        router.get('/topagendas', {}, {
            preserveState: true,
            replace: true,
        });
    };

    const rawItems = (liveRodas && liveRodas.data) || [];
    const hasAgendas = rawItems.length > 0;

    const items = useMemo(() => {
        return rawItems.filter(roda => {
            if (selectedProject && String(roda.project_id) !== String(selectedProject)) {
                return false;
            }
            return true;
        });
    }, [rawItems, selectedProject]);

    const prevMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    };

    const nextMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    };

    const jumpToToday = () => {
        setCurrentMonth(new Date());
    };

    const monthName = currentMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

    // ─── LÓGICA DO CALENDÁRIO MENSAL (Google Agenda Style) ───
    const calendarDays = useMemo(() => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();

        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);

        const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 = Domingo
        const totalDays = lastDayOfMonth.getDate();

        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        const days = [];

        // Dias vazios do início do mês
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push({ dayNumber: null, dateStr: null, events: [] });
        }

        // Dias do mês
        for (let day = 1; day <= totalDays; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const events = items.filter(a => {
                const aDate = a.data ? a.data.split('T')[0] : '';
                return aDate === dateStr;
            });

            days.push({
                dayNumber: day,
                dateStr: dateStr,
                isToday: todayStr === dateStr,
                events: events,
            });
        }

        return days;
    }, [currentMonth, items]);

    // Somente projetos com agendas (rodas ativas vinculadas) devem ser exibidos
    const projectsToShow = useMemo(() => {
        return (liveProjetos || []).filter(p => Number(p.rodas_count || 0) > 0);
    }, [liveProjetos]);
    const userPhoto = currentUser ? (getComposerPhoto(currentUser) || currentUser.profile_photo_url || null) : null;

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
            <Head title="Vitrine de Rodas de Composição • TopAgendas" />

            {/* Header Público */}
            <header className="border-b border-white/10 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-3 group">
                        <PurpuraAnimatedLogo className="h-8 sm:h-9 w-auto transition-transform group-hover:scale-105 shrink-0" />
                        <div className="border-l border-white/20 pl-3">
                            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-indigo-400 block">
                                TopAgendas
                            </span>
                        </div>
                    </Link>

                    <div className="flex items-center gap-3">
                        {auth?.user ? (
                            <div className="flex items-center gap-2 sm:gap-3">
                                {/* Foto do usuário ao lado esquerdo do botão de acesso (sem nome) como é o padrão da plataforma */}
                                <Link
                                    href="/escritorio-virtual"
                                    className="flex items-center shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer transition-transform hover:scale-105 active:scale-95"
                                    title={auth.user.nome_artistico || auth.user.name || 'Meu Perfil'}
                                >
                                    {userPhoto ? (
                                        <img
                                            src={userPhoto}
                                            alt={auth.user.name || 'Usuário'}
                                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border-2 border-indigo-500/50 shadow-md shadow-indigo-500/20"
                                        />
                                    ) : (
                                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-black text-xs flex items-center justify-center border-2 border-indigo-500/40 shadow-sm uppercase">
                                            {auth.user.name ? auth.user.name.charAt(0) : 'U'}
                                        </div>
                                    )}
                                </Link>

                                <Link
                                    href="/escritorio-virtual/topagendas"
                                    className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all whitespace-nowrap"
                                >
                                    <i className="fas fa-calendar-alt"></i>
                                    <span className="hidden sm:inline">Minhas Agendas</span>
                                    <span className="inline sm:hidden">Agendas</span>
                                </Link>
                            </div>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="px-5 py-2.5 rounded-full border border-white/20 hover:border-white/40 text-white text-xs font-bold transition-all"
                                >
                                    Entrar
                                </Link>
                                <Link
                                    href="/login?tab=register"
                                    className="px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all"
                                >
                                    Cadastre-se Grátis
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="relative overflow-hidden py-16 sm:py-24 border-b border-white/10 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.25),rgba(255,255,255,0))]">
                <div className="max-w-5xl mx-auto px-4 text-center relative z-10">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-bold uppercase tracking-widest mb-6">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        {liveTotalAtivas} {liveTotalAtivas === 1 ? 'Roda Ativa Disponível' : 'Rodas Ativas Disponíveis'}
                    </div>

                    <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-white leading-tight">
                        Ambiente de Composição <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400">
                            Colaborativa em Tempo Real
                        </span>
                    </h1>

                    <p className="mt-5 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
                        Conecte-se com compositores, letristas e produtores do ecossistema compositor.top. 
                        Participe de sessões abertas, compartilhe ideias e componha novos sucessos juntos.
                    </p>

                    {/* Card(s) de projetos com agendas (Apenas projetos com rodas ativas) */}
                    {projectsToShow.length > 0 && (
                        <div className="mt-10 flex flex-col items-center justify-center w-full">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-5xl mx-auto">
                                {projectsToShow.map((proj) => {
                                    const isSelected = String(selectedProject) === String(proj.id);
                                    const rodasCount = proj.rodas_count ?? (isSelected ? items.length : liveTotalAtivas);

                                    return (
                                        <button
                                            key={proj.id}
                                            type="button"
                                            onClick={() => handleToggleProject(proj.id)}
                                            className={`group relative p-3.5 sm:p-4 rounded-2xl border transition-all duration-300 text-left flex items-center justify-between gap-3 w-full shadow-lg cursor-pointer ${
                                                isSelected
                                                    ? 'bg-gradient-to-r from-indigo-950/90 via-slate-900/90 to-purple-950/90 border-indigo-500 ring-2 ring-indigo-500/50 shadow-indigo-500/25 scale-[1.02]'
                                                    : 'bg-slate-900/80 border-white/10 hover:border-indigo-500/40 hover:bg-slate-900 hover:scale-[1.01]'
                                            }`}
                                        >
                                            {/* Glow Hover / Active */}
                                            <div
                                                className={`absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-0 group-hover:opacity-20 blur transition duration-300 ${
                                                    isSelected ? 'opacity-30' : ''
                                                }`}
                                            ></div>

                                            <div className="relative flex items-center gap-3.5 w-full min-w-0">
                                                {/* Ícone / Logo do Projeto */}
                                                {renderProjectIcon(proj)}

                                                {/* Informações: Somente Nome do Projeto e Quantidade de Rodas */}
                                                <div className="min-w-0 flex-1 text-left">
                                                    <h3 className="text-sm sm:text-base font-bold text-white leading-snug truncate group-hover:text-indigo-300 transition-colors">
                                                        {proj.name}
                                                    </h3>
                                                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mt-0.5">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                                        <span>{rodasCount} {rodasCount === 1 ? 'roda' : 'rodas'}</span>
                                                    </div>
                                                </div>

                                                {/* Indicador de Seleção Ativa */}
                                                {isSelected && (
                                                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs shadow-md shadow-indigo-600/50 shrink-0">
                                                        <i className="fas fa-check"></i>
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Botão para limpar o filtro quando ativo */}
                            {selectedProject && (
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-all shadow-md hover:shadow-indigo-500/10 cursor-pointer"
                                >
                                    <i className="fas fa-times text-indigo-400 text-[10px]"></i>
                                    <span>Ver todas as rodas ({liveTotalAtivas})</span>
                                </button>
                            )}
                        </div>
                    )}

                    {/* Botão para limpar o filtro quando ativo e nenhum card de projeto estiver visível */}
                    {projectsToShow.length === 0 && selectedProject && (
                        <div className="mt-6 flex justify-center">
                            <button
                                type="button"
                                onClick={handleClear}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-all shadow-md hover:shadow-indigo-500/10 cursor-pointer"
                            >
                                <i className="fas fa-times text-indigo-400 text-[10px]"></i>
                                <span>Ver todas as rodas ({liveTotalAtivas})</span>
                            </button>
                        </div>
                    )}
                </div>
            </section>

            {/* Vitrine Grid & Calendar */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
                {/* Estrutura de visualização e contagem - exibida apenas quando houverem agendas */}
                {hasAgendas && (
                    <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl p-4 sm:p-5 border border-white/10 shadow-xl mb-8 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-bold text-indigo-300">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                <span className="text-white font-black">{items.length}</span> {items.length === 1 ? 'roda ativa disponível' : 'rodas ativas disponíveis'}
                            </span>
                        </div>

                        {/* View Switch (Cards vs Google Agenda) */}
                        <div className="flex items-center bg-slate-950/90 border border-white/10 p-1 rounded-2xl shrink-0">
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                    viewMode === 'grid'
                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                                title="Visualização em Cards"
                            >
                                <i className="fas fa-th-large"></i>
                                <span>Cards</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('calendario')}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                    viewMode === 'calendario'
                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                                title="Visualização em Calendário"
                            >
                                <i className="fas fa-calendar"></i>
                                <span>Visão Calendário</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* ─── VISÃO 1: CALENDÁRIO MENSAL (Google Agenda Style) ─── */}
                {viewMode === 'calendario' ? (
                    <div className="bg-slate-900/90 rounded-3xl p-5 sm:p-6 border border-white/10 shadow-2xl space-y-4">
                        {/* Calendar Header Navigation */}
                        <div className="flex items-center justify-between pb-3 border-b border-white/10">
                            <div className="flex items-center gap-3">
                                <h2 className="text-base sm:text-lg font-bold text-white capitalize">
                                    {monthName}
                                </h2>
                                <button
                                    type="button"
                                    onClick={jumpToToday}
                                    className="px-3 py-1 rounded-xl bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 hover:text-white border border-indigo-500/30 text-xs font-bold transition-colors cursor-pointer"
                                >
                                    Hoje
                                </button>
                            </div>

                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={prevMonth}
                                    className="w-8 h-8 rounded-xl border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white text-xs transition-colors cursor-pointer"
                                    title="Mês anterior"
                                >
                                    <i className="fas fa-chevron-left"></i>
                                </button>
                                <button
                                    type="button"
                                    onClick={nextMonth}
                                    className="w-8 h-8 rounded-xl border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white text-xs transition-colors cursor-pointer"
                                    title="Próximo mês"
                                >
                                    <i className="fas fa-chevron-right"></i>
                                </button>
                            </div>
                        </div>

                        {/* Weekday Labels */}
                        <div className="grid grid-cols-7 gap-1 text-center font-bold text-slate-400 text-[11px] uppercase py-1">
                            <div>Dom</div>
                            <div>Seg</div>
                            <div>Ter</div>
                            <div>Qua</div>
                            <div>Qui</div>
                            <div>Sex</div>
                            <div>Sáb</div>
                        </div>

                        {/* Calendar Grid */}
                        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                            {calendarDays.map((item, index) => {
                                if (!item.dayNumber) {
                                    return (
                                        <div
                                            key={`empty-${index}`}
                                            className="min-h-[85px] sm:min-h-[105px] bg-white/[0.02] rounded-2xl border border-transparent"
                                        />
                                    );
                                }

                                const hasEvents = item.events.length > 0;

                                return (
                                    <div
                                        key={item.dateStr}
                                        onClick={(e) => {
                                            if (e.target === e.currentTarget && item.events.length === 1) {
                                                setSelectedRoda(item.events[0]);
                                            }
                                        }}
                                        className={`min-h-[85px] sm:min-h-[105px] p-2 rounded-2xl border transition-all flex flex-col justify-between ${
                                            item.isToday
                                                ? 'bg-indigo-950/40 border-indigo-500/60 ring-1 ring-indigo-500/40 shadow-xs'
                                                : hasEvents
                                                ? 'bg-slate-900/90 border-indigo-500/30 hover:border-indigo-400 shadow-xs cursor-pointer'
                                                : 'bg-slate-900/40 border-white/5 hover:border-white/10'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span
                                                className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                                                    item.isToday ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-300'
                                                }`}
                                            >
                                                {item.dayNumber}
                                            </span>
                                            {hasEvents && (
                                                <span className="text-[10px] font-bold text-indigo-400">
                                                    {item.events.length} {item.events.length === 1 ? 'roda' : 'rodas'}
                                                </span>
                                            )}
                                        </div>

                                        {/* Event Pills */}
                                        <div className="mt-1 space-y-1 overflow-y-auto max-h-16 sm:max-h-20 scrollbar-none">
                                            {item.events.map(ev => {
                                                const isFacilitador = currentUser && Number(ev.gerente_id) === Number(currentUser.id);
                                                return (
                                                    <div
                                                        key={ev.id}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedRoda(ev);
                                                        }}
                                                        className={`px-2 py-1 rounded-lg text-white text-[10px] font-bold truncate cursor-pointer shadow-xs transition-transform hover:scale-[1.02] flex items-center gap-1 ${
                                                            isFacilitador
                                                                ? 'bg-purple-600 hover:bg-purple-500'
                                                                : 'bg-indigo-600 hover:bg-indigo-500'
                                                        }`}
                                                        title={`${ev.titulo} (${ev.hora?.substring(0, 5)}) - Clique para ver detalhes`}
                                                    >
                                                        <span className="opacity-80 shrink-0">{ev.hora?.substring(0, 5)}</span>
                                                        <span className="truncate">{ev.titulo}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    /* ─── VISÃO 2: CARDS GRID ─── */
                    items.length === 0 ? (
                        <div className="text-center py-20 bg-slate-900/50 rounded-3xl border border-white/10 p-8">
                            <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto mb-4 text-2xl border border-indigo-500/20">
                                <i className="fas fa-music"></i>
                            </div>
                            <h3 className="text-lg font-bold text-white">Nenhuma roda pública encontrada no momento</h3>
                            <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-md mx-auto">
                                {selectedProject
                                    ? 'Nenhuma roda pública encontrada para o projeto selecionado.'
                                    : 'Seja o primeiro a abrir uma sessão pública de composição para o ecossistema!'}
                            </p>
                            {selectedProject && (
                                <div className="mt-4">
                                    <button
                                        type="button"
                                        onClick={handleClear}
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-white transition-all shadow-md hover:border-indigo-500/50 cursor-pointer"
                                    >
                                        <i className="fas fa-times text-indigo-400 text-xs"></i>
                                        <span>Limpar filtro e ver todas as rodas {liveTotalAtivas > 0 ? `(${liveTotalAtivas})` : ''}</span>
                                    </button>
                                </div>
                            )}
                            {auth?.user ? (
                                <Link
                                    href="/escritorio-virtual/topagendas"
                                    className="inline-block mt-6 px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all"
                                >
                                    Criar Minha Roda no Escritório Virtual
                                </Link>
                            ) : (
                                <Link
                                    href="/login"
                                    className="inline-block mt-6 px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all"
                                >
                                    Cadastre-se para Criar Sua Roda
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {items.map(roda => {
                                const gerente = roda.gerente || {};
                                const projeto = roda.projeto || {};
                                const participantes = roda.participantes_ativos || roda.participantesAtivos || [];
                                const parceiros = participantes.filter(p => {
                                    const pUserId = p.user_id || p.usuario?.id;
                                    return Number(pUserId) !== Number(roda.gerente_id) && p.papel !== 'gerente';
                                });

                                return (
                                    <div
                                        key={roda.id}
                                        className="bg-slate-900/90 rounded-3xl border border-white/10 hover:border-indigo-500/50 p-6 flex flex-col justify-between transition-all hover:shadow-2xl hover:shadow-indigo-500/10 group relative overflow-hidden"
                                    >
                                        {/* Top Glow Accent */}
                                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

                                        <div>
                                            {/* Meta & Project Badge */}
                                            <div className="flex items-center justify-between gap-2 mb-4">
                                                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                                    {projeto.name || 'Projeto Aberto'}
                                                </span>

                                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                                                    Aberta
                                                </span>
                                            </div>

                                            {/* Título da Roda */}
                                            <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-2 mb-2">
                                                {roda.titulo}
                                            </h3>

                                            {/* Descrição */}
                                            {roda.descricao && (
                                                <p className="text-xs text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                                                    {roda.descricao}
                                                </p>
                                            )}

                                            {/* Data e Horário */}
                                            <div className="bg-slate-800/60 rounded-2xl p-3 border border-white/5 space-y-1.5 mb-5">
                                                <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                                                    <i className="fas fa-calendar-alt text-indigo-400 w-4"></i>
                                                    <span>
                                                        {roda.data ? new Date(roda.data + 'T00:00:00').toLocaleDateString('pt-BR') : ''}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                                                    <i className="fas fa-clock text-indigo-400 w-4"></i>
                                                    <span>
                                                        {roda.hora?.substring(0, 5)} ({roda.duracao_minutos} min)
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-xs text-amber-300 font-bold pt-1 border-t border-white/5">
                                                    <i className="fas fa-coins text-amber-400 w-4"></i>
                                                    <span>
                                                        {roda.custo_roda_creditos ?? 0} créditos • Guia estimada {roda.custo_guia_estimado ?? 150} créditos
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Facilitador e Parceiros */}
                                            <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10 mb-4">
                                                {/* Facilitador */}
                                                <div
                                                    className="flex items-center gap-2.5 min-w-0 cursor-pointer group/fac hover:opacity-90 transition-opacity"
                                                    onClick={() => setSelectedRoda(roda)}
                                                    title="Ver todos os compositores"
                                                >
                                                    <div className="w-10 h-10 rounded-full bg-indigo-600/30 border border-indigo-400/30 group-hover/fac:border-indigo-400 overflow-hidden flex items-center justify-center font-bold text-xs text-indigo-300 shrink-0 transition-colors">
                                                        {getComposerPhoto(gerente) ? (
                                                            <img
                                                                src={getComposerPhoto(gerente)}
                                                                alt=""
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                                            />
                                                        ) : (
                                                            (gerente.nome_artistico || gerente.name || 'F')[0]?.toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Facilitador</span>
                                                        <span className="text-xs font-bold text-white truncate block">
                                                            {gerente.nome_artistico || gerente.name}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Parceiros Empilhados + Botão Modal */}
                                                <div className="flex flex-col items-end shrink-0 pl-1">
                                                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                                                        Parceiros {parceiros.length > 0 ? `(${parceiros.length})` : ''}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedRoda(roda)}
                                                        className="flex items-center -space-x-2.5 hover:scale-105 transition-transform cursor-pointer focus:outline-none group/stack"
                                                        title="Clique para ver todos os compositores"
                                                    >
                                                        {parceiros.slice(0, 3).map((part, idx) => {
                                                            const pUser = part.usuario || {};
                                                            const photo = getComposerPhoto(pUser);
                                                            const nomeArt = pUser.nome_artistico || pUser.name || 'Parceiro';
                                                            return (
                                                                <div
                                                                    key={part.id || idx}
                                                                    className="w-8 h-8 rounded-full bg-slate-800 border-2 border-slate-900 group-hover/stack:border-slate-800 overflow-hidden flex items-center justify-center text-[10px] font-bold text-slate-200 shrink-0 shadow-sm"
                                                                    title={nomeArt}
                                                                >
                                                                    {photo ? (
                                                                        <img
                                                                            src={photo}
                                                                            alt={nomeArt}
                                                                            className="w-full h-full object-cover"
                                                                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                                                        />
                                                                    ) : (
                                                                        (nomeArt[0] || 'P').toUpperCase()
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                        <div
                                                            className={`w-8 h-8 rounded-full border-2 border-slate-900 flex items-center justify-center text-xs font-bold shrink-0 shadow-sm transition-all ${
                                                                parceiros.length > 0
                                                                    ? 'bg-indigo-600 group-hover/stack:bg-indigo-500 text-white'
                                                                    : 'bg-slate-800/80 border-dashed border-white/20 text-slate-400 group-hover/stack:border-indigo-400/50 group-hover/stack:text-indigo-300'
                                                            }`}
                                                            title="Ver compositores"
                                                        >
                                                            {parceiros.length > 3 ? (
                                                                <span className="text-[10px] font-black">+{parceiros.length - 3}</span>
                                                            ) : (
                                                                <i className="fas fa-plus text-[10px]"></i>
                                                            )}
                                                        </div>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action Button */}
                                        <div className="pt-2">
                                            {(() => {
                                                const isFacilitador = currentUser && Number(roda.gerente_id) === Number(currentUser.id);
                                                const rodaParts = roda.participantes_ativos || roda.participantesAtivos || roda.participantes || [];
                                                const minhaPart = (currentUser && roda.minha_participacao) || (currentUser && rodaParts.find(p => Number(p.user_id || p.usuario?.id) === Number(currentUser.id)));
                                                const isCancelado = minhaPart && minhaPart.status === 'cancelado';
                                                const isJaInscrito = Boolean(isFacilitador || (minhaPart && minhaPart.status === 'ativo'));
                                                const isAdmin = Boolean(currentUser?.is_admin || ['admin', 'super-admin'].includes(auth?.activeRole) || currentUser?.roles?.some(r => ['admin', 'super-admin'].includes(r.slug || r.name)));

                                                if (isFacilitador) {
                                                    return (
                                                        <a
                                                            href={`/escritorio-virtual/topagendas?agenda=${roda.id}`}
                                                            className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/20 active:scale-98"
                                                        >
                                                            <i className="fas fa-crown text-amber-300 text-xs"></i>
                                                            <span>Você é o Facilitador • Gerenciar</span>
                                                        </a>
                                                    );
                                                }

                                                if (isJaInscrito) {
                                                    return (
                                                        <a
                                                            href={`/escritorio-virtual/topagendas?agenda=${roda.id}`}
                                                            className="w-full py-2.5 rounded-2xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-600/20 active:scale-98"
                                                        >
                                                            <i className="fas fa-check-circle text-white text-xs"></i>
                                                            <span>Inscrito • Ver no Calendário</span>
                                                        </a>
                                                    );
                                                }

                                                if (isCancelado) {
                                                    return (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleQueroParticipar(roda)}
                                                            className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-600/20 cursor-pointer active:scale-98"
                                                        >
                                                            <i className="fas fa-redo text-xs"></i>
                                                            <span>Inscrever-se Novamente</span>
                                                        </button>
                                                    );
                                                }

                                                return (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleQueroParticipar(roda)}
                                                        className="w-full py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/20 cursor-pointer active:scale-98"
                                                    >
                                                        <span>{isAdmin ? 'Participar (Isento de Taxa)' : 'Eu quero participar'}</span>
                                                        <i className="fas fa-arrow-right text-[10px]"></i>
                                                    </button>
                                                );
                                            })()}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )
                )}
            </main>

            {/* Modal de Compositores da Roda */}
            {selectedRoda && (() => {
                const modalGerente = selectedRoda.gerente || {};
                const modalParticipantes = selectedRoda.participantes_ativos || selectedRoda.participantesAtivos || [];
                const modalParceiros = modalParticipantes.filter(p => {
                    const pUserId = p.user_id || p.usuario?.id;
                    return Number(pUserId) !== Number(selectedRoda.gerente_id) && p.papel !== 'gerente';
                });
                const totalCompositores = 1 + modalParceiros.length;

                return (
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
                        onClick={() => setSelectedRoda(null)}
                    >
                        <div
                            className="bg-slate-900 border border-white/15 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Accent glow bar */}
                            <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 shrink-0"></div>

                            {/* Header */}
                            <div className="p-5 sm:p-6 border-b border-white/10 flex items-start justify-between gap-4 shrink-0">
                                <div className="min-w-0">
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-2">
                                        <i className="fas fa-users text-[9px]"></i>
                                        <span>{totalCompositores} {totalCompositores === 1 ? 'Compositor' : 'Compositores'} na Roda</span>
                                    </div>
                                    <h3 className="text-base sm:text-lg font-bold text-white line-clamp-1">
                                        {selectedRoda.titulo}
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                                        <span>
                                            <i className="fas fa-calendar-alt text-indigo-400 mr-1"></i>
                                            {selectedRoda.data ? new Date(selectedRoda.data + 'T00:00:00').toLocaleDateString('pt-BR') : ''}
                                        </span>
                                        <span>•</span>
                                        <span>
                                            <i className="fas fa-clock text-indigo-400 mr-1"></i>
                                            {selectedRoda.hora?.substring(0, 5)} ({selectedRoda.duracao_minutos} min)
                                        </span>
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedRoda(null)}
                                    className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors shrink-0 border border-white/10 cursor-pointer"
                                    title="Fechar"
                                >
                                    <i className="fas fa-times text-sm"></i>
                                </button>
                            </div>

                            {/* Body */}
                            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
                                {/* Informações do Projeto, Créditos e Descrição */}
                                <div className="bg-slate-800/60 rounded-2xl p-3.5 border border-white/5 space-y-2">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                            {selectedRoda.projeto?.name || 'Projeto Aberto'}
                                        </span>
                                        <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                                            <i className="fas fa-coins text-amber-400"></i>
                                            {selectedRoda.custo_roda_creditos ?? 0} créditos • Guia estimada {selectedRoda.custo_guia_estimado ?? 150} cr
                                        </span>
                                    </div>
                                    {selectedRoda.descricao && (
                                        <p className="text-xs text-slate-300 leading-relaxed pt-1.5 border-t border-white/5">
                                            {selectedRoda.descricao}
                                        </p>
                                    )}
                                </div>

                                {/* Facilitador */}
                                <div>
                                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-2">
                                        Facilitador da Roda
                                    </span>
                                    <div className="bg-slate-800/60 border border-indigo-500/30 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-inner">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-12 h-12 rounded-full bg-indigo-600/30 border-2 border-indigo-400/50 overflow-hidden flex items-center justify-center font-bold text-sm text-indigo-300 shrink-0">
                                                {getComposerPhoto(modalGerente) ? (
                                                    <img
                                                        src={getComposerPhoto(modalGerente)}
                                                        alt={modalGerente.nome_artistico || modalGerente.name}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                                    />
                                                ) : (
                                                    (modalGerente.nome_artistico || modalGerente.name || 'F')[0]?.toUpperCase()
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-sm font-bold text-white block truncate">
                                                    {modalGerente.nome_artistico || modalGerente.name}
                                                </span>
                                                {modalGerente.nome_artistico && modalGerente.name && modalGerente.nome_artistico !== modalGerente.name && (
                                                    <span className="text-xs text-slate-400 block truncate">
                                                        {modalGerente.name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0 flex items-center gap-1.5">
                                            <i className="fas fa-crown text-[9px] text-indigo-400"></i>
                                            Facilitador
                                        </span>
                                    </div>
                                </div>

                                {/* Parceiros */}
                                <div>
                                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-2">
                                        Parceiros de Composição ({modalParceiros.length})
                                    </span>

                                    {modalParceiros.length === 0 ? (
                                        <div className="text-center py-6 px-4 rounded-2xl bg-slate-800/30 border border-dashed border-white/10">
                                            <i className="fas fa-users text-slate-500 text-2xl mb-2 block"></i>
                                            <p className="text-xs text-slate-400 font-medium">
                                                Nenhum outro compositor parceiro confirmado nesta roda até o momento.
                                            </p>
                                            <p className="text-[11px] text-slate-500 mt-1">
                                                Seja o primeiro parceiro a participar desta rodada!
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {modalParceiros.map((part, idx) => {
                                                const pUser = part.usuario || {};
                                                const photo = getComposerPhoto(pUser);
                                                const nomeArt = pUser.nome_artistico || pUser.name || 'Compositor Parceiro';
                                                const isAtivo = part.status === 'ativo';

                                                return (
                                                    <div
                                                        key={part.id || idx}
                                                        className="bg-slate-800/50 border border-white/5 hover:border-white/15 rounded-2xl p-3 flex items-center justify-between gap-3 transition-colors"
                                                    >
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <div className="w-11 h-11 rounded-full bg-slate-700/60 border border-purple-400/30 overflow-hidden flex items-center justify-center font-bold text-xs text-purple-300 shrink-0">
                                                                {photo ? (
                                                                    <img
                                                                        src={photo}
                                                                        alt={nomeArt}
                                                                        className="w-full h-full object-cover"
                                                                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                                                    />
                                                                ) : (
                                                                    (nomeArt[0] || 'C').toUpperCase()
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <span className="text-sm font-bold text-white block truncate">
                                                                    {nomeArt}
                                                                </span>
                                                                {pUser.nome_artistico && pUser.name && pUser.nome_artistico !== pUser.name && (
                                                                    <span className="text-xs text-slate-400 block truncate">
                                                                        {pUser.name}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 border flex items-center gap-1 ${
                                                            isAtivo
                                                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                                                : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                                        }`}>
                                                            <i className={`text-[8px] ${isAtivo ? 'fas fa-check-circle' : 'fas fa-clock'}`}></i>
                                                            {isAtivo ? 'Confirmado' : 'Convidado'}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="p-4 sm:p-5 border-t border-white/10 bg-slate-950/50 flex items-center justify-between gap-3 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setSelectedRoda(null)}
                                    className="px-4 py-2 rounded-xl border border-white/15 hover:border-white/30 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                                >
                                    Fechar
                                </button>
                                {(() => {
                                    const modalIsFacilitador = currentUser && Number(selectedRoda.gerente_id) === Number(currentUser.id);
                                    const modalAllParts = selectedRoda.participantes_ativos || selectedRoda.participantesAtivos || selectedRoda.participantes || [];
                                    const modalMinhaPart = (currentUser && selectedRoda.minha_participacao) || (currentUser && modalAllParts.find(p => Number(p.user_id || p.usuario?.id) === Number(currentUser.id)));
                                    const modalIsCancelado = modalMinhaPart && modalMinhaPart.status === 'cancelado';
                                    const modalIsJaInscrito = Boolean(modalIsFacilitador || (modalMinhaPart && modalMinhaPart.status === 'ativo'));
                                    const isAdmin = Boolean(currentUser?.is_admin || ['admin', 'super-admin'].includes(auth?.activeRole) || currentUser?.roles?.some(r => ['admin', 'super-admin'].includes(r.slug || r.name)));

                                    if (modalIsFacilitador) {
                                        return (
                                            <a
                                                href={`/escritorio-virtual/topagendas?agenda=${selectedRoda.id}`}
                                                className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-indigo-600/30"
                                            >
                                                <i className="fas fa-crown text-amber-300 text-xs"></i>
                                                <span>Você é o Facilitador • Gerenciar</span>
                                            </a>
                                        );
                                    }

                                    if (modalIsJaInscrito) {
                                        return (
                                            <a
                                                href={`/escritorio-virtual/topagendas?agenda=${selectedRoda.id}`}
                                                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-emerald-600/30"
                                            >
                                                <i className="fas fa-check-circle text-white text-xs"></i>
                                                <span>Inscrito • Ver no Calendário</span>
                                            </a>
                                        );
                                    }

                                    if (modalIsCancelado) {
                                        return (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const r = selectedRoda;
                                                    setSelectedRoda(null);
                                                    handleQueroParticipar(r);
                                                }}
                                                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-emerald-600/30 cursor-pointer active:scale-98"
                                            >
                                                <i className="fas fa-redo text-xs"></i>
                                                <span>Inscrever-se Novamente</span>
                                            </button>
                                        );
                                    }

                                    return (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const r = selectedRoda;
                                                setSelectedRoda(null);
                                                handleQueroParticipar(r);
                                            }}
                                            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-indigo-600/30 cursor-pointer active:scale-98"
                                        >
                                            <span>{isAdmin ? 'Participar (Isento de Taxa)' : 'Eu quero participar'}</span>
                                            <i className="fas fa-arrow-right text-[10px]"></i>
                                        </button>
                                    );
                                })()}
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Modal Instrutivo para Usuário Sem Cadastro */}
            <RegistrationInstructionModal
                isOpen={Boolean(instructionAgenda)}
                onClose={() => setInstructionAgenda(null)}
                agenda={instructionAgenda}
            />

            {/* Micro Checkout para Usuário com Crédito */}
            <MicroCheckoutModal
                isOpen={Boolean(microCheckoutAgenda)}
                onClose={() => setMicroCheckoutAgenda(null)}
                agenda={microCheckoutAgenda}
                userBalance={liveBalance}
                onSuccess={() => {
                    const agendaId = microCheckoutAgenda?.id;
                    syncLiveBalance();
                    broadcastTopAgendaChange({ action: 'participacao_confirmada', agendaId });
                    router.reload({ preserveScroll: true });
                }}
            />

            {/* Checkout de Aquisição de Crédito Padrão da Plataforma */}
            {auth?.user && <CreditPurchaseModal />}

            {/* Footer */}
            <footer className="border-t border-white/10 py-10 bg-slate-950 text-center text-xs text-slate-500">
                <p>© {new Date().getFullYear()} compositor.top — Plataforma de Criação Musical e Gestão de Direitos Autorais.</p>
            </footer>
        </div>
    );
}
