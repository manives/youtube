import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { usePage, router } from '@inertiajs/react';
import ModalHeader from '@/components/ModalHeader';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Search, 
    X, 
    Shield, 
    Music, 
    Users, 
    TrendingUp, 
    Briefcase, 
    Ticket,
    Check
} from 'lucide-react';

const ROLE_CONFIG = {
    // Carreira Artística
    'compositor': { icon: 'fas fa-pen-nib', color: 'indigo', category: 'artistico' },
    'cantor': { icon: 'fas fa-microphone-alt', color: 'rose', category: 'artistico' },
    'produtor-musical': { icon: 'fas fa-sliders-h', color: 'emerald', category: 'artistico' },
    'melodista': { icon: 'fas fa-music', color: 'blue', category: 'artistico' },
    'letrista': { icon: 'fas fa-file-alt', color: 'cyan', category: 'artistico' },
    'arranjador': { icon: 'fas fa-layer-group', color: 'violet', category: 'artistico' },
    'tecnico-som': { icon: 'fas fa-headset', color: 'slate', category: 'artistico' },
    'tecnico-de-som': { icon: 'fas fa-headset', color: 'slate', category: 'artistico' },
    'musico-estudio': { icon: 'fas fa-guitar', color: 'orange', category: 'artistico' },
    'musico-de-estudio': { icon: 'fas fa-guitar', color: 'orange', category: 'artistico' },
    'assistente-producao-musical': { icon: 'fas fa-headphones', color: 'teal', category: 'artistico' },
    'consultor-musical': { icon: 'fas fa-comment-dots', color: 'sky', category: 'artistico' },
    'analista-direitos-autorais': { icon: 'fas fa-scale-balanced', color: 'indigo', category: 'artistico' },
    
    // Gestão & Negócios
    'editora': { icon: 'fas fa-building', color: 'indigo', category: 'gestao' },
    'empresario': { icon: 'fas fa-user-tie', color: 'amber', category: 'gestao' },
    'manager': { icon: 'fas fa-briefcase', color: 'blue', category: 'gestao' },
    'promoter': { icon: 'fas fa-bullhorn', color: 'blue', category: 'gestao' },
    'vendedor-musical': { icon: 'fas fa-shopping-cart', color: 'emerald', category: 'gestao' },
    'marketeiro-musical': { icon: 'fas fa-bullhorn', color: 'pink', category: 'gestao' },
    'captador-leads': { icon: 'fas fa-filter', color: 'indigo', category: 'gestao' },
    'captador-de-leads': { icon: 'fas fa-filter', color: 'indigo', category: 'gestao' },
    'coordenador-projetos-musicais': { icon: 'fas fa-project-diagram', color: 'purple', category: 'gestao' },
    'coordenador-de-projetos-musicais': { icon: 'fas fa-project-diagram', color: 'purple', category: 'gestao' },
    
    // Administração
    'admin': { icon: 'fas fa-user-shield', color: 'slate', category: 'admin' },
    'super-admin': { icon: 'fas fa-crown', color: 'purple', category: 'admin' },
    'gerente': { icon: 'fas fa-user-cog', color: 'slate', category: 'admin' },
    'editor': { icon: 'fas fa-edit', color: 'slate', category: 'admin' },
    'viewer': { icon: 'fas fa-eye', color: 'slate', category: 'admin' },
    'visualizador': { icon: 'fas fa-eye', color: 'slate', category: 'admin' },
    'operacional': { icon: 'fas fa-tools', color: 'orange', category: 'admin' },
    
    // Sistema de Rifas
    'admin-rifas': { icon: 'fas fa-ticket-alt', color: 'amber', category: 'rifas' },
    'administrador-de-rifas': { icon: 'fas fa-ticket-alt', color: 'amber', category: 'rifas' },
    'organizador-rifas': { icon: 'fas fa-calendar-alt', color: 'amber', category: 'rifas' },
    'organizador-de-rifas': { icon: 'fas fa-calendar-alt', color: 'amber', category: 'rifas' },
    'coordenador-rifas': { icon: 'fas fa-users-cog', color: 'amber', category: 'rifas' },
    'coordenador-de-rifas': { icon: 'fas fa-users-cog', color: 'amber', category: 'rifas' },
    'viewer-rifas': { icon: 'fas fa-search-dollar', color: 'amber', category: 'rifas' },
    'visualizador-de-rifas': { icon: 'fas fa-search-dollar', color: 'amber', category: 'rifas' },
    'guieiro': { icon: 'fas fa-map-signs', color: 'amber', category: 'rifas' },
    
    'user': { icon: 'fas fa-user', color: 'slate', category: 'outros' }
};

