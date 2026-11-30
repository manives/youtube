import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import {
  Play,
  Square,
  Volume2,
  VolumeX,
  Sliders,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Smartphone,
  Sun,
  Flame,
  Clock,
  Sparkles,
  Activity,
  Layers,
  Vibrate
} from 'lucide-react';

const TIME_SIGNATURES = [
  { label: '2/4', beats: 2, defaultAccent: [3, 1] },
  { label: '3/4', beats: 3, defaultAccent: [3, 1, 1] },
  { label: '4/4', beats: 4, defaultAccent: [3, 1, 2, 1] },
  { label: '5/4', beats: 5, defaultAccent: [3, 1, 2, 1, 1] },
  { label: '6/8', beats: 6, defaultAccent: [3, 1, 1, 2, 1, 1] },
];

const SUBDIVISIONS = [
  { id: '1', label: '1:1', name: 'Semínima', symbol: '♩', factor: 1 },
  { id: '2', label: '1:2', name: 'Colcheia', symbol: '♫', factor: 2 },
  { id: '3', label: '1:3', name: 'Tercina', symbol: '3', factor: 3 },
  { id: '4', label: '1:4', name: 'Semicolcheia', symbol: '♬', factor: 4 },
];

const SOUND_SETS = [
  { id: 'wood', name: 'Woodblock', desc: 'Ressonante' },
  { id: 'beep', name: 'Beep Estúdio', desc: 'Senoidal limpo' },
  { id: 'tick', name: 'Mecânico', desc: 'Relógio clássico' },
  { id: 'drum', name: 'Bateria', desc: 'Bumbo & Caixa' },
];

const TEMPO_DESCRIPTIONS = [
  { max: 45, label: 'Largo' },
  { max: 60, label: 'Larghetto' },
  { max: 76, label: 'Adagio' },
  { max: 108, label: 'Andante' },
  { max: 120, label: 'Moderato' },
  { max: 156, label: 'Allegro' },
  { max: 176, label: 'Vivace' },
  { max: 200, label: 'Presto' },
  { max: 320, label: 'Prestissimo' },
];

