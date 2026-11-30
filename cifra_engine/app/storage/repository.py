import os
import json
import shutil
import hashlib
import logging
from typing import Optional, Dict, Any, List
from ..models.schemas import AnalysisResult, AnalysisStatusResponse, AnalysisStatus

logger = logging.getLogger(__name__)


def compute_file_sha256(file_path: str) -> str:
    """Calcula o hash SHA-256 de um arquivo em disco."""
    if not os.path.exists(file_path):
        return ""
    hasher = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()


class AnalysisRepository:
    """
    Repositório de armazenamento local e em memória para execuções e resultados de análise harmônica.
    """
    def __init__(self, base_dir: str = "./storage"):
        self.base_dir = os.path.abspath(base_dir)
        self.analyses_dir = os.path.join(self.base_dir, "analyses")
        self.temp_dir = os.path.join(self.base_dir, "temp")
        self.cache_dir = os.path.join(self.base_dir, "cache")

        os.makedirs(self.analyses_dir, exist_ok=True)
        os.makedirs(self.temp_dir, exist_ok=True)
        os.makedirs(self.cache_dir, exist_ok=True)

        # Status em memória para atualização veloz em tempo real
        self._statuses: Dict[str, AnalysisStatusResponse] = {}
        self._memory_results: Dict[str, AnalysisResult] = {}

    def get_analysis_folder(self, analysis_id: str) -> str:
        folder = os.path.join(self.analyses_dir, analysis_id)
        os.makedirs(folder, exist_ok=True)
        return folder

    def get_temp_folder(self, analysis_id: str) -> str:
        folder = os.path.join(self.temp_dir, analysis_id)
        os.makedirs(folder, exist_ok=True)
        return folder

    def update_status(self, analysis_id: str, status: AnalysisStatus, progress: int, step_desc: str = "", error: Optional[str] = None):
        self._statuses[analysis_id] = AnalysisStatusResponse(
            analysis_id=analysis_id,
            status=status,
            progress=progress,
            current_step=step_desc,
            error=error
        )

    def get_status(self, analysis_id: str) -> Optional[AnalysisStatusResponse]:
        if analysis_id in self._statuses:
            return self._statuses[analysis_id]

        # Se já estiver salvo em disco
        res = self.get_result(analysis_id)
        if res:
            return AnalysisStatusResponse(
                analysis_id=analysis_id,
                status=res.status,
                progress=100 if res.status == AnalysisStatus.COMPLETED else 0,
                current_step="Concluído" if res.status == AnalysisStatus.COMPLETED else "Falhou",
                error=res.error
            )
        return None

    def save_result(self, result: AnalysisResult):
        self._memory_results[result.analysis_id] = result
        self.update_status(result.analysis_id, result.status, 100, "Concluído" if result.status == AnalysisStatus.COMPLETED else "Falhou", result.error)

        folder = self.get_analysis_folder(result.analysis_id)
        json_path = os.path.join(folder, "analysis.json")
        with open(json_path, "w", encoding="utf-8") as f:
            f.write(result.model_dump_json(indent=2))

        # Salva TXT, MD e PDF se houver cifra gerada
        if result.chord_sheet:
            txt_path = os.path.join(folder, "analysis.txt")
            with open(txt_path, "w", encoding="utf-8") as f:
                f.write(result.chord_sheet.raw_text)

            md_path = os.path.join(folder, "analysis.md")
            with open(md_path, "w", encoding="utf-8") as f:
                f.write(result.chord_sheet.markdown_text)

            try:
                from ..music.chord_sheet import export_chord_sheet_pdf
                pdf_path = os.path.join(folder, "analysis.pdf")
                export_chord_sheet_pdf(result.chord_sheet, pdf_path)
            except Exception as e:
                logger.warning(f"[Storage] Erro ao exportar PDF: {e}")

    def get_result(self, analysis_id: str) -> Optional[AnalysisResult]:
        if analysis_id in self._memory_results:
            return self._memory_results[analysis_id]

        json_path = os.path.join(self.analyses_dir, analysis_id, "analysis.json")
        if os.path.exists(json_path):
            with open(json_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                res = AnalysisResult.model_validate(data)
                self._memory_results[analysis_id] = res
                return res
        return None

    def delete_analysis(self, analysis_id: str) -> bool:
        self._statuses.pop(analysis_id, None)
        self._memory_results.pop(analysis_id, None)

        folder = os.path.join(self.analyses_dir, analysis_id)
        temp_f = os.path.join(self.temp_dir, analysis_id)
        deleted = False

        if os.path.exists(folder):
            shutil.rmtree(folder, ignore_errors=True)
            deleted = True
        if os.path.exists(temp_f):
            shutil.rmtree(temp_f, ignore_errors=True)

        return deleted

    def cleanup_temp(self, analysis_id: str):
        temp_f = os.path.join(self.temp_dir, analysis_id)
        if os.path.exists(temp_f):
            shutil.rmtree(temp_f, ignore_errors=True)


_global_repo: Optional[AnalysisRepository] = None


def get_repository() -> AnalysisRepository:
    global _global_repo
    if _global_repo is None:
        _global_repo = AnalysisRepository()
    return _global_repo
