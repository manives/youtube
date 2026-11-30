import React, { useState, useEffect } from 'react';
import { usePage, router } from '@inertiajs/react';
import Sidebar from '@/Components/DashboardV2/Sidebar';
import Header from '@/Components/DashboardV2/Header';
import BottomNav from '@/Components/DashboardV2/BottomNav';
import ProfileModal from '@/Components/DashboardV2/Modals/ProfileModal';
import ProfilePhotoModal from '@/Components/DashboardV2/Modals/ProfilePhotoModal';
import CreditPurchaseModal from '@/Components/DashboardV2/Modals/CreditPurchaseModal';
import ToolCreditsModal from '@/Components/DashboardV2/Modals/ToolCreditsModal';
import ImageCropModal from '@/Components/DashboardV2/Modals/ImageCropModal';
import RoleSwitchModal from '@/Components/DashboardV2/RoleSwitchModal';
import CompositorOnboarding from '@/Components/DashboardV2/Onboarding/CompositorOnboarding';
import BankingModal from '@/Components/DashboardV2/Modals/BankingModal';
import CarteiraModal from '@/Components/DashboardV2/Modals/CarteiraModal';
import PushPermissionGuideModal from '@/Components/DashboardV2/Modals/PushPermissionGuideModal';
import ImportantNotesSidebar from '@/Components/DashboardV2/ImportantNotesSidebar';
import TopAgendasFab from '@/components/DashboardV2/TopAgendas/TopAgendasFab';


import axios from 'axios';
import Swal from 'sweetalert2';
import ConsentBlocker from '@/Components/ConsentBlocker';
import EmailVerificationBlocker from '@/Components/DashboardV2/EmailVerificationBlocker';
import ModalHeader from '@/components/ModalHeader';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import PwaInstallModal from '@/Components/PwaInstallModal';
import ToolCreditHeaderBadge from '@/Components/DashboardV2/ToolCreditHeaderBadge';

