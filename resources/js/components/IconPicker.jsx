import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';

export default function IconPicker({ 
    value, 
    onChange, 
    label = "Ícone FontAwesome", 
    placeholder = "Pesquise ou digite a classe. Ex: fas fa-guitar" 
}) {
    const [iconSearch, setIconSearch] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [visibleCount, setVisibleCount] = useState(120);
    const [allIcons, setAllIcons] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const dropdownRef = useRef(null);
    const searchInputRef = useRef(null);

    // Carregar catálogo de ícones do FontAwesome
    useEffect(() => {
        const loadAndFilterIcons = (rawList) => {
            const container = document.createElement('div');
            container.style.position = 'absolute';
            container.style.visibility = 'hidden';
            container.style.pointerEvents = 'none';
            document.body.appendChild(container);

            const validIcons = [];
            for (let i = 0; i < rawList.length; i++) {
                const cleanClass = rawList[i].replace('fa-classic ', '');
                const iElem = document.createElement('i');
                iElem.className = cleanClass;
                container.appendChild(iElem);
                
                const content = window.getComputedStyle(iElem, '::before').content;
                if (content && content !== 'none' && content !== '""' && content !== '') {
                    validIcons.push(cleanClass);
                }
                container.removeChild(iElem);
            }
            
            document.body.removeChild(container);
            // Fallback caso a filtragem DOM não capture tudo
            setAllIcons(validIcons.length > 50 ? validIcons : rawList.map(i => i.replace('fa-classic ', '')));
            setIsLoading(false);
        };

        setIsLoading(true);
        if (window.FontAwesomeIcons) {
            const fullList = [
                ...(window.FontAwesomeIcons.solid || []),
                ...(window.FontAwesomeIcons.regular || []),
                ...(window.FontAwesomeIcons.brands || [])
            ];
            setTimeout(() => loadAndFilterIcons(fullList), 0);
        } else {
            const script = document.createElement('script');
            script.src = '/js/fontawesome-icons.js';
            script.onload = () => {
                if (window.FontAwesomeIcons) {
                    const fullList = [
                        ...(window.FontAwesomeIcons.solid || []),
                        ...(window.FontAwesomeIcons.regular || []),
                        ...(window.FontAwesomeIcons.brands || [])
                    ];
                    setTimeout(() => loadAndFilterIcons(fullList), 0);
                } else {
                    setIsLoading(false);
                }
            };
            script.onerror = () => setIsLoading(false);
            document.body.appendChild(script);
        }
    }, []);

    // Fechar ao clicar fora
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Normalização e busca
    const normalizedSearch = iconSearch
        .toLowerCase()
        .replace(/^(fas|far|fab|fa-solid|fa-regular|fa-brands|fa-)\s+/, '')
        .replace(/^fa-/, '')
        .replace(/-/g, ' ')
        .trim();

    const filteredIcons = allIcons.filter(i => {
        if (!iconSearch) return true;
        const iconLower = i.toLowerCase();
        return iconLower.includes(iconSearch.toLowerCase()) || 
            i.replace('fa-classic ', '').replace('fa-solid ', '').replace('fa-regular ', '').replace('fa-brands ', '').replace('fa-', '').replace(/-/g, ' ').includes(normalizedSearch);
    });

    const paginatedIcons = filteredIcons.slice(0, visibleCount);

    const handleScroll = (e) => {
        const { scrollTop, clientHeight, scrollHeight } = e.target;
        if (scrollHeight - scrollTop <= clientHeight + 80) {
            setVisibleCount(prev => prev + 120);
        }
    };

    const handleSelectIcon = (iconClass) => {
        onChange(iconClass);
        setIconSearch('');
        setIsOpen(false);
    };

    const toggleDropdown = () => {
        if (!isOpen) {
            setIconSearch('');
            setVisibleCount(120);
            setIsOpen(true);
            setTimeout(() => searchInputRef.current?.focus(), 50);
        } else {
            setIsOpen(false);
        }
    };

    return (
        <div className={`relative ${isOpen ? 'z-50' : ''}`} ref={dropdownRef}>
            {label && (
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                    {label}
                </label>
            )}
            
            {/* Input Principal com Gatilho */}
            <div className="relative flex items-center">
                {/* Preview do Ícone Selecionado */}
                <div 
                    onClick={toggleDropdown}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 text-sm shadow-xs cursor-pointer hover:bg-slate-200 transition-all z-10"
                >
                    <i className={value || 'fas fa-guitar'}></i>
                </div>

                {/* Input de Texto */}
                <input
                    type="text"
                    value={value || ''}
                    onChange={(e) => {
                        onChange(e.target.value);
                    }}
                    onFocus={() => {
                        setIconSearch('');
                        setVisibleCount(120);
                        setIsOpen(true);
                    }}
                    placeholder={placeholder}
                    className="w-full pl-12 pr-10 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none"
                    autoComplete="off"
                />

                {/* Botão Seta do Dropdown */}
                <button
                    type="button"
                    onClick={toggleDropdown}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer transition-transform"
                >
                    <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                </button>
            </div>

            {/* Painel Flutuante de Seleção de Ícones sobre os outros componentes */}
            {isOpen && (
                <div 
                    className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200/90 rounded-3xl shadow-2xl overflow-hidden flex flex-col z-50 animate-in fade-in slide-in-from-top-2 duration-200"
                >
                    {/* Header com Barra de Busca e Contador */}
                    <div className="p-3.5 bg-slate-50 border-b border-slate-100 space-y-2">
                        <div className="relative flex items-center">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={iconSearch}
                                onChange={(e) => {
                                    setIconSearch(e.target.value);
                                    setVisibleCount(120);
                                }}
                                placeholder="Filtrar catálogo (ex: guitar, music, star, fire, mic...)"
                                className="w-full pl-10 pr-9 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                                autoFocus
                            />
                            {iconSearch && (
                                <button
                                    type="button"
                                    onClick={() => setIconSearch('')}
                                    className="absolute right-3 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                        
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 px-1">
                            <span>{filteredIcons.length} ícones encontrados</span>
                            {isLoading && <span className="text-indigo-600 animate-pulse">Carregando catálogo...</span>}
                        </div>
                    </div>

                    {/* Grade de Ícones com Scroll Infinito e Proporção 1:1 Perfeita */}
                    <div 
                        className="p-3.5 overflow-y-auto max-h-[260px]"
                        onScroll={handleScroll}
                    >
                        {paginatedIcons.length > 0 ? (
                            <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2.5">
                                {paginatedIcons.map((iconClass, idx) => {
                                    const isSelected = value === iconClass;
                                    return (
                                        <button
                                            key={`${iconClass}-${idx}`}
                                            type="button"
                                            onClick={() => handleSelectIcon(iconClass)}
                                            className={`aspect-square w-full rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                                                isSelected 
                                                    ? 'bg-indigo-600 text-white shadow-md scale-105 ring-2 ring-indigo-600 ring-offset-2' 
                                                    : 'bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:scale-105 border border-slate-100'
                                            }`}
                                            title={iconClass}
                                        >
                                            <i className={`${iconClass} text-base`}></i>
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="p-6 text-center text-xs text-slate-400">
                                Nenhum ícone correspondente a "{iconSearch}". Você pode digitar a classe manualmente no campo.
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
