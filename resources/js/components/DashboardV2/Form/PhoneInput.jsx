import React, { useState, useEffect, useRef, useMemo } from 'react';
import { countriesData } from '@/Utils/countries';

/**
 * Robust Phone Input Component
 * Handles country selection, masking, and cursor stability.
 */
export default function PhoneInput({ 
    value = '', 
    onChange, 
    onBlur,
    label, 
    error, 
    hasError,
    hideErrorText = false,
    name, 
    placeholder, 
    className = '', 
    disabled = false, 
    autoComplete = 'tel' 
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const dropdownRef = useRef(null);
    const inputRef = useRef(null);

    // Initial country detection based on value DDI
    const detectCountry = (val) => {
        if (!val || typeof val !== 'string') {
            return countriesData.find(c => c.iso2 === 'br') || countriesData[0];
        }
        const trimmed = val.trim();
        const sorted = [...countriesData].sort((a, b) => b.dialCode.length - a.dialCode.length);
        if (trimmed.startsWith('+')) {
            const withoutPlus = trimmed.slice(1).replace(/\D/g, '');
            const found = sorted.find(c => withoutPlus.startsWith(c.dialCode));
            if (found) return found;
        } else {
            const digits = trimmed.replace(/\D/g, '');
            // Números com +55 explícito (ex: 5571999998888, 13+ dígitos)
            if (digits.startsWith('55') && digits.length >= 12) {
                return countriesData.find(c => c.iso2 === 'br') || countriesData[0];
            }
            // Números locais brasileiros sem DDI: 10 dígitos (fixo) ou 11 dígitos (celular)
            // Ex: 34984248380 (DDD 34 + 9 dígitos), 7132228888 (DDD 71 + 8 dígitos)
            if (digits.length === 10 || digits.length === 11) {
                return countriesData.find(c => c.iso2 === 'br') || countriesData[0];
            }
            // Para outros formatos, tentar detectar pelo DDI
            const found = sorted.find(c => {
                if (c.iso2 === 'br') {
                    return digits.startsWith('55') && digits.length >= 12;
                }
                return digits.startsWith(c.dialCode) && digits.length > (c.dialCode.length + 6);
            });
            if (found) return found;
        }
        return countriesData.find(c => c.iso2 === 'br') || countriesData[0];
    };

    const [selectedCountry, setSelectedCountry] = useState(() => detectCountry(value));

    // Robust local digits extraction without DDI
    const extractLocalDigits = (val, country) => {
        if (!val || typeof val !== 'string') return '';
        const trimmed = val.trim();
        if (!trimmed) return '';

        const dialCode = country?.dialCode || '55';

        // 1. Se começa com '+' (ex: '+5571999998888', '+557', '+14155552671')
        if (trimmed.startsWith('+')) {
            let digits = trimmed.slice(1).replace(/\D/g, '');
            if (digits.startsWith(dialCode)) {
                return digits.slice(dialCode.length);
            }
            return digits;
        }

        // 2. Se não começa com '+' (ex: '5571999998888', '71999998888', '(71) 99999-8888')
        let digits = trimmed.replace(/\D/g, '');
        if (!digits) return '';

        const isBr = (country?.iso2 === 'br') || dialCode === '55';
        if (isBr) {
            // Se tem mais de 11 dígitos e começa com 55 (ex: 5571999998888 -> remove 55)
            if (digits.length > 11 && digits.startsWith('55')) {
                digits = digits.slice(2);
            }
            if (digits.length > 11) {
                digits = digits.slice(0, 11);
            }
        } else {
            if (digits.startsWith(dialCode) && digits.length > dialCode.length + 6) {
                digits = digits.slice(dialCode.length);
            }
        }

        return digits;
    };

    // Sync selectedCountry if value changes externally (e.g. async fetch from DB)
    useEffect(() => {
        if (typeof value === 'string' && value.trim()) {
            const detected = detectCountry(value);
            if (detected && detected.iso2 !== selectedCountry.iso2) {
                setSelectedCountry(detected);
            }
        }
    }, [value]);

    // Masking logic with dynamic support for 10/11 digits
    const applyMask = (rawDigits, country) => {
        if (!rawDigits) return '';
        const isBr = (country?.iso2 === 'br') || country?.dialCode === '55';
        let mask = country?.mask || '(00) 00000-0000';
        
        if (isBr) {
            // Se o terceiro dígito for 9 (celular) ou tiver 11 dígitos, aplica máscara de celular (00) 00000-0000
            if ((rawDigits.length >= 3 && rawDigits[2] === '9') || rawDigits.length > 10) {
                mask = '(00) 00000-0000';
            } else {
                mask = '(00) 0000-0000';
            }
        }

        let masked = '';
        let digitIdx = 0;
        for (let i = 0; i < mask.length && digitIdx < rawDigits.length; i++) {
            if (mask[i] === '0') {
                masked += rawDigits[digitIdx];
                digitIdx++;
            } else {
                masked += mask[i];
            }
        }
        return masked;
    };

    // Derived display value
    const displayValue = useMemo(() => {
        const raw = extractLocalDigits(value, selectedCountry);
        return applyMask(raw, selectedCountry);
    }, [value, selectedCountry]);

    // Handlers
    const handleInputChange = (e) => {
        const inputVal = e.target.value;
        let raw = inputVal.replace(/\D/g, '');
        
        const isBr = (selectedCountry?.iso2 === 'br') || selectedCountry?.dialCode === '55';
        if (isBr && raw.length > 11) {
            raw = raw.slice(0, 11);
        }

        const fullNumber = raw ? `+${selectedCountry.dialCode}${raw}` : '';
        if (onChange) onChange(fullNumber);
    };

    const handleCountrySelect = (country) => {
        setSelectedCountry(country);
        setIsOpen(false);
        setSearch('');
        
        const localDigits = extractLocalDigits(value, selectedCountry);
        const fullNumber = localDigits ? `+${country.dialCode}${localDigits}` : '';
        if (onChange) onChange(fullNumber);
        
        if (inputRef.current) inputRef.current.focus();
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
        return countriesData.filter(c => 
            c.name.toLowerCase().includes(s) || 
            c.dialCode.includes(s) ||
            c.iso2.toLowerCase().includes(s)
        );
    }, [search]);

    const isInvalid = Boolean(hasError || error);

    return (
        <div className={`w-full relative ${isOpen ? 'z-[100]' : 'z-[5]'}`} ref={dropdownRef}>
            {label && (
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">
                    {label}
                </label>
            )}
                    
                    <div className={`flex items-stretch border transition-all overflow-hidden ${disabled ? 'bg-slate-50 border-slate-100 rounded-2xl' : (isInvalid ? 'bg-white border-rose-300 ring-4 ring-rose-50' : 'bg-white border-slate-200 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10')} rounded-2xl ${className}`}>
                        {/* Flag Selector */}
                        <button
                            type="button"
                            onClick={() => !disabled && setIsOpen(!isOpen)}
                            disabled={disabled}
                            className={`flex items-center gap-2 pl-6 pr-4 border-r border-slate-100 transition-colors shrink-0 ${disabled ? 'bg-transparent cursor-not-allowed text-slate-400' : 'bg-slate-50 hover:bg-slate-100'}`}
                        >
                            {disabled && <i className="fas fa-lock text-[10px] mr-1"></i>}
                            <div className={`w-6 h-4 rounded-[3px] overflow-hidden border border-slate-200/60 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex-shrink-0 ${disabled ? 'grayscale opacity-50' : ''}`}>
                                <img 
                                    src={selectedCountry.flagSvg} 
                                    alt={selectedCountry.iso2} 
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <span className={`text-sm font-black ${disabled ? 'text-slate-400' : 'text-slate-700'}`}>+{selectedCountry.dialCode}</span>
                            {!disabled && <i className={`fas fa-chevron-down text-[10px] text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}></i>}
                        </button>

                        {/* Input Field */}
                        <input
                            ref={inputRef}
                            name={name}
                            type="text"
                            value={displayValue}
                            onChange={handleInputChange}
                            onBlur={onBlur}
                            disabled={disabled}
                            placeholder={placeholder || selectedCountry.mask || 'Digite seu telefone'}
                            autoComplete={autoComplete}
                            className={`w-full h-[52px] px-5 outline-none border-none bg-transparent font-['Outfit'] font-bold text-[15px] ${disabled ? 'text-slate-400 cursor-not-allowed' : 'text-slate-800'} placeholder:text-slate-300 placeholder:font-normal`}
                        />
                    </div>

                    {error && !hideErrorText && (
                        <div className="flex items-start gap-1 mt-1.5 px-1 text-rose-500 animate-in fade-in slide-in-from-top-1 duration-200">
                            <p className="text-[10px] font-bold leading-tight">{error}</p>
                        </div>
                    )}

            {/* Dropdown Menu */}
            {!disabled && isOpen && (
                <div className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <div className="p-3 bg-slate-50 border-b border-slate-100">
                        <div className="relative">
                            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                            <input
                                type="text"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Procurar país..."
                                className="w-full h-10 pl-9 pr-4 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                                autoFocus
                            />
                        </div>
                    </div>
                    <div className="max-h-[250px] overflow-y-auto no-scrollbar py-1">
                        {filteredCountries.map(country => (
                            <button
                                key={country.iso2}
                                type="button"
                                onClick={() => handleCountrySelect(country)}
                                className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors ${selectedCountry.iso2 === country.iso2 ? 'bg-indigo-50' : ''}`}
                            >
                                <div className="w-6 h-4 rounded-[2px] overflow-hidden border border-slate-200/60 flex-shrink-0">
                                    <img src={country.flagSvg} className="w-full h-full object-cover" />
                                </div>
                                <span className="text-sm font-medium text-slate-700 flex-1 text-left">{country.name}</span>
                                <span className="text-sm font-bold text-slate-400">+{country.dialCode}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