export default function AuthenticatedLayout({ 
    user: userProp, 
    header, 
    children, 
    headerActions, 
    activeMenuUrl,
    headerSubtitle,
    headerIcon,
    toolSlug,
    fullWidth = false,
    guidelinesConfig 
}) {
    const { auth, pending_consents = [], flash } = usePage().props;
    const user = auth.user;
    const activeRole = auth.activeRole || 'compositor';
    const menus = usePage().props.menus || [];

    // ── Mobile FAB bottom-padding ──
    // Support FAB is always visible on mobile; ImportantNotes FAB is conditional.
    // Listen to the existing CustomEvent to know how many FABs are showing.
    const [mobileFabCount, setMobileFabCount] = useState(1); // 1 = support only
    const [forceEmailVerification, setForceEmailVerification] = useState(false);

    useEffect(() => {
        const handleNotesCount = (e) => {
            setMobileFabCount(e.detail?.count > 0 ? 2 : 1);
        };
        window.addEventListener('importantNotesCountUpdated', handleNotesCount);
        return () => window.removeEventListener('importantNotesCountUpdated', handleNotesCount);
    }, []);

    // 📱 PWA Escritório Virtual
    const { isStandalone: isPwaStandalone, isIOS: isPwaIOS, hasNativePrompt: hasPwaPrompt, promptInstall: promptPwaInstall } = usePwaInstall('escritorio');
    const [isPwaModalOpen, setIsPwaModalOpen] = useState(false);

    useEffect(() => {
        const handleOpenModal = () => setIsPwaModalOpen(true);
        window.addEventListener('openPwaInstallEscritorioModal', handleOpenModal);
        return () => window.removeEventListener('openPwaInstallEscritorioModal', handleOpenModal);
    }, []);

    const currentUrl = usePage().url;
    const currentPath = currentUrl ? currentUrl.split('?')[0] : '';

    const mobileNav = usePage().props.mobileNav || [];

    const normalizeUrl = (u) => (u ? u.split('?')[0].replace(/\/+$/, '') : '');

    let activeMenu = null;
    if (menus && menus.length > 0) {
        const allLinks = [];
        menus.forEach(m => {
            if (m.type === 'link') allLinks.push(m);
            if (m.type === 'group' && m.children) {
                m.children.forEach(c => allLinks.push(c));
            }
            if (Array.isArray(m.children)) {
                m.children.forEach(c => allLinks.push(c));
            }
        });
        
        // 1. Exact full URL match first (prioritizes URLs with query strings like ?v=contratos)
        activeMenu = allLinks.find(m => m.url === currentUrl);
        
        // 2. If no exact match, try path-only match (ignores extra query strings not in DB)
        if (!activeMenu) {
            activeMenu = allLinks.find(m => m.url === currentPath || normalizeUrl(m.url) === normalizeUrl(currentPath));
        }

        // 3. Match normalized aliases (e.g. /escritorio-virtual/musicas -> /escritorio-virtual?v=musicas)
        if (!activeMenu) {
            if (currentPath === '/escritorio-virtual/musicas' || currentPath.startsWith('/escritorio-virtual/musicas')) {
                activeMenu = allLinks.find(m => m.url === '/escritorio-virtual?v=musicas');
            } else if (currentPath === '/escritorio-virtual/licenciamentos' || currentPath.startsWith('/escritorio-virtual/licenciamentos')) {
                activeMenu = allLinks.find(m => m.url === '/escritorio-virtual?v=contratos' || m.url === '/escritorio-virtual?v=licenciamentos');
            }
        }
        
        // 4. Fallback to startsWith for nested routes (excluding root dashboards)
        if (!activeMenu) {
            activeMenu = allLinks.find(m => m.url && m.url !== '/escritorio-virtual' && m.url !== '/admin/dashboard' && currentPath.startsWith(m.url + '/'));
        }
    }

    // 5. Fallback to mobileNav if activeMenu not matched in menus
    if (!activeMenu && Array.isArray(mobileNav)) {
        const foundMobile = mobileNav.find(item => item.href && (normalizeUrl(item.href) === normalizeUrl(currentPath) || item.href === currentUrl));
        if (foundMobile) {
            activeMenu = {
                label: foundMobile.name,
                icon: foundMobile.icon,
                use_as_page_title: true,
                page_subtitle: foundMobile.page_subtitle || null,
            };
        }
    }

    const renderDynamicHeader = () => {
        if (header === false) return null;
        
        // Dynamic menu reflection:
        // Priority 1: activeMenu's label if use_as_page_title is true (or 1)
        // Priority 2: header prop if explicitly passed as string
        // Priority 3: activeMenu's label as fallback
        const title = (Boolean(activeMenu?.use_as_page_title) && activeMenu?.label)
            ? activeMenu.label
            : ((typeof header === 'string' && header.trim() !== '') ? header : (activeMenu?.label || null));

        if (!title) return null;

        const subtitle = (Boolean(activeMenu?.use_as_page_title) && activeMenu?.page_subtitle)
            ? activeMenu.page_subtitle
            : (headerSubtitle || activeMenu?.page_subtitle);

        const imgIcon = activeMenu?.img_icon;
        const icon = headerIcon
            || activeMenu?.icon 
            || ((typeof header === 'string' && (header.toLowerCase().includes('termo') || header.toLowerCase().includes('contrato') || header.toLowerCase().includes('jurídic') || header.toLowerCase().includes('legal')))
                ? 'fas fa-file-contract'
                : ((typeof header === 'string' && header.toLowerCase().includes('histórico')) 
                    ? 'fas fa-history' 
                    : 'fas fa-compact-disc'));

        // Detecção de slug da ferramenta (TopMídia, Stems, Cifras, etc.)
        const resolveToolSlug = () => {
            if (toolSlug) return toolSlug;
            const normalizedTitle = (title || '').toLowerCase();
            const p = (currentPath || '').toLowerCase();

            if (p.includes('topmidia') || normalizedTitle.includes('topmídia') || normalizedTitle.includes('topmidia')) {
                return 'topmidia';
            }
            if (p.includes('separador-stems') || normalizedTitle.includes('stems')) {
                return 'separador-stems';
            }
            if (p.includes('gerador-cifra') || normalizedTitle.includes('cifra')) {
                return 'gerador-cifra';
            }
            if (p.includes('criador-melodias') || normalizedTitle.includes('melodias')) {
                return 'criador-melodias';
            }
            if (p.includes('detector-clipping') || normalizedTitle.includes('clipping')) {
                return 'detector-clipping';
            }
            if (p.includes('afinador') || normalizedTitle.includes('afinador')) {
                return 'afinador-realista';
            }
            if (p.includes('metronomo') || normalizedTitle.includes('metrônomo') || normalizedTitle.includes('metronomo')) {
                return 'top-metronomo';
            }
            if (p.includes('top-rimas') || normalizedTitle.includes('rimas')) {
                return 'top-rimas';
            }
            if (p.includes('gravador-audio') || normalizedTitle.includes('gravador')) {
                return 'gravador-audio';
            }
            if (p.includes('analisador-musical') || normalizedTitle.includes('analisador')) {
                return 'analisador-musical';
            }
            if (p.includes('sacadeiro') || normalizedTitle.includes('sacadeiro')) {
                return 'sacadeiro';
            }
            if (p.includes('topagendas') || normalizedTitle.includes('agendas')) {
                return 'top-agendas';
            }
            return null;
        };

        const activeToolSlug = resolveToolSlug();
        
        return (
            <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 animate-in fade-in slide-in-from-top-4 duration-500 w-full min-w-0">
                <div className="w-full sm:w-auto min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2.5 sm:gap-3 mb-2 leading-tight flex-wrap">
                        {imgIcon ? (
                            <img src={imgIcon} alt={title} className="w-6 h-6 sm:w-8 sm:h-8 object-contain shrink-0 mt-0.5 sm:mt-0" />
                        ) : (
                            <i className={`${icon} text-[#4f3af6] shrink-0 mt-0.5 sm:mt-0 text-xl sm:text-2xl md:text-3xl`}></i>
                        )}
                        <span className="min-w-0 break-words">{title}</span>

                        {activeToolSlug && (
                            <ToolCreditHeaderBadge toolSlug={activeToolSlug} />
                        )}
                    </h1>
                    {subtitle && (
                        <p className="text-slate-500 font-medium uppercase tracking-widest text-[10px] leading-relaxed break-words">
                            {subtitle}
                        </p>
                    )}
                </div>
                {headerActions && (
                    <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-start sm:justify-end shrink-0">
                        {headerActions}
                    </div>
                )}
            </div>
        );
    };

    // Global Glassmorphism Loading Overlay states
    const [isGlobalLoading, setIsGlobalLoading] = useState(false);
    const [hasImportantNotes, setHasImportantNotes] = useState(false);
    const [loaderSubtitle, setLoaderSubtitle] = useState('');
    const activeRequests = React.useRef(0);

    React.useEffect(() => {
        const handleImportantNotesCount = (e) => {
            setHasImportantNotes(e.detail.count > 0);
        };
        const handleCustomLoaderSubtitle = (e) => {
            setLoaderSubtitle(e.detail?.subtitle || '');
        };
        window.addEventListener('importantNotesCountUpdated', handleImportantNotesCount);
        window.addEventListener('setLoaderSubtitle', handleCustomLoaderSubtitle);
        return () => {
            window.removeEventListener('importantNotesCountUpdated', handleImportantNotesCount);
            window.removeEventListener('setLoaderSubtitle', handleCustomLoaderSubtitle);
        };
    }, []);

    // Unified helper to check if a request or current page is excluded from the global loader (LabHits/Notes/Chat etc.)
    const checkExcluded = (urlValue) => {
        // 1. Foolproof page-based exclusion: if user is currently on the LabHits/Notes/Chat page, bypass loader for all requests
        if (typeof window !== 'undefined' && window.location) {
            const currentPath = (window.location.pathname || '').toLowerCase();
            const currentHref = (window.location.href || '').toLowerCase();
            const isCurrentPageExcluded = 
                currentPath.includes('labhits') || 
                currentPath.includes('lab-hits') || 
                currentPath.includes('private-notes') || 
                currentPath.includes('notas') || 
                currentPath.includes('notes') || 
                currentPath.includes('chat') ||
                currentHref.includes('labhits') || 
                currentHref.includes('lab-hits') || 
                currentHref.includes('private-notes') || 
                currentHref.includes('notas') || 
                currentHref.includes('notes') || 
                currentHref.includes('chat');
                
            if (isCurrentPageExcluded) return true;
        }

        // 2. Check target request URL patterns
        if (!urlValue) return false;
        
        let str = '';
        if (typeof urlValue === 'string') {
            str = urlValue;
        } else if (urlValue instanceof URL) {
            str = urlValue.href + ' ' + urlValue.pathname;
        } else if (typeof urlValue.toString === 'function') {
            str = urlValue.toString();
            if (urlValue.pathname) str += ' ' + urlValue.pathname;
            if (urlValue.href) str += ' ' + urlValue.href;
        }
        
        str = str.toLowerCase();
        
        return (
            str.includes('labhits') || 
            str.includes('lab-hits') || 
            str.includes('private-notes') || 
            str.includes('notas') || 
            str.includes('notes') || 
            str.includes('chat') ||
            str.includes('filter_') ||
            str.includes('preview-split') ||
            str.includes('search=') ||
            str.includes('filter=') ||
            str.includes('page=') ||
            str.includes('q=') ||
            str.includes('status=') ||
            str.includes('category=') ||
            str.includes('v=')
        );
    };

    const showLoader = () => {
        activeRequests.current += 1;
        setIsGlobalLoading(true);
    };

    const hideLoader = () => {
        activeRequests.current = Math.max(0, activeRequests.current - 1);
        if (activeRequests.current === 0) {
            setIsGlobalLoading(false);
        }
    };

    React.useEffect(() => {
        // Inertia listeners
        const removeStartListener = router.on('start', (event) => {
            const url = event.detail.visit?.url;
            const visit = event.detail.visit;
            
            const urlStr = (typeof url === 'string' ? url : (url?.href || url?.pathname || '')).toLowerCase();
            if (urlStr.includes('logout')) {
                setLoaderSubtitle('Finalizando sua sessão...');
            }

            // Check if it is a GET request and preserves state/scroll or performs a partial reload (indicating search, filter or pagination)
            const method = (visit?.method || 'get').toLowerCase();
            const isGetPreserveState = method === 'get' && (
                visit?.preserveState || 
                visit?.preserveScroll || 
                (visit?.only && visit.only.length > 0)
            );

            if (isGetPreserveState || checkExcluded(url)) {
                event.detail.visit._noLoader = true;
            } else {
                showLoader();
            }
        });

        const removeFinishListener = router.on('finish', (event) => {
            const url = event.detail.visit?.url;
            if (!event.detail.visit?._noLoader && !checkExcluded(url)) {
                hideLoader();
            }
        });

        // Axios interceptors
        const requestInterceptor = axios.interceptors.request.use((config) => {
            const url = config.url || '';
            const method = (config.method || 'get').toLowerCase();
            const hasNoLoaderHeader = config.headers?.['X-No-Loader'] || config.headers?.['x-no-loader'] || config.showLoader === false;

            // GET requests inside Axios are always background reads, bypass global loader for them
            if (method === 'get' || hasNoLoaderHeader || checkExcluded(url)) {
                config._noLoader = true;
            } else {
                showLoader();
            }
            return config;
        }, (error) => {
            return Promise.reject(error);
        });

        const responseInterceptor = axios.interceptors.response.use((response) => {
            if (!response.config?._noLoader && !checkExcluded(response.config?.url)) {
                hideLoader();
            }
            return response;
        }, (error) => {
            if (!error.config?._noLoader && !checkExcluded(error.config?.url)) {
                hideLoader();
            }
            return Promise.reject(error);
        });

        // Expose global loader to window events
        const handleShowLoader = () => showLoader();
        const handleHideLoader = () => hideLoader();
        window.addEventListener('showGlobalLoader', handleShowLoader);
        window.addEventListener('hideGlobalLoader', handleHideLoader);

        return () => {
            removeStartListener();
            removeFinishListener();
            axios.interceptors.request.eject(requestInterceptor);
            axios.interceptors.response.eject(responseInterceptor);
            window.removeEventListener('showGlobalLoader', handleShowLoader);
            window.removeEventListener('hideGlobalLoader', handleHideLoader);
        };
    }, []);

    const hasRegistrationCost = guidelinesConfig ? parseFloat(guidelinesConfig.registration_cost || 0) > 0 : false;
    const hasMaintenanceCost = guidelinesConfig ? parseFloat(guidelinesConfig.maintenance_cost || 0) > 0 : false;

    const [isCollapsed, setIsCollapsed] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('sidebar_collapsed') === 'true';
        }
        return false;
    });

    const toggleSidebar = () => {
        setIsCollapsed(prev => {
            const newState = !prev;
            localStorage.setItem('sidebar_collapsed', newState.toString());
            return newState;
        });
    };
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // Fecha o menu mobile e desbloqueia o scroll ao iniciar qualquer navegação
    useEffect(() => {
        const removeStartEventListener = router.on('start', () => {
            setIsMobileMenuOpen(false);
        });
        return () => {
            removeStartEventListener();
        };
    }, []);

    const [showGuidelines, setShowGuidelines] = useState(!!guidelinesConfig);
    const [canAcceptGuidelines, setCanAcceptGuidelines] = useState(false);
    const guidelinesScrollRef = React.useRef(null);

    const handleScrollGuidelines = (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target;
        if (scrollHeight - scrollTop <= clientHeight + 50) {
            setCanAcceptGuidelines(true);
        }
    };

    // Auto-habilita se o conteúdo for pequeno
    React.useEffect(() => {
        if (showGuidelines && guidelinesScrollRef.current) {
            const timer = setTimeout(() => {
                if (guidelinesScrollRef.current.scrollHeight <= guidelinesScrollRef.current.clientHeight) {
                    setCanAcceptGuidelines(true);
                }
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [showGuidelines]);

    // Consentimento sempre obrigatório por cadastro — sem opção de auto-aceite.

    // Exibição global de mensagens flash vindas do backend
    React.useEffect(() => {
        if (flash?.error) {
            Swal.fire({
                title: 'Aviso',
                text: flash.error,
                icon: 'warning',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md',
                    popup: 'rounded-[30px] p-6'
                }
            });
        } else if (flash?.success) {
            // Se estiver na tela de criação ou edição de músicas, o Create.jsx exibe seu próprio modal com ações personalizadas (TopMídia, Catálogo, Permanecer)
            if (typeof window !== 'undefined' && (window.location.pathname.includes('/escritorio-virtual/musicas/novo') || window.location.pathname.includes('/editar') || window.location.pathname === '/escritorio-virtual/musicas')) {
                return;
            }
            Swal.fire({
                title: 'Sucesso',
                text: flash.success,
                icon: 'success',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md',
                    popup: 'rounded-[30px] p-6'
                }
            });
        } else if (flash?.message) {
            Swal.fire({
                title: 'Mensagem',
                text: flash.message,
                icon: 'info',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md',
                    popup: 'rounded-[30px] p-6'
                }
            });
        }
    }, [flash]);

    const isProfileIncomplete = !user?.todos_dados_completos;
    const hasPendingConsents = pending_consents && pending_consents.length > 0;

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex font-sans relative">
            {/* Blocker de Consentimento Pendente (Documentos Jurídicos) */}
            <ConsentBlocker />

            {/* Blocker de Perfil Incompleto */}
            {isProfileIncomplete && !hasPendingConsents && (
                <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-4 sm:p-6 overflow-y-auto overscroll-contain animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-md rounded-3xl shadow-xl p-6 sm:p-8 text-center relative my-auto border border-slate-100">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 bg-indigo-50/80 rounded-2xl flex items-center justify-center text-indigo-600 mx-auto mb-5 border border-indigo-100/50">
                            <i className="fas fa-user-shield text-xl sm:text-2xl"></i>
                        </div>

                        <h2 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight mb-2 sm:mb-3">
                            Complete seu Cadastro
                        </h2>
                        
                        <p className="text-slate-500 text-xs sm:text-sm font-normal leading-relaxed mb-6 px-1">
                            Identificamos que seu perfil ainda não está completo. <br className="hidden sm:inline" />
                            Manter seus dados atualizados é fundamental para garantir a <span className="font-medium text-slate-700">segurança jurídica dos seus contratos</span> e o acesso a todos os recursos da plataforma.
                        </p>

                        <div className="space-y-2.5">
                            <button
                                onClick={() => window.dispatchEvent(new CustomEvent('openProfileModal'))}
                                type="button"
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-5 rounded-xl text-sm shadow-sm hover:shadow transition-all active:scale-[0.98] flex items-center justify-center gap-2.5 cursor-pointer"
                            >
                                <i className="fas fa-id-card text-xs"></i>
                                <span>Atualizar Meus Dados Agora</span>
                            </button>

                            <button
                                onClick={() => {
                                    window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Finalizando sua sessão...' } }));
                                    window.dispatchEvent(new CustomEvent('showGlobalLoader'));
                                    axios.post('/logout', {}, {
                                        headers: {
                                            'X-Requested-With': 'XMLHttpRequest',
                                            'Accept': 'application/json',
                                        }
                                    }).then(res => {
                                        window.location.href = res?.data?.redirect || '/login';
                                    }).catch(() => {
                                        window.location.href = '/login';
                                    });
                                }}
                                type="button"
                                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-2.5 px-5 rounded-xl text-xs sm:text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <i className="fas fa-sign-out-alt text-xs"></i>
                                <span>Sair por enquanto</span>
                            </button>
                            
                            <p className="text-[11px] text-slate-400 font-medium pt-2 flex items-center justify-center gap-1.5">
                                <i className="fas fa-lock text-[10px]"></i>
                                <span>Dados protegidos por criptografia de ponta a ponta</span>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {showGuidelines && guidelinesConfig && (
                <div className="fixed inset-0 h-full z-[9999] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4">
                    <div className="bg-white w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 flex flex-col max-h-[90vh]">
                        <ModalHeader
                            title="Regras de Cadastro"
                            subtitle={guidelinesConfig.registration_subtitle || 'Revise o termo para garantir a aprovação de sua obra.'}
                            icon="fas fa-gavel"
                            onClose={() => {
                                setShowGuidelines(false);
                                router.visit('/escritorio-virtual/musicas');
                            }}
                            roundedTop="rounded-t-[40px]"
                        />

                        {/* Conteúdo com Scroll */}
                        <div 
                            ref={guidelinesScrollRef}
                            onScroll={handleScrollGuidelines}
                            className="flex-grow overflow-y-auto px-8 py-4 guidelines-content"
                        >
                            <div 
                                className="legal-content text-slate-600 font-medium leading-relaxed mb-6"
                                dangerouslySetInnerHTML={{ __html: guidelinesConfig.registration_rules }}
                            />
                            
                            {(hasRegistrationCost || hasMaintenanceCost) && (
                                <div className="mt-8 pt-6 border-t border-dashed border-slate-200 space-y-3">
                                    {hasRegistrationCost && (
                                        <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                                            <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm flex-shrink-0">
                                                <i className="fas fa-coins"></i>
                                            </div>
                                            <span className="text-sm text-emerald-900 font-bold">
                                                Custo de Envio/Publicação: {guidelinesConfig.registration_cost} créditos por música.
                                            </span>
                                        </div>
                                    )}
                                    {hasMaintenanceCost && (
                                        <div className="flex items-center gap-3 p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                                            <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm flex-shrink-0">
                                                <i className="fas fa-sync"></i>
                                            </div>
                                            <span className="text-sm text-indigo-900 font-bold">
                                                Manutenção Mensal: {guidelinesConfig.maintenance_cost} créditos de custo de armazenamento.
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Footer do Modal */}
                        <div className="p-8 bg-slate-50 border-t border-slate-100">
                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => {
                                        const cost = parseInt(guidelinesConfig.registration_cost ?? 0);
                                        const userCredits = parseInt(user.credits || 0);

                                        if (cost > 0 && userCredits < cost) {
                                            // Abre a área de Créditos por Ferramenta
                                            window.dispatchEvent(new CustomEvent('openToolCreditsModal'));
                                            
                                            // Alerta visual
                                            if (window.Swal) {
                                                window.Swal.fire({
                                                    title: 'Saldo Insuficiente',
                                                    text: `Você precisa de pelo menos ${cost} créditos para cadastrar uma música. Recarregue agora para continuar!`,
                                                    icon: 'warning',
                                                    buttonsStyling: false,
                                                    customClass: {
                                                        confirmButton: 'bg-indigo-600 px-6 py-2 rounded-xl text-white font-bold',
                                                        popup: 'rounded-[30px]'
                                                    }
                                                });
                                            }
                                            return;
                                        }

                                        // Grava o aceite na tabela de consentimentos — obrigatório a cada cadastro
                                        axios.post('/hitmaker/auth/consent', {
                                            type: guidelinesConfig.registration_term_type || 'termo',
                                            title: guidelinesConfig.registration_term_title || 'Termo de Cadastramento de Músicas',
                                            version: guidelinesConfig.registration_term_version || '1.0',
                                            context_key: guidelinesConfig.registration_term_key || 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS'
                                        }).catch(err => {
                                            console.error('Erro ao registrar consentimento legal:', err);
                                        });

                                        setShowGuidelines(false);
                                        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                                        if (document.documentElement) document.documentElement.scrollTop = 0;
                                        if (document.body) document.body.scrollTop = 0;
                                    }}
                                    disabled={!canAcceptGuidelines}
                                    className={`w-full py-4 rounded-2xl font-black text-lg transition-all shadow-lg shadow-indigo-200/50 ${
                                        canAcceptGuidelines 
                                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98]' 
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    }`}
                                >
                                    {canAcceptGuidelines ? 'Concordo e Continuar' : 'Leia até o final para habilitar'}
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => {
                                        setShowGuidelines(false);
                                        router.visit('/escritorio-virtual/musicas');
                                    }}
                                    className="w-full py-3 text-center text-slate-400 font-bold hover:text-slate-600 transition-colors"
                                >
                                    Declinar e Voltar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <Sidebar 
                user={user} 
                isCollapsed={isCollapsed} 
                isOpenMobile={isMobileMenuOpen} 
                onClose={() => setIsMobileMenuOpen(false)} 
            />
            
            {/* Sidebar Toggle Button (Desktop Only) */}
            <button 
                onClick={toggleSidebar}
                className={`fixed top-[32px] z-[170] bg-[#4D3FED] text-white hidden lg:flex items-center justify-center shadow-[2px_0_4px_rgba(0,0,0,0.15)] border-r-[3px] border-white rounded-r-[9px] transition-all duration-300 ease-in-out group w-[20px] h-[28px] ${isCollapsed ? 'left-[80px]' : 'left-[288px]'}`}
                title={isCollapsed ? 'Expandir Sidebar' : 'Recolher Sidebar'}
            >
                <i className={`fas fa-chevron-${isCollapsed ? 'right' : 'left'} text-[9px] transition-transform ${isCollapsed ? 'group-hover:translate-x-0.5' : 'group-hover:-translate-x-0.5'}`}></i>
            </button>

            <div className={`flex-1 min-w-0 max-w-full overflow-x-clip ${isCollapsed ? 'lg:ml-20' : 'lg:ml-72'} flex flex-col min-h-screen transition-all duration-300 ease-in-out pb-16 lg:pb-0`}>
                <Header 
                    user={user} 
                    title={header} 
                    isCollapsed={isCollapsed} 
                    onToggleSidebar={toggleSidebar} 
                    onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
                />
                
                <main className={`flex-1 w-full max-w-full min-w-0 px-[15px] pt-[10px] sm:p-10 mt-4 overflow-x-clip ${mobileFabCount >= 2 ? 'pb-52 lg:pb-10' : 'pb-28 lg:pb-10'}`}>
                    <div className={`${fullWidth ? 'w-full max-w-full' : 'max-w-7xl mx-auto'} w-full min-w-0 space-y-8 transition-all duration-300`}>
                        {/* Dynamic Database Header */}
                        {renderDynamicHeader()}
                        
                        {children}
                    </div>
                </main>
            </div>

            {/* Mobile Navigation */}
            <BottomNav />
            
            {/* Global Modals */}
            {(activeRole === 'compositor' || user?.is_compositor) && (
                <CompositorOnboarding 
                    user={user} 
                    onComplete={() => setForceEmailVerification(true)} 
                />
            )}
            <EmailVerificationBlocker forceShow={forceEmailVerification} />
            <ProfileModal user={user} isMandatory={isProfileIncomplete} />
            <ProfilePhotoModal user={user} />
            <BankingModal user={user} />
            <CreditPurchaseModal />
            <ToolCreditsModal />
            <ImageCropModal />
            <RoleSwitchModal />
            <CarteiraModal user={user} />
            <PushPermissionGuideModal />



            {/* Right Sidebar / FAB for Important Notes */}
            <ImportantNotesSidebar />

            {/* Smart Floating Action Button (FAB) for TopAgendas (Bottom Left) */}
            <TopAgendasFab />

            {/* Floating Support FAB */}
            <div className="fixed bottom-24 lg:bottom-8 right-8 z-40 group">
                <a 
                    href="/escritorio-virtual/suporte" 
                    className="flex items-center gap-0 hover:gap-3 bg-indigo-600 hover:bg-indigo-700 text-white p-4 h-14 rounded-full shadow-2xl shadow-indigo-600/40 transition-all duration-300 ease-out overflow-hidden max-w-[56px] hover:max-w-[200px]"
                >
                    <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-headset text-xl"></i>
                    </div>
                    <span className="font-bold text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        Suporte
                    </span>
                </a>
            </div>

            {/* Global Glassmorphism Loading Overlay */}
            <div 
                className={`fixed inset-0 z-[2147483647] flex items-center justify-center bg-slate-900/40 backdrop-blur-md transition-all duration-300 ease-out ${
                    isGlobalLoading ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
                }`}
                aria-hidden={!isGlobalLoading}
            >
                <div className="flex flex-col items-center p-10 bg-slate-900/60 backdrop-blur-xl rounded-[40px] border border-white/10 shadow-2xl scale-in duration-300">
                    <div className="relative w-16 h-16 mb-6 flex items-center justify-center">
                        {/* Track ring */}
                        <div className="absolute inset-0 rounded-full border-4 border-slate-700/40"></div>
                        {/* Spinning gradient ring */}
                        <div className="absolute inset-0 rounded-full border-4 border-t-[#B09CD7] border-r-[#B09CD7] border-b-[#9F6EFF] border-l-white animate-spin"></div>
                        {/* Inner core - Animated Platform Logo */}
                        <div className="w-11 h-11 rounded-full overflow-hidden shadow-lg border-2 border-[#2A1454] bg-[#2A1454] flex items-center justify-center">
                            <svg viewBox="0 0 458 458" className="w-full h-full">
                                <circle cx="228.673" cy="228.673" r="228.673" fill="#2A1454"/>
                                <circle cx="62.7225" cy="251.35" r="39.327" fill="white" className="animate-dot-large" style={{ transformOrigin: '62px 251px' }} />
                                <circle cx="107.113" cy="320.803" r="24.2197" fill="white" className="animate-dot-medium-large" style={{ transformOrigin: '107px 320px' }} />
                                <circle cx="173.356" cy="345.023" r="16.0874" fill="white" className="animate-dot-medium-small" style={{ transformOrigin: '173px 345px' }} />
                                <circle cx="231.8" cy="333.203" r="11.8204" fill="white" className="animate-dot-small" style={{ transformOrigin: '231px 333px' }} />
                                <path d="M162.545 279.993C148.932 279.993 138.832 276.773 132.245 270.332C125.804 263.891 122.584 254.011 122.584 240.69V195.02H116.875C106.921 195.02 101.944 190.555 101.944 181.626C101.944 172.843 106.921 168.452 116.875 168.452H122.584V144.738C122.584 139.908 124.047 135.955 126.975 132.881C130.049 129.808 134.001 128.271 138.832 128.271C143.516 128.271 147.249 129.734 150.03 132.662C152.811 135.443 154.202 139.322 154.202 144.299V155.058C154.202 160.474 153.323 164.939 151.567 168.452H172.426C182.38 168.452 187.357 172.843 187.357 181.626C187.357 190.555 182.38 195.02 172.426 195.02H154.202V241.349C154.202 245.74 154.714 248.887 155.739 250.79C156.763 252.547 158.447 253.425 160.789 253.425C163.863 253.425 166.132 253.205 167.595 252.766C169.206 252.181 171.182 251.888 173.524 251.888C177.476 251.888 180.623 252.62 182.965 254.084C185.307 255.401 186.478 258.182 186.478 262.427C186.478 268.429 184.575 272.893 180.77 275.821C176.964 278.602 170.889 279.993 162.545 279.993ZM252.275 279.993C236.613 279.993 224.244 275.528 215.168 266.599C206.093 257.67 201.555 243.252 201.555 223.344C201.555 203.29 206.093 188.872 215.168 180.089C224.244 171.16 236.613 166.695 252.275 166.695C267.938 166.695 280.307 171.16 289.383 180.089C298.458 188.872 302.996 203.29 302.996 223.344C302.996 243.252 298.458 257.67 289.383 266.599C280.307 275.528 267.938 279.993 252.275 279.993ZM252.275 253.645C256.374 253.645 259.814 252.839 262.595 251.229C265.376 249.473 267.499 246.399 268.963 242.007C270.573 237.616 271.378 231.395 271.378 223.344C271.378 215.293 270.573 209.072 268.963 204.681C267.499 200.289 265.376 197.288 262.595 195.678C259.814 193.922 256.374 193.043 252.275 193.043C248.323 193.043 244.883 193.922 241.956 195.678C239.174 197.288 236.979 200.289 235.369 204.681C233.905 209.072 233.173 215.293 233.173 223.344C233.173 231.395 233.905 237.616 235.369 242.007C236.979 246.399 239.174 249.473 241.956 251.229C244.883 252.839 248.323 253.645 252.275 253.645ZM339.944 328.737C329.258 328.737 323.915 323.028 323.915 311.611V225.101C323.915 205.193 328.306 190.335 337.089 180.528C345.872 170.721 358.168 165.817 373.977 165.817C390.079 165.817 402.74 170.94 411.962 181.187C421.331 191.433 426.015 206.437 426.015 226.198C426.015 239.373 424.112 249.912 420.306 257.816C416.5 265.575 411.23 271.21 404.497 274.723C397.763 278.236 390.005 279.993 381.223 279.993C373.611 279.993 367.317 278.895 362.34 276.699C357.509 274.504 353.703 271.137 350.922 266.599C351.947 269.527 352.679 272.381 353.118 275.162C353.703 277.944 354.069 281.164 354.216 284.823C354.508 288.483 354.655 293.167 354.655 298.876V311.611C354.655 323.028 349.751 328.737 339.944 328.737ZM375.514 254.303C381.662 254.303 386.419 252.181 389.786 247.936C393.299 243.544 395.055 235.347 395.055 223.344C395.055 211.341 393.299 203.217 389.786 198.972C386.419 194.58 381.662 192.385 375.514 192.385C369.366 192.385 364.535 194.58 361.022 198.972C357.655 203.217 355.972 211.341 355.972 223.344C355.972 235.347 357.655 243.544 361.022 247.936C364.535 252.181 369.366 254.303 375.514 254.303Z" fill="white"/>
                            </svg>
                        </div>
                    </div>
                    <div className="flex flex-col items-center gap-1.5 text-center mt-1">
                        <span className="text-white font-black text-sm uppercase tracking-[0.25em]">Aguarde...</span>
                        <span className="text-indigo-200/90 font-semibold text-xs tracking-wider">
                            {loaderSubtitle || 'Carregando...'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal de Instalação PWA do Escritório Virtual */}
            <PwaInstallModal
                isOpen={isPwaModalOpen}
                onClose={() => setIsPwaModalOpen(false)}
                context="escritorio"
                hasNativePrompt={hasPwaPrompt}
                isIOS={isPwaIOS}
                onInstallNative={promptPwaInstall}
            />
        </div>
    );
}
