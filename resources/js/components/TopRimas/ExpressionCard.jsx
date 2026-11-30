import React, { useState, memo } from 'react';
import { Copy, Check, MessageSquareQuote, Flame, BookOpen, MapPin, Plus, Info, Sparkles } from 'lucide-react';

const TIPO_CONFIG = {
    'giria': {
        label: 'Gíria',
        icon: '🔥',
        lightBadge: 'bg-rose-50 text-rose-700 border-rose-200 font-bold',
        darkBadge: 'bg-rose-500/15 text-rose-300 border-rose-500/30 font-semibold'
    },
    'proverbio': {
        label: 'Provérbio',
        icon: '📜',
        lightBadge: 'bg-violet-50 text-violet-700 border-violet-200 font-bold',
        darkBadge: 'bg-violet-500/15 text-violet-300 border-violet-500/30 font-semibold'
    },
    'locucao': {
        label: 'Locução',
        icon: '💡',
        lightBadge: 'bg-sky-50 text-sky-700 border-sky-200 font-bold',
        darkBadge: 'bg-sky-500/15 text-sky-300 border-sky-500/30 font-semibold'
    },
    'idiomatica': {
        label: 'Expressão',
        icon: '💬',
        lightBadge: 'bg-amber-50 text-amber-800 border-amber-200 font-bold',
        darkBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/30 font-semibold'
    }
};

