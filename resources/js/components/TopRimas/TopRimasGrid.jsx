import React, { useState, useMemo } from 'react';
import WordCard from './WordCard';
import ExpressionCard from './ExpressionCard';
import { METRIC_NAMES } from './metricHelper';
import { Layers, Sparkles, ChevronDown, ChevronUp, Music, MessageSquareQuote } from 'lucide-react';

export default function TopRimasGrid({
    resultados = [],
    meta = {},
    loading = false,
    modoRima = 'perfeita',
    buscaModo = 'palavra',
    onOpenLema,
    onOpenExpressionDetails,
    onInsertIntoDraft,
    onToast,
    isLight = false
}) {
    // Controla quais agrupamentos de sílabas estão expandidos
    const [expandedGroups, setExpandedGroups] = useState({});

    // Agrupamento por quantidade de sílabas
    const groupedResults = useMemo(() => {
        if (!resultados || resultados.length === 0) return {};
        const groups = {};
        for (const item of resultados) {
            const s = item.silabas_qtd || 1;
            if (!groups[s]) groups[s] = [];
            groups[s].push(item);
        }
        return groups;
    }, [resultados]);

    const syllableKeys = useMemo(() => {
        return Object.keys(groupedResults).map(Number).sort((a, b) => a - b);
    }, [groupedResults]);

    const toggleGroup = (qtd) => {
        setExpandedGroups((prev) => ({
            ...prev,
            [qtd]: !prev[qtd]
        }));
    };

    const expandAll = () => {
        const all = {};
        for (const k of syllableKeys) {
            all[k] = true;
        }
        setExpandedGroups(all);
    };

    const collapseAll = () => {
        setExpandedGroups({});
    };

    // Divisão de colunas personalizada conforme quantidade de sílabas (Mobile e Desktop)
    const getGridColsClass = (qtd, hasExpression) => {
        if (hasExpression) {
            return "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5";
        }
        switch (Number(qtd)) {
            case 1:
                return "grid grid-cols-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-1.5 sm:gap-2.5";
            case 2:
                return "grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5 sm:gap-2.5";
            case 3:
                return "grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5 sm:gap-2.5";
            case 4:
                return "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5";
            default: // 5 ou mais sílabas
                return "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2 sm:gap-2.5";
        }
    };

    // Quantidade inicial simétrica de itens ao colapsar
    const getInitialLimit = (qtd) => {
        const n = Number(qtd);
        if (n === 1) return 12; // 3 linhas completas (4 colunas)
        if (n === 2 || n === 3) return 12; // 4 linhas completas (3 colunas)
        if (n === 4) return 10; // 5 linhas completas (2 colunas)
        return 10; // 10 linhas (1 coluna)
    };

    if (loading) {
        return (
            <div className={`py-20 flex flex-col items-center justify-center gap-4 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                <div className="relative">
                    <div className="w-12 h-12 rounded-full border-2 border-amber-500/20 border-t-amber-500 animate-spin" />
                    <Sparkles className="w-5 h-5 text-amber-500 absolute inset-0 m-auto" />
                </div>
                <div className="text-center">
                    <p className={`text-base font-semibold ${isLight ? 'text-slate-800' : 'text-white'}`}>Buscando combinações fonéticas...</p>
                    <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Varrendo acervo léxico e métrica poética</p>
                </div>
            </div>
        );
    }

    if (!meta.termo) {
        return (
            <div className={`py-16 text-center space-y-3 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                <div className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center ${
                    isLight ? 'bg-white border-slate-200 text-amber-500 shadow-sm' : 'bg-slate-900 border-slate-800 text-amber-400/60'
                }`}>
                    <Music className="w-8 h-8" />
                </div>
                <h3 className={`text-lg font-bold ${isLight ? 'text-slate-800' : 'text-white'}`}>Dicionário de Rimas e Métrica</h3>
                <p className={`text-sm max-w-md mx-auto ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Digite uma palavra acima para explorar rimas perfeitas, toantes, sinônimos poéticos e contagem exata de sílabas para suas composições.
                </p>
            </div>
        );
    }

    if (resultados.length === 0) {
        return (
            <div className={`py-14 text-center rounded-3xl border p-8 space-y-3 ${
                isLight 
                    ? 'bg-white border-slate-200 text-slate-600 shadow-sm' 
                    : 'bg-slate-900/40 border-slate-800/80 text-slate-400'
            }`}>
                <div className="text-3xl">🔍</div>
                <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Nenhuma rima encontrada para "{meta.termo}"
                </h3>
                <p className={`text-xs max-w-md mx-auto ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Tente alternar para o modo <strong className={isLight ? 'text-indigo-600' : 'text-indigo-300'}>Aproximação</strong> ou <strong className={isLight ? 'text-indigo-600' : 'text-indigo-300'}>Toante</strong>, remover os filtros de sílaba ou selecionar "Todas as regiões".
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header com Metadados da Pesquisa */}
            <div className={`flex flex-wrap items-center justify-between gap-3 pb-3 border-b text-xs ${
                isLight ? 'border-slate-200 text-slate-600' : 'border-slate-800 text-slate-400'
            }`}>
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-bold text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {meta.total ? Number(meta.total).toLocaleString('pt-BR') : 0} {meta.total === 1 ? 'rima encontrada' : 'rimas encontradas'}
                    </span>
                    <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>para</span>
                    <span className={`px-2 py-0.5 rounded-md font-bold border ${
                        isLight 
                            ? 'bg-amber-100 text-amber-900 border-amber-300' 
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}>
                        "{meta.termo}"
                    </span>
                    {meta.fonetica_alvo && (
                        <span className={`px-2 py-0.5 rounded-md font-mono border ${
                            isLight 
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200' 
                                : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                        }`}>
                            {meta.modo_rima === 'toante' ? 'Vogais: ' : meta.modo_rima === 'aproximada' ? 'Aproximação: ' : 'Terminação: '}
                            {meta.fonetica_alvo}
                        </span>
                    )}
                    <span className={isLight ? 'text-slate-400' : 'text-slate-500'}>
                        • {syllableKeys.length} {syllableKeys.length === 1 ? 'grupo métrico' : 'grupos métricos'}
                    </span>
                </div>

                {/* Ações globais de expandir / recolher */}
                <div className="flex items-center gap-2 text-xs">
                    <button
                        type="button"
                        onClick={expandAll}
                        className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                            isLight 
                                ? 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs font-medium' 
                                : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border-slate-800'
                        }`}
                    >
                        Expandir Todos
                    </button>
                    <button
                        type="button"
                        onClick={collapseAll}
                        className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                            isLight 
                                ? 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs font-medium' 
                                : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border-slate-800'
                        }`}
                    >
                        Recolher Todos
                    </button>
                </div>
            </div>

            {/* Listagem Agrupada por Sílabas (quantidade proporcional por grupo + botão para ver todas) */}
            <div className="space-y-10">
                {syllableKeys.map((qtd) => {
                    const groupWords = groupedResults[qtd] || [];
                    const isExpanded = !!expandedGroups[qtd];
                    const initialLimit = getInitialLimit(qtd);
                    const visibleWords = isExpanded ? groupWords : groupWords.slice(0, initialLimit);
                    const hasMore = groupWords.length > initialLimit;
                    const hasExpression = visibleWords.some(item => item.is_expressao === 1 || item.is_expressao === true);

                    return (
                        <div key={qtd} className="space-y-3.5">
                            {/* Cabeçalho do Grupo de Sílaba */}
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                                    <h3 className={`text-sm font-extrabold tracking-wide uppercase ${
                                        isLight ? 'text-slate-900' : 'text-amber-400'
                                    }`}>
                                        {qtd} {qtd === 1 ? 'Sílaba' : 'Sílabas'}
                                        <span className={`font-normal normal-case text-xs ml-2 ${
                                            isLight ? 'text-slate-500' : 'text-slate-400'
                                        }`}>
                                            ({METRIC_NAMES[qtd] || `${qtd} sílabas`})
                                        </span>
                                    </h3>
                                    <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${
                                        isLight 
                                            ? 'text-slate-600 bg-slate-100 border-slate-200' 
                                            : 'text-slate-400 bg-slate-900 border-slate-800'
                                    }`}>
                                        {groupWords.length.toLocaleString('pt-BR')}
                                    </span>
                                </div>

                                {hasMore && (
                                    <button
                                        type="button"
                                        onClick={() => toggleGroup(qtd)}
                                        className={`text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                                            isLight 
                                                ? 'text-amber-600 hover:text-amber-700' 
                                                : 'text-amber-400/90 hover:text-amber-300'
                                        }`}
                                    >
                                        <span>{isExpanded ? 'Mostrar menos' : `Ver todas (${groupWords.length.toLocaleString('pt-BR')})`}</span>
                                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                    </button>
                                )}
                            </div>

                            {/* Grid do Grupo (1 sílaba = 4 cols, 2 e 3 sílabas = 3 cols, 4 sílabas = 2 cols, 5+ = 1 col no mobile) */}
                            <div className={getGridColsClass(qtd, hasExpression)}>
                                {visibleWords.map((item, index) => {
                                    if (item.is_expressao === 1 || item.is_expressao === true) {
                                        return (
                                            <ExpressionCard
                                                key={`exp-${item.id || item.palavra}-${index}`}
                                                expressao={item.palavra}
                                                palavraFinal={item.palavra_final}
                                                silabasQtd={item.silabas_qtd}
                                                tipo={item.tipo}
                                                regiao={item.regiao}
                                                significado={item.significado}
                                                exemploUso={item.exemplo_uso}
                                                foneticaRima={item.fonetica_rima}
                                                onOpenDetails={onOpenExpressionDetails}
                                                onInsertIntoDraft={onInsertIntoDraft}
                                                onToast={onToast}
                                                isLight={isLight}
                                            />
                                        );
                                    }

                                    return (
                                        <WordCard
                                            key={`word-${item.palavra}-${index}`}
                                            palavra={item.palavra}
                                            silabasQtd={item.silabas_qtd}
                                            classeGramatical={item.classe_gramatical}
                                            regiao={item.regiao}
                                            isColoquial={item.is_coloquial}
                                            lemaId={item.lema_id}
                                            foneticaRima={item.fonetica_rima}
                                            modoRima={modoRima}
                                            onOpenLema={onOpenLema}
                                            onToast={onToast}
                                            isLight={isLight}
                                        />
                                    );
                                })}
                            </div>

                            {/* Botão de Rodapé para Visualizar Todas as Rimas do Agrupamento */}
                            {hasMore && (
                                <div className="pt-1 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={() => toggleGroup(qtd)}
                                        className={`w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm group cursor-pointer border ${
                                            isLight 
                                                ? 'bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border-slate-200 hover:border-amber-400 shadow-xs' 
                                                : 'bg-slate-900/90 hover:bg-slate-850 text-slate-300 hover:text-amber-300 border-slate-800 hover:border-amber-500/40'
                                        }`}
                                    >
                                        <span>
                                            {isExpanded 
                                                ? `Mostrar menos (exibir ${initialLimit} rimas)` 
                                                : `Visualizar todas as ${groupWords.length.toLocaleString('pt-BR')} rimas de ${qtd} ${qtd === 1 ? 'sílaba' : 'sílabas'}`
                                            }
                                        </span>
                                        {isExpanded ? (
                                            <ChevronUp className="w-4 h-4 text-amber-500 group-hover:-translate-y-0.5 transition-transform" />
                                        ) : (
                                            <ChevronDown className="w-4 h-4 text-amber-500 group-hover:translate-y-0.5 transition-transform" />
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
