import numpy as np
import scipy.signal as signal
from typing import Tuple, List, Optional
import soundfile as sf
import logging

logger = logging.getLogger(__name__)

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]


def parabolic_interpolation(mag: np.ndarray, k: int) -> Tuple[float, float]:
    """
    Interpolação parabólica sub-bin no espectro logarítmico para precisão microtonal.
    """
    if k <= 0 or k >= len(mag) - 1:
        return float(k), float(mag[k])
    alpha = float(np.log(max(1e-9, mag[k - 1])))
    beta = float(np.log(max(1e-9, mag[k])))
    gamma = float(np.log(max(1e-9, mag[k + 1])))
    denom = alpha - 2.0 * beta + gamma
    if abs(denom) < 1e-9:
        return float(k), float(mag[k])
    delta = 0.5 * (alpha - gamma) / denom
    delta = float(np.clip(delta, -0.6, 0.6))
    peak_mag = float(np.exp(beta - 0.25 * (alpha - gamma) * delta))
    return float(k) + delta, peak_mag


def estimate_tuning_offset(
    magnitude: np.ndarray,
    freqs: np.ndarray,
    min_freq: float = 80.0,
    max_freq: float = 1800.0
) -> float:
    """
    Estima a afinação global da gravação (desvio em semitons/cents em relação ao padrão A4 = 440Hz).
    Compensa instrumentos afinados ligeiramente mais altos ou baixos (ex: 442Hz ou meio-tom abaixo).
    """
    freq_step = freqs[1] - freqs[0]
    peaks_devs = []
    peaks_weights = []

    # Amostra frames com boa energia ao longo da música
    frame_step = max(1, magnitude.shape[1] // 150)
    for t_idx in range(0, magnitude.shape[1], frame_step):
        frame_mag = magnitude[:, t_idx]
        frame_max = np.max(frame_mag)
        if frame_max < 1e-3:
            continue

        peaks, _ = signal.find_peaks(frame_mag, height=frame_max * 0.10, distance=3)
        for p in peaks:
            k_ref, p_mag = parabolic_interpolation(frame_mag, p)
            freq = k_ref * freq_step
            if min_freq <= freq <= max_freq:
                midi = 69.0 + 12.0 * np.log2(freq / 440.0)
                dev = midi - round(midi)
                peaks_devs.append(dev)
                peaks_weights.append(p_mag)

    if not peaks_devs:
        return 0.0

    offset = float(np.average(peaks_devs, weights=peaks_weights))
    logger.info(f"[HPCP:Tuning] Afinação calibrada: {offset*100:+.1f} cents ({440.0 * (2.0 ** (offset/12.0)):.1f} Hz)")
    return float(np.clip(offset, -0.45, 0.45))


def compute_hpcp_frames(
    audio_path: str,
    sr: int = 44100,
    hop_length: int = 2048,
    n_fft: int = 8192,
    fmin_bass: float = 40.0,
    fmax_bass: float = 240.0,
    fmin_treble: float = 240.0,
    fmax_treble: float = 2800.0,
    num_harmonics: int = 4
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, float]:
    """
    Calcula o Perfil Harmônico de Classes de Alturas (HPCP) de precisão cirúrgica:
    - Calibração de afinação (Tuning Offset Compensation).
    - Separação de Banda Baixa (Baixo/Tônica) e Banda Alta (Harmonia).
    - Atenuação de sobretons harmônicos para eliminação de falsas notas.

    Retorna:
      - treble_hpcp: np.ndarray (num_frames, 12)
      - bass_hpcp: np.ndarray (num_frames, 12)
      - time_stamps: np.ndarray (num_frames,)
      - duration: float
    """
    data, file_sr = sf.read(audio_path)
    if data.ndim > 1:
        data = np.mean(data, axis=1)

    if file_sr != sr:
        num_target_samples = int(len(data) * float(sr) / float(file_sr))
        data = signal.resample(data, num_target_samples)

    total_duration = len(data) / float(sr)

    # STFT de alta definição
    window = signal.windows.hann(n_fft, sym=False)
    freqs, times, Zxx = signal.stft(
        data,
        fs=sr,
        window=window,
        nperseg=n_fft,
        noverlap=n_fft - hop_length,
        boundary=None,
        padded=True
    )

    magnitude = np.abs(Zxx)
    magnitude = np.log1p(100.0 * magnitude)

    num_freq_bins, num_frames = magnitude.shape
    freq_step = freqs[1] - freqs[0]

    # Estima afinação geral da música
    tuning_offset = estimate_tuning_offset(magnitude, freqs)

    treble_hpcp = np.zeros((num_frames, 12), dtype=np.float32)
    bass_hpcp = np.zeros((num_frames, 12), dtype=np.float32)

    sigma_semitone = 0.35

    for t_idx in range(num_frames):
        frame_mag = magnitude[:, t_idx]
        frame_max = np.max(frame_mag)
        if frame_max < 1e-4:
            continue

        # 1. Picos no Baixo (40Hz a 240Hz)
        bass_peaks, _ = signal.find_peaks(frame_mag, height=frame_max * 0.08, distance=3)
        for p_idx in bass_peaks:
            k_ref, p_mag = parabolic_interpolation(frame_mag, p_idx)
            freq = k_ref * freq_step
            if fmin_bass <= freq <= fmax_bass:
                midi_pitch = 69.0 + 12.0 * np.log2(max(1.0, freq) / 440.0) - tuning_offset
                nominal_semitone = int(round(midi_pitch))
                semitone_offset = midi_pitch - nominal_semitone
                pitch_class = nominal_semitone % 12

                weight = p_mag * np.exp(-0.5 * (semitone_offset / sigma_semitone) ** 2)
                # Pondera frequências fundamentais mais graves com maior ênfase na tônica
                inv_freq_weight = 1.0 + (100.0 / max(50.0, freq))
                bass_hpcp[t_idx, pitch_class] += weight * inv_freq_weight

        # 2. Picos na Banda Harmônica (240Hz a 2800Hz)
        treble_peaks, _ = signal.find_peaks(frame_mag, height=frame_max * 0.04, distance=3)
        for p_idx in treble_peaks:
            k_ref, p_mag = parabolic_interpolation(frame_mag, p_idx)
            freq = k_ref * freq_step
            if fmin_treble <= freq <= fmax_treble:
                midi_pitch = 69.0 + 12.0 * np.log2(max(1.0, freq) / 440.0) - tuning_offset
                nominal_semitone = int(round(midi_pitch))
                semitone_offset = midi_pitch - nominal_semitone
                pitch_class = nominal_semitone % 12

                weight = p_mag * np.exp(-0.5 * (semitone_offset / sigma_semitone) ** 2)
                treble_hpcp[t_idx, pitch_class] += weight

                # Contribuição sub-harmônica (reforça a nota fundamental que gerou o harmônico)
                for h in range(2, num_harmonics + 1):
                    sub_freq = freq / float(h)
                    if sub_freq >= fmin_treble:
                        sub_midi = 69.0 + 12.0 * np.log2(sub_freq / 440.0) - tuning_offset
                        sub_pc = int(round(sub_midi)) % 12
                        treble_hpcp[t_idx, sub_pc] += weight * (0.35 ** (h - 1))

        # Normalização L2
        t_norm = np.linalg.norm(treble_hpcp[t_idx])
        if t_norm > 0:
            treble_hpcp[t_idx] /= t_norm

        b_norm = np.linalg.norm(bass_hpcp[t_idx])
        if b_norm > 0:
            bass_hpcp[t_idx] /= b_norm

    return treble_hpcp, bass_hpcp, times, total_duration
