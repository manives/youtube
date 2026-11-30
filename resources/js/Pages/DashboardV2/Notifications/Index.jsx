import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, Link } from '@inertiajs/react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Swal from 'sweetalert2';
import WebPushSettingsCard from '@/Components/WebPushSettingsCard';


const CATEGORIES = [
    { name: 'Caixa de Entrada', icon: 'fas fa-inbox', color: 'text-slate-500', bg: 'bg-slate-50' },
    { name: 'Sistema', icon: 'fas fa-cog', color: 'text-blue-500', bg: 'bg-blue-50' },
    { name: 'Financeiro', icon: 'fas fa-wallet', color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { name: 'Contratos', icon: 'fas fa-file-contract', color: 'text-amber-500', bg: 'bg-amber-50' },
    { name: 'Segurança', icon: 'fas fa-shield-alt', color: 'text-rose-500', bg: 'bg-rose-50' },
];

const PRIORITY_COLORS = {
    critical: 'bg-rose-500',
    high: 'bg-orange-500',
    medium: 'bg-blue-500',
    low: 'bg-slate-400',
};

const ROLE_CONFIG = {
    'compositor': { label: 'Compositor', class: 'bg-blue-50 text-blue-600 border-blue-100' },
    'artista': { label: 'Artista', class: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
    'responsavel': { label: 'Responsável', class: 'bg-amber-50 text-amber-600 border-amber-100' },
    'pagador': { label: 'Pagador', class: 'bg-purple-50 text-purple-600 border-purple-100' },
};

export default function Index({ auth, notifications, filters, stats }) {
    const activeRole = auth.activeRole || 'compositor';
    const isAdmin = activeRole === 'admin' || activeRole === 'super-admin';
    const [activeCategory, setActiveCategory] = useState(filters.category || 'Caixa de Entrada');
    const [filterStatus, setFilterStatus] = useState(filters.status || 'all');
    const [selectedRole, setSelectedRole] = useState(filters.role || 'all');
    const [selectedIds, setSelectedIds] = useState([]);

    // Limpar seleção ao mudar de página ou filtro e marcar lidas automaticamente
    useEffect(() => {
        setSelectedIds([]);

        // Marcar notificações como lidas automaticamente ao serem visualizadas na lista
        const unreadIds = notifications.data
            .filter(n => !n.is_read)
            .map(n => n.id);

        if (unreadIds.length > 0 && filterStatus !== 'trashed') {
            router.post(route('notifications.bulk-read'), { ids: unreadIds }, { preserveScroll: true, preserveState: true });
        }
    }, [notifications.data, filterStatus]);

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(notifications.data.map(n => n.id));
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelection = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(item => item !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleFilter = (category, status = filterStatus) => {
        setActiveCategory(category);
        setFilterStatus(status);
        
        router.get(route('notifications.index'), { 
            category: category === 'Caixa de Entrada' ? null : category,
            status: status === 'all' ? null : status,
            role: selectedRole === 'all' ? null : selectedRole
        }, { preserveState: true, preserveScroll: true });
    };

    const handleRoleFilter = (role) => {
        setSelectedRole(role);
        
        router.get(route('notifications.index'), { 
            category: activeCategory === 'Caixa de Entrada' ? null : activeCategory,
            status: filterStatus === 'all' ? null : filterStatus,
            role: role === 'all' ? null : role
        }, { preserveState: true, preserveScroll: true });
    };

    const markAsRead = (id) => {
        router.post(route('notifications.mark-as-read', id), {}, { preserveScroll: true });
    };

    const archive = (id) => {
        router.post(route('notifications.archive', id), {}, { preserveScroll: true });
    };

    const restore = (id) => {
        router.post(route('notifications.restore', id), {}, { preserveScroll: true });
    };

    const markAllRead = () => {
        router.post(route('notifications.mark-all-as-read'), {}, { preserveScroll: true });
    };

    const bulkMarkAsRead = () => {
        if (selectedIds.length === 0) return;
        router.post(route('notifications.bulk-read'), { ids: selectedIds }, { preserveScroll: true, onSuccess: () => setSelectedIds([]) });
    };

    const bulkArchive = () => {
        if (selectedIds.length === 0) return;
        router.post(route('notifications.bulk-archive'), { ids: selectedIds }, { preserveScroll: true, onSuccess: () => setSelectedIds([]) });
    };

    const bulkRestore = () => {
        if (selectedIds.length === 0) return;
        router.post(route('notifications.bulk-restore'), { ids: selectedIds }, { preserveScroll: true, onSuccess: () => setSelectedIds([]) });
    };

    const restoreAll = () => {
        router.post(route('notifications.restore-all'), {}, { preserveScroll: true });
    };

    const bulkDestroy = () => {
        if (selectedIds.length === 0) return;
        Swal.fire({
            title: 'Excluir selecionadas?',
            text: `Tem certeza que deseja excluir as ${selectedIds.length} notificações selecionadas?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            customClass: {
                popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                title: 'font-black text-slate-900',
                htmlContainer: 'text-slate-500 font-medium',
                confirmButton: 'bg-rose-600 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:bg-rose-700 transition-all',
                cancelButton: 'bg-slate-100 text-slate-600 px-6 py-3 rounded-xl font-bold text-sm hover:bg-slate-200 transition-all ml-3'
            },
            buttonsStyling: false
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('notifications.bulk-destroy'), { ids: selectedIds }, { preserveScroll: true, onSuccess: () => setSelectedIds([]) });
            }
        });
    };

    const emptyTrash = () => {
        Swal.fire({
            title: 'Esvaziar Lixeira?',
            text: 'Tem certeza que deseja esvaziar a lixeira permanentemente? Esta ação é irreversível.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, esvaziar!',
            cancelButtonText: 'Cancelar',
            customClass: {
                popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                title: 'font-black text-slate-900',
                htmlContainer: 'text-slate-500 font-medium',
                confirmButton: 'bg-rose-600 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:bg-rose-700 transition-all',
                cancelButton: 'bg-slate-100 text-slate-600 px-6 py-3 rounded-xl font-bold text-sm hover:bg-slate-200 transition-all ml-3'
            },
            buttonsStyling: false
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('notifications.empty-trash'), {}, { preserveScroll: true });
            }
        });
    };

    return (
        <AuthenticatedLayout user={auth.user} header="Central de Notificações">
            <Head title="Notificações" />
                        

            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 pb-20">
                
                {/* Sidebar Lateral */}
                <div className="w-full lg:w-72 flex-shrink-0 space-y-6">
                    <div className="bg-white rounded-[32px] p-4 border border-slate-100 shadow-sm">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4 mb-4">Filtros Inteligentes</p>
                        <nav className="space-y-1">
                            {CATEGORIES.map((cat) => {
                                const categoryStat = stats.by_category.find(s => s.category === cat.name);
                                
                                // Lógica especial para o item "Não lidas" no menu lateral
                                const isUnreadFilter = cat.name === 'Não lidas';
                                const totalCount = isUnreadFilter 
                                    ? stats.unread_total 
                                    : (cat.name === 'Caixa de Entrada' ? stats.all_total : (categoryStat?.total || 0));
                                
                                const unreadCount = isUnreadFilter 
                                    ? stats.unread_total 
                                    : (cat.name === 'Caixa de Entrada' ? stats.unread_total : (categoryStat?.unread || 0));
                                
                                const hasUnread = unreadCount > 0;

                                return (
                                    <button
                                        key={cat.name}
                                        onClick={() => {
                                            if (isUnreadFilter) {
                                                handleFilter('Caixa de Entrada', 'unread');
                                            } else {
                                                handleFilter(cat.name, 'all');
                                            }
                                        }}
                                        className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
                                            (isUnreadFilter && filterStatus === 'unread') || (!isUnreadFilter && activeCategory === cat.name && filterStatus !== 'unread')
                                                ? 'bg-slate-900 text-white shadow-lg shadow-slate-200' 
                                                : 'hover:bg-slate-50 text-slate-600'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                                                ((isUnreadFilter && filterStatus === 'unread') || (!isUnreadFilter && activeCategory === cat.name && filterStatus !== 'unread')) ? 'bg-white/10 text-white' : `${cat.bg} ${cat.color}`
                                            }`}>
                                                <i className={cat.icon}></i>
                                            </div>
                                            <span className="text-[13px] font-bold">{cat.name}</span>
                                        </div>
                                        {totalCount > 0 && (
                                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                                                ((isUnreadFilter && filterStatus === 'unread') || (!isUnreadFilter && activeCategory === cat.name && filterStatus !== 'unread'))
                                                    ? 'bg-white text-slate-900' 
                                                    : (isUnreadFilter || hasUnread ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-500')
                                            }`}>
                                                {totalCount}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Card de Configuração e Preferências Web Push */}
                    <WebPushSettingsCard />
                </div>


                <div className="flex-1 space-y-6">
                    {isAdmin && (
                        <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h4 className="text-[13px] font-black text-slate-800 uppercase tracking-widest mb-1 flex items-center gap-2">
                                    <i className="fas fa-filter text-indigo-500"></i>
                                    Filtro de Perfil (Administrativo)
                                </h4>
                                <p className="text-xs text-slate-400 font-semibold">Como administrador, você pode filtrar e auditar as notificações por perfil específico.</p>
                            </div>
                            <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                                <Link
                                    href="/admin/notificacoes/broadcast"
                                    className="px-4 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-slate-900 hover:from-indigo-700 hover:to-black text-white text-[11px] font-black uppercase tracking-wider shadow-md shadow-indigo-500/20 transition-all flex items-center gap-2 whitespace-nowrap"
                                >
                                    <i className="fas fa-tower-broadcast text-emerald-400" />
                                    <span>Transmitir em Massa</span>
                                </Link>

                                <div className="relative min-w-[180px]">
                                    <select 
                                        value={selectedRole}
                                        onChange={(e) => handleRoleFilter(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3.5 pr-10 text-[11px] font-black uppercase tracking-widest text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm appearance-none cursor-pointer"
                                    >
                                        <option value="all">⚡ Todos os Perfis</option>
                                        <option value="compositor">🎵 Compositor</option>
                                        <option value="cantor">🎙️ Cantor / Artista</option>
                                        <option value="produtor-musical">🎹 Produtor Musical</option>
                                        <option value="empresario">💼 Empresário</option>
                                        <option value="promoter">📢 Promoter</option>
                                        <option value="system">⚙️ Sistema (Global)</option>
                                    </select>

                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                        <i className="fas fa-chevron-down text-xs"></i>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}


                    {/* Header de Ações */}
                    <div className="flex items-center justify-between px-2 flex-wrap gap-4">
                        <div className="flex items-center gap-2 flex-wrap">
                            {/* Checkbox Select All */}
                            {notifications.data.length > 0 && (
                                <div className="flex items-center mr-2 h-9">
                                    <input 
                                        type="checkbox" 
                                        className="w-[18px] h-[18px] rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 transition-all cursor-pointer"
                                        checked={selectedIds.length === notifications.data.length && notifications.data.length > 0}
                                        onChange={handleSelectAll}
                                        title="Selecionar todos desta página"
                                    />
                                </div>
                            )}

                            <button 
                                onClick={() => handleFilter(activeCategory, 'all')}
                                className={`text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all flex items-center gap-2 ${
                                    filterStatus === 'all' ? 'bg-white text-slate-900 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'
                                }`}
                            >
                                <i className="fas fa-layer-group"></i>
                                Todas ({stats.all_total || 0})
                            </button>
                            <button 
                                onClick={() => handleFilter(activeCategory, 'unread')}
                                className={`text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all flex items-center gap-2 ${
                                    filterStatus === 'unread' ? 'bg-white text-slate-900 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'
                                }`}
                            >
                                <i className="fas fa-envelope"></i>
                                Não lidas ({stats.unread_total || 0})
                            </button>
                            <button 
                                onClick={() => handleFilter(activeCategory, 'read')}
                                className={`text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all flex items-center gap-2 ${
                                    filterStatus === 'read' ? 'bg-white text-slate-900 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'
                                }`}
                            >
                                <i className="fas fa-check-double"></i>
                                Lidas ({stats.read_total || 0})
                            </button>
                            <button 
                                onClick={() => handleFilter(activeCategory, 'archived')}
                                className={`text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all flex items-center gap-2 ${
                                    filterStatus === 'archived' ? 'bg-white text-slate-900 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'
                                }`}
                            >
                                <i className="fas fa-archive"></i>
                                Arquivadas ({stats.archived_total || 0})
                            </button>
                            <button 
                                onClick={() => handleFilter(activeCategory, 'trashed')}
                                className={`text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all ${
                                    filterStatus === 'trashed' ? 'bg-rose-50 text-rose-600 shadow-sm border border-rose-100' : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50/50'
                                }`}
                            >
                                <i className="fas fa-trash-alt mr-1"></i> Lixeira ({stats.trashed_total || 0})
                            </button>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Ações em Massa ou Ações Globais */}
                            {selectedIds.length > 0 ? (
                                <div className="flex items-center gap-2 bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-100 animate-in fade-in zoom-in duration-300">
                                    <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest mr-2">
                                        {selectedIds.length} selecionados
                                    </span>
                                    
                                    {filterStatus !== 'trashed' ? (
                                        <>
                                            <button onClick={bulkMarkAsRead} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all shadow-sm" title="Marcar selecionadas como lidas">
                                                <i className="fas fa-check-double"></i>
                                            </button>
                                            <button onClick={bulkArchive} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white text-amber-600 hover:bg-amber-600 hover:text-white transition-all shadow-sm" title="Arquivar selecionadas">
                                                <i className="fas fa-archive"></i>
                                            </button>
                                        </>
                                    ) : (
                                        <button onClick={bulkRestore} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all shadow-sm" title="Restaurar selecionadas">
                                            <i className="fas fa-trash-restore"></i>
                                        </button>
                                    )}
                                    <button onClick={bulkDestroy} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white text-rose-600 hover:bg-rose-600 hover:text-white transition-all shadow-sm" title="Excluir selecionadas">
                                        <i className="fas fa-trash-alt"></i>
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {filterStatus === 'trashed' && stats.trashed_total > 0 && (
                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={restoreAll}
                                                className="text-[11px] font-black text-emerald-600 hover:text-emerald-700 uppercase tracking-widest flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-emerald-50 transition-all"
                                            >
                                                <i className="fas fa-trash-restore"></i>
                                                Restaurar Tudo
                                            </button>
                                            <button 
                                                onClick={emptyTrash}
                                                className="text-[11px] font-black text-rose-600 hover:text-rose-700 uppercase tracking-widest flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-rose-50 transition-all"
                                            >
                                                <i className="fas fa-dumpster-fire"></i>
                                                Esvaziar Lixeira
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    {/* Lista de Notificações */}
                    <div className="space-y-4">
                        {notifications.data.length > 0 ? (
                            notifications.data.map((notification) => {
                                const catInfo = CATEGORIES.find(c => c.name === notification.category) || CATEGORIES[0];
                                const isSelected = selectedIds.includes(notification.id);
                                
                                return (
                                    <div 
                                        key={notification.id}
                                        className={`group relative bg-white rounded-[32px] p-5 border transition-all duration-500 hover:shadow-xl hover:shadow-slate-100 flex flex-col md:flex-row gap-4 items-start ${
                                            isSelected ? 'border-indigo-300 ring-2 ring-indigo-50 bg-indigo-50/10' : notification.is_read ? 'border-slate-50 opacity-80' : 'border-slate-100 shadow-sm'
                                        }`}
                                    >
                                        {/* Status Indicator (Barra lateral) */}
                                        <div className={`absolute left-0 top-1/4 bottom-1/4 w-1 rounded-r-full transition-all ${
                                            notification.is_read && !isSelected ? 'bg-transparent' : PRIORITY_COLORS[notification.priority]
                                        }`}></div>

                                        {/* Custom Checkbox (Icon Container) */}
                                        <button 
                                            onClick={() => toggleSelection(notification.id)}
                                            className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform duration-500 cursor-pointer outline-none group-hover:scale-110 ${
                                                notification.is_read 
                                                    ? 'bg-slate-50 text-slate-400' 
                                                    : `${catInfo.bg} ${catInfo.color}`
                                            }`}
                                            title={isSelected ? "Desmarcar" : "Selecionar"}
                                        >
                                            <i className={`text-2xl transition-all duration-300 ${isSelected ? 'fas fa-check' : catInfo.icon}`}></i>
                                        </button>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-lg border ${
                                                    notification.is_read ? 'border-slate-100 text-slate-400' : `${catInfo.bg} ${catInfo.color} border-current`
                                                }`}>
                                                    {notification.category}
                                                </span>
                                                {notification.role_slug && ROLE_CONFIG[notification.role_slug] && (
                                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-lg border ${ROLE_CONFIG[notification.role_slug].class}`}>
                                                        {ROLE_CONFIG[notification.role_slug].label}
                                                    </span>
                                                )}
                                                <span className="text-[10px] text-slate-400 font-bold">
                                                    • {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true, locale: ptBR })}
                                                </span>
                                                {!notification.is_read && (
                                                    <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span>
                                                )}
                                            </div>

                                            <h3 className={`text-base font-black tracking-tight mb-1 ${notification.is_read ? 'text-slate-500' : 'text-slate-800'}`}>
                                                {notification.title}
                                            </h3>
                                            
                                            <p className={`text-[13px] leading-relaxed ${notification.is_read ? 'text-slate-400' : 'text-slate-500 font-medium'}`}>
                                                {notification.message}
                                            </p>

                                            {/* Action Buttons (Inline) - Ocultos na Lixeira */}
                                            {filterStatus !== 'trashed' && notification.action_data && (
                                                <div className="mt-4 flex flex-wrap gap-2">
                                                    {(notification.action_data.buttons || []).map((btn, idx) => (
                                                        <Link
                                                            key={idx}
                                                            href={btn.url}
                                                            className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
                                                                btn.primary 
                                                                    ? 'bg-slate-900 text-white hover:bg-black shadow-lg shadow-slate-200' 
                                                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                            }`}
                                                        >
                                                            {btn.label}
                                                        </Link>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* Utility Actions (Right side) */}
                                        {filterStatus !== 'trashed' ? (
                                            <div className="flex items-center gap-1 md:self-center">
                                                {!notification.is_read && (
                                                    <button 
                                                        onClick={() => markAsRead(notification.id)}
                                                        className="w-10 h-10 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
                                                        title="Marcar como lida"
                                                    >
                                                        <i className="fas fa-check"></i>
                                                    </button>
                                                )}
                                                <button 
                                                    onClick={() => archive(notification.id)}
                                                    className="w-10 h-10 rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-all"
                                                    title="Arquivar"
                                                >
                                                    <i className="fas fa-archive"></i>
                                                </button>
                                                <button 
                                                    onClick={() => router.delete(route('notifications.destroy', notification.id))}
                                                    className="w-10 h-10 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                                                    title="Excluir"
                                                >
                                                    <i className="fas fa-trash-alt"></i>
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-1 md:self-center">
                                                <button 
                                                    onClick={() => restore(notification.id)}
                                                    className="w-10 h-10 rounded-xl text-emerald-500 hover:text-white hover:bg-emerald-500 transition-all shadow-sm"
                                                    title="Restaurar para a Caixa de Entrada"
                                                >
                                                    <i className="fas fa-trash-restore"></i>
                                                </button>
                                                <button 
                                                    onClick={() => router.delete(route('notifications.destroy', notification.id))}
                                                    className="w-10 h-10 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                                                    title="Excluir permanentemente"
                                                >
                                                    <i className="fas fa-trash-alt"></i>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <div className="bg-white rounded-[40px] p-20 border border-slate-100 border-dashed flex flex-col items-center text-center">
                                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 mb-6">
                                    <i className="fas fa-bell-slash fa-3x"></i>
                                </div>
                                <h3 className="text-xl font-black text-slate-800 mb-2">Nada por aqui!</h3>
                                <p className="text-slate-400 font-medium max-w-sm">
                                    {filterStatus === 'unread' 
                                        ? "Você não possui nenhuma notificação não lida no momento." 
                                        : "Sua caixa de entrada está limpa. Novas atividades aparecerão aqui."}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Paginação */}
                    {notifications.links.length > 3 && (
                        <div className="flex justify-center mt-10">
                            <div className="flex flex-wrap items-center justify-center gap-2 bg-white p-2 rounded-2xl border border-slate-100 shadow-sm">
                                {notifications.links.map((link, idx) => {
                                    // Identificar botões Anterior/Próximo pelo label do Laravel
                                    const isPrevious = link.label.includes('Previous') || link.label.includes('Anterior') || link.label.includes('&laquo;');
                                    const isNext = link.label.includes('Next') || link.label.includes('Próximo') || link.label.includes('&raquo;');
                                    
                                    let content;
                                    if (isPrevious) {
                                        content = <><i className="fas fa-chevron-left mr-2"></i> Anterior</>;
                                    } else if (isNext) {
                                        content = <>Próximo <i className="fas fa-chevron-right ml-2"></i></>;
                                    } else {
                                        content = <span dangerouslySetInnerHTML={{ __html: link.label }} />;
                                    }

                                    return (
                                        <Link
                                            key={idx}
                                            href={link.url || '#'}
                                            className={`h-10 min-w-[40px] px-3 flex items-center justify-center rounded-xl text-xs font-black transition-all ${
                                                link.active 
                                                    ? 'bg-slate-900 text-white shadow-md' 
                                                    : link.url 
                                                        ? 'text-slate-500 hover:bg-slate-50 hover:text-slate-900' 
                                                        : 'text-slate-200 cursor-not-allowed hidden md:flex'
                                            }`}
                                        >
                                            {content}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
