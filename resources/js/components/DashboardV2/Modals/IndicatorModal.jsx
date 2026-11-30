import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import Swal from 'sweetalert2';

const swalCustom = Swal.mixin({
    customClass: {
        container: 'z-[100000]'
    }
});

const translatePunchlineType = (type) => {
    if (!type) return 'Sacada Marcante';
    const map = {
        'DOUBLE_MEANING': 'Duplo Sentido',
        'METAPHOR': 'Metáfora',
        'EXPECTATION_BREAK': 'Quebra de Expectativa',
        'IRONY': 'Ironia',
        'PERSONIFICATION': 'Personificação',
        'HYPERBOLE': 'Hipérbole',
        'ALLITERATION': 'Aliteração',
        'PARADOX': 'Paradoxo',
        'NEOLOGISM': 'Neologismo',
        'PUNCHLINE': 'Sacada Principal',
        'RHYME': 'Jogo de Rimas',
        'WORDPLAY': 'Jogo de Palavras',
        'SARCASM': 'Sarcasmo',
        'ANALOGY': 'Analogia Musical',
    };
    return map[type.toUpperCase()] || type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
};

const translateEmotion = (emotion) => {
    if (!emotion) return '';
    const map = {
        'ANGER': 'Raiva',
        'RAIVA': 'Raiva',
        'NOSTALGIA': 'Nostalgia',
        'HOPE': 'Esperança',
        'ESPERANÇA': 'Esperança',
        'ESPERANCA': 'Esperança',
        'LOVE': 'Amor',
        'AMOR': 'Amor',
        'SADNESS': 'Tristeza',
        'TRISTEZA': 'Tristeza',
        'JOY': 'Alegria',
        'ALEGRIA': 'Alegria',
        'DESIRE': 'Desejo',
        'DESEJO': 'Desejo',
        'MELANCHOLY': 'Melancolia',
        'MELANCOLIA': 'Melancolia',
        'EUPHORIA': 'Euforia',
        'EUFORIA': 'Euforia',
        'TENSION': 'Tensão',
        'TENSAO': 'Tensão',
    };
    return map[emotion.toUpperCase()] || emotion.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
};

