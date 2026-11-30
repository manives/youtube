import numpy as np
from typing import List, Tuple, Dict, Optional
from .harmonic_key_filter import get_harmonic_weight
from .chord_normalizer import parse_chord_components

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

# Construção dos gabaritos de acordes para o HMM
def _build_hmm_chord_templates() -> Tuple[List[str], np.ndarray, np.ndarray]:
    """
    Gera lista de estados, matriz de gabaritos harmônicos (treble) e vetor de tônicas de baixo (bass).
    """
    states = []
    treble_templates = []
    bass_roots = []

    # 1. 12 Tríades Maiores (com tolerância harmônica para add9 e maj7)
    for idx, root in enumerate(NOTE_NAMES):
        states.append(root)
        t = np.zeros(12, dtype=np.float32)
        t[idx] = 1.0                # Tônica
        t[(idx + 4) % 12] = 0.85     # 3M
        t[(idx + 7) % 12] = 0.80     # 5J
        t[(idx + 2) % 12] = 0.35     # 9M / add9
        t[(idx + 11) % 12] = 0.30    # 7M
        t /= np.linalg.norm(t)
        treble_templates.append(t)
        bass_roots.append(idx)

    # 2. 12 Tríades Menores (com tolerância harmônica para m7)
    for idx, root in enumerate(NOTE_NAMES):
        states.append(f"{root}m")
        t = np.zeros(12, dtype=np.float32)
        t[idx] = 1.0                # Tônica
        t[(idx + 3) % 12] = 0.90     # 3m
        t[(idx + 7) % 12] = 0.80     # 5J
        t[(idx + 10) % 12] = 0.60    # 7m (m7)
        t /= np.linalg.norm(t)
        treble_templates.append(t)
        bass_roots.append(idx)

    # 3. 12 Acordes com Sétima Dominante
    for idx, root in enumerate(NOTE_NAMES):
        states.append(f"{root}7")
        t = np.zeros(12, dtype=np.float32)
        t[idx] = 1.0                # Tônica
        t[(idx + 4) % 12] = 0.85     # 3M
        t[(idx + 7) % 12] = 0.75     # 5J
        t[(idx + 10) % 12] = 0.70    # 7m
        t /= np.linalg.norm(t)
        treble_templates.append(t)
        bass_roots.append(idx)

    # 4. 12 Inversões Maiores com Terça no Baixo (ex: A/C#, D/F#, E/G#, G/B, C/E)
    for idx, root in enumerate(NOTE_NAMES):
        bass_note_name = NOTE_NAMES[(idx + 4) % 12]
        states.append(f"{root}/{bass_note_name}")
        t = np.zeros(12, dtype=np.float32)
        t[idx] = 1.0                # Tônica
        t[(idx + 4) % 12] = 0.85     # 3M
        t[(idx + 7) % 12] = 0.80     # 5J
        t /= np.linalg.norm(t)
        treble_templates.append(t)
        bass_roots.append((idx + 4) % 12)  # Terça no Baixo

    # 5. Estado N.C. (Sem Acorde / Silêncio)
    states.append("N.C.")
    t_nc = np.zeros(12, dtype=np.float32)
    treble_templates.append(t_nc)
    bass_roots.append(-1)

    return states, np.array(treble_templates), np.array(bass_roots)


CHORD_STATES, HMM_TREBLE_TEMPLATES, HMM_BASS_ROOTS = _build_hmm_chord_templates()
STATE_TO_INDEX = {s: i for i, s in enumerate(CHORD_STATES)}


