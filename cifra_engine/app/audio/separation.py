import os
import shutil
import subprocess
import logging
from typing import Dict, Optional
from .ffmpeg import run_ffmpeg_command

logger = logging.getLogger(__name__)


def separate_stems(
    audio_path: str,
    output_dir: str,
    device: str = "auto",
    model_name: str = "htdemucs",
    use_demucs: bool = False
) -> Dict[str, str]:
    """
    Separa o áudio em faixas stems (vocals, drums, bass, other) e gera o mix de acompanhamento instrumental.
    Caso o Demucs esteja desativado ou indisponível, retorna o áudio original como faixa instrumental.
    """
    os.makedirs(output_dir, exist_ok=True)
    stems = {
        "vocals": "",
        "drums": "",
        "bass": "",
        "other": "",
        "instrumental": audio_path
    }

    if not use_demucs:
        logger.info("[Separation] Demucs desativado por configuração. Usando áudio completo.")
        return stems

    # Checa se o comando demucs está disponível
    demucs_bin = shutil.which("demucs")
    if not demucs_bin:
        logger.info("[Separation] Binário 'demucs' não encontrado no ambiente. Prosseguindo sem separação de stems.")
        return stems

    logger.info(f"[Separation] Iniciando separação de stems com Demucs (modelo: {model_name})...")

    # Mapear dispositivo
    target_device = "cuda" if device == "cuda" else ("cpu" if device == "cpu" else "auto")
    
    cmd = [
        demucs_bin,
        "-n", model_name,
        "-o", output_dir,
        "--filename", "{stem}.{ext}",
        audio_path
    ]
    if target_device != "auto":
        cmd.extend(["-d", target_device])

    try:
        subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=600, check=True)
        
        # Localiza os arquivos gerados
        # Demucs costuma salvar em output_dir/model_name/track_name/stem.wav ou output_dir/model_name/stem.wav
        track_name = os.path.splitext(os.path.basename(audio_path))[0]
        possible_dirs = [
            os.path.join(output_dir, model_name, track_name),
            os.path.join(output_dir, model_name),
            output_dir
        ]

        found_dir = None
        for d in possible_dirs:
            if os.path.exists(os.path.join(d, "vocals.wav")):
                found_dir = d
                break

        if found_dir:
            stems["vocals"] = os.path.join(found_dir, "vocals.wav")
            stems["drums"] = os.path.join(found_dir, "drums.wav")
            stems["bass"] = os.path.join(found_dir, "bass.wav")
            stems["other"] = os.path.join(found_dir, "other.wav")

            # Cria o instrumental somando drums + bass + other ou removendo vocals
            instrumental_path = os.path.join(found_dir, "instrumental.wav")
            if os.path.exists(stems["drums"]) and os.path.exists(stems["bass"]) and os.path.exists(stems["other"]):
                mix_args = [
                    "-i", stems["drums"],
                    "-i", stems["bass"],
                    "-i", stems["other"],
                    "-filter_complex", "amix=inputs=3:normalize=0",
                    instrumental_path
                ]
                run_ffmpeg_command(mix_args)
                stems["instrumental"] = instrumental_path

            logger.info(f"[Separation] Stems separados com sucesso em: {found_dir}")
        else:
            logger.warning("[Separation] Arquivos de stems não foram localizados após execução do Demucs.")

    except Exception as e:
        logger.warning(f"[Separation] Erro durante a separação de stems: {e}. Usando áudio original como instrumental.")

    return stems
