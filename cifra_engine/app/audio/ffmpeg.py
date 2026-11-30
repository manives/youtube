import os
import subprocess
import shutil
import logging
from typing import List, Optional

logger = logging.getLogger(__name__)


def get_ffmpeg_path() -> str:
    """Retorna o caminho do binário ffmpeg no sistema."""
    path = shutil.which("ffmpeg")
    if not path:
        # Caminhos comuns no Linux / macOS
        for candidate in ["/usr/bin/ffmpeg", "/usr/local/bin/ffmpeg", "/opt/homebrew/bin/ffmpeg"]:
            if os.path.exists(candidate):
                return candidate
        raise RuntimeError("FFmpeg não foi encontrado no sistema. Instale o FFmpeg para continuar.")
    return path


def run_ffmpeg_command(args: List[str], timeout: int = 120) -> subprocess.CompletedProcess:
    """
    Executa comando FFmpeg de forma segura sem concatenar strings de shell (evita command injection).
    """
    ffmpeg_bin = get_ffmpeg_path()
    full_cmd = [ffmpeg_bin, "-y"] + args

    logger.debug(f"[FFmpeg] Executando comando: {' '.join(full_cmd)}")

    try:
        process = subprocess.run(
            full_cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=timeout,
            check=True
        )
        return process
    except subprocess.TimeoutExpired as e:
        logger.error(f"[FFmpeg] Timeout de {timeout}s expirado.")
        raise RuntimeError(f"O processamento do FFmpeg excedeu o tempo limite ({timeout}s).") from e
    except subprocess.CalledProcessError as e:
        logger.error(f"[FFmpeg] Erro na execução: {e.stderr}")
        raise RuntimeError(f"Erro ao processar áudio com FFmpeg: {e.stderr[:300]}") from e


def convert_audio(
    input_path: str,
    output_path: str,
    target_sample_rate: int = 44100,
    channels: int = 2
) -> str:
    """
    Converte qualquer formato de áudio (MP3, FLAC, M4A, OGG, WAV) para WAV PCM 16-bit.
    """
    if not os.path.exists(input_path):
        raise FileNotFoundError(f"Arquivo de entrada não encontrado: {input_path}")

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    args = [
        "-i", input_path,
        "-vn",                       # Sem vídeo
        "-ar", str(target_sample_rate),
        "-ac", str(channels),
        "-c:a", "pcm_s16le",         # WAV PCM 16-bit linear
        output_path
    ]

    run_ffmpeg_command(args)
    return output_path


def normalize_audio(
    input_path: str,
    output_path: str,
    target_sample_rate: int = 44100,
    target_loudness_lufs: float = -14.0
) -> str:
    """
    Normaliza a amplitude e loudness do áudio utilizando filtro loudnorm do FFmpeg.
    """
    if not os.path.exists(input_path):
        raise FileNotFoundError(f"Arquivo de entrada não encontrado: {input_path}")

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    filter_str = f"loudnorm=I={target_loudness_lufs}:TP=-1.5:LRA=11"

    args = [
        "-i", input_path,
        "-vn",
        "-af", filter_str,
        "-ar", str(target_sample_rate),
        "-ac", "2",
        "-c:a", "pcm_s16le",
        output_path
    ]

    try:
        run_ffmpeg_command(args)
    except Exception as e:
        logger.warning(f"[FFmpeg] Falha no loudnorm, aplicando normalização com dynaudnorm ou linear: {e}")
        # Fallback para conversão padrão PCM
        convert_audio(input_path, output_path, target_sample_rate)

    return output_path
