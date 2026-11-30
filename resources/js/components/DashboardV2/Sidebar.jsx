import React from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import NavLink from './NavLink';
import Tooltip from './Tooltip';
import Swal from 'sweetalert2';
import FullAnimatedLogo from './FullAnimatedLogo';
import UserProfileImage from '@/Components/Common/UserProfileImage';
import { usePwaInstall, openExternalOrApp } from '@/hooks/usePwaInstall';
import PlanDetailsModal from './Modals/PlanDetailsModal';

const AnimatedLogo = () => (
    <div className="w-12 h-12 rounded-full overflow-hidden shadow-lg border-2 border-slate-50 bg-black flex items-center justify-center cursor-pointer active:scale-95 transition-all">
        <svg viewBox="0 0 458 458" className="w-full h-full">
            <circle cx="228.673" cy="228.673" r="228.673" fill="black"/>
            <circle cx="62.7225" cy="251.35" r="39.327" fill="#24A719" className="animate-dot-large" style={{ transformOrigin: '62px 251px' }} />
            <circle cx="107.113" cy="320.803" r="24.2197" fill="#24A719" className="animate-dot-medium-large" style={{ transformOrigin: '107px 320px' }} />
            <circle cx="173.356" cy="345.023" r="16.0874" fill="#24A719" className="animate-dot-medium-small" style={{ transformOrigin: '173px 345px' }} />
            <circle cx="231.8" cy="333.203" r="11.8204" fill="#24A719" className="animate-dot-small" style={{ transformOrigin: '231px 333px' }} />
            <path d="M162.545 279.993C148.932 279.993 138.832 276.773 132.245 270.332C125.804 263.891 122.584 254.011 122.584 240.69V195.02H116.875C106.921 195.02 101.944 190.555 101.944 181.626C101.944 172.843 106.921 168.452 116.875 168.452H122.584V144.738C122.584 139.908 124.047 135.955 126.975 132.881C130.049 129.808 134.001 128.271 138.832 128.271C143.516 128.271 147.249 129.734 150.03 132.662C152.811 135.443 154.202 139.322 154.202 144.299V155.058C154.202 160.474 153.323 164.939 151.567 168.452H172.426C182.38 168.452 187.357 172.843 187.357 181.626C187.357 190.555 182.38 195.02 172.426 195.02H154.202V241.349C154.202 245.74 154.714 248.887 155.739 250.79C156.763 252.547 158.447 253.425 160.789 253.425C163.863 253.425 166.132 253.205 167.595 252.766C169.206 252.181 171.182 251.888 173.524 251.888C177.476 251.888 180.623 252.62 182.965 254.084C185.307 255.401 186.478 258.182 186.478 262.427C186.478 268.429 184.575 272.893 180.77 275.821C176.964 278.602 170.889 279.993 162.545 279.993ZM252.275 279.993C236.613 279.993 224.244 275.528 215.168 266.599C206.093 257.67 201.555 243.252 201.555 223.344C201.555 203.29 206.093 188.872 215.168 180.089C224.244 171.16 236.613 166.695 252.275 166.695C267.938 166.695 280.307 171.16 289.383 180.089C298.458 188.872 302.996 203.29 302.996 223.344C302.996 243.252 298.458 257.67 289.383 266.599C280.307 275.528 267.938 279.993 252.275 279.993ZM252.275 253.645C256.374 253.645 259.814 252.839 262.595 251.229C265.376 249.473 267.499 246.399 268.963 242.007C270.573 237.616 271.378 231.395 271.378 223.344C271.378 215.293 270.573 209.072 268.963 204.681C267.499 200.289 265.376 197.288 262.595 195.678C259.814 193.922 256.374 193.043 252.275 193.043C248.323 193.043 244.883 193.922 241.956 195.678C239.174 197.288 236.979 200.289 235.369 204.681C233.905 209.072 233.173 215.293 233.173 223.344C233.173 231.395 233.905 237.616 235.369 242.007C236.979 246.399 239.174 249.473 241.956 251.229C244.883 252.839 248.323 253.645 252.275 253.645ZM339.944 328.737C329.258 328.737 323.915 323.028 323.915 311.611V225.101C323.915 205.193 328.306 190.335 337.089 180.528C345.872 170.721 358.168 165.817 373.977 165.817C390.079 165.817 402.74 170.94 411.962 181.187C421.331 191.433 426.015 206.437 426.015 226.198C426.015 239.373 424.112 249.912 420.306 257.816C416.5 265.575 411.23 271.21 404.497 274.723C397.763 278.236 390.005 279.993 381.223 279.993C373.611 279.993 367.317 278.895 362.34 276.699C357.509 274.504 353.703 271.137 350.922 266.599C351.947 269.527 352.679 272.381 353.118 275.162C353.703 277.944 354.069 281.164 354.216 284.823C354.508 288.483 354.655 293.167 354.655 298.876V311.611C354.655 323.028 349.751 328.737 339.944 328.737ZM375.514 254.303C381.662 254.303 386.419 252.181 389.786 247.936C393.299 243.544 395.055 235.347 395.055 223.344C395.055 211.341 393.299 203.217 389.786 198.972C386.419 194.58 381.662 192.385 375.514 192.385C369.366 192.385 364.535 194.58 361.022 198.972C357.655 203.217 355.972 211.341 355.972 223.344C355.972 235.347 357.655 243.544 361.022 247.936C364.535 252.181 369.366 254.303 375.514 254.303Z" fill="white"/>
        </svg>
    </div>
);

