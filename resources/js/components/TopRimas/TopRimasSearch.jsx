import React, { useState, useEffect, useRef } from 'react';
import { Search, Sparkles, X, Filter, SlidersHorizontal, Flame, MapPin, Feather, Check, MessageSquareQuote } from 'lucide-react';
import { METRIC_NAMES } from './metricHelper';

export default function TopRimasSearch({
    termo,
    onTermoChange,
    modo,
    onModoChange,
    tipo,
    onTipoChange,
    silabas,
    onSilabasChange,
    regiao,
    onRegiaoChange,
    somenteColoquiais,
    onSomenteColoquiaisChange,
    buscaModo = 'palavra',
    onBuscaModoChange,
    tipoExpressao = 'todas',
    onTipoExpressaoChange,
    onBuscar,
    popularWords = [],
    loading = false,
    isLight = false
}) {
    const [inputValue, setInputValue] = useState(termo);
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const debounceTimerRef = useRef(null);
    const inputRef = useRef(null);
    const wrapperRef = useRef(null);

    // Sincroniza estado local se o prop mudar externamente (ex: clicou em chip popular)
    useEffect(() => {
        setInputValue(termo);
    }, [termo]);

    // Fechar autocomplete ao clicar fora
    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Debounce no input para buscar sugestões em tempo real
    const handleInputChange = (val) => {
        setInputValue(val);
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

        if (val.trim().length >= 2) {
            debounceTimerRef.current = setTimeout(async () => {
                setLoadingSuggestions(true);
                try {
                    const res = await fetch(`/api/v1/top-rimas/sugestoes?q=${encodeURIComponent(val.trim())}`);
                    if (res.ok) {
                        const data = await res.json();
                        setSuggestions(data);
                        setShowSuggestions(data.length > 0);
                    }
                } catch (e) {
                    console.error('Erro ao buscar sugestões:', e);
                } finally {
                    setLoadingSuggestions(false);
                }
            }, 250);
        } else {
            setSuggestions([]);
            setShowSuggestions(false);
        }
    };

    const handleSelectSuggestion = (word) => {
        setInputValue(word);
        setShowSuggestions(false);
        onTermoChange(word);
        onBuscar(word);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setShowSuggestions(false);
        if (inputValue.trim()) {
            onTermoChange(inputValue.trim());
            onBuscar(inputValue.trim());
        }
    };

    const handleClear = () => {
        setInputValue('');
        setSuggestions([]);
        setShowSuggestions(false);
        onTermoChange('');
        if (inputRef.current) inputRef.current.focus();
    };

    const placeholderText = buscaModo === 'expressao'
        ? "Digite uma palavra ou término para rimar com expressões (ex: dentes, tempo, quebrar)..."
        : buscaModo === 'tudo'
            ? "Buscar palavras e expressões que rimam (ex: amor, tempo, dentes)..."
            : "Digite uma palavra para rimar (ex: amor, sertão, saudade)...";

    return (
        <div ref={wrapperRef} className="w-full space-y-3.5">
            {/* ── SELETOR CENTRALIZADO: BUSCA POR PALAVRA VS BUSCA POR EXPRESSÕES ── */}
            <div className="flex justify-center items-center pb-0.5">
                <div className={`inline-flex items-center p-1 rounded-2xl border shadow-sm ${
                    isLight 
                        ? 'bg-slate-100/90 border-slate-200' 
                        : 'bg-slate-900/90 border-slate-800 backdrop-blur-md'
                }`}>
                    {/* Botão 1: Busca Por Palavra */}
                    <button
                        type="button"
                        onClick={() => onBuscaModoChange?.('palavra')}
                        className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                            buscaModo === 'palavra'
                                ? isLight
                                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200 font-extrabold'
                                    : 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25 font-black'
                                : isLight
                                    ? 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                    >
                        <Feather className="w-4 h-4" />
                        <span>Busca Por Palavra</span>
                    </button>

                    {/* Botão 2: Busca Por Expressões */}
                    <button
                        type="button"
                        onClick={() => onBuscaModoChange?.('expressao')}
                        className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                            buscaModo === 'expressao'
                                ? isLight
                                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200 font-extrabold'
                                    : 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25 font-black'
                                : isLight
                                    ? 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                    >
                        <MessageSquareQuote className="w-4 h-4" />
                        <span>Busca Por Expressões</span>
                    </button>

                    {/* Botão 3: Tudo Junto */}
                    <button
                        type="button"
                        onClick={() => onBuscaModoChange?.('tudo')}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                            buscaModo === 'tudo'
                                ? isLight
                                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200 font-extrabold'
                                    : 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25 font-black'
                                : isLight
                                    ? 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                        title="Buscar palavras e expressões simultaneamente"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Tudo Junto</span>
                    </button>
                </div>
            </div>

            {/* ── BARRA DE BUSCA PRINCIPAL ── */}
            <form onSubmit={handleSubmit} className="relative w-full">
                <div className={`relative flex items-center w-full rounded-2xl border-2 transition-all duration-300 ${
                    isLight 
                        ? 'bg-slate-50 border-slate-200 hover:border-amber-400 focus-within:border-amber-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/10 shadow-sm shadow-slate-200/50' 
                        : 'bg-slate-900/90 border-slate-700/80 hover:border-amber-500/60 focus-within:border-amber-500 shadow-xl shadow-black/40'
                }`}>
                    <div className={`pl-4 sm:pl-5 pointer-events-none flex items-center ${isLight ? 'text-amber-500' : 'text-amber-400/80'}`}>
                        {buscaModo === 'expressao' ? (
                            <MessageSquareQuote className="w-5 h-5 sm:w-6 sm:h-6" />
                        ) : (
                            <Feather className="w-5 h-5 sm:w-6 sm:h-6" />
                        )}
                    </div>

                    <input
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={(e) => handleInputChange(e.target.value)}
                        placeholder={placeholderText}
                        autoComplete="off"
                        className={`w-full py-3.5 sm:py-4 pl-3 pr-24 text-base sm:text-lg bg-transparent focus:outline-none font-medium ${
                            isLight ? 'text-slate-900 placeholder-slate-400' : 'text-white placeholder-slate-400'
                        }`}
                    />

                    {/* Botão limpar e botão buscar */}
                    <div className="absolute right-2 flex items-center gap-1.5">
                        {inputValue && (
                            <button
                                type="button"
                                onClick={handleClear}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                    isLight 
                                        ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/70' 
                                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                                title="Limpar pesquisa"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={!inputValue.trim() || loading}
                            className="flex items-center gap-1.5 px-4 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-md shadow-amber-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {loading ? (
                                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <>
                                    <Search className="w-4 h-4 stroke-[2.5]" />
                                    <span className="hidden sm:inline">Rimar</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Popover Autocomplete */}
                {showSuggestions && suggestions.length > 0 && (
                    <div className={`absolute left-0 right-0 top-full mt-2 z-50 rounded-xl border shadow-2xl overflow-hidden divide-y backdrop-blur-xl animate-in fade-in-50 zoom-in-95 duration-150 ${
                        isLight 
                            ? 'bg-white border-slate-200 shadow-slate-300/40 divide-slate-100' 
                            : 'bg-slate-900 border-slate-700/80 shadow-black/80 divide-slate-800'
                    }`}>
                        {suggestions.map((item, idx) => (
                            <button
                                key={`${item.termo}-${idx}`}
                                type="button"
                                onClick={() => handleSelectSuggestion(item.termo)}
                                className={`w-full flex items-center justify-between px-4 py-2.5 text-left text-sm transition-colors group cursor-pointer ${
                                    isLight ? 'hover:bg-amber-50/80' : 'hover:bg-amber-500/10'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    <span className={`font-semibold ${
                                        isLight ? 'text-slate-800 group-hover:text-amber-700' : 'text-white group-hover:text-amber-300'
                                    }`}>
                                        {item.termo}
                                    </span>
                                    {item.pos && (
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                            isLight ? 'text-slate-600 bg-slate-100' : 'text-slate-400 bg-slate-800'
                                        }`}>
                                            {item.pos}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    {item.is_coloquial ? (
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${
                                            isLight 
                                                ? 'text-rose-700 bg-rose-50 border-rose-200 font-bold' 
                                                : 'text-rose-300 bg-rose-500/20 border-rose-500/30'
                                        }`}>
                                            gíria
                                        </span>
                                    ) : null}
                                    <span className={`text-xs font-mono ${
                                        isLight ? 'text-slate-500 group-hover:text-amber-700' : 'text-slate-400 group-hover:text-amber-300'
                                    }`}>
                                        {item.silabas_qtd} {item.silabas_qtd === 1 ? 'sílaba' : 'sílabas'}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </form>

            {/* ── MODOS E FILTROS EM PÍLULAS ── */}
            <div className="flex flex-col gap-3">
                {/* Linha 1: Modo Semântico + Tipo de Rima */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    {/* Pílulas de Seleção de Modo ou Tipo de Expressão */}
                    {buscaModo === 'expressao' ? (
                        <div className={`flex flex-wrap items-center gap-1.5 p-1 rounded-xl border ${
                            isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-900/80 border-slate-800'
                        }`}>
                            <button
                                type="button"
                                onClick={() => onTipoExpressaoChange?.('todas')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    tipoExpressao === 'todas'
                                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                                        : isLight 
                                            ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                Todas
                            </button>
                            <button
                                type="button"
                                onClick={() => onTipoExpressaoChange?.('idiomatica')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    tipoExpressao === 'idiomatica'
                                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                                        : isLight 
                                            ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <span>💬</span>
                                Idiomáticas
                            </button>
                            <button
                                type="button"
                                onClick={() => onTipoExpressaoChange?.('giria')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    tipoExpressao === 'giria'
                                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                                        : isLight 
                                            ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <span>🔥</span>
                                Gírias
                            </button>
                            <button
                                type="button"
                                onClick={() => onTipoExpressaoChange?.('proverbio')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    tipoExpressao === 'proverbio'
                                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                                        : isLight 
                                            ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <span>📜</span>
                                Provérbios
                            </button>
                            <button
                                type="button"
                                onClick={() => onTipoExpressaoChange?.('locucao')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    tipoExpressao === 'locucao'
                                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                                        : isLight 
                                            ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <span>💡</span>
                                Locuções
                            </button>
                        </div>
                    ) : (
                        <div className={`flex flex-wrap items-center gap-1.5 p-1 rounded-xl border ${
                            isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-900/80 border-slate-800'
                        }`}>
                            <button
                                type="button"
                                onClick={() => onTipoChange('geral')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    tipo === 'geral'
                                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                                        : isLight 
                                            ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                Rimas Gerais
                            </button>
                            <button
                                type="button"
                                onClick={() => onTipoChange('sinonimos')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    tipo === 'sinonimos'
                                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                                        : isLight 
                                            ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <span>🔗</span>
                                Sinônimos com Rima
                            </button>
                            <button
                                type="button"
                                onClick={() => onTipoChange('antonimos')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    tipo === 'antonimos'
                                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                                        : isLight 
                                            ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <span>⚡</span>
                                Antônimos com Rima
                            </button>
                        </div>
                    )}

                    {/* Seletor Rima: Perfeita vs Aproximação vs Toante */}
                    <div className={`flex items-center gap-1 p-1 rounded-xl border ${
                        isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-900/80 border-slate-800'
                    }`}>
                        <button
                            type="button"
                            onClick={() => onModoChange('perfeita')}
                            title="Rima perfeita: consonância exata da vogal tônica até o fim"
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                modo === 'perfeita'
                                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                                    : isLight 
                                        ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                        >
                            Perfeita (Exata)
                        </button>
                        <button
                            type="button"
                            onClick={() => onModoChange('aproximada')}
                            title="Rima por aproximação: consonância equivalente e sons aproximados (ex: palácio e ginásio, casa e massa, vida e fita)"
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                modo === 'aproximada'
                                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                                    : isLight 
                                        ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                        >
                            Aproximação
                        </button>
                        <button
                            type="button"
                            onClick={() => onModoChange('toante')}
                            title="Rima toante (asonante): combina o esqueleto de vogais (ex: peito e vejo)"
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                modo === 'toante'
                                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                                    : isLight 
                                        ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                        >
                            Toante (Asonante / Moderna)
                        </button>
                    </div>
                </div>

                {/* Linha 2: Filtros de Métrica e Regionalismo */}
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    {/* Dropdown Métrica */}
                    <div className={`flex items-center gap-1.5 border px-3 py-1.5 rounded-xl ${
                        isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-900/80 border-slate-800'
                    }`}>
                        <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500" />
                        <span className={`font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Métrica:</span>
                        <select
                            value={silabas}
                            onChange={(e) => onSilabasChange(e.target.value)}
                            className={`bg-transparent font-semibold focus:outline-none cursor-pointer pr-1 ${
                                isLight ? 'text-slate-800' : 'text-white'
                            }`}
                        >
                            <option value="" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>Todas as sílabas</option>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                                <option key={num} value={num} className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>
                                    {num} {num === 1 ? 'sílaba' : 'sílabas'} ({METRIC_NAMES[num] || `${num} sílabas`})
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Toggle Somente Gírias / Coloquiais */}
                    <button
                        type="button"
                        onClick={() => onSomenteColoquiaisChange(!somenteColoquiais)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                            somenteColoquiais
                                ? isLight 
                                    ? 'bg-rose-50 text-rose-700 border-rose-300 shadow-xs font-bold' 
                                    : 'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-sm shadow-rose-500/20 font-bold'
                                : isLight 
                                    ? 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-50 shadow-2xs' 
                                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-850'
                        }`}
                    >
                        <Flame className={`w-3.5 h-3.5 ${
                            somenteColoquiais 
                                ? isLight ? 'text-rose-600 fill-rose-600' : 'text-rose-400 fill-rose-400' 
                                : 'text-slate-400'
                        }`} />
                        <span>Somente Gírias & Expressões</span>
                    </button>

                    {/* Filtro Regionalismo / Região (Exibido apenas quando Somente Gírias & Expressões estiver selecionado) */}
                    {somenteColoquiais && (
                        <div className={`flex items-center gap-1.5 border px-3 py-1.5 rounded-xl shadow-sm animate-in fade-in duration-200 ${
                            isLight 
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                                : 'bg-slate-900/90 border-emerald-500/40 text-emerald-400'
                        }`}>
                            <MapPin className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
                            <span className={`font-medium ${isLight ? 'text-emerald-700' : 'text-emerald-400/90'}`}>Região:</span>
                            <select
                                value={regiao}
                                onChange={(e) => onRegiaoChange(e.target.value)}
                                className={`bg-transparent font-semibold focus:outline-none cursor-pointer pr-1 ${
                                    isLight ? 'text-emerald-950' : 'text-white'
                                }`}
                            >
                                <option value="Todas" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>Todas as regiões</option>
                                <option value="Geral" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>Geral (Nacional)</option>
                                <option value="Nordeste" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>🌵 Nordeste</option>
                                <option value="Sul" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>🧉 Sul</option>
                                <option value="Sudeste" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>🏙️ Sudeste</option>
                                <option value="Centro-Oeste" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>🌾 Centro-Oeste</option>
                                <option value="Norte" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'}>🌳 Norte</option>
                            </select>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
