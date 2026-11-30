import asyncio
import logging
from concurrent.futures import ThreadPoolExecutor
from typing import Optional
from ..models.schemas import AnalysisMode, ChordDisplayMode, AnalysisStatus
from ..pipeline.analyzer import HarmonicAnalyzer
from ..storage.repository import get_repository

logger = logging.getLogger(__name__)

# Executor de threads para não bloquear o event loop assíncrono do FastAPI
_executor = ThreadPoolExecutor(max_workers=3)


def _run_analysis_sync(
    audio_path: str,
    subtitle_content_or_path: Optional[str],
    mode: AnalysisMode,
    display_mode: ChordDisplayMode,
    analysis_id: str,
    use_demucs: bool,
    chord_detector: str,
    device: str
):
    repo = get_repository()
    try:
        analyzer = HarmonicAnalyzer(
            use_demucs=use_demucs,
            chord_detector_name=chord_detector,
            device=device
        )
        analyzer.process(
            audio_file_path=audio_path,
            subtitle_file_path_or_content=subtitle_content_or_path,
            mode=mode,
            display_mode=display_mode,
            analysis_id=analysis_id
        )
    except Exception as e:
        logger.error(f"[Worker] Falha ao processar job {analysis_id}: {e}")
        repo.update_status(analysis_id, AnalysisStatus.FAILED, 0, f"Erro: {str(e)}", error=str(e))


def enqueue_analysis_task(
    audio_path: str,
    subtitle_content_or_path: Optional[str],
    mode: AnalysisMode,
    display_mode: ChordDisplayMode,
    analysis_id: str,
    use_demucs: bool = False,
    chord_detector: str = "auto",
    device: str = "auto"
):
    """
    Agenda a tarefa de análise musical em background thread.
    """
    repo = get_repository()
    repo.update_status(analysis_id, AnalysisStatus.QUEUED, 0, "Na fila de processamento...")

    loop = asyncio.get_event_loop()
    loop.run_in_executor(
        _executor,
        _run_analysis_sync,
        audio_path,
        subtitle_content_or_path,
        mode,
        display_mode,
        analysis_id,
        use_demucs,
        chord_detector,
        device
    )
