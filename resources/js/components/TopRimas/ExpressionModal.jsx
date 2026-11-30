import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, MessageSquareQuote, Copy, Check, Plus, BookOpen, MapPin, Sparkles, RefreshCw, Feather } from 'lucide-react';

const TIPO_DETAILS = {
    'giria': { label: 'Gíria & Linguagem Popular', icon: '🔥', desc: 'Construção linguística informal, de rua ou típica de um determinado grupo social ou cultural.' },
    'proverbio': { label: 'Provérbio / Ditado Popular', icon: '📜', desc: 'Sentença curta, de sabedoria ancestral ou moralidade popular, transmitida oralmente entre gerações.' },
    'locucao': { label: 'Locução Gramatical / Frase Feita', icon: '💡', desc: 'Reunião fixa de palavras que funciona conjuntamente com valor de substantivo, adjetivo ou advérbio.' },
    'idiomatica': { label: 'Expressão Idiomática', icon: '💬', desc: 'Expressão cujo sentido global figurado não pode ser deduzido pelo significado isolado de suas palavras literais.' }
};

const isFallbackDefinition = (def) => {
    if (!def) return true;
    const s = def.trim().toLowerCase();
    if (s.startsWith('entrada catalogada') || s.startsWith('expressão verbal e locução') || s.startsWith('ditado popular e provérbio')) {
        return true;
    }
    const simpleTags = [
        'locução adjetiva', 'locução substantiva', 'locução adverbial', 
        'locução verbal', 'locução interjetiva', 'locução conjuntiva', 
        'locução prepositiva', 'locução', 'expressão verbal', 
        'expressão idiomática', 'expressão', 'gíria popular', 
        'gíria', 'provérbio popular', 'provérbio', 'ditado popular'
    ];
    return simpleTags.includes(s);
};

