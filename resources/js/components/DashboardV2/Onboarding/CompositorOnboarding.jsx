import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';

const STEPS = [
    {
        id: 1,
        title: "Bem-vindo ao Ecossistema Compositor.top",
        content: "Aqui sua música ganha o mundo. Nossa plataforma conecta compositores, negocio licenciamentos, gera contratos e faz os repasses de forma automática, segura e transparente.",
        image: "/images/onboard/img-slide1.svg"
    },
    {
        id: 2,
        title: "Mandato de Autorização",
        content: "Para gerar contratos e formalizar licenciamentos em seu nome, precisamos da sua autorização. Com o mandato, a plataforma pode agir em seu nome para gerar contratos na plataforma, assiná-los digitalmente e fazer os repasses.",
        image: "/images/onboard/img-slide2.svg"
    },
    {
        id: 3,
        title: "Como funciona o Licenciamento na Plataforma",
        content: "Os licenciamentos acontecem em pacotes. Utilizamos um sistema de desconto progressivo, dentre outras estratégias para tornar as negociações mais competitivas e fazer acontecer o que todo compositor sonha: ter sua música gravada.",
        image: "/images/onboard/img-slide3.svg"
    },
    {
        id: 4,
        title: "Política de Split Igualitário",
        content: "Os valores líquidos dos licenciamentos realizados na plataforma são divididos de forma igualitária entre os compositores participantes da obra. Essa abordagem garante oportunidades iguais para todos os compositores.",
        image: "/images/onboard/img-slide4.svg"
    },
    {
        id: 5,
        title: "Precificação Estratégica",
        content: "A plataforma define os valores de licenciamento com base em estratégias comerciais, pacotes, campanhas e negociações. Você não precisa definir preços individuais para suas músicas.",
        image: "/images/onboard/img-slide5.svg"
    },
    {
        id: 6,
        title: "Repasses e Transparência",
        content: "Acompanhe tudo em seu painel: licenciamentos realizados, valores, repasses, extratos detalhados e histórico completo. Transparência e segurança em cada etapa.",
        image: "/images/onboard/img-slide6.svg"
    },
    {
        id: 7,
        title: "Você no Controle",
        content: "Você pode ativar, pausar ou revogar sua autorização quando quiser. A revogação não afeta contratos já concluídos. Você está sempre no controle.",
        image: "/images/onboard/img-slide7.svg"
    },
    {
        id: 8,
        title: "Pronto para Começar!",
        content: "Agora você faz parte do ecossistema que transforma música em oportunidades reais. Vamos juntos!",
        image: "/images/onboard/img-slide8.svg"
    }
];

