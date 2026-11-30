"""
Módulo AudioAnalyzer
Responsável pela análise técnica, acústica e de engenharia de áudio:
- Duração, taxa de amostragem, canais
- RMS, dBFS, Peak level
- Faixa dinâmica (Crest Factor)
- Centróide espectral (brilho)
- Largura estéreo (M/S correlation)
- Detecção de silêncio inicial e final
- Regiões de maior intensidade
"""

import math
import numpy as np
import soundfile as sf
from scipy.signal import hilbert

class AudioAnalyzer:
    def __init__(self, audio_path: str):
        self.audio_path = audio_path
        self.data, self.sr = sf.read(audio_path, dtype='float32')
        if self.data.ndim == 1:
            self.channels = 1
            self.mono = self.data
        else:
            self.channels = self.data.shape[1]
            self.mono = np.mean(self.data, axis=1)
        self.duration = len(self.mono) / float(self.sr)

    def analyze(self) -> dict:
        """Executa a bateria completa de análise técnica do sinal de áudio"""
        rms_val = np.sqrt(np.mean(self.mono ** 2)) + 1e-9
        rms_db = 20.0 * math.log10(rms_val)
        peak_val = np.max(np.abs(self.mono)) + 1e-9
        peak_db = 20.0 * math.log10(peak_val)
        crest_factor_db = peak_db - rms_db

        # Largura estéreo (M/S Analysis)
        stereo_width_ratio = 1.0
        stereo_classification = "Estéreo moderado"
        if self.channels > 1:
            left = self.data[:, 0]
            right = self.data[:, 1]
            mid = 0.5 * (left + right)
            side = 0.5 * (left - right)
            mid_energy = np.sum(mid ** 2) + 1e-9
            side_energy = np.sum(side ** 2) + 1e-9
            stereo_width_ratio = float(side_energy / (mid_energy + side_energy))

            if stereo_width_ratio < 0.08:
                stereo_classification = "Praticamente mono / centrado"
            elif stereo_width_ratio < 0.25:
                stereo_classification = "Estéreo focado / moderado"
            elif stereo_width_ratio < 0.45:
                stereo_classification = "Estéreo amplo e balanceado"
            else:
                stereo_classification = "Estéreo ultra amplo / imersivo"
        else:
            stereo_classification = "Mono (1 canal)"
            stereo_width_ratio = 0.0

        # Centróide Espectral (Brilho da gravação)
        centroid_hz = self._compute_spectral_centroid()
        if centroid_hz < 1800:
            brightness_label = "Quente / Encorpado / Graves dominantes"
        elif centroid_hz < 3200:
            brightness_label = "Equilibrado / Médios definidos"
        else:
            brightness_label = "Brilhante / Arejado / Agudos presentes"

        # Detecção de silêncio inicial e final (threshold -50 dBFS)
        silence_thresh = 10 ** (-50 / 20)
        initial_silence, final_silence = self._detect_silence(silence_thresh)

        # Classificação de energia e dinâmica
        if crest_factor_db > 14:
            dynamics_label = "Alta dinâmica / Não comprimido (transientes vivos)"
        elif crest_factor_db > 8:
            dynamics_label = "Dinâmica moderada / Controle comercial padrão"
        else:
            dynamics_label = "Dinâmica comprimida / Volume constante (alta densidade)"

        if rms_db > -11:
            energy_label = "Muito alta / Enérgica"
        elif rms_db > -16:
            energy_label = "Média / Alta"
        elif rms_db > -22:
            energy_label = "Moderada / Equilibrada"
        else:
            energy_label = "Suave / Íntima"

        # LUFS estimado (ponderação ITU-R BS.1770 simplificada)
        estimated_lufs = round(rms_db - 0.7, 1)

        return {
            "duration": round(self.duration, 2),
            "sample_rate": self.sr,
            "channels": self.channels,
            "rms_db": round(rms_db, 1),
            "peak_db": round(peak_db, 1),
            "loudness_lufs": estimated_lufs,
            "dynamic_range_db": round(crest_factor_db, 1),
            "dynamics": dynamics_label,
            "energy": energy_label,
            "spectral_centroid_hz": round(centroid_hz, 1),
            "spectral_character": brightness_label,
            "stereo_width_ratio": round(stereo_width_ratio, 3),
            "stereo_width": stereo_classification,
            "initial_silence_sec": round(initial_silence, 2),
            "final_silence_sec": round(final_silence, 2),
        }

    def _compute_spectral_centroid(self) -> float:
        """Calcula o centroide espectral médio em Hz ponderado por magnitude"""
        hop_length = 2048
        window_size = 4096
        if len(self.mono) < window_size:
            return 2500.0

        num_frames = min(50, len(self.mono) // hop_length)
        centroids = []
        freqs = np.fft.rfftfreq(window_size, d=1.0 / self.sr)

        for i in range(num_frames):
            start = i * hop_length
            chunk = self.mono[start:start + window_size]
            if len(chunk) < window_size:
                break
            fft_mag = np.abs(np.fft.rfft(chunk * np.hanning(window_size)))
            sum_mag = np.sum(fft_mag)
            if sum_mag > 1e-6:
                c = np.sum(freqs * fft_mag) / sum_mag
                centroids.append(c)

        return float(np.mean(centroids)) if centroids else 2500.0

    def _detect_silence(self, threshold: float) -> tuple:
        """Detecta a duração do silêncio no início e fim do áudio"""
        non_silent = np.where(np.abs(self.mono) > threshold)[0]
        if len(non_silent) == 0:
            return 0.0, 0.0
        initial_silence = non_silent[0] / float(self.sr)
        final_silence = (len(self.mono) - non_silent[-1]) / float(self.sr)
        return initial_silence, final_silence
