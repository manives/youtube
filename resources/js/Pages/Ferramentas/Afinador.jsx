import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import {
  Mic,
  ChevronDown,
  Repeat,
  Volume2,
  VolumeX,
} from 'lucide-react';
import Soundfont from 'soundfont-player';

// =========================================================================
// SOUNDFONT STUDIO SAMPLES (Alta fidelidade - padrão do Gerador de Cifras)
// =========================================================================
const soundfontCache = {};
const soundfontPromises = {};

const getSoundfontInstrument = async (ctx, instrumentId, tuningKey, destinationNode) => {
  if (!ctx) return null;

  let sfName = 'acoustic_guitar_nylon';
  if (instrumentId === 'contrabaixo') {
    sfName = 'electric_bass_finger';
  } else if (instrumentId === 'guitarra') {
    sfName = 'electric_guitar_clean';
  } else if (instrumentId === 'ukulele' || instrumentId === 'cavaquinho') {
    sfName = 'acoustic_guitar_steel';
  } else if (instrumentId === 'orquestra') {
    sfName = tuningKey === 'violoncelo' ? 'cello' : 'violin';
  } else if (instrumentId === 'banjo') {
    sfName = 'banjo';
  } else if (instrumentId === 'violao') {
    sfName = 'acoustic_guitar_nylon';
  }

  const dest = destinationNode || ctx.destination;

  if (soundfontCache[sfName]) return soundfontCache[sfName];
  if (soundfontPromises[sfName]) return soundfontPromises[sfName];

  soundfontPromises[sfName] = (async () => {
    try {
      // 1. Tenta carregar amostras de estúdio MusyngKite (alta definição de áudio)
      const inst = await Soundfont.instrument(ctx, sfName, {
        soundfont: 'MusyngKite',
        destination: dest,
        gain: 1.5,
      });
      soundfontCache[sfName] = inst;
      return inst;
    } catch (e1) {
      console.warn(`[Soundfont Afinador] Falha ao carregar ${sfName} MusyngKite, tentando FluidR3_GM...`, e1);
      try {
        const inst = await Soundfont.instrument(ctx, sfName, {
          soundfont: 'FluidR3_GM',
          destination: dest,
          gain: 1.5,
        });
        soundfontCache[sfName] = inst;
        return inst;
      } catch (e2) {
        console.warn(`[Soundfont Afinador] Falha ao carregar soundfont ${sfName}:`, e2);
        return null;
      }
    }
  })();

  return soundfontPromises[sfName];
};

