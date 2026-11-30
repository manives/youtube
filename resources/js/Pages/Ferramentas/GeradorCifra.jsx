import React, { useState, useRef, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import Soundfont from 'soundfont-player';
import PianoRollEditor from '@/Components/PianoRollEditor';
import { audioPitchEngine, renderAndDownloadTransposedAudio } from '@/Audio/AudioPitchEngine';
import { checkToolCredits } from '@/Utils/toolCredits';

const SEMITONES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_NAMES_PT = {
    'C': 'Dó', 'C#': 'Dó#', 'Db': 'Réb', 'D': 'Ré', 'D#': 'Ré#', 'Eb': 'Mib',
    'E': 'Mi', 'Fb': 'Fáb', 'F': 'Fá', 'F#': 'Fá#', 'Gb': 'Solb', 'G': 'Sol',
    'G#': 'Sol#', 'Ab': 'Láb', 'A': 'Lá', 'A#': 'Lá#', 'Bb': 'Sib', 'B': 'Si', 'Cb': 'Dób'
};
const FLAT_MAP = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#', 'Fb': 'E', 'Cb': 'B' };

const NOTE_TO_SEMI = {
    'C': 0, 'B#': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'Fb': 4,
    'F': 5, 'E#': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11
};

// Regex abrangente para identificação e separação de qualquer acorde musical em textos e cifras
const CHORD_TOKEN_REGEX = /(?:^|(?<=\s))([A-G][#b]?(?:[a-zA-Z0-9#b\+\-°ºoøΔ\/]|\([^\)]+\))+)(?=\s|$)/g;

function transposeSingleRoot(str, semitones) {
    if (!str || semitones === 0) return str;
    return str.replace(/^([A-G][#b]?)/, (match, root) => {
        let normalizedRoot = FLAT_MAP[root] || root;
        let idx = SEMITONES.indexOf(normalizedRoot);
        if (idx === -1) return root;
        let newIdx = (idx + semitones + 120) % 12;
        return SEMITONES[newIdx];
    });
}

function transposeChord(chord, semitones) {
    if (!chord || chord === 'N.C.' || semitones === 0) return chord;
    if (chord.includes('/')) {
        const parts = chord.split('/');
        if (/^[A-G][#b]?/.test(parts[1])) {
            return transposeSingleRoot(parts[0], semitones) + '/' + transposeSingleRoot(parts[1], semitones);
        }
    }
    return transposeSingleRoot(chord, semitones);
}

function transposeText(text, semitones) {
    if (!text || semitones === 0) return text;
    return text.replace(CHORD_TOKEN_REGEX, (match, chord) => transposeChord(chord, semitones));
}

// Analisador Harmônico Universal: Resolve Qualquer Acorde, Tensões Cruzadas, Alterados e Policordes
function parseChord(str) {
    if (!str || str === 'N.C.' || str === 'nc') {
        return { name: str || 'C', root: 'C', rootPitch: 0, bassNote: 'C', bassPitch: 0, pitches: [0, 4, 7], notes: ['C', 'E', 'G'], isPolyChord: false };
    }
    const clean = str.trim();

    // 1. Tratamento de Policordes / Baixo Invertido (Slash Chords / Upper Structures)
    if (clean.includes('/')) {
        const parts = clean.split('/');
        if (/^[A-G][#b]?/.test(parts[1])) {
            const upper = parseSingleChord(parts[0]);
            const lowerPart = parts[1];
            const isLowerChord = /^[A-G][#b]?(m|maj|dim|aug|sus|7|9|11|13|°|\+)/.test(lowerPart);
            if (isLowerChord) {
                // Policorde / Upper Structure (ex: D/C7, B/Cmaj7)
                const lower = parseSingleChord(lowerPart);
                const combinedPitches = Array.from(new Set([...lower.pitches, ...upper.pitches]));
                const combinedNotes = combinedPitches.map(p => SEMITONES[p]);
                return {
                    name: clean,
                    root: lower.root,
                    rootPitch: lower.rootPitch,
                    bassNote: lower.root,
                    bassPitch: lower.rootPitch,
                    pitches: combinedPitches,
                    notes: combinedNotes,
                    isPolyChord: true,
                    upperChord: parts[0],
                    lowerChord: lowerPart
                };
            } else {
                // Baixo invertido simples (ex: F#/C, A/C#, Fm(maj7)/E)
                const bassNote = lowerPart;
                const bassSemi = NOTE_TO_SEMI[FLAT_MAP[bassNote] || bassNote] ?? upper.pitches[0];
                const combinedPitches = Array.from(new Set([bassSemi, ...upper.pitches]));
                const combinedNotes = combinedPitches.map(p => SEMITONES[p]);
                return {
                    name: clean,
                    root: upper.root,
                    rootPitch: upper.rootPitch,
                    bassNote: bassNote,
                    bassPitch: bassSemi,
                    pitches: combinedPitches,
                    notes: combinedNotes,
                    isPolyChord: false
                };
            }
        }
    }

    return parseSingleChord(clean);
}

function parseSingleChord(str) {
    const match = str.match(/^([A-G][#b]?)(.*)$/);
    if (!match) return { name: str, root: 'C', rootPitch: 0, bassNote: 'C', bassPitch: 0, pitches: [0, 4, 7], notes: ['C', 'E', 'G'], isPolyChord: false };

    const rawRoot = match[1];
    const root = FLAT_MAP[rawRoot] || rawRoot;
    const rSemi = NOTE_TO_SEMI[root] ?? 0;
    const desc = (match[2] || '').trim();

    const intervals = new Set([0]); // Tônica

    const hasSus4 = /sus4|sus(?!2)/i.test(desc);
    const hasSus2 = /sus2/i.test(desc);
    const hasDim = /dim|°|o|º|ø|m7b5/i.test(desc);
    const hasAug = /aug|\+(?!\d|\()/i.test(desc) || desc.includes('#5') || desc.includes('+5');
    const isMin = (/m(?!aj)/.test(desc) || desc.includes('-')) && !hasDim;
    const isAlt = /alt/i.test(desc);

    // 3ª e 5ª base
    if (hasSus4) {
        intervals.add(5); // 4ª Justa
        intervals.add(7); // 5ª Justa
    } else if (hasSus2) {
        intervals.add(2); // 2ª Maior / 9ª
        intervals.add(7); // 5ª Justa
    } else if (hasDim) {
        intervals.add(3); // 3ª Menor
        intervals.add(6); // 5ª Diminuta
    } else if (hasAug) {
        intervals.add(4); // 3ª Maior
        intervals.add(8); // 5ª Aumentada
    } else if (isMin) {
        intervals.add(3); // 3ª Menor
        intervals.add(7); // 5ª Justa
    } else {
        intervals.add(4); // 3ª Maior
        intervals.add(7); // 5ª Justa
    }

    // Acordes Alterados Puros (alt / 7alt)
    if (isAlt) {
        intervals.add(4);  // 3ª Maior
        intervals.add(10); // 7ª Menor
        intervals.add(1);  // b9
        intervals.add(3);  // #9
        intervals.add(6);  // b5
        intervals.add(8);  // #5 / b13
    }

    // 7ª
    if (/maj7|7M|7\+|Δ7|Δ|\(maj7\)|\/maj7/i.test(desc)) {
        intervals.add(11); // 7ª Maior
    }
    if (/°7|dim7|o7|º7/i.test(desc)) {
        intervals.add(9);  // 7ª Diminuta
    }
    if (/(?<!maj|Δ|\+)7/.test(desc)) {
        intervals.add(10); // 7ª Menor dominante
    }

    // Extensões estruturais
    if (/maj9|\(maj9\)/i.test(desc)) { intervals.add(11); intervals.add(2); }
    if (/maj13/i.test(desc)) { intervals.add(11); intervals.add(2); intervals.add(9); }
    if (/6\/9/i.test(desc)) { intervals.add(9); intervals.add(2); }
    else if (/(?<![\d#b\+\-])6(?![/\d#b\+\-])/i.test(desc) && !/b6|#6/i.test(desc)) { intervals.add(9); }
    if (/(?<![\d#b\+\-])9(?![/\d#b\+\-])/i.test(desc) && !/b9|#9/i.test(desc)) { intervals.add(2); }
    if (/(?<![\d#b\+\-])11(?![/\d#b\+\-])/i.test(desc) && !/#11|b11/i.test(desc)) { intervals.add(5); }
    if (/(?<![\d#b\+\-])13(?![/\d#b\+\-])/i.test(desc) && !/b13|#13/i.test(desc)) { intervals.add(9); }

    // Parser abrangente de modificadores e tensões (em parênteses ou soltos)
    const modRegex = /(add\s*[#b]?\d+|#\d+|b\d+|\+\d+|-\d+|maj\d+|alt|\d+)/gi;
    let m;
    while ((m = modRegex.exec(desc)) !== null) {
        const tok = m[0].toLowerCase().replace(/\s+/g, '');
        if (tok.includes('b9') || tok.includes('-9')) intervals.add(1);
        else if (tok.includes('#9') || tok.includes('+9')) intervals.add(3);
        else if (tok.includes('add9') || tok === '9') intervals.add(2);
        else if (tok.includes('#11') || tok.includes('+11') || tok.includes('#4')) intervals.add(6);
        else if (tok.includes('b11')) intervals.add(4);
        else if (tok.includes('add11') || tok === '11') intervals.add(5);
        else if (tok.includes('b13') || tok.includes('-13') || tok.includes('b6')) intervals.add(8);
        else if (tok === '13' || tok.includes('add6') || tok === '6') intervals.add(9);
        else if (tok === 'b5' || tok === '-5') { intervals.add(6); }
        else if (tok === '#5' || tok === '+5') { intervals.add(8); }
        else if (tok === 'maj7') intervals.add(11);
        else if (tok === 'maj9') { intervals.add(11); intervals.add(2); }
    }

    if (desc.includes('+') && !desc.includes('7+') && !desc.includes('m7+')) {
        intervals.delete(7);
        intervals.add(8);
    }

    const pitches = Array.from(intervals).map(i => (rSemi + i) % 12);
    const notes = pitches.map(p => SEMITONES[p]);

    return {
        name: str,
        root: root,
        rootPitch: rSemi,
        bassNote: root,
        bassPitch: rSemi,
        pitches: pitches,
        notes: notes,
        isPolyChord: false
    };
}

// Retorna notas MIDI precisas para reprodução sonora com amostras reais de estúdio
function getChordMidiNotes(chordStr) {
    if (!chordStr || chordStr === 'N.C.') return [];
    const parsed = parseChord(chordStr);
    if (!parsed || !parsed.pitches || parsed.pitches.length === 0) return [60, 64, 67];

    const bassSemi = parsed.bassPitch;
    const bassMidi = (bassSemi < 4 ? 36 : 24) + 12 + bassSemi; // Oitava 2 ou 3 (baixo encorpado)

    const chordNotes = [];
    parsed.pitches.forEach(p => {
        let midi = 60 + p;
        if (midi < 58) midi += 12;
        chordNotes.push(midi);
    });

    chordNotes.sort((a, b) => a - b);
    return [bassMidi, ...chordNotes];
}

// Motor de Áudio Web Audio API com Amostras Reais de Estúdio (Soundfonts GM)
class ChordAudioEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.compressor = null;
        this.instruments = {};
        this.loadingPromises = {};
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
                
                // Compressor de dinâmica para maximizar volume e clareza acústica
                this.compressor = this.ctx.createDynamicsCompressor();
                this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
                this.compressor.knee.setValueAtTime(10, this.ctx.currentTime);
                this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
                this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
                this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.setValueAtTime(1.2, this.ctx.currentTime);

                this.compressor.connect(this.masterGain);
                this.masterGain.connect(this.ctx.destination);
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    async getInstrument(name = 'acoustic_guitar_nylon') {
        this.init();
        if (!this.ctx) return null;
        if (this.instruments[name]) return this.instruments[name];

        if (this.loadingPromises[name]) {
            return this.loadingPromises[name];
        }

        this.loadingPromises[name] = (async () => {
            try {
                // Tenta carregar amostras de estúdio do banco MusyngKite (alta definição de áudio)
                const inst = await Soundfont.instrument(this.ctx, name, {
                    soundfont: 'MusyngKite',
                    destination: this.compressor || this.ctx.destination,
                    gain: 1.25
                });
                this.instruments[name] = inst;
                return inst;
            } catch (e1) {
                console.warn(`[Soundfont] Falha ao carregar ${name} MusyngKite, tentando FluidR3_GM...`, e1);
                try {
                    const inst = await Soundfont.instrument(this.ctx, name, {
                        soundfont: 'FluidR3_GM',
                        destination: this.compressor || this.ctx.destination,
                        gain: 1.25
                    });
                    this.instruments[name] = inst;
                    return inst;
                } catch (e2) {
                    console.warn(`[Soundfont] Falha ao carregar soundfont ${name}:`, e2);
                    return null;
                }
            }
        })();

        return this.loadingPromises[name];
    }

    async playChord(chordName, duration = 1.8, instrumentType = 'violao') {
        try {
            this.init();
            if (!this.ctx) return;

            const targetInstrument = instrumentType === 'teclado'
                ? 'acoustic_grand_piano'
                : (instrumentType === 'ukulele' ? 'acoustic_guitar_steel' : 'acoustic_guitar_nylon');

            const inst = await this.getInstrument(targetInstrument);
            const notes = getChordMidiNotes(chordName);
            if (!notes || notes.length === 0) return;

            const now = this.ctx.currentTime;

            if (inst) {
                // Toca samples de instrumentos reais gravados em estúdio com dedilhado (strum) natural
                notes.forEach((midi, idx) => {
                    const isBass = idx === 0;
                    const stagger = idx * 0.022; // 22ms entre cordas (palhetada humana)
                    const gain = isBass ? 1.3 : 1.0;
                    const noteDur = Math.max(0.8, duration);
                    inst.play(midi, now + stagger, {
                        duration: noteDur,
                        gain: gain
                    });
                });
            } else {
                // Fallback sintético em caso de estar offline
                this.playSyntheticChord(notes, duration);
            }
        } catch (e) {
            console.error('Erro na reprodução do acorde:', e);
        }
    }

    playSyntheticChord(notes, duration = 1.6, volume = 0.85) {
        if (!this.ctx || !notes) return;
        const now = this.ctx.currentTime;
        const noteCount = Math.max(1, notes.length);

        notes.forEach((midi, idx) => {
            const freq = 440 * Math.pow(2, (midi - 69) / 12);
            const isBass = idx === 0;
            const stagger = idx * 0.024;

            const osc1 = this.ctx.createOscillator();
            osc1.type = isBass ? 'sine' : 'triangle';
            osc1.frequency.setValueAtTime(freq, now + stagger);

            const osc2 = this.ctx.createOscillator();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq + (isBass ? 0.0 : 1.4), now + stagger);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.Q.setValueAtTime(1.5, now + stagger);
            const initialCutoff = isBass ? 450 : 2800;
            const finalCutoff = isBass ? 180 : 750;
            filter.frequency.setValueAtTime(initialCutoff, now + stagger);
            filter.frequency.exponentialRampToValueAtTime(finalCutoff, now + stagger + duration);

            const gain = this.ctx.createGain();
            const noteGain = (volume / Math.sqrt(noteCount)) * (isBass ? 1.3 : 1.0);

            gain.gain.setValueAtTime(0.0001, now + stagger);
            gain.gain.exponentialRampToValueAtTime(noteGain, now + stagger + 0.018);
            gain.gain.exponentialRampToValueAtTime(noteGain * 0.75, now + stagger + 0.12);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + stagger + duration);

            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(gain);
            gain.connect(this.compressor);

            osc1.start(now + stagger);
            osc2.start(now + stagger);
            osc1.stop(now + stagger + duration + 0.06);
            osc2.stop(now + stagger + duration + 0.06);
        });
    }

    async playSingleNote(midiPitch, duration = 0.5, instrumentType = 'violao') {
        try {
            this.init();
            if (!this.ctx || !midiPitch) return;

            const targetInstrument = instrumentType === 'teclado'
                ? 'acoustic_grand_piano'
                : 'acoustic_guitar_nylon';

            const inst = await this.getInstrument(targetInstrument);
            const now = this.ctx.currentTime;

            if (inst) {
                inst.play(midiPitch, now, {
                    duration: Math.max(0.35, duration),
                    gain: 1.2
                });
            } else {
                this.playSyntheticSingleNote(midiPitch, duration);
            }
        } catch (e) {
            console.error('Erro ao tocar nota individual:', e);
        }
    }

    playSyntheticSingleNote(midiPitch, duration = 0.45, volume = 0.85) {
        if (!this.ctx || !midiPitch) return;
        const freq = 440 * Math.pow(2, (midiPitch - 69) / 12);
        const now = this.ctx.currentTime;

        const osc1 = this.ctx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, now);

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq + 0.8, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3200, now);
        filter.frequency.exponentialRampToValueAtTime(800, now + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.compressor || this.ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + duration + 0.05);
        osc2.stop(now + duration + 0.05);
    }
}

const chordAudio = new ChordAudioEngine();

// Lista de Notas Cromáticas Disponíveis para Edição de Melodia (C2 a C6)
const CHROMATIC_NOTE_OPTIONS = (() => {
    const list = [];
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const ptNames = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
    for (let oct = 2; oct <= 5; oct++) {
        for (let i = 0; i < 12; i++) {
            const pitch = (oct + 1) * 12 + i;
            const name = `${notes[i]}${oct}`;
            const label = `${notes[i]}${oct} (${ptNames[i]} ${oct})`;
            list.push({ pitch, name, label, octave: oct, pitchClass: i });
        }
    }
    return list;
})();

// =========================================================================
// MOTOR HARMÔNICO E DICIONÁRIO ABRANGENTE DE ACORDES (Violão, Teclado, Ukulele)
// =========================================================================

// Dicionário Estático Completo de Violão (Cordas: E A D G B e)
const GUITAR_CHORD_DB = {
    // Acordes Maiores
    'C': { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1 },
    'C#': { frets: [-1, 4, 6, 6, 6, 4], fingers: [0, 1, 2, 3, 4, 1], baseFret: 4, barres: [4] },
    'Db': { frets: [-1, 4, 6, 6, 6, 4], fingers: [0, 1, 2, 3, 4, 1], baseFret: 4, barres: [4] },
    'D': { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], baseFret: 1 },
    'D#': { frets: [-1, 6, 8, 8, 8, 6], fingers: [0, 1, 2, 3, 4, 1], baseFret: 6, barres: [6] },
    'Eb': { frets: [-1, 6, 8, 8, 8, 6], fingers: [0, 1, 2, 3, 4, 1], baseFret: 6, barres: [6] },
    'E': { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], baseFret: 1 },
    'F': { frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], baseFret: 1, barres: [1] },
    'F#': { frets: [2, 4, 4, 3, 2, 2], fingers: [1, 3, 4, 2, 1, 1], baseFret: 2, barres: [2] },
    'Gb': { frets: [2, 4, 4, 3, 2, 2], fingers: [1, 3, 4, 2, 1, 1], baseFret: 2, barres: [2] },
    'G': { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], baseFret: 1 },
    'G#': { frets: [4, 6, 6, 5, 4, 4], fingers: [1, 3, 4, 2, 1, 1], baseFret: 4, barres: [4] },
    'Ab': { frets: [4, 6, 6, 5, 4, 4], fingers: [1, 3, 4, 2, 1, 1], baseFret: 4, barres: [4] },
    'A': { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], baseFret: 1 },
    'A#': { frets: [-1, 1, 3, 3, 3, 1], fingers: [0, 1, 2, 3, 4, 1], baseFret: 1, barres: [1] },
    'Bb': { frets: [-1, 1, 3, 3, 3, 1], fingers: [0, 1, 2, 3, 4, 1], baseFret: 1, barres: [1] },
    'B': { frets: [-1, 2, 4, 4, 4, 2], fingers: [0, 1, 2, 3, 4, 1], baseFret: 2, barres: [2] },

    // Acordes Menores
    'Cm': { frets: [-1, 3, 5, 5, 4, 3], fingers: [0, 1, 3, 4, 2, 1], baseFret: 3, barres: [3] },
    'C#m': { frets: [-1, 4, 6, 6, 5, 4], fingers: [0, 1, 3, 4, 2, 1], baseFret: 4, barres: [4] },
    'Dbm': { frets: [-1, 4, 6, 6, 5, 4], fingers: [0, 1, 3, 4, 2, 1], baseFret: 4, barres: [4] },
    'Dm': { frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], baseFret: 1 },
    'D#m': { frets: [-1, 6, 8, 8, 7, 6], fingers: [0, 1, 3, 4, 2, 1], baseFret: 6, barres: [6] },
    'Ebm': { frets: [-1, 6, 8, 8, 7, 6], fingers: [0, 1, 3, 4, 2, 1], baseFret: 6, barres: [6] },
    'Em': { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], baseFret: 1 },
    'Fm': { frets: [1, 3, 3, 1, 1, 1], fingers: [1, 3, 4, 1, 1, 1], baseFret: 1, barres: [1] },
    'F#m': { frets: [2, 4, 4, 2, 2, 2], fingers: [1, 3, 4, 1, 1, 1], baseFret: 2, barres: [2] },
    'Gbm': { frets: [2, 4, 4, 2, 2, 2], fingers: [1, 3, 4, 1, 1, 1], baseFret: 2, barres: [2] },
    'Gm': { frets: [3, 5, 5, 3, 3, 3], fingers: [1, 3, 4, 1, 1, 1], baseFret: 3, barres: [3] },
    'G#m': { frets: [4, 6, 6, 4, 4, 4], fingers: [1, 3, 4, 1, 1, 1], baseFret: 4, barres: [4] },
    'Abm': { frets: [4, 6, 6, 4, 4, 4], fingers: [1, 3, 4, 1, 1, 1], baseFret: 4, barres: [4] },
    'Am': { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], baseFret: 1 },
    'A#m': { frets: [-1, 1, 3, 3, 2, 1], fingers: [0, 1, 3, 4, 2, 1], baseFret: 1, barres: [1] },
    'Bbm': { frets: [-1, 1, 3, 3, 2, 1], fingers: [0, 1, 3, 4, 2, 1], baseFret: 1, barres: [1] },
    'Bm': { frets: [-1, 2, 4, 4, 3, 2], fingers: [0, 1, 3, 4, 2, 1], baseFret: 2, barres: [2] },

    // Acordes com Sétima Dominante (7)
    'C7': { frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0], baseFret: 1 },
    'C#7': { frets: [-1, 4, 6, 4, 6, 4], fingers: [0, 1, 3, 1, 4, 1], baseFret: 4, barres: [4] },
    'D7': { frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3], baseFret: 1 },
    'D#7': { frets: [-1, 6, 8, 6, 8, 6], fingers: [0, 1, 3, 1, 4, 1], baseFret: 6, barres: [6] },
    'Eb7': { frets: [-1, 6, 8, 6, 8, 6], fingers: [0, 1, 3, 1, 4, 1], baseFret: 6, barres: [6] },
    'E7': { frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0], baseFret: 1 },
    'F7': { frets: [1, 3, 1, 2, 1, 1], fingers: [1, 3, 1, 2, 1, 1], baseFret: 1, barres: [1] },
    'F#7': { frets: [2, 4, 2, 3, 2, 2], fingers: [1, 3, 1, 2, 1, 1], baseFret: 2, barres: [2] },
    'G7': { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1], baseFret: 1 },
    'G#7': { frets: [4, 6, 4, 5, 4, 4], fingers: [1, 3, 1, 2, 1, 1], baseFret: 4, barres: [4] },
    'A7': { frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0], baseFret: 1 },
    'A#7': { frets: [-1, 1, 3, 1, 3, 1], fingers: [0, 1, 3, 1, 4, 1], baseFret: 1, barres: [1] },
    'Bb7': { frets: [-1, 1, 3, 1, 3, 1], fingers: [0, 1, 3, 1, 4, 1], baseFret: 1, barres: [1] },
    'B7': { frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4], baseFret: 1 },

    // Acordes Menores com Sétima (m7)
    'Cm7': { frets: [-1, 3, 5, 3, 4, 3], fingers: [0, 1, 3, 1, 2, 1], baseFret: 3, barres: [3] },
    'C#m7': { frets: [-1, 4, 6, 4, 5, 4], fingers: [0, 1, 3, 1, 2, 1], baseFret: 4, barres: [4] },
    'Dbm7': { frets: [-1, 4, 6, 4, 5, 4], fingers: [0, 1, 3, 1, 2, 1], baseFret: 4, barres: [4] },
    'Dm7': { frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1], baseFret: 1, barres: [1] },
    'D#m7': { frets: [-1, 6, 8, 6, 7, 6], fingers: [0, 1, 3, 1, 2, 1], baseFret: 6, barres: [6] },
    'Ebm7': { frets: [-1, 6, 8, 6, 7, 6], fingers: [0, 1, 3, 1, 2, 1], baseFret: 6, barres: [6] },
    'Em7': { frets: [0, 2, 2, 0, 3, 0], fingers: [0, 1, 2, 0, 4, 0], baseFret: 1 },
    'Fm7': { frets: [1, 3, 1, 1, 1, 1], fingers: [1, 3, 1, 1, 1, 1], baseFret: 1, barres: [1] },
    'F#m7': { frets: [2, 4, 2, 2, 2, 2], fingers: [1, 3, 1, 1, 1, 1], baseFret: 2, barres: [2] },
    'Gbm7': { frets: [2, 4, 2, 2, 2, 2], fingers: [1, 3, 1, 1, 1, 1], baseFret: 2, barres: [2] },
    'Gm7': { frets: [3, 5, 3, 3, 3, 3], fingers: [1, 3, 1, 1, 1, 1], baseFret: 3, barres: [3] },
    'G#m7': { frets: [4, 6, 4, 4, 4, 4], fingers: [1, 3, 1, 1, 1, 1], baseFret: 4, barres: [4] },
    'Abm7': { frets: [4, 6, 4, 4, 4, 4], fingers: [1, 3, 1, 1, 1, 1], baseFret: 4, barres: [4] },
    'Am7': { frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0], baseFret: 1 },
    'A#m7': { frets: [-1, 1, 3, 1, 2, 1], fingers: [0, 1, 3, 1, 2, 1], baseFret: 1, barres: [1] },
    'Bbm7': { frets: [-1, 1, 3, 1, 2, 1], fingers: [0, 1, 3, 1, 2, 1], baseFret: 1, barres: [1] },
    'Bm7': { frets: [-1, 2, 4, 2, 3, 2], fingers: [0, 1, 3, 1, 2, 1], baseFret: 2, barres: [2] },

    // Acordes com Sétima Maior (7M / maj7)
    'C7M': { frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0], baseFret: 1 },
    'Cmaj7': { frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0], baseFret: 1 },
    'D7M': { frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 0, 1, 1, 1], baseFret: 1, barres: [2] },
    'Dmaj7': { frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 0, 1, 1, 1], baseFret: 1, barres: [2] },
    'E7M': { frets: [0, 2, 1, 1, 0, 0], fingers: [0, 3, 1, 2, 0, 0], baseFret: 1 },
    'F7M': { frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0], baseFret: 1 },
    'G7M': { frets: [3, 2, 0, 0, 0, 2], fingers: [2, 1, 0, 0, 0, 3], baseFret: 1 },
    'A7M': { frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 0, 2, 1, 3, 0], baseFret: 1 },
    'Amaj7': { frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 0, 2, 1, 3, 0], baseFret: 1 },
    'B7M': { frets: [-1, 2, 4, 3, 4, 2], fingers: [0, 1, 3, 2, 4, 1], baseFret: 2, barres: [2] },
    'F#m7+': { frets: [2, 4, 3, 2, 2, 2], fingers: [1, 4, 2, 1, 1, 1], baseFret: 2, barres: [2] },

    // Acordes Diminutos (dim / º)
    'Cdim': { frets: [-1, 3, 4, 2, 4, -1], fingers: [0, 2, 3, 1, 4, 0], baseFret: 2 },
    'C#dim': { frets: [-1, 4, 5, 3, 5, -1], fingers: [0, 2, 3, 1, 4, 0], baseFret: 3 },
    'Ddim': { frets: [-1, -1, 0, 1, 0, 1], fingers: [0, 0, 0, 1, 0, 2], baseFret: 1 },
    'D#dim': { frets: [-1, -1, 1, 2, 1, 2], fingers: [0, 0, 1, 3, 2, 4], baseFret: 1 },
    'Edim': { frets: [-1, -1, 2, 3, 2, 3], fingers: [0, 0, 1, 3, 2, 4], baseFret: 2 },
    'Fdim': { frets: [-1, -1, 3, 4, 3, 4], fingers: [0, 0, 1, 3, 2, 4], baseFret: 3 },
    'F#dim': { frets: [-1, -1, 1, 2, 1, 2], fingers: [0, 0, 1, 3, 2, 4], baseFret: 1 },
    'Gdim': { frets: [-1, -1, 2, 3, 2, 3], fingers: [0, 0, 1, 3, 2, 4], baseFret: 2 },
    'G#dim': { frets: [-1, -1, 3, 4, 3, 4], fingers: [0, 0, 1, 3, 2, 4], baseFret: 3 },
    'Adim': { frets: [-1, 0, 1, 2, 1, -1], fingers: [0, 0, 1, 3, 2, 0], baseFret: 1 },
    'Bdim': { frets: [-1, 2, 3, 1, 3, -1], fingers: [0, 2, 3, 1, 4, 0], baseFret: 1 },

    // Baixos Invertidos mais usados
    'A/C#': { frets: [-1, 4, 2, 2, 2, 0], fingers: [0, 4, 1, 2, 3, 0], baseFret: 1 },
    'D/F#': { frets: [2, 0, 0, 2, 3, 2], fingers: [1, 0, 0, 2, 4, 3], baseFret: 1 },
    'E/G#': { frets: [4, -1, 2, 4, 5, -1], fingers: [2, 0, 1, 3, 4, 0], baseFret: 2 },
    'G/B': { frets: [-1, 2, 0, 0, 0, 3], fingers: [0, 1, 0, 0, 0, 3], baseFret: 1 },
    'C/E': { frets: [0, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1 },
    'F/A': { frets: [-1, 0, 3, 2, 1, 1], fingers: [0, 0, 4, 3, 1, 1], baseFret: 1, barres: [1] },
    'C/G': { frets: [3, 3, 2, 0, 1, 0], fingers: [3, 4, 2, 0, 1, 0], baseFret: 1 },
    'Am/G': { frets: [3, 0, 2, 2, 1, 0], fingers: [4, 0, 2, 3, 1, 0], baseFret: 1 },
};

// Formas especializadas de alta precisão para acordes complexos, alterados e policordes no violão
const SPECIAL_GUITAR_SHAPES = {
    'Am(add9)(maj7)': { frets: [-1, 0, 2, 1, 0, 0], fingers: [0, 0, 2, 1, 0, 0], baseFret: 1 },
    'Em(maj9)':       { frets: [0, 2, 1, 0, 0, 2], fingers: [0, 2, 1, 0, 0, 3], baseFret: 1 },
    'Cm(maj7)':       { frets: [-1, 3, 5, 4, 4, 3], fingers: [0, 1, 4, 2, 3, 1], baseFret: 3, barres: [3] },
    'Dm(maj7)':       { frets: [-1, -1, 0, 2, 2, 1], fingers: [0, 0, 0, 2, 3, 1], baseFret: 1 },
    'Em(maj7)':       { frets: [0, 2, 1, 0, 0, 0], fingers: [0, 2, 1, 0, 0, 0], baseFret: 1 },
    'C7(#9b13)':      { frets: [-1, 3, 2, 3, 4, 4], fingers: [0, 2, 1, 3, 4, 4], baseFret: 1 },
    'E7(b9#11)':      { frets: [0, 2, 0, 1, 3, 0], fingers: [0, 2, 0, 1, 4, 0], baseFret: 1 },
    'A7(#9#11)':      { frets: [-1, 0, 1, 0, 1, -1], fingers: [0, 0, 1, 0, 2, 0], baseFret: 1 },
    'B7alt':          { frets: [-1, 2, 1, 2, 3, -1], fingers: [0, 2, 1, 3, 4, 0], baseFret: 1 },
    'F7(#11)':        { frets: [1, 3, 1, 2, 0, -1], fingers: [1, 3, 1, 2, 0, 0], baseFret: 1 },
    'Bb7(b9#9)':      { frets: [-1, 1, 0, 1, 2, -1], fingers: [0, 1, 0, 2, 3, 0], baseFret: 1 },
    'Eb7sus4(b9)':    { frets: [-1, 6, 6, 6, 4, -1], fingers: [0, 2, 3, 4, 1, 0], baseFret: 4 },
    'Cmaj7(#11)':     { frets: [-1, 3, 4, 4, 0, 0], fingers: [0, 1, 2, 3, 0, 0], baseFret: 1 },
    'Dmaj9(#11)':     { frets: [-1, -1, 0, 2, 2, 4], fingers: [0, 0, 0, 1, 1, 3], baseFret: 1 },
    'F#/C':           { frets: [-1, 3, 4, 3, 2, 2], fingers: [0, 2, 4, 3, 1, 1], baseFret: 1 },
    'D/C7':           { frets: [-1, 3, 2, 2, 3, 2], fingers: [0, 3, 1, 2, 4, 1], baseFret: 1 },
    'Abm/C':          { frets: [-1, 3, 1, 1, 0, -1], fingers: [0, 3, 1, 2, 0, 0], baseFret: 1 },
    'Eb/A':           { frets: [-1, 0, 1, 0, 4, 3], fingers: [0, 0, 1, 0, 4, 3], baseFret: 1 },
    'B/Cmaj7':        { frets: [-1, 3, 4, 4, 4, 2], fingers: [0, 1, 2, 3, 4, 1], baseFret: 2 },
    'Fm(maj7)/E':     { frets: [0, -1, 3, 1, 1, 0], fingers: [0, 0, 3, 1, 2, 0], baseFret: 1 },
};

const STRINGS_MIDI = [40, 45, 50, 55, 59, 64]; // E2, A2, D3, G3, B3, E4

// Solver de voicings realistas para violão que cobre qualquer combinação harmônica
function solveGuitarVoicing(pitches, bassSemi, rootSemi) {
    if (!pitches || pitches.length === 0) return { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1 };

    let bestVoicing = null;
    let bestScore = -9999;

    for (let baseFret = 0; baseFret <= 9; baseFret++) {
        const minFret = baseFret === 0 ? 0 : baseFret;
        const maxFret = baseFret === 0 ? 4 : baseFret + 3;

        let frets = [-1, -1, -1, -1, -1, -1];
        let matchedPitches = new Set();
        let lowestString = -1;

        let bassFound = false;
        for (let s = 0; s < 2; s++) {
            for (let f = minFret; f <= maxFret; f++) {
                const pitch = (STRINGS_MIDI[s] + f) % 12;
                if (pitch === bassSemi) {
                    frets[s] = f;
                    matchedPitches.add(pitch);
                    lowestString = s;
                    bassFound = true;
                    break;
                }
            }
            if (bassFound) break;
        }

        if (!bassFound) continue;

        for (let s = lowestString + 1; s < 6; s++) {
            let bestFretForString = -1;
            let bestPitchScore = -1;

            for (let f = minFret; f <= maxFret; f++) {
                const pitch = (STRINGS_MIDI[s] + f) % 12;
                if (pitches.includes(pitch)) {
                    const score = (!matchedPitches.has(pitch) ? 10 : 2) - Math.abs(f - (baseFret || 2));
                    if (score > bestPitchScore) {
                        bestPitchScore = score;
                        bestFretForString = f;
                    }
                }
            }
            if (bestFretForString !== -1) {
                frets[s] = bestFretForString;
                matchedPitches.add((STRINGS_MIDI[s] + bestFretForString) % 12);
            }
        }

        const coverage = matchedPitches.size / Math.max(1, pitches.length);
        const playedCount = frets.filter(f => f >= 0).length;
        if (playedCount < 3) continue;

        const score = (coverage * 100) + (playedCount * 5) - (baseFret * 2);
        if (score > bestScore) {
            bestScore = score;
            const nonZeroFrets = frets.filter(f => f > 0);
            const calculatedBase = nonZeroFrets.length > 0 ? Math.min(...nonZeroFrets) : 1;
            const fingers = frets.map(f => {
                if (f <= 0) return 0;
                const rel = f - calculatedBase;
                return Math.min(4, Math.max(1, rel + 1));
            });

            bestVoicing = {
                frets: frets,
                baseFret: calculatedBase <= 3 ? 1 : calculatedBase,
                fingers: fingers
            };
        }
    }

    return bestVoicing || { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1 };
}

