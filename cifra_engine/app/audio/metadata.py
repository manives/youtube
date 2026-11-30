import os
import json
import subprocess
import shutil
import logging
from typing import Optional
from ..models.schemas import AudioMetadata

logger = logging.getLogger(__name__)


def get_ffprobe_path() -> Optional[str]:
    """Retorna o caminho do binário ffprobe."""
    path = shutil.which("ffprobe")
    if not path:
        for candidate in ["/usr/bin/ffprobe", "/usr/local/bin/ffprobe", "/opt/homebrew/bin/ffprobe"]:
            if os.path.exists(candidate):
                return candidate
    return path


def get_audio_metadata(file_path: str) -> AudioMetadata:
    """
    Extrai metadados completos do arquivo de áudio (duração, sample rate, canais, codec, bitrate).
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Arquivo não encontrado: {file_path}")

    filename = os.path.basename(file_path)
    ffprobe_bin = get_ffprobe_path()

    if ffprobe_bin:
        cmd = [
            ffprobe_bin,
            "-v", "quiet",
            "-print_format", "json",
            "-show_format",
            "-show_streams",
            file_path
        ]
        try:
            result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=30, check=True)
            info = json.loads(result.stdout)
            
            # Procura stream de áudio
            audio_stream = None
            for stream in info.get("streams", []):
                if stream.get("codec_type") == "audio":
                    audio_stream = stream
                    break

            format_info = info.get("format", {})
            duration = float(format_info.get("duration", audio_stream.get("duration", 0.0) if audio_stream else 0.0))
            sample_rate = int(audio_stream.get("sample_rate", 44100)) if audio_stream else 44100
            channels = int(audio_stream.get("channels", 2)) if audio_stream else 2
            codec = audio_stream.get("codec_name", "unknown") if audio_stream else "unknown"
            bitrate = int(format_info.get("bit_rate", 0)) if format_info.get("bit_rate") else None
            fmt = format_info.get("format_name", "wav")

            return AudioMetadata(
                name=filename,
                duration=round(duration, 2),
                sample_rate=sample_rate,
                channels=channels,
                codec=codec,
                bitrate=bitrate,
                format=fmt
            )
        except Exception as e:
            logger.warning(f"[Metadata] Falha ao extrair via ffprobe: {e}")

    # Fallback usando soundfile
    try:
        import soundfile as sf
        info = sf.info(file_path)
        return AudioMetadata(
            name=filename,
            duration=round(float(info.duration), 2),
            sample_rate=int(info.samplerate),
            channels=int(info.channels),
            codec=info.subtype,
            format=info.format.lower()
        )
    except Exception as sf_err:
        logger.error(f"[Metadata] Falha no fallback soundfile: {sf_err}")
        return AudioMetadata(name=filename)