export default function Metronomo({ auth, toolInfo = {} }) {
  const [bpm, setBpm] = useState(100);
  const [isPlaying, setIsPlaying] = useState(false);
  const [signatureIndex, setSignatureIndex] = useState(2); // 4/4
  const [pattern, setPattern] = useState(TIME_SIGNATURES[2].defaultAccent);
  const [subdivision, setSubdivision] = useState(SUBDIVISIONS[0]);
  const [soundSet, setSoundSet] = useState('wood');

  // Volumes independentes (Mixer)
  const [volMaster, setVolMaster] = useState(0.9);
  const [volDownbeat, setVolDownbeat] = useState(1.0);
  const [volMedium, setVolMedium] = useState(0.7);
  const [volWeak, setVolWeak] = useState(0.4);
  const [volSub, setVolSub] = useState(0.3);

  // Estados Visuais para feedback a 60fps
  const [currentBeatVisual, setCurrentBeatVisual] = useState(0);
  const [currentSubVisual, setCurrentSubVisual] = useState(0);
  const [isDownbeatFlash, setIsDownbeatFlash] = useState(false);
  const [isFlashActive, setIsFlashActive] = useState(false);

  // Utilitários móveis
  const [vibrateEnabled, setVibrateEnabled] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const [tapNotice, setTapNotice] = useState(null);

  // Refs de controle do motor de áudio
  const audioCtxRef = useRef(null);
  const wakeLockRef = useRef(null);
  const tapTimesRef = useRef([]);

  // Refs de estado dinâmico para leitura síncrona sem reiniciar o timer
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;

  const patternRef = useRef(pattern);
  patternRef.current = pattern;

  const subFactorRef = useRef(subdivision.factor);
  subFactorRef.current = subdivision.factor;

  const soundSetRef = useRef(soundSet);
  soundSetRef.current = soundSet;

  const volumesRef = useRef({
    master: volMaster,
    downbeat: volDownbeat,
    medium: volMedium,
    weak: volWeak,
    sub: volSub,
  });
  volumesRef.current = {
    master: volMaster,
    downbeat: volDownbeat,
    medium: volMedium,
    weak: volWeak,
    sub: volSub,
  };

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Estado do Agendador (Tempo absoluto em segundos)
  const nextNoteTimeRef = useRef(0);
  const stepCountRef = useRef(0);
  const timerIdRef = useRef(null);

  // Inicializa ou reativa o AudioContext
  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtxRef.current = new AudioCtx({ latencyHint: 'interactive' });
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  // Síntese acústica com nós dedicados por nota
  const playPulse = (time, accentType, isSubdivision) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const v = volumesRef.current;
    let targetGain = 0;

    if (isSubdivision) {
      targetGain = v.sub;
    } else {
      if (accentType === 3) targetGain = v.downbeat;
      else if (accentType === 2) targetGain = v.medium;
      else if (accentType === 1) targetGain = v.weak;
      else targetGain = 0; // Mudo (0)
    }

    const finalGain = targetGain * v.master;
    if (finalGain <= 0.001) return;

    const sound = soundSetRef.current;

    if (sound === 'wood') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = 'bandpass';
      filter.Q.setValueAtTime(8, time);

      if (isSubdivision) {
        osc.frequency.setValueAtTime(650, time);
        filter.frequency.setValueAtTime(650, time);
      } else if (accentType === 3) {
        osc.frequency.setValueAtTime(1200, time);
        filter.frequency.setValueAtTime(1200, time);
      } else if (accentType === 2) {
        osc.frequency.setValueAtTime(950, time);
        filter.frequency.setValueAtTime(950, time);
      } else {
        osc.frequency.setValueAtTime(750, time);
        filter.frequency.setValueAtTime(750, time);
      }

      osc.type = 'triangle';

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(finalGain, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + (isSubdivision ? 0.035 : 0.055));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 0.06);
    } else if (sound === 'beep') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      let freq = 880;
      if (isSubdivision) freq = 440;
      else if (accentType === 3) freq = 1760;
      else if (accentType === 2) freq = 1320;
      else freq = 880;

      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(finalGain, time + 0.001);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + (isSubdivision ? 0.04 : 0.06));

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 0.065);
    } else if (sound === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isSubdivision ? 1200 : accentType === 3 ? 2400 : 1600, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(finalGain, time + 0.001);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.025);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 0.03);
    } else {
      // Bateria
      if (!isSubdivision && accentType === 3) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(140, time);
        osc.frequency.exponentialRampToValueAtTime(45, time + 0.07);

        gain.gain.setValueAtTime(finalGain, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.11);
      } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(isSubdivision ? 900 : 1400, time);

        gain.gain.setValueAtTime(finalGain * 0.7, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.035);
      }
    }
  };

  // Ciclo Principal do Escalonador (Lookahead Engine)
  const scheduleNextSteps = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const scheduleAheadTime = 0.1;

    while (nextNoteTimeRef.current < ctx.currentTime + scheduleAheadTime) {
      const factor = subFactorRef.current;
      const currentPattern = patternRef.current;
      const totalBeats = currentPattern.length;

      // Cálculo de compasso imutável por step = stepCount % totalStepsInBar
      const totalStepsInBar = totalBeats * factor;
      const stepInBar = stepCountRef.current % totalStepsInBar;

      const isMainBeat = stepInBar % factor === 0;
      const mainBeatIndex = Math.floor(stepInBar / factor);
      const subIndex = stepInBar % factor;
      const isSubdivision = !isMainBeat;
      const accent = currentPattern[mainBeatIndex];

      const noteTime = nextNoteTimeRef.current;

      // 1. Tocar áudio
      playPulse(noteTime, accent, isSubdivision);

      // 2. Disparar sincronizadores de interface e vibração no momento preciso
      const delayMs = Math.max(0, (noteTime - ctx.currentTime) * 1000);

      if (isMainBeat) {
        const beatToHighlight = mainBeatIndex;
        const isFirst = mainBeatIndex === 0 && accent > 0;

        setTimeout(() => {
          if (!isPlayingRef.current) return;
          setCurrentBeatVisual(beatToHighlight);
          setCurrentSubVisual(0);
          setIsFlashActive(true);
          setTimeout(() => setIsFlashActive(false), 80);

          if (isFirst) {
            setIsDownbeatFlash(true);
            setTimeout(() => setIsDownbeatFlash(false), 120);

            if (vibrateEnabled && 'vibrate' in navigator) {
              navigator.vibrate(40);
            }
          } else if (accent > 0 && vibrateEnabled && 'vibrate' in navigator) {
            navigator.vibrate(18);
          }
        }, delayMs);
      } else {
        const subToHighlight = subIndex;
        setTimeout(() => {
          if (!isPlayingRef.current) return;
          setCurrentSubVisual(subToHighlight);
        }, delayMs);
      }

      // 3. Avançar o relógio sem acúmulo de atraso
      const secondsPerBeat = 60.0 / bpmRef.current;
      const secondsPerStep = secondsPerBeat / factor;

      nextNoteTimeRef.current += secondsPerStep;
      stepCountRef.current += 1;
    }

    timerIdRef.current = setTimeout(scheduleNextSteps, 25);
  }, [vibrateEnabled]);

  // Iniciar e Parar
  const handleTogglePlay = async () => {
    const ctx = getAudioContext();

    if (isPlaying) {
      if (timerIdRef.current) clearTimeout(timerIdRef.current);
      setIsPlaying(false);
      setCurrentBeatVisual(0);
      setCurrentSubVisual(0);
      setIsDownbeatFlash(false);
      setIsFlashActive(false);
      releaseWakeLock();
    } else {
      await ctx.resume();
      // Margem segura de 50ms para o hardware móvel preparar os buffers
      nextNoteTimeRef.current = ctx.currentTime + 0.05;
      stepCountRef.current = 0; // Garante que começa rigorosamente no TEMPO 1
      setIsPlaying(true);
      requestWakeLock();
      scheduleNextSteps();
    }
  };

  // Screen Wake Lock API
  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        setWakeLockActive(true);
      }
    } catch {
      setWakeLockActive(false);
    }
  };

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release();
      wakeLockRef.current = null;
      setWakeLockActive(false);
    }
  };

  const handleSelectSignature = (index) => {
    const sig = TIME_SIGNATURES[index];
    setSignatureIndex(index);
    setPattern(sig.defaultAccent);
    if (isPlaying) {
      stepCountRef.current = 0;
    }
  };

  const toggleBeatAccent = (index) => {
    setPattern((prev) => {
      const next = [...prev];
      const cycle = [3, 2, 1, 0];
      const nextIdx = (cycle.indexOf(next[index]) + 1) % cycle.length;
      next[index] = cycle[nextIdx];
      return next;
    });
  };

  const handleTap = () => {
    const now = performance.now();
    const taps = tapTimesRef.current.filter((t) => now - t < 2500);
    taps.push(now);
    tapTimesRef.current = taps;

    if (taps.length >= 2) {
      const diffs = [];
      for (let i = 1; i < taps.length; i++) {
        diffs.push(taps[i] - taps[i - 1]);
      }
      const avgDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const calculatedBpm = Math.round(60000 / avgDiff);
      const bounded = Math.min(300, Math.max(30, calculatedBpm));
      setBpm(bounded);
      setTapNotice(`${bounded} BPM`);
      setTimeout(() => setTapNotice(null), 1000);
    } else {
      setTapNotice('Toque...');
    }
  };

  const tempoDesc = useMemo(() => {
    const item = TEMPO_DESCRIPTIONS.find((t) => bpm <= t.max);
    return item ? item.label : 'Prestissimo';
  }, [bpm]);

  useEffect(() => {
    return () => {
      if (timerIdRef.current) clearTimeout(timerIdRef.current);
      releaseWakeLock();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        try {
          audioCtxRef.current.close();
        } catch {}
      }
    };
  }, []);

  return (
    <AuthenticatedLayout
      user={auth?.user}
      header="Top Metrônomo"
      headerSubtitle="METRÔNOMO PROFISSIONAL DE ALTA PRECISÃO • ENGINE 0 DRIFT"
      headerActions={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Web Audio 0 Drift
          </span>
        </div>
      }
    >
      <Head title="Top Metrônomo - Compositor.top" />

      {/* Conteúdo Centralizado na Página */}
      <div className="w-full min-h-[calc(100vh-14rem)] flex items-center justify-center py-4 sm:py-8 px-2 sm:px-4">
        
        {/* Container Dark Studio Hardware do Metrônomo */}
        <div className="w-full max-w-[440px] bg-slate-950 text-slate-100 rounded-[32px] border border-slate-850 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.7)] flex flex-col justify-between p-5 sm:p-6 relative pb-6 select-none overflow-hidden touch-manipulation">
          
          {/* Glow de fundo reativo */}
          <div 
            className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-[100px] pointer-events-none transition-all duration-150 opacity-25"
            style={{
              background: isDownbeatFlash
                ? 'radial-gradient(circle, #f43f5e 20%, #6366f1 80%)'
                : isFlashActive
                ? 'radial-gradient(circle, #6366f1 20%, #3b82f6 80%)'
                : 'radial-gradient(circle, #1e293b 0%, transparent 70%)'
            }}
          />

          {/* ============================================================
              TOPO: BARRA DE STATUS
              ============================================================ */}
          <header className="flex items-center justify-between pb-3 border-b border-slate-800/80 z-20">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'}`} />
              <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase">
                {isPlaying ? 'Sincronizado' : 'Pronto'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVibrateEnabled(!vibrateEnabled)}
                className={`p-2 rounded-xl border text-xs transition active:scale-95 cursor-pointer ${
                  vibrateEnabled
                    ? 'bg-indigo-950/70 border-indigo-500/40 text-indigo-300'
                    : 'bg-slate-900 border-slate-800 text-slate-600'
                }`}
                title="Vibração Tátil"
              >
                <Smartphone size={14} />
              </button>

              <button
                type="button"
                onClick={requestWakeLock}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[10px] font-bold transition active:scale-95 cursor-pointer ${
                  wakeLockActive
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                    : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
                title="Manter Tela Ligada"
              >
                <Sun size={12} className={wakeLockActive ? 'animate-spin' : ''} />
                <span>{wakeLockActive ? 'Tela ON' : 'Tela Auto'}</span>
              </button>
            </div>
          </header>

          {/* ============================================================
              CENTRO: DISPLAY DE BPM & SEQUENCIADOR DE COMPASSO
              ============================================================ */}
          <main className="flex flex-col items-center gap-3.5 my-auto py-3 z-10 w-full">
            
            {/* Badge de Indicação do Tempo 1 (Downbeat) */}
            <div
              className={`text-[11px] font-black uppercase tracking-wider px-3.5 py-1 rounded-full transition-all duration-100 ${
                isDownbeatFlash
                  ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/50 scale-105'
                  : 'bg-slate-900/90 text-slate-400 border border-slate-800'
              }`}
            >
              {isPlaying ? (currentBeatVisual === 0 ? '● TEMPO 1 (DOWNBEAT)' : `TEMPO ${currentBeatVisual + 1}`) : 'COMPASSO'}
            </div>

            {/* Cartão de Exibição do BPM */}
            <div 
              className={`w-full py-4 px-6 rounded-3xl border transition-all duration-75 flex flex-col items-center justify-center backdrop-blur-md relative ${
                isDownbeatFlash
                  ? 'border-rose-500/80 bg-rose-500/10 shadow-[0_0_30px_rgba(244,63,94,0.25)]'
                  : isFlashActive
                  ? 'border-indigo-500/60 bg-indigo-500/10'
                  : 'border-slate-800/80 bg-slate-900/60 shadow-inner'
              }`}
            >
              <div className="flex items-baseline gap-1.5 font-mono">
                <span className="text-7xl font-black tracking-tight text-white drop-shadow-md">
                  {bpm}
                </span>
                <span className="text-xs font-bold text-indigo-400 tracking-wider">BPM</span>
              </div>

              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  {tempoDesc}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  • {subdivision.name} ({subdivision.symbol})
                </span>
              </div>
            </div>

            {/* Botões de Passo Rápido para Polegar */}
            <div className="grid grid-cols-4 gap-2 w-full">
              <button
                type="button"
                onClick={() => setBpm((b) => Math.max(30, b - 5))}
                className="py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-mono font-bold text-xs active:scale-95 transition hover:bg-slate-800 cursor-pointer"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => setBpm((b) => Math.max(30, b - 1))}
                className="py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-mono font-bold text-xs active:scale-95 transition hover:bg-slate-800 cursor-pointer"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => setBpm((b) => Math.min(300, b + 1))}
                className="py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-mono font-bold text-xs active:scale-95 transition hover:bg-slate-800 cursor-pointer"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => setBpm((b) => Math.min(300, b + 5))}
                className="py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 font-mono font-bold text-xs active:scale-95 transition hover:bg-slate-800 cursor-pointer"
              >
                +5
              </button>
            </div>

            {/* Slider Amplo Contínuo */}
            <div className="w-full px-1 flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-500 font-bold">30</span>
              <input
                type="range"
                min="30"
                max="280"
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 touch-none"
              />
              <span className="text-[10px] font-mono text-slate-500 font-bold">280</span>
            </div>

            {/* Sequenciador Tátil de Compasso Clicável */}
            <div className="w-full bg-slate-900/70 p-3 rounded-2xl border border-slate-800 flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Acentos do Compasso
                </span>
                <span className="text-[10px] font-mono text-indigo-400">
                  {pattern.length} Batidas • Toque p/ alterar
                </span>
              </div>

              <div 
                className="grid gap-1.5 w-full"
                style={{ gridTemplateColumns: `repeat(${pattern.length}, minmax(0, 1fr))` }}
              >
                {pattern.map((accentLevel, index) => {
                  const isActive = isPlaying && currentBeatVisual === index;

                  let badgeStyle = 'bg-slate-950/80 border-dashed border-slate-800 text-slate-600';
                  let tag = 'MUDO';

                  if (accentLevel === 3) {
                    badgeStyle = 'bg-rose-500/20 text-rose-300 border-rose-500/60 shadow-md shadow-rose-500/10';
                    tag = 'FORTE';
                  } else if (accentLevel === 2) {
                    badgeStyle = 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-md shadow-amber-500/10';
                    tag = 'MÉDIO';
                  } else if (accentLevel === 1) {
                    badgeStyle = 'bg-indigo-500/20 text-indigo-300 border-indigo-500/60';
                    tag = 'FRACO';
                  }

                  return (
                    <button
                      type="button"
                      key={index}
                      onClick={() => toggleBeatAccent(index)}
                      className={`py-3 px-1 rounded-xl border flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer ${badgeStyle} ${
                        isActive
                          ? 'ring-2 ring-white scale-105 shadow-md shadow-white/20 !bg-opacity-100'
                          : ''
                      }`}
                    >
                      <span className="text-xs font-mono font-black">{index + 1}</span>
                      <span className="text-[8px] uppercase font-bold mt-0.5">{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seletores de Compasso e Subdivisão */}
            <div className="grid grid-cols-2 gap-2 w-full text-xs">
              {/* Fórmula de Compasso */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-2.5 flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase text-slate-500">Compasso</span>
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {TIME_SIGNATURES.map((sig, idx) => (
                    <button
                      type="button"
                      key={sig.label}
                      onClick={() => handleSelectSignature(idx)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition cursor-pointer ${
                        signatureIndex === idx
                          ? 'bg-indigo-600 border-indigo-400 text-white shadow-xs'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sig.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subdivisão */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-2.5 flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase text-slate-500">Subdivisão</span>
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {SUBDIVISIONS.map((sub) => (
                    <button
                      type="button"
                      key={sub.id}
                      onClick={() => setSubdivision(sub)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition cursor-pointer ${
                        subdivision.id === sub.id
                          ? 'bg-indigo-600 border-indigo-400 text-white shadow-xs'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

          </main>

          {/* ============================================================
              BASE: CONTROLES PRIMÁRIOS PARA POLEGAR
              ============================================================ */}
          <footer className="w-full flex flex-col gap-2.5 pt-2 z-20">
            <div className="flex items-center gap-2">
              
              {/* Tap Tempo */}
              <button
                type="button"
                onClick={handleTap}
                className="flex-1 py-3.5 bg-slate-900 active:bg-slate-800 border border-slate-800 rounded-2xl font-bold text-xs text-indigo-300 flex flex-col items-center justify-center transition active:scale-95 shadow-md cursor-pointer hover:border-slate-700"
              >
                <Sparkles size={16} className="text-indigo-400 mb-0.5" />
                <span>{tapNotice ? tapNotice : 'TAP'}</span>
              </button>

              {/* Botão Play / Stop Gigante */}
              <button
                type="button"
                onClick={handleTogglePlay}
                className={`flex-[2] py-4 rounded-2xl font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2 active:scale-95 transition-all shadow-xl cursor-pointer ${
                  isPlaying
                    ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/30'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/30'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Square size={18} fill="currentColor" />
                    <span>PARAR</span>
                  </>
                ) : (
                  <>
                    <Play size={18} fill="currentColor" />
                    <span>INICIAR</span>
                  </>
                )}
              </button>

              {/* Botão Mixer / Gaveta */}
              <button
                type="button"
                onClick={() => setShowDrawer(!showDrawer)}
                className={`p-4 rounded-2xl border transition active:scale-95 cursor-pointer ${
                  showDrawer
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Ajustes e Mixer"
              >
                <Sliders size={18} />
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span>Lookahead Engine • 0 Drift</span>
              <button
                type="button"
                onClick={() => {
                  if (isPlaying) handleTogglePlay();
                  setBpm(100);
                  setCurrentBeatVisual(0);
                }}
                className="flex items-center gap-1 hover:text-slate-300 transition cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>Reset 100</span>
              </button>
            </div>
          </footer>

          {/* ============================================================
              GAVETA INFERIOR MOBILE COM MIXER E TIMBRES
              ============================================================ */}
          {showDrawer && (
            <div className="absolute inset-x-0 bottom-0 bg-slate-900/98 border-t border-slate-700/90 rounded-t-3xl p-4 sm:p-5 z-40 backdrop-blur-2xl shadow-[0_-20px_50px_rgba(0,0,0,0.85)] flex flex-col gap-3 transition-all duration-200">
              {/* Barra indicadora de gaveta (Pull handle) */}
              <div className="w-10 h-1 bg-slate-700/80 rounded-full mx-auto -mt-1 mb-1" />

              <div className="flex items-center justify-between pb-2 border-b border-slate-800/90">
                <span className="text-xs font-black uppercase tracking-wider text-slate-200">
                  Mixer & Timbres
                </span>
                <button
                  type="button"
                  onClick={() => setShowDrawer(false)}
                  className="text-xs font-bold text-slate-400 hover:text-white cursor-pointer px-2.5 py-1 rounded-lg hover:bg-slate-800 transition"
                >
                  Fechar
                </button>
              </div>

              {/* Seleção do Timbre */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                  Timbre Sintetizado
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {SOUND_SETS.map((snd) => (
                    <button
                      type="button"
                      key={snd.id}
                      onClick={() => setSoundSet(snd.id)}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-left transition cursor-pointer ${
                        soundSet === snd.id
                          ? 'bg-indigo-600 border-indigo-400 text-white shadow-md shadow-indigo-600/30'
                          : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-950 hover:text-white'
                      }`}
                    >
                      <div className="font-bold">{snd.name}</div>
                      <div className="text-[9px] opacity-75">{snd.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mixer de Volumes */}
              <div className="flex flex-col gap-2.5 pt-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Volume por Intensidade
                </span>

                {/* Tempo 1 Forte */}
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-rose-400 font-semibold w-24">Tempo 1 (Forte):</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={volDownbeat}
                    onChange={(e) => setVolDownbeat(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-950 rounded appearance-none accent-rose-500 cursor-pointer"
                  />
                  <span className="font-mono text-slate-300 w-8 text-right">
                    {Math.round(volDownbeat * 100)}%
                  </span>
                </div>

                {/* Tempo Médio */}
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-amber-400 font-semibold w-24">Tempo Médio:</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={volMedium}
                    onChange={(e) => setVolMedium(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-950 rounded appearance-none accent-amber-500 cursor-pointer"
                  />
                  <span className="font-mono text-slate-300 w-8 text-right">
                    {Math.round(volMedium * 100)}%
                  </span>
                </div>

                {/* Tempos Fracos */}
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-indigo-400 font-semibold w-24">Tempos Fracos:</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={volWeak}
                    onChange={(e) => setVolWeak(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-950 rounded appearance-none accent-indigo-500 cursor-pointer"
                  />
                  <span className="font-mono text-slate-300 w-8 text-right">
                    {Math.round(volWeak * 100)}%
                  </span>
                </div>

                {/* Subdivisões */}
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-300 font-semibold w-24">Subdivisões:</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={volSub}
                    onChange={(e) => setVolSub(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-950 rounded appearance-none accent-slate-400 cursor-pointer"
                  />
                  <span className="font-mono text-slate-300 w-8 text-right">
                    {Math.round(volSub * 100)}%
                  </span>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>
    </AuthenticatedLayout>
  );
}