// Resolução inteligente e universal de acordes de Violão
function resolveGuitarChord(chordName) {
    if (!chordName) return { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1 };
    
    // 1. Busca exata no dicionário estático
    if (GUITAR_CHORD_DB[chordName]) {
        return GUITAR_CHORD_DB[chordName];
    }

    // 2. Busca nas formas especializadas
    if (SPECIAL_GUITAR_SHAPES[chordName]) {
        return SPECIAL_GUITAR_SHAPES[chordName];
    }

    const parsed = parseChord(chordName);

    // 3. Busca por chave normalizada (ex: Am, C#m7, D7M)
    const normalizedKey = parsed.root + (chordName.includes('m') && !chordName.includes('maj') ? 'm' : '');
    if (GUITAR_CHORD_DB[normalizedKey] && !chordName.includes('(') && !chordName.includes('alt') && !chordName.includes('/')) {
        return GUITAR_CHORD_DB[normalizedKey];
    }

    // 4. Solver harmônico dinâmico com cobertura máxima de notas e dedilhado natural
    return solveGuitarVoicing(parsed.pitches, parsed.bassPitch, parsed.rootPitch);
}

// Resolução dinâmica de notas de Teclado / Piano (Pitch classes 0 a 11)
function resolvePianoChord(chordName) {
    if (!chordName) return [0, 4, 7];
    const parsed = parseChord(chordName);
    return parsed.pitches || [0, 4, 7];
}

// Dicionário Estático e Resolução de Ukulele (Cordas: G C E A)
const UKULELE_CHORD_DB = {
    'C': [0, 0, 0, 3], 'Cm': [0, 3, 3, 3], 'C7': [0, 0, 0, 1], 'C7M': [0, 0, 0, 2],
    'C#': [1, 1, 1, 4], 'C#m': [6, 4, 4, 4], 'C#7': [1, 1, 1, 2], 'C#m7': [1, 1, 0, 2], 'C#dim': [0, 1, 0, 1],
    'D': [2, 2, 2, 0], 'Dm': [2, 2, 1, 0], 'D7': [2, 0, 2, 0], 'D7M': [2, 2, 2, 4], 'D#m': [3, 3, 2, 1],
    'Eb': [3, 3, 3, 1], 'Ebm': [3, 3, 2, 1], 'Eb7': [3, 1, 3, 1],
    'E': [4, 4, 4, 2], 'Em': [0, 4, 3, 2], 'E7': [1, 2, 0, 2], 'E7M': [1, 4, 0, 2],
    'F': [2, 0, 1, 0], 'Fm': [1, 0, 1, 3], 'F7': [2, 3, 1, 0], 'F7M': [2, 4, 1, 0],
    'F#': [3, 1, 2, 1], 'F#m': [2, 1, 2, 0], 'F#7': [3, 4, 2, 4], 'F#m7': [2, 4, 2, 4],
    'G': [0, 2, 3, 2], 'Gm': [0, 2, 3, 1], 'G7': [0, 2, 1, 2], 'G7M': [0, 2, 2, 2],
    'G#': [5, 3, 4, 3], 'G#m': [1, 3, 4, 2], 'G#7': [1, 3, 2, 3],
    'A': [2, 1, 0, 0], 'Am': [2, 0, 0, 0], 'A7': [0, 1, 0, 0], 'A7M': [1, 1, 0, 0], 'A/C#': [2, 1, 0, 4],
    'Bb': [3, 2, 1, 1], 'Bbm': [3, 1, 1, 1], 'Bb7': [1, 2, 1, 1],
    'B': [4, 3, 2, 2], 'Bm': [4, 2, 2, 2], 'B7': [2, 3, 2, 2], 'Bm7': [2, 2, 2, 2],
};

const UKE_STRINGS = [7, 0, 4, 9]; // G4, C4, E4, A4

function resolveUkuleleChord(chordName) {
    if (!chordName) return [0, 0, 0, 3];
    if (UKULELE_CHORD_DB[chordName]) return UKULELE_CHORD_DB[chordName];

    const parsed = parseChord(chordName);
    const pitches = parsed.pitches;

    let bestFrets = [0, 0, 0, 3];
    let bestScore = -999;

    for (let f0 = 0; f0 <= 5; f0++) {
        const p0 = (UKE_STRINGS[0] + f0) % 12;
        if (!pitches.includes(p0)) continue;
        for (let f1 = 0; f1 <= 5; f1++) {
            const p1 = (UKE_STRINGS[1] + f1) % 12;
            if (!pitches.includes(p1)) continue;
            for (let f2 = 0; f2 <= 5; f2++) {
                const p2 = (UKE_STRINGS[2] + f2) % 12;
                if (!pitches.includes(p2)) continue;
                for (let f3 = 0; f3 <= 5; f3++) {
                    const p3 = (UKE_STRINGS[3] + f3) % 12;
                    if (!pitches.includes(p3)) continue;

                    const matched = new Set([p0, p1, p2, p3]);
                    const score = matched.size * 10 - Math.max(f0, f1, f2, f3);
                    if (score > bestScore) {
                        bestScore = score;
                        bestFrets = [f0, f1, f2, f3];
                    }
                }
            }
        }
    }
    return bestFrets;
}

// Componente SVG do Braço do Violão (6 Cordas)
function GuitarFretboardSVG({ chordName }) {
    const chord = resolveGuitarChord(chordName);
    const width = 100;
    const height = 120;
    const numStrings = 6;
    const numFrets = 4;
    const marginX = 16;
    const marginTop = 24;
    const stringSpacing = (width - 2 * marginX) / (numStrings - 1);
    const fretSpacing = (height - marginTop - 14) / numFrets;

    return (
        <div className="flex flex-col items-center p-2 bg-slate-900/95 rounded-xl border border-slate-700 shadow-xl">
            <span className="text-xs font-black text-indigo-300 mb-1">{chordName}</span>
            <svg width={width} height={height} className="overflow-visible select-none">
                <rect
                    x={marginX}
                    y={marginTop}
                    width={width - 2 * marginX}
                    height={chord.baseFret === 1 ? 4 : 2}
                    fill={chord.baseFret === 1 ? '#e2e8f0' : '#64748b'}
                />

                {[1, 2, 3, 4].map(f => (
                    <line
                        key={f}
                        x1={marginX}
                        y1={marginTop + f * fretSpacing}
                        x2={width - marginX}
                        y2={marginTop + f * fretSpacing}
                        stroke="#475569"
                        strokeWidth="1.5"
                    />
                ))}

                {[0, 1, 2, 3, 4, 5].map(s => (
                    <line
                        key={s}
                        x1={marginX + s * stringSpacing}
                        y1={marginTop}
                        x2={marginX + s * stringSpacing}
                        y2={marginTop + numFrets * fretSpacing}
                        stroke="#94a3b8"
                        strokeWidth={1 + s * 0.3}
                    />
                ))}

                {chord.baseFret > 1 && (
                    <text x={marginX - 11} y={marginTop + fretSpacing * 0.7} fill="#fbbf24" fontSize="9" fontWeight="bold">
                        {chord.baseFret}ª
                    </text>
                )}

                {chord.frets.map((fret, sIdx) => {
                    const x = marginX + sIdx * stringSpacing;
                    if (fret === -1) {
                        return <text key={sIdx} x={x} y={marginTop - 6} textAnchor="middle" fill="#ef4444" fontSize="10" fontWeight="bold">×</text>;
                    }
                    if (fret === 0) {
                        return <circle key={sIdx} cx={x} cy={marginTop - 8} r="3" fill="none" stroke="#22c55e" strokeWidth="1.5" />;
                    }
                    const relFret = fret - (chord.baseFret - 1);
                    if (relFret >= 1 && relFret <= 4) {
                        const y = marginTop + (relFret - 0.5) * fretSpacing;
                        return (
                            <g key={sIdx}>
                                <circle cx={x} cy={y} r="5" fill="#6366f1" stroke="#e0e7ff" strokeWidth="1.5" />
                                {chord.fingers && chord.fingers[sIdx] > 0 && (
                                    <text x={x} y={y + 3} textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="black">
                                        {chord.fingers[sIdx]}
                                    </text>
                                )}
                            </g>
                        );
                    }
                    return null;
                })}
            </svg>

            {/* Indicação das Notas do Acorde */}
            {(() => {
                const p = parseChord(chordName);
                if (!p || !p.notes || p.notes.length === 0) return null;
                return (
                    <div className="flex flex-wrap justify-center gap-1 mt-2 max-w-[140px]">
                        {p.notes.map((n, i) => (
                            <span key={i} className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 font-bold border border-indigo-800/80 text-[10px]">
                                {NOTE_NAMES_PT[n] || n}
                            </span>
                        ))}
                    </div>
                );
            })()}
        </div>
    );
}

// Componente SVG do Teclado / Piano (2 Oitavas)
function PianoKeyboardSVG({ chordName }) {
    const activePitches = resolvePianoChord(chordName);
    const whiteKeys = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23];
    const blackKeys = [
        { pitch: 1, pos: 0 }, { pitch: 3, pos: 1 }, { pitch: 6, pos: 3 }, { pitch: 8, pos: 4 }, { pitch: 10, pos: 5 },
        { pitch: 13, pos: 7 }, { pitch: 15, pos: 8 }, { pitch: 18, pos: 10 }, { pitch: 20, pos: 11 }, { pitch: 22, pos: 12 }
    ];

    const kw = 11;
    const kh = 50;
    const bkw = 7;
    const bkh = 30;

    return (
        <div className="flex flex-col items-center p-2.5 bg-slate-900/95 rounded-xl border border-slate-700 shadow-xl">
            <span className="text-xs font-black text-indigo-300 mb-1">{chordName}</span>
            <svg width={whiteKeys.length * kw + 2} height={kh + 4} className="overflow-visible select-none">
                {whiteKeys.map((p, idx) => {
                    const pitchClass = p % 12;
                    const isActive = activePitches.includes(pitchClass);
                    return (
                        <rect
                            key={`w-${idx}`}
                            x={idx * kw + 1}
                            y={1}
                            width={kw - 1}
                            height={kh}
                            rx="2"
                            fill={isActive ? '#6366f1' : '#f8fafc'}
                            stroke="#334155"
                            strokeWidth="1"
                        />
                    );
                })}

                {blackKeys.map((bk, idx) => {
                    const pitchClass = bk.pitch % 12;
                    const isActive = activePitches.includes(pitchClass);
                    const x = (bk.pos + 1) * kw - bkw / 2 + 0.5;
                    return (
                        <rect
                            key={`b-${idx}`}
                            x={x}
                            y={1}
                            width={bkw}
                            height={bkh}
                            rx="1.5"
                            fill={isActive ? '#a855f7' : '#0f172a'}
                            stroke="#1e293b"
                            strokeWidth="0.8"
                        />
                    );
                })}
            </svg>
        </div>
    );
}

// Componente SVG do Ukulele (4 Cordas)
function UkuleleFretboardSVG({ chordName }) {
    const frets = resolveUkuleleChord(chordName);
    const width = 85;
    const height = 110;
    const numStrings = 4;
    const numFrets = 4;
    const marginX = 16;
    const marginTop = 20;
    const stringSpacing = (width - 2 * marginX) / (numStrings - 1);
    const fretSpacing = (height - marginTop - 12) / numFrets;

    return (
        <div className="flex flex-col items-center p-2 bg-slate-900/95 rounded-xl border border-slate-700 shadow-xl">
            <span className="text-xs font-black text-indigo-300 mb-1">{chordName}</span>
            <svg width={width} height={height} className="overflow-visible select-none">
                <rect x={marginX} y={marginTop} width={width - 2 * marginX} height={3} fill="#e2e8f0" />
                {[1, 2, 3, 4].map(f => (
                    <line
                        key={f}
                        x1={marginX}
                        y1={marginTop + f * fretSpacing}
                        x2={width - marginX}
                        y2={marginTop + f * fretSpacing}
                        stroke="#475569"
                        strokeWidth="1.5"
                    />
                ))}
                {[0, 1, 2, 3].map(s => (
                    <line
                        key={s}
                        x1={marginX + s * stringSpacing}
                        y1={marginTop}
                        x2={marginX + s * stringSpacing}
                        y2={marginTop + numFrets * fretSpacing}
                        stroke="#94a3b8"
                        strokeWidth="1.2"
                    />
                ))}
                {frets.map((fret, sIdx) => {
                    const x = marginX + sIdx * stringSpacing;
                    if (fret === -1) {
                        return <text key={sIdx} x={x} y={marginTop - 5} textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="bold">×</text>;
                    }
                    if (fret === 0) {
                        return <circle key={sIdx} cx={x} cy={marginTop - 7} r="3" fill="none" stroke="#22c55e" strokeWidth="1.5" />;
                    }
                    const y = marginTop + (fret - 0.5) * fretSpacing;
                    return <circle key={sIdx} cx={x} cy={y} r="4.5" fill="#ec4899" stroke="#fdf2f8" strokeWidth="1.5" />;
                })}
            </svg>
        </div>
    );
}

// Mapa Completo de Armaduras de Clave e Acidentes para todas as Tonalidades Maiores e Menores
const KEY_SIGNATURE_MAP = {
    "C": { type: "natural", count: 0, short: "0 (Natural)", desc: "Nenhum acidente" },
    "G": { type: "sharps", count: 1, short: "1#", desc: "1 sustenido (F#)" },
    "D": { type: "sharps", count: 2, short: "2#", desc: "2 sustenidos (F#, C#)" },
    "A": { type: "sharps", count: 3, short: "3#", desc: "3 sustenidos (F#, C#, G#)" },
    "E": { type: "sharps", count: 4, short: "4#", desc: "4 sustenidos (F#, C#, G#, D#)" },
    "B": { type: "sharps", count: 5, short: "5#", desc: "5 sustenidos (F#, C#, G#, D#, A#)" },
    "F#": { type: "sharps", count: 6, short: "6#", desc: "6 sustenidos (F#, C#, G#, D#, A#, E#)" },
    "C#": { type: "sharps", count: 7, short: "7#", desc: "7 sustenidos (F#, C#, G#, D#, A#, E#, B#)" },
    "F": { type: "flats", count: 1, short: "1b", desc: "1 bemol (Bb)" },
    "Bb": { type: "flats", count: 2, short: "2b", desc: "2 bemóis (Bb, Eb)" },
    "A#": { type: "flats", count: 2, short: "2b", desc: "2 bemóis (Bb, Eb)" },
    "Eb": { type: "flats", count: 3, short: "3b", desc: "3 bemóis (Bb, Eb, Ab)" },
    "D#": { type: "flats", count: 3, short: "3b", desc: "3 bemóis (Bb, Eb, Ab)" },
    "Ab": { type: "flats", count: 4, short: "4b", desc: "4 bemóis (Bb, Eb, Ab, Db)" },
    "G#": { type: "flats", count: 4, short: "4b", desc: "4 bemóis (Bb, Eb, Ab, Db)" },
    "Db": { type: "flats", count: 5, short: "5b", desc: "5 bemóis (Bb, Eb, Ab, Db, Gb)" },
    "Gb": { type: "flats", count: 6, short: "6b", desc: "6 bemóis (Bb, Eb, Ab, Db, Gb, Cb)" },
    "Cb": { type: "flats", count: 7, short: "7b", desc: "7 bemóis (Bb, Eb, Ab, Db, Gb, Cb, Fb)" },

    "Am": { type: "natural", count: 0, short: "0 (Natural)", desc: "Nenhum acidente" },
    "Em": { type: "sharps", count: 1, short: "1#", desc: "1 sustenido (F#)" },
    "Bm": { type: "sharps", count: 2, short: "2#", desc: "2 sustenidos (F#, C#)" },
    "F#m": { type: "sharps", count: 3, short: "3#", desc: "3 sustenidos (F#, C#, G#)" },
    "C#m": { type: "sharps", count: 4, short: "4#", desc: "4 sustenidos (F#, C#, G#, D#)" },
    "G#m": { type: "sharps", count: 5, short: "5#", desc: "5 sustenidos (F#, C#, G#, D#, A#)" },
    "D#m": { type: "sharps", count: 6, short: "6#", desc: "6 sustenidos (F#, C#, G#, D#, A#, E#)" },
    "A#m": { type: "sharps", count: 7, short: "7#", desc: "7 sustenidos (F#, C#, G#, D#, A#, E#, B#)" },
    "Dm": { type: "flats", count: 1, short: "1b", desc: "1 bemol (Bb)" },
    "Gm": { type: "flats", count: 2, short: "2b", desc: "2 bemóis (Bb, Eb)" },
    "Cm": { type: "flats", count: 3, short: "3b", desc: "3 bemóis (Bb, Eb, Ab)" },
    "Fm": { type: "flats", count: 4, short: "4b", desc: "4 bemóis (Bb, Eb, Ab, Db)" },
    "Bbm": { type: "flats", count: 5, short: "5b", desc: "5 bemóis (Bb, Eb, Ab, Db, Gb)" },
    "Ebm": { type: "flats", count: 6, short: "6b", desc: "6 bemóis (Bb, Eb, Ab, Db, Gb, Cb)" },
    "Abm": { type: "flats", count: 7, short: "7b", desc: "7 bemóis (Bb, Eb, Ab, Db, Gb, Cb, Fb)" },
};

function getKeySigInfo(keyName, mode = "major") {
    if (!keyName || keyName === "-") return { type: "natural", count: 0, short: "0 (Natural)", desc: "Nenhum acidente" };
    const cleanKey = keyName.trim();
    const isMinor = mode === "minor" || cleanKey.endsWith("m") || cleanKey.includes("min");
    const root = cleanKey.replace(/m.*$/, "").trim();
    const keyLookup = isMinor ? (root + "m") : root;
    return KEY_SIGNATURE_MAP[keyLookup] || KEY_SIGNATURE_MAP[cleanKey] || { type: "natural", count: 0, short: "0 (Natural)", desc: "Nenhum acidente" };
}

// Transpõe com precisão todas as seções e acordes de acordo com o semitom especificado
function getTransposedSections(sections, offset = 0) {
    if (!sections || !Array.isArray(sections)) return [];
    if (!offset || offset === 0) return sections;
    return sections.map(sec => ({
        ...sec,
        section_name: (sec.section_name || '').trim(),
        chords_only: (sec.chords_only || []).map(c => transposeChord(c, offset)),
        lines: (sec.lines || []).map(l => ({
            ...l,
            lyrics: l.lyrics || '',
            chords: (l.chords || []).map(c => ({
                ...c,
                chord: transposeChord(c.chord, offset),
                char_index: typeof c.char_index === 'number' ? c.char_index : 0
            }))
        }))
    }));
}

