import numpy as np
import soundfile as sf
from scipy.signal import stft
import logging
from abc import ABC, abstractmethod
from typing import List, Tuple, Optional
from ..models.schemas import ChordItem
from .chord_normalizer import normalize_chord, parse_chord_components

logger = logging.getLogger(__name__)

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

# Modelos de acordes (Templates de tríades maiores, menores e tétrades básicas)
# 12 bins cromáticos [C, C#, D, D#, E, F, F#, G, G#, A, A#, B]
CHORD_TEMPLATES = {}

for root_idx, root_name in enumerate(NOTE_NAMES):
    # Tríade Maior (Tônica, 3M (+4), 5J (+7))
    maj_template = np.zeros(12)
    maj_template[root_idx] = 1.0
    maj_template[(root_idx + 4) % 12] = 0.8
    maj_template[(root_idx + 7) % 12] = 0.8
    CHORD_TEMPLATES[root_name] = maj_template / np.linalg.norm(maj_template)

    # Tríade Menor (Tônica, 3m (+3), 5J (+7))
    min_template = np.zeros(12)
    min_template[root_idx] = 1.0
    min_template[(root_idx + 3) % 12] = 0.8
    min_template[(root_idx + 7) % 12] = 0.8
    CHORD_TEMPLATES[f"{root_name}m"] = min_template / np.linalg.norm(min_template)

    # Acorde com Sétima Dominante (Tônica, 3M (+4), 5J (+7), 7m (+10))
    dom7_template = np.zeros(12)
    dom7_template[root_idx] = 1.0
    dom7_template[(root_idx + 4) % 12] = 0.8
    dom7_template[(root_idx + 7) % 12] = 0.7
    dom7_template[(root_idx + 10) % 12] = 0.6
    CHORD_TEMPLATES[f"{root_name}7"] = dom7_template / np.linalg.norm(dom7_template)

    # Acorde Menor com Sétima (Tônica, 3m (+3), 5J (+7), 7m (+10))
    m7_template = np.zeros(12)
    m7_template[root_idx] = 1.0
    m7_template[(root_idx + 3) % 12] = 0.8
    m7_template[(root_idx + 7) % 12] = 0.7
    m7_template[(root_idx + 10) % 12] = 0.6
    CHORD_TEMPLATES[f"{root_name}m7"] = m7_template / np.linalg.norm(m7_template)


from .harmonic_key_filter import get_harmonic_weight


class ChordDetector(ABC):
    @abstractmethod
    def detect(self, audio_path: str, key: Optional[str] = None, mode: Optional[str] = None) -> List[ChordItem]:
        pass

    @abstractmethod
    def get_name(self) -> str:
        pass