function ExpressionCard({
    expressao,
    palavraFinal,
    silabasQtd,
    tipo = 'idiomatica',
    regiao = 'Geral',
    significado,
    exemploUso,
    foneticaRima,
    onOpenDetails,
    onInsertIntoDraft,
    onToast,
    isLight = false
}) {
    const [copied, setCopied] = useState(false);
    const [inserted, setInserted] = useState(false);

    const config = TIPO_CONFIG[tipo] || TIPO_CONFIG['idiomatica'];

    const handleCopy = async (e) => {
        e.stopPropagation();
        if (!expressao) return;

        let success = false;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(expressao);
                success = true;
            }
        } catch (err) {
            // fallback
        }

        if (!success) {
            try {
                const textArea = document.createElement('textarea');
                textArea.value = expressao;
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
                console.error('Falha ao copiar expressão:', err2);
            }
        }

        setCopied(true);
        if (onToast) onToast(`Expressão "${expressao}" copiada!`);
        setTimeout(() => setCopied(false), 1800);
    };

    const handleInsert = (e) => {
        e.stopPropagation();
        if (!expressao) return;
        if (onInsertIntoDraft) {
            onInsertIntoDraft(expressao);
            setInserted(true);
            if (onToast) onToast(`"${expressao}" inserida no rascunho!`);
            setTimeout(() => setInserted(false), 1800);
        }
    };

    const handleCardClick = () => {
        if (onOpenDetails) {
            onOpenDetails({
                expressao,
                palavraFinal,
                silabasQtd,
                tipo,
                regiao,
                significado,
                exemploUso,
                foneticaRima
            });
        }
    };

    // Renderiza a expressão com a terminação da última palavra em destaque
    const renderExpressionWithHighlight = () => {
        if (!expressao) return null;

        // Separa a última palavra do restante da frase
        const parts = expressao.trim().split(/\s+/);
        if (parts.length <= 1) {
            return (
                <span className={`font-bold text-sm sm:text-base ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {expressao}
                </span>
            );
        }

        const lastWord = parts[parts.length - 1];
        const leadingText = parts.slice(0, parts.length - 1).join(' ') + ' ';

        // Destaque da rima na última palavra
        const w = lastWord.toLowerCase();
        const len = w.length;
        const vowels = 'aáàãâeéêiíoóõôuúü';
        const accents = 'áàãâéêíóõôú';

        let tonicIdx = -1;
        for (let i = len - 1; i >= 0; i--) {
            if (accents.includes(w[i])) {
                tonicIdx = i;
                break;
            }
        }

        if (tonicIdx === -1) {
            const isOxitona = /[rlzxiu]$/.test(w) || /(is|us|im|um|ins|uns)$/.test(w);
            const vowelIndices = [];
            for (let i = 0; i < len; i++) {
                if (vowels.includes(w[i])) vowelIndices.push(i);
            }

            if (vowelIndices.length <= 1) {
                tonicIdx = vowelIndices[0] ?? 0;
            } else if (isOxitona) {
                tonicIdx = vowelIndices[vowelIndices.length - 1];
            } else {
                tonicIdx = vowelIndices[vowelIndices.length - 2] ?? 0;
            }
        }

        if (tonicIdx < 0 || tonicIdx >= len) {
            tonicIdx = Math.max(0, len - 2);
        }

        const prefixLast = lastWord.slice(0, tonicIdx);
        const suffixLast = lastWord.slice(tonicIdx);

        return (
            <span className={`font-semibold text-sm sm:text-base tracking-tight leading-snug ${
                isLight ? 'text-slate-800 group-hover:text-amber-800' : 'text-slate-100 group-hover:text-amber-200'
            }`}>
                <span>{leadingText}</span>
                <span>{prefixLast}</span>
                <span className={`font-extrabold underline decoration-2 underline-offset-4 ${
                    isLight ? 'text-amber-600 decoration-amber-500/70' : 'text-amber-400 decoration-amber-500/60'
                }`}>
                    {suffixLast}
                </span>
            </span>
        );
    };

    // Limpeza de texto genérico para exibição direta e concisa
    const cleanSignificado = (significado || '')
        .replace(/^Entrada catalogada no Wikcionário sob ['"]?/i, '')
        .replace(/\s*\(Português\)['"]?\./i, '')
        .replace(/^['"]|['"]\.?$/g, '')
        .replace(/^[•\-\*]\s*/, '')
        .trim();

    return (
        <div
            onClick={handleCardClick}
            className={`group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 cursor-pointer select-none shadow-xs hover:shadow-md ${
                isLight
                    ? 'bg-white hover:bg-amber-50/40 border-slate-200 hover:border-amber-300 text-slate-800'
                    : 'bg-slate-900/90 hover:bg-slate-850/90 border-slate-800 hover:border-amber-500/50 text-white shadow-black/40'
            }`}
        >
            {/* Topo do Card: Badges de Tipo, Região e Métrica */}
            <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Badge do Tipo */}
                    <span className={`text-[10px] px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                        isLight ? config.lightBadge : config.darkBadge
                    }`}>
                        <span>{config.icon}</span>
                        <span>{config.label}</span>
                    </span>

                    {/* Badge de Região (se houver especificação) */}
                    {regiao && regiao !== 'Geral' && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md border flex items-center gap-0.5 ${
                            isLight
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-medium'
                                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25 font-medium'
                        }`}>
                            <MapPin className="w-2.5 h-2.5" />
                            <span>{regiao}</span>
                        </span>
                    )}
                </div>

                {/* Métrica de Sílabas Poéticas */}
                <div className={`text-[11px] font-mono px-2 py-0.5 rounded-lg border font-semibold shrink-0 ${
                    isLight 
                        ? 'bg-slate-100 text-slate-600 border-slate-200' 
                        : 'bg-slate-800/80 text-amber-300 border-slate-700/60'
                }`}
                title="Métrica poética exata calculada com sinalefas"
                >
                    {silabasQtd} {silabasQtd === 1 ? 'sílaba' : 'sílabas'}
                </div>
            </div>

            {/* Centro: Texto da Expressão com Rima em Destaque */}
            <div className="my-1.5 flex-1 flex flex-col justify-center">
                <div className="flex items-start gap-2">
                    <MessageSquareQuote className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isLight ? 'text-amber-500' : 'text-amber-400/80'
                    }`} />
                    <div className="flex-1">
                        {renderExpressionWithHighlight()}
                    </div>
                </div>

                {/* Pequeno resumo do significado se disponível */}
                {cleanSignificado && (
                    <p className={`text-xs mt-2 line-clamp-2 italic font-serif pl-6 ${
                        isLight ? 'text-slate-500' : 'text-slate-400'
                    }`}>
                        "{cleanSignificado}"
                    </p>
                )}
            </div>

            {/* Rodapé: Ações Rápidas (Copiar, Inserir no Rascunho, Detalhes) */}
            <div className={`flex items-center justify-between pt-2.5 mt-2 border-t text-xs ${
                isLight ? 'border-slate-100 text-slate-500' : 'border-slate-800/80 text-slate-400'
            }`}>
                <button
                    type="button"
                    onClick={handleCardClick}
                    className={`flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        isLight ? 'hover:text-amber-600' : 'hover:text-amber-300'
                    }`}
                    title="Ver significado e exemplo de uso"
                >
                    <Info className="w-3 h-3" />
                    <span>Significado</span>
                </button>

                <div className="flex items-center gap-1.5">
                    {/* Botão Copiar */}
                    <button
                        type="button"
                        onClick={handleCopy}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 text-[11px] font-medium ${
                            copied
                                ? isLight
                                    ? 'bg-emerald-100 text-emerald-800 font-bold'
                                    : 'bg-emerald-500/20 text-emerald-400 font-bold'
                                : isLight
                                    ? 'hover:bg-slate-100 text-slate-600 hover:text-slate-900'
                                    : 'hover:bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                        title="Copiar expressão inteira"
                    >
                        {copied ? (
                            <>
                                <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5]" />
                                <span className="text-emerald-500 font-bold">Copiado</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copiar</span>
                            </>
                        )}
                    </button>

                    {/* Botão Inserir no Bloco do Compositor */}
                    {onInsertIntoDraft && (
                        <button
                            type="button"
                            onClick={handleInsert}
                            className={`px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 text-[11px] font-semibold active:scale-95 ${
                                inserted
                                    ? isLight
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-emerald-500 text-slate-950 font-bold'
                                    : isLight
                                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300/80 shadow-2xs'
                                        : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30'
                            }`}
                            title="Inserir expressão no Bloco de Notas do Compositor"
                        >
                            {inserted ? (
                                <>
                                    <Check className="w-3 h-3 stroke-[2.5]" />
                                    <span>Inserido!</span>
                                </>
                            ) : (
                                <>
                                    <Plus className="w-3 h-3 stroke-[2.5]" />
                                    <span>Inserir</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default memo(ExpressionCard);