export default function CompositorOnboarding({ user, onComplete }) {
    const [currentStep, setCurrentStep] = useState(0);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        // Verifica se deve mostrar o onboarding
        // Considera false, 0 ou null como "não visto"
        if (user) {
            const seen = user.onboarding_compositor_seen;
            if (seen === false || seen === 0 || seen === null || seen === '0' || seen === 0) {
                setIsVisible(true);
            } else {
                setIsVisible(false);
            }
        }
    }, [user]);

    const handleNext = () => {
        if (currentStep < STEPS.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            finishOnboarding();
        }
    };

    const handlePrev = () => {
        if (currentStep > 0) {
            setCurrentStep(currentStep - 1);
        }
    };

    const finishOnboarding = async () => {
        console.log("Iniciando finalização do onboarding via API...");
        try {
            // Usamos Axios para evitar que o motor de navegação do Inertia tente processar URLs 
            // que estão causando o erro 'toString' no seu ambiente local
            await axios.post('/escritorio-virtual/onboarding-seen');
            
            console.log("Onboarding marcado como visto com sucesso via API!");
            setIsVisible(false);
            
            if (onComplete) onComplete();
            
            // Só abre o modal de perfil se o e-mail já estiver verificado
            if (user?.email_verified || user?.email_verified_at) {
                window.dispatchEvent(new CustomEvent('openProfileModal', { detail: { tab: 'identity' } }));
            }
            
            // Recarrega os dados para sincronizar auth e must_verify_email no frontend
            router.reload({ only: ['auth', 'must_verify_email'] });
            
        } catch (error) {
            console.error("Erro ao tentar finalizar onboarding:", error);
            // Em caso de erro, fechamos o modal para não travar o usuário
            setIsVisible(false);
        }
    };

    if (!isVisible) return null;

    const step = STEPS[currentStep];

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 md:p-8 overflow-y-auto overscroll-contain">
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fixed inset-0 bg-slate-900/80 backdrop-blur-md"
            />
            
            <motion.div 
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                className="relative bg-white w-full max-w-4xl rounded-3xl md:rounded-[40px] shadow-2xl flex flex-col md:flex-row overflow-hidden my-auto"
            >
                {/* Visual Area (com o índice/badge e a ilustração) — No TOPO em mobile (order-1) e à ESQUERDA em desktop (md:order-1) */}
                <div className="md:w-1/2 bg-slate-50 flex items-center justify-center p-4 sm:p-6 md:p-12 relative overflow-hidden order-1 min-h-[160px] max-h-[190px] md:min-h-[480px] md:max-h-none">
                    <div className="absolute inset-0 opacity-10">
                        <svg width="100%" height="100%">
                            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#4F46E5" strokeWidth="1"/>
                            </pattern>
                            <rect width="100%" height="100%" fill="url(#grid)" />
                        </svg>
                    </div>
                    
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep}
                            initial={{ x: 30, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -30, opacity: 0 }}
                            transition={{ duration: 0.35, ease: "easeOut" }}
                            className="relative z-10 w-full flex items-center justify-center h-full"
                        >
                            <img 
                                src={step.image} 
                                alt={step.title} 
                                className="max-w-full max-h-[130px] sm:max-h-[150px] md:max-h-[260px] object-contain select-none pointer-events-none"
                            />
                        </motion.div>
                    </AnimatePresence>
                    
                    {/* Badge Índice / Número */}
                    <div className="absolute top-3 left-3 md:top-8 md:left-8 w-8 h-8 md:w-12 md:h-12 bg-indigo-600 rounded-xl md:rounded-2xl flex items-center justify-center text-white font-black text-sm md:text-xl shadow-md shadow-indigo-200">
                        {step.id}
                    </div>
                </div>

                {/* Content Area — Abaixo da imagem em mobile (order-2) e à DIREITA em desktop (md:order-2) */}
                <div className="md:w-1/2 p-5 sm:p-6 md:p-14 flex flex-col justify-between order-2">
                    <div>
                        <div className="flex items-center gap-2 md:gap-3 mb-3 md:mb-8">
                            <div className="h-1 w-8 md:w-10 bg-indigo-600 rounded-full" />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600">Onboarding Estratégico</span>
                        </div>
                        
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={currentStep}
                                initial={{ y: 15, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                exit={{ y: -15, opacity: 0 }}
                                transition={{ duration: 0.25 }}
                            >
                                <h2 className="text-xl sm:text-2xl md:text-4xl font-black text-slate-800 leading-tight mb-2 sm:mb-3 md:mb-6 tracking-tight">
                                    {step.title}
                                </h2>
                                <p className="text-slate-500 text-xs sm:text-sm md:text-lg font-medium leading-relaxed mb-4 md:mb-8">
                                    {step.content}
                                </p>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    <div className="flex flex-col gap-4 md:gap-8 pt-1">
                        {/* Progress Dots */}
                        <div className="flex items-center gap-1.5 sm:gap-2">
                            {STEPS.map((_, idx) => (
                                <div 
                                    key={idx}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentStep ? 'w-6 sm:w-8 bg-indigo-600' : 'w-1.5 bg-slate-200'}`}
                                />
                            ))}
                        </div>

                        <div className="flex items-center justify-between gap-3">
                            {currentStep > 0 ? (
                                <button 
                                    onClick={handlePrev}
                                    type="button"
                                    className="font-black text-xs uppercase tracking-widest transition-all text-slate-400 hover:text-slate-600 py-2 px-1"
                                >
                                    Anterior
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => {
                                        Swal.fire({
                                            title: 'Sair do sistema?',
                                            text: 'Deseja encerrar sua sessão e sair da plataforma?',
                                            icon: 'question',
                                            showCancelButton: true,
                                            confirmButtonColor: '#e11d48',
                                            cancelButtonColor: '#64748b',
                                            confirmButtonText: 'Sim, sair',
                                            cancelButtonText: 'Continuar',
                                            reverseButtons: true
                                        }).then((res) => {
                                            if (res.isConfirmed) {
                                                router.post('/logout', {}, {
                                                    onFinish: () => { window.location.href = '/login'; }
                                                });
                                            }
                                        });
                                    }}
                                    className="font-bold text-xs uppercase tracking-wider text-slate-400 hover:text-rose-500 py-2 px-1 flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                    <i className="fas fa-sign-out-alt text-xs"></i>
                                    <span>Sair do sistema</span>
                                </button>
                            )}
                            
                            <button 
                                onClick={handleNext}
                                type="button"
                                className="bg-indigo-600 text-white px-5 sm:px-6 md:px-8 py-3 md:py-4 rounded-xl sm:rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-2.5 sm:gap-3"
                            >
                                <span>{currentStep === STEPS.length - 1 ? 'Entendi, vamos começar!' : 'Continuar'}</span>
                                <i className={`fas ${currentStep === STEPS.length - 1 ? 'fa-rocket' : 'fa-arrow-right'}`}></i>
                            </button>
                        </div>
                    </div>
                </div>

                {/* LGPD & Dúvidas Footer — visível apenas em telas médias e grandes */}
                <div className="absolute bottom-0 inset-x-0 bg-slate-50/70 border-t border-slate-100 py-3 hidden md:flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest px-10">
                    <div className="flex items-center gap-2">
                        <i className="fas fa-shield-alt text-indigo-400"></i>
                        Seus dados e direitos estão protegidos pela LGPD
                    </div>
                    <div className="flex items-center gap-2">
                        <i className="fas fa-headset text-indigo-400"></i>
                        Dúvidas? Nossa equipe está pronta para ajudar.
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
