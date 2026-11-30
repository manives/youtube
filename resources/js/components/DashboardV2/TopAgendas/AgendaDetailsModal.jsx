import React, { useState, useEffect, useRef, useMemo } from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';
import RescheduleModal from './RescheduleModal';
import CancelAgendaModal from './CancelAgendaModal';
import MicroCheckoutModal from './MicroCheckoutModal';
import { broadcastTopAgendaChange } from '@/Utils/topAgendasSync';
import { getComposerPhotoUrl, preloadUserAvatars } from '@/Utils/imagePreloader';

const getComposerPhoto = getComposerPhotoUrl;

export default function AgendaDetailsModal({
    isOpen,
    onClose,
    agenda,
    currentUserId,
    currentUser = {},
    parceiros = [],
    pendingAcceptAgendaId = null,
    onClearPendingAccept = () => {},
    onEditAgenda = null,
    agendaList = [],
    onNavigateAgenda = null,
}) {
    if (!isOpen || !agenda) return null;

    const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
    const [isCancelOpen, setIsCancelOpen] = useState(false);
    const [isMicroCheckoutOpen, setIsMicroCheckoutOpen] = useState(false);
    const [isAddParticipantOpen, setIsAddParticipantOpen] = useState(false);
    const [selectedNewParticipant, setSelectedNewParticipant] = useState('');
    const [activeSection, setActiveSection] = useState('participantes'); // 'participantes' | 'logs'
    const [liveBalance, setLiveBalance] = useState({
        credits: Number(currentUser?.credits || 0),
        creditos_rodas: Number(currentUser?.creditos_rodas || 0),
        saldo_rodas_total: Number(currentUser?.saldo_rodas_total ?? (Number(currentUser?.credits || 0) + Number(currentUser?.creditos_rodas || 0))),
    });
    const autoAcceptTriggeredRef = useRef(null);

    // Sistema de Navegação Sequencial entre Agendas
    const currentIndex = useMemo(() => {
        if (!agenda || !Array.isArray(agendaList) || agendaList.length === 0) return -1;
        return agendaList.findIndex(a => Number(a.id) === Number(agenda.id));
    }, [agenda?.id, agendaList]);

    const totalAgendas = Array.isArray(agendaList) ? agendaList.length : 0;
    const hasPrev = currentIndex > 0;
    const hasNext = currentIndex >= 0 && currentIndex < totalAgendas - 1;
    const showNavigation = totalAgendas > 1 && currentIndex !== -1 && Boolean(onNavigateAgenda);

    const prevAgenda = hasPrev ? agendaList[currentIndex - 1] : null;
    const nextAgenda = hasNext ? agendaList[currentIndex + 1] : null;

    const goToPrev = () => {
        if (hasPrev && onNavigateAgenda && prevAgenda) {
            setIsRescheduleOpen(false);
            setIsCancelOpen(false);
            setIsMicroCheckoutOpen(false);
            setIsAddParticipantOpen(false);
            setSelectedNewParticipant('');
            onNavigateAgenda(prevAgenda);
        }
    };

    const goToNext = () => {
        if (hasNext && onNavigateAgenda && nextAgenda) {
            setIsRescheduleOpen(false);
            setIsCancelOpen(false);
            setIsMicroCheckoutOpen(false);
            setIsAddParticipantOpen(false);
            setSelectedNewParticipant('');
            onNavigateAgenda(nextAgenda);
        }
    };

    // Reseta sub-modais quando a agenda exibida mudar
    useEffect(() => {
        setIsRescheduleOpen(false);
        setIsCancelOpen(false);
        setIsMicroCheckoutOpen(false);
        setIsAddParticipantOpen(false);
        setSelectedNewParticipant('');
    }, [agenda?.id]);

    // Pré-carrega avatares dos participantes desta agenda e das agendas vizinhas (setas)
    useEffect(() => {
        const usersToPreload = [];
        const collectFromAgenda = (ag) => {
            if (!ag) return;
            if (ag.gerente) usersToPreload.push(ag.gerente);
            (ag.participantes || []).forEach((part) => {
                if (part?.usuario) usersToPreload.push(part.usuario);
            });
        };

        collectFromAgenda(agenda);
        collectFromAgenda(prevAgenda);
        collectFromAgenda(nextAgenda);

        if (usersToPreload.length > 0) {
            preloadUserAvatars(usersToPreload, { concurrency: 6, priority: 'high' });
        }
    }, [agenda, prevAgenda, nextAgenda]);

    // Navegação via Teclado (Setas Esquerda e Direita)
    useEffect(() => {
        if (!isOpen || !showNavigation) return;

        const handleKeyDown = (e) => {
            if (isRescheduleOpen || isCancelOpen || isMicroCheckoutOpen || isAddParticipantOpen) return;
            if (document.querySelector('.swal2-container')) return;

            const target = e.target;
            if (
                target &&
                (target.tagName === 'INPUT' ||
                 target.tagName === 'TEXTAREA' ||
                 target.tagName === 'SELECT' ||
                 target.isContentEditable)
            ) {
                return;
            }

            if (e.key === 'ArrowLeft' && hasPrev) {
                e.preventDefault();
                goToPrev();
            } else if (e.key === 'ArrowRight' && hasNext) {
                e.preventDefault();
                goToNext();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        isOpen,
        showNavigation,
        hasPrev,
        hasNext,
        isRescheduleOpen,
        isCancelOpen,
        isMicroCheckoutOpen,
        isAddParticipantOpen,
        prevAgenda,
        nextAgenda,
    ]);

    const isGerente = Number(agenda.gerente_id) === Number(currentUserId);
    const isAdmin = Boolean(currentUser?.is_admin || ['admin', 'super-admin'].includes(currentUser?.role) || currentUser?.roles?.some(r => ['admin', 'super-admin'].includes(r.slug || r.name)));
    const minhaParticipacao = agenda.participantes?.find(p => Number(p.user_id) === Number(currentUserId));
    const participantesListados = (agenda.participantes || []).filter(p => p.status !== 'removido');
    const custoRoda = Math.max(0, Number(agenda.custo_roda_creditos || 0));
    const custoGuia = Number(agenda.custo_guia_estimado || 150).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const diasPrazo = Number(agenda.prazo_cancelamento_dias || 2);
    const textoPrazoDias = diasPrazo === 1 ? '1 dia antes' : `${diasPrazo} dias antes`;
    const dataRodaObj = agenda.data_hora ? new Date(agenda.data_hora) : null;
    const prazoCancelamentoObj = agenda.prazo_cancelamento
        ? new Date(agenda.prazo_cancelamento)
        : (dataRodaObj ? new Date(dataRodaObj.getTime() - diasPrazo * 24 * 60 * 60 * 1000) : null);
    const prazoFormatado = prazoCancelamentoObj ? prazoCancelamentoObj.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
    const dentroPrazoDoisDias = !prazoCancelamentoObj || new Date() <= prazoCancelamentoObj;

    const syncLiveBalance = async () => {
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
            // Mantém último saldo conhecido
        }
        return liveBalance;
    };

    useEffect(() => {
        syncLiveBalance();
    }, [agenda?.id]);

    // Fluxo Inteligente de Aceite: Checagem de Saldo -> Checkout de Créditos (se faltar) -> Micro Checkout de Confirmação
    const iniciarFluxoAceite = async () => {
        if (isGerente) {
            Swal.fire({
                icon: 'info',
                title: 'Você é o Facilitador',
                text: 'Você abriu esta roda de composição e já faz parte dela como facilitador com isenção total de qualquer taxa. Não é necessário realizar checkout.',
                confirmButtonColor: '#4f46e5',
            });
            return;
        }

        if (isAdmin) {
            // Administrador é isento de taxas; abre micro checkout exibindo isenção
            setIsMicroCheckoutOpen(true);
            return;
        }

        const balanceNow = await syncLiveBalance();
        const disponivel = balanceNow.saldo_rodas_total;

        if (custoRoda > 0 && disponivel < custoRoda) {
            const faltam = custoRoda - disponivel;
            // Abre diretamente o checkout padrão de créditos da plataforma
            window.dispatchEvent(new CustomEvent('openCreditModal', {
                detail: {
                    agendaContext: {
                        agendaId: agenda.id,
                        titulo: agenda.titulo,
                        required: custoRoda,
                        available: disponivel,
                        missing: faltam,
                    },
                },
            }));
            return;
        }

        // Usuário possui saldo suficiente: abre o Micro Checkout exibindo saldo atual, investimento e saldo restante
        setIsMicroCheckoutOpen(true);
    };

    // Dispara automaticamente o fluxo de aceite quando o usuário chega pelo botão "Eu quero participar"
    useEffect(() => {
        if (
            pendingAcceptAgendaId &&
            Number(pendingAcceptAgendaId) === Number(agenda.id) &&
            autoAcceptTriggeredRef.current !== agenda.id
        ) {
            autoAcceptTriggeredRef.current = agenda.id;
            onClearPendingAccept();
            if (!isGerente && (!minhaParticipacao || minhaParticipacao.status !== 'ativo')) {
                setTimeout(() => {
                    iniciarFluxoAceite();
                }, 200);
            }
        }
    }, [pendingAcceptAgendaId, agenda?.id]);

    // Retoma automaticamente o fluxo de aceite após compra de créditos no CreditPurchaseModal
    useEffect(() => {
        const handleCreditsUpdated = (e) => {
            const ctx = e?.detail?.agendaContext;
            if (ctx && Number(ctx.agendaId) === Number(agenda.id)) {
                setTimeout(() => {
                    iniciarFluxoAceite();
                }, 600);
            } else {
                syncLiveBalance();
            }
        };
        window.addEventListener('creditsUpdated', handleCreditsUpdated);
        return () => window.removeEventListener('creditsUpdated', handleCreditsUpdated);
    }, [agenda?.id]);

    // Opção explícita de desistência manual ("Cancelar minha participação") com regra de 50%
    const handleCancelarMinhaParticipacao = () => {
        const investido = Number(minhaParticipacao?.creditos_investidos || 0);
        const estornoPrevisto = dentroPrazoDoisDias ? Math.floor(investido / 2) : 0;
        const retidoPrevisto = investido - estornoPrevisto;

        Swal.fire({
            icon: 'warning',
            title: 'Cancelar minha participação?',
            html: `
                <div class="text-left text-xs space-y-2 text-slate-600">
                    <p>Você está prestes a cancelar sua participação na roda <strong>${agenda.titulo}</strong>.</p>
                    ${investido > 0 ? `
                        <div class="p-3 rounded-xl ${dentroPrazoDoisDias ? 'bg-amber-50 border border-amber-200 text-amber-900' : 'bg-rose-50 border border-rose-200 text-rose-900'}">
                            <div class="font-bold mb-1">${dentroPrazoDoisDias ? `⏳ Dentro do prazo de até ${textoPrazoDias} da roda:` : `⚠️ Fora do prazo limite de ${textoPrazoDias} da roda:`}</div>
                            <div>• Créditos investidos: <strong>${investido} créditos</strong></div>
                            <div>• Créditos retidos (50% infraestrutura/guia): <strong>${retidoPrevisto} créditos</strong></div>
                            <div>• Créditos estornados exclusivamente para futuras rodas: <strong>${estornoPrevisto} créditos</strong></div>
                        </div>
                    ` : '<p>Como ainda não houve débito de créditos, sua inscrição será cancelada sem cobrança.</p>'}
                </div>
            `,
            input: 'text',
            inputPlaceholder: 'Informe o motivo do cancelamento (opcional)...',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, cancelar minha participação',
            cancelButtonText: 'Voltar',
            customClass: {
                input: '!rounded-2xl',
            },
        }).then(async (result) => {
            if (!result.isConfirmed) return;
            try {
                const res = await axios.post(route('topagendas.participacao.cancelar', agenda.id), {
                    motivo: result.value || null,
                });
                if (res.data?.success) {
                    window.dispatchEvent(new CustomEvent('creditsUpdated'));
                    broadcastTopAgendaChange({ action: 'participacao_cancelada', agendaId: agenda.id });
                    router.reload({ preserveScroll: true });
                    Swal.fire({
                        icon: 'info',
                        title: 'Participação Cancelada',
                        text: res.data.message,
                        timer: 3200,
                        showConfirmButton: false,
                    });
                }
            } catch (err) {
                Swal.fire('Erro', err.response?.data?.message || 'Não foi possível cancelar sua participação.', 'error');
            }
        });
    };

    const handleDeclinar = () => {
        Swal.fire({
            title: 'Recusar Convite?',
            text: 'Deseja informar um motivo (opcional)?',
            input: 'text',
            inputPlaceholder: 'Ex: Conflito de agenda ou viagem...',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Recusar Convite',
            cancelButtonText: 'Voltar',
            customClass: {
                input: '!rounded-2xl',
            },
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('topagendas.declinar', agenda.id), {
                    motivo: result.value || null,
                }, {
                    preserveScroll: true,
                    onSuccess: () => {
                        broadcastTopAgendaChange({ action: 'declinado', agendaId: agenda.id });
                        Swal.fire({
                            icon: 'info',
                            title: 'Convite Recusado',
                            text: 'O facilitador da roda foi notificado.',
                            timer: 2500,
                            showConfirmButton: false,
                        });
                    }
                });
            }
        });
    };

    const handleRemoverParticipante = (userId, userName) => {
        Swal.fire({
            title: `Remover ${userName}?`,
            html: `
                <div class="text-left space-y-3 pt-1">
                    <p class="text-slate-600 text-sm text-center">
                        O compositor será marcado como removido e não participará da sessão.
                    </p>
                    <div>
                        <input
                            id="swal-motivo"
                            type="text"
                            class="swal2-input !m-0 !w-full !rounded-2xl !text-sm !box-border"
                            placeholder="Motivo da remoção (opcional)..."
                        />
                    </div>
                    <label class="flex items-center gap-2.5 pt-1 px-1 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            id="swal-remover-futuras"
                            class="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500 cursor-pointer"
                        />
                        <span class="text-sm font-medium text-slate-700">
                            Deseja remover o compositor de todas as agendas futuras?
                        </span>
                    </label>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Remover Participante',
            cancelButtonText: 'Cancelar',
            customClass: {
                popup: '!rounded-3xl',
            },
            preConfirm: () => {
                const motivoInput = document.getElementById('swal-motivo');
                const removerFuturasInput = document.getElementById('swal-remover-futuras');
                return {
                    motivo: motivoInput ? motivoInput.value.trim() : '',
                    removerFuturas: removerFuturasInput ? Boolean(removerFuturasInput.checked) : false,
                };
            },
        }).then((result) => {
            if (result.isConfirmed) {
                const motivo = result.value?.motivo || null;
                const removerFuturas = result.value?.removerFuturas || false;

                router.delete(route('topagendas.participantes.remover', { id: agenda.id, userId: userId }), {
                    data: {
                        motivo: motivo,
                        remover_futuras: removerFuturas,
                    },
                    preserveScroll: true,
                    onSuccess: () => {
                        broadcastTopAgendaChange({ action: 'participante_removido', agendaId: agenda.id, userId });
                        Swal.fire({
                            icon: 'success',
                            title: 'Participante Removido',
                            text: removerFuturas
                                ? 'Participante removido desta e das agendas futuras.'
                                : undefined,
                            timer: 2000,
                            showConfirmButton: false,
                        });
                    }
                });
            }
        });
    };

    const handleAdicionarParticipante = (e) => {
        e.preventDefault();
        if (!selectedNewParticipant) return;

        router.post(route('topagendas.participantes.adicionar', agenda.id), {
            user_id: selectedNewParticipant,
            papel: 'participante',
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setSelectedNewParticipant('');
                setIsAddParticipantOpen(false);
                broadcastTopAgendaChange({ action: 'participante_adicionado', agendaId: agenda.id });
                Swal.fire({
                    icon: 'success',
                    title: 'Convite Enviado!',
                    text: 'O compositor parceiro foi notificado imediatamente nas 3 camadas.',
                    timer: 2000,
                    showConfirmButton: false,
                });
            }
        });
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'ativo':
                return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800"><i className="fas fa-check-circle"></i> Confirmado</span>;
            case 'pendente':
                return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800"><i className="fas fa-hourglass-half"></i> Pendente</span>;
            case 'cancelado':
                return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800"><i className="fas fa-ban"></i> Cancelado</span>;
            case 'declinado':
                return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700"><i className="fas fa-times-circle"></i> Declinado</span>;
            case 'removido':
                return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800"><i className="fas fa-user-slash"></i> Removido</span>;
            default:
                return <span className="px-2 py-0.5 rounded text-[11px] bg-slate-100">{status}</span>;
        }
    };

    const getFinanceiroBadge = (part) => {
        if (!part || part.papel === 'gerente') return null;
        switch (part.status_financeiro) {
            case 'pago':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <i className="fas fa-coins text-amber-500"></i>
                        {part.creditos_investidos > 0 ? `Pago (${part.creditos_investidos} cr)` : 'Isento (0 cr)'}
                    </span>
                );
            case 'estornado_parcial':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200" title={`Retidos: ${part.creditos_retidos || 0} cr | Devolvidos p/ Rodas: ${part.creditos_estornados_rodas || 0} cr`}>
                        Estorno 50% ({part.creditos_estornados_rodas || 0} cr rodas)
                    </span>
                );
            case 'cancelado_por_prazo':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        Cancelado p/ Prazo
                    </span>
                );
            case 'estornado_integral':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                        Estornado Integral
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                        Pgto Pendente
                    </span>
                );
        }
    };

    const headerNavigation = showNavigation ? (
        <div className="flex items-center bg-slate-100/90 p-0.5 sm:p-1 rounded-2xl border border-slate-200/70 shadow-xs">
            <button
                type="button"
                onClick={goToPrev}
                disabled={!hasPrev}
                title={hasPrev ? `Agenda anterior: ${prevAgenda?.titulo || ''} (Seta ←)` : 'Primeira agenda'}
                aria-label="Agenda anterior"
                className="w-7 h-7 rounded-xl flex items-center justify-center text-slate-600 hover:text-indigo-600 hover:bg-white disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition-all cursor-pointer disabled:cursor-not-allowed active:scale-95"
            >
                <i className="fas fa-chevron-left text-xs"></i>
            </button>

            <div 
                className="px-1.5 sm:px-2 text-[11px] font-bold text-slate-600 flex items-center gap-1 select-none"
                title={`Exibindo agenda ${currentIndex + 1} de ${totalAgendas}. Use as setas do teclado (← / →) para navegar.`}
            >
                <span className="text-indigo-600 font-extrabold">{currentIndex + 1}</span>
                <span className="text-slate-400 font-normal text-[10px]">/</span>
                <span>{totalAgendas}</span>
            </div>

            <button
                type="button"
                onClick={goToNext}
                disabled={!hasNext}
                title={hasNext ? `Próxima agenda: ${nextAgenda?.titulo || ''} (Seta →)` : 'Última agenda'}
                aria-label="Próxima agenda"
                className="w-7 h-7 rounded-xl flex items-center justify-center text-slate-600 hover:text-indigo-600 hover:bg-white disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition-all cursor-pointer disabled:cursor-not-allowed active:scale-95"
            >
                <i className="fas fa-chevron-right text-xs"></i>
            </button>
        </div>
    ) : null;

    return (
        <>
            <div 
                className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
                style={{ zIndex: 10000 }}
            >
                {/* Botão Flutuante Esquerdo (Anterior) - Desktop / Tablets */}
                {showNavigation && (
                    <button
                        type="button"
                        onClick={goToPrev}
                        disabled={!hasPrev}
                        title={hasPrev ? `Agenda anterior: ${prevAgenda?.titulo || ''} (←)` : 'Primeira agenda'}
                        aria-label="Agenda anterior"
                        className={`hidden md:flex items-center justify-center w-11 h-11 lg:w-12 lg:h-12 rounded-full fixed left-3 lg:left-6 top-1/2 -translate-y-1/2 z-[10001] shadow-xl border transition-all duration-200 group ${
                            hasPrev
                                ? 'bg-white/95 hover:bg-white text-slate-700 hover:text-indigo-600 border-white/80 hover:scale-110 active:scale-95 cursor-pointer backdrop-blur-md shadow-slate-950/20'
                                : 'bg-white/30 text-white/40 border-white/10 cursor-not-allowed opacity-0 md:opacity-25 pointer-events-none'
                        }`}
                    >
                        <i className="fas fa-chevron-left text-sm sm:text-base transition-transform group-hover:-translate-x-0.5"></i>
                    </button>
                )}

                <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden relative">
                    <ModalHeader
                        title={agenda.titulo}
                        subtitle={
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-medium mt-0.5">
                                <span>Facilitador: <strong className="text-slate-700">{agenda.gerente?.nome_artistico || agenda.gerente?.name}</strong></span>
                                {agenda.projeto && (
                                    <>
                                        <span>•</span>
                                        <span>Projeto: <strong className="text-slate-700">{agenda.projeto?.name}</strong></span>
                                    </>
                                )}
                                {agenda.is_public && (
                                    <span className="ml-1 px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        PÚBLICA
                                    </span>
                                )}
                            </div>
                        }
                        icon="fas fa-music"
                        iconBgColor="bg-indigo-50"
                        iconTextColor="text-indigo-600"
                        iconBorderColor="border-indigo-100/60"
                        actions={headerNavigation}
                        onClose={onClose}
                        roundedTop="rounded-t-3xl"
                    />

                    <div className="p-6 overflow-y-auto space-y-5 flex-1">
                        {/* Info Ribbon */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <div>
                                <span className="block text-[10px] font-bold text-slate-400 uppercase">Data e Hora</span>
                                <span className="text-xs sm:text-sm font-bold text-slate-800">
                                    {agenda.data ? new Date(String(agenda.data).substring(0, 10) + 'T00:00:00').toLocaleDateString('pt-BR') : ''} às {agenda.hora?.substring(0, 5)}
                                </span>
                            </div>
                            <div>
                                <span className="block text-[10px] font-bold text-slate-400 uppercase">Custo da Roda</span>
                                <span className="text-xs sm:text-sm font-black text-amber-600 flex items-center gap-1">
                                    <i className="fas fa-coins text-amber-500"></i>
                                    {custoRoda} {custoRoda === 1 ? 'crédito' : 'créditos'}
                                </span>
                            </div>
                            <div>
                                <span className="block text-[10px] font-bold text-slate-400 uppercase">Guia Estimada</span>
                                <span className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1">
                                    <i className="fas fa-coins text-amber-500"></i>
                                    {custoGuia} {Number(agenda.custo_guia_estimado) === 1 ? 'crédito' : 'créditos'}
                                </span>
                            </div>
                            <div>
                                <span className="block text-[10px] font-bold text-slate-400 uppercase">Confirmados</span>
                                <span className="text-xs sm:text-sm font-bold text-slate-800">
                                    {agenda.participantes?.filter(p => p.status === 'ativo')?.length || 0} ativos
                                </span>
                            </div>
                        </div>

                        {/* Box de Transparência Financeira e Regra de 2 Dias */}
                        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 space-y-1.5 text-xs text-amber-950">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-extrabold uppercase tracking-wider text-[11px] text-amber-800 flex items-center gap-1.5">
                                    <i className="fas fa-shield-alt text-amber-600"></i>
                                    Transparência de Investimento & Prazo Limite
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full bg-white border border-amber-200 text-[11px] font-bold text-slate-700">
                                    Seu Saldo p/ Rodas: <strong className="text-amber-700">{liveBalance.saldo_rodas_total} cr</strong>
                                    {liveBalance.creditos_rodas > 0 && ` (${liveBalance.creditos_rodas} exclusivos de rodas)`}
                                </span>
                            </div>
                            <p className="text-[11px] text-amber-900 leading-relaxed">
                                O custo de <strong>{custoRoda} créditos</strong> contempla a <strong>infraestrutura da plataforma e a produção da guia musical</strong> (estimada em {custoGuia} créditos).
                            </p>
                            {prazoFormatado && (
                                <p className="text-[11px] text-amber-800 leading-relaxed">
                                    ⏳ <strong>Regra de Cancelamento ({textoPrazoDias} — {prazoFormatado}):</strong> o participante tem até {textoPrazoDias} da data da roda para cancelar sem penalidade integral. Inscrições não confirmadas no prazo são canceladas automaticamente. Após pagamento, cancelamentos retêm <strong>50% dos créditos</strong> e devolvem <strong>50% exclusivamente como créditos para futuras rodas</strong>.
                                </p>
                            )}
                        </div>

                        {/* Local / Link da Sala TopRodas */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                            <div>
                                <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                                    <i className="fas fa-video text-indigo-600"></i>
                                    <span>Espaço de Colaboração (TopAgendas)</span>
                                </div>
                                <p className="text-xs text-indigo-700 mt-0.5 truncate max-w-md">
                                    {agenda.local_ou_link || `Sala de Sessão: ${agenda.sala_top_rodas_id || 'Virtual'}`}
                                </p>
                            </div>
                            {agenda.local_ou_link && (
                                <a
                                    href={agenda.local_ou_link.startsWith('http') ? agenda.local_ou_link : `https://${agenda.local_ou_link}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all"
                                >
                                    <span>Acessar Sala</span>
                                    <i className="fas fa-external-link-alt text-[10px]"></i>
                                </a>
                            )}
                        </div>

                        {/* Descrição / Pauta */}
                        {agenda.descricao && (
                            <div>
                                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Pauta & Detalhes</h4>
                                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                                    {agenda.descricao}
                                </div>
                            </div>
                        )}

                        {/* Banner de Cancelamento se cancelada */}
                        {agenda.status === 'cancelada' && (
                            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200">
                                <div className="flex items-center gap-2 text-rose-800 text-xs font-bold">
                                    <i className="fas fa-ban text-rose-600"></i>
                                    <span>Esta roda de composição foi cancelada</span>
                                </div>
                                {agenda.motivo_cancelamento && (
                                    <p className="text-xs text-rose-700 mt-1">
                                        <strong>Motivo:</strong> {agenda.motivo_cancelamento}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Facilitador da Roda (Organizador isento de qualquer taxa) */}
                        {isGerente && agenda.status !== 'cancelada' && (
                            <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-2xl border border-indigo-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-sm shadow-sm shadow-indigo-600/30">
                                        <i className="fas fa-crown text-amber-300"></i>
                                    </span>
                                    <div>
                                        <span className="text-xs font-bold text-slate-800 block">Você é o Facilitador desta Roda</span>
                                        <span className="text-[11px] text-indigo-600 font-medium">Inscrito como organizador • Isento de qualquer taxa</span>
                                    </div>
                                </div>
                                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1.5 self-start sm:self-auto">
                                    <i className="fas fa-check-circle text-emerald-600"></i>
                                    Confirmado (Isento)
                                </span>
                            </div>
                        )}

                        {/* Ações do Participante (Eu quero participar / Confirmar / Cancelar minha participação / Recusar) */}
                        {!isGerente && (minhaParticipacao || agenda.is_public) && agenda.status !== 'cancelada' && (
                            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                <div className="space-y-1">
                                    <span className="text-xs font-bold text-slate-800 block">Sua Participação</span>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {minhaParticipacao ? getStatusBadge(minhaParticipacao.status) : (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">
                                                Roda Pública Aberta
                                            </span>
                                        )}
                                        {minhaParticipacao && getFinanceiroBadge(minhaParticipacao)}
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                    {(!minhaParticipacao || minhaParticipacao.status !== 'ativo') && (
                                        <button
                                            type="button"
                                            onClick={iniciarFluxoAceite}
                                            className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 transition-colors"
                                        >
                                            <i className={minhaParticipacao && minhaParticipacao.status === 'cancelado' ? 'fas fa-redo' : 'fas fa-check-circle'}></i>
                                            <span>
                                                {isAdmin 
                                                    ? 'Confirmar Presença (Isento)' 
                                                    : (minhaParticipacao && minhaParticipacao.status === 'cancelado'
                                                        ? `Inscrever-se Novamente (${custoRoda} cr)`
                                                        : `Eu quero participar (${custoRoda} cr)`)}
                                            </span>
                                        </button>
                                    )}

                                    {minhaParticipacao && ['ativo', 'pendente'].includes(minhaParticipacao.status) && (
                                        <button
                                            type="button"
                                            onClick={handleCancelarMinhaParticipacao}
                                            className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                                        >
                                            <i className="fas fa-user-times"></i>
                                            <span>Cancelar minha participação</span>
                                        </button>
                                    )}

                                    {minhaParticipacao && minhaParticipacao.status === 'pendente' && (
                                        <button
                                            type="button"
                                            onClick={handleDeclinar}
                                            className="flex-1 sm:flex-none px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                                        >
                                            <i className="fas fa-times"></i>
                                            <span>Recusar</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Seletor de Abas Internas (Participantes vs Histórico de Logs) */}
                        <div>
                            <div className="flex items-center gap-2 border-b border-slate-200 pb-2 mb-3">
                                <button
                                    onClick={() => setActiveSection('participantes')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                        activeSection === 'participantes'
                                            ? 'bg-slate-900 text-white'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Participantes ({participantesListados.length})
                                </button>
                                <button
                                    onClick={() => setActiveSection('logs')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                        activeSection === 'logs'
                                            ? 'bg-slate-900 text-white'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Histórico & Auditoria
                                </button>

                                {isGerente && agenda.status !== 'cancelada' && activeSection === 'participantes' && (
                                    <button
                                        onClick={() => setIsAddParticipantOpen(!isAddParticipantOpen)}
                                        className="ml-auto text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                                    >
                                        <i className="fas fa-user-plus text-[10px]"></i>
                                        <span>Convidar Parceiro</span>
                                    </button>
                                )}
                            </div>

                            {isAddParticipantOpen && isGerente && (
                                <form onSubmit={handleAdicionarParticipante} className="p-3 bg-indigo-50/50 rounded-2xl border border-indigo-100 mb-3 flex items-center gap-2">
                                    <select
                                        required
                                        value={selectedNewParticipant}
                                        onChange={e => setSelectedNewParticipant(e.target.value)}
                                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                                    >
                                        <option value="">Selecione um compositor parceiro...</option>
                                        {parceiros
                                            .filter(p => !participantesListados.some(part => Number(part.user_id) === Number(p.id)))
                                            .map(p => (
                                                <option key={p.id} value={p.id}>
                                                    {p.nome_artistico || p.name} ({p.email}) — {(p.saldo_rodas_total ?? p.credits ?? 0)} cr
                                                </option>
                                            ))
                                        }
                                    </select>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shrink-0"
                                    >
                                        Enviar Convite
                                    </button>
                                </form>
                            )}

                            {/* Tab 1: Lista de Participantes */}
                            {activeSection === 'participantes' && (
                                <div className="space-y-2">
                                    {participantesListados.length === 0 ? (
                                        <div className="p-6 text-center text-xs text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                            Nenhum participante na roda.
                                        </div>
                                    ) : (
                                        participantesListados.map(part => {
                                        const user = part.usuario || {};
                                        const isCreator = Number(part.user_id) === Number(agenda.gerente_id);
                                        const saldoUser = Number(user.credits || 0) + Number(user.creditos_rodas || 0);

                                        return (
                                            <div
                                                key={part.id}
                                                className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 hover:border-slate-200 bg-white shadow-xs transition-all"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                                        {getComposerPhoto(user) ? (
                                                            <img
                                                                src={getComposerPhoto(user)}
                                                                alt=""
                                                                loading="eager"
                                                                decoding="async"
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                                            />
                                                        ) : (
                                                            (user.nome_artistico || user.name || 'U')[0].toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="text-xs font-bold text-slate-800 truncate">
                                                                {user.nome_artistico || user.name || `Usuário #${part.user_id}`}
                                                            </span>
                                                            {isCreator && (
                                                                <span className="px-2 py-0.5 rounded text-[9px] font-black bg-indigo-100 text-indigo-700 uppercase">
                                                                    Gerente
                                                                </span>
                                                            )}
                                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                                                <i className="fas fa-coins text-amber-500 mr-1 text-[9px]"></i>
                                                                {saldoUser} cr
                                                            </span>
                                                        </div>
                                                        <span className="text-[11px] text-slate-400 block truncate">
                                                            {user.email}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                                                    {getFinanceiroBadge(part)}
                                                    {getStatusBadge(part.status)}

                                                    {isGerente && !isCreator && part.status !== 'removido' && agenda.status !== 'cancelada' && (
                                                        <button
                                                            onClick={() => handleRemoverParticipante(part.user_id, user.nome_artistico || user.name)}
                                                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors"
                                                            title="Remover participante da roda"
                                                        >
                                                            <i className="fas fa-trash-alt"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                    )}
                                </div>
                            )}

                            {/* Tab 2: Histórico e Logs */}
                            {activeSection === 'logs' && (
                                <div className="space-y-2 max-h-56 overflow-y-auto">
                                    {agenda.logs?.length === 0 ? (
                                        <p className="text-xs text-slate-400 text-center py-4">Nenhum registro de log encontrado.</p>
                                    ) : (
                                        agenda.logs?.map(log => (
                                            <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                                                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                                                    <span className="font-bold text-slate-600 uppercase">{log.acao}</span>
                                                    <span>{new Date(log.created_at).toLocaleString('pt-BR')}</span>
                                                </div>
                                                <div className="text-slate-700">{log.descricao}</div>
                                                {log.notificados_count > 0 && (
                                                    <div className="text-[10px] text-indigo-600 font-semibold mt-1">
                                                        <i className="fas fa-paper-plane mr-1"></i>
                                                        {log.notificados_count} participante(s) notificado(s)
                                                    </div>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            {isGerente && agenda.status !== 'cancelada' && (
                                <>
                                    {onEditAgenda && (
                                        <button
                                            onClick={() => onEditAgenda(agenda)}
                                            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
                                        >
                                            <i className="fas fa-edit"></i>
                                            <span>Editar Roda</span>
                                        </button>
                                    )}
                                    <button
                                        onClick={() => setIsRescheduleOpen(true)}
                                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
                                    >
                                        <i className="fas fa-calendar-alt"></i>
                                        <span>Remarcar Roda</span>
                                    </button>
                                    <button
                                        onClick={() => setIsCancelOpen(true)}
                                        className="px-4 py-2 rounded-xl border border-rose-300 text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 transition-colors"
                                    >
                                        <i className="fas fa-ban"></i>
                                        <span>Cancelar Roda</span>
                                    </button>
                                </>
                            )}
                        </div>

                        <div className="flex items-center gap-2 ml-auto">
                            {showNavigation && (
                                <div className="flex items-center gap-1.5 mr-1">
                                    <button
                                        type="button"
                                        onClick={goToPrev}
                                        disabled={!hasPrev}
                                        title={hasPrev ? `Agenda anterior: ${prevAgenda?.titulo || ''} (←)` : 'Primeira agenda'}
                                        className="px-3 py-2 rounded-xl bg-slate-200/80 hover:bg-slate-300 text-slate-700 disabled:opacity-30 disabled:pointer-events-none text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <i className="fas fa-chevron-left text-[10px]"></i>
                                        <span className="hidden sm:inline">Anterior</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={goToNext}
                                        disabled={!hasNext}
                                        title={hasNext ? `Próxima agenda: ${nextAgenda?.titulo || ''} (→)` : 'Última agenda'}
                                        className="px-3 py-2 rounded-xl bg-slate-200/80 hover:bg-slate-300 text-slate-700 disabled:opacity-30 disabled:pointer-events-none text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <span className="hidden sm:inline">Próxima</span>
                                        <i className="fas fa-chevron-right text-[10px]"></i>
                                    </button>
                                </div>
                            )}

                            <button
                                onClick={onClose}
                                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>

                {/* Botão Flutuante Direito (Próxima) - Desktop / Tablets */}
                {showNavigation && (
                    <button
                        type="button"
                        onClick={goToNext}
                        disabled={!hasNext}
                        title={hasNext ? `Próxima agenda: ${nextAgenda?.titulo || ''} (→)` : 'Última agenda'}
                        aria-label="Próxima agenda"
                        className={`hidden md:flex items-center justify-center w-11 h-11 lg:w-12 lg:h-12 rounded-full fixed right-3 lg:right-6 top-1/2 -translate-y-1/2 z-[10001] shadow-xl border transition-all duration-200 group ${
                            hasNext
                                ? 'bg-white/95 hover:bg-white text-slate-700 hover:text-indigo-600 border-white/80 hover:scale-110 active:scale-95 cursor-pointer backdrop-blur-md shadow-slate-950/20'
                                : 'bg-white/30 text-white/40 border-white/10 cursor-not-allowed opacity-0 md:opacity-25 pointer-events-none'
                        }`}
                    >
                        <i className="fas fa-chevron-right text-sm sm:text-base transition-transform group-hover:translate-x-0.5"></i>
                    </button>
                )}
            </div>

            <RescheduleModal
                isOpen={isRescheduleOpen}
                onClose={() => setIsRescheduleOpen(false)}
                onSuccess={() => {
                    setIsRescheduleOpen(false);
                    onClose();
                }}
                agenda={agenda}
            />

            <CancelAgendaModal
                isOpen={isCancelOpen}
                onClose={() => setIsCancelOpen(false)}
                onSuccess={() => {
                    setIsCancelOpen(false);
                    onClose();
                }}
                agenda={agenda}
            />

            <MicroCheckoutModal
                isOpen={isMicroCheckoutOpen}
                onClose={() => setIsMicroCheckoutOpen(false)}
                agenda={agenda}
                userBalance={liveBalance}
                onSuccess={() => {
                    setIsMicroCheckoutOpen(false);
                    window.dispatchEvent(new CustomEvent('creditsUpdated'));
                    broadcastTopAgendaChange({ action: 'participacao_confirmada', agendaId: agenda.id });
                    router.reload({ preserveScroll: true });
                }}
            />
        </>
    );
}
