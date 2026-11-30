import numpy as np
import soundfile as sf
from scipy.signal import stft, find_peaks, correlate
import logging
from abc import ABC, abstractmethod
from typing import Tuple

logger = logging.getLogger(__name__)


class BPMDetector(ABC):
    @abstractmethod
    def detect(self, audio_path: str) -> Tuple[float, float]:
        """Retorna (bpm, confidence)"""
        pass


class SpectralBPMDetector(BPMDetector):
    """
    Detector avançado de BPM baseado em envelope de fluxo espectral multi-banda com compressão
    logarítmica, autocorrelação com filtro comb harmônico e resolução de ambiguidades de síncope (3:4 / 4:3).
    """
    def _detect_internal(self, audio_path: str, min_bpm: float = 60.0, max_bpm: float = 200.0) -> Tuple[float, float, str, str, float, int, int]:
        try:
            data, sr = sf.read(audio_path)
            if data.ndim > 1:
                data = np.mean(data, axis=1)

            # Detecção rigorosa de silêncio inicial / primeiro onset musical (beat_offset)
            intro_samples = min(len(data), int(sr * 10.0))
            intro_data = data[:intro_samples]
            win_size = max(1, int(sr * 0.01))  # Janela de 10ms
            if len(intro_data) > win_size:
                rms_intro = np.array([np.sqrt(np.mean(intro_data[i : i + win_size] ** 2)) for i in range(0, len(intro_data) - win_size, win_size)])
                peak_energy = float(np.max(rms_intro)) if len(rms_intro) > 0 else 0.0
                thresh = max(0.015, peak_energy * 0.08)
                onset_indices = np.where(rms_intro >= thresh)[0]
                detected_beat_offset = round(float(onset_indices[0] * 0.01), 3) if len(onset_indices) > 0 else 0.0
            else:
                detected_beat_offset = 0.0

            # Analisa até 120 segundos do trecho intermediário da música
            max_dur = 120.0
            max_samples = int(max_dur * sr)
            if len(data) > max_samples:
                start = int(len(data) * 0.1)
                data = data[start : start + max_samples]

            nperseg = 2048
            hop = 256  # Alta resolução temporal para envelope de onsets
            freqs, times, Zxx = stft(data, fs=sr, nperseg=nperseg, noverlap=nperseg - hop)
            magnitude = np.abs(Zxx)

            # Fluxo espectral multi-banda com compressão logarítmica
            bass_idx = freqs < 250
            mid_idx = (freqs >= 250) & (freqs < 2500)
            high_idx = freqs >= 2500

            log_mag = np.log1p(10.0 * magnitude)
            diff = np.diff(log_mag, axis=1)
            pos_diff = np.maximum(0, diff)

            flux_bass = np.sum(pos_diff[bass_idx, :], axis=0)
            flux_mid = np.sum(pos_diff[mid_idx, :], axis=0)
            flux_high = np.sum(pos_diff[high_idx, :], axis=0)

            def _norm(x):
                std = np.std(x)
                return (x - np.mean(x)) / (std + 1e-6) if std > 0 else x

            # Pesa graves e médios (bateria/baixo e ritmo harmônico) mais alto
            onset_combined = 1.5 * _norm(flux_bass) + 1.0 * _norm(flux_mid) + 0.5 * _norm(flux_high)
            onset_combined = np.maximum(0, onset_combined)

            # Filtro adaptativo com remoção da média móvel local
            fps = sr / hop
            kernel_size = int(fps * 0.15)
            if kernel_size % 2 == 0:
                kernel_size += 1
            if len(onset_combined) > kernel_size:
                smoothed = np.convolve(onset_combined, np.ones(kernel_size) / kernel_size, mode='same')
                onset_env = np.maximum(0, onset_combined - smoothed)
            else:
                onset_env = onset_combined

            # Autocorrelação do envelope de onsets
            autocorr = correlate(onset_env, onset_env, mode='full')
            autocorr = autocorr[len(autocorr) // 2 :]

            if autocorr[0] > 0:
                norm_autocorr = autocorr / autocorr[0]
            else:
                norm_autocorr = autocorr

            min_lag = int(fps * 60.0 / max_bpm)
            max_lag = int(fps * 60.0 / min_bpm)
            if max_lag >= len(autocorr):
                max_lag = len(autocorr) - 1

            if min_lag >= max_lag:
                return 120.0, 0.50

            # Filtro Comb harmônico na autocorrelação
            # Se um pulso fundamental tem período L, reforça com 2*L (compasso duplo), 4*L e sub-harmônico L/2
            comb_scores = np.zeros(len(autocorr))
            for lag in range(min_lag, max_lag + 1):
                score = norm_autocorr[lag]
                if 2 * lag < len(norm_autocorr):
                    score += 0.75 * norm_autocorr[2 * lag]
                if 4 * lag < len(norm_autocorr):
                    score += 0.45 * norm_autocorr[4 * lag]
                half_lag = lag // 2
                if half_lag >= 1:
                    score += 0.25 * norm_autocorr[half_lag]
                comb_scores[lag] = score

            valid_scores = comb_scores[min_lag : max_lag + 1]
            peaks, _ = find_peaks(valid_scores, distance=max(1, int(fps * 0.15)))

            if len(peaks) == 0:
                best_lag = min_lag + int(np.argmax(valid_scores))
            else:
                candidate_lags = [min_lag + p for p in peaks]
                candidate_scores = [comb_scores[l] for l in candidate_lags]
                sorted_indices = np.argsort(candidate_scores)[::-1]

                best_lag = candidate_lags[sorted_indices[0]]

                # Resolução de ambiguidade métrica / síncope (relação 4:3 ou 3:4 comum em Sertanejo/Pop/Latin):
                # Se um pico de síncope (lag ~0.75x, i.e., 1.33x BPM) venceu, mas existe um forte candidato
                # no pulso fundamental da métrica quaternária (~1.33x lag), priorizamos o pulso métrico.
                for idx in sorted_indices[:4]:
                    c_lag = candidate_lags[idx]
                    ratio = c_lag / best_lag
                    if 1.28 <= ratio <= 1.38:
                        if comb_scores[c_lag] >= 0.65 * comb_scores[best_lag]:
                            best_lag = c_lag
                            break

            # Interpolação parabólica para precisão sub-amostral do lag
            if 1 <= best_lag < len(comb_scores) - 1:
                y0 = comb_scores[best_lag - 1]
                y1 = comb_scores[best_lag]
                y2 = comb_scores[best_lag + 1]
                denom = (y0 - 2 * y1 + y2)
                if abs(denom) > 1e-6:
                    delta = 0.5 * (y0 - y2) / denom
                    refined_lag = best_lag + float(np.clip(delta, -0.5, 0.5))
                else:
                    refined_lag = float(best_lag)
            else:
                refined_lag = float(best_lag)

            detected_bpm = (fps * 60.0) / refined_lag

            # Normalização para tempo padrão se estiver em meia-velocidade ou dobro fora do espectro comum
            while detected_bpm < 65:
                detected_bpm *= 2
            while detected_bpm > 195:
                detected_bpm /= 2

            # Estimativa de confiança
            mean_score = np.mean(valid_scores)
            peak_score = comb_scores[best_lag]
            conf = float(np.clip((peak_score / (mean_score + 1e-6)) * 0.35, 0.65, 0.98))

            # Detecção de Compasso e Métrica (3/4 vs 4/4):
            # Compara a autocorrelação nos múltiplos ternários (3*L, 6*L) vs quaternários (4*L, 8*L)
            w_win = max(1, int(fps * 0.05))
            score_3_list = []
            for mult in [3, 6]:
                center = int(round(mult * refined_lag))
                if center < len(norm_autocorr):
                    win_val = np.max(norm_autocorr[max(0, center - w_win) : min(len(norm_autocorr), center + w_win + 1)])
                    score_3_list.append(win_val)

            score_4_list = []
            for mult in [4, 8]:
                center = int(round(mult * refined_lag))
                if center < len(norm_autocorr):
                    win_val = np.max(norm_autocorr[max(0, center - w_win) : min(len(norm_autocorr), center + w_win + 1)])
                    score_4_list.append(win_val)

            avg_3 = float(np.mean(score_3_list)) if score_3_list else 0.0
            avg_4 = float(np.mean(score_4_list)) if score_4_list else 0.0

            if avg_3 > 0.08 and avg_3 >= 1.08 * avg_4:
                detected_time_sig = "3/4"
                detected_time_sig_name = "Compasso Ternário"
            else:
                detected_time_sig = "4/4"
                detected_time_sig_name = "Compasso Quaternário"

            # Métrica padrão: Tético (Tempo 1 / Início no tempo forte).
            # A anacruse é uma exceção e deve ser ajustada pelo usuário na tela de calibração quando necessário.
            beats_per_bar = 3 if detected_time_sig.startswith("3") else (2 if detected_time_sig.startswith("2") else 4)
            detected_start_beat = 1
            detected_anacrusis_beats = 0

            logger.info(
                f"[BPMDetection] BPM detectado: {detected_bpm:.1f} (confiança: {conf:.2f}), Métrica: {detected_time_sig} ({detected_time_sig_name}), "
                f"Offset 1º Tempo: {detected_beat_offset:.3f}s, Entrada: Tempo {detected_start_beat} (Anacruse: {detected_anacrusis_beats} batidas)"
            )
            return round(detected_bpm, 1), round(conf, 2), detected_time_sig, detected_time_sig_name, detected_beat_offset, detected_start_beat, detected_anacrusis_beats

        except Exception as e:
            logger.warning(f"[BPMDetection] Erro na detecção de BPM: {e}. Usando 120 BPM padrão.")
            return 120.0, 0.50, "4/4", "Compasso Quaternário", 0.0, 1, 0

    def detect_bpm_and_meter(self, audio_path: str, min_bpm: float = 60.0, max_bpm: float = 200.0) -> Tuple[float, float, str, str, float, int, int]:
        """Retorna (bpm, confidence, time_signature, time_signature_name, beat_offset, start_beat, anacrusis_beats)"""
        return self._detect_internal(audio_path, min_bpm, max_bpm)

    def detect(self, audio_path: str, min_bpm: float = 60.0, max_bpm: float = 200.0) -> Tuple[float, float]:
        """Retorna (bpm, confidence)"""
        bpm, conf, _, _, _, _, _ = self._detect_internal(audio_path, min_bpm, max_bpm)
        return bpm, conf
