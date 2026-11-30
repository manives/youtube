import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
    X, BookOpen, Layers, Flame, MapPin, Copy, Check, 
    Sparkles, ArrowRight, TableProperties, HelpCircle, Zap 
} from 'lucide-react';

const PRONOMES_INDICATIVO = ['Eu', 'Tu', 'Ele/Ela', 'Nós', 'Vós', 'Eles/Elas'];
const PRONOMES_SUBJUNTIVO_PRESENTE = ['Que eu', 'Que tu', 'Que ele', 'Que nós', 'Que vós', 'Que eles'];
const PRONOMES_SUBJUNTIVO_IMPERFEITO = ['Se eu', 'Se tu', 'Se ele', 'Se nós', 'Se vós', 'Se eles'];
const PRONOMES_SUBJUNTIVO_FUTURO = ['Quando eu', 'Quando tu', 'Quando ele', 'Quando nós', 'Quando vós', 'Quando eles'];

export default function LemaModal({ lemaId, palavra, onClose, onSearchWord, onToast, isLight = false }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState('definicoes'); // 'definicoes' | 'conjugacao' | 'semantica'

    const targetWord = palavra || '';

    useEffect(() => {
        if (!lemaId && !palavra) return;
        setLoading(true);
        setError(null);

        const idParam = lemaId || 0;
        const queryParam = palavra ? `?palavra=${encodeURIComponent(palavra)}` : '';

        fetch(`/api/v1/top-rimas/lema/${idParam}/detalhes${queryParam}`)
            .then(res => {
                if (!res.ok) throw new Error('Não foi possível carregar as definições');
                return res.json();
            })
            .then(result => {
                setData(result);
                // Se for verbo, pode deixar a aba de definições ou conjugação pronta
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setError(err.message);
                setLoading(false);
            });
    }, [lemaId, palavra]);

    // Trava de rolagem do body enquanto o modal estiver aberto e fechar com Escape
    useEffect(() => {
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
    }, [onClose]);

    const handleCopy = async () => {
        const textToCopy = data?.termo || targetWord;
        if (!textToCopy) return;

        let success = false;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(textToCopy);
                success = true;
            }
        } catch (err) {
            // fallback se navigator.clipboard falhar
        }

        if (!success) {
            try {
                const textArea = document.createElement('textarea');
                textArea.value = textToCopy;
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
        if (onToast) onToast(`"${textToCopy}" copiado para a área de transferência!`);
        setTimeout(() => setCopied(false), 2000);
    };

    if (!lemaId && !palavra) return null;
    if (typeof document === 'undefined') return null;

    const modalContent = (
        <div 
            className="fixed inset-0 z-[9999] w-screen h-screen min-h-[100dvh] flex items-center justify-center p-3 sm:p-4 overflow-hidden"
            style={{ margin: 0 }}
        >
            {/* Backdrop dedicado cobrindo 100% da tela */}
            <div 
                className="fixed inset-0 w-full h-full min-h-[100dvh] bg-black/85 backdrop-blur-md transition-opacity duration-200"
                onClick={onClose}
            />

            <div 
                className={`relative z-10 w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden border ${
                    isLight 
                        ? 'bg-white border-slate-200 text-slate-800' 
                        : 'bg-slate-900 border-slate-700/80 text-white'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* ── HEADER DO MODAL ── */}
                <div className={`flex items-center justify-between px-5 sm:px-6 py-4 border-b ${
                    isLight ? 'border-slate-100 bg-white' : 'border-slate-800 bg-slate-900/95'
                }`}>
                    <div className="flex items-center gap-2.5">
                        <div className={`p-2 rounded-xl border ${
                            isLight 
                                ? 'bg-amber-50 text-amber-600 border-amber-200' 
                                : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        }`}>
                            <BookOpen className="w-4 h-4" />
                        </div>
                        <div>
                            <span className={`font-mono text-[11px] uppercase tracking-wider block ${
                                isLight ? 'text-slate-400' : 'text-slate-400'
                            }`}>
                                Dicionário Léxico & Gramatical
                            </span>
                            <div className="flex items-baseline gap-2 mt-0.5">
                                <h2 className={`text-xl sm:text-2xl font-black tracking-tight ${
                                    isLight ? 'text-slate-900' : 'text-white'
                                }`}>
                                    {data?.termo || targetWord}
                                </h2>
                                {data?.pos && (
                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${
                                        isLight 
                                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200' 
                                            : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                                    }`}>
                                        {data.pos}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCopy}
                            className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 active:scale-95 cursor-pointer select-none ${
                                copied
                                    ? isLight 
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-2 ring-emerald-500/20 shadow-xs' 
                                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/50 ring-2 ring-emerald-500/20 shadow-sm shadow-emerald-500/10'
                                    : isLight 
                                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200 hover:border-slate-300' 
                                        : 'bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white border-slate-700 hover:border-slate-600'
                            }`}
                            title={copied ? 'Copiado para a área de transferência!' : 'Copiar palavra'}
                        >
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400 animate-in zoom-in-75 duration-200 stroke-[2.5]" />
                            ) : (
                                <Copy className="w-3.5 h-3.5 text-slate-400 transition-colors" />
                            )}
                            <span className={`inline-block transition-all duration-200 ${copied ? 'font-bold text-emerald-400' : ''}`}>
                                {copied ? 'Copiado!' : 'Copiar'}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className={`p-2 rounded-xl transition-colors cursor-pointer ${
                                isLight 
                                    ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100' 
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* ── NAVEGAÇÃO DE ABAS NO MODAL ── */}
                {data?.is_verbo && (
                    <div className={`flex items-center gap-1 px-6 pt-3 border-b text-xs ${
                        isLight ? 'border-slate-100 bg-slate-50/50' : 'border-slate-800 bg-slate-900/60'
                    }`}>
                        <button
                            type="button"
                            onClick={() => setActiveTab('definicoes')}
                            className={`px-4 py-2 font-bold border-b-2 transition-all cursor-pointer ${
                                activeTab === 'definicoes'
                                    ? isLight 
                                        ? 'text-amber-700 border-amber-500 bg-amber-50/60' 
                                        : 'text-amber-400 border-amber-500 bg-amber-500/5'
                                    : isLight 
                                        ? 'text-slate-500 border-transparent hover:text-slate-900' 
                                        : 'text-slate-400 border-transparent hover:text-white'
                            }`}
                        >
                            Significado & Definições
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('conjugacao')}
                            className={`px-4 py-2 font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                                activeTab === 'conjugacao'
                                    ? isLight 
                                        ? 'text-amber-700 border-amber-500 bg-amber-50/60' 
                                        : 'text-amber-400 border-amber-500 bg-amber-500/5'
                                    : isLight 
                                        ? 'text-slate-500 border-transparent hover:text-slate-900' 
                                        : 'text-slate-400 border-transparent hover:text-white'
                            }`}
                        >
                            <TableProperties className="w-3.5 h-3.5" />
                            <span>Conjugação Completa</span>
                        </button>
                    </div>
                )}

                {/* ── CONTEÚDO COM ROLAGEM ── */}
                <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
                    {loading && (
                        <div className={`py-16 flex flex-col items-center justify-center gap-3 ${
                            isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}>
                            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                            <span className="text-sm">Consultando significado e acepções...</span>
                        </div>
                    )}

                    {error && (
                        <div className="py-8 text-center text-rose-500 text-sm">
                            {error}
                        </div>
                    )}

                    {!loading && data && (
                        <>
                            {/* ABA 1: DEFINIÇÕES E SIGNIFICADOS */}
                            {(activeTab === 'definicoes' || !data.is_verbo) && (
                                <div className="space-y-5">
                                    {/* Acepções / Definições */}
                                    <div>
                                        <h4 className={`text-xs font-mono uppercase tracking-wider mb-3 flex items-center gap-1.5 ${
                                            isLight ? 'text-slate-500' : 'text-slate-400'
                                        }`}>
                                            <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                                            Significados & Acepções ({data.definicoes ? data.definicoes.length : 1})
                                        </h4>

                                        <div className="space-y-2.5">
                                            {data.definicoes && data.definicoes.length > 0 ? (
                                                data.definicoes.map((d, idx) => (
                                                    <div
                                                        key={idx}
                                                        className={`p-3.5 sm:p-4 rounded-xl border flex items-start gap-3 ${
                                                            isLight 
                                                                ? 'bg-slate-50 border-slate-200' 
                                                                : 'bg-slate-800/60 border-slate-700/60'
                                                        }`}
                                                    >
                                                        <span className={`flex items-center justify-center w-5 h-5 rounded-full font-mono text-xs font-bold shrink-0 mt-0.5 ${
                                                            isLight ? 'bg-slate-200 text-slate-700' : 'bg-slate-700 text-slate-300'
                                                        }`}>
                                                            {idx + 1}
                                                        </span>
                                                        <div className="space-y-1">
                                                            {d.gram && (
                                                                <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded border ${
                                                                    isLight 
                                                                        ? 'text-indigo-700 bg-indigo-50 border-indigo-200' 
                                                                        : 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30'
                                                                }`}>
                                                                    {d.gram}
                                                                </span>
                                                            )}
                                                            <p className={`text-sm leading-relaxed whitespace-pre-line ${
                                                                isLight ? 'text-slate-700' : 'text-slate-200'
                                                            }`}>
                                                                {d.def}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className={`p-4 rounded-xl text-sm ${
                                                    isLight ? 'bg-slate-50 text-slate-700 border border-slate-200' : 'bg-slate-800/60 text-slate-300'
                                                }`}>
                                                    {data.definicao || 'Vocábulo da língua portuguesa empregado na composição poética e musical.'}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Etimologia */}
                                    {data.etimologia && (
                                        <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                                            isLight 
                                                ? 'bg-slate-50 border-slate-200 text-slate-700' 
                                                : 'bg-slate-800/30 border-slate-700/40 text-slate-300'
                                        }`}>
                                            <span className={`font-bold uppercase font-mono text-[10px] shrink-0 ${
                                                isLight ? 'text-slate-500' : 'text-slate-400'
                                            }`}>
                                                Etimologia:
                                            </span>
                                            <span className={`italic ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                                                {data.etimologia}
                                            </span>
                                        </div>
                                    )}

                                    {/* Sinônimos Agrupados por Contexto / Sentido */}
                                    {data.sinonimos_grupos && data.sinonimos_grupos.length > 0 ? (
                                        <div className="space-y-3 pt-2">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                                <h4 className={`text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 ${
                                                    isLight ? 'text-slate-600' : 'text-slate-300'
                                                }`}>
                                                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                                    Sinônimos por Contexto & Significado ({data.sinonimos_grupos.length})
                                                </h4>
                                                <span className={`text-[11px] italic ${
                                                    isLight ? 'text-slate-500' : 'text-slate-400'
                                                }`}>
                                                    Os sinônimos variam conforme o sentido da composição
                                                </span>
                                            </div>

                                            <div className="space-y-2.5">
                                                {data.sinonimos_grupos.map((grupo, gIdx) => (
                                                    <div
                                                        key={gIdx}
                                                        className={`p-3.5 rounded-xl border transition-all ${
                                                            isLight 
                                                                ? 'bg-amber-50/40 border-amber-200/80 hover:border-amber-300' 
                                                                : 'bg-slate-800/40 border-slate-700/60 hover:border-amber-500/30'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                                                            <span className={`text-xs font-bold ${
                                                                isLight ? 'text-amber-900' : 'text-amber-300'
                                                            }`}>
                                                                {grupo.contexto}:
                                                            </span>
                                                        </div>

                                                        <div className="flex flex-wrap gap-1.5">
                                                            {grupo.sinonimos.map((sin) => (
                                                                <button
                                                                    key={sin}
                                                                    type="button"
                                                                    onClick={() => {
                                                                        onClose();
                                                                        onSearchWord(sin);
                                                                    }}
                                                                    className={`text-xs px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                                                                        isLight 
                                                                            ? 'bg-white hover:bg-amber-100/70 text-slate-700 hover:text-amber-800 border-amber-200 shadow-2xs font-medium' 
                                                                            : 'bg-slate-900/80 hover:bg-amber-500/20 text-slate-200 hover:text-amber-200 border-slate-700 hover:border-amber-500/40'
                                                                    }`}
                                                                    title={`Rimar ou pesquisar "${sin}"`}
                                                                >
                                                                    {sin}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        data.sinonimos && data.sinonimos.length > 0 && (
                                            <div className={`p-3.5 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/40 border-slate-700/50'
                                            }`}>
                                                <h5 className={`text-xs font-bold mb-2 flex items-center gap-1.5 ${
                                                    isLight ? 'text-amber-700' : 'text-amber-400'
                                                }`}>
                                                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                                    Sinônimos ({data.sinonimos.length})
                                                </h5>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {data.sinonimos.map((sin) => (
                                                        <button
                                                            key={sin}
                                                            type="button"
                                                            onClick={() => {
                                                                onClose();
                                                                onSearchWord(sin);
                                                            }}
                                                            className={`text-xs px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                                                                isLight 
                                                                    ? 'bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-700 border-slate-200 shadow-2xs font-medium' 
                                                                    : 'bg-slate-800 hover:bg-amber-500/20 text-slate-300 hover:text-amber-200 border-slate-700'
                                                            }`}
                                                        >
                                                            {sin}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )
                                    )}

                                    {/* Antônimos por Contexto & Significado (se existirem grupos) ou lista consolidada */}
                                    {data.antonimos_grupos && data.antonimos_grupos.length > 0 ? (
                                        <div className={`p-4 rounded-2xl border space-y-3 mt-4 ${
                                            isLight ? 'bg-rose-50/50 border-rose-200/90' : 'bg-rose-950/20 border-rose-900/40'
                                        }`}>
                                            <div className="flex items-center justify-between">
                                                <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                                                    isLight ? 'text-rose-700' : 'text-rose-400'
                                                }`}>
                                                    <Zap className="w-3.5 h-3.5 text-rose-500 fill-rose-500/20" />
                                                    <span>Antônimos por Contexto & Significado ({data.antonimos_grupos.length})</span>
                                                </h4>
                                                <span className={`text-[10px] italic ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                                    Os antônimos variam conforme o sentido da composição
                                                </span>
                                            </div>

                                            <div className="space-y-2.5">
                                                {data.antonimos_grupos.map((grupo, gIdx) => (
                                                    <div
                                                        key={gIdx}
                                                        className={`p-3.5 rounded-xl border transition-all ${
                                                            isLight 
                                                                ? 'bg-white/90 border-rose-100/90 hover:border-rose-200 shadow-2xs' 
                                                                : 'bg-slate-800/40 border-slate-700/60 hover:border-rose-500/30'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                                                            <span className={`text-xs font-bold ${
                                                                isLight ? 'text-rose-900' : 'text-rose-300'
                                                            }`}>
                                                                {grupo.contexto}:
                                                            </span>
                                                        </div>

                                                        <div className="flex flex-wrap gap-1.5">
                                                            {grupo.antonimos.map((ant) => (
                                                                <button
                                                                    key={ant}
                                                                    type="button"
                                                                    onClick={() => {
                                                                        onClose();
                                                                        onSearchWord(ant);
                                                                    }}
                                                                    className={`text-xs px-2.5 py-1 rounded-lg border transition-all cursor-pointer hover:scale-105 active:scale-95 ${
                                                                        isLight 
                                                                            ? 'bg-rose-50/50 hover:bg-rose-100 text-slate-700 hover:text-rose-800 border-rose-200 shadow-2xs font-medium' 
                                                                            : 'bg-slate-900/80 hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 border-slate-700 hover:border-rose-500/40'
                                                                    }`}
                                                                    title={`Rimar ou pesquisar antônimo "${ant}"`}
                                                                >
                                                                    {ant}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        data.antonimos && data.antonimos.length > 0 && (
                                            <div className={`p-3.5 rounded-xl border mt-3 ${
                                                isLight ? 'bg-rose-50/40 border-rose-200' : 'bg-rose-950/20 border-rose-900/40'
                                            }`}>
                                                <h5 className={`text-xs font-bold mb-2 flex items-center gap-1.5 ${
                                                    isLight ? 'text-rose-700' : 'text-rose-400'
                                                }`}>
                                                    <Zap className="w-3.5 h-3.5 text-rose-500" />
                                                    Antônimos ({data.antonimos.length})
                                                </h5>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {data.antonimos.map((ant) => (
                                                        <button
                                                            key={ant}
                                                            type="button"
                                                            onClick={() => {
                                                                onClose();
                                                                onSearchWord(ant);
                                                            }}
                                                            className={`text-xs px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                                                                isLight 
                                                                    ? 'bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-rose-200 shadow-2xs font-medium' 
                                                                    : 'bg-slate-900/80 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 border-slate-700 hover:border-rose-500/40'
                                                            }`}
                                                        >
                                                            {ant}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}

                            {/* ABA 2: CONJUGAÇÃO VERBAL COMPLETA (SE FOR VERBO) */}
                            {data.is_verbo && data.conjugacao && activeTab === 'conjugacao' && (
                                <div className="space-y-6">
                                    <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                                        isLight 
                                            ? 'bg-amber-50 border-amber-200 text-amber-900' 
                                            : 'bg-amber-500/10 border border-amber-500/20 text-amber-300'
                                    }`}>
                                        <span>Conjugação completa do verbo <strong>{data.termo}</strong></span>
                                        <span className={`font-mono text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                            Todos os tempos e modos
                                        </span>
                                    </div>

                                    {/* Formas Nominais */}
                                    {data.conjugacao.nominais && (
                                        <div className={`p-3.5 rounded-xl border ${
                                            isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/50 border-slate-700/60'
                                        }`}>
                                            <h5 className={`text-xs font-mono uppercase tracking-wider mb-2 ${
                                                isLight ? 'text-slate-500' : 'text-slate-400'
                                            }`}>
                                                Formas Nominais
                                            </h5>
                                            <div className="grid grid-cols-3 gap-3 text-xs">
                                                <div>
                                                    <span className={`block text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Infinitivo:</span>
                                                    <strong className={isLight ? 'text-slate-900 font-bold' : 'text-white'}>{data.conjugacao.nominais.infinitivo}</strong>
                                                </div>
                                                <div>
                                                    <span className={`block text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Gerúndio:</span>
                                                    <strong className={isLight ? 'text-amber-700 font-bold' : 'text-amber-300'}>{data.conjugacao.nominais.gerundio}</strong>
                                                </div>
                                                <div>
                                                    <span className={`block text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Particípio:</span>
                                                    <strong className={isLight ? 'text-amber-700 font-bold' : 'text-amber-300'}>{data.conjugacao.nominais.participio}</strong>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* MODO INDICATIVO */}
                                    <div className="space-y-3">
                                        <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b pb-1 ${
                                            isLight ? 'text-amber-700 border-slate-200' : 'text-amber-400 border-slate-800'
                                        }`}>
                                            Modo Indicativo
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                                            {/* Presente */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Presente</h6>
                                                {data.conjugacao.indicativo?.presente?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_INDICATIVO[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Pretérito Perfeito */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Pretérito Perfeito</h6>
                                                {data.conjugacao.indicativo?.preterito_perfeito?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_INDICATIVO[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Pretérito Imperfeito */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Pretérito Imperfeito</h6>
                                                {data.conjugacao.indicativo?.preterito_imperfeito?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_INDICATIVO[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Pretérito Mais-que-perfeito */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Mais-que-perfeito</h6>
                                                {data.conjugacao.indicativo?.preterito_mais_que_perfeito?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_INDICATIVO[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Futuro do Presente */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Futuro do Presente</h6>
                                                {data.conjugacao.indicativo?.futuro_presente?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_INDICATIVO[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Futuro do Pretérito */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Futuro do Pretérito</h6>
                                                {data.conjugacao.indicativo?.futuro_preterito?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_INDICATIVO[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* MODO SUBJUNTIVO */}
                                    <div className="space-y-3">
                                        <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b pb-1 ${
                                            isLight ? 'text-indigo-700 border-slate-200' : 'text-indigo-400 border-slate-800'
                                        }`}>
                                            Modo Subjuntivo
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                            {/* Presente */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Presente</h6>
                                                {data.conjugacao.subjuntivo?.presente?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_SUBJUNTIVO_PRESENTE[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Imperfeito */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Pretérito Imperfeito</h6>
                                                {data.conjugacao.subjuntivo?.preterito_imperfeito?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_SUBJUNTIVO_IMPERFEITO[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Futuro */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Futuro</h6>
                                                {data.conjugacao.subjuntivo?.futuro?.map((val, i) => (
                                                    <div key={i} className="flex justify-between py-0.5">
                                                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{PRONOMES_SUBJUNTIVO_FUTURO[i]}</span>
                                                        <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>{val}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* MODO IMPERATIVO */}
                                    <div className="space-y-3">
                                        <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b pb-1 ${
                                            isLight ? 'text-emerald-700 border-slate-200' : 'text-emerald-400 border-slate-800'
                                        }`}>
                                            Modo Imperativo
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                            {/* Afirmativo */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Afirmativo</h6>
                                                {data.conjugacao.imperativo?.afirmativo?.map((val, i) => (
                                                    <div key={i} className={`py-0.5 font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>
                                                        {val}
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Negativo */}
                                            <div className={`p-3 rounded-xl border ${
                                                isLight ? 'bg-slate-50 border-slate-200 shadow-2xs' : 'bg-slate-800/60 border-slate-700/60'
                                            }`}>
                                                <h6 className={`font-bold mb-2 border-b pb-1 ${
                                                    isLight ? 'text-slate-700 border-slate-200' : 'text-slate-300 border-slate-700/40'
                                                }`}>Negativo</h6>
                                                {data.conjugacao.imperativo?.negativo?.map((val, i) => (
                                                    <div key={i} className={`py-0.5 font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-white'}`}>
                                                        {val}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* ── FOOTER DO MODAL ── */}
                <div className={`px-6 py-3 border-t flex items-center justify-between ${
                    isLight ? 'border-slate-100 bg-slate-50 text-slate-500' : 'border-slate-800 bg-slate-900 text-slate-500'
                }`}>
                    <span className="text-[11px]">
                        {data?.is_verbo ? 'Verbo com conjugação completa disponível' : 'Dicionário Léxico Português'}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            isLight 
                                ? 'bg-slate-200 hover:bg-slate-300 text-slate-800' 
                                : 'bg-slate-800 hover:bg-slate-750 text-white'
                        }`}
                    >
                        Fechar
                    </button>
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}
