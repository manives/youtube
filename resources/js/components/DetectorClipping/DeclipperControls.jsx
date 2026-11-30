import React, { useState } from 'react';
import { Wrench, Settings2, Sparkles, ChevronDown, Volume2, ShieldCheck, X } from 'lucide-react';

export default function DeclipperControls({
    onDeclip,
    isProcessing = false,
    progress = 0,
    progressMessage = '',
    onCancel = null,
    contextWindow,
    setContextWindow,
    headroomCompensationDb,
    setHeadroomCompensationDb,
    experimentalOptions,
    setExperimentalOptions,
    clippedSequencesCount = 0,
}) {
    const [showExperimental, setShowExperimental] = useState(false);

    const toggleExperimentalOption = (key) => {
        setExperimentalOptions(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    return (
        <div className="w-full bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col gap-5">
            {/* Cabeçalho dos Controles */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-purple-600" />
                        Motor de De-Clipping & Reconstrução Harmônica
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Interpolação Hermite e restauração contínua de cristas digitais perdidas.
                    </p>
                </div>

                {/* Botão Principal "Consertar" */}
                <div className="flex items-center gap-3">
                    {isProcessing ? (
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-purple-700 animate-pulse font-mono font-medium">
                                {progressMessage || 'Processando...'} ({Math.round(progress)}%)
                            </span>
                            {onCancel && (
                                <button
                                    type="button"
                                    onClick={onCancel}
                                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs transition-colors cursor-pointer"
                                    title="Cancelar processamento"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={onDeclip}
                            disabled={clippedSequencesCount === 0}
                            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer ${
                                clippedSequencesCount === 0
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-purple-600/20'
                            }`}
                        >
                            <Sparkles className="w-4 h-4" />
                            Consertar Áudio ({clippedSequencesCount} eventos)
                        </button>
                    )}
                </div>
            </div>

            {/* Barra de Progresso quando ativo */}
            {isProcessing && (
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                    <div 
                        className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(5, progress)}%` }}
                    />
                </div>
            )}

            {/* Controles: Janela de Reconstrução & Headroom */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Janela de Reconstrução */}
                <div className="flex flex-col gap-2 p-4 rounded-xl bg-slate-50/70 border border-slate-200/90">
                    <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">Janela de reconstrução</span>
                        <span className="font-mono px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold border border-purple-200">
                            {contextWindow} {contextWindow === 1 ? 'sample' : 'samples'}
                        </span>
                    </div>
                    <input
                        type="range"
                        min="1"
                        max="10"
                        step="1"
                        value={contextWindow}
                        onChange={(e) => setContextWindow(parseInt(e.target.value, 10))}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600 mt-1"
                    />
                    <span className="text-[10px] text-slate-500">
                        Contexto adjacente de amostras analisado antes e após cada corte para calcular derivadas e curvatura.
                    </span>
                </div>

                {/* Compensação de Headroom */}
                <div className="flex flex-col gap-2 p-4 rounded-xl bg-slate-50/70 border border-slate-200/90">
                    <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">Compensação de Headroom</span>
                        <span className="font-mono px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-800 font-bold border border-slate-300">
                            {headroomCompensationDb === 0 ? '0.0 dB (Original)' : `${headroomCompensationDb.toFixed(1)} dBFS`}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                        {[-0.2, -0.5, -1.0, 0].map(val => (
                            <button
                                key={val}
                                type="button"
                                onClick={() => setHeadroomCompensationDb(val)}
                                className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                                    headroomCompensationDb === val
                                        ? 'bg-purple-600 text-white shadow-xs'
                                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                            >
                                {val === 0 ? 'Off (0dB)' : `${val} dB`}
                            </button>
                        ))}
                    </div>
                    <span className="text-[10px] text-slate-500">
                        Garante que as novas cristas restauradas não voltem a clipar ao converter para arquivo de áudio final.
                    </span>
                </div>
            </div>

            {/* Seção: Extras Experimentais */}
            <div className="pt-1">
                <button
                    type="button"
                    onClick={() => setShowExperimental(!showExperimental)}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs text-slate-700 transition-colors cursor-pointer"
                >
                    <span className="font-semibold flex items-center gap-2">
                        <Settings2 className="w-3.5 h-3.5 text-purple-600" />
                        Extras experimentais (desligados por padrão)
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${showExperimental ? 'rotate-180' : ''}`} />
                </button>

                {showExperimental && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 mt-2 rounded-xl bg-slate-50 border border-slate-200 animate-fadeIn">
                        {/* Opção 1: Voice Cleanup */}
                        <label className="flex items-start gap-3 p-2.5 rounded-lg bg-white border border-slate-200/80 hover:border-purple-300 cursor-pointer transition-colors group">
                            <input
                                type="checkbox"
                                checked={!!experimentalOptions.voiceCleanup}
                                onChange={() => toggleExperimentalOption('voiceCleanup')}
                                className="mt-0.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500 w-4 h-4"
                            />
                            <div>
                                <span className="text-xs font-semibold text-slate-800 group-hover:text-purple-700 block">
                                    Voice cleanup
                                </span>
                                <span className="text-[10px] text-slate-500 block">
                                    Filtro passa-altas de 80Hz para limpar ruídos subsônicos de voz.
                                </span>
                            </div>
                        </label>

                        {/* Opção 2: Cortar Silêncio */}
                        <label className="flex items-start gap-3 p-2.5 rounded-lg bg-white border border-slate-200/80 hover:border-purple-300 cursor-pointer transition-colors group">
                            <input
                                type="checkbox"
                                checked={!!experimentalOptions.trimSilence}
                                onChange={() => toggleExperimentalOption('trimSilence')}
                                className="mt-0.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500 w-4 h-4"
                            />
                            <div>
                                <span className="text-xs font-semibold text-slate-800 group-hover:text-purple-700 block">
                                    Cortar silêncio
                                </span>
                                <span className="text-[10px] text-slate-500 block">
                                    Remove trechos silenciosos nas pontas (&lt; -60 dBFS).
                                </span>
                            </div>
                        </label>

                        {/* Opção 3: Remover Estalos */}
                        <label className="flex items-start gap-3 p-2.5 rounded-lg bg-white border border-slate-200/80 hover:border-purple-300 cursor-pointer transition-colors group">
                            <input
                                type="checkbox"
                                checked={!!experimentalOptions.declick}
                                onChange={() => toggleExperimentalOption('declick')}
                                className="mt-0.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500 w-4 h-4"
                            />
                            <div>
                                <span className="text-xs font-semibold text-slate-800 group-hover:text-purple-700 block">
                                    Remover estalos
                                </span>
                                <span className="text-[10px] text-slate-500 block">
                                    Supressão de transientes e micro-cliques isolados.
                                </span>
                            </div>
                        </label>
                    </div>
                )}
            </div>
        </div>
    );
}