// Componente de Pauta Musical com Fonte Musical Oficial (Bravura / SMuFL)
function KeySignatureStaff({ keyName = "C", mode = "major", keySignatureShort = "" }) {
    const [selectedClef, setSelectedClef] = useState("sol"); // "sol" | "fa" | "do"
    const cleanKey = (keyName || "C").trim();
    const sigInfo = getKeySigInfo(cleanKey, mode);

    // Pauta musical padrão (Linhas 5 a 1 com espaçamento s = 7.5px)
    const staffLines = [14, 21.5, 29, 36.5, 44];

    // Posicionamento musical correto dos acidentes por clave
    const sharpPositionsByClef = {
        sol: [
            { x: 44, y: 14, note: "F#" },
            { x: 53.5, y: 25.25, note: "C#" },
            { x: 63, y: 10.25, note: "G#" },
            { x: 72.5, y: 21.5, note: "D#" },
            { x: 82, y: 32.75, note: "A#" },
            { x: 91.5, y: 17.75, note: "E#" },
            { x: 101, y: 29, note: "B#" }
        ],
        fa: [
            { x: 44, y: 21.5, note: "F#" },
            { x: 53.5, y: 32.75, note: "C#" },
            { x: 63, y: 17.75, note: "G#" },
            { x: 72.5, y: 29, note: "D#" },
            { x: 82, y: 40.25, note: "A#" },
            { x: 91.5, y: 25.25, note: "E#" },
            { x: 101, y: 36.5, note: "B#" }
        ],
        do: [
            { x: 44, y: 17.75, note: "F#" },
            { x: 53.5, y: 29, note: "C#" },
            { x: 63, y: 14, note: "G#" },
            { x: 72.5, y: 25.25, note: "D#" },
            { x: 82, y: 36.5, note: "A#" },
            { x: 91.5, y: 21.5, note: "E#" },
            { x: 101, y: 32.75, note: "B#" }
        ]
    };

    const flatPositionsByClef = {
        sol: [
            { x: 44, y: 29, note: "Bb" },
            { x: 53.5, y: 17.75, note: "Eb" },
            { x: 63, y: 32.75, note: "Ab" },
            { x: 72.5, y: 21.5, note: "Db" },
            { x: 82, y: 36.5, note: "Gb" },
            { x: 91.5, y: 25.25, note: "Cb" },
            { x: 101, y: 44, note: "Fb" }
        ],
        fa: [
            { x: 44, y: 36.5, note: "Bb" },
            { x: 53.5, y: 25.25, note: "Eb" },
            { x: 63, y: 40.25, note: "Ab" },
            { x: 72.5, y: 29, note: "Db" },
            { x: 82, y: 44, note: "Gb" },
            { x: 91.5, y: 32.75, note: "Cb" },
            { x: 101, y: 47.75, note: "Fb" }
        ],
        do: [
            { x: 44, y: 32.75, note: "Bb" },
            { x: 53.5, y: 21.5, note: "Eb" },
            { x: 63, y: 36.5, note: "Ab" },
            { x: 72.5, y: 25.25, note: "Db" },
            { x: 82, y: 40.25, note: "Gb" },
            { x: 91.5, y: 29, note: "Cb" },
            { x: 101, y: 44, note: "Fb" }
        ]
    };

    const sharpPositions = sharpPositionsByClef[selectedClef] || sharpPositionsByClef.sol;
    const flatPositions = flatPositionsByClef[selectedClef] || flatPositionsByClef.sol;

    const activeAccidentals = sigInfo.type === "sharps" 
        ? (sigInfo.count ? sharpPositions.slice(0, sigInfo.count) : [])
        : (sigInfo.count ? flatPositions.slice(0, sigInfo.count) : []);

    const clefGlyph = selectedClef === "sol" ? "\uE050" : selectedClef === "fa" ? "\uE062" : "\uE05C";
    const clefY = selectedClef === "sol" ? 36.5 : selectedClef === "fa" ? 21.5 : 29;

    return (
        <div className="flex flex-col items-center justify-center p-2 bg-white rounded-xl border border-slate-200 shadow-xs w-full select-none">
            {/* Caixa da Pauta Musical (HTML + Fonte Musical Bravura) */}
            <div className="relative w-[146px] h-[58px] bg-white overflow-visible select-none">
                {/* Barra vertical inicial da pauta */}
                <div 
                    className="absolute bg-black"
                    style={{ left: "8px", top: "14px", width: "1.5px", height: "30px" }}
                />

                {/* 5 Linhas pretas horizontais do pentagrama */}
                {staffLines.map((y, idx) => (
                    <div
                        key={idx}
                        className="absolute bg-black"
                        style={{ left: "8px", right: "8px", top: `${y}px`, height: "1.2px" }}
                    />
                ))}

                {/* Glifo da Clave renderizado com a fonte musical Bravura em preto */}
                <span
                    className="absolute text-black pointer-events-none select-none"
                    style={{
                        left: "13px",
                        top: `${clefY}px`,
                        fontFamily: "'Bravura', 'BravuraText', serif",
                        fontSize: "30px",
                        lineHeight: 0
                    }}
                >
                    {clefGlyph}
                </span>

                {/* Acidentes renderizados com a fonte musical Bravura em preto */}
                {sigInfo.type === "natural" || sigInfo.count === 0 ? (
                    <span 
                        className="absolute text-[8.5px] font-bold text-slate-500 uppercase tracking-wider"
                        style={{ left: "50px", top: "24px" }}
                    >
                        ♮ Sem acidentes
                    </span>
                ) : (
                    activeAccidentals.map((acc, i) => (
                        <span
                            key={i}
                            className="absolute text-black pointer-events-none select-none"
                            style={{
                                left: `${acc.x}px`,
                                top: `${acc.y}px`,
                                fontFamily: "'Bravura', 'BravuraText', serif",
                                fontSize: "30px",
                                lineHeight: 0
                            }}
                        >
                            {sigInfo.type === "sharps" ? "\uE262" : "\uE260"}
                        </span>
                    ))
                )}
            </div>

            {/* Alternador Interativo de Clave */}
            <div className="flex items-center justify-center gap-1.5 mt-1.5 pt-1 border-t border-slate-100 w-full select-none">
                {[
                    { id: "sol", label: "Sol" },
                    { id: "fa", label: "Fá" },
                    { id: "do", label: "Dó" }
                ].map(c => (
                    <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedClef(c.id)}
                        className={`px-2.5 py-0.5 rounded text-[9.5px] font-bold transition-all cursor-pointer ${
                            selectedClef === c.id
                                ? "bg-black text-white shadow-xs"
                                : "text-slate-500 hover:text-black hover:bg-slate-100"
                        }`}
                        title={`Alternar para Clave de ${c.label}`}
                    >
                        {c.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

// Linha Interativa de Cifras com Sincronização Acorde por Acorde
function InteractiveChordLine({ lineText, positionedChords, transposeOffset, selectedInstrument, fontSize, currentTime }) {
    if (!lineText) return null;

    const parts = [];
    let lastIndex = 0;
    const chordRegex = new RegExp(CHORD_TOKEN_REGEX.source, 'g');
    let match;
    let chordIdx = 0;

    while ((match = chordRegex.exec(lineText)) !== null) {
        if (match.index > lastIndex) {
            parts.push({
                type: 'space',
                text: lineText.substring(lastIndex, match.index)
            });
        }

        const pc = positionedChords && positionedChords[chordIdx] ? positionedChords[chordIdx] : null;
        let isCurrentActive = false;

        if (pc && currentTime !== undefined && currentTime !== null) {
            const nextPc = positionedChords && positionedChords[chordIdx + 1] ? positionedChords[chordIdx + 1] : null;
            const startTime = pc.time;
            const endTime = nextPc ? nextPc.time : (startTime + 3.0);
            if (currentTime >= startTime && currentTime < endTime) {
                isCurrentActive = true;
            }
        }

        parts.push({
            type: 'chord',
            text: match[0],
            transposed: transposeChord(match[0], transposeOffset),
            isActive: isCurrentActive
        });

        chordIdx++;
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < lineText.length) {
        parts.push({
            type: 'space',
            text: lineText.substring(lastIndex)
        });
    }

    return (
        <div className="whitespace-pre font-mono font-bold leading-none select-none my-1" style={{ fontSize: `${fontSize}px` }}>
            {parts.map((p, idx) => {
                if (p.type === 'space') {
                    return <span key={idx}>{p.text}</span>;
                }
                return (
                    <span
                        key={idx}
                        onClick={() => chordAudio.playChord(p.transposed, 1.8, selectedInstrument)}
                        onMouseEnter={() => chordAudio.playChord(p.transposed, 1.8, selectedInstrument)}
                        className={`relative inline-block group cursor-pointer transition-all px-1 py-0.5 rounded-md ${
                            p.isActive
                                ? 'bg-amber-400 text-slate-950 font-black shadow-lg ring-2 ring-amber-300 scale-110 z-10'
                                : 'text-amber-400 hover:text-amber-300 hover:scale-105'
                        }`}
                        title={`Clique ou passe o mouse para ouvir ${p.transposed}`}
                    >
                        {p.transposed}
                        
                        {/* Hover Floating Diagram Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col items-center z-50 pointer-events-none transition-all drop-shadow-2xl">
                            {selectedInstrument === 'violao' && <GuitarFretboardSVG chordName={p.transposed} />}
                            {selectedInstrument === 'teclado' && <PianoKeyboardSVG chordName={p.transposed} />}
                            {selectedInstrument === 'ukulele' && <UkuleleFretboardSVG chordName={p.transposed} />}
                            <div className="w-2.5 h-2.5 bg-slate-900 border-r border-b border-slate-700 rotate-45 -mt-1.5"></div>
                        </div>
                    </span>
                );
            })}
        </div>
    );
}

// Componente Interativo de Teclado / Piano (2 Oitavas com cliques que tocam as notas)
function InteractivePianoKeyboard({ chordName, onNoteClick, instrumentType = 'teclado' }) {
    const whiteKeys = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23];
    const blackKeys = [
        { pitch: 1, pos: 0 }, { pitch: 3, pos: 1 }, { pitch: 6, pos: 3 }, { pitch: 8, pos: 4 }, { pitch: 10, pos: 5 },
        { pitch: 13, pos: 7 }, { pitch: 15, pos: 8 }, { pitch: 18, pos: 10 }, { pitch: 20, pos: 11 }, { pitch: 22, pos: 12 }
    ];
    const NOTE_LABELS = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
    const activePitches = resolvePianoChord(chordName);
    const [pressedPitch, setPressedPitch] = useState(null);

    const handleKeyClick = (pitch) => {
        setPressedPitch(pitch);
        chordAudio.playSingleNote(60 + pitch, 0.6, instrumentType);
        if (onNoteClick) onNoteClick(pitch);
        setTimeout(() => setPressedPitch(null), 350);
    };

    const kw = 20;
    const kh = 85;
    const bkw = 13;
    const bkh = 52;

    return (
        <div className="flex flex-col items-center p-3 bg-slate-950 rounded-2xl border border-slate-800 shadow-xl select-none max-w-full">
            <div className="text-[11px] font-bold text-slate-400 mb-2 flex items-center justify-between w-full px-2 gap-2">
                <span>Clique em qualquer tecla para ouvir o som da nota:</span>
                <span className="text-indigo-400 font-black">Acorde: {chordName || '-'}</span>
            </div>
            <div className="relative overflow-x-auto max-w-full pb-1">
                <svg width={whiteKeys.length * kw + 2} height={kh + 4} className="overflow-visible">
                    {/* Teclas Brancas */}
                    {whiteKeys.map((p, idx) => {
                        const pitchClass = p % 12;
                        const isActive = activePitches.includes(pitchClass);
                        const isPressed = pressedPitch === p;
                        return (
                            <g key={`w-${idx}`} onClick={() => handleKeyClick(p)} className="cursor-pointer group">
                                <rect
                                    x={idx * kw + 1}
                                    y={1}
                                    width={kw - 1}
                                    height={kh}
                                    rx="3"
                                    fill={isPressed ? '#818cf8' : isActive ? '#6366f1' : '#f8fafc'}
                                    stroke={isActive ? '#818cf8' : '#334155'}
                                    strokeWidth={isActive ? '1.5' : '1'}
                                    className="transition-colors group-hover:fill-indigo-100"
                                />
                                {NOTE_LABELS[pitchClass] && (
                                    <text
                                        x={idx * kw + kw / 2}
                                        y={kh - 6}
                                        textAnchor="middle"
                                        fontSize="9"
                                        fontWeight="bold"
                                        fill={isActive ? '#ffffff' : '#64748b'}
                                        pointerEvents="none"
                                    >
                                        {NOTE_LABELS[pitchClass]}
                                    </text>
                                )}
                            </g>
                        );
                    })}

                    {/* Teclas Pretas */}
                    {blackKeys.map((bk, idx) => {
                        const pitchClass = bk.pitch % 12;
                        const isActive = activePitches.includes(pitchClass);
                        const isPressed = pressedPitch === bk.pitch;
                        const x = (bk.pos + 1) * kw - bkw / 2 + 0.5;
                        return (
                            <g key={`b-${idx}`} onClick={() => handleKeyClick(bk.pitch)} className="cursor-pointer group">
                                <rect
                                    x={x}
                                    y={1}
                                    width={bkw}
                                    height={bkh}
                                    rx="2.5"
                                    fill={isPressed ? '#c084fc' : isActive ? '#a855f7' : '#0f172a'}
                                    stroke={isActive ? '#c084fc' : '#1e293b'}
                                    strokeWidth={isActive ? '1.5' : '0.8'}
                                    className="transition-colors group-hover:fill-purple-900"
                                />
                            </g>
                        );
                    })}
                </svg>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2.5 text-[10px] text-slate-400">
                <span className="font-semibold text-slate-500">Notas ativas no acorde:</span>
                {activePitches.length > 0 ? (
                    activePitches.map((p, i) => {
                        const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
                        return (
                            <span key={i} className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 font-bold border border-indigo-800/80">
                                {noteNames[p]}
                            </span>
                        );
                    })
                ) : (
                    <span className="italic text-slate-600">Nenhuma nota selecionada</span>
                )}
            </div>
        </div>
    );
}

// Mini Configurador de Acorde (Popover / Modal com Áudio e Indicação das Notas nos Instrumentos)
function MiniChordConfigModal({
    isOpen,
    isNew,
    charIndex,
    initialChord,
    initialInstrument,
    onSave,
    onDelete,
    onClose
}) {
    if (!isOpen) return null;

    const [chordName, setChordName] = useState(initialChord || 'C');
    const [instrument, setInstrument] = useState(initialInstrument || 'violao');
    const [colIndex, setColIndex] = useState(typeof charIndex === 'number' ? charIndex : 0);
    const [isPlaying, setIsPlaying] = useState(false);

    useEffect(() => {
        setColIndex(typeof charIndex === 'number' ? charIndex : 0);
    }, [charIndex]);

    // Análise Harmônica em tempo real de qualquer acorde digitado
    const parsed = useMemo(() => {
        return parseChord(chordName);
    }, [chordName]);

    const ROOT_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const FLAT_ROOTS = ['Db', 'Eb', 'Gb', 'Ab', 'Bb'];
    const QUALITIES = [
        { label: 'Maior (M)', val: '' },
        { label: 'm', val: 'm' },
        { label: '7', val: '7' },
        { label: '7M (maj7)', val: 'maj7' },
        { label: 'm7', val: 'm7' },
        { label: 'm(maj7)', val: 'm(maj7)' },
        { label: '7(#9)', val: '7(#9)' },
        { label: '7(b9)', val: '7(b9)' },
        { label: '7(#11)', val: '7(#11)' },
        { label: '7alt', val: '7alt' },
        { label: 'maj7(#11)', val: 'maj7(#11)' },
        { label: 'm7b5 (ø)', val: 'm7b5' },
        { label: 'dim (º)', val: 'dim' },
        { label: '°7', val: '°7' },
        { label: 'sus4', val: 'sus4' },
        { label: 'sus2', val: 'sus2' },
        { label: 'add9', val: 'add9' },
        { label: '6', val: '6' },
        { label: 'm6', val: 'm6' },
        { label: '6/9', val: '6/9' },
        { label: '9', val: '9' },
        { label: 'm9', val: 'm9' },
        { label: '11', val: '11' },
        { label: '13', val: '13' },
        { label: 'aug (+)', val: 'aug' }
    ];
    const BASS_OPTIONS = ['', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

    const setRoot = (r) => {
        const match = (chordName || '').match(/^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?.*))?$/);
        const desc = match ? match[2] : '';
        const bass = match && match[3] ? `/${match[3]}` : '';
        const newChord = `${r}${desc}${bass}`;
        setChordName(newChord);
        playPreview(newChord);
    };

    const setQuality = (q) => {
        const match = (chordName || '').match(/^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?.*))?$/);
        const r = match ? match[1] : 'C';
        const bass = match && match[3] ? `/${match[3]}` : '';
        const newChord = `${r}${q}${bass}`;
        setChordName(newChord);
        playPreview(newChord);
    };

    const setBass = (b) => {
        const match = (chordName || '').match(/^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?.*))?$/);
        const upper = match ? `${match[1]}${match[2]}` : chordName;
        const newChord = b ? `${upper}/${b}` : upper;
        setChordName(newChord);
        playPreview(newChord);
    };

    const playPreview = (ch) => {
        setIsPlaying(true);
        chordAudio.playChord(ch || chordName, 1.8, instrument);
        setTimeout(() => setIsPlaying(false), 700);
    };

    if (typeof document === 'undefined') return null;

    const modalContent = (
        <div 
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
            onClick={onClose}
        >
            <div 
                className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl text-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/70">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                            <i className="fas fa-guitar text-base"></i>
                        </div>
                        <div>
                            <h3 className="text-base font-black text-white">
                                {isNew ? 'Inserir Acorde' : 'Editar Acorde'}
                            </h3>
                            <div className="text-[11px] text-slate-400 flex items-center gap-2">
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                {typeof charIndex === 'number' ? (
                                    <span>Posição na linha: <b>Coluna {charIndex}</b></span>
                                ) : (
                                    <span>Seção Instrumental</span>
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                        <i className="fas fa-xmark text-sm"></i>
                    </button>
                </div>

                <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                    {/* Top Row: Input da escrita & Botão Ouvir */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                        <div className="flex-1">
                            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                                Escrita / Cifra (Qualquer acorde, tensões, alterados e policordes)
                            </label>
                            <input
                                type="text"
                                value={chordName}
                                onChange={(e) => setChordName(e.target.value)}
                                placeholder="Ex: C7(#9b13), Am(add9)(maj7), F#/C, D/C7"
                                style={{
                                    backgroundColor: '#020617',
                                    color: '#fde047',
                                    caretColor: '#fde047',
                                }}
                                className="cifra-chord-input w-full font-mono font-black text-xl text-amber-300 !bg-slate-950 border-2 border-slate-700 focus:border-amber-400 focus:!bg-slate-950 focus:!text-amber-300 rounded-xl px-4 py-2 outline-none shadow-inner focus:ring-2 focus:ring-amber-400/40 transition-all"
                            />

                            {/* Notas Identificadas no Acorde */}
                            {parsed.notes && parsed.notes.length > 0 && (
                                <div className="flex items-center gap-1.5 mt-2 flex-wrap text-[11px]">
                                    <span className="text-slate-400 font-bold uppercase text-[10px]">Notas:</span>
                                    {parsed.notes.map((n, i) => (
                                        <span key={i} className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 font-black border border-indigo-800/80">
                                            {NOTE_NAMES_PT[n] || n}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Botão Ouvir Acorde */}
                        <button
                            type="button"
                            onClick={() => playPreview(chordName)}
                            className={`px-4 py-2.5 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer shrink-0 ${
                                isPlaying
                                    ? 'bg-amber-400 text-slate-950 scale-105 shadow-amber-400/30 ring-2 ring-amber-300'
                                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30 active:scale-95'
                            }`}
                        >
                            <i className={`fas ${isPlaying ? 'fa-volume-high' : 'fa-play'} text-sm`}></i>
                            <span>Ouvir Acorde</span>
                        </button>
                    </div>

                    {/* Instrument Switcher */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-[11px] font-bold uppercase text-slate-400">
                                Instrumento de Reprodução & Diagrama
                            </label>
                            <span className="text-[10px] text-slate-500">Alterna som e visualização</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={() => { setInstrument('violao'); playPreview(chordName); }}
                                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                    instrument === 'violao'
                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                        : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                                }`}
                            >
                                <i className="fas fa-guitar text-xs"></i>
                                <span>Violão</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => { setInstrument('teclado'); playPreview(chordName); }}
                                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                    instrument === 'teclado'
                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                        : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                                }`}
                            >
                                <i className="fas fa-keyboard text-xs"></i>
                                <span>Piano / Teclado</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => { setInstrument('ukulele'); playPreview(chordName); }}
                                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                    instrument === 'ukulele'
                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                        : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                                }`}
                            >
                                <i className="fas fa-music text-xs"></i>
                                <span>Ukulele</span>
                            </button>
                        </div>
                    </div>

                    {/* Ajuste Fino de Posição / Coluna */}
                    {typeof charIndex === 'number' && (
                        <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-2xl px-4 py-2.5">
                            <div className="flex items-center gap-2">
                                <i className="fas fa-arrows-left-right text-amber-400 text-xs"></i>
                                <div>
                                    <span className="text-xs font-bold text-slate-200 block">Posicionamento na Linha</span>
                                    <span className="text-[10px] text-slate-500">Coluna de alinhamento com a letra</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setColIndex(prev => Math.max(0, prev - 1))}
                                    className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center text-sm cursor-pointer transition-colors"
                                    title="Mover 1 caractere para a esquerda"
                                >
                                    -
                                </button>
                                <div className="flex items-center px-2 py-1 bg-slate-950 border border-slate-700 rounded-xl">
                                    <span className="text-[10px] text-slate-500 font-mono mr-1">Col</span>
                                    <input
                                        type="number"
                                        min="0"
                                        value={colIndex}
                                        onChange={(e) => setColIndex(Math.max(0, parseInt(e.target.value, 10) || 0))}
                                        style={{ backgroundColor: 'transparent', color: '#fde047', caretColor: '#fde047' }}
                                        className="w-10 text-center bg-transparent text-amber-300 font-mono font-bold text-xs outline-none focus:ring-0"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setColIndex(prev => prev + 1)}
                                    className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center text-sm cursor-pointer transition-colors"
                                    title="Mover 1 caractere para a direita"
                                >
                                    +
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Construtor Rápido: Notas Fundamentais */}
                    <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                            1. Nota Fundamental (Tônica)
                        </label>
                        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1 mb-1.5">
                            {ROOT_NOTES.map((r) => (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => setRoot(r)}
                                    className={`py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                        parsed.root === r
                                            ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300'
                                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                    }`}
                                >
                                    {r}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-500 font-bold uppercase mr-1">Bemóis:</span>
                            {FLAT_ROOTS.map((r) => (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => setRoot(r)}
                                    className={`py-1 px-2 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                                        parsed.root === r
                                            ? 'bg-amber-400 text-slate-950 font-black'
                                            : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400'
                                    }`}
                                >
                                    {r}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Construtor Rápido: Variação / Qualidade Harmônica */}
                    <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                            2. Variação Harmônica / Tipo
                        </label>
                        <div className="flex flex-wrap gap-1">
                            {QUALITIES.map((q) => (
                                <button
                                    key={q.val}
                                    type="button"
                                    onClick={() => setQuality(q.val)}
                                    className={`py-1 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        parsed.quality === q.val
                                            ? 'bg-indigo-600 text-white font-black shadow-md ring-2 ring-indigo-400'
                                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                    }`}
                                >
                                    {q.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Baixo Invertido (Opcional) */}
                    <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                            3. Baixo Invertido (Opcional)
                        </label>
                        <div className="flex flex-wrap gap-1">
                            {BASS_OPTIONS.map((b) => (
                                <button
                                    key={b || 'none'}
                                    type="button"
                                    onClick={() => setBass(b)}
                                    className={`py-1 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        parsed.bass === b
                                            ? 'bg-purple-600 text-white font-black shadow-md ring-2 ring-purple-400'
                                            : 'bg-slate-800 hover:bg-slate-700 text-slate-400'
                                    }`}
                                >
                                    {b ? `/${b}` : 'Nenhum'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Diagrama Interativo do Instrumento Selecionado */}
                    <div className="pt-2 border-t border-slate-800">
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-2">
                            Indicação das Notas no Instrumento Selecionado
                        </label>
                        <div className="flex justify-center">
                            {instrument === 'teclado' && (
                                <InteractivePianoKeyboard
                                    chordName={chordName}
                                    instrumentType="teclado"
                                />
                            )}
                            {instrument === 'violao' && (
                                <div
                                    onClick={() => playPreview(chordName)}
                                    className="cursor-pointer hover:scale-105 transition-transform"
                                    title="Clique para ouvir o acorde no Violão"
                                >
                                    <GuitarFretboardSVG chordName={chordName} />
                                </div>
                            )}
                            {instrument === 'ukulele' && (
                                <div
                                    onClick={() => playPreview(chordName)}
                                    className="cursor-pointer hover:scale-105 transition-transform"
                                    title="Clique para ouvir o acorde no Ukulele"
                                >
                                    <UkuleleFretboardSVG chordName={chordName} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between p-5 border-t border-slate-800 bg-slate-950/80">
                    <div>
                        {!isNew && (
                            <button
                                type="button"
                                onClick={onDelete}
                                className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                                <i className="fas fa-trash-can text-xs"></i>
                                <span>Remover Cifra</span>
                            </button>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={() => onSave(chordName, colIndex)}
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-black shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                        >
                            <i className="fas fa-check"></i>
                            <span>{isNew ? 'Inserir Acorde' : 'Salvar Alterações'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}

export default function GeradorCifra({ auth, engine_status, userMusics = [], isWorkerOnline: initialWorkerOnline = false, recentJobs: initialRecentJobs = [] }) {
    const [audioFile, setAudioFile] = useState(null);
    const [subtitleFile, setSubtitleFile] = useState(null);
    const [subtitleText, setSubtitleText] = useState('');
    const [showSubtitleTextInput, setShowSubtitleTextInput] = useState(false);
    const [autoTranscribe, setAutoTranscribe] = useState(true);
    const [customKey, setCustomKey] = useState('auto');
    const [mode, setMode] = useState('accurate');
    const [displayMode, setDisplayMode] = useState('simple');

    const [loading, setLoading] = useState(false);
    const [progressStep, setProgressStep] = useState('');
    const [progressPercent, setProgressPercent] = useState(0);
    const [result, setResult] = useState(null);
    const [transcription, setTranscription] = useState(null);
    const [jobId, setJobId] = useState(null);
    const [activeJob, setActiveJob] = useState(null);
    const [jobsList, setJobsList] = useState(initialRecentJobs || []);
    const [isWorkerOnlineState, setIsWorkerOnlineState] = useState(initialWorkerOnline || false);
    const pollingIntervalRef = useRef(null);

    const [activeTab, setActiveTab] = useState('cifra');
    const [twoColumns, setTwoColumns] = useState(false);
    const [selectedInstrument, setSelectedInstrument] = useState('violao');

    const [transposeOffset, setTransposeOffset] = useState(0);
    const [fontSize, setFontSize] = useState(14);
    const [audioUrl, setAudioUrl] = useState(null);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);

    // Reprodução Sincronizada de Harmonia MIDI e Metrônomo
    const [midiSyncEnabled, setMidiSyncEnabled] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [activeChordName, setActiveChordName] = useState(null);
    const [showMidiMenu, setShowMidiMenu] = useState(false);

    // Metrônomo com Web Audio API e Métrica
    const metronomeAudioCtxRef = useRef(null);
    const lastMetronomeBeatRef = useRef(-1);
    const [metronomeActive, setMetronomeActive] = useState(false);
    const [isTimeSigModalOpen, setIsTimeSigModalOpen] = useState(false);
    const [beatOffset, setBeatOffset] = useState(() => {
        return typeof result?.music?.beat_offset === 'number' ? result.music.beat_offset : 0;
    });
    // Entrada métrica da música (Tempo 1 [Tético], Tempo 2, 3, 4 [Anacrúsico])
    const [startBeat, setStartBeat] = useState(() => {
        if (typeof result?.music?.start_beat === 'number') {
            return result.music.start_beat;
        }
        if (typeof result?.music?.anacrusis_beats === 'number' && result.music.anacrusis_beats > 0) {
            const timeSig = result?.music?.time_signature || '4/4';
            const bpb = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));
            return ((bpb - (result.music.anacrusis_beats % bpb)) % bpb) + 1;
        }
        return 1;
    });
    const [currentBeatInBar, setCurrentBeatInBar] = useState(1);
    const [isMetronomeModalOpen, setIsMetronomeModalOpen] = useState(false);
    const [isDetectingOffset, setIsDetectingOffset] = useState(false);

    // Auto-detecção rigorosa de silêncio inicial (onset da primeira nota) e métrica/anacruse
    const detectAudioOnset = async (targetUrl, targetFile) => {
        try {
            setIsDetectingOffset(true);
            let arrayBuffer;
            if (targetFile) {
                arrayBuffer = await targetFile.arrayBuffer();
            } else if (targetUrl) {
                const res = await fetch(targetUrl, { credentials: 'same-origin' });
                if (!res.ok) {
                    setIsDetectingOffset(false);
                    return { offset: 0, startBeat: 1 };
                }
                arrayBuffer = await res.arrayBuffer();
            } else {
                setIsDetectingOffset(false);
                return { offset: 0, startBeat: 1 };
            }

            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const tempCtx = new AudioCtx();
            const audioBuffer = await tempCtx.decodeAudioData(arrayBuffer);
            const channelData = audioBuffer.getChannelData(0);
            const sampleRate = audioBuffer.sampleRate;

            // Analisa os primeiros 8 segundos em janelas de 10ms
            const windowSize = Math.floor(sampleRate * 0.01);
            const maxSamples = Math.min(channelData.length, sampleRate * 8);

            let peakEnergy = 0;
            for (let i = 0; i < maxSamples; i += 20) {
                const abs = Math.abs(channelData[i]);
                if (abs > peakEnergy) peakEnergy = abs;
            }

            const threshold = Math.max(0.015, peakEnergy * 0.08);
            let onsetSec = 0;
            let foundOnset = false;

            for (let i = 0; i < maxSamples - windowSize; i += windowSize) {
                let sumSq = 0;
                for (let j = 0; j < windowSize; j++) {
                    const s = channelData[i + j];
                    sumSq += s * s;
                }
                const rms = Math.sqrt(sumSq / windowSize);
                if (rms >= threshold) {
                    onsetSec = Math.max(0, i / sampleRate);
                    foundOnset = true;
                    break;
                }
            }

            // Métrica padrão: Tético (Tempo 1 / início no tempo forte)
            tempCtx.close().catch(() => {});
            setIsDetectingOffset(false);
            return {
                offset: Math.round(onsetSec * 1000) / 1000,
                startBeat: 1
            };
        } catch (err) {
            console.warn('[GeradorCifra] Falha ao auto-detectar silêncio inicial do áudio:', err);
            setIsDetectingOffset(false);
            return { offset: 0, startBeat: 1 };
        }
    };

    // Sincroniza o offset e anacruse salvos do job ou auto-detecta caso não estejam gravados
    useEffect(() => {
        if (result?.music?.beat_offset !== undefined && result?.music?.beat_offset !== null) {
            setBeatOffset(Number(result.music.beat_offset) || 0);
        } else if (audioUrl || audioFile) {
            detectAudioOnset(audioUrl, audioFile).then(detected => {
                if (detected.offset > 0) {
                    setBeatOffset(detected.offset);
                }
            });
        }
    }, [result?.music?.beat_offset, audioUrl, audioFile]);

    useEffect(() => {
        if (result?.music?.start_beat !== undefined && result?.music?.start_beat !== null) {
            setStartBeat(Number(result.music.start_beat) || 1);
        } else if (result?.music?.anacrusis_beats !== undefined && result?.music?.anacrusis_beats !== null) {
            const anac = Number(result.music.anacrusis_beats) || 0;
            const timeSig = result?.music?.time_signature || '4/4';
            const bpb = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));
            setStartBeat(anac > 0 ? (((bpb - (anac % bpb)) % bpb) + 1) : 1);
        } else {
            setStartBeat(1);
        }
    }, [result?.music?.start_beat, result?.music?.anacrusis_beats, result?.music?.time_signature]);

    // Reseta o rastreador de batidas do metrônomo para sincronizar imediatamente quando métrica ou offset mudarem
    useEffect(() => {
        lastMetronomeBeatRef.current = -1;
    }, [startBeat, beatOffset, result?.music?.time_signature]);

    const getMetronomeCtx = () => {
        if (!metronomeAudioCtxRef.current) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                metronomeAudioCtxRef.current = new AudioCtx();
            }
        }
        if (metronomeAudioCtxRef.current?.state === 'suspended') {
            metronomeAudioCtxRef.current.resume();
        }
        return metronomeAudioCtxRef.current;
    };

    const playMetronomeClick = (isDownbeat = false) => {
        try {
            const ctx = getMetronomeCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            // Downbeat (tempo 1): 1800Hz agudo e forte ("PIB FORTE"); Upbeat (tempos 2, 3...): 880Hz suave e grave ("pib fraco")
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(isDownbeat ? 1800 : 880, now);
            gain.gain.setValueAtTime(isDownbeat ? 0.95 : 0.45, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + (isDownbeat ? 0.065 : 0.035));

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + (isDownbeat ? 0.070 : 0.040));
        } catch (e) {
            console.warn('Metronome click error:', e);
        }
    };

    const toggleMetronome = () => {
        const nextState = !metronomeActive;
        setMetronomeActive(nextState);
        if (nextState) {
            getMetronomeCtx();
            const audio = audioRef.current;
            if (audio && !audio.paused && audio.currentTime >= 0) {
                const bpm = Math.max(30, Math.round(result?.music?.bpm || 120));
                const beatDuration = 60 / bpm;
                const timeSig = result?.music?.time_signature || '4/4';
                const beatsPerBar = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));
                const cur = audio.currentTime;
                const offset = Math.max(0, beatOffset || 0);

                if (cur < offset) {
                    lastMetronomeBeatRef.current = -1;
                } else {
                    const effectiveCur = cur - offset;
                    const b = Math.floor(effectiveCur / beatDuration);
                    const timeIntoBeat = effectiveCur - (b * beatDuration);
                    const beatInBar = (((startBeat - 1) + b) % beatsPerBar) + 1;
                    setCurrentBeatInBar(beatInBar);
                    const beatThreshold = Math.max(0.08, beatDuration * 0.35);
                    if (timeIntoBeat <= beatThreshold && b >= 0) {
                        lastMetronomeBeatRef.current = b;
                        playMetronomeClick(beatInBar === 1);
                    } else {
                        lastMetronomeBeatRef.current = b;
                    }
                }
            } else {
                lastMetronomeBeatRef.current = -1;
            }
        }
    };

    // Metrônomo inteligente com sincronização rigorosa ao áudio (respeito de fase, silêncio inicial e anacruse)
    useEffect(() => {
        if (!metronomeActive) {
            lastMetronomeBeatRef.current = -1;
            return;
        }

        let rafId = null;
        const bpm = Math.max(30, Math.round(result?.music?.bpm || 120));
        const beatDuration = 60 / bpm;
        const timeSig = result?.music?.time_signature || '4/4';
        const beatsPerBar = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));

        // Sincronização contínua (16ms) com o áudio do player respeitando offset e entrada da anacruse
        const syncLoop = () => {
            const audio = audioRef.current;
            if (audio && !audio.paused && audio.currentTime >= 0) {
                const cur = audio.currentTime;
                const offset = Math.max(0, beatOffset || 0);

                if (cur < offset) {
                    // Áudio ainda no silêncio que antecede a primeira nota da música
                    lastMetronomeBeatRef.current = -1;
                } else {
                    const effectiveCur = cur - offset;
                    const currentBeatTotal = Math.floor(effectiveCur / beatDuration);
                    const beatInBar = (((startBeat - 1) + currentBeatTotal) % beatsPerBar) + 1;
                    setCurrentBeatInBar(beatInBar);

                    if (lastMetronomeBeatRef.current === -1) {
                        const timeIntoBeat = effectiveCur - (currentBeatTotal * beatDuration);
                        const beatThreshold = Math.max(0.08, beatDuration * 0.35);
                        if (timeIntoBeat <= beatThreshold && currentBeatTotal >= 0) {
                            lastMetronomeBeatRef.current = currentBeatTotal;
                            playMetronomeClick(beatInBar === 1);
                        } else {
                            // Se o áudio iniciou no meio de uma batida, registra que já passou para não disparar clique fora de fase
                            lastMetronomeBeatRef.current = currentBeatTotal;
                        }
                    } else if (currentBeatTotal > lastMetronomeBeatRef.current) {
                        const diff = currentBeatTotal - lastMetronomeBeatRef.current;
                        if (diff <= 3) {
                            for (let b = lastMetronomeBeatRef.current + 1; b <= currentBeatTotal; b++) {
                                const bInBar = (((startBeat - 1) + b) % beatsPerBar) + 1;
                                playMetronomeClick(bInBar === 1);
                            }
                        } else {
                            playMetronomeClick(beatInBar === 1);
                        }
                        lastMetronomeBeatRef.current = currentBeatTotal;
                    } else if (currentBeatTotal < lastMetronomeBeatRef.current) {
                        // Seek para trás
                        lastMetronomeBeatRef.current = currentBeatTotal;
                    }
                }
            }

            rafId = requestAnimationFrame(syncLoop);
        };

        rafId = requestAnimationFrame(syncLoop);

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, [metronomeActive, result?.music?.bpm, result?.music?.time_signature, beatOffset, startBeat]);

    // Editor e Harmonização de Melodia Vocal
    const [melodyNotes, setMelodyNotes] = useState([]);
    const [melodyViewMode, setMelodyViewMode] = useState('pianoroll'); // 'pianoroll' | 'table'
    const [isHarmonizing, setIsHarmonizing] = useState(false);
    const [playingNoteId, setPlayingNoteId] = useState(null);
    const [isMelodyPlaying, setIsMelodyPlaying] = useState(false);
    const [isDraggingOverMelody, setIsDraggingOverMelody] = useState(false);
    const [isAudioDragging, setIsAudioDragging] = useState(false);
    const [isSubtitleDragging, setIsSubtitleDragging] = useState(false);

    // Modo de Origem: Upload vs Minhas Músicas
    const [sourceMode, setSourceMode] = useState('upload'); // 'upload' | 'catalog'
    const [selectedTrackId, setSelectedTrackId] = useState(null);
    const [catalogSearch, setCatalogSearch] = useState('');
    const [previewAudioTrackId, setPreviewAudioTrackId] = useState(null);
    const previewAudioRef = useRef(null);

    // Estado da Cifra Editável (Letra, Acordes posicionados por caractere)
    const [editableSections, setEditableSections] = useState([]);
    const [editingSectionId, setEditingSectionId] = useState(null);
    const [editingSectionName, setEditingSectionName] = useState('');

    // Modal e Criação de Novas Seções na Cifra
    const [isAddSectionModalOpen, setIsAddSectionModalOpen] = useState(false);
    const [addSectionTarget, setAddSectionTarget] = useState({ afterSecId: null, position: 'end' });
    const [newSectionName, setNewSectionName] = useState('REFRÃO');
    const [newSectionType, setNewSectionType] = useState('lyrics'); // 'lyrics' | 'instrumental'

    // Modal e Mover Seções na Cifra
    const [isMoveSectionModalOpen, setIsMoveSectionModalOpen] = useState(false);
    const [moveModalData, setMoveModalData] = useState({
        secId: null,
        title: '',
        currentIndex: 0,
        targetMode: 'start', // 'start' | 'end' | 'step_up' | 'step_down' | 'before' | 'after'
        targetSecId: ''
    });
    const [draggingSectionId, setDraggingSectionId] = useState(null);
    const [dragOverSectionId, setDragOverSectionId] = useState(null);
    const [dragOverLineId, setDragOverLineId] = useState(null);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [isDownloadingAudio, setIsDownloadingAudio] = useState(false);
    const [savingCifra, setSavingCifra] = useState(false);
    const [isAutoSaving, setIsAutoSaving] = useState(false);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [lastSavedAt, setLastSavedAt] = useState(null);
    const autoSaveTimerRef = useRef(null);
    const isInternalSaveRef = useRef(false);
    const [miniConfig, setMiniConfig] = useState(null);
    const [hoverGhost, setHoverGhost] = useState(null); // { lineId, charIndex }
    const [draggingChord, setDraggingChord] = useState(null); // { lineId, chordId, chord }
    const isDraggingChordRef = useRef(false);
    const justFinishedDragRef = useRef(false);
    const [dragDropTarget, setDragDropTarget] = useState(null); // { lineId, charIndex }
    const [contextMenu, setContextMenu] = useState(null); // { x, y, lineId, chord }
    const measureSpanRef = useRef(null);

    const melodyPlayTimeoutRef = useRef([]);
    const melodyAudioInputRef = useRef(null);
    const audioRef = useRef(null);
    const audioInputRef = useRef(null);
    const subtitleInputRef = useRef(null);
    const lastPlayedChordIdx = useRef(-1);

    const roundTo2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

    // Polling centralizado para acompanhamento em tempo real das etapas do CifraJob
    const pollJob = (targetUuid, { onComplete, onError } = {}) => {
        if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
        }

        const checkStatus = async () => {
            try {
                const res = await axios.get(`/ferramentas/gerador-cifra/status/${targetUuid}`);
                if (res.data?.success && res.data.job) {
                    const job = res.data.job;
                    setActiveJob(job);
                    setJobsList(prev => {
                        const exists = prev.some(j => (j.uuid === job.uuid || j.id === job.id));
                        if (exists) {
                            return prev.map(j => (j.uuid === job.uuid || j.id === job.id ? job : j));
                        }
                        return [job, ...prev];
                    });

                    if (typeof res.data.worker_online === 'boolean') {
                        setIsWorkerOnlineState(res.data.worker_online);
                    }

                    if (job.status_message) {
                        setProgressStep(job.status_message);
                    }
                    if (typeof job.progress === 'number') {
                        setProgressPercent(job.progress);
                    }

                    if (job.status === 'completed') {
                        if (pollingIntervalRef.current) {
                            clearInterval(pollingIntervalRef.current);
                            pollingIntervalRef.current = null;
                        }
                        setLoading(false);
                        setIsHarmonizing(false);
                        setProgressStep('');
                        setProgressPercent(100);

                        const analysisData = res.data.data || job.result_data;
                        const transcriptionData = res.data.transcription || job.transcription_data || analysisData?.subtitle || null;

                        setResult(analysisData);
                        setTranscription(transcriptionData);
                        setJobId(job.uuid);
                        setHasUnsavedChanges(false);
                        if (analysisData?.melody_notes) {
                            setMelodyNotes(analysisData.melody_notes);
                        }

                        // Seta URL do áudio e salva no cache local para persistir após reload
                        const audioSrc = job.audio_url || `/ferramentas/gerador-cifra/audio/${job.uuid}`;
                        setAudioUrl(audioSrc);
                        try {
                            localStorage.setItem('cifra_active_job_uuid_v2', job.uuid);
                        } catch (e) {}

                        if (onComplete) {
                            onComplete({ data: analysisData, transcription: transcriptionData, job });
                        }
                    } else if (job.status === 'failed') {
                        if (pollingIntervalRef.current) {
                            clearInterval(pollingIntervalRef.current);
                            pollingIntervalRef.current = null;
                        }
                        setLoading(false);
                        setIsHarmonizing(false);
                        setProgressStep('');
                        setProgressPercent(0);

                        const errMsg = job.error_message || 'Ocorreu um erro durante a análise harmônica no worker.';
                        if (onError) {
                            onError(errMsg);
                        } else {
                            Swal.fire({
                                icon: 'error',
                                title: 'Falha no Processamento',
                                text: errMsg,
                                confirmButtonColor: '#ef4444'
                            });
                        }
                    }
                }
            } catch (err) {
                console.error('[CifraJob Polling Error]', err);
            }
        };

        // Primeira checagem após 400ms, em seguida a cada 1800ms
        setTimeout(checkStatus, 400);
        pollingIntervalRef.current = setInterval(checkStatus, 1800);
    };

    // Limpeza de polling ao desmontar o componente
    useEffect(() => {
        return () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
        };
    }, []);

    // Se houver algum job pendente ou em processamento recente na abertura da tela, inicia o polling
    // Caso contrário, restaura o último job ativo visualizado (com áudio) para não perder o estado após reload (F5)
    useEffect(() => {
        const runningJob = (initialRecentJobs || []).find(j => ['pending', 'downloading', 'processing', 'uploading'].includes(j.status));
        if (runningJob) {
            setJobId(runningJob.uuid);
            setActiveJob(runningJob);
            setLoading(true);
            setProgressStep(runningJob.status_message || 'Processando no worker de cifras...');
            setProgressPercent(runningJob.progress || 0);
            pollJob(runningJob.uuid);
            return;
        }

        // Restauração de job pós-reload (F5)
        try {
            const savedJobUuid = localStorage.getItem('cifra_active_job_uuid_v2') || localStorage.getItem('cifra_active_job_uuid');
            let targetJob = null;
            if (savedJobUuid) {
                targetJob = (initialRecentJobs || []).find(j => j.uuid === savedJobUuid);
            }
            if (!targetJob && (initialRecentJobs || []).length > 0) {
                targetJob = (initialRecentJobs || []).find(j => j.status === 'completed' && j.result_data);
            }

            if (targetJob && targetJob.status === 'completed' && targetJob.result_data) {
                handleLoadJob(targetJob, false);
            } else if (savedJobUuid) {
                axios.get(`/ferramentas/gerador-cifra/status/${savedJobUuid}`)
                    .then(res => {
                        const job = res.data?.job || (res.data?.data ? { ...res.data.job, result_data: res.data.data } : null);
                        if (job && job.status === 'completed' && (job.result_data || res.data?.data)) {
                            handleLoadJob({
                                ...job,
                                result_data: job.result_data || res.data.data
                            }, false);
                        }
                    })
                    .catch(() => {
                        localStorage.removeItem('cifra_active_job_uuid_v2');
                        localStorage.removeItem('cifra_active_job_uuid');
                    });
            }
        } catch (e) {}
    }, []);

    // Carrega resultado de um job já processado
    const handleLoadJob = (job, showToast = true) => {
        if (job.status === 'completed' && (job.result_data || job.data)) {
            const resData = job.result_data || job.data;

            // Verifica se há rascunho de emergência mais recente no localStorage
            let draftSections = null;
            try {
                const draftRaw = localStorage.getItem(`cifra_draft_${job.uuid}`);
                if (draftRaw) {
                    const parsedDraft = JSON.parse(draftRaw);
                    const serverTime = job.updated_at ? new Date(job.updated_at).getTime() : 0;
                    const serverSectionsCount = (resData?.chord_sheet?.sections || []).length;
                    const draftLinesCount = (parsedDraft?.sections || []).reduce((acc, s) => acc + (s.lines?.length || 0), 0);
                    // Só restaura se o rascunho local for estritamente mais novo E tiver conteúdo relevante (não vazio/truncado)
                    if (parsedDraft && parsedDraft.sections && parsedDraft.sections.length > 0 && (parsedDraft.time || 0) > serverTime + 2000 && (draftLinesCount > 0 || serverSectionsCount <= 1)) {
                        draftSections = parsedDraft.sections;
                    } else {
                        localStorage.removeItem(`cifra_draft_${job.uuid}`);
                    }
                }
            } catch (e) {}

            setResult(resData);
            setTranscription(job.transcription_data || resData?.subtitle || null);
            setJobId(job.uuid);
            setActiveJob(job);
            if (resData?.melody_notes) {
                setMelodyNotes(resData.melody_notes);
            }
            setTransposeOffset(0);

            if (draftSections) {
                isInternalSaveRef.current = true;
                setEditableSections(draftSections);
                setHasUnsavedChanges(true);
            } else {
                setHasUnsavedChanges(false);
            }

            // Carrega a URL do áudio (streaming web seguro) e persiste a sessão
            const audioSrc = job.audio_url || `/ferramentas/gerador-cifra/audio/${job.uuid}`;
            setAudioUrl(audioSrc);
            try {
                localStorage.setItem('cifra_active_job_uuid_v2', job.uuid);
                localStorage.setItem('cifra_active_job_uuid', job.uuid);
            } catch (e) {}

            if (showToast) {
                Swal.fire({
                    icon: 'info',
                    title: 'Cifra Carregada!',
                    text: `Carregada análise de: ${job.title || 'Música'}`,
                    timer: 1800,
                    showConfirmButton: false
                });
            }
        } else if (['pending', 'downloading', 'processing', 'uploading'].includes(job.status)) {
            setJobId(job.uuid);
            setActiveJob(job);
            setLoading(true);
            setProgressStep(job.status_message || 'Processando no worker...');
            setProgressPercent(job.progress || 0);
            pollJob(job.uuid);
        }
    };

    // Reinicia um job na fila do worker
    const handleRetryJob = async (job) => {
        try {
            setLoading(true);
            setProgressStep('Reiniciando tarefa na fila do worker...');
            const res = await axios.post(`/ferramentas/gerador-cifra/retry/${job.uuid}`);
            if (res.data?.success && res.data.job) {
                const updated = res.data.job;
                setActiveJob(updated);
                setJobsList(prev => prev.map(j => (j.uuid === updated.uuid ? updated : j)));
                setJobId(updated.uuid);
                pollJob(updated.uuid, {
                    onComplete: ({ data }) => {
                        Swal.fire({
                            icon: 'success',
                            title: 'Cifra Gerada com Sucesso!',
                            text: `Música: ${data?.chord_sheet?.title || updated.title || 'Música'}`,
                            timer: 3000,
                            showConfirmButton: false
                        });
                    }
                });
            }
        } catch (err) {
            setLoading(false);
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Reiniciar',
                text: err.response?.data?.message || 'Não foi possível reiniciar a tarefa.'
            });
        }
    };

    // Processa áudio diretamente para conversão e extração de melodia via worker
    const processAudioForMelody = async (file) => {
        if (!file) return;

        const hasCred = await checkToolCredits({
            toolSlug: 'gerador-cifra',
            toolName: 'Gerador de Cifra & Harmonia',
        });
        if (!hasCred) return;

        setAudioFile(file);
        setAudioUrl(URL.createObjectURL(file));
        setLoading(true);
        setProgressStep('Enviando áudio para fila do worker de melodia...');
        setProgressPercent(5);
        setTransposeOffset(0);

        const formData = new FormData();
        formData.append('audio', file);
        formData.append('auto_transcribe', autoTranscribe ? '1' : '0');
        if (subtitleFile) {
            formData.append('subtitle', subtitleFile);
        } else if (subtitleText.trim()) {
            formData.append('subtitle_text', subtitleText.trim());
        }
        formData.append('key', customKey);
        formData.append('mode', mode);
        formData.append('display_mode', displayMode);

        try {
            const response = await axios.post('/ferramentas/gerador-cifra/analyze', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.success && response.data.job_id) {
                const targetJobId = response.data.job_id;
                setJobId(targetJobId);
                if (response.data.job) {
                    setActiveJob(response.data.job);
                    setJobsList(prev => [response.data.job, ...prev.filter(j => j.uuid !== targetJobId)]);
                }
                setProgressStep(response.data.job?.status_message || 'Na fila do worker de cifras...');
                setProgressPercent(10);

                pollJob(targetJobId, {
                    onComplete: ({ data }) => {
                        setActiveTab('melodia');
                        Swal.fire({
                            icon: 'success',
                            title: 'Melodia Extraída com Sucesso!',
                            text: `Foram detectadas ${data?.melody_notes?.length || 0} notas melódicas prontas para edição no Piano Roll!`,
                            timer: 2500,
                            showConfirmButton: false
                        });
                    },
                    onError: (errMsg) => {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro na Conversão',
                            text: errMsg,
                            confirmButtonColor: '#ef4444'
                        });
                    }
                });
            } else {
                throw new Error(response.data.message || 'Falha ao processar áudio.');
            }
        } catch (err) {
            console.error(err);
            setLoading(false);
            setProgressStep('');
            setProgressPercent(0);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Conversão',
                text: err.response?.data?.message || err.message || 'Ocorreu um erro ao converter o áudio para MIDI.',
                confirmButtonColor: '#ef4444'
            });
        }
    };

    // Sincroniza notas da melodia ao carregar resultado
    useEffect(() => {
        if (result?.melody_notes) {
            setMelodyNotes(result.melody_notes);
        }
    }, [result]);

    // Sincroniza seções da cifra editável ao carregar resultado
    useEffect(() => {
        if (isInternalSaveRef.current) {
            isInternalSaveRef.current = false;
            return;
        }

        if (!result?.chord_sheet?.sections || result.chord_sheet.sections.length === 0) {
            if (result?.chord_sheet?.raw_text) {
                const rawLines = result.chord_sheet.raw_text.split('\n');
                const parsedLines = [];
                for (let i = 0; i < rawLines.length; i++) {
                    const l = rawLines[i];
                    if (l.trim().startsWith('[') && l.trim().endsWith(']')) continue;
                    const chordRegex = new RegExp(CHORD_TOKEN_REGEX.source, 'g');
                    const matches = [...l.matchAll(chordRegex)];
                    const isChordLine = matches.length > 0 && l.replace(new RegExp(CHORD_TOKEN_REGEX.source, 'g'), '').trim().length === 0;
                    if (isChordLine) {
                        const nextLine = (i + 1 < rawLines.length && !rawLines[i + 1].trim().startsWith('[')) ? rawLines[i + 1] : '';
                        const chords = matches.map((m, cIdx) => ({
                            id: `ch_raw_${i}_${cIdx}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                            chord: m[0],
                            char_index: m.index || 0,
                            time: null
                        }));
                        parsedLines.push({
                            id: `l_raw_${i}`,
                            lyrics: nextLine,
                            chords: chords
                        });
                        if (nextLine) i++;
                    } else if (l.trim()) {
                        parsedLines.push({
                            id: `l_raw_${i}`,
                            lyrics: l,
                            chords: []
                        });
                    }
                }
                setEditableSections([{
                    id: 'sec_0',
                    section_name: 'Música',
                    chords_only: [],
                    lines: parsedLines
                }]);
                return;
            }
            setEditableSections([]);
            return;
        }

        const secs = result.chord_sheet.sections.map((sec, sIdx) => {
            const secId = `sec_${sIdx}`;
            return {
                id: secId,
                section_name: sec.section_name || '',
                chords_only: sec.chords_only ? [...sec.chords_only] : [],
                lines: (sec.lines || []).map((line, lIdx) => {
                    const lineId = `l_${sIdx}_${lIdx}`;
                    let chords = [];
                    if (line.chords_positioned && line.chords_positioned.length > 0) {
                        chords = line.chords_positioned.map((cp, cIdx) => ({
                            id: `ch_${sIdx}_${lIdx}_${cIdx}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                            chord: cp.chord,
                            char_index: typeof cp.char_index === 'number' ? cp.char_index : 0,
                            time: cp.time || null
                        }));
                    } else if (line.chord_line && line.chord_line.trim()) {
                        const regex = new RegExp(CHORD_TOKEN_REGEX.source, 'g');
                        let m;
                        let cIdx = 0;
                        while ((m = regex.exec(line.chord_line)) !== null) {
                            chords.push({
                                id: `ch_${sIdx}_${lIdx}_${cIdx}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                                chord: m[0],
                                char_index: m.index,
                                time: null
                            });
                            cIdx++;
                        }
                    }
                    return {
                        id: lineId,
                        lyrics: line.lyrics || '',
                        chords: chords
                    };
                })
            };
        });
        setEditableSections(secs);
    }, [result]);

    // Cálculo preciso de largura de caractere monospace baseado no span de medição
    const getCharWidth = () => {
        if (measureSpanRef.current) {
            const w = measureSpanRef.current.getBoundingClientRect().width;
            if (w > 0) return w / 20;
        }
        return fontSize * 0.605;
    };

    // Recompõe o texto bruto (raw_text) da cifra com base nas seções e acordes editados
    const getRebuiltRawText = (sections, offset = 0) => {
        if (!sections || sections.length === 0) return '';
        let out = [];
        sections.forEach(sec => {
            if (sec.section_name && sec.section_name.trim()) {
                out.push(`[${sec.section_name}]`);
            }
            if (sec.chords_only && sec.chords_only.length > 0) {
                out.push(sec.chords_only.map(c => transposeChord(c, offset)).join('   '));
            }
            (sec.lines || []).forEach(l => {
                const chordsList = (l.chords && l.chords.length > 0) ? l.chords : (l.chords_positioned || []);
                if (chordsList && chordsList.length > 0) {
                    const sorted = [...chordsList].sort((a, b) => (a.char_index ?? a.index ?? 0) - (b.char_index ?? b.index ?? 0));
                    let chLine = '';
                    for (const c of sorted) {
                        const tChord = transposeChord(c.chord, offset);
                        const target = Math.max(0, parseInt(c.char_index ?? c.index ?? 0, 10) || 0);
                        if (chLine.length < target) {
                            chLine = chLine.padEnd(target, ' ');
                        } else if (chLine.length >= target && chLine.length > 0) {
                            chLine += ' ';
                        }
                        chLine += tChord;
                    }
                    out.push(chLine);
                }
                out.push(l.lyrics || '');
            });
            out.push('');
        });
        return out.join('\n');
    };

    // Atualiza letra de uma linha
    const handleUpdateLyrics = (lineId, newLyrics) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => prev.map(sec => ({
            ...sec,
            lines: sec.lines.map(l => l.id === lineId ? { ...l, lyrics: newLyrics } : l)
        })));
    };

    // Adiciona novo acorde em uma posição de caractere
    const handleAddChord = (lineId, charIndex, chordName) => {
        if (!chordName || !chordName.trim()) return;
        setHasUnsavedChanges(true);
        const newChord = {
            id: `ch_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            chord: chordName.trim(),
            char_index: Math.max(0, charIndex),
            time: null
        };
        setEditableSections(prev => prev.map(sec => ({
            ...sec,
            lines: sec.lines.map(l => {
                if (l.id === lineId) {
                    const updated = [...l.chords, newChord].sort((a, b) => a.char_index - b.char_index);
                    return { ...l, chords: updated };
                }
                return l;
            })
        })));
    };

    // Atualiza nome ou posição de um acorde
    const handleUpdateChord = (lineId, chordId, newChordName, newCharIndex) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => prev.map(sec => ({
            ...sec,
            lines: sec.lines.map(l => {
                if (l.id === lineId) {
                    const updated = l.chords.map(c => {
                        if (c.id === chordId) {
                            return {
                                ...c,
                                chord: newChordName || c.chord,
                                char_index: typeof newCharIndex === 'number' ? Math.max(0, newCharIndex) : c.char_index
                            };
                        }
                        return c;
                    }).sort((a, b) => a.char_index - b.char_index);
                    return { ...l, chords: updated };
                }
                return l;
            })
        })));
    };

    // Remove acorde da linha
    const handleRemoveChord = (lineId, chordId) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => prev.map(sec => ({
            ...sec,
            lines: sec.lines.map(l => {
                if (l.id === lineId) {
                    return { ...l, chords: l.chords.filter(c => c.id !== chordId) };
                }
                return l;
            })
        })));
    };

    // Move acorde via Drag & Drop (dentro da mesma linha ou entre linhas)
    const handleMoveChord = (sourceLineId, chordId, targetLineId, targetCharIndex) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => {
            let movedChord = null;
            const stripped = prev.map(sec => ({
                ...sec,
                lines: sec.lines.map(l => {
                    if (l.id === sourceLineId) {
                        const found = l.chords.find(c => c.id === chordId);
                        if (found) movedChord = { ...found, char_index: Math.max(0, targetCharIndex) };
                        return { ...l, chords: l.chords.filter(c => c.id !== chordId) };
                    }
                    return l;
                })
            }));
            if (!movedChord) return prev;
            return stripped.map(sec => ({
                ...sec,
                lines: sec.lines.map(l => {
                    if (l.id === targetLineId) {
                        const updated = [...l.chords, movedChord].sort((a, b) => a.char_index - b.char_index);
                        return { ...l, chords: updated };
                    }
                    return l;
                })
            }));
        });
    };

    // Adiciona nova linha abaixo
    const handleAddLineBelow = (secId, currentLineId) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => prev.map(sec => {
            if (sec.id !== secId) return sec;
            const idx = sec.lines.findIndex(l => l.id === currentLineId);
            const newLine = {
                id: `l_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
                lyrics: '',
                chords: []
            };
            const newLines = [...sec.lines];
            if (idx !== -1) {
                newLines.splice(idx + 1, 0, newLine);
            } else {
                newLines.push(newLine);
            }
            return { ...sec, lines: newLines };
        }));
    };

    // Remove linha
    const handleDeleteLine = (secId, lineId) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => prev.map(sec => {
            if (sec.id !== secId) return sec;
            return { ...sec, lines: sec.lines.filter(l => l.id !== lineId) };
        }));
    };

    // Atalho teclado no input da letra: Enter cria linha abaixo
    const handleLyricsKeyDown = (e, secId, lineId) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAddLineBelow(secId, lineId);
        }
    };

    // Remove cabeçalho/marcação de seção (ex: [Introdução], [Solo]) mantendo o conteúdo da seção
    const handleRemoveSectionHeader = (secId) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => {
            const updated = prev.map(sec => {
                if (sec.id !== secId) return sec;
                return { ...sec, section_name: '' };
            });
            return updated.filter(sec => 
                (sec.section_name && sec.section_name.trim()) || 
                (sec.chords_only && sec.chords_only.length > 0) || 
                (sec.lines && sec.lines.length > 0)
            );
        });
    };

    // Inicia edição do nome da seção
    const handleStartEditSectionName = (secId, currentName) => {
        setEditingSectionId(secId);
        setEditingSectionName(currentName || '');
    };

    // Salva novo nome da seção
    const handleSaveSectionName = (secId) => {
        setHasUnsavedChanges(true);
        const trimmed = editingSectionName.trim();
        setEditableSections(prev => prev.map(sec => {
            if (sec.id !== secId) return sec;
            return { ...sec, section_name: trimmed };
        }));
        setEditingSectionId(null);
    };

    // Exclui a seção inteira e seu conteúdo
    const handleDeleteSection = (secId) => {
        Swal.fire({
            title: 'Excluir seção?',
            text: 'Esta ação removerá esta marcação e todas as notas e linhas contidas nela.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar'
        }).then((res) => {
            if (res.isConfirmed) {
                setHasUnsavedChanges(true);
                setEditableSections(prev => prev.filter(sec => sec.id !== secId));
            }
        });
    };

    // Duplica uma seção inteira com suas notas instrumentais, letras e acordes posicionados
    const handleDuplicateSection = (secId) => {
        if (!editableSections || editableSections.length === 0) return;

        const secIndex = editableSections.findIndex(s => s.id === secId);
        if (secIndex === -1) return;

        const originalSec = editableSections[secIndex];
        const newSecId = `sec_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

        // Clona as linhas e acordes garantindo novos IDs únicos para renderização React sem conflito
        const clonedLines = (originalSec.lines || []).map((line, lIdx) => {
            const newLineId = `l_${Date.now()}_${lIdx}_${Math.random().toString(36).substr(2, 5)}`;
            const chordsSource = (line.chords && line.chords.length > 0)
                ? line.chords
                : (line.chords_positioned || []);

            return {
                id: newLineId,
                lyrics: line.lyrics ?? '',
                chords: chordsSource.map((c, cIdx) => ({
                    id: `ch_${Date.now()}_${lIdx}_${cIdx}_${Math.random().toString(36).substr(2, 5)}`,
                    chord: c.chord || c.name || '',
                    char_index: typeof c.char_index === 'number' ? c.char_index : (c.index ?? 0),
                    time: c.time ?? null
                }))
            };
        });

        const duplicatedSec = {
            id: newSecId,
            section_name: originalSec.section_name || 'SEÇÃO',
            chords_only: originalSec.chords_only ? [...originalSec.chords_only] : [],
            lines: clonedLines
        };

        setHasUnsavedChanges(true);
        setEditableSections(prev => {
            const updated = [...prev];
            // Insere a seção duplicada logo após a seção original
            updated.splice(secIndex + 1, 0, duplicatedSec);
            return updated;
        });

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `Seção [${duplicatedSec.section_name}] duplicada com sucesso!`,
            showConfirmButton: false,
            timer: 2000
        });
    };

    // Abre o modal de adicionar nova seção
    const handleOpenAddSectionModal = (target = {}) => {
        setAddSectionTarget({
            afterSecId: target.afterSecId || null,
            position: target.afterSecId ? 'after' : 'end'
        });
        setNewSectionName('REFRÃO');
        setNewSectionType('lyrics');
        setIsAddSectionModalOpen(true);
    };

    // Cria e insere a nova seção na lista de seções da música
    const handleConfirmAddSection = () => {
        const cleanName = (newSectionName || 'NOVA SEÇÃO').trim().toUpperCase().replace(/^\[|\]$/g, '');
        if (!cleanName) return;

        setHasUnsavedChanges(true);
        const newSecId = `sec_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const currentKey = displayedKey !== '-' ? displayedKey : (result?.music?.key || 'C');

        const newSec = {
            id: newSecId,
            section_name: cleanName,
            chords_only: newSectionType === 'instrumental' ? [currentKey] : [],
            lines: newSectionType === 'lyrics' ? [
                {
                    id: `l_${Date.now()}_0`,
                    lyrics: '',
                    chords: []
                }
            ] : []
        };

        setEditableSections(prev => {
            if (!prev || prev.length === 0) {
                return [newSec];
            }
            if (addSectionTarget.position === 'start') {
                return [newSec, ...prev];
            }
            if (addSectionTarget.position === 'after' && addSectionTarget.afterSecId) {
                const idx = prev.findIndex(s => s.id === addSectionTarget.afterSecId);
                if (idx !== -1) {
                    const copy = [...prev];
                    copy.splice(idx + 1, 0, newSec);
                    return copy;
                }
            }
            return [...prev, newSec];
        });

        setIsAddSectionModalOpen(false);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `Seção [${cleanName}] adicionada!`,
            showConfirmButton: false,
            timer: 2000
        });
    };

    // Converte editableSections em sequência linear de unidades (seções e cifras/linhas)
    const sectionsToUnits = (sections) => {
        if (!sections || sections.length === 0) return [];
        const units = [];
        sections.forEach((sec) => {
            const hasChordsOnly = !!(sec.chords_only && sec.chords_only.length > 0);
            const hasLines = !!(sec.lines && sec.lines.length > 0);
            const hasName = !!(sec.section_name && sec.section_name.trim() !== '');

            // Adiciona unidade de seção se tiver nome, notas instrumentais ou se for uma seção sem linhas
            if (hasName || hasChordsOnly || (!hasLines && !hasChordsOnly)) {
                units.push({
                    type: 'section_unit',
                    secId: sec.id,
                    sec: { ...sec }
                });
            }

            // Adiciona cada linha de letra/cifra como uma unidade independente da música
            if (hasLines) {
                sec.lines.forEach((line) => {
                    units.push({
                        type: 'line_unit',
                        lineId: line.id,
                        line: { ...line },
                        parentSecId: sec.id
                    });
                });
            }
        });
        return units;
    };

    // Reconstrói editableSections a partir da sequência linear de unidades (preservando todas as cifras e posições)
    const unitsToSections = (units) => {
        if (!units || units.length === 0) return [];
        const newSections = [];
        let currentSec = null;

        units.forEach((u) => {
            if (u.type === 'section_unit') {
                currentSec = {
                    id: u.sec.id,
                    section_name: u.sec.section_name || '',
                    chords_only: u.sec.chords_only ? [...u.sec.chords_only] : [],
                    lines: []
                };
                newSections.push(currentSec);
            } else if (u.type === 'line_unit') {
                if (!currentSec) {
                    currentSec = {
                        id: `sec_top_${Date.now()}`,
                        section_name: '',
                        chords_only: [],
                        lines: []
                    };
                    newSections.push(currentSec);
                }
                currentSec.lines.push(u.line);
            }
        });

        return newSections;
    };

    // Lista de todas as linhas de cifras da música para seleção direta
    const songLinesList = useMemo(() => {
        if (!editableSections) return [];
        const lines = [];
        editableSections.forEach((sec) => {
            (sec.lines || []).forEach((l) => {
                lines.push(l);
            });
        });
        return lines;
    }, [editableSections]);

    // Abre modal para mover seção
    const handleOpenMoveSectionModal = (secId, title) => {
        const units = sectionsToUnits(editableSections);
        const unitIdx = units.findIndex(u => u.type === 'section_unit' && u.secId === secId);
        const firstLine = songLinesList.length > 0 ? songLinesList[0].id : '';
        const otherSections = editableSections.filter(s => s.id !== secId && (s.section_name || s.chords_only?.length > 0));
        const defaultRelative = otherSections.length > 0 ? otherSections[0].id : '';

        setMoveModalData({
            secId,
            title: title || 'SEÇÃO',
            unitIndex: unitIdx !== -1 ? unitIdx : 0,
            totalUnits: units.length,
            targetMode: unitIdx === 0 ? 'step_down' : 'step_up',
            targetLineId: firstLine,
            targetSecId: defaultRelative
        });
        setIsMoveSectionModalOpen(true);
    };

    // Move seção avançando acima das cifras, de cifra em cifra
    const handleMoveSectionByCifra = (secId, direction) => {
        setEditableSections((prev) => {
            const units = sectionsToUnits(prev);
            const unitIdx = units.findIndex((u) => u.type === 'section_unit' && u.secId === secId);
            if (unitIdx === -1) return prev;

            const targetIdx = direction === 'up' ? unitIdx - 1 : unitIdx + 1;
            if (targetIdx < 0 || targetIdx >= units.length) return prev;

            const [moved] = units.splice(unitIdx, 1);
            units.splice(targetIdx, 0, moved);

            const newSections = unitsToSections(units);
            setHasUnsavedChanges(true);
            return newSections;
        });

        const movedName = editableSections.find((s) => s.id === secId)?.section_name || 'Seção';
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `[${movedName}] avançou 1 cifra ${direction === 'up' ? 'para cima' : 'para baixo'}!`,
            showConfirmButton: false,
            timer: 1500
        });
    };

    // Posiciona seção acima de uma linha/cifra específica via Drop
    const handleDropSectionAboveLine = (fromSecId, targetLineId) => {
        if (!fromSecId || !targetLineId) {
            setDraggingSectionId(null);
            setDragOverSectionId(null);
            setDragOverLineId(null);
            return;
        }

        setEditableSections((prev) => {
            const units = sectionsToUnits(prev);
            const fromIdx = units.findIndex((u) => u.type === 'section_unit' && u.secId === fromSecId);
            const toIdx = units.findIndex((u) => u.type === 'line_unit' && u.lineId === targetLineId);
            if (fromIdx === -1 || toIdx === -1) return prev;

            const [moved] = units.splice(fromIdx, 1);
            units.splice(toIdx, 0, moved);

            const newSections = unitsToSections(units);
            setHasUnsavedChanges(true);
            return newSections;
        });

        setDraggingSectionId(null);
        setDragOverSectionId(null);
        setDragOverLineId(null);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Seção posicionada acima da cifra!',
            showConfirmButton: false,
            timer: 1500
        });
    };

    // Reordenação de seção via Drag & Drop sobre outra seção
    const handleSectionDrop = (fromSecId, toSecId) => {
        if (!fromSecId || !toSecId || fromSecId === toSecId) {
            setDraggingSectionId(null);
            setDragOverSectionId(null);
            setDragOverLineId(null);
            return;
        }

        setEditableSections((prev) => {
            const units = sectionsToUnits(prev);
            const fromIdx = units.findIndex((u) => u.type === 'section_unit' && u.secId === fromSecId);
            const toIdx = units.findIndex((u) => u.type === 'section_unit' && u.secId === toSecId);
            if (fromIdx === -1 || toIdx === -1) return prev;

            const [moved] = units.splice(fromIdx, 1);
            units.splice(toIdx, 0, moved);

            const newSections = unitsToSections(units);
            setHasUnsavedChanges(true);
            return newSections;
        });

        setDraggingSectionId(null);
        setDragOverSectionId(null);
        setDragOverLineId(null);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Seção movida com sucesso!',
            showConfirmButton: false,
            timer: 1500
        });
    };

    // Confirma movimento da seção no modal de reposicionamento
    const handleConfirmMoveSection = () => {
        const { secId, title, targetMode, targetLineId, targetSecId } = moveModalData;
        if (!secId) return;

        setEditableSections((prev) => {
            const units = sectionsToUnits(prev);
            const fromIdx = units.findIndex((u) => u.type === 'section_unit' && u.secId === secId);
            if (fromIdx === -1) return prev;

            const [moved] = units.splice(fromIdx, 1);

            if (targetMode === 'start') {
                units.unshift(moved);
            } else if (targetMode === 'end') {
                units.push(moved);
            } else if (targetMode === 'step_up') {
                const targetIdx = Math.max(0, fromIdx - 1);
                units.splice(targetIdx, 0, moved);
            } else if (targetMode === 'step_down') {
                const targetIdx = Math.min(units.length, fromIdx + 1);
                units.splice(targetIdx, 0, moved);
            } else if (targetMode === 'above_line' && targetLineId) {
                const lineIdx = units.findIndex((u) => u.type === 'line_unit' && u.lineId === targetLineId);
                if (lineIdx !== -1) {
                    units.splice(lineIdx, 0, moved);
                } else {
                    units.push(moved);
                }
            } else if (targetMode === 'before' && targetSecId) {
                const secIdx = units.findIndex((u) => u.type === 'section_unit' && u.secId === targetSecId);
                if (secIdx !== -1) {
                    units.splice(secIdx, 0, moved);
                } else {
                    units.push(moved);
                }
            } else if (targetMode === 'after' && targetSecId) {
                const secIdx = units.findIndex((u) => u.type === 'section_unit' && u.secId === targetSecId);
                if (secIdx !== -1) {
                    units.splice(secIdx + 1, 0, moved);
                } else {
                    units.push(moved);
                }
            } else {
                units.push(moved);
            }

            const newSections = unitsToSections(units);
            setHasUnsavedChanges(true);
            return newSections;
        });

        setIsMoveSectionModalOpen(false);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `Seção [${title}] reposicionada!`,
            showConfirmButton: false,
            timer: 2000
        });
    };

    // Pré-visualização dinâmica das unidades no modal de mover
    const movePreviewUnits = useMemo(() => {
        if (!isMoveSectionModalOpen || !moveModalData.secId || !editableSections) return [];
        const secId = moveModalData.secId;
        const units = sectionsToUnits(editableSections);
        const fromIdx = units.findIndex((u) => u.type === 'section_unit' && u.secId === secId);
        if (fromIdx === -1) return units;

        const copy = [...units];
        const [moved] = copy.splice(fromIdx, 1);

        if (moveModalData.targetMode === 'start') {
            copy.unshift(moved);
        } else if (moveModalData.targetMode === 'end') {
            copy.push(moved);
        } else if (moveModalData.targetMode === 'step_up') {
            const targetIdx = Math.max(0, fromIdx - 1);
            copy.splice(targetIdx, 0, moved);
        } else if (moveModalData.targetMode === 'step_down') {
            const targetIdx = Math.min(copy.length, fromIdx + 1);
            copy.splice(targetIdx, 0, moved);
        } else if (moveModalData.targetMode === 'above_line' && moveModalData.targetLineId) {
            const lineIdx = copy.findIndex((u) => u.type === 'line_unit' && u.lineId === moveModalData.targetLineId);
            if (lineIdx !== -1) copy.splice(lineIdx, 0, moved);
            else copy.push(moved);
        } else if (moveModalData.targetMode === 'before' && moveModalData.targetSecId) {
            const secIdx = copy.findIndex((u) => u.type === 'section_unit' && u.secId === moveModalData.targetSecId);
            if (secIdx !== -1) copy.splice(secIdx, 0, moved);
            else copy.push(moved);
        } else if (moveModalData.targetMode === 'after' && moveModalData.targetSecId) {
            const secIdx = copy.findIndex((u) => u.type === 'section_unit' && u.secId === moveModalData.targetSecId);
            if (secIdx !== -1) copy.splice(secIdx + 1, 0, moved);
            else copy.push(moved);
        } else {
            copy.push(moved);
        }
        return copy;
    }, [isMoveSectionModalOpen, moveModalData, editableSections]);

    // Remove um acorde específico da área instrumental (chords_only)
    const handleRemoveChordsOnlyChord = (secId, chordIdx) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => {
            const updated = prev.map(sec => {
                if (sec.id !== secId) return sec;
                const newChords = (sec.chords_only || []).filter((_, i) => i !== chordIdx);
                return { ...sec, chords_only: newChords };
            });
            return updated.filter(sec => 
                (sec.section_name && sec.section_name.trim()) || 
                (sec.chords_only && sec.chords_only.length > 0) || 
                (sec.lines && sec.lines.length > 0)
            );
        });
    };

    // Adiciona um acorde à área instrumental (chords_only)
    const handleAddChordsOnlyChord = (secId, chordName) => {
        if (!chordName || !chordName.trim()) return;
        setHasUnsavedChanges(true);
        setEditableSections(prev => prev.map(sec => {
            if (sec.id !== secId) return sec;
            return {
                ...sec,
                chords_only: [...(sec.chords_only || []), chordName.trim()]
            };
        }));
    };

    // Atualiza um acorde na área instrumental (chords_only)
    const handleUpdateChordsOnlyChord = (secId, chordIdx, newChordName) => {
        if (!newChordName || !newChordName.trim()) return;
        setHasUnsavedChanges(true);
        setEditableSections(prev => prev.map(sec => {
            if (sec.id !== secId) return sec;
            const newChords = [...(sec.chords_only || [])];
            newChords[chordIdx] = newChordName.trim();
            return { ...sec, chords_only: newChords };
        }));
    };

    // Limpa todas as notas da área instrumental (chords_only)
    const handleClearChordsOnly = (secId) => {
        setHasUnsavedChanges(true);
        setEditableSections(prev => {
            const updated = prev.map(sec => {
                if (sec.id !== secId) return sec;
                return { ...sec, chords_only: [] };
            });
            return updated.filter(sec => 
                (sec.section_name && sec.section_name.trim()) || 
                (sec.chords_only && sec.chords_only.length > 0) || 
                (sec.lines && sec.lines.length > 0)
            );
        });
    };

    // Interações do Track de Cifras
    const handleTrackMouseMove = (e, lineId) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const charWidth = getCharWidth();
        const charIdx = Math.max(0, Math.floor(clickX / charWidth));
        setHoverGhost({ lineId, charIndex: charIdx });
    };

    const handleTrackClick = (e, lineId) => {
        // Ignora clique se estiver arrastando ou se acabou de soltar um acorde arrastado
        if (isDraggingChordRef.current || justFinishedDragRef.current || draggingChord) {
            return;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const charWidth = getCharWidth();
        const charIdx = Math.max(0, Math.floor(clickX / charWidth));
        setMiniConfig({
            isOpen: true,
            isNew: true,
            lineId: lineId,
            chordId: null,
            charIndex: charIdx,
            chordName: 'C',
            instrument: selectedInstrument
        });
        chordAudio.playChord('C', 1.5, selectedInstrument);
    };

    const handleChordClick = (lineId, ch) => {
        // Ignora clique se estiver arrastando ou se acabou de soltar um acorde arrastado
        if (isDraggingChordRef.current || justFinishedDragRef.current || draggingChord) {
            return;
        }
        setMiniConfig({
            isOpen: true,
            isNew: false,
            lineId: lineId,
            chordId: ch.id,
            charIndex: ch.char_index,
            chordName: ch.chord,
            instrument: selectedInstrument
        });
        chordAudio.playChord(ch.chord, 1.5, selectedInstrument);
    };

    const handleChordDragStart = (e, lineId, ch) => {
        isDraggingChordRef.current = true;
        justFinishedDragRef.current = true;
        setHoverGhost(null);
        setDraggingChord({ lineId, chordId: ch.id, chord: ch.chord });
        try {
            e.dataTransfer.setData('text/plain', JSON.stringify({ lineId, chordId: ch.id, chord: ch.chord }));
        } catch (err) {
            e.dataTransfer.setData('text/plain', ch.id);
        }
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleChordDragEnd = () => {
        isDraggingChordRef.current = false;
        setDraggingChord(null);
        setDragDropTarget(null);
        setTimeout(() => {
            justFinishedDragRef.current = false;
        }, 300);
    };

    // Abre menu de contexto no clique com botão direito sobre o acorde
    const handleChordContextMenu = (e, lineId, ch) => {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({
            x: e.clientX,
            y: e.clientY,
            lineId,
            chord: ch
        });
    };

    // Atalhos Globais: Escape (fecha menus) e Barra de Espaço (Pausar / Reproduzir áudio)
    useEffect(() => {
        const handleGlobalClick = () => setContextMenu(null);
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setContextMenu(null);
                return;
            }

            // Atalho de Teclado: Ctrl+S / Cmd+S para Salvar Alterações imediatamente
            if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
                e.preventDefault();
                if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
                handleSaveCifra({ silent: false });
                return;
            }

            // Atalho de Teclado: Barra de Espaço para Pausar / Reproduzir áudio
            if (e.code === 'Space' || e.key === ' ') {
                const activeEl = document.activeElement;
                const tag = activeEl?.tagName?.toLowerCase();
                const isInputEditable = activeEl?.isContentEditable || tag === 'input' || tag === 'textarea' || tag === 'select';

                // Se o usuário estiver digitando em campo de texto ou preenchendo modal, não intercepta o espaço
                if (isInputEditable) return;
                if (document.querySelector('.swal2-container')) return;

                if (audioRef.current && audioUrl) {
                    e.preventDefault();
                    if (!audioRef.current.paused) {
                        audioRef.current.pause();
                    } else {
                        audioRef.current.play().catch(err => console.warn('Play via atalho de espaço error:', err));
                    }
                }
            }
        };

        window.addEventListener('click', handleGlobalClick);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('click', handleGlobalClick);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [audioUrl]);

    const handleTrackDragOver = (e, lineId) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const charWidth = getCharWidth();
        const charIdx = Math.max(0, Math.floor(clickX / charWidth));
        setDragDropTarget({ lineId, charIndex: charIdx });
    };

    const handleTrackDrop = (e, lineId) => {
        e.preventDefault();
        e.stopPropagation();
        
        let dragData = draggingChord;
        if (!dragData) {
            try {
                const raw = e.dataTransfer.getData('text/plain');
                if (raw) dragData = JSON.parse(raw);
            } catch (err) {}
        }

        if (dragData && dragData.chordId) {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const charWidth = getCharWidth();
            const charIdx = Math.max(0, Math.floor(clickX / charWidth));
            handleMoveChord(dragData.lineId, dragData.chordId, lineId, charIdx);
        }

        isDraggingChordRef.current = false;
        setDraggingChord(null);
        setDragDropTarget(null);
        justFinishedDragRef.current = true;
        setTimeout(() => {
            justFinishedDragRef.current = false;
        }, 300);
    };

    // Toggle Preview de Áudio para músicas do catálogo
    const handleToggleCatalogPreview = (track) => {
        if (!track?.audio_url) return;
        if (previewAudioTrackId === track.id) {
            if (previewAudioRef.current) {
                previewAudioRef.current.pause();
            }
            setPreviewAudioTrackId(null);
        } else {
            if (previewAudioRef.current) {
                previewAudioRef.current.src = track.audio_url;
                previewAudioRef.current.play().catch(e => console.error(e));
            }
            setPreviewAudioTrackId(track.id);
        }
    };

    // Pré-carrega os Soundfonts de estúdio (Violão, Piano, Guitarra/Ukulele)
    useEffect(() => {
        chordAudio.getInstrument('acoustic_guitar_nylon');
        chordAudio.getInstrument('acoustic_grand_piano');
        chordAudio.getInstrument('acoustic_guitar_steel');
    }, []);

    // Limpa timeouts ao desmontar
    useEffect(() => {
        return () => {
            melodyPlayTimeoutRef.current.forEach(clearTimeout);
        };
    }, []);

    // Atualiza nota específica da melodia
    const handleMelodyNoteChange = (id, field, value) => {
        setMelodyNotes(prev => prev.map(n => {
            if (n.id === id) {
                const updated = { ...n, [field]: value };
                if (field === 'pitch') {
                    const opt = CHROMATIC_NOTE_OPTIONS.find(o => o.pitch === parseInt(value));
                    if (opt) {
                        updated.note_name = opt.name;
                    }
                }
                return updated;
            }
            return n;
        }));
    };

    // Toca uma única nota com feedback visual
    const handlePlaySingleMelodyNote = (note) => {
        setPlayingNoteId(note.id);
        const dur = Math.max(0.2, (note.end - note.start) || 0.4);
        chordAudio.playSingleNote(note.pitch, dur, selectedInstrument);
        setTimeout(() => {
            setPlayingNoteId(prev => prev === note.id ? null : prev);
        }, dur * 1000);
    };

    // Toca a melodia inteira em sequência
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

        const sorted = [...melodyNotes].sort((a, b) => a.start - b.start);
        const baseTime = sorted[0].start;

        sorted.forEach((n, idx) => {
            const delay = Math.max(0, (n.start - baseTime) * 1000);
            const dur = Math.max(0.15, n.end - n.start);

            const t = setTimeout(() => {
                setPlayingNoteId(n.id);
                chordAudio.playSingleNote(n.pitch, dur, selectedInstrument);
            }, delay);
            melodyPlayTimeoutRef.current.push(t);

            const tStop = setTimeout(() => {
                if (idx === sorted.length - 1) {
                    setIsMelodyPlaying(false);
                    setPlayingNoteId(null);
                }
            }, delay + dur * 1000);
            melodyPlayTimeoutRef.current.push(tStop);
        });
    };

    // Adiciona nova nota à melodia
    const handleAddMelodyNote = () => {
        const last = melodyNotes.length > 0 ? melodyNotes[melodyNotes.length - 1] : null;
        const newStart = last ? roundTo2(last.end + 0.1) : 0.0;
        const newEnd = roundTo2(newStart + 0.4);
        const defaultPitch = 57; // A3
        const newNote = {
            id: Date.now(),
            start: newStart,
            end: newEnd,
            pitch: defaultPitch,
            note_name: 'A3',
            word: ''
        };
        setMelodyNotes(prev => [...prev, newNote]);
    };

    // Remove nota da melodia
    const handleDeleteMelodyNote = (id) => {
        setMelodyNotes(prev => prev.filter(n => n.id !== id));
    };

    // Harmoniza melodia via backend e fila do worker
    const handleHarmonizeMelody = async () => {
        if (!jobId) {
            Swal.fire({
                icon: 'warning',
                title: 'Nenhuma Análise Ativa',
                text: 'Processe um áudio primeiro antes de gerar a harmonia.',
                confirmButtonColor: '#4f46e5'
            });
            return;
        }

        if (!melodyNotes || melodyNotes.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Melodia Vazia',
                text: 'Adicione ou configure notas melódicas antes de gerar a harmonia.',
                confirmButtonColor: '#4f46e5'
            });
            return;
        }

        setIsHarmonizing(true);
        setLoading(true);
        setProgressStep('Enviando notas para harmonização no worker...');
        setProgressPercent(10);

        try {
            const payload = {
                job_id: jobId,
                melody_notes: melodyNotes,
                key: result?.music?.key || customKey,
                bpm: result?.music?.bpm,
                mode: result?.music?.mode || mode,
                display_mode: displayMode
            };

            const response = await axios.post('/ferramentas/gerador-cifra/harmonize', payload);

            if (response.data.success && response.data.job_id) {
                const targetJobId = response.data.job_id;
                if (response.data.job) {
                    setActiveJob(response.data.job);
                    setJobsList(prev => prev.map(j => j.uuid === targetJobId ? response.data.job : j));
                }
                setProgressStep('Harmonizando melodia no worker...');
                setProgressPercent(20);

                pollJob(targetJobId, {
                    onComplete: ({ data }) => {
                        setActiveTab('cifra');
                        Swal.fire({
                            icon: 'success',
                            title: 'Harmonia Gerada com Sucesso!',
                            text: `A progressão de acordes foi calculada com base nas ${melodyNotes.length} notas melódicas!`,
                            timer: 2500,
                            showConfirmButton: false
                        });
                    },
                    onError: (errMsg) => {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro na Harmonização',
                            text: errMsg,
                            confirmButtonColor: '#ef4444'
                        });
                    }
                });
            } else {
                throw new Error(response.data.message || 'Falha ao harmonizar.');
            }
        } catch (err) {
            console.error(err);
            setIsHarmonizing(false);
            setLoading(false);
            setProgressStep('');
            setProgressPercent(0);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Harmonização',
                text: err.response?.data?.message || err.message || 'Ocorreu um erro ao harmonizar a melodia.',
                confirmButtonColor: '#ef4444'
            });
        }
    };

    const formatTime = (seconds) => {
        if (seconds === undefined || seconds === null) return '00:00.0';
        const m = Math.floor(seconds / 60);
        const s = (seconds % 60).toFixed(1);
        return `${m.toString().padStart(2, '0')}:${s.padStart(4, '0')}`;
    };

    const processAudioFile = (file) => {
        if (!file) return;
        const validExtensions = ['.mp3', '.wav', '.flac', '.m4a', '.ogg', '.aac', '.wma', '.mp4'];
        const fileName = (file.name || '').toLowerCase();
        const isValid = (file.type && file.type.startsWith('audio/')) || validExtensions.some(ext => fileName.endsWith(ext));
        if (!isValid) {
            Swal.fire({
                icon: 'warning',
                title: 'Formato não suportado',
                text: 'Por favor, selecione um arquivo de áudio válido (MP3, WAV, FLAC, M4A, OGG).',
                confirmButtonColor: '#4f3af6'
            });
            return;
        }
        setAudioFile(file);
        setAudioUrl(URL.createObjectURL(file));
    };

    const handleAudioDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsAudioDragging(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) {
            processAudioFile(file);
        }
    };

    const processSubtitleFile = (file) => {
        if (!file) return;
        const validExtensions = ['.srt', '.vtt', '.json', '.txt'];
        const fileName = (file.name || '').toLowerCase();
        const isValid = validExtensions.some(ext => fileName.endsWith(ext)) || (file.type && (file.type.includes('text') || file.type.includes('json')));
        if (!isValid) {
            Swal.fire({
                icon: 'warning',
                title: 'Formato não suportado',
                text: 'Por favor, selecione um arquivo de legenda válido (.srt, .vtt, .json, .txt).',
                confirmButtonColor: '#4f3af6'
            });
            return;
        }
        setSubtitleFile(file);
    };

    const handleSubtitleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsSubtitleDragging(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) {
            processSubtitleFile(file);
        }
    };

    const handleAudioChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            processAudioFile(file);
        }
    };

    const handleSubtitleChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            processSubtitleFile(file);
        }
    };

    // Sincronização do Áudio com Acordes e Sintetizador MIDI (Acorde por Acorde)
    const handleTimeUpdate = () => {
        if (!audioRef.current || !result?.chords) return;
        const cur = audioRef.current.currentTime;
        setCurrentTime(cur);

        const chords = result.chords;
        const idx = chords.findIndex(c => cur >= c.start && cur < c.end);
        if (idx !== -1 && idx !== lastPlayedChordIdx.current) {
            lastPlayedChordIdx.current = idx;
            const rawChord = chords[idx].normalized_chord;
            const transposed = transposeChord(rawChord, transposeOffset);
            setActiveChordName(transposed);

            // Se harmonia sintetizada estiver ativa, reproduz o acorde individualmente
            if (midiSyncEnabled && rawChord !== 'N.C.') {
                chordAudio.playChord(transposed, Math.min(2.0, chords[idx].duration || 1.4), selectedInstrument);
            }
        } else if (idx === -1) {
            setActiveChordName(null);
        }
    };

    // Handlers de sincronização do ciclo de vida do áudio (Play / Pause / Seek / End) com o Metrônomo
    const handleAudioPlay = () => {
        setIsAudioPlaying(true);
        if (!audioRef.current) return;

        // Conecta e resume o motor de pitch shifting (SoundTouch WSOLA) com o áudio do player
        try {
            audioPitchEngine.connect(audioRef.current);
            audioPitchEngine.resume();
            audioPitchEngine.setPitch(audioPitchShift);
        } catch (e) {
            console.warn('[AudioPitchEngine] Falha ao conectar/resumir pitch engine no play:', e);
        }

        getMetronomeCtx();
        const cur = audioRef.current.currentTime;
        const bpm = Math.max(30, Math.round(result?.music?.bpm || 120));
        const beatDuration = 60 / bpm;
        const timeSig = result?.music?.time_signature || '4/4';
        const beatsPerBar = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));
        const offset = Math.max(0, beatOffset || 0);

        if (cur < offset) {
            // Áudio ainda no silêncio pré-música; aguarda atingir o tempo 1 da música
            lastMetronomeBeatRef.current = -1;
        } else {
            const effectiveCur = cur - offset;
            const b = Math.floor(effectiveCur / beatDuration);
            const timeIntoBeat = effectiveCur - (b * beatDuration);
            const beatInBar = (((startBeat - 1) + b) % beatsPerBar) + 1;
            setCurrentBeatInBar(beatInBar);

            // Se o áudio deu play bem no início da batida
            const beatThreshold = Math.max(0.08, beatDuration * 0.35);
            if (timeIntoBeat <= beatThreshold && b >= 0) {
                lastMetronomeBeatRef.current = b;
                if (metronomeActive) {
                    playMetronomeClick(beatInBar === 1);
                }
            } else {
                lastMetronomeBeatRef.current = b;
            }
        }
    };

    const handleAudioPause = () => {
        setIsAudioPlaying(false);
        if (audioRef.current) {
            const cur = audioRef.current.currentTime;
            const bpm = Math.max(30, Math.round(result?.music?.bpm || 120));
            const beatDuration = 60 / bpm;
            const offset = Math.max(0, beatOffset || 0);
            if (cur < offset) {
                lastMetronomeBeatRef.current = -1;
            } else {
                const effectiveCur = cur - offset;
                lastMetronomeBeatRef.current = Math.floor(effectiveCur / beatDuration);
            }
        }
    };

    const handleAudioSeeked = () => {
        if (!audioRef.current) return;
        const cur = audioRef.current.currentTime;
        const bpm = Math.max(30, Math.round(result?.music?.bpm || 120));
        const beatDuration = 60 / bpm;
        const timeSig = result?.music?.time_signature || '4/4';
        const beatsPerBar = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));
        const offset = Math.max(0, beatOffset || 0);

        if (cur < offset) {
            lastMetronomeBeatRef.current = -1;
        } else {
            const effectiveCur = cur - offset;
            const b = Math.floor(effectiveCur / beatDuration);
            const timeIntoBeat = effectiveCur - (b * beatDuration);
            const beatInBar = (((startBeat - 1) + b) % beatsPerBar) + 1;
            setCurrentBeatInBar(beatInBar);

            const beatThreshold = Math.max(0.08, beatDuration * 0.35);
            if (timeIntoBeat <= beatThreshold && !audioRef.current.paused && b >= 0) {
                lastMetronomeBeatRef.current = b;
                if (metronomeActive) {
                    playMetronomeClick(beatInBar === 1);
                }
            } else {
                lastMetronomeBeatRef.current = b;
            }
        }
    };

    const handleAudioEnded = () => {
        setIsAudioPlaying(false);
        lastMetronomeBeatRef.current = -1;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (sourceMode === 'upload' && !audioFile) {
            Swal.fire({
                icon: 'warning',
                title: 'Áudio Obrigatório',
                text: 'Por favor, selecione um arquivo de áudio para realizar a análise harmônica.',
                confirmButtonColor: '#4f46e5'
            });
            return;
        }
        if (sourceMode === 'catalog' && !selectedTrackId) {
            Swal.fire({
                icon: 'warning',
                title: 'Música Obrigatória',
                text: 'Por favor, selecione uma música cadastrada da lista para realizar a análise harmônica.',
                confirmButtonColor: '#4f46e5'
            });
            return;
        }

        const hasCred = await checkToolCredits({
            toolSlug: 'gerador-cifra',
            toolName: 'Gerador de Cifra & Harmonia',
        });
        if (!hasCred) return;

        setLoading(true);
        setProgressStep(sourceMode === 'catalog' ? 'Carregando música e preparando fila do worker...' : 'Enviando arquivo para a fila do worker...');
        setProgressPercent(5);
        setResult(null);
        setTranscription(null);
        setTransposeOffset(0);

        const formData = new FormData();
        if (sourceMode === 'catalog') {
            formData.append('track_id', selectedTrackId);
        } else {
            formData.append('audio', audioFile);
        }
        formData.append('auto_transcribe', autoTranscribe ? '1' : '0');
        if (subtitleFile) {
            formData.append('subtitle', subtitleFile);
        } else if (subtitleText.trim()) {
            formData.append('subtitle_text', subtitleText.trim());
        }
        formData.append('key', customKey);
        formData.append('mode', mode);
        formData.append('display_mode', displayMode);

        try {
            const response = await axios.post('/ferramentas/gerador-cifra/analyze', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.success && response.data.job_id) {
                const targetJobId = response.data.job_id;
                setJobId(targetJobId);
                if (response.data.job) {
                    setActiveJob(response.data.job);
                    setJobsList(prev => [response.data.job, ...prev.filter(j => j.uuid !== targetJobId)]);
                }
                setProgressStep(response.data.job?.status_message || 'Na fila. Aguardando worker...');
                setProgressPercent(10);

                pollJob(targetJobId, {
                    onComplete: ({ data, job }) => {
                        Swal.fire({
                            icon: 'success',
                            title: 'Cifra Gerada com Sucesso!',
                            text: `Música: ${data?.chord_sheet?.title || job?.title || 'Música'} | Tom: ${data?.music?.key || '-'} | BPM: ${Math.round(data?.music?.bpm || 120)}`,
                            timer: 2500,
                            showConfirmButton: false
                        });
                    },
                    onError: (errMsg) => {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro no Processamento',
                            text: errMsg,
                            confirmButtonColor: '#ef4444'
                        });
                    }
                });
            } else {
                throw new Error(response.data.message || 'Falha ao iniciar processamento.');
            }
        } catch (err) {
            console.error(err);
            setLoading(false);
            setProgressStep('');
            setProgressPercent(0);
            Swal.fire({
                icon: 'error',
                title: 'Erro no Envio',
                text: err.response?.data?.message || err.message || 'Ocorreu um erro ao comunicar com a plataforma.',
                confirmButtonColor: '#ef4444'
            });
        }
    };

    const handleCopy = () => {
        const textToCopy = getRebuiltRawText(editableSections, transposeOffset) || (
            transposeOffset === 0 
                ? result?.chord_sheet?.raw_text 
                : transposeText(result?.chord_sheet?.raw_text || '', transposeOffset)
        );
        if (!textToCopy) return;
        navigator.clipboard.writeText(textToCopy);
        Swal.fire({
            icon: 'success',
            title: 'Copiado!',
            text: 'Cifra copiada para a área de transferência.',
            timer: 1500,
            showConfirmButton: false
        });
    };

    const handleDownload = async (format) => {
        setShowMidiMenu(false);
        const currentTrack = userMusics.find(m => m.id === selectedTrackId);
        const resolvedTitle = result?.music?.title || result?.title || currentTrack?.title || activeJob?.title || (audioFile ? audioFile.name.replace(/\.[^/.]+$/, "") : null) || 'Cifra';
        const effectiveTrackId = selectedTrackId || activeJob?.track_id || result?.track_id || result?.music?.id || currentTrack?.id;
        const titleSafe = resolvedTitle.toLowerCase().replace(/[^a-z0-9_-]/g, '_');

        if (format === 'txt') {
            const raw = getRebuiltRawText(editableSections, transposeOffset);
            const header = `TÍTULO: ${resolvedTitle}\nTOM: ${displayedKey}\nBPM: ${result?.music?.tempo || result?.music?.bpm || '-'}\n\n`;
            const blob = new Blob([header + raw], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${titleSafe}_cifra.txt`;
            a.click();
            URL.revokeObjectURL(url);
            return;
        }

        if (format === 'md') {
            let mdLines = [
                `# ${resolvedTitle}`,
                `**Tom:** ${displayedKey} | **BPM:** ${result?.music?.tempo || result?.music?.bpm || '-'}`,
                ''
            ];
            editableSections.forEach(sec => {
                if (sec.section_name && sec.section_name.trim()) {
                    mdLines.push(`### [${sec.section_name}]`);
                    mdLines.push('');
                }
                if (sec.chords_only && sec.chords_only.length > 0) {
                    mdLines.push('```text');
                    mdLines.push(sec.chords_only.map(c => transposeChord(c, transposeOffset)).join('        '));
                    mdLines.push('```');
                    mdLines.push('');
                }
                if (sec.lines && sec.lines.length > 0) {
                    mdLines.push('```text');
                    sec.lines.forEach(l => {
                        const chordsList = (l.chords && l.chords.length > 0) ? l.chords : (l.chords_positioned || []);
                        if (chordsList && chordsList.length > 0) {
                            const sorted = [...chordsList].sort((a, b) => (a.char_index ?? a.index ?? 0) - (b.char_index ?? b.index ?? 0));
                            let chLine = '';
                            for (const c of sorted) {
                                const tChord = transposeChord(c.chord, transposeOffset);
                                const target = Math.max(0, parseInt(c.char_index ?? c.index ?? 0, 10) || 0);
                                if (chLine.length < target) {
                                    chLine = chLine.padEnd(target, ' ');
                                } else if (chLine.length >= target && chLine.length > 0) {
                                    chLine += ' ';
                                }
                                chLine += tChord;
                            }
                            mdLines.push(chLine);
                        }
                        mdLines.push(l.lyrics || '');
                    });
                    mdLines.push('```');
                    mdLines.push('');
                }
            });
            const blob = new Blob([mdLines.join('\n')], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${titleSafe}_cifra.md`;
            a.click();
            URL.revokeObjectURL(url);
            return;
        }

        if (format === 'pdf') {
            try {
                setDownloadingPdf(true);
                // Prepara seções com acordes transpostos para envio
                const transposedSections = editableSections.map(sec => ({
                    ...sec,
                    chords_only: (sec.chords_only || []).map(c => transposeChord(c, transposeOffset)),
                    lines: (sec.lines || []).map(l => ({
                        ...l,
                        chords: (l.chords || []).map(c => ({
                            ...c,
                            chord: transposeChord(c.chord, transposeOffset)
                        }))
                    }))
                }));

                const response = await axios.post('/ferramentas/gerador-cifra/export-pdf', {
                    job_id: jobId,
                    track_id: effectiveTrackId,
                    title: resolvedTitle,
                    key: displayedKey,
                    bpm: result?.music?.tempo || result?.music?.bpm || '',
                    time_signature: result?.music?.time_signature || '4/4',
                    instrument: selectedInstrument,
                    sections: transposedSections,
                    raw_text: getRebuiltRawText(editableSections, transposeOffset),
                    chords: uniqueChordsInSong
                }, {
                    responseType: 'blob'
                });

                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${titleSafe}_cifra.pdf`;
                a.click();
                URL.revokeObjectURL(url);

                if (jobId) {
                    setHasUnsavedChanges(false);
                    setTransposeOffset(0);
                    setEditableSections(transposedSections);
                }

                Swal.fire({
                    icon: 'success',
                    title: 'PDF Baixado!',
                    text: 'A cifra personalizada com todas as suas edições foi baixada com sucesso.',
                    timer: 2000,
                    showConfirmButton: false
                });
            } catch (err) {
                console.error('Erro ao gerar PDF da cifra:', err);
                Swal.fire({
                    icon: 'error',
                    title: 'Falha ao gerar PDF',
                    text: 'Não foi possível gerar o PDF com as alterações. Tente novamente.'
                });
            } finally {
                setDownloadingPdf(false);
            }
            return;
        }

        if (format === 'audio') {
            await handleDownloadTransposedAudio();
            return;
        }

        if (jobId) {
            window.open(`/ferramentas/gerador-cifra/download/${jobId}/${format}`, '_blank');
        }
    };

    const displayedKey = result?.music?.key 
        ? transposeChord(result.music.key, transposeOffset)
        : '-';

    // Determina o deslocamento relativo (em semitons de -6 a +6) necessário no áudio original para coincidir com o tom exibido
    const originalAudioKey = result?.music?.original_key || result?.chord_sheet?.original_key || result?.music?.key || 'C';
    const audioPitchShift = useMemo(() => {
        if (!displayedKey || displayedKey === '-' || !originalAudioKey || originalAudioKey === '-') {
            return transposeOffset || 0;
        }
        const cleanOrig = originalAudioKey.replace(/m.*$/, '').trim();
        const cleanTarget = displayedKey.replace(/m.*$/, '').trim();
        const origSemi = NOTE_TO_SEMI[FLAT_MAP[cleanOrig] || cleanOrig] ?? 0;
        const targetSemi = NOTE_TO_SEMI[FLAT_MAP[cleanTarget] || cleanTarget] ?? 0;
        let diff = (targetSemi - origSemi) % 12;
        if (diff > 6) diff -= 12;
        if (diff < -5) diff += 12;
        return diff;
    }, [originalAudioKey, displayedKey, transposeOffset]);

    // Baixa o áudio da música com a tonalidade ajustada (SoundTouch WSOLA)
    const handleDownloadTransposedAudio = async () => {
        const targetAudio = audioFile || audioUrl;
        if (!targetAudio) {
            Swal.fire({
                icon: 'warning',
                title: 'Áudio Indisponível',
                text: 'Nenhum áudio carregado ou disponível para exportação.'
            });
            return;
        }

        const currentTrack = userMusics.find(m => m.id === selectedTrackId);
        const resolvedTitle = result?.music?.title || result?.title || currentTrack?.title || activeJob?.title || (audioFile ? audioFile.name.replace(/\.[^/.]+$/, "") : null) || 'Musica';
        const targetKey = displayedKey !== '-' ? displayedKey : (result?.music?.key || 'C');

        setIsDownloadingAudio(true);

        Swal.fire({
            title: `Baixar Áudio no Tom ${targetKey}`,
            html: `
                <div class="space-y-3 py-2 text-center">
                    <p class="text-sm font-bold text-slate-700 dark:text-slate-200">
                        ${audioPitchShift !== 0 
                            ? `Aplicando transposição de <b>${audioPitchShift > 0 ? `+${audioPitchShift}` : audioPitchShift} semitons</b> com SoundTouch WSOLA...` 
                            : `Exportando áudio no tom original (<b>${targetKey}</b>)...`}
                    </p>
                    <div class="text-xs text-indigo-500 font-semibold" id="transposed-audio-status">
                        Iniciando processamento...
                    </div>
                </div>
            `,
            allowOutsideClick: false,
            showConfirmButton: false,
            customClass: { popup: 'rounded-3xl' },
            didOpen: () => {
                Swal.showLoading();
            }
        });

        try {
            const updateStatus = (msg) => {
                const el = document.getElementById('transposed-audio-status');
                if (el) el.textContent = msg;
            };

            await renderAndDownloadTransposedAudio({
                audioUrlOrBlob: targetAudio,
                semitones: audioPitchShift,
                targetKey: targetKey,
                trackTitle: resolvedTitle,
                onProgress: ({ message }) => {
                    updateStatus(message);
                }
            });

            Swal.fire({
                icon: 'success',
                title: 'Áudio Baixado!',
                text: `O áudio da música foi baixado com sucesso na tonalidade ${targetKey}.`,
                timer: 2500,
                showConfirmButton: false,
                customClass: { popup: 'rounded-3xl' }
            });
        } catch (err) {
            console.error('[GeradorCifra] Erro ao baixar áudio transposto:', err);
            Swal.fire({
                icon: 'error',
                title: 'Falha na Exportação',
                text: err.message || 'Não foi possível exportar o áudio transposto. Tente novamente.',
                customClass: { popup: 'rounded-3xl' }
            });
        } finally {
            setIsDownloadingAudio(false);
        }
    };

    // Sincroniza em tempo real o motor profissional de áudio (SoundTouch WSOLA) com a transposição da cifra
    useEffect(() => {
        if (audioRef.current && audioUrl) {
            try {
                audioPitchEngine.connect(audioRef.current);
                audioPitchEngine.setPitch(audioPitchShift);
            } catch (err) {
                console.warn('[AudioPitchEngine] Falha ao sincronizar tonalidade do áudio:', err);
            }
        }
    }, [audioPitchShift, audioUrl]);

    // Persiste todas as edições no banco de dados e arquivos locais
    const handleSaveCifra = async (options = {}) => {
        const silent = options.silent === true;
        const targetJobId = options.jobId || jobId;

        if (!targetJobId) {
            if (!silent) {
                Swal.fire({
                    icon: 'info',
                    title: 'Nenhum job ativo',
                    text: 'Esta cifra ainda não está vinculada a um trabalho salvo no sistema.'
                });
            }
            return false;
        }

        try {
            setSavingCifra(true);
            setIsAutoSaving(true);

            // Prepara seções aplicando transposição caso o usuário tenha alterado o tom
            const transposedSections = getTransposedSections(editableSections, transposeOffset);
            const rawText = getRebuiltRawText(editableSections, transposeOffset);

            const currentTrack = userMusics.find(m => m.id === selectedTrackId);
            const resolvedTitle = result?.music?.title || result?.title || currentTrack?.title || activeJob?.title || (audioFile ? audioFile.name.replace(/\.[^/.]+$/, "") : null) || 'Música';
            const timeSig = result?.music?.time_signature || '4/4';
            const bpb = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));
            const calculatedAnacrusis = startBeat === 1 ? 0 : (bpb - startBeat + 1);

            const response = await axios.post('/ferramentas/gerador-cifra/save', {
                job_id: targetJobId,
                sections: transposedSections,
                key: displayedKey,
                transpose_offset: transposeOffset,
                bpm: result?.music?.tempo || result?.music?.bpm || '',
                time_signature: result?.music?.time_signature || '',
                beat_offset: beatOffset,
                start_beat: startBeat,
                anacrusis_beats: calculatedAnacrusis,
                title: resolvedTitle,
                raw_text: rawText
            });

            if (response.data?.success) {
                setHasUnsavedChanges(false);
                setEditableSections(transposedSections);
                setTransposeOffset(0);
                setLastSavedAt(new Date());

                // Remove draft local de emergência pois o servidor já persistiu com sucesso
                try {
                    localStorage.removeItem(`cifra_draft_${targetJobId}`);
                } catch (e) {}

                if (response.data.result_data) {
                    isInternalSaveRef.current = true;
                    setResult(response.data.result_data);
                }

                // Atualiza o job ativo e a lista de jobs local
                const updatedResultData = response.data.result_data || result;
                setActiveJob(prev => prev ? ({
                    ...prev,
                    forced_key: displayedKey,
                    title: resolvedTitle,
                    result_data: updatedResultData
                }) : prev);

                setJobsList(prev => prev.map(j => {
                    if (j.uuid === targetJobId || j.id === targetJobId) {
                        return {
                            ...j,
                            forced_key: displayedKey,
                            title: resolvedTitle,
                            result_data: updatedResultData
                        };
                    }
                    return j;
                }));

                if (!silent) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Alterações Salvas!',
                        text: 'Todas as edições da cifra foram salvas com sucesso no banco de dados.',
                        timer: 2000,
                        showConfirmButton: false,
                        toast: true,
                        position: 'top-end'
                    });
                }
                return true;
            }
            return false;
        } catch (err) {
            console.error('Erro ao salvar edições da cifra:', err);
            if (!silent) {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao Salvar',
                    text: err.response?.data?.message || 'Não foi possível salvar as alterações no banco de dados.'
                });
            }
            return false;
        } finally {
            setSavingCifra(false);
            setIsAutoSaving(false);
        }
    };

    // Auto-save inteligente: sempre que houver alterações não salvas, agenda salvamento automático em 1500ms
    useEffect(() => {
        if (!hasUnsavedChanges || !jobId) return;

        // Salva cópia de segurança local imediata com acordes já consolidados
        try {
            const transposed = getTransposedSections(editableSections, transposeOffset);
            localStorage.setItem(`cifra_draft_${jobId}`, JSON.stringify({
                sections: transposed,
                key: displayedKey,
                offset: 0,
                time: Date.now()
            }));
        } catch (e) {}

        if (autoSaveTimerRef.current) {
            clearTimeout(autoSaveTimerRef.current);
        }

        autoSaveTimerRef.current = setTimeout(() => {
            handleSaveCifra({ silent: true });
        }, 1500);

        return () => {
            if (autoSaveTimerRef.current) {
                clearTimeout(autoSaveTimerRef.current);
            }
        };
    }, [editableSections, transposeOffset, hasUnsavedChanges, jobId]);

    // Alerta caso o usuário tente fechar ou recarregar a página com alterações pendentes de salvamento
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (hasUnsavedChanges || isAutoSaving) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [hasUnsavedChanges, isAutoSaving]);

    // Atualiza o BPM manualmente e persiste no job ativo
    const handleUpdateBpm = async (newBpm, silent = false) => {
        const parsed = parseInt(newBpm, 10);
        if (isNaN(parsed) || parsed < 30 || parsed > 300) {
            if (!silent) {
                Swal.fire({
                    icon: 'warning',
                    title: 'BPM Inválido',
                    text: 'Informe um valor entre 30 e 300 BPM.',
                    confirmButtonColor: '#f59e0b'
                });
            }
            return;
        }

        // Atualiza estado local de imediato
        setResult(prev => {
            if (!prev) return prev;
            return {
                ...prev,
                music: {
                    ...(prev.music || {}),
                    bpm: parsed,
                    tempo: parsed
                },
                chord_sheet: {
                    ...(prev.chord_sheet || {}),
                    bpm: parsed
                }
            };
        });

        if (jobId) {
            try {
                const currentTrack = userMusics.find(m => m.id === selectedTrackId);
                const resolvedTitle = result?.music?.title || result?.title || currentTrack?.title || activeJob?.title || (audioFile ? audioFile.name.replace(/\.[^/.]+$/, "") : null) || 'Música';
                const transposedSections = getTransposedSections(editableSections, transposeOffset);
                const rawText = getRebuiltRawText(editableSections, transposeOffset);
                const timeSig = result?.music?.time_signature || '4/4';
                const bpb = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));
                const calculatedAnacrusis = startBeat === 1 ? 0 : (bpb - startBeat + 1);

                await axios.post('/ferramentas/gerador-cifra/save', {
                    job_id: jobId,
                    sections: transposedSections,
                    key: displayedKey,
                    transpose_offset: transposeOffset,
                    bpm: parsed,
                    time_signature: timeSig,
                    beat_offset: beatOffset,
                    start_beat: startBeat,
                    anacrusis_beats: calculatedAnacrusis,
                    title: resolvedTitle,
                    raw_text: rawText
                });

                setJobsList(prev => prev.map(j => {
                    if (j.uuid === jobId || j.id === jobId) {
                        return {
                            ...j,
                            result_data: {
                                ...(j.result_data || {}),
                                music: { ...(j.result_data?.music || {}), bpm: parsed, tempo: parsed },
                                chord_sheet: { ...(j.result_data?.chord_sheet || {}), bpm: parsed }
                            }
                        };
                    }
                    return j;
                }));

                if (!silent) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Andamento Atualizado!',
                        text: `Andamento alterado para ${parsed} BPM com sucesso.`,
                        timer: 1800,
                        showConfirmButton: false,
                        toast: true,
                        position: 'top-end'
                    });
                }
            } catch (err) {
                console.error('Erro ao salvar novo BPM:', err);
                if (!silent) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro ao Salvar BPM',
                        text: 'Não foi possível salvar o novo BPM no servidor.'
                    });
                }
            }
        }
    };

    const handleBpmStep = (delta) => {
        const currentBpm = Math.round(result?.music?.bpm || 120);
        const nextBpm = Math.max(30, Math.min(300, currentBpm + delta));
        handleUpdateBpm(nextBpm, true);
    };

    const openBpmModal = async () => {
        const currentBpm = Math.round(result?.music?.bpm || 120);
        const { value: newBpm } = await Swal.fire({
            title: 'Ajustar Andamento (BPM)',
            text: 'Defina o andamento em batidas por minuto (BPM):',
            input: 'number',
            inputValue: currentBpm,
            inputAttributes: {
                min: 30,
                max: 300,
                step: 1
            },
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-check mr-1.5"></i> Salvar BPM',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#f59e0b',
            cancelButtonColor: '#64748b',
            inputValidator: (val) => {
                const num = parseInt(val, 10);
                if (!val || isNaN(num) || num < 30 || num > 300) {
                    return 'Insira um valor entre 30 e 300 BPM.';
                }
            }
        });

        if (newBpm) {
            handleUpdateBpm(newBpm, false);
        }
    };

    const handleTransposeToKey = (targetKey) => {
        if (!targetKey) return;
        try { audioPitchEngine.resume(); } catch (e) {}
        const baseKey = result?.music?.key || 'C';
        const cleanBase = baseKey.replace(/m.*$/, '').trim();
        const cleanTarget = targetKey.replace(/m.*$/, '').trim();
        const baseSemi = NOTE_TO_SEMI[FLAT_MAP[cleanBase] || cleanBase] ?? 0;
        const targetSemi = NOTE_TO_SEMI[FLAT_MAP[cleanTarget] || cleanTarget] ?? 0;
        let diff = (targetSemi - baseSemi) % 12;
        if (diff > 6) diff -= 12;
        if (diff < -5) diff += 12;
        setTransposeOffset(diff);
        setHasUnsavedChanges(true);
    };

    const openKeyModal = async () => {
        const keysList = [
            'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb',
            'Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'D#m', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm'
        ];
        const current = displayedKey !== '-' ? displayedKey : (result?.music?.key || 'C');

        const inputOptions = {};
        keysList.forEach(k => {
            const sig = getKeySigInfo(k);
            inputOptions[k] = `${k} — ${sig.desc}`;
        });

        const { value: selectedKey } = await Swal.fire({
            title: 'Alterar Tonalidade / Transposição',
            text: 'Selecione a nova tonalidade da música:',
            input: 'select',
            inputOptions: inputOptions,
            inputValue: current,
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-check mr-1.5"></i> Transpor Tom',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#6366f1',
            cancelButtonColor: '#64748b',
        });

        if (selectedKey && selectedKey !== current) {
            handleTransposeToKey(selectedKey);
        }
    };

    // Atualiza a Fórmula de Compasso e persiste no banco
    const handleSelectTimeSignature = async (sig, name) => {
        if (!result) return;
        setResult(prev => ({
            ...prev,
            music: {
                ...(prev?.music || {}),
                time_signature: sig,
                time_signature_name: name,
            }
        }));
        setIsTimeSigModalOpen(false);

        if (jobId) {
            try {
                const currentTrack = userMusics.find(m => m.id === selectedTrackId);
                const resolvedTitle = result?.music?.title || result?.title || currentTrack?.title || activeJob?.title || (audioFile ? audioFile.name.replace(/\.[^/.]+$/, "") : null) || 'Música';
                const transposedSections = getTransposedSections(editableSections, transposeOffset);
                const rawText = getRebuiltRawText(editableSections, transposeOffset);
                const bpb = sig.startsWith('3') ? 3 : (sig.startsWith('2') ? 2 : (sig.startsWith('6') ? 6 : 4));
                const calculatedAnacrusis = startBeat === 1 ? 0 : (bpb - startBeat + 1);

                await axios.post('/ferramentas/gerador-cifra/save', {
                    job_id: jobId,
                    sections: transposedSections,
                    key: displayedKey,
                    transpose_offset: transposeOffset,
                    bpm: result?.music?.bpm,
                    time_signature: sig,
                    beat_offset: beatOffset,
                    start_beat: startBeat,
                    anacrusis_beats: calculatedAnacrusis,
                    title: resolvedTitle,
                    raw_text: rawText
                });

                setJobsList(prev => prev.map(j => {
                    if (j.uuid === jobId || j.id === jobId) {
                        return {
                            ...j,
                            result_data: {
                                ...(j.result_data || {}),
                                music: { ...(j.result_data?.music || {}), time_signature: sig, time_signature_name: name }
                            }
                        };
                    }
                    return j;
                }));

                Swal.fire({
                    icon: 'success',
                    title: 'Fórmula de Compasso Salva!',
                    text: `Definido como ${sig} (${name}) com sucesso.`,
                    timer: 1800,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            } catch (err) {
                console.error('Erro ao salvar fórmula de compasso:', err);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao Salvar Compasso',
                    text: 'Não foi possível salvar a alteração de compasso no servidor.'
                });
            }
        }
    };

    // Suaviza a harmonia removendo sobreposições e micro-acordes transitórios muito próximos
    const handleCleanTransientChords = () => {
        if (!editableSections || editableSections.length === 0) return;
        Swal.fire({
            title: 'Suavizar Harmonia?',
            text: 'Deseja consolidar acordes repetidos em curto intervalo e remover variações transitórias excessivas da cifra?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, suavizar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#6366f1',
        }).then((res) => {
            if (!res.isConfirmed) return;
            
            let countRemoved = 0;
            const cleaned = editableSections.map(sec => {
                const newLines = (sec.lines || []).map(line => {
                    if (!line.chords || line.chords.length <= 1) return line;
                    const sorted = [...line.chords].sort((a, b) => a.char_index - b.char_index);
                    const filtered = [];
                    for (let i = 0; i < sorted.length; i++) {
                        const c = sorted[i];
                        if (filtered.length === 0) {
                            filtered.push(c);
                            continue;
                        }
                        const prev = filtered[filtered.length - 1];
                        if (prev.chord === c.chord && Math.abs(c.char_index - prev.char_index) <= 4) {
                            countRemoved++;
                            continue;
                        }
                        filtered.push(c);
                    }
                    return { ...line, chords: filtered };
                });
                return { ...sec, lines: newLines };
            });

            if (countRemoved > 0) {
                setEditableSections(cleaned);
                setHasUnsavedChanges(true);
                Swal.fire({
                    icon: 'success',
                    title: 'Harmonia Suavizada!',
                    text: `${countRemoved} acorde(s) redundante(s) e transitório(s) foram consolidados.`,
                    timer: 1800,
                    showConfirmButton: false
                });
            } else {
                Swal.fire({
                    icon: 'info',
                    title: 'Harmonia Equilibrada',
                    text: 'A cifra já não possui repetições ou sobreposições imediatas.',
                    timer: 1800,
                    showConfirmButton: false
                });
            }
        });
    };

    // Lista única de acordes presentes na música (atualiza conforme edições do usuário)
    const uniqueChordsInSong = useMemo(() => {
        const seen = new Set();
        const list = [];
        if (editableSections && editableSections.length > 0) {
            editableSections.forEach(sec => {
                (sec.chords_only || []).forEach(c => {
                    const transposed = transposeChord(c, transposeOffset);
                    if (transposed && transposed !== 'N.C.' && !seen.has(transposed)) {
                        seen.add(transposed);
                        list.push(transposed);
                    }
                });
                (sec.lines || []).forEach(l => {
                    (l.chords || []).forEach(c => {
                        const transposed = transposeChord(c.chord, transposeOffset);
                        if (transposed && transposed !== 'N.C.' && !seen.has(transposed)) {
                            seen.add(transposed);
                            list.push(transposed);
                        }
                    });
                });
            });
        } else if (result?.chords) {
            for (const c of result.chords) {
                const transposed = transposeChord(c.normalized_chord, transposeOffset);
                if (transposed && transposed !== 'N.C.' && !seen.has(transposed)) {
                    seen.add(transposed);
                    list.push(transposed);
                }
            }
        }
        return list;
    }, [editableSections, result, transposeOffset]);

    // Lista nivelada de blocos visuais da cifra baseada no estado editável
    const songBlocks = useMemo(() => {
        if (!editableSections || editableSections.length === 0) return [];
        const units = sectionsToUnits(editableSections);
        const blocks = [];
        editableSections.forEach((sec, sIdx) => {
            const hasChordsOnly = !!(sec.chords_only && sec.chords_only.length > 0);
            const hasLines = !!(sec.lines && sec.lines.length > 0);
            const hasName = !!(sec.section_name && sec.section_name.trim() !== '');

            // Adiciona cabeçalho se tiver nome ou notas instrumentais, ou se for explicitamente uma seção
            if (hasName || hasChordsOnly || (!hasLines && !hasChordsOnly)) {
                const unitIdx = units.findIndex(u => u.type === 'section_unit' && u.secId === sec.id);
                const canMoveUp = unitIdx > 0;
                const canMoveDown = unitIdx !== -1 && unitIdx < units.length - 1;

                blocks.push({
                    type: 'section_header',
                    secId: sec.id,
                    title: hasName ? sec.section_name.trim() : (hasChordsOnly ? 'INTRODUÇÃO / SOLO' : `SEÇÃO ${sIdx + 1}`),
                    hasChordsOnly,
                    hasLines,
                    secIndex: sIdx,
                    totalSections: editableSections.length,
                    unitIndex: unitIdx,
                    totalUnits: units.length,
                    canMoveUp,
                    canMoveDown
                });
            }
            if (hasChordsOnly) {
                blocks.push({
                    type: 'chords_box',
                    secId: sec.id,
                    chords: sec.chords_only
                });
            }
            if (hasLines) {
                sec.lines.forEach((line) => {
                    blocks.push({
                        type: 'line',
                        secId: sec.id,
                        line: line
                    });
                });
            }
        });
        return blocks;
    }, [editableSections]);

    // Separação balanceada exata da letra ao meio para 2 colunas
    const { col1Blocks, col2Blocks } = useMemo(() => {
        if (!songBlocks || songBlocks.length === 0) return { col1Blocks: [], col2Blocks: [] };
        const mid = Math.ceil(songBlocks.length / 2);
        return {
            col1Blocks: songBlocks.slice(0, mid),
            col2Blocks: songBlocks.slice(mid)
        };
    }, [songBlocks]);

    // Renderizador de Bloco Visual Formatado (Acorde por Acorde com Cursor de +, Edição e Drag & Drop)
    const renderBlock = (b, idx) => {
        if (b.type === 'section_header') {
            const isEditing = editingSectionId === b.secId;
            const isDraggingThis = draggingSectionId === b.secId;
            const isDragOver = dragOverSectionId === b.secId && !isDraggingThis;

            return (
                <div
                    key={idx}
                    onDragOver={(e) => {
                        if (draggingSectionId && draggingSectionId !== b.secId) {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                        }
                    }}
                    onDragEnter={(e) => {
                        if (draggingSectionId && draggingSectionId !== b.secId) {
                            e.preventDefault();
                            setDragOverSectionId(b.secId);
                        }
                    }}
                    onDragLeave={(e) => {
                        if (dragOverSectionId === b.secId) {
                            setDragOverSectionId(null);
                        }
                    }}
                    onDrop={(e) => {
                        if (draggingSectionId && draggingSectionId !== b.secId) {
                            e.preventDefault();
                            handleSectionDrop(draggingSectionId, b.secId);
                        }
                    }}
                    className={`group/sec flex flex-col pt-3 pb-1 border-b transition-all rounded-xl ${
                        isDragOver
                            ? 'border-indigo-500 bg-indigo-500/15 ring-2 ring-indigo-400 p-2 my-1 shadow-lg'
                            : isDraggingThis
                            ? 'opacity-40 border-dashed border-indigo-400'
                            : 'border-indigo-900/30'
                    }`}
                >
                    <div className="flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                        <div className="flex items-center gap-2">
                            {/* Handle de Arraste da Seção */}
                            <div
                                draggable={true}
                                onDragStart={(e) => {
                                    e.stopPropagation();
                                    e.dataTransfer.setData('text/section-id', b.secId);
                                    e.dataTransfer.effectAllowed = 'move';
                                    setDraggingSectionId(b.secId);
                                }}
                                onDragEnd={() => {
                                    setDraggingSectionId(null);
                                    setDragOverSectionId(null);
                                }}
                                className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-indigo-400 p-1 flex items-center justify-center transition-colors select-none"
                                title="Clique e arraste para reposicionar esta seção para qualquer parte da música"
                            >
                                <i className="fas fa-grip-vertical text-xs"></i>
                            </div>

                            {/* Posição da Seção */}
                            <span
                                className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-indigo-950/80 text-indigo-300 border border-indigo-800/60 select-none shadow-xs"
                                title={`Seção #${(b.secIndex ?? 0) + 1} de ${b.totalSections || editableSections.length}`}
                            >
                                #{(b.secIndex ?? 0) + 1}
                            </span>

                            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50"></span>
                            {isEditing ? (
                                <div className="flex items-center gap-1">
                                    <span className="text-indigo-400 font-bold font-mono text-xs">[</span>
                                    <input
                                        type="text"
                                        value={editingSectionName}
                                        onChange={(e) => setEditingSectionName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                handleSaveSectionName(b.secId);
                                            } else if (e.key === 'Escape') {
                                                setEditingSectionId(null);
                                            }
                                        }}
                                        autoFocus
                                        className="px-2 py-0.5 bg-slate-900 border border-indigo-500 text-indigo-300 rounded text-xs font-black uppercase tracking-wider focus:outline-none focus:ring-1 focus:ring-indigo-400 w-40"
                                    />
                                    <span className="text-indigo-400 font-bold font-mono text-xs">]</span>
                                    <button
                                        type="button"
                                        onClick={() => handleSaveSectionName(b.secId)}
                                        className="p-1 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/20 rounded transition-colors text-xs cursor-pointer"
                                        title="Salvar nome"
                                    >
                                        <i className="fas fa-check"></i>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditingSectionId(null)}
                                        className="p-1 text-slate-400 hover:text-slate-300 hover:bg-slate-700 rounded transition-colors text-xs cursor-pointer"
                                        title="Cancelar"
                                    >
                                        <i className="fas fa-times"></i>
                                    </button>
                                </div>
                            ) : (
                                <span
                                    onClick={() => handleStartEditSectionName(b.secId, b.title)}
                                    className="text-xs font-black uppercase tracking-wider text-indigo-400 hover:text-indigo-300 cursor-pointer transition-colors"
                                    title="Clique para renomear esta marcação"
                                >
                                    [{b.title}]
                                </span>
                            )}
                        </div>

                        {/* Botões de Ação na Marcação de Seção */}
                        <div className="flex items-center gap-1 text-xs">
                            {/* Botão Mover para Cima (1 Cifra) */}
                            <button
                                type="button"
                                onClick={() => handleMoveSectionByCifra(b.secId, 'up')}
                                disabled={!b.canMoveUp}
                                className="px-2 py-0.5 rounded text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 disabled:opacity-20 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                                title={!b.canMoveUp ? "Primeira posição da música" : "Avançar esta seção 1 cifra para cima"}
                            >
                                <i className="fas fa-arrow-up text-[10px]"></i>
                                <span className="hidden md:inline">Subir</span>
                            </button>

                            {/* Botão Mover para Baixo (1 Cifra) */}
                            <button
                                type="button"
                                onClick={() => handleMoveSectionByCifra(b.secId, 'down')}
                                disabled={!b.canMoveDown}
                                className="px-2 py-0.5 rounded text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 disabled:opacity-20 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                                title={!b.canMoveDown ? "Última posição da música" : "Avançar esta seção 1 cifra para baixo"}
                            >
                                <i className="fas fa-arrow-down text-[10px]"></i>
                                <span className="hidden md:inline">Descer</span>
                            </button>

                            {/* Botão Mover Para... (Modal) */}
                            <button
                                type="button"
                                onClick={() => handleOpenMoveSectionModal(b.secId, b.title)}
                                className="px-2 py-0.5 rounded text-indigo-400 hover:text-indigo-200 hover:bg-indigo-500/20 bg-indigo-500/10 transition-colors flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                                title="Mover seção de cifra em cifra para qualquer parte da música"
                            >
                                <i className="fas fa-arrows-alt text-[10px]"></i>
                                <span>Mover</span>
                            </button>

                            {/* Botão Duplicar Seção */}
                            <button
                                type="button"
                                onClick={() => handleDuplicateSection(b.secId)}
                                className="px-2 py-0.5 rounded text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                                title="Duplicar esta seção com todas as suas notas e letras"
                            >
                                <i className="fas fa-clone text-[10px]"></i>
                                <span className="hidden sm:inline">Duplicar</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleOpenAddSectionModal({ afterSecId: b.secId })}
                                className="px-2 py-0.5 rounded text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                                title="Inserir nova seção logo após esta"
                            >
                                <i className="fas fa-plus text-[10px]"></i>
                                <span className="hidden sm:inline">Nova Seção</span>
                            </button>
                            {!isEditing && (
                                <button
                                    type="button"
                                    onClick={() => handleStartEditSectionName(b.secId, b.title)}
                                    className="px-2 py-0.5 rounded text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                                    title="Renomear esta marcação"
                                >
                                    <i className="fas fa-pen text-[10px]"></i>
                                    <span className="hidden sm:inline">Renomear</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => handleRemoveSectionHeader(b.secId)}
                                className="px-2 py-0.5 rounded text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                                title="Remover marcação (mantém as notas e linhas)"
                            >
                                <i className="fas fa-tag text-[10px]"></i>
                                <span>Remover marcação</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDeleteSection(b.secId)}
                                className="px-2 py-0.5 rounded text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                                title="Excluir seção inteira"
                            >
                                <i className="fas fa-trash-alt text-[10px]"></i>
                                <span className="hidden sm:inline">Excluir</span>
                            </button>
                        </div>
                    </div>

                    {/* Caso a seção tenha ficado sem notas e sem linhas (ex: todas foram apagadas), oferece botão para reinserir */}
                    {!b.hasChordsOnly && !b.hasLines && (
                        <div className="py-2 flex items-center gap-2">
                            <span className="text-[11px] text-slate-500 italic">Seção sem notas.</span>
                            <button
                                type="button"
                                onClick={() => handleAddChordsOnlyChord(b.secId, 'C')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-indigo-500/40 text-indigo-400 hover:text-indigo-200 hover:border-indigo-400 text-xs font-bold transition-all cursor-pointer"
                            >
                                <i className="fas fa-plus text-[10px]"></i> Inserir acordes
                            </button>
                        </div>
                    )}
                </div>
            );
        }
        if (b.type === 'chords_box') {
            return (
                <div key={idx} className="my-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1.5 select-none">
                        <i className="fas fa-music text-amber-400/80 text-[10px]"></i>
                        <span>Notas / Acordes:</span>
                    </span>

                    {(b.chords || []).map((chord, cIdx) => {
                        const transposed = transposeChord(chord, transposeOffset);
                        return (
                            <div
                                key={cIdx}
                                className="group/chordschip inline-flex items-center bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 hover:border-amber-400/80 text-amber-300 rounded-lg px-2.5 py-1 text-sm font-bold font-mono transition-all shadow-sm"
                            >
                                <span
                                    onClick={() => {
                                        chordAudio.playChord(chord, 1.5, selectedInstrument);
                                        setMiniConfig({
                                            isOpen: true,
                                            isNew: false,
                                            targetType: 'chords_only',
                                            secId: b.secId,
                                            chordIndex: cIdx,
                                            chordName: chord,
                                            instrument: selectedInstrument
                                        });
                                    }}
                                    className="cursor-pointer hover:text-amber-200 select-none mr-1.5"
                                    title={`Acorde: ${transposed}\nClique para ouvir e editar`}
                                >
                                    {transposed}
                                </span>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveChordsOnlyChord(b.secId, cIdx);
                                    }}
                                    className="text-amber-400/50 hover:text-red-400 hover:bg-red-500/20 rounded w-4 h-4 flex items-center justify-center text-[10px] transition-colors cursor-pointer"
                                    title="Remover esta nota/acorde"
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            </div>
                        );
                    })}

                    {/* Botão Adicionar Acorde à Seção Instrumental */}
                    <button
                        type="button"
                        onClick={() => {
                            setMiniConfig({
                                isOpen: true,
                                isNew: true,
                                targetType: 'chords_only',
                                secId: b.secId,
                                chordIndex: (b.chords || []).length,
                                chordName: 'C',
                                instrument: selectedInstrument
                            });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-amber-500/40 text-amber-400 hover:text-amber-200 hover:border-amber-400 hover:bg-amber-500/10 text-xs font-bold transition-all cursor-pointer"
                        title="Adicionar nota/acorde nesta seção instrumental"
                    >
                        <i className="fas fa-plus text-[10px]"></i> Acorde
                    </button>

                    {/* Botão Limpar Notas */}
                    {(b.chords || []).length > 0 && (
                        <button
                            type="button"
                            onClick={() => handleClearChordsOnly(b.secId)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 text-xs transition-all ml-auto cursor-pointer"
                            title="Remover todas as notas desta seção"
                        >
                            <i className="fas fa-eraser text-[10px]"></i> Limpar notas
                        </button>
                    )}
                </div>
            );
        }
        if (b.type === 'line') {
            const line = b.line;
            const isDropTargetLine = dragOverLineId === line.id;
            return (
                <div
                    key={line.id}
                    onDragOver={(e) => {
                        if (draggingSectionId) {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                        }
                    }}
                    onDragEnter={(e) => {
                        if (draggingSectionId) {
                            e.preventDefault();
                            setDragOverLineId(line.id);
                        }
                    }}
                    onDragLeave={() => {
                        if (dragOverLineId === line.id) {
                            setDragOverLineId(null);
                        }
                    }}
                    onDrop={(e) => {
                        if (draggingSectionId) {
                            e.preventDefault();
                            handleDropSectionAboveLine(draggingSectionId, line.id);
                        }
                    }}
                    className={`group/line relative py-1 px-1 rounded-lg transition-all ${
                        isDropTargetLine
                            ? 'border-t-2 border-indigo-500 bg-indigo-500/15 ring-1 ring-indigo-400 shadow-md'
                            : 'hover:bg-slate-900/30'
                    }`}
                >
                    {/* Área Reservada para Cifras Acima da Letra com Cursor de + */}
                    <div
                        className="relative h-6 font-mono whitespace-pre flex items-center select-none"
                        style={{
                            cursor: "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 20 20\"><path d=\"M10 3v14M3 10h14\" stroke=\"%236366f1\" stroke-width=\"2.5\" stroke-linecap=\"round\"/></svg>') 10 10, cell",
                            fontSize: `${fontSize}px`
                        }}
                        onMouseMove={(e) => handleTrackMouseMove(e, line.id)}
                        onMouseLeave={() => setHoverGhost(null)}
                        onClick={(e) => handleTrackClick(e, line.id)}
                        onDragOver={(e) => handleTrackDragOver(e, line.id)}
                        onDragLeave={() => setDragDropTarget(null)}
                        onDrop={(e) => handleTrackDrop(e, line.id)}
                        title="Clique na área de cifras para inserir um acorde nesta posição"
                    >
                        {/* Acordes posicionados na linha: sem caixa ou delimitador pesado, destacados em negrito com cor diferente */}
                        {(line.chords || []).map((ch) => {
                            const transposed = transposeChord(ch.chord, transposeOffset);
                            const isMidiActive = midiSyncEnabled && activeChordName === transposed;
                            const isThisDragging = draggingChord && draggingChord.chordId === ch.id;
                            return (
                                <span
                                    key={ch.id}
                                    draggable={true}
                                    onDragStart={(e) => handleChordDragStart(e, line.id, ch)}
                                    onDragEnd={handleChordDragEnd}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleChordClick(line.id, ch);
                                    }}
                                    onContextMenu={(e) => handleChordContextMenu(e, line.id, ch)}
                                    style={{ left: `${ch.char_index}ch` }}
                                    className={`absolute top-0 select-none font-mono font-black tracking-normal transition-all cursor-grab active:cursor-grabbing z-10 ${
                                        isThisDragging ? 'opacity-40 scale-105 ring-1 ring-amber-400 rounded px-0.5' : ''
                                    } ${
                                        isMidiActive
                                            ? 'text-amber-300 scale-110 underline decoration-amber-400 decoration-2 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)] z-20'
                                            : 'text-amber-500 dark:text-amber-400 hover:text-amber-300 hover:scale-105 drop-shadow-xs'
                                    }`}
                                    title={`Acorde: ${transposed} (Coluna ${ch.char_index})\n• Clique esquerdo: Abrir configurador\n• Clique direito: Menu de opções\n• Arraste e solte para reposicionar`}
                                >
                                    {transposed}
                                </span>
                            );
                        })}

                        {/* Ghost Chord Preview no Hover com cursor + */}
                        {hoverGhost && hoverGhost.lineId === line.id && !draggingChord && (
                            <span
                                style={{ left: `${hoverGhost.charIndex}ch` }}
                                className="absolute top-0 pointer-events-none font-mono font-black text-indigo-400/90 animate-pulse text-xs select-none"
                            >
                                +
                            </span>
                        )}

                        {/* Drop Target Guide Indicator durante o Drag & Drop */}
                        {dragDropTarget && dragDropTarget.lineId === line.id && (
                            <span
                                style={{ left: `${dragDropTarget.charIndex}ch` }}
                                className="absolute top-0 bottom-0 pointer-events-none border-l-2 border-amber-400 animate-pulse z-30"
                            >
                                <span className="absolute -top-3.5 -left-2 bg-amber-400 text-slate-950 text-[9px] font-black px-1 rounded shadow">
                                    {draggingChord?.chord || 'Mover'}
                                </span>
                            </span>
                        )}
                    </div>

                    {/* Letra Editável */}
                    <div
                        className="relative flex items-center gap-2"
                        onDragOver={(e) => {
                            if (draggingChord) {
                                handleTrackDragOver(e, line.id);
                            }
                        }}
                        onDrop={(e) => {
                            if (draggingChord) {
                                handleTrackDrop(e, line.id);
                            }
                        }}
                    >
                        <input
                            type="text"
                            spellCheck={false}
                            value={line.lyrics}
                            onChange={(e) => handleUpdateLyrics(line.id, e.target.value)}
                            onKeyDown={(e) => handleLyricsKeyDown(e, b.secId, line.id)}
                            placeholder="Clique para editar a letra desta linha..."
                            className="w-full bg-transparent hover:bg-slate-900/40 focus:bg-slate-900/80 border-b border-transparent hover:border-slate-800 focus:border-indigo-500/50 rounded-none px-0 py-0.5 text-slate-100 font-mono tracking-normal text-sm transition-all outline-none"
                            style={{ fontSize: `${fontSize}px` }}
                        />
                        <div className="opacity-0 group-hover/line:opacity-100 flex items-center gap-1 transition-opacity shrink-0">
                            <button
                                type="button"
                                onClick={() => handleAddLineBelow(b.secId, line.id)}
                                className="w-6 h-6 rounded-md hover:bg-slate-800 text-slate-400 hover:text-indigo-400 text-xs flex items-center justify-center transition-colors cursor-pointer"
                                title="Adicionar linha abaixo (ou pressione Enter na letra)"
                            >
                                <i className="fas fa-plus"></i>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDeleteLine(b.secId, line.id)}
                                className="w-6 h-6 rounded-md hover:bg-slate-800 text-slate-400 hover:text-rose-400 text-xs flex items-center justify-center transition-colors cursor-pointer"
                                title="Remover linha"
                            >
                                <i className="fas fa-trash-can text-[10px]"></i>
                            </button>
                        </div>
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <AuthenticatedLayout 
            user={auth.user}
            header="Gerador de Cifra"
            headerSubtitle="ANÁLISE HARMÔNICA E GERAÇÃO AUTOMÁTICA DE CIFRAS"
            headerActions={
                <a
                    href="/ferramentas/criador-melodias"
                    className="px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:hover:bg-purple-900/70 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-xs group"
                >
                    <i className="fas fa-music text-purple-600 dark:text-purple-400 transition-transform group-hover:scale-110"></i>
                    <span>Criador de Melodias (Piano Roll)</span>
                    <i className="fas fa-external-link-alt text-[9px] text-purple-400 opacity-75"></i>
                </a>
            }
        >
            <Head title="Gerador de Cifra - Análise Harmônica e Cifras" />

            <div className="space-y-6">
                
                {/* Header Banner */}
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 p-6 sm:p-8 shadow-xl border border-indigo-700/50">
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-indigo-500/20 backdrop-blur-md flex items-center justify-center border border-indigo-400/30 shadow-inner shrink-0">
                                <i className="fas fa-guitar text-2xl sm:text-3xl text-indigo-300"></i>
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-400/20 text-indigo-200 border border-indigo-400/30">
                                        <i className="fas fa-microchip text-[10px]"></i> Motor Local Assíncrono (Worker)
                                    </div>
                                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                                        isWorkerOnlineState
                                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                    }`}>
                                        <span className={`w-2 h-2 rounded-full ${isWorkerOnlineState ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
                                        <span>Worker de Cifras: {isWorkerOnlineState ? 'Online' : 'Conectando'}</span>
                                    </div>
                                </div>
                                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                                    Harmonização Inteligente & Motor Local
                                </h2>
                                <p className="text-sm text-indigo-200/80 mt-1 max-w-2xl leading-relaxed">
                                    Harmonização inteligente para áudios completos e voz solo, acompanhamento acorde-por-acorde e exportação MIDI multitrack.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                            <a
                                href="/ferramentas/criador-melodias"
                                className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shadow-lg backdrop-blur-sm group"
                            >
                                <i className="fas fa-music text-purple-300 transition-transform group-hover:scale-110"></i>
                                <span>Criador de Melodias (Piano Roll)</span>
                                <i className="fas fa-external-link-alt text-[9px] text-purple-200/80"></i>
                            </a>
                        </div>
                    </div>
                </div>

                {/* Upload Form Card */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 dark:border-slate-700">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Seletor de Origem: Upload vs Minhas Músicas */}
                        <div className="flex p-1 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md">
                            <button
                                type="button"
                                onClick={() => {
                                    setSourceMode('upload');
                                    setSelectedTrackId(null);
                                }}
                                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                    sourceMode === 'upload'
                                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-md'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                }`}
                            >
                                <i className="fas fa-cloud-arrow-up"></i>
                                <span>Upload de Áudio</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSourceMode('catalog');
                                    setAudioFile(null);
                                }}
                                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                    sourceMode === 'catalog'
                                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-md'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                }`}
                            >
                                <i className="fas fa-music"></i>
                                <span>Músicas Cadastradas ({userMusics.length})</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            
                            {/* Audio Input / Catalog Browser */}
                            {sourceMode === 'upload' ? (
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400">
                                            <i className="fas fa-file-audio text-indigo-500 mr-1"></i> Arquivo de Áudio da Música (Completa ou Melodia/Voz) *
                                        </label>
                                        {audioFile && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setAudioFile(null);
                                                    setAudioUrl(null);
                                                    if (audioInputRef.current) audioInputRef.current.value = '';
                                                }}
                                                className="text-[11px] text-rose-500 hover:text-rose-600 font-semibold flex items-center gap-1 cursor-pointer"
                                            >
                                                <i className="fas fa-trash-can text-[10px]"></i> Remover
                                            </button>
                                        )}
                                    </div>
                                    <div
                                        onClick={() => audioInputRef.current?.click()}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setIsAudioDragging(true);
                                        }}
                                        onDragEnter={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setIsAudioDragging(true);
                                        }}
                                        onDragLeave={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setIsAudioDragging(false);
                                        }}
                                        onDrop={handleAudioDrop}
                                        className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all group ${
                                            isAudioDragging
                                                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 ring-4 ring-indigo-500/20 scale-[0.99]'
                                                : audioFile
                                                    ? 'border-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20'
                                                    : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500 dark:hover:border-indigo-400 bg-slate-50 dark:bg-slate-900/50'
                                        }`}
                                    >
                                        <i className={`fas fa-cloud-arrow-up text-3xl mb-2 block transition-colors ${
                                            isAudioDragging ? 'text-indigo-600 scale-110' : audioFile ? 'text-emerald-500' : 'text-slate-400 group-hover:text-indigo-500'
                                        }`}></i>
                                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block truncate">
                                            {audioFile ? audioFile.name : (isAudioDragging ? 'Solte o arquivo de áudio aqui' : 'Arraste e solte o áudio ou clique para selecionar')}
                                        </span>
                                        <span className="text-[11px] text-slate-400 mt-1 block">
                                            Formatos suportados: MP3, WAV, FLAC, M4A, OGG
                                        </span>
                                        <input
                                            ref={audioInputRef}
                                            type="file"
                                            accept="audio/*"
                                            onChange={handleAudioChange}
                                            className="hidden"
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400">
                                            <i className="fas fa-music text-indigo-500 mr-1"></i> Escolha uma Música Cadastrada *
                                        </label>
                                        {selectedTrackId && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedTrackId(null);
                                                    setAudioUrl(null);
                                                }}
                                                className="text-[11px] text-rose-500 hover:text-rose-600 font-semibold flex items-center gap-1 cursor-pointer"
                                            >
                                                <i className="fas fa-trash-can text-[10px]"></i> Limpar
                                            </button>
                                        )}
                                    </div>

                                    {/* Campo de Busca no Catálogo */}
                                    <div className="relative mb-2">
                                        <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                        <input
                                            type="text"
                                            value={catalogSearch}
                                            onChange={(e) => setCatalogSearch(e.target.value)}
                                            placeholder="Buscar música por título..."
                                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                                        />
                                    </div>

                                    {/* Lista de Músicas com Scroll */}
                                    <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 rounded-2xl border border-slate-200 dark:border-slate-700 p-2 bg-slate-50/50 dark:bg-slate-900/40">
                                        {userMusics.length === 0 ? (
                                            <div className="p-8 text-center text-slate-500 text-xs">
                                                <i className="fas fa-music text-2xl mb-2 text-slate-400 block"></i>
                                                Nenhuma música cadastrada com áudio. Use a aba de Upload.
                                            </div>
                                        ) : (
                                            userMusics
                                                .filter(m => (m.title || '').toLowerCase().includes(catalogSearch.toLowerCase()))
                                                .map((track) => {
                                                    const isSelected = selectedTrackId === track.id;
                                                    const isPreviewing = previewAudioTrackId === track.id;
                                                    return (
                                                        <div
                                                            key={track.id}
                                                            onClick={() => {
                                                                setSelectedTrackId(track.id);
                                                                if (track.audio_url) {
                                                                    setAudioUrl(track.audio_url);
                                                                }
                                                                if (track.lyrics && !subtitleText.trim()) {
                                                                    setSubtitleText(track.lyrics);
                                                                }
                                                            }}
                                                            className={`p-2 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                                                                isSelected
                                                                    ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 ring-2 ring-indigo-500/30'
                                                                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                {track.cover_image ? (
                                                                    <img
                                                                        src={track.cover_image}
                                                                        alt={track.title}
                                                                        className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-300 dark:border-slate-700"
                                                                    />
                                                                ) : (
                                                                    <div className="w-9 h-9 rounded-lg bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-500 flex items-center justify-center shrink-0">
                                                                        <i className="fas fa-music text-xs"></i>
                                                                    </div>
                                                                )}
                                                                <div className="min-w-0">
                                                                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                                                        {track.title}
                                                                    </h4>
                                                                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500">
                                                                        {track.duration && (
                                                                            <span>
                                                                                <i className="far fa-clock mr-0.5"></i> {formatTime(track.duration)}
                                                                            </span>
                                                                        )}
                                                                        {track.lyrics && (
                                                                            <span className="px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-bold">
                                                                                Letra
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-2 shrink-0">
                                                                {track.audio_url && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleToggleCatalogPreview(track);
                                                                        }}
                                                                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-colors cursor-pointer ${
                                                                            isPreviewing
                                                                                ? 'bg-amber-400 text-slate-950 font-bold shadow'
                                                                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-indigo-600 hover:text-white'
                                                                        }`}
                                                                        title={isPreviewing ? 'Pausar áudio' : 'Ouvir prévia'}
                                                                    >
                                                                        <i className={`fas ${isPreviewing ? 'fa-pause' : 'fa-play'} text-[10px]`}></i>
                                                                    </button>
                                                                )}
                                                                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                                                    isSelected
                                                                        ? 'border-indigo-600 bg-indigo-600 text-white'
                                                                        : 'border-slate-300 dark:border-slate-600'
                                                                }`}>
                                                                    {isSelected && <i className="fas fa-check text-[8px]"></i>}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Subtitle / Lyrics Input */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400">
                                        <i className="fas fa-closed-captioning text-indigo-500 mr-1"></i> Legenda Sincronizada / Letra
                                    </label>
                                    <div className="flex items-center gap-3">
                                        {subtitleFile && !showSubtitleTextInput && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSubtitleFile(null);
                                                    if (subtitleInputRef.current) subtitleInputRef.current.value = '';
                                                }}
                                                className="text-[11px] text-rose-500 hover:text-rose-600 font-semibold flex items-center gap-1 cursor-pointer"
                                            >
                                                <i className="fas fa-trash-can text-[10px]"></i> Remover
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setShowSubtitleTextInput(!showSubtitleTextInput)}
                                            className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold cursor-pointer"
                                        >
                                            {showSubtitleTextInput ? 'Fazer upload de arquivo' : 'Digitar / colar texto'}
                                        </button>
                                    </div>
                                </div>

                                {showSubtitleTextInput ? (
                                    <textarea
                                        value={subtitleText}
                                        onChange={(e) => setSubtitleText(e.target.value)}
                                        placeholder="Cole a letra ou conteúdo SRT/VTT aqui..."
                                        rows={4}
                                        className="w-full text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                ) : (
                                    <div
                                        onClick={() => subtitleInputRef.current?.click()}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setIsSubtitleDragging(true);
                                        }}
                                        onDragEnter={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setIsSubtitleDragging(true);
                                        }}
                                        onDragLeave={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setIsSubtitleDragging(false);
                                        }}
                                        onDrop={handleSubtitleDrop}
                                        className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all group ${
                                            isSubtitleDragging
                                                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 ring-4 ring-indigo-500/20 scale-[0.99]'
                                                : subtitleFile
                                                    ? 'border-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20'
                                                    : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500 dark:hover:border-indigo-400 bg-slate-50 dark:bg-slate-900/50'
                                        }`}
                                    >
                                        <i className={`fas fa-file-lines text-3xl mb-2 block transition-colors ${
                                            isSubtitleDragging ? 'text-indigo-600 scale-110' : subtitleFile ? 'text-emerald-500' : 'text-slate-400 group-hover:text-indigo-500'
                                        }`}></i>
                                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block truncate">
                                            {subtitleFile ? subtitleFile.name : (isSubtitleDragging ? 'Solte o arquivo de legenda aqui' : 'Arraste e solte a legenda (SRT, VTT, JSON) ou clique')}
                                        </span>
                                        <span className="text-[11px] text-slate-400 mt-1 block">
                                            Se omitido, a plataforma transcreve automaticamente.
                                        </span>
                                        <input
                                            ref={subtitleInputRef}
                                            type="file"
                                            accept=".srt,.vtt,.json,.txt"
                                            onChange={handleSubtitleChange}
                                            className="hidden"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Analysis Settings */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-700/50">
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-2">
                                    <i className="fas fa-key text-indigo-500 mr-1"></i> Tonalidade Guia / Tom
                                </label>
                                <select
                                    value={customKey}
                                    onChange={(e) => setCustomKey(e.target.value)}
                                    className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="auto">Auto (Identificar Automaticamente por IA)</option>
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
                                <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-2">
                                    <i className="fas fa-layer-group text-indigo-500 mr-1"></i> Formato de Exibição
                                </label>
                                <select
                                    value={displayMode}
                                    onChange={(e) => setDisplayMode(e.target.value)}
                                    className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="simple">Simple (Tríades: A, D, E, Bm)</option>
                                    <option value="intermediate">Intermediate (Inversões: A/C#, D/F#, E7)</option>
                                    <option value="advanced">Advanced (Tétrades ricas: A7M, Bm7)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-2">
                                    <i className="fas fa-sliders text-indigo-500 mr-1"></i> Precisão da Análise
                                </label>
                                <select
                                    value={mode}
                                    onChange={(e) => setMode(e.target.value)}
                                    className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="accurate">Accurate (Alta Precisão HPCP + HMM)</option>
                                    <option value="fast">Fast (Análise Rápida)</option>
                                </select>
                            </div>
                        </div>

                        {/* Submit Button & Real-time Worker Progress */}
                        <div className="space-y-3">
                            <button
                                type="submit"
                                disabled={loading || (sourceMode === 'upload' ? !audioFile : !selectedTrackId)}
                                className={`w-full py-4 rounded-2xl font-black text-sm tracking-wider uppercase text-white shadow-xl transition-all flex items-center justify-center gap-3 ${
                                    loading || (sourceMode === 'upload' ? !audioFile : !selectedTrackId)
                                        ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed'
                                        : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-indigo-500/25 active:scale-[0.99] cursor-pointer'
                                }`}
                            >
                                {loading ? (
                                    <>
                                        <i className="fas fa-circle-notch fa-spin text-lg"></i>
                                        <span>{progressStep || 'Processando no Worker...'} {progressPercent > 0 ? `(${progressPercent}%)` : ''}</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-wand-magic-sparkles text-lg"></i>
                                        <span>Analisar Música & Gerar Cifra</span>
                                    </>
                                )}
                            </button>

                            {loading && (
                                <div className="bg-slate-50 dark:bg-slate-900/80 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                                        <span className="flex items-center gap-2">
                                            <span className="relative flex h-2.5 w-2.5">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
                                            </span>
                                            <span>{progressStep || 'Executando etapas no worker...'}</span>
                                        </span>
                                        <span className="font-mono text-indigo-600 dark:text-indigo-400 font-black">{progressPercent}%</span>
                                    </div>
                                    <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                                        <div 
                                            className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 h-2.5 rounded-full transition-all duration-500 ease-out" 
                                            style={{ width: `${Math.max(6, progressPercent)}%` }}
                                        ></div>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                                        <span>Fila Assíncrona</span>
                                        <span>Análise Harmônica HPCP</span>
                                        <span>Sincronização</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </form>
                </div>

                {/* Histórico de Análises Recentes */}
                {jobsList && jobsList.length > 0 && (
                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-700 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                                    <i className="fas fa-history text-xs"></i>
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Análises Harmônicas Recentes
                                    </h3>
                                    <p className="text-[11px] text-slate-400">
                                        Suas cifras geradas pelo worker ficam salvas para consulta imediata
                                    </p>
                                </div>
                            </div>
                            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-700 rounded-full text-slate-600 dark:text-slate-300">
                                {jobsList.length} registro(s)
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {jobsList.slice(0, 6).map((job) => {
                                const isCurrent = jobId === job.uuid;
                                const isBusy = ['pending', 'downloading', 'processing', 'uploading'].includes(job.status);
                                const isCompleted = job.status === 'completed';
                                const isFailed = job.status === 'failed';

                                return (
                                    <div
                                        key={job.id || job.uuid}
                                        className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                                            isCurrent
                                                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 ring-1 ring-indigo-500'
                                                : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-600'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0 flex-1">
                                                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate" title={job.title || 'Música'}>
                                                    {job.title || 'Música'}
                                                </h4>
                                                <p className="text-[10px] text-slate-400 truncate mt-0.5" title={job.original_filename || ''}>
                                                    {job.original_filename || 'Arquivo de áudio'}
                                                </p>
                                            </div>
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                                isCompleted
                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                                                    : isFailed
                                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                                                        : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400'
                                            }`}>
                                                {isBusy && <i className="fas fa-circle-notch fa-spin text-[8px]"></i>}
                                                {isCompleted ? 'Pronto' : isFailed ? 'Falhou' : `${job.progress || 0}%`}
                                            </span>
                                        </div>

                                        {isBusy && (
                                            <div className="space-y-1">
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                                    {job.status_message || 'Aguardando processamento...'}
                                                </div>
                                                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                                                    <div 
                                                        className="bg-indigo-600 h-1.5 rounded-full transition-all"
                                                        style={{ width: `${Math.max(5, job.progress || 0)}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                                            <span className="text-[10px] text-slate-400">
                                                {job.created_at ? new Date(job.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {isCompleted && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleLoadJob(job)}
                                                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <i className="fas fa-eye text-[10px]"></i>
                                                        <span>Abrir Cifra</span>
                                                    </button>
                                                )}
                                                {isFailed && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRetryJob(job)}
                                                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <i className="fas fa-rotate-left text-[10px]"></i>
                                                        <span>Tentar</span>
                                                    </button>
                                                )}
                                                {isBusy && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleLoadJob(job)}
                                                        className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <i className="fas fa-arrows-rotate text-[10px]"></i>
                                                        <span>Acompanhar</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Sticky Audio Player Bar (Acompanha a Rolagem abaixo da Top Bar + Sintetizador MIDI Sincronizado) */}
                {audioUrl && (
                    <div className="sticky top-[72px] sm:top-[85px] z-50 bg-slate-900/95 backdrop-blur-md text-white p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-700/80 shadow-2xl transition-all">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    if (!audioRef.current) return;
                                    if (audioRef.current.paused) {
                                        audioRef.current.play().catch(e => console.warn(e));
                                    } else {
                                        audioRef.current.pause();
                                    }
                                }}
                                className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center text-white shadow-md shrink-0 cursor-pointer transition-transform active:scale-95"
                                title={isAudioPlaying ? "Pausar música (Barra de Espaço)" : "Reproduzir música (Barra de Espaço)"}
                            >
                                <i className={`fas ${isAudioPlaying ? 'fa-pause' : 'fa-play'} text-sm`}></i>
                            </button>
                            <div>
                                <div className="text-xs font-bold text-slate-100 flex items-center gap-2">
                                    {audioFile?.name || (userMusics.find(m => m.id === selectedTrackId)?.title) || 'Música Carregada'}
                                    {activeChordName && (
                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-400 text-slate-950 shadow">
                                            Acorde atual: {activeChordName}
                                        </span>
                                    )}
                                </div>
                                <div className="text-[10px] text-indigo-300">Áudio sincronizado com a letra e cifras</div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end flex-wrap sm:flex-nowrap">
                            {/* Status do Tom do Áudio (Pitch Shifting em Tempo Real SoundTouch WSOLA) */}
                            <div
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                                    audioPitchShift !== 0
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 ring-2 ring-indigo-400'
                                        : 'bg-slate-800 text-slate-300 border border-slate-700'
                                }`}
                                title={
                                    audioPitchShift !== 0
                                        ? `Áudio transposto em tempo real (${audioPitchShift > 0 ? `+${audioPitchShift}` : audioPitchShift} semitons) para coincidir com o tom ${displayedKey}`
                                        : `Áudio no tom original da gravação (${displayedKey})`
                                }
                            >
                                <i className="fas fa-headphones"></i>
                                <span>Áudio: {displayedKey}</span>
                                {audioPitchShift !== 0 && (
                                    <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md font-extrabold tracking-wide">
                                        {audioPitchShift > 0 ? `+${audioPitchShift}` : audioPitchShift} st
                                    </span>
                                )}
                            </div>

                            {/* Toggle de Harmonia MIDI Sincronizada */}
                            {result?.chords && (
                                <button
                                    type="button"
                                    onClick={() => setMidiSyncEnabled(!midiSyncEnabled)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                                        midiSyncEnabled
                                            ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400'
                                            : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
                                    }`}
                                    title="Tocar áudio sintetizado do acorde em tempo real durante a música"
                                >
                                    <i className={`fas ${midiSyncEnabled ? 'fa-volume-high' : 'fa-volume-xmark'}`}></i>
                                    {midiSyncEnabled ? 'Harmonia MIDI: ON' : 'Harmonia MIDI: OFF'}
                                </button>
                            )}

                            {/* Controle Integrado de Metrônomo e Sincronização do 1º Tempo */}
                            <div className="flex items-center bg-slate-800 rounded-xl border border-slate-700 p-0.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={toggleMetronome}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                        metronomeActive
                                            ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/30 ring-2 ring-amber-300'
                                            : 'text-slate-300 hover:text-white'
                                    }`}
                                    title={`Ativar metrônomo sonoro sincronizado com ${Math.round(result?.music?.bpm || 120)} BPM em ${result?.music?.time_signature || '4/4'}`}
                                >
                                    <i className={`fas fa-stopwatch ${metronomeActive ? 'animate-bounce text-slate-950' : ''}`}></i>
                                    {metronomeActive ? 'Metrônomo: ON' : 'Metrônomo: OFF'}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setIsMetronomeModalOpen(true)}
                                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-amber-400 hover:text-amber-300 hover:bg-slate-700/60 transition-colors flex items-center gap-1.5 border-l border-slate-700 cursor-pointer"
                                    title="Calibrar Início do 1º Tempo / Sincronizar Silêncio Inicial e Anacruse da Canção"
                                >
                                    <i className="fas fa-sliders text-[10px]"></i>
                                    <span>{beatOffset > 0 ? `${Math.round(beatOffset * 1000)}ms` : '0ms'}</span>
                                    {startBeat > 1 && (
                                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase tracking-tight">
                                            T{startBeat} Anacruse
                                        </span>
                                    )}
                                </button>
                            </div>

                            <audio
                                ref={audioRef}
                                src={audioUrl}
                                crossOrigin="anonymous"
                                controls
                                onTimeUpdate={handleTimeUpdate}
                                onPlay={handleAudioPlay}
                                onPause={handleAudioPause}
                                onSeeked={handleAudioSeeked}
                                onEnded={handleAudioEnded}
                                className="w-full sm:w-72 h-9 rounded-lg"
                            />

                            {/* Botão Baixar Áudio Transposto no Tom Atual */}
                            <button
                                type="button"
                                disabled={isDownloadingAudio || (!audioUrl && !audioFile)}
                                onClick={handleDownloadTransposedAudio}
                                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-indigo-600/30 cursor-pointer hover:scale-105 active:scale-95 shrink-0"
                                title={`Baixar o áudio da música com a afinação transposta para o tom ${displayedKey}`}
                            >
                                <i className={`fas ${isDownloadingAudio ? 'fa-spinner fa-spin' : 'fa-download'} text-[11px]`}></i>
                                <span>Baixar Áudio ({displayedKey})</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* Results View */}
                {result && (
                    <div className="space-y-6 animate-in fade-in duration-500">
                        
                        {/* KPI Cards (6 Cards: Tom, BPM, Fórmula de Compasso, Armadura, Confiança, Tempo) */}
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                            {/* 1. Tom Principal */}
                            <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 text-center flex flex-col justify-between items-center relative group hover:border-indigo-400 dark:hover:border-indigo-500 transition-all duration-200">
                                <div className="flex items-center justify-center gap-1.5 w-full">
                                    <span className="text-[10px] uppercase font-bold text-slate-400">Tom Principal</span>
                                    <button
                                        type="button"
                                        onClick={openKeyModal}
                                        className="text-slate-400 hover:text-indigo-500 transition-colors p-0.5"
                                        title="Alterar Tom / Transpor"
                                    >
                                        <i className="fas fa-pen text-[9px]"></i>
                                    </button>
                                </div>
                                <div className="flex-1 flex items-center justify-center my-1 w-full">
                                    <div 
                                        onClick={openKeyModal}
                                        className="text-2xl font-black text-indigo-600 dark:text-indigo-400 cursor-pointer hover:scale-105 transition-transform" 
                                        title="Clique para alterar tom"
                                    >
                                        {displayedKey}
                                    </div>
                                </div>
                                <div className="mt-auto w-full">
                                    <span 
                                        onClick={openKeyModal}
                                        className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight cursor-pointer hover:text-indigo-500 transition-colors"
                                    >
                                        Modo {((displayedKey !== '-' ? displayedKey : result.music?.key) || '').endsWith('m') || result.music?.mode === 'minor' ? 'Menor' : 'Maior'} <span className="text-[9px] opacity-75">(clique p/ transpor)</span>
                                    </span>
                                </div>
                            </div>

                            {/* 2. Andamento BPM */}
                            <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 text-center flex flex-col justify-between items-center relative group hover:border-amber-400 dark:hover:border-amber-500 transition-all duration-200">
                                <div className="flex items-center justify-center gap-1.5 w-full">
                                    <span className="text-[10px] uppercase font-bold text-slate-400">Andamento</span>
                                    <button
                                        type="button"
                                        onClick={openBpmModal}
                                        className="text-slate-400 hover:text-amber-500 transition-colors p-0.5"
                                        title="Editar BPM"
                                    >
                                        <i className="fas fa-pen text-[9px]"></i>
                                    </button>
                                </div>
                                <div className="flex-1 flex items-center justify-center my-1 w-full">
                                    <div className="flex items-center justify-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleBpmStep(-1)}
                                            className="w-5 h-5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-amber-500 text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
                                            title="Diminuir 1 BPM"
                                        >
                                            -
                                        </button>
                                        <div 
                                            onClick={openBpmModal}
                                            className="text-2xl font-black text-amber-500 cursor-pointer hover:scale-105 transition-transform"
                                            title="Clique para digitar o BPM"
                                        >
                                            {Math.round(result.music?.bpm || 120)}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleBpmStep(1)}
                                            className="w-5 h-5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-amber-500 text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
                                            title="Aumentar 1 BPM"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                                <div className="mt-auto w-full">
                                    <span 
                                        onClick={openBpmModal}
                                        className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight cursor-pointer hover:text-amber-500 transition-colors"
                                        title="Clique para editar"
                                    >
                                        BPM <span className="text-[9px] opacity-75">(clique p/ editar)</span>
                                    </span>
                                </div>
                            </div>

                            {/* 3. Fórmula de Compasso */}
                            <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 text-center flex flex-col justify-between items-center relative group hover:border-blue-400 dark:hover:border-blue-500 transition-all duration-200">
                                <div className="flex items-center justify-center gap-1.5 w-full">
                                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Fórmula de Compasso</span>
                                    <button
                                        type="button"
                                        onClick={() => setIsTimeSigModalOpen(true)}
                                        className="text-slate-400 hover:text-blue-500 transition-colors p-0.5"
                                        title="Editar Fórmula de Compasso"
                                    >
                                        <i className="fas fa-pen text-[9px]"></i>
                                    </button>
                                </div>
                                <div className="flex-1 flex items-center justify-center my-1 w-full">
                                    <div 
                                        onClick={() => setIsTimeSigModalOpen(true)}
                                        className="text-2xl font-black text-blue-500 cursor-pointer hover:scale-105 transition-transform flex items-center justify-center gap-1.5"
                                        title="Clique para alterar a fórmula de compasso (3/4, 4/4, 2/4, 6/8)"
                                    >
                                        <span>{result.music?.time_signature || '4/4'}</span>
                                        <i className="fas fa-edit text-xs text-blue-400 opacity-60 group-hover:opacity-100 transition-opacity"></i>
                                    </div>
                                </div>
                                <div className="mt-auto w-full">
                                    <span 
                                        onClick={() => setIsTimeSigModalOpen(true)}
                                        className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight cursor-pointer hover:text-blue-500 transition-colors"
                                        title="Clique para editar"
                                    >
                                        {result.music?.time_signature_name || 'Quaternário'} <span className="text-[9px] opacity-75">(clique p/ editar)</span>
                                    </span>
                                </div>
                            </div>

                            {/* 4. Armadura da Clave na Notação Musical Tradicional (Pauta de 5 Linhas, Clave de Sol e Acidentes) */}
                            <div className="bg-white dark:bg-slate-800 p-2.5 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 text-center flex flex-col justify-between items-center relative group hover:border-slate-400 dark:hover:border-slate-500 transition-all duration-200">
                                <div className="flex items-center justify-center gap-1.5 w-full">
                                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Armadura da Clave</span>
                                </div>
                                <div className="flex-1 flex items-center justify-center my-0.5 w-full">
                                    <KeySignatureStaff
                                        keyName={displayedKey !== '-' ? displayedKey : (result.music?.key || 'C')}
                                        mode={result.music?.mode || (((displayedKey !== '-' ? displayedKey : result.music?.key) || '').endsWith('m') ? 'minor' : 'major')}
                                    />
                                </div>
                                <div className="mt-auto w-full">
                                    {(() => {
                                        const activeKey = displayedKey !== '-' ? displayedKey : (result.music?.key || 'C');
                                        const sig = getKeySigInfo(activeKey, result.music?.mode);
                                        return (
                                            <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 block truncate max-w-full leading-tight" title={sig.desc}>
                                                {sig.desc}
                                            </span>
                                        );
                                    })()}
                                </div>
                            </div>

                            {/* 5. Confiança Geral */}
                            <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 text-center flex flex-col justify-between items-center relative group hover:border-emerald-400 dark:hover:border-emerald-500 transition-all duration-200">
                                <div className="flex items-center justify-center gap-1.5 w-full">
                                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Confiança</span>
                                </div>
                                <div className="flex-1 flex items-center justify-center my-1 w-full">
                                    <div className="text-2xl font-black text-emerald-500">
                                        {Math.round((result.quality?.overall_confidence || 0.90) * 100)}%
                                    </div>
                                </div>
                                <div className="mt-auto w-full">
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight">
                                        Precisão algorítmica
                                    </span>
                                </div>
                            </div>

                            {/* 6. Tempo Processado */}
                            <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 text-center flex flex-col justify-between items-center relative group hover:border-purple-400 dark:hover:border-purple-500 transition-all duration-200">
                                <div className="flex items-center justify-center gap-1.5 w-full">
                                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Processamento</span>
                                </div>
                                <div className="flex-1 flex items-center justify-center my-1 w-full">
                                    <div className="text-2xl font-black text-purple-500">
                                        {result.processing?.processing_time_seconds || 0.5}s
                                    </div>
                                </div>
                                <div className="mt-auto w-full">
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight">
                                        DSP Local
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Chord Sheet Viewer Card */}
                        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-700">
                            
                            {/* Toolbar */}
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-4 mb-6">
                                
                                {/* Tabs */}
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('cifra')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                            activeTab === 'cifra'
                                                ? 'bg-indigo-600 text-white shadow-md'
                                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        <i className="fas fa-align-left mr-1.5"></i> Cifra Formatada
                                    </button>

                                    <a
                                        href="/ferramentas/criador-melodias"
                                        className="px-4 py-2 rounded-xl text-xs font-bold transition-all bg-purple-50 hover:bg-purple-100/90 text-purple-700 border border-purple-200 dark:bg-purple-950/50 dark:hover:bg-purple-900/70 dark:text-purple-300 dark:border-purple-800/60 flex items-center gap-2 shadow-xs group"
                                        title="Abrir o Criador de Melodias com gravação ao vivo e Piano Roll Studio"
                                    >
                                        <i className="fas fa-music text-purple-600 dark:text-purple-400 transition-transform group-hover:scale-110"></i>
                                        <span>Criador de Melodias (Piano Roll)</span>
                                        <i className="fas fa-external-link-alt text-[9px] text-purple-500/80 dark:text-purple-400/80"></i>
                                    </a>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('instrumentos')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                            activeTab === 'instrumentos'
                                                ? 'bg-indigo-600 text-white shadow-md'
                                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        <i className="fas fa-guitar mr-1.5"></i> Acordes nos Instrumentos
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('acordes')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                            activeTab === 'acordes'
                                                ? 'bg-indigo-600 text-white shadow-md'
                                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        <i className="fas fa-list-ol mr-1.5"></i> Tabela Harmônica
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('transcricao')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                            activeTab === 'transcricao'
                                                ? 'bg-indigo-600 text-white shadow-md'
                                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        <i className="fas fa-closed-captioning mr-1.5"></i> Transcrição da Letra
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('json')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                            activeTab === 'json'
                                                ? 'bg-indigo-600 text-white shadow-md'
                                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        <i className="fas fa-code mr-1.5"></i> JSON
                                    </button>
                                </div>

                                {/* Controls: Instrument Switcher, 2 Columns Toggle, Transpose, Font Size & Downloads */}
                                <div className="flex flex-wrap items-center gap-2">
                                    
                                    {/* Instrument Quick Switcher (para tooltips e dicionário) */}
                                    <div className="flex items-center bg-slate-100 dark:bg-slate-900 rounded-xl p-1 border border-slate-200 dark:border-slate-700">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedInstrument('violao')}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                                                selectedInstrument === 'violao'
                                                    ? 'bg-indigo-600 text-white shadow-sm'
                                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'
                                            }`}
                                            title="Diagramas de Violão"
                                        >
                                            <i className="fas fa-guitar text-[10px]"></i> Violão
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedInstrument('teclado')}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                                                selectedInstrument === 'teclado'
                                                    ? 'bg-indigo-600 text-white shadow-sm'
                                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'
                                            }`}
                                            title="Diagramas de Teclado/Piano"
                                        >
                                            <i className="fas fa-keyboard text-[10px]"></i> Piano
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedInstrument('ukulele')}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                                                selectedInstrument === 'ukulele'
                                                    ? 'bg-indigo-600 text-white shadow-sm'
                                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'
                                            }`}
                                            title="Diagramas de Ukulele"
                                        >
                                            <i className="fas fa-music text-[10px]"></i> Uke
                                        </button>
                                    </div>

                                    {/* 2 Columns Toggle */}
                                    {activeTab === 'cifra' && (
                                        <button
                                            type="button"
                                            onClick={() => setTwoColumns(!twoColumns)}
                                            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                                twoColumns
                                                    ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
                                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                                            }`}
                                            title="Alternar entre 1 coluna e 2 colunas"
                                        >
                                            <i className={`fas ${twoColumns ? 'fa-table-columns' : 'fa-bars'}`}></i>
                                            {twoColumns ? '2 Colunas' : '1 Coluna'}
                                        </button>
                                    )}

                                    {/* Transposer */}
                                    <div className="flex items-center bg-slate-100 dark:bg-slate-900 rounded-xl p-1 border border-slate-200 dark:border-slate-700">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                try { audioPitchEngine.resume(); } catch (e) {}
                                                setTransposeOffset(prev => prev - 1);
                                                setHasUnsavedChanges(true);
                                            }}
                                            className="w-7 h-7 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center text-slate-700 dark:text-slate-300"
                                            title="Descer meio tom (-1)"
                                        >
                                            -1
                                        </button>
                                        <span className="px-2 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                                            {transposeOffset > 0 ? `+${transposeOffset}` : transposeOffset}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                try { audioPitchEngine.resume(); } catch (e) {}
                                                setTransposeOffset(prev => prev + 1);
                                                setHasUnsavedChanges(true);
                                            }}
                                            className="w-7 h-7 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center text-slate-700 dark:text-slate-300"
                                            title="Subir meio tom (+1)"
                                        >
                                            +1
                                        </button>
                                    </div>

                                    {/* Font Sizer */}
                                    <div className="flex items-center bg-slate-100 dark:bg-slate-900 rounded-xl p-1 border border-slate-200 dark:border-slate-700">
                                        <button
                                            type="button"
                                            onClick={() => setFontSize(prev => Math.max(10, prev - 1))}
                                            className="w-7 h-7 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center text-slate-700 dark:text-slate-300"
                                        >
                                            A-
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFontSize(prev => Math.min(22, prev + 1))}
                                            className="w-7 h-7 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center text-slate-700 dark:text-slate-300"
                                        >
                                            A+
                                        </button>
                                    </div>

                                    {/* Botão de Suavização Harmônica (Limpar micro-acordes transitórios) */}
                                    <button
                                        type="button"
                                        onClick={handleCleanTransientChords}
                                        className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                        title="Consolida repetições e remove micro-acordes transitórios muito curtos"
                                    >
                                        <i className="fas fa-wand-magic-sparkles text-indigo-500"></i> Suavizar Harmonia
                                    </button>

                                    {/* Botão Adicionar Nova Seção à Cifra */}
                                    <button
                                        type="button"
                                        onClick={() => handleOpenAddSectionModal()}
                                        className="px-3 py-2 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/60 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs hover:scale-[1.02]"
                                        title="Adicionar uma nova seção à música ([Refrão], [Verso], [Solo], [Ponte]...)"
                                    >
                                        <i className="fas fa-folder-plus text-indigo-500"></i>
                                        <span>+ Seção</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleCopy}
                                        className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                    >
                                        <i className="far fa-copy"></i> Copiar
                                    </button>

                                    {jobId && (
                                        <button
                                            type="button"
                                            disabled={savingCifra || isAutoSaving}
                                            onClick={() => handleSaveCifra({ silent: false })}
                                            className={`px-3.5 py-2 rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-75 ${
                                                (savingCifra || isAutoSaving)
                                                    ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                                                    : hasUnsavedChanges
                                                        ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/20 animate-pulse'
                                                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                                            }`}
                                            title={hasUnsavedChanges ? "Existem alterações não salvas (Auto-save ativo em 1.5s). Clique ou pressione Ctrl+S para salvar agora." : (lastSavedAt ? `Todas as alterações salvas às ${lastSavedAt.toLocaleTimeString()}` : "Todas as alterações estão salvas no banco de dados.")}
                                        >
                                            {(savingCifra || isAutoSaving) ? (
                                                <>
                                                    <i className="fas fa-spinner fa-spin text-xs"></i>
                                                    <span>Salvando...</span>
                                                </>
                                            ) : hasUnsavedChanges ? (
                                                <>
                                                    <i className="fas fa-exclamation-circle text-xs"></i>
                                                    <span>Salvar Alterações</span>
                                                    <kbd className="hidden sm:inline-block ml-1 px-1 py-0.2 text-[9px] bg-white/20 rounded font-mono">Ctrl+S</kbd>
                                                </>
                                            ) : (
                                                <>
                                                    <i className="fas fa-check-circle text-xs"></i>
                                                    <span>Salvo no Banco</span>
                                                </>
                                            )}
                                        </button>
                                    )}

                                    {(jobId || (editableSections && editableSections.length > 0)) && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => handleDownload('txt')}
                                                className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                                title="Baixar TXT com as edições atuais"
                                            >
                                                TXT
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDownload('md')}
                                                className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                                title="Baixar Markdown com as edições atuais"
                                            >
                                                MD
                                            </button>
                                            <button
                                                type="button"
                                                disabled={downloadingPdf}
                                                onClick={() => handleDownload('pdf')}
                                                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                                                title="Baixar PDF atualizado com todas as edições"
                                            >
                                                {downloadingPdf ? (
                                                    <>
                                                        <i className="fas fa-spinner fa-spin"></i>
                                                        <span>Gerando...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className="fas fa-file-pdf"></i>
                                                        <span>PDF</span>
                                                    </>
                                                )}
                                            </button>

                                            {(audioUrl || audioFile) && (
                                                <button
                                                    type="button"
                                                    disabled={isDownloadingAudio}
                                                    onClick={handleDownloadTransposedAudio}
                                                    className="px-3.5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                                                    title={`Baixar o áudio da música com a afinação transposta para o tom ${displayedKey}`}
                                                >
                                                    <i className={`fas ${isDownloadingAudio ? 'fa-spinner fa-spin' : 'fa-file-audio'}`}></i>
                                                    <span>Áudio ({displayedKey})</span>
                                                </button>
                                            )}
                                        </>
                                    )}

                                    {jobId && (
                                        <>
                                            {/* Menu de Download MIDI com Escolhas (Completo, Harmonia, Melodia) */}
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowMidiMenu(!showMidiMenu)}
                                                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                                                    title="Escolher tipo de arquivo MIDI para download"
                                                >
                                                    <i className="fas fa-music"></i> MIDI <i className="fas fa-chevron-down text-[10px] ml-0.5"></i>
                                                </button>

                                                {showMidiMenu && (
                                                    <div className="absolute right-0 top-full mt-1.5 w-56 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl z-50 p-1.5 text-xs">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDownload('midi_all')}
                                                            className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-indigo-600 hover:text-white font-bold transition-all flex items-center gap-2"
                                                        >
                                                            <i className="fas fa-layer-group text-indigo-400"></i>
                                                            <span>MIDI Completo (Harmonia + Melodia)</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDownload('midi_harmony')}
                                                            className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-emerald-600 hover:text-white font-bold transition-all flex items-center gap-2"
                                                        >
                                                            <i className="fas fa-guitar text-emerald-400"></i>
                                                            <span>Apenas Harmonia (Acordes)</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDownload('midi_melody')}
                                                            className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-purple-600 hover:text-white font-bold transition-all flex items-center gap-2"
                                                        >
                                                            <i className="fas fa-microphone-lines text-purple-400"></i>
                                                            <span>Apenas Melodia Vocal</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Tab: Cifra Formatada (com Cores, Cabeçalho e Diagrama no Hover) */}
                            {activeTab === 'cifra' && (
                                <div className="p-6 bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-inner">
                                    
                                    {/* Cabeçalho da Música (Título, Tom, BPM, Compasso) */}
                                    <div className="border-b border-slate-800 pb-4 mb-6">
                                        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                                            {result.chord_sheet?.title || 'Música'}
                                        </h2>
                                        <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-400 mt-1.5">
                                            <span>
                                                <span className="text-slate-500 uppercase tracking-wider">Tom:</span>{' '}
                                                <b className="text-indigo-400">{displayedKey} {result.music?.mode === 'major' ? 'Maior' : 'Menor'}</b>
                                            </span>
                                            <span className="text-slate-600">•</span>
                                            <span 
                                                onClick={openBpmModal}
                                                className="cursor-pointer hover:text-amber-300 transition-colors inline-flex items-center gap-1 group/bpm"
                                                title="Clique para editar o BPM"
                                            >
                                                <span className="text-slate-500 uppercase tracking-wider">Andamento:</span>{' '}
                                                <b className="text-amber-400 group-hover/bpm:underline">{Math.round(result.music?.bpm || 120)} BPM</b>
                                                <i className="fas fa-pen text-[9px] text-slate-500 group-hover/bpm:text-amber-400 ml-0.5"></i>
                                            </span>
                                            <span className="text-slate-600">•</span>
                                            <span>
                                                <span className="text-slate-500 uppercase tracking-wider">Compasso:</span>{' '}
                                                <b className="text-blue-400">{result.music?.time_signature || '4/4'}</b>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Conteúdo da Cifra Formatada */}
                                    {twoColumns && songBlocks.length > 0 ? (
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                                            <div className="space-y-4">
                                                {col1Blocks.map((b, idx) => renderBlock(b, idx))}
                                            </div>
                                            <div className="space-y-4">
                                                {col2Blocks.map((b, idx) => renderBlock(b, idx + 1000))}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {songBlocks.length > 0 ? (
                                                songBlocks.map((b, idx) => renderBlock(b, idx))
                                            ) : (
                                                <pre
                                                    style={{ fontSize: `${fontSize}px` }}
                                                    className="font-mono leading-relaxed tracking-wide whitespace-pre text-slate-100"
                                                >
                                                    {transposeOffset === 0
                                                        ? result.chord_sheet?.raw_text
                                                        : transposeText(result.chord_sheet?.raw_text || '', transposeOffset)
                                                    }
                                                </pre>
                                            )}
                                        </div>
                                    )}

                                    {/* Botão no Rodapé da Cifra para Adicionar Seção */}
                                    <div className="pt-4 border-t border-slate-800/60 mt-6">
                                        <button
                                            type="button"
                                            onClick={() => handleOpenAddSectionModal()}
                                            className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-indigo-500/30 hover:border-indigo-400 bg-indigo-950/20 hover:bg-indigo-900/20 text-indigo-300 hover:text-indigo-100 font-bold text-xs flex items-center justify-center gap-2.5 transition-all cursor-pointer group shadow-inner"
                                        >
                                            <div className="w-6 h-6 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                                                <i className="fas fa-plus text-xs"></i>
                                            </div>
                                            <span>Adicionar Nova Seção à Música ([Refrão], [Verso], [Solo], [Ponte]...)</span>
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Tab: Acordes nos Instrumentos (Dicionário Gráfico de Acordes) */}
                            {activeTab === 'instrumentos' && (
                                <div className="space-y-6">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                                        <div>
                                            <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-200 flex items-center gap-2">
                                                <i className="fas fa-guitar text-indigo-600 dark:text-indigo-400"></i>
                                                Dicionário Gráfico de Acordes da Música
                                            </h4>
                                            <p className="text-[11px] text-slate-500 mt-0.5">
                                                Passe o mouse ou clique sobre qualquer acorde para ouvir o som. Tom atual: <b>{displayedKey}</b>.
                                            </p>
                                        </div>

                                        {/* Instrument Switcher */}
                                        <div className="flex items-center gap-1.5 bg-slate-200 dark:bg-slate-800 p-1 rounded-xl">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedInstrument('violao')}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                                    selectedInstrument === 'violao'
                                                        ? 'bg-indigo-600 text-white shadow-sm'
                                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                <i className="fas fa-guitar"></i> Violão / Guitarra
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedInstrument('teclado')}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                                    selectedInstrument === 'teclado'
                                                        ? 'bg-indigo-600 text-white shadow-sm'
                                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                <i className="fas fa-keyboard"></i> Teclado / Piano
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedInstrument('ukulele')}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                                    selectedInstrument === 'ukulele'
                                                        ? 'bg-indigo-600 text-white shadow-sm'
                                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                <i className="fas fa-music"></i> Ukulele
                                            </button>
                                        </div>
                                    </div>

                                    {/* Grid de Diagramas de Acordes */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                                        {uniqueChordsInSong.map((ch, idx) => (
                                            <div
                                                key={idx}
                                                onClick={() => chordAudio.playChord(ch, 1.8, selectedInstrument)}
                                                onMouseEnter={() => chordAudio.playChord(ch, 1.8, selectedInstrument)}
                                                className="flex justify-center cursor-pointer hover:scale-105 transition-transform"
                                                title={`Ouvir acorde ${ch}`}
                                            >
                                                {selectedInstrument === 'violao' && <GuitarFretboardSVG chordName={ch} />}
                                                {selectedInstrument === 'teclado' && <PianoKeyboardSVG chordName={ch} />}
                                                {selectedInstrument === 'ukulele' && <UkuleleFretboardSVG chordName={ch} />}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Tab: Tabela Harmônica */}
                            {activeTab === 'acordes' && (
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                                    <table className="w-full text-xs text-left">
                                        <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-500 font-bold uppercase">
                                            <tr>
                                                <th className="py-3 px-4">Intervalo</th>
                                                <th className="py-3 px-4">Duração</th>
                                                <th className="py-3 px-4">Acorde</th>
                                                <th className="py-3 px-4">Grau Harmônico</th>
                                                <th className="py-3 px-4">Confiança</th>
                                                <th className="py-3 px-4 text-center">Ouvir</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700 font-mono text-slate-700 dark:text-slate-200">
                                            {(result.chords || []).map((c, i) => (
                                                <tr
                                                    key={i}
                                                    className={`hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors ${
                                                        currentTime >= c.start && currentTime < c.end ? 'bg-indigo-50/60 dark:bg-indigo-950/40 font-black text-indigo-600 dark:text-indigo-400' : ''
                                                    }`}
                                                >
                                                    <td className="py-2.5 px-4 font-semibold">{c.start.toFixed(2)}s – {c.end.toFixed(2)}s</td>
                                                    <td className="py-2.5 px-4">{c.duration.toFixed(2)}s</td>
                                                    <td className="py-2.5 px-4 font-black text-indigo-600 dark:text-indigo-400 text-sm">
                                                        {transposeChord(c.normalized_chord, transposeOffset)}
                                                    </td>
                                                    <td className="py-2.5 px-4 font-bold text-amber-500">{c.degree || '-'}</td>
                                                    <td className="py-2.5 px-4">
                                                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                            c.confidence >= 0.80 ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400'
                                                        }`}>
                                                            {Math.round(c.confidence * 100)}%
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-4 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => chordAudio.playChord(transposeChord(c.normalized_chord, transposeOffset), 1.8, selectedInstrument)}
                                                            className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all inline-flex items-center justify-center text-xs"
                                                            title="Ouvir acorde"
                                                        >
                                                            <i className="fas fa-volume-high"></i>
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Tab: Transcrição da Letra */}
                            {activeTab === 'transcricao' && (
                                <div className="space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                                        <div>
                                            <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-200 flex items-center gap-2">
                                                <i className="fas fa-closed-captioning text-indigo-600 dark:text-indigo-400"></i>
                                                Letra Sincronizada da Música
                                            </h4>
                                            <p className="text-[11px] text-slate-500 mt-0.5">
                                                Timestamps e transcrição da plataforma utilizada para posicionar a harmonia e os acordes.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const subList = transcription?.subtitles || result?.subtitle?.segments || [];
                                                const fullText = subList.map(s => s.text).join('\n') || transcription?.transcript || '';
                                                if (!fullText) return;
                                                navigator.clipboard.writeText(fullText);
                                                Swal.fire({
                                                    icon: 'success',
                                                    title: 'Copiado!',
                                                    text: 'Letra completa copiada para a área de transferência.',
                                                    timer: 1500,
                                                    showConfirmButton: false
                                                });
                                            }}
                                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow transition-all flex items-center justify-center gap-1.5 self-start sm:self-auto"
                                        >
                                            <i className="far fa-copy"></i> Copiar Letra
                                        </button>
                                    </div>

                                    {(transcription?.subtitles?.length > 0 || result?.subtitle?.segments?.length > 0) ? (
                                        <div className="divide-y divide-slate-100 dark:divide-slate-700/60 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 overflow-hidden">
                                            {(transcription?.subtitles || result?.subtitle?.segments || []).map((sub, sIdx) => (
                                                <div key={sIdx} className="p-3.5 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 shrink-0">
                                                            {formatTime(sub.startTime ?? sub.start)} – {formatTime(sub.endTime ?? sub.end)}
                                                        </span>
                                                        <span className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                                                            {sub.text}
                                                        </span>
                                                    </div>
                                                    {sub.confidence !== undefined && (
                                                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                                                            {Math.round(sub.confidence * 100)}% precisão
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 dark:bg-slate-900/30 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                                            {transcription?.transcript ? (
                                                <p className="whitespace-pre-wrap font-sans text-slate-700 dark:text-slate-200 text-sm">{transcription.transcript}</p>
                                            ) : (
                                                <>
                                                    <i className="fas fa-music text-2xl text-slate-400 mb-1 block"></i>
                                                    <p>Nenhuma transcrição de voz gravada para este arquivo (música instrumental ou sem vocais detectados).</p>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Tab: Editor de Melodia Vocal (Piano Roll DAW & Tabela) */}
                            {activeTab === 'melodia' && (
                                <div className="space-y-5">
                                    
                                    {/* 1. Área Drag & Drop e Upload Direto de Áudio no Editor de Melodia */}
                                    <div
                                        onClick={() => melodyAudioInputRef.current?.click()}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            setIsDraggingOverMelody(true);
                                        }}
                                        onDragLeave={() => setIsDraggingOverMelody(false)}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            setIsDraggingOverMelody(false);
                                            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                                processAudioForMelody(e.dataTransfer.files[0]);
                                            }
                                        }}
                                        className={`p-4 sm:p-5 rounded-3xl border-2 border-dashed cursor-pointer transition-all flex flex-col md:flex-row items-center justify-between gap-4 ${
                                            isDraggingOverMelody
                                                ? 'border-purple-400 bg-purple-950/60 ring-4 ring-purple-500/30 scale-[1.01]'
                                                : 'border-purple-800/50 hover:border-purple-500 bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-slate-900/50 hover:bg-purple-950/50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3.5 text-center sm:text-left">
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 transition-all ${
                                                isDraggingOverMelody
                                                    ? 'bg-purple-500 text-white scale-110 shadow-lg shadow-purple-500/50'
                                                    : 'bg-purple-500/20 text-purple-400'
                                            }`}>
                                                <i className="fas fa-cloud-arrow-up"></i>
                                            </div>
                                            <div>
                                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                                    <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide">
                                                        Converter Áudio para Melodia MIDI (Voz ou Instrumento)
                                                    </h4>
                                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold">
                                                        Drag & Drop Ativo
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-400 mt-0.5">
                                                    {isDraggingOverMelody
                                                        ? 'Solte o arquivo de áudio agora para extrair as notas MIDI!'
                                                        : 'Arraste e solte seu arquivo de áudio aqui ou clique no botão ao lado para carregar e editar.'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2.5 w-full sm:w-auto">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    melodyAudioInputRef.current?.click();
                                                }}
                                                className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-lg shadow-purple-600/25 transition-all flex items-center justify-center gap-2 shrink-0"
                                            >
                                                <i className="fas fa-upload"></i>
                                                <span>Fazer Upload de Áudio</span>
                                            </button>
                                            <input
                                                ref={melodyAudioInputRef}
                                                type="file"
                                                accept="audio/*"
                                                onChange={(e) => {
                                                    if (e.target.files && e.target.files[0]) {
                                                        processAudioForMelody(e.target.files[0]);
                                                    }
                                                }}
                                                className="hidden"
                                            />
                                        </div>
                                    </div>

                                    {/* 2. Barra de Controle e Seletor de Modo de Visualização */}
                                    <div className="bg-slate-900/80 p-4 sm:p-5 rounded-3xl border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="px-2.5 py-0.5 rounded-lg bg-purple-500/20 text-purple-300 font-mono text-[11px] font-bold">
                                                    Editor Melódico
                                                </span>
                                                <span className="text-slate-500 text-xs">•</span>
                                                <span className="text-slate-300 text-xs font-bold">
                                                    Tom: <b className="text-purple-400">{displayedKey} {result?.music?.mode === 'major' ? 'Maior' : 'Menor'}</b>
                                                </span>
                                                <span className="text-slate-500 text-xs">•</span>
                                                <span className="text-slate-300 text-xs font-bold">
                                                    Total: <b className="text-amber-400">{melodyNotes.length} notas</b>
                                                </span>
                                            </div>
                                            <h3 className="text-base font-black text-white mt-1 flex items-center gap-2">
                                                <i className="fas fa-sliders text-purple-400"></i> Edição Interativa de Melodia e Harmonia
                                            </h3>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2.5">
                                            {/* Alternador de Visualização (Piano Roll vs Tabela) */}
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

                                            {/* Add Note Button */}
                                            <button
                                                type="button"
                                                onClick={handleAddMelodyNote}
                                                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                            >
                                                <i className="fas fa-plus text-purple-400"></i> Adicionar Nota
                                            </button>

                                            {/* ✨ Botão Principal: Gerar Harmonia */}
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
                                        </div>
                                    </div>

                                    {/* 3. Visualização Principal: Piano Roll DAW vs Tabela */}
                                    {melodyViewMode === 'pianoroll' ? (
                                        <PianoRollEditor
                                            notes={melodyNotes}
                                            onNoteChange={handleMelodyNoteChange}
                                            onAddNote={(newNote) => setMelodyNotes(prev => [...prev, newNote])}
                                            onDeleteNote={handleDeleteMelodyNote}
                                            onPlaySingleNote={handlePlaySingleMelodyNote}
                                            playingNoteId={playingNoteId}
                                            isPlaying={isMelodyPlaying}
                                            onTogglePlay={handlePlayFullMelody}
                                            selectedInstrument={selectedInstrument}
                                            chordAudio={chordAudio}
                                            bpm={Math.round(result?.music?.bpm || 120)}
                                            currentTime={currentTime}
                                            onSeek={(seekTime) => {
                                                setCurrentTime(seekTime);
                                                if (audioRef.current) {
                                                    audioRef.current.currentTime = seekTime;
                                                }
                                            }}
                                            onHarmonize={handleHarmonizeMelody}
                                            isHarmonizing={isHarmonizing}
                                        />
                                    ) : (
                                        /* Modo Tabela de Notas e Sílabas */
                                        melodyNotes.length > 0 ? (
                                            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-inner max-h-[600px]">
                                                <table className="w-full text-left text-xs">
                                                    <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700 z-10">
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
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                        {melodyNotes.map((note, idx) => {
                                                            const isPlayingNote = playingNoteId === note.id;
                                                            const dur = Math.max(0.05, (note.end - note.start)).toFixed(2);
                                                            return (
                                                                <tr
                                                                    key={note.id || idx}
                                                                    className={`transition-colors ${
                                                                        isPlayingNote
                                                                            ? 'bg-purple-500/20 dark:bg-purple-900/40 font-bold'
                                                                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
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
                                                                            className="w-full text-xs font-semibold bg-transparent border border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-purple-500 dark:focus:border-purple-400 rounded-lg px-2 py-1 text-slate-800 dark:text-slate-100 focus:outline-none focus:bg-white dark:focus:bg-slate-950"
                                                                        />
                                                                    </td>
                                                                    <td className="py-2 px-3">
                                                                        <input
                                                                            type="number"
                                                                            step="0.05"
                                                                            value={note.start}
                                                                            onChange={(e) => handleMelodyNoteChange(note.id, 'start', parseFloat(e.target.value) || 0)}
                                                                            className="w-24 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
                                                                        />
                                                                    </td>
                                                                    <td className="py-2 px-3">
                                                                        <input
                                                                            type="number"
                                                                            step="0.05"
                                                                            value={note.end}
                                                                            onChange={(e) => handleMelodyNoteChange(note.id, 'end', parseFloat(e.target.value) || 0)}
                                                                            className="w-24 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
                                                                        />
                                                                    </td>
                                                                    <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">
                                                                        {dur}s
                                                                    </td>
                                                                    <td className="py-2 px-3">
                                                                        <select
                                                                            value={note.pitch}
                                                                            onChange={(e) => handleMelodyNoteChange(note.id, 'pitch', parseInt(e.target.value))}
                                                                            className="w-full text-xs font-black bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                                                                        >
                                                                            {CHROMATIC_NOTE_OPTIONS.map((opt) => (
                                                                                <option key={opt.pitch} value={opt.pitch}>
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
                                                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-purple-600 hover:text-white'
                                                                            }`}
                                                                            title="Ouvir nota individual"
                                                                        >
                                                                            <i className="fas fa-volume-high"></i>
                                                                        </button>
                                                                    </td>
                                                                    <td className="py-2 px-3 text-center">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleDeleteMelodyNote(note.id)}
                                                                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all inline-flex items-center justify-center text-xs"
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
                                        ) : (
                                            <div className="p-12 text-center bg-slate-50 dark:bg-slate-900/40 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
                                                <i className="fas fa-microphone-lines text-3xl text-purple-400 block"></i>
                                                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                                                    Nenhuma nota melódica carregada
                                                </h4>
                                                <p className="text-xs text-slate-500 max-w-md mx-auto">
                                                    Arraste um áudio para a área acima ou clique no botão para adicionar notas manualmente e criar sua melodia.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={handleAddMelodyNote}
                                                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow transition-all inline-flex items-center gap-1.5"
                                                >
                                                    <i className="fas fa-plus"></i> Adicionar Primeira Nota
                                                </button>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}

                            {/* Tab: JSON */}
                            {activeTab === 'json' && (
                                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 overflow-x-auto max-h-[500px]">
                                    <pre className="text-xs font-mono text-emerald-400 whitespace-pre">
                                        {JSON.stringify(result, null, 2)}
                                    </pre>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Hidden Span para Medição Precisa de Largura de Caractere Monospaçado */}
                <span
                    ref={measureSpanRef}
                    style={{
                        fontSize: `${fontSize}px`,
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                        position: 'absolute',
                        visibility: 'hidden',
                        whiteSpace: 'pre',
                        pointerEvents: 'none'
                    }}
                >
                    01234567890123456789
                </span>

                {/* Elemento de Áudio Oculto para Prévia no Catálogo */}
                <audio
                    ref={previewAudioRef}
                    onEnded={() => setPreviewAudioTrackId(null)}
                    className="hidden"
                />

                {/* Modal do Mini Configurador de Acordes */}
                {miniConfig && (
                    <MiniChordConfigModal
                        isOpen={miniConfig.isOpen}
                        isNew={miniConfig.isNew}
                        charIndex={miniConfig.charIndex}
                        initialChord={miniConfig.chordName}
                        initialInstrument={miniConfig.instrument}
                        onSave={(newChord, charIdx) => {
                            if (miniConfig.targetType === 'chords_only') {
                                if (miniConfig.isNew) {
                                    handleAddChordsOnlyChord(miniConfig.secId, newChord);
                                } else {
                                    handleUpdateChordsOnlyChord(miniConfig.secId, miniConfig.chordIndex, newChord);
                                }
                            } else {
                                if (miniConfig.isNew) {
                                    handleAddChord(miniConfig.lineId, charIdx, newChord);
                                } else {
                                    handleUpdateChord(miniConfig.lineId, miniConfig.chordId, newChord, charIdx);
                                }
                            }
                            setMiniConfig(null);
                        }}
                        onDelete={() => {
                            if (miniConfig.targetType === 'chords_only') {
                                if (!miniConfig.isNew && typeof miniConfig.chordIndex === 'number') {
                                    handleRemoveChordsOnlyChord(miniConfig.secId, miniConfig.chordIndex);
                                }
                            } else {
                                if (!miniConfig.isNew && miniConfig.chordId) {
                                    handleRemoveChord(miniConfig.lineId, miniConfig.chordId);
                                }
                            }
                            setMiniConfig(null);
                        }}
                        onClose={() => setMiniConfig(null)}
                    />
                )}

                {/* Menu de Contexto Flutuante ao Clicar com Botão Direito no Acorde */}
                {contextMenu && typeof document !== 'undefined' && createPortal(
                    <div
                        className="fixed z-[100000] min-w-[190px] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-1.5 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 text-slate-200"
                        style={{
                            top: `${Math.min(window.innerHeight - 200, contextMenu.y)}px`,
                            left: `${Math.min(window.innerWidth - 220, contextMenu.x)}px`
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-3 py-2 border-b border-slate-800 text-[11px] font-bold text-slate-400 flex items-center justify-between">
                            <span className="font-mono font-black text-amber-400 text-sm">
                                {transposeChord(contextMenu.chord.chord, transposeOffset)}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">Coluna {contextMenu.chord.char_index}</span>
                        </div>
                        <div className="py-1 space-y-0.5">
                            {/* Opção: Editar Acorde */}
                            <button
                                type="button"
                                onClick={() => {
                                    const ch = contextMenu.chord;
                                    const lineId = contextMenu.lineId;
                                    setContextMenu(null);
                                    setMiniConfig({
                                        isOpen: true,
                                        isNew: false,
                                        lineId: lineId,
                                        chordId: ch.id,
                                        charIndex: ch.char_index,
                                        chordName: ch.chord,
                                        instrument: selectedInstrument
                                    });
                                    chordAudio.playChord(ch.chord, 1.5, selectedInstrument);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-indigo-600/30 rounded-xl transition-colors cursor-pointer text-left"
                            >
                                <i className="fas fa-pen-to-square text-indigo-400 w-4"></i>
                                <span>Editar Acorde</span>
                            </button>

                            {/* Opção: Ouvir Som */}
                            <button
                                type="button"
                                onClick={() => {
                                    const transposed = transposeChord(contextMenu.chord.chord, transposeOffset);
                                    chordAudio.playChord(transposed, 1.8, selectedInstrument);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-amber-500/20 rounded-xl transition-colors cursor-pointer text-left"
                            >
                                <i className="fas fa-volume-high text-amber-400 w-4"></i>
                                <span>Ouvir Som</span>
                            </button>

                            {/* Opção: Mover para a Esquerda */}
                            <button
                                type="button"
                                onClick={() => {
                                    const ch = contextMenu.chord;
                                    const lineId = contextMenu.lineId;
                                    const newIdx = Math.max(0, (ch.char_index || 0) - 1);
                                    handleUpdateChord(lineId, ch.id, ch.chord, newIdx);
                                    setContextMenu(prev => prev ? { ...prev, chord: { ...prev.chord, char_index: newIdx } } : null);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer text-left"
                            >
                                <i className="fas fa-arrow-left text-amber-400 w-4"></i>
                                <span>Recuar 1 coluna (←)</span>
                            </button>

                            {/* Opção: Mover para a Direita */}
                            <button
                                type="button"
                                onClick={() => {
                                    const ch = contextMenu.chord;
                                    const lineId = contextMenu.lineId;
                                    const newIdx = (ch.char_index || 0) + 1;
                                    handleUpdateChord(lineId, ch.id, ch.chord, newIdx);
                                    setContextMenu(prev => prev ? { ...prev, chord: { ...prev.chord, char_index: newIdx } } : null);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer text-left"
                            >
                                <i className="fas fa-arrow-right text-amber-400 w-4"></i>
                                <span>Avançar 1 coluna (→)</span>
                            </button>

                            {/* Opção: Remover Acorde */}
                            <button
                                type="button"
                                onClick={() => {
                                    handleRemoveChord(contextMenu.lineId, contextMenu.chord.id);
                                    setContextMenu(null);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/20 rounded-xl transition-colors cursor-pointer text-left"
                            >
                                <i className="fas fa-trash-can text-rose-400 w-4"></i>
                                <span>Remover Acorde</span>
                            </button>
                        </div>
                    </div>,
                    document.body
                )}

                {/* Modal de Alteração de Fórmula de Compasso */}
                {isTimeSigModalOpen && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-blue-500 flex items-center justify-center text-lg font-black">
                                        <i className="fas fa-drum"></i>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-black text-slate-800 dark:text-white">Fórmula de Compasso</h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Selecione o compasso rítmico da música</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsTimeSigModalOpen(false)}
                                    className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-lg transition-colors cursor-pointer"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="space-y-2.5 my-4">
                                {[
                                    { sig: '3/4', name: 'Compasso Ternário', desc: 'Valsa, Guarânia, Sertanejo Raiz 3/4, Canção Ternária' },
                                    { sig: '4/4', name: 'Compasso Quaternário', desc: 'Pop, Rock, Sertanejo Universitário, Funk, Balada' },
                                    { sig: '2/4', name: 'Compasso Binário', desc: 'Samba, Pagode, Baião, Forró, Marcha' },
                                    { sig: '6/8', name: 'Compasso Composto (6/8)', desc: 'Blues, Canção Lenta, Rock Balada Ternária' },
                                    { sig: '12/8', name: 'Compasso Composto Lento', desc: 'Soul, Blues Lento, R&B clássico' },
                                ].map(item => {
                                    const isSelected = (result?.music?.time_signature === item.sig);
                                    return (
                                        <button
                                            key={item.sig}
                                            type="button"
                                            onClick={() => handleSelectTimeSignature(item.sig, item.name)}
                                            className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                                                isSelected
                                                    ? 'border-blue-500 bg-blue-500/10 text-blue-500 dark:text-blue-400 font-bold shadow-md'
                                                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-base font-black">{item.sig}</span>
                                                    <span className="text-xs font-semibold">({item.name})</span>
                                                </div>
                                                <span className="text-[11px] text-slate-400 block mt-0.5">{item.desc}</span>
                                            </div>
                                            {isSelected && (
                                                <i className="fas fa-check-circle text-blue-500 text-base"></i>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex justify-end pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsTimeSigModalOpen(false)}
                                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                >
                                    Fechar
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* Modal de Adicionar Nova Seção à Cifra */}
                {isAddSectionModalOpen && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5">
                            
                            {/* Cabeçalho */}
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-500 flex items-center justify-center text-lg font-black shadow-inner">
                                        <i className="fas fa-layer-group"></i>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-black text-slate-800 dark:text-white">Adicionar Seção à Música</h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Estruture a música adicionando partes como Refrão, Versos ou Solos</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsAddSectionModalOpen(false)}
                                    className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-lg transition-colors cursor-pointer"
                                >
                                    ×
                                </button>
                            </div>

                            {/* Sugestões Rápidas de Marcação */}
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                                    Sugestões Rápidas (1 Clique)
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                    {[
                                        { name: 'INTRODUÇÃO', icon: 'fas fa-play' },
                                        { name: 'VERSO 1', icon: 'fas fa-align-left' },
                                        { name: 'VERSO 2', icon: 'fas fa-align-left' },
                                        { name: 'PRÉ-REFRÃO', icon: 'fas fa-bolt' },
                                        { name: 'REFRÃO', icon: 'fas fa-star' },
                                        { name: 'PONTE', icon: 'fas fa-link' },
                                        { name: 'SOLO', icon: 'fas fa-guitar' },
                                        { name: 'INTERLÚDIO', icon: 'fas fa-ellipsis' },
                                        { name: 'FINAL', icon: 'fas fa-flag-checkered' },
                                    ].map(item => {
                                        const isSelected = newSectionName.trim().toUpperCase() === item.name;
                                        return (
                                            <button
                                                key={item.name}
                                                type="button"
                                                onClick={() => setNewSectionName(item.name)}
                                                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                                    isSelected
                                                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 scale-105 ring-2 ring-indigo-400'
                                                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-indigo-500/10 hover:text-indigo-400 border border-slate-200 dark:border-slate-700/60'
                                                }`}
                                            >
                                                <i className={`${item.icon} text-[10px]`}></i>
                                                <span>[{item.name}]</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Campo de Nome da Seção */}
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                                    Nome da Seção
                                </label>
                                <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500">
                                    <span className="text-indigo-400 font-mono font-bold text-base select-none">[</span>
                                    <input
                                        type="text"
                                        value={newSectionName}
                                        onChange={(e) => setNewSectionName(e.target.value.toUpperCase().replace(/^\[|\]$/g, ''))}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleConfirmAddSection();
                                            else if (e.key === 'Escape') setIsAddSectionModalOpen(false);
                                        }}
                                        placeholder="Ex: REFRÃO, SOLO DE GUITARRA..."
                                        className="bg-transparent border-none text-slate-800 dark:text-white font-black text-sm uppercase tracking-wide focus:outline-none w-full"
                                        autoFocus
                                    />
                                    <span className="text-indigo-400 font-mono font-bold text-base select-none">]</span>
                                </div>
                            </div>

                            {/* Tipo de Conteúdo da Seção */}
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                                    Tipo de Conteúdo
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setNewSectionType('lyrics')}
                                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                                            newSectionType === 'lyrics'
                                                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400 font-bold shadow-md ring-1 ring-indigo-500'
                                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 text-xs font-black">
                                            <i className="fas fa-align-left text-indigo-400"></i>
                                            <span>Com Letra e Cifras</span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-normal">
                                            Cria linha para digitar letra e posicionar acordes sobrepostos nas sílabas.
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setNewSectionType('instrumental')}
                                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                                            newSectionType === 'instrumental'
                                                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400 font-bold shadow-md ring-1 ring-indigo-500'
                                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 text-xs font-black">
                                            <i className="fas fa-guitar text-amber-400"></i>
                                            <span>Apenas Notas / Instrumental</span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-normal">
                                            Ideal para Solos, Intros e Passagens instrumentais sem texto.
                                        </p>
                                    </button>
                                </div>
                            </div>

                            {/* Posicionamento na Cifra */}
                            {editableSections && editableSections.length > 0 && (
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                                        Posicionamento na Cifra
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        <label className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                                            addSectionTarget.position === 'end'
                                                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                                                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                                        }`}>
                                            <input
                                                type="radio"
                                                name="sec_position"
                                                checked={addSectionTarget.position === 'end'}
                                                onChange={() => setAddSectionTarget(prev => ({ ...prev, position: 'end' }))}
                                                className="hidden"
                                            />
                                            <i className="fas fa-arrow-down text-[10px]"></i>
                                            <span>No final da música</span>
                                        </label>

                                        <label className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                                            addSectionTarget.position === 'start'
                                                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                                                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                                        }`}>
                                            <input
                                                type="radio"
                                                name="sec_position"
                                                checked={addSectionTarget.position === 'start'}
                                                onChange={() => setAddSectionTarget(prev => ({ ...prev, position: 'start' }))}
                                                className="hidden"
                                            />
                                            <i className="fas fa-arrow-up text-[10px]"></i>
                                            <span>No início da música</span>
                                        </label>

                                        {addSectionTarget.afterSecId && (
                                            <label className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                                                addSectionTarget.position === 'after'
                                                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                                                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                                            }`}>
                                                <input
                                                    type="radio"
                                                    name="sec_position"
                                                    checked={addSectionTarget.position === 'after'}
                                                    onChange={() => setAddSectionTarget(prev => ({ ...prev, position: 'after' }))}
                                                    className="hidden"
                                                />
                                                <i className="fas fa-level-down-alt text-[10px]"></i>
                                                <span>Após a seção atual</span>
                                            </label>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Botões de Ação */}
                            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setIsAddSectionModalOpen(false)}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmAddSection}
                                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
                                >
                                    <i className="fas fa-plus"></i>
                                    <span>Adicionar Seção</span>
                                </button>
                            </div>

                        </div>
                    </div>,
                    document.body
                )}

                {/* Modal de Mover Seção da Cifra */}
                {isMoveSectionModalOpen && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5">
                            
                            {/* Cabeçalho */}
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-500 flex items-center justify-center text-lg font-black shadow-inner">
                                        <i className="fas fa-arrows-alt"></i>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-black text-slate-800 dark:text-white flex items-center gap-2">
                                            <span>Mover Seção:</span>
                                            <span className="text-indigo-400 uppercase tracking-wide">[{moveModalData.title}]</span>
                                        </h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                            Posição atual: <b>#{(moveModalData.unitIndex ?? 0) + 1} de {moveModalData.totalUnits || editableSections.length}</b>. Avança acima das cifras, de cifra em cifra.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsMoveSectionModalOpen(false)}
                                    className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-lg transition-colors cursor-pointer"
                                >
                                    ×
                                </button>
                            </div>

                            {/* Destinos Rápidos */}
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                                    Destino Rápido
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        disabled={moveModalData.unitIndex === 0}
                                        onClick={() => setMoveModalData(prev => ({ ...prev, targetMode: 'step_up' }))}
                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 disabled:opacity-30 disabled:cursor-not-allowed ${
                                            moveModalData.targetMode === 'step_up'
                                                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300 font-bold ring-2 ring-indigo-500 shadow-md'
                                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                                        }`}
                                    >
                                        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                                            <i className="fas fa-arrow-up text-xs"></i>
                                        </div>
                                        <div>
                                            <div className="text-xs font-black">1 Cifra Acima</div>
                                            <div className="text-[10px] text-slate-400">Acima da cifra anterior</div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        disabled={moveModalData.unitIndex >= (moveModalData.totalUnits || editableSections.length) - 1}
                                        onClick={() => setMoveModalData(prev => ({ ...prev, targetMode: 'step_down' }))}
                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 disabled:opacity-30 disabled:cursor-not-allowed ${
                                            moveModalData.targetMode === 'step_down'
                                                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300 font-bold ring-2 ring-indigo-500 shadow-md'
                                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                                        }`}
                                    >
                                        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                                            <i className="fas fa-arrow-down text-xs"></i>
                                        </div>
                                        <div>
                                            <div className="text-xs font-black">1 Cifra Abaixo</div>
                                            <div className="text-[10px] text-slate-400">Acima da próxima cifra</div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setMoveModalData(prev => ({ ...prev, targetMode: 'start' }))}
                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                                            moveModalData.targetMode === 'start'
                                                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300 font-bold ring-2 ring-indigo-500 shadow-md'
                                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                                        }`}
                                    >
                                        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                                            <i className="fas fa-step-backward text-xs"></i>
                                        </div>
                                        <div>
                                            <div className="text-xs font-black">Início da Música</div>
                                            <div className="text-[10px] text-slate-400">Acima de todas as cifras</div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setMoveModalData(prev => ({ ...prev, targetMode: 'end' }))}
                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                                            moveModalData.targetMode === 'end'
                                                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300 font-bold ring-2 ring-indigo-500 shadow-md'
                                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                                        }`}
                                    >
                                        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                                            <i className="fas fa-step-forward text-xs"></i>
                                        </div>
                                        <div>
                                            <div className="text-xs font-black">Final da Música</div>
                                            <div className="text-[10px] text-slate-400">Abaixo de todas as cifras</div>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Posicionar Acima de uma Cifra Específica */}
                            {songLinesList.length > 0 && (
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                                        Ou Posicionar Acima de uma Cifra Específica
                                    </label>
                                    <select
                                        value={moveModalData.targetLineId}
                                        onChange={(e) => {
                                            const lineId = e.target.value;
                                            setMoveModalData(prev => ({
                                                ...prev,
                                                targetLineId: lineId,
                                                targetMode: 'above_line'
                                            }));
                                        }}
                                        className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white rounded-xl px-3 py-2 text-xs font-bold w-full focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                    >
                                        {songLinesList.map((line, idx) => {
                                            const chordStr = (line.chords || []).map(c => c.chord).join(' ');
                                            const preview = line.lyrics ? `"${line.lyrics.slice(0, 35)}..."` : '(Linha instrumental)';
                                            return (
                                                <option key={line.id} value={line.id}>
                                                    Cifra #{idx + 1}: {chordStr ? `[${chordStr}] ` : ''}{preview}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>
                            )}

                            {/* Pré-visualização da Nova Ordem da Música */}
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                                    <span>Prévia do Fluxo da Música</span>
                                    <span className="text-[10px] text-indigo-400 font-normal">Atualiza em tempo real</span>
                                </label>
                                <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-2.5 max-h-44 overflow-y-auto space-y-1">
                                    {movePreviewUnits.map((u, idx) => {
                                        if (u.type === 'section_unit') {
                                            const isThis = u.secId === moveModalData.secId;
                                            return (
                                                <div
                                                    key={`u_${idx}`}
                                                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-all ${
                                                        isThis
                                                            ? 'bg-indigo-600 text-white font-black shadow-md ring-2 ring-indigo-400 scale-[1.01]'
                                                            : 'bg-indigo-950/40 text-indigo-300 border border-indigo-800/50 font-bold'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <i className="fas fa-layer-group text-[10px]"></i>
                                                        <span>[{u.sec.section_name || 'SEÇÃO'}]</span>
                                                    </div>
                                                    {isThis && (
                                                        <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                                                            Posição da Seção
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        } else {
                                            const chordStr = (u.line.chords || []).map(c => c.chord).join(' ');
                                            return (
                                                <div
                                                    key={`u_${idx}`}
                                                    className="flex items-center justify-between px-2.5 py-1 rounded-lg text-[11px] bg-white dark:bg-slate-900/40 text-slate-400 border border-slate-200/40 dark:border-slate-800/40"
                                                >
                                                    <div className="flex items-center gap-2 truncate">
                                                        <span className="text-amber-400 font-mono font-bold text-[10px] shrink-0">
                                                            {chordStr ? `[${chordStr}]` : '•'}
                                                        </span>
                                                        <span className="truncate max-w-[280px]">
                                                            {u.line.lyrics || '...'}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        }
                                    })}
                                </div>
                            </div>

                            {/* Botões de Ação */}
                            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setIsMoveSectionModalOpen(false)}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmMoveSection}
                                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
                                >
                                    <i className="fas fa-check"></i>
                                    <span>Confirmar e Mover Seção</span>
                                </button>
                            </div>

                        </div>
                    </div>,
                    document.body
                )}

                {/* Modal de Calibração do 1º Tempo / Sincronização e Anacruse do Metrônomo */}
                {isMetronomeModalOpen && createPortal(
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
                            
                            {/* Cabeçalho */}
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center text-lg shadow-inner">
                                        <i className="fas fa-stopwatch"></i>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                            <span>Sincronização & Anacruse</span>
                                            {startBeat > 1 ? (
                                                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-black uppercase">
                                                    Anacrúsica (T{startBeat})
                                                </span>
                                            ) : (
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-black uppercase">
                                                    Tética (Tempo 1)
                                                </span>
                                            )}
                                        </h3>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                            Ajuste o início da 1ª nota e o tempo de entrada no compasso
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsMetronomeModalOpen(false)}
                                    className="w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm flex items-center justify-center transition-colors cursor-pointer"
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            </div>

                            {/* Informações Atuais */}
                            <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200/70 dark:border-slate-800/70 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Silêncio Inicial (Offset 1ª Nota):</span>
                                    <span className="text-base font-black text-amber-500 font-mono">
                                        {beatOffset.toFixed(3)}s <span className="text-xs text-slate-400 font-normal">({Math.round(beatOffset * 1000)}ms)</span>
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/50 dark:border-slate-800/50">
                                    <span>Andamento: <b>{Math.round(result?.music?.bpm || 120)} BPM</b> ({result?.music?.time_signature || '4/4'})</span>
                                    <span>1 batida = <b>{Math.round(60000 / Math.max(30, Math.round(result?.music?.bpm || 120)))}ms</b></span>
                                </div>
                            </div>

                            {/* Seletor de Entrada da Música (Métrica & Anacruse) */}
                            {(() => {
                                const timeSig = result?.music?.time_signature || '4/4';
                                const bpb = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));
                                const beatOptions = [];
                                for (let i = 1; i <= bpb; i++) {
                                    beatOptions.push(i);
                                }

                                return (
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                                <i className="fas fa-music text-amber-500"></i>
                                                <span>Entrada da Canção (Início Métrico)</span>
                                            </label>
                                            <span className="text-[10px] text-slate-400">
                                                {bpb} tempos por compasso
                                            </span>
                                        </div>

                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                            Indique em qual tempo do compasso a primeira nota/frase musical se inicia:
                                        </p>

                                        <div className={`grid gap-2 ${bpb === 3 ? 'grid-cols-3' : (bpb === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4')}`}>
                                            {beatOptions.map(beatNum => {
                                                const isSelected = startBeat === beatNum;
                                                const isDownbeat = beatNum === 1;

                                                let label = isDownbeat ? 'Tempo 1 (Tético)' : `Tempo ${beatNum} (Anacruse)`;
                                                let subtext = isDownbeat
                                                    ? 'Início no Tempo Forte'
                                                    : (bpb === 3 && beatNum === 3
                                                        ? '1 tempo de anacruse'
                                                        : (bpb === 3 && beatNum === 2
                                                            ? '2 tempos de anacruse'
                                                            : (bpb === 4 && beatNum === 4
                                                                ? '1 tempo de anacruse'
                                                                : `Entrada no tempo ${beatNum}`)));

                                                return (
                                                    <button
                                                        key={beatNum}
                                                        type="button"
                                                        onClick={() => {
                                                            setStartBeat(beatNum);
                                                            setHasUnsavedChanges(true);
                                                        }}
                                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                                            isSelected
                                                                ? 'border-amber-500 bg-amber-500/15 text-slate-900 dark:text-slate-100 ring-2 ring-amber-400/30 shadow-md'
                                                                : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-600 dark:text-slate-300'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between w-full mb-1">
                                                            <span className="text-xs font-black">
                                                                {label}
                                                            </span>
                                                            {isSelected && (
                                                                <i className="fas fa-check-circle text-amber-500 text-xs"></i>
                                                            )}
                                                        </div>
                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                                                            {subtext}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* Visualização de Compassos / Pulsos em Tempo Real */}
                                        <div className="bg-slate-100 dark:bg-slate-950/80 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                                            <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                                                <span>Fase Métrica do Compasso:</span>
                                                {metronomeActive && (
                                                    <span className="text-amber-500 flex items-center gap-1 font-bold">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                                                        Tocando: Tempo {currentBeatInBar}
                                                    </span>
                                                )}
                                            </div>
                                            <div className={`grid gap-2 ${bpb === 4 ? 'grid-cols-2 sm:grid-cols-4' : (bpb === 3 ? 'grid-cols-3' : (bpb === 2 ? 'grid-cols-2' : 'grid-cols-3 sm:grid-cols-6'))}`}>
                                                {beatOptions.map(bNum => {
                                                    const isCurrent = metronomeActive && currentBeatInBar === bNum;
                                                    const isEntry = startBeat === bNum;
                                                    const isDown = bNum === 1;

                                                    return (
                                                        <div
                                                            key={bNum}
                                                            className={`p-2 rounded-xl text-center border transition-all ${
                                                                isCurrent
                                                                    ? (isDown ? 'bg-rose-500 text-white border-rose-600 scale-105 shadow-lg' : 'bg-amber-400 text-slate-950 border-amber-500 scale-105 shadow-lg font-bold')
                                                                    : (isEntry
                                                                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-600 dark:text-amber-400'
                                                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400')
                                                            }`}
                                                        >
                                                            <div className="text-xs font-black">
                                                                Tempo {bNum} {isDown && '🔔 (TOC!)'}
                                                            </div>
                                                            <div className="text-[9px] mt-0.5">
                                                                {isEntry && isDown
                                                                    ? 'Entrada & Downbeat'
                                                                    : (isEntry
                                                                        ? 'Entrada da Canção'
                                                                        : (isDown ? 'Tempo Forte (Bar)' : 'Tempo Fraco (tic)'))}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Botões de Ajuste Rápido (+/- 10ms e +/- 50ms) */}
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                                    Ajuste Fino do Silêncio Inicial (Offset)
                                </label>
                                <div className="grid grid-cols-4 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBeatOffset(prev => Math.max(0, Math.round((prev - 0.050) * 1000) / 1000));
                                            setHasUnsavedChanges(true);
                                        }}
                                        className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all text-center cursor-pointer"
                                    >
                                        -50ms
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBeatOffset(prev => Math.max(0, Math.round((prev - 0.010) * 1000) / 1000));
                                            setHasUnsavedChanges(true);
                                        }}
                                        className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all text-center cursor-pointer"
                                    >
                                        -10ms
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBeatOffset(prev => Math.round((prev + 0.010) * 1000) / 1000);
                                            setHasUnsavedChanges(true);
                                        }}
                                        className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all text-center cursor-pointer"
                                    >
                                        +10ms
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBeatOffset(prev => Math.round((prev + 0.050) * 1000) / 1000);
                                            setHasUnsavedChanges(true);
                                        }}
                                        className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all text-center cursor-pointer"
                                    >
                                        +50ms
                                    </button>
                                </div>
                            </div>

                            {/* Ações Inteligentes com o Cursor do Áudio */}
                            <div className="space-y-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (audioRef.current) {
                                            const cur = Math.max(0, Math.round(audioRef.current.currentTime * 1000) / 1000);
                                            const bpm = Math.max(30, Math.round(result?.music?.bpm || 120));
                                            const beatDur = 60 / bpm;
                                            const timeSig = result?.music?.time_signature || '4/4';
                                            const bpb = timeSig.startsWith('3') ? 3 : (timeSig.startsWith('2') ? 2 : (timeSig.startsWith('6') ? 6 : 4));

                                            const beatsElapsed = Math.round((cur - beatOffset) / beatDur);
                                            if (beatsElapsed <= 0) {
                                                setStartBeat(1);
                                                setBeatOffset(cur);
                                            } else {
                                                const anacBeats = beatsElapsed % bpb;
                                                const newStart = anacBeats === 0 ? 1 : (((bpb - anacBeats) % bpb) + 1);
                                                setStartBeat(newStart);
                                                const refinedOffset = Math.max(0, Math.round((cur - (beatsElapsed * beatDur)) * 1000) / 1000);
                                                setBeatOffset(refinedOffset);
                                            }
                                            setHasUnsavedChanges(true);
                                            Swal.fire({
                                                icon: 'success',
                                                title: '1º Tempo Forte (Downbeat) Sincronizado!',
                                                text: `Posição do Downbeat marcada em ${cur.toFixed(3)}s. Compasso e anacruse alinhados à canção!`,
                                                timer: 2200,
                                                showConfirmButton: false,
                                                toast: true,
                                                position: 'top-end'
                                            });
                                        }
                                    }}
                                    className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
                                >
                                    <i className="fas fa-bullseye"></i>
                                    <span>🎯 Marcar 1º Tempo Forte (Downbeat) no Cursor Atual</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        if (audioRef.current) {
                                            const cur = Math.max(0, Math.round(audioRef.current.currentTime * 1000) / 1000);
                                            setBeatOffset(cur);
                                            setHasUnsavedChanges(true);
                                            Swal.fire({
                                                icon: 'info',
                                                title: 'Início da 1ª Nota Marcado',
                                                text: `Offset de início do áudio definido em: ${cur.toFixed(3)}s (${Math.round(cur * 1000)}ms)`,
                                                timer: 1800,
                                                showConfirmButton: false,
                                                toast: true,
                                                position: 'top-end'
                                            });
                                        }
                                    }}
                                    className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
                                >
                                    <i className="fas fa-step-forward text-amber-500"></i>
                                    <span>Marcar Início da 1ª Nota (Offset) no Cursor</span>
                                </button>

                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        disabled={isDetectingOffset}
                                        onClick={async () => {
                                            const detected = await detectAudioOnset(audioUrl, audioFile);
                                            if (detected.offset > 0) {
                                                setBeatOffset(detected.offset);
                                            }
                                            if (detected.startBeat > 0) {
                                                setStartBeat(detected.startBeat);
                                            }
                                            setHasUnsavedChanges(true);
                                            Swal.fire({
                                                icon: 'info',
                                                title: 'Silêncio & Métrica Detectados',
                                                text: `1ª Nota: ${detected.offset.toFixed(3)}s | Entrada: Tempo ${detected.startBeat} ${detected.startBeat > 1 ? '(Anacrúsica)' : '(Tética)'}`,
                                                timer: 2200,
                                                showConfirmButton: false,
                                                toast: true,
                                                position: 'top-end'
                                            });
                                        }}
                                        className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                        <i className={`fas ${isDetectingOffset ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles text-amber-500'}`}></i>
                                        <span>Auto-Detectar</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBeatOffset(0);
                                            setStartBeat(1);
                                            lastMetronomeBeatRef.current = -1;
                                            setHasUnsavedChanges(true);
                                        }}
                                        className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        <i className="fas fa-undo"></i>
                                        <span>Zerar (Tético / 0ms)</span>
                                    </button>
                                </div>
                            </div>

                            {/* Rodapé com Fechar e Salvar */}
                            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setIsMetronomeModalOpen(false)}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                    Concluir
                                </button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        setIsMetronomeModalOpen(false);
                                        await handleSaveCifra({ silent: false });
                                    }}
                                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-lg shadow-amber-500/20 transition-all flex items-center gap-1.5 cursor-pointer font-black"
                                >
                                    <i className="fas fa-check"></i>
                                    <span>Salvar no Banco</span>
                                </button>
                            </div>

                        </div>
                    </div>,
                    document.body
                )}
            </div>
        </AuthenticatedLayout>
    );
}
