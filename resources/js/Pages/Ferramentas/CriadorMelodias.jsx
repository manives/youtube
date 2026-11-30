import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import Swal from 'sweetalert2';
import Soundfont from 'soundfont-player';
import PianoRollEditor from '@/Components/PianoRollEditor';
import { checkToolCredits } from '@/Utils/toolCredits';

const SEMITONES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_MAP = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' };

const NOTE_TO_SEMI = {
    'C': 0, 'B#': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'Fb': 4,
    'F': 5, 'E#': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11
};

// Opções de notas cromáticas C2 a C6
const CHROMATIC_NOTE_OPTIONS = [];
for (let p = 36; p <= 84; p++) {
    const pitchClass = p % 12;
    const octave = Math.floor(p / 12) - 1;
    const name = `${SEMITONES[pitchClass]}${octave}`;
    CHROMATIC_NOTE_OPTIONS.push({ pitch: p, name, label: `${name} (MIDI ${p})` });
}

// Opções de Trilhas / Stems para Extração
const AVAILABLE_TRACKS = [
    {
        id: 'vocals',
        name: 'Vocal / Voz Principal',
        badge: '🎤 Melodia Cantada',
        desc: 'Isola e extrai a linha melódica cantada pela voz principal (120Hz a 1600Hz).',
        color: 'text-emerald-400',
        activeBorder: 'border-emerald-500 bg-emerald-950/40 ring-2 ring-emerald-500/30',
        inactiveBorder: 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
    },
    {
        id: 'harmony',
        name: 'Instrumento Harmônico (Violão / Guitarra / Piano)',
        badge: '🎸 Harmonia & Solos',
        desc: 'Extrai dedilhados, acordes e solos de instrumentos harmônicos (100Hz a 3200Hz).',
        color: 'text-amber-400',
        activeBorder: 'border-amber-500 bg-amber-950/40 ring-2 ring-amber-500/30',
        inactiveBorder: 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
    },
    {
        id: 'bass',
        name: 'Linha de Baixo (Bassline)',
        badge: '🎸 Frequências Graves',
        desc: 'Extrai as notas fundamentais do contrabaixo e linha rítmica grave (40Hz a 320Hz).',
        color: 'text-purple-400',
        activeBorder: 'border-purple-500 bg-purple-950/40 ring-2 ring-purple-500/30',
        inactiveBorder: 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
    },
    {
        id: 'full',
        name: 'Mix Completo (Áudio Geral)',
        badge: '🎼 Melodia Predominante',
        desc: 'Analisa o espectro sonoro completo do áudio original sem isolamento de bandas.',
        color: 'text-cyan-400',
        activeBorder: 'border-cyan-500 bg-cyan-950/40 ring-2 ring-cyan-500/30',
        inactiveBorder: 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
    }
];

// Mecanismo de Áudio Web Audio API com Soundfonts de Estúdio Reais
class StudioAudioEngine {
    constructor() {
        this.ctx = null;
        this.instruments = {};
        this.loadingPromises = {};
        this.masterGain = null;
        this.compressor = null;
    }

    init() {
        if (!this.ctx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContextClass();

            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
            this.compressor.knee.setValueAtTime(10, this.ctx.currentTime);
            this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(1.2, this.ctx.currentTime);

            this.compressor.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    async getInstrument(name = 'acoustic_guitar_nylon') {
        this.init();
        if (this.instruments[name]) return this.instruments[name];
        if (this.loadingPromises[name]) return this.loadingPromises[name];

        this.loadingPromises[name] = Soundfont.instrument(this.ctx, name, {
            soundfont: 'MusyngKite',
            destination: this.compressor || this.ctx.destination,
        }).then(inst => {
            this.instruments[name] = inst;
            return inst;
        }).catch(async () => {
            return Soundfont.instrument(this.ctx, name, {
                soundfont: 'FluidR3_GM',
                destination: this.compressor || this.ctx.destination,
            }).then(inst => {
                this.instruments[name] = inst;
                return inst;
            }).catch(() => null);
        });

        return this.loadingPromises[name];
    }

    startNote(midiPitch, selectedInstrument = 'violao') {
        this.init();
        const soundfontMap = {
            'violao': 'acoustic_guitar_nylon',
            'teclado': 'acoustic_grand_piano',
            'ukulele': 'acoustic_guitar_steel'
        };
        const soundfontName = soundfontMap[selectedInstrument] || 'acoustic_guitar_nylon';

        if (!this.activeNodes) this.activeNodes = new Map();
        this.stopNote(midiPitch);

        const inst = this.instruments[soundfontName];
        if (inst) {
            try {
                const playingNode = inst.play(midiPitch, this.ctx.currentTime, {
                    gain: 1.6,
                    duration: 15
                });
                this.activeNodes.set(midiPitch, { type: 'soundfont', node: playingNode });
                return;
            } catch (e) {}
        }

        // Sintetizador em tempo real instantâneo
        try {
            const now = this.ctx.currentTime;
            const freq = 440 * Math.pow(2, (midiPitch - 69) / 12);
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = selectedInstrument === 'teclado' ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.35, now + 0.015);

            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(now);

            this.activeNodes.set(midiPitch, { type: 'synth', osc, gain });
        } catch (e) {}
    }

    stopNote(midiPitch) {
        if (!this.activeNodes || !this.activeNodes.has(midiPitch)) return;
        const item = this.activeNodes.get(midiPitch);
        this.activeNodes.delete(midiPitch);

        if (item.type === 'soundfont' && item.node && typeof item.node.stop === 'function') {
            try {
                item.node.stop(this.ctx.currentTime + 0.05);
            } catch (e) {}
        } else if (item.type === 'synth') {
            try {
                const now = this.ctx.currentTime;
                item.gain.gain.cancelScheduledValues(now);
                item.gain.gain.setValueAtTime(item.gain.gain.value, now);
                item.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
                item.osc.stop(now + 0.08);
            } catch (e) {}
        }
    }

    async playSingleNote(midiPitch, duration = 0.5, selectedInstrument = 'violao') {
        this.init();
        const soundfontMap = {
            'violao': 'acoustic_guitar_nylon',
            'teclado': 'acoustic_grand_piano',
            'ukulele': 'acoustic_guitar_steel'
        };
        const soundfontName = soundfontMap[selectedInstrument] || 'acoustic_guitar_nylon';

        try {
            const inst = await this.getInstrument(soundfontName);
            if (inst) {
                inst.play(midiPitch, this.ctx.currentTime, {
                    duration: Math.max(0.2, duration),
                    gain: 1.5
                });
                return;
            }
        } catch (e) {}

        this.playSyntheticSingleNote(midiPitch, duration);
    }

    playMetronomeClick(isStrong = false) {
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isStrong ? 1200 : 800, now);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
    }

    playSyntheticSingleNote(midiPitch, duration = 0.5) {
        this.init();
        const now = this.ctx.currentTime;
        const freq = 440 * Math.pow(2, (midiPitch - 69) / 12);

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.35, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.2, duration));

        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);

        osc.start(now);
        osc.stop(now + duration + 0.1);
    }
}

const studioAudio = new StudioAudioEngine();

