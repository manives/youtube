import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { transposeKey } from '@/Audio/AudioPitchEngine';
import { VOICE_PRESETS } from '@/Audio/KaraokeEffectsEngine';

const SPEED_PRESETS = [0.75, 0.85, 1.00, 1.10, 1.25, 1.50];

function formatTime(seconds) {
    if (!seconds || isNaN(seconds) || seconds < 0) return '00:00';
    const totalSecs = Math.floor(seconds);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export default function PitchBpmControlModal({
    isOpen,
    onClose,
    initialTab = 'settings',
    originalKey = 'C',
    originalBpm = null,
    pitchSemitones = 0,
    onChangePitch,
    playbackSpeed = 1.00,
    onChangeSpeed,
    onReset,
    isPitchDisabled = false,
    disabledPitchReason = 'Ajuste de tonalidade disponível somente no modo Karaokê.',

    // Efeitos vocais e volume
    voicePreset = 'estudio',
    onChangeVoicePreset,
    reverbLevel = 20,
    onChangeReverb,
    delayLevel = 15,
    onChangeDelay,
    voiceVolume = 80,
    onChangeVoiceVolume,
    playbackVolume = 70,
    onChangePlaybackVolume,

    // Monitoramento
    monitorVoice = false,
    onToggleMonitor,
    isPlaybackPlaying = false,
    onTogglePlayback,

    // Salvar e Gravações
    onSaveSettings,
    isSavingSettings = false,
    savedRecordings = [],
    activeRecordingUrl = null,
    onSelectRecording,
    onDownloadMix,
    isDownloadingMix = false,

    // Sincronização & Prévia da Mix
    voiceSyncOffsetMs = 0,
    onChangeVoiceSyncOffset,
    isMixPreviewPlaying = false,
    onToggleMixPreview,
    mixPreviewCurrentTime = 0,
    mixPreviewDuration = 0,
    onSeekMixPreview,
    onSkipMixPreview,
}) {
    const [mounted, setMounted] = useState(() => typeof document !== 'undefined');
    const [isEffectsExpanded, setIsEffectsExpanded] = useState(true);
    const [activeTab, setActiveTab] = useState(initialTab);
    const [isScrubbing, setIsScrubbing] = useState(false);
    const [scrubValue, setScrubValue] = useState(0);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Sincronizar aba inicial quando o modal abrir
    useEffect(() => {
        if (isOpen) {
            setActiveTab(initialTab || 'settings');
        }
    }, [isOpen, initialTab]);

    // Fechar ao pressionar a tecla Escape
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose?.();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const currentTransposedKey = useMemo(() => {
        if (isPitchDisabled) {
            return originalKey;
        }
        return transposeKey(originalKey, pitchSemitones);
    }, [originalKey, pitchSemitones, isPitchDisabled]);

    const currentCalculatedBpm = useMemo(() => {
        if (!originalBpm || isNaN(Number(originalBpm))) return null;
        return Math.round(Number(originalBpm) * playbackSpeed);
    }, [originalBpm, playbackSpeed]);

    const isModified = pitchSemitones !== 0 
        || Math.abs(playbackSpeed - 1.0) >= 0.02 
        || reverbLevel !== 20 
        || delayLevel !== 15 
        || voiceVolume !== 80 
        || playbackVolume !== 70
        || voiceSyncOffsetMs !== 0;

    const handlePitchDelta = (delta) => {
        if (isPitchDisabled) return;
        const next = Math.max(-6, Math.min(6, pitchSemitones + delta));
        onChangePitch?.(next);
    };

    const handleSpeedSelect = (spd) => {
        onChangeSpeed?.(spd);
    };

    const handleSliderChange = (e) => {
        const val = parseFloat(e.target.value);
        onChangeSpeed?.(val);
    };

    const handlePresetClick = (presetKey) => {
        const target = VOICE_PRESETS[presetKey];
        if (target) {
            onChangeVoicePreset?.(presetKey);
            onChangeReverb?.(target.reverb);
            onChangeDelay?.(target.delay);
        }
    };

    if (!isOpen || !mounted || typeof document === 'undefined') return null;

    return createPortal(
        <div 
            className="fixed inset-0 z-[9999999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-150 select-none overflow-y-auto"
            onClick={onClose}
            style={{ fontFamily: "'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", zIndex: 9999999 }}
        >
            <div 
                className="relative w-full max-w-[420px] sm:max-w-[480px] md:max-w-[840px] lg:max-w-[900px] bg-[#0c1020]/95 border border-purple-500/40 rounded-3xl p-4 sm:p-6 shadow-2xl shadow-purple-950/90 flex flex-col gap-3.5 sm:gap-4 text-white overflow-hidden animate-in zoom-in-95 duration-150 my-auto max-h-[92vh] overflow-y-auto no-scrollbar"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Glow decorativo de fundo */}
                <div className="absolute -top-20 -right-20 w-44 h-44 bg-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>
                <div className="absolute -bottom-20 -left-20 w-44 h-44 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

                {/* CABEÇALHO */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3 relative z-10">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-500 border border-purple-400/40 text-white flex items-center justify-center text-sm shadow-md">
                            <i className="fas fa-sliders"></i>
                        </div>
                        <div>
                            <h3 className="text-sm sm:text-base font-black tracking-tight text-white flex items-center gap-1.5">
                                <span>Configurações & Estúdio</span>
                                {isModified && (
                                    <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse shadow-sm shadow-purple-400" title="Configuração modificada"></span>
                                )}
                            </h3>
                            <span className="text-[10px] text-white/50 font-bold uppercase tracking-wider block">
                                Tom, Voz, Efeitos & Mixagem
                            </span>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-90"
                        aria-label="Fechar painel"
                    >
                        <i className="fas fa-times text-xs"></i>
                    </button>
                </div>

                {/* BARRA DE SELEÇÃO DE ABAS */}
                <div className="grid grid-cols-2 gap-2 p-1.5 bg-black/40 rounded-2xl border border-white/10 relative z-10">
                    <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className={`py-2 px-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 ${
                            activeTab === 'settings'
                                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-950/60 border border-purple-400/40'
                                : 'text-white/60 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <i className="fas fa-microphone-lines text-xs"></i>
                        <span>Tom & Karaokê</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('mixer')}
                        className={`py-2 px-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 relative ${
                            activeTab === 'mixer'
                                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-950/60 border border-purple-400/40'
                                : 'text-white/60 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <i className="fas fa-compact-disc text-xs"></i>
                        <span>Estúdio de Mixagem</span>
                        {(activeRecordingUrl || (savedRecordings && savedRecordings.length > 0)) && (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse" title="Gravação disponível"></span>
                        )}
                    </button>
                </div>

                {/* CONTEÚDO DA ABA: TOM & KARAOKÊ */}
                {activeTab === 'settings' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10 items-start animate-in fade-in duration-150">
                        {/* COLUNA 1: TOM & VELOCIDADE */}
                        <div className="flex flex-col gap-4">
                            {/* 1. SEÇÃO: TONALIDADE */}
                            <div className="flex flex-col gap-2 bg-white/[0.03] p-3.5 rounded-2xl border border-white/5">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                                        <i className="fas fa-music text-purple-400"></i>
                                        <span>Tonalidade</span>
                                    </span>
                                    <span className="text-[10px] font-bold text-white/50">
                                        {isPitchDisabled ? (
                                            <span className="text-amber-300 flex items-center gap-1 font-black">
                                                <i className="fas fa-lock text-[9px]"></i> Bloqueado
                                            </span>
                                        ) : (
                                            `Original: ${originalKey}`
                                        )}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-3 py-1">
                                    <button
                                        type="button"
                                        disabled={isPitchDisabled || pitchSemitones <= -6}
                                        onClick={() => handlePitchDelta(-1)}
                                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg transition-all cursor-pointer active:scale-95 shadow-md ${
                                            isPitchDisabled || pitchSemitones <= -6
                                                ? 'bg-white/5 text-white/20 border border-white/5 cursor-not-allowed'
                                                : 'bg-white/10 hover:bg-purple-600 text-white border border-white/15 hover:border-purple-500 shadow-purple-950/50'
                                        }`}
                                        aria-label="Diminuir tom em um semitom"
                                    >
                                        −
                                    </button>

                                    <div className="flex-1 flex flex-col items-center justify-center py-1 px-2 rounded-2xl bg-black/40 border border-white/10">
                                        <div className="flex items-center justify-center gap-2">
                                            {isPitchDisabled ? (
                                                <>
                                                    <i className="fas fa-lock text-amber-400 text-sm"></i>
                                                    <span className="text-2xl font-black text-white/70 tracking-tight font-mono">
                                                        {originalKey}
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="text-2xl sm:text-3xl font-black text-white tracking-tight font-mono text-purple-200">
                                                    {currentTransposedKey}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-[10px] font-bold text-white/60">
                                            {isPitchDisabled ? (
                                                'Tom da faixa'
                                            ) : (
                                                `Ajuste: ${pitchSemitones > 0 ? `+${pitchSemitones}` : pitchSemitones} semitons`
                                            )}
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={isPitchDisabled || pitchSemitones >= 6}
                                        onClick={() => handlePitchDelta(1)}
                                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg transition-all cursor-pointer active:scale-95 shadow-md ${
                                            isPitchDisabled || pitchSemitones >= 6
                                                ? 'bg-white/5 text-white/20 border border-white/5 cursor-not-allowed'
                                                : 'bg-white/10 hover:bg-purple-600 text-white border border-white/15 hover:border-purple-500 shadow-purple-950/50'
                                        }`}
                                        aria-label="Aumentar tom em um semitom"
                                    >
                                        +
                                    </button>
                                </div>

                                {isPitchDisabled && (
                                    <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-bold leading-tight animate-in fade-in duration-200">
                                        <i className="fas fa-triangle-exclamation text-xs mt-0.5 shrink-0"></i>
                                        <span>{disabledPitchReason}</span>
                                    </div>
                                )}
                            </div>

                            {/* 2. SEÇÃO: VELOCIDADE */}
                            <div className="flex flex-col gap-2.5 relative z-10 bg-white/[0.03] p-3.5 rounded-2xl border border-white/5">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                                        <i className="fas fa-gauge-high text-purple-400"></i>
                                        <span>Velocidade</span>
                                    </span>
                                    <span className="text-[11px] font-black text-white font-mono bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-500/30">
                                        {playbackSpeed.toFixed(2)}x
                                    </span>
                                </div>

                                <div className="grid grid-cols-6 gap-1.5">
                                    {SPEED_PRESETS.map((spd) => {
                                        const isCurrent = Math.abs(playbackSpeed - spd) < 0.02;
                                        return (
                                            <button
                                                key={spd}
                                                type="button"
                                                onClick={() => handleSpeedSelect(spd)}
                                                className={`py-1.5 px-0.5 rounded-xl text-[10px] font-black font-mono transition-all text-center cursor-pointer active:scale-95 ${
                                                    isCurrent
                                                        ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/40 border border-purple-400 font-black scale-105'
                                                        : 'bg-white/10 hover:bg-white/20 text-white/70 hover:text-white border border-white/5'
                                                }`}
                                            >
                                                {spd.toFixed(2)}x
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex flex-col gap-1 mt-1">
                                    <input
                                        type="range"
                                        min="0.70"
                                        max="1.50"
                                        step="0.05"
                                        value={playbackSpeed}
                                        onChange={handleSliderChange}
                                        aria-label="Slider de velocidade"
                                        className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all"
                                    />
                                    <div className="flex justify-between items-center text-[9px] font-bold text-white/40">
                                        <span>0.70x (Lenta)</span>
                                        <span>1.00x</span>
                                        <span>1.50x (Rápida)</span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between text-[10px] font-bold text-white/60 pt-1 border-t border-white/5">
                                    <span>BPM original: {originalBpm ? originalBpm : '--'}</span>
                                    {currentCalculatedBpm ? (
                                        <span className="text-purple-300 font-mono font-black">
                                            BPM atual: {currentCalculatedBpm}
                                        </span>
                                    ) : null}
                                </div>
                            </div>
                        </div>

                        {/* COLUNA 2: MONITORAR MINHA VOZ */}
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-3 relative z-10 bg-white/[0.03] p-4 rounded-2xl border border-white/5">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <i className="fas fa-headphones-simple text-purple-400 text-xs"></i>
                                        <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                                            Monitorar Minha Voz
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onToggleMonitor?.(!monitorVoice)}
                                        className={`w-12 h-6 rounded-full transition-all relative cursor-pointer ${
                                            monitorVoice ? 'bg-purple-600' : 'bg-white/10'
                                        }`}
                                    >
                                        <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${
                                            monitorVoice ? 'left-7 shadow-md' : 'left-1'
                                        }`} />
                                    </button>
                                </div>

                                <p className="text-[11px] text-white/60 leading-relaxed flex items-start gap-1.5">
                                    <i className="fas fa-info-circle text-purple-400 mt-0.5 shrink-0 text-xs"></i>
                                    <span>Ouça sua voz com os efeitos aplicados durante a gravação. É altamente recomendável utilizar fones de ouvido para evitar microfonia.</span>
                                </p>

                                {/* BOTÃO OUVIR PLAYBACK */}
                                <div className="pt-2 flex items-center justify-between border-t border-white/10">
                                    <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">
                                        Testar com o instrumental:
                                    </span>
                                    <button
                                        type="button"
                                        onClick={onTogglePlayback}
                                        className={`px-3.5 py-2 rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-md ${
                                            isPlaybackPlaying
                                                ? 'bg-amber-400 text-slate-950 font-black shadow-amber-400/40 animate-pulse'
                                                : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                                        }`}
                                    >
                                        <i className={`fas ${isPlaybackPlaying ? 'fa-pause' : 'fa-play'} text-[9px]`}></i>
                                        <span>{isPlaybackPlaying ? 'Pausar Playback' : 'Ouvir Playback'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* CONTEÚDO DA ABA: ESTÚDIO DE MIXAGEM (ÁREA DEDICADA) */}
                {activeTab === 'mixer' && (
                    <div className="flex flex-col gap-4 relative z-10 animate-in fade-in duration-150">
                        {/* PLAYER DE NAVEGAÇÃO DA MIXAGEM */}
                        <div className="flex flex-col gap-3 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-950/60 via-slate-900/90 to-indigo-950/60 border border-purple-500/30 shadow-xl relative z-10">
                            {/* Cabeçalho do Player com Status */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center text-xs border border-purple-500/30">
                                        <i className="fas fa-headphones"></i>
                                    </div>
                                    <div>
                                        <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                                            Player da Mixagem
                                        </span>
                                        <span className="text-[10px] text-white/50 block font-medium">
                                            Playback + Voz gravada com sincronização milimétrica
                                        </span>
                                    </div>
                                </div>
                                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border flex items-center gap-1.5 ${
                                    isMixPreviewPlaying 
                                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse' 
                                        : 'bg-white/10 text-white/50 border-white/10'
                                }`}>
                                    {isMixPreviewPlaying ? (
                                        <>
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
                                            <span>Reproduzindo</span>
                                        </>
                                    ) : (
                                        <span>Pausado</span>
                                    )}
                                </span>
                            </div>

                            {/* Barra de Navegação / Scrubber Slider */}
                            {(() => {
                                const effectivePlaybackTime = isScrubbing ? scrubValue : (mixPreviewCurrentTime || 0);
                                const offsetSec = (voiceSyncOffsetMs || 0) / 1000;
                                const effectiveVoiceTime = Math.max(0, effectivePlaybackTime - offsetSec);

                                return (
                                    <div className="flex flex-col gap-1.5">
                                        <input
                                            type="range"
                                            min="0"
                                            max={mixPreviewDuration > 0 ? mixPreviewDuration : 180}
                                            step="0.1"
                                            value={effectivePlaybackTime}
                                            onPointerDown={(e) => {
                                                setIsScrubbing(true);
                                                setScrubValue(parseFloat(e.target.value) || 0);
                                            }}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value) || 0;
                                                setScrubValue(val);
                                                onSeekMixPreview?.(val);
                                            }}
                                            onPointerUp={(e) => {
                                                setIsScrubbing(false);
                                                const val = parseFloat(e.target.value) || 0;
                                                onSeekMixPreview?.(val);
                                            }}
                                            className="w-full h-2.5 bg-slate-800/80 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all focus:outline-none"
                                            aria-label="Navegar pelo trecho da música"
                                        />
                                        <div className="flex justify-between items-center text-[10px] font-mono font-bold text-white/60 px-0.5">
                                            <div className="flex items-center gap-2">
                                                <span className="text-purple-300 font-black">{formatTime(effectivePlaybackTime)}</span>
                                                {voiceSyncOffsetMs !== 0 && (
                                                    <span 
                                                        className={`text-[9px] px-1.5 py-0.2 rounded font-semibold flex items-center gap-1 ${
                                                            voiceSyncOffsetMs < 0 ? 'bg-blue-500/20 text-blue-300' : 'bg-amber-500/20 text-amber-300'
                                                        }`}
                                                        title={`Fator de correção: ${voiceSyncOffsetMs > 0 ? `+${voiceSyncOffsetMs}ms (Atrasada)` : `${voiceSyncOffsetMs}ms (Adiantada)`}`}
                                                    >
                                                        <i className="fas fa-microphone text-[8px] opacity-70"></i>
                                                        <span>Voz: {formatTime(effectiveVoiceTime)}</span>
                                                    </span>
                                                )}
                                            </div>
                                            <span>{formatTime(mixPreviewDuration)}</span>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Controles de Reprodução (-5s, Play/Pause, +5s) */}
                            <div className="flex items-center justify-center gap-3 pt-0.5">
                                <button
                                    type="button"
                                    onClick={() => onSkipMixPreview?.(-5)}
                                    className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xs font-bold transition-all cursor-pointer active:scale-90 border border-white/10"
                                    title="Voltar 5 segundos"
                                >
                                    <i className="fas fa-rotate-left mr-0.5"></i>-5s
                                </button>

                                <button
                                    type="button"
                                    onClick={onToggleMixPreview}
                                    className={`px-6 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer active:scale-95 shadow-xl ${
                                        isMixPreviewPlaying
                                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-400/30'
                                            : 'bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-900/50 border border-purple-400/40'
                                    }`}
                                >
                                    <i className={`fas ${isMixPreviewPlaying ? 'fa-pause' : 'fa-play'} text-xs`}></i>
                                    <span>{isMixPreviewPlaying ? 'Pausar Mix' : 'Ouvir Mixagem'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onSkipMixPreview?.(5)}
                                    className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xs font-bold transition-all cursor-pointer active:scale-90 border border-white/10"
                                    title="Avançar 5 segundos"
                                >
                                    +5s<i className="fas fa-rotate-right ml-0.5"></i>
                                </button>
                            </div>
                        </div>

                        {/* GRUPO DE CARDS DO ESTÚDIO: 2 COLUNAS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                            {/* COLUNA 1: EFEITOS DA VOZ & VOLUME */}
                            <div className="flex flex-col gap-4">
                                {/* CARD: EFEITOS DA VOZ */}
                                <div className="flex flex-col gap-3 bg-white/[0.03] p-4 rounded-2xl border border-white/5">
                                    <div 
                                        className="flex items-center justify-between cursor-pointer"
                                        onClick={() => setIsEffectsExpanded(prev => !prev)}
                                    >
                                        <div className="flex items-center gap-2">
                                            <i className="fas fa-wand-magic-sparkles text-purple-400 text-xs"></i>
                                            <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                                                Efeitos da Voz
                                            </span>
                                        </div>
                                        <i className={`fas fa-chevron-${isEffectsExpanded ? 'up' : 'down'} text-white/50 text-xs transition-transform`}></i>
                                    </div>

                                    {isEffectsExpanded && (
                                        <div className="flex flex-col gap-3.5 pt-1 animate-in fade-in duration-200">
                                            {/* Preset Buttons */}
                                            <div className="grid grid-cols-4 gap-1.5 bg-black/40 p-1 rounded-2xl border border-white/5">
                                                {Object.entries(VOICE_PRESETS).map(([key, item]) => {
                                                    const isActive = voicePreset === key;
                                                    return (
                                                        <button
                                                            key={key}
                                                            type="button"
                                                            onClick={() => handlePresetClick(key)}
                                                            className={`py-1.5 px-1 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer text-center ${
                                                                isActive
                                                                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/50 font-black'
                                                                    : 'text-white/60 hover:text-white hover:bg-white/5'
                                                            }`}
                                                        >
                                                            {item.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Reverb Slider */}
                                            <div className="flex flex-col gap-1.5 bg-black/20 p-2.5 rounded-xl border border-white/5">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-bold text-white/80 flex items-center gap-1.5 text-[11px]">
                                                        <i className="fas fa-water text-purple-400 text-[10px]"></i> Reverb
                                                    </span>
                                                    <span className="font-black font-mono text-purple-300 text-xs">{reverbLevel}%</span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="100"
                                                    value={reverbLevel}
                                                    onChange={(e) => onChangeReverb?.(parseInt(e.target.value, 10))}
                                                    className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all"
                                                />
                                            </div>

                                            {/* Delay Slider */}
                                            <div className="flex flex-col gap-1.5 bg-black/20 p-2.5 rounded-xl border border-white/5">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-bold text-white/80 flex items-center gap-1.5 text-[11px]">
                                                        <i className="fas fa-stopwatch text-purple-400 text-[10px]"></i> Delay
                                                    </span>
                                                    <span className="font-black font-mono text-purple-300 text-xs">{delayLevel}%</span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="100"
                                                    value={delayLevel}
                                                    onChange={(e) => onChangeDelay?.(parseInt(e.target.value, 10))}
                                                    className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* CARD: VOLUME */}
                                <div className="flex flex-col gap-3 relative z-10 bg-white/[0.03] p-4 rounded-2xl border border-white/5">
                                    <div className="flex items-center gap-2">
                                        <i className="fas fa-volume-high text-purple-400 text-xs"></i>
                                        <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                                            Volume
                                        </span>
                                    </div>

                                    <div className="flex flex-col gap-3 pt-1">
                                        {/* Volume da Voz */}
                                        <div className="flex flex-col gap-1.5 bg-black/20 p-2.5 rounded-xl border border-white/5">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-bold text-white/80 flex items-center gap-1.5 text-[11px]">
                                                    <i className="fas fa-microphone text-purple-400 text-[10px]"></i> Voz
                                                </span>
                                                <span className="font-black font-mono text-purple-300 text-xs">{voiceVolume}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0"
                                                max="100"
                                                value={voiceVolume}
                                                onChange={(e) => onChangeVoiceVolume?.(parseInt(e.target.value, 10))}
                                                className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all"
                                            />
                                        </div>

                                        {/* Volume do Playback */}
                                        <div className="flex flex-col gap-1.5 bg-black/20 p-2.5 rounded-xl border border-white/5">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-bold text-white/80 flex items-center gap-1.5 text-[11px]">
                                                    <i className="fas fa-music text-purple-400 text-[10px]"></i> Playback
                                                </span>
                                                <span className="font-black font-mono text-purple-300 text-xs">{playbackVolume}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0"
                                                max="100"
                                                value={playbackVolume}
                                                onChange={(e) => onChangePlaybackVolume?.(parseInt(e.target.value, 10))}
                                                className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* COLUNA 2: MIXAGEM & GRAVAÇÃO DE VOZ */}
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-col gap-3 relative z-10 bg-gradient-to-br from-indigo-950/40 to-slate-900/60 p-4 rounded-2xl border border-indigo-500/30">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                                            <i className="fas fa-compact-disc text-indigo-400"></i>
                                            <span>Mixagem & Gravação de Voz</span>
                                        </span>
                                        {savedRecordings && savedRecordings.length > 0 && (
                                            <span className="text-[9px] font-bold text-white/50 bg-white/10 px-2 py-0.5 rounded-full">
                                                {savedRecordings.length} salva{savedRecordings.length > 1 ? 's' : ''}
                                            </span>
                                        )}
                                    </div>

                                    {/* Mensagem se não houver gravação */}
                                    {!activeRecordingUrl && (!savedRecordings || savedRecordings.length === 0) && (
                                        <div className="flex items-start gap-2 p-3 rounded-xl bg-purple-950/40 border border-purple-500/20 text-purple-200 text-xs leading-relaxed">
                                            <i className="fas fa-info-circle text-purple-400 mt-0.5 shrink-0"></i>
                                            <span>
                                                Nenhuma gravação de voz encontrada para esta faixa. Cante no modo Karaokê para gravar e sincronizar sua voz com a mixagem.
                                            </span>
                                        </div>
                                    )}

                                    {/* Seletor de Gravações Anteriores */}
                                    {savedRecordings && savedRecordings.length > 0 && (
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] text-white/60 font-bold uppercase">Carregar gravação efetuada:</label>
                                            <select
                                                value={activeRecordingUrl || ''}
                                                onChange={(e) => onSelectRecording?.(e.target.value)}
                                                className="bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-purple-400 cursor-pointer"
                                            >
                                                <option value="">-- Selecione uma gravação --</option>
                                                {savedRecordings.map((rec, idx) => (
                                                    <option key={rec.id || idx} value={rec.recording_url}>
                                                        Gravação {idx + 1} {rec.score ? `(Score: ${rec.score})` : ''} - {new Date(rec.created_at || Date.now()).toLocaleDateString('pt-BR')}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    {/* CONTROLE DE SINCRONIZAÇÃO E COMPENSAÇÃO DE LATÊNCIA */}
                                    <div className="flex flex-col gap-2 p-3 rounded-xl bg-black/40 border border-white/10 mt-1">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-1.5">
                                                <i className="fas fa-arrows-left-right text-indigo-400 text-xs"></i>
                                                <span className="text-[10px] sm:text-[11px] font-bold text-white uppercase tracking-wider">
                                                    Sincronizar Voz e Instrumental
                                                </span>
                                            </div>
                                            <span className={`text-[11px] font-black font-mono px-2 py-0.5 rounded-lg border ${
                                                voiceSyncOffsetMs < 0
                                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                                    : voiceSyncOffsetMs > 0
                                                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                                        : 'bg-white/10 text-white/70 border-white/10'
                                            }`}>
                                                {voiceSyncOffsetMs < 0 
                                                    ? `${voiceSyncOffsetMs} ms (Adiantada)` 
                                                    : voiceSyncOffsetMs > 0 
                                                        ? `+${voiceSyncOffsetMs} ms (Atrasada)` 
                                                        : '0 ms (Original)'}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-white/50 px-0.5 font-medium">
                                            <span>← Adiantar voz (corrigir atraso)</span>
                                            <span>Atrasar voz →</span>
                                        </div>

                                        {/* Slider de Sincronia */}
                                        <div className="relative flex items-center">
                                            <input
                                                type="range"
                                                min="-800"
                                                max="800"
                                                step="10"
                                                value={voiceSyncOffsetMs}
                                                onChange={(e) => onChangeVoiceSyncOffset?.(parseInt(e.target.value, 10) || 0)}
                                                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400 focus:outline-none"
                                            />
                                        </div>

                                        {/* Botões de Ajuste Rápido */}
                                        <div className="grid grid-cols-5 gap-1.5 pt-0.5">
                                            <button
                                                type="button"
                                                onClick={() => onChangeVoiceSyncOffset?.(Math.max(-800, voiceSyncOffsetMs - 50))}
                                                className="py-1 px-1 rounded-lg bg-white/5 hover:bg-white/15 text-white text-[10px] font-bold transition-all border border-white/10 cursor-pointer active:scale-95"
                                                title="Adiantar voz em 50ms"
                                            >
                                                -50ms
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onChangeVoiceSyncOffset?.(Math.max(-800, voiceSyncOffsetMs - 10))}
                                                className="py-1 px-1 rounded-lg bg-white/5 hover:bg-white/15 text-white text-[10px] font-bold transition-all border border-white/10 cursor-pointer active:scale-95"
                                                title="Adiantar voz em 10ms"
                                            >
                                                -10ms
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onChangeVoiceSyncOffset?.(0)}
                                                className={`py-1 px-1 rounded-lg text-[10px] font-black transition-all border cursor-pointer active:scale-95 ${
                                                    voiceSyncOffsetMs === 0
                                                        ? 'bg-purple-600 text-white border-purple-400 shadow-sm shadow-purple-500/50'
                                                        : 'bg-white/10 hover:bg-white/20 text-white/80 border-white/15'
                                                }`}
                                                title="Resetar para 0ms"
                                            >
                                                0ms
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onChangeVoiceSyncOffset?.(Math.min(800, voiceSyncOffsetMs + 10))}
                                                className="py-1 px-1 rounded-lg bg-white/5 hover:bg-white/15 text-white text-[10px] font-bold transition-all border border-white/10 cursor-pointer active:scale-95"
                                                title="Atrasar voz em 10ms"
                                            >
                                                +10ms
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onChangeVoiceSyncOffset?.(Math.min(800, voiceSyncOffsetMs + 50))}
                                                className="py-1 px-1 rounded-lg bg-white/5 hover:bg-white/15 text-white text-[10px] font-bold transition-all border border-white/10 cursor-pointer active:scale-95"
                                                title="Atrasar voz em 50ms"
                                            >
                                                +50ms
                                            </button>
                                        </div>
                                    </div>

                                    {/* BOTÃO DOWNLOAD MIX (Sem o botão carregar mixagem) */}
                                    <div className="pt-2">
                                        <button
                                            type="button"
                                            disabled={isDownloadingMix || (!activeRecordingUrl && (!savedRecordings || savedRecordings.length === 0))}
                                            onClick={onDownloadMix}
                                            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/50 border border-emerald-400/40 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                                            title="Download Mix: Exportar a música final juntando a voz gravada, playback e efeitos"
                                        >
                                            <i className={`fas ${isDownloadingMix ? 'fa-spinner fa-spin' : 'fa-download'} text-xs`}></i>
                                            <span>{isDownloadingMix ? 'Exportando Mixagem...' : 'Download Mix (Voz + Playback)'}</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* RODAPÉ / AÇÕES */}
                <div className="pt-2 relative z-10 flex flex-col sm:flex-row gap-2.5 border-t border-white/10">
                    {/* Botão Principal: Salvar Configurações */}
                    <button
                        type="button"
                        disabled={isSavingSettings}
                        onClick={onSaveSettings}
                        className="flex-1 py-3 px-4 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-xl shadow-purple-900/60 transition-all cursor-pointer active:scale-95 border border-purple-400/50"
                        title="Salvar configurações para esta música"
                    >
                        <i className={`fas ${isSavingSettings ? 'fa-spinner fa-spin' : 'fa-check'} text-xs`}></i>
                        <span>{isSavingSettings ? 'Salvando...' : 'Salvar Configurações'}</span>
                    </button>

                    {/* Botão Restaurar Original */}
                    <button
                        type="button"
                        disabled={!isModified}
                        onClick={onReset}
                        className={`sm:w-48 py-3 px-4 rounded-2xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 border ${
                            isModified
                                ? 'bg-white/5 hover:bg-white/10 text-white/80 border-white/10'
                                : 'bg-transparent text-white/25 border-white/5 cursor-not-allowed'
                        }`}
                        title="Restaurar valores padrão"
                    >
                        <i className="fas fa-rotate-left text-[10px]"></i>
                        <span>Restaurar original</span>
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
