import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
    X, Sparkles, Copy, Check, ExternalLink, Plus, BookOpen, 
    Compass, Feather, RefreshCw, MessageSquareQuote, Lightbulb, Music, Search, Globe
} from 'lucide-react';

export default function VerseMeaningModal({
    isOpen,
    verso,
    onClose,
    onInsertSuggestion,
    onToast,
    isLight = false
}) {
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    const [copiedSuggestionIndex, setCopiedSuggestionIndex] = useState(null);
    const [insertedSuggestionIndex, setInsertedSuggestionIndex] = useState(null);

    // Consulta à API quando o verso é alterado ou modal aberto
    useEffect(() => {
        if (!isOpen || !verso) {
            setData(null);
            setError(null);
            return;
        }

        let isMounted = true;
        setLoading(true);
        setError(null);

        const fetchMeaning = async () => {
            try {
                const res = await fetch(`/api/v1/top-rimas/verso/significado?verso=${encodeURIComponent(verso)}`, {
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                if (!res.ok) {
                    throw new Error('Não foi possível obter o significado no momento');
                }

                const result = await res.json();
                if (isMounted) {
                    setData(result);
                }
            } catch (err) {
                if (isMounted) {
                    console.error('Erro ao consultar significado:', err);
                    setError(err.message || 'Erro ao consultar');
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchMeaning();

        return () => {
            isMounted = false;
        };
    }, [isOpen, verso]);

    // Bloqueia scroll do body e escuta ESC
    useEffect(() => {
        if (!isOpen) return;
        if (typeof document === 'undefined') return;

        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = originalOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen || !verso) return null;

    const searchUrl = data?.search_url || data?.google_search_url || `https://www.google.com/search?q=${encodeURIComponent('significado frase ' + verso)}`;

    const handleCopyAll = async () => {
        if (!data) return;
        const textToCopy = `Verso: "${verso}"\n\nSignificado:\n${data.significado}\n\nSentido Poético:\n${data.sentido_poetico || ''}\n\nOrigem:\n${data.origem_contexto || ''}`;

        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(textToCopy);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
                if (onToast) onToast('Explicação completa copiada!');
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleCopySuggestion = async (sugg, index) => {
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(sugg);
                setCopiedSuggestionIndex(index);
                setTimeout(() => setCopiedSuggestionIndex(null), 2000);
                if (onToast) onToast(`Verso sugerido copiado: "${sugg}"`);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleInsert = (sugg, index) => {
        if (onInsertSuggestion) {
            onInsertSuggestion(sugg);
            setInsertedSuggestionIndex(index);
            setTimeout(() => setInsertedSuggestionIndex(null), 2000);
            if (onToast) onToast(`Verso inserido no seu Bloco do Compositor! ✨`);
        }
    };

    const modalMarkup = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4">
            {/* Backdrop com blur */}
            <div 
                className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
                onClick={onClose}
            />

            {/* Modal Dialog */}
            <div 
                className={`relative w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden z-10 flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200 ${
                    isLight 
                        ? 'bg-white border-slate-200 text-slate-800' 
                        : 'bg-slate-900 border-slate-700/80 text-white shadow-black/80'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className={`flex items-start justify-between p-5 border-b shrink-0 ${
                    isLight ? 'border-slate-100 bg-slate-50/70' : 'border-slate-800 bg-slate-950/70'
                }`}>
                    <div className="space-y-1.5 flex-1 pr-3 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold border flex items-center gap-1.5 bg-amber-500/10 text-amber-400 border-amber-500/30">
                                <Search className="w-3 h-3 text-amber-400" />
                                <span>Pesquisa & Semântica</span>
                            </span>

                            {data?.fonte && (
                                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                                    isLight ? 'bg-slate-100 text-slate-500 border-slate-200' : 'bg-slate-800 text-slate-400 border-slate-700'
                                }`}>
                                    {data.fonte}
                                </span>
                            )}
                        </div>

                        <h3 className={`font-black text-lg sm:text-xl tracking-tight leading-snug break-words ${
                            isLight ? 'text-slate-900' : 'text-white'
                        }`}>
                            Significado do Verso
                        </h3>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                            isLight ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                        title="Fechar (Esc)"
                        aria-label="Fechar"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Verso em Destaque */}
                <div className={`px-5 py-4 border-b shrink-0 ${
                    isLight ? 'bg-amber-50/60 border-amber-200/50' : 'bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-amber-500/20'
                }`}>
                    <div className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20 mt-0.5">
                            <span className="font-sans font-black text-[12px] leading-none">i</span>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-500 mb-0.5">
                                Frase consultada:
                            </p>
                            <p className={`text-base sm:text-lg font-serif font-bold italic leading-relaxed ${
                                isLight ? 'text-slate-900' : 'text-amber-200'
                            }`}>
                                "{verso}"
                            </p>
                        </div>
                    </div>
                </div>

                {/* Conteúdo com Scroll */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar">
                    {loading && (
                        <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                            <div className="relative">
                                <div className="w-12 h-12 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <p className={`text-sm font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                                    Consultando significado da frase...
                                </p>
                                <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                    Pesquisando na web por sabedoria popular, sentido poético e métrica
                                </p>
                            </div>
                        </div>
                    )}

                    {error && !loading && (
                        <div className={`p-4 rounded-2xl border text-sm space-y-3 ${
                            isLight ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-rose-950/40 border-rose-800 text-rose-200'
                        }`}>
                            <p className="font-semibold">
                                Não foi possível obter a resposta completa no momento.
                            </p>
                            <p className="text-xs opacity-90">
                                Você pode pesquisar diretamente na web através do botão abaixo:
                            </p>
                            <a
                                href={searchUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition-colors"
                            >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Pesquisar na Web ↗</span>
                            </a>
                        </div>
                    )}

                    {data && !loading && (
                        <>
                            {/* Card 1: Significado Central */}
                            <div className={`p-4 rounded-2xl border transition-all ${
                                isLight 
                                    ? 'bg-slate-50/80 border-slate-200' 
                                    : 'bg-slate-950/60 border-slate-800/80'
                            }`}>
                                <div className="flex items-center gap-2 mb-2 text-xs font-bold text-amber-400">
                                    <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                                    <span>Significado & Sabedoria Popular</span>
                                </div>
                                <p className={`text-sm leading-relaxed ${
                                    isLight ? 'text-slate-700' : 'text-slate-200'
                                }`}>
                                    {data.significado}
                                </p>
                            </div>

                            {/* Card 2: Sentido Poético & Musical */}
                            {data.sentido_poetico && (
                                <div className={`p-4 rounded-2xl border transition-all ${
                                    isLight 
                                        ? 'bg-amber-50/40 border-amber-200/60' 
                                        : 'bg-amber-500/5 border-amber-500/20'
                                }`}>
                                    <div className="flex items-center gap-2 mb-2 text-xs font-bold text-amber-400">
                                        <Music className="w-4 h-4 text-amber-400 shrink-0" />
                                        <span>Sentido Poético na Canção</span>
                                    </div>
                                    <p className={`text-sm leading-relaxed ${
                                        isLight ? 'text-slate-700' : 'text-slate-200'
                                    }`}>
                                        {data.sentido_poetico}
                                    </p>
                                </div>
                            )}

                            {/* Card 3: Origem & Contexto Cultural */}
                            {data.origem_contexto && (
                                <div className={`p-4 rounded-2xl border transition-all ${
                                    isLight 
                                        ? 'bg-slate-50/80 border-slate-200' 
                                        : 'bg-slate-950/60 border-slate-800/80'
                                }`}>
                                    <div className="flex items-center gap-2 mb-2 text-xs font-bold text-amber-400">
                                        <Compass className="w-4 h-4 text-amber-400 shrink-0" />
                                        <span>Origem & Tradição Oral</span>
                                    </div>
                                    <p className={`text-sm leading-relaxed ${
                                        isLight ? 'text-slate-700' : 'text-slate-200'
                                    }`}>
                                        {data.origem_contexto}
                                    </p>
                                </div>
                            )}

                            {/* Card 4: Referências Encontradas na Pesquisa Web */}
                            {data.resultados_pesquisa && data.resultados_pesquisa.length > 0 && (
                                <div className={`p-4 rounded-2xl border transition-all ${
                                    isLight 
                                        ? 'bg-slate-50/80 border-slate-200' 
                                        : 'bg-slate-950/60 border-slate-800/80'
                                }`}>
                                    <div className="flex items-center justify-between mb-2.5">
                                        <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                                            <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                                            <span>Resultados da Pesquisa Web</span>
                                        </div>
                                        <span className="text-[10px] text-slate-400">
                                            Fontes da internet
                                        </span>
                                    </div>
                                    <div className="space-y-2">
                                        {data.resultados_pesquisa.map((res, rIdx) => (
                                            <div 
                                                key={rIdx}
                                                className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                                                    isLight 
                                                        ? 'bg-white border-slate-200' 
                                                        : 'bg-slate-900/90 border-slate-800'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className={`font-bold line-clamp-1 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                                                        {res.titulo || 'Referência Web'}
                                                    </p>
                                                    {res.link && (
                                                        <a 
                                                            href={res.link} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="text-amber-400 hover:text-amber-300 flex items-center gap-0.5 text-[11px] font-semibold shrink-0"
                                                            title="Ver página de origem"
                                                        >
                                                            <span>Acessar</span>
                                                            <ExternalLink className="w-3 h-3" />
                                                        </a>
                                                    )}
                                                </div>
                                                <p className={`text-[11px] leading-relaxed italic ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                                    "{res.snippet}"
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Card 5: Sugestões de Continuidade para o Compositor */}
                            {data.sugestoes_continuidade && data.sugestoes_continuidade.length > 0 && (
                                <div className={`p-4 rounded-2xl border transition-all ${
                                    isLight 
                                        ? 'bg-slate-50/80 border-slate-200' 
                                        : 'bg-slate-950/80 border-slate-800/80'
                                }`}>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                                            <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                                            <span>Ideias de Continuidade & Rimas</span>
                                        </div>
                                        <span className="text-[10px] text-slate-400">
                                            Próximos versos sugeridos
                                        </span>
                                    </div>

                                    <div className="space-y-2">
                                        {data.sugestoes_continuidade.map((sugg, idx) => (
                                            <div 
                                                key={idx}
                                                className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs transition-all ${
                                                    isLight 
                                                        ? 'bg-white border-slate-200 hover:border-amber-300' 
                                                        : 'bg-slate-900 border-slate-800 hover:border-amber-500/40'
                                                }`}
                                            >
                                                <p className={`font-medium flex-1 italic ${
                                                    isLight ? 'text-slate-800' : 'text-slate-200'
                                                }`}>
                                                    "{sugg}"
                                                </p>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopySuggestion(sugg, idx)}
                                                        className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                                                            copiedSuggestionIndex === idx
                                                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30 font-bold'
                                                                : isLight
                                                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200'
                                                                    : 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700'
                                                        }`}
                                                        title="Copiar verso sugerido"
                                                    >
                                                        {copiedSuggestionIndex === idx ? (
                                                            <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5]" />
                                                        ) : (
                                                            <Copy className="w-3.5 h-3.5" />
                                                        )}
                                                    </button>

                                                    {onInsertSuggestion && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleInsert(sugg, idx)}
                                                            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                                                                insertedSuggestionIndex === idx
                                                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                                                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400'
                                                            }`}
                                                            title="Inserir este verso no seu rascunho"
                                                        >
                                                            {insertedSuggestionIndex === idx ? (
                                                                <>
                                                                    <Check className="w-3 h-3 stroke-[2.5]" />
                                                                    <span>Inserido!</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Plus className="w-3 h-3" />
                                                                    <span>Inserir</span>
                                                                </>
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Tags e Palavras-Chave */}
                            {data.palavras_chave && data.palavras_chave.length > 0 && (
                                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                                        Campos Semânticos:
                                    </span>
                                    {data.palavras_chave.map((tag, i) => (
                                        <span 
                                            key={i}
                                            className={`text-[11px] px-2 py-0.5 rounded-md border font-medium ${
                                                isLight 
                                                    ? 'bg-slate-100 text-slate-600 border-slate-200' 
                                                    : 'bg-slate-800/80 text-amber-300 border-slate-700/60'
                                            }`}
                                        >
                                            #{tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className={`p-4 border-t flex flex-wrap items-center justify-between gap-2 shrink-0 ${
                    isLight ? 'border-slate-100 bg-slate-50' : 'border-slate-800 bg-slate-950'
                }`}>
                    {/* Botão Pesquisar na Web */}
                    <a
                        href={searchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            isLight
                                ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-2xs'
                                : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700 shadow-2xs'
                        }`}
                        title="Abrir pesquisa correspondente na web"
                    >
                        <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                        <span>Pesquisar na Web ↗</span>
                    </a>

                    <div className="flex items-center gap-2">
                        {data && (
                            <button
                                type="button"
                                onClick={handleCopyAll}
                                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                    copied
                                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                        : isLight
                                            ? 'bg-slate-200 hover:bg-slate-300 text-slate-800 border-slate-300'
                                            : 'bg-slate-800 hover:bg-slate-750 text-white border-slate-700'
                                }`}
                            >
                                {copied ? (
                                    <>
                                        <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5]" />
                                        <span>Copiado!</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Copiar Tudo</span>
                                    </>
                                )}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all cursor-pointer active:scale-95 shadow-md shadow-amber-500/20"
                        >
                            Fechar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    return typeof document !== 'undefined' ? createPortal(modalMarkup, document.body) : null;
}