export default function CriadorMelodias({ auth, engine_status }) {
    // Estados de Melodia e Visualização
    const [melodyNotes, setMelodyNotes] = useState([
        { id: 1, start: 0.0, end: 0.5, pitch: 60, note_name: 'C4', word: 'Minha' },
        { id: 2, start: 0.5, end: 1.0, pitch: 64, note_name: 'E4', word: 'voz' },
        { id: 3, start: 1.0, end: 1.5, pitch: 67, note_name: 'G4', word: 'ou' },
        { id: 4, start: 1.5, end: 2.5, pitch: 72, note_name: 'C5', word: 'instrumento' },
    ]);
    const [melodyViewMode, setMelodyViewMode] = useState('pianoroll'); // 'pianoroll' | 'table'
    const [selectedInstrument, setSelectedInstrument] = useState('violao');
    const [bpm, setBpm] = useState(120);
    const [customKey, setCustomKey] = useState('auto');
    const [jobId, setJobId] = useState(null);

    // Modo Adicionar ao Projeto Existente (Continuar Música)
    const [appendMode, setAppendMode] = useState(false);

    // Estados de Reprodução da Melodia
    const [isMelodyPlaying, setIsMelodyPlaying] = useState(false);
    const [playingNoteId, setPlayingNoteId] = useState(null);
    const [currentTime, setCurrentTime] = useState(0);
    const melodyPlayTimeoutRef = useRef([]);

    // Estados de Gravação via Teclado do Computador (QWERTY Real-Time Recording)
    const [isRecordingKeyboard, setIsRecordingKeyboard] = useState(false);
    const keyboardActiveNotesRef = useRef(new Map());
    const keyboardRecordIntervalRef = useRef(null);
    const keyboardRecordStartTimeRef = useRef(0);
    const keyboardRecordProjectOffsetRef = useRef(0);
    const metronomeBeatCountRef = useRef(0);
    const currentTimeRef = useRef(0);

    // Estados de Carregamento e Feedback
    const [loading, setLoading] = useState(false);
    const [progressStep, setProgressStep] = useState('');
    const [isHarmonizing, setIsHarmonizing] = useState(false);
    const [harmonizedResult, setHarmonizedResult] = useState(null);

    // Estados de Drag & Drop e Seleção de Trilhas de Áudio
    const [isDraggingFile, setIsDraggingFile] = useState(false);
    const audioFileInputRef = useRef(null);
    const [isTracksModalOpen, setIsTracksModalOpen] = useState(false);
    const [pendingAudioFile, setPendingAudioFile] = useState(null);
    const [selectedTracks, setSelectedTracks] = useState(['vocals']);

    // Estados do Gravador de Áudio ao Vivo (Microfone/Instrumento)
    const [isRecording, setIsRecording] = useState(false);
    const [recordedBlob, setRecordedBlob] = useState(null);
    const [recordingTime, setRecordingTime] = useState(0);
    const [audioLevel, setAudioLevel] = useState(0);

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const recordingTimerRef = useRef(null);
    const analyserRef = useRef(null);
    const micStreamRef = useRef(null);
    const animationFrameRef = useRef(null);

    // Mantém ref atualizada do currentTime para gravação
    useEffect(() => {
        currentTimeRef.current = currentTime;
    }, [currentTime]);

    // Pré-carrega Soundfonts de estúdio
    useEffect(() => {
        studioAudio.getInstrument('acoustic_guitar_nylon');
        studioAudio.getInstrument('acoustic_grand_piano');
        studioAudio.getInstrument('acoustic_guitar_steel');
    }, []);

    // Limpa timers ao desmontar
    useEffect(() => {
        return () => {
            melodyPlayTimeoutRef.current.forEach(clearTimeout);
            if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
            if (keyboardRecordIntervalRef.current) clearInterval(keyboardRecordIntervalRef.current);
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            if (micStreamRef.current) {
                micStreamRef.current.getTracks().forEach(t => t.stop());
            }
        };
    }, []);

    // -------------------------------------------------------------
    // GRAVADOR DE INSTRUMENTO / VOZ AO VIVO
    // -------------------------------------------------------------
    const startRecording = async () => {
        try {
            audioChunksRef.current = [];
            setRecordedBlob(null);
            setRecordingTime(0);

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: false,
                }
            });
            micStreamRef.current = stream;

            // Medidor VU e Analisador de Áudio
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            const audioCtx = new AudioContextClass();
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            analyserRef.current = analyser;

            const updateAudioLevel = () => {
                if (!analyserRef.current) return;
                const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
                analyserRef.current.getByteFrequencyData(dataArray);
                let sum = 0;
                for (let i = 0; i < dataArray.length; i++) {
                    sum += dataArray[i];
                }
                const avg = sum / dataArray.length;
                setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
                animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
            };
            updateAudioLevel();

            // Configuração do MediaRecorder
            const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : 'audio/webm';
            const recorder = new MediaRecorder(stream, { mimeType });

            recorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    audioChunksRef.current.push(e.data);
                }
            };

            recorder.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: mimeType });
                setRecordedBlob(blob);
                if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
                setAudioLevel(0);
                if (micStreamRef.current) {
                    micStreamRef.current.getTracks().forEach(t => t.stop());
                }
            };

            recorder.start(100);
            mediaRecorderRef.current = recorder;
            setIsRecording(true);

            recordingTimerRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);

        } catch (err) {
            console.error(err);
            Swal.fire({
                icon: 'error',
                title: 'Acesso ao Microfone Negado',
                text: 'Por favor, conceda permissão para que o navegador acesse seu microfone ou interface de áudio.',
                confirmButtonColor: '#ef4444'
            });
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
        }
    };

    // Converte a Gravação ao Vivo para Melodia MIDI (Com suporte a Adicionar / Continuar Música)
    const handleConvertRecordingToMidi = async () => {
        if (!recordedBlob) return;

        const hasCred = await checkToolCredits({
            toolSlug: 'criador-melodias',
            toolName: 'Criador de Melodias',
        });
        if (!hasCred) return;

        setLoading(true);
        setProgressStep('Analisando áudio, aplicando filtros anti-ruído e gerando notas...');
        const formData = new FormData();
        formData.append('audio', recordedBlob, 'gravacao_instrumento.webm');
        formData.append('key', customKey);
        formData.append('bpm', bpm);

        try {
            const response = await axios.post('/ferramentas/criador-melodias/record-to-midi', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.success) {
                setJobId(response.data.job_id);
                const incomingNotes = response.data.data?.melody_notes || [];

                if (incomingNotes.length > 0) {
                    if (appendMode && melodyNotes.length > 0) {
                        const lastEnd = Math.max(...melodyNotes.map(n => n.end || 0));
                        const offset = Math.round((lastEnd + 0.5) * 100) / 100;
                        const offsetNotes = incomingNotes.map((n, idx) => ({
                            ...n,
                            id: Date.now() + idx,
                            start: Math.round((n.start + offset) * 100) / 100,
                            end: Math.round((n.end + offset) * 100) / 100,
                        }));
                        setMelodyNotes(prev => [...prev, ...offsetNotes]);
                        Swal.fire({
                            icon: 'success',
                            title: 'Trecho Adicionado ao Projeto!',
                            text: `${offsetNotes.length} novas notas foram anexadas a partir de ${offset}s!`,
                            timer: 2500,
                            showConfirmButton: false
                        });
                    } else {
                        setMelodyNotes(incomingNotes);
                        Swal.fire({
                            icon: 'success',
                            title: 'Melodia Extraída com Sucesso!',
                            text: `Foram detectadas ${incomingNotes.length} notas melódicas limpas!`,
                            timer: 2500,
                            showConfirmButton: false
                        });
                    }
                }
                if (response.data.data?.music?.bpm) {
                    setBpm(Math.round(response.data.data.music.bpm));
                }
                setHarmonizedResult(response.data.data);
            } else {
                throw new Error(response.data.message || 'Falha ao converter áudio.');
            }
        } catch (err) {
            console.error(err);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Conversão',
                text: err.response?.data?.message || err.message || 'Ocorreu um erro ao converter a gravação para MIDI.',
                confirmButtonColor: '#ef4444'
            });
        } finally {
            setLoading(false);
            setProgressStep('');
        }
    };

    // -------------------------------------------------------------
    // UPLOAD / SELEÇÃO DE TRILHAS E CONVERSÃO PARA MIDI
    // -------------------------------------------------------------
    const handleSelectFileForTracks = (file) => {
        if (!file) return;
        setPendingAudioFile(file);
        setSelectedTracks(['vocals']);
        setIsTracksModalOpen(true);
    };

    const handleToggleTrackSelection = (trackId) => {
        setSelectedTracks(prev => {
            if (prev.includes(trackId)) {
                return prev.filter(t => t !== trackId);
            } else {
                return [...prev, trackId];
            }
        });
    };

    const handleExecuteTrackExtraction = async () => {
        if (!pendingAudioFile) return;
        if (selectedTracks.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione ao menos uma trilha',
                text: 'Por favor, marque pelo menos uma trilha (Vocal, Harmonia, Baixo ou Mix Geral) para realizar a extração.',
                confirmButtonColor: '#9333ea'
            });
            return;
        }

        const hasCred = await checkToolCredits({
            toolSlug: 'criador-melodias',
            toolName: 'Criador de Melodias',
        });
        if (!hasCred) return;

        setLoading(true);
        const trackNamesStr = selectedTracks.map(t => {
            const trk = AVAILABLE_TRACKS.find(at => at.id === t);
            return trk ? trk.name : t;
        }).join(', ');
        setProgressStep(`Processando áudio e extraindo trilhas: ${trackNamesStr}...`);

        const formData = new FormData();
        formData.append('audio', pendingAudioFile);
        formData.append('key', customKey);
        formData.append('tracks', selectedTracks.join(','));

        try {
            const response = await axios.post('/ferramentas/criador-melodias/analyze', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.success) {
                setJobId(response.data.job_id);
                const incomingNotes = response.data.data?.melody_notes || [];

                if (incomingNotes.length > 0) {
                    if (appendMode && melodyNotes.length > 0) {
                        const lastEnd = Math.max(...melodyNotes.map(n => n.end || 0));
                        const offset = Math.round((lastEnd + 0.5) * 100) / 100;
                        const offsetNotes = incomingNotes.map((n, idx) => ({
                            ...n,
                            id: Date.now() + idx,
                            start: Math.round((n.start + offset) * 100) / 100,
                            end: Math.round((n.end + offset) * 100) / 100,
                        }));
                        setMelodyNotes(prev => [...prev, ...offsetNotes]);
                        Swal.fire({
                            icon: 'success',
                            title: 'Trilhas Adicionadas ao Projeto!',
                            text: `${offsetNotes.length} novas notas foram anexadas a partir de ${offset}s!`,
                            timer: 2500,
                            showConfirmButton: false
                        });
                    } else {
                        setMelodyNotes(incomingNotes);
                        Swal.fire({
                            icon: 'success',
                            title: 'Trilhas Extraídas para MIDI!',
                            text: `Foram extraídas ${incomingNotes.length} notas das trilhas selecionadas!`,
                            timer: 2500,
                            showConfirmButton: false
                        });
                    }
                }
                if (response.data.data?.music?.bpm) {
                    setBpm(Math.round(response.data.data.music.bpm));
                }
                setHarmonizedResult(response.data.data);
                setIsTracksModalOpen(false);
                setPendingAudioFile(null);
            } else {
                throw new Error(response.data.message || 'Falha ao analisar arquivo.');
            }
        } catch (err) {
            console.error(err);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Conversão',
                text: err.response?.data?.message || err.message || 'Ocorreu um erro ao converter as trilhas de áudio para MIDI.',
                confirmButtonColor: '#ef4444'
            });
        } finally {
            setLoading(false);
            setProgressStep('');
        }
    };

    // -------------------------------------------------------------
    // GRAVAÇÃO DE MELODIA VIA TECLADO DO COMPUTADOR (QWERTY MIDI RECORDING)
    // -------------------------------------------------------------
    const startKeyboardRecording = () => {
        if (isRecordingKeyboard) return;

        const projectOffset = (appendMode && melodyNotes.length > 0)
            ? Math.max(...melodyNotes.map(n => n.end || 0)) + 0.5
            : 0.0;

        keyboardRecordProjectOffsetRef.current = projectOffset;
        keyboardRecordStartTimeRef.current = Date.now();
        keyboardActiveNotesRef.current = new Map();
        metronomeBeatCountRef.current = 0;

        setCurrentTime(projectOffset);
        setIsRecordingKeyboard(true);

        const beatDurationMs = (60 / bpm) * 1000;
        let lastBeatTime = Date.now();

        keyboardRecordIntervalRef.current = setInterval(() => {
            const now = Date.now();
            const elapsedSeconds = (now - keyboardRecordStartTimeRef.current) / 1000;
            const liveTime = Math.round((keyboardRecordProjectOffsetRef.current + elapsedSeconds) * 100) / 100;
            setCurrentTime(liveTime);

            // Metrônomo sonoro no tempo
            if (now - lastBeatTime >= beatDurationMs) {
                lastBeatTime = now;
                metronomeBeatCountRef.current = (metronomeBeatCountRef.current + 1) % 4;
                studioAudio.playMetronomeClick(metronomeBeatCountRef.current === 0);
            }
        }, 25);
    };

    const stopKeyboardRecording = () => {
        if (!isRecordingKeyboard) return;

        if (keyboardRecordIntervalRef.current) {
            clearInterval(keyboardRecordIntervalRef.current);
            keyboardRecordIntervalRef.current = null;
        }

        // Finaliza qualquer nota que ainda estivesse pressionada
        const finalTime = currentTimeRef.current;
        const remainingNotes = [];
        keyboardActiveNotesRef.current.forEach((startT, pitch) => {
            const endT = Math.max(startT + 0.15, finalTime);
            const opt = CHROMATIC_NOTE_OPTIONS.find(o => o.pitch === pitch);
            remainingNotes.push({
                id: Date.now() + Math.random(),
                start: Math.round(startT * 100) / 100,
                end: Math.round(endT * 100) / 100,
                pitch: pitch,
                note_name: opt ? opt.name : 'Note',
                word: ''
            });
        });
        keyboardActiveNotesRef.current.clear();

        if (remainingNotes.length > 0) {
            setMelodyNotes(prev => [...prev, ...remainingNotes]);
        }

        setIsRecordingKeyboard(false);
    };

    const handleKeyboardNoteStart = useCallback((pitch) => {
        if (!isRecordingKeyboard) return;
        if (!keyboardActiveNotesRef.current.has(pitch)) {
            keyboardActiveNotesRef.current.set(pitch, currentTimeRef.current);
        }
    }, [isRecordingKeyboard]);

    const handleKeyboardNoteEnd = useCallback((pitch) => {
        if (!isRecordingKeyboard) return;
        if (keyboardActiveNotesRef.current.has(pitch)) {
            const startT = keyboardActiveNotesRef.current.get(pitch);
            keyboardActiveNotesRef.current.delete(pitch);
            const endT = Math.max(startT + 0.15, currentTimeRef.current);
            const opt = CHROMATIC_NOTE_OPTIONS.find(o => o.pitch === pitch);

            const newNote = {
                id: Date.now() + Math.random(),
                start: Math.round(startT * 100) / 100,
                end: Math.round(endT * 100) / 100,
                pitch: pitch,
                note_name: opt ? opt.name : 'Note',
                word: ''
            };

            setMelodyNotes(prev => [...prev, newNote]);
        }
    }, [isRecordingKeyboard]);

    // -------------------------------------------------------------
    // MANIPULAÇÃO DE NOTAS DA MELODIA
    // -------------------------------------------------------------
    const handleBatchNotesUpdate = useCallback((updatedNotesList) => {
        const updatesMap = new Map();
        updatedNotesList.forEach(u => updatesMap.set(u.id, u));
        setMelodyNotes(prev => prev.map(n => {
            if (updatesMap.has(n.id)) {
                const upd = updatesMap.get(n.id);
                const pitch = upd.pitch !== undefined ? parseInt(upd.pitch) : n.pitch;
                const opt = CHROMATIC_NOTE_OPTIONS.find(o => o.pitch === pitch);
                return {
                    ...n,
                    ...upd,
                    pitch,
                    note_name: opt ? opt.name : n.note_name,
                };
            }
            return n;
        }));
    }, []);

    const handleMelodyNoteChange = (id, field, value) => {
        setMelodyNotes(prev => prev.map(n => {
            if (n.id === id) {
                const updated = { ...n, [field]: value };
                if (field === 'pitch') {
                    const opt = CHROMATIC_NOTE_OPTIONS.find(o => o.pitch === parseInt(value));
                    if (opt) updated.note_name = opt.name;
                }
                return updated;
            }
            return n;
        }));
    };

    const handleAddMelodyNote = () => {
        const lastEnd = melodyNotes.length > 0
            ? Math.max(...melodyNotes.map(n => n.end || 0))
            : 0;
        const newStart = Math.round(lastEnd * 100) / 100;
        const newEnd = Math.round((lastEnd + 0.5) * 100) / 100;

        const newNote = {
            id: Date.now(),
            start: newStart,
            end: newEnd,
            pitch: 60, // C4
            note_name: 'C4',
            word: ''
        };

        setMelodyNotes(prev => [...prev, newNote]);
        studioAudio.playSingleNote(60, 0.4, selectedInstrument);
    };

    const handleDeleteMelodyNote = (id) => {
        setMelodyNotes(prev => prev.filter(n => n.id !== id));
    };

    const handleDeleteMultipleNotes = (ids) => {
        setMelodyNotes(prev => prev.filter(n => !ids.includes(n.id)));
    };

    const handleClearAllNotes = () => {
        Swal.fire({
            title: 'Limpar todas as notas?',
            text: 'Isso removerá todas as notas da melodia atual no Piano Roll.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, limpar',
            cancelButtonText: 'Cancelar'
        }).then((res) => {
            if (res.isConfirmed) {
                setMelodyNotes([]);
            }
        });
    };

    const handlePlaySingleMelodyNote = (note) => {
        setPlayingNoteId(note.id);
        const dur = Math.max(0.2, (note.end - note.start) || 0.4);
        studioAudio.playSingleNote(note.pitch, dur, selectedInstrument);
        setTimeout(() => {
            setPlayingNoteId(null);
        }, dur * 1000);
    };

    // Reprodução Completa Sequencial da Melodia
    const handlePlayFullMelody = () => {
        if (isMelodyPlaying) {
            melodyPlayTimeoutRef.current.forEach(clearTimeout);
            melodyPlayTimeoutRef.current = [];
            setIsMelodyPlaying(false);
            setPlayingNoteId(null);
            return;
        }

        if (!melodyNotes || melodyNotes.length === 0) return;

        setIsMelodyPlaying(true);
        melodyPlayTimeoutRef.current.forEach(clearTimeout);
        melodyPlayTimeoutRef.current = [];

        const sortedNotes = [...melodyNotes].sort((a, b) => (a.start || 0) - (b.start || 0));
        const firstStart = sortedNotes[0]?.start || 0;

        const maxEnd = Math.max(...sortedNotes.map(n => n.end || 0));
        const totalDuration = maxEnd - firstStart;

        // Playhead ticker
        const startTime = Date.now();
        const interval = setInterval(() => {
            const elapsed = (Date.now() - startTime) / 1000;
            const currentT = firstStart + elapsed;
            setCurrentTime(currentT);
            if (elapsed >= totalDuration + 0.5) {
                clearInterval(interval);
                setIsMelodyPlaying(false);
                setPlayingNoteId(null);
                setCurrentTime(0);
            }
        }, 30);
        melodyPlayTimeoutRef.current.push(interval);

        sortedNotes.forEach((note) => {
            const delay = Math.max(0, (note.start - firstStart) * 1000);
            const duration = Math.max(0.15, (note.end - note.start) || 0.5);

            const t = setTimeout(() => {
                setPlayingNoteId(note.id);
                studioAudio.playSingleNote(note.pitch, duration, selectedInstrument);

                setTimeout(() => {
                    setPlayingNoteId(prev => prev === note.id ? null : prev);
                }, duration * 1000);
            }, delay);

            melodyPlayTimeoutRef.current.push(t);
        });
    };

    // -------------------------------------------------------------
    // HARMONIZAÇÃO INTELIGENTE & EXPORTAÇÃO MIDI
    // -------------------------------------------------------------
    const handleHarmonizeMelody = async () => {
        if (!melodyNotes || melodyNotes.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Nenhuma nota na melodia',
                text: 'Grave um instrumento ou adicione notas no Piano Roll antes de harmonizar.',
                confirmButtonColor: '#7c3aed'
            });
            return;
        }

        setIsHarmonizing(true);
        try {
            const payload = {
                job_id: jobId,
                melody_notes: melodyNotes,
                key: customKey,
                bpm: bpm,
            };

            const response = await axios.post('/ferramentas/criador-melodias/harmonize', payload);

            if (response.data.success) {
                setHarmonizedResult(response.data.data);
                setJobId(response.data.job_id);
                Swal.fire({
                    icon: 'success',
                    title: 'Harmonia Calculada!',
                    text: `Progressão harmônica gerada com sucesso para as ${melodyNotes.length} notas melódicas!`,
                    timer: 2500,
                    showConfirmButton: false
                });
            } else {
                throw new Error(response.data.message || 'Falha ao harmonizar.');
            }
        } catch (err) {
            console.error(err);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Harmonização',
                text: err.response?.data?.message || err.message || 'Ocorreu um erro ao harmonizar a melodia.',
                confirmButtonColor: '#ef4444'
            });
        } finally {
            setIsHarmonizing(false);
        }
    };

    const handleDownloadMidi = () => {
        if (!jobId) {
            Swal.fire({
                icon: 'info',
                title: 'Harmonize Primeiro',
                text: 'Clique em "Gerar Harmonia" para compilar o arquivo MIDI completo para download.',
                confirmButtonColor: '#7c3aed'
            });
            return;
        }
        window.open(`/ferramentas/criador-melodias/download/${jobId}/midi`, '_blank');
    };

    const formatTimer = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <AuthenticatedLayout auth={auth}>
            <Head title="Criador de Melodias & Piano Roll Studio" />

            <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">

                {/* 1. Header do Estúdio */}
                <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 border border-purple-800/40 shadow-2xl relative overflow-hidden">
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="px-3 py-1 rounded-xl bg-purple-500/20 text-purple-300 font-mono text-xs font-black uppercase tracking-wider border border-purple-500/30">
                                    <i className="fas fa-sliders mr-1.5"></i> Edição Musical
                                </span>
                                <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-400 font-mono text-xs font-black uppercase tracking-wider border border-emerald-500/30">
                                    <i className="fas fa-microchip mr-1.5"></i> Filtro Anti-Ruído & IA Engine v1.2
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                                <span>Criador de Melodias</span>
                                <span className="text-purple-400 text-lg font-mono font-bold bg-purple-950/80 px-2.5 py-0.5 rounded-lg border border-purple-800">DAW Studio</span>
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                                Grave instrumentos ou voz, toque pelo teclado do computador, selecione e arraste notas em grupo no Piano Roll e crie músicas longas gravando em etapas.
                            </p>
                        </div>

                        {/* Botão de Atalho para o Gerador de Cifra */}
                        <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                            <a
                                href="/ferramentas/gerador-cifra"
                                className="px-4 py-2.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-2xl text-xs font-bold transition-all flex items-center gap-2"
                            >
                                <i className="fas fa-guitar text-indigo-400"></i>
                                <span>Ir para Gerador de Cifra</span>
                            </a>
                        </div>
                    </div>
                </div>

                {/* Opção Global: Adicionar ao Projeto Existente (Continuar Música) */}
                <div className="bg-purple-950/40 border border-purple-800/60 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
                    <label className="flex items-center gap-3 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={appendMode}
                            onChange={(e) => setAppendMode(e.target.checked)}
                            className="w-5 h-5 rounded text-purple-600 focus:ring-purple-500 focus:ring-offset-slate-900 border-slate-700 bg-slate-800 cursor-pointer"
                        />
                        <div>
                            <span className="text-xs font-black uppercase text-purple-200 flex items-center gap-1.5">
                                <i className="fas fa-plus-circle text-purple-400"></i>
                                Adicionar Gravação ao Projeto Existente (Continuar Música)
                            </span>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                {appendMode
                                    ? 'Ativado: Novos áudios ou gravações de teclado serão anexados ao final da música sem apagar o que já foi criado.'
                                    : 'Desativado: O próximo áudio gravado ou importado substituirá a melodia atual.'}
                            </p>
                        </div>
                    </label>

                    {/* Botão de Gravação ao Vivo com Teclado do Computador */}
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        {!isRecordingKeyboard ? (
                            <button
                                type="button"
                                onClick={startKeyboardRecording}
                                className="w-full sm:w-auto px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-lg shadow-purple-600/30 transition-all flex items-center justify-center gap-2"
                                title="Toque no teclado do computador (Q, W, E, R, etc) para gravar a melodia em tempo real com metrônomo"
                            >
                                <i className="fas fa-circle text-rose-300"></i>
                                <span>Gravar via Teclado PC</span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={stopKeyboardRecording}
                                className="w-full sm:w-auto px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-lg animate-pulse transition-all flex items-center justify-center gap-2"
                            >
                                <i className="fas fa-square"></i>
                                <span>Parar Gravação Teclado</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* 2. Seção: Gravação ao Vivo & Drag-and-Drop de Áudio */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* 2.1 Gravador de Instrumento / Microfone ao Vivo */}
                    <div className="bg-slate-900/90 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-black text-slate-100 uppercase tracking-wide flex items-center gap-2">
                                    <i className="fas fa-microphone-lines text-rose-500"></i> Gravar Instrumento / Voz ao Vivo
                                </h3>
                                {isRecording && (
                                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-mono text-[11px] font-bold animate-pulse">
                                        <span className="w-2 h-2 rounded-full bg-rose-500"></span> Gravando...
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-400 mt-1">
                                Toque seu violão, teclado ou cante no microfone. O filtro anti-ruído descarta respirações e sujeiras sonoras.
                            </p>
                        </div>

                        {/* Visualizador VU Meter de Gravação */}
                        <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-3">
                            <div className="flex items-center justify-between text-xs font-mono">
                                <span className="text-slate-400 font-bold">Tempo de Gravação:</span>
                                <span className="text-rose-400 font-black text-sm">{formatTimer(recordingTime)}</span>
                            </div>

                            {/* Barra de Nível de Entrada de Áudio */}
                            <div className="space-y-1">
                                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                                    <span>Nível do Sinal</span>
                                    <span>{audioLevel}%</span>
                                </div>
                                <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                                    <div
                                        className={`h-full transition-all duration-75 ${
                                            audioLevel > 80 ? 'bg-rose-500' : (audioLevel > 50 ? 'bg-amber-400' : 'bg-emerald-500')
                                        }`}
                                        style={{ width: `${audioLevel}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Áudio Gravado Player Preview */}
                            {recordedBlob && !isRecording && (
                                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-3">
                                    <audio
                                        controls
                                        src={URL.createObjectURL(recordedBlob)}
                                        className="w-full h-8 rounded-lg"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Botões de Ação do Gravador */}
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            {!isRecording ? (
                                <button
                                    type="button"
                                    onClick={startRecording}
                                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black shadow-lg shadow-rose-600/30 transition-all flex items-center gap-2"
                                >
                                    <i className="fas fa-circle"></i> Iniciar Gravação
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={stopRecording}
                                    className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-black border border-slate-700 transition-all flex items-center gap-2"
                                >
                                    <i className="fas fa-square"></i> Parar Gravação
                                </button>
                            )}

                            {recordedBlob && !isRecording && (
                                <button
                                    type="button"
                                    onClick={handleConvertRecordingToMidi}
                                    disabled={loading}
                                    className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                                >
                                    <i className="fas fa-wand-magic-sparkles text-amber-300"></i>
                                    <span>{appendMode ? 'Anexar ao Projeto MIDI' : 'Converter para MIDI'}</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* 2.2 Upload e Drag & Drop de Arquivo de Áudio */}
                    <div className="bg-slate-900/90 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4 flex flex-col justify-between">
                        <div>
                            <h3 className="text-sm font-black text-slate-100 uppercase tracking-wide flex items-center gap-2">
                                <i className="fas fa-cloud-arrow-up text-purple-400"></i> Importar Arquivo de Áudio
                            </h3>
                            <p className="text-xs text-slate-400 mt-1">
                                Arraste e solte faixas de voz solo ou instrumentos gravados (.wav, .mp3, .m4a, .flac).
                            </p>
                        </div>

                        {/* Dropzone */}
                        <div
                            onClick={() => audioFileInputRef.current?.click()}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDraggingFile(true);
                            }}
                            onDragLeave={() => setIsDraggingFile(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDraggingFile(false);
                                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                    handleSelectFileForTracks(e.dataTransfer.files[0]);
                                }
                            }}
                            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] ${
                                isDraggingFile
                                    ? 'border-purple-400 bg-purple-950/50 ring-4 ring-purple-500/30 scale-[1.01]'
                                    : 'border-slate-800 hover:border-purple-500 bg-slate-950 hover:bg-slate-950/80'
                            }`}
                        >
                            <i className={`fas fa-file-audio text-3xl mb-2 transition-colors ${
                                isDraggingFile ? 'text-purple-400 scale-110' : 'text-slate-500'
                            }`}></i>
                            <span className="text-xs font-bold text-slate-200">
                                {isDraggingFile ? 'Solte o arquivo de áudio aqui!' : 'Clique ou arraste o áudio para cá'}
                            </span>
                            <span className="text-[11px] text-slate-500 mt-1">
                                Formatos: MP3, WAV, FLAC, M4A, OGG
                            </span>
                            <input
                                ref={audioFileInputRef}
                                type="file"
                                accept="audio/*"
                                onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                        handleSelectFileForTracks(e.target.files[0]);
                                        e.target.value = '';
                                    }
                                }}
                                className="hidden"
                            />
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-400">
                            <span>Modo de Extração: <b>Filtro YIN Inteligente</b></span>
                            <button
                                type="button"
                                onClick={() => audioFileInputRef.current?.click()}
                                className="text-purple-400 hover:underline font-bold"
                            >
                                Escolher do computador
                            </button>
                        </div>
                    </div>
                </div>

                {/* Feedback de Progresso e Loading */}
                {loading && (
                    <div className="bg-purple-950/60 border border-purple-800/80 rounded-2xl p-4 flex items-center gap-3 text-purple-200 text-xs font-bold animate-pulse">
                        <i className="fas fa-spinner fa-spin text-lg text-purple-400"></i>
                        <span>{progressStep}</span>
                    </div>
                )}

                {/* 3. Barra de Controles e Configurações Musicais */}
                <div className="bg-slate-900/90 rounded-3xl p-5 border border-slate-800 shadow-xl flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Seletor de Instrumento de Reprodução */}
                        <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                            <span className="text-[11px] uppercase font-bold text-slate-400">Instrumento:</span>
                            <select
                                value={selectedInstrument}
                                onChange={(e) => setSelectedInstrument(e.target.value)}
                                className="bg-transparent text-xs font-black text-purple-400 focus:outline-none cursor-pointer"
                            >
                                <option value="violao" className="bg-slate-900 text-slate-200">🎸 Violão Clássico (Nylon)</option>
                                <option value="teclado" className="bg-slate-900 text-slate-200">🎹 Piano de Cauda (Grand Piano)</option>
                                <option value="ukulele" className="bg-slate-900 text-slate-200">🎸 Violão de Aço (Steel)</option>
                            </select>
                        </div>

                        {/* BPM */}
                        <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                            <span className="text-[11px] uppercase font-bold text-slate-400">BPM:</span>
                            <input
                                type="number"
                                min="40"
                                max="260"
                                value={bpm}
                                onChange={(e) => setBpm(parseInt(e.target.value) || 120)}
                                className="w-14 bg-transparent text-xs font-mono font-black text-emerald-400 text-center focus:outline-none"
                            />
                        </div>

                        {/* Tom Guia */}
                        <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                            <span className="text-[11px] uppercase font-bold text-slate-400">Tom:</span>
                            <select
                                value={customKey}
                                onChange={(e) => setCustomKey(e.target.value)}
                                className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
                            >
                                <option value="auto" className="bg-slate-900 text-slate-200">Auto (Identificar por IA)</option>
                                <optgroup label="Tonalidades Maiores" className="bg-slate-950 text-indigo-400 font-bold">
                                    <option value="C" className="bg-slate-900 text-slate-200">C (Dó Maior)</option>
                                    <option value="C#" className="bg-slate-900 text-slate-200">C# / Db (Dó# / Réb Maior)</option>
                                    <option value="D" className="bg-slate-900 text-slate-200">D (Ré Maior)</option>
                                    <option value="D#" className="bg-slate-900 text-slate-200">D# / Eb (Ré# / Mib Maior)</option>
                                    <option value="E" className="bg-slate-900 text-slate-200">E (Mi Maior)</option>
                                    <option value="F" className="bg-slate-900 text-slate-200">F (Fá Maior)</option>
                                    <option value="F#" className="bg-slate-900 text-slate-200">F# / Gb (Fá# / Solb Maior)</option>
                                    <option value="G" className="bg-slate-900 text-slate-200">G (Sol Maior)</option>
                                    <option value="G#" className="bg-slate-900 text-slate-200">G# / Ab (Sol# / Láb Maior)</option>
                                    <option value="A" className="bg-slate-900 text-slate-200">A (Lá Maior)</option>
                                    <option value="A#" className="bg-slate-900 text-slate-200">A# / Bb (Lá# / Síb Maior)</option>
                                    <option value="B" className="bg-slate-900 text-slate-200">B (Si Maior)</option>
                                </optgroup>
                                <optgroup label="Tonalidades Menores" className="bg-slate-950 text-purple-400 font-bold">
                                    <option value="Cm" className="bg-slate-900 text-slate-200">Cm (Dó Menor)</option>
                                    <option value="C#m" className="bg-slate-900 text-slate-200">C#m / Dbm (Dó# Menor)</option>
                                    <option value="Dm" className="bg-slate-900 text-slate-200">Dm (Ré Menor)</option>
                                    <option value="D#m" className="bg-slate-900 text-slate-200">D#m / Ebm (Ré# / Mib Menor)</option>
                                    <option value="Em" className="bg-slate-900 text-slate-200">Em (Mi Menor)</option>
                                    <option value="Fm" className="bg-slate-900 text-slate-200">Fm (Fá Menor)</option>
                                    <option value="F#m" className="bg-slate-900 text-slate-200">F#m / Gbm (Fá# Menor)</option>
                                    <option value="Gm" className="bg-slate-900 text-slate-200">Gm (Sol Menor)</option>
                                    <option value="G#m" className="bg-slate-900 text-slate-200">G#m / Abm (Sol# Menor)</option>
                                    <option value="Am" className="bg-slate-900 text-slate-200">Am (Lá Menor)</option>
                                    <option value="A#m" className="bg-slate-900 text-slate-200">A#m / Bbm (Lá# / Síb Menor)</option>
                                    <option value="Bm" className="bg-slate-900 text-slate-200">Bm (Si Menor)</option>
                                </optgroup>
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {/* Seletor de Modo (Piano Roll vs Tabela) */}
                        <div className="flex items-center bg-slate-950 p-1 rounded-2xl border border-slate-800">
                            <button
                                type="button"
                                onClick={() => setMelodyViewMode('pianoroll')}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                    melodyViewMode === 'pianoroll'
                                        ? 'bg-purple-600 text-white shadow-md'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <i className="fas fa-keyboard"></i> Piano Roll (DAW)
                            </button>
                            <button
                                type="button"
                                onClick={() => setMelodyViewMode('table')}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                    melodyViewMode === 'table'
                                        ? 'bg-purple-600 text-white shadow-md'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <i className="fas fa-table-list"></i> Modo Tabela
                            </button>
                        </div>

                        {/* Adicionar Nota */}
                        <button
                            type="button"
                            onClick={handleAddMelodyNote}
                            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                            <i className="fas fa-plus text-purple-400"></i> Adicionar Nota
                        </button>

                        {/* Limpar Melodia */}
                        <button
                            type="button"
                            onClick={handleClearAllNotes}
                            className="px-3 py-2 bg-slate-950 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-800 rounded-xl text-xs font-bold transition-all"
                            title="Limpar todas as notas"
                        >
                            <i className="far fa-trash-can"></i>
                        </button>

                        {/* ✨ Gerar Harmonia */}
                        <button
                            type="button"
                            onClick={handleHarmonizeMelody}
                            disabled={isHarmonizing}
                            className="px-4 py-2 bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-lg hover:shadow-emerald-500/25 transition-all flex items-center gap-2"
                        >
                            {isHarmonizing ? (
                                <>
                                    <i className="fas fa-spinner fa-spin"></i>
                                    <span>Calculando...</span>
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-wand-magic-sparkles text-amber-300"></i>
                                    <span>Gerar Harmonia</span>
                                </>
                            )}
                        </button>

                        {/* Baixar MIDI */}
                        <button
                            type="button"
                            onClick={handleDownloadMidi}
                            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                            <i className="fas fa-download text-emerald-400"></i> Baixar MIDI
                        </button>
                    </div>
                </div>

                {/* 4. Visualização Principal: Piano Roll DAW vs Tabela */}
                {melodyViewMode === 'pianoroll' ? (
                    <PianoRollEditor
                        notes={melodyNotes}
                        onNoteChange={handleMelodyNoteChange}
                        onBatchNotesUpdate={handleBatchNotesUpdate}
                        onAddNote={(newNote) => setMelodyNotes(prev => [...prev, newNote])}
                        onDeleteNote={handleDeleteMelodyNote}
                        onDeleteMultipleNotes={handleDeleteMultipleNotes}
                        onPlaySingleNote={handlePlaySingleMelodyNote}
                        playingNoteId={playingNoteId}
                        isPlaying={isMelodyPlaying}
                        onTogglePlay={handlePlayFullMelody}
                        selectedInstrument={selectedInstrument}
                        chordAudio={studioAudio}
                        bpm={bpm}
                        currentTime={currentTime}
                        onSeek={(seekTime) => setCurrentTime(seekTime)}
                        onHarmonize={handleHarmonizeMelody}
                        isHarmonizing={isHarmonizing}
                        enableComputerKeyboard={true}
                        isRecordingKeyboard={isRecordingKeyboard}
                        onKeyboardNoteStart={handleKeyboardNoteStart}
                        onKeyboardNoteEnd={handleKeyboardNoteEnd}
                    />
                ) : (
                    /* Modo Tabela */
                    <div className="overflow-x-auto rounded-3xl border border-slate-800 bg-slate-900 shadow-xl max-h-[600px]">
                        <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 bg-slate-950 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-800 z-10">
                                <tr>
                                    <th className="py-3 px-3 w-12 text-center">#</th>
                                    <th className="py-3 px-3 min-w-[140px]">Palavra / Sílaba</th>
                                    <th className="py-3 px-3 w-28">Início (s)</th>
                                    <th className="py-3 px-3 w-28">Fim (s)</th>
                                    <th className="py-3 px-3 w-24">Duração</th>
                                    <th className="py-3 px-3 min-w-[180px]">Nota Melódica (Pitch)</th>
                                    <th className="py-3 px-3 w-24 text-center">Ouvir</th>
                                    <th className="py-3 px-3 w-16 text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800 text-slate-200">
                                {melodyNotes.map((note, idx) => {
                                    const isPlayingNote = playingNoteId === note.id;
                                    const dur = Math.max(0.05, (note.end - note.start)).toFixed(2);
                                    return (
                                        <tr
                                            key={note.id || idx}
                                            className={`transition-colors ${
                                                isPlayingNote
                                                    ? 'bg-purple-900/40 font-bold'
                                                    : 'hover:bg-slate-800/50'
                                            }`}
                                        >
                                            <td className="py-2 px-3 text-center text-slate-400 font-mono text-[11px]">
                                                {idx + 1}
                                            </td>
                                            <td className="py-2 px-3">
                                                <input
                                                    type="text"
                                                    value={note.word || ''}
                                                    onChange={(e) => handleMelodyNoteChange(note.id, 'word', e.target.value)}
                                                    placeholder="Palavra/sílaba..."
                                                    className="w-full text-xs font-semibold bg-transparent border border-transparent hover:border-slate-700 focus:border-purple-500 rounded-lg px-2 py-1 text-slate-100 focus:outline-none focus:bg-slate-950"
                                                />
                                            </td>
                                            <td className="py-2 px-3">
                                                <input
                                                    type="number"
                                                    step="0.05"
                                                    value={note.start}
                                                    onChange={(e) => handleMelodyNoteChange(note.id, 'start', parseFloat(e.target.value) || 0)}
                                                    className="w-24 text-xs font-mono font-bold bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
                                                />
                                            </td>
                                            <td className="py-2 px-3">
                                                <input
                                                    type="number"
                                                    step="0.05"
                                                    value={note.end}
                                                    onChange={(e) => handleMelodyNoteChange(note.id, 'end', parseFloat(e.target.value) || 0)}
                                                    className="w-24 text-xs font-mono font-bold bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
                                                />
                                            </td>
                                            <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">
                                                {dur}s
                                            </td>
                                            <td className="py-2 px-3">
                                                <select
                                                    value={note.pitch}
                                                    onChange={(e) => handleMelodyNoteChange(note.id, 'pitch', parseInt(e.target.value))}
                                                    className="w-full text-xs font-black bg-purple-950/60 border border-purple-800 text-purple-300 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                                                >
                                                    {CHROMATIC_NOTE_OPTIONS.map((opt) => (
                                                        <option key={opt.pitch} value={opt.pitch} className="bg-slate-900 text-slate-200">
                                                            {opt.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="py-2 px-3 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handlePlaySingleMelodyNote(note)}
                                                    className={`w-8 h-8 rounded-xl transition-all inline-flex items-center justify-center text-xs ${
                                                        isPlayingNote
                                                            ? 'bg-purple-600 text-white shadow-lg scale-110'
                                                            : 'bg-slate-800 text-slate-300 hover:bg-purple-600 hover:text-white'
                                                    }`}
                                                    title="Ouvir nota"
                                                >
                                                    <i className="fas fa-volume-high"></i>
                                                </button>
                                            </td>
                                            <td className="py-2 px-3 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteMelodyNote(note.id)}
                                                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/50 transition-all inline-flex items-center justify-center text-xs"
                                                    title="Remover nota"
                                                >
                                                    <i className="far fa-trash-can"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* 5. Painel de Harmonia Calculada (Se existir) */}
                {harmonizedResult?.chords && (
                    <div className="bg-slate-900/90 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-black text-white uppercase tracking-wide flex items-center gap-2">
                                <i className="fas fa-wand-magic-sparkles text-emerald-400"></i> Progressão Harmônica Gerada
                            </h3>
                            <span className="text-xs text-slate-400 font-mono">
                                Tom: <b className="text-purple-400">{harmonizedResult?.music?.key || customKey}</b> | Total: <b className="text-emerald-400">{harmonizedResult.chords.length} acordes</b>
                            </span>
                        </div>

                        {/* Cards dos Acordes Calculados */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                            {harmonizedResult.chords.map((chord, cIdx) => (
                                <div
                                    key={cIdx}
                                    className="bg-slate-950 border border-slate-800 rounded-2xl p-3 text-center space-y-1 hover:border-emerald-500/50 transition-all"
                                >
                                    <span className="text-[10px] font-mono text-slate-500 block">
                                        {chord.start?.toFixed(1)}s - {chord.end?.toFixed(1)}s
                                    </span>
                                    <span className="text-base font-black text-emerald-400 block font-mono">
                                        {chord.normalized_chord}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 6. Modal de Seleção de Trilhas e Extração para MIDI */}
                {isTracksModalOpen && pendingAudioFile && (
                    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
                        <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 text-slate-200 overflow-hidden relative">
                            {/* Header do Modal */}
                            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                                <div className="space-y-1">
                                    <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
                                        <i className="fas fa-sliders text-purple-400"></i>
                                        Identificação de Trilhas & Extração MIDI
                                    </h3>
                                    <p className="text-xs text-slate-400">
                                        Selecione uma ou mais trilhas sonoras que deseja extrair e converter para notas no Piano Roll:
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!loading) {
                                            setIsTracksModalOpen(false);
                                            setPendingAudioFile(null);
                                        }
                                    }}
                                    className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-sm transition-all shrink-0"
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            </div>

                            {/* Card de Informações do Arquivo & Pré-escuta */}
                            <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-9 h-9 rounded-xl bg-purple-950/80 border border-purple-800/60 flex items-center justify-center text-purple-400">
                                            <i className="fas fa-file-audio"></i>
                                        </div>
                                        <div>
                                            <span className="text-xs font-bold text-slate-200 block truncate max-w-xs sm:max-w-md">
                                                {pendingAudioFile.name}
                                            </span>
                                            <span className="text-[10px] text-slate-500 font-mono">
                                                {(pendingAudioFile.size / (1024 * 1024)).toFixed(2)} MB • {pendingAudioFile.type || 'Áudio'}
                                            </span>
                                        </div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full bg-indigo-950 text-indigo-300 text-[10px] font-bold border border-indigo-800/60">
                                        Áudio Pronto para Análise
                                    </span>
                                </div>

                                <audio
                                    controls
                                    src={URL.createObjectURL(pendingAudioFile)}
                                    className="w-full h-8 rounded-lg"
                                />
                            </div>

                            {/* Seleção de Trilhas Disponíveis */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                                    <span>Escolha as Trilhas para Extração:</span>
                                    <span className="text-[11px] font-mono text-purple-400 font-normal">
                                        {selectedTracks.length} selecionada(s)
                                    </span>
                                </label>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {AVAILABLE_TRACKS.map((trk) => {
                                        const isSelected = selectedTracks.includes(trk.id);
                                        return (
                                            <div
                                                key={trk.id}
                                                onClick={() => handleToggleTrackSelection(trk.id)}
                                                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                                                    isSelected ? trk.activeBorder : trk.inactiveBorder
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => {}} // controlado pelo clique no container
                                                    className="w-4 h-4 mt-0.5 rounded text-purple-600 focus:ring-purple-500 border-slate-700 bg-slate-800 cursor-pointer"
                                                />
                                                <div className="space-y-1">
                                                    <div className="flex items-center justify-between gap-1">
                                                        <span className={`text-xs font-bold ${trk.color}`}>
                                                            {trk.name}
                                                        </span>
                                                    </div>
                                                    <span className="inline-block px-1.5 py-0.5 rounded bg-slate-950 text-[10px] font-mono text-slate-400 border border-slate-800">
                                                        {trk.badge}
                                                    </span>
                                                    <p className="text-[11px] text-slate-400 leading-tight">
                                                        {trk.desc}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Opções de Inserção e Tonalidade */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                                        Tom / Tonalidade Guia:
                                    </label>
                                    <select
                                        value={customKey}
                                        onChange={(e) => setCustomKey(e.target.value)}
                                        className="w-full text-xs font-bold bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                                    >
                                        <option value="auto">Auto (Identificar por IA)</option>
                                        <optgroup label="Tonalidades Maiores">
                                            <option value="C">C (Dó Maior)</option>
                                            <option value="C#">C# / Db (Dó# Maior)</option>
                                            <option value="D">D (Ré Maior)</option>
                                            <option value="D#">D# / Eb (Mi b Maior)</option>
                                            <option value="E">E (Mi Maior)</option>
                                            <option value="F">F (Fá Maior)</option>
                                            <option value="F#">F# / Gb (Fá# Maior)</option>
                                            <option value="G">G (Sol Maior)</option>
                                            <option value="G#">G# / Ab (Lá b Maior)</option>
                                            <option value="A">A (Lá Maior)</option>
                                            <option value="A#">A# / Bb (Si b Maior)</option>
                                            <option value="B">B (Si Maior)</option>
                                        </optgroup>
                                        <optgroup label="Tonalidades Menores">
                                            <option value="Am">Am (Lá Menor)</option>
                                            <option value="A#m">A#m / Bbm (Si b Menor)</option>
                                            <option value="Bm">Bm (Si Menor)</option>
                                            <option value="Cm">Cm (Dó Menor)</option>
                                            <option value="C#m">C#m (Dó# Menor)</option>
                                            <option value="Dm">Dm (Ré Menor)</option>
                                            <option value="D#m">D#m / Ebm (Mi b Menor)</option>
                                            <option value="Em">Em (Mi Menor)</option>
                                            <option value="Fm">Fm (Fá Menor)</option>
                                            <option value="F#m">F#m (Fá# Menor)</option>
                                            <option value="Gm">Gm (Sol Menor)</option>
                                            <option value="G#m">G#m / Abm (Sol# Menor)</option>
                                        </optgroup>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                                        Modo de Inserção no Projeto:
                                    </label>
                                    <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl p-2">
                                        <input
                                            type="checkbox"
                                            id="modalAppendCheck"
                                            checked={appendMode}
                                            onChange={(e) => setAppendMode(e.target.checked)}
                                            className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 border-slate-700 bg-slate-800 cursor-pointer"
                                        />
                                        <label htmlFor="modalAppendCheck" className="text-xs font-bold text-slate-300 cursor-pointer">
                                            Adicionar ao final da música existente
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Rodapé com Botões de Ação */}
                            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-slate-800">
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() => {
                                        setIsTracksModalOpen(false);
                                        setPendingAudioFile(null);
                                    }}
                                    className="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    disabled={loading || selectedTracks.length === 0}
                                    onClick={handleExecuteTrackExtraction}
                                    className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-teal-600 hover:from-purple-500 hover:to-teal-500 text-white rounded-xl text-xs font-black shadow-lg shadow-purple-600/30 transition-all flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin"></i>
                                            <span>{progressStep || 'Processando Trilhas...'}</span>
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-wand-magic-sparkles text-amber-300"></i>
                                            <span>Extrair ({selectedTracks.length}) Trilha(s) para MIDI</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