export default function Sidebar({ user, isCollapsed: isCollapsedProp, isOpenMobile = false, onClose }) {
    const isCollapsed = isCollapsedProp && !isOpenMobile;
    const { auth, menus, notifications_unread_count = 0, pending_curatorship_count = 0, aptidao_operacional, labhits_unread_comments_count = 0 } = usePage().props;
    const activeRole = auth.activeRole || 'compositor';
    const restrictedRoles = ['cantor', 'produtor-musical', 'empresario', 'manager', 'promoter', 'editora'];
    const isRestricted = restrictedRoles.includes(activeRole);
    const isPromoter = activeRole === 'empresario' || activeRole === 'manager' || activeRole === 'promoter';
    const isEditora = activeRole === 'editora';
    const isAdmin = ['admin', 'super-admin'].includes(activeRole);
    const canAccessCarteira = ['compositor', 'admin', 'super-admin'].includes(activeRole);
    const canAccessVitrine = ['compositor', 'admin', 'super-admin', 'promoter', 'empresario', 'manager'].includes(activeRole);
    const { canInstall, isStandalone } = usePwaInstall('escritorio');

    // Plano assinado pelo usuário (administradores e superadministradores não possuem planos definidos)
    const subscribedPlan = auth?.subscribed_plan;
    const hasSubscribedPlan = !isAdmin && Boolean(subscribedPlan);
    const [isPlanModalOpen, setIsPlanModalOpen] = React.useState(false);
    const [modalPlan, setModalPlan] = React.useState(null);

    React.useEffect(() => {
        const handleOpenPlanModal = (e) => {
            if (e.detail?.plan) {
                setModalPlan(e.detail.plan);
            } else {
                setModalPlan(subscribedPlan);
            }
            setIsPlanModalOpen(true);
        };
        window.addEventListener('openPlanDetailsModal', handleOpenPlanModal);
        return () => window.removeEventListener('openPlanDetailsModal', handleOpenPlanModal);
    }, [subscribedPlan]);

    const [liveAptidao, setLiveAptidao] = React.useState(aptidao_operacional);
    // Estado local de contagem de notificações não lidas — atualizado via evento ao abrir o dropdown do sino
    const [liveUnreadCount, setLiveUnreadCount] = React.useState(notifications_unread_count || 0);
    // Estado local de mensagens não lidas no LabHits
    const [liveLabHitsUnreadCount, setLiveLabHitsUnreadCount] = React.useState(labhits_unread_comments_count || 0);
    // Estado local de músicas pendentes de curadoria
    const [liveCuratorshipCount, setLiveCuratorshipCount] = React.useState(pending_curatorship_count || 0);

    // Sincronizar com props do Inertia em navegações reais
    React.useEffect(() => {
        setLiveUnreadCount(notifications_unread_count || 0);
    }, [notifications_unread_count]);

    React.useEffect(() => {
        setLiveLabHitsUnreadCount(labhits_unread_comments_count || 0);
    }, [labhits_unread_comments_count]);

    // Atualização reativa de mensagens não lidas do LabHits via evento local
    React.useEffect(() => {
        const handleLabHitsUpdate = (e) => {
            if (typeof e.detail === 'number') {
                setLiveLabHitsUnreadCount(e.detail);
            }
        };
        window.addEventListener('labhitsUnreadCountUpdated', handleLabHitsUpdate);
        return () => {
            window.removeEventListener('labhitsUnreadCountUpdated', handleLabHitsUpdate);
        };
    }, []);

    React.useEffect(() => {
        setLiveCuratorshipCount(pending_curatorship_count || 0);
    }, [pending_curatorship_count]);

    // Polling e evento em tempo real para curadoria (apenas admins)
    React.useEffect(() => {
        if (!isAdmin) return;
        let isMounted = true;
        const fetchCuratorship = async () => {
            try {
                const res = await window.axios.get('/admin/curadoria/pending-count');
                if (isMounted && typeof res.data?.count === 'number') {
                    setLiveCuratorshipCount(res.data.count);
                }
            } catch (e) {
                // Silencioso
            }
        };

        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchCuratorship();
            }
        }, 15000);

        const handleUpdate = (e) => {
            if (typeof e.detail?.count === 'number') {
                setLiveCuratorshipCount(e.detail.count);
            } else {
                fetchCuratorship();
            }
        };
        window.addEventListener('curatorshipUpdated', handleUpdate);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
            window.removeEventListener('curatorshipUpdated', handleUpdate);
        };
    }, [isAdmin]);

    // Escutar evento emitido pelo NotificationDropdown ao marcar como lidas
    React.useEffect(() => {
        const handler = (e) => {
            const count = e.detail?.count ?? 0;
            setLiveUnreadCount(count);
        };
        window.addEventListener('notificationsRead', handler);
        return () => window.removeEventListener('notificationsRead', handler);
    }, []);

    React.useEffect(() => {
        setLiveAptidao(aptidao_operacional);
    }, [aptidao_operacional]);

    React.useEffect(() => {
        let isMounted = true;
        const fetchStatus = async () => {
            try {
                const res = await window.axios.get('/api/aptidao-operacional/status');
                if (isMounted && res.data?.success && res.data?.data) {
                    setLiveAptidao(res.data.data);
                }
            } catch (e) {
                // Silencioso
            }
        };

        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchStatus();
            }
        }, 8000);

        const handleEvent = () => fetchStatus();
        window.addEventListener('aptidaoUpdated', handleEvent);
        return () => {
            isMounted = false;
            clearInterval(intervalId);
            window.removeEventListener('aptidaoUpdated', handleEvent);
        };
    }, []);

    const getMenuBadgeProps = (item) => {
        if (!item) return {};
        const url = (item.url || '').toLowerCase();
        const label = (item.label || '').toLowerCase();

        const isBroadcast = url.includes('broadcast') || label.includes('broadcast');

        if (!isBroadcast && (url === '/escritorio-virtual/notificacoes' || url === '/notificacoes' || (url.includes('notificac') && !url.includes('/admin')) || (label === 'notificações' || label === 'notificacoes' || label === 'minhas notificações'))) {
            return liveUnreadCount > 0 ? { badge: liveUnreadCount, badgeColor: 'red' } : {};
        }

        if (url.includes('aptidao-operacional') || label.includes('aptidão operacional') || label.includes('aptidao operacional') || label.includes('apo & verificação') || label.includes('apo & verificacao')) {
            const percent = liveAptidao?.overall_percentage ?? aptidao_operacional?.overall_percentage ?? 0;
            return {
                badge: `${percent}%`,
                badgeColor: percent >= 100 ? 'green' : 'red'
            };
        }

        if (url === '/admin/curadoria' || url.includes('/curadoria') || label === 'curadoria' || label.includes('curadoria')) {
            return liveCuratorshipCount > 0 ? { badge: liveCuratorshipCount, badgeColor: 'green' } : {};
        }

        if (
            url === '/escritorio-virtual/notas' || 
            url.includes('/escritorio-virtual/notas') || 
            url.includes('/notas') || 
            label === 'labhits' || 
            label.includes('labhits')
        ) {
            return liveLabHitsUnreadCount > 0 ? { badge: liveLabHitsUnreadCount, badgeColor: 'red' } : {};
        }

        return {};
    };


    const [isNameTruncated, setIsNameTruncated] = React.useState(false);
    const [isFullNameTruncated, setIsFullNameTruncated] = React.useState(false);

    // Collapsible User Profile Card in Sidebar
    const [isUserCardCollapsed, setIsUserCardCollapsed] = React.useState(() => {
        if (typeof window !== 'undefined') {
            const isMobile = window.innerWidth < 1024;
            if (isMobile) {
                const mobileSaved = localStorage.getItem('sidebar_user_card_collapsed_mobile');
                if (mobileSaved !== null) {
                    return mobileSaved === 'true';
                }
                return true; // No mobile, por padrão inicia recolhido
            }
            const saved = localStorage.getItem('sidebar_user_card_collapsed');
            return saved === 'true';
        }
        return false;
    });

    const toggleUserCard = () => {
        setIsUserCardCollapsed(prev => {
            const next = !prev;
            if (typeof window !== 'undefined') {
                const isMobile = window.innerWidth < 1024;
                if (isMobile) {
                    localStorage.setItem('sidebar_user_card_collapsed_mobile', String(next));
                } else {
                    localStorage.setItem('sidebar_user_card_collapsed', String(next));
                }
            }
            return next;
        });
    };
    
    const nameRef = React.useRef(null);
    const fullNameRef = React.useRef(null);

    const checkTruncation = React.useCallback(() => {
        if (nameRef.current) {
            setIsNameTruncated(nameRef.current.scrollWidth > nameRef.current.clientWidth);
        }
        if (fullNameRef.current) {
            setIsFullNameTruncated(fullNameRef.current.scrollWidth > fullNameRef.current.clientWidth);
        }
    }, []);

    const formatNameTooltip = React.useCallback((name) => {
        if (!name) return '';
        const words = name.trim().split(/\s+/);
        if (words.length <= 2) return name;
        
        const mid = Math.ceil(words.length / 2);
        const line1 = words.slice(0, mid).join(' ');
        const line2 = words.slice(mid).join(' ');
        
        return (
            <span className="flex flex-col items-center text-center">
                <span>{line1}</span>
                <span className="mt-0.5">{line2}</span>
            </span>
        );
    }, []);

    React.useEffect(() => {
        checkTruncation();
        const timer = setTimeout(checkTruncation, 200);
        
        window.addEventListener('resize', checkTruncation);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('resize', checkTruncation);
        };
    }, [user, isCollapsed, checkTruncation]);

    const currentUrl = usePage().url;
    const currentPath = currentUrl ? currentUrl.split('?')[0] : '';

    const isMenuUrlActive = React.useCallback((menuUrl) => {
        if (!menuUrl) return false;
        
        // Exata correspondência (URL inteira incluindo query strings)
        if (currentUrl === menuUrl) return true;

        // Se a URL do menu for cobranças futuras por tab
        if (menuUrl.includes('tab=cobrancas')) {
            return currentUrl.includes('tab=cobrancas');
        }

        // Se a URL do menu for histórico de publicações por tab
        if (menuUrl.includes('tab=historico') || menuUrl.includes('tab=history')) {
            return currentUrl.includes('tab=historico') || currentUrl.includes('tab=history');
        }

        // Se o menuUrl for /admin/publicacoes puro, não deve ficar ativo quando estiver na aba de histórico
        if (menuUrl === '/admin/publicacoes') {
            return currentPath === menuUrl && !currentUrl.includes('tab=historico') && !currentUrl.includes('tab=history');
        }

        // Se a URL do menu for exatamente a raiz do painel
        if (menuUrl === '/escritorio-virtual' || menuUrl === '/admin/dashboard') {
            return currentPath === menuUrl && (!currentUrl.includes('v=') || currentUrl.includes('v=dashboard'));
        }

        // Se o menuUrl for Extrato Financeiro comum, não deve ficar ativo quando estiver na aba de cobranças
        if (menuUrl === '/escritorio-virtual/extrato-financeiro') {
            return currentPath === menuUrl && !currentUrl.includes('tab=cobrancas');
        }

        // Se o menuUrl tiver uma querystring própria (ex: /escritorio-virtual?v=contratos),
        // e não deu match exato no currentUrl (que verificamos acima), então NÃO é ativo.
        if (menuUrl.includes('?')) {
            return false;
        }

        // Correspondência de caminho exato ou como prefixo (para sub-rotas)
        if (currentPath === menuUrl) return true;
        if (menuUrl !== '/' && currentPath.startsWith(menuUrl + '/')) return true;

        return false;
    }, [currentUrl, currentPath]);

    const isMobileViewport = () => typeof window !== 'undefined' && window.innerWidth < 1024;

    const getActiveSection = React.useCallback(() => {
        const path = currentPath;
        
        if (menus && menus.length > 0) {
            // First pass: Exact match
            for (const menu of menus) {
                if (menu.type === 'group' && menu.children) {
                    for (const child of menu.children) {
                        if (path === child.url || currentUrl === child.url) {
                            return 'group-' + menu.id;
                        }
                    }
                }
            }
            // Second pass: StartsWith match (ignoring root paths to avoid swallowing)
            for (const menu of menus) {
                if (menu.type === 'group' && menu.children) {
                    for (const child of menu.children) {
                        if (child.url === '/escritorio-virtual' || child.url === '/admin/dashboard') continue;
                        if (path.startsWith(child.url + '/')) {
                            return 'group-' + menu.id;
                        }
                    }
                }
            }
        }
        
        if (path.startsWith('/admin')) return 'administracao';
        if (path.includes('analisador-musical') || path.includes('detector-clipping') || path.includes('gerador-cifra') || path.includes('criador-melodias') || path.includes('separador-stems') || path.includes('gravador-audio')) return 'edicao-musical';
        if (path.includes('/extrato') || path.includes('/pagamentos') || path.includes('regras-precos')) {
            return isPromoter ? 'workspace' : 'financeiro';
        }
        if (path.includes('hitmaker') || path.includes('sacadeiro') || path.includes('figuras-de-linguagem') || path.includes('aprimorar') || path.includes('aparencia') || path.includes('/notas') || path.includes('liberafacil') || path.includes('top-rimas')) return 'ferramentas';
        
        return 'workspace';
    }, [menus, isPromoter, currentPath, currentUrl]);

    // Accordion state: determines which section is expanded, respecting user interaction memory
    const [expandedSection, setExpandedSection] = React.useState(() => {
        if (typeof window !== 'undefined') {
            const savedSection = localStorage.getItem('sidebar_expanded_section');
            if (savedSection !== null) {
                return savedSection === 'none' ? null : savedSection;
            }
            // Se nunca interagiu e for mobile, inicia recolhido
            if (isMobileViewport() || isOpenMobile) {
                return null;
            }
        }
        return getActiveSection();
    });

    // Update expanded section on navigation while respecting user interaction
    React.useEffect(() => {
        if (typeof window !== 'undefined') {
            const savedSection = localStorage.getItem('sidebar_expanded_section');
            if (savedSection !== null) {
                setExpandedSection(savedSection === 'none' ? null : savedSection);
                return;
            }
            if (!isMobileViewport() && !isOpenMobile) {
                setExpandedSection(getActiveSection());
            }
        }
    }, [currentUrl, getActiveSection, isOpenMobile]);

    const toggleSection = (section) => {
        if (isCollapsed) return; // Don't toggle if sidebar is collapsed
        // Toggle behavior: close if already open, otherwise open the new one
        setExpandedSection(prev => {
            const next = prev === section ? null : section;
            if (typeof window !== 'undefined') {
                localStorage.setItem('sidebar_expanded_section', next || 'none');
            }
            return next;
        });
    };

    const fileInputRef = React.useRef(null);

    const handlePhotoClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            window.dispatchEvent(new CustomEvent('openImageCropModal', { detail: { file } }));
        }
    };

    const handleSolicitarSaque = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const currentUser = user || auth.user;
        const kycScore = currentUser?.kyc_score || 0;
        
        if (kycScore < 70) {
            Swal.fire({
                title: 'Acesso Restrito',
                text: 'Sua verificação de identidade (KYC) ainda não está completa. Para liberar repasses/saques, finalize seu KYC.',
                icon: 'warning',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md',
                    popup: 'rounded-[30px] p-6'
                }
            });
            return;
        }
        
        window.dispatchEvent(new CustomEvent('openBankingModal'));
    };

    const handleLogout = (e) => {
        e.preventDefault();
        
        Swal.fire({
            title: 'Sair do Sistema?',
            text: "Deseja realmente encerrar sua sessão?",
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'SIM, SAIR',
            cancelButtonText: 'NÃO, FICAR',
            reverseButtons: true,
            buttonsStyling: false,
            customClass: {
                confirmButton: 'bg-rose-600 hover:bg-rose-700 text-white px-8 py-3 rounded-xl font-bold transition-all ml-3',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 px-8 py-3 rounded-xl font-bold transition-all',
                popup: 'rounded-[30px] p-8',
                title: 'text-2xl font-black text-slate-800',
                htmlContainer: 'text-slate-500 font-medium'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Finalizando sua sessão...' } }));
                window.dispatchEvent(new CustomEvent('showGlobalLoader'));
                const targetRole = isEditora ? 'editora' : (isPromoter ? 'promoter' : 'compositor');
                const targetLogin = `/login?role=${targetRole}`;
                router.post('/logout', {}, {
                    onSuccess: () => {
                        window.location.href = targetLogin;
                    },
                    onError: () => {
                        window.location.href = targetLogin;
                    }
                });
            }
        });
    };

    const FS_PREF_KEY = 'compositor_fullscreen_pref';

    const [isFullscreen, setIsFullscreen] = React.useState(false);

    // Track whether the exit was triggered by the user (button) vs system (Esc).
    // We only clear the preference when the user explicitly exits via our button.
    const userExitedRef = React.useRef(false);

    React.useEffect(() => {
        const handleFullscreenChange = () => {
            const isFull = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
            setIsFullscreen(isFull);

            if (!isFull) {
                // If user pressed Esc (not our button), keep the preference so
                // next page load still honors it — or clear it if they used the button.
                if (userExitedRef.current) {
                    localStorage.removeItem(FS_PREF_KEY);
                    userExitedRef.current = false;
                }
                // If Esc was pressed, preference remains → next load will re-enter FS.
            } else {
                // Entered fullscreen — persist preference.
                localStorage.setItem(FS_PREF_KEY, '1');
            }
        };

        handleFullscreenChange();

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
        };
    }, []);

    // On mount: if user had fullscreen enabled previously, re-request it.
    // Browsers require a user-gesture to enter fullscreen, but a click on
    // the page counts — we use a click listener that fires only once.
    React.useEffect(() => {
        const pref = localStorage.getItem(FS_PREF_KEY);
        if (!pref || isStandalone) return;

        const tryRestore = () => {
            const doc = document;
            const isFull = !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);
            if (isFull) return; // already full

            const elem = doc.documentElement;
            try {
                if (elem.requestFullscreen) {
                    elem.requestFullscreen().catch(() => {});
                } else if (elem.webkitRequestFullscreen) {
                    elem.webkitRequestFullscreen();
                } else if (elem.mozRequestFullScreen) {
                    elem.mozRequestFullScreen();
                } else if (elem.msRequestFullscreen) {
                    elem.msRequestFullscreen();
                }
            } catch (e) {
                console.warn('Fullscreen restore error:', e);
            }
        };

        // First, try immediately (works if page loaded via bfcache or similar).
        tryRestore();

        // Fallback: wait for the first user interaction on this page.
        const onFirstClick = () => {
            tryRestore();
            document.removeEventListener('click', onFirstClick);
        };
        document.addEventListener('click', onFirstClick);

        return () => {
            document.removeEventListener('click', onFirstClick);
        };
    }, []);

    const toggleFullscreen = () => {
        try {
            const doc = document;
            const isFull = !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);

            if (!isFull) {
                const elem = doc.documentElement;
                if (elem.requestFullscreen) {
                    elem.requestFullscreen().catch(() => {});
                } else if (elem.webkitRequestFullscreen) {
                    elem.webkitRequestFullscreen();
                } else if (elem.mozRequestFullScreen) {
                    elem.mozRequestFullScreen();
                } else if (elem.msRequestFullscreen) {
                    elem.msRequestFullscreen();
                }
            } else {
                // Mark that this exit came from the user button → preference will be cleared.
                userExitedRef.current = true;
                if (doc.exitFullscreen) {
                    doc.exitFullscreen().catch(() => {});
                } else if (doc.webkitExitFullscreen) {
                    doc.webkitExitFullscreen();
                } else if (doc.mozCancelFullScreen) {
                    doc.mozCancelFullScreen();
                } else if (doc.msExitFullscreen) {
                    doc.msExitFullscreen();
                }
            }
        } catch (e) {
            console.warn('Fullscreen API error:', e);
        }
    };

    React.useEffect(() => {
        const handleExternalPhotoTrigger = () => handlePhotoClick();
        window.addEventListener('triggerPhotoUpdate', handleExternalPhotoTrigger);
        return () => window.removeEventListener('triggerPhotoUpdate', handleExternalPhotoTrigger);
    }, []);

    const backdropRef = React.useRef(null);

    // Bloqueia a rolagem do corpo/documento quando o menu mobile está aberto
    React.useEffect(() => {
        if (!isOpenMobile) return;

        const originalBodyOverflow = document.body.style.overflow;
        const originalHtmlOverflow = document.documentElement.style.overflow;
        const originalBodyOverscroll = document.body.style.overscrollBehavior;
        const originalHtmlOverscroll = document.documentElement.style.overscrollBehavior;
        const originalTouchAction = document.body.style.touchAction;

        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overscrollBehavior = 'none';
        document.documentElement.style.overscrollBehavior = 'none';
        document.body.style.touchAction = 'none';

        return () => {
            document.body.style.overflow = originalBodyOverflow;
            document.documentElement.style.overflow = originalHtmlOverflow;
            document.body.style.overscrollBehavior = originalBodyOverscroll;
            document.documentElement.style.overscrollBehavior = originalHtmlOverscroll;
            document.body.style.touchAction = originalTouchAction;
        };
    }, [isOpenMobile]);

    // Previne que eventos de rolagem (wheel e touchmove) na área embaçada (backdrop) rolem o conteúdo abaixo
    React.useEffect(() => {
        const el = backdropRef.current;
        if (!el || !isOpenMobile) return;

        const preventScroll = (e) => {
            e.preventDefault();
            e.stopPropagation();
        };

        el.addEventListener('wheel', preventScroll, { passive: false });
        el.addEventListener('touchmove', preventScroll, { passive: false });

        return () => {
            el.removeEventListener('wheel', preventScroll);
            el.removeEventListener('touchmove', preventScroll);
        };
    }, [isOpenMobile]);

    // Gesto de deslizar para a esquerda (swipe left) no mobile para fechar a sidebar
    const touchStartRef = React.useRef({ x: 0, y: 0, time: 0 });

    const handleSidebarTouchStart = (e) => {
        if (!isOpenMobile) return;
        touchStartRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
            time: Date.now()
        };
    };

    const handleSidebarTouchEnd = (e) => {
        if (!isOpenMobile || !onClose) return;
        const deltaX = e.changedTouches[0].clientX - touchStartRef.current.x;
        const deltaY = e.changedTouches[0].clientY - touchStartRef.current.y;
        // Arrasto para a esquerda: deltaX negativo e movimento horizontal predominante
        if (deltaX < -40 && Math.abs(deltaX) > Math.abs(deltaY) * 0.7) {
            onClose();
        }
    };

    return (
        <>
            {/* Backdrop Mobile */}
            {isOpenMobile && (
                <div 
                    ref={backdropRef}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[200] lg:hidden animate-in fade-in duration-300 touch-none overscroll-none select-none" 
                    onClick={onClose}
                    onWheel={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                    }}
                    onTouchMove={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                    }}
                    style={{ overscrollBehavior: 'none', touchAction: 'none' }}
                ></div>
            )}

            <aside 
                onTouchStart={handleSidebarTouchStart}
                onTouchEnd={handleSidebarTouchEnd}
                className={`fixed inset-y-0 left-0 bg-white border-r border-slate-100 shadow-2xl shadow-slate-200/20 z-[210] transition-all duration-300 ease-in-out overscroll-contain
                ${isOpenMobile ? 'translate-x-0 w-72 flex' : '-translate-x-full lg:translate-x-0 hidden lg:flex'}
                ${isCollapsed ? 'lg:w-20' : 'lg:w-72'}
                flex-col`}
            >
            {/* Logo Area & Profile Card */}
            <div className={`flex flex-col items-center p-8 pb-3.5 -mt-[7px] transition-all duration-300 ${isCollapsed ? 'opacity-0 scale-90 hidden' : 'opacity-100 scale-100'}`}>
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.25em] mb-2 whitespace-nowrap">
                    <i className="fas fa-desktop text-[10px]"></i>
                    <span>Seu Escritório Virtual</span>
                </div>
                
                <div className="mb-2.5 flex items-center justify-center">
                    <FullAnimatedLogo className="w-[180px] h-auto" href="/escritorio-virtual" />
                </div>

                {/* Botão Tela Cheia (oculto quando em app instalado / standalone) */}
                {!isStandalone && (
                    <button
                        onClick={toggleFullscreen}
                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white hover:bg-slate-50 text-[#6e57ab] border border-slate-200/80 shadow-xs hover:shadow-sm text-[12.5px] font-semibold transition-all duration-200 active:scale-95 cursor-pointer mb-2 group z-10 hide-in-standalone"
                        title={isFullscreen ? "Sair da Tela Cheia" : "Entrar em Tela Cheia"}
                    >
                        {isFullscreen ? (
                            <svg className="w-3.5 h-3.5 text-[#6e57ab] transition-transform group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 14h6m0 0v6m0-6L3 21m17-7h-6m0 0v6m0-6l7 7M4 10h6m0 0V4m0 6L3 3m17 7h-6m0 0V4m0 6l7-7" />
                            </svg>
                        ) : (
                            <svg className="w-3.5 h-3.5 text-[#6e57ab] transition-transform group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                            </svg>
                        )}
                        <span>{isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}</span>
                    </button>
                )}

                {/* Profile Card */}
                <div className={`w-full bg-white rounded-[40px] mt-1 mb-2.5 border border-slate-100 shadow-sm shadow-slate-200/50 flex flex-col items-center text-center relative group/card transition-all duration-300 ${isUserCardCollapsed ? 'p-5 pb-5' : 'p-5 px-3.5 pb-6'}`}>
                    {/* Top Left Bank Details Icon with Tooltip */}
                    {!isEditora && (
                        <button 
                            onClick={handleSolicitarSaque}
                            className="absolute top-6 left-6 w-8 h-8 rounded-full bg-slate-50 text-slate-400 hover:bg-indigo-600 hover:text-white hover:z-[110] transition-all flex items-center justify-center group/bank shadow-sm border border-slate-100 z-[100]"
                        >
                            <i className="fas fa-university text-xs"></i>
                            {/* Tooltip */}
                            <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold rounded-lg opacity-0 group-hover/bank:opacity-100 -translate-x-2 group-hover/bank:translate-x-0 transition-all pointer-events-none whitespace-nowrap uppercase tracking-widest shadow-xl">
                                Dados Bancários
                                {/* Tooltip Arrow */}
                                <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-slate-800 rotate-45"></div>
                            </div>
                        </button>
                    )}

                    {/* Top Right Edit Icon with Tooltip */}
                    <button 
                        onClick={() => window.dispatchEvent(new CustomEvent('openProfileModal'))}
                        className="absolute top-6 right-6 w-8 h-8 rounded-full bg-slate-50 text-slate-400 hover:bg-indigo-600 hover:text-white hover:z-[110] transition-all flex items-center justify-center group/edit shadow-sm border border-slate-100 z-[100]"
                    >
                        <i className="far fa-edit text-xs"></i>
                        {/* Tooltip */}
                        <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-slate-800 text-white text-[10px] font-bold rounded-lg opacity-0 group-hover/edit:opacity-100 translate-x-2 group-hover/edit:translate-x-0 transition-all pointer-events-none whitespace-nowrap uppercase tracking-widest shadow-xl">
                            Editar meu perfil
                            {/* Tooltip Arrow */}
                            <div className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 bg-slate-800 rotate-45"></div>
                        </div>
                    </button>

                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileChange} 
                        className="hidden" 
                        accept="image/*" 
                    />
                    <div 
                        className={`relative group cursor-pointer transition-all duration-300 ${isUserCardCollapsed ? (hasSubscribedPlan ? 'mb-4' : 'mb-0') : 'mb-4'}`} 
                        onClick={handlePhotoClick}
                    >
                        <div className="w-28 h-28 rounded-full border-4 border-white shadow-2xl overflow-hidden flex items-center justify-center bg-indigo-500 transition-transform group-hover:scale-105">
                            {user?.photo_url ? (
                                <UserProfileImage 
                                    user={user} 
                                    alt="" 
                                    className="w-full h-full object-cover"
                                    sizes="112px"
                                />
                            ) : (
                                <span className="text-white text-4xl font-black tracking-tighter">
                                    {user?.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'U'}
                                </span>
                            )}
                        </div>
                        <div className="absolute inset-0 bg-slate-900/60 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col items-center justify-center text-white p-2">
                            <i className="fas fa-camera text-2xl mb-1"></i>
                            <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">Mudar minha foto</span>
                        </div>

                        {/* Ícone do Plano Assinado pelo Usuário (Administradores e Superadministradores não possuem plano) */}
                        {hasSubscribedPlan && subscribedPlan && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setModalPlan(subscribedPlan);
                                    setIsPlanModalOpen(true);
                                }}
                                title={`Plano ${subscribedPlan.name} — Detalhamento das ferramentas`}
                                className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-2 w-8 h-8 rounded-full bg-indigo-600 hover:bg-emerald-600 text-white border-2 border-white shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 group/plan z-30 cursor-pointer"
                            >
                                <i className={`${subscribedPlan.icon || 'fa-solid fa-heart'} text-xs`} />
                                {/* Tooltip */}
                                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-2.5 py-1 bg-slate-900 text-white text-[9px] font-black uppercase tracking-wider rounded-lg opacity-0 group-hover/plan:opacity-100 transition-all pointer-events-none whitespace-nowrap shadow-xl z-50">
                                    Plano {subscribedPlan.name}
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900"></div>
                                </div>
                            </button>
                        )}
                    </div>
                    
                    {/* Collapsible Info Section */}
                    <div className={`w-full flex flex-col items-center transition-all duration-300 ease-in-out ${
                        isUserCardCollapsed ? 'max-h-0 opacity-0 pointer-events-none overflow-hidden mt-0' : 'max-h-[600px] opacity-100 mt-0 overflow-visible'
                    }`}>
                        {user?.nome_artistico ? (
                            <div className="w-full flex flex-col items-center gap-0.5">
                                {/* Nome Artístico */}
                                <div className="relative group/artistic w-full flex flex-col items-center">
                                    <h3 
                                        ref={nameRef}
                                        className="font-black text-slate-800 text-lg leading-tight truncate w-full cursor-default"
                                    >
                                        {user.nome_artistico}
                                    </h3>
                                    {isNameTruncated && (
                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3.5 py-2 bg-slate-900/95 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl shadow-2xl border border-white/10 opacity-0 translate-y-1 group-hover/artistic:opacity-100 group-hover/artistic:translate-y-0 transition-all duration-300 pointer-events-none whitespace-nowrap z-[120]">
                                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-slate-900/95"></div>
                                            {user.nome_artistico}
                                        </div>
                                    )}
                                </div>

                                {/* Nome Completo */}
                                <div className="relative group/fullname w-full flex flex-col items-center">
                                    <p 
                                        ref={fullNameRef}
                                        className="text-xs font-bold text-slate-500 truncate w-full px-2 cursor-default"
                                    >
                                        ({user.name})
                                    </p>
                                    {isFullNameTruncated && (
                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3.5 py-2 bg-slate-900/95 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl shadow-2xl border border-white/10 opacity-0 translate-y-1 group-hover/fullname:opacity-100 group-hover/fullname:translate-y-0 transition-all duration-300 pointer-events-none whitespace-normal text-center min-w-max z-[120]">
                                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-slate-900/95"></div>
                                            {formatNameTooltip(user.name)}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            /* Apenas Nome Completo */
                            <div className="relative group/name w-full flex flex-col items-center">
                                <h3 
                                    ref={nameRef}
                                    className="font-black text-slate-800 text-lg leading-tight mb-1 truncate w-full cursor-default"
                                >
                                    {user?.name || 'Usuário'}
                                </h3>
                                {isNameTruncated && (
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3.5 py-2 bg-slate-900/95 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl shadow-2xl border border-white/10 opacity-0 translate-y-1 group-hover/name:opacity-100 group-hover/name:translate-y-0 transition-all duration-300 pointer-events-none whitespace-normal text-center min-w-max z-[120]">
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-slate-900/95"></div>
                                        {formatNameTooltip(user?.name || 'Usuário')}
                                    </div>
                                )}
                            </div>
                        )}
                        
                        <p className="text-xs font-bold text-slate-400 truncate w-full px-2 mb-3">
                            {user?.email || 'email@exemplo.com'}
                        </p>

                        {/* Active Profile Badge */}
                        <div 
                            onClick={() => activeRole !== 'promoter' && window.dispatchEvent(new CustomEvent('openRoleSwitchModal'))}
                            className={`inline-flex items-center justify-center gap-1.5 bg-indigo-50 text-indigo-600 text-[9px] sm:text-[9.5px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl border border-indigo-100 shadow-sm shadow-indigo-100/50 transition-all duration-300 relative max-w-full ${activeRole !== 'promoter' ? 'cursor-pointer hover:bg-indigo-600 hover:text-white hover:border-indigo-600 group/role' : ''}`}
                        >
                            <div className={`w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse shrink-0 ${activeRole !== 'promoter' ? 'group-hover/role:bg-white' : ''}`}></div>
                            <span className="truncate">
                                {(() => {
                                    const availableRoles = auth.availableRoles || [];
                                    const activeRoleData = availableRoles.find(r => r.slug === activeRole);
                                    if (activeRole === 'manager' || activeRole === 'empresario' || activeRole === 'promoter') {
                                        return 'Promoter';
                                    }
                                    return activeRoleData ? activeRoleData.name : (activeRole.charAt(0).toUpperCase() + activeRole.slice(1));
                                })()}
                            </span>
                            {activeRole !== 'promoter' && (
                                <>
                                    <i className="fas fa-sync-alt ml-0.5 text-[8px] opacity-60 group-hover/role:rotate-180 transition-transform duration-500 shrink-0"></i>
                                    {/* Mini Tooltip */}
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-800 text-white text-[8px] font-bold rounded opacity-0 group-hover/role:opacity-100 transition-all pointer-events-none whitespace-nowrap z-50">
                                        ALTERNAR PERFIL
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Botão Carteira Digital */}
                        {canAccessCarteira && (
                            <button
                                type="button"
                                onClick={() => window.dispatchEvent(new CustomEvent('openCarteiraModal'))}
                                style={{ borderRadius: '30px', border: 'none' }}
                                className="mt-3 w-full py-2.5 px-3 bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-xs shadow-sm hover:shadow-md hover:shadow-emerald-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer group"
                            >
                                <i className="fas fa-id-card text-xs text-emerald-400 group-hover:text-white transition-colors" />
                                <span>Carteira Digital</span>
                            </button>
                        )}

                        {/* Botão Acesso Direto à Vitrine */}
                        {canAccessVitrine && (
                            <a
                                href={auth.landpage?.slug ? `/p/${auth.landpage.slug}` : '/escritorio-virtual/aparencia'}
                                target={auth.landpage?.slug ? "_blank" : "_self"}
                                rel="noopener"
                                onClick={(e) => {
                                    if (!auth.landpage?.slug) {
                                        e.preventDefault();
                                        if (onClose && isOpenMobile) onClose();
                                        router.visit('/escritorio-virtual/aparencia');
                                    } else {
                                        const userAgent = window.navigator?.userAgent || '';
                                        const isMobile = /Android|iPhone|iPad|iPod/i.test(userAgent);
                                        if (isMobile) {
                                            e.preventDefault();
                                            if (onClose && isOpenMobile) onClose();
                                            openExternalOrApp(`/p/${auth.landpage.slug}`);
                                        } else {
                                            if (onClose && isOpenMobile) onClose();
                                        }
                                    }
                                }}
                                style={{ borderRadius: '30px', border: 'none' }}
                                className="mt-2.5 w-full py-2.5 px-3 bg-slate-900 hover:bg-purple-600 text-white font-extrabold text-xs shadow-sm hover:shadow-md hover:shadow-purple-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer group no-underline text-decoration-none"
                                title={auth.landpage?.slug ? "Acessar Vitrine Virtual" : "Configurar Vitrine Virtual"}
                            >
                                <i className="fas fa-store text-xs text-purple-400 group-hover:text-white transition-colors" />
                                <span>Vitrine Virtual</span>
                                {auth.landpage?.slug && (
                                    <i className="fas fa-external-link-alt text-[9px] text-slate-400 group-hover:text-white transition-colors ml-0.5" />
                                )}
                            </a>
                        )}

                        {/* Botão Aprimorar Foto */}
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new CustomEvent('openProfilePhotoEnhanceModal'))}
                            style={{ borderRadius: '30px', border: 'none' }}
                            className="mt-2.5 w-full py-2.5 px-3 bg-gradient-to-r from-indigo-600 via-purple-600 to-emerald-500 hover:from-indigo-700 hover:to-emerald-600 text-white font-extrabold text-xs shadow-md shadow-indigo-500/20 hover:shadow-lg hover:shadow-indigo-500/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                        >
                            <i className="fas fa-wand-magic-sparkles text-xs animate-pulse text-amber-300" />
                            <span>Aprimorar Foto</span>
                        </button>
                    </div>

                    {/* Bottom Center Collapse Toggle Button with Discreet Soft Sound Wave */}
                    <button
                        type="button"
                        onClick={toggleUserCard}
                        title={isUserCardCollapsed ? "Expandir perfil" : "Recolher perfil"}
                        className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-[#f3e8ff] hover:bg-[#e9d5ff] text-[#9333ea] border border-[#e9d5ff] shadow-sm flex items-center justify-center transition-all z-20 cursor-pointer active:scale-95 group/collapse"
                    >
                        {/* Discreet soft sound-wave ripple effect (active only when collapsed) */}
                        {isUserCardCollapsed && (
                            <>
                                <span className="absolute inset-0 rounded-full border border-purple-500/50 bg-purple-400/20 animate-sidebar-wave pointer-events-none" style={{ animationDelay: '0s' }}></span>
                                <span className="absolute inset-0 rounded-full border border-purple-500/30 bg-purple-400/10 animate-sidebar-wave pointer-events-none" style={{ animationDelay: '1s' }}></span>
                            </>
                        )}
                        <i className={`fas fa-caret-${isUserCardCollapsed ? 'down' : 'up'} text-xs text-[#9333ea] transition-transform duration-300 group-hover/collapse:scale-110 relative z-10`} />
                    </button>
                </div>
            </div>

            {/* Collapsed Logo Placeholder */}
            {isCollapsed && (
                <div className="flex flex-col items-center pt-8 pb-4 animate-in fade-in zoom-in duration-500">
                    <AnimatedLogo />
                </div>
            )}

            <style>{`
                @keyframes dotAppear {
                    0%, 100% { opacity: 0.2; transform: scale(0.6); }
                    30%, 70% { opacity: 1; transform: scale(1); }
                }
                .animate-dot-small { animation: dotAppear 2.4s infinite; animation-delay: 0s; }
                .animate-dot-medium-small { animation: dotAppear 2.4s infinite; animation-delay: 0.3s; }
                .animate-dot-medium-large { animation: dotAppear 2.4s infinite; animation-delay: 0.6s; }
                .animate-dot-large { animation: dotAppear 2.4s infinite; animation-delay: 0.9s; }

                @keyframes sidebar-wave-anim {
                    0% { transform: scale(0.95); opacity: 0.65; }
                    50% { opacity: 0.3; }
                    100% { transform: scale(1.45); opacity: 0; }
                }
                .animate-sidebar-wave {
                    animation: sidebar-wave-anim 2s cubic-bezier(0.25, 0.46, 0.45, 0.94) infinite;
                }
            `}</style>

            <div className={`flex-1 overflow-y-auto overscroll-contain ${isCollapsed ? 'px-2' : 'px-4'} pt-6 space-y-1 custom-scrollbar`}>
                {menus && menus.length > 0 ? (
                    menus.map(menu => {
                        if (menu.type === 'group') {
                            if ((menu.label === 'Redes Sociais' || menu.url?.includes('redes-sociais')) && !isAdmin) return null;
                            const filteredChildren = (menu.children || []).filter(child => {
                                if (child.url?.includes('/admin/publicacoes') && !isAdmin) return false;
                                if (child.url?.includes('redes-sociais') && !isAdmin) return false;
                                if (child.label === 'Minhas Redes' && !isAdmin) return false;
                                if (!isEditora) return true;
                                if (menu.label === 'Ferramentas') {
                                    return child.label === 'LabHits' || child.url?.includes('/escritorio-virtual/notas');
                                }
                                if (menu.label === 'Financeiro') {
                                    return child.url?.includes('/editora/extrato') || child.label === 'Extrato';
                                }
                                if (child.url?.includes('/carteira') || child.label === 'Carteira Virtual') return false;
                                if (child.url?.includes('v=contratos') || child.label === 'Meus Contratos' || child.label === 'Contratos Avulsos') return false;
                                if (child.url?.includes('/kyc') || child.label?.includes('KYC')) return false;
                                if (child.url?.includes('/saques') || child.label === 'Solicitar Saque') return false;
                                if (child.url?.includes('/editora/extrato-licenciamentos') || child.label?.includes('Extrato de Licenciamento')) return false;
                                return true;
                            });
                            return (
                                <div className="mb-2" key={menu.id}>
                                    {!isCollapsed && (
                                        <div 
                                            onClick={() => toggleSection('group-' + menu.id)}
                                            className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-indigo-600 transition-colors cursor-pointer group select-none mt-4"
                                        >
                                            <span>{menu.label}</span>
                                            <i className={`fas fa-chevron-down text-[10px] transition-transform duration-300 ${expandedSection === 'group-' + menu.id ? 'rotate-180' : ''}`}></i>
                                        </div>
                                    )}
                                    <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isCollapsed || expandedSection === 'group-' + menu.id ? 'max-h-[1500px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                                        {filteredChildren.map(child => (
                                             <NavLink 
                                                 key={child.id}
                                                 href={child.url} 
                                                 active={isMenuUrlActive(child.url)} 
                                                 isCollapsed={isCollapsed} 
                                                 icon={!child.img_icon ? (child.icon || 'fas fa-link') : undefined}
                                                 imgIcon={child.img_icon}
                                                 fullLogo={child.img_full_logo}
                                                 logoClassName={
                                                     child.url?.includes('top-rimas')
                                                         ? 'h-[18px]'
                                                         : (child.url?.includes('hitmaker')
                                                             ? 'h-6'
                                                             : (child.url?.includes('sacadeiro') 
                                                                 ? 'h-[27.6px]' 
                                                                 : (child.url?.includes('liberafacil') 
                                                                     ? 'h-[25px]' 
                                                                     : undefined)))
                                                 }
                                                 imgClassName={
                                                     child.url?.includes('top-rimas')
                                                         ? 'h-[18px]'
                                                         : (child.url?.includes('sacadeiro') 
                                                             ? 'opacity-[0.3]' 
                                                             : undefined)
                                                 }
                                                 {...getMenuBadgeProps(child)}
                                                 onClick={child.url?.includes('openProfile') ? (e) => {
                                                     e.preventDefault();
                                                     window.dispatchEvent(new CustomEvent('openProfileModal'));
                                                 } : undefined}
                                             >
                                                 {child.label}
                                             </NavLink>
                                         ))}
                                        {isEditora && (menu.label?.toLowerCase().includes('espaço') || menu.label?.toLowerCase().includes('workspace')) && (
                                            <>
                                                {!filteredChildren.some(c => c.url?.includes('/editora/vincular-compositores')) && (
                                                    <NavLink 
                                                        href="/escritorio-virtual/editora/vincular-compositores" 
                                                        active={isMenuUrlActive('/escritorio-virtual/editora/vincular-compositores')} 
                                                        isCollapsed={isCollapsed} 
                                                        icon="fas fa-user-plus"
                                                    >
                                                        Vincular Compositores
                                                    </NavLink>
                                                )}
                                                {!filteredChildren.some(c => c.url?.includes('/editora/vincular-obras')) && (
                                                    <NavLink 
                                                        href="/escritorio-virtual/editora/vincular-obras" 
                                                        active={isMenuUrlActive('/escritorio-virtual/editora/vincular-obras')} 
                                                        isCollapsed={isCollapsed} 
                                                        icon="fas fa-music"
                                                    >
                                                        Vincular Obras
                                                    </NavLink>
                                                )}
                                            </>
                                        )}
                                        {isEditora && menu.label === 'Ferramentas' && !filteredChildren.some(c => c.url?.includes('/escritorio-virtual/notas') || c.label === 'LabHits') && (
                                            <NavLink 
                                                href="/escritorio-virtual/notas" 
                                                active={isMenuUrlActive('/escritorio-virtual/notas')} 
                                                isCollapsed={isCollapsed} 
                                                imgIcon="/images/icon-logo-labhits.svg"
                                                fullLogo="/images/logo-labhits.svg"
                                                badge={liveLabHitsUnreadCount > 0 ? liveLabHitsUnreadCount : null}
                                                badgeColor="red"
                                            >
                                                LabHits
                                            </NavLink>
                                        )}
                                        {menu.label === 'Ferramentas' && !isEditora && (
                                            <>
                                                {!menu.children?.some(c => c.url?.includes('detector-clipping')) && ['compositor', 'admin', 'super-admin'].includes(activeRole) && (
                                                    <NavLink 
                                                        href="/ferramentas/detector-clipping" 
                                                        active={isMenuUrlActive('/ferramentas/detector-clipping')} 
                                                        isCollapsed={isCollapsed} 
                                                        icon="fas fa-wave-square"
                                                    >
                                                        Detector de Clipping
                                                    </NavLink>
                                                )}
                                                {(isAdmin || activeRole === 'compositor') && (
                                                    <>
                                                        {!menu.children?.some(c => c.url?.includes('gravador-audio')) && (
                                                            <NavLink 
                                                                href="/ferramentas/gravador-audio" 
                                                                active={isMenuUrlActive('/ferramentas/gravador-audio')} 
                                                                isCollapsed={isCollapsed} 
                                                                icon="fas fa-microphone-lines"
                                                            >
                                                                Gravador de Áudio
                                                            </NavLink>
                                                        )}
                                                        {!menu.children?.some(c => c.url?.includes('formatar')) && (
                                                            <NavLink 
                                                                href="/ferramentas/formatar" 
                                                                active={isMenuUrlActive('/ferramentas/formatar') || isMenuUrlActive('/admin/ferramentas/formatar')} 
                                                                isCollapsed={isCollapsed} 
                                                                icon="fas fa-wand-magic-sparkles"
                                                            >
                                                                Formatar
                                                            </NavLink>
                                                        )}
                                                        {isAdmin && !menu.children?.some(c => c.url?.includes('mobile-nav')) && (
                                                            <NavLink 
                                                                href="/admin/mobile-nav" 
                                                                active={isMenuUrlActive('/admin/mobile-nav')} 
                                                                isCollapsed={isCollapsed} 
                                                                icon="fas fa-mobile-alt"
                                                            >
                                                                Barra Mobile
                                                            </NavLink>
                                                        )}
                                                    </>
                                                )}
                                            </>
                                        )}
                                        {menu.label === 'Financeiro' && (
                                            <>
                                                {isEditora && !filteredChildren.some(c => c.url?.includes('/editora/extrato')) && (
                                                    <NavLink 
                                                        href="/escritorio-virtual/editora/extratos" 
                                                        active={isMenuUrlActive('/escritorio-virtual/editora/extrato')} 
                                                        isCollapsed={isCollapsed} 
                                                        icon="fas fa-file-invoice-dollar"
                                                    >
                                                        Extrato
                                                    </NavLink>
                                                )}
                                                {!isEditora && (
                                                    <>
                                                        {isAdmin && !menu.children?.some(c => c.url?.includes('/admin/financeiro/faturas')) && (
                                                            <NavLink 
                                                                href="/admin/financeiro/faturas" 
                                                                active={isMenuUrlActive('/admin/financeiro/faturas')} 
                                                                isCollapsed={isCollapsed} 
                                                                icon="fas fa-file-invoice-dollar"
                                                            >
                                                                Faturas & Cobranças
                                                            </NavLink>
                                                        )}
                                                    </>
                                                )}
                                            </>
                                        )}
                                        {menu.label === 'Painel Administrativo' && (
                                            <>
                                                {isAdmin && !menu.children?.some(c => c.url?.includes('/admin/financeiro/faturas')) && (
                                                    <NavLink 
                                                        href="/admin/financeiro/faturas" 
                                                        active={isMenuUrlActive('/admin/financeiro/faturas')} 
                                                        isCollapsed={isCollapsed} 
                                                        icon="fas fa-file-invoice-dollar"
                                                    >
                                                        Faturas & Cobranças
                                                    </NavLink>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        } else {
                            if ((menu.label === 'Redes Sociais' || menu.url?.includes('/admin/publicacoes') || menu.url?.includes('redes-sociais')) && !isAdmin) return null;
                            return (
                                <div className="mb-2" key={menu.id}>
                                    <NavLink 
                                        href={menu.url} 
                                        active={isMenuUrlActive(menu.url)} 
                                        isCollapsed={isCollapsed} 
                                        icon={!menu.img_icon ? (menu.icon || 'fas fa-link') : undefined}
                                        imgIcon={menu.img_icon}
                                        fullLogo={menu.img_full_logo}
                                        logoClassName={
                                            menu.url?.includes('top-rimas')
                                                ? 'h-[18px]'
                                                : (menu.url?.includes('hitmaker')
                                                    ? 'h-6'
                                                    : (menu.url?.includes('sacadeiro') 
                                                        ? 'h-[27.6px]' 
                                                        : (menu.url?.includes('liberafacil') 
                                                            ? 'h-[25px]' 
                                                            : undefined)))
                                        }
                                        imgClassName={
                                            menu.url?.includes('top-rimas')
                                                ? 'h-[18px]'
                                                : (menu.url?.includes('sacadeiro') 
                                                    ? 'opacity-[0.3]' 
                                                    : undefined)
                                        }
                                        {...getMenuBadgeProps(menu)}
                                        onClick={menu.url?.includes('openProfile') ? (e) => {
                                            e.preventDefault();
                                            window.dispatchEvent(new CustomEvent('openProfileModal'));
                                        } : undefined}
                                    >
                                        {menu.label}
                                    </NavLink>
                                </div>
                            );
                        }
                    })
                ) : (
                    <>
                        {/* SECTION: WORKSPACE */}
                <div className="mb-2">
                    {!isCollapsed && (
                        <div 
                            onClick={() => toggleSection('workspace')}
                            className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-indigo-600 transition-colors cursor-pointer group select-none"
                        >
                            <span>Workspace</span>
                            <i className={`fas fa-chevron-down text-[10px] transition-transform duration-300 ${expandedSection === 'workspace' ? 'rotate-180' : ''}`}></i>
                        </div>
                    )}
                    
                    <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isCollapsed || expandedSection === 'workspace' ? 'max-h-[1500px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                        
                            {isPromoter ? (
                                <>
                                    <NavLink 
                                        href="/escritorio-virtual" 
                                        active={currentPath === '/escritorio-virtual' && (!currentUrl.includes('?') || currentUrl.includes('v=dashboard'))} 
                                        isCollapsed={isCollapsed} 
                                        userPhoto={isCollapsed ? user : null}
                                        icon={!isCollapsed ? "fas fa-th-large" : null}
                                        onClick={isCollapsed ? handlePhotoClick : null}
                                    >
                                        Painel Inicial
                                    </NavLink>

                                    <NavLink 
                                        href="/escritorio-virtual/aptidao-operacional" 
                                        active={currentPath === '/escritorio-virtual/aptidao-operacional'} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-tasks"
                                        badge={liveAptidao ? `${liveAptidao.overall_percentage}%` : (aptidao_operacional ? `${aptidao_operacional.overall_percentage}%` : null)}
                                        badgeColor={(liveAptidao?.overall_percentage ?? aptidao_operacional?.overall_percentage) >= 100 ? 'green' : 'red'}
                                    >
                                        Aptidão Operacional
                                    </NavLink>
    
                                    <NavLink 
                                        href="/escritorio-virtual?openProfile=1" 
                                        isCollapsed={isCollapsed} 
                                        icon="far fa-edit"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            window.dispatchEvent(new CustomEvent('openProfileModal'));
                                        }}
                                    >
                                        Editar Meu Perfil
                                    </NavLink>

                                    <NavLink 
                                        href="/escritorio-virtual/notificacoes" 
                                        active={currentPath === '/escritorio-virtual/notificacoes'} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-bell"
                                        badge={liveUnreadCount > 0 ? liveUnreadCount : null}
                                        badgeColor="red"
                                    >
                                        Notificações
                                    </NavLink>

                                    <NavLink 
                                        href="/escritorio-virtual/saques" 
                                        active={currentPath === '/escritorio-virtual/saques'} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-hand-holding-usd"
                                    >
                                        Solicitar Saque
                                    </NavLink>
    
                                    <NavLink href="/escritorio-virtual/aparencia" active={currentPath === '/escritorio-virtual/aparencia'} isCollapsed={isCollapsed} icon="fas fa-paint-brush">
                                        Identidade Artística
                                    </NavLink>
    
                                    <NavLink 
                                        href="/escritorio-virtual/kyc" 
                                        active={currentPath === '/escritorio-virtual/kyc'} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-user-shield"
                                    >
                                        KYC / Verificação
                                    </NavLink>

                                    <NavLink 
                                        href="/escritorio-virtual/campanhas" 
                                        active={currentPath.startsWith('/escritorio-virtual/campanhas')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-bullhorn"
                                    >
                                        Minhas Divulgações
                                    </NavLink>
                                </>
                            ) : (
                                <>
                                    <NavLink 
                                        href="/escritorio-virtual" 
                                        active={currentPath === '/escritorio-virtual' && (!currentUrl.includes('?') || currentUrl.includes('v=dashboard'))} 
                                        isCollapsed={isCollapsed} 
                                        userPhoto={isCollapsed ? user : null}
                                        icon={!isCollapsed ? "fas fa-th-large" : null}
                                        onClick={isCollapsed ? handlePhotoClick : null}
                                    >
                                        Painel Inicial
                                    </NavLink>

                                    <NavLink 
                                        href="/escritorio-virtual/aptidao-operacional" 
                                        active={currentPath === '/escritorio-virtual/aptidao-operacional'} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-tasks"
                                        badge={liveAptidao ? `${liveAptidao.overall_percentage}%` : (aptidao_operacional ? `${aptidao_operacional.overall_percentage}%` : null)}
                                        badgeColor={(liveAptidao?.overall_percentage ?? aptidao_operacional?.overall_percentage) >= 100 ? 'green' : 'red'}
                                    >
                                        Aptidão Operacional
                                    </NavLink>

                                    <NavLink 
                                        href="/escritorio-virtual?openProfile=1" 
                                        isCollapsed={isCollapsed} 
                                        icon="far fa-edit"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            window.dispatchEvent(new CustomEvent('openProfileModal'));
                                        }}
                                    >
                                        Editar Meu Perfil
                                    </NavLink>
    
                                    <NavLink 
                                        href="/escritorio-virtual/notificacoes" 
                                        active={currentPath === '/escritorio-virtual/notificacoes'} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-bell"
                                        badge={liveUnreadCount > 0 ? liveUnreadCount : null}
                                        badgeColor="red"
                                    >
                                        Notificações
                                    </NavLink>
    
                                    {!isEditora && (
                                        <NavLink href="/escritorio-virtual?v=contratos" active={currentUrl.includes('v=contratos')} isCollapsed={isCollapsed} icon="fas fa-file-signature">
                                            Contratos Avulsos
                                        </NavLink>
                                    )}
    
                                    <NavLink href="/escritorio-virtual/licenciamentos" active={currentPath.startsWith('/escritorio-virtual/licenciamentos')} isCollapsed={isCollapsed} icon="fas fa-unlock-alt">
                                        Minhas Licenças
                                    </NavLink>

                                    {isEditora && (
                                        <>
                                            <NavLink href="/escritorio-virtual/editora/vincular-compositores" active={currentPath.startsWith('/escritorio-virtual/editora/vincular-compositores')} isCollapsed={isCollapsed} icon="fas fa-user-plus">
                                                Vincular Compositores
                                            </NavLink>
                                            <NavLink href="/escritorio-virtual/editora/vincular-obras" active={currentPath.startsWith('/escritorio-virtual/editora/vincular-obras')} isCollapsed={isCollapsed} icon="fas fa-music">
                                                Vincular Obras
                                            </NavLink>
                                        </>
                                    )}

                                    {(activeRole === 'compositor' || isPromoter || isAdmin) && (
                                        <NavLink href="/escritorio-virtual/videos" active={currentPath.startsWith('/escritorio-virtual/videos')} isCollapsed={isCollapsed} icon="fas fa-video">
                                            Vídeos Hitmaker
                                        </NavLink>
                                    )}

                                    {!isRestricted && (
                                        <NavLink href="/escritorio-virtual?v=musicas" active={currentUrl.includes('v=musicas')} isCollapsed={isCollapsed} icon="fas fa-compact-disc">
                                            Minhas Músicas
                                        </NavLink>
                                    )}

                                    {canAccessVitrine && (
                                        <NavLink href="/escritorio-virtual/aparencia" active={currentPath === '/escritorio-virtual/aparencia'} isCollapsed={isCollapsed} icon="fas fa-paint-brush">
                                            Identidade Artística
                                        </NavLink>
                                    )}

                                    {['compositor', 'admin', 'super-admin', 'promoter', 'empresario', 'manager'].includes(activeRole) && (
                                        <NavLink 
                                            href="/escritorio-virtual/saques" 
                                            active={currentPath === '/escritorio-virtual/saques'} 
                                            isCollapsed={isCollapsed} 
                                            icon="fas fa-hand-holding-usd"
                                        >
                                            Solicitar Saque
                                        </NavLink>
                                    )}

                                    {activeRole === 'compositor' && (
                                        <NavLink 
                                            href="/escritorio-virtual/kyc" 
                                            active={currentPath === '/escritorio-virtual/kyc'} 
                                            isCollapsed={isCollapsed} 
                                            icon="fas fa-user-shield"
                                        >
                                            KYC / Verificação
                                        </NavLink>
                                    )}

                                    {activeRole === 'compositor' && (
                                        <NavLink 
                                            href="/escritorio-virtual/minhas-indicacoes" 
                                            active={currentPath.startsWith('/escritorio-virtual/minhas-indicacoes')} 
                                            isCollapsed={isCollapsed} 
                                            icon="fas fa-user-plus"
                                        >
                                            Minhas Indicações
                                        </NavLink>
                                    )}
                                    {(activeRole === 'compositor' || isPromoter || isAdmin) && (
                                        <NavLink 
                                            href="/escritorio-virtual/campanhas" 
                                            active={currentPath.startsWith('/escritorio-virtual/campanhas')} 
                                            isCollapsed={isCollapsed} 
                                            icon="fas fa-bullhorn"
                                        >
                                            Minhas Divulgações
                                        </NavLink>
                                    )}
                                </>
                            )}
                    </div>
                </div>

                {/* SECTION: FERRAMENTAS */}
                {(!isRestricted || isPromoter || isEditora) && (
                    <div className="mb-2">
                        {!isCollapsed && (
                            <div 
                                onClick={() => toggleSection('ferramentas')}
                                className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-indigo-600 transition-colors cursor-pointer group select-none mt-4"
                            >
                                <span>Ferramentas</span>
                                <i className={`fas fa-chevron-down text-[10px] transition-transform duration-300 ${expandedSection === 'ferramentas' ? 'rotate-180' : ''}`}></i>
                            </div>
                        )}
                        
                        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isCollapsed || expandedSection === 'ferramentas' ? 'max-h-[1500px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                            {/* Apps Group */}
                            {!isPromoter && !isEditora && (
                                <>
                                    <NavLink 
                                        href="https://hitmaker.compositor.top" 
                                        target="_blank"
                                        active={currentPath === '/hitmaker'} 
                                        isCollapsed={isCollapsed} 
                                        imgIcon="/images/icon-logo-hitmaker.svg"
                                        fullLogo="/images/logo-hitmaker-color.svg"
                                        logoClassName="h-6"
                                    >
                                        Hitmaker
                                    </NavLink>

                                    <NavLink 
                                        href="https://liberafacil.compositor.top" 
                                        target="_blank"
                                        active={currentPath.includes('liberafacil')} 
                                        isCollapsed={isCollapsed} 
                                        imgIcon="/images/icon-logo-liberafacil.svg"
                                        fullLogo="/images/logo-liberafacil.svg"
                                        logoClassName="h-[25px]"
                                    >
                                        LiberaFácil
                                    </NavLink>

                                    <NavLink 
                                        href="/escritorio-virtual/sacadeiro" 
                                        active={currentPath === '/escritorio-virtual/sacadeiro' || currentPath.includes('sacadeiro')} 
                                        isCollapsed={isCollapsed} 
                                        imgIcon="/images/sacadeiro/icon-logo-sacadeiro.svg"
                                        fullLogo="/images/sacadeiro/logo-sacadeiro.svg"
                                        imgClassName="opacity-[0.3]"
                                        logoClassName="h-[27.6px]"
                                    >
                                        Sacadeiro
                                    </NavLink>

                                    <NavLink 
                                        href="/escritorio-virtual/figuras-de-linguagem" 
                                        active={currentPath === '/escritorio-virtual/figuras-de-linguagem' || currentPath.includes('figuras-de-linguagem') || currentPath.includes('aprimorar')} 
                                        isCollapsed={isCollapsed} 
                                        imgIcon="/images/icon-simple-aprimorar.svg"
                                        fullLogo="/images/logo-aprimorar.svg"
                                    >
                                        Aprimorar
                                    </NavLink>
                                </>
                            )}

                            <NavLink 
                                href="/escritorio-virtual/notas" 
                                active={currentPath.startsWith('/escritorio-virtual/notas')} 
                                isCollapsed={isCollapsed} 
                                imgIcon="/images/icon-logo-labhits.svg"
                                fullLogo="/images/logo-labhits.svg"
                                badge={liveLabHitsUnreadCount > 0 ? liveLabHitsUnreadCount : null}
                                badgeColor="red"
                            >
                                LabHits
                            </NavLink>

                            <NavLink 
                                href="/ferramentas/top-rimas" 
                                active={currentPath === '/ferramentas/top-rimas' || currentPath.includes('top-rimas')} 
                                isCollapsed={isCollapsed} 
                                imgIcon="/images/ferramentas/icom-toprimas.svg"
                                fullLogo="/images/ferramentas/logo-toprimas.svg"
                                imgClassName="h-[18px]"
                                logoClassName="h-[18px]"
                            >
                                Top Rimas
                            </NavLink>

                            {(isAdmin || activeRole === 'compositor') && (
                                <NavLink 
                                    href="/ferramentas/formatar" 
                                    active={currentPath === '/ferramentas/formatar' || currentPath === '/admin/ferramentas/formatar'} 
                                    isCollapsed={isCollapsed} 
                                    icon="fas fa-wand-magic-sparkles"
                                >
                                    Formatar
                                </NavLink>
                            )}
                            {isAdmin && (
                                <NavLink 
                                    href="/admin/mobile-nav" 
                                    active={currentPath === '/admin/mobile-nav'} 
                                    isCollapsed={isCollapsed} 
                                    icon="fas fa-mobile-alt"
                                >
                                    Barra Mobile
                                </NavLink>
                            )}
                        </div>
                    </div>
                )}

                {/* SECTION: EDIÇÃO MUSICAL */}
                {(isAdmin || activeRole === 'compositor') && (
                    <div className="mb-2">
                        {!isCollapsed && (
                            <div 
                                onClick={() => toggleSection('edicao-musical')}
                                className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-indigo-600 transition-colors cursor-pointer group select-none mt-4"
                            >
                                <span className="flex items-center gap-1.5">
                                    <i className="fas fa-wave-square text-purple-500 text-[11px]"></i>
                                    <span>Edição & Análise</span>
                                </span>
                                <i className={`fas fa-chevron-down text-[10px] transition-transform duration-300 ${expandedSection === 'edicao-musical' ? 'rotate-180' : ''}`}></i>
                            </div>
                        )}
                        
                        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isCollapsed || expandedSection === 'edicao-musical' ? 'max-h-[1500px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                            <NavLink 
                                href="/ferramentas/detector-clipping" 
                                active={currentPath.includes('detector-clipping')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-wave-square"
                            >
                                Detector de Clipping
                            </NavLink>
                            {(isAdmin || activeRole === 'compositor') && (
                                <>
                                    <NavLink 
                                        href="/ferramentas/gerador-cifra" 
                                        active={currentPath.includes('gerador-cifra')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-guitar"
                                    >
                                        Gerador de Cifra
                                    </NavLink>
                                    <NavLink 
                                        href="/ferramentas/criador-melodias" 
                                        active={currentPath.includes('criador-melodias')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-music"
                                    >
                                        Criador de Melodias
                                    </NavLink>
                                    <NavLink 
                                        href="/ferramentas/separador-stems" 
                                        active={currentPath.includes('separador-stems')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-layer-group"
                                    >
                                        Separador de Stems
                                    </NavLink>
                                    <NavLink 
                                        href="/ferramentas/gravador-audio" 
                                        active={currentPath.includes('gravador-audio')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-microphone-lines"
                                    >
                                        Gravador de Áudio
                                    </NavLink>
                                    <NavLink 
                                        href="/ferramentas/analisador-musical" 
                                        active={currentPath.includes('analisador-musical')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-brain"
                                    >
                                        Analisador Musical IA
                                    </NavLink>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* SECTION: FINANCEIRO */}
                <div className="mb-2">
                        {!isCollapsed && (
                            <div 
                                onClick={() => toggleSection('financeiro')}
                                className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-indigo-600 transition-colors cursor-pointer group select-none mt-4"
                            >
                                <span>Financeiro</span>
                                <i className={`fas fa-chevron-down text-[10px] transition-transform duration-300 ${expandedSection === 'financeiro' ? 'rotate-180' : ''}`}></i>
                            </div>
                        )}
                        
                        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isCollapsed || expandedSection === 'financeiro' ? 'max-h-[1500px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                            {isEditora ? (
                                <NavLink 
                                    href="/escritorio-virtual/editora/extratos" 
                                    active={currentPath.startsWith('/escritorio-virtual/editora/extrato')} 
                                    isCollapsed={isCollapsed} 
                                    icon="fas fa-file-invoice-dollar"
                                >
                                    Extrato
                                </NavLink>
                            ) : (
                                <>
                                    <NavLink 
                                        href="/escritorio-virtual/extrato-financeiro" 
                                        active={currentPath === '/escritorio-virtual/extrato-financeiro' && !currentUrl.includes('tab=cobrancas')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-university"
                                    >
                                        Extrato Financeiro
                                    </NavLink>
                                    {!isPromoter && (
                                        <NavLink 
                                            href="/escritorio-virtual/extrato-financeiro?tab=cobrancas" 
                                            active={currentUrl.includes('tab=cobrancas')} 
                                            isCollapsed={isCollapsed} 
                                            icon="fas fa-file-invoice-dollar"
                                        >
                                            Cobranças Futuras
                                        </NavLink>
                                    )}
                                    {!isPromoter && (
                                        <NavLink href="/escritorio-virtual/extrato-creditos" active={currentPath === '/escritorio-virtual/extrato-creditos'} isCollapsed={isCollapsed} icon="fas fa-receipt">
                                            Extrato de Créditos
                                        </NavLink>
                                    )}
                                    
                                    {(activeRole === 'compositor' || isPromoter) && (
                                        <NavLink 
                                            href="/escritorio-virtual/saques" 
                                            active={currentPath === '/escritorio-virtual/saques'} 
                                            isCollapsed={isCollapsed} 
                                            icon="fas fa-hand-holding-usd"
                                        >
                                            Solicitar Saque
                                        </NavLink>
                                    )}
                                </>
                            )}

                            {!isRestricted && (
                                <>
                                    {(activeRole === 'admin' || activeRole === 'super-admin') && (
                                        <>
                                            <NavLink 
                                                href="/admin/financeiro/faturas" 
                                                active={currentPath.includes('/admin/financeiro/faturas')} 
                                                isCollapsed={isCollapsed} 
                                                icon="fas fa-file-invoice-dollar"
                                            >
                                                Faturas & Cobranças
                                            </NavLink>
                                            <NavLink 
                                                href="/admin/financeiro/efetivacao-licenciamentos" 
                                                active={currentPath.includes('/efetivacao-licenciamentos')} 
                                                isCollapsed={isCollapsed} 
                                                icon="fas fa-coins"
                                            >
                                                Efetivar Saldo
                                            </NavLink>
                                            <NavLink 
                                                href="/escritorio-virtual/configuracoes/regras-precos" 
                                                active={currentPath === '/escritorio-virtual/configuracoes/regras-precos'} 
                                                isCollapsed={isCollapsed} 
                                                icon="fas fa-tags"
                                            >
                                                Regras de Preços
                                            </NavLink>
                                        </>
                                    )}
                                </>
                            )}
                        </div>
                </div>

                {/* SECTION: PAINEL ADMINISTRATIVO */}
                {isAdmin && (
                    <div className="mb-2">
                        {!isCollapsed && (
                            <div 
                                onClick={() => toggleSection('administracao')}
                                className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-indigo-600 transition-colors cursor-pointer group select-none mt-4"
                            >
                                <span>Painel Administrativo</span>
                                <i className={`fas fa-chevron-down text-[10px] transition-transform duration-300 ${expandedSection === 'administracao' ? 'rotate-180' : ''}`}></i>
                            </div>
                        )}
                        
                        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isCollapsed || expandedSection === 'administracao' ? 'max-h-[1500px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                            <NavLink 
                                href="/admin/usuarios" 
                                active={currentPath.startsWith('/admin/usuarios')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-users"
                            >
                                Usuários
                            </NavLink>
                            
                            <NavLink 
                                href="/admin/menus" 
                                active={currentPath.startsWith('/admin/menus')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-list-ul"
                            >
                                Gestão de Menus
                            </NavLink>
                            <NavLink 
                                href="/admin/mobile-nav" 
                                active={currentPath.startsWith('/admin/mobile-nav')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-mobile-alt"
                            >
                                Barra Mobile
                            </NavLink>
                            <NavLink 
                                href="/admin/roles" 
                                active={currentPath.startsWith('/admin/roles')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-user-tag"
                            >
                                Papéis
                            </NavLink>
                            <NavLink 
                                href="/admin/platform-features" 
                                active={currentPath.startsWith('/admin/platform-features')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-cube"
                            >
                                Funcionalidades
                            </NavLink>
                            <NavLink 
                                href="/admin/musicas" 
                                active={currentPath.startsWith('/admin/musicas')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-music"
                            >
                                Músicas
                            </NavLink>
                            <NavLink 
                                href="/admin/curadoria" 
                                active={currentPath.startsWith('/admin/curadoria')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-check-double"
                                badge={liveCuratorshipCount > 0 ? liveCuratorshipCount : null}
                                badgeColor="green"
                            >
                                Curadoria
                            </NavLink>
                            {['admin', 'super-admin'].includes(activeRole) && (
                                <>
                                    <NavLink 
                                        href="/admin/kyc" 
                                        active={currentPath.startsWith('/admin/kyc')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-user-shield"
                                    >
                                        Validação KYC
                                    </NavLink>
                                    <NavLink 
                                        href="/admin/apo" 
                                        active={currentPath.startsWith('/admin/apo')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-clipboard-check"
                                    >
                                        Validação APO
                                    </NavLink>
                                    <NavLink 
                                        href="/admin/publicacoes" 
                                        active={currentPath.startsWith('/admin/publicacoes')} 
                                        isCollapsed={isCollapsed} 
                                        icon="fas fa-bullhorn"
                                    >
                                        Central de Publicações
                                    </NavLink>
                                </>
                            )}
                            <NavLink 
                                href="/admin/legal/dashboard" 
                                active={currentPath.startsWith('/admin/legal')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-gavel"
                            >
                                Termos & Contratos
                            </NavLink>
                            <NavLink 
                                href="/admin/financeiro/faturas" 
                                active={currentPath.includes('/admin/financeiro/faturas')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-file-invoice-dollar"
                            >
                                Faturas & Cobranças
                            </NavLink>
                            <NavLink 
                                href="/admin/financeiro/efetivacao-licenciamentos" 
                                active={currentPath.includes('/efetivacao-licenciamentos')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-coins"
                            >
                                Efetivar Saldo
                            </NavLink>
                            <NavLink 
                                href="/admin/financeiro/saques" 
                                active={currentPath.includes('/admin/financeiro/saques')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-hand-holding-usd"
                            >
                                Gerenciar Saques
                            </NavLink>
                            <NavLink 
                                href="/admin/financeiro/simulador-auditoria" 
                                active={currentPath.includes('/simulador-auditoria')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-chart-line"
                            >
                                Simulador & Auditoria
                            </NavLink>
                            <NavLink 
                                href="/admin/controladoria" 
                                active={currentPath.startsWith('/admin/controladoria')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-chart-pie"
                            >
                                Controladoria Financeira
                            </NavLink>
                            <NavLink 
                                href="/admin/financial/ledger" 
                                active={currentPath.includes('/financial/ledger')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-money-check-alt"
                            >
                                Extrato da Plataforma
                            </NavLink>
                            <NavLink 
                                href="/admin/acessos" 
                                active={currentPath.startsWith('/admin/acessos')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-user-clock"
                            >
                                Controle de Acessos
                            </NavLink>
                            <NavLink 
                                href="/admin/auditoria" 
                                active={currentPath === '/admin/auditoria'} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-shield-alt"
                            >
                                Auditoria Global
                            </NavLink>
                            <NavLink 
                                href="/admin/auditoria/forense" 
                                active={currentPath === '/admin/auditoria/forense'} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-fingerprint"
                            >
                                Perícia de Documentos
                            </NavLink>
                            <NavLink 
                                href="/admin/settings" 
                                active={currentPath === '/admin/settings'} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-cogs"
                            >
                                Parâmetros Globais
                            </NavLink>
                            <NavLink 
                                href="/admin/setting-groups" 
                                active={currentPath.startsWith('/admin/setting-groups')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-folder-tree"
                            >
                                Grupos de Parâmetros
                            </NavLink>
                            <NavLink 
                                href="/admin/financial/rules" 
                                active={currentPath.startsWith('/admin/financial/rules')} 
                                isCollapsed={isCollapsed} 
                                icon="fas fa-sitemap"
                            >
                                Regras da Plataforma
                            </NavLink>
                        </div>
                    </div>
                )}

                </>
                )}

                {/* FOOTER ACTIONS: Instalar Escritório, Comprar Créditos & Sair */}
                <div className="pt-4 pb-6 mt-6 border-t border-slate-50 space-y-1">
                    {canInstall && (
                        <Tooltip text="Instalar Escritório Virtual" enabled={isCollapsed}>
                            <div 
                                onClick={() => window.dispatchEvent(new CustomEvent('openPwaInstallEscritorioModal'))} 
                                className={`relative flex items-center gap-3 w-full ${isCollapsed ? 'px-0' : 'px-4'} py-3 rounded-xl transition-all duration-200 text-purple-600 hover:bg-purple-50 font-bold cursor-pointer hover:-translate-y-0.5 group ${isCollapsed ? 'justify-center' : ''}`}
                            >
                                <div className="relative flex items-center justify-center">
                                    <i className={`fas fa-mobile-screen-button ${isCollapsed ? 'text-xl' : 'text-lg'} w-5 text-center flex items-center justify-center text-purple-600 animate-pulse`}></i>
                                    {isCollapsed && (
                                        <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-500 ring-1 ring-white"></span>
                                        </span>
                                    )}
                                </div>
                                {!isCollapsed && (
                                    <span className="flex items-center gap-2">
                                        <span>Instalar Escritório</span>
                                        <span className="relative inline-flex items-center">
                                            <span className="text-[9px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-md font-black uppercase">App</span>
                                            <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                                                <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-500 ring-1 ring-white"></span>
                                            </span>
                                        </span>
                                    </span>
                                )}
                            </div>
                        </Tooltip>
                    )}

                    <Tooltip text="Comprar Créditos" enabled={isCollapsed}>
                        <div 
                            onClick={() => window.dispatchEvent(new CustomEvent('openToolCreditsModal'))} 
                            className={`relative flex items-center gap-3 w-full ${isCollapsed ? 'px-0' : 'px-4'} py-3 rounded-xl transition-all duration-200 text-amber-500 hover:bg-amber-50 font-bold cursor-pointer hover:-translate-y-0.5 group ${isCollapsed ? 'justify-center' : ''}`}
                        >
                            <i className={`fas fa-coins ${isCollapsed ? 'text-xl' : 'text-lg'} w-5 text-center flex items-center justify-center`}></i>
                            {!isCollapsed && (
                                <span>Comprar Créditos</span>
                            )}
                        </div>
                    </Tooltip>

                    <Tooltip text="Sair do Sistema" enabled={isCollapsed}>
                        <button 
                            onClick={handleLogout}
                            className={`relative flex items-center gap-3 w-full ${isCollapsed ? 'px-0' : 'px-4'} py-3 rounded-xl transition-all duration-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 font-bold group ${isCollapsed ? 'justify-center' : ''}`}
                        >
                            <i className={`fas fa-sign-out-alt ${isCollapsed ? 'text-xl' : 'text-lg'} transition-transform group-hover:translate-x-1`}></i>
                            {!isCollapsed && (
                                <span>Sair do Sistema</span>
                            )}
                        </button>
                    </Tooltip>
                </div>
            </div>
        </aside>

        {/* Modal de Detalhamento do Plano Assinado */}
        <PlanDetailsModal
            isOpen={isPlanModalOpen}
            onClose={() => setIsPlanModalOpen(false)}
            plan={modalPlan || subscribedPlan}
        />
    </>
    );
}
