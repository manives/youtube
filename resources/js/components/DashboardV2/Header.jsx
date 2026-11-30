import React from 'react';
import { usePage } from '@inertiajs/react';
import UserBalance from './UserBalance';
import NotificationDropdown from './NotificationDropdown';
import FullAnimatedLogo from './FullAnimatedLogo';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import UserProfileImage from '@/components/Common/UserProfileImage';

export default function Header({ user, title, isCollapsed, onToggleSidebar, onOpenMobileMenu }) {
    const { stats } = usePage().props;
    const { canInstall } = usePwaInstall('escritorio');

    return (
        <header className="sticky top-0 z-[60] flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm transition-all h-[64px] sm:h-[75px]">
            {/* Left: Hamburger Mobile */}
            <div className="flex items-center">
                <button 
                    onClick={onOpenMobileMenu}
                    className="lg:hidden mr-2 sm:mr-4 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer active:scale-95"
                    aria-label="Abrir menu"
                >
                    <i className="fas fa-bars text-lg sm:text-xl"></i>
                </button>
            </div>

            {/* Center: Logo on Mobile (hidden on desktop where Sidebar is visible) */}
            <div className="flex-1 flex items-center justify-center lg:justify-start lg:ml-[25px]">
                <div className="block lg:hidden">
                    <FullAnimatedLogo className="h-6 sm:h-7 w-auto text-slate-900" />
                </div>
            </div>
            
            {/* Right: Install PWA + Credits/Coins + Notifications */}
            <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                {canInstall && (
                    <button
                        type="button"
                        onClick={() => window.dispatchEvent(new CustomEvent('openPwaInstallEscritorioModal'))}
                        className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200/80 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 group"
                        title="Instalar Escritório Virtual no dispositivo"
                    >
                        <i className="fas fa-download text-purple-600 text-xs animate-bounce"></i>
                        <span className="hidden sm:inline">Instalar Escritório</span>
                        {/* Ponto pulsante chamando a atenção para o download como na Vitrine Virtual */}
                        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 pointer-events-none">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-pink-500 ring-2 ring-white"></span>
                        </span>
                    </button>
                )}
                <UserBalance />
                <NotificationDropdown />

                {/* Foto de Perfil do Usuário Logado */}
                {user && (
                    <button
                        type="button"
                        onClick={() => window.dispatchEvent(new CustomEvent('openProfileModal'))}
                        className="flex items-center shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-2 border-indigo-500/50 shadow-md shadow-indigo-500/10 hover:border-indigo-600 transition-all hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
                        title={user.nome_artistico || user.name || 'Meu Perfil'}
                        aria-label="Abrir Perfil"
                    >
                        <UserProfileImage
                            user={user}
                            className="w-full h-full object-cover"
                        />
                    </button>
                )}
            </div>
        </header>
    );
}
