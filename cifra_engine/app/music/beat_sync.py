import numpy as np
from typing import Tuple, List


def pool_beat_synchronous(
    treble_hpcp: np.ndarray,
    bass_hpcp: np.ndarray,
    times: np.ndarray,
    bpm: float,
    total_duration: float,
    subdivisions_per_beat: int = 2
) -> Tuple[np.ndarray, np.ndarray, List[Tuple[float, float]]]:
    """
    Agrupa e sintetiza frames de HPCP em janelas sincronizadas com o andamento rítmico (BPM).
    Remove ruídos percussivos transitórios e foca nas mudanças harmônicas reais.

    Retorna:
      - sync_treble: np.ndarray (num_windows, 12)
      - sync_bass: np.ndarray (num_windows, 12)
      - intervals: List[Tuple[start_time, end_time]]
    """
    valid_bpm = float(bpm) if bpm and bpm > 30 else 120.0
    beat_period = 60.0 / valid_bpm
    window_duration = beat_period / float(max(1, subdivisions_per_beat))

    # Garante que a janela fique em um intervalo razoável (0.20s a 0.40s)
    window_duration = float(np.clip(window_duration, 0.20, 0.50))

    windows = []
    curr_t = 0.0
    while curr_t < total_duration:
        end_t = min(total_duration, curr_t + window_duration)
        windows.append((curr_t, end_t))
        curr_t = end_t

    num_windows = len(windows)
    sync_treble = np.zeros((num_windows, 12), dtype=np.float32)
    sync_bass = np.zeros((num_windows, 12), dtype=np.float32)

    for w_idx, (w_start, w_end) in enumerate(windows):
        # Localiza os frames STFT que pertencem a esta janela temporal
        frame_mask = (times >= w_start) & (times <= w_end)
        if not np.any(frame_mask):
            # Se não houver frame exato, pega o mais próximo
            nearest_idx = np.argmin(np.abs(times - (w_start + w_end) / 2.0))
            t_vec = treble_hpcp[nearest_idx]
            b_vec = bass_hpcp[nearest_idx]
        else:
            # Mediana dos frames da janela (robusto contra outliers e transitórios de bateria)
            t_vec = np.median(treble_hpcp[frame_mask], axis=0)
            b_vec = np.median(bass_hpcp[frame_mask], axis=0)

        t_norm = np.linalg.norm(t_vec)
        if t_norm > 0:
            t_vec = t_vec / t_norm

        b_norm = np.linalg.norm(b_vec)
        if b_norm > 0:
            b_vec = b_vec / b_norm

        sync_treble[w_idx] = t_vec
        sync_bass[w_idx] = b_vec

    return sync_treble, sync_bass, windows
