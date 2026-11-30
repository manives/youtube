import React from 'react';
import { Link } from '@inertiajs/react';
import Tooltip from './Tooltip';
import UserProfileImage from '@/Components/Common/UserProfileImage';

export default function NavLink({ 
    active = false, 
    isCollapsed = false, 
    className = '', 
    children, 
    icon, 
    imgIcon, 
    fullLogo, 
    userPhoto, 
    onClick, 
    imgClassName = '', 
    logoClassName = '',
    native = false, 
    badge = null,
    badgeColor = 'red', // 'red' | 'green' | 'indigo' | 'slate'
    ...props 
}) {
    const handleClick = (e) => {
        if (onClick) {
            e.preventDefault();
            onClick(e);
        }
    };

    const Tag = native ? 'a' : Link;

    const getBadgeStyle = () => {
        switch (badgeColor) {
            case 'green':
                return 'bg-emerald-500 text-white border-emerald-400';
            case 'indigo':
                return 'bg-indigo-600 text-white border-indigo-500';
            case 'slate':
                return 'bg-slate-200 text-slate-700 border-slate-300';
            case 'red':
            default:
                return 'bg-rose-500 text-white border-rose-400';
        }
    };

    const defaultPy = isCollapsed ? 'py-1.5' : 'py-3';
    const hasCustomPy = className && className.includes('py-');

    const linkContent = (
        <Tag
            {...props}
            onClick={handleClick}
            className={
                'flex items-center gap-3 ' + (isCollapsed ? 'px-0 w-full' : 'px-4') + ' rounded-xl transition-all duration-200 group relative ' +
                (active
                    ? (userPhoto && isCollapsed ? '' : 'bg-indigo-600/10 text-indigo-700 font-semibold')
                    : 'text-slate-600 hover:bg-indigo-600/10 hover:text-indigo-700 font-medium') +
                ' ' + (isCollapsed ? 'justify-center mx-1' : 'mx-2') +
                ' ' + (hasCustomPy ? '' : defaultPy) +
                ' ' + className
            }
        >
            {/* Ícone ou Foto do Usuário com Badge em modo Collapsed */}
            {(userPhoto || imgIcon || icon) && (
                <div className={`relative flex ${isCollapsed ? 'w-10 h-10' : (imgIcon ? 'h-6 w-auto min-w-[24px] shrink-0' : 'w-6 h-6 shrink-0')} justify-center items-center transition-all`}>
                    {userPhoto ? (
                        <div className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-all ${active ? 'border-indigo-600' : 'border-white'} shadow-md hover:scale-105 active:scale-95`}>
                            <UserProfileImage 
                                user={userPhoto && typeof userPhoto === 'object' ? userPhoto : undefined} 
                                src={typeof userPhoto === 'string' ? userPhoto : undefined} 
                                className="w-full h-full object-cover" 
                                sizes="40px" 
                                alt="User" 
                            />
                        </div>
                    ) : imgIcon ? (
                        <img 
                            src={imgIcon} 
                            className={`${isCollapsed ? (imgClassName?.includes('h-') ? 'max-w-[38px] w-auto object-contain' : 'h-6 max-w-[38px] w-auto object-contain') : (imgClassName?.includes('h-') ? 'w-auto max-w-none' : 'h-6 w-auto max-w-none')} transition-all grayscale group-hover:opacity-100 group-hover:grayscale-0 group-hover:brightness-100 ${active ? 'grayscale-0 opacity-100 brightness-100' : ''} ${imgClassName || 'opacity-70'}`} 
                            alt="Icon" 
                        />
                    ) : (
                        <i className={`${icon} ${active ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'} ${isCollapsed ? 'text-xl' : 'text-lg'} transition-colors duration-200`}></i>
                    )}

                    {/* Badge Overlay no modo Collapsed */}
                    {isCollapsed && badge !== null && badge !== undefined && String(badge) !== '0' && (
                        <span className={`absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 text-[9px] font-black rounded-full flex items-center justify-center shadow-xs border ${getBadgeStyle()}`}>
                            {badge}
                        </span>
                    )}
                </div>
            )}

            {/* Texto ou Logo Completo + Badge no modo Expandido */}
            {!isCollapsed && (
                <div className="flex-1 flex items-center justify-between h-full min-w-0">
                    {fullLogo ? (
                        <img src={fullLogo} className={`w-auto object-contain transition-all ${logoClassName || 'h-6'}`} alt="Logo" />
                    ) : (
                        <span className="leading-none truncate mr-2">{children}</span>
                    )}

                    {/* Badge no modo Expandido */}
                    {badge !== null && badge !== undefined && String(badge) !== '0' && (
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black shadow-xs border ${getBadgeStyle()}`}>
                            {badge}
                        </span>
                    )}
                </div>
            )}
        </Tag>
    );

    return (
        <Tooltip text={children} enabled={isCollapsed}>
            {linkContent}
        </Tooltip>
    );
}
