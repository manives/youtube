import React, { useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AptidaoTimeline from '@/components/DashboardV2/AptidaoOperacional/AptidaoTimeline';

/**
 * AptidaoOperacional Extended View
 * Full-page detailed operational readiness status & timeline (Image 3).
 */
export default function Index({ user, aptidao, initialFaseId = 1 }) {
    const { aptidao_operacional } = usePage().props;
    const [liveData, setLiveData] = useState(aptidao || aptidao_operacional);

    React.useEffect(() => {
        if (aptidao) {
            setLiveData(aptidao);
        } else if (aptidao_operacional) {
            setLiveData(aptidao_operacional);
        }
    }, [aptidao, aptidao_operacional]);

    React.useEffect(() => {
        let isMounted = true;

        const fetchStatus = async () => {
            try {
                const res = await window.axios.get('/api/aptidao-operacional/status');
                if (isMounted && res.data?.success && res.data?.data) {
                    setLiveData(res.data.data);
                }
            } catch (err) {
                // Silencioso para não poluir console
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

    const data = liveData;

    const [selectedFaseId, setSelectedFaseId] = useState(
        initialFaseId || data?.active_fase_id || 1
    );

    if (!data || !data.fases || data.fases.length === 0) {
        return (
            <AuthenticatedLayout user={user} header="Aptidão Operacional">
                <Head title="Aptidão Operacional — compositor.top" />
                <div className="p-8 text-center text-slate-500">
                    Carregando dados de aptidão operacional...
                </div>
            </AuthenticatedLayout>
        );
    }

    const percentage = data.overall_percentage || 0;
    const fases = data.fases || [];
    const status = data.status || {};
    const badges = data.badges || { earned: [], next: null };

    const selectedFase = fases.find(f => f.id === selectedFaseId) || fases[0];
    const nextBadge = badges.next;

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

    const handleFaseClick = (fase) => {
        setSelectedFaseId(fase.id);

        const targetItem = (fase.items || []).find(i => !i.is_completed) || (fase.items || [])[0];
        if (targetItem) {
            handleAction(targetItem);
        } else {
            const faseKey = fase.key || '';
            switch (faseKey) {
                case 'cadastro_basico':
                case 'perfil_completo':
                    window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'identity' } }));
                    break;
                case 'consentimentos':
                    window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'consents' } }));
                    break;
                case 'mandato_autorizacao':
                    window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'authorization' } }));
                    break;
                case 'kyc':
                    window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'kyc' } }));
                    break;
                case 'dados_bancarios':
                    window.dispatchEvent(new CustomEvent('openBankingModal'));
                    break;
                case 'vitrine':
                    router.visit('/escritorio-virtual/aparencia');
                    break;
                case 'push':
                    window.dispatchEvent(new CustomEvent('openCarteiraModal'));
                    break;
                case 'foto':
                    window.dispatchEvent(new CustomEvent('openProfilePhotoEnhanceModal'));
                    break;
                default:
                    switch (fase.number || fase.id) {
                        case 1:
                        case 2:
                            window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'identity' } }));
                            break;
                        case 3:
                            window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'consents' } }));
                            break;
                        case 4:
                            window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'authorization' } }));
                            break;
                        case 5:
                            window.dispatchEvent(new CustomEvent('openBankingModal'));
                            break;
                        case 6:
                            router.visit('/escritorio-virtual/aparencia');
                            break;
                        case 7:
                            window.dispatchEvent(new CustomEvent('openCarteiraModal'));
                            break;
                        case 8:
                            window.dispatchEvent(new CustomEvent('openProfilePhotoEnhanceModal'));
                            break;
                        case 9:
                            window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'kyc' } }));
                            break;
                        default:
                            window.dispatchEvent(new CustomEvent('openProfileModal'));
                            break;
                    }
                    break;
            }
        }
    };

    return (
        <AuthenticatedLayout user={user}>
            <Head title="Aptidão Operacional — compositor.top" />

            <div className="space-y-6 max-w-7xl mx-auto">
                {/* Breadcrumb Header */}
                <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                    <Link href="/escritorio-virtual" className="hover:text-indigo-600 transition-colors">
                        Dashboard
                    </Link>
                    <span>•</span>
                    <span className="text-slate-700">Aptidão Operacional</span>
                </div>

                {/* 1. TOP CARD: 7-STEP INTERACTIVE STEPPER TRACK */}
                <div className="bg-white rounded-[32px] sm:rounded-[36px] p-6 sm:p-8 border border-slate-100 shadow-sm shadow-slate-200/50">
                    <div className="mb-6">
                        <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                            Aptidão Operacional
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-400 font-medium mt-1">
                            Complete as etapas para liberar todos os recursos e operar contratos, saques e notificações.
                        </p>
                    </div>

                    {/* Stepper with Connecting Line */}
                    <div className="relative w-full overflow-x-auto no-scrollbar pb-2 pt-2">
                        <div className="min-w-[760px] sm:min-w-full flex items-start justify-between relative px-2">
                            {/* Line */}
                            <div className="absolute top-[26px] left-[40px] right-[40px] h-[2px] bg-slate-100 -z-0">
                                <div 
                                    className="h-full bg-gradient-to-r from-emerald-400 to-indigo-400 transition-all duration-700"
                                    style={{ 
                                        width: `${Math.min(100, Math.max(0, (fases.filter(f => f.is_completed).length / Math.max(1, fases.length - 1)) * 100))}%` 
                                    }}
                                />
                            </div>

                            {fases.map((fase) => {
                                const isCompleted = fase.is_completed;
                                const isInProgress = fase.status === 'in_progress';
                                const isSelected = selectedFaseId === fase.id;
                                const isOptional = fase.is_optional;

                                let circleBg = 'bg-slate-50 text-slate-400 border-slate-200';
                                let badgeBg = 'bg-slate-200 text-slate-600';
                                let statusColor = 'text-slate-400';
                                let statusText = isOptional ? 'Opcional' : 'Pendente';

                                if (isCompleted) {
                                    circleBg = 'bg-emerald-50 text-emerald-600 border-emerald-300 shadow-sm shadow-emerald-100';
                                    badgeBg = 'bg-emerald-500 text-white';
                                    statusColor = 'text-emerald-600';
                                    statusText = 'Concluído';
                                } else if (isInProgress) {
                                    circleBg = 'bg-indigo-50 text-indigo-600 border-indigo-500 shadow-md shadow-indigo-100 ring-4 ring-indigo-500/10';
                                    badgeBg = 'bg-indigo-600 text-white';
                                    statusColor = 'text-indigo-600';
                                    statusText = 'Em andamento';
                                }

                                return (
                                    <button
                                        key={fase.id}
                                        type="button"
                                        onClick={() => handleFaseClick(fase)}
                                        className={`group flex flex-col items-center text-center relative z-10 flex-1 px-1 cursor-pointer bg-transparent border-none p-0 focus:outline-none transition-all duration-200 ${
                                            isSelected ? 'scale-105' : 'opacity-85 hover:opacity-100'
                                        }`}
                                    >
                                        {/* Circle with Icon */}
                                        <div className="relative mb-2">
                                            <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center text-base sm:text-lg transition-all duration-300 ${circleBg} ${
                                                isSelected ? 'ring-4 ring-indigo-500/20' : ''
                                            }`}>
                                                <i className={`fas ${fase.icon}`}></i>
                                            </div>
                                            <span className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs ${badgeBg}`}>
                                                {fase.number}
                                            </span>
                                        </div>

                                        {/* Title */}
                                        <span className={`text-xs font-bold leading-tight transition-colors ${
                                            isSelected ? 'text-indigo-600 font-black' : 'text-slate-700 group-hover:text-indigo-600'
                                        }`}>
                                            {fase.name}
                                        </span>

                                        {/* Sub-description */}
                                        <span className="text-[9.5px] text-slate-400 font-medium leading-tight mt-1 line-clamp-2 max-w-[110px] hidden sm:block">
                                            {fase.short_description}
                                        </span>

                                        {/* Status */}
                                        <span className={`text-[10px] font-bold flex items-center justify-center gap-1 mt-1.5 ${statusColor}`}>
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

                {/* 2. MIDDLE SECTION: PROGRESS BAR & CURRENT STATUS CARD */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    {/* Left: Overall Progress Bar Card */}
                    <div className="bg-white rounded-[28px] sm:rounded-[32px] p-6 border border-slate-100 shadow-sm shadow-slate-200/50 flex flex-col justify-between">
                        <div>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                                Seu progresso geral
                            </span>
                            <div className="text-3xl sm:text-4xl font-black text-indigo-600 tracking-tight">
                                {percentage}%
                            </div>
                        </div>

                        <div className="w-full bg-slate-100 rounded-full h-3.5 mt-4 overflow-hidden">
                            <div 
                                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-violet-600 rounded-full transition-all duration-1000 ease-out"
                                style={{ width: `${Math.max(percentage, 4)}%` }}
                            />
                        </div>
                    </div>

                    {/* Right: Operational Readiness Status Card */}
                    <div className="bg-white rounded-[28px] sm:rounded-[32px] p-6 border border-slate-100 shadow-sm shadow-slate-200/50 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                    Status atual
                                </span>
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                    status.color === 'emerald' 
                                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                                        : (status.color === 'indigo' ? 'bg-indigo-50 text-indigo-600 border border-indigo-200' : 'bg-amber-50 text-amber-600 border border-amber-200')
                                }`}>
                                    {status.badge || 'Em Andamento'}
                                </span>
                            </div>

                            <div className="text-lg sm:text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                                <span>{status.title}</span>
                                <i className="fas fa-info-circle text-xs text-indigo-400" title={status.description}></i>
                            </div>

                            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1 leading-relaxed">
                                {status.description}
                            </p>
                        </div>
                    </div>
                </div>

                {/* 3. BOTTOM SECTION: TIMELINE (LEFT) & SIDE CARDS (RIGHT) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Vertical Timeline (7 cols) */}
                    <div className="lg:col-span-7">
                        <AptidaoTimeline 
                            fase={selectedFase} 
                            onAction={handleAction} 
                        />
                    </div>

                    {/* Right: Gamification Cards (5 cols) */}
                    <div className="lg:col-span-5 space-y-4 sm:space-y-5">
                        {/* Card 1: Benefits */}
                        <div className="bg-gradient-to-br from-indigo-50/60 via-purple-50/40 to-white rounded-[28px] sm:rounded-[32px] p-6 border border-indigo-100/80 shadow-sm shadow-indigo-100/30">
                            <div className="flex items-center gap-2.5 mb-3">
                                <div className="w-8 h-8 rounded-xl bg-indigo-500 text-white flex items-center justify-center text-sm shadow-sm shadow-indigo-200">
                                    <i className="fas fa-star"></i>
                                </div>
                                <h4 className="text-sm font-black text-slate-800 tracking-tight">
                                    Benefícios ao concluir esta fase
                                </h4>
                            </div>

                            <ul className="space-y-2 mt-3">
                                {selectedFase.benefits?.map((benefit, idx) => (
                                    <li key={idx} className="flex items-start gap-2 text-xs font-medium text-slate-600 leading-relaxed">
                                        <i className="fas fa-check text-emerald-500 text-[10px] mt-0.5 shrink-0"></i>
                                        <span>{benefit}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Card 2: Next Badge Achievement */}
                        {nextBadge && (
                            <div className="bg-white rounded-[28px] sm:rounded-[32px] p-6 border border-slate-100 shadow-sm shadow-slate-200/50">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center text-lg shrink-0">
                                        <i className={`fas ${nextBadge.icon}`}></i>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                                            Próxima conquista
                                        </span>
                                        <h4 className="text-sm font-black text-slate-800">
                                            {nextBadge.name}
                                        </h4>
                                    </div>
                                </div>

                                <p className="text-xs text-slate-500 font-medium leading-relaxed mt-2">
                                    {nextBadge.description}
                                </p>

                                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-400">
                                    <span>Progresso da conquista:</span>
                                    <span className="text-indigo-600 font-black">
                                        {nextBadge.completed_count} de {nextBadge.total_count} etapas concluídas
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* Card 3: Next Phase Reward (Yellow/Amber box) */}
                        <div className="bg-amber-50/80 rounded-[28px] sm:rounded-[32px] p-6 border border-amber-200/80 shadow-sm shadow-amber-100/30">
                            <div className="flex items-center gap-2.5 mb-2">
                                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center text-sm shadow-sm shadow-amber-200 shrink-0">
                                    <i className="fas fa-gift"></i>
                                </div>
                                <h4 className="text-sm font-black text-amber-950 tracking-tight">
                                    Recompensa ao avançar
                                </h4>
                            </div>

                            <p className="text-xs text-amber-900 font-medium leading-relaxed mt-1">
                                {selectedFase.reward_text}
                            </p>

                            <div className="mt-3 pt-3 border-t border-amber-200/60 space-y-1.5 text-xs font-bold text-amber-900">
                                <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                    <span>Selo de Conquista: {selectedFase.badge_name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                    <span>Desbloqueio de capacidades operacionais reais</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
