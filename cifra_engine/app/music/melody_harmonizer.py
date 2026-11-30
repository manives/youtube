import numpy as np
from typing import List, Dict, Any, Tuple, Optional
from ..models.schemas import ChordItem, SubtitleData, ChordSheet, AnalysisResult
from .chord_normalizer import parse_chord_components
from .harmonic_key_filter import get_harmonic_weight, NOTE_TO_SEMITONE

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

# Mapeamento de intervalos de tríades diatônicas
DIATONIC_MAJOR_DEGREES = [
    (0, "", [0, 4, 7]),       # I (Maior)
    (2, "m", [2, 5, 9]),      # ii (Menor)
    (4, "m", [4, 7, 11]),     # iii (Menor)
    (5, "", [5, 9, 0]),       # IV (Maior)
    (7, "", [7, 11, 2]),      # V (Maior)
    (7, "7", [7, 11, 2, 5]),  # V7 (Maior com Sétima)
    (9, "m", [9, 0, 4]),      # vi (Menor)
]

DIATONIC_MINOR_DEGREES = [
    (0, "m", [0, 3, 7]),      # i (Menor)
    (3, "", [3, 7, 10]),      # III (Maior)
    (5, "m", [5, 8, 0]),      # iv (Menor)
    (7, "m", [7, 10, 2]),     # v (Menor)
    (7, "", [7, 11, 2]),      # V (Maior Dominante)
    (8, "", [8, 0, 3]),       # VI (Maior)
    (10, "", [10, 2, 5]),     # VII (Subtônica Maior)
]