const CATEGORIES = {
    'artistico': { label: 'Carreira Artística', icon: Music, color: 'text-indigo-500' },
    'gestao': { label: 'Gestão & Negócios', icon: TrendingUp, color: 'text-emerald-500' },
    'rifas': { label: 'Sistema de Rifas', icon: Ticket, color: 'text-amber-500' },
    'admin': { label: 'Administração', icon: Shield, color: 'text-slate-500' },
    'outros': { label: 'Outros', icon: Users, color: 'text-slate-400' }
};

export default function RoleSwitchModal() {
    const { auth } = usePage().props;
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [processing, setProcessing] = useState(null);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const searchInputRef = useRef(null);
    const cardRefs = useRef([]);

    const activeRole = auth.activeRole || 'compositor';
    const availableRoles = auth.availableRoles || [];

    useEffect(() => {
        const handleOpen = () => {
            setIsOpen(true);
            setSearchQuery('');
            setSelectedIndex(-1);
        };
        window.addEventListener('openRoleSwitchModal', handleOpen);
        return () => window.removeEventListener('openRoleSwitchModal', handleOpen);
    }, []);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 150); // slight delay to allow framer-motion to render the modal
        } else {
            setSelectedIndex(-1);
        }
    }, [isOpen]);

    // Global escape listener when modal is open
    useEffect(() => {
        if (!isOpen) return;
        const handleGlobalKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, [isOpen]);

    const filteredAndGroupedRoles = useMemo(() => {
        const filtered = availableRoles.filter(role => 
            role.name.toLowerCase().includes(searchQuery.toLowerCase())
        );

        return filtered.reduce((acc, role) => {
            const config = ROLE_CONFIG[role.slug] || ROLE_CONFIG['user'];
            const category = config.category || 'outros';
            if (!acc[category]) acc[category] = [];
            acc[category].push(role);
            return acc;
        }, {});
    }, [availableRoles, searchQuery]);

    // Flat list of visible roles in the exact display order
    const flatVisibleRoles = useMemo(() => {
        const list = [];
        Object.keys(CATEGORIES).forEach(catKey => {
            const roles = filteredAndGroupedRoles[catKey];
            if (roles && roles.length > 0) {
                roles.forEach(role => list.push(role));
            }
        });
        return list;
    }, [filteredAndGroupedRoles]);

    // Index mapping for fast lookup
    const roleIndexMap = useMemo(() => {
        const map = new Map();
        flatVisibleRoles.forEach((role, idx) => {
            map.set(`${role.id}-${role.slug}`, idx);
        });
        return map;
    }, [flatVisibleRoles]);

    // Reset selection when search query changes
    useEffect(() => {
        setSelectedIndex(-1);
    }, [searchQuery]);

    // Scroll into view & focus whenever selectedIndex updates
    useEffect(() => {
        if (selectedIndex >= 0 && cardRefs.current[selectedIndex]) {
            cardRefs.current[selectedIndex].focus();
            cardRefs.current[selectedIndex].scrollIntoView({
                block: 'nearest',
                inline: 'nearest',
                behavior: 'smooth'
            });
        }
    }, [selectedIndex]);

    const handleSwitch = (roleSlug) => {
        if (roleSlug === activeRole || processing) return;

        setProcessing(roleSlug);
        router.post(route('profile.switch-role'), { role: roleSlug }, {
            onSuccess: () => {
                setIsOpen(false);
                setProcessing(null);
            },
            onError: () => setProcessing(null)
        });
    };

    // 2D Spatial Arrow Key Navigation between cards
    const navigateFrom = (currentIndex, direction) => {
        if (flatVisibleRoles.length === 0) return;
        if (currentIndex < 0) {
            if (direction === 'down' || direction === 'right') {
                setSelectedIndex(0);
            }
            return;
        }

        const currentEl = cardRefs.current[currentIndex];
        if (!currentEl) return;

        const currentRect = currentEl.getBoundingClientRect();
        const currentCenter = {
            x: currentRect.left + currentRect.width / 2,
            y: currentRect.top + currentRect.height / 2
        };

        let bestIndex = -1;
        let bestScore = Infinity;

        cardRefs.current.forEach((el, index) => {
            if (!el || index === currentIndex) return;
            const rect = el.getBoundingClientRect();
            const center = {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2
            };

            const dx = center.x - currentCenter.x;
            const dy = center.y - currentCenter.y;

            if (direction === 'down') {
                if (dy > 12) {
                    const score = dy + Math.abs(dx) * 2;
                    if (score < bestScore) {
                        bestScore = score;
                        bestIndex = index;
                    }
                }
            } else if (direction === 'up') {
                if (dy < -12) {
                    const score = Math.abs(dy) + Math.abs(dx) * 2;
                    if (score < bestScore) {
                        bestScore = score;
                        bestIndex = index;
                    }
                }
            } else if (direction === 'right') {
                if (dx > 12) {
                    const score = dx + Math.abs(dy) * 3;
                    if (score < bestScore) {
                        bestScore = score;
                        bestIndex = index;
                    }
                }
            } else if (direction === 'left') {
                if (dx < -12) {
                    const score = Math.abs(dx) + Math.abs(dy) * 3;
                    if (score < bestScore) {
                        bestScore = score;
                        bestIndex = index;
                    }
                }
            }
        });

        if (bestIndex !== -1) {
            setSelectedIndex(bestIndex);
        } else {
            if (direction === 'right') {
                if (currentIndex < flatVisibleRoles.length - 1) {
                    setSelectedIndex(currentIndex + 1);
                }
            } else if (direction === 'left') {
                if (currentIndex > 0) {
                    setSelectedIndex(currentIndex - 1);
                } else if (currentIndex === 0) {
                    setSelectedIndex(-1);
                    searchInputRef.current?.focus();
                }
            } else if (direction === 'up') {
                setSelectedIndex(-1);
                searchInputRef.current?.focus();
            } else if (direction === 'down') {
                if (currentIndex < flatVisibleRoles.length - 1) {
                    setSelectedIndex(currentIndex + 1);
                }
            }
        }
    };

    const handleSearchKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (flatVisibleRoles.length > 0) {
                setSelectedIndex(0);
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (flatVisibleRoles.length > 0) {
                const targetRole = selectedIndex >= 0 ? flatVisibleRoles[selectedIndex] : flatVisibleRoles[0];
                if (targetRole) {
                    handleSwitch(targetRole.slug);
                }
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setIsOpen(false);
        }
    };

    const handleCardKeyDown = (e, index, role) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            navigateFrom(index, 'down');
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            navigateFrom(index, 'up');
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            navigateFrom(index, 'right');
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            navigateFrom(index, 'left');
        } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSwitch(role.slug);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setIsOpen(false);
        } else if (e.key === 'Backspace' || (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) {
            // Typing while focused on a card returns focus to search bar
            if (searchInputRef.current) {
                searchInputRef.current.focus();
                if (e.key !== 'Backspace') {
                    setSearchQuery(prev => prev + e.key);
                } else {
                    setSearchQuery(prev => prev.slice(0, -1));
                }
                setSelectedIndex(-1);
            }
        }
    };

    if (typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[2500] flex items-center justify-center p-4 sm:p-6">
                    {/* Backdrop */}
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsOpen(false)}
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
                    />

                    {/* Modal Content */}
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-4xl bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
                    >
                        <ModalHeader
                            title="Alternar Perfil"
                            subtitle="Identidades Disponíveis"
                            icon="fas fa-exchange-alt"
                            onClose={() => setIsOpen(false)}
                            roundedTop="rounded-t-[40px]"
                        />

                        {/* Search Bar */}
                        {availableRoles.length > 6 && (
                            <div className="px-8 py-3 bg-slate-50/50 border-b border-slate-100 shrink-0">
                                <div className="relative group">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                                    <input 
                                        ref={searchInputRef}
                                        type="text"
                                        placeholder="Pesquisar perfil..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onKeyDown={handleSearchKeyDown}
                                        className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-600 focus:ring-2 focus:ring-indigo-500/10 placeholder:text-slate-300 transition-all"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Content Area - Scrollable */}
                        <div className="flex-1 overflow-y-auto p-8 space-y-10 no-scrollbar">
                            {Object.entries(CATEGORIES).map(([key, category]) => {
                                const rolesInCategory = filteredAndGroupedRoles[key];
                                if (!rolesInCategory || rolesInCategory.length === 0) return null;

                                const CategoryIcon = category.icon;

                                return (
                                    <div key={key} className="space-y-4">
                                        <div className="flex items-center gap-3 px-2">
                                            <CategoryIcon className={`w-4 h-4 ${category.color}`} />
                                            <h3 className="text-[14px] font-black uppercase tracking-[0.2em] text-slate-400">{category.label}</h3>
                                            <div className="flex-1 h-[1px] bg-slate-50 ml-2"></div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {rolesInCategory.map((role) => {
                                                const config = ROLE_CONFIG[role.slug] || ROLE_CONFIG['user'];
                                                const isActive = activeRole === role.slug;
                                                const isProcessing = processing === role.slug;
                                                const flatIndex = roleIndexMap.get(`${role.id}-${role.slug}`) ?? -1;
                                                const isKeyboardSelected = selectedIndex === flatIndex;

                                                return (
                                                    <button
                                                        key={role.id}
                                                        ref={el => { cardRefs.current[flatIndex] = el; }}
                                                        onClick={() => handleSwitch(role.slug)}
                                                        onKeyDown={(e) => handleCardKeyDown(e, flatIndex, role)}
                                                        disabled={!!processing}
                                                        tabIndex={isKeyboardSelected ? 0 : -1}
                                                        aria-selected={isKeyboardSelected}
                                                        className={`group relative flex items-center gap-4 p-4 rounded-2xl transition-all duration-200 border-2 outline-none text-left cursor-pointer ${
                                                            isActive 
                                                                ? isKeyboardSelected
                                                                    ? 'border-indigo-600 bg-indigo-100/70 shadow-xl shadow-indigo-500/15 ring-2 ring-indigo-500 ring-offset-2 -translate-y-0.5'
                                                                    : 'border-indigo-600 bg-indigo-50/50 shadow-lg shadow-indigo-500/5' 
                                                                : isKeyboardSelected
                                                                    ? 'border-indigo-500 bg-indigo-50/80 shadow-xl shadow-indigo-500/15 ring-2 ring-indigo-500 ring-offset-2 -translate-y-0.5'
                                                                    : 'border-slate-50 bg-white hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-0.5'
                                                        }`}
                                                    >
                                                        <div className={`w-12 h-12 rounded-xl shrink-0 flex items-center justify-center transition-all duration-300 ${
                                                            isActive 
                                                                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
                                                                : isKeyboardSelected
                                                                    ? 'bg-indigo-100 text-indigo-700 shadow-md ring-2 ring-indigo-400/30'
                                                                    : `bg-slate-50 text-slate-400 group-hover:text-${config.color}-600 group-hover:bg-${config.color}-50`
                                                        }`}>
                                                            {isProcessing ? (
                                                                <i className="fas fa-circle-notch fa-spin text-sm"></i>
                                                            ) : (
                                                                <i className={`${config.icon} text-lg`}></i>
                                                            )}
                                                        </div>

                                                        <div className="flex-1 text-left min-w-0">
                                                            <span className={`block text-xs font-black uppercase tracking-widest truncate ${
                                                                isActive 
                                                                    ? 'text-indigo-600' 
                                                                    : isKeyboardSelected
                                                                        ? 'text-indigo-900 font-extrabold'
                                                                        : 'text-slate-700'
                                                            }`}>
                                                                {role.name}
                                                            </span>
                                                            {isActive && (
                                                                <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-tight flex items-center gap-1">
                                                                    <Check className="w-2.5 h-2.5" /> Ativo agora
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Custom Premium Tooltip */}
                                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-slate-900/95 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-[0.15em] rounded-xl shadow-2xl border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-[300] translate-y-1 group-hover:translate-y-0">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block mr-1.5 align-middle"></div>
                                                            <span className="align-middle">{role.name}</span>
                                                            {/* Arrow pointing down */}
                                                            <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-slate-900/95 border-r border-b border-white/10 rotate-45"></div>
                                                        </div>

                                                        {!isActive && !processing && (
                                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                                                                isKeyboardSelected
                                                                    ? 'bg-indigo-600 text-white opacity-100 translate-x-0 shadow-sm'
                                                                    : 'bg-slate-50 text-slate-300 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0'
                                                            }`}>
                                                                <i className="fas fa-chevron-right text-[10px]"></i>
                                                            </div>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}

                            {Object.keys(filteredAndGroupedRoles).length === 0 && (
                                <div className="py-20 text-center">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-200">
                                        <Search className="w-8 h-8" />
                                    </div>
                                    <h3 className="text-slate-800 font-bold">Nenhum perfil encontrado</h3>
                                    <p className="text-slate-400 text-sm">Tente outro termo de pesquisa.</p>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest px-4">
                                <Users className="w-3.5 h-3.5" />
                                {availableRoles.length} Identidades vinculadas
                            </div>
                            <button 
                                onClick={() => setIsOpen(false)}
                                className="px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                Manter atual
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
}