def build_transition_matrix(
    key: str = "C",
    mode: str = "major",
    self_transition_prob: float = 0.88
) -> np.ndarray:
    """
    Constrói a matriz de transição de Markov A[i, j] em escala logarítmica,
    incorporando a probabilidade de permanência e a gramática harmônica de cadências musicais.
    """
    num_states = len(CHORD_STATES)
    trans = np.zeros((num_states, num_states), dtype=np.float64)

    # Transição padrão de fundo
    base_prob = (1.0 - self_transition_prob) / float(num_states - 1)
    trans.fill(base_prob)
    np.fill_diagonal(trans, self_transition_prob)

    key_root = parse_chord_components(key)["root"] or "C"
    from .harmonic_key_filter import NOTE_TO_SEMITONE
    key_semi = NOTE_TO_SEMITONE.get(key_root, 0)
    is_maj = "maj" in (mode or "major").lower()

    # Mapeamento de graus diatônicos em semitons
    # Major: I(0), ii(2), iii(4), IV(5), V(7), vi(9), vii(11)
    # Minor: i(0), ii(2), III(3), iv(5), v/V(7), VI(8), VII(10)

    # Modulação das transições por pesos harmônicos do acorde de destino 'j'
    for i, src_state in enumerate(CHORD_STATES):
        src_comp = parse_chord_components(src_state)
        src_root = src_comp["root"]
        src_semi = NOTE_TO_SEMITONE.get(src_root, -1) if src_root else -1
        src_interval = (src_semi - key_semi) % 12 if src_semi >= 0 else -1

        for j, target_state in enumerate(CHORD_STATES):
            if i == j:
                continue

            if target_state == "N.C.":
                trans[i, j] *= 0.02
                continue

            tgt_comp = parse_chord_components(target_state)
            tgt_root = tgt_comp["root"]
            tgt_semi = NOTE_TO_SEMITONE.get(tgt_root, -1) if tgt_root else -1
            tgt_interval = (tgt_semi - key_semi) % 12 if tgt_semi >= 0 else -1

            weight = get_harmonic_weight(target_state, key, mode)
            if weight >= 1.15:
                trans[i, j] *= 2.0
            elif weight <= 0.60:
                trans[i, j] *= 0.005

            # Cadências harmônicas privilegiadas
            if is_maj and src_interval >= 0 and tgt_interval >= 0:
                # I -> vi (0 -> 9: ex: A -> F#m, o movimento mais clássico de baladas)
                if src_interval == 0 and tgt_interval == 9:
                    trans[i, j] *= 3.5
                # vi -> IV (9 -> 5: ex: F#m -> D) ou vi -> ii (9 -> 2: F#m -> Bm)
                elif src_interval == 9 and tgt_interval in [5, 2]:
                    trans[i, j] *= 3.2
                # vi -> V (9 -> 7: ex: F#m -> E)
                elif src_interval == 9 and tgt_interval == 7:
                    trans[i, j] *= 2.8
                # V -> I (7 -> 0)
                elif src_interval == 7 and tgt_interval == 0:
                    trans[i, j] *= 3.2
                # IV -> I (5 -> 0) ou IV -> V (5 -> 7)
                elif src_interval == 5 and tgt_interval in [0, 7]:
                    trans[i, j] *= 2.8
                # ii -> V (2 -> 7)
                elif src_interval == 2 and tgt_interval == 7:
                    trans[i, j] *= 3.0
                # I -> IV, I -> V (0 -> 5, 7)
                elif src_interval == 0 and tgt_interval in [5, 7]:
                    trans[i, j] *= 2.6
                # Condução de baixo por graus conjuntos: I -> I/3 -> IV (0 -> 0/3 -> 5)
                elif src_interval == 0 and "/" in target_state and tgt_interval == 0:
                    trans[i, j] *= 3.0
                elif "/" in src_state and src_interval == 0 and tgt_interval == 5:
                    trans[i, j] *= 3.2
                # V/3 -> I (Sensível no baixo resolvendo na tônica: 7/3 -> 0)
                elif "/" in src_state and src_interval == 7 and tgt_interval == 0:
                    trans[i, j] *= 3.2
            elif not is_maj and src_interval >= 0 and tgt_interval >= 0:
                # V/v -> i (7 -> 0)
                if src_interval == 7 and tgt_interval == 0:
                    trans[i, j] *= 3.2
                # iv -> i (5 -> 0) ou iv -> V (5 -> 7)
                elif src_interval == 5 and tgt_interval in [0, 7]:
                    trans[i, j] *= 2.8
                # VI -> VII -> i (8 -> 10 -> 0)
                elif src_interval == 8 and tgt_interval == 10:
                    trans[i, j] *= 3.0
                elif src_interval == 10 and tgt_interval == 0:
                    trans[i, j] *= 3.0

    # Renormaliza linhas para soma 1.0 e converte para log
    for i in range(num_states):
        row_sum = np.sum(trans[i])
        if row_sum > 0:
            trans[i] /= row_sum

    return np.log(np.maximum(1e-12, trans))


