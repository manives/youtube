import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';

// Constantes de Notas e Oitavas
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const BLACK_KEY_INDICES = [1, 3, 6, 8, 10]; // C#, D#, F#, G#, A#

// Intervalo de Pitch: C2 (36) até C6 (84) -> 49 semitons
const MIN_MIDI = 36;
const MAX_MIDI = 84;
const PIANO_KEY_WIDTH = 84; // largura do teclado de piano

// Mapeamento QWERTY para Teclado Musical (DAW Style)
const KEYBOARD_MAP = {
    // Oitava Inferior (Base - 1)
    'z': 0,  's': 1,  'x': 2,  'd': 3,  'c': 4,  'v': 5,
    'g': 6,  'b': 7,  'h': 8,  'n': 9,  'j': 10, 'm': 11, ',': 12,
    // Oitava Superior (Base)
    'q': 12, '2': 13, 'w': 14, '3': 15, 'e': 16, 'r': 17,
    '5': 18, 't': 19, '6': 20, 'y': 21, '7': 22, 'u': 23,
    'i': 24, '9': 25, 'o': 26, '0': 27, 'p': 28, '[': 29, '=': 30, ']': 31,
};

export default function PianoRollEditor({
    notes = [],
    onNoteChange,
    onBatchNotesUpdate,
    onAddNote,
    onDeleteNote,
    onDeleteMultipleNotes,
    onPlaySingleNote,
    playingNoteId = null,
    isPlaying = false,
    onTogglePlay,
    selectedInstrument = 'violao',
    chordAudio,
    bpm = 120,
    currentTime = 0,
    onSeek,
    onHarmonize,
    isHarmonizing = false,
    enableComputerKeyboard = true,
    isRecordingKeyboard = false,
    onKeyboardNoteStart,
    onKeyboardNoteEnd,
}) {
    const gridBackgroundRef = useRef(null);
    const scrollContainerRef = useRef(null);
    const isInteractingRef = useRef(false);

    // Estados Locais de Ferramentas, Zoom e Altura das Teclas
    const [selectedNoteIds, setSelectedNoteIds] = useState([]);
    const [activeTool, setActiveTool] = useState('pencil'); // 'pencil' | 'select' | 'eraser'
    const [snapGrid, setSnapGrid] = useState('1/8'); // '1/16', '1/8', '1/4', 'free'
    const [zoomX, setZoomX] = useState(120); // pixels por segundo
    const [rowHeight, setRowHeight] = useState(28); // pixels por semitom (altura das teclas)
    const [baseOctave, setBaseOctave] = useState(4); // C4 como oitava de referência
    const [activeMidiKeys, setActiveMidiKeys] = useState(new Set());

    // Drag State (Mover ou Redimensionar Única ou Múltiplas Notas)
    const [dragState, setDragState] = useState(null);
    // Marquee Selection Box State: { startX, startY, currentX, currentY, isSelecting }
    const [marqueeBox, setMarqueeBox] = useState(null);

    // Calcula duração total da grade
    const maxTime = useMemo(() => {
        if (!notes || notes.length === 0) return 16;
        const lastEnd = Math.max(...notes.map(n => n.end || 0));
        return Math.max(16, Math.ceil(lastEnd + 4));
    }, [notes]);

    // Lista de Pitches do topo ao fundo (do mais agudo MAX_MIDI ao mais grave MIN_MIDI)
    const pitches = useMemo(() => {
        const list = [];
        for (let p = MAX_MIDI; p >= MIN_MIDI; p--) {
            const pitchClass = p % 12;
            const octave = Math.floor(p / 12) - 1;
            const name = `${NOTE_NAMES[pitchClass]}${octave}`;
            const isBlack = BLACK_KEY_INDICES.includes(pitchClass);
            const isC = pitchClass === 0;
            list.push({ pitch: p, name, isBlack, isC, octave, pitchClass });
        }
        return list;
    }, []);

    // Snap para tempo em segundos
    const getSnapTime = useCallback((time) => {
        const beatDuration = 60 / (bpm || 120);
        let step = 0.05;
        if (snapGrid === '1/16') step = beatDuration / 4;
        else if (snapGrid === '1/8') step = beatDuration / 2;
        else if (snapGrid === '1/4') step = beatDuration;
        else if (snapGrid === 'free') step = 0.02;

        return Math.round(time / step) * step;
    }, [snapGrid, bpm]);

    // Auto-scroll inicial para focar nas notas da música
    useEffect(() => {
        if (scrollContainerRef.current && notes.length > 0) {
            const avgPitch = notes.reduce((acc, n) => acc + (n.pitch || 60), 0) / notes.length;
            const pitchIndex = MAX_MIDI - avgPitch;
            const targetScrollTop = Math.max(0, pitchIndex * rowHeight - 160);
            scrollContainerRef.current.scrollTop = targetScrollTop;
        }
    }, [notes.length, rowHeight]);

    const isPianoMouseDownRef = useRef(false);

    // Manipuladores de Teclas de Piano (Instantâneo no clique / segurar mouse)
    const handlePianoKeyDown = useCallback((pitch) => {
        isPianoMouseDownRef.current = true;
        setActiveMidiKeys(prev => new Set(prev).add(pitch));
        if (chordAudio) {
            if (typeof chordAudio.startNote === 'function') {
                chordAudio.startNote(pitch, selectedInstrument);
            } else if (typeof chordAudio.playSingleNote === 'function') {
                chordAudio.playSingleNote(pitch, 0.6, selectedInstrument);
            }
        }
    }, [chordAudio, selectedInstrument]);

    const handlePianoKeyUp = useCallback((pitch) => {
        setActiveMidiKeys(prev => {
            const next = new Set(prev);
            if (pitch !== undefined) {
                next.delete(pitch);
            } else {
                next.clear();
            }
            return next;
        });
        if (chordAudio && typeof chordAudio.stopNote === 'function') {
            chordAudio.stopNote(pitch);
        }
    }, [chordAudio]);

    // Listener global para soltar o mouse em qualquer parte da tela
    useEffect(() => {
        const handleGlobalMouseUp = () => {
            if (isPianoMouseDownRef.current) {
                isPianoMouseDownRef.current = false;
                setActiveMidiKeys(prev => {
                    prev.forEach(p => {
                        if (chordAudio && typeof chordAudio.stopNote === 'function') {
                            chordAudio.stopNote(p);
                        }
                    });
                    return new Set();
                });
            }
        };

        window.addEventListener('mouseup', handleGlobalMouseUp);
        return () => {
            window.removeEventListener('mouseup', handleGlobalMouseUp);
        };
    }, [chordAudio]);

    // Manipulador de Teclado do Computador (QWERTY)
    useEffect(() => {
        if (!enableComputerKeyboard) return;

        const pressedKeys = new Map();

        const handleKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

            const key = e.key.toLowerCase();

            // Atalhos de Oitava (+ / -)
            if (key === '-' || key === '_') {
                setBaseOctave(prev => Math.max(2, prev - 1));
                return;
            }
            if (key === '+' || key === '=') {
                setBaseOctave(prev => Math.min(5, prev + 1));
                return;
            }

            // Exclusão de notas selecionadas (Delete ou Backspace)
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (selectedNoteIds.length > 0) {
                    e.preventDefault();
                    if (onDeleteMultipleNotes) {
                        onDeleteMultipleNotes(selectedNoteIds);
                    } else {
                        selectedNoteIds.forEach(id => onDeleteNote(id));
                    }
                    setSelectedNoteIds([]);
                }
                return;
            }

            if (KEYBOARD_MAP.hasOwnProperty(key)) {
                if (pressedKeys.has(key)) return;

                const semitoneOffset = KEYBOARD_MAP[key];
                const rootC = (baseOctave - 1) * 12 + 12;
                const midiPitch = Math.min(MAX_MIDI, Math.max(MIN_MIDI, rootC + semitoneOffset));

                pressedKeys.set(key, midiPitch);
                setActiveMidiKeys(prev => new Set(prev).add(midiPitch));

                if (chordAudio) {
                    if (typeof chordAudio.startNote === 'function') {
                        chordAudio.startNote(midiPitch, selectedInstrument);
                    } else if (typeof chordAudio.playSingleNote === 'function') {
                        chordAudio.playSingleNote(midiPitch, 0.6, selectedInstrument);
                    }
                }

                if (isRecordingKeyboard && onKeyboardNoteStart) {
                    onKeyboardNoteStart(midiPitch);
                }
            }
        };

        const handleKeyUp = (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

            const key = e.key.toLowerCase();
            if (pressedKeys.has(key)) {
                const pitch = pressedKeys.get(key);
                pressedKeys.delete(key);

                setActiveMidiKeys(prev => {
                    const next = new Set(prev);
                    next.delete(pitch);
                    return next;
                });

                if (chordAudio && typeof chordAudio.stopNote === 'function') {
                    chordAudio.stopNote(pitch);
                }

                if (isRecordingKeyboard && onKeyboardNoteEnd) {
                    onKeyboardNoteEnd(pitch);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [enableComputerKeyboard, baseOctave, chordAudio, selectedInstrument, isRecordingKeyboard, onKeyboardNoteStart, onKeyboardNoteEnd, selectedNoteIds, onDeleteMultipleNotes, onDeleteNote]);

    // Início de Arrastar Nota (Mover ou Redimensionar em Grupo)
    const handleNoteMouseDown = (e, note, actionType) => {
        e.stopPropagation();
        if (activeTool === 'eraser') {
            onDeleteNote(note.id);
            setSelectedNoteIds(prev => prev.filter(id => id !== note.id));
            return;
        }

        const isMulti = e.shiftKey || e.metaKey || e.ctrlKey;
        let currentSelectedIds = [...selectedNoteIds];

        if (isMulti) {
            if (currentSelectedIds.includes(note.id)) {
                currentSelectedIds = currentSelectedIds.filter(id => id !== note.id);
            } else {
                currentSelectedIds.push(note.id);
            }
        } else {
            if (!currentSelectedIds.includes(note.id)) {
                currentSelectedIds = [note.id];
            }
        }

        setSelectedNoteIds(currentSelectedIds);

        if (onPlaySingleNote) {
            onPlaySingleNote(note);
        }

        const initialPositions = {};
        notes.forEach(n => {
            if (currentSelectedIds.includes(n.id) || n.id === note.id) {
                initialPositions[n.id] = {
                    start: n.start,
                    end: n.end,
                    pitch: n.pitch,
                };
            }
        });

        setDragState({
            type: actionType,
            anchorNoteId: note.id,
            startX: e.clientX,
            startY: e.clientY,
            initialPositions,
        });
        isInteractingRef.current = true;
    };

    // Clique e Arraste na Grade Vazia (Criar Nota ou Seleção em Caixa Marquee)
    const handleGridMouseDown = (e) => {
        if (activeTool === 'eraser') return;

        const gridRect = gridBackgroundRef.current?.getBoundingClientRect();
        if (!gridRect) return;

        const clickX = e.clientX - gridRect.left;
        const clickY = e.clientY - gridRect.top;

        const isMulti = e.shiftKey || e.metaKey || e.ctrlKey;

        // Se ferramenta for 'select' ou se usuário segurar Shift/Cmd
        if (activeTool === 'select' || isMulti) {
            if (!isMulti) {
                setSelectedNoteIds([]);
            }
            setMarqueeBox({
                startX: clickX,
                startY: clickY,
                currentX: clickX,
                currentY: clickY,
            });
            isInteractingRef.current = true;
            return;
        }

        // Ferramenta 'pencil': Cria nota exatamente no pitch da linha clicada
        const pitchIdx = Math.floor(clickY / rowHeight);
        const pitchObj = pitches[pitchIdx];
        if (!pitchObj) return;

        const clickedTime = Math.max(0, clickX / zoomX);
        const snappedStart = getSnapTime(clickedTime);
        const beatDuration = 60 / (bpm || 120);
        const defaultDur = snapGrid === '1/16' ? beatDuration / 4 : (snapGrid === '1/4' ? beatDuration : beatDuration / 2);
        const snappedEnd = Math.round((snappedStart + defaultDur) * 100) / 100;

        const newNote = {
            id: Date.now(),
            start: snappedStart,
            end: snappedEnd,
            pitch: pitchObj.pitch,
            note_name: pitchObj.name,
            word: '',
        };

        onAddNote(newNote);
        setSelectedNoteIds([newNote.id]);
        if (chordAudio) {
            chordAudio.playSingleNote(pitchObj.pitch, defaultDur, selectedInstrument);
        }

        const initialPositions = {
            [newNote.id]: {
                start: snappedStart,
                end: snappedEnd,
                pitch: pitchObj.pitch,
            }
        };

        setDragState({
            type: 'resize',
            anchorNoteId: newNote.id,
            startX: e.clientX,
            startY: e.clientY,
            initialPositions,
        });
        isInteractingRef.current = true;
    };

    // Eventos Globais de Mouse para Mover em Grupo, Redimensionar e Seleção Marquee
    useEffect(() => {
        const handleMouseMove = (e) => {
            // 1. Atualiza Caixa de Seleção Marquee
            if (marqueeBox && gridBackgroundRef.current) {
                const gridRect = gridBackgroundRef.current.getBoundingClientRect();
                const curX = Math.max(0, Math.min(gridRect.width, e.clientX - gridRect.left));
                const curY = Math.max(0, Math.min(gridRect.height, e.clientY - gridRect.top));

                const updatedBox = { ...marqueeBox, currentX: curX, currentY: curY };
                setMarqueeBox(updatedBox);

                const minX = Math.min(updatedBox.startX, curX);
                const maxX = Math.max(updatedBox.startX, curX);
                const minY = Math.min(updatedBox.startY, curY);
                const maxY = Math.max(updatedBox.startY, curY);

                const minTime = minX / zoomX;
                const maxTimeSel = maxX / zoomX;

                const enclosedIds = [];
                notes.forEach(note => {
                    const notePitch = Math.round(Number(note.pitch) || 60);
                    const pitchIdx = MAX_MIDI - notePitch;
                    const noteTop = pitchIdx * rowHeight;
                    const noteBottom = noteTop + rowHeight;
                    const noteStart = note.start || 0;
                    const noteEnd = note.end || noteStart + 0.1;

                    const timeOverlap = !(noteEnd < minTime || noteStart > maxTimeSel);
                    const pitchOverlap = !(noteBottom < minY || noteTop > maxY);

                    if (timeOverlap && pitchOverlap) {
                        enclosedIds.push(note.id);
                    }
                });

                setSelectedNoteIds(enclosedIds);
                return;
            }

            // 2. Movimento / Redimensionamento de Notas
            if (!dragState || !isInteractingRef.current) return;

            const deltaX = (e.clientX - dragState.startX) / zoomX;
            const deltaY = e.clientY - dragState.startY;
            const pitchDelta = -Math.round(deltaY / rowHeight);

            if (dragState.type === 'move') {
                const initialEntries = Object.entries(dragState.initialPositions);
                const minStart = Math.min(...initialEntries.map(([_, pos]) => pos.start));
                const snappedDeltaX = getSnapTime(Math.max(-minStart, deltaX));

                const minPitch = Math.min(...initialEntries.map(([_, pos]) => pos.pitch));
                const maxPitch = Math.max(...initialEntries.map(([_, pos]) => pos.pitch));
                const clampedPitchDelta = Math.min(MAX_MIDI - maxPitch, Math.max(MIN_MIDI - minPitch, pitchDelta));

                const updatesList = [];
                initialEntries.forEach(([noteId, pos]) => {
                    const dur = pos.end - pos.start;
                    const newStart = Math.max(0, Math.round((pos.start + snappedDeltaX) * 100) / 100);
                    const newEnd = Math.round((newStart + dur) * 100) / 100;
                    const newPitch = pos.pitch + clampedPitchDelta;
                    const opt = pitches.find(p => p.pitch === newPitch);

                    updatesList.push({
                        id: Number(noteId),
                        start: newStart,
                        end: newEnd,
                        pitch: newPitch,
                        note_name: opt ? opt.name : 'Note'
                    });
                });

                if (onBatchNotesUpdate) {
                    onBatchNotesUpdate(updatesList);
                } else {
                    updatesList.forEach(u => {
                        onNoteChange(u.id, 'start', u.start);
                        onNoteChange(u.id, 'end', u.end);
                        onNoteChange(u.id, 'pitch', u.pitch);
                        onNoteChange(u.id, 'note_name', u.note_name);
                    });
                }
            } else if (dragState.type === 'resize') {
                const anchorPos = dragState.initialPositions[dragState.anchorNoteId];
                if (anchorPos) {
                    let newEnd = Math.max(anchorPos.start + 0.05, anchorPos.end + deltaX);
                    newEnd = getSnapTime(newEnd);
                    newEnd = Math.max(anchorPos.start + 0.05, newEnd);
                    const finalEnd = Math.round(newEnd * 100) / 100;

                    if (onBatchNotesUpdate) {
                        onBatchNotesUpdate([{ id: Number(dragState.anchorNoteId), end: finalEnd }]);
                    } else {
                        onNoteChange(Number(dragState.anchorNoteId), 'end', finalEnd);
                    }
                }
            }
        };

        const handleMouseUp = () => {
            if (marqueeBox) {
                setMarqueeBox(null);
                isInteractingRef.current = false;
            }
            if (dragState) {
                setDragState(null);
                isInteractingRef.current = false;
            }
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [marqueeBox, dragState, zoomX, rowHeight, getSnapTime, onBatchNotesUpdate, onNoteChange, pitches, notes]);

    // Largura total da grade em pixels
    const totalGridWidth = maxTime * zoomX;

    // Linhas de Compasso e Batidas
    const beatDuration = 60 / (bpm || 120);
    const totalBeats = Math.ceil(maxTime / beatDuration);
    const beatsArray = useMemo(() => {
        const arr = [];
        for (let b = 0; b <= totalBeats; b++) {
            const time = b * beatDuration;
            const x = time * zoomX;
            const isBar = b % 4 === 0;
            const barNumber = Math.floor(b / 4) + 1;
            arr.push({ beat: b, time, x, isBar, barNumber });
        }
        return arr;
    }, [totalBeats, beatDuration, zoomX]);

    return (
        <div className="bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col select-none text-slate-200">
            {/* 1. Header Toolbar DAW */}
            <div className="bg-slate-900/90 border-b border-slate-800 p-3 flex flex-wrap items-center justify-between gap-3 z-20">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-800">
                        <i className="fas fa-sliders text-emerald-400 text-sm"></i>
                        <span className="text-xs font-black uppercase text-slate-100 tracking-wider">
                            Piano Roll DAW
                        </span>
                        <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-md border border-emerald-800/60 font-bold">
                            {bpm} BPM
                        </span>
                    </div>

                    {/* Ferramentas: Lápis, Seleção Múltipla, Borracha */}
                    <div className="flex items-center bg-slate-950 rounded-xl p-1 border border-slate-800 gap-1">
                        <button
                            type="button"
                            onClick={() => setActiveTool('pencil')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                activeTool === 'pencil'
                                    ? 'bg-emerald-600 text-white shadow-md'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                            title="Lápis: Clique na grade para desenhar notas ou arrastar"
                        >
                            <i className="fas fa-pencil"></i> Desenhar
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTool('select')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                activeTool === 'select'
                                    ? 'bg-indigo-600 text-white shadow-md'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                            title="Seleção Múltipla: Arraste um retângulo para selecionar várias notas juntas"
                        >
                            <i className="fas fa-object-group"></i> Selecionar
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTool('eraser')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                activeTool === 'eraser'
                                    ? 'bg-rose-600 text-white shadow-md'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                            title="Borracha: Clique em qualquer nota para apagar"
                        >
                            <i className="fas fa-eraser"></i> Borracha
                        </button>
                    </div>

                    {/* Snap seletor */}
                    <div className="flex items-center gap-1.5 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Snap:</span>
                        <select
                            value={snapGrid}
                            onChange={(e) => setSnapGrid(e.target.value)}
                            className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
                        >
                            <option value="1/16" className="bg-slate-900 text-slate-200">1/16 (Semicolcheia)</option>
                            <option value="1/8" className="bg-slate-900 text-slate-200">1/8 (Colcheia)</option>
                            <option value="1/4" className="bg-slate-900 text-slate-200">1/4 (Semínima)</option>
                            <option value="free" className="bg-slate-900 text-slate-200">Livre (Off)</option>
                        </select>
                    </div>

                    {/* Oitava do Teclado Virtual QWERTY */}
                    <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-800">
                        <i className="fas fa-keyboard text-purple-400 text-xs"></i>
                        <span className="text-[10px] uppercase font-bold text-slate-400">Oitava PC:</span>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setBaseOctave(prev => Math.max(2, prev - 1))}
                                className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center"
                                title="Diminuir Oitava (-)"
                            >
                                -
                            </button>
                            <span className="text-xs font-mono font-bold text-purple-300 px-1">
                                C{baseOctave}
                            </span>
                            <button
                                type="button"
                                onClick={() => setBaseOctave(prev => Math.min(5, prev + 1))}
                                className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center"
                                title="Aumentar Oitava (+)"
                            >
                                +
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Zoom Horizontal (Tempo) */}
                    <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800" title="Zoom Horizontal (Escala de Tempo)">
                        <i className="fas fa-arrows-left-right text-slate-400 text-xs mr-0.5"></i>
                        <button
                            type="button"
                            onClick={() => setZoomX(prev => Math.max(60, prev - 20))}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                            title="Zoom Out (-)"
                        >
                            -
                        </button>
                        <span className="text-[11px] font-mono text-slate-400 w-12 text-center font-bold">
                            {zoomX}px/s
                        </span>
                        <button
                            type="button"
                            onClick={() => setZoomX(prev => Math.min(260, prev + 20))}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                            title="Zoom In (+)"
                        >
                            +
                        </button>
                    </div>

                    {/* ✨ Zoom Vertical: Altura das Teclas (Conforto Visual) */}
                    <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800" title="Aumentar/Diminuir Altura das Teclas (Conforto Visual)">
                        <i className="fas fa-arrows-up-down text-purple-400 text-xs mr-0.5"></i>
                        <span className="text-[10px] uppercase font-bold text-slate-400 mr-0.5">Altura:</span>
                        <button
                            type="button"
                            onClick={() => setRowHeight(prev => Math.max(18, prev - 4))}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                            title="Diminuir Altura das Teclas (-)"
                        >
                            -
                        </button>
                        <span className="text-[11px] font-mono text-purple-300 w-10 text-center font-bold">
                            {rowHeight}px
                        </span>
                        <button
                            type="button"
                            onClick={() => setRowHeight(prev => Math.min(54, prev + 4))}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                            title="Aumentar Altura das Teclas (+)"
                        >
                            +
                        </button>
                    </div>

                    {/* Botão Tocar / Parar */}
                    <button
                        type="button"
                        onClick={onTogglePlay}
                        className={`px-4 py-2 rounded-xl text-xs font-black shadow-lg transition-all flex items-center gap-2 ${
                            isPlaying
                                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                    >
                        <i className={`fas ${isPlaying ? 'fa-stop' : 'fa-play'}`}></i>
                        {isPlaying ? 'Parar' : 'Tocar Melodia'}
                    </button>

                    {/* ✨ Botão Gerar Harmonia */}
                    {onHarmonize && (
                        <button
                            type="button"
                            onClick={onHarmonize}
                            disabled={isHarmonizing}
                            className="px-4 py-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-teal-600 hover:from-purple-500 hover:to-teal-500 text-white rounded-xl text-xs font-black shadow-lg hover:shadow-purple-500/25 transition-all flex items-center gap-2"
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
                    )}
                </div>
            </div>

            {/* Guia Visual do Teclado do Computador (QWERTY Guide) */}
            <div className="bg-slate-900/60 border-b border-slate-800/80 px-4 py-1.5 flex flex-wrap items-center justify-between text-[10px] text-slate-400 gap-2 font-mono">
                <div className="flex items-center gap-2">
                    <span className="text-purple-400 font-bold flex items-center gap-1">
                        <i className="fas fa-keyboard"></i> Teclas do PC:
                    </span>
                    <span className="text-slate-300">
                        Oitava C{baseOctave - 1}: <b className="text-emerald-400">[Z]</b> C, <b className="text-amber-400">[S]</b> C#, <b className="text-emerald-400">[X]</b> D, <b className="text-amber-400">[D]</b> D#, <b className="text-emerald-400">[C]</b> E, <b className="text-emerald-400">[V]</b> F, <b className="text-amber-400">[G]</b> F#, <b className="text-emerald-400">[B]</b> G, <b className="text-amber-400">[H]</b> G#, <b className="text-emerald-400">[N]</b> A, <b className="text-amber-400">[J]</b> A#, <b className="text-emerald-400">[M]</b> B
                    </span>
                    <span className="text-slate-500">|</span>
                    <span className="text-slate-300">
                        Oitava C{baseOctave}: <b className="text-emerald-400">[Q]</b> C, <b className="text-amber-400">[2]</b> C#, <b className="text-emerald-400">[W]</b> D, <b className="text-amber-400">[3]</b> D#, <b className="text-emerald-400">[E]</b> E, <b className="text-emerald-400">[R]</b> F, <b className="text-amber-400">[5]</b> F#, <b className="text-emerald-400">[T]</b> G, <b className="text-amber-400">[6]</b> G#, <b className="text-emerald-400">[Y]</b> A, <b className="text-amber-400">[7]</b> A#, <b className="text-emerald-400">[U]</b> B, <b className="text-emerald-400">[I]</b> C
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-slate-400">Mudar Oitava: <kbd className="px-1 bg-slate-800 text-purple-300 rounded font-bold">[-]</kbd> / <kbd className="px-1 bg-slate-800 text-purple-300 rounded font-bold">[+]</kbd></span>
                    {selectedNoteIds.length > 0 && (
                        <span className="bg-indigo-950 px-2 py-0.5 rounded text-indigo-300 border border-indigo-700 font-bold">
                            {selectedNoteIds.length} notas selecionadas (Arraste para mover o grupo)
                        </span>
                    )}
                </div>
            </div>

            {/* 2. Visualizador / Grade Principal do Piano Roll com Alinhamento Perfeito */}
            <div
                ref={scrollContainerRef}
                className="relative overflow-auto max-h-[580px] bg-[#101720]"
            >
                <div className="flex" style={{ width: `${PIANO_KEY_WIDTH + totalGridWidth}px` }}>
                    {/* 2.1 Coluna Fixa: Teclado de Piano Vertical (Esquerda) */}
                    <div
                        className="sticky left-0 z-30 bg-slate-900 border-r border-slate-800 shadow-2xl flex flex-col shrink-0"
                        style={{ width: `${PIANO_KEY_WIDTH}px` }}
                    >
                        {/* Canto Superior Esquerdo Fixado */}
                        <div
                            className="sticky top-0 z-40 bg-slate-950 border-b border-slate-700/80 flex items-center justify-center text-[10px] font-mono text-slate-400 font-bold shadow-md"
                            style={{ height: '32px' }}
                        >
                            <i className="fas fa-music mr-1 text-purple-400"></i> NOTA
                        </div>

                        {/* Teclas do Piano Alinhadas Linha por Linha */}
                        <div className="flex flex-col">
                            {pitches.map((p) => {
                                const isKeyPressed = activeMidiKeys.has(p.pitch);
                                return (
                                    <div
                                        key={p.pitch}
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handlePianoKeyDown(p.pitch);
                                        }}
                                        onMouseEnter={() => {
                                            if (isPianoMouseDownRef.current) {
                                                handlePianoKeyDown(p.pitch);
                                            }
                                        }}
                                        onMouseLeave={() => {
                                            if (isPianoMouseDownRef.current) {
                                                handlePianoKeyUp(p.pitch);
                                            }
                                        }}
                                        onMouseUp={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handlePianoKeyUp(p.pitch);
                                        }}
                                        style={{ height: `${rowHeight}px` }}
                                        className={`flex items-center justify-between px-2 cursor-pointer border-b border-slate-800/80 transition-all font-mono font-bold select-none ${
                                            rowHeight >= 28 ? 'text-xs' : 'text-[10px]'
                                        } ${
                                            isKeyPressed
                                                ? 'bg-amber-400 text-slate-950 font-black shadow-[0_0_12px_rgba(251,191,36,0.9)] scale-x-105'
                                                : p.isBlack
                                                    ? 'bg-[#18202c] hover:bg-slate-700 text-slate-400 border-r-4 border-slate-950'
                                                    : 'bg-[#f1f5f9] hover:bg-slate-200 text-slate-900 font-black'
                                        }`}
                                        title={`Tocar ${p.name} (MIDI ${p.pitch})`}
                                    >
                                        <span className={p.isC ? 'text-indigo-600 font-extrabold' : ''}>
                                            {p.name}
                                        </span>
                                        {p.isC && (
                                            <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block"></span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* 2.2 Coluna Direita: Régua + Grade de Linhas e Notas */}
                    <div
                        className="relative flex flex-col cursor-crosshair shrink-0"
                        style={{ width: `${totalGridWidth}px` }}
                    >
                        {/* Linha da Régua / Timeline Superior */}
                        <div
                            className="sticky top-0 z-20 bg-[#16202c] border-b border-slate-700/80 flex items-center text-[10px] font-mono font-bold text-slate-400 select-none shadow-md"
                            style={{ width: `${totalGridWidth}px`, height: '32px' }}
                            onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const clickX = e.clientX - rect.left;
                                const seekTime = Math.max(0, clickX / zoomX);
                                if (onSeek) onSeek(seekTime);
                            }}
                        >
                            {beatsArray.map((b) => (
                                <div
                                    key={b.beat}
                                    className={`absolute h-full flex items-center pl-1 border-l ${
                                        b.isBar
                                            ? 'border-slate-500 text-emerald-400 font-black text-xs'
                                            : 'border-slate-700/40 text-slate-500'
                                    }`}
                                    style={{ left: `${b.x}px`, width: `${beatDuration * zoomX}px` }}
                                >
                                    {b.isBar ? `${b.barNumber}` : `${b.time.toFixed(1)}s`}
                                </div>
                            ))}
                        </div>

                        {/* Fundo da Grade com Linhas Alternadas e Gridlines */}
                        <div
                            ref={gridBackgroundRef}
                            className="relative w-full"
                            style={{ height: `${pitches.length * rowHeight}px` }}
                            onMouseDown={handleGridMouseDown}
                        >
                            {/* Linhas Horizontais (Pitches) */}
                            {pitches.map((p, idx) => (
                                <div
                                    key={p.pitch}
                                    style={{
                                        top: `${idx * rowHeight}px`,
                                        height: `${rowHeight}px`,
                                    }}
                                    className={`absolute w-full border-b ${
                                        p.isC
                                            ? 'border-indigo-900/60 bg-indigo-950/20'
                                            : (p.isBlack ? 'border-slate-900/90 bg-[#121922]' : 'border-slate-800/50 bg-[#19232f]')
                                    }`}
                                />
                            ))}

                            {/* Linhas Verticais (Batidas e Compassos) */}
                            {beatsArray.map((b) => (
                                <div
                                    key={b.beat}
                                    className={`absolute top-0 bottom-0 pointer-events-none border-l ${
                                        b.isBar ? 'border-slate-600/70' : 'border-slate-800/40'
                                    }`}
                                    style={{ left: `${b.x}px` }}
                                />
                            ))}

                            {/* Caixa de Seleção Marquee Retangular */}
                            {marqueeBox && (
                                <div
                                    className="absolute pointer-events-none z-40 bg-indigo-500/20 border-2 border-indigo-400 shadow-lg rounded-sm"
                                    style={{
                                        left: `${Math.min(marqueeBox.startX, marqueeBox.currentX)}px`,
                                        top: `${Math.min(marqueeBox.startY, marqueeBox.currentY)}px`,
                                        width: `${Math.abs(marqueeBox.currentX - marqueeBox.startX)}px`,
                                        height: `${Math.abs(marqueeBox.currentY - marqueeBox.startY)}px`,
                                    }}
                                />
                            )}

                            {/* Playhead (Cursor de Reprodução Vermelho/Neon) */}
                            {currentTime !== undefined && (
                                <div
                                    className="absolute top-0 bottom-0 pointer-events-none z-30 flex flex-col items-center transition-all duration-75"
                                    style={{ left: `${currentTime * zoomX}px` }}
                                >
                                    <div className="w-2.5 h-2.5 bg-rose-500 rotate-45 -mt-1 shadow-[0_0_8px_rgba(244,63,94,0.9)]"></div>
                                    <div className="w-0.5 h-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.8)]"></div>
                                </div>
                            )}

                            {/* Blocos de Notas com Alinhamento Exato e Altura Dinâmica */}
                            {notes.map((note) => {
                                const notePitch = Math.round(Number(note.pitch) || 60);
                                const pitchIdx = MAX_MIDI - notePitch;
                                const top = pitchIdx * rowHeight;
                                const left = (note.start || 0) * zoomX;
                                const width = Math.max(16, ((note.end || 0) - (note.start || 0)) * zoomX);
                                const isSelected = selectedNoteIds.includes(note.id);
                                const isPlayingNote = playingNoteId === note.id;

                                const pitchClass = notePitch % 12;
                                const octave = Math.floor(notePitch / 12) - 1;
                                const realNoteName = `${NOTE_NAMES[pitchClass]}${octave}`;

                                return (
                                    <div
                                        key={note.id}
                                        style={{
                                            top: `${top + 1}px`,
                                            left: `${left}px`,
                                            width: `${width}px`,
                                            height: `${rowHeight - 2}px`,
                                        }}
                                        onMouseDown={(e) => handleNoteMouseDown(e, note, 'move')}
                                        onDoubleClick={(e) => {
                                            e.stopPropagation();
                                            onDeleteNote(note.id);
                                            setSelectedNoteIds(prev => prev.filter(id => id !== note.id));
                                        }}
                                        onContextMenu={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            onDeleteNote(note.id);
                                            setSelectedNoteIds(prev => prev.filter(id => id !== note.id));
                                        }}
                                        className={`absolute rounded-md shadow-md flex items-center justify-between px-2 cursor-move select-none z-10 transition-all font-mono font-black ${
                                            rowHeight >= 28 ? 'text-[11px]' : 'text-[10px]'
                                        } ${
                                            isPlayingNote
                                                ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300 scale-105 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
                                                : isSelected
                                                    ? 'bg-[#38bdf8] text-slate-950 ring-2 ring-white border-2 border-indigo-400 shadow-[0_0_16px_rgba(56,189,248,0.9)]'
                                                    : note.track === 'Baixo'
                                                        ? 'bg-purple-500 hover:bg-purple-400 text-white border border-purple-300/80 shadow-[0_2px_8px_rgba(168,85,247,0.35)]'
                                                        : note.track === 'Violão/Harmonia' || note.track === 'Harmonia'
                                                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-300/80 shadow-[0_2px_8px_rgba(245,158,11,0.35)]'
                                                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border border-emerald-300/80 shadow-[0_2px_8px_rgba(16,185,129,0.35)]'
                                        }`}
                                        title={`Nota: ${realNoteName} ${note.track ? `[${note.track}]` : ''} | Início: ${note.start}s | Fim: ${note.end}s ${note.word ? `| Palavra: "${note.word}"` : ''} (Shift+Clique para selecionar mais / Arraste para mover o grupo)`}
                                    >
                                        <span className="truncate mr-1 pointer-events-none drop-shadow-sm font-bold flex items-center gap-1">
                                            <span>{realNoteName}</span>
                                            {note.track && (
                                                <span className="opacity-80 text-[9px] font-sans font-bold">[{note.track}]</span>
                                            )}
                                            {note.word && (
                                                <span className="text-[9px]">({note.word})</span>
                                            )}
                                        </span>

                                        {/* Alça Direita para Redimensionar (Resize Handle) */}
                                        <div
                                            onMouseDown={(e) => handleNoteMouseDown(e, note, 'resize')}
                                            className="absolute right-0 top-0 bottom-0 w-3 cursor-ew-resize hover:bg-white/30 rounded-r-md flex items-center justify-center group"
                                            title="Arraste para redimensionar a duração"
                                        >
                                            <div className="w-0.5 h-3 bg-slate-900/40 group-hover:bg-slate-950 rounded"></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* 3. Rodapé Informativo e Atalhos */}
            <div className="bg-slate-900/80 border-t border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-2">
                <div className="flex flex-wrap items-center gap-4">
                    <span className="flex items-center gap-1">
                        <kbd className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded font-mono text-[10px] font-bold border border-slate-700">Arrastar Grade</kbd>
                        <span>Seleção em Caixa (Marquee)</span>
                    </span>
                    <span className="flex items-center gap-1">
                        <kbd className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded font-mono text-[10px] font-bold border border-slate-700">Shift + Clique</kbd>
                        <span>Multi-Seleção</span>
                    </span>
                    <span className="flex items-center gap-1">
                        <kbd className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded font-mono text-[10px] font-bold border border-slate-700">Arrastar Nota</kbd>
                        <span>Mover Grupo Selecionado</span>
                    </span>
                    <span className="flex items-center gap-1">
                        <kbd className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded font-mono text-[10px] font-bold border border-slate-700">Delete / Backspace</kbd>
                        <span>Apagar Selecionadas</span>
                    </span>
                </div>

                <div className="text-slate-400 font-mono">
                    Total: <b className="text-emerald-400">{notes.length} notas</b> | Altura: <b className="text-purple-400">{rowHeight}px</b> | Duração: <b className="text-purple-400">{maxTime}s</b>
                </div>
            </div>
        </div>
    );
}
