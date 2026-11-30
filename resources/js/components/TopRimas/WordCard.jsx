import React, { useState, memo } from 'react';
import { Copy, Check, Flame, MapPin } from 'lucide-react';

const ABREVIACOES_GRAMATICAIS = {
    'substantivo': 'subst.',
    'adjetivo': 'adj.',
    'verbo': 'v.',
    'advérbio': 'adv.',
    'preposição': 'prep.',
    'pronome': 'pron.',
    'conjunção': 'conj.',
    'interjeição': 'interj.',
    'numeral': 'num.',
    'artigo': 'art.'
};

function WordCard({
    palavra,
    silabasQtd,
    classeGramatical,
    regiao,
    isColoquial,
    lemaId,
    foneticaRima,
    modoRima,
    onOpenLema,
    onToast,
    isLight = false
}) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async (e) => {
        e.stopPropagation();
        if (!palavra) return;

        let success = false;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(palavra);
                success = true;
            }
        } catch (err) {
            // fallback
        }

        if (!success) {
            try {
                const textArea = document.createElement('textarea');
                textArea.value = palavra;
                textArea.style.position = 'fixed';
                textArea.style.left = '-999999px';
                textArea.style.top = '-999999px';
                textArea.setAttribute('readonly', '');
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                success = true;
            } catch (err2) {
                console.error('Falha ao copiar:', err2);
            }
        }

        setCopied(true);
        if (onToast) onToast(`"${palavra}" copiado!`);
        setTimeout(() => setCopied(false), 1800);
    };

    const handleCardClick = () => {
        if (onOpenLema) {
            onOpenLema(lemaId, palavra);
        }
    };

    // Abreviação inteligente da classe gramatical a depender do comprimento da palavra e da classe
    const getClasseFormatada = () => {
        if (!classeGramatical) return null;
        const lower = classeGramatical.toLowerCase().trim();
        const palavraLen = palavra ? palavra.length : 0;

        // Se for 1 sílaba (grid de 4 colunas no mobile), abreviação ultra-compacta
        if (silabasQtd === 1) {
            if (lower === 'substantivo') return 's.';
            if (lower === 'verbo') return 'v.';
            if (lower === 'adjetivo') return 'adj.';
            return ABREVIACOES_GRAMATICAIS[lower] || lower;
        }

        // Se a palavra for longa (>= 8 letras) e a classe for substantivo, usa forma ultracompacta "s."
        if (palavraLen >= 8 && lower === 'substantivo') {
            return 's.';
        }
        
        return ABREVIACOES_GRAMATICAIS[lower] || classeGramatical;
    };

    // Destaque visual inteligente da terminação que rima (a partir da vogal tônica)
    const renderWordWithHighlight = () => {
        if (!palavra) return null;

        const w = palavra.toLowerCase();
        const len = w.length;
        const vowels = 'aáàãâeéêiíoóõôuúü';
        const accents = 'áàãâéêíóõôú';

        let tonicIdx = -1;

        // 1. Vogal acentuada explícita
        for (let i = len - 1; i >= 0; i--) {
            if (accents.includes(w[i])) {
                tonicIdx = i;
                break;
            }
        }

        // 2. Regras naturais da fonética portuguesa sem acento
        if (tonicIdx === -1) {
            const isOxitona = /[rlzxiu]$/.test(w) || /(is|us|im|um|ins|uns)$/.test(w);
            const vowelIndices = [];
            for (let i = 0; i < len; i++) {
                if (vowels.includes(w[i])) {
                    vowelIndices.push(i);
                }
            }

            if (vowelIndices.length <= 1) {
                tonicIdx = vowelIndices[0] ?? 0;
            } else if (isOxitona) {
                tonicIdx = vowelIndices[vowelIndices.length - 1];
                if (tonicIdx > 0 && vowelIndices.includes(tonicIdx - 1) && (w[tonicIdx] === 'i' || w[tonicIdx] === 'u')) {
                    tonicIdx = tonicIdx - 1;
                }
            } else {
                const vPos = vowelIndices.length - 2;
                tonicIdx = vowelIndices[vPos];
                if (tonicIdx > 0 && vowelIndices.includes(tonicIdx - 1) && (w[tonicIdx] === 'i' || w[tonicIdx] === 'u')) {
                    tonicIdx = tonicIdx - 1;
                }
            }
        }

        if (tonicIdx < 0 || tonicIdx >= len) {
            tonicIdx = Math.max(0, len - 2);
        }

        const prefix = palavra.slice(0, tonicIdx);
        const suffix = palavra.slice(tonicIdx);

        return (
            <span className={`font-bold ${silabasQtd === 1 ? 'text-xs sm:text-base' : 'text-sm sm:text-base'} tracking-tight transition-colors ${
                isLight 
                    ? 'text-slate-800 group-hover:text-amber-700' 
                    : 'text-white group-hover:text-amber-300'
            }`}>
                {prefix}
                <span className={`font-extrabold underline decoration-2 underline-offset-4 ${
                    isLight 
                        ? 'text-amber-600 decoration-amber-500/70' 
                        : 'text-amber-400 decoration-amber-500/50'
                }`}>
                    {suffix}
                </span>
            </span>
        );
    };

    const hasColoquial = Boolean(isColoquial) && isColoquial !== '0';
    const classeFormatada = getClasseFormatada();

    return (
        <div 
            onClick={handleCardClick}
            className={`group relative flex items-center justify-between h-[42px] min-h-[42px] max-h-[42px] sm:h-[46px] sm:min-h-[46px] sm:max-h-[46px] px-2 sm:px-3 rounded-xl border transition-all duration-200 cursor-pointer select-none overflow-hidden ${
                isLight 
                    ? 'bg-white hover:bg-slate-50 border-slate-200 hover:border-amber-400 shadow-xs hover:shadow-md hover:shadow-amber-500/5' 
                    : 'bg-slate-900/90 hover:bg-slate-850 border-slate-800 hover:border-amber-500/50 shadow-sm hover:shadow-lg hover:shadow-amber-500/5 backdrop-blur-sm'
            }`}
            title={`Clique para ver definições e significado de "${palavra}"`}
        >
            {/* Palavra e Classe Gramatical / Badges em Linha Única sem quebra */}
            <div className="flex-1 min-w-0 pr-0.5 group-hover:pr-9 transition-all duration-200">
                <div className="flex items-center gap-1 sm:gap-2 flex-nowrap overflow-hidden">
                    <div className="truncate shrink-0">
                        {renderWordWithHighlight()}
                    </div>

                    {classeFormatada && (
                        <span 
                            title={`Classe gramatical: ${classeGramatical}`}
                            className={`text-[9px] sm:text-[10px] font-medium px-1 sm:px-1.5 py-0.2 sm:py-0.5 rounded border shrink-0 whitespace-nowrap ${
                                isLight 
                                    ? 'bg-slate-100 text-slate-600 border-slate-200/90' 
                                    : 'bg-slate-800/90 text-slate-400 border-slate-700/60'
                            }`}
                        >
                            {classeFormatada}
                        </span>
                    )}

                    {hasColoquial ? (
                        <span className={`text-[9px] px-1 py-0.2 rounded border shrink-0 whitespace-nowrap ${
                            isLight 
                                ? 'text-rose-700 bg-rose-50 border-rose-200 font-bold' 
                                : 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                        }`}>
                            gíria
                        </span>
                    ) : null}

                    {regiao && regiao !== 'Geral' && !hasColoquial ? (
                        <span className={`text-[9px] px-1 py-0.2 rounded border shrink-0 whitespace-nowrap ${
                            isLight 
                                ? 'text-emerald-700 bg-emerald-50 border-emerald-200 font-bold' 
                                : 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30'
                        }`}>
                            {regiao}
                        </span>
                    ) : null}
                </div>
            </div>

            {/* Botão de Cópia: Ocultado por padrão, revelado com micro-interação no hover */}
            <div 
                className={`absolute right-2 top-1/2 -translate-y-1/2 z-10 transition-all duration-200 ease-out ${
                    copied 
                        ? 'opacity-100 scale-100 pointer-events-auto' 
                        : 'opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 pointer-events-none group-hover:pointer-events-auto'
                }`}
            >
                {/* Micro-badge de confirmação flutuante "Copiado!" */}
                {copied && (
                    <div className={`absolute -top-7 right-0 text-[9px] font-black px-1.5 py-0.5 rounded-md whitespace-nowrap animate-in fade-in zoom-in-75 duration-150 flex items-center gap-0.5 pointer-events-none ${
                        isLight 
                            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30' 
                            : 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30'
                    }`}>
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                        <span>Copiado!</span>
                    </div>
                )}

                <button
                    type="button"
                    onClick={handleCopy}
                    title={copied ? 'Copiado!' : `Copiar "${palavra}"`}
                    className={`relative p-1.5 rounded-lg border transition-all duration-200 flex items-center justify-center cursor-pointer ${
                        copied 
                            ? isLight 
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-300 shadow-xs scale-110' 
                                : 'bg-emerald-500/25 text-emerald-400 border-emerald-500/60 shadow-md shadow-emerald-500/20 scale-110' 
                            : isLight 
                                ? 'bg-white hover:bg-amber-50 text-slate-400 hover:text-amber-600 border-slate-200 hover:border-amber-300 hover:scale-110 active:scale-90 shadow-2xs' 
                                : 'bg-slate-950/85 hover:bg-amber-500/15 text-slate-400 hover:text-amber-300 border-slate-700/80 hover:border-amber-500/50 hover:scale-110 active:scale-90 shadow-sm'
                    }`}
                >
                    {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500 animate-in zoom-in spin-in-45 duration-150 stroke-[2.5]" />
                    ) : (
                        <Copy className="w-3.5 h-3.5 transition-transform duration-150" />
                    )}
                </button>
            </div>
        </div>
    );
}

export default memo(WordCard);
