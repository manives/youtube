import React, { useState, useEffect, useRef, useMemo } from 'react';
import { countriesData } from '@/Utils/countries';

export const getNationalityText = (country) => {
    if (!country) return '';
    const mapping = {
        br: "Brasileiro(a)",
        pt: "Português(a)",
        ao: "Angolano(a)",
        mz: "Moçambicano(a)",
        cv: "Cabo-verdiano(a)",
        gw: "Guineense",
        st: "Santomense",
        tl: "Timorense",
        ar: "Argentino(a)",
        us: "Norte-americano(a)",
        uy: "Uruguaio(a)",
        py: "Paraguaio(a)",
        cl: "Chileno(a)",
        co: "Colombiano(a)",
        pe: "Peruano(a)",
        ve: "Venezuelano(a)",
        bo: "Boliviano(a)",
        ec: "Equadoriano(a)",
        mx: "Mexicano(a)",
        es: "Espanhol(a)",
        fr: "Francês(a)",
        it: "Italiano(a)",
        de: "Alemão(ã)",
        gb: "Britânico(a)",
        ca: "Canadense",
        jp: "Japonês(a)",
        cn: "Chinês(a)"
    };
    return mapping[country.iso2.toLowerCase()] || country.name;
};

/**
 * Custom Nationality Input component with flag dropdown picker and search.
 */
export default function NationalityInput({
    value = '',
    onChange,
    label,
    error,
    name = 'nacionalidade',
    placeholder = 'Digite ou selecione nacionalidade',
    className = '',
    disabled = false,
    inputClassName = '',
    heightClass = 'h-[50px]'
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const dropdownRef = useRef(null);
    const inputRef = useRef(null);

    // Compute selected country based on value
    const selectedCountry = useMemo(() => {
        if (!value || typeof value !== 'string') {
            return countriesData.find(c => c.iso2 === 'br') || countriesData[0];
        }
        const cleanText = value.toLowerCase().trim();
        if (cleanText.includes('brasil') || cleanText.includes('brazil') || cleanText.includes('brasileir')) {
            return countriesData.find(c => c.iso2 === 'br');
        }
        if (cleanText.includes('portug') || cleanText.includes('portual')) {
            return countriesData.find(c => c.iso2 === 'pt');
        }
        if (cleanText.includes('angola') || cleanText.includes('angolan')) {
            return countriesData.find(c => c.iso2 === 'ao');
        }
        if (cleanText.includes('moçamb') || cleanText.includes('mocamb')) {
            return countriesData.find(c => c.iso2 === 'mz');
        }
        if (cleanText.includes('cabo verd') || cleanText.includes('caboverd')) {
            return countriesData.find(c => c.iso2 === 'cv');
        }
        if (cleanText.includes('argentin')) {
            return countriesData.find(c => c.iso2 === 'ar');
        }
        if (cleanText.includes('norte-american') || cleanText.includes('estadunid') || cleanText.includes('american')) {
            return countriesData.find(c => c.iso2 === 'us');
        }
        return countriesData.find(c => 
            cleanText.includes(c.name.toLowerCase()) || 
            c.name.toLowerCase().includes(cleanText)
        ) || countriesData.find(c => c.iso2 === 'br');
    }, [value]);

    const handleCountrySelect = (country) => {
        const text = getNationalityText(country);
        onChange(text);
        setIsOpen(false);
        setSearch('');
    };

    // Click outside handler
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredCountries = useMemo(() => {
        const s = search.toLowerCase();
        return countriesData.filter(c => {
            const demonym = getNationalityText(c).toLowerCase();
            return (
                c.name.toLowerCase().includes(s) || 
                c.iso2.toLowerCase().includes(s) ||
                demonym.includes(s)
            );
        });
    }, [search]);

    return (
        <div className={`w-full relative ${isOpen ? 'z-[100]' : 'z-[5]'}`} ref={dropdownRef}>
            {label && (
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">
                    {label}
                </label>
            )}
            
            <div className={`flex items-stretch border transition-all overflow-hidden ${disabled ? 'bg-slate-50 border-slate-100 rounded-2xl' : (error ? 'bg-white border-rose-300 ring-4 ring-rose-50' : 'bg-white border-slate-200 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10')} rounded-2xl ${className}`}>
                {/* Flag Button Selector */}
                <button
                    type="button"
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                    disabled={disabled}
                    className={`flex items-center gap-2.5 pl-5 pr-4 border-r border-slate-100 transition-colors shrink-0 ${disabled ? 'bg-transparent cursor-not-allowed text-slate-400' : 'bg-slate-50/80 hover:bg-slate-100'}`}
                >
                    {disabled && <i className="fas fa-lock text-[10px] mr-1"></i>}
                    <div className={`w-6 h-4 rounded-[3px] overflow-hidden border border-slate-200/60 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex-shrink-0 ${disabled ? 'grayscale opacity-50' : ''}`}>
                        <img 
                            src={selectedCountry?.flagSvg} 
                            alt={selectedCountry?.iso2 || 'flag'} 
                            className="w-full h-full object-cover"
                        />
                    </div>
                    {!disabled && <i className={`fas fa-chevron-down text-[10px] text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}></i>}
                </button>

                {/* Input Field */}
                <input
                    ref={inputRef}
                    name={name}
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onClick={() => !disabled && setIsOpen(true)}
                    disabled={disabled}
                    placeholder={placeholder}
                    className={`w-full ${heightClass} px-5 outline-none border-none bg-transparent font-bold text-[15px] ${disabled ? 'text-slate-400 cursor-not-allowed' : 'text-slate-800'} placeholder:text-slate-300 placeholder:font-normal ${inputClassName}`}
                />
            </div>

            {error && (
                <div className="flex items-start gap-1 mt-1.5 px-1 text-rose-500 animate-in fade-in slide-in-from-top-1 duration-200">
                    <p className="text-[10px] font-bold leading-tight">{error}</p>
                </div>
            )}

            {/* Dropdown Menu */}
            {!disabled && isOpen && (
                <div className="absolute top-[calc(100%+6px)] left-0 right-0 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-[200] animate-in fade-in zoom-in-95 duration-200">
                    <div className="p-3 bg-slate-50 border-b border-slate-100">
                        <div className="relative">
                            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                            <input
                                type="text"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Procurar país ou nacionalidade..."
                                className="w-full h-9 pl-9 pr-4 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500 font-medium"
                                autoFocus
                            />
                        </div>
                    </div>
                    <div className="max-h-[220px] overflow-y-auto no-scrollbar py-1">
                        {filteredCountries.map(country => {
                            const demonym = getNationalityText(country);
                            const isSelected = selectedCountry?.iso2 === country.iso2;
                            return (
                                <button
                                    key={country.iso2}
                                    type="button"
                                    onClick={() => handleCountrySelect(country)}
                                    className={`w-full flex items-center gap-3 px-4 py-2 hover:bg-slate-50 transition-colors text-left ${isSelected ? 'bg-indigo-50/70' : ''}`}
                                >
                                    <div className="w-6 h-4 rounded-[2px] overflow-hidden border border-slate-200/60 flex-shrink-0">
                                        <img src={country.flagSvg} className="w-full h-full object-cover" alt={country.name} />
                                    </div>
                                    <span className="text-xs font-semibold text-slate-700 flex-1">{country.name}</span>
                                    <span className="text-xs font-bold text-indigo-600">{demonym}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