class ChromaChordDetector(ChordDetector):
    """
    Detector de acordes baseado em análise cromática espectral (STFT) e correlação de cosseno com gabaritos harmônicos ponderados pelo campo harmônico da tonalidade.
    """
    def get_name(self) -> str:
        return "chroma"

    def detect(
        self,
        audio_path: str,
        hop_time: float = 0.25,
        key: Optional[str] = None,
        mode: Optional[str] = None
    ) -> List[ChordItem]:
        logger.info(f"[ChordDetector:Chroma] Iniciando detecção de acordes em: {audio_path} (Tonalidade guia: {key} {mode})")
        
        data, sr = sf.read(audio_path)
        if data.ndim > 1:
            data = np.mean(data, axis=1)

        total_duration = len(data) / sr

        nperseg = 4096
        hop = int(hop_time * sr)
        freqs, times, Zxx = stft(data, fs=sr, nperseg=nperseg, noverlap=nperseg - hop)
        magnitude = np.abs(Zxx)

        num_frames = magnitude.shape[1]
        raw_chords = []

        min_freq = 60.0
        max_freq = 2000.0

        for t_idx in range(num_frames):
            frame_mag = magnitude[:, t_idx]
            energy = np.sum(frame_mag)
            
            # Se a energia do frame for muito baixa (silêncio), marca como Sem Acorde (N.C.)
            if energy < 1e-4:
                raw_chords.append(("N.C.", 0.90))
                continue

            chroma = np.zeros(12)
            for f_idx, f in enumerate(freqs):
                if min_freq <= f <= max_freq:
                    midi_num = 69 + 12 * np.log2(f / 440.0)
                    pitch_class = int(round(midi_num)) % 12
                    chroma[pitch_class] += frame_mag[f_idx]

            norm = np.linalg.norm(chroma)
            if norm == 0:
                raw_chords.append(("N.C.", 0.90))
                continue
            chroma = chroma / norm

            # Correlação de cosseno com os gabaritos harmônicos ponderados pelo campo harmônico da música
            best_score = -1.0
            best_chord = "C"

            for chord_name, template in CHORD_TEMPLATES.items():
                cosine_sim = float(np.dot(chroma, template))
                weight = get_harmonic_weight(chord_name, key, mode) if key else 1.0
                score = cosine_sim * weight
                if score > best_score:
                    best_score = score
                    best_chord = chord_name

            conf = float(np.clip(best_score, 0.50, 0.98))
            raw_chords.append((best_chord, conf))

        # Agrupa frames consecutivos em intervalos de acordes
        items: List[ChordItem] = []
        if not raw_chords:
            return items

        current_chord, current_conf = raw_chords[0]
        start_time = 0.0

        for idx in range(1, len(raw_chords)):
            chord, conf = raw_chords[idx]
            t = round(idx * hop_time, 3)

            if chord != current_chord:
                end_time = min(total_duration, t)
                if end_time > start_time:
                    comp = parse_chord_components(current_chord)
                    items.append(
                        ChordItem(
                            start=round(start_time, 3),
                            end=round(end_time, 3),
                            duration=round(end_time - start_time, 3),
                            raw_chord=current_chord,
                            normalized_chord=normalize_chord(current_chord),
                            root=comp["root"],
                            quality=comp["quality"],
                            bass=comp["bass"],
                            confidence=round(current_conf, 2),
                            needs_review=current_conf < 0.60
                        )
                    )
                current_chord = chord
                current_conf = conf
                start_time = t

        # Último segmento
        if total_duration > start_time:
            comp = parse_chord_components(current_chord)
            items.append(
                ChordItem(
                    start=round(start_time, 3),
                    end=round(total_duration, 3),
                    duration=round(total_duration - start_time, 3),
                    raw_chord=current_chord,
                    normalized_chord=normalize_chord(current_chord),
                    root=comp["root"],
                    quality=comp["quality"],
                    bass=comp["bass"],
                    confidence=round(current_conf, 2),
                    needs_review=current_conf < 0.60
                )
            )

        logger.info(f"[ChordDetector:Chroma] Total de segmentos de acordes detectados: {len(items)}")
        return items


class EssentiaChordDetector(ChordDetector):
    """
    Detector de acordes baseado no Essentia (quando a extensão estiver instalada).
    """
    def get_name(self) -> str:
        return "essentia"

    def detect(self, audio_path: str) -> List[ChordItem]:
        try:
            import essentia.standard as es
            loader = es.MonoLoader(filename=audio_path, sampleRate=44100)
            audio = loader()
            chords_detection = es.ChordsDetection()
            chords, strengths = chords_detection(audio)
            
            # Essentia retorna acordes em passos regulares de ~0.25s
            hop_time = 0.25
            items: List[ChordItem] = []
            if len(chords) == 0:
                return ChromaChordDetector().detect(audio_path)

            current_chord = chords[0]
            start_time = 0.0

            for i in range(1, len(chords)):
                chord = chords[i]
                t = i * hop_time
                if chord != current_chord:
                    comp = parse_chord_components(current_chord)
                    items.append(
                        ChordItem(
                            start=round(start_time, 3),
                            end=round(t, 3),
                            duration=round(t - start_time, 3),
                            raw_chord=current_chord,
                            normalized_chord=normalize_chord(current_chord),
                            root=comp["root"],
                            quality=comp["quality"],
                            bass=comp["bass"],
                            confidence=0.88
                        )
                    )
                    current_chord = chord
                    start_time = t

            return items
        except Exception as e:
            logger.warning(f"[EssentiaChordDetector] Falha no Essentia: {e}. Usando ChromaChordDetector.")
            return ChromaChordDetector().detect(audio_path, key=key, mode=mode)


