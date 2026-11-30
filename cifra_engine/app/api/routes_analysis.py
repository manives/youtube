import os
import uuid
import shutil
import logging
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, status
from ..models.schemas import (
    AnalysisCreateResponse,
    AnalysisStatusResponse,
    AnalysisResult,
    AnalysisMode,
    ChordDisplayMode,
    AnalysisStatus,
)
from ..storage.repository import get_repository
from ..workers.analysis_worker import enqueue_analysis_task

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/analyze", tags=["Análise Harmônica"])

ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".flac", ".m4a", ".ogg", ".aac", ".wma"}
ALLOWED_SUBTITLE_EXTENSIONS = {".srt", ".vtt", ".json"}


@router.post("", response_model=AnalysisCreateResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_analysis(
    audio: UploadFile = File(..., description="Arquivo de áudio (WAV, MP3, FLAC, M4A, OGG)"),
    subtitle: Optional[UploadFile] = File(None, description="Arquivo de legenda sincronizada (SRT, VTT, JSON)"),
    subtitle_text: Optional[str] = Form(None, description="Texto da legenda sincronizada caso não enviado como arquivo"),
    mode: AnalysisMode = Form(AnalysisMode.ACCURATE, description="Modo de análise: 'fast' ou 'accurate'"),
    display_mode: ChordDisplayMode = Form(ChordDisplayMode.SIMPLE, description="Modo de exibição dos acordes: 'simple', 'intermediate', 'advanced'")
):
    """
    Inicia o pipeline assíncrono de análise harmônica e geração de cifras.
    Retorna imediatamente o UUID da análise e status 'queued'.
    """
    repo = get_repository()
    analysis_id = str(uuid.uuid4())
    temp_dir = repo.get_temp_folder(analysis_id)

    # Validação de extensão de áudio
    audio_ext = os.path.splitext(audio.filename or "audio.wav")[1].lower()
    if audio_ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Formato de áudio não suportado ({audio_ext}). Formatos aceitos: {', '.join(ALLOWED_AUDIO_EXTENSIONS)}"
        )

    # Salva arquivo de áudio temporário de forma segura
    audio_path = os.path.join(temp_dir, f"input_audio{audio_ext}")
    with open(audio_path, "wb") as f:
        shutil.copyfileobj(audio.file, f)

    subtitle_path = None
    if subtitle:
        sub_ext = os.path.splitext(subtitle.filename or "subtitle.srt")[1].lower()
        if sub_ext not in ALLOWED_SUBTITLE_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Formato de legenda não suportado ({sub_ext}). Formatos aceitos: {', '.join(ALLOWED_SUBTITLE_EXTENSIONS)}"
            )
        subtitle_path = os.path.join(temp_dir, f"input_subtitle{sub_ext}")
        with open(subtitle_path, "wb") as f:
            shutil.copyfileobj(subtitle.file, f)
    elif subtitle_text and subtitle_text.strip():
        subtitle_path = os.path.join(temp_dir, "input_subtitle.srt")
        with open(subtitle_path, "w", encoding="utf-8") as f:
            f.write(subtitle_text.strip())

    # Agenda a execução em background
    enqueue_analysis_task(
        audio_path=audio_path,
        subtitle_content_or_path=subtitle_path,
        mode=mode,
        display_mode=display_mode,
        analysis_id=analysis_id
    )

    return AnalysisCreateResponse(
        analysis_id=analysis_id,
        status=AnalysisStatus.QUEUED
    )


@router.get("/{analysis_id}/status", response_model=AnalysisStatusResponse)
def get_analysis_status(analysis_id: str):
    """
    Retorna o status atual do processamento, etapa em execução e progresso em porcentagem (0-100%).
    """
    repo = get_repository()
    st = repo.get_status(analysis_id)
    if not st:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Análise {analysis_id} não encontrada."
        )
    return st


@router.get("/{analysis_id}", response_model=AnalysisResult)
def get_analysis_result(analysis_id: str):
    """
    Retorna o resultado completo da análise harmônica (Tonalidade, BPM, Acordes, Cifra, Seções).
    """
    repo = get_repository()
    res = repo.get_result(analysis_id)
    if not res:
        # Checa se ainda está na fila/processando
        st = repo.get_status(analysis_id)
        if st and st.status != AnalysisStatus.FAILED:
            raise HTTPException(
                status_code=status.HTTP_202_ACCEPTED,
                detail=f"Análise em andamento ({st.current_step} - {st.progress}%)."
            )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Análise {analysis_id} não encontrada."
        )
    return res


@router.delete("/{analysis_id}")
def delete_analysis(analysis_id: str):
    """
    Remove uma análise e todos os seus arquivos do servidor.
    """
    repo = get_repository()
    deleted = repo.delete_analysis(analysis_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Análise {analysis_id} não encontrada para exclusão."
        )
    return {"message": f"Análise {analysis_id} removida com sucesso.", "analysis_id": analysis_id}
