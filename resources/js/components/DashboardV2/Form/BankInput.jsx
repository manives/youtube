import React, { useState, useRef, useEffect, useMemo } from 'react';
import { BANKS_LIST, getBankByValue } from '@/Utils/banks';
import { Building2, Search, ChevronDown, Check, Globe, Landmark } from 'lucide-react';

export default function BankInput({
    value = '',
    onChange,
    label = 'Instituição Bancária',
    error = null,
    className = '',
    heightClass = 'h-[46px]',
    required = false
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [isCustomMode, setIsCustomMode] = useState(false);
    const [customValue, setCustomValue] = useState('');
    const dropdownRef = useRef(null);

    // Encontra o banco selecionado atualmente
    const currentBank = useMemo(() => {
        return getBankByValue(value);
    }, [value]);

    // Fecha o dropdown ao clicar fora
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Filtra lista de bancos pela busca
    const filteredBanks = useMemo(() => {
        if (!search.trim()) return BANKS_LIST;
        const q = search.toLowerCase().trim();
        return BANKS_LIST.filter(b => 
            b.code.toLowerCase().includes(q) ||
            b.name.toLowerCase().includes(q) ||
            b.shortName.toLowerCase().includes(q)
        );
    }, [search]);

    const handleSelect = (bank) => {
        if (bank.code === 'OUTRO' || bank.code === 'OUTRO_EXT') {
            setIsCustomMode(true);
            setCustomValue('');
            setIsOpen(false);
            if (onChange) onChange('');
            return;
        }

        setIsCustomMode(false);
        const formattedValue = `${bank.code} - ${bank.shortName}`;
        if (onChange) onChange(formattedValue);
        setIsOpen(false);
        setSearch('');
    };

    const handleCustomChange = (e) => {
        const val = e.target.value;
        setCustomValue(val);
        if (onChange) onChange(val);
    };

    const renderBankIcon = (bank) => {
        if (!bank) {
            return (
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0">
                    <Landmark className="w-4 h-4" />
                </div>
            );
        }

        const initials = bank.code.length <= 3 ? bank.code : bank.shortName.substring(0, 2).toUpperCase();

        return (
            <div 
                className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[10px] shrink-0 shadow-sm border border-white/20"
                style={{ backgroundColor: bank.color, color: bank.textColor }}
                title={bank.name}
            >
                {initials}
            </div>
        );
    };

    return (
        <div className={`relative ${className}`} ref={dropdownRef}>
            {label && (
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">
                    {label} {required && <span className="text-rose-500">*</span>}
                </label>
            )}

            {!isCustomMode ? (
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className={`w-full border rounded-2xl px-4 flex items-center justify-between gap-3 text-sm font-bold text-slate-700 bg-white transition-all outline-none ${
                        error ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10'
                    } ${heightClass}`}
                >
                    <div className="flex items-center gap-2.5 truncate">
                        {renderBankIcon(currentBank)}
                        <span className="truncate text-xs font-bold text-slate-800">
                            {value || currentBank ? (
                                currentBank ? `${currentBank.code} - ${currentBank.shortName}` : value
                            ) : (
                                <span className="text-slate-400 font-medium">Selecione o banco...</span>
                            )}
                        </span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                </button>
            ) : (
                <div className="relative flex items-center">
                    <input
                        type="text"
                        value={customValue}
                        onChange={handleCustomChange}
                        placeholder="Digite o nome/código do banco..."
                        className={`w-full border rounded-2xl pl-4 pr-24 text-sm font-bold text-slate-700 bg-white focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all ${heightClass}`}
                    />
                    <button
                        type="button"
                        onClick={() => setIsCustomMode(false)}
                        className="absolute right-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all"
                    >
                        Ver Lista
                    </button>
                </div>
            )}

            {/* Dropdown Lista de Bancos */}
            {isOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                    {/* Campo de Busca */}
                    <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                        <Search className="w-4 h-4 text-slate-400 shrink-0" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar por código ou nome do banco..."
                            className="w-full bg-transparent text-xs font-bold text-slate-700 outline-none placeholder:text-slate-400 placeholder:font-medium"
                            autoFocus
                        />
                    </div>

                    {/* Lista com scroll */}
                    <div className="max-h-60 overflow-y-auto divide-y divide-slate-50">
                        {filteredBanks.length > 0 ? (
                            filteredBanks.map((bank) => {
                                const isSelected = currentBank?.code === bank.code || value?.includes(bank.code);
                                return (
                                    <button
                                        key={bank.code}
                                        type="button"
                                        onClick={() => handleSelect(bank)}
                                        className={`w-full px-4 py-2.5 flex items-center justify-between text-left text-xs transition-colors hover:bg-indigo-50/50 ${
                                            isSelected ? 'bg-indigo-50/80 font-black text-indigo-700' : 'text-slate-700 font-semibold'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 truncate">
                                            {renderBankIcon(bank)}
                                            <div className="truncate">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-mono px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-black text-slate-600">
                                                        {bank.code}
                                                    </span>
                                                    <span className="font-bold text-slate-800 truncate">{bank.shortName}</span>
                                                </div>
                                                <div className="text-[10px] text-slate-400 truncate mt-0.5 font-medium">
                                                    {bank.name}
                                                </div>
                                            </div>
                                        </div>
                                        {isSelected && <Check className="w-4 h-4 text-indigo-600 shrink-0 ml-2" />}
                                    </button>
                                );
                            })
                        ) : (
                            <div className="p-4 text-center text-xs text-slate-400 font-medium">
                                Nenhum banco encontrado.
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsCustomMode(true);
                                        setIsOpen(false);
                                    }}
                                    className="block mx-auto mt-2 text-indigo-600 font-bold hover:underline"
                                >
                                    Digitar banco manualmente
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {error && <span className="text-[10px] font-bold text-rose-500 mt-1 block px-1">{error}</span>}
        </div>
    );
}
