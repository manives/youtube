import re
from typing import List
from ..models.schemas import ChordItem
from .chord_normalizer import normalize_chord, parse_chord_components
from .harmonic_key_filter import get_harmonic_weight

SHARP_KEYS = ["G", "D", "A", "E", "B", "F#", "C#", "Em", "Bm", "F#m", "C#m", "G#m", "D#m"]
FLAT_KEYS = ["F", "Bb", "Eb", "Ab", "Db", "Gb", "Dm", "Gm", "Cm", "Fm", "Bbm", "Ebm"]

FLAT_TO_SHARP = {"Db": "C#", "Eb": "D#", "Gb": "F#", "Ab": "G#", "Bb": "A#"}
SHARP_TO_FLAT = {"C#": "Db", "D#": "Eb", "F#": "Gb", "G#": "Ab", "A#": "Bb"}


def adjust_enharmonic(chord_str: str, key: str) -> str:
    """
    Ajusta a grafia enarmônica da tônica de acordo com a armadura da tonalidade detectada.
    """
    comp = parse_chord_components(chord_str)
    root = comp["root"]
    if not root:
        return chord_str

    is_flat_key = key in FLAT_KEYS or "b" in key
    is_sharp_key = key in SHARP_KEYS or "#" in key

    new_root = root
    if is_flat_key and root in SHARP_TO_FLAT:
        new_root = SHARP_TO_FLAT[root]
    elif is_sharp_key and root in FLAT_TO_SHARP:
        new_root = FLAT_TO_SHARP[root]

    qual = comp["quality"] or ""
    bass = f"/{comp['bass']}" if comp["bass"] else ""
    return f"{new_root}{qual}{bass}"


def smooth_chords(
    chords: List[ChordItem],
    key: str = "C",
    mode: str = "major",
    min_chord_duration: float = 0.85
) -> List[ChordItem]:
    """
    Pós-processamento avançado da progressão harmônica:
    1. Ajuste enarmônico coerente com a tonalidade.
    2. Consolidação de acordes contíguos idênticos.
    3. Absorção seletiva de transientes (preservando acordes diatônicos como F#m logo após A).
    4. Filtragem de ruídos transitórios não-diatônicos.
    """
    if not chords:
        return []

    # Passo 1: Normalização e ajuste enarmônico inicial
    processed: List[ChordItem] = []
    for item in chords:
        norm = normalize_chord(item.raw_chord)
        enharmonic = adjust_enharmonic(norm, key)
        comp = parse_chord_components(enharmonic)
        
        weight = get_harmonic_weight(enharmonic, key, mode)
        is_alien = weight <= 0.60

        processed.append(
            ChordItem(
                start=round(item.start, 3),
                end=round(item.end, 3),
                duration=round(item.end - item.start, 3),
                raw_chord=item.raw_chord,
                normalized_chord=enharmonic,
                root=comp["root"],
                quality=comp["quality"],
                bass=comp["bass"],
                confidence=round(item.confidence * (0.7 if is_alien else 1.0), 2),
                needs_review=item.confidence < 0.60 or is_alien
            )
        )

    # Passo 2: Consolidação contígua (apenas se for estritamente o mesmo acorde e baixo)
    root_consolidated: List[ChordItem] = []
    for item in processed:
        if not root_consolidated:
            root_consolidated.append(item)
            continue

        prev = root_consolidated[-1]
        if prev.normalized_chord == item.normalized_chord:
            prev.end = item.end
            prev.duration = round(prev.end - prev.start, 3)
            prev.confidence = round((prev.confidence + item.confidence) / 2.0, 2)
        else:
            root_consolidated.append(item)

    # Passo 3: Absorção de transitórios "sanduíche"
    # Apenas absorve se 'curr' for um acorde estranho ao tom (alien) ou ruído instantâneo (< 0.35s)
    sandwich_filtered: List[ChordItem] = []
    i = 0
    n = len(root_consolidated)
    while i < n:
        curr = root_consolidated[i]
        if 0 < i < n - 1:
            prev = sandwich_filtered[-1]
            next_item = root_consolidated[i + 1]
            c_weight = get_harmonic_weight(curr.normalized_chord, key, mode)
            is_c_alien = c_weight <= 0.60
            
            # Se for alien ou ruído muito rápido (< 0.35s), absorve no vizinho
            if prev.root == next_item.root and (is_c_alien or curr.duration < 0.35):
                prev.end = next_item.end
                prev.duration = round(prev.end - prev.start, 3)
                i += 2  # Pula curr e next_item
                continue
        sandwich_filtered.append(curr)
        i += 1

    # Passo 4: Remoção de ruídos muito curtos (< 0.35s para diatônicos, < 1.5s para alien)
    duration_filtered: List[ChordItem] = []
    for item in sandwich_filtered:
        weight = get_harmonic_weight(item.normalized_chord, key, mode)
        is_alien = weight <= 0.60
        threshold = 1.5 if is_alien else min_chord_duration

        if item.duration < threshold and duration_filtered:
            prev = duration_filtered[-1]
            prev.end = item.end
            prev.duration = round(prev.end - prev.start, 3)
        elif is_alien and item.duration < 1.8 and duration_filtered:
            prev = duration_filtered[-1]
            prev.end = item.end
            prev.duration = round(prev.end - prev.start, 3)
        else:
            duration_filtered.append(item)

    if not duration_filtered:
        duration_filtered = sandwich_filtered

    # Passo 5: Fusão final de adjacentes idênticos
    final_merged: List[ChordItem] = []
    for item in duration_filtered:
        if not final_merged:
            final_merged.append(item)
            continue

        last = final_merged[-1]
        if last.normalized_chord == item.normalized_chord:
            last.end = item.end
            last.duration = round(last.end - last.start, 3)
            last.confidence = round((last.confidence + item.confidence) / 2.0, 2)
        else:
            final_merged.append(item)

    return final_merged