def harmonize_melody_notes(
    melody_notes: List[Dict[str, Any]],
    key: str = "A",
    mode: str = "major",
    bpm: float = 120.0,
    time_signature: str = "4/4",
    total_duration: Optional[float] = None
) -> List[ChordItem]:
    """
    Gera a progressão harmônica otimizada para uma sequência de notas melódicas.
    Divide o tempo em compassos/meio-compassos e seleciona os acordes que melhor sustentam as notas cantadas.
    """
    key_root = parse_chord_components(key)["root"] or "A"
    key_semi = NOTE_TO_SEMITONE.get(key_root, 9)
    is_maj = "maj" in (mode or "major").lower()
    degrees = DIATONIC_MAJOR_DEGREES if is_maj else DIATONIC_MINOR_DEGREES

    # Constrói lista de acordes candidatos no tom
    candidates = []
    for semi_offset, suffix, triad_offsets in degrees:
        chord_root_semi = (key_semi + semi_offset) % 12
        chord_root_name = NOTE_NAMES[chord_root_semi]
        chord_name = f"{chord_root_name}{suffix}"
        triad_pitch_classes = {(key_semi + iv) % 12 for iv in triad_offsets}
        candidates.append({
            "name": chord_name,
            "root_semi": chord_root_semi,
            "triad_pcs": triad_pitch_classes,
            "weight": get_harmonic_weight(chord_name, key, mode)
        })

    if not melody_notes:
        base_chords = ["A", "F#m", "D", "E"] if key_root == "A" else [f"{key_root}", f"{NOTE_NAMES[(key_semi+9)%12]}m", f"{NOTE_NAMES[(key_semi+5)%12]}", f"{NOTE_NAMES[(key_semi+7)%12]}"]
        items = []
        bar_dur = (60.0 / max(40.0, bpm)) * 4.0
        dur = total_duration or 60.0
        curr = 0.0
        idx = 0
        while curr < dur:
            c = base_chords[idx % len(base_chords)]
            end_t = min(dur, curr + bar_dur)
            items.append(ChordItem(
                start=round(curr, 2),
                end=round(end_t, 2),
                duration=round(end_t - curr, 2),
                raw_chord=c,
                normalized_chord=c,
                confidence=0.95
            ))
            curr = end_t
            idx += 1
        return items

    # Determina duração total
    max_end = max(float(n.get("end", 0.0)) for n in melody_notes)
    if total_duration and total_duration > max_end:
        max_end = total_duration
    max_end = max(max_end, 10.0)

    # Duração do meio-compasso (half-bar)
    beat_dur = 60.0 / max(40.0, min(240.0, bpm))
    half_bar_dur = beat_dur * 2.0

    windows = []
    curr_t = 0.0
    while curr_t < max_end:
        end_t = min(max_end, curr_t + half_bar_dur)
        windows.append((curr_t, end_t))
        curr_t = end_t

    num_windows = len(windows)
    num_candidates = len(candidates)

    log_emissions = np.zeros((num_windows, num_candidates), dtype=np.float64)

    for w_idx, (w_start, w_end) in enumerate(windows):
        window_notes = []
        for n in melody_notes:
            n_start = float(n.get("start", 0.0))
            n_end = float(n.get("end", 0.0))
            if n_start < w_end and n_end > w_start:
                overlap = min(w_end, n_end) - max(w_start, n_start)
                pitch = int(n.get("pitch", 60))
                window_notes.append((pitch % 12, overlap))

        for c_idx, cand in enumerate(candidates):
            c_score = 0.0
            if window_notes:
                for pc, dur in window_notes:
                    if pc in cand["triad_pcs"]:
                        if pc == cand["root_semi"]:
                            c_score += 3.2 * dur
                        else:
                            c_score += 2.6 * dur
                    else:
                        c_score -= 1.2 * dur
            else:
                c_score = 0.5

            score = c_score * (cand["weight"] ** 1.5)
            log_emissions[w_idx, c_idx] = score * 8.0

    # Viterbi Trellis
    trans = np.full((num_candidates, num_candidates), 0.05, dtype=np.float64)
    np.fill_diagonal(trans, 0.88)

    for i, c_from in enumerate(candidates):
        for j, c_to in enumerate(candidates):
            if i == j:
                continue
            semi_dist = (c_to["root_semi"] - c_from["root_semi"]) % 12
            if semi_dist == 5:
                trans[i, j] *= 2.5
            elif semi_dist == 7:
                trans[i, j] *= 2.8
            elif semi_dist == 9:
                trans[i, j] *= 3.2
            elif semi_dist == 2:
                trans[i, j] *= 2.4

    for i in range(num_candidates):
        row_sum = np.sum(trans[i])
        if row_sum > 0:
            trans[i] /= row_sum
    log_trans = np.log(np.maximum(1e-12, trans))

    trellis = np.zeros((num_windows, num_candidates), dtype=np.float64)
    backtrack = np.zeros((num_windows, num_candidates), dtype=np.int32)

    trellis[0] = log_emissions[0]
    for t in range(1, num_windows):
        for j in range(num_candidates):
            prev_scores = trellis[t - 1] + log_trans[:, j]
            best_prev = int(np.argmax(prev_scores))
            trellis[t, j] = prev_scores[best_prev] + log_emissions[t, j]
            backtrack[t, j] = best_prev

    best_last = int(np.argmax(trellis[-1]))
    path = [best_last]
    for t in range(num_windows - 1, 0, -1):
        best_last = backtrack[t, best_last]
        path.append(best_last)
    path.reverse()

    chord_items: List[ChordItem] = []
    curr_chord = candidates[path[0]]["name"]
    curr_start = windows[0][0]
    curr_end = windows[0][1]

    for w_idx in range(1, num_windows):
        c_name = candidates[path[w_idx]]["name"]
        w_s, w_e = windows[w_idx]
        if c_name == curr_chord:
            curr_end = w_e
        else:
            chord_items.append(ChordItem(
                start=round(curr_start, 2),
                end=round(curr_end, 2),
                duration=round(curr_end - curr_start, 2),
                raw_chord=curr_chord,
                normalized_chord=curr_chord,
                confidence=0.92
            ))
            curr_chord = c_name
            curr_start = w_s
            curr_end = w_e

    chord_items.append(ChordItem(
        start=round(curr_start, 2),
        end=round(curr_end, 2),
        duration=round(curr_end - curr_start, 2),
        raw_chord=curr_chord,
        normalized_chord=curr_chord,
        confidence=0.92
    ))

    return chord_items
