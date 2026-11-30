from typing import Dict, Optional
from .chord_normalizer import parse_chord_components

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
NOTE_TO_SEMITONE = {
    "C": 0, "B#": 0,
    "C#": 1, "Db": 1,
    "D": 2,
    "D#": 3, "Eb": 3,
    "E": 4, "Fb": 4,
    "F": 5, "E#": 5,
    "F#": 6, "Gb": 6,
    "G": 7,
    "G#": 8, "Ab": 8,
    "A": 9,
    "A#": 10, "Bb": 10,
    "B": 11, "Cb": 11
}


def get_harmonic_weight(chord_name: str, key: str = "C", mode: str = "major") -> float:
    """
    Calcula o multiplicador de probabilidade Bayesiana do acorde com base no campo harmônico da tonalidade.
    Acordes diatônicos recebem bônus (1.15 a 1.35).
    Dominantes secundárias e empréstimos recebem peso neutro/leve (0.95 a 1.05).
    Acordes dissonantes e fora do campo harmônico (ex: F em Lá Maior) recebem penalidade severa (0.50).
    """
    if not chord_name or chord_name == "N.C.":
        return 1.0

    comp = parse_chord_components(chord_name)
    root = comp["root"]
    if not root or root not in NOTE_TO_SEMITONE:
        return 1.0

    key_root = parse_chord_components(key)["root"] or "C"
    key_root_semi = NOTE_TO_SEMITONE.get(key_root, 0)
    chord_root_semi = NOTE_TO_SEMITONE.get(root, 0)

    # Intervalo em semitons a partir da tônica da música (0 a 11)
    interval = (chord_root_semi - key_root_semi) % 12
    quality = comp["quality"] or "maj"
    is_minor = "m" in quality and "maj" not in quality and "dim" not in quality
    is_dim = "dim" in quality or "b5" in quality
    is_dom7 = "7" in quality and "maj7" not in quality and "m7" not in quality

    mode_lower = mode.lower() if mode else "major"

    if "maj" in mode_lower:
        # Campo Harmônico Maior: [0 (I), 2 (ii), 4 (iii), 5 (IV), 7 (V), 9 (vi), 11 (vii°)]
        if interval == 0:
            return 1.35 if not is_minor else 0.85  # Tônica I Maior (ex: A em A)
        elif interval == 2:
            return 1.20 if is_minor else 1.05      # ii menor (Bm em A) / V/V (B em A)
        elif interval == 4:
            return 1.15 if is_minor else 1.00      # iii menor (C#m em A) / V/vi (C# em A)
        elif interval == 5:
            return 1.30 if not is_minor else 0.80  # IV Maior (D em A)
        elif interval == 7:
            return 1.35 if (not is_minor or is_dom7) else 0.75  # V Maior / V7 (E / E7 em A)
        elif interval == 9:
            return 1.25 if is_minor else 1.00      # vi menor (F#m em A) / VI (F# em A)
        elif interval == 11:
            return 1.05 if (is_minor or is_dim) else 0.70  # vii° (G#dim / G#m em A)
        elif interval == 10:
            return 0.95 if not is_minor else 0.70  # bVII (G em A - empréstimo comum)
        elif interval == 3:
            return 0.90 if not is_minor else 0.70  # bIII (C em A)
        else:
            # Fora do campo harmônico (ex: interval 8 = F em A, interval 1 = Bb em A, interval 6 = Eb em A)
            return 0.50
    else:
        # Campo Harmônico Menor: [0 (i), 2 (ii°), 3 (III), 5 (iv), 7 (v/V), 8 (VI), 10 (VII)]
        if interval == 0:
            return 1.35 if is_minor else 0.90      # Tônica i Menor
        elif interval == 2:
            return 1.10 if (is_minor or is_dim) else 0.80 # ii°
        elif interval == 3:
            return 1.25 if not is_minor else 0.80  # III Maior Relativa
        elif interval == 5:
            return 1.25 if is_minor else 0.80      # iv Menor
        elif interval == 7:
            return 1.30                            # v menor ou V maior dominante
        elif interval == 8:
            return 1.25 if not is_minor else 0.80  # VI Maior (F em Am)
        elif interval == 10:
            return 1.20 if not is_minor else 0.80  # VII Subtônica (G em Am)
        elif interval == 11:
            return 1.10 if (is_minor or is_dim) else 0.80 # Sensível menor harmônica
        else:
            return 0.50
