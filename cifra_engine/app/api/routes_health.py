import os
import shutil
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Dict, Any

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check() -> Dict[str, Any]:
    """
    Endpoint de verificação de saúde da aplicação e das dependências locais.
    """
    ffmpeg_ok = shutil.which("ffmpeg") is not None
    ffprobe_ok = shutil.which("ffprobe") is not None
    demucs_ok = shutil.which("demucs") is not None

    essentia_ok = False
    try:
        import essentia
        essentia_ok = True
    except ImportError:
        pass

    return {
        "status": "healthy",
        "service": "cifra-engine",
        "version": "1.0.0",
        "dependencies": {
            "ffmpeg": ffmpeg_ok,
            "ffprobe": ffprobe_ok,
            "demucs": demucs_ok,
            "essentia": essentia_ok,
            "chroma_engine": True
        }
    }
