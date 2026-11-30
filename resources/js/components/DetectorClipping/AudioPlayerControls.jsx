import React, { useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Repeat, RotateCcw, Sparkles } from 'lucide-react';
import { formatTime } from '../../Audio/clipping/audioMath';

export default function AudioPlayerControls({
    isPlaying,
    currentTime,
    duration,
    onPlayPause,
    onSeek,
    volume,
    onVolumeChange,
    isMuted,
    onToggleMute,
    activeSource = 'original', // 'original' | 'repaired'
    onSwitchSource = null,
    hasRepairedAudio = false,
    selectionRange = null,
    isLoopingSelection = false,
    onToggleLoopSelection = null,
}) {
    // Atalho de teclado: barra de espaço para Play/Pause
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
            if (e.code === 'Space') {
                e.preventDefault();
                onPlayPause();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onPlayPause]);

    const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

    return (
        <div className="w-full bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Bloco 1: Controles de Play/Pause e Tempo */}
            <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
                <button
                    type="button"
                    onClick={onPlayPause}
                    className="w-12 h-12 rounded-xl bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center shadow-md shadow-purple-600/25 transition-all active:scale-95 flex-shrink-0 cursor-pointer"
                    title={isPlaying ? 'Pausar (Espaço)' : 'Reproduzir (Espaço)'}
                >
                    {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                </button>

                <div className="flex items-center gap-2 font-mono text-sm text-slate-800">
                    <span className="font-bold text-slate-900">{formatTime(currentTime)}</span>
                    <span className="text-slate-400">/</span>
                    <span className="text-slate-500 font-medium">{formatTime(duration)}</span>
                </div>

                {/* Botão de Repetir Região Selecionada */}
                {selectionRange && onToggleLoopSelection && (
                    <button
                        type="button"
                        onClick={onToggleLoopSelection}
                        className={`p-2 rounded-xl border text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                            isLoopingSelection 
                                ? 'bg-purple-600 text-white border-purple-600 shadow-sm' 
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                        title="Repetir somente a seleção"
                    >
                        <Repeat className="w-4 h-4" />
                        <span className="hidden sm:inline font-medium">Loop Seleção</span>
                    </button>
                )}
            </div>

            {/* Bloco 2: Alternância A/B (Original vs Corrigido) */}
            {hasRepairedAudio && onSwitchSource && (
                <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/90 shadow-inner">
                    <button
                        type="button"
                        onClick={() => onSwitchSource('original')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            activeSource === 'original'
                                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Original
                    </button>
                    <button
                        type="button"
                        onClick={() => onSwitchSource('repaired')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                            activeSource === 'repaired'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-emerald-700 hover:text-emerald-900'
                        }`}
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        Corrigido (A/B)
                    </button>
                </div>
            )}

            {/* Bloco 3: Volume */}
            <div className="flex items-center gap-4 w-full md:w-auto justify-end">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onToggleMute}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        title={isMuted ? 'Desmutar' : 'Mutar'}
                    >
                        {isMuted || volume === 0 ? (
                            <VolumeX className="w-4 h-4 text-red-500" />
                        ) : (
                            <Volume2 className="w-4 h-4" />
                        )}
                    </button>
                    <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={isMuted ? 0 : volume}
                        onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                        className="w-20 md:w-24 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                        title={`Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
                    />
                </div>
            </div>
        </div>
    );
}
