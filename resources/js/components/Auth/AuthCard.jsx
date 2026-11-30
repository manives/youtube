import React, { useState, useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import ForgotForm from './ForgotForm';
import ResetPasswordForm from './ResetPasswordForm';
import RoleSelectionView from './RoleSelectionView';
import PhotoMandatoryView from './PhotoMandatoryView';
import FullAnimatedLogo from '@/Components/DashboardV2/FullAnimatedLogo';

/**
 * Master Auth Orchestrator Component V22 (Absolute Precision)
 * Implements full-screen backdrop blur for modals and absolute centering.
 * Fixes duplication and ensures atmosphere is present in all modes.
 */
export default function AuthCard({ 
    mode = 'standalone', 
    onClose,
    initialView = 'login',
    initialEmail = '',
    initialToken = '',
    initialRoles = [],
    authRole = null
}) {
    const { flash, needs_profile_selection, roles: directRoles, auth, initial_view, reset_token, reset_email, auth_role } = usePage().props;
    const serverRoles = directRoles || auth?.availableRoles || flash?.roles;
    const resolvedAuthRole = authRole || auth_role;

    const getInitialView = () => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const tab = params.get('tab') || params.get('action');
            if (tab === 'register' || tab === 'cadastro' || tab === 'cadastrar' || params.has('register') || params.has('cadastrar')) {
                return 'register';
            }
            if (tab === 'login' || tab === 'entrar') {
                return 'login';
            }
            const queryRole = (params.get('role') || '').toLowerCase();
            if (['cantor', 'produtor', 'singer', 'producer', 'artista'].includes(queryRole)) {
                return 'register';
            }
            if (tab === 'forgot' || tab === 'recuperar') {
                return 'forgot';
            }
            if (tab === 'reset' || tab === 'redefinir' || params.has('token')) {
                return 'reset';
            }
        }
        if (initial_view) return initial_view;
        if (flash?.promoter_signup_composer) return 'register';
        if (reset_token || initialToken) return 'reset';
        return initialView;
    };
    
    const [view, setView] = useState(getInitialView);
    const [roles, setRoles] = useState(serverRoles || initialRoles);
    const [registeredUser, setRegisteredUser] = useState(null);
    const [isEditora, setIsEditora] = useState(false);

    // Preload de imagens de background do login e cadastro para transição instantânea e fluida (crossfade)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const imagesToPreload = [
                '/images/background-cadastro.jpeg',
                '/images/background-cadastro-mobile.jpeg?v=2',
                '/images/background-cadastro-promoter.jpeg',
                '/images/login/background-cadastro.jpeg',
                '/images/login/background-cadastro-mobile.jpeg?v=2',
                '/images/login/background-cadastro-editora.jpg',
                '/images/login/background-cadastro-promoter.jpeg',
                '/images/login/background-cadastro-cantor.jpeg',
                '/images/login/background-cadastro-produtor.jpeg',
            ];
            imagesToPreload.forEach(src => {
                const img = new Image();
                img.src = src;
            });
        }
    }, []);

    // Synchronize with server-side triggers
    useEffect(() => {
        if (needs_profile_selection || flash?.needs_profile_selection) {
            const currentRoles = directRoles || auth?.availableRoles || flash?.roles;
            if (currentRoles && currentRoles.length > 0) {
                setRoles(currentRoles);
            }
            setView('profiles');
        }
    }, [needs_profile_selection, flash, directRoles, auth]);

    // Controla rolagem no body: ativada nas telas com conteúdo extenso (cadastro e escolha de perfis) no mobile
    const isViewScrollable = view === 'register' || view === 'profiles' || view === 'forgot' || view === 'reset';
    
    if (typeof document !== 'undefined') {
        if (isViewScrollable) {
            document.documentElement.classList.add('auth-scrollable-body');
            document.body.classList.add('auth-scrollable-body');
        }
    }

    useEffect(() => {
        if (typeof document !== 'undefined') {
            if (isViewScrollable) {
                document.documentElement.classList.add('auth-scrollable-body');
                document.body.classList.add('auth-scrollable-body');
            } else {
                document.documentElement.classList.remove('auth-scrollable-body');
                document.body.classList.remove('auth-scrollable-body');
            }
        }
        return () => {
            if (typeof document !== 'undefined') {
                document.documentElement.classList.remove('auth-scrollable-body');
                document.body.classList.remove('auth-scrollable-body');
            }
        };
    }, [view, isViewScrollable]);

    const handleSwitch = (newView) => {
        setView(newView);
    };

    const isModal = mode === 'modal';

    // Determina o papel de autenticação (editora, promoter, cantor, produtor ou compositor)
    const getEffectiveAuthRole = () => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const queryRole = (params.get('role') || '').toLowerCase();
            if (['editora', 'promoter', 'compositor', 'cantor', 'produtor'].includes(queryRole)) {
                return queryRole;
            }
            if (queryRole === 'singer' || queryRole === 'artista') return 'cantor';
            if (queryRole === 'producer' || queryRole === 'produtor-musical') return 'produtor';
        }
        const currentRole = (resolvedAuthRole || '').toLowerCase();
        if (['editora', 'promoter', 'compositor', 'cantor', 'produtor'].includes(currentRole)) {
            return currentRole;
        }
        if (currentRole === 'singer' || currentRole === 'artista') return 'cantor';
        if (currentRole === 'producer' || currentRole === 'produtor-musical') return 'produtor';

        if (typeof document !== 'undefined') {
            const match = document.cookie.match(/(?:^|;\s*)last_auth_role=([^;]+)/);
            if (match) {
                const cookieRole = decodeURIComponent(match[1]).toLowerCase();
                if (['editora', 'promoter', 'compositor', 'cantor', 'produtor'].includes(cookieRole)) {
                    return cookieRole;
                }
                if (cookieRole === 'singer' || cookieRole === 'artista') return 'cantor';
                if (cookieRole === 'producer' || cookieRole === 'produtor-musical') return 'produtor';
            }
        }
        if (flash?.promoter_signup_composer) {
            return 'promoter';
        }
        return 'compositor';
    };

    const effectiveRole = getEffectiveAuthRole();
    const isPromoter = Boolean(flash?.promoter_signup_composer) || effectiveRole === 'promoter';

    // Backgrounds:
    // No modo cadastro: respeita a seleção do wizard (isEditora) ou se veio por indicação de promoter
    // No modo login / outros modos: exibe o background do papel correlato (editora, promoter ou compositor)
    const showEditoraBg = view === 'register' 
        ? isEditora 
        : (effectiveRole === 'editora');

    const showPromoterBg = view === 'register' 
        ? Boolean(flash?.promoter_signup_composer) 
        : (!showEditoraBg && effectiveRole === 'promoter');

    const cardContent = (
        <div className="auth-container-master animate-in zoom-in duration-300 auth-isolated-root">
            {/* LEFT BANNER (DESKTOP) */}
            <div className="auth-left-banner relative overflow-hidden bg-[#130826]">
                {/* Default / Cantor / Produtor / Promoter Desktop Background */}
                <div 
                    className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-in-out z-[2] ${!showEditoraBg ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                    style={{ 
                        backgroundImage: `url('${
                            showPromoterBg 
                                ? '/images/background-cadastro-promoter.jpeg' 
                                : effectiveRole === 'cantor'
                                    ? '/images/login/background-cadastro-cantor.jpeg'
                                    : effectiveRole === 'produtor'
                                        ? '/images/login/background-cadastro-produtor.jpeg'
                                        : '/images/background-cadastro.jpeg'
                        }')` 
                    }}
                >
                    {/* Left & Bottom Dark Vignette Overlays for Text Legibility */}
                    <div 
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: `
                                linear-gradient(to right, rgba(12, 5, 26, 0.88) 0%, rgba(12, 5, 26, 0.54) 36%, rgba(12, 5, 26, 0.12) 62%, transparent 100%),
                                linear-gradient(to top, rgba(8, 3, 18, 0.92) 0%, rgba(8, 3, 18, 0.55) 20%, transparent 42%)
                            `
                        }}
                    />

                    {/* Top-Left Branding & Headline */}
                    <div className="absolute top-10 left-10 lg:top-12 lg:left-12 xl:top-14 xl:left-16 z-10 flex flex-col items-start text-white">
                        <FullAnimatedLogo 
                            href="/" 
                            whiteMode={true} 
                            className="w-[195px] lg:w-[220px] xl:w-[245px] h-auto" 
                        />
                        <div className="mt-8 lg:mt-10 xl:mt-12">
                            {showPromoterBg ? (
                                <>
                                    <h2 className="text-[28px] lg:text-[34px] xl:text-[40px] font-extrabold leading-[1.15] tracking-tight font-['Outfit'] max-w-[440px] lg:max-w-[480px]">
                                        <span className="text-white block">Sua divulgação</span>
                                        <span className="text-[#9d74f7] block">pode gerar grandes oportunidades.</span>
                                    </h2>
                                    <p className="text-[14px] lg:text-[15.5px] xl:text-[16.5px] text-white/90 mt-4 lg:mt-5 max-w-[340px] lg:max-w-[380px] leading-[1.45] font-normal">
                                        Conecte-se a grandes composições,<br />
                                        divulgue músicas licenciáveis,<br />
                                        gere novas oportunidades<br />
                                        e transforme conexões em comissões.
                                    </p>
                                </>
                            ) : effectiveRole === 'cantor' ? (
                                <>
                                    <h2 className="text-[34px] lg:text-[40px] xl:text-[46px] font-extrabold leading-[1.1] tracking-tight font-['Outfit']">
                                        <span className="text-white block">Sua voz</span>
                                        <span className="text-[#9d74f7] block">é o seu poder.</span>
                                    </h2>
                                    <p className="text-[14.5px] lg:text-[16px] xl:text-[17px] text-white/90 mt-4 lg:mt-5 max-w-[280px] leading-[1.45] font-normal">
                                        Encontre composições inéditas,<br />
                                        licencie com segurança jurídica<br />
                                        e grave seu próximo sucesso.
                                    </p>
                                </>
                            ) : effectiveRole === 'produtor' ? (
                                <>
                                    <h2 className="text-[34px] lg:text-[40px] xl:text-[46px] font-extrabold leading-[1.1] tracking-tight font-['Outfit']">
                                        <span className="text-white block">Suas produções</span>
                                        <span className="text-[#9d74f7] block">em outro nível.</span>
                                    </h2>
                                    <p className="text-[14.5px] lg:text-[16px] xl:text-[17px] text-white/90 mt-4 lg:mt-5 max-w-[280px] leading-[1.45] font-normal">
                                        Conecte-se a artistas e compositores,<br />
                                        produza novos lançamentos<br />
                                        e gerencie seus fonogramas.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <h2 className="text-[34px] lg:text-[40px] xl:text-[46px] font-extrabold leading-[1.1] tracking-tight font-['Outfit']">
                                        <span className="text-white block">Sua música</span>
                                        <span className="text-[#9d74f7] block">vale muito.</span>
                                    </h2>
                                    <p className="text-[14.5px] lg:text-[16px] xl:text-[17px] text-white/90 mt-4 lg:mt-5 max-w-[215px] leading-[1.45] font-normal">
                                        Conecte, componha,<br />
                                        crie e faça sua arte<br />
                                        alcançar o mundo.
                                    </p>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Bottom-Left 3-Column Feature Strip */}
                    <div className="absolute bottom-7 left-10 right-8 lg:bottom-9 lg:left-12 xl:bottom-11 xl:left-16 z-10 flex items-center gap-5 lg:gap-7 xl:gap-9 text-white">
                        {/* Item 1: Componha */}
                        <div className="flex items-start gap-3">
                            <span className="text-[#b38df8] shrink-0 mt-0.5">
                                <svg className="w-[22px] h-[22px] lg:w-[25px] lg:h-[25px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M9 18V5l12-2v13" />
                                    <path d="m9 9 12-2" />
                                    <circle cx="6" cy="18" r="3" />
                                    <circle cx="18" cy="16" r="3" />
                                </svg>
                            </span>
                            <div>
                                <h4 className="text-[13px] lg:text-[14px] font-bold text-white leading-tight font-['Outfit']">
                                    Componha
                                </h4>
                                <p className="text-[11px] lg:text-[12px] text-white/75 leading-[1.35] mt-0.5 font-normal">
                                    Transforme ideias<br />em grandes canções.
                                </p>
                            </div>
                        </div>

                        <div className="h-9 w-[1px] bg-white/15 shrink-0" />

                        {/* Item 2: Conecte */}
                        <div className="flex items-start gap-3">
                            <span className="text-[#b38df8] shrink-0 mt-0.5">
                                <svg className="w-[22px] h-[22px] lg:w-[25px] lg:h-[25px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                    <circle cx="9" cy="7" r="4" />
                                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                </svg>
                            </span>
                            <div>
                                <h4 className="text-[13px] lg:text-[14px] font-bold text-white leading-tight font-['Outfit']">
                                    Conecte
                                </h4>
                                <p className="text-[11px] lg:text-[12px] text-white/75 leading-[1.35] mt-0.5 font-normal">
                                    Trabalhe com outros<br />talentos.
                                </p>
                            </div>
                        </div>

                        <div className="h-9 w-[1px] bg-white/15 shrink-0" />

                        {/* Item 3: Alcance */}
                        <div className="flex items-start gap-3">
                            <span className="text-[#b38df8] shrink-0 mt-0.5">
                                <svg className="w-[22px] h-[22px] lg:w-[25px] lg:h-[25px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                                    <path d="M2 12h20" />
                                </svg>
                            </span>
                            <div>
                                <h4 className="text-[13px] lg:text-[14px] font-bold text-white leading-tight font-['Outfit']">
                                    Alcance
                                </h4>
                                <p className="text-[11px] lg:text-[12px] text-white/75 leading-[1.35] mt-0.5 font-normal">
                                    Leve sua música<br />para o mundo.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Editora Desktop Background */}
                <div 
                    className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-in-out z-[3] ${showEditoraBg ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                    style={{ backgroundImage: `url('/images/login/background-cadastro-editora.jpg')` }}
                />
            </div>

            {/* MOBILE BANNER (Uses images/background-cadastro-mobile.jpeg on mobile, or background-cadastro-promoter.jpeg for promoter) */}
            <div className={`auth-mobile-banner ${showPromoterBg ? 'auth-mobile-banner-promoter' : ''} w-full h-[265px] relative overflow-hidden flex-shrink-0 bg-[#130826]`}>
                {/* Default / Promoter Mobile Background */}
                <div 
                    className={`absolute inset-0 transition-opacity duration-700 ease-in-out z-[1] ${!showEditoraBg ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                    style={{ 
                        backgroundImage: `url('${showPromoterBg ? '/images/background-cadastro-promoter.jpeg' : '/images/background-cadastro-mobile.jpeg?v=2'}')`,
                        backgroundPosition: showPromoterBg ? 'center top' : 'center 32%',
                        backgroundSize: showPromoterBg ? '100% auto' : 'cover',
                        backgroundRepeat: 'no-repeat',
                        backgroundColor: '#130826'
                    }}
                >
                    <div 
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: showPromoterBg
                                ? 'linear-gradient(to bottom, rgba(12, 5, 26, 0.35) 0%, rgba(12, 5, 26, 0.02) 40%, rgba(12, 5, 26, 0.35) 100%)'
                                : 'linear-gradient(to bottom, rgba(12, 5, 26, 0.6) 0%, rgba(12, 5, 26, 0.08) 40%, rgba(12, 5, 26, 0.45) 100%)'
                        }}
                    />
                </div>

                {/* Editora Mobile Background */}
                <div 
                    className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-in-out z-[2] ${showEditoraBg ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                    style={{ backgroundImage: `url('/images/login/background-cadastro-editora.jpg')` }}
                />

                {/* Centered logo atop mobile banner (hidden on login view) */}
                {view !== 'login' && (
                    <div className={`absolute ${showPromoterBg ? 'top-2 sm:top-4' : 'top-4'} left-0 right-0 flex justify-center items-center z-10 pointer-events-none`}>
                        <FullAnimatedLogo 
                            href="/" 
                            whiteMode={true} 
                            className={`${showPromoterBg ? 'w-[125px] sm:w-[155px]' : 'w-[155px]'} h-auto`} 
                        />
                    </div>
                )}
            </div>

            {/* RIGHT PANEL */}
            <div 
                className={`auth-right-panel ${(view === 'register' || view === 'profiles') ? 'auth-panel-register' : ''} relative overflow-y-auto`}
            >
                {/* Decorative Top-Right Musical Staff Waves */}
                <svg className="absolute top-0 right-0 w-[260px] h-[120px] pointer-events-none select-none z-0 opacity-75" viewBox="0 0 260 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M30 -10 C 90 45, 175 5, 270 35" stroke="#dfd8f5" strokeWidth="1" />
                    <path d="M20 -2 C 85 53, 170 13, 270 43" stroke="#dfd8f5" strokeWidth="1" />
                    <path d="M10 6 C 80 61, 165 21, 270 51" stroke="#dfd8f5" strokeWidth="1" />
                    <path d="M0 14 C 75 69, 160 29, 270 59" stroke="#dfd8f5" strokeWidth="1" />
                    <path d="M-10 22 C 70 77, 155 37, 270 67" stroke="#dfd8f5" strokeWidth="1" />
                    <text x="115" y="28" fill="#d3c8f2" fontSize="14" fontFamily="serif">♪</text>
                    <text x="155" y="18" fill="#d3c8f2" fontSize="12" fontFamily="serif">♫</text>
                    <text x="82" y="42" fill="#d3c8f2" fontSize="11" fontFamily="serif">♪</text>
                </svg>

                {/* Decorative Bottom Musical Staff Waves */}
                <svg className="absolute bottom-0 left-0 right-0 w-full h-[110px] pointer-events-none select-none z-0 opacity-75" viewBox="0 0 480 110" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M-20 45 C 110 105, 290 95, 500 25" stroke="#dfd8f5" strokeWidth="1" />
                    <path d="M-20 53 C 110 113, 290 103, 500 33" stroke="#dfd8f5" strokeWidth="1" />
                    <path d="M-20 61 C 110 121, 290 111, 500 41" stroke="#dfd8f5" strokeWidth="1" />
                    <path d="M-20 69 C 110 129, 290 119, 500 49" stroke="#dfd8f5" strokeWidth="1" />
                    <path d="M-20 77 C 110 137, 290 127, 500 57" stroke="#dfd8f5" strokeWidth="1" />
                    <text x="410" y="65" fill="#d3c8f2" fontSize="13" fontFamily="serif">♪</text>
                    <text x="440" y="48" fill="#d3c8f2" fontSize="11" fontFamily="serif">♫</text>
                </svg>

                <div className={`w-full flex-1 flex flex-col items-center relative z-10 auth-form-container ${(view === 'register' || view === 'profiles') ? 'max-w-[430px]' : 'max-w-[380px]'}`}>
                    {/* BARRA DE NAVEGAÇÃO SUPERIOR (fluxo normal, acima do conteúdo com respiro confortável) */}
                    {view !== 'register' && (isModal || view !== 'login') && (
                        <div className={`w-full shrink-0 flex items-center justify-between pb-4 mb-6 sm:mb-8 ${view !== 'login' ? 'border-b border-[#e8e2f6]/80' : ''}`}>
                            {view !== 'login' && view !== 'profiles' ? (
                                <button 
                                    type="button"
                                    onClick={() => handleSwitch('login')}
                                    className="w-10 h-10 border-[1.5px] border-[#6e57ab] rounded-full text-[#6e57ab] flex items-center justify-center cursor-pointer hover:bg-[#6e57ab]/10 active:scale-95 bg-white transition-all shadow-xs shrink-0"
                                    title="Voltar ao login"
                                >
                                    <i className="fas fa-arrow-left text-sm"></i>
                                </button>
                            ) : (
                                <div className="w-10 h-10 shrink-0" />
                            )}

                            <div className="flex-1 text-center px-2">
                                {view !== 'login' && (
                                    <span className="text-[13px] md:text-[14px] font-bold text-[#2a2143] tracking-tight font-['Outfit']">
                                        {view === 'forgot' && 'Recuperação de Senha'}
                                        {view === 'reset' && 'Redefinir Senha'}
                                        {view === 'profiles' && 'Seleção de Perfil'}
                                        {view === 'photo' && 'Foto de Perfil'}
                                    </span>
                                )}
                            </div>

                            <button 
                                type="button"
                                onClick={() => {
                                    if (onClose) {
                                        onClose();
                                    } else {
                                        window.location.href = '/';
                                    }
                                }}
                                className="w-10 h-10 rounded-full border-[1.5px] border-[#6e57ab] bg-white text-[#6e57ab] flex items-center justify-center hover:bg-[#6e57ab] hover:text-white active:scale-95 transition-all duration-300 cursor-pointer p-0 shadow-xs shrink-0"
                                title="Fechar"
                            >
                                <i className="fas fa-times text-sm leading-none"></i>
                            </button>
                        </div>
                    )}

                    {/* ÁREA DE CONTEÚDO SEMPRE ABAIXO DA NAVEGAÇÃO */}
                    <div className="w-full flex-1 flex flex-col justify-center items-center pt-1 sm:pt-2 pb-2">
                        <div className="flex flex-col items-center w-full">
                            {/* Top Logo on Login View */}
                            {view === 'login' && (
                                <div className="mb-6 flex justify-center w-full">
                                    <FullAnimatedLogo 
                                        href="/" 
                                        textColor="#2d1457" 
                                        dotColor="#4c1fd1" 
                                        className="w-[180px] sm:w-[195px] h-auto" 
                                    />
                                </div>
                            )}

                            {view !== 'login' && view !== 'register' && view !== 'photo' && (
                                <div className="w-[70px] h-[70px] bg-[#6e57ab]/[0.05] rounded-full flex items-center justify-center mb-3 relative overflow-hidden transition-all duration-500">
                                    {(view === 'forgot' || view === 'reset') && <img src="/images/login/recover-password.svg" alt="Recover" className="w-[40px]" />}
                                    {view === 'profiles' && <img src="/images/login/user-music.svg" alt="Avatar" className="w-[66px] md:w-[50px] object-contain" />}
                                </div>
                            )}

                            {view !== 'login' && view !== 'profiles' && view !== 'register' && (!flash?.promoter_signup_composer) && (
                                <div className="text-center mb-5 mt-1 w-full">
                                    <h3 className="text-[20px] sm:text-[22px] font-bold text-[#6e57ab] music-name-font leading-tight" style={{ color: '#6e57ab' }}>
                                        {view === 'forgot' && 'Recuperar senha'}
                                        {view === 'reset' && 'Redefinir senha'}
                                        {view === 'photo' && 'Foto de perfil'}
                                    </h3>
                                    <p className="text-[13px] sm:text-[14px] font-medium text-slate-400 mt-1">
                                        {view === 'forgot' && 'Enviaremos um link de redefinição'}
                                        {view === 'reset' && 'Crie uma nova senha de acesso'}
                                        {view === 'photo' && 'Defina sua identidade visual'}
                                    </p>
                                </div>
                            )}

                            {view === 'profiles' && (
                                <div className="text-center mb-8">
                                    <h3 className="text-[22px] font-bold text-[#6e57ab] music-name-font leading-none" style={{ color: '#6e57ab' }}>Escolha seu perfil</h3>
                                    <p className="text-[16px] font-medium text-slate-400 mt-2">Vários vínculos encontrados</p>
                                </div>
                            )}
                        </div>

                        <div className="w-full flex-1 flex flex-col justify-center animate-[sectionIn_0.4s_ease-out]">
                            {view === 'login' && (
                                <LoginForm 
                                    onSuccess={(response) => {
                                        const data = response.props;
                                        const needsSelection = data.needs_profile_selection;
                                        
                                        if (needsSelection) {
                                            // Garantimos que roles seja um array, convertendo se vier como objeto
                                            const rolesArray = Array.isArray(data.roles) ? data.roles : Object.values(data.roles || {});
                                            setRoles(rolesArray);
                                            setView('profiles');
                                            return;
                                        }

                                        // Redirecionamento para URL salva, URL retornada ou dashboard padrão
                                        const postRedirect = (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage.getItem('post_login_redirect') : null;
                                        if (postRedirect && typeof window !== 'undefined' && window.sessionStorage) {
                                            window.sessionStorage.removeItem('post_login_redirect');
                                        }
                                        const targetUrl = postRedirect || data.redirect || '/escritorio-virtual';
                                        window.location.href = targetUrl;
                                    }} 
                                    onSwitch={handleSwitch} 
                                />
                            )}
                            
                            {view === 'register' && (
                                <RegisterForm 
                                    initialEmail={initialEmail}
                                    isEditora={isEditora}
                                    onEditoraChange={setIsEditora}
                                    authRole={effectiveRole}
                                    onClose={() => {
                                        if (onClose) {
                                            onClose();
                                        } else {
                                            window.location.href = '/';
                                        }
                                    }}
                                    onSuccess={(data) => {
                                        if (mode === 'modal') {
                                            if (data.needs_profile_selection) {
                                                const rolesArray = Array.isArray(data.roles) ? data.roles : Object.values(data.roles || {});
                                                setRoles(rolesArray);
                                                setView('profiles');
                                                return;
                                            }
                                            
                                            const postRedirect = (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage.getItem('post_login_redirect') : null;
                                            if (postRedirect && typeof window !== 'undefined' && window.sessionStorage) {
                                                window.sessionStorage.removeItem('post_login_redirect');
                                            }
                                            window.location.href = postRedirect || data.redirect || '/escritorio-virtual';
                                        } else {
                                            handleSwitch('login');
                                        }
                                    }} 
                                    onSwitch={handleSwitch} 
                                />
                            )}
                            
                            {view === 'forgot' && (
                                <ForgotForm 
                                    onSuccess={() => handleSwitch('login')} 
                                    onSwitch={handleSwitch} 
                                />
                            )}

                            {view === 'reset' && (
                                <ResetPasswordForm 
                                    token={initialToken || reset_token || (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('token') : '')}
                                    email={initialEmail || reset_email || (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('email') : '')}
                                    onSuccess={(data) => {
                                        if (data?.needs_profile_selection) {
                                            const rolesArray = Array.isArray(data.roles) ? data.roles : Object.values(data.roles || {});
                                            setRoles(rolesArray);
                                            setView('profiles');
                                            return;
                                        }
                                        const postRedirect = (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage.getItem('post_login_redirect') : null;
                                        if (postRedirect && typeof window !== 'undefined' && window.sessionStorage) {
                                            window.sessionStorage.removeItem('post_login_redirect');
                                        }
                                        window.location.href = postRedirect || data?.redirect || '/escritorio-virtual';
                                    }} 
                                    onSwitch={handleSwitch} 
                                />
                            )}

                            {view === 'profiles' && (
                                <RoleSelectionView roles={roles} />
                            )}

                            {view === 'photo' && (
                                <PhotoMandatoryView 
                                    user={registeredUser}
                                    onFinish={() => window.location.reload()}
                                />
                            )}
                        </div>

                        {/* Footer on Login View */}
                        {view === 'login' && (
                            <div className="mt-10 text-center w-full relative z-10">
                                <p className="text-[11.5px] text-[#9b93b3] font-normal tracking-wide">
                                    Compositor.top <span className="mx-1.5">•</span> Sua música em todo lugar
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    const atmosphere = (
        <div className="infinite-wave-container">
            <div className="relative w-full h-full flex items-center justify-center">
                <div className="freq-circle circle-1"></div>
                <div className="freq-circle circle-2"></div>
                <div className="freq-circle circle-3"></div>
                
                <div className="wave-scroller">
                    <div className="wave-pattern"></div>
                </div>
            </div>
        </div>
    );

    const isScrollable = view === 'register' || view === 'profiles';
    const mainLayout = (
        <div className={`flex flex-col items-center justify-center w-full relative z-[210] auth-master-wrapper ${isModal ? 'is-modal-mode' : 'is-standalone-mode'} ${isScrollable ? 'is-register-mode' : 'is-login-mode'}`}>
            <style dangerouslySetInnerHTML={{ __html: `
                .freq-circle {
                    position: absolute;
                    border: 1px solid rgba(110, 87, 171, 0.3);
                    border-radius: 50%;
                    animation: pulseCircle 8s ease-in-out infinite;
                }
                .circle-1 { width: 300px; height: 300px; animation-delay: 0s; }
                .circle-2 { width: 500px; height: 500px; animation-delay: -2s; }
                .circle-3 { width: 700px; height: 700px; animation-delay: -4s; }

                @keyframes pulseCircle {
                    0%, 100% { transform: scale(1); opacity: 0.1; }
                    50% { transform: scale(1.1); opacity: 0.3; }
                }

                .infinite-wave-container {
                    position: fixed;
                    left: 0;
                    right: 0;
                    width: 100%;
                    height: 240px;
                    overflow: hidden;
                    pointer-events: none;
                    display: flex;
                    align-items: center;
                    justify-content: flex-start;
                    z-index: 0;
                    top: 50%;
                    transform: translateY(-50%);
                    opacity: 0.25;
                    mask-image: linear-gradient(to right, transparent, black 15%, black 85%, transparent);
                    -webkit-mask-image: linear-gradient(to right, transparent, black 15%, black 85%, transparent);
                }

                .wave-scroller {
                    position: absolute;
                    left: 0;
                    display: flex;
                    width: calc(100% + 600px);
                    height: 100%;
                    animation: waveSlideHorizontal 80s linear infinite;
                    will-change: transform;
                    transform: translate3d(0, 0, 0);
                }

                .wave-pattern {
                    width: 100%;
                    height: 100%;
                    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 60' preserveAspectRatio='none'%3E%3Cdefs%3E%3ClinearGradient id='waveGrad' x1='0%25' y1='0%25' x2='0%25' y2='100%25'%3E%3Cstop offset='0%25' style='stop-color:%23886adf;stop-opacity:1' /%3E%3Cstop offset='50%25' style='stop-color:%23c084fc;stop-opacity:1' /%3E%3Cstop offset='100%25' style='stop-color:%23886adf;stop-opacity:1' /%3E%3C/linearGradient%3E%3C/defs%3E%3Crect x='0' y='28' width='3' height='4' fill='url(%23waveGrad)'/%3E%3Crect x='5' y='25' width='3' height='10' fill='url(%23waveGrad)'/%3E%3Crect x='10' y='20' width='3' height='20' fill='url(%23waveGrad)'/%3E%3Crect x='15' y='10' width='3' height='40' fill='url(%23waveGrad)'/%3E%3Crect x='20' y='22' width='3' height='16' fill='url(%23waveGrad)'/%3E%3Crect x='25' y='18' width='3' height='24' fill='url(%23waveGrad)'/%3E%3Crect x='30' y='26' width='3' height='8' fill='url(%23waveGrad)'/%3E%3Crect x='35' y='5' width='3' height='50' fill='url(%23waveGrad)'/%3E%3Crect x='40' y='20' width='3' height='20' fill='url(%23waveGrad)'/%3E%3Crect x='45' y='12' width='3' height='36' fill='url(%23waveGrad)'/%3E%3Crect x='50' y='25' width='3' height='10' fill='url(%23waveGrad)'/%3E%3Crect x='55' y='15' width='3' height='30' fill='url(%23waveGrad)'/%3E%3Crect x='60' y='5' width='3' height='50' fill='url(%23waveGrad)'/%3E%3Crect x='65' y='22' width='3' height='16' fill='url(%23waveGrad)'/%3E%3Crect x='70' y='0' width='3' height='60' fill='url(%23waveGrad)'/%3E%3Crect x='75' y='25' width='3' height='10' fill='url(%23waveGrad)'/%3E%3Crect x='80' y='28' width='3' height='4' fill='url(%23waveGrad)'/%3E%3Crect x='85' y='22' width='3' height='16' fill='url(%23waveGrad)'/%3E%3Crect x='90' y='15' width='3' height='30' fill='url(%23waveGrad)'/%3E%3Crect x='95' y='5' width='3' height='50' fill='url(%23waveGrad)'/%3E%3Crect x='100' y='20' width='3' height='20' fill='url(%23waveGrad)'/%3E%3Crect x='105' y='12' width='3' height='36' fill='url(%23waveGrad)'/%3E%3Crect x='110' y='25' width='3' height='10' fill='url(%23waveGrad)'/%3E%3Crect x='115' y='5' width='3' height='50' fill='url(%23waveGrad)'/%3E%3Crect x='120' y='18' width='3' height='24' fill='url(%23waveGrad)'/%3E%3Crect x='125' y='22' width='3' height='16' fill='url(%23waveGrad)'/%3E%3Crect x='130' y='10' width='3' height='40' fill='url(%23waveGrad)'/%3E%3Crect x='135' y='25' width='3' height='10' fill='url(%23waveGrad)'/%3E%3Crect x='140' y='15' width='3' height='30' fill='url(%23waveGrad)'/%3E%3Crect x='145' y='5' width='3' height='50' fill='url(%23waveGrad)'/%3E%3Crect x='150' y='22' width='3' height='16' fill='url(%23waveGrad)'/%3E%3Crect x='155' y='27' width='3' height='6' fill='url(%23waveGrad)'/%3E%3C/svg%3E");
                    background-repeat: repeat-x;
                    background-size: 600px 100%;
                }

                @keyframes waveSlideHorizontal {
                    from { transform: translate3d(0, 0, 0); }
                    to { transform: translate3d(-600px, 0, 0); }
                }

                .auth-mobile-banner {
                    display: none !important;
                }

                .auth-container-master {
                    display: flex !important;
                    flex-direction: row !important;
                    background-color: #f8f7fc !important;
                    overflow: hidden !important;
                    position: relative;
                    z-index: 10;
                    width: 100% !important;
                }

                .auth-left-banner {
                    background: #130826 !important;
                    position: relative !important;
                    overflow: hidden !important;
                }

                .auth-right-panel {
                    background-color: #f8f7fc !important;
                    position: relative !important;
                    display: flex !important;
                    flex-direction: column !important;
                    justify-content: flex-start !important;
                    align-items: center !important;
                    padding: 32px 36px !important;
                    overflow-y: auto !important;
                }

                .auth-right-panel.auth-panel-register {
                    padding: 30px !important;
                    padding-top: 28px !important;
                    justify-content: flex-start !important;
                }

                @media (min-width: 852px) {
                    html, body {
                        background-color: #130826 !important;
                    }

                    /* Full-bleed split screen in standalone mode (matches desktop mockup) */
                    .auth-master-wrapper.is-standalone-mode {
                        min-height: 100dvh !important;
                        width: 100% !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: stretch !important;
                        align-items: stretch !important;
                        box-sizing: border-box !important;
                    }

                    .auth-master-wrapper.is-standalone-mode .infinite-wave-container {
                        display: none !important;
                    }

                    .auth-master-wrapper.is-standalone-mode .auth-center-group {
                        width: 100% !important;
                        max-width: 100% !important;
                        min-height: 100dvh !important;
                        margin: 0 !important;
                        display: flex !important;
                        flex-direction: column !important;
                        flex: 1 1 auto !important;
                    }

                    .auth-master-wrapper.is-standalone-mode .auth-container-master {
                        width: 100% !important;
                        max-width: 100% !important;
                        min-height: 100dvh !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        flex: 1 1 auto !important;
                    }

                    .auth-master-wrapper.is-standalone-mode .auth-left-banner {
                        flex: 1 1 65% !important;
                        width: 65% !important;
                        min-height: 100dvh !important;
                    }

                    .auth-master-wrapper.is-standalone-mode .auth-right-panel {
                        flex: 0 0 35% !important;
                        width: 35% !important;
                        min-width: 420px !important;
                        max-width: 540px !important;
                        min-height: 100dvh !important;
                    }

                    /* Modal mode on desktop */
                    .auth-master-wrapper.is-modal-mode {
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: center !important;
                        align-items: center !important;
                        width: 100% !important;
                        box-sizing: border-box !important;
                    }

                    .auth-master-wrapper.is-modal-mode .auth-center-group {
                        display: flex !important;
                        flex-direction: column !important;
                        align-items: center !important;
                        justify-content: center !important;
                        width: 100% !important;
                        max-width: 1140px !important;
                        margin: auto !important;
                    }

                    .auth-master-wrapper.is-modal-mode .auth-container-master {
                        width: 1140px !important;
                        max-width: 96vw !important;
                        min-height: 660px !important;
                        max-height: min(94vh, calc(100dvh - 32px)) !important;
                        border-radius: 28px !important;
                        box-shadow: 0 25px 60px rgba(0, 0, 0, 0.55), 0 0 25px rgba(136, 106, 223, 0.35) !important;
                    }

                    .auth-master-wrapper.is-modal-mode .auth-left-banner {
                        flex: 0 0 58% !important;
                        width: 58% !important;
                    }

                    .auth-master-wrapper.is-modal-mode .auth-right-panel {
                        flex: 0 0 42% !important;
                        width: 42% !important;
                        max-height: min(94vh, calc(100dvh - 32px)) !important;
                    }

                    .auth-right-panel.auth-panel-register {
                        padding-top: 32px !important;
                        justify-content: flex-start !important;
                    }
                    .auth-panel-register .auth-form-container {
                        margin-top: 0px !important;
                        margin-bottom: 15px !important;
                    }
                    .auth-form-container {
                        margin-top: 10px !important;
                        margin-bottom: 10px !important;
                    }
                }

                @keyframes sectionIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .master-logo-header {
                    width: 100%;
                    display: none;
                    justify-content: center;
                    margin-bottom: 25px;
                    z-index: 20;
                }

                @media (max-width: 851px) {
                    html, body, #app {
                        background-color: #2a2143 !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        box-sizing: border-box !important;
                    }
                    body {
                        border-top: 3px solid rgb(199 128 222) !important;
                        border-bottom: 3px solid rgb(199 128 222) !important;
                    }

                    .auth-mobile-banner {
                        display: block !important;
                        height: 265px !important;
                    }

                    .auth-mobile-banner.auth-mobile-banner-promoter {
                        height: auto !important;
                        aspect-ratio: 2752 / 1536 !important;
                        max-height: 250px !important;
                        min-height: 195px !important;
                    }

                    .auth-left-banner {
                        display: none !important;
                    }

                    .master-logo-header {
                        display: none !important;
                    }

                    /* ──────────────────────────────────────────
                       MODO LOGIN / FORGOT / RESET (MOBILE)
                    ────────────────────────────────────────── */
                    html:not(.auth-scrollable-body),
                    body:not(.auth-scrollable-body) {
                        min-height: 100% !important;
                        overflow-x: hidden !important;
                    }
                    body:not(.auth-scrollable-body) #app {
                        min-height: 100% !important;
                        overflow: visible !important;
                    }

                    .auth-master-wrapper.is-login-mode {
                        width: 100% !important;
                        min-height: 100dvh !important;
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: center !important;
                        align-items: center !important;
                        padding: 12px 0 !important;
                        box-sizing: border-box !important;
                        overflow-y: auto !important;
                        -webkit-overflow-scrolling: touch !important;
                    }

                    .auth-master-wrapper.is-login-mode .auth-center-group {
                        display: flex !important;
                        flex-direction: column !important;
                        align-items: center !important;
                        justify-content: center !important;
                        width: 100% !important;
                        padding: 12px 16px !important;
                        box-sizing: border-box !important;
                        margin: auto !important;
                    }

                    .auth-master-wrapper.is-login-mode .auth-container-master {
                        flex-direction: column !important;
                        width: 100% !important;
                        max-width: 400px !important;
                        height: auto !important;
                        min-height: auto !important;
                        max-height: none !important;
                        overflow: hidden !important;
                        border-radius: 28px !important;
                        box-shadow: 0 0 28px 4px rgba(190, 0, 255, 0.45) !important;
                        margin: 0 auto !important;
                    }

                    .auth-master-wrapper.is-login-mode .auth-right-panel {
                        width: 100% !important;
                        flex: 1 1 auto !important;
                        padding: 26px 22px 24px !important;
                        justify-content: flex-start !important;
                        align-items: center !important;
                        overflow-y: hidden !important;
                        max-height: none !important;
                        border-radius: 28px 28px 0 0 !important;
                        margin-top: -24px !important;
                        position: relative !important;
                        z-index: 20 !important;
                    }

                    .auth-master-wrapper.is-login-mode .auth-form-container {
                        margin-top: 0 !important;
                        margin-bottom: 0 !important;
                        width: 100% !important;
                    }

                    /* ──────────────────────────────────────────
                       MODO CADASTRO (REGISTER - MOBILE)
                    ────────────────────────────────────────── */
                    html.auth-scrollable-body {
                        height: auto !important;
                        min-height: 100% !important;
                        overflow-x: hidden !important;
                        overflow-y: auto !important;
                        -webkit-overflow-scrolling: touch !important;
                    }
                    body.auth-scrollable-body {
                        height: auto !important;
                        min-height: 100% !important;
                        overflow-x: hidden !important;
                        overflow-y: auto !important;
                        -webkit-overflow-scrolling: touch !important;
                    }
                    body.auth-scrollable-body #app {
                        height: auto !important;
                        min-height: 100% !important;
                        overflow: visible !important;
                    }

                    .auth-master-wrapper.is-register-mode {
                        height: auto !important;
                        min-height: 100% !important;
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: flex-start !important;
                        align-items: center !important;
                        padding: 0 !important;
                        box-sizing: border-box !important;
                        overflow: visible !important;
                        touch-action: pan-y !important;
                    }

                    .auth-master-wrapper.is-register-mode .auth-center-group {
                        display: flex !important;
                        flex-direction: column !important;
                        align-items: center !important;
                        justify-content: flex-start !important;
                        width: 100% !important;
                        padding: 24px 16px max(64px, calc(32px + env(safe-area-inset-bottom, 24px))) !important;
                        box-sizing: border-box !important;
                        touch-action: pan-y !important;
                    }

                    .auth-master-wrapper.is-register-mode .auth-container-master {
                        flex-direction: column !important;
                        width: 100% !important;
                        max-width: 400px !important;
                        height: auto !important;
                        min-height: auto !important;
                        max-height: none !important;
                        overflow: hidden !important;
                        border-radius: 28px !important;
                        box-shadow: 0 0 28px 4px rgba(190, 0, 255, 0.45) !important;
                        margin-bottom: 30px !important;
                        touch-action: pan-y !important;
                    }

                    .auth-master-wrapper.is-register-mode .auth-right-panel {
                        width: 100% !important;
                        height: auto !important;
                        max-height: none !important;
                        overflow: visible !important;
                        padding: 22px 18px 28px !important;
                        justify-content: flex-start !important;
                        touch-action: pan-y !important;
                        border-radius: 28px 28px 0 0 !important;
                        margin-top: -24px !important;
                        position: relative !important;
                        z-index: 20 !important;
                    }

                    .auth-master-wrapper.is-register-mode .auth-form-container {
                        margin-top: 0 !important;
                        width: 100% !important;
                        height: auto !important;
                        overflow: visible !important;
                        touch-action: pan-y !important;
                    }
                }
            `}} />
            
            {atmosphere}

            {/* auth-center-group: logo + card centralizados juntos via flexbox */}
            <div className="auth-center-group">
                <div className="master-logo-header">
                    <FullAnimatedLogo href="/" whiteMode={true} className="w-[185px] sm:w-[220px] h-auto" />
                </div>

                {cardContent}
            </div>
        </div>
    );

    if (isModal) {
        return (
            <div className="fixed inset-0 z-[9999] overflow-y-auto overflow-x-hidden -webkit-overflow-scrolling-touch flex flex-col items-center justify-start sm:justify-center p-2 sm:p-4">
                <div 
                    className="fixed inset-0 bg-[#210221e6] backdrop-blur-xl animate-in fade-in duration-500 pointer-events-auto" 
                    onClick={() => onClose?.()}
                />
                <div className="relative z-[10000] w-full max-w-[1140px] my-auto flex flex-col items-center justify-center pointer-events-auto py-6 sm:py-8">
                    {mainLayout}
                </div>
            </div>
        );
    }

    return mainLayout;
}
