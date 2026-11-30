import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, usePage, router } from '@inertiajs/react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import axios from 'axios';

const CATEGORY_ICONS = {
    'Sistema': { icon: 'fas fa-cog', color: 'text-blue-500', bg: 'bg-blue-50' },
    'Financeiro': { icon: 'fas fa-wallet', color: 'text-emerald-500', bg: 'bg-emerald-50' },
    'Contratos': { icon: 'fas fa-file-contract', color: 'text-amber-500', bg: 'bg-amber-50' },
    'Segurança': { icon: 'fas fa-shield-alt', color: 'text-rose-500', bg: 'bg-rose-50' },
    'Alertas': { icon: 'fas fa-bell', color: 'text-purple-500', bg: 'bg-purple-50' },
    'LabHits': { icon: 'fas fa-book-open', color: 'text-indigo-600', bg: 'bg-indigo-50' },
    'Anotações': { icon: 'fas fa-pen-nib', color: 'text-amber-500', bg: 'bg-amber-50' },
    'Comemoração': { icon: 'fas fa-birthday-cake', color: 'text-pink-500', bg: 'bg-pink-50' },
    'default': { icon: 'fas fa-bell', color: 'text-slate-400', bg: 'bg-slate-50' }
};

const ROLE_CONFIG = {
    'compositor': { label: 'Compositor', class: 'bg-blue-50 text-blue-600 border-blue-100' },
    'artista': { label: 'Artista', class: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
    'responsavel': { label: 'Responsável', class: 'bg-amber-50 text-amber-600 border-amber-100' },
    'pagador': { label: 'Pagador', class: 'bg-purple-50 text-purple-600 border-purple-100' },
};

export default function NotificationDropdown() {
    const { notifications_unread_count } = usePage().props;
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(notifications_unread_count || 0);
    const [loading, setLoading] = useState(false);
    const dropdownRef = useRef(null);
    const modalRef = useRef(null);

    const emitUnreadCount = (count) => {
        window.dispatchEvent(new CustomEvent('notificationsRead', { detail: { count } }));
    };

    const markAllAsReadSilent = async () => {
        try {
            await axios.post(route('notifications.mark-all-as-read'));
            setUnreadCount(0);
            emitUnreadCount(0);
        } catch (error) {
            // Silencioso — não bloquear a abertura do dropdown
        }
    };

    const fetchLatest = async (isBackground = false) => {
        if (!isBackground) setLoading(true);
        try {
            const response = await axios.get(route('notifications.latest'));
            setNotifications(response.data.notifications);

            setUnreadCount(prev => {
                const newCount = response.data.unread_count;
                // Se estiver rodando em background e o número de notificações aumentou, recarrega a página atual silenciosamente
                if (isBackground && newCount > prev) {
                    router.reload({ preserveScroll: true, preserveState: true });
                }
                return newCount;
            });
        } catch (error) {
            console.error("Erro ao carregar notificações:", error);
        } finally {
            if (!isBackground) setLoading(false);
        }
    };

    // Sincronizar com props do Inertia caso haja navegação real
    useEffect(() => {
        setUnreadCount(notifications_unread_count);
    }, [notifications_unread_count]);

    // Polling a cada 15 segundos para buscar novidades (notificações assíncronas)
    useEffect(() => {
        const interval = setInterval(() => {
            fetchLatest(true);
        }, 15000);

        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (isOpen) {
            fetchLatest();
            // Marcar todas como lidas ao abrir o painel de notificações
            markAllAsReadSilent();
        }
    }, [isOpen]);

    // Fechar ao clicar fora (considerando dropdown e modal portaled)
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                dropdownRef.current && 
                !dropdownRef.current.contains(event.target) &&
                (!modalRef.current || !modalRef.current.contains(event.target))
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, []);

    // Escutar evento de abertura pelo BottomNav ou outros elementos
    useEffect(() => {
        const handleOpenNotifications = () => {
            setIsOpen(prev => !prev);
        };
        window.addEventListener('openNotifications', handleOpenNotifications);
        return () => window.removeEventListener('openNotifications', handleOpenNotifications);
    }, []);

    const markAsRead = (id) => {
        router.post(route('notifications.mark-as-read', id), {}, {
            preserveScroll: true,
            onSuccess: () => {
                fetchLatest(true);
                emitUnreadCount(Math.max(0, unreadCount - 1));
            }
        });
    };

    const renderDropdownContent = () => (
        <>
            {/* Header */}
            <div className="px-6 py-4 sm:py-5 border-b border-slate-50 flex items-center justify-between bg-slate-50/50 shrink-0">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Notificações</h3>
                <div className="flex items-center gap-3">
                    {unreadCount > 0 && (
                        <Link 
                            href={route('notifications.index', { status: 'unread' })}
                            onClick={() => setIsOpen(false)}
                            className="text-[10px] font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-widest"
                        >
                            Ver não lidas
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="sm:hidden w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
                        title="Fechar notificações"
                        aria-label="Fechar notificações"
                    >
                        <i className="fas fa-times text-xs"></i>
                    </button>
                </div>
            </div>

            {/* List */}
            <div className="max-h-[380px] sm:max-h-[400px] overflow-y-auto custom-scrollbar flex-1">
                {loading ? (
                    <div className="p-10 flex flex-col items-center gap-3">
                        <i className="fas fa-circle-notch fa-spin text-2xl text-indigo-500"></i>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Carregando...</span>
                    </div>
                ) : notifications.length > 0 ? (
                    <div className="divide-y divide-slate-50">
                        {notifications.map((n) => {
                            const cat = CATEGORY_ICONS[n.category] || CATEGORY_ICONS['default'];
                            return (
                                <div 
                                    key={n.id} 
                                    onClick={() => {
                                        if (n.action_url) {
                                            setIsOpen(false);
                                            if (!n.is_read) markAsRead(n.id);
                                            router.visit(n.action_url);
                                        }
                                    }}
                                    className={`p-4 hover:bg-slate-50 transition-colors flex gap-4 relative group ${n.action_url ? 'cursor-pointer' : ''} ${!n.is_read ? 'bg-indigo-50/30' : ''}`}
                                >
                                    <div className={`relative w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cat.bg} ${cat.color}`}>
                                        <i className={`${cat.icon} text-lg`}></i>
                                        {!n.is_read && (
                                            <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)] border-2 border-white"></div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-0.5">
                                            <span className="text-[10px] text-slate-400 font-bold">
                                                {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: ptBR })}
                                            </span>
                                            {!n.is_read && (
                                                <button 
                                                    onClick={(e) => { e.preventDefault(); markAsRead(n.id); }}
                                                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white"
                                                    title="Marcar como lida"
                                                >
                                                    <i className="fas fa-check text-[10px]"></i>
                                                </button>
                                            )}
                                        </div>
                                        <h4 className={`text-[13px] font-black flex items-center gap-2 ${!n.is_read ? 'text-slate-900' : 'text-slate-500'}`}>
                                            <span className="truncate flex-1">{n.title}</span>
                                            {n.role_slug && ROLE_CONFIG[n.role_slug] && (
                                                <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-[8px] font-black uppercase border ${ROLE_CONFIG[n.role_slug].class}`}>
                                                    {ROLE_CONFIG[n.role_slug].label}
                                                </span>
                                            )}
                                        </h4>
                                        <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                                            {n.message}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="p-12 flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 mb-4">
                            <i className="fas fa-bell-slash text-2xl"></i>
                        </div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Sem novas notificações</p>
                    </div>
                )}
            </div>

            {/* Footer */}
            <Link 
                href={route('notifications.index')}
                onClick={() => setIsOpen(false)}
                className="block w-full py-3.5 sm:py-4 bg-slate-50 text-center text-[11px] font-black text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all uppercase tracking-widest border-t border-slate-100 shrink-0"
            >
                Ver todas as notificações
            </Link>
        </>
    );

    return (
        <div className="relative" ref={dropdownRef}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`relative w-10 h-10 flex items-center justify-center rounded-full transition-all duration-300 ${
                    isOpen ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                }`}
                aria-label="Abrir notificações"
            >
                <i className={`${isOpen ? 'fas' : 'far'} fa-bell text-xl`}></i>
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-black rounded-full border-2 border-white flex items-center justify-center animate-in zoom-in duration-300">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Backdrop e Modal exclusivos para Mobile via Portal (garante ficar acima de todos os elementos e sem clipping) */}
            {isOpen && typeof document !== 'undefined' && createPortal(
                <div className="sm:hidden">
                    {/* Backdrop somente no mobile */}
                    <div 
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[99990] animate-in fade-in duration-200"
                        onClick={() => setIsOpen(false)}
                    />
                    {/* Modal com margem esquerda e direita idênticas (16px / left-4 right-4) e z-index absoluto no topo */}
                    <div 
                        ref={modalRef}
                        className="fixed top-[70px] left-4 right-4 max-w-md mx-auto z-[99995] bg-white rounded-[28px] shadow-[0_20px_60px_rgba(0,0,0,0.25)] border border-slate-100 overflow-hidden flex flex-col max-h-[calc(100vh-90px)] animate-in fade-in slide-in-from-top-2 duration-300"
                    >
                        {renderDropdownContent()}
                    </div>
                </div>,
                document.body
            )}

            {/* Dropdown padrão para Desktop (sm e superior) */}
            {isOpen && (
                <div className="hidden sm:block absolute right-0 mt-3 w-[380px] bg-white rounded-[32px] shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300 z-[100]">
                    {renderDropdownContent()}
                </div>
            )}
        </div>
    );
}
