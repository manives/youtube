import React, { useState } from 'react';
import { router } from '@inertiajs/react';

/**
 * AptidaoTab
 * Renderiza a esteira e os detalhes de Validação APO (Aptidão Operacional)
 * do usuário em formato moderno dentro do modal de perfil.
 */
export default function AptidaoTab({ user, onReloadUser }) {
    const [liveData, setLiveData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedFaseId, setSelectedFaseId] = useState(1);

    const fetchStatus = async () => {
        try {
            const res = await window.axios.get('/api/aptidao-operacional/status');
            if (res.data?.success && res.data?.data) {
                setLiveData(res.data.data);
                if (res.data.data.active_fase_id) {
                    setSelectedFaseId(res.data.data.active_fase_id);
                }
            }
        } catch (err) {
            console.error('Erro ao carregar dados da Validação APO:', err);
        } finally {
            setLoading(false);
        }
    };

    React.useEffect(() => {
        fetchStatus();

        const handleUpdate = () => fetchStatus();
        window.addEventListener('aptidaoUpdated', handleUpdate);
        return () => {
            window.removeEventListener('aptidaoUpdated', handleUpdate);
        };
    }, []);

    const handleAction = (item) => {
        if (!item) return;

        switch (item.action_type) {
            case 'profile_modal':
                window.dispatchEvent(new CustomEvent('openProfileModal', {
                    detail: { tab: item.action_target || 'identity' }
                }));
                break;

            case 'legal_document':
                window.dispatchEvent(new CustomEvent('openProfileModal', {
                    detail: { tab: 'consents', documentSlug: item.action_target }
                }));
                break;

            case 'kyc_tab':
                window.dispatchEvent(new CustomEvent('openProfileModal', {
                    detail: { tab: 'kyc', step: item.action_target }
                }));
                break;

            case 'banking_modal':
                window.dispatchEvent(new CustomEvent('openBankingModal'));
                break;

            case 'route_navigate':
                if (item.action_target) {
                    router.visit(item.action_target);
                } else {
                    router.visit('/escritorio-virtual/aparencia');
                }
                break;

            case 'carteira_modal':
            case 'push_permission':
                window.dispatchEvent(new CustomEvent('openCarteiraModal'));
                break;

            case 'photo_enhance_modal':
                window.dispatchEvent(new CustomEvent('openProfilePhotoEnhanceModal'));
                break;

            default:
                window.dispatchEvent(new CustomEvent('openProfileModal'));
                break;
        }
    };

    if (loading && !liveData) {
        return (
            <div className="py-12 text-center text-slate-400 animate-pulse">
                <i className="fas fa-spinner fa-spin text-2xl mb-2 text-indigo-500"></i>
                <p className="text-xs font-bold uppercase tracking-wider">Carregando Validação APO...</p>
            </div>
        );
    }

    const data = liveData || {};
    const percentage = data.overall_percentage || 0;
    const fases = data.fases || [];
    const selectedFase = fases.find(f => f.id === selectedFaseId) || fases[0];
    const items = selectedFase?.items || [];
    const completedCount = selectedFase?.completed_count || 0;
    const totalCount = selectedFase?.total_count || 0;

    return (
        <div className="space-y-8 animate-in fade-in duration-300">
            {/* Header com Score APO */}
            <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-slate-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-violet-50/10 rounded-full blur-[100px] -mr-20 -mt-20"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-50/5 rounded-full blur-[80px] -ml-20 -mb-20"></div>

                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 text-center md:text-left">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-50 border border-violet-100 text-violet-600 text-[10px] font-black uppercase tracking-widest">
                            <i className="fas fa-clipboard-check"></i>
                            Validação APO — Aptidão Operacional
                        </div>
                        <h4 className="text-xl font-black text-slate-800">Esteira de Conformidade & Aptidão</h4>
                        <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                            Acompanhe todas as etapas necessárias para que seu cadastro esteja 100% apto a operar, assinar termos, gerar contratos digitais e receber repasses financeiros.
                        </p>
                    </div>

                    {/* Barra de Progresso APO */}
                    <div className="w-full md:w-64 bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col gap-2 shrink-0">
                        <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-500">Aptidão Operacional</span>
                            <span className="font-black text-slate-800">{percentage}%</span>
                        </div>
                        <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden p-0.5">
                            <div 
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-emerald-500 transition-all duration-500 shadow-xs"
                                style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                            ></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Seletor Horizontal de Fases */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {fases.map((fase) => {
                    const isSelected = fase.id === selectedFaseId;
                    const isCompleted = fase.is_completed;
                    const isInProgress = fase.status === 'in_progress';

                    return (
                        <button
                            key={fase.id}
                            type="button"
                            onClick={() => setSelectedFaseId(fase.id)}
                            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between min-h-[90px] ${
                                isSelected
                                    ? 'bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                                    : 'bg-white hover:bg-slate-50 border-slate-100'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                                    Fase {fase.number || fase.id}
                                </span>
                                {isCompleted ? (
                                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] shadow-xs">
                                        <i className="fas fa-check"></i>
                                    </span>
                                ) : isInProgress ? (
                                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] animate-pulse">
                                        <i className="fas fa-clock"></i>
                                    </span>
                                ) : (
                                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-[10px]">
                                        <i className="fas fa-circle-dot text-[8px]"></i>
                                    </span>
                                )}
                            </div>
                            <div className="mt-2">
                                <span className={`text-xs font-black block truncate ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
                                    {fase.name}
                                </span>
                                <span className="text-[9px] text-slate-400 block truncate mt-0.5">
                                    {fase.completed_count}/{fase.total_count} etapas
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Detalhes da Fase Selecionada */}
            {selectedFase && (
                <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest block mb-1">
                                Detalhes da Fase {selectedFase.number || selectedFase.id}
                            </span>
                            <h5 className="text-lg font-black text-slate-800 tracking-tight">
                                {selectedFase.name}
                            </h5>
                            <p className="text-xs text-slate-400 mt-0.5">
                                {completedCount} de {totalCount} requisitos cumpridos
                            </p>
                        </div>

                        <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider self-start sm:self-center ${
                            selectedFase.is_completed 
                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                                : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                        }`}>
                            {selectedFase.status_label || (selectedFase.is_completed ? 'Concluído' : 'Pendente')}
                        </span>
                    </div>

                    {/* Lista de Itens / Requisitos */}
                    <div className="space-y-4">
                        {items.map((item) => {
                            const isCompleted = item.is_completed;

                            return (
                                <div
                                    key={item.id}
                                    className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                        isCompleted ? 'bg-emerald-50/30 border-emerald-100' : 'bg-slate-50 border-slate-100'
                                    }`}
                                >
                                    <div className="flex items-start gap-3.5">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm shrink-0 mt-0.5 ${
                                            isCompleted ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                                        }`}>
                                            <i className={isCompleted ? "fas fa-check" : "fas fa-arrow-right"}></i>
                                        </div>
                                        <div>
                                            <h6 className={`text-xs font-black ${isCompleted ? 'text-slate-800' : 'text-slate-700'}`}>
                                                {item.title}
                                            </h6>
                                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="shrink-0 flex items-center self-end sm:self-center">
                                        {isCompleted ? (
                                            <span className="text-xs font-black text-emerald-600 flex items-center gap-1.5 bg-white border border-emerald-200 px-3 py-1.5 rounded-xl shadow-2xs">
                                                <i className="fas fa-check-circle text-[10px]"></i> Concluído
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleAction(item)}
                                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm active:scale-95 cursor-pointer flex items-center gap-1.5"
                                            >
                                                <span>Completar</span>
                                                <i className="fas fa-arrow-right text-[9px]"></i>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