def decode_viterbi_chords(
    sync_treble: np.ndarray,
    sync_bass: np.ndarray,
    intervals: List[Tuple[float, float]],
    key: str = "C",
    mode: str = "major"
) -> List[Tuple[float, float, str, float]]:
    """
    Decodifica a progressão harmônica ótima global via algoritmo de Viterbi.

    Retorna lista de tuplas: (start_time, end_time, chord_name, confidence)
    """
    num_steps = len(intervals)
    num_states = len(CHORD_STATES)

    if num_steps == 0:
        return []

    # Detecta se a gravação é predominantemente vocal/melódica sem base de contrabaixo
    avg_bass_energy = float(np.mean(np.linalg.norm(sync_bass, axis=1)))
    is_melody_vocal_audio = avg_bass_energy < 0.35

    # 1. Matriz de Log-Verossimilhança de Emissão B[t, j]
    log_emissions = np.zeros((num_steps, num_states), dtype=np.float64)
    beta_scale = 18.0 if is_melody_vocal_audio else 16.0

    for t in range(num_steps):
        t_vec = sync_treble[t]
        b_vec = sync_bass[t]
        energy = np.linalg.norm(t_vec) + np.linalg.norm(b_vec)

        if energy < 1e-3:
            # Silêncio -> favorece N.C.
            log_emissions[t].fill(-10.0)
            log_emissions[t, STATE_TO_INDEX["N.C."]] = 2.0
            continue

        dominant_bass_pitch = int(np.argmax(b_vec)) if np.max(b_vec) > 0.40 else -1

        for j in range(num_states):
            state_name = CHORD_STATES[j]
            if state_name == "N.C.":
                log_emissions[t, j] = -5.0
                continue

            template = HMM_TREBLE_TEMPLATES[j]
            bass_root = HMM_BASS_ROOTS[j]

            treble_score = float(np.dot(t_vec, template))
            bass_score = float(b_vec[bass_root]) if bass_root >= 0 else 0.0

            harmonic_multiplier = get_harmonic_weight(state_name, key, mode)

            if is_melody_vocal_audio:
                # Motor de Harmonização Melódica (Vocal Harmonizer):
                # Para voz solo, relaciona a nota cantada com as tríades canônicas do campo harmônico
                if harmonic_multiplier >= 1.0:
                    # Acordes principais do campo harmônico (I, vi, IV, V, ii, iii)
                    final_score = treble_score * (harmonic_multiplier ** 1.6)
                else:
                    # Acordes fora do campo harmônico são fortemente atenuados em voz solo
                    final_score = treble_score * 0.15
            else:
                # Áudio com arranjo instrumental completo
                bass_penalty = 1.0
                if dominant_bass_pitch >= 0 and bass_root >= 0:
                    if dominant_bass_pitch == bass_root:
                        bass_penalty = 1.35
                    else:
                        comp = parse_chord_components(state_name)
                        from .harmonic_key_filter import NOTE_TO_SEMITONE
                        c_root_semi = NOTE_TO_SEMITONE.get(comp["root"], -1)
                        if c_root_semi >= 0:
                            interval_to_bass = (dominant_bass_pitch - c_root_semi) % 12
                            if interval_to_bass in [3, 4, 7]:
                                bass_penalty = 1.0
                            else:
                                bass_penalty = 0.55

                raw_score = (0.50 * treble_score + 0.50 * bass_score) * bass_penalty
                final_score = raw_score * harmonic_multiplier

            log_emissions[t, j] = beta_scale * final_score

    # 2. Matriz de Transição Logarítmica (Maior estabilidade temporal para voz solo)
    trans_prob = 0.94 if is_melody_vocal_audio else 0.87
    log_trans = build_transition_matrix(key, mode, self_transition_prob=trans_prob)

    # 3. Trellis de Viterbi
    trellis = np.zeros((num_steps, num_states), dtype=np.float64)
    backtrack = np.zeros((num_steps, num_states), dtype=np.int32)

    # Inicialização (t=0)
    trellis[0] = log_emissions[0]

    # Recursão direta (t=1..T-1)
    for t in range(1, num_steps):
        for j in range(num_states):
            # Vetor de transição de todos os estados anteriores 'i' para 'j'
            candidates = trellis[t - 1] + log_trans[:, j]
            best_prev = int(np.argmax(candidates))
            trellis[t, j] = candidates[best_prev] + log_emissions[t, j]
            backtrack[t, j] = best_prev

    # 4. Backtracking da melhor sequência
    best_last_state = int(np.argmax(trellis[-1]))
    best_path = [best_last_state]

    for t in range(num_steps - 1, 0, -1):
        best_prev = backtrack[t, best_path[-1]]
        best_path.append(best_prev)

    best_path.reverse()

    # 5. Agrupamento de janelas consecutivas com o mesmo acorde
    chord_segments: List[Tuple[float, float, str, float]] = []
    if not best_path:
        return chord_segments

    curr_state_idx = best_path[0]
    curr_start, curr_end = intervals[0]
    curr_confidences = [float(np.clip(np.exp(log_emissions[0, curr_state_idx] / beta_scale), 0.5, 0.99))]

    for t in range(1, num_steps):
        state_idx = best_path[t]
        int_start, int_end = intervals[t]
        conf = float(np.clip(np.exp(log_emissions[t, state_idx] / beta_scale), 0.5, 0.99))

        if state_idx == curr_state_idx:
            curr_end = int_end
            curr_confidences.append(conf)
        else:
            chord_name = CHORD_STATES[curr_state_idx]
            avg_conf = float(np.mean(curr_confidences))
            chord_segments.append((round(curr_start, 3), round(curr_end, 3), chord_name, round(avg_conf, 2)))
            curr_state_idx = state_idx
            curr_start = int_start
            curr_end = int_end
            curr_confidences = [conf]

    # Adiciona último segmento
    chord_name = CHORD_STATES[curr_state_idx]
    avg_conf = float(np.mean(curr_confidences))
    chord_segments.append((round(curr_start, 3), round(curr_end, 3), chord_name, round(avg_conf, 2)))

    return chord_segments
