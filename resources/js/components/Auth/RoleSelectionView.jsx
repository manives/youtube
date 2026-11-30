import React, { useState, useMemo, useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';
import { Search, Music, TrendingUp, Shield, Ticket, Users, ChevronRight, LogOut } from 'lucide-react';

const ROLE_CONFIG = {
    'compositor': { icon: 'fas fa-pen-nib', color: 'indigo', category: 'artistico' },
    'cantor': { icon: 'fas fa-microphone-alt', color: 'rose', category: 'artistico' },
    'produtor-musical': { icon: 'fas fa-sliders-h', color: 'emerald', category: 'artistico' },
    'melodista': { icon: 'fas fa-music', color: 'blue', category: 'artistico' },
    'letrista': { icon: 'fas fa-file-alt', color: 'cyan', category: 'artistico' },
    'arranjador': { icon: 'fas fa-layer-group', color: 'violet', category: 'artistico' },
    'tecnico-de-som': { icon: 'fas fa-headset', color: 'slate', category: 'artistico' },
    'musico-de-estudio': { icon: 'fas fa-guitar', color: 'orange', category: 'artistico' },
    
    'editora': { icon: 'fas fa-building', color: 'indigo', category: 'gestao' },
    'empresario': { icon: 'fas fa-user-tie', color: 'amber', category: 'gestao' },
    'manager': { icon: 'fas fa-briefcase', color: 'blue', category: 'gestao' },
    'vendedor-musical': { icon: 'fas fa-shopping-cart', color: 'emerald', category: 'gestao' },
    'marketeiro-musical': { icon: 'fas fa-bullhorn', color: 'pink', category: 'gestao' },
    'captador-de-leads': { icon: 'fas fa-filter', color: 'indigo', category: 'gestao' },
    'coordenador-de-projetos-musicais': { icon: 'fas fa-project-diagram', color: 'purple', category: 'gestao' },
    
    'admin': { icon: 'fas fa-user-shield', color: 'slate', category: 'admin' },
    'super-admin': { icon: 'fas fa-crown', color: 'purple', category: 'admin' },
    'gerente': { icon: 'fas fa-user-cog', color: 'slate', category: 'admin' },
    'editor': { icon: 'fas fa-edit', color: 'slate', category: 'admin' },
    'visualizador': { icon: 'fas fa-eye', color: 'slate', category: 'admin' },
    'operacional': { icon: 'fas fa-tools', color: 'orange', category: 'admin' },
    
    'administrador-de-rifas': { icon: 'fas fa-ticket-alt', color: 'amber', category: 'rifas' },
    'organizador-de-rifas': { icon: 'fas fa-calendar-alt', color: 'amber', category: 'rifas' },
    'coordenador-de-rifas': { icon: 'fas fa-users-cog', color: 'amber', category: 'rifas' },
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

export default function RoleSelectionView({ roles = [] }) {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredAndGroupedRoles = useMemo(() => {
        const filtered = (roles || []).filter(role => 
            role.name.toLowerCase().includes(searchQuery.toLowerCase())
        );

        return filtered.reduce((acc, role) => {
            const config = ROLE_CONFIG[role.slug] || ROLE_CONFIG['user'];
            const category = config.category || 'outros';
            if (!acc[category]) acc[category] = [];
            acc[category].push(role);
            return acc;
        }, {});
    }, [roles, searchQuery]);

    const flattenedRoles = useMemo(() => {
        let list = [];
        Object.keys(CATEGORIES).forEach(key => {
            if (filteredAndGroupedRoles[key]) {
                list = list.concat(filteredAndGroupedRoles[key]);
            }
        });
        return list;
    }, [filteredAndGroupedRoles]);

    const [selectedIndex, setSelectedIndex] = useState(0);

    useEffect(() => {
        setSelectedIndex(0);
    }, [searchQuery]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!flattenedRoles.length) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(prev => (prev < flattenedRoles.length - 1 ? prev + 1 : prev));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(prev => (prev > 0 ? prev - 1 : prev));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (flattenedRoles[selectedIndex]) {
                    handleSelect(flattenedRoles[selectedIndex].slug);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [flattenedRoles, selectedIndex]);

    const handleSelect = (slug) => {
        const postRedirect = (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage.getItem('post_login_redirect') : null;
        if (postRedirect && typeof window !== 'undefined' && window.sessionStorage) {
            window.sessionStorage.removeItem('post_login_redirect');
        }
        axios.post('/auth/select-role', { slug }, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json',
                }
            })
            .then(res => {
                if (postRedirect) {
                    window.location.href = postRedirect;
                } else if (res.data.redirect) {
                    window.location.href = res.data.redirect;
                } else {
                    window.location.reload();
                }
            })
            .catch(() => {
                window.location.reload();
            });
    };

    const hasManyRoles = roles.length > 4;

    return (
        <div className="w-full flex flex-col animate-[sectionIn_0.4s_ease-out]">
            {/* Search if many roles */}
            {roles.length > 6 && (
                <div className="relative group mb-6">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
                    <input 
                        type="text"
                        placeholder="Pesquisar seu perfil..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        autoFocus
                        className="w-full pl-12 pr-4 py-3 bg-slate-100 border-2 border-slate-200 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-indigo-500/10 placeholder:text-slate-500/50 transition-all focus:bg-white focus:border-indigo-200"
                    />
                </div>
            )}

            <div className={`space-y-8 ${hasManyRoles ? 'md:max-h-[380px] md:overflow-y-auto md:no-scrollbar md:pr-1' : ''}`}>
                {(() => {
                    let currentRoleIndex = -1;
                    return Object.entries(CATEGORIES).map(([key, category]) => {
                        const rolesInCategory = filteredAndGroupedRoles[key];
                        if (!rolesInCategory || rolesInCategory.length === 0) return null;

                        const CategoryIcon = category.icon;

                        return (
                            <div key={key} className="space-y-4">
                                <div className="flex items-center gap-3 px-2">
                                    <CategoryIcon className={`w-4 h-4 ${category.color}`} />
                                    <h3 className="text-[14px] font-black uppercase tracking-[0.2em] text-slate-500">{category.label}</h3>
                                    <div className="flex-1 h-[1px] bg-slate-50 ml-1"></div>
                                </div>

                                <div className="grid grid-cols-1 gap-2.5">
                                    {rolesInCategory.map((role) => {
                                        currentRoleIndex++;
                                        const isSelected = selectedIndex === currentRoleIndex;
                                        const config = ROLE_CONFIG[role.slug] || ROLE_CONFIG['user'];
                                        
                                        return (
                                            <button
                                                key={role.id}
                                                onClick={() => handleSelect(role.slug)}
                                                className={`group flex items-center gap-4 p-3.5 rounded-2xl border-2 transition-all text-left ${isSelected ? 'border-indigo-500 shadow-lg shadow-indigo-500/10' : 'border-slate-50 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-500/5'}`}
                                                style={{ background: isSelected ? '#99d4ff38' : '#ffffff' }}
                                            >
                                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600'}`}>
                                                    <i className={`${config.icon} text-base`}></i>
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <span className={`block text-[13px] font-black uppercase tracking-widest truncate transition-colors ${isSelected ? 'text-indigo-700' : 'text-slate-700 group-hover:text-indigo-600'}`}>
                                                        {(role.slug === 'manager' || role.slug === 'empresario' || role.slug === 'promoter') ? 'Promoter' : role.name}
                                                    </span>
                                                </div>

                                                <ChevronRight className={`w-4 h-4 transition-all ${isSelected ? 'text-indigo-500 translate-x-1' : 'text-slate-200 group-hover:text-indigo-300 group-hover:translate-x-1'}`} />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    });
                })()}

                {Object.keys(filteredAndGroupedRoles).length === 0 && (
                    <div className="py-12 text-center">
                        <p className="text-slate-400 text-sm font-medium">Nenhum perfil encontrado.</p>
                    </div>
                )}
            </div>
            
            <div className="pt-6 mt-6 border-t border-slate-50 flex justify-center">
                <button 
                    onClick={() => {
                        window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Finalizando sua sessão...' } }));
                        window.dispatchEvent(new CustomEvent('showGlobalLoader'));
                        router.post('/logout', {}, {
                            onSuccess: (page) => {
                                window.location.href = page?.url || '/login';
                            },
                            onError: () => {
                                window.location.href = '/login';
                            },
                            onFinish: () => {
                                // Fallback: se o Inertia não disparar onSuccess/onError
                                // (e.g., redirect externo), garante a navegação
                            }
                        });
                    }}
                    className="text-slate-400 hover:text-rose-500 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all bg-transparent border-none cursor-pointer p-2"
                >
                    <LogOut className="w-3.5 h-3.5" />
                    Sair da conta
                </button>
            </div>
        </div>
    );
}
