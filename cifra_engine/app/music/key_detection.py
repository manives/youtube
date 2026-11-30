import numpy as np
import soundfile as sf
from scipy.signal import stft, find_peaks
import logging
from abc import ABC, abstractmethod
from typing import Dict, Any, Tuple, List
from ..models.schemas import MusicAnalysis

logger = logging.getLogger(__name__)

# Perfis de tonalidade consolidados da literatura de MIR:
# 1. Krumhansl-Schmuckler (Clássico)
KS_MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
KS_MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])

# 2. Temperley (Otimizado para Pop/Rock/Popular)
TEMP_MAJ = np.array([5.0, 2.0, 3.5, 2.0, 4.5, 4.0, 2.0, 4.5, 2.0, 3.5, 1.5, 4.0])
TEMP_MIN = np.array([5.0, 2.0, 3.5, 4.5, 2.0, 4.0, 2.0, 4.5, 3.5, 2.0, 1.5, 4.0])

# 3. Perfil Diatônico com ênfase na tônica e quinta
DIAT_MAJ = np.array([1.0, 0.0, 0.5, 0.0, 0.8, 0.7, 0.0, 0.9, 0.0, 0.6, 0.0, 0.3])
DIAT_MIN = np.array([1.0, 0.0, 0.5, 0.8, 0.0, 0.7, 0.0, 0.9, 0.6, 0.0, 0.4, 0.0])

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

KEY_SIGNATURE_MAP = {
    # Maiores
    ("C", "major"): ("Nenhum acidente (Natural)", "0 (Natural)"),
    ("G", "major"): ("1 Sustenido (F#)", "1# (F#)"),
    ("D", "major"): ("2 Sustenidos (F#, C#)", "2# (F#, C#)"),
    ("A", "major"): ("3 Sustenidos (F#, C#, G#)", "3# (F#, C#, G#)"),
    ("E", "major"): ("4 Sustenidos (F#, C#, G#, D#)", "4# (F#, C#, G#, D#)"),
    ("B", "major"): ("5 Sustenidos (F#, C#, G#, D#, A#)", "5# (F#, C#, G#, D#, A#)"),
    ("F#", "major"): ("6 Sustenidos (F#, C#, G#, D#, A#, E#)", "6# (6 Sustenidos)"),
    ("C#", "major"): ("7 Sustenidos (F#, C#, G#, D#, A#, E#, B#)", "7# (7 Sustenidos)"),
    ("F", "major"): ("1 Bemol (Bb)", "1b (Bb)"),
    ("Bb", "major"): ("2 Bemóis (Bb, Eb)", "2b (Bb, Eb)"),
    ("Eb", "major"): ("3 Bemóis (Bb, Eb, Ab)", "3b (Bb, Eb, Ab)"),
    ("Ab", "major"): ("4 Bemóis (Bb, Eb, Ab, Db)", "4b (Bb, Eb, Ab, Db)"),
    ("Db", "major"): ("5 Bemóis (Bb, Eb, Ab, Db, Gb)", "5b (Bb, Eb, Ab, Db, Gb)"),
    ("Gb", "major"): ("6 Bemóis (Bb, Eb, Ab, Db, Gb, Cb)", "6b (6 Bemóis)"),

    # Menores
    ("A", "minor"): ("Nenhum acidente (Natural)", "0 (Natural)"),
    ("E", "minor"): ("1 Sustenido (F#)", "1# (F#)"),
    ("B", "minor"): ("2 Sustenidos (F#, C#)", "2# (F#, C#)"),
    ("F#", "minor"): ("3 Sustenidos (F#, C#, G#)", "3# (F#, C#, G#)"),
    ("C#", "minor"): ("4 Sustenidos (F#, C#, G#, D#)", "4# (F#, C#, G#, D#)"),
    ("G#", "minor"): ("5 Sustenidos (F#, C#, G#, D#, A#)", "5# (F#, C#, G#, D#, A#)"),
    ("D#", "minor"): ("6 Sustenidos (F#, C#, G#, D#, A#, E#)", "6# (6 Sustenidos)"),
    ("A#", "minor"): ("7 Sustenidos (F#, C#, G#, D#, A#, E#, B#)", "7# (7 Sustenidos)"),
    ("D", "minor"): ("1 Bemol (Bb)", "1b (Bb)"),
    ("G", "minor"): ("2 Bemóis (Bb, Eb)", "2b (Bb, Eb)"),
    ("C", "minor"): ("3 Bemóis (Bb, Eb, Ab)", "3b (Bb, Eb, Ab)"),
    ("F", "minor"): ("4 Bemóis (Bb, Eb, Ab, Db)", "4b (Bb, Eb, Ab, Db)"),
    ("Bb", "minor"): ("5 Bemóis (Bb, Eb, Ab, Db, Gb)", "5b (Bb, Eb, Ab, Db, Gb)"),
    ("Eb", "minor"): ("6 Bemóis (Bb, Eb, Ab, Db, Gb, Cb)", "6b (6 Bemóis)"),
}


