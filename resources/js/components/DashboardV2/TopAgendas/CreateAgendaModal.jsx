import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { broadcastTopAgendaChange } from '@/Utils/topAgendasSync';
import {
    TOP_AGENDA_WIZARD_STEPS,
    TOP_AGENDA_WIZARD_TOPBAR_IMAGE,
    getComposerPhotoUrl,
    preloadTopAgendaWizardImages,
    preloadUserAvatars,
} from '@/Utils/imagePreloader';

const getComposerPhoto = getComposerPhotoUrl;

const getComposerCredits = (composer) => {
    if (!composer) return 0;
    if (typeof composer.saldo_rodas_total === 'number') {
        return composer.saldo_rodas_total;
    }
    return Number(composer.credits || 0) + Number(composer.creditos_rodas || 0);
};

export default function CreateAgendaModal({
    isOpen,
    onClose,
    projetos = [],
    parceiros = [],
    sugeridos = [],
    editingAgenda = null,
    custoGuiaPadrao = 150.00,
}) {
    if (!isOpen) return null;

    const isEditing = Boolean(editingAgenda && editingAgenda.id);

    // Passo atual do Wizard (1: Quando?, 2: Quanto?, 3: Projeto, 4: Com quem?, 5: Detalhes, 6: Recorrência)
    const [currentStep, setCurrentStep] = useState(1);
    const [maxStepReached, setMaxStepReached] = useState(isEditing ? 6 : 1);

    const [form, setForm] = useState({
        descricao: '',
        data: '',
        hora: '',
        duracao_minutos: 60,
        custo_roda_creditos: 10,
        custo_guia_estimado: custoGuiaPadrao,
        project_id: projetos[0]?.id || '',
        is_public: false,
        local_ou_link: '',
        participantes_ids: [],
        recorrencia_ativa: false,
        recorrencia_tipo: 'semanal',
        recorrencia_quantidade: 4,
    });

    const [searchTerm, setSearchTerm] = useState('');
    const [liveParceiros, setLiveParceiros] = useState(parceiros);
    const [loadingSearch, setLoadingSearch] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [imgErrors, setImgErrors] = useState({});

    useEffect(() => {
        if (editingAgenda) {
            const activeIds = (editingAgenda.participantes || [])
                .filter(p => p.papel !== 'gerente' && ['ativo', 'pendente'].includes(p.status))
                .map(p => Number(p.user_id));

            setForm({
                descricao: editingAgenda.descricao || '',
                data: editingAgenda.data ? String(editingAgenda.data).substring(0, 10) : '',
                hora: editingAgenda.hora ? String(editingAgenda.hora).substring(0, 5) : '',
                duracao_minutos: Number(editingAgenda.duracao_minutos || 60),
                custo_roda_creditos: editingAgenda.custo_roda_creditos ?? 10,
                custo_guia_estimado: editingAgenda.custo_guia_estimado ?? custoGuiaPadrao,
                project_id: editingAgenda.project_id || projetos[0]?.id || '',
                is_public: Boolean(editingAgenda.is_public),
                local_ou_link: editingAgenda.local_ou_link || '',
                participantes_ids: activeIds,
                recorrencia_ativa: Boolean(editingAgenda.metadata?.recorrencia),
                recorrencia_tipo: editingAgenda.metadata?.recorrencia?.tipo || 'semanal',
                recorrencia_quantidade: editingAgenda.metadata?.recorrencia?.total ? Math.max(1, editingAgenda.metadata.recorrencia.total - 1) : 4,
            });
            setMaxStepReached(6);
        } else {
            setForm({
                descricao: '',
                data: '',
                hora: '',
                duracao_minutos: 60,
                custo_roda_creditos: 10,
                custo_guia_estimado: custoGuiaPadrao,
                project_id: projetos[0]?.id || '',
                is_public: false,
                local_ou_link: '',
                participantes_ids: [],
                recorrencia_ativa: false,
                recorrencia_tipo: 'semanal',
                recorrencia_quantidade: 4,
            });
            setCurrentStep(1);
            setMaxStepReached(1);
        }
    }, [editingAgenda, custoGuiaPadrao, projetos]);

    // Projetos sincronizados em tempo real (atualiza dinamicamente se novos membros forem vinculados em outra aba)
    const [liveProjects, setLiveProjects] = useState(projetos);
    useEffect(() => {
        setLiveProjects(projetos);
    }, [projetos]);

    // Projeto selecionado
    const selectedProjectObj = useMemo(() => {
        return (liveProjects || []).find(p => String(p.id) === String(form.project_id))
            || (projetos || []).find(p => String(p.id) === String(form.project_id));
    }, [liveProjects, projetos, form.project_id]);

    // IDs dos compositores vinculados ao projeto selecionado (sincronizados dinamicamente)
    const [liveProjectComposerIds, setLiveProjectComposerIds] = useState(null);

    const effectiveProjectComposerIds = useMemo(() => {
        if (liveProjectComposerIds instanceof Set) {
            return liveProjectComposerIds;
        }
        if (!selectedProjectObj || !Array.isArray(selectedProjectObj.composer_ids)) {
            return new Set();
        }
        return new Set(selectedProjectObj.composer_ids.map(Number));
    }, [liveProjectComposerIds, selectedProjectObj]);

    // Ao alterar o projeto, reseta os IDs ao vivo e desmarca participantes que não pertençam ao novo projeto
    useEffect(() => {
        setLiveProjectComposerIds(null);
    }, [form.project_id]);

    useEffect(() => {
        if (!form.project_id) return;
        setForm(prev => {
            const valid = prev.participantes_ids.filter(id => effectiveProjectComposerIds.has(Number(id)));
            if (valid.length === prev.participantes_ids.length) return prev;
            return {
                ...prev,
                participantes_ids: valid,
            };
        });
    }, [form.project_id, effectiveProjectComposerIds]);

    // Sincroniza a lista completa de projetos com suas contagens mais recentes
    const syncAllProjects = useCallback(async () => {
        try {
            const res = await axios.get('/escritorio-virtual/topagendas/projetos');
            if (res.data?.success && Array.isArray(res.data.projetos)) {
                setLiveProjects(res.data.projetos);
            }
        } catch (_) {}
    }, []);

    // Busca e sincroniza os compositores do projeto selecionado no backend
    const syncProjectComposers = useCallback(async (projId, term = '') => {
        if (!projId) return;
        setLoadingSearch(true);
        try {
            const res = await axios.get('/escritorio-virtual/topagendas/compositores/buscar', {
                params: { 
                    q: term,
                    project_id: projId,
                },
            });
            if (Array.isArray(res.data?.compositores)) {
                setLiveParceiros(res.data.compositores);
            }
            if (Array.isArray(res.data?.project_composer_ids)) {
                const freshSet = new Set(res.data.project_composer_ids.map(Number));
                setLiveProjectComposerIds(freshSet);

                // Atualiza também a contagem no liveProjects para o Passo 3 refletir o número exato de membros
                setLiveProjects(prev => (prev || []).map(p => {
                    if (String(p.id) === String(projId)) {
                        return {
                            ...p,
                            composer_ids: res.data.project_composer_ids,
                        };
                    }
                    return p;
                }));
            }
        } catch (err) {
            console.error('Erro ao sincronizar compositores do projeto:', err);
        } finally {
            setLoadingSearch(false);
        }
    }, []);

    // Busca com debounce ao digitar ou imediata ao trocar de projeto
    useEffect(() => {
        let active = true;
        const delay = searchTerm ? 200 : 0;
        const timer = setTimeout(() => {
            if (active && form.project_id) {
                syncProjectComposers(form.project_id, searchTerm);
            }
        }, delay);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [searchTerm, form.project_id, syncProjectComposers]);

    // Sincroniza projetos e compositores ao navegar para o Passo 3 ou Passo 4
    useEffect(() => {
        if (currentStep === 3) {
            syncAllProjects();
        } else if (currentStep === 4 && form.project_id) {
            syncProjectComposers(form.project_id, searchTerm);
        }
    }, [currentStep, form.project_id, searchTerm, syncAllProjects, syncProjectComposers]);

    // Sincronização automática entre abas (quando outro compositor é vinculado/desvinculado em outra aba)
    useEffect(() => {
        if (!isOpen) return;

        const handleFocusOrUpdate = () => {
            syncAllProjects();
            if (form.project_id) {
                syncProjectComposers(form.project_id, searchTerm);
            }
        };

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                handleFocusOrUpdate();
            }
        };

        const handleStorage = (e) => {
            if (e.key === 'topagendas_projects_updated') {
                handleFocusOrUpdate();
            }
        };

        let channel = null;
        if (typeof window !== 'undefined' && window.BroadcastChannel) {
            try {
                channel = new BroadcastChannel('topagendas_channel');
                channel.onmessage = () => {
                    handleFocusOrUpdate();
                };
            } catch (_) {}
        }

        window.addEventListener('focus', handleFocusOrUpdate);
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('storage', handleStorage);

        return () => {
            window.removeEventListener('focus', handleFocusOrUpdate);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('storage', handleStorage);
            if (channel) {
                try { channel.close(); } catch (_) {}
            }
        };
    }, [isOpen, form.project_id, searchTerm, syncAllProjects, syncProjectComposers]);

    // Lista de parceiros filtrada por termo de busca E por pertinência ao projeto selecionado
    const filteredParceiros = useMemo(() => {
        // Se liveParceiros já trouxe os compositores retornados do endpoint (que filtra no banco por project_id),
        // usamos ele diretamente sem risco de descartar membros válidos
        let baseList = [];
        if (liveParceiros.length > 0 || searchTerm) {
            baseList = liveParceiros;
        } else {
            baseList = parceiros.filter(p => effectiveProjectComposerIds.has(Number(p.id)));
        }

        if (!searchTerm) return baseList;
        const normalizeStr = (str) => (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const query = normalizeStr(searchTerm.trim());
        return baseList.filter(p => {
            const nome = normalizeStr(p.nome_artistico || p.name);
            const email = (p.email || '').toLowerCase();
            return nome.includes(query) || email.includes(query);
        });
    }, [liveParceiros, parceiros, searchTerm, effectiveProjectComposerIds]);

    // Sugestão de compositores que pertencem ao projeto selecionado
    const listaSugeridos = useMemo(() => {
        const source = (sugeridos && sugeridos.length > 0)
            ? sugeridos
            : (parceiros.filter(p => p.participou_agenda).slice(0, 10).length > 0
                ? parceiros.filter(p => p.participou_agenda).slice(0, 10)
                : parceiros.slice(0, 10));

        // Filtra estritamente compositores do projeto selecionado
        let pool = source.filter(sug => effectiveProjectComposerIds.has(Number(sug.id)));

        // Se nenhum sugerido global for do projeto selecionado, utiliza diretamente os membros do projeto disponíveis
        if (pool.length === 0 && filteredParceiros.length > 0) {
            pool = filteredParceiros.slice(0, 10);
        }

        const liveMap = new Map(liveParceiros.map(item => [Number(item.id), item]));
        return pool.map(sug => liveMap.get(Number(sug.id)) || sug);
    }, [sugeridos, parceiros, liveParceiros, filteredParceiros, effectiveProjectComposerIds]);

    // Garante pré-carregamento imediato das 13 imagens do wizard ao abrir o modal
    useEffect(() => {
        preloadTopAgendaWizardImages();
    }, []);

    // Pré-carrega os avatares dos compositores do projeto atual antes mesmo de chegar ao Passo 4
    useEffect(() => {
        const prioritized = [...listaSugeridos, ...filteredParceiros];
        const fallback = [...liveParceiros, ...parceiros, ...sugeridos];

        preloadUserAvatars(prioritized, { concurrency: 6, priority: 'high' }).then(() => {
            if (fallback.length > 0) {
                preloadUserAvatars(fallback, { concurrency: 4, priority: 'low' });
            }
        });
    }, [listaSugeridos, filteredParceiros, liveParceiros, parceiros, sugeridos]);

    const toggleParticipante = (userId) => {
        const numId = Number(userId);
        setForm(prev => {
            const exists = prev.participantes_ids.includes(numId);
            return {
                ...prev,
                participantes_ids: exists
                    ? prev.participantes_ids.filter(id => id !== numId)
                    : [...prev.participantes_ids, numId]
            };
        });
    };

    const handleSelectAllSugeridos = () => {
        const ids = listaSugeridos.map(s => Number(s.id));
        setForm(prev => {
            const allSelected = ids.every(id => prev.participantes_ids.includes(id));
            if (allSelected) {
                return {
                    ...prev,
                    participantes_ids: prev.participantes_ids.filter(id => !ids.includes(id))
                };
            }
            const merged = Array.from(new Set([...prev.participantes_ids, ...ids]));
            return {
                ...prev,
                participantes_ids: merged
            };
        });
    };

    // Navegação entre passos com validação prévia
    const goToStep = (stepNumber) => {
        if (stepNumber < currentStep || isEditing || stepNumber <= maxStepReached) {
            setCurrentStep(stepNumber);
            return;
        }

        // Validação da Fase 1 (Data e Horário)
        if (currentStep === 1) {
            if (!form.data || !form.hora) {
                setErrors({
                    data: !form.data ? 'Informe a data' : null,
                    hora: !form.hora ? 'Informe o horário' : null,
                });
                return;
            }
        }

        // Validação da Fase 2 (Custo)
        if (currentStep === 2) {
            if (form.custo_roda_creditos === '' || form.custo_roda_creditos === null || form.custo_roda_creditos < 0) {
                setErrors({
                    custo_roda_creditos: 'Informe o custo em créditos',
                });
                return;
            }
        }

        // Validação da Fase 3 (Vínculo com Projeto)
        if (currentStep === 3) {
            if (!form.project_id) {
                setErrors({
                    project_id: 'Selecione um projeto para vincular',
                });
                return;
            }
        }

        setErrors({});
        setCurrentStep(stepNumber);
        setMaxStepReached(prev => Math.max(prev, stepNumber));
    };

    const handleNext = (e) => {
        e?.preventDefault();
        goToStep(currentStep + 1);
    };

    const handlePrev = (e) => {
        e?.preventDefault();
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleSubmit = (e) => {
        e?.preventDefault();

        // Valida se projeto foi preenchido
        if (!form.project_id) {
            setErrors({ project_id: 'Selecione um projeto para vincular à roda' });
            setCurrentStep(3);
            return;
        }

        setSubmitting(true);
        setErrors({});

        const endpoint = isEditing
            ? route('topagendas.update', editingAgenda.id)
            : route('topagendas.store');
        const method = isEditing ? 'put' : 'post';

        router[method](endpoint, form, {
            preserveScroll: true,
            onSuccess: () => {
                setSubmitting(false);
                onClose();
                broadcastTopAgendaChange({
                    action: isEditing ? 'updated' : 'created',
                    agendaId: editingAgenda?.id || null,
                });
                Swal.fire({
                    icon: 'success',
                    title: isEditing ? 'Roda Atualizada com Sucesso!' : 'Roda Agendada com Sucesso!',
                    text: 'As notificações nas 3 camadas foram disparadas com sucesso.',
                    timer: 2600,
                    showConfirmButton: false,
                });
            },
            onError: (err) => {
                setSubmitting(false);
                setErrors(err);
                if (err.data || err.hora) {
                    setCurrentStep(1);
                } else if (err.custo_roda_creditos || err.custo_guia_estimado) {
                    setCurrentStep(2);
                } else if (err.project_id) {
                    setCurrentStep(3);
                } else if (err.recorrencia_tipo || err.recorrencia_quantidade) {
                    setCurrentStep(6);
                }
            }
        });
    };

    const selectedComposersList = useMemo(() => {
        const pool = [...liveParceiros, ...parceiros, ...sugeridos];
        const uniqueMap = new Map();
        pool.forEach(c => uniqueMap.set(Number(c.id), c));
        return form.participantes_ids
            .map(id => uniqueMap.get(id))
            .filter(Boolean);
    }, [liveParceiros, parceiros, sugeridos, form.participantes_ids]);

    const formatDataPtBr = (isoDate) => {
        if (!isoDate || !isoDate.includes('-')) return isoDate || 'dd/mm/aaaa';
        const [ano, mes, dia] = isoDate.split('-');
        return `${dia}/${mes}/${ano}`;
    };

    // Pré-visualização das datas calculadas na recorrência
    const previewDatasRecorrencia = useMemo(() => {
        if (!form.data || !form.recorrencia_ativa) return [];
        const [ano, mes, dia] = form.data.split('-').map(Number);
        if (!ano || !mes || !dia) return [];

        const list = [];
        const totalVezes = Math.min(12, Math.max(1, parseInt(form.recorrencia_quantidade, 10) || 1));
        for (let i = 1; i <= totalVezes; i++) {
            const d = new Date(ano, mes - 1, dia);
            if (form.recorrencia_tipo === 'diaria') {
                d.setDate(d.getDate() + i);
            } else if (form.recorrencia_tipo === 'semanal') {
                d.setDate(d.getDate() + (i * 7));
            } else if (form.recorrencia_tipo === 'quinzenal') {
                d.setDate(d.getDate() + (i * 14));
            }
            const diaFmt = String(d.getDate()).padStart(2, '0');
            const mesFmt = String(d.getMonth() + 1).padStart(2, '0');
            const anoFmt = d.getFullYear();
            list.push(`${diaFmt}/${mesFmt}/${anoFmt}`);
        }
        return list;
    }, [form.data, form.recorrencia_ativa, form.recorrencia_tipo, form.recorrencia_quantidade]);

    // Mapeamento compartilhado dos 6 Passos com imagens correspondentes
    const steps = TOP_AGENDA_WIZARD_STEPS;

    return (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div
                className="rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden"
                style={{ backgroundColor: '#FAF8FE' }}
            >
                {/* =========================================================================
                    CABEÇALHO DA BARRA SUPERIOR (Background #F1EEFE + topbar.png à direita)
                   ========================================================================= */}
                <div
                    className="relative px-6 sm:px-8 py-5 border-b border-indigo-100/70 flex items-center justify-between overflow-hidden"
                    style={{ backgroundColor: '#F1EEFE' }}
                >
                    {/* Imagem de Topo Alinhada à Direita */}
                    <div className="flex items-center gap-3.5 z-10">
                        <div className="w-10 h-10 rounded-2xl bg-white text-indigo-600 flex items-center justify-center shadow-xs border border-indigo-100">
                            <i className="fas fa-calendar-plus text-base"></i>
                        </div>
                        <div>
                            <h2 className="text-base sm:text-lg font-black text-slate-800 leading-tight">
                                {isEditing ? 'Editar Roda de Composição' : 'Nova Roda de Composição'}
                            </h2>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">
                                Agende uma sessão colaborativa e convide parceiros
                            </p>
                        </div>
                    </div>

                    {/* Imagem decorativa topbar.png */}
                    <img
                        src={TOP_AGENDA_WIZARD_TOPBAR_IMAGE}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className="absolute right-0 top-0 h-full w-auto max-w-[50%] object-cover object-right pointer-events-none select-none z-0"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />

                    {/* Botão Fechar (✕) */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-white/80 hover:bg-white text-slate-400 hover:text-slate-700 flex items-center justify-center transition-all z-20 shrink-0 cursor-pointer shadow-xs border border-indigo-100/60"
                        title="Fechar modal"
                    >
                        <i className="fas fa-times text-xs"></i>
                    </button>
                </div>

                {/* =========================================================================
                    STEPPER HORIZONTAL (NAVEGAÇÃO DO WIZARD: 6 FASES)
                   ========================================================================= */}
                <div className="px-4 sm:px-12 pt-5 pb-4 border-b border-indigo-50/60" style={{ backgroundColor: '#FAF8FE' }}>
                    <div className="flex items-center justify-between relative max-w-2xl mx-auto">
                        {/* Linhas Conectoras de Fundo */}
                        <div className="absolute top-5 sm:top-6 left-6 right-6 h-[2px] bg-slate-200/80 -z-0" />
                        <div
                            className="absolute top-5 sm:top-6 left-6 h-[2px] bg-indigo-500 transition-all duration-300 -z-0"
                            style={{
                                width: `${Math.min(100, Math.max(0, ((currentStep - 1) / (steps.length - 1)) * 100))}%`
                            }}
                        />

                        {steps.map((st) => {
                            const isCompleted = currentStep > st.num;
                            const isActive = currentStep === st.num;
                            const canClick = isEditing || st.num <= maxStepReached;

                            return (
                                <button
                                    type="button"
                                    key={st.num}
                                    onClick={() => canClick && goToStep(st.num)}
                                    disabled={!canClick}
                                    className={`flex flex-col items-center group relative z-10 cursor-pointer ${
                                        !canClick ? 'cursor-not-allowed' : ''
                                    }`}
                                >
                                    <div
                                        className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center p-1 transition-all duration-200 relative ${
                                            isActive
                                                ? 'bg-white shadow-md shadow-indigo-300/50 ring-2 ring-indigo-500 scale-110'
                                                : isCompleted
                                                    ? 'bg-white shadow-xs border border-indigo-200 hover:scale-105'
                                                    : 'bg-white border border-slate-200 shadow-xs'
                                        }`}
                                    >
                                        <img
                                            src={st.navImage}
                                            alt={st.label}
                                            loading="eager"
                                            decoding="async"
                                            style={{
                                                filter: !isActive && !isCompleted
                                                    ? 'grayscale(100%) brightness(1.25) contrast(0.75)'
                                                    : 'none',
                                            }}
                                            className={`w-full h-full object-contain drop-shadow-xs transition-transform duration-200 ${
                                                isActive
                                                    ? 'scale-105'
                                                    : isCompleted
                                                        ? 'hover:scale-105'
                                                        : ''
                                            }`}
                                        />
                                        {isCompleted && (
                                            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[9px] font-black shadow-xs ring-2 ring-white">
                                                <i className="fas fa-check"></i>
                                            </span>
                                        )}
                                    </div>
                                    <span
                                        className={`text-[11px] sm:text-xs mt-1.5 transition-all ${
                                            isActive
                                                ? 'font-black text-indigo-600'
                                                : isCompleted
                                                    ? 'font-bold text-slate-700'
                                                    : 'font-medium text-slate-400'
                                        }`}
                                    >
                                        {st.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* =========================================================================
                    CORPO DO WIZARD: CONTAINER DOS CONTROLES
                    Fundo linear: na parte superior #FCFCFE e na inferior #fff com 0 de opacidade
                   ========================================================================= */}
                <div className="p-5 sm:p-7 overflow-y-auto flex-1">
                    <div
                        className="rounded-3xl p-6 sm:p-8 border border-indigo-100/60 shadow-xs flex flex-col md:flex-row items-center gap-6 sm:gap-8 min-h-[380px]"
                        style={{
                            background: 'linear-gradient(180deg, #FCFCFE 0%, rgba(255, 255, 255, 0) 100%)',
                        }}
                    >
                        {/* -------------------------------------------------------------
                            COLUNA ESQUERDA: IMAGEM DE ILUSTRAÇÃO DA FASE
                            Todas as 6 fases ficam montadas/pré-carregadas para troca instantânea
                           ------------------------------------------------------------- */}
                        <div className="w-full md:w-5/12 flex items-center justify-center py-2 sm:py-0 shrink-0 select-none">
                            <div className="relative w-full h-[220px] sm:h-[290px] flex items-center justify-center">
                                {steps.map((st) => {
                                    const isCurrent = st.num === currentStep;
                                    return (
                                        <img
                                            key={`fase_img_${st.num}`}
                                            src={st.faseImage}
                                            alt={`Fase ${st.num}`}
                                            loading="eager"
                                            decoding="async"
                                            aria-hidden={!isCurrent}
                                            onError={(e) => {
                                                if (!e.currentTarget.dataset.retried) {
                                                    e.currentTarget.dataset.retried = 'true';
                                                    e.currentTarget.src = st.navImage;
                                                }
                                            }}
                                            className={`absolute inset-0 m-auto max-h-[250px] sm:max-h-[290px] w-auto max-w-full object-contain drop-shadow-md transition-opacity duration-200 ${
                                                isCurrent
                                                    ? 'opacity-100 z-10'
                                                    : 'opacity-0 pointer-events-none z-0'
                                            }`}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        {/* -------------------------------------------------------------
                            COLUNA DIREITA: FORMULÁRIO E CONTROLES DA FASE
                           ------------------------------------------------------------- */}
                        <div className="w-full md:w-7/12 flex flex-col justify-center min-w-0">
                            
                            {/* PASSO 1: QUANDO SERÁ A SESSÃO? */}
                            {currentStep === 1 && (
                                <div className="space-y-4 animate-in fade-in duration-200">
                                    <div>
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-600 uppercase tracking-wider mb-1.5">
                                            Passo 1 de 6
                                        </span>
                                        <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">
                                            Quando será a sessão?
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Escolha a data, o horário e o tempo da sua roda de composição.
                                        </p>
                                    </div>

                                    {/* Grid de Data, Horário e Duração */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                Data <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="date"
                                                required
                                                min={new Date().toISOString().split('T')[0]}
                                                value={form.data}
                                                onChange={e => setForm({ ...form, data: e.target.value })}
                                                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-indigo-500 text-xs font-semibold text-slate-700 outline-none bg-white/90"
                                            />
                                            {errors.data && <span className="text-[11px] text-rose-500 mt-0.5 block">{errors.data}</span>}
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                Horário <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="time"
                                                required
                                                value={form.hora}
                                                onChange={e => setForm({ ...form, hora: e.target.value })}
                                                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-indigo-500 text-xs font-semibold text-slate-700 outline-none bg-white/90"
                                            />
                                            {errors.hora && <span className="text-[11px] text-rose-500 mt-0.5 block">{errors.hora}</span>}
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                Duração (min)
                                            </label>
                                            <select
                                                value={form.duracao_minutos}
                                                onChange={e => setForm({ ...form, duracao_minutos: Number(e.target.value) })}
                                                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-indigo-500 text-xs font-semibold text-slate-700 outline-none bg-white/90"
                                            >
                                                <option value={30}>30 min</option>
                                                <option value={60}>1 hora (60 min)</option>
                                                <option value={90}>1h 30m (90 min)</option>
                                                <option value={120}>2 horas (120 min)</option>
                                                <option value={180}>3 horas (180 min)</option>
                                            </select>
                                        </div>
                                    </div>

                                    {/* Card Informativo com Ícone Amarelo */}
                                    <div className="bg-amber-50/80 border border-amber-200/60 rounded-xl p-3 flex items-start gap-2.5 text-[11px] text-amber-900 leading-relaxed">
                                        <i className="fas fa-info-circle text-amber-500 text-xs mt-0.5 shrink-0"></i>
                                        <span>
                                            Escolha a data e o horário ideal para a sessão. Os compositores convidados receberão convites com esses dados.
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* PASSO 2: QUANTO SERÁ O CUSTO? */}
                            {currentStep === 2 && (
                                <div className="space-y-4 animate-in fade-in duration-200">
                                    <div>
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-600 uppercase tracking-wider mb-1.5">
                                            Passo 2 de 6
                                        </span>
                                        <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">
                                            Quanto será o custo?
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Defina o custo da sua roda de composição e o valor estimado da guia musical em créditos.
                                        </p>
                                    </div>

                                    {/* Inputs: Custo da Roda e Custo da Guia (em Créditos) */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                Custo da Roda (em Créditos) <span className="text-rose-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <i className="fas fa-coins absolute left-3.5 top-2.5 text-amber-500 text-xs"></i>
                                                <input
                                                    type="number"
                                                    required
                                                    min="0"
                                                    step="1"
                                                    value={form.custo_roda_creditos}
                                                    onChange={e => setForm({ ...form, custo_roda_creditos: e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0) })}
                                                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white/90 focus:border-indigo-500 text-xs font-bold text-slate-800 outline-none"
                                                    placeholder="10"
                                                />
                                            </div>
                                            {errors.custo_roda_creditos && <span className="text-xs text-rose-500 mt-1 block">{errors.custo_roda_creditos}</span>}
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                Custo da Guia (em Créditos)
                                            </label>
                                            <div className="relative">
                                                <i className="fas fa-coins absolute left-3.5 top-2.5 text-amber-500 text-xs"></i>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    value={form.custo_guia_estimado}
                                                    onChange={e => setForm({ ...form, custo_guia_estimado: e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0) })}
                                                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white/90 focus:border-indigo-500 text-xs font-bold text-slate-800 outline-none"
                                                    placeholder="150"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Card Informativo com Regra de Cancelamento e Produção */}
                                    <div className="bg-amber-50/80 border border-amber-200/60 rounded-xl p-3 flex items-start gap-2.5 text-[11px] text-amber-900 leading-relaxed">
                                        <i className="fas fa-info-circle text-amber-500 text-xs mt-0.5 shrink-0"></i>
                                        <span>
                                            As notificações informarão em destaque que o custo contempla a infraestrutura da plataforma e a produção da guia musical, além da regra de cancelamento dentro do prazo regulamentar de antecedência com retenção parcial de 50%.
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* PASSO 3: VÍNCULO COM PROJETO (MOVIDO DA POSIÇÃO 5 PARA 3) */}
                            {currentStep === 3 && (
                                <div className="space-y-4 animate-in fade-in duration-200">
                                    <div>
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-600 uppercase tracking-wider mb-1.5">
                                            Passo 3 de 6
                                        </span>
                                        <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">
                                            Vínculo com Projeto
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Selecione o projeto oficial da plataforma ao qual esta roda de composição pertencerá.
                                        </p>
                                    </div>

                                    {/* Seleção Visual dos 6 Projetos Ativos */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-0.5">
                                        {(liveProjects || projetos).map(proj => {
                                            const isSelected = String(form.project_id) === String(proj.id);
                                            const qtdMembros = Array.isArray(proj.composer_ids) ? proj.composer_ids.length : 0;

                                            return (
                                                <button
                                                    type="button"
                                                    key={proj.id}
                                                    onClick={() => setForm({ ...form, project_id: proj.id })}
                                                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[85px] ${
                                                        isSelected
                                                            ? 'bg-indigo-50/90 border-indigo-500 shadow-xs ring-2 ring-indigo-500/30'
                                                            : 'bg-white border-slate-200 hover:border-indigo-200 hover:bg-slate-50/50'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between w-full">
                                                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs ${
                                                            isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                                                        }`}>
                                                            <i className="fas fa-folder"></i>
                                                        </div>
                                                        {isSelected && (
                                                            <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">
                                                                <i className="fas fa-check"></i>
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <span className={`text-xs font-bold block mt-2 truncate ${
                                                            isSelected ? 'text-indigo-900' : 'text-slate-700'
                                                        }`}>
                                                            {proj.name}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 block mt-0.5">
                                                            {qtdMembros} {qtdMembros === 1 ? 'compositor' : 'compositores'}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {errors.project_id && <span className="text-xs text-rose-500 mt-1 block">{errors.project_id}</span>}

                                    {/* Card Informativo com Ícone Amarelo */}
                                    <div className="bg-amber-50/80 border border-amber-200/60 rounded-xl p-3 flex items-start gap-2.5 text-[11px] text-amber-900 leading-relaxed">
                                        <i className="fas fa-info-circle text-amber-500 text-xs mt-0.5 shrink-0"></i>
                                        <span>
                                            Ao selecionar este projeto, na próxima etapa serão listados <strong>exclusivamente os compositores membros dele</strong> para participar da roda.
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* PASSO 4: COM QUEM? (MOVIDO DA POSIÇÃO 3 PARA 4, FILTRANDO APENAS MEMBROS DO PROJETO) */}
                            {currentStep === 4 && (
                                <div className="space-y-3.5 animate-in fade-in duration-200">
                                    <div>
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-600 uppercase tracking-wider mb-1.5">
                                            Passo 4 de 6
                                        </span>
                                        <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">
                                            Com quem?
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Selecione entre os compositores que fazem parte do projeto <strong className="text-indigo-600">{selectedProjectObj?.name}</strong>.
                                        </p>
                                    </div>

                                    {/* Caso o projeto não tenha compositores vinculados */}
                                    {effectiveProjectComposerIds.size === 0 && filteredParceiros.length === 0 ? (
                                        <div className="p-6 text-center bg-slate-50/90 rounded-2xl border border-dashed border-slate-200 space-y-2">
                                            <div className="w-10 h-10 mx-auto rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-base">
                                                <i className="fas fa-users-slash"></i>
                                            </div>
                                            <p className="font-bold text-xs text-slate-800">
                                                Nenhum compositor vinculado ao projeto "{selectedProjectObj?.name || ''}"
                                            </p>
                                            <p className="text-[11px] text-slate-500 max-w-sm mx-auto leading-relaxed">
                                                Apenas compositores cadastrados neste projeto podem ser convidados. Você pode voltar à etapa anterior e selecionar outro projeto ou prosseguir criando a roda de forma individual.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => goToStep(3)}
                                                className="mt-1 px-3 py-1.5 rounded-xl border border-indigo-200 text-indigo-600 text-xs font-bold hover:bg-indigo-50 transition-colors cursor-pointer"
                                            >
                                                ← Escolher Outro Projeto
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Campo de Busca */}
                                            <div className="relative">
                                                <i className={`fas ${loadingSearch ? 'fa-spinner fa-spin text-indigo-500' : 'fa-search text-slate-400'} absolute left-3.5 top-3 text-xs`}></i>
                                                <input
                                                    type="text"
                                                    placeholder={`Buscar compositores em ${selectedProjectObj?.name}...`}
                                                    value={searchTerm}
                                                    onChange={e => setSearchTerm(e.target.value)}
                                                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-white/90 text-xs focus:border-indigo-500 outline-none transition-all"
                                                />
                                                {searchTerm && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSearchTerm('')}
                                                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 text-xs p-0.5 cursor-pointer"
                                                    >
                                                        <i className="fas fa-times-circle"></i>
                                                    </button>
                                                )}
                                            </div>

                                            {/* Cabeçalho Sugestões de Compositores + Selecionar Todos */}
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                                                    Compositores do Projeto ({filteredParceiros.length})
                                                </span>
                                                {listaSugeridos.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={handleSelectAllSugeridos}
                                                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                                                    >
                                                        {listaSugeridos.every(s => form.participantes_ids.includes(Number(s.id)))
                                                            ? 'Desmarcar todos'
                                                            : `Selecionar sugestões (${listaSugeridos.length})`}
                                                    </button>
                                                )}
                                            </div>

                                            {/* Pílulas de Sugestões de Compositores do Projeto */}
                                            {listaSugeridos.length > 0 && (
                                                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                                                    {listaSugeridos.map(sug => {
                                                        const selected = form.participantes_ids.includes(Number(sug.id));
                                                        const photo = getComposerPhoto(sug);
                                                        const hasImgError = imgErrors[`sug_${sug.id}`];

                                                        return (
                                                            <button
                                                                type="button"
                                                                key={`sug_${sug.id}`}
                                                                onClick={() => toggleParticipante(sug.id)}
                                                                className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                                                                    selected
                                                                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                                                                        : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                                                                }`}
                                                            >
                                                                <div className="w-5 h-5 rounded-full overflow-hidden bg-indigo-100 text-indigo-700 font-bold text-[9px] flex items-center justify-center shrink-0">
                                                                    {photo && !hasImgError ? (
                                                                        <img
                                                                            src={photo}
                                                                            alt=""
                                                                            loading="eager"
                                                                            decoding="async"
                                                                            className="w-full h-full object-cover"
                                                                            onError={() => setImgErrors(prev => ({ ...prev, [`sug_${sug.id}`]: true }))}
                                                                        />
                                                                    ) : (
                                                                        (sug.nome_artistico || sug.name || 'C')[0].toUpperCase()
                                                                    )}
                                                                </div>
                                                                <span className="truncate max-w-[90px]">
                                                                    {sug.nome_artistico || sug.name}
                                                                </span>
                                                                <i className={`fas ${selected ? 'fa-check' : 'fa-plus'} text-[10px]`}></i>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {/* Lista Expandida de Compositores do Projeto com Scroll e Saldo */}
                                            <div className="max-h-36 overflow-y-auto border border-slate-200/70 rounded-xl p-2 space-y-1 bg-white/70">
                                                {filteredParceiros.length === 0 ? (
                                                    <p className="text-xs text-slate-400 text-center py-3">
                                                        Nenhum compositor encontrado para os termos digitados.
                                                    </p>
                                                ) : (
                                                    filteredParceiros.map(p => {
                                                        const selected = form.participantes_ids.includes(Number(p.id));
                                                        const photo = getComposerPhoto(p);
                                                        const hasImgError = imgErrors[`part_${p.id}`];
                                                        const saldo = getComposerCredits(p);

                                                        return (
                                                            <div
                                                                key={p.id}
                                                                onClick={() => toggleParticipante(p.id)}
                                                                className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all ${
                                                                    selected
                                                                        ? 'bg-indigo-50 border border-indigo-200 text-indigo-900'
                                                                        : 'hover:bg-white hover:shadow-xs text-slate-700'
                                                                }`}
                                                            >
                                                                <div className="flex items-center gap-2.5 min-w-0">
                                                                    <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-[10px] shrink-0 overflow-hidden">
                                                                        {photo && !hasImgError ? (
                                                                            <img
                                                                                src={photo}
                                                                                alt=""
                                                                                loading="eager"
                                                                                decoding="async"
                                                                                className="w-full h-full object-cover"
                                                                                onError={() => setImgErrors(prev => ({ ...prev, [`part_${p.id}`]: true }))}
                                                                            />
                                                                        ) : (
                                                                            (p.nome_artistico || p.name || 'C')[0].toUpperCase()
                                                                        )}
                                                                    </div>
                                                                    <div className="truncate">
                                                                        <div className="text-xs font-bold truncate">
                                                                            {p.nome_artistico || p.name}
                                                                        </div>
                                                                        <div className="text-[10px] text-slate-400 truncate">{p.email}</div>
                                                                    </div>
                                                                </div>

                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                                                                        {saldo} cr
                                                                    </span>
                                                                    <div className={`w-4 h-4 rounded flex items-center justify-center border text-[9px] ${
                                                                        selected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'
                                                                    }`}>
                                                                        {selected && <i className="fas fa-check"></i>}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}

                            {/* PASSO 5: DETALHES DA SESSÃO (MOVIDO DA POSIÇÃO 4 PARA 5) */}
                            {currentStep === 5 && (
                                <div className="space-y-4 animate-in fade-in duration-200">
                                    <div>
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-600 uppercase tracking-wider mb-1.5">
                                            Passo 5 de 6
                                        </span>
                                        <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">
                                            Detalhes da sessão
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Adicione uma descrição opcional, link da reunião e defina a visibilidade da roda.
                                        </p>
                                    </div>

                                    {/* Descrição Opcional */}
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Descrição / Pauta (opcional)
                                        </label>
                                        <textarea
                                            rows={2}
                                            placeholder="Adicione uma breve descrição sobre o objetivo ou briefing da roda..."
                                            value={form.descricao}
                                            onChange={e => setForm({ ...form, descricao: e.target.value })}
                                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white/90 text-xs focus:border-indigo-500 outline-none resize-none"
                                        />
                                    </div>

                                    {/* Link / Reunião e Switch Vitrine Pública */}
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                Link da Reunião (opcional)
                                            </label>
                                            <div className="relative">
                                                <i className="fas fa-video absolute left-3.5 top-2.5 text-indigo-400 text-xs"></i>
                                                <input
                                                    type="text"
                                                    placeholder="Ex: https://meet.google.com/abc-defg-hij"
                                                    value={form.local_ou_link}
                                                    onChange={e => setForm({ ...form, local_ou_link: e.target.value })}
                                                    className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white/90 text-xs focus:border-indigo-500 outline-none"
                                                />
                                            </div>
                                        </div>

                                        <div className="bg-white/80 border border-slate-200/80 rounded-xl p-3 flex items-center justify-between gap-3">
                                            <div>
                                                <div className="text-xs font-bold text-slate-800">Vitrine Pública</div>
                                                <div className="text-[10px] text-slate-400">Tornar esta roda visível na vitrine geral para outros compositores assistirem</div>
                                            </div>
                                            <label className="relative inline-flex items-center cursor-pointer select-none shrink-0">
                                                <input
                                                    type="checkbox"
                                                    checked={form.is_public}
                                                    onChange={e => setForm({ ...form, is_public: e.target.checked })}
                                                    className="sr-only peer"
                                                />
                                                <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                                            </label>
                                        </div>
                                    </div>

                                    {/* Card de Resumo Prévio da Roda */}
                                    <div className="bg-[#FAF8FE] border border-indigo-100/80 rounded-2xl p-3.5 space-y-2 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500 font-medium">📅 Data e Horário</span>
                                            <span className="font-bold text-slate-800">
                                                {formatDataPtBr(form.data)} às {form.hora || '--:--'} ({form.duracao_minutos} min)
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500 font-medium">🪙 Custo da Roda</span>
                                            <span className="font-bold text-amber-600">
                                                {form.custo_roda_creditos} créditos | Guia: {form.custo_guia_estimado} cr
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500 font-medium">📁 Projeto</span>
                                            <span className="font-bold text-indigo-700">
                                                {selectedProjectObj ? selectedProjectObj.name : 'Nenhum'}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500 font-medium">👥 Participantes</span>
                                            <span className="font-bold text-slate-800">
                                                {selectedComposersList.length > 0
                                                    ? `${selectedComposersList.length} selecionado(s)`
                                                    : 'Apenas você (individual)'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* PASSO 6: CONFIGURAR RECORRÊNCIA E FINALIZAR */}
                            {currentStep === 6 && (
                                <div className="space-y-4 animate-in fade-in duration-200">
                                    <div>
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-600 uppercase tracking-wider mb-1.5">
                                            Passo 6 de 6
                                        </span>
                                        <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">
                                            Configurar Recorrência
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Defina se esta sessão será única ou se repetirá periodicamente (de 1 até 12 vezes).
                                        </p>
                                    </div>

                                    {/* Opções: Sessão Única vs Sessão Recorrente */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setForm({ ...form, recorrencia_ativa: false })}
                                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                                                !form.recorrencia_ativa
                                                    ? 'bg-indigo-50/90 border-indigo-500 shadow-xs ring-2 ring-indigo-500/30'
                                                    : 'bg-white border-slate-200 hover:border-indigo-200'
                                            }`}
                                        >
                                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm ${
                                                !form.recorrencia_ativa ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                                            }`}>
                                                <i className="fas fa-calendar-day"></i>
                                            </div>
                                            <div>
                                                <div className={`text-xs font-bold ${!form.recorrencia_ativa ? 'text-indigo-900' : 'text-slate-700'}`}>
                                                    Sessão Única
                                                </div>
                                                <div className="text-[10px] text-slate-400">Apenas na data agendada</div>
                                            </div>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setForm({ ...form, recorrencia_ativa: true })}
                                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                                                form.recorrencia_ativa
                                                    ? 'bg-indigo-50/90 border-indigo-500 shadow-xs ring-2 ring-indigo-500/30'
                                                    : 'bg-white border-slate-200 hover:border-indigo-200'
                                            }`}
                                        >
                                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm ${
                                                form.recorrencia_ativa ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                                            }`}>
                                                <i className="fas fa-sync-alt"></i>
                                            </div>
                                            <div>
                                                <div className={`text-xs font-bold ${form.recorrencia_ativa ? 'text-indigo-900' : 'text-slate-700'}`}>
                                                    Roda Recorrente
                                                </div>
                                                <div className="text-[10px] text-slate-400">Repetir automaticamente</div>
                                            </div>
                                        </button>
                                    </div>

                                    {/* Bloco de Configurações de Recorrência (quando ativada) */}
                                    {form.recorrencia_ativa && (
                                        <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-3.5 space-y-3 animate-in fade-in duration-200">
                                            {/* Tipo de Recorrência: Diária, Semanal, Quinzenal */}
                                            <div>
                                                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                                                    Frequência da Recorrência <span className="text-rose-500">*</span>
                                                </label>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {[
                                                        { id: 'diaria', label: 'Diária', desc: 'Todo dia' },
                                                        { id: 'semanal', label: 'Semanal', desc: 'A cada 7 dias' },
                                                        { id: 'quinzenal', label: 'Quinzenal', desc: 'A cada 14 dias' },
                                                    ].map((freq) => {
                                                        const active = form.recorrencia_tipo === freq.id;
                                                        return (
                                                            <button
                                                                type="button"
                                                                key={freq.id}
                                                                onClick={() => setForm({ ...form, recorrencia_tipo: freq.id })}
                                                                className={`py-2 px-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                                                                    active
                                                                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs font-bold'
                                                                        : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 font-semibold'
                                                                }`}
                                                            >
                                                                <div className="text-xs">{freq.label}</div>
                                                                <div className={`text-[9px] ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                                                                    {freq.desc}
                                                                </div>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Quantidade de Vezes: 1 a 12 vezes */}
                                            <div>
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <label className="text-[11px] font-bold text-slate-700">
                                                        Quantidade de Vezes que se Repetirá (1 a 12)
                                                    </label>
                                                    <span className="text-xs font-black text-indigo-600 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
                                                        {form.recorrencia_quantidade} {Number(form.recorrencia_quantidade) === 1 ? 'vez' : 'vezes'}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => setForm({ ...form, recorrencia_quantidade: Math.max(1, (Number(form.recorrencia_quantidade) || 1) - 1) })}
                                                        disabled={Number(form.recorrencia_quantidade) <= 1}
                                                        className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer shadow-xs shrink-0"
                                                    >
                                                        <i className="fas fa-minus text-[10px]"></i>
                                                    </button>

                                                    <input
                                                        type="range"
                                                        min={1}
                                                        max={12}
                                                        step={1}
                                                        value={form.recorrencia_quantidade}
                                                        onChange={e => setForm({ ...form, recorrencia_quantidade: Number(e.target.value) })}
                                                        className="flex-1 accent-indigo-600 cursor-pointer"
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() => setForm({ ...form, recorrencia_quantidade: Math.min(12, (Number(form.recorrencia_quantidade) || 1) + 1) })}
                                                        disabled={Number(form.recorrencia_quantidade) >= 12}
                                                        className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer shadow-xs shrink-0"
                                                    >
                                                        <i className="fas fa-plus text-[10px]"></i>
                                                    </button>
                                                </div>

                                                <p className="text-[10px] text-slate-500 mt-1">
                                                    Serão agendadas <strong className="text-indigo-700">{Number(form.recorrencia_quantidade) + 1} sessões</strong> no total (a 1ª sessão + {form.recorrencia_quantidade} repetições).
                                                </p>
                                            </div>

                                            {/* Prévia das Datas Geradas */}
                                            {previewDatasRecorrencia.length > 0 && (
                                                <div className="pt-1">
                                                    <div className="text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                                        Datas das próximas sessões:
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto p-1 bg-white/70 rounded-xl border border-slate-200/60">
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                                                            1ª: {formatDataPtBr(form.data)}
                                                        </span>
                                                        {previewDatasRecorrencia.map((dt, idx) => (
                                                            <span key={`dt_${idx}`} className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                                                {idx + 2}ª: {dt}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Card de Resumo Geral das Configurações */}
                                    <div className="bg-white/90 border border-slate-200/80 rounded-2xl p-3.5 space-y-1.5 text-xs shadow-xs">
                                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                                            Resumo Geral da Roda
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="w-5 text-indigo-600"><i className="fas fa-calendar-alt"></i></span>
                                            <span className="text-slate-500 font-semibold w-24">Data / Hora:</span>
                                            <span className="text-slate-800 font-bold">
                                                {formatDataPtBr(form.data)} às {form.hora || '--:--'} ({form.duracao_minutos} min)
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="w-5 text-indigo-600"><i className="fas fa-coins"></i></span>
                                            <span className="text-slate-500 font-semibold w-24">Custo:</span>
                                            <span className="text-slate-800 font-bold">
                                                {form.custo_roda_creditos || 0} cr (Roda) + {form.custo_guia_estimado || 0} cr (Guia estimada)
                                            </span>
                                        </div>
                                        {selectedProjectObj && (
                                            <div className="flex items-center gap-3">
                                                <span className="w-5 text-indigo-600"><i className="fas fa-folder"></i></span>
                                                <span className="text-slate-500 font-semibold w-24">Projeto:</span>
                                                <span className="text-slate-800 font-bold">{selectedProjectObj.name}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-3">
                                            <span className="w-5 text-indigo-600"><i className="fas fa-users"></i></span>
                                            <span className="text-slate-500 font-semibold w-24">Participantes:</span>
                                            <span className="text-slate-800 font-bold truncate">
                                                {selectedComposersList.length > 0
                                                    ? selectedComposersList.map(c => c.nome_artistico || c.name).join(', ')
                                                    : 'Nenhum convidado (aberto na vitrine)'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="w-5 text-indigo-600"><i className="fas fa-sync-alt"></i></span>
                                            <span className="text-slate-500 font-semibold w-24">Recorrência:</span>
                                            <span className="text-slate-800 font-bold">
                                                {form.recorrencia_ativa
                                                    ? `${form.recorrencia_tipo === 'diaria' ? 'Diária' : form.recorrencia_tipo === 'semanal' ? 'Semanal' : 'Quinzenal'} (${form.recorrencia_quantidade} repetições - ${Number(form.recorrencia_quantidade) + 1} sessões)`
                                                    : 'Sessão Única'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}

                        </div>
                    </div>
                </div>

                {/* =========================================================================
                    RODAPÉ DO MODAL (Background #FAF8FE)
                   ========================================================================= */}
                <div
                    className="px-6 sm:px-8 py-4 border-t border-indigo-100/50 flex items-center justify-between"
                    style={{ backgroundColor: '#FAF8FE' }}
                >
                    <div>
                        {currentStep === 1 ? (
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white transition-colors cursor-pointer"
                            >
                                Cancelar
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handlePrev}
                                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <i className="fas fa-chevron-left text-[10px]"></i>
                                <span>Voltar</span>
                            </button>
                        )}
                    </div>

                    <div>
                        {currentStep < 6 ? (
                            <button
                                type="button"
                                onClick={handleNext}
                                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-200 flex items-center gap-2 transition-all cursor-pointer"
                            >
                                <span>Próximo passo</span>
                                <i className="fas fa-arrow-right text-[10px]"></i>
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={submitting}
                                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/30 flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                            >
                                {submitting ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin text-xs"></i>
                                        <span>{isEditing ? 'Salvando Alterações...' : 'Criando Roda...'}</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-check text-xs"></i>
                                        <span>{isEditing ? 'Salvar Alterações' : 'Confirmar Criação'}</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}
