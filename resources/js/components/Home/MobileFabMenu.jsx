import React, { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import {
    Menu,
    X,
    Zap,
    Sparkles,
    ShieldCheck,
    Sliders,
    Layers,
    HelpCircle,
    Radio,
    ChevronRight,
    LogIn
} from 'lucide-react';

/**
 * MobileFabMenu
 * Menu flutuante FAB (Floating Action Button) para visualização mobile e tablet.
 * Oferece acesso imediato aos módulos da página e autenticação.
 */
export default function MobileFabMenu({ auth, openLogin, openRegister }) {
    const [isOpen, setIsOpen] = useState(false);

    // Fechar ao pressionar ESC
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Travar scroll do body quando aberto
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const handleNavigate = (hash) => {
        setIsOpen(false);
        setTimeout(() => {
            const target = document.querySelector(hash);
            if (target) {
                const headerOffset = 80;
                const elementPosition = target.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        }, 150);
    };

    const navLinks = [
        {
            title: 'Como Funciona',
            hash: '#como-funciona',
            desc: 'Fluxo ponta a ponta',
            icon: Zap,
            color: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30'
        },
        {
            title: 'HitMaker Studio',
            hash: '#hitmaker-demo',
            desc: 'Vídeos prontos para redes',
            icon: Sparkles,
            color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
        },
        {
            title: 'LiberaFácil',
            hash: '#liberafacil-demo',
            desc: 'Contratos e segurança jurídica',
            icon: ShieldCheck,
            color: 'text-blue-400 bg-blue-500/15 border-blue-500/30'
        },
        {
            title: 'Estúdio de IA',
            hash: '#estudio-ia',
            desc: 'Separador de Stems & Pitch',
            icon: Sliders,
            color: 'text-purple-400 bg-purple-500/15 border-purple-500/30'
        },
        {
            title: 'Ferramentas',
            hash: '#ferramentas',
            desc: '9 soluções exclusivas',
            icon: Layers,
            color: 'text-pink-400 bg-pink-500/15 border-pink-500/30'
        },
        {
            title: 'Dúvidas Frequentes',
            hash: '#faq',
            desc: 'Perguntas e respostas',
            icon: HelpCircle,
            color: 'text-amber-400 bg-amber-500/15 border-amber-500/30'
        }
    ];

    return (
        <div className="lg:hidden">
            {/* Backdrop com desfoque */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/70 backdrop-blur-md z-40 transition-opacity animate-in fade-in duration-200"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Painel do Menu suspenso acima do botão FAB */}
            {isOpen && (
                <div
                    className="fixed bottom-24 right-4 left-4 sm:left-auto sm:right-6 sm:w-84 max-h-[calc(100vh-140px)] flex flex-col bg-[#0b0e1e]/95 backdrop-blur-2xl border border-white/15 rounded-3xl p-5 shadow-2xl shadow-purple-950/80 z-50 animate-in fade-in zoom-in-95 slide-in-from-bottom-6 duration-200 overflow-hidden"
                >
                    {/* Cabeçalho do Card */}
                    <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-white/10 shrink-0">
                        <div className="flex items-center gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-purple-400 to-pink-400 animate-pulse" />
                            <span className="text-xs font-black uppercase tracking-wider text-slate-200">
                                Navegação da Plataforma
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            aria-label="Fechar menu"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Lista de Seções com Ícones */}
                    <div className="space-y-1.5 overflow-y-auto pr-1 -mr-1 py-1 flex-1">
                        {navLinks.map((item) => {
                            const IconComponent = item.icon;
                            return (
                                <button
                                    key={item.hash}
                                    type="button"
                                    onClick={() => handleNavigate(item.hash)}
                                    className="w-full text-left flex items-center justify-between p-2.5 rounded-2xl hover:bg-white/[0.08] active:bg-white/[0.12] transition-all group cursor-pointer border border-transparent hover:border-white/10"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${item.color} group-hover:scale-105 transition-transform`}>
                                            <IconComponent className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                                                {item.title}
                                            </h4>
                                            <p className="text-[11px] text-slate-400 line-clamp-1">
                                                {item.desc}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>
                            );
                        })}
                    </div>

                    {/* Ações de Conta no Rodapé do Painel */}
                    <div className="pt-3.5 mt-2 border-t border-white/10 shrink-0">
                        {auth?.user ? (
                            <Link
                                href="/escritorio-virtual"
                                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all active:scale-95"
                                onClick={() => setIsOpen(false)}
                            >
                                <Radio className="w-4 h-4 shrink-0" />
                                <span>Acessar Escritório Virtual</span>
                            </Link>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                <Link
                                    href="/login"
                                    onClick={() => setIsOpen(false)}
                                    className="py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                                >
                                    <LogIn className="w-3.5 h-3.5 text-slate-300" />
                                    <span>Entrar</span>
                                </Link>
                                <Link
                                    href="/login?tab=register"
                                    onClick={() => setIsOpen(false)}
                                    className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                                >
                                    <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300/40" />
                                    <span>Criar Conta</span>
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Botão Redondo FAB Fixo no Rodapé */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`fixed bottom-6 right-5 z-50 w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white shadow-2xl shadow-purple-900/60 border border-white/25 flex items-center justify-center transition-all duration-300 active:scale-95 hover:scale-105 cursor-pointer focus:outline-none ${
                    isOpen ? 'rotate-90 shadow-pink-500/40' : 'hover:shadow-indigo-500/50'
                }`}
                aria-label={isOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
            >
                {/* Ping badge indicando novidade/interação quando fechado */}
                {!isOpen && (
                    <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 pointer-events-none">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-pink-500 border-2 border-[#070913]" />
                    </span>
                )}

                {isOpen ? (
                    <X className="w-6 h-6 text-white transition-transform" />
                ) : (
                    <Menu className="w-6 h-6 text-white transition-transform" />
                )}
            </button>
        </div>
    );
}
