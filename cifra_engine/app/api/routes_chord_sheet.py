import os
import io
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query, status
from fastapi.responses import PlainTextResponse, JSONResponse, FileResponse, StreamingResponse
from ..models.schemas import ChordItem, ChordSheet
from ..storage.repository import get_repository
from ..music.chord_sheet import export_chord_sheet_pdf

router = APIRouter(prefix="/analyze", tags=["Cifra e Acordes"])


@router.get("/{analysis_id}/chords", response_model=List[ChordItem])
def get_chords(analysis_id: str):
    """
    Retorna a lista bruta e suavizada de todos os acordes identificados na música.
    """
    repo = get_repository()
    res = repo.get_result(analysis_id)
    if not res:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Análise {analysis_id} não encontrada."
        )
    return res.chords


@router.get("/{analysis_id}/chord-sheet")
def get_chord_sheet(
    analysis_id: str,
    format: str = Query("txt", description="Formato desejado: 'txt', 'markdown', 'json', 'pdf'")
):
    """
    Retorna a cifra formatada da música no formato solicitado (TXT, Markdown, JSON ou PDF).
    """
    repo = get_repository()
    res = repo.get_result(analysis_id)
    if not res:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Análise {analysis_id} não encontrada."
        )

    sheet = res.chord_sheet
    if not sheet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cifra não disponível para esta análise."
        )

    fmt = format.lower().strip()

    if fmt == "json":
        return sheet.model_dump()

    elif fmt in ["markdown", "md"]:
        return PlainTextResponse(
            content=sheet.markdown_text,
            media_type="text/markdown; charset=utf-8",
            headers={"Content-Disposition": f'inline; filename="cifra_{analysis_id}.md"'}
        )

    elif fmt == "pdf":
        folder = repo.get_analysis_folder(analysis_id)
        pdf_path = os.path.join(folder, "analysis.pdf")
        
        if not os.path.exists(pdf_path):
            export_chord_sheet_pdf(sheet, pdf_path)

        if os.path.exists(pdf_path):
            return FileResponse(
                path=pdf_path,
                media_type="application/pdf",
                filename=f"cifra_{analysis_id}.pdf"
            )
        else:
            # Fallback em memória
            buffer = io.BytesIO()
            export_chord_sheet_pdf(sheet, buffer)
            buffer.seek(0)
            return StreamingResponse(
                buffer,
                media_type="application/pdf",
                headers={"Content-Disposition": f'attachment; filename="cifra_{analysis_id}.pdf"'}
            )

    else:
        # Padrão: TXT
        return PlainTextResponse(
            content=sheet.raw_text,
            media_type="text/plain; charset=utf-8",
            headers={"Content-Disposition": f'inline; filename="cifra_{analysis_id}.txt"'}
        )
