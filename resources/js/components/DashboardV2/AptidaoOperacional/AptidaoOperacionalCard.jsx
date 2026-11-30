import React from 'react';
import { Link, router, usePage } from '@inertiajs/react';

/**
 * AptidaoOperacionalCard
 * Compact overview card displayed at the top of the main Dashboard.
 * Matches Image 1 (Desktop) and Image 2 (Mobile).
 */
export default function AptidaoOperacionalCard({ customAptidao = null, className = '' }) {
    const { aptidao_operacional } = usePage().props;
    const [liveAptidao, setLiveAptidao] = React.useState(customAptidao || aptidao_operacional);

    React.useEffect(() => {
        if (customAptidao) {
            setLiveAptidao(customAptidao);
        } else if (aptidao_operacional) {
            setLiveAptidao(aptidao_operacional);
        }
    }, [aptidao_operacional, customAptidao]);

    React.useEffect(() => {
        let isMounted = true;

        const fetchStatus = async () => {
            try {
                const res = await window.axios.get('/api/aptidao-operacional/status');
                if (isMounted && res.data?.success && res.data?.data) {
                    setLiveAptidao(res.data.data);
                }
            } catch (err) {
                // Silencioso
            }
        };

        // 1. Polling a cada 5 segundos se a aba estiver visível
        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchStatus();
            }
        }, 5000);

        // 2. Disparos imediatos em eventos de foco, visibilidade ou fechamento de modais
        const handleEvent = () => fetchStatus();
        window.addEventListener('aptidaoUpdated', handleEvent);
        window.addEventListener('focus', handleEvent);
        document.addEventListener('visibilitychange', handleEvent);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
            window.removeEventListener('aptidaoUpdated', handleEvent);
            window.removeEventListener('focus', handleEvent);
            document.removeEventListener('visibilitychange', handleEvent);
        };
    }, []);

    const aptidao = liveAptidao;

    if (!aptidao || !aptidao.fases || aptidao.fases.length === 0) {
        return null;
    }

    const percentage = aptidao.overall_percentage || 0;
    const fases = aptidao.fases || [];

    const handleFaseClick = (faseId) => {
        router.visit(route('dashboard.aptidao-operacional', { fase: faseId }));
    };

    return (
        <div className={`bg-white rounded-[32px] sm:rounded-[36px] p-5 sm:p-7 border border-slate-100 shadow-sm shadow-slate-200/50 mb-6 transition-all duration-300 relative overflow-hidden ${className}`}>
            {/* Header: Title + Badge + Action */}
            <div className="flex items-start sm:items-center justify-between gap-4 mb-4 sm:mb-5">
                <div className="flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                            Aptidão Operacional
                        </h2>
                        <span className="inline-flex items-center justify-center px-2.5 py-1 bg-violet-100 text-violet-700 text-xs font-black rounded-lg">
                            {percentage}%
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-400 font-medium mt-1">
                        Complete suas etapas para liberar todos os recursos, contratos, saques e notificações.
                    </p>
                </div>

                <Link
                    href={route('dashboard.aptidao-operacional')}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-slate-50 hover:bg-indigo-600 text-slate-600 hover:text-white border border-slate-200/80 hover:border-indigo-600 rounded-2xl text-xs font-bold transition-all duration-200 shadow-xs active:scale-95 group"
                >
                    <span>Ver detalhes</span>
                    <i className="fas fa-arrow-right text-[10px] text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all"></i>
                </Link>
            </div>

            {/* Horizontal Progress Bar */}
            <div className="w-full bg-slate-100 rounded-full h-2 sm:h-2.5 mb-6 sm:mb-8 overflow-hidden">
                <div 
                    className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-violet-600 rounded-full transition-all duration-1000 ease-out shadow-xs"
                    style={{ width: `${Math.max(percentage, 4)}%` }}
                />
            </div>

            {/* 7 Fases Track - Horizontal Connected Stepper */}
            <div className="relative w-full overflow-x-auto no-scrollbar pb-2 pt-1">
                <div className="min-w-[680px] sm:min-w-full flex items-start justify-between relative px-2">
                    
                    {/* Background Connecting Line */}
                    <div className="absolute top-[24px] left-[35px] right-[35px] h-[2px] bg-slate-100 -z-0">
                        <div 
                            className="h-full bg-gradient-to-r from-emerald-400 to-indigo-400 transition-all duration-700"
                            style={{ 
                                width: `${Math.min(100, Math.max(0, (fases.filter(f => f.is_completed).length / Math.max(1, fases.length - 1)) * 100))}%` 
                            }}
                        />
                    </div>

                    {fases.map((fase, index) => {
                        const isCompleted = fase.is_completed;
                        const isInProgress = fase.status === 'in_progress';
                        const isOptional = fase.is_optional;

                        let circleBg = 'bg-slate-50 text-slate-400 border-slate-200';
                        let badgeBg = 'bg-slate-200 text-slate-600';
                        let statusColor = 'text-slate-400';
                        let statusText = isOptional ? 'Opcional' : 'Pendente';
                        let statusIcon = isOptional ? 'fa-circle-dot' : 'fa-circle';

                        if (isCompleted) {
                            circleBg = 'bg-emerald-50 text-emerald-600 border-emerald-300 shadow-sm shadow-emerald-100';
                            badgeBg = 'bg-emerald-500 text-white';
                            statusColor = 'text-emerald-600';
                            statusText = 'Concluído';
                            statusIcon = 'fa-check';
                        } else if (isInProgress) {
                            circleBg = 'bg-indigo-50 text-indigo-600 border-indigo-500 shadow-md shadow-indigo-100 ring-4 ring-indigo-500/10 scale-105';
                            badgeBg = 'bg-indigo-600 text-white';
                            statusColor = 'text-indigo-600';
                            statusText = 'Em andamento';
                            statusIcon = 'fa-circle-dot';
                        }

                        return (
                            <button
                                key={fase.id}
                                type="button"
                                onClick={() => handleFaseClick(fase.id)}
                                className="group flex flex-col items-center text-center relative z-10 w-[92px] sm:w-auto flex-1 cursor-pointer bg-transparent border-none p-0 focus:outline-none transition-transform active:scale-95"
                            >
                                {/* Circle with Icon + Step Number */}
                                <div className="relative mb-2">
                                    <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center text-base sm:text-lg transition-all duration-300 group-hover:scale-110 ${circleBg}`}>
                                        <i className={`fas ${fase.icon}`}></i>
                                    </div>
                                    <span className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs ${badgeBg}`}>
                                        {fase.number}
                                    </span>
                                </div>

                                {/* Title */}
                                <span className="text-[11px] sm:text-xs font-bold text-slate-700 leading-tight transition-colors group-hover:text-indigo-600 line-clamp-1">
                                    {fase.name}
                                </span>

                                {/* Status */}
                                <span className={`text-[9.5px] sm:text-[10px] font-bold flex items-center justify-center gap-1 mt-1 ${statusColor}`}>
                                    {isCompleted && <i className="fas fa-check text-[8px]"></i>}
                                    {isInProgress && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>}
                                    {statusText}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