const IndicatorModal = ({ music, isOpen, onClose }) => {
    const [loading, setLoading] = useState(true);
    const [statusData, setStatusData] = useState(null);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [unlocking, setUnlocking] = useState(false);
    const [activeRationale, setActiveRationale] = useState(null);
    const [reanalyzing, setReanalyzing] = useState(false);
    const [punchlineIndex, setPunchlineIndex] = useState(0);

    useEffect(() => {
        if (isOpen && music) {
            fetchStatus();
            setPunchlineIndex(0);
        } else if (!isOpen) {
            setActiveRationale(null);
            setPunchlineIndex(0);
        }
    }, [isOpen, music]);

    const fetchStatus = async () => {
        setLoading(true);
        try {
            const response = await axios.get(route('dashboard.musicas.indicators.status', music.id));
            setStatusData(response.data);
            
            if (response.data.is_unlocked && response.data.status === 'completed') {
                const dataRes = await axios.get(route('dashboard.musicas.indicators.data', music.id));
                setAnalysisResult(dataRes.data.result);
            }
        } catch (error) {
            console.error('Erro ao buscar status dos indicadores:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleReanalyze = async () => {
        const reanalyzeCost = statusData?.reanalyze_cost || statusData?.cost || 10;
        const confirm = await swalCustom.fire({
            title: 'Re-analisar Indicadores?',
            html: `Esta ação solicitará uma nova análise da inteligência artificial para a sua letra e custará <b>${reanalyzeCost} créditos</b>.`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: `Sim, Re-analisar (${reanalyzeCost} crs)`,
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#6366f1',
            reverseButtons: true
        });

        if (confirm.isConfirmed) {
            setReanalyzing(true);
            try {
                await axios.post(route('dashboard.musicas.indicators.reanalyze', music.id));
                
                // Sincroniza o saldo global
                window.dispatchEvent(new CustomEvent('creditsUpdated'));

                setAnalysisResult(null); // Limpa resultado antigo
                fetchStatus(); // Reinicia o polling/check
                
                swalCustom.fire({
                    title: 'Processando...',
                    text: 'O sistema está re-analisando sua música. Isso levará apenas alguns segundos.',
                    icon: 'info',
                    timer: 3000,
                    showConfirmButton: false
                });
            } catch (error) {
                const isInsufficient = error.response?.status === 402;
                
                if (isInsufficient) {
                    const buyResult = await swalCustom.fire({
                        title: 'Saldo Insuficiente',
                        text: error.response?.data?.message || 'Você não possui créditos suficientes para re-analisar esta obra.',
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonText: 'Comprar Créditos',
                        cancelButtonText: 'Agora não',
                        confirmButtonColor: '#6366f1',
                    });

                    if (buyResult.isConfirmed) {
                        window.dispatchEvent(new CustomEvent('openCreditModal'));
                    }
                } else {
                    swalCustom.fire('Erro', error.response?.data?.message || 'Não foi possível reiniciar a análise.', 'error');
                }
            } finally {
                setReanalyzing(false);
            }
        }
    };

    const handleUnlock = async () => {
        const result = await swalCustom.fire({
            title: 'Desbloquear Indicadores?',
            html: `Esta análise detalhada custa <b>${statusData?.cost || 10} créditos</b> e ficará desbloqueada permanentemente para esta obra.`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, Desbloquear!',
            cancelButtonText: 'Agora não',
            confirmButtonColor: '#6366f1',
            reverseButtons: true
        });

        if (result.isConfirmed) {
            setUnlocking(true);
            try {
                const response = await axios.post(route('dashboard.musicas.indicators.unlock', music.id));
                if (response.data.success) {
                    setAnalysisResult(response.data.result);
                    setStatusData(prev => ({ ...prev, is_unlocked: true }));
                    
                    // Notificar atualização de saldo
                    window.dispatchEvent(new CustomEvent('creditsUpdated'));
                    
                    swalCustom.fire({
                        title: 'Sucesso!',
                        text: 'Indicadores desbloqueados com sucesso.',
                        icon: 'success',
                        timer: 2000,
                        showConfirmButton: false
                    });
                }
            } catch (error) {
                const isInsufficient = error.response?.status === 402;
                
                if (isInsufficient) {
                    const buyResult = await swalCustom.fire({
                        title: 'Saldo Insuficiente',
                        text: error.response?.data?.message || 'Você não possui créditos suficientes para esta ação.',
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonText: 'Comprar Créditos',
                        cancelButtonText: 'Agora não',
                        confirmButtonColor: '#6366f1',
                    });

                    if (buyResult.isConfirmed) {
                        window.dispatchEvent(new CustomEvent('openCreditModal'));
                    }
                } else {
                    swalCustom.fire('Erro', error.response?.data?.message || 'Erro ao realizar desbloqueio.', 'error');
                }
            } finally {
                setUnlocking(false);
            }
        }
    };

    if (!isOpen) return null;

    const reanalyzeCost = statusData?.reanalyze_cost || statusData?.cost || 10;

    return createPortal(
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative">
                
                {/* Botão de Fechar Padronizado */}
                <button 
                    onClick={onClose}
                    className="absolute top-4 right-4 sm:top-6 sm:right-6 btn-close-modal z-20"
                >
                    <i className="fa-solid fa-xmark"></i>
                </button>

                {/* Header Padronizado */}
                <div className="p-4 sm:p-8 pb-4 sm:pb-6 border-b border-slate-100/80 bg-white sticky top-0 z-10">
                    <div className="flex items-center justify-between gap-3 pr-8 sm:pr-12">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 text-lg sm:text-xl shrink-0 shadow-inner">
                                <i className="fa-solid fa-chart-line"></i>
                            </div>
                            <div className="min-w-0 flex-1">
                                <h2 className="text-base sm:text-2xl font-black text-slate-800 leading-snug truncate">Análise de Indicadores</h2>
                                <p className="text-xs sm:text-sm text-slate-500 font-medium truncate mt-0.5">{music?.title}</p>
                            </div>
                        </div>

                        {/* Botão de Re-análise (Forçar) */}
                        {statusData?.status !== 'pending' && statusData?.status !== 'processing' && (
                            <button
                                onClick={handleReanalyze}
                                disabled={reanalyzing}
                                title={`Re-analisar obra por ${reanalyzeCost} créditos`}
                                className="hidden sm:flex items-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition-all font-bold text-[11px] uppercase tracking-widest border border-indigo-100 shrink-0 shadow-sm active:scale-95"
                            >
                                <i className={`fa-solid fa-rotate-right ${reanalyzing ? 'animate-spin' : ''}`}></i>
                                {reanalyzing ? 'Reiniciando...' : `Re-analisar (${reanalyzeCost} crs)`}
                            </button>
                        )}
                    </div>

                    {/* Botão de Re-análise no mobile */}
                    {statusData?.status !== 'pending' && statusData?.status !== 'processing' && (
                        <div className="mt-3 sm:hidden">
                            <button
                                onClick={handleReanalyze}
                                disabled={reanalyzing}
                                title={`Re-analisar obra por ${reanalyzeCost} créditos`}
                                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition-all font-bold text-xs uppercase tracking-widest border border-indigo-100 shadow-sm active:scale-95"
                            >
                                <i className={`fa-solid fa-rotate-right ${reanalyzing ? 'animate-spin' : ''}`}></i>
                                {reanalyzing ? 'Reiniciando...' : `Re-analisar (${reanalyzeCost} crs)`}
                            </button>
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-8 pt-4 sm:pt-6 relative">
                    
                    {/* Painel de Detalhamento Técnico (Rationale) */}
                    {activeRationale && (
                        <div className="absolute inset-0 z-40 bg-white/95 backdrop-blur-md p-6 sm:p-10 flex flex-col animate-in slide-in-from-right-full duration-500 ease-out">
                            <div className="flex items-center justify-between mb-6 sm:mb-8">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-xl ${activeRationale.bg} ${activeRationale.color} flex items-center justify-center`}>
                                        <i className={`fa-solid ${activeRationale.icon}`}></i>
                                    </div>
                                    <h3 className="text-base sm:text-xl font-black text-slate-800 uppercase tracking-tight">Fundamentação: {activeRationale.label}</h3>
                                </div>
                                <button 
                                    onClick={() => setActiveRationale(null)}
                                    className="px-3 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-black text-[9px] sm:text-[10px] uppercase tracking-widest transition-colors"
                                >
                                    Voltar aos Dados
                                </button>
                            </div>

                            <div className="flex-1 space-y-6">
                                <div className="p-6 sm:p-8 bg-slate-50 rounded-3xl border border-slate-100 shadow-inner">
                                    <p className="text-slate-700 leading-relaxed font-medium text-base sm:text-lg italic">
                                        "{activeRationale.explanation || 'Justificativa técnica não disponível para esta música ou versão de análise.'}"
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-indigo-50/50 p-4 sm:p-6 rounded-2xl border border-indigo-100/50">
                                        <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-2">Métrica Analisada</h4>
                                        <p className="text-slate-800 font-bold text-sm sm:text-base">{activeRationale.label}</p>
                                    </div>
                                    <div className="bg-indigo-50/50 p-4 sm:p-6 rounded-2xl border border-indigo-100/50">
                                        <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-2">Score Atribuído</h4>
                                        <p className="text-slate-800 font-bold text-xl sm:text-2xl">{activeRationale.value}%</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            <p className="font-semibold text-slate-600">Carregando indicadores...</p>
                        </div>
                    ) : statusData?.status === 'pending' || statusData?.status === 'processing' ? (
                        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                            <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 relative">
                                <div className="absolute inset-0 rounded-full border-4 border-amber-200 border-t-amber-500 animate-spin"></div>
                                <i className="fa-solid fa-brain text-4xl"></i>
                            </div>
                            <h3 className="text-xl font-bold text-slate-800">Processando Análise</h3>
                            <p className="text-slate-500 max-w-sm">Nossa inteligência artificial está ouvindo e analisando cada detalhe da sua letra. Volte em instantes!</p>
                        </div>
                    ) : !statusData?.is_unlocked ? (
                        <div className="flex flex-col items-center justify-center min-h-[380px] sm:min-h-[420px] py-4 sm:py-8 relative my-auto w-full">
                            {/* Skeleton cards de fundo desfocados */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 w-full opacity-20 grayscale blur-[3px] pointer-events-none select-none absolute inset-0 p-2 sm:p-4 overflow-hidden">
                                {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                                    <div key={i} className="bg-slate-100 p-4 sm:p-6 rounded-2xl border border-dashed border-slate-300">
                                        <div className="h-3 sm:h-4 bg-slate-300 rounded w-1/2 mb-3 sm:mb-4"></div>
                                        <div className="h-6 sm:h-8 bg-slate-300 rounded w-full"></div>
                                    </div>
                                ))}
                            </div>

                            {/* Card de Desbloqueio no Centro */}
                            <div className="bg-white/95 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-indigo-100 shadow-2xl max-w-sm sm:max-w-md text-center space-y-4 sm:space-y-6 relative z-10 mx-auto border-t-4 border-t-indigo-600">
                                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center text-xl sm:text-2xl mx-auto shadow-lg shadow-indigo-200">
                                    <i className="fa-solid fa-lock"></i>
                                </div>
                                <div className="space-y-1.5 sm:space-y-2">
                                    <h3 className="text-lg sm:text-xl font-black text-slate-800 uppercase tracking-tight">Conteúdo Exclusivo</h3>
                                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">Desbloqueie a análise técnica completa para entender o potencial de viralização e as sacadas da sua obra.</p>
                                </div>
                                <button 
                                    onClick={handleUnlock}
                                    disabled={unlocking}
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-3.5 sm:py-4 px-5 sm:px-6 rounded-2xl font-black text-base sm:text-lg shadow-xl shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-3"
                                >
                                    {unlocking ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : (
                                        <>
                                            <i className="fa-solid fa-coins"></i>
                                            Desbloquear por {statusData?.cost || 10} Créditos
                                        </>
                                    )}
                                </button>
                                <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-widest">Acesso Vitalício Para Esta Música</p>
                            </div>
                        </div>
                    ) : analysisResult ? (
                        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            
                            {/* Dashboard Overview */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <ScoreCard 
                                    label="Viralidade" 
                                    value={analysisResult.virality?.virality_score} 
                                    explanation={analysisResult.virality?.explanation}
                                    icon="fa-bolt" 
                                    color="text-orange-500" 
                                    bg="bg-orange-50"
                                    onClick={setActiveRationale}
                                />
                                <ScoreCard 
                                    label="Originalidade" 
                                    value={analysisResult.originality?.originality_score} 
                                    explanation={analysisResult.originality?.explanation}
                                    icon="fa-fingerprint" 
                                    color="text-teal-500" 
                                    bg="bg-teal-50"
                                    onClick={setActiveRationale}
                                />
                                <ScoreCard 
                                    label="Densidade Semântica" 
                                    value={analysisResult.summary_scores?.semantic_density} 
                                    explanation={analysisResult.summary_scores?.semantic_density_explanation}
                                    icon="fa-layer-group" 
                                    color="text-blue-500" 
                                    bg="bg-blue-50"
                                    onClick={setActiveRationale}
                                />
                                <ScoreCard 
                                    label="Intensidade das Sacadas" 
                                    value={analysisResult.summary_scores?.avg_punchline_intensity} 
                                    explanation={analysisResult.summary_scores?.avg_punchline_intensity_explanation}
                                    icon="fa-fire" 
                                    color="text-rose-500" 
                                    bg="bg-rose-50"
                                    onClick={setActiveRationale}
                                />
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
                                {/* Mapa Emocional da Letra */}
                                <div className="space-y-4 sm:space-y-6">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-1.5 h-6 bg-indigo-600 rounded-full"></div>
                                        <div>
                                            <h4 className="font-black text-slate-800 uppercase tracking-widest text-sm sm:text-base">Mapa Emocional da Letra</h4>
                                            <p className="text-xs text-slate-400 font-medium mt-0.5">Sentimentos e atmosfera de composição</p>
                                        </div>
                                    </div>
                                    <div className="bg-slate-50/80 p-4 sm:p-6 rounded-3xl border border-slate-100 space-y-4 shadow-inner">
                                        {(() => {
                                            const rawVector = analysisResult.emotional_vector || {};
                                            const activeEntries = Object.entries(rawVector).filter(([_, v]) => (v || 0) > 0);
                                            const displayEntries = activeEntries.length > 0 ? activeEntries : Object.entries(rawVector);
                                            const totalSum = displayEntries.reduce((acc, [_, v]) => acc + (v || 0), 0);

                                            return displayEntries.map(([emotion, val]) => {
                                                const percentage = totalSum > 0 ? Math.round(((val || 0) / totalSum) * 100) : 0;
                                                return (
                                                    <div key={emotion} className="space-y-1.5">
                                                        <div className="flex justify-between text-xs font-black uppercase tracking-wider text-slate-600">
                                                            <span>{translateEmotion(emotion)}</span>
                                                            <span className="text-indigo-600 font-extrabold">{percentage}%</span>
                                                        </div>
                                                        <div className="h-3 bg-slate-200/80 rounded-full overflow-hidden shadow-inner">
                                                            <div 
                                                                className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(99,102,241,0.4)]" 
                                                                style={{ width: `${percentage}%` }}
                                                            ></div>
                                                        </div>
                                                    </div>
                                                );
                                            });
                                        })()}
                                    </div>
                                </div>

                                {/* Sacadas Identificadas (Punchlines Carousel Horizontal) */}
                                {(() => {
                                    const punchlines = Array.isArray(analysisResult.punchlines) 
                                        ? analysisResult.punchlines 
                                        : Object.values(analysisResult.punchlines || {});
                                    const total = punchlines.length;
                                    const current = punchlines[punchlineIndex] || punchlines[0];

                                    const prevSlide = () => {
                                        setPunchlineIndex(prev => (prev === 0 ? total - 1 : prev - 1));
                                    };

                                    const nextSlide = () => {
                                        setPunchlineIndex(prev => (prev === total - 1 ? 0 : prev + 1));
                                    };

                                    return (
                                        <div className="space-y-4 sm:space-y-6 flex flex-col justify-between h-full">
                                            {/* Header com Navegação */}
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="w-1.5 h-6 bg-rose-600 rounded-full shrink-0"></div>
                                                    <div className="min-w-0">
                                                        <h4 className="font-black text-slate-800 uppercase tracking-widest text-sm sm:text-base truncate">
                                                            Sacadas Identificadas ({total})
                                                        </h4>
                                                        <p className="text-xs text-slate-400 font-medium truncate">Versos de impacto e figuras de linguagem</p>
                                                    </div>
                                                </div>

                                                {/* Botões do Carrossel (Anterior / Próximo) */}
                                                {total > 1 && (
                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={prevSlide}
                                                            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-500 hover:text-white text-slate-600 flex items-center justify-center transition-all shadow-sm active:scale-95"
                                                            title="Anterior"
                                                        >
                                                            <i className="fas fa-chevron-left text-xs"></i>
                                                        </button>
                                                        <span className="text-[10px] font-mono font-black text-slate-500 px-1">
                                                            {punchlineIndex + 1}/{total}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={nextSlide}
                                                            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-500 hover:text-white text-slate-600 flex items-center justify-center transition-all shadow-sm active:scale-95"
                                                            title="Próximo"
                                                        >
                                                            <i className="fas fa-chevron-right text-xs"></i>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Card do Carrossel Exibindo de Um a Um */}
                                            {current ? (
                                                <div key={punchlineIndex} className="bg-white border-l-4 border-rose-500 p-5 sm:p-6 rounded-3xl shadow-md border border-slate-100/90 flex-1 flex flex-col justify-between space-y-4 animate-in fade-in slide-in-from-right-4 duration-300 relative overflow-hidden">
                                                    <div className="space-y-3">
                                                        <p className="font-bold text-slate-800 text-base sm:text-lg leading-relaxed italic">
                                                            "{current.text}"
                                                        </p>
                                                        <div className="pt-1">
                                                            <span className="inline-block text-[9px] sm:text-[10px] font-black uppercase px-3 py-1 bg-rose-50 text-rose-600 rounded-xl border border-rose-100 tracking-wider shadow-sm">
                                                                <i className="fas fa-sparkles text-[9px] mr-1.5 text-rose-500"></i>
                                                                {translatePunchlineType(current.type)}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed pt-1">
                                                            {current.explanation}
                                                        </p>
                                                    </div>

                                                    {/* Indicadores em Pontos (Dots) do Carrossel */}
                                                    {total > 1 && (
                                                        <div className="flex items-center justify-center gap-1.5 pt-3 border-t border-slate-50">
                                                            {punchlines.map((_, i) => (
                                                                <button
                                                                    key={i}
                                                                    type="button"
                                                                    onClick={() => setPunchlineIndex(i)}
                                                                    className={`h-2 rounded-full transition-all duration-300 ${i === punchlineIndex ? 'w-6 bg-rose-500' : 'w-2 bg-slate-200 hover:bg-slate-300'}`}
                                                                    title={`Sacada ${i + 1}`}
                                                                />
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="p-6 bg-slate-50 rounded-2xl text-center text-xs text-slate-400 font-medium">
                                                    Nenhuma sacada identificada.
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}
                            </div>

                            {/* Detalhes Finais */}
                            <div className="bg-slate-900 text-white p-8 rounded-3xl grid grid-cols-1 md:grid-cols-3 gap-8 shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 text-white/10 text-8xl">
                                    <i className="fa-solid fa-music"></i>
                                </div>
                                <div className="space-y-1 relative z-10">
                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Estilo Recomendado</span>
                                    <p className="text-lg font-bold">{analysisResult.artist_fit?.recommended_style || 'Generalista'}</p>
                                </div>
                                <div className="space-y-1 relative z-10">
                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Complexidade Linguística</span>
                                    <p className="text-lg font-bold">Score: {Math.round((analysisResult.linguistic_features?.complexity_score || 0) * 100)}/100</p>
                                </div>
                                <div className="space-y-1 relative z-10">
                                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Força do Refrão</span>
                                    <p className="text-lg font-bold">Impacto {Math.round((analysisResult.chorus_analysis?.chorus_strength_score || 0) * 100)}%</p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 text-center">
                            <i className="fa-solid fa-triangle-exclamation text-4xl text-rose-500 mb-4"></i>
                            <h3 className="text-xl font-bold text-slate-800">Erro na Análise</h3>
                            <p className="text-slate-500">Não foi possível carregar os indicadores desta obra.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

const ScoreCard = ({ label, value, explanation, icon, color, bg, onClick }) => {
    const numericValue = Math.round((value || 0) * 100);
    
    return (
        <div 
            onClick={() => onClick({ label, value: numericValue, explanation, icon, color, bg })}
            className={`${bg} p-6 rounded-3xl border border-white shadow-sm flex flex-col items-center text-center transition-transform hover:scale-105 hover:shadow-md cursor-pointer group duration-300 relative overflow-hidden`}
        >
            <div className={`w-10 h-10 rounded-full ${bg} ${color} flex items-center justify-center text-lg mb-3 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-colors group-hover:bg-white`}>
                <i className={`fa-solid ${icon}`}></i>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 group-hover:text-slate-600 transition-colors">{label}</p>
            <p className={`text-2xl font-black ${color}`}>{numericValue}%</p>
            
            <div className="mt-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className={`text-[8px] font-black uppercase tracking-tighter ${color}`}>Ver Detalhes</span>
                <i className={`fa-solid fa-chevron-right text-[8px] ${color}`}></i>
            </div>
        </div>
    );
};

export default IndicatorModal;