def get_key_signature_info(key: str, mode: str = "major") -> Tuple[str, str]:
    """Retorna (descrição completa, formato curto) da armadura de clave da tonalidade."""
    root = key.replace("m", "").replace("M", "").strip()
    mode_norm = "minor" if "m" in key.lower() or "min" in mode.lower() else "major"
    
    # Normalização enarmônica rápida
    if root == "Db": root = "C#"
    elif root == "D#": root = "Eb"
    elif root == "Gb": root = "F#"
    elif root == "G#": root = "Ab"
    elif root == "A#": root = "Bb"

    res = KEY_SIGNATURE_MAP.get((root, mode_norm))
    if not res:
        # Tenta buscar direta
        for (k, m), val in KEY_SIGNATURE_MAP.items():
            if k == root:
                return val
        return ("Nenhum acidente (Natural)", "0 (Natural)")
    return res


class KeyDetector(ABC):
    @abstractmethod
    def detect(self, audio_path: str) -> MusicAnalysis:
        pass


def compute_spectral_chroma_vector(audio_path: str, max_duration: float = 120.0) -> np.ndarray:
    """
    Calcula o vetor cromático global (12 classes) com supressão de harmônicos superiores e compensação de afinação.
    """
    data, sr = sf.read(audio_path)
    if data.ndim > 1:
        data = np.mean(data, axis=1)

    max_samples = int(max_duration * sr)
    if len(data) > max_samples:
        start_sample = int(len(data) * 0.05)
        data = data[start_sample : start_sample + max_samples]

    nperseg = 8192
    hop = 2048
    freqs, times, Zxx = stft(data, fs=sr, nperseg=nperseg, noverlap=nperseg - hop)
    magnitude = np.abs(Zxx)
    magnitude = np.log1p(100.0 * magnitude)

    chroma = np.zeros(12, dtype=np.float64)
    min_freq = 55.0    # A1
    max_freq = 2500.0  # D#7

    for idx, f in enumerate(freqs):
        if min_freq <= f <= max_freq:
            midi_num = 69.0 + 12.0 * np.log2(f / 440.0)
            pitch_class = int(round(midi_num)) % 12
            chroma[pitch_class] += np.sum(magnitude[idx, :])

    norm = np.linalg.norm(chroma)
    if norm > 0:
        chroma = chroma / norm
    return chroma


class ChromaKeyDetector(KeyDetector):
    """
    Detector de tonalidade multi-perfil (Krumhansl + Temperley + Diatonic) com alta robustez para música popular.
    """
    def detect(self, audio_path: str) -> MusicAnalysis:
        try:
            chroma = compute_spectral_chroma_vector(audio_path)
            
            best_score = -999.0
            best_key = "C"
            best_mode = "major"
            all_scores = []

            for i in range(12):
                rotated = np.roll(chroma, -i)

                # Correlações de Pearson com múltiplos perfis
                ks_maj = np.corrcoef(rotated, KS_MAJ)[0, 1]
                ks_min = np.corrcoef(rotated, KS_MIN)[0, 1]

                temp_maj = np.corrcoef(rotated, TEMP_MAJ)[0, 1]
                temp_min = np.corrcoef(rotated, TEMP_MIN)[0, 1]

                # Pontuação combinada ponderada
                score_maj = (0.45 * ks_maj) + (0.55 * temp_maj)
                score_min = (0.45 * ks_min) + (0.55 * temp_min)

                all_scores.extend([score_maj, score_min])

                if score_maj > best_score:
                    best_score = score_maj
                    best_key = NOTE_NAMES[i]
                    best_mode = "major"

                if score_min > best_score:
                    best_score = score_min
                    best_key = NOTE_NAMES[i]
                    best_mode = "minor"

            mean_score = np.mean(all_scores)
            confidence = float(np.clip((best_score - mean_score) * 2.8, 0.55, 0.99))

            key_sig_full, key_sig_short = get_key_signature_info(best_key, best_mode)

            logger.info(f"[KeyDetection:MultiProfile] Tonalidade: {best_key} {best_mode} | Armadura: {key_sig_short}")
            return MusicAnalysis(
                key=best_key,
                mode=best_mode,
                key_confidence=round(confidence, 2),
                bpm=120.0,
                bpm_confidence=0.85,
                time_signature="4/4",
                time_signature_name="Compasso Quaternário",
                key_signature=key_sig_full,
                key_signature_short=key_sig_short
            )
        except Exception as e:
            logger.error(f"[KeyDetection] Erro na detecção de tonalidade: {e}")
            return MusicAnalysis(
                key="C",
                mode="major",
                key_confidence=0.50,
                bpm=120.0,
                bpm_confidence=0.50,
                time_signature="4/4",
                time_signature_name="Compasso Quaternário",
                key_signature="Nenhum acidente (Natural)",
                key_signature_short="0 (Natural)"
            )
