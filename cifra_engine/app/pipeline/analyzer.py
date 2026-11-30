import os
import time
import logging
import uuid
from typing import Optional, Callable
from ..models.schemas import (
    AnalysisResult,
    AnalysisStatus,
    AnalysisMode,
    ChordDisplayMode,
    AudioMetadata,
    MusicAnalysis,
    QualityMetrics,
    ProcessingInfo,
    SubtitleData,
)
import unicodedata
from ..audio.ffmpeg import convert_audio, normalize_audio
from ..audio.metadata import get_audio_metadata
from ..audio.separation import separate_stems
from ..lyrics.subtitle_parser import parse_subtitles
from ..music.key_detection import ChromaKeyDetector, get_key_signature_info
from ..music.bpm_detection import SpectralBPMDetector
from ..music.chord_detection import AutoChordDetector
from ..music.chord_normalizer import parse_chord_components
from ..music.chord_smoother import smooth_chords
from ..music.progression import calculate_degree
from ..music.sections import detect_sections
from ..music.chord_sheet import generate_chord_sheet
from ..midi.midi_generator import generate_midi_file
from ..storage.repository import get_repository

logger = logging.getLogger(__name__)


class HarmonicAnalyzer:
    """
    Orquestrador completo do pipeline de análise harmônica e geração de cifras.
    """
    def __init__(
        self,
        use_demucs: bool = False,
        chord_detector_name: str = "auto",
        min_chord_duration: float = 0.85,
        device: str = "auto"
    ):
        self.use_demucs = use_demucs
        self.chord_detector_name = chord_detector_name
        self.min_chord_duration = min_chord_duration
        self.device = device
        self.repo = get_repository()

    def process(
        self,
        audio_file_path: str,
        subtitle_file_path_or_content: Optional[str] = None,
        mode: AnalysisMode = AnalysisMode.ACCURATE,
        display_mode: ChordDisplayMode = ChordDisplayMode.SIMPLE,
        key: Optional[str] = None,
        title: Optional[str] = None,
        analysis_id: Optional[str] = None,
        progress_callback: Optional[Callable[[AnalysisStatus, int, str], None]] = None
    ) -> AnalysisResult:
        start_time = time.time()
        aid = analysis_id or str(uuid.uuid4())
        
        temp_dir = self.repo.get_temp_folder(aid)
        
        def update_progress(st: AnalysisStatus, pct: int, msg: str):
            self.repo.update_status(aid, st, pct, msg)
            if progress_callback:
                progress_callback(st, pct, msg)

        try:
            # 1. Pré-processamento FFmpeg (Conversão para WAV PCM 44.1kHz e normalização)
            update_progress(AnalysisStatus.PREPROCESSING, 15, "Normalizando e convertendo áudio com FFmpeg...")
            pcm_wav_path = os.path.join(temp_dir, "processed_audio.wav")
            normalize_audio(audio_file_path, pcm_wav_path, target_sample_rate=44100)
            
            audio_meta = get_audio_metadata(pcm_wav_path)
            audio_meta.name = os.path.basename(audio_file_path)

            # 2. Separação de Stems (se mode == ACCURATE e Demucs ativo)
            should_separate = (mode == AnalysisMode.ACCURATE) and self.use_demucs
            analysis_audio_path = pcm_wav_path
            used_demucs = False

            if should_separate:
                update_progress(AnalysisStatus.SEPARATING, 30, "Separando instrumentos e voz via Demucs...")
                stems_dir = os.path.join(temp_dir, "stems")
                stems = separate_stems(pcm_wav_path, stems_dir, device=self.device, use_demucs=True)
                if stems.get("instrumental") and os.path.exists(stems["instrumental"]):
                    analysis_audio_path = stems["instrumental"]
                    used_demucs = True

            # 3. Detecção de Tonalidade
            update_progress(AnalysisStatus.DETECTING_KEY, 45, "Identificando tonalidade e modo musical...")
            key_detector = ChromaKeyDetector()
            music_key_res = key_detector.detect(analysis_audio_path)

            # 4. Detecção de BPM e Métrica (Fórmula de Compasso)
            update_progress(AnalysisStatus.DETECTING_BPM, 60, "Calculando BPM, pulsação rítmica e fórmula de compasso...")
            bpm_detector = SpectralBPMDetector()
            detected_bpm, bpm_conf, detected_time_sig, detected_time_sig_name, detected_beat_offset, detected_start_beat, detected_anacrusis_beats = bpm_detector.detect_bpm_and_meter(analysis_audio_path)
            
            # Se uma tonalidade foi especificada manualmente pelo usuário, utiliza como verdade
            if key and key.lower() not in ["auto", "none", ""]:
                comp = parse_chord_components(key)
                k_root = comp["root"] or "C"
                k_mode = "minor" if ("m" in comp["quality"].lower() or "min" in comp["quality"].lower()) else "major"
                key_sig_full, key_sig_short = get_key_signature_info(k_root, k_mode)
                music_info = MusicAnalysis(
                    key=k_root,
                    mode=k_mode,
                    key_confidence=1.0,
                    bpm=detected_bpm,
                    bpm_confidence=bpm_conf,
                    time_signature=detected_time_sig,
                    time_signature_name=detected_time_sig_name,
                    key_signature=key_sig_full,
                    key_signature_short=key_sig_short,
                    beat_offset=detected_beat_offset,
                    start_beat=detected_start_beat,
                    anacrusis_beats=detected_anacrusis_beats
                )
                logger.info(f"[Analyzer] Tonalidade definida manualmente pelo usuário: {k_root} {k_mode} ({key_sig_short}) | Métrica: {detected_time_sig} | Offset 1º Tempo: {detected_beat_offset}s | Entrada: Tempo {detected_start_beat}")
            else:
                key_sig_full, key_sig_short = get_key_signature_info(music_key_res.key, music_key_res.mode)
                music_info = MusicAnalysis(
                    key=music_key_res.key,
                    mode=music_key_res.mode,
                    key_confidence=music_key_res.key_confidence,
                    bpm=detected_bpm,
                    bpm_confidence=bpm_conf,
                    time_signature=detected_time_sig,
                    time_signature_name=detected_time_sig_name,
                    key_signature=key_sig_full,
                    key_signature_short=key_sig_short,
                    beat_offset=detected_beat_offset,
                    start_beat=detected_start_beat,
                    anacrusis_beats=detected_anacrusis_beats
                )

            # 5. Detecção de Acordes Ponderada pelo Campo Harmônico da Tonalidade (HMM Viterbi + Beat-Sync)
            update_progress(AnalysisStatus.DETECTING_CHORDS, 75, "Detectando acordes e progressão harmônica via HMM Viterbi...")
            chord_detector = AutoChordDetector(preferred=self.chord_detector_name)
            raw_chords = chord_detector.detect(
                analysis_audio_path,
                bpm=detected_bpm,
                key=music_info.key,
                mode=music_info.mode
            )

            # 6. Pós-processamento e Suavização de Acordes
            update_progress(AnalysisStatus.DETECTING_CHORDS, 82, "Suavizando e normalizando progressão harmônica...")
            chords = smooth_chords(
                raw_chords,
                key=music_info.key,
                mode=music_info.mode,
                min_chord_duration=self.min_chord_duration
            )

            # Calcula graus harmônicos (I, V, vi, IV, etc.)
            for c in chords:
                c.degree = calculate_degree(c.normalized_chord, music_info.key, music_info.mode)

            # 7. Processamento da Legenda Sincronizada (se fornecida pelo serviço existente)
            subtitle_data = None
            if subtitle_file_path_or_content:
                update_progress(AnalysisStatus.PROCESSING_SUBTITLE, 88, "Lendo e validando legenda sincronizada oficial...")
                subtitle_data = parse_subtitles(subtitle_file_path_or_content)

            # 8. Alinhamento Temporal e Geração da Cifra
            update_progress(AnalysisStatus.ALIGNING, 92, "Alinhando acordes harmônicos com a letra...")
            raw_title = title or os.path.splitext(audio_meta.name)[0].replace("_", " ").capitalize()
            song_title = unicodedata.normalize('NFC', raw_title)

            chord_sheet = generate_chord_sheet(
                chords=chords,
                music=music_info,
                subtitle=subtitle_data,
                title=song_title,
                display_mode=display_mode,
                total_duration=audio_meta.duration
            )

            # 9. Detecção e registro de Seções estruturais
            sections_list = detect_sections(chords, subtitle_data, audio_meta.duration)

            # 10. Métricas de Qualidade e Processamento
            total_chords_count = len(chords)
            low_conf_count = sum(1 for c in chords if c.needs_review)
            avg_chord_conf = sum(c.confidence for c in chords) / max(1, total_chords_count) if chords else 0.85
            overall_conf = round((music_info.key_confidence * 0.35) + (music_info.bpm_confidence * 0.25) + (avg_chord_conf * 0.40), 2)

            quality = QualityMetrics(
                overall_confidence=overall_conf,
                low_confidence_segments=low_conf_count
            )

            elapsed_seconds = round(time.time() - start_time, 2)

            processing_info = ProcessingInfo(
                ffmpeg=True,
                demucs=used_demucs,
                chord_detector=chord_detector.get_name(),
                processing_time_seconds=elapsed_seconds
            )

            result = AnalysisResult(
                analysis_id=aid,
                status=AnalysisStatus.COMPLETED,
                file=audio_meta,
                music=music_info,
                chords=chords,
                sections=sections_list,
                subtitle=subtitle_data,
                chord_sheet=chord_sheet,
                quality=quality,
                processing=processing_info
            )

            update_progress(AnalysisStatus.COMPLETED, 100, "Análise harmônica concluída com sucesso!")
            self.repo.save_result(result)
            return result

        except Exception as e:
            logger.error(f"[HarmonicAnalyzer] Erro no processamento {aid}: {e}", exc_info=True)
            err_msg = str(e)
            update_progress(AnalysisStatus.FAILED, 0, f"Falha na análise: {err_msg}")
            failed_res = AnalysisResult(
                analysis_id=aid,
                status=AnalysisStatus.FAILED,
                file=AudioMetadata(name=os.path.basename(audio_file_path)),
                music=MusicAnalysis(),
                error=err_msg
            )
            self.repo.save_result(failed_res)
            raise e
        finally:
            # Limpa temporários
            self.repo.cleanup_temp(aid)