from .hpcp import compute_hpcp_frames
from .beat_sync import pool_beat_synchronous
from .hmm_viterbi import decode_viterbi_chords


class HMMChordDetector(ChordDetector):
    """
    Detector de acordes de nível profissional baseado em HPCP de dupla banda (Baixo/Agudo),
    agregação sincronizada ao andamento (Beat-Sync Pooling) e decodificação global HMM Viterbi.
    """
    def get_name(self) -> str:
        return "hmm_viterbi"

    def detect(
        self,
        audio_path: str,
        bpm: float = 120.0,
        key: Optional[str] = None,
        mode: Optional[str] = None
    ) -> List[ChordItem]:
        logger.info(f"[ChordDetector:HMM] Iniciando análise harmônica avançada HPCP + Viterbi (Key: {key} {mode}, BPM: {bpm})")
        
        # 1. Extração HPCP de alta resolução com decomposição de bandas
        treble_hpcp, bass_hpcp, times, total_duration = compute_hpcp_frames(audio_path)

        # 2. Agregação sincronizada aos pulsos rítmicos (Beat-Synchronous)
        sync_treble, sync_bass, intervals = pool_beat_synchronous(
            treble_hpcp,
            bass_hpcp,
            times,
            bpm=bpm,
            total_duration=total_duration
        )

        # 3. Decodificação global de Viterbi com gramática do campo harmônico
        valid_key = key or "C"
        valid_mode = mode or "major"
        raw_segments = decode_viterbi_chords(
            sync_treble,
            sync_bass,
            intervals,
            key=valid_key,
            mode=valid_mode
        )

        # 4. Formata como ChordItem
        items: List[ChordItem] = []
        for start_t, end_t, chord_name, conf in raw_segments:
            if chord_name == "N.C.":
                continue
            comp = parse_chord_components(chord_name)
            items.append(
                ChordItem(
                    start=round(start_t, 3),
                    end=round(end_t, 3),
                    duration=round(end_t - start_t, 3),
                    raw_chord=chord_name,
                    normalized_chord=normalize_chord(chord_name),
                    root=comp["root"],
                    quality=comp["quality"],
                    bass=comp["bass"],
                    confidence=round(conf, 2),
                    needs_review=conf < 0.65
                )
            )

        return items


class AutoChordDetector(ChordDetector):
    """
    Detector inteligente que inspeciona o ambiente e seleciona o melhor motor disponível.
    """
    def __init__(self, preferred: str = "auto"):
        self.preferred = preferred.lower()
        self._engine: ChordDetector = self._select_engine()

    def _select_engine(self) -> ChordDetector:
        if self.preferred == "essentia":
            try:
                import essentia
                return EssentiaChordDetector()
            except ImportError:
                pass
        elif self.preferred == "chroma":
            return ChromaChordDetector()
        
        # Padrão profissional: HPCP + Beat-Sync + HMM Viterbi
        return HMMChordDetector()

    def get_name(self) -> str:
        return self._engine.get_name()

    def detect(
        self,
        audio_path: str,
        bpm: float = 120.0,
        key: Optional[str] = None,
        mode: Optional[str] = None
    ) -> List[ChordItem]:
        if isinstance(self._engine, HMMChordDetector):
            return self._engine.detect(audio_path, bpm=bpm, key=key, mode=mode)
        return self._engine.detect(audio_path, key=key, mode=mode)
