import React from 'react';
import { Link, usePage } from '@inertiajs/react';

export default function BottomNav() {
    const { auth, mobileNav } = usePage().props;
    const activeRole = auth?.activeRole || 'compositor';
    const isAdmin = activeRole === 'admin' || activeRole === 'super-admin';

    const isActive = (path) => {
        if (!path) return false;
        if (path === '/escritorio-virtual') {
            return window.location.pathname === path && (window.location.search === '' || window.location.search === '?v=dashboard');
        }
        return window.location.pathname.includes(path) || (path.includes('?') && window.location.search.includes(path.split('?')[1]));
    };

    const handleActionClick = (actionName) => {
        if (!actionName) return;
        if (actionName === 'openCreditModal' || actionName === 'openToolCreditsModal') {
            window.dispatchEvent(new CustomEvent('openToolCreditsModal'));
        } else if (actionName === 'openRoleSwitchModal') {
            window.dispatchEvent(new CustomEvent('openRoleSwitchModal'));
        } else if (actionName === 'openSupportModal') {
            window.dispatchEvent(new CustomEvent('openSupportModal'));
        } else if (actionName === 'openNotifications') {
            window.dispatchEvent(new CustomEvent('openNotifications'));
        } else {
            window.dispatchEvent(new CustomEvent(actionName));
        }
    };

    // Fallbacks padrão caso não haja mobileNav configurado
    const defaultNavItems = [
        { name: 'Início', icon: 'fas fa-th-large', href: '/escritorio-virtual', is_special: false },
        { name: 'Contratos', icon: 'fas fa-file-signature', href: '/escritorio-virtual?v=contratos', is_special: false },
        { name: 'Créditos', icon: 'fas fa-coins', action: 'openToolCreditsModal', is_special: true },
        { name: 'Vídeos', icon: 'fas fa-video', href: '/escritorio-virtual/videos', is_special: false },
        { name: 'Notas', icon: 'fas fa-sticky-note', href: '/escritorio-virtual/notas', is_special: false },
    ];

    const adminDefaultNavItems = [
        { name: 'Músicas', icon: 'fas fa-music', href: '/admin/musicas', is_special: false },
        { name: 'Usuários', icon: 'fas fa-users', href: '/admin/usuarios', is_special: false },
        { name: 'KYC', icon: 'fas fa-user-shield', href: '/admin/kyc', is_special: true },
        { name: 'Saques', icon: 'fas fa-hand-holding-usd', href: '/admin/financeiro/saques', is_special: false },
        { name: 'Auditoria', icon: 'fas fa-chart-line', href: '/admin/financeiro/simulador-auditoria', is_special: false },
    ];

    const navItems = (Array.isArray(mobileNav) && mobileNav.length > 0)
        ? mobileNav
        : (isAdmin ? adminDefaultNavItems : defaultNavItems);

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-white/85 backdrop-blur-xl border-t border-slate-100 px-2 pb-safe-area-inset-bottom">
            <div className="flex justify-around items-end h-16 max-w-lg mx-auto">
                {navItems.map((item, index) => {
                    const active = item.href ? isActive(item.href) : false;
                    const isSpecial = Boolean(item.is_special || item.isSpecial);
                    
                    const Content = (
                        <div className={`flex flex-col items-center justify-center w-full py-2 transition-all ${active ? 'text-indigo-600 font-bold' : 'text-slate-400'}`}>
                            {isSpecial ? (
                                <div className={`absolute -top-[54px] text-white w-[62px] h-[62px] rounded-full flex items-center justify-center shadow-2xl border-4 border-white active:scale-95 transition-transform z-10 ${isAdmin ? 'bg-indigo-600 shadow-indigo-600/60' : 'bg-amber-500 shadow-amber-500/60'}`}>
                                    <i className={`${item.icon} text-2xl`}></i>
                                </div>
                            ) : (
                                <>
                                    <div className={`text-lg mb-0.5 transition-transform ${active ? 'scale-110' : ''}`}>
                                        <i className={item.icon}></i>
                                    </div>
                                    <span className="text-[9px] font-bold tracking-tight uppercase truncate max-w-[64px] text-center">{item.name}</span>
                                </>
                            )}
                            {active && !isSpecial && (
                                <div className="absolute top-0 w-8 h-1 bg-indigo-600 rounded-b-full shadow-[0_4px_12px_rgba(79,70,229,0.3)]"></div>
                            )}
                        </div>
                    );

                    if (item.action || item.onClick) {
                        return (
                            <button 
                                key={index} 
                                type="button"
                                onClick={() => item.onClick ? item.onClick() : handleActionClick(item.action)} 
                                className="relative flex-1 flex flex-col items-center focus:outline-none"
                            >
                                {Content}
                            </button>
                        );
                    }

                    return (
                        <Link 
                            key={index} 
                            href={item.href || '#'} 
                            className="relative flex-1 flex flex-col items-center focus:outline-none"
                        >
                            {Content}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
