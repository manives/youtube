import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

export default function MusicChangeHistoryModal({ 
    isOpen, 
    onClose, 
    musicId, 
    musicTitle,
    initialArea = 'all',
    onRestored = null 
}) {
    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedArea, setSelectedArea] = useState(initialArea);
    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [restoringId, setRestoringId] = useState(null);
    const [activeAudioKey, setActiveAudioKey] = useState(null);
    const audioRefs = useRef({});

    const AREA_OPTIONS = [
        { value: 'all', label: 'Todas as Áreas', icon: 'fa-layer-group' },
        { value: 'dados_basicos', label: 'Dados Básicos', icon: 'fa-info-circle' },
        { value: 'capas', label: 'Capas', icon: 'fa-image' },
        { value: 'melodia', label: 'Melodia & Guias', icon: 'fa-wave-square' },
        { value: 'letra', label: 'Letra', icon: 'fa-align-left' },
        { value: 'autorias', label: 'Autorias & Percentuais', icon: 'fa-users' },
    ];

    const fetchLogs = async (targetPage = 1, area = selectedArea) => {
        if (!musicId) return;
        setIsLoading(true);
        try {
            const url = `/escritorio-virtual/musicas/${musicId}/logs?page=${targetPage}&area=${area}`;
            const res = await axios.get(url);
            if (res.data.success) {
                setLogs(res.data.logs.data || []);
                setPagination({
                    current_page: res.data.logs.current_page,
                    last_page: res.data.logs.last_page,
                    total: res.data.logs.total,
                });
            }
        } catch (err) {
            console.error('Erro ao carregar histórico de alterações:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && musicId) {
            setSelectedArea(initialArea || 'all');
            setPage(1);
            fetchLogs(1, initialArea || 'all');
        }
    }, [isOpen, musicId, initialArea]);

    // Parar todos os players ao fechar o modal
    useEffect(() => {
        if (!isOpen) {
            Object.values(audioRefs.current).forEach(el => {
                if (el) { el.pause(); el.currentTime = 0; }
            });
            setActiveAudioKey(null);
        }
    }, [isOpen]);

    const handleAreaChange = (area) => {
        setSelectedArea(area);
        setPage(1);
        fetchLogs(1, area);
    };

    const handleAudioPlay = useCallback((key) => {
        // Pausar todos os outros players
        Object.entries(audioRefs.current).forEach(([k, el]) => {
            if (k !== key && el) { el.pause(); }
        });
        setActiveAudioKey(key);
    }, []);

    const handleRestore = async (log) => {
        const actionLabel = log.action === 'restored' ? 'Restauração' : 'Alteração';

        const result = await Swal.fire({
            title: 'Restaurar esta versão?',
            html: `
                <div class="text-left text-sm text-slate-600 space-y-3">
                    <p>Você está prestes a restaurar a versão de <strong>${log.formatted_date}</strong> (${actionLabel}) realizada por <strong>${log.user_data?.name || 'Compositor'}</strong>.</p>
                    <div class="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3 text-xs text-indigo-900 space-y-1">
                        <div class="font-bold flex items-center gap-1.5 text-indigo-700">
                            <i class="fas fa-info-circle"></i> O que será aplicado:
                        </div>
                        <div class="font-medium text-slate-700">
                            ${log.description || 'Os valores desta versão serão reaplicados à obra.'}
                        </div>
                    </div>
                    <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-800 text-xs">
                        ⚠️ Todos os autores da obra receberão notificação imediatamente sobre a restauração.
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-history mr-2"></i>Sim, Restaurar Versão',
            cancelButtonText: 'Cancelar',
            buttonsStyling: false,
            customClass: {
                popup: 'rounded-[32px] p-6',
                confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md mr-2 text-sm',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-2.5 rounded-xl font-bold transition-all text-sm',
            }
        });

        if (!result.isConfirmed) return;

        setRestoringId(log.id);
        try {
            const res = await axios.post(`/escritorio-virtual/musicas/logs/${log.id}/restore`);
            if (res.data.success) {
                await Swal.fire({
                    title: 'Restaurado com sucesso!',
                    text: res.data.message || 'A versão foi restaurada com sucesso.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                    customClass: { popup: 'rounded-[32px]' }
                });

                fetchLogs(page, selectedArea);
                if (onRestored && typeof onRestored === 'function') {
                    onRestored(res.data.music);
                }
            }
        } catch (err) {
            Swal.fire({
                title: 'Erro na restauração',
                text: err.response?.data?.message || 'Não foi possível restaurar esta versão.',
                icon: 'error',
                customClass: { popup: 'rounded-[32px]' }
            });
        } finally {
            setRestoringId(null);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-3xl rounded-[40px] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200">
                
                {/* Header Padronizado com Microinteração */}
                <ModalHeader
                    title="Histórico de Alterações"
                    subtitle={`Obra: "${musicTitle || 'Música'}"`}
                    icon="fas fa-history"
                    iconBgColor="bg-indigo-50"
                    iconTextColor="text-indigo-600"
                    iconBorderColor="border-indigo-100"
                    onClose={onClose}
                    roundedTop="rounded-t-[40px]"
                >
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 ml-2 hidden sm:inline-flex">
                        Rastreabilidade
                    </span>
                </ModalHeader>

                {/* Filtros por Área */}
                <div className="px-6 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {AREA_OPTIONS.map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => handleAreaChange(opt.value)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                                selectedArea === opt.value
                                    ? 'bg-indigo-600 text-white shadow-sm'
                                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                            }`}
                        >
                            <i className={`fas ${opt.icon} text-[10px]`}></i>
                            <span>{opt.label}</span>
                        </button>
                    ))}
                </div>

                {/* Body com Timeline */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-4">
                    {isLoading ? (
                        <div className="py-16 text-center text-slate-400">
                            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-indigo-500"></i>
                            <p className="text-sm font-medium">Carregando histórico de alterações...</p>
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="py-16 text-center text-slate-400 bg-slate-50/50 rounded-3xl border border-dashed border-slate-200">
                            <i className="fas fa-clipboard-list text-3xl mb-2 text-slate-300"></i>
                            <p className="text-sm font-bold text-slate-600">Nenhuma alteração registrada</p>
                            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                                Todas as alterações futuras feitas após a publicação desta música ficarão registradas detalhadamente aqui.
                            </p>
                        </div>
                    ) : (
                        logs.map((log) => {
                            const isRestored = (log.action === 'restored');
                            const isProposal = (log.action === 'proposal_applied' || log.action === 'proposal_created' || log.action === 'proposal_rejected');
                            const canRestore = !isProposal && log.area !== 'autorias' && log.old_values && Object.keys(log.old_values).length > 0;
                            const audioComparisons = log.audio_comparisons || [];
                            const hasLyricsComparison = (
                                (log.old_values && typeof log.old_values.lyrics !== 'undefined') ||
                                (log.new_values && typeof log.new_values.lyrics !== 'undefined')
                            ) && (log.old_values?.lyrics !== log.new_values?.lyrics);
                            const composersComparison = log.composers_comparison || null;
                            const hasComposersComparison = !!(
                                composersComparison &&
                                (
                                    (Array.isArray(composersComparison.old_composers) && composersComparison.old_composers.length > 0) ||
                                    (Array.isArray(composersComparison.new_composers) && composersComparison.new_composers.length > 0)
                                )
                            );

                            return (
                                <div 
                                    key={log.id} 
                                    className={`p-4 sm:p-5 rounded-3xl border transition-all ${
                                        isRestored 
                                            ? 'bg-emerald-50/40 border-emerald-200' 
                                            : isProposal 
                                                ? 'bg-amber-50/40 border-amber-200'
                                                : 'bg-white border-slate-200/80 shadow-xs hover:border-indigo-200'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            {/* Avatar / Foto do Autor da Alteração */}
                                            <div className="w-10 h-10 rounded-2xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200 shadow-xs">
                                                {log.user_data?.photo ? (
                                                    <img 
                                                        src={log.user_data.photo} 
                                                        alt={log.user_data.name} 
                                                        className="w-full h-full object-cover" 
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-indigo-50 text-indigo-600 font-bold text-xs">
                                                        {(log.user_data?.name || 'C').charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                            </div>

                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-bold text-sm text-slate-800">
                                                        {log.user_data?.name || 'Compositor'}
                                                    </span>
                                                    <span className="text-[11px] font-medium text-slate-400">
                                                        • {log.formatted_date}
                                                    </span>
                                                    {isRestored && (
                                                        <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md bg-emerald-100 text-emerald-700">
                                                            Restauração
                                                        </span>
                                                    )}
                                                </div>
                                                <h4 className="text-xs font-bold text-slate-600 mt-0.5">
                                                    {log.title}
                                                </h4>
                                            </div>
                                        </div>

                                        {/* Botão de Restaurar */}
                                        {canRestore && (
                                            <button
                                                type="button"
                                                onClick={() => handleRestore(log)}
                                                disabled={restoringId === log.id}
                                                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 shrink-0"
                                                title="Reverter para os valores anteriores a esta alteração"
                                            >
                                                {restoringId === log.id ? (
                                                    <i className="fas fa-spinner fa-spin text-xs"></i>
                                                ) : (
                                                    <i className="fas fa-history text-xs"></i>
                                                )}
                                                <span>Restaurar</span>
                                            </button>
                                        )}
                                    </div>

                                    {/* Descrição legível */}
                                    {log.description && (
                                        <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed font-medium">
                                            {log.description}
                                        </div>
                                    )}

                                    {/* Miniaturas de Capa (Antes e Depois) se houver alteração de cover_image */}
                                    {(log.new_cover_image_url || log.old_cover_image_url) && (
                                        <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex items-center gap-4 flex-wrap">
                                            {log.old_cover_image_url && log.old_cover_image_url !== log.new_cover_image_url && (
                                                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-2xl p-2 pr-3">
                                                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-200 shadow-xs flex-shrink-0 border border-slate-300 flex items-center justify-center text-slate-400">
                                                        <img 
                                                            src={log.old_cover_image_url} 
                                                            alt="Capa Anterior" 
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.target.style.display = 'none';
                                                                if (e.target.nextSibling) {
                                                                    e.target.nextSibling.style.display = 'flex';
                                                                }
                                                            }}
                                                        />
                                                        <div className="w-full h-full hidden items-center justify-center bg-slate-100 text-slate-400 text-xs">
                                                            <i className="fas fa-image"></i>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Capa Anterior</span>
                                                        <span className="text-xs font-bold text-slate-600">Versão prévia</span>
                                                    </div>
                                                </div>
                                            )}

                                            {log.old_cover_image_url && log.new_cover_image_url && log.old_cover_image_url !== log.new_cover_image_url && (
                                                <i className="fas fa-arrow-right text-slate-300 text-xs hidden sm:inline-block"></i>
                                            )}

                                            {log.new_cover_image_url && (
                                                <div className="flex items-center gap-2 bg-indigo-50/50 border border-indigo-200/70 rounded-2xl p-2 pr-3">
                                                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-indigo-100 shadow-xs flex-shrink-0 border border-indigo-300">
                                                        <img 
                                                            src={log.new_cover_image_url} 
                                                            alt="Nova Capa" 
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => { e.target.style.display = 'none'; }}
                                                        />
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider block">Nova Capa</span>
                                                        <span className="text-xs font-bold text-slate-700">Versão salva</span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Comparativo de Letra (Antes e Depois) */}
                                    {hasLyricsComparison && (
                                        <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-2">
                                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
                                                <i className="fas fa-align-left text-slate-400"></i>
                                                <span>Comparativo da Letra</span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {/* Letra Anterior */}
                                                <div className="rounded-2xl p-3.5 border bg-slate-50 border-slate-200/80 flex flex-col">
                                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2 block">
                                                        Versão Anterior
                                                    </span>
                                                    <div className="text-xs text-slate-600 font-sans whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto pr-1">
                                                        {log.old_values?.lyrics || <span className="text-slate-400 italic">Sem letra anterior</span>}
                                                    </div>
                                                </div>

                                                {/* Nova Letra */}
                                                <div className="rounded-2xl p-3.5 border bg-indigo-50/40 border-indigo-200/70 flex flex-col">
                                                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 mb-2 block">
                                                        Nova Letra
                                                    </span>
                                                    <div className="text-xs text-slate-800 font-sans whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto pr-1">
                                                        {log.new_values?.lyrics || <span className="text-slate-400 italic">Letra removida</span>}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Players de Áudio Comparativos (Antes e Depois) */}
                                    {audioComparisons.length > 0 && (
                                        <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-3">
                                            {audioComparisons.map((comp) => {
                                                const oldKey = `${log.id}-${comp.field}-old`;
                                                const newKey = `${log.id}-${comp.field}-new`;

                                                return (
                                                    <div key={comp.field} className="space-y-2">
                                                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
                                                            <i className={`fas ${comp.icon} text-slate-400`}></i>
                                                            <span>{comp.label}</span>
                                                        </div>

                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                            {/* Versão Anterior */}
                                                            <div className={`rounded-2xl p-3 border ${comp.old_url ? 'bg-slate-50 border-slate-200' : 'bg-slate-50/50 border-dashed border-slate-200 opacity-60'}`}>
                                                                <div className="flex items-center gap-1.5 mb-2">
                                                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Versão Anterior</span>
                                                                </div>
                                                                {comp.old_url ? (
                                                                    <audio
                                                                        ref={el => { audioRefs.current[oldKey] = el; }}
                                                                        src={comp.old_url}
                                                                        controls
                                                                        className="w-full"
                                                                        style={{ height: '32px' }}
                                                                        onPlay={() => handleAudioPlay(oldKey)}
                                                                    />
                                                                ) : (
                                                                    <div className="flex items-center gap-2 text-xs text-slate-400">
                                                                        <i className="fas fa-ban"></i>
                                                                        <span>Arquivo não disponível</span>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* Nova Versão */}
                                                            <div className={`rounded-2xl p-3 border ${comp.new_url ? 'bg-indigo-50/50 border-indigo-200/70' : 'bg-slate-50/50 border-dashed border-slate-200 opacity-60'}`}>
                                                                <div className="flex items-center gap-1.5 mb-2">
                                                                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">Nova Versão</span>
                                                                </div>
                                                                {comp.new_url ? (
                                                                    <audio
                                                                        ref={el => { audioRefs.current[newKey] = el; }}
                                                                        src={comp.new_url}
                                                                        controls
                                                                        className="w-full"
                                                                        style={{ height: '32px' }}
                                                                        onPlay={() => handleAudioPlay(newKey)}
                                                                    />
                                                                ) : (
                                                                    <div className="flex items-center gap-2 text-xs text-slate-400">
                                                                        <i className="fas fa-ban"></i>
                                                                        <span>Arquivo não disponível</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Comparativo de Partilha de Autorias & Percentuais */}
                                    {hasComposersComparison && (
                                        <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-2.5">
                                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
                                                <i className="fas fa-users text-indigo-500"></i>
                                                <span>Partilha de Direitos Autorais & Participações</span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {/* Partilha Anterior */}
                                                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                                                    <div>
                                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2.5 block">
                                                            Distribuição Anterior
                                                        </span>
                                                        <div className="space-y-2">
                                                            {composersComparison.old_composers && composersComparison.old_composers.length > 0 ? (
                                                                composersComparison.old_composers.map((c, i) => (
                                                                    <div key={i} className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-200/60 last:border-0">
                                                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                                                            <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-200 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-slate-500 border border-slate-300">
                                                                                {c.photo ? (
                                                                                    <img src={c.photo} alt={c.name} className="w-full h-full object-cover" />
                                                                                ) : (
                                                                                    (c.name || 'C').charAt(0).toUpperCase()
                                                                                )}
                                                                            </div>
                                                                            <div className="min-w-0 flex-1">
                                                                                <span className="font-bold text-slate-700 truncate block text-xs" title={c.name}>{c.name}</span>
                                                                                {c.role && <span className="text-[9px] text-slate-400 font-medium block">{c.role}</span>}
                                                                            </div>
                                                                        </div>
                                                                        <span className="font-black text-slate-600 bg-white px-2.5 py-1 rounded-xl border border-slate-200 text-xs shrink-0 shadow-2xs">
                                                                            {c.share_formatted || `${c.share}%`}
                                                                        </span>
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                                                                    <i className="fas fa-info-circle text-[10px]"></i>
                                                                    <span>Sem partilha anterior registrada</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Nova Partilha */}
                                                <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-200/70 flex flex-col justify-between">
                                                    <div>
                                                        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 mb-2.5 block">
                                                            Nova Distribuição
                                                        </span>
                                                        <div className="space-y-2">
                                                            {composersComparison.new_composers && composersComparison.new_composers.length > 0 ? (
                                                                composersComparison.new_composers.map((c, i) => (
                                                                    <div key={i} className="flex items-center justify-between gap-2 text-xs py-1 border-b border-indigo-100/80 last:border-0">
                                                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                                                            <div className="w-6 h-6 rounded-full overflow-hidden bg-indigo-100 border border-indigo-200 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-indigo-700">
                                                                                {c.photo ? (
                                                                                    <img src={c.photo} alt={c.name} className="w-full h-full object-cover" />
                                                                                ) : (
                                                                                    (c.name || 'C').charAt(0).toUpperCase()
                                                                                )}
                                                                            </div>
                                                                            <div className="min-w-0 flex-1">
                                                                                <span className="font-bold text-slate-800 truncate block text-xs" title={c.name}>{c.name}</span>
                                                                                {c.role && <span className="text-[9px] text-indigo-500 font-medium block">{c.role}</span>}
                                                                            </div>
                                                                        </div>
                                                                        <span className="font-black text-indigo-700 bg-white px-2.5 py-1 rounded-xl border border-indigo-200 text-xs shrink-0 shadow-2xs">
                                                                            {c.share_formatted || `${c.share}%`}
                                                                        </span>
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                                                                    <i className="fas fa-info-circle text-[10px]"></i>
                                                                    <span>Nenhum compositor na nova partilha</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer com Paginação */}
                {pagination && pagination.last_page > 1 && (
                    <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs font-bold text-slate-600">
                        <span>Página {pagination.current_page} de {pagination.last_page} ({pagination.total} registros)</span>
                        <div className="flex items-center gap-1.5">
                            <button
                                disabled={pagination.current_page <= 1}
                                onClick={() => {
                                    const prev = pagination.current_page - 1;
                                    setPage(prev);
                                    fetchLogs(prev);
                                }}
                                className="px-3 py-1 rounded-xl bg-white border border-slate-200 disabled:opacity-40"
                            >
                                Anterior
                            </button>
                            <button
                                disabled={pagination.current_page >= pagination.last_page}
                                onClick={() => {
                                    const next = pagination.current_page + 1;
                                    setPage(next);
                                    fetchLogs(next);
                                }}
                                className="px-3 py-1 rounded-xl bg-white border border-slate-200 disabled:opacity-40"
                            >
                                Próxima
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}
