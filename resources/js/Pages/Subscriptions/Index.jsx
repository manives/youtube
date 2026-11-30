import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { 
    Check, 
    Sparkles, 
    Sliders, 
    ShoppingCart, 
    ArrowRight, 
    X, 
    ShieldCheck, 
    Coins, 
    Clock, 
    Info,
    Layers,
    ChevronRight,
    ChevronLeft,
    Search,
    Infinity as InfinityIcon,
    MoveHorizontal
} from 'lucide-react';
import Swal from 'sweetalert2';

function formatMoney(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

export default function SubscriptionsIndex({ 
    auth, 
    plans = [], 
    features = [], 
    currentSubscription = null,
    userCredits = 0,
    creditsExpiresAt = null,
    isAdmin = false
}) {
    const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
    const [detailedPlan, setDetailedPlan] = useState(null);
    const [featureSearch, setFeatureSearch] = useState('');
    const [customComposition, setCustomComposition] = useState(() => {
        const initial = {};
        features.forEach(f => {
            initial[f.id] = f.default_credits || 10;
        });
        return initial;
    });

    // Mapeamento de features para lookup rápido de descrições e preços unitários
    const featuresMap = useMemo(() => {
        const map = {};
        features.forEach(f => {
            if (f.id) map[f.id] = f;
            if (f.slug) map[f.slug] = f;
        });
        return map;
    }, [features]);

    // Encontra o plano personalizado
    const customPlan = plans.find(p => p.is_custom);

    // Cálculo em tempo real dos créditos e preço customizado
    const calculateCustomLive = () => {
        let credits = 0;
        let price = 0;
        const details = [];

        features.forEach(f => {
            const qty = Number(customComposition[f.id] || 0);
            const sub = qty * Number(f.price_per_credit || 1);
            credits += qty;
            price += sub;
            if (qty > 0) {
                details.push({
                    feature_id: f.id,
                    name: f.name,
                    icon: f.icon,
                    slug: f.slug,
                    credits: qty,
                    subtotal: sub,
                });
            }
        });

        return {
            credits,
            price: Math.max(0, price),
            formattedPrice: formatMoney(price),
            details,
        };
    };

    const customLive = calculateCustomLive();

    const handleCustomQtyChange = (featureId, newQty) => {
        const feat = features.find(f => f.id === featureId);
        const min = feat ? (feat.min_credits ?? 0) : 0;
        const max = feat ? (feat.max_credits ?? 1000) : 1000;
        const clamped = Math.max(min, Math.min(Number(newQty) || 0, max));

        setCustomComposition(prev => ({
            ...prev,
            [featureId]: clamped,
        }));
    };

    const handleSubscribe = (plan, isFromCustomizer = false) => {
        if (!auth?.user) {
            Swal.fire({
                title: 'Acesse sua conta',
                text: 'Faça login ou cadastre-se para assinar um plano e liberar sua franquia de créditos.',
                icon: 'info',
                confirmButtonColor: '#059669',
                confirmButtonText: 'Entrar na Plataforma',
                showCancelButton: true,
                cancelButtonText: 'Cancelar',
            }).then((res) => {
                if (res.isConfirmed) {
                    router.visit('/login');
                }
            });
            return;
        }

        const isUpgrade = currentSubscription && currentSubscription.status === 'active' && currentSubscription.plan_id !== plan.id;

        if (plan.is_custom) {
            // Se for plano customizado, salvamos a composição no sessionStorage para o checkout
            const customData = {
                plan_id: plan.id,
                name: plan.name,
                is_custom: true,
                price: customLive.price,
                total_credits: customLive.credits,
                features: customLive.details,
            };
            sessionStorage.setItem('compositor_custom_plan', JSON.stringify(customData));
            router.visit(`/assinaturas/checkout?plan_id=${plan.id}&custom=1${isUpgrade ? '&upgrade=1' : ''}`);
        } else {
            sessionStorage.removeItem('compositor_custom_plan');
            router.visit(`/assinaturas/checkout?plan_id=${plan.id}${isUpgrade ? '&upgrade=1' : ''}`);
        }
    };

    // =========================================================================
    // CONFIGURAÇÃO DO CARROSSEL INFINITO DE PLANOS
    // =========================================================================
    const COPIES_COUNT = 5;
    const CENTER_COPY_INDEX = 2; // conjunto central de referência

    const infinitePlans = useMemo(() => {
        if (!plans || plans.length === 0) return [];
        const items = [];
        for (let c = 0; c < COPIES_COUNT; c++) {
            plans.forEach((plan, planIdx) => {
                items.push({
                    ...plan,
                    _cloneId: `${plan.id}-clone-${c}-${planIdx}`,
                    _copyIndex: c,
                    _originalIndex: planIdx,
                });
            });
        }
        return items;
    }, [plans]);

    const carouselRef = useRef(null);
    const [activePlanIndex, setActivePlanIndex] = useState(0);

    // Estados para Drag suave com o mouse no Desktop
    const [isMouseDown, setIsMouseDown] = useState(false);
    const [startX, setStartX] = useState(0);
    const [startScrollLeft, setStartScrollLeft] = useState(0);
    const [hasDragged, setHasDragged] = useState(false);

    // Mede a largura real de um conjunto completo no DOM
    const getSetWidth = useCallback(() => {
        if (!carouselRef.current || plans.length === 0) return 0;
        const container = carouselRef.current;
        const first = container.children[0];
        const second = container.children[1];
        if (first && second) {
            const step = second.offsetLeft - first.offsetLeft;
            return step * plans.length;
        }
        return (335 + 24) * plans.length;
    }, [plans.length]);

    // Posiciona o scroll inicial no centro
    useEffect(() => {
        if (!carouselRef.current || plans.length === 0) return;
        const container = carouselRef.current;

        const timer = setTimeout(() => {
            const setWidth = getSetWidth();
            if (setWidth > 0) {
                container.scrollLeft = setWidth * CENTER_COPY_INDEX;
            }
        }, 120);

        return () => clearTimeout(timer);
    }, [plans, getSetWidth]);

    // Loop infinito imperceptível e cálculo do plano central
    const handleCarouselScroll = useCallback(() => {
        if (!carouselRef.current || plans.length === 0) return;
        const container = carouselRef.current;
        const setWidth = getSetWidth();
        if (setWidth <= 0) return;

        // Se o usuário rolou além do conjunto 3.5, recua 1 conjunto instantaneamente
        if (container.scrollLeft >= setWidth * 3.5) {
            container.scrollLeft -= setWidth;
        }
        // Se o usuário rolou antes do conjunto 0.5, avança 1 conjunto instantaneamente
        else if (container.scrollLeft <= setWidth * 0.5) {
            container.scrollLeft += setWidth;
        }

        // Identifica qual plano original está no centro
        const first = container.children[0];
        const second = container.children[1];
        const step = (first && second) ? (second.offsetLeft - first.offsetLeft) : 359;
        const center = container.scrollLeft + container.clientWidth / 2;
        const rawIndex = Math.round((center - step / 2) / step);
        const normalized = ((rawIndex % plans.length) + plans.length) % plans.length;
        setActivePlanIndex(normalized);
    }, [plans.length, getSetWidth]);

    const scrollPrev = () => {
        if (!carouselRef.current) return;
        const container = carouselRef.current;
        const first = container.children[0];
        const second = container.children[1];
        const step = (first && second) ? (second.offsetLeft - first.offsetLeft) : 359;
        container.scrollBy({ left: -step, behavior: 'smooth' });
    };

    const scrollNext = () => {
        if (!carouselRef.current) return;
        const container = carouselRef.current;
        const first = container.children[0];
        const second = container.children[1];
        const step = (first && second) ? (second.offsetLeft - first.offsetLeft) : 359;
        container.scrollBy({ left: step, behavior: 'smooth' });
    };

    const scrollToPlan = (targetIndex) => {
        if (!carouselRef.current) return;
        const container = carouselRef.current;
        const first = container.children[0];
        const second = container.children[1];
        const step = (first && second) ? (second.offsetLeft - first.offsetLeft) : 359;
        const setWidth = step * plans.length;
        const targetScroll = setWidth * CENTER_COPY_INDEX + targetIndex * step - (container.clientWidth - step) / 2;
        container.scrollTo({ left: targetScroll, behavior: 'smooth' });
    };

    const handleMouseDown = (e) => {
        if (!carouselRef.current) return;
        setIsMouseDown(true);
        setHasDragged(false);
        setStartX(e.pageX - carouselRef.current.offsetLeft);
        setStartScrollLeft(carouselRef.current.scrollLeft);
    };

    const handleMouseMove = (e) => {
        if (!isMouseDown || !carouselRef.current) return;
        e.preventDefault();
        const x = e.pageX - carouselRef.current.offsetLeft;
        const walk = (x - startX) * 1.3;
        if (Math.abs(walk) > 6) {
            setHasDragged(true);
        }
        carouselRef.current.scrollLeft = startScrollLeft - walk;
    };

    const handleMouseUp = () => {
        setIsMouseDown(false);
    };

    // Helper para evitar que arraste dispare cliques acidentais
    const safeClick = (fn) => (e) => {
        if (hasDragged) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        fn();
    };

    const content = (
        <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            {/* Header da Vitrine */}
            <div className="text-center max-w-3xl mx-auto mb-12">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-black uppercase tracking-wider mb-4">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    Planos de Assinatura & Créditos
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
                    Potencialize suas criações musicais
                </h1>
                <p className="mt-4 text-base sm:text-lg text-slate-600 font-medium leading-relaxed">
                    Escolha o plano ideal para suas produções ou monte uma composição sob medida com validade de 30 dias e renovação simplificada via Pix ou Cartão.
                </p>

                {/* Status do usuário logado se houver */}
                {auth?.user && (
                    <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-4 bg-white border border-slate-200/90 shadow-sm rounded-2xl px-5 py-3">
                        <div className="flex items-center gap-2">
                            <Coins className="w-5 h-5 text-amber-500" />
                            <span className="text-xs font-bold text-slate-500">Seu saldo atual:</span>
                            <span className="text-sm font-black text-slate-900">{userCredits} créditos</span>
                        </div>
                        {currentSubscription && (
                            <div className="flex items-center gap-2 pl-4 border-l border-slate-200">
                                <span className="text-xs font-bold text-slate-500">Plano ativo:</span>
                                <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                                    {currentSubscription.plan?.name || 'Assinante'}
                                </span>
                            </div>
                        )}
                        <div className="flex items-center gap-2 pl-4 border-l border-slate-200">
                            <Clock className="w-4 h-4 text-slate-400" />
                            <span className="text-xs font-bold text-slate-500">Expiração:</span>
                            <span className="text-xs font-black text-slate-700">
                                {isAdmin ? 'Sem expiração (Admin)' : (creditsExpiresAt || 'Validade de 30 dias')}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Barra de Controles e Destaque do Carrossel Infinito */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 px-1">
                <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-black uppercase tracking-wider shadow-2xs">
                        <InfinityIcon className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                        Planos em Carrossel Infinito
                    </span>
                    <span className="text-xs font-bold text-slate-500 hidden sm:inline-flex items-center gap-1.5">
                        <MoveHorizontal className="w-3.5 h-3.5 text-slate-400" />
                        Role ou arraste para navegar continuamente
                    </span>
                </div>

                {/* Setas de navegação compactas */}
                <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                        type="button"
                        onClick={scrollPrev}
                        className="w-10 h-10 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-indigo-600 flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95 cursor-pointer"
                        title="Plano Anterior"
                        aria-label="Plano Anterior"
                    >
                        <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                    </button>
                    <button
                        type="button"
                        onClick={scrollNext}
                        className="w-10 h-10 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-indigo-600 flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95 cursor-pointer"
                        title="Próximo Plano"
                        aria-label="Próximo Plano"
                    >
                        <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                    </button>
                </div>
            </div>

            {/* Container do Carrossel Infinito com Setas Flutuantes e Fades Laterais */}
            <div className="relative group/carousel -mx-4 sm:-mx-6 lg:-mx-8">
                {/* Fade Lateral Esquerdo */}
                <div className="absolute left-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-r from-slate-50 via-slate-50/80 to-transparent pointer-events-none z-10" />

                {/* Fade Lateral Direito */}
                <div className="absolute right-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-l from-slate-50 via-slate-50/80 to-transparent pointer-events-none z-10" />

                {/* Botão Flutuante Esquerdo */}
                <button
                    type="button"
                    onClick={scrollPrev}
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/95 hover:bg-white text-slate-800 hover:text-indigo-600 border border-slate-200/90 shadow-xl flex items-center justify-center z-20 transition-all hover:scale-110 active:scale-95 cursor-pointer backdrop-blur-md opacity-90 hover:opacity-100"
                    aria-label="Anterior"
                >
                    <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
                </button>

                {/* Botão Flutuante Direito */}
                <button
                    type="button"
                    onClick={scrollNext}
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/95 hover:bg-white text-slate-800 hover:text-indigo-600 border border-slate-200/90 shadow-xl flex items-center justify-center z-20 transition-all hover:scale-110 active:scale-95 cursor-pointer backdrop-blur-md opacity-90 hover:opacity-100"
                    aria-label="Próximo"
                >
                    <ChevronRight className="w-6 h-6 stroke-[2.5]" />
                </button>

                {/* Fita de Rolagem Infinita */}
                <div
                    ref={carouselRef}
                    onScroll={handleCarouselScroll}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    className="flex items-stretch gap-6 overflow-x-auto py-5 px-6 sm:px-14 cursor-grab active:cursor-grabbing select-none"
                    style={{ 
                        scrollBehavior: 'auto', 
                        WebkitOverflowScrolling: 'touch',
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none'
                    }}
                >
                    {infinitePlans.map((plan) => {
                        const isPopular = plan.badge === 'Mais Popular';
                        const isCustom = Boolean(plan.is_custom);
                        const isCurrent = currentSubscription && currentSubscription.plan_id === plan.id && currentSubscription.status === 'active';

                        return (
                            <div key={plan._cloneId} className="w-[305px] sm:w-[340px] shrink-0 flex flex-col">
                                {/* Card Principal */}
                                <div className={`relative flex-1 bg-white rounded-3xl border transition-all duration-300 flex flex-col p-6 sm:p-7 shadow-sm hover:shadow-lg ${
                                    isPopular 
                                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-emerald-500/10' 
                                        : isCustom 
                                            ? 'border-indigo-400/80 bg-gradient-to-b from-indigo-50/20 to-white' 
                                            : 'border-slate-200 hover:border-slate-300'
                                }`}>
                                    {/* Badge de Destaque */}
                                    {plan.badge && (
                                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shadow-sm ${
                                                isPopular 
                                                    ? 'bg-emerald-600 text-white' 
                                                    : 'bg-indigo-600 text-white'
                                            }`}>
                                                <Sparkles className="w-3 h-3" />
                                                {plan.badge}
                                            </span>
                                        </div>
                                    )}

                                    {/* Cabeçalho do Card */}
                                    <div className="flex items-center justify-between gap-3 mt-1 mb-4">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-sm ${
                                            isPopular 
                                                ? 'bg-emerald-100 text-emerald-700' 
                                                : isCustom 
                                                    ? 'bg-indigo-100 text-indigo-700' 
                                                    : 'bg-slate-100 text-slate-700'
                                        }`}>
                                            <i className={plan.icon || 'fas fa-crown'} />
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg shrink-0 max-w-[190px] text-right truncate">
                                            {plan.applicability_label || 'Geral'}
                                        </span>
                                    </div>

                                    <h3 className="text-xl font-black text-slate-900 tracking-tight">
                                        {plan.name}
                                    </h3>

                                    <p className="mt-2 text-xs font-medium text-slate-600 min-h-[36px] line-clamp-2">
                                        {plan.description}
                                    </p>

                                    {/* Bloco de Preço */}
                                    <div className="mt-5 pt-4 border-t border-slate-100 min-h-[78px] flex flex-col justify-center">
                                        {isCustom ? (
                                            <div className="bg-indigo-50/60 border border-indigo-100/80 rounded-2xl p-2.5 flex items-center justify-between">
                                                <div>
                                                    <span className="block text-[10px] font-black uppercase tracking-wider text-indigo-700">Preço Dinâmico</span>
                                                    <span className="text-lg font-black text-indigo-950">
                                                        {customLive.formattedPrice}<span className="text-xs font-bold text-slate-500">/mês</span>
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={safeClick(() => setIsCustomizerOpen(true))}
                                                    className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                                                    title="Ajustar créditos"
                                                >
                                                    <Sliders className="w-3.5 h-3.5" />
                                                    <span>Ajustar</span>
                                                </button>
                                            </div>
                                        ) : (
                                            <div>
                                                <span className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                                                    {formatMoney(plan.price)}
                                                </span>
                                                <span className="text-xs font-bold text-slate-500 ml-1">/mês</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Franquia de Créditos */}
                                    <div className="mt-4 mb-2 flex items-center justify-between bg-slate-50/90 rounded-2xl px-3.5 py-2.5 border border-slate-100">
                                        <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5 whitespace-nowrap">
                                            <Coins className="w-4 h-4 text-amber-500 shrink-0" />
                                            <span>Franquia do Plano:</span>
                                        </span>
                                        <span className="text-xs font-black text-slate-900 whitespace-nowrap">
                                            {isCustom ? `${customLive.credits} créditos` : `${plan.total_credits} créditos`}
                                        </span>
                                    </div>

                                    {/* Botão Detalhamento */}
                                    <button
                                        type="button"
                                        onClick={safeClick(() => {
                                            setFeatureSearch('');
                                            setDetailedPlan(isCustom ? { ...plan, features: customLive.details, price: customLive.price, total_credits: customLive.credits } : plan);
                                        })}
                                        className="w-full py-2.5 px-3.5 mb-4 rounded-xl bg-slate-100/90 hover:bg-indigo-50 border border-slate-200/90 hover:border-indigo-300 text-slate-700 hover:text-indigo-700 font-bold text-xs flex items-center justify-between transition-all cursor-pointer group shadow-2xs"
                                        title="Ver todos os recursos e franquias deste plano"
                                    >
                                        <span className="flex items-center gap-2">
                                            <Layers className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                                            <span>Detalhamento</span>
                                        </span>
                                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 group-hover:text-indigo-600 flex items-center gap-1 shadow-2xs">
                                            <span>{(isCustom ? customLive.details.length : (plan.features?.length || 0))} recursos</span>
                                            <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-600" />
                                        </span>
                                    </button>

                                    {/* Lista de Recursos (Resumo no Card) */}
                                    <div className="space-y-2.5 flex-1">
                                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                                            Recursos incluídos:
                                        </p>
                                        {(() => {
                                            const planFeats = isCustom ? customLive.details : (plan.features || []);
                                            const previewFeats = planFeats.slice(0, 3);
                                            const remainingCount = planFeats.length - previewFeats.length;

                                            return (
                                                <div className="space-y-2">
                                                    <ul className="space-y-2">
                                                        {previewFeats.map((feat, idx) => (
                                                            <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                                                                <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                                                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                                                </div>
                                                                <div className="flex-1 leading-tight">
                                                                    <span className="font-semibold line-clamp-1">{feat.name}</span>
                                                                    {feat.credits > 0 && (
                                                                        <span className="ml-1 text-[11px] font-black text-emerald-600">
                                                                            ({feat.credits} cr)
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </li>
                                                        ))}
                                                    </ul>

                                                    {remainingCount > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={safeClick(() => {
                                                                setFeatureSearch('');
                                                                setDetailedPlan(isCustom ? { ...plan, features: customLive.details, price: customLive.price, total_credits: customLive.credits } : plan);
                                                            })}
                                                            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1 pt-1 cursor-pointer transition-colors"
                                                        >
                                                            <span>+ {remainingCount} ferramentas no Detalhamento</span>
                                                            <ChevronRight className="w-3 h-3" />
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {isCurrent && (
                                        <div className="mt-5 pt-3 border-t border-slate-100 text-center">
                                            <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                                                <ShieldCheck className="w-3.5 h-3.5" /> Seu plano atual
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* REQUISITO: Botões posicionados externamente logo abaixo do card */}
                                <div className="mt-3.5 space-y-2">
                                    {isCustom ? (
                                        /* Plano Personalizado exibe dois botões: "Customizar" e "Assinar" */
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={safeClick(() => setIsCustomizerOpen(true))}
                                                className="h-[52px] px-3 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300/80 text-slate-800 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
                                            >
                                                <Sliders className="w-4 h-4 text-indigo-600" />
                                                <span>Customizar</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={safeClick(() => handleSubscribe(plan))}
                                                className="h-[52px] px-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md shadow-indigo-600/20 active:scale-[0.98] cursor-pointer"
                                            >
                                                <ShoppingCart className="w-4 h-4" />
                                                <span>Assinar</span>
                                            </button>
                                        </div>
                                    ) : (
                                        /* Cards normais: Botão Assinar com altura reforçada (+10px => h-[52px]) e ícone de carrinho */
                                        <button
                                            type="button"
                                            onClick={safeClick(() => handleSubscribe(plan))}
                                            className={`w-full h-[52px] rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98] cursor-pointer ${
                                                isPopular
                                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                                                    : isCurrent
                                                        ? 'bg-slate-800 hover:bg-slate-900 text-white shadow-slate-800/10'
                                                        : 'bg-slate-900 hover:bg-black text-white shadow-slate-900/10'
                                            }`}
                                        >
                                            <ShoppingCart className="w-4 h-4 text-emerald-300" />
                                            <span>{isCurrent ? 'Renovar / Migrar' : 'Assinar'}</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Navegação por Dots Interativos dos Planos */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
                {plans.map((p, pIdx) => {
                    const isActive = activePlanIndex === pIdx;
                    return (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => scrollToPlan(pIdx)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                                isActive
                                    ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20 scale-105'
                                    : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200/90 shadow-2xs'
                            }`}
                        >
                            <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-400 animate-ping-slow' : 'bg-slate-300'}`} />
                            <span>{p.name}</span>
                            {p.badge && (
                                <span className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider ${
                                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                }`}>
                                    {p.badge}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Informações de Garantia e Transparência */}
            <div className="mt-16 bg-slate-50 border border-slate-200/80 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="text-base font-black text-slate-900">Segurança & Conformidade Legal</h4>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed max-w-2xl">
                            Todos os pagamentos são processados via infraestrutura segura do PagBank. Créditos com validade de 30 dias contados a partir da confirmação do pagamento. Cancele ou altere a qualquer momento sem taxas ocultas ou multas rescisórias.
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-slate-500">Meios aceitos:</span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-800">
                        <i className="fa-brands fa-pix text-teal-600" /> Pix
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-800">
                        <i className="fas fa-credit-card text-indigo-600" /> Cartão
                    </span>
                </div>
            </div>

            {/* MODAL INTERATIVO: CUSTOMIZADOR DE PLANO */}
            {isCustomizerOpen && customPlan && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
                    <div className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
                        {/* Header Modal */}
                        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-indigo-50/30">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shadow-sm">
                                    <Sliders className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-900">Configurar Plano Sob Medida</h3>
                                    <p className="text-xs text-slate-500 font-medium">Defina a franquia de cada ferramenta e veja o valor calculado em tempo real.</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCustomizerOpen(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Corpo com Sliders e Steppers */}
                        <div className="p-6 overflow-y-auto space-y-4 flex-1">
                            {features.map((feat) => {
                                const currentQty = customComposition[feat.id] ?? feat.default_credits ?? 10;
                                const subtotal = currentQty * Number(feat.price_per_credit || 1);

                                return (
                                    <div key={feat.id} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex items-center gap-3 min-w-[220px]">
                                            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center text-sm shadow-2xs">
                                                <i className={feat.icon || 'fas fa-star'} />
                                            </div>
                                            <div>
                                                <h5 className="text-xs font-black text-slate-800">{feat.name}</h5>
                                                <span className="text-[10px] font-bold text-slate-500">
                                                    {formatMoney(feat.price_per_credit)} / crédito
                                                </span>
                                            </div>
                                        </div>

                                        {/* Controle de Quantidade */}
                                        <div className="flex items-center gap-3 flex-1 sm:max-w-xs">
                                            <input
                                                type="range"
                                                min={feat.min_credits ?? 0}
                                                max={feat.max_credits ?? 200}
                                                step={5}
                                                value={currentQty}
                                                onChange={(e) => handleCustomQtyChange(feat.id, e.target.value)}
                                                className="w-full accent-indigo-600 cursor-pointer"
                                            />
                                            <div className="w-16 text-right shrink-0">
                                                <span className="text-xs font-black text-slate-900 bg-white border border-slate-200 px-2 py-1 rounded-lg inline-block">
                                                    {currentQty} cr
                                                </span>
                                            </div>
                                        </div>

                                        {/* Subtotal da Linha */}
                                        <div className="text-right sm:min-w-[80px]">
                                            <span className="text-xs font-black text-indigo-700">{formatMoney(subtotal)}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Footer com Total em Tempo Real e Botão de Ação */}
                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Total calculado em tempo real:</span>
                                    <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 inline-flex items-center">
                                        {customLive.credits} créditos
                                    </span>
                                </div>
                                <div className="text-2xl font-black text-slate-900 mt-0.5">
                                    {customLive.formattedPrice}
                                    <span className="text-xs font-bold text-slate-500 ml-1">/mês</span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsCustomizerOpen(false);
                                    handleSubscribe(customPlan, true);
                                }}
                                className="px-8 h-[48px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
                            >
                                <ShoppingCart className="w-4 h-4" />
                                <span>Contratar</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL INTERATIVO: DETALHAMENTO DO PLANO */}
            {detailedPlan && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="relative bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
                        {/* Header Modal */}
                        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 via-indigo-50/20 to-white">
                            <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl shadow-sm shrink-0">
                                    <i className={detailedPlan.icon || 'fas fa-crown'} />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="text-xl font-black text-slate-900 tracking-tight">
                                            {detailedPlan.name}
                                        </h3>
                                        {detailedPlan.badge && (
                                            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                                                {detailedPlan.badge}
                                            </span>
                                        )}
                                        <span className="text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                                            {detailedPlan.applicability_label || 'Geral'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 font-medium line-clamp-1 mt-0.5">
                                        {detailedPlan.description}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDetailedPlan(null)}
                                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-3"
                                title="Fechar detalhamento"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Sub-header com Filtro e Resumo */}
                        <div className="px-6 py-3.5 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="relative flex-1 sm:max-w-xs">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={featureSearch}
                                    onChange={(e) => setFeatureSearch(e.target.value)}
                                    placeholder="Filtrar ferramenta por nome..."
                                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder-slate-400"
                                />
                            </div>
                            <div className="flex items-center gap-2 text-xs flex-wrap">
                                <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200/80 text-amber-800 font-bold px-3 py-1 rounded-xl">
                                    <Coins className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Franquia Total: <strong>{detailedPlan.total_credits} créditos</strong></span>
                                </div>
                                <div className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-200/80 text-indigo-800 font-bold px-3 py-1 rounded-xl">
                                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                                    <span>Validade 30 dias</span>
                                </div>
                            </div>
                        </div>

                        {/* Lista Completa de Ferramentas e Recursos */}
                        <div className="p-6 overflow-y-auto flex-1 space-y-3">
                            {(() => {
                                const feats = detailedPlan.features || [];
                                const q = featureSearch.toLowerCase().trim();
                                const filtered = q 
                                    ? feats.filter(f => {
                                        const info = featuresMap[f.slug || f.feature_id];
                                        return (f.name || '').toLowerCase().includes(q) || 
                                               (info?.description || '').toLowerCase().includes(q);
                                    })
                                    : feats;

                                if (filtered.length === 0) {
                                    return (
                                        <div className="text-center py-12 text-slate-400">
                                            <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
                                            <p className="text-xs font-bold">Nenhuma ferramenta encontrada para "{featureSearch}".</p>
                                        </div>
                                    );
                                }

                                return (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {filtered.map((feat, idx) => {
                                            const info = featuresMap[feat.slug || feat.feature_id];
                                            const iconClass = feat.icon || info?.icon || 'fas fa-star';

                                            return (
                                                <div 
                                                    key={idx} 
                                                    className="p-3.5 rounded-2xl bg-slate-50/60 hover:bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition-all flex items-start gap-3 group"
                                                >
                                                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 group-hover:text-indigo-600 group-hover:border-indigo-200 flex items-center justify-center text-base shrink-0 shadow-2xs transition-colors">
                                                        <i className={iconClass} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <h5 className="text-xs font-black text-slate-900 truncate">
                                                                {feat.name}
                                                            </h5>
                                                            {feat.credits > 0 ? (
                                                                <span className="shrink-0 text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                                                                    {feat.credits} cr
                                                                </span>
                                                            ) : (
                                                                <span className="shrink-0 text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                                                                    Incluso
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="mt-1 text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                                                            {info?.description || 'Recurso integrado à sua suíte do Compositor.top.'}
                                                        </p>
                                                        {info?.price_per_credit && (
                                                            <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400 font-medium">
                                                                <span>Custo avulso: <strong className="text-slate-600">{formatMoney(info.price_per_credit)}/cr</strong></span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Footer do Modal */}
                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-4">
                            <div>
                                <span className="block text-[10px] font-black uppercase tracking-wider text-slate-500">Valor do Plano</span>
                                <div className="text-2xl font-black text-slate-900 tracking-tight">
                                    {formatMoney(detailedPlan.price)}
                                    <span className="text-xs font-bold text-slate-500 ml-1">/mês</span>
                                </div>
                            </div>

                            {((currentSubscription && currentSubscription.plan_id === detailedPlan.id && currentSubscription.status === 'active') || auth?.subscribed_plan?.id === detailedPlan.id) ? (
                                <div className="flex items-center gap-2">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-bold text-xs">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                        <span>Plano Ativo</span>
                                    </span>
                                </div>
                            ) : (
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setDetailedPlan(null)}
                                        className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                                    >
                                        Fechar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const target = detailedPlan;
                                            setDetailedPlan(null);
                                            handleSubscribe(target);
                                        }}
                                        className="px-6 h-[46px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                                    >
                                        <ShoppingCart className="w-4 h-4 text-emerald-300" />
                                        <span>{detailedPlan.is_custom ? 'Customizar e Assinar' : 'Assinar este Plano'}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );

    // Se o usuário estiver autenticado, envolve no AuthenticatedLayout para manter menu e cabeçalho
    if (auth?.user) {
        return (
            <AuthenticatedLayout user={auth.user}>
                <Head title="Planos de Assinatura & Créditos — Compositor.top" />
                {content}
            </AuthenticatedLayout>
        );
    }

    // Se for visitante público
    return (
        <div className="min-h-screen bg-slate-50/60 font-sans antialiased text-slate-900">
            <Head title="Planos de Assinatura & Créditos — Compositor.top" />
            <header className="border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <a href="/" className="font-black text-xl tracking-tight text-slate-900 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center text-sm font-black">C</span>
                        <span>compositor.top</span>
                    </a>
                    <div className="flex items-center gap-3">
                        <a href="/login" className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-slate-700 hover:bg-slate-100 transition-colors">
                            Entrar
                        </a>
                        <a href="/register" className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-slate-900 hover:bg-black text-white transition-colors shadow-sm">
                            Cadastre-se
                        </a>
                    </div>
                </div>
            </header>
            <main>{content}</main>
        </div>
    );
}