export default function ExpressionModal({
    expression,
    onClose,
    onInsertIntoDraft,
    onUpdateExpression,
    onToast,
    isLight = false
}) {
    const [currentExpr, setCurrentExpr] = useState(expression);
    const [loadingEnrichment, setLoadingEnrichment] = useState(false);
    const [copied, setCopied] = useState(false);
    const [inserted, setInserted] = useState(false);

    // Atualiza estado local se a prop expression mudar
    useEffect(() => {
        if (expression) {
            setCurrentExpr(expression);
        }
    }, [expression]);

    // Pesquisa online sob demanda para enriquecer o significado quando for apenas uma tag/classificação simples
    useEffect(() => {
        if (!expression) return;

        const needsLookup = isFallbackDefinition(expression.significado) || !expression.exemplo_uso;
        if (!needsLookup) return;

        setLoadingEnrichment(true);
        const exprParam = encodeURIComponent(expression.expressao);
        const idParam = expression.id || 0;

        fetch(`/api/v1/top-rimas/expressao/${idParam}/detalhes?expressao=${exprParam}`)
            .then(res => {
                if (!res.ok) throw new Error('Não foi possível enriquecer online');
                return res.json();
            })
            .then(data => {
                if (data && data.significado) {
                    setCurrentExpr(prev => ({
                        ...prev,
                        significado: data.significado,
                        exemplo_uso: data.exemplo_uso || prev?.exemplo_uso,
                        tipo: data.tipo || prev?.tipo,
                        is_enriquecido: true
                    }));
                    if (onUpdateExpression) {
                        onUpdateExpression(data);
                    }
                }
            })
            .catch(err => {
                console.warn('TopRimas: enriquecimento online de expressão não disponível:', err.message);
            })
            .finally(() => {
                setLoadingEnrichment(false);
            });
    }, [expression?.expressao, expression?.id]);

    useEffect(() => {
        if (!expression) return;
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
    }, [expression, onClose]);

    if (!currentExpr) return null;

    const {
        expressao,
        palavraFinal,
        silabasQtd,
        tipo = 'idiomatica',
        regiao = 'Geral',
        significado,
        exemploUso,
        foneticaRima
    } = currentExpr;

    const tipoInfo = TIPO_DETAILS[tipo] || TIPO_DETAILS['idiomatica'];

    const handleCopy = async () => {
        if (!expressao) return;
        let success = false;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(expressao);
                success = true;
            }
        } catch (e) {}

        if (!success) {
            try {
                const ta = document.createElement('textarea');
                ta.value = expressao;
                ta.style.position = 'fixed';
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                success = true;
            } catch (e) {}
        }

        setCopied(true);
        if (onToast) onToast(`"${expressao}" copiada!`);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleInsert = () => {
        if (!expressao) return;
        if (onInsertIntoDraft) {
            onInsertIntoDraft(expressao);
            setInserted(true);
            if (onToast) onToast(`"${expressao}" inserida no rascunho!`);
            setTimeout(() => setInserted(false), 2000);
        }
    };

    // Formata o texto do significado tratando tópicos com marcadores
    const renderSignificadoContent = () => {
        if (!significado) return null;

        const lines = significado.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean);

        return (
            <div className="space-y-2">
                {lines.map((line, idx) => {
                    const match = line.match(/^[•\-\*]\s*([^:]+):\s*(.+)$/u);
                    if (match) {
                        return (
                            <div key={idx} className="flex items-start gap-2 text-sm leading-relaxed">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                                <p>
                                    <strong className={isLight ? 'text-slate-900' : 'text-amber-300 font-bold'}>
                                        {match[1]}:
                                    </strong>{' '}
                                    <span className={isLight ? 'text-slate-700' : 'text-slate-200'}>
                                        {match[2]}
                                    </span>
                                </p>
                            </div>
                        );
                    }
                    return (
                        <p key={idx} className="text-sm font-medium leading-relaxed">
                            {line}
                        </p>
                    );
                })}
            </div>
        );
    };

    const modalContent = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity animate-in fade-in"
                onClick={onClose}
            />

            {/* Modal Dialog */}
            <div className={`relative w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 ${
                isLight 
                    ? 'bg-white border-slate-200 text-slate-800' 
                    : 'bg-slate-900 border-slate-700/80 text-white shadow-black/80'
            }`}>
                {/* Header */}
                <div className={`flex items-start justify-between p-5 sm:p-6 border-b ${
                    isLight ? 'border-slate-100 bg-slate-50/70' : 'border-slate-800 bg-slate-950/60'
                }`}>
                    <div className="space-y-1.5 flex-1 pr-3">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs px-2.5 py-0.5 rounded-md font-bold border flex items-center gap-1.5 bg-amber-500/10 text-amber-500 border-amber-500/30">
                                <span>{tipoInfo.icon}</span>
                                <span>{tipoInfo.label}</span>
                            </span>

                            {regiao && (
                                <span className="text-xs px-2 py-0.5 rounded-md font-medium border flex items-center gap-1 bg-emerald-500/10 text-emerald-400 border-emerald-500/25">
                                    <MapPin className="w-3 h-3" />
                                    <span>{regiao}</span>
                                </span>
                            )}

                            {loadingEnrichment && (
                                <span className={`text-[11px] px-2.5 py-0.5 rounded-md border flex items-center gap-1.5 font-semibold animate-pulse ${
                                    isLight 
                                        ? 'bg-amber-100/70 text-amber-900 border-amber-300' 
                                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                }`}>
                                    <Sparkles className="w-3 h-3 animate-spin text-amber-500" />
                                    <span>Pesquisando significado...</span>
                                </span>
                            )}
                        </div>

                        <h2 className={`text-xl sm:text-2xl font-black tracking-tight pt-1 ${
                            isLight ? 'text-slate-900' : 'text-white'
                        }`}>
                            "{expressao}"
                        </h2>

                        <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            {tipoInfo.desc}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className={`p-1.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                            isLight 
                                ? 'border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100' 
                                : 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                        title="Fechar (Esc)"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Conteúdo com Scroll */}
                <div className="p-5 sm:p-6 overflow-y-auto space-y-5 custom-scrollbar text-sm">
                    {/* Indicadores Métricos e Rítmicos */}
                    <div className={`grid grid-cols-2 gap-3 p-3.5 rounded-2xl border ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800'
                    }`}>
                        <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                                isLight ? 'text-slate-500' : 'text-slate-400'
                            }`}>
                                Métrica Poética Total
                            </span>
                            <span className="text-base font-extrabold text-amber-500 font-mono">
                                {silabasQtd} {silabasQtd === 1 ? 'sílaba' : 'sílabas métricas'}
                            </span>
                        </div>

                        <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                                isLight ? 'text-slate-500' : 'text-slate-400'
                            }`}>
                                Palavra de Fecho / Rima
                            </span>
                            <span className={`text-base font-bold ${isLight ? 'text-slate-800' : 'text-white'}`}>
                                {palavraFinal || 'última palavra'} {foneticaRima ? `(${foneticaRima})` : ''}
                            </span>
                        </div>
                    </div>

                    {/* Significado Semântico */}
                    {significado && (
                        <div className="space-y-1.5">
                            <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                                isLight ? 'text-slate-600' : 'text-slate-400'
                            }`}>
                                <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                                Significado Contextual
                            </h4>
                            <div className={`p-4 rounded-2xl border leading-relaxed ${
                                isLight ? 'bg-amber-50/50 border-amber-200/80 text-slate-800' : 'bg-slate-850/80 border-slate-800 text-slate-200'
                            }`}>
                                {renderSignificadoContent()}
                            </div>
                        </div>
                    )}

                    {/* Exemplo Prático de Uso na Canção / Fala */}
                    {exemploUso && (
                        <div className="space-y-1.5">
                            <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                                isLight ? 'text-slate-600' : 'text-slate-400'
                            }`}>
                                <MessageSquareQuote className="w-3.5 h-3.5 text-amber-500" />
                                Exemplo de Aplicação
                            </h4>
                            <div className={`p-4 rounded-2xl border italic font-serif leading-relaxed ${
                                isLight ? 'bg-slate-100/70 border-slate-200 text-slate-700' : 'bg-slate-950/80 border-slate-800 text-slate-300'
                            }`}>
                                "{exemploUso}"
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer com Ações */}
                <div className={`flex items-center justify-between p-4 sm:p-5 border-t gap-3 ${
                    isLight ? 'border-slate-100 bg-slate-50' : 'border-slate-800 bg-slate-950/80'
                }`}>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            copied
                                ? isLight
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : isLight
                                    ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                                    : 'bg-slate-800 hover:bg-slate-750 text-slate-200 border-slate-700'
                        }`}
                    >
                        {copied ? <Check className="w-4 h-4 text-emerald-500 stroke-[2.5]" /> : <Copy className="w-4 h-4" />}
                        <span>{copied ? 'Expressão Copiada!' : 'Copiar Expressão'}</span>
                    </button>

                    {onInsertIntoDraft && (
                        <button
                            type="button"
                            onClick={handleInsert}
                            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
                        >
                            {inserted ? (
                                <>
                                    <Check className="w-4 h-4 stroke-[2.5]" />
                                    <span>Inserido no Bloco!</span>
                                </>
                            ) : (
                                <>
                                    <Plus className="w-4 h-4 stroke-[2.5]" />
                                    <span>Inserir no Rascunho</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );

    if (typeof document === 'undefined') return null;
    return createPortal(modalContent, document.body);
}
