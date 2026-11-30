import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CreateAgendaModal from '@/components/DashboardV2/TopAgendas/CreateAgendaModal';
import AgendaDetailsModal from '@/components/DashboardV2/TopAgendas/AgendaDetailsModal';
import BulkCancelModal from '@/components/DashboardV2/TopAgendas/BulkCancelModal';
import Swal from 'sweetalert2';
import { subscribeTopAgendaSync } from '@/Utils/topAgendasSync';
import {
    getComposerPhotoUrl,
    preloadTopAgendaWizardImages,
    preloadUserAvatars,
} from '@/Utils/imagePreloader';

const getComposerPhoto = getComposerPhotoUrl;

export default function Index({
    agendas = [],
    canceladas = [],
    removidas = [],
    passadas = [],
    projetos = [],
    parceiros = [],
    sugeridos = [],
    stats = {},
    activeTab: initialTab = 'calendario',
    selectedAgendaId = null,
    pendingAcceptAgendaId = null,
    openCheckoutAgendaId = null,
    custoGuiaPadrao = 150.00,
    flashMessage = null,
    user: initialUser = {},
}) {
    const { auth } = usePage().props;
    const currentUser = auth?.user || initialUser;
    const saldoRegular = Number(currentUser?.credits || 0);
    const saldoRodasExclusivo = Number(currentUser?.creditos_rodas || 0);
    const saldoTotalRodas = saldoRegular + saldoRodasExclusivo;

    const [currentTab, setCurrentTab] = useState(initialTab);
    const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'calendario'
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedProject, setSelectedProject] = useState('');

    // Modais
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingAgenda, setEditingAgenda] = useState(null);
    const [selectedAgenda, setSelectedAgenda] = useState(null);
    const [pendingAcceptId, setPendingAcceptId] = useState(pendingAcceptAgendaId);
    const [selectedAgendaIds, setSelectedAgendaIds] = useState([]);
    const [isBulkCancelOpen, setIsBulkCancelOpen] = useState(false);

    // Estado do Calendário Mensal
    const [currentMonth, setCurrentMonth] = useState(new Date());

    useEffect(() => {
        if (flashMessage) {
            Swal.fire({
                icon: 'success',
                title: 'TopAgendas',
                text: flashMessage,
                timer: 3000,
                showConfirmButton: false,
            });
        }
    }, [flashMessage]);

    // Estado reativo em tempo real para os dados mutáveis do painel (sem refresh de página)
    const [liveAgendas, setLiveAgendas] = useState(agendas);
    const [liveCanceladas, setLiveCanceladas] = useState(canceladas);
    const [liveRemovidas, setLiveRemovidas] = useState(removidas);
    const [livePassadas, setLivePassadas] = useState(passadas);
    const [liveStats, setLiveStats] = useState(stats);

    useEffect(() => { setLiveAgendas(agendas); }, [agendas]);
    useEffect(() => { setLiveCanceladas(canceladas); }, [canceladas]);
    useEffect(() => { setLiveRemovidas(removidas); }, [removidas]);
    useEffect(() => { setLivePassadas(passadas); }, [passadas]);
    useEffect(() => { setLiveStats(stats); }, [stats]);

    const lastDashboardHashRef = useRef(null);
    const isDashboardFetchingRef = useRef(false);

    // Sincronização em tempo real de dados mutáveis (apenas JSON, sem dar refresh na página)
    const syncDashboardLiveData = useCallback(async () => {
        if (isDashboardFetchingRef.current) return;
        // Não busca atualizações se o usuário estiver digitando no modal de criação ou cancelamento em lote
        if (isCreateOpen || isBulkCancelOpen) return;

        isDashboardFetchingRef.current = true;
        try {
            const res = await axios.get('/escritorio-virtual/topagendas/live-sync', {
                params: {
                    hash: lastDashboardHashRef.current || '',
                    project_id: selectedProject || '',
                    q: searchQuery || '',
                },
            });

            if (res.data?.hash) {
                lastDashboardHashRef.current = res.data.hash;
            }

            if (res.data?.changed) {
                if (res.data.agendas) setLiveAgendas(res.data.agendas);
                if (res.data.canceladas) setLiveCanceladas(res.data.canceladas);
                if (res.data.removidas) setLiveRemovidas(res.data.removidas);
                if (res.data.passadas) setLivePassadas(res.data.passadas);
                if (res.data.stats) setLiveStats(res.data.stats);
            }
        } catch (_) {
            // Silencioso
        } finally {
            isDashboardFetchingRef.current = false;
        }
    }, [isCreateOpen, isBulkCancelOpen, selectedProject, searchQuery]);

    useEffect(() => {
        // 1. Ouve alterações imediatas disparadas na mesma aba ou em outras abas
        const unsubscribeSync = subscribeTopAgendaSync(() => {
            syncDashboardLiveData();
        });

        // 2. Dispara verificação imediata ao focar na janela ou voltar para a aba
        const handleFocusOrVisibility = () => {
            if (document.visibilityState === 'visible') {
                syncDashboardLiveData();
            }
        };

        window.addEventListener('focus', handleFocusOrVisibility);
        document.addEventListener('visibilitychange', handleFocusOrVisibility);

        // 3. Heartbeat periódico ultraleve a cada 5 segundos para outros usuários/navegadores
        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                syncDashboardLiveData();
            }
        }, 5000);

        return () => {
            unsubscribeSync();
            window.removeEventListener('focus', handleFocusOrVisibility);
            document.removeEventListener('visibilitychange', handleFocusOrVisibility);
            clearInterval(intervalId);
        };
    }, [syncDashboardLiveData]);

    // Todas as agendas combinadas e estritamente desduplicadas por ID
    const allUnifiedAgendas = useMemo(() => {
        const map = new Map();
        [...liveAgendas, ...liveCanceladas, ...liveRemovidas, ...livePassadas].forEach(item => {
            if (item && item.id != null) {
                const idNum = Number(item.id);
                if (!map.has(idNum)) {
                    map.set(idNum, item);
                }
            }
        });
        return Array.from(map.values());
    }, [liveAgendas, liveCanceladas, liveRemovidas, livePassadas]);

    // Pré-carrega imediatamente as ilustrações do modal de Nova Roda e os avatares dos usuários/compositores
    useEffect(() => {
        preloadTopAgendaWizardImages();

        const agendaUsers = [];
        allUnifiedAgendas.forEach(ag => {
            if (ag?.gerente) agendaUsers.push(ag.gerente);
            (ag?.participantes || []).forEach(part => {
                if (part?.usuario) agendaUsers.push(part.usuario);
            });
        });

        const projectMemberIds = new Set();
        projetos.forEach(proj => {
            (proj?.composer_ids || []).forEach(id => projectMemberIds.add(Number(id)));
        });

        const projectParceiros = parceiros.filter(p => projectMemberIds.has(Number(p.id)));
        const otherParceiros = parceiros.filter(p => !projectMemberIds.has(Number(p.id)));

        // Prioridade alta: sugestões, participantes das rodas visíveis e membros dos projetos ativos
        preloadUserAvatars([...sugeridos, ...agendaUsers, ...projectParceiros], {
            concurrency: 6,
            priority: 'high',
        }).then(() => {
            // Em seguida, pré-carrega os demais parceiros em segundo plano
            if (otherParceiros.length > 0) {
                preloadUserAvatars(otherParceiros, { concurrency: 4, priority: 'low' });
            }
        });
    }, [allUnifiedAgendas, projetos, sugeridos, parceiros]);

    // Seleciona automaticamente uma agenda se vier via URL (?agenda=123) e sincroniza dados atualizados
    useEffect(() => {
        if (selectedAgenda) {
            const refreshed = allUnifiedAgendas.find(a => Number(a.id) === Number(selectedAgenda.id));
            if (refreshed) {
                setSelectedAgenda(refreshed);
                return;
            }
        }
        if (selectedAgendaId) {
            const found = allUnifiedAgendas.find(a => Number(a.id) === Number(selectedAgendaId));
            if (found) {
                setSelectedAgenda(found);
            }
        }
    }, [selectedAgendaId, allUnifiedAgendas]);

    // Abre automaticamente o checkout de créditos quando solicitado via URL (?open_checkout=1)
    useEffect(() => {
        if (openCheckoutAgendaId) {
            const target = allUnifiedAgendas.find(a => Number(a.id) === Number(openCheckoutAgendaId));
            const custo = Number(target?.custo_roda_creditos || 0);
            const disponivel = saldoTotalRodas;
            const missing = Math.max(0, custo - disponivel);

            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('openCreditModal', {
                    detail: {
                        agendaContext: {
                            agendaId: openCheckoutAgendaId,
                            titulo: target?.titulo || 'Roda de Composição',
                            required: custo,
                            available: disponivel,
                            missing: missing,
                        },
                    },
                }));
            }, 350);
        }
    }, [openCheckoutAgendaId, allUnifiedAgendas, saldoTotalRodas]);

    // Lista ativa de acordo com a aba
    const activeList = useMemo(() => {
        switch (currentTab) {
            case 'canceladas':
                return liveCanceladas;
            case 'removidas':
                return liveRemovidas;
            case 'passadas':
                return livePassadas;
            case 'calendario':
            default:
                return liveAgendas;
        }
    }, [currentTab, liveAgendas, liveCanceladas, liveRemovidas, livePassadas]);

    // Filtragem por busca e projeto
    const filteredList = useMemo(() => {
        return activeList.filter(agenda => {
            const matchSearch = !searchQuery ||
                (agenda.titulo && agenda.titulo.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (agenda.descricao && agenda.descricao.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (agenda.gerente?.name && agenda.gerente.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (agenda.gerente?.nome_artistico && agenda.gerente.nome_artistico.toLowerCase().includes(searchQuery.toLowerCase()));

            const matchProject = !selectedProject || Number(agenda.project_id) === Number(selectedProject);

            return matchSearch && matchProject;
        });
    }, [activeList, searchQuery, selectedProject]);

    // Lista ordenada para navegação sequencial no modal de detalhes
    const navigationList = useMemo(() => {
        if (!selectedAgenda) return [];
        // Se a agenda estiver na lista filtrada atual
        if (filteredList.some(a => Number(a.id) === Number(selectedAgenda.id))) {
            return filteredList;
        }
        // Se estiver na lista ativa da aba selecionada
        if (activeList.some(a => Number(a.id) === Number(selectedAgenda.id))) {
            return activeList;
        }
        // Fallback: todas as listas unificadas e desduplicadas
        return allUnifiedAgendas;
    }, [selectedAgenda?.id, filteredList, activeList, allUnifiedAgendas]);

    // Permissões e Agendas selecionáveis para cancelamento
    const isAdmin = Boolean(currentUser?.is_admin || ['admin', 'super-admin'].includes(currentUser?.role) || currentUser?.roles?.some(r => ['admin', 'super-admin'].includes(r.slug || r.name)));

    const selectableAgendas = useMemo(() => {
        return filteredList.filter(agenda => {
            const isGerente = Number(agenda.gerente_id) === Number(currentUser?.id);
            return (isGerente || isAdmin) && agenda.status !== 'cancelada';
        });
    }, [filteredList, currentUser?.id, isAdmin]);

    const allSelectableSelected = selectableAgendas.length > 0 && selectableAgendas.every(a => selectedAgendaIds.includes(a.id));
    const someSelectableSelected = selectableAgendas.some(a => selectedAgendaIds.includes(a.id));

    const toggleSelectAgenda = (id) => {
        setSelectedAgendaIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const handleToggleSelectAll = () => {
        if (allSelectableSelected) {
            const selectableIds = selectableAgendas.map(a => a.id);
            setSelectedAgendaIds(prev => prev.filter(id => !selectableIds.includes(id)));
        } else {
            const selectableIds = selectableAgendas.map(a => a.id);
            setSelectedAgendaIds(prev => Array.from(new Set([...prev, ...selectableIds])));
        }
    };

    const selectedAgendasObjects = useMemo(() => {
        const idSet = new Set(selectedAgendaIds.map(Number));
        return allUnifiedAgendas.filter(a => idSet.has(Number(a.id)));
    }, [selectedAgendaIds, allUnifiedAgendas]);

    // ─── LÓGICA DO CALENDÁRIO MENSAL (Google Agenda Style) ───
    const calendarDays = useMemo(() => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();

        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);

        const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 = Domingo
        const totalDays = lastDayOfMonth.getDate();

        const days = [];

        // Dias vazios do início
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push({ dayNumber: null, dateStr: null, events: [] });
        }

        // Dias do mês
        for (let day = 1; day <= totalDays; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const events = liveAgendas.filter(a => {
                const aDate = a.data ? a.data.split('T')[0] : '';
                return aDate === dateStr;
            });

            days.push({
                dayNumber: day,
                dateStr: dateStr,
                isToday: new Date().toISOString().split('T')[0] === dateStr,
                events: events,
            });
        }

        return days;
    }, [currentMonth, liveAgendas]);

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

    return (
        <AuthenticatedLayout
            title="Minhas Agendas • TopAgendas"
            user={currentUser}
            headerTitle="Minhas Agendas"
            headerSubtitle="Ambiente de Composição Colaborativa • TopAgendas"
            headerIcon="fas fa-calendar-alt"
        >
            <Head title="Minhas Agendas • TopAgendas" />

            <div className="space-y-6 pb-12">
                {/* Top Action Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2.5">
                            <span>TopAgendas</span>
                            {liveStats.futuras_count > 0 && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 animate-pulse">
                                    <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping"></span>
                                    {liveStats.futuras_count} futura(s)
                                </span>
                            )}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1">
                            Organize suas sessões de composição, convide parceiros e colabore em tempo real.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new CustomEvent('openCreditModal'))}
                            className="px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 text-xs font-bold flex items-center gap-2 transition-all"
                            title="Clique para recarregar créditos"
                        >
                            <i className="fas fa-coins text-amber-500"></i>
                            <span>Saldo Rodas: <strong>{saldoTotalRodas} cr</strong></span>
                            {saldoRodasExclusivo > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-200/80 text-amber-950 text-[10px]">
                                    {saldoRodasExclusivo} exclusivos
                                </span>
                            )}
                        </button>

                        <Link
                            href="/topagendas"
                            className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-200 text-xs font-bold shadow-xs flex items-center gap-2 transition-all"
                        >
                            <i className="fas fa-globe text-indigo-600"></i>
                            <span>Vitrine Pública de Rodas</span>
                        </Link>

                        <button
                            onClick={() => {
                                setEditingAgenda(null);
                                setIsCreateOpen(true);
                            }}
                            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all transform hover:scale-[1.02]"
                        >
                            <i className="fas fa-plus-circle text-sm"></i>
                            <span>Nova Roda de Composição</span>
                        </button>
                    </div>
                </div>

                {/* Stats Cards Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    {/* Futuras / Ativas */}
                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm relative overflow-hidden group">
                        <div className="flex items-center justify-between mb-3">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center text-base">
                                <i className="fas fa-calendar-check"></i>
                            </div>
                            <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Ativas</span>
                        </div>
                        <div className="text-2xl sm:text-3xl font-black text-slate-800">{liveStats.ativas_count || 0}</div>
                        <div className="text-xs font-medium text-slate-500 mt-0.5">Rodas agendadas</div>
                    </div>

                    {/* Gerenciadas por Mim */}
                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm relative overflow-hidden group">
                        <div className="flex items-center justify-between mb-3">
                            <div className="w-10 h-10 rounded-2xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center text-base">
                                <i className="fas fa-crown"></i>
                            </div>
                            <span className="text-[10px] font-black uppercase text-purple-600 tracking-wider">Facilitador</span>
                        </div>
                        <div className="text-2xl sm:text-3xl font-black text-slate-800">{liveStats.gerenciadas_count || 0}</div>
                        <div className="text-xs font-medium text-slate-500 mt-0.5">Criadas por você</div>
                    </div>

                    {/* Passadas / Concluídas */}
                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm relative overflow-hidden group">
                        <div className="flex items-center justify-between mb-3">
                            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center text-base">
                                <i className="fas fa-history"></i>
                            </div>
                            <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">Histórico</span>
                        </div>
                        <div className="text-2xl sm:text-3xl font-black text-slate-800">{liveStats.passadas_count || 0}</div>
                        <div className="text-xs font-medium text-slate-500 mt-0.5">Sessões concluídas</div>
                    </div>

                    {/* Canceladas */}
                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm relative overflow-hidden group">
                        <div className="flex items-center justify-between mb-3">
                            <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center text-base">
                                <i className="fas fa-ban"></i>
                            </div>
                            <span className="text-[10px] font-black uppercase text-rose-600 tracking-wider">Canceladas</span>
                        </div>
                        <div className="text-2xl sm:text-3xl font-black text-slate-800">{liveStats.canceladas_count || 0}</div>
                        <div className="text-xs font-medium text-slate-500 mt-0.5">Canceladas pelo gerente</div>
                    </div>
                </div>

                {/* Tab Navigation & Toolbar */}
                <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Tabs Buttons */}
                        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                            <button
                                onClick={() => setCurrentTab('calendario')}
                                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                                    currentTab === 'calendario'
                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <i className="fas fa-calendar-alt"></i>
                                <span>Calendário & Ativas</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                                    currentTab === 'calendario' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                                }`}>
                                    {liveAgendas.length}
                                </span>
                            </button>

                            <button
                                onClick={() => setCurrentTab('canceladas')}
                                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                                    currentTab === 'canceladas'
                                        ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <i className="fas fa-ban"></i>
                                <span>Canceladas</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                                    currentTab === 'canceladas' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                                }`}>
                                    {liveCanceladas.length}
                                </span>
                            </button>

                            <button
                                onClick={() => setCurrentTab('removidas')}
                                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                                    currentTab === 'removidas'
                                        ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <i className="fas fa-user-slash"></i>
                                <span>Removidas</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                                    currentTab === 'removidas' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                                }`}>
                                    {liveRemovidas.length}
                                </span>
                            </button>

                            <button
                                onClick={() => setCurrentTab('passadas')}
                                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                                    currentTab === 'passadas'
                                        ? 'bg-slate-800 text-white shadow-md shadow-slate-800/30'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <i className="fas fa-history"></i>
                                <span>Passadas / Concluídas</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                                    currentTab === 'passadas' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                                }`}>
                                    {livePassadas.length}
                                </span>
                            </button>
                        </div>

                        {/* View Switch (Only in Calendario Tab) */}
                        {currentTab === 'calendario' && (
                            <div className="flex items-center bg-slate-100 p-1 rounded-2xl shrink-0 self-start sm:self-auto">
                                <button
                                    onClick={() => setViewMode('grid')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                                        viewMode === 'grid'
                                            ? 'bg-white text-indigo-600 shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <i className="fas fa-th-large"></i>
                                    <span>Cards</span>
                                </button>
                                <button
                                    onClick={() => setViewMode('calendario')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                                        viewMode === 'calendario'
                                            ? 'bg-white text-indigo-600 shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <i className="fas fa-calendar"></i>
                                    <span>Visão Calendário</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Filter Bar */}
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
                        <div className="relative flex-1 w-full">
                            <i className="fas fa-search absolute left-3.5 top-3 text-slate-400 text-xs"></i>
                            <input
                                type="text"
                                placeholder="Filtrar por tema, gerente ou palavra-chave..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:border-indigo-500 outline-none"
                            />
                        </div>

                        <div className="w-full sm:w-64">
                            <select
                                value={selectedProject}
                                onChange={e => setSelectedProject(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:border-indigo-500 outline-none"
                            >
                                <option value="">Todos os Projetos</option>
                                {projetos.map(proj => (
                                    <option key={proj.id} value={proj.id}>
                                        {proj.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* ─── VISÃO 1: CALENDÁRIO MENSAL (Google Agenda Style) ─── */}
                {currentTab === 'calendario' && viewMode === 'calendario' ? (
                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
                        {/* Calendar Header Navigation */}
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <h2 className="text-base sm:text-lg font-bold text-slate-800 capitalize">
                                    {monthName}
                                </h2>
                                <button
                                    onClick={jumpToToday}
                                    className="px-3 py-1 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 text-xs font-bold transition-colors"
                                >
                                    Hoje
                                </button>
                            </div>

                            <div className="flex items-center gap-1">
                                <button
                                    onClick={prevMonth}
                                    className="w-8 h-8 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 text-xs transition-colors"
                                    title="Mês anterior"
                                >
                                    <i className="fas fa-chevron-left"></i>
                                </button>
                                <button
                                    onClick={nextMonth}
                                    className="w-8 h-8 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 text-xs transition-colors"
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
                                    return <div key={`empty-${index}`} className="min-h-[85px] sm:min-h-[105px] bg-slate-50/40 rounded-2xl border border-transparent"></div>;
                                }

                                return (
                                    <div
                                        key={item.dateStr}
                                        className={`min-h-[85px] sm:min-h-[105px] p-2 rounded-2xl border transition-all flex flex-col justify-between ${
                                            item.isToday
                                                ? 'bg-indigo-50/50 border-indigo-200 shadow-xs'
                                                : item.events.length > 0
                                                ? 'bg-white border-slate-200 hover:border-indigo-300 shadow-xs'
                                                : 'bg-white border-slate-100 hover:border-slate-200'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                                                item.isToday ? 'bg-indigo-600 text-white' : 'text-slate-700'
                                            }`}>
                                                {item.dayNumber}
                                            </span>
                                            {item.events.length > 0 && (
                                                <span className="text-[10px] font-bold text-indigo-600">
                                                    {item.events.length} roda(s)
                                                </span>
                                            )}
                                        </div>

                                        {/* Event Pills */}
                                        <div className="mt-1 space-y-1 overflow-y-auto max-h-16 scrollbar-none">
                                            {item.events.map(ev => (
                                                <div
                                                    key={ev.id}
                                                    onClick={() => setSelectedAgenda(ev)}
                                                    className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold truncate cursor-pointer shadow-xs transition-transform hover:scale-[1.02]"
                                                    title={`${ev.titulo} (${ev.hora?.substring(0, 5)})`}
                                                >
                                                    <span className="opacity-80 mr-1">{ev.hora?.substring(0, 5)}</span>
                                                    <span>{ev.titulo}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : null}

                {/* ─── VISÃO 2: CARDS / LISTA DE AGENDAS ─── */}
                {(currentTab !== 'calendario' || viewMode === 'grid') && (
                    <div className="space-y-4">
                        {filteredList.length === 0 ? (
                            <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
                                <div className="w-16 h-16 rounded-3xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-4 text-2xl">
                                    <i className="fas fa-calendar-times"></i>
                                </div>
                                <h3 className="text-base font-bold text-slate-800">Nenhuma agenda encontrada</h3>
                                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                                    {searchQuery || selectedProject
                                        ? 'Nenhum resultado corresponde aos filtros aplicados.'
                                        : currentTab === 'canceladas'
                                        ? 'Nenhuma roda cancelada no histórico.'
                                        : currentTab === 'removidas'
                                        ? 'Você não possui participações removidas.'
                                        : currentTab === 'passadas'
                                        ? 'Nenhuma sessão passada registrada.'
                                        : 'Você ainda não possui agendas futuras. Crie sua primeira roda de composição!'}
                                </p>
                                {currentTab === 'calendario' && (
                                    <button
                                        onClick={() => setIsCreateOpen(true)}
                                        className="mt-5 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/30"
                                    >
                                        Criar Nova Roda
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                {/* Barra de Seleção e Ações em Lote */}
                                {selectableAgendas.length > 0 && (
                                    <div className="bg-white rounded-2xl p-3 sm:px-4 sm:py-3 border border-slate-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                                <input
                                                    type="checkbox"
                                                    checked={allSelectableSelected}
                                                    ref={input => {
                                                        if (input) {
                                                            input.indeterminate = !allSelectableSelected && someSelectableSelected;
                                                        }
                                                    }}
                                                    onChange={handleToggleSelectAll}
                                                    className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                />
                                                <span className="text-xs font-bold text-slate-700">
                                                    {allSelectableSelected ? 'Desmarcar todas' : 'Selecionar todas'}
                                                </span>
                                                <span className="text-[11px] font-medium text-slate-400">
                                                    ({selectableAgendas.length} {selectableAgendas.length === 1 ? 'disponível' : 'disponíveis'})
                                                </span>
                                            </label>
                                        </div>

                                        {selectedAgendaIds.length > 0 && (
                                            <div className="flex items-center gap-2 sm:gap-3 ml-auto">
                                                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-xl">
                                                    {selectedAgendaIds.length} selecionada(s)
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedAgendaIds([])}
                                                    className="text-xs text-slate-500 hover:text-slate-800 font-semibold px-2 py-1 transition-colors cursor-pointer"
                                                >
                                                    Limpar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setIsBulkCancelOpen(true)}
                                                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm shadow-rose-600/30 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                                                >
                                                    <i className="fas fa-ban text-xs"></i>
                                                    <span>Cancelar Selecionadas</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {filteredList.map(agenda => {
                                    const isGerente = Number(agenda.gerente_id) === Number(currentUser?.id);
                                    const canCancel = (isGerente || isAdmin) && agenda.status !== 'cancelada';
                                    const isSelected = selectedAgendaIds.includes(agenda.id);
                                    const minhaParticipacao = agenda.participantes?.find(p => Number(p.user_id) === Number(currentUser?.id));
                                    const ativosCount = agenda.participantes?.filter(p => p.status === 'ativo')?.length || 0;
                                    const participantesValidos = (agenda.participantes || []).filter(p => p.status !== 'removido');

                                    return (
                                        <div
                                            key={agenda.id}
                                            onClick={() => setSelectedAgenda(agenda)}
                                            className={`bg-white rounded-3xl p-5 border transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden ${
                                                isSelected
                                                    ? 'border-indigo-400 ring-2 ring-indigo-500/20 shadow-md bg-indigo-50/10'
                                                    : 'border-slate-100 hover:border-indigo-200 shadow-sm hover:shadow-md'
                                            }`}
                                        >
                                            {/* Accent Top Bar */}
                                            <div className={`absolute top-0 left-0 right-0 h-1.5 ${
                                                agenda.status === 'cancelada'
                                                    ? 'bg-rose-500'
                                                    : agenda.status === 'remarcada'
                                                    ? 'bg-amber-500'
                                                    : 'bg-indigo-600'
                                            }`}></div>

                                            <div>
                                                {/* Header & Badges */}
                                                <div className="flex items-center justify-between gap-2 mb-3">
                                                    <div className="flex items-center gap-2">
                                                        {canCancel && (
                                                            <label
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="flex items-center cursor-pointer p-0.5 rounded-md hover:bg-slate-100 transition-colors"
                                                                title={isSelected ? 'Desmarcar esta agenda' : 'Selecionar para cancelamento'}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isSelected}
                                                                    onChange={() => toggleSelectAgenda(agenda.id)}
                                                                    className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                                />
                                                            </label>
                                                        )}

                                                        <div className="flex items-center gap-1.5">
                                                            {isGerente ? (
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-100 text-purple-700">
                                                                    👑 Facilitador
                                                                </span>
                                                            ) : (
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-100 text-slate-700">
                                                                    Convidado
                                                                </span>
                                                            )}

                                                            {agenda.is_public && (
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700">
                                                                    Pública
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                        agenda.status === 'cancelada'
                                                            ? 'bg-rose-100 text-rose-700'
                                                            : agenda.status === 'remarcada'
                                                            ? 'bg-amber-100 text-amber-700'
                                                            : 'bg-indigo-100 text-indigo-700'
                                                    }`}>
                                                        {agenda.status_label || agenda.status}
                                                    </span>
                                                </div>

                                                {/* Title */}
                                                <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                                                    {agenda.titulo}
                                                </h3>

                                                {/* Date & Time */}
                                                <div className="mt-3 flex items-center gap-3 text-xs text-slate-600 font-semibold">
                                                    <span className="flex items-center gap-1.5">
                                                        <i className="fas fa-calendar-alt text-indigo-600 text-xs"></i>
                                                        {agenda.data ? new Date(agenda.data + 'T00:00:00').toLocaleDateString('pt-BR') : ''}
                                                    </span>
                                                    <span>•</span>
                                                    <span className="flex items-center gap-1.5">
                                                        <i className="fas fa-clock text-indigo-600 text-xs"></i>
                                                        {agenda.hora?.substring(0, 5)} ({agenda.duracao_minutos} min)
                                                    </span>
                                                </div>

                                                {/* Project & Cost */}
                                                <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                                    {agenda.projeto ? (
                                                        <span className="truncate flex items-center gap-1.5">
                                                            <i className="fas fa-folder text-slate-400"></i>
                                                            <span>Projeto: <strong>{agenda.projeto.name}</strong></span>
                                                        </span>
                                                    ) : <span />}
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[10px] shrink-0">
                                                        <i className="fas fa-coins text-amber-500 text-[9px]"></i>
                                                        {agenda.custo_roda_creditos ?? 0} cr
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Footer with Participants Avatars & Status */}
                                            <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                                                {/* Avatars Stack */}
                                                <div className="flex items-center -space-x-2 overflow-hidden">
                                                    {participantesValidos.slice(0, 4).map(part => {
                                                        const pUser = part.usuario || {};
                                                        const photo = getComposerPhoto(pUser);
                                                        return (
                                                            <div
                                                                key={part.id}
                                                                className="w-7 h-7 rounded-full bg-slate-200 border-2 border-white overflow-hidden text-[10px] font-bold text-slate-700 flex items-center justify-center shrink-0"
                                                                title={pUser.nome_artistico || pUser.name}
                                                            >
                                                                {photo ? (
                                                                    <img
                                                                        src={photo}
                                                                        alt=""
                                                                        loading="eager"
                                                                        decoding="async"
                                                                        className="w-full h-full object-cover"
                                                                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                                                    />
                                                                ) : (
                                                                    (pUser.nome_artistico || pUser.name || 'C')[0].toUpperCase()
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                    {participantesValidos.length > 4 && (
                                                        <div className="w-7 h-7 rounded-full bg-slate-100 border-2 border-white text-[9px] font-bold text-slate-500 flex items-center justify-center shrink-0">
                                                            +{participantesValidos.length - 4}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Action Hint */}
                                                <div className="text-xs font-bold text-indigo-600 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                                                    <span>Ver Detalhes</span>
                                                    <i className="fas fa-chevron-right text-[10px]"></i>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>

            {/* Modal de Criação / Edição de Agenda */}
            {isCreateOpen && (
                <CreateAgendaModal
                    isOpen={isCreateOpen}
                    onClose={() => {
                        setIsCreateOpen(false);
                        setEditingAgenda(null);
                    }}
                    projetos={projetos}
                    parceiros={parceiros}
                    sugeridos={sugeridos}
                    editingAgenda={editingAgenda}
                    custoGuiaPadrao={custoGuiaPadrao}
                />
            )}

            {/* Modal de Detalhes da Roda de Composição */}
            {Boolean(selectedAgenda) && (
                <AgendaDetailsModal
                    isOpen={Boolean(selectedAgenda)}
                    onClose={() => setSelectedAgenda(null)}
                    agenda={selectedAgenda}
                    currentUserId={currentUser?.id}
                    currentUser={currentUser}
                    parceiros={parceiros}
                    pendingAcceptAgendaId={pendingAcceptId}
                    onClearPendingAccept={() => setPendingAcceptId(null)}
                    onEditAgenda={(ag) => {
                        setSelectedAgenda(null);
                        setEditingAgenda(ag);
                        setIsCreateOpen(true);
                    }}
                    agendaList={navigationList}
                    onNavigateAgenda={(nextAgenda) => setSelectedAgenda(nextAgenda)}
                />
            )}

            {/* Modal de Cancelamento de Múltiplas Agendas (Lote) */}
            {isBulkCancelOpen && (
                <BulkCancelModal
                    isOpen={isBulkCancelOpen}
                    onClose={() => setIsBulkCancelOpen(false)}
                    onSuccess={() => {
                        setIsBulkCancelOpen(false);
                        setSelectedAgendaIds([]);
                    }}
                    selectedAgendas={selectedAgendasObjects}
                />
            )}

            {/* Barra Flutuante de Cancelamento em Lote */}
            {selectedAgendaIds.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700/60 backdrop-blur-md flex items-center gap-3 sm:gap-4 animate-in slide-in-from-bottom-5 duration-200 max-w-[92vw]">
                    <div className="flex items-center gap-2 text-xs font-bold whitespace-nowrap">
                        <span className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-[11px] font-black">
                            {selectedAgendaIds.length}
                        </span>
                        <span className="hidden sm:inline">agenda(s) selecionada(s)</span>
                        <span className="sm:hidden">selecionada(s)</span>
                    </div>
                    <div className="h-4 w-px bg-slate-700"></div>
                    <button
                        type="button"
                        onClick={() => setSelectedAgendaIds([])}
                        className="text-xs text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                        Desmarcar
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsBulkCancelOpen(true)}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/30 flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap"
                    >
                        <i className="fas fa-ban text-xs"></i>
                        <span>Cancelar Selecionadas</span>
                    </button>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