// =========================================================================
// DEFINIÇÃO COMPLETA DOS INSTRUMENTOS E AFINAÇÕES
// =========================================================================
const INSTRUMENTS_DATA = {
  violao: {
    id: "violao",
    name: "Violão Acústico",
    category: "Violão / Acústico",
    type: "acoustic",
    woodStyle: "radial-gradient(ellipse 95% 75% at 75% 55%, #dfcbb1 0%, #caa985 60%, #b48e65 100%)",
    bridgeStyle: "from-[#170e09] via-[#2a1a12] to-[#120a06]",
    saddleType: "bone",
    rosette: true,
    fHoles: false,
    tunings: {
      standard: {
        name: "Padrão (E A D G B E)",
        strings: [
          { stringNum: "6ª", solfege: "MI", cipher: "E2", freq: 82.41, badgeOffsetPercent: 65, thickness: 4.2 },
          { stringNum: "5ª", solfege: "LÁ", cipher: "A2", freq: 110.00, badgeOffsetPercent: 59, thickness: 3.5 },
          { stringNum: "4ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 53, thickness: 2.8 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 47, thickness: 2.2 },
          { stringNum: "2ª", solfege: "SI", cipher: "B3", freq: 246.94, badgeOffsetPercent: 40, thickness: 1.8 },
          { stringNum: "1ª", solfege: "MI", cipher: "E4", freq: 329.63, badgeOffsetPercent: 33, thickness: 1.4 },
        ]
      },
      dropD: {
        name: "Drop D (D A D G B E)",
        strings: [
          { stringNum: "6ª", solfege: "RÉ", cipher: "D2", freq: 73.42, badgeOffsetPercent: 65, thickness: 4.4 },
          { stringNum: "5ª", solfege: "LÁ", cipher: "A2", freq: 110.00, badgeOffsetPercent: 59, thickness: 3.5 },
          { stringNum: "4ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 53, thickness: 2.8 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 47, thickness: 2.2 },
          { stringNum: "2ª", solfege: "SI", cipher: "B3", freq: 246.94, badgeOffsetPercent: 40, thickness: 1.8 },
          { stringNum: "1ª", solfege: "MI", cipher: "E4", freq: 329.63, badgeOffsetPercent: 33, thickness: 1.4 },
        ]
      },
      dadgad: {
        name: "DADGAD Folk Céltico",
        strings: [
          { stringNum: "6ª", solfege: "RÉ", cipher: "D2", freq: 73.42, badgeOffsetPercent: 65, thickness: 4.4 },
          { stringNum: "5ª", solfege: "LÁ", cipher: "A2", freq: 110.00, badgeOffsetPercent: 59, thickness: 3.5 },
          { stringNum: "4ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 53, thickness: 2.8 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 47, thickness: 2.2 },
          { stringNum: "2ª", solfege: "LÁ", cipher: "A3", freq: 220.00, badgeOffsetPercent: 40, thickness: 1.8 },
          { stringNum: "1ª", solfege: "RÉ", cipher: "D4", freq: 293.66, badgeOffsetPercent: 33, thickness: 1.4 },
        ]
      },
      halfStepDown: {
        name: "Meio Tom Abaixo (Eb Ab Db Gb Bb Eb)",
        strings: [
          { stringNum: "6ª", solfege: "MI♭", cipher: "Eb2", freq: 77.78, badgeOffsetPercent: 65, thickness: 4.2 },
          { stringNum: "5ª", solfege: "LÁ♭", cipher: "Ab2", freq: 103.83, badgeOffsetPercent: 59, thickness: 3.5 },
          { stringNum: "4ª", solfege: "RÉ♭", cipher: "Db3", freq: 138.59, badgeOffsetPercent: 53, thickness: 2.8 },
          { stringNum: "3ª", solfege: "SOL♭", cipher: "Gb3", freq: 185.00, badgeOffsetPercent: 47, thickness: 2.2 },
          { stringNum: "2ª", solfege: "SI♭", cipher: "Bb3", freq: 233.08, badgeOffsetPercent: 40, thickness: 1.8 },
          { stringNum: "1ª", solfege: "MI♭", cipher: "Eb4", freq: 311.13, badgeOffsetPercent: 33, thickness: 1.4 },
        ]
      }
    }
  },

  contrabaixo: {
    id: "contrabaixo",
    name: "Contrabaixo Elétrico",
    category: "Grave / Baixo",
    type: "bass",
    woodStyle: "radial-gradient(ellipse 95% 75% at 75% 55%, #594132 0%, #302016 60%, #150d09 100%)",
    bridgeStyle: "from-[#475569] via-[#64748b] to-[#334155]",
    saddleType: "metal",
    rosette: false,
    fHoles: false,
    pickups: true,
    tunings: {
      standard4: {
        name: "4 Cordas Padrão (E A D G)",
        strings: [
          { stringNum: "4ª", solfege: "MI", cipher: "E1", freq: 41.20, badgeOffsetPercent: 64, thickness: 5.6 },
          { stringNum: "3ª", solfege: "LÁ", cipher: "A1", freq: 55.00, badgeOffsetPercent: 54, thickness: 4.5 },
          { stringNum: "2ª", solfege: "RÉ", cipher: "D2", freq: 73.42, badgeOffsetPercent: 44, thickness: 3.6 },
          { stringNum: "1ª", solfege: "SOL", cipher: "G2", freq: 98.00, badgeOffsetPercent: 34, thickness: 2.8 },
        ]
      },
      standard5: {
        name: "5 Cordas Low B (B E A D G)",
        strings: [
          { stringNum: "5ª", solfege: "SI", cipher: "B0", freq: 30.87, badgeOffsetPercent: 68, thickness: 6.2 },
          { stringNum: "4ª", solfege: "MI", cipher: "E1", freq: 41.20, badgeOffsetPercent: 60, thickness: 5.4 },
          { stringNum: "3ª", solfege: "LÁ", cipher: "A1", freq: 55.00, badgeOffsetPercent: 51, thickness: 4.3 },
          { stringNum: "2ª", solfege: "RÉ", cipher: "D2", freq: 73.42, badgeOffsetPercent: 42, thickness: 3.4 },
          { stringNum: "1ª", solfege: "SOL", cipher: "G2", freq: 98.00, badgeOffsetPercent: 33, thickness: 2.7 },
        ]
      },
      dropD4: {
        name: "4 Cordas Drop D (D A D G)",
        strings: [
          { stringNum: "4ª", solfege: "RÉ", cipher: "D1", freq: 36.71, badgeOffsetPercent: 64, thickness: 5.8 },
          { stringNum: "3ª", solfege: "LÁ", cipher: "A1", freq: 55.00, badgeOffsetPercent: 54, thickness: 4.5 },
          { stringNum: "2ª", solfege: "RÉ", cipher: "D2", freq: 73.42, badgeOffsetPercent: 44, thickness: 3.6 },
          { stringNum: "1ª", solfege: "SOL", cipher: "G2", freq: 98.00, badgeOffsetPercent: 34, thickness: 2.8 },
        ]
      }
    }
  },

  ukulele: {
    id: "ukulele",
    name: "Ukulele Havaiano",
    category: "Pequenas Cordas",
    type: "acoustic",
    woodStyle: "radial-gradient(ellipse 95% 75% at 75% 55%, #dfad70 0%, #ba8246 60%, #885725 100%)",
    bridgeStyle: "from-[#291811] via-[#3d2419] to-[#1e110b]",
    saddleType: "bone",
    rosette: true,
    fHoles: false,
    tunings: {
      standard: {
        name: "Soprano/Concerto/Tenor Padrão (G C E A)",
        strings: [
          { stringNum: "4ª", solfege: "SOL", cipher: "G4", freq: 392.00, badgeOffsetPercent: 64, thickness: 2.2 },
          { stringNum: "3ª", solfege: "DÓ", cipher: "C4", freq: 261.63, badgeOffsetPercent: 54, thickness: 2.8 },
          { stringNum: "2ª", solfege: "MI", cipher: "E4", freq: 329.63, badgeOffsetPercent: 44, thickness: 2.0 },
          { stringNum: "1ª", solfege: "LÁ", cipher: "A4", freq: 440.00, badgeOffsetPercent: 34, thickness: 1.5 },
        ]
      },
      lowG: {
        name: "Low G Tenor (G3 C4 E4 A4)",
        strings: [
          { stringNum: "4ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 64, thickness: 3.2 },
          { stringNum: "3ª", solfege: "DÓ", cipher: "C4", freq: 261.63, badgeOffsetPercent: 54, thickness: 2.8 },
          { stringNum: "2ª", solfege: "MI", cipher: "E4", freq: 329.63, badgeOffsetPercent: 44, thickness: 2.0 },
          { stringNum: "1ª", solfege: "LÁ", cipher: "A4", freq: 440.00, badgeOffsetPercent: 34, thickness: 1.5 },
        ]
      },
      baritone: {
        name: "Barítono (D G B E)",
        strings: [
          { stringNum: "4ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 64, thickness: 3.4 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 54, thickness: 2.6 },
          { stringNum: "2ª", solfege: "SI", cipher: "B3", freq: 246.94, badgeOffsetPercent: 44, thickness: 2.0 },
          { stringNum: "1ª", solfege: "MI", cipher: "E4", freq: 329.63, badgeOffsetPercent: 34, thickness: 1.5 },
        ]
      }
    }
  },

  cavaquinho: {
    id: "cavaquinho",
    name: "Cavaquinho Brasileiro",
    category: "Samba / Tradicional",
    type: "acoustic",
    woodStyle: "radial-gradient(ellipse 95% 75% at 75% 55%, #edd4b2 0%, #d8b488 60%, #b28854 100%)",
    bridgeStyle: "from-[#20120b] via-[#352014] to-[#1a0e08]",
    saddleType: "bone",
    rosette: true,
    fHoles: false,
    tunings: {
      standard: {
        name: "Tradicional Samba (D G B D)",
        strings: [
          { stringNum: "4ª", solfege: "RÉ", cipher: "D4", freq: 293.66, badgeOffsetPercent: 64, thickness: 2.6 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G4", freq: 392.00, badgeOffsetPercent: 54, thickness: 2.0 },
          { stringNum: "2ª", solfege: "SI", cipher: "B4", freq: 493.88, badgeOffsetPercent: 44, thickness: 1.6 },
          { stringNum: "1ª", solfege: "RÉ", cipher: "D5", freq: 587.33, badgeOffsetPercent: 34, thickness: 1.3 },
        ]
      },
      portuguese: {
        name: "Braguinha / Madeira (D G B E)",
        strings: [
          { stringNum: "4ª", solfege: "RÉ", cipher: "D4", freq: 293.66, badgeOffsetPercent: 64, thickness: 2.6 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G4", freq: 392.00, badgeOffsetPercent: 54, thickness: 2.0 },
          { stringNum: "2ª", solfege: "SI", cipher: "B4", freq: 493.88, badgeOffsetPercent: 44, thickness: 1.6 },
          { stringNum: "1ª", solfege: "MI", cipher: "E5", freq: 659.25, badgeOffsetPercent: 34, thickness: 1.2 },
        ]
      }
    }
  },

  guitarra: {
    id: "guitarra",
    name: "Guitarra Elétrica",
    category: "Elétrica / Rock",
    type: "electric",
    woodStyle: "radial-gradient(ellipse 95% 75% at 75% 55%, #1e293b 0%, #0f172a 60%, #020617 100%)",
    bridgeStyle: "from-[#94a3b8] via-[#cbd5e1] to-[#64748b]",
    saddleType: "metal",
    rosette: false,
    fHoles: false,
    pickups: true,
    tunings: {
      standard6: {
        name: "6 Cordas Padrão (E A D G B E)",
        strings: [
          { stringNum: "6ª", solfege: "MI", cipher: "E2", freq: 82.41, badgeOffsetPercent: 65, thickness: 3.8 },
          { stringNum: "5ª", solfege: "LÁ", cipher: "A2", freq: 110.00, badgeOffsetPercent: 59, thickness: 3.0 },
          { stringNum: "4ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 53, thickness: 2.3 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 47, thickness: 1.8 },
          { stringNum: "2ª", solfege: "SI", cipher: "B3", freq: 246.94, badgeOffsetPercent: 40, thickness: 1.4 },
          { stringNum: "1ª", solfege: "MI", cipher: "E4", freq: 329.63, badgeOffsetPercent: 33, thickness: 1.1 },
        ]
      },
      dropD: {
        name: "Drop D (D A D G B E)",
        strings: [
          { stringNum: "6ª", solfege: "RÉ", cipher: "D2", freq: 73.42, badgeOffsetPercent: 65, thickness: 4.0 },
          { stringNum: "5ª", solfege: "LÁ", cipher: "A2", freq: 110.00, badgeOffsetPercent: 59, thickness: 3.0 },
          { stringNum: "4ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 53, thickness: 2.3 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 47, thickness: 1.8 },
          { stringNum: "2ª", solfege: "SI", cipher: "B3", freq: 246.94, badgeOffsetPercent: 40, thickness: 1.4 },
          { stringNum: "1ª", solfege: "MI", cipher: "E4", freq: 329.63, badgeOffsetPercent: 33, thickness: 1.1 },
        ]
      },
      dropC: {
        name: "Drop C (C G C F A D)",
        strings: [
          { stringNum: "6ª", solfege: "DÓ", cipher: "C2", freq: 65.41, badgeOffsetPercent: 65, thickness: 4.2 },
          { stringNum: "5ª", solfege: "SOL", cipher: "G2", freq: 98.00, badgeOffsetPercent: 59, thickness: 3.2 },
          { stringNum: "4ª", solfege: "DÓ", cipher: "C3", freq: 130.81, badgeOffsetPercent: 53, thickness: 2.5 },
          { stringNum: "3ª", solfege: "FÁ", cipher: "F3", freq: 174.61, badgeOffsetPercent: 47, thickness: 1.9 },
          { stringNum: "2ª", solfege: "LÁ", cipher: "A3", freq: 220.00, badgeOffsetPercent: 40, thickness: 1.5 },
          { stringNum: "1ª", solfege: "RÉ", cipher: "D4", freq: 293.66, badgeOffsetPercent: 33, thickness: 1.2 },
        ]
      },
      sevenString: {
        name: "7 Cordas Low B (B E A D G B E)",
        strings: [
          { stringNum: "7ª", solfege: "SI", cipher: "B1", freq: 61.74, badgeOffsetPercent: 68, thickness: 4.6 },
          { stringNum: "6ª", solfege: "MI", cipher: "E2", freq: 82.41, badgeOffsetPercent: 62, thickness: 3.8 },
          { stringNum: "5ª", solfege: "LÁ", cipher: "A2", freq: 110.00, badgeOffsetPercent: 56, thickness: 3.0 },
          { stringNum: "4ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 50, thickness: 2.3 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 44, thickness: 1.8 },
          { stringNum: "2ª", solfege: "SI", cipher: "B3", freq: 246.94, badgeOffsetPercent: 38, thickness: 1.4 },
          { stringNum: "1ª", solfege: "MI", cipher: "E4", freq: 329.63, badgeOffsetPercent: 31, thickness: 1.1 },
        ]
      }
    }
  },

  orquestra: {
    id: "orquestra",
    name: "Violino & Orquestra",
    category: "Friccionadas / Arco",
    type: "orchestral",
    woodStyle: "radial-gradient(ellipse 95% 75% at 75% 55%, #8f4019 0%, #682c0e 60%, #401705 100%)",
    bridgeStyle: "from-[#a3805e] via-[#c4a482] to-[#8d6945]",
    saddleType: "wood_carved",
    rosette: false,
    fHoles: true,
    tunings: {
      violino: {
        name: "Violino Padrão (G D A E)",
        strings: [
          { stringNum: "4ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 64, thickness: 2.8 },
          { stringNum: "3ª", solfege: "RÉ", cipher: "D4", freq: 293.66, badgeOffsetPercent: 54, thickness: 2.2 },
          { stringNum: "2ª", solfege: "LÁ", cipher: "A4", freq: 440.00, badgeOffsetPercent: 44, thickness: 1.7 },
          { stringNum: "1ª", solfege: "MI", cipher: "E5", freq: 659.25, badgeOffsetPercent: 34, thickness: 1.2 },
        ]
      },
      viola: {
        name: "Viola Clássica (C G D A)",
        strings: [
          { stringNum: "4ª", solfege: "DÓ", cipher: "C3", freq: 130.81, badgeOffsetPercent: 64, thickness: 3.4 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 54, thickness: 2.6 },
          { stringNum: "2ª", solfege: "RÉ", cipher: "D4", freq: 293.66, badgeOffsetPercent: 44, thickness: 2.0 },
          { stringNum: "1ª", solfege: "LÁ", cipher: "A4", freq: 440.00, badgeOffsetPercent: 34, thickness: 1.5 },
        ]
      },
      violoncelo: {
        name: "Violoncelo (C G D A - 1 oitava abaixo)",
        strings: [
          { stringNum: "4ª", solfege: "DÓ", cipher: "C2", freq: 65.41, badgeOffsetPercent: 64, thickness: 4.8 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G2", freq: 98.00, badgeOffsetPercent: 54, thickness: 3.8 },
          { stringNum: "2ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 44, thickness: 2.8 },
          { stringNum: "1ª", solfege: "LÁ", cipher: "A3", freq: 220.00, badgeOffsetPercent: 34, thickness: 2.0 },
        ]
      }
    }
  },

  banjo: {
    id: "banjo",
    name: "Banjo Americano (5 Cordas)",
    category: "Bluegrass / Folk",
    type: "banjo",
    woodStyle: "radial-gradient(ellipse 95% 85% at 50% 50%, #fcfcfd 0%, #f3f4f6 50%, #e5e7eb 100%)",
    bridgeStyle: "from-[#dfbe8c] via-[#ecd2a9] to-[#cb9f67]",
    saddleType: "bone",
    rosette: false,
    fHoles: false,
    tunings: {
      openG: {
        name: "Open G Padrão (g D G B D)",
        strings: [
          { stringNum: "5ª", solfege: "SOL", cipher: "G4", freq: 392.00, badgeOffsetPercent: 68, thickness: 1.6 },
          { stringNum: "4ª", solfege: "RÉ", cipher: "D3", freq: 146.83, badgeOffsetPercent: 59, thickness: 3.0 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 50, thickness: 2.2 },
          { stringNum: "2ª", solfege: "SI", cipher: "B3", freq: 246.94, badgeOffsetPercent: 41, thickness: 1.7 },
          { stringNum: "1ª", solfege: "RÉ", cipher: "D4", freq: 293.66, badgeOffsetPercent: 32, thickness: 1.3 },
        ]
      },
      doubleC: {
        name: "Double C (g C G C D)",
        strings: [
          { stringNum: "5ª", solfege: "SOL", cipher: "G4", freq: 392.00, badgeOffsetPercent: 68, thickness: 1.6 },
          { stringNum: "4ª", solfege: "DÓ", cipher: "C3", freq: 130.81, badgeOffsetPercent: 59, thickness: 3.2 },
          { stringNum: "3ª", solfege: "SOL", cipher: "G3", freq: 196.00, badgeOffsetPercent: 50, thickness: 2.2 },
          { stringNum: "2ª", solfege: "DÓ", cipher: "C4", freq: 261.63, badgeOffsetPercent: 41, thickness: 1.9 },
          { stringNum: "1ª", solfege: "RÉ", cipher: "D4", freq: 293.66, badgeOffsetPercent: 32, thickness: 1.3 },
        ]
      }
    }
  }
};

// =========================================================================
// ALGORITMO DE DETECÇÃO DE PITCH (YIN / AUTOCORRELAÇÃO PARABÓLICA ROBUSTA)
// =========================================================================
function detectPitchWithSubHarmonicSuppression(buf, sampleRate) {
  const SIZE = buf.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) {
    const val = buf[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / SIZE);
  if (rms < 0.012) return -1;

  let r1 = 0, r2 = SIZE - 1, thres = 0.18;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buf[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buf[SIZE - i]) < thres) {
      r2 = SIZE - i;
      break;
    }
  }

  const trimmedBuf = buf.slice(r1, r2);
  const c = new Float32Array(trimmedBuf.length).fill(0);
  for (let i = 0; i < trimmedBuf.length; i++) {
    for (let j = 0; j < trimmedBuf.length - i; j++) {
      c[i] = c[i] + trimmedBuf[j] * trimmedBuf[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1, maxpos = -1;
  for (let i = d; i < trimmedBuf.length; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  let T0 = maxpos;

  const x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1];
  if (x1 && x3) {
    const a = (x1 + x3 - 2 * x2) / 2;
    const b = (x3 - x1) / 2;
    if (a) T0 = T0 - b / (2 * a);
  }

  const frequency = sampleRate / T0;
  if (frequency < 25 || frequency > 1200) return -1;
  return frequency;
}

export default function Afinador({ auth }) {
  const [selectedInstrumentKey, setSelectedInstrumentKey] = useState("violao");
  const [selectedTuningKey, setSelectedTuningKey] = useState("standard");
  const [activeStringIndex, setActiveStringIndex] = useState(0); // 6ª corda ativa por padrão
  const [notationMode, setNotationMode] = useState("solfege");
  const [tuningMode, setTuningMode] = useState("auto");
  
  const [isListening, setIsListening] = useState(false);
  const [detectedFrequency, setDetectedFrequency] = useState(82.4);
  const [centsOffset, setCentsOffset] = useState(0);
  const [isVibrating, setIsVibrating] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showMobileVolume, setShowMobileVolume] = useState(false);
  const [volume, setVolume] = useState(1.0); // Ganho independente do usuário (0% a 200%, padrão 100%)
  const [isLooping, setIsLooping] = useState(false);
  const [loopStringIndex, setLoopStringIndex] = useState(0);

  const loopTimeoutRef = useRef(null);
  const masterGainRef = useRef(null);

  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const animationFrameRef = useRef(null);
  const waveCanvasRef = useRef(null);

  const currentInstrument = useMemo(() => INSTRUMENTS_DATA[selectedInstrumentKey] || INSTRUMENTS_DATA.violao, [selectedInstrumentKey]);
  const currentTuning = useMemo(() => currentInstrument.tunings[selectedTuningKey] || Object.values(currentInstrument.tunings)[0], [currentInstrument, selectedTuningKey]);
  const currentStrings = useMemo(() => currentTuning.strings, [currentTuning]);

  useEffect(() => {
    if (activeStringIndex >= currentStrings.length) {
      setActiveStringIndex(0);
    }
  }, [currentStrings, activeStringIndex]);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try {
          audioContextRef.current.close();
        } catch (e) {
          // ignore
        }
      }
    };
  }, []);

  const getAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioContextRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(volume, ctx.currentTime);
        masterGain.connect(ctx.destination);
        masterGainRef.current = masterGain;
        audioContextRef.current = ctx;
      }
    }
    if (audioContextRef.current && audioContextRef.current.state === "suspended") {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  }, [volume]);

  // Atualização em tempo real do ganho independente (masterGain) ao alterar o slider
  useEffect(() => {
    if (masterGainRef.current && audioContextRef.current) {
      const ctx = audioContextRef.current;
      masterGainRef.current.gain.cancelScheduledValues(ctx.currentTime);
      masterGainRef.current.gain.setValueAtTime(volume, ctx.currentTime);
    }
  }, [volume]);

  const playStringAudio = useCallback(async (freq, instrumentId, instrumentType, tuningKey) => {
    try {
      if (volume <= 0) return;

      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      // Calcula nota MIDI correspondente à frequência
      const midiNote = Math.round(69 + 12 * Math.log2(freq / 440));

      // 1. Tenta reproduzir amostra real do Soundfont MusyngKite / FluidR3_GM com ganho independente
      try {
        const sfInst = await getSoundfontInstrument(ctx, instrumentId, tuningKey, masterGainRef.current);
        if (sfInst) {
          const duration = instrumentType === "bass" ? 3.8 : 3.0;
          const baseGain = instrumentType === "bass" ? 1.6 : 1.35;
          sfInst.play(midiNote, ctx.currentTime, {
            duration,
            gain: baseGain * Math.max(0.1, volume),
            destination: masterGainRef.current || ctx.destination,
          });
          return;
        }
      } catch (sfErr) {
        console.warn("[Soundfont Afinador] Fallback para síntese:", sfErr);
      }

      // 2. Fallback sintético via Web Audio com ganho independente
      const now = ctx.currentTime;
      let duration = 3.0;

      const synthGain = ctx.createGain();

      if (instrumentType === "bass") {
        duration = 3.5;
        const subOsc = ctx.createOscillator();
        subOsc.type = "sine";
        subOsc.frequency.setValueAtTime(freq, now);

        const punchOsc = ctx.createOscillator();
        punchOsc.type = "triangle";
        punchOsc.frequency.setValueAtTime(freq * 2, now);

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(450, now);

        synthGain.gain.setValueAtTime(0.001, now);
        synthGain.gain.linearRampToValueAtTime(0.6 * volume, now + 0.02);
        synthGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        subOsc.connect(filter);
        punchOsc.connect(filter);
        filter.connect(synthGain);
        synthGain.connect(masterGainRef.current || ctx.destination);

        subOsc.start(now);
        punchOsc.start(now);
        subOsc.stop(now + duration);
        punchOsc.stop(now + duration);

      } else if (instrumentType === "orchestral") {
        duration = 2.8;
        const saw = ctx.createOscillator();
        saw.type = "sawtooth";
        saw.frequency.setValueAtTime(freq, now);

        const lfo = ctx.createOscillator();
        lfo.frequency.setValueAtTime(5.5, now);
        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(freq * 0.015, now);
        lfo.connect(lfoGain);
        lfoGain.connect(saw.frequency);

        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(freq * 2, now);
        filter.Q.setValueAtTime(1.8, now);

        synthGain.gain.setValueAtTime(0.001, now);
        synthGain.gain.linearRampToValueAtTime(0.4 * volume, now + 0.12);
        synthGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        lfo.start(now);
        saw.connect(filter);
        filter.connect(synthGain);
        synthGain.connect(masterGainRef.current || ctx.destination);

        saw.start(now);
        saw.stop(now + duration);
        lfo.stop(now + duration);

      } else {
        const oscSaw = ctx.createOscillator();
        oscSaw.type = "sawtooth";
        oscSaw.frequency.setValueAtTime(freq, now);

        const oscTri = ctx.createOscillator();
        oscTri.type = "triangle";
        oscTri.frequency.setValueAtTime(freq, now);

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        const cutoff = (instrumentType === "banjo" || instrumentType === "cavaquinho")
          ? Math.min(freq * 8, 4200) 
          : Math.min(freq * 5.5, 2600);
        filter.frequency.setValueAtTime(cutoff, now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 150), now + duration);
        filter.Q.setValueAtTime(3.0, now);

        synthGain.gain.setValueAtTime(0.0001, now);
        synthGain.gain.linearRampToValueAtTime(0.5 * volume, now + 0.012);
        synthGain.gain.exponentialRampToValueAtTime(0.00001, now + duration);

        oscSaw.connect(filter);
        oscTri.connect(filter);
        filter.connect(synthGain);
        synthGain.connect(masterGainRef.current || ctx.destination);

        oscSaw.start(now);
        oscTri.start(now);
        oscSaw.stop(now + duration);
        oscTri.stop(now + duration);
      }
    } catch (e) {
      console.warn("Áudio não pôde iniciar:", e);
    }
  }, [getAudioContext, volume]);

  // Pré-carrega o Soundfont correspondente ao instrumento e afinação atuais
  useEffect(() => {
    try {
      const ctx = getAudioContext();
      if (ctx) {
        getSoundfontInstrument(ctx, currentInstrument.id, selectedTuningKey);
      }
    } catch (e) {
      // AudioContext aguardando primeira interação do usuário
    }
  }, [currentInstrument.id, selectedTuningKey, getAudioContext]);

  // Interrompe o loop se trocar de afinação ou instrumento
  useEffect(() => {
    setIsLooping(false);
    if (loopTimeoutRef.current) clearTimeout(loopTimeoutRef.current);
  }, [selectedInstrumentKey, selectedTuningKey]);

  useEffect(() => {
    return () => {
      if (loopTimeoutRef.current) clearTimeout(loopTimeoutRef.current);
    };
  }, []);

  const toggleLoop = () => {
    if (isLooping) {
      setIsLooping(false);
      if (loopTimeoutRef.current) clearTimeout(loopTimeoutRef.current);
    } else {
      setLoopStringIndex(0);
      setIsLooping(true);
    }
  };

  // Reprodução em loop contínuo sequencial com intervalo exato de 4s entre as notas
  useEffect(() => {
    if (!isLooping) {
      if (loopTimeoutRef.current) clearTimeout(loopTimeoutRef.current);
      return;
    }

    const str = currentStrings[loopStringIndex];
    if (str) {
      setActiveStringIndex(loopStringIndex);
      setIsVibrating(true);
      playStringAudio(str.freq, currentInstrument.id, currentInstrument.type, selectedTuningKey);
    }

    loopTimeoutRef.current = setTimeout(() => {
      setLoopStringIndex((prev) => (prev + 1) % currentStrings.length);
    }, 4000);

    return () => {
      if (loopTimeoutRef.current) clearTimeout(loopTimeoutRef.current);
    };
  }, [isLooping, loopStringIndex, currentStrings, currentInstrument.id, currentInstrument.type, selectedTuningKey, playStringAudio]);

  const handleStringClick = (index) => {
    const targetString = currentStrings[index];
    if (!targetString) return;
    playStringAudio(targetString.freq, currentInstrument.id, currentInstrument.type, selectedTuningKey);
  };

  const toggleListening = async () => {
    if (isListening) {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      setIsListening(false);
    } else {
      try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            autoGainControl: false,
            noiseSuppression: false,
          },
        });
        mediaStreamRef.current = stream;

        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);
        analyserRef.current = analyser;

        setIsListening(true);
        const buffer = new Float32Array(analyser.fftSize);

        const analyzeLiveAudio = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getFloatTimeDomainData(buffer);

          const pitch = detectPitchWithSubHarmonicSuppression(buffer, ctx.sampleRate);
          if (pitch !== -1) {
            setDetectedFrequency(Math.round(pitch * 10) / 10);

            if (tuningMode === "auto") {
              let closestIdx = 0;
              let minDiff = Infinity;
              currentStrings.forEach((str, idx) => {
                const diff = Math.abs(pitch - str.freq);
                if (diff < minDiff) {
                  minDiff = diff;
                  closestIdx = idx;
                }
              });

              if (minDiff < currentStrings[closestIdx].freq * 0.45) {
                setActiveStringIndex(closestIdx);
                const targetFreq = currentStrings[closestIdx].freq;
                const cents = Math.round(1200 * Math.log2(pitch / targetFreq));
                setCentsOffset(Math.max(-50, Math.min(50, cents)));
                setIsVibrating(true);
              }
            } else {
              const targetFreq = currentStrings[activeStringIndex]?.freq || 196;
              const cents = Math.round(1200 * Math.log2(pitch / targetFreq));
              setCentsOffset(Math.max(-50, Math.min(50, cents)));
              setIsVibrating(true);
            }
          }

          animationFrameRef.current = requestAnimationFrame(analyzeLiveAudio);
        };

        analyzeLiveAudio();
      } catch (err) {
        console.error("Acesso ao microfone indisponível ou negado:", err);
        setIsListening(false);
      }
    }
  };

  // Corda considerada afinada se o desvio estiver entre -10 e +10 comas/cents
  const isCordaAfinada = Math.abs(centsOffset) <= 10;

  const tuningStatus = useMemo(() => {
    if (Math.abs(centsOffset) <= 10) {
      const diffFromZero = centsOffset;
      const formattedDiff = diffFromZero === 0 
        ? "0c • Perfeito" 
        : (diffFromZero > 0 ? `+${diffFromZero}c` : `${diffFromZero}c`);

      return { 
        isAfinada: true,
        label: `Afinado! (${formattedDiff})`, 
        color: "bg-emerald-500/15 text-emerald-700 border-emerald-400 font-bold shadow-xs", 
        barColor: "bg-emerald-500" 
      };
    }
    if (centsOffset < -10) {
      return { 
        isAfinada: false,
        label: `Muito Baixo (${centsOffset}c • Aperte)`, 
        color: "bg-amber-500/15 text-amber-700 border-amber-400/40 font-semibold", 
        barColor: "bg-amber-500" 
      };
    }
    return { 
      isAfinada: false,
      label: `Muito Alto (+${centsOffset}c • Solte)`, 
      color: "bg-rose-500/15 text-rose-700 border-rose-400/40 font-semibold", 
      barColor: "bg-rose-500" 
    };
  }, [centsOffset]);

  useEffect(() => {
    let animId;
    let phase = 0;

    const renderNeonWave = () => {
      const canvas = waveCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      if (isVibrating) {
        phase += 0.07;
        const cy = height / 2;

        ctx.save();
        if (isCordaAfinada) {
          ctx.shadowColor = "#10b981";
          ctx.shadowBlur = 18;
          ctx.strokeStyle = "rgba(16, 185, 129, 0.95)";
        } else {
          ctx.shadowColor = "#e879f9";
          ctx.shadowBlur = 14;
          ctx.strokeStyle = "rgba(232, 121, 249, 0.95)";
        }
        ctx.lineWidth = 2.6;
        ctx.beginPath();

        for (let x = 0; x < width; x++) {
          const envelope = Math.sin((x / width) * Math.PI);
          const y = cy + Math.sin(x * 0.04 + phase) * 10 * envelope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Onda Secundária Harmônica
        if (isCordaAfinada) {
          ctx.shadowColor = "#34d399";
          ctx.shadowBlur = 12;
          ctx.strokeStyle = "rgba(52, 211, 153, 0.85)";
        } else {
          ctx.shadowColor = "#818cf8";
          ctx.shadowBlur = 9;
          ctx.strokeStyle = "rgba(167, 139, 250, 0.75)";
        }
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = 0; x < width; x++) {
          const envelope = Math.sin((x / width) * Math.PI);
          const y = cy + Math.sin(-x * 0.03 + phase * 1.25) * 7.5 * envelope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      animId = requestAnimationFrame(renderNeonWave);
    };

    renderNeonWave();
    return () => cancelAnimationFrame(animId);
  }, [isVibrating, activeStringIndex, isCordaAfinada]);

  const activeString = currentStrings[activeStringIndex] || currentStrings[0];

  const getSaddleClasses = () => {
    switch (currentInstrument.saddleType) {
      case "metal":
        return "bg-gradient-to-r from-[#94a3b8] via-[#f1f5f9] to-[#64748b] shadow-[2px_0_6px_rgba(0,0,0,0.65),-1px_0_2px_rgba(0,0,0,0.3)] border-t border-b border-white/60";
      case "wood_carved":
        return "bg-gradient-to-r from-[#d4b996] via-[#faf2e4] to-[#af8f69] shadow-[2px_0_5px_rgba(0,0,0,0.55),-1px_0_2px_rgba(0,0,0,0.25)] border-t border-b border-[#fdfaf3]/80";
      case "bone":
      default:
        return "bg-gradient-to-r from-[#faf6ee] via-[#ffffff] to-[#ded5c2] shadow-[2px_0_6px_rgba(0,0,0,0.6),-1px_0_3px_rgba(0,0,0,0.25)] border-t border-b border-white/90";
    }
  };

  // Distância entre as cordas emulando um instrumento real (diminuição geral de 10px para todos os instrumentos)
  const getStringGap = (type, numStrings) => {
    if (type === "bass") {
      return numStrings === 4 ? 14 : 8;
    }
    if (numStrings >= 7) {
      return 4;
    }
    // Demais instrumentos (Violão, Guitarra, Ukulele, Cavaquinho, Banjo, Violino):
    // Reduzido em 10px geral (de 16px para 6px)
    return 6;
  };

  const stringGap = getStringGap(currentInstrument.type, currentStrings.length);

  const renderInstrumentDropdown = () => (
    isMenuOpen && (
      <div className="absolute left-0 mt-3 w-72 sm:w-80 max-w-[calc(100vw-40px)] bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/90 p-3 z-50 text-slate-700 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Escolha o Instrumento</span>
          <button 
            type="button"
            onClick={() => setIsMenuOpen(false)}
            className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
          >
            Fechar
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
          {Object.values(INSTRUMENTS_DATA).map((inst) => (
            <div key={inst.id} className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedInstrumentKey(inst.id);
                  const firstTuning = Object.keys(inst.tunings)[0];
                  setSelectedTuningKey(firstTuning);
                  setActiveStringIndex(0);
                  setIsMenuOpen(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                  selectedInstrumentKey === inst.id 
                    ? "bg-indigo-600 text-white" 
                    : "hover:bg-slate-100 text-slate-800"
                }`}
              >
                <span>{inst.name}</span>
                <span className="text-[10px] opacity-75">{inst.category}</span>
              </button>

              {selectedInstrumentKey === inst.id && (
                <div className="pl-3 py-1 space-y-1">
                  {Object.entries(inst.tunings).map(([tKey, tun]) => (
                    <button
                      type="button"
                      key={tKey}
                      onClick={() => {
                        setSelectedTuningKey(tKey);
                        setActiveStringIndex(0);
                        setIsMenuOpen(false);
                      }}
                      className={`w-full text-left px-2 py-1 rounded text-[11px] transition cursor-pointer ${
                        selectedTuningKey === tKey
                          ? "bg-indigo-50 text-indigo-700 font-bold border border-indigo-200/60"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      • {tun.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  );

  return (
    <AuthenticatedLayout user={auth?.user}>
      <Head title="Afinador Realista Multi-Instrumentos - Compositor.top" />

      {/* Card do Instrumento (100% de altura no mobile, enxuto no desktop com respiro padrão de 50px) */}
      <div 
        className="relative w-full max-w-6xl mx-auto rounded-2xl sm:rounded-[32px] overflow-hidden shadow-xl sm:shadow-2xl border border-stone-800/15 flex flex-col justify-between h-[calc(100dvh-130px)] min-h-[600px] sm:h-[720px] sm:min-h-[720px] transition-all select-none"
        style={{ margin: 0 }}
      >
          
          {/* Fundo do instrumento (madeira / acabamento) */}
          <div 
            className="absolute inset-0 pointer-events-none transition-all duration-700"
            style={{ background: currentInstrument.woodStyle }}
          >
            <div 
              className="absolute inset-0 opacity-25"
              style={{
                backgroundImage: `repeating-linear-gradient(
                  0deg,
                  transparent,
                  transparent 2px,
                  rgba(0, 0, 0, 0.07) 2px,
                  rgba(0, 0, 0, 0.07) 4px
                )`,
              }}
            />

            <div className="absolute -bottom-24 -right-24 w-[560px] h-[560px] rounded-full bg-gradient-to-tl from-white/35 via-amber-100/15 to-transparent blur-3xl pointer-events-none" />
          </div>

          {/* ============================================================
              BARRA SUPERIOR (FLOATING PILL DENTRO DO CARD)
              Ocupa 100% da largura do afinador com respiro padrão de 50px
              ============================================================ */}
          <header className="relative z-40 pt-4 sm:pt-6 px-3 sm:px-6 w-full flex flex-col items-center mb-6 sm:mb-[50px]">
            {/* ============================================================
                VERSÃO DESKTOP (sm:flex): EXATAMENTE COMO NA IMAGEM 2 (NÃO MEXER!)
                ============================================================ */}
            <div className="hidden sm:flex w-full bg-white/85 backdrop-blur-xl border border-white/90 rounded-full px-4 sm:px-6 py-2 shadow-lg items-center justify-between gap-2 sm:gap-4 transition-all">
              {/* Esquerda: Ícone de Onda + Seletor de Instrumento */}
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-[3px] text-indigo-600">
                  <span className="w-1 h-3.5 bg-indigo-600 rounded-full animate-pulse" />
                  <span className="w-1 h-5 bg-indigo-600 rounded-full" />
                  <span className="w-1 h-2.5 bg-indigo-600 rounded-full" />
                </div>

                <div className="h-4 w-[1px] bg-slate-300 mx-0.5" />

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="flex items-center gap-1.5 text-left group px-2 py-1 rounded-xl hover:bg-black/5 transition cursor-pointer"
                  >
                    <div>
                      <h2 className="text-xs sm:text-sm font-black tracking-wide text-slate-800 uppercase flex items-center gap-1">
                        {currentInstrument.name}
                        <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${isMenuOpen ? "rotate-180" : ""}`} />
                      </h2>
                      <span className="text-[10px] text-slate-500 hidden md:block">
                        {currentTuning.name}
                      </span>
                    </div>
                  </button>

                  {renderInstrumentDropdown()}
                </div>
              </div>

              {/* Centro: Frequência em Hz ao vivo + Medidor de desvio Cents */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                    <span className={`w-2 h-2 rounded-full ${isListening ? "bg-indigo-600 animate-ping" : "bg-indigo-600"}`} />
                    <span className="text-[10px] sm:text-[11px]">
                      {isListening ? "Ouvindo" : "Toque na corda"}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1 font-mono">
                    <span className="text-sm sm:text-base md:text-lg font-black text-slate-900">
                      {detectedFrequency.toFixed(1)}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-slate-500 font-sans">Hz</span>
                  </div>
                </div>

                {/* Medidor Discreto de Afinação */}
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[9px] font-mono font-semibold text-slate-400">-50</span>
                  <div className="w-20 sm:w-28 md:w-32 h-1.5 bg-slate-200/90 rounded-full relative overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-400 z-10" />
                    <div 
                      className={`h-full transition-all duration-150 ${tuningStatus.barColor}`}
                      style={{
                        width: `${Math.abs(centsOffset)}%`,
                        marginLeft: centsOffset < 0 ? `${50 - Math.abs(centsOffset)}%` : "50%",
                      }}
                    />
                  </div>
                  <span className="text-[9px] font-mono font-semibold text-slate-400">+50</span>
                  <span className={`text-[10px] font-mono font-black min-w-[28px] text-right transition-colors ${
                    isCordaAfinada ? 'text-emerald-600' : (centsOffset < -10 ? 'text-amber-600' : 'text-rose-600')
                  }`}>
                    {centsOffset > 0 ? `+${centsOffset}` : centsOffset}c
                  </span>
                </div>
              </div>

              {/* Direita: Solfejo/Cifra, Loop 4s, Controle de Volume, Status e Microfone */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Botão Tocar em Loop Sequencial (4s entre as notas) */}
                <button
                  type="button"
                  onClick={toggleLoop}
                  title={isLooping ? "Parar Loop Sequencial" : "Tocar cordas sequencialmente em loop (4s)"}
                  className={`px-2 sm:px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer flex items-center gap-1 border ${
                    isLooping
                      ? "bg-emerald-600 text-white border-emerald-500 shadow-md ring-2 ring-emerald-300 animate-pulse"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                  }`}
                >
                  <Repeat className={`w-3 h-3 ${isLooping ? "animate-spin" : ""}`} />
                  <span className="hidden xs:inline sm:inline">{isLooping ? "Loop 4s" : "Loop"}</span>
                </button>

                {/* Controle de Volume com Ganho Independente (0% a 200%) */}
                <div 
                  className="flex items-center gap-1.5 bg-slate-100/90 hover:bg-slate-200/90 rounded-full px-2 py-1 border border-slate-200 transition"
                  title={`Ganho Independente: ${Math.round(volume * 100)}%`}
                >
                  <button
                    type="button"
                    onClick={() => setVolume((v) => (v > 0 ? 0 : 1.0))}
                    className="text-slate-700 hover:text-indigo-600 transition cursor-pointer"
                    title={volume === 0 ? "Desmutar (Ganho 100%)" : `Mudar para mudo (Atual: ${Math.round(volume * 100)}%)`}
                  >
                    {volume === 0 ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                    ) : (
                      <Volume2 className={`w-3.5 h-3.5 ${volume > 1.0 ? "text-indigo-600 font-bold" : ""}`} />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.05"
                    value={volume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className="w-12 sm:w-16 h-1 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <span className="text-[9px] sm:text-[10px] font-mono font-bold text-slate-600 min-w-[26px] text-right">
                    {Math.round(volume * 100)}%
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setNotationMode(notationMode === "solfege" ? "cipher" : "solfege")}
                  title="Alternar entre Solfejo (MI, LÁ...) e Cifras (E, A...)"
                  className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
                >
                  {notationMode === "solfege" ? "Solfejo" : "Cifras"}
                </button>

                <div className={`hidden sm:flex px-2.5 py-1 rounded-full text-xs font-semibold items-center gap-1.5 border ${tuningStatus.color}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                  <span>{tuningStatus.label}</span>
                </div>

                <button
                  type="button"
                  onClick={toggleListening}
                  title={isListening ? "Desativar Microfone" : "Ativar Microfone"}
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shadow-md transition-all active:scale-95 cursor-pointer ${
                    isListening
                      ? "bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-indigo-500/40 ring-4 ring-indigo-400/25"
                      : "bg-gradient-to-tr from-indigo-500 to-indigo-700 text-white hover:brightness-105 shadow-indigo-500/25"
                  }`}
                >
                  {isListening ? <Mic className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* ============================================================
                VERSÃO MOBILE (sm:hidden): ADAPTADA COM ENCAIXE PERFEITO
                ============================================================ */}
            <div className="sm:hidden w-full bg-white/90 backdrop-blur-xl border border-white/90 rounded-2xl px-3 py-2 shadow-lg flex flex-col gap-2 transition-all">
              {/* Linha 1: Instrumento + Ações Rápidas (Solfejo, Loop, Volume Popover, Mic) */}
              <div className="flex items-center justify-between gap-1 w-full">
                {/* Esquerda: Onda + Seletor de Instrumento */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="flex items-center gap-[2px] text-indigo-600 flex-shrink-0">
                    <span className="w-0.5 h-3 bg-indigo-600 rounded-full animate-pulse" />
                    <span className="w-0.5 h-4 bg-indigo-600 rounded-full" />
                    <span className="w-0.5 h-2 bg-indigo-600 rounded-full" />
                  </div>

                  <div className="relative min-w-0">
                    <button
                      type="button"
                      onClick={() => setIsMenuOpen(!isMenuOpen)}
                      className="flex items-center gap-0.5 text-left py-0.5 px-1 rounded-lg hover:bg-black/5 transition cursor-pointer min-w-0"
                    >
                      <span className="text-[11px] font-black tracking-wide text-slate-800 uppercase truncate max-w-[105px]">
                        {currentInstrument.name}
                      </span>
                      <ChevronDown className={`w-3 h-3 text-slate-500 flex-shrink-0 transition-transform ${isMenuOpen ? "rotate-180" : ""}`} />
                    </button>

                    {renderInstrumentDropdown()}
                  </div>
                </div>

                {/* Direita: Solfejo, Loop, Volume Popover, Mic */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  {/* Solfejo / Cifras */}
                  <button
                    type="button"
                    onClick={() => setNotationMode(notationMode === "solfege" ? "cipher" : "solfege")}
                    className="px-2 py-1 rounded-full text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
                  >
                    {notationMode === "solfege" ? "Solfejo" : "Cifras"}
                  </button>

                  {/* Loop */}
                  <button
                    type="button"
                    onClick={toggleLoop}
                    className={`px-2 py-1 rounded-full text-[10px] font-bold transition cursor-pointer flex items-center gap-1 border ${
                      isLooping
                        ? "bg-emerald-600 text-white border-emerald-500 shadow-md ring-2 ring-emerald-300 animate-pulse"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                    }`}
                    title={isLooping ? "Parar Loop" : "Tocar em Loop (4s)"}
                  >
                    <Repeat className={`w-3 h-3 ${isLooping ? "animate-spin" : ""}`} />
                    <span>Loop</span>
                  </button>

                  {/* Volume com Popover */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowMobileVolume((prev) => !prev)}
                      className={`p-1.5 rounded-full border transition flex items-center justify-center cursor-pointer ${
                        showMobileVolume || volume === 0
                          ? "bg-indigo-50 border-indigo-300 text-indigo-600"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                      }`}
                      title={`Volume: ${Math.round(volume * 100)}%`}
                    >
                      {volume === 0 ? (
                        <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                      ) : (
                        <Volume2 className={`w-3.5 h-3.5 ${volume > 1.0 ? "text-indigo-600 font-bold" : ""}`} />
                      )}
                    </button>

                    {showMobileVolume && (
                      <div className="absolute right-0 top-full mt-2 bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/90 p-2.5 z-50 flex items-center gap-2 animate-in fade-in zoom-in-95 duration-150 min-w-[190px]">
                        <button
                          type="button"
                          onClick={() => setVolume((v) => (v > 0 ? 0 : 1.0))}
                          className="text-slate-700 hover:text-indigo-600 transition cursor-pointer"
                        >
                          {volume === 0 ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                        <input
                          type="range"
                          min="0"
                          max="2"
                          step="0.05"
                          value={volume}
                          onChange={(e) => setVolume(parseFloat(e.target.value))}
                          className="w-24 h-1.5 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                        <span className="text-[10px] font-mono font-bold text-slate-700 min-w-[28px] text-right">
                          {Math.round(volume * 100)}%
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Microfone */}
                  <button
                    type="button"
                    onClick={toggleListening}
                    title={isListening ? "Desativar Microfone" : "Ativar Microfone"}
                    className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-all active:scale-95 cursor-pointer ${
                      isListening
                        ? "bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-indigo-500/40 ring-4 ring-indigo-400/25"
                        : "bg-gradient-to-tr from-indigo-500 to-indigo-700 text-white hover:brightness-105 shadow-indigo-500/25"
                    }`}
                  >
                    {isListening ? <Mic className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Linha 2: Frequência ao vivo + Medidor de desvio Cents */}
              <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200/60 w-full">
                {/* Frequência e Status */}
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1 text-[10px] text-slate-600 font-medium">
                    <span className={`w-1.5 h-1.5 rounded-full ${isListening ? "bg-indigo-600 animate-ping" : "bg-indigo-600"}`} />
                    <span className="text-[10px] font-semibold">{isListening ? "Ouvindo" : "Toque"}</span>
                  </div>
                  <div className="flex items-baseline gap-0.5 font-mono">
                    <span className="text-sm font-black text-slate-900">{detectedFrequency.toFixed(1)}</span>
                    <span className="text-[10px] text-slate-500 font-sans">Hz</span>
                  </div>
                </div>

                {/* Medidor Cents */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] font-mono font-semibold text-slate-400">-50</span>
                  <div className="w-20 sm:w-28 h-1.5 bg-slate-200/90 rounded-full relative overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-400 z-10" />
                    <div 
                      className={`h-full transition-all duration-150 ${tuningStatus.barColor}`}
                      style={{
                        width: `${Math.abs(centsOffset)}%`,
                        marginLeft: centsOffset < 0 ? `${50 - Math.abs(centsOffset)}%` : "50%",
                      }}
                    />
                  </div>
                  <span className="text-[9px] font-mono font-semibold text-slate-400">+50</span>
                  <span className={`text-[10px] font-mono font-black min-w-[26px] text-right ${
                    isCordaAfinada ? 'text-emerald-600' : (centsOffset < -10 ? 'text-amber-600' : 'text-rose-600')
                  }`}>
                    {centsOffset > 0 ? `+${centsOffset}` : centsOffset}c
                  </span>
                  {isCordaAfinada && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-black tracking-tight animate-pulse">
                      OK
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Sub-pill discreta com instrução */}
            <div className="flex items-center gap-2 mt-2 px-3 sm:px-4 py-1 rounded-full bg-white/45 backdrop-blur-md border border-white/70 text-[9px] sm:text-[11px] text-slate-800 font-medium shadow-2xs text-center max-w-full">
              <span className="truncate">Toque na corda ou use o microfone</span>
              <span>•</span>
              <button 
                type="button"
                onClick={() => setTuningMode(tuningMode === "auto" ? "manual" : "auto")}
                className="text-indigo-700 hover:underline font-bold cursor-pointer whitespace-nowrap"
              >
                Modo: <span className="sm:hidden">{tuningMode === "auto" ? "Auto" : "Manual"}</span><span className="hidden sm:inline">{tuningMode === "auto" ? "Automático (Auto-Detect)" : "Manual (Corda Travada)"}</span>
              </button>
            </div>
          </header>

          {/* ============================================================
              ÁREA CENTRAL DAS CORDAS, CAVALETE E RASTILHO
              O cavalete e o rastilho contínuo estendem-se verticalmente cobrindo
              TODAS as cordas (4, 5, 6 ou 7 cordas) e preenchendo 100% da altura no mobile
              ============================================================ */}
          <main 
            onClick={() => { setIsMenuOpen(false); setShowMobileVolume(false); }}
            className="relative z-20 w-full max-w-6xl my-auto py-2 sm:py-4 px-2 sm:px-6 flex-1 flex items-center justify-center min-h-0 overflow-visible"
          >
            <div className="relative w-full flex items-center justify-center min-h-0">
              
              {/* Roseta / Boca Acústica: Todo para a direita (50% visível, 50% fora do viewport) */}
              {currentInstrument.rosette && (
                currentInstrument.id === 'violao' ? (
                  /* VIOLÃO: Boca e roseta posicionadas na borda direita (somente metade visível) */
                  <div 
                    className="absolute -right-2 sm:-right-6 top-1/2 -translate-y-1/2 translate-x-1/2 w-[340px] h-[340px] sm:w-[400px] sm:h-[400px] md:w-[440px] md:h-[440px] rounded-full pointer-events-none flex items-center justify-center shadow-2xl transition-all duration-500 z-5"
                    style={{
                      background: "radial-gradient(circle, #080503 62%, #140d08 82%, #241810 100%)",
                      boxShadow: "inset 0 12px 36px rgba(0, 0, 0, 0.96), 0 20px 40px rgba(0,0,0,0.3)"
                    }}
                  >
                    {/* Anéis decorativos externos da roseta (24px de espessura de borda) */}
                    <div className="absolute inset-0 rounded-full border-[3px] sm:border-[4px] border-[#3e271a] opacity-90 shadow-sm" />
                    <div className="absolute inset-1 sm:inset-1.5 rounded-full border-[1.5px] sm:border-[2px] border-[#cbb092] opacity-80" />
                    <div className="absolute inset-2 sm:inset-3 rounded-full border-[1px] sm:border-[1.5px] border-[#22150e]" />
                    <div className="absolute inset-3 sm:inset-4 rounded-full border-[3px] sm:border-[4px] border-[#d7be9d]/90 shadow-inner" />
                    <div className="absolute inset-4.5 sm:inset-5.5 rounded-full border-[1.5px] sm:border-[2px] border-[#22150e]" />
                    <div className="absolute inset-5.5 sm:inset-6 rounded-full border border-[#f3e5d0]/70" />
                    
                    {/* BOCA DO VIOLÃO (O círculo menor central de 320px, maior que o conjunto de todas as cordas) */}
                    <div 
                      className="w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] md:w-[360px] md:h-[360px] rounded-full pointer-events-none"
                      style={{
                        background: "radial-gradient(circle, #040302 70%, #0d0906 100%)",
                        boxShadow: "inset 0 8px 28px rgba(0,0,0,0.98)"
                      }}
                    />
                  </div>
                ) : (
                  /* DEMAIS INSTRUMENTOS ACÚSTICOS (Ukulele, Cavaquinho, etc.): Posicionado todo para a direita (50% visível, 50% fora) */
                  <div 
                    className="absolute -right-2 sm:-right-6 top-1/2 -translate-y-1/2 translate-x-1/2 w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] md:w-[360px] md:h-[360px] rounded-full pointer-events-none flex items-center justify-center shadow-2xl transition-all duration-500 z-5"
                    style={{
                      background: "radial-gradient(circle, #090604 58%, #170f0b 78%, #2b1f18 100%)",
                      boxShadow: "inset 0 12px 36px rgba(0, 0, 0, 0.95), 0 20px 40px rgba(0,0,0,0.3)"
                    }}
                  >
                    <div className="absolute inset-0 rounded-full border-[4px] sm:border-[6px] border-[#3e271a] opacity-90 shadow-sm" />
                    <div className="absolute inset-1.5 sm:inset-2.5 rounded-full border-[2px] sm:border-[3px] border-[#cbb092] opacity-80" />
                    <div className="absolute inset-3 sm:inset-4 rounded-full border-[1.5px] sm:border-[2px] border-[#22150e]" />
                    <div className="absolute inset-4.5 sm:inset-6 rounded-full border-[4px] sm:border-[6px] border-[#d7be9d]/90 shadow-inner" />
                    <div className="absolute inset-7 sm:inset-9 rounded-full border-[3px] sm:border-[4px] border-[#22150e]" />
                    <div className="absolute inset-9 sm:inset-11 rounded-full border border-[#f3e5d0]/60" />
                  </div>
                )
              )}

              {/* F-Holes (Instrumentos de Orquestra - Violino/Viola/Violoncelo) */}
              {currentInstrument.fHoles && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-60 z-5">
                  <div className="text-[95px] sm:text-[115px] font-serif text-black/60 italic tracking-widest -translate-y-2">
                    ƒ &nbsp; &nbsp; &nbsp; &nbsp; ƒ
                  </div>
                </div>
              )}

              {/* CONTAINER UNIFICADO DAS CORDAS COM ESPAÇAMENTO REALISTA */}
              <div 
                className="relative w-full flex flex-col justify-center transition-all duration-300"
                style={{ gap: `${stringGap}px` }}
              >

                {/* CAVALETE / PONTE REALISTA */}
                {currentInstrument.type === 'banjo' ? (
                  <>
                    {/* ESTANDARTE CROMADO DO BANJO (Tailpiece no aro esquerdo) */}
                    <div 
                      className="absolute left-2 sm:left-4 md:left-6 top-1/2 -translate-y-1/2 w-12 sm:w-16 h-[260px] sm:h-[300px] rounded-md bg-gradient-to-r from-[#94a3b8] via-[#f8fafc] to-[#64748b] shadow-2xl z-15 border-r border-slate-400 flex flex-col justify-between py-2 items-center"
                      style={{
                        boxShadow: "10px 14px 28px rgba(0,0,0,0.6), inset 0 1px 3px rgba(255,255,255,0.9), inset -1px 0 2px rgba(0,0,0,0.4)"
                      }}
                      title="Estandarte Cromado (Tailpiece)"
                    >
                      <div className="w-full text-center text-[7px] sm:text-[8px] font-black uppercase tracking-wider text-slate-500/80 -rotate-90 my-auto select-none">
                        Tailpiece
                      </div>
                      <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-gradient-to-br from-slate-200 to-slate-500 border border-slate-600 shadow-inner" />
                    </div>

                    {/* CAVALETE FLUTUANTE DE 3 PÉS DO BANJO (Maple + Ébano) */}
                    <div 
                      className="absolute left-[30%] sm:left-[34%] md:left-[36%] top-1/2 -translate-y-1/2 w-5 sm:w-6.5 h-[240px] sm:h-[280px] rounded-xs bg-gradient-to-r from-[#dfbe8c] via-[#ebd0a7] to-[#cb9f67] shadow-xl z-15 border-r border-[#966b3b]/60 flex flex-col justify-between"
                      style={{
                        boxShadow: "6px 8px 20px rgba(0,0,0,0.5), inset 0 1px 2px rgba(255,255,255,0.6)"
                      }}
                      title="Cavalete Flutuante de 3 Pés (Maple / Ébano)"
                    >
                      {/* Topo de Ébano escuro com fendas para as cordas */}
                      <div className="absolute right-0 top-0 bottom-0 w-1.5 sm:w-2 bg-[#1c120c] rounded-r-[1px] border-l border-black/50" />
                      
                      {/* 3 Pés de apoio */}
                      <div className="w-full h-3 bg-[#b98a54] rounded-t-xs" />
                      <div className="w-full h-3.5 bg-[#b98a54]" />
                      <div className="w-full h-3 bg-[#b98a54] rounded-b-xs" />
                    </div>
                  </>
                ) : (
                  /* CAVALETE DE MADEIRA (325px de altura para instrumentos de 4 cordas, 412px desktop para demais) */
                  <div 
                    className={`absolute left-3 sm:left-7 md:left-11 top-1/2 -translate-y-1/2 w-[112px] sm:w-[134px] ${
                      currentStrings.length === 4
                        ? "h-[325px]"
                        : "h-[370px] sm:h-[412px]"
                    } rounded-[26px] sm:rounded-[32px] bg-gradient-to-r ${currentInstrument.bridgeStyle} shadow-2xl z-10 border-r border-black/40 transition-all duration-500`}
                    style={{
                      boxShadow: "14px 18px 36px rgba(0,0,0,0.65), inset -3px 0 8px rgba(255,255,255,0.08), inset 2px 2px 4px rgba(0,0,0,0.5)",
                    }}
                  >
                    <div className="absolute inset-y-2 left-2 right-2 rounded-xl sm:rounded-2xl border border-white/5 pointer-events-none" />

                    {/* Logotipo da plataforma gravado a laser no cavalete (Vertical -90deg, conforme Imagem 1) */}
                    <div className="absolute left-[44px] sm:left-[52px] right-[20px] sm:right-[26px] inset-y-0 flex items-center justify-center pointer-events-none overflow-hidden select-none z-12">
                      <img 
                        src="/images/logo-branca-1000.svg" 
                        alt="Compositor.top" 
                        className="h-4 sm:h-5 max-w-none -rotate-90 opacity-25 select-none drop-shadow-xs" 
                      />
                    </div>

                    {/* 
                      RASTILHO CONTÍNUO (SADDLE)
                      Estende-se por toda a extensão do cavalete cobrindo 100% das cordas
                    */}
                    <div 
                      className={`absolute right-2.5 sm:right-3.5 top-4 bottom-4 w-2 sm:w-2.5 rounded-[3px] z-15 transition-all duration-500 ${getSaddleClasses()}`}
                      title="Rastilho de Precisão (Saddle)"
                    >
                      <div className="absolute inset-y-1 left-0.5 w-[1px] bg-white/70" />
                      <div className="absolute inset-y-1 right-0.5 w-[1px] bg-black/25" />
                    </div>
                  </div>
                )}

                {/* ============================================================
                    CAPTADORES MAGNÉTICOS REALISTAS (Contrabaixo / Guitarra Elétrica)
                    Posicionados EXATAMENTE abaixo das cordas, com um polo magnético
                    alinhado com precisão milimétrica sob cada uma das cordas.
                    ============================================================ */}
                {currentInstrument.pickups && (
                  <div className="absolute inset-y-0 left-0 right-0 pointer-events-none z-10 flex items-center">
                    
                    {/* Captador 1: Braço (Neck Pickup) */}
                    <div 
                      className="absolute left-[41%] sm:left-[45%] -top-3.5 -bottom-3.5 w-9 sm:w-12 bg-[#0f172a] rounded-xl border border-slate-700/80 shadow-[0_12px_28px_rgba(0,0,0,0.75)] flex flex-col justify-between py-1 items-center"
                      style={{
                        boxShadow: "inset 0 1px 2px rgba(255,255,255,0.18), 0 12px 28px rgba(0,0,0,0.75)"
                      }}
                    >
                      {/* Parafuso superior de regulagem de altura */}
                      <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-slate-400 border border-slate-600 shadow-inner flex items-center justify-center my-0.5">
                        <div className="w-1.5 h-[1px] bg-slate-700"></div>
                      </div>

                      {/* Polos Magnéticos: Um par ou polo exatamente abaixo de cada corda */}
                      <div className="w-full flex flex-col" style={{ gap: `${stringGap}px` }}>
                        {currentStrings.map((_, pIdx) => (
                          <div key={`neck-pole-${pIdx}`} className="h-11 flex items-center justify-center">
                            {currentInstrument.type === 'bass' ? (
                              <div className="flex gap-1 items-center justify-center">
                                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 border border-slate-300 shadow-sm ring-1 ring-black/40" />
                                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 border border-slate-300 shadow-sm ring-1 ring-black/40" />
                              </div>
                            ) : (
                              <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 border border-slate-300 shadow-sm ring-1 ring-black/40 flex items-center justify-center">
                                <div className="w-2 h-[1px] bg-slate-700"></div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Parafuso inferior de regulagem de altura */}
                      <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-slate-400 border border-slate-600 shadow-inner flex items-center justify-center my-0.5">
                        <div className="w-1.5 h-[1px] bg-slate-700"></div>
                      </div>
                    </div>

                    {/* Captador 2: Ponte (Bridge Pickup) */}
                    <div 
                      className="absolute left-[52%] sm:left-[55%] -top-3.5 -bottom-3.5 w-9 sm:w-12 bg-[#0f172a] rounded-xl border border-slate-700/80 shadow-[0_12px_28px_rgba(0,0,0,0.75)] flex flex-col justify-between py-1 items-center"
                      style={{
                        boxShadow: "inset 0 1px 2px rgba(255,255,255,0.18), 0 12px 28px rgba(0,0,0,0.75)"
                      }}
                    >
                      {/* Parafuso superior de regulagem de altura */}
                      <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-slate-400 border border-slate-600 shadow-inner flex items-center justify-center my-0.5">
                        <div className="w-1.5 h-[1px] bg-slate-700"></div>
                      </div>

                      {/* Polos Magnéticos: Um par ou polo exatamente abaixo de cada corda */}
                      <div className="w-full flex flex-col" style={{ gap: `${stringGap}px` }}>
                        {currentStrings.map((_, pIdx) => (
                          <div key={`bridge-pole-${pIdx}`} className="h-11 flex items-center justify-center">
                            {currentInstrument.type === 'bass' ? (
                              <div className="flex gap-1 items-center justify-center">
                                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 border border-slate-300 shadow-sm ring-1 ring-black/40" />
                                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 border border-slate-300 shadow-sm ring-1 ring-black/40" />
                              </div>
                            ) : (
                              <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 border border-slate-300 shadow-sm ring-1 ring-black/40 flex items-center justify-center">
                                <div className="w-2 h-[1px] bg-slate-700"></div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Parafuso inferior de regulagem de altura */}
                      <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-slate-400 border border-slate-600 shadow-inner flex items-center justify-center my-0.5">
                        <div className="w-1.5 h-[1px] bg-slate-700"></div>
                      </div>
                    </div>
                  </div>
                )}

                {/* LISTA DE CORDAS COM ESPAÇAMENTO REALISTA */}
                {currentStrings.map((str, idx) => {
                  const isActive = activeStringIndex === idx;
                  const displayNote = notationMode === "solfege" ? str.solfege : str.cipher;

                  return (
                    <div
                      key={`${str.stringNum}-${idx}`}
                      onClick={() => handleStringClick(idx)}
                      className={`relative w-full h-11 flex items-center group cursor-pointer ${isActive ? 'z-[35]' : 'z-30'}`}
                      style={{ zIndex: isActive ? 35 : 30 }}
                    >
                      {/* BADGE COM O NÚMERO DA CORDA (6ª, 5ª...) */}
                      <div className="absolute left-1 sm:left-3 md:left-5 z-40">
                        <div 
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white text-xs sm:text-sm font-bold shadow-md transition-all duration-150 ${
                            isActive
                              ? isCordaAfinada
                                ? "scale-110 shadow-emerald-500/70 ring-2 ring-emerald-300"
                                : "scale-110 shadow-rose-500/50"
                              : "hover:scale-105"
                          }`}
                          style={{
                            background: isActive && isCordaAfinada
                              ? "radial-gradient(circle at 35% 35%, #10b981, #047857 80%)"
                              : "radial-gradient(circle at 35% 35%, #ff4d6d, #be123c 80%)",
                            boxShadow: isActive && isCordaAfinada
                              ? "0 0 16px rgba(16,185,129,0.75), 0 3px 6px rgba(0,0,0,0.35)"
                              : "0 3px 6px rgba(0,0,0,0.35)",
                          }}
                        >
                          {str.stringNum}
                        </div>
                      </div>

                      {/* PINO DO CAVALETE (Bridge Pin) - Bolinha com z-index 100 conforme solicitado */}
                      {currentInstrument.type !== 'banjo' && (
                        <div 
                          className="absolute left-[2.0rem] sm:left-[3.2rem] md:left-[4.25rem] z-20 flex items-center justify-center pointer-events-none"
                          style={{ zIndex: 100 }}
                        >
                          <div 
                            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border transition-all duration-200 ${
                              isActive 
                                ? isCordaAfinada
                                  ? "bg-[#f0fdf4] ring-2 ring-emerald-400 shadow-lg shadow-emerald-500/60 scale-105"
                                  : "bg-[#f5f0e6] ring-2 ring-indigo-400 shadow-lg shadow-indigo-500/50 scale-105" 
                                : "bg-[#eee6d8] border-[#a89b88] shadow-md hover:brightness-110"
                            }`}
                            style={{
                              background: isActive 
                                ? isCordaAfinada
                                  ? "radial-gradient(circle at 35% 35%, #ffffff, #bbf7d0 70%)"
                                  : "radial-gradient(circle at 35% 35%, #ffffff, #e9d5ff 70%)" 
                                : "radial-gradient(circle at 35% 35%, #ffffff, #dcd2c4 85%)",
                              boxShadow: "0 4px 6px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.9)",
                            }}
                          >
                            <div className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full m-auto mt-2 sm:mt-2.5 opacity-90 ${isCordaAfinada && isActive ? 'bg-emerald-950' : 'bg-[#1b1511]'}`} />
                          </div>
                        </div>
                      )}

                      {/* 
                        CORDA HORIZONTAL ESTICADA
                        Passa DIRETAMENTE SOBRE O RASTILHO no cavalete e SOBRE OS CAPTADORES
                        SEMPRE VISÍVEL no topo de tudo (z-30) - a bolinha fica por baixo da corda
                        Ao pressionar (isActive): apenas aplica opacidade 0.8 na corda
                        Preenche 100% do espaço à direita (-right-16 sm:-right-24 md:-right-36)
                      */}
                      <div 
                        className={`absolute ${
                          currentInstrument.type === 'banjo'
                            ? "left-[1.0rem] sm:left-[1.8rem] md:left-[2.4rem]"
                            : "left-[3.0rem] sm:left-[4.2rem] md:left-[5.25rem]"
                        } -right-16 sm:-right-24 md:-right-36 lg:-right-48 flex items-center pointer-events-none z-30 transition-opacity duration-150 ${
                          isActive ? "opacity-80" : "opacity-100"
                        }`}
                      >
                        {/* Sombra da corda */}
                        <div 
                          className={`absolute w-full translate-y-1.5 blur-[1.5px] transition-colors ${
                            isActive && isCordaAfinada ? "bg-emerald-950/40" : "bg-black/35"
                          }`}
                          style={{ height: `${str.thickness}px` }}
                        />

                        {/* Linha da corda sólida contínua de ponta a ponta sem corte */}
                        <div 
                          className={`w-full transition-all duration-200 ${
                            isActive
                              ? isCordaAfinada
                                ? "bg-gradient-to-r from-emerald-400 via-green-200 to-emerald-400 shadow-[0_0_16px_#10b981,0_0_26px_rgba(16,185,129,0.9)]"
                                : "bg-gradient-to-r from-[#f472b6] via-[#f0abfc] to-[#e879f9] shadow-[0_0_14px_#d946ef]"
                              : "bg-gradient-to-b from-white via-slate-100 to-slate-300 shadow-[0_1px_2px_rgba(0,0,0,0.5)] group-hover:brightness-125"
                          }`}
                          style={{
                            height: `${str.thickness}px`,
                          }}
                        />

                        {/* ONDA OSCILANTE NO CANVAS (Corda ativa com animação viva) */}
                        {isActive && (
                          <div className="absolute inset-0 -top-6 -bottom-6 w-full pointer-events-none z-30 flex items-center">
                            <canvas
                              ref={waveCanvasRef}
                              width={1200}
                              height={50}
                              className="w-full h-12"
                            />
                          </div>
                        )}
                      </div>

                      {/* BADGE DA NOTA MUSICAL ESCALONADO (SOLFEJO OU CIFRA) */}
                      <div 
                        className="absolute z-40 transition-all duration-300"
                        style={{ left: `${str.badgeOffsetPercent}%` }}
                      >
                        <div 
                          className={`rounded-full flex items-center justify-center font-black tracking-wider transition-all duration-200 ${
                            isActive
                              ? isCordaAfinada
                                ? "w-11 h-11 sm:w-12 sm:h-12 text-sm sm:text-base text-white ring-4 ring-emerald-400/90 shadow-[0_0_28px_rgba(16,185,129,0.95)] scale-110"
                                : "w-11 h-11 sm:w-12 sm:h-12 text-sm sm:text-base text-white ring-4 ring-pink-500/60 shadow-[0_0_24px_rgba(217,70,239,0.9)] scale-110"
                              : "w-9 h-9 sm:w-10 sm:h-10 text-xs sm:text-sm text-white group-hover:scale-105 shadow-lg"
                          }`}
                          style={{
                            background: isActive
                              ? isCordaAfinada
                                ? "radial-gradient(circle at 35% 35%, #10b981, #047857 80%)"
                                : "radial-gradient(circle at 35% 35%, #ec4899, #c026d3 80%)"
                              : "radial-gradient(circle at 35% 35%, #ff4d6d, #be123c 80%)",
                            boxShadow: isActive
                              ? isCordaAfinada
                                ? "0 0 28px #34d399, 0 4px 10px rgba(0,0,0,0.4)"
                                : "0 0 22px #e879f9, 0 4px 10px rgba(0,0,0,0.4)"
                              : "0 4px 10px rgba(0,0,0,0.35)",
                          }}
                        >
                          {displayNote}
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            </div>
          </main>

          {/* ============================================================
              RODAPÉ DENTRO DO CARD COM SELETORES RÁPIDOS
              Corda Alvo com alto contraste e 100% de legibilidade em qualquer madeira/corpo
              ============================================================ */}
          {/* ============================================================
              RODAPÉ DENTRO DO CARD COM SELETORES RÁPIDOS
              Desktop: Em linha única como na Imagem 2 (Inalterado)
              Mobile: Cada informação em sua própria linha com Select no padrão da plataforma
              ============================================================ */}
          <footer className="relative z-30 pb-3 sm:pb-5 px-3 sm:px-6 w-full mt-4 sm:mt-[50px]">
            {/* ============================================================
                VERSÃO DESKTOP (hidden sm:flex): EXATAMENTE COMO NA IMAGEM 2
                ============================================================ */}
            <div className="hidden sm:flex items-center justify-between text-xs font-medium gap-2.5 w-full">
              {/* Esquerda: Informação da corda ativa */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 shadow-md">
                  <span className="font-black text-slate-100 uppercase tracking-wider text-[11px] drop-shadow-xs">
                    Corda Alvo:
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full font-mono font-black text-xs transition-all shadow-xs ${
                    isCordaAfinada
                      ? "bg-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.9)] ring-2 ring-emerald-300"
                      : "bg-white/95 text-slate-900"
                  }`}>
                    {activeString.stringNum} • {activeString.solfege} ({activeString.cipher}) • {activeString.freq.toFixed(2)} Hz
                  </span>
                </div>
              </div>

              {/* Direita: Chips de atalho para afinações rápidas */}
              <div className="flex items-center gap-2 overflow-x-auto py-1">
                {Object.entries(currentInstrument.tunings).map(([tKey, tun]) => (
                  <button
                    type="button"
                    key={tKey}
                    onClick={() => {
                      setSelectedTuningKey(tKey);
                      setActiveStringIndex(0);
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] whitespace-nowrap transition border cursor-pointer backdrop-blur-md shadow-xs ${
                      selectedTuningKey === tKey
                        ? "bg-white text-indigo-700 font-black border-indigo-400 shadow-sm ring-2 ring-indigo-400/30"
                        : "bg-black/50 hover:bg-black/65 text-white border-white/20 font-bold"
                    }`}
                  >
                    {tun.name.split("(")[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* ============================================================
                VERSÃO MOBILE (sm:hidden): CADA INFORMAÇÃO EM UMA LINHA
                E SELECT NO PADRÃO VISUAL DA PLATAFORMA
                ============================================================ */}
            <div className="sm:hidden flex flex-col gap-2.5 w-full">
              {/* Linha 1: Corda Alvo (Ocupa linha inteira para não quebrar a notação nem esmagar o texto) */}
              <div className="w-full flex items-center">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/20 shadow-md">
                  <span className="font-black text-slate-100 uppercase tracking-wider text-[10px] drop-shadow-xs whitespace-nowrap">
                    Corda Alvo:
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full font-mono font-black text-xs whitespace-nowrap transition-all shadow-xs ${
                    isCordaAfinada
                      ? "bg-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.9)] ring-2 ring-emerald-300"
                      : "bg-white/95 text-slate-900"
                  }`}>
                    {activeString.stringNum} • {activeString.solfege} ({activeString.cipher}) • {activeString.freq.toFixed(2)} Hz
                  </span>
                </div>
              </div>

              {/* Linha 2: Seletor de Afinação no Padrão da Plataforma (Ocupa sua própria linha sem colidir com o botão flutuante) */}
              <div className="w-full max-w-[calc(100%-4.25rem)] relative">
                <div className="w-full bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-2 transition-all">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 shrink-0">
                      Afinação:
                    </span>
                    <span className="text-xs font-bold text-slate-800 truncate">
                      {currentTuning.name}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 pointer-events-none" />
                </div>

                <select
                  value={selectedTuningKey}
                  onChange={(e) => {
                    setSelectedTuningKey(e.target.value);
                    setActiveStringIndex(0);
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
                >
                  {Object.entries(currentInstrument.tunings).map(([tKey, tun]) => (
                    <option key={tKey} value={tKey} className="text-slate-800 bg-white font-medium">
                      {tun.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </footer>
        </div>
    </AuthenticatedLayout>
  );
}
