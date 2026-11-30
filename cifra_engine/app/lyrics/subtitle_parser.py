import re
import json
import logging
from typing import List, Optional
from ..models.schemas import SubtitleData, SubtitleSegment, SubtitleWord

logger = logging.getLogger(__name__)


def _timestamp_to_seconds(ts_str: str) -> float:
    """
    Converte formatos comuns de timestamp (00:01:23.456 ou 00:01:23,456 ou 01:23.456) para segundos (float).
    """
    ts_str = ts_str.strip().replace(",", ".")
    parts = ts_str.split(":")
    try:
        if len(parts) == 3:
            h, m, s = parts
            return int(h) * 3600 + int(m) * 60 + float(s)
        elif len(parts) == 2:
            m, s = parts
            return int(m) * 60 + float(s)
        else:
            return float(parts[0])
    except ValueError:
        return 0.0


def parse_srt(content: str) -> List[SubtitleSegment]:
    """
    Realiza o parsing robusto do formato SRT padrão mantendo texto original, acentuação e pontuação.
    """
    segments: List[SubtitleSegment] = []
    # Normaliza quebras de linha
    normalized = content.replace("\r\n", "\n").replace("\r", "\n").strip()
    blocks = re.split(r"\n\s*\n", normalized)

    seg_id = 1
    for block in blocks:
        lines = [l.strip() for l in block.split("\n") if l.strip()]
        if not lines:
            continue

        # Procura linha com timestamp '-->'
        time_line_idx = -1
        for i, line in enumerate(lines):
            if "-->" in line:
                time_line_idx = i
                break

        if time_line_idx == -1:
            continue

        time_parts = lines[time_line_idx].split("-->")
        start_sec = _timestamp_to_seconds(time_parts[0])
        end_sec = _timestamp_to_seconds(time_parts[1].split()[0])

        text_lines = lines[time_line_idx + 1:]
        # Remove tags HTML simples como <i> ou <font>
        cleaned_lines = [re.sub(r"<[^>]+>", "", l) for l in text_lines]
        full_text = " ".join(cleaned_lines).strip()

        if full_text:
            segments.append(
                SubtitleSegment(
                    id=seg_id,
                    start=round(start_sec, 3),
                    end=round(end_sec, 3),
                    text=full_text
                )
            )
            seg_id += 1

    return segments


def parse_vtt(content: str) -> List[SubtitleSegment]:
    """
    Realiza o parsing do formato WebVTT.
    """
    # Remove cabeçalho WEBVTT
    cleaned_content = re.sub(r"^WEBVTT[^\n]*\n", "", content.strip())
    return parse_srt(cleaned_content)


def parse_json_subtitles(content: str) -> List[SubtitleSegment]:
    """
    Realiza o parsing de formatos JSON (ex: transcrições da plataforma, AssemblyAI, SRT em JSON).
    """
    data = json.loads(content)
    segments: List[SubtitleSegment] = []

    # Caso 1: Formato { "subtitles": [ ... ] } ou { "segments": [ ... ] }
    if isinstance(data, dict) and "subtitles" in data:
        items = data["subtitles"]
    elif isinstance(data, dict) and "segments" in data:
        items = data["segments"]
    elif isinstance(data, list):
        items = data
    elif isinstance(data, dict) and "words" in data:
        # Formato de palavras puras (AssemblyAI)
        words_list = data["words"]
        # Agrupa palavras em segmentos de frases
        current_words: List[SubtitleWord] = []
        seg_id = 1
        for w in words_list:
            w_text = w.get("text", w.get("word", ""))
            w_start = float(w.get("start", 0)) / (1000.0 if float(w.get("start", 0)) > 1000 else 1.0)
            w_end = float(w.get("end", 0)) / (1000.0 if float(w.get("end", 0)) > 1000 else 1.0)
            current_words.append(SubtitleWord(word=w_text, start=w_start, end=w_end))

            if w_text.endswith((".", "!", "?", "\n")) or len(current_words) >= 8:
                seg_text = " ".join([cw.word for cw in current_words])
                segments.append(
                    SubtitleSegment(
                        id=seg_id,
                        start=round(current_words[0].start, 3),
                        end=round(current_words[-1].end, 3),
                        text=seg_text,
                        words=current_words
                    )
                )
                seg_id += 1
                current_words = []
        if current_words:
            seg_text = " ".join([cw.word for cw in current_words])
            segments.append(
                SubtitleSegment(
                    id=seg_id,
                    start=round(current_words[0].start, 3),
                    end=round(current_words[-1].end, 3),
                    text=seg_text,
                    words=current_words
                )
            )
        return segments
    elif isinstance(data, dict) and "captions" in data:
        items = data["captions"]
    else:
        items = []

    def _parse_time_val(val) -> float:
        if val is None:
            return 0.0
        if isinstance(val, (int, float)):
            return float(val) / (1000.0 if float(val) > 1000.0 else 1.0)
        s = str(val).strip()
        if ":" in s or "," in s:
            return _timestamp_to_seconds(s)
        try:
            f = float(s)
            return f / (1000.0 if f > 1000.0 else 1.0)
        except ValueError:
            return 0.0

    seg_id = 1
    for item in items:
        start = _parse_time_val(item.get("start", item.get("startTime", item.get("start_time", 0.0))))
        end = _parse_time_val(item.get("end", item.get("endTime", item.get("end_time", 0.0))))

        text = str(item.get("text", item.get("content", ""))).strip()

        words_data = item.get("words", [])
        words: List[SubtitleWord] = []
        for w in words_data:
            w_start = _parse_time_val(w.get("start", w.get("startTime", 0.0)))
            w_end = _parse_time_val(w.get("end", w.get("endTime", 0.0)))
            words.append(
                SubtitleWord(
                    word=str(w.get("word", w.get("text", ""))),
                    start=w_start,
                    end=w_end
                )
            )

        if text:
            segments.append(
                SubtitleSegment(
                    id=item.get("id", seg_id),
                    start=round(start, 3),
                    end=round(end, 3),
                    text=text,
                    words=words
                )
            )
            seg_id += 1

    return segments


def parse_plain_text(content: str, default_duration: float = 120.0) -> List[SubtitleSegment]:
    """
    Quando o texto não tem timestamps (letras simples em texto puro),
    divide em linhas não-vazias e distribui ao longo da duração estimada.
    """
    lines = [l.strip() for l in content.splitlines() if l.strip()]
    if not lines:
        return []
    seg_duration = max(2.5, min(6.0, default_duration / len(lines)))
    segments: List[SubtitleSegment] = []
    current_time = 0.0
    for idx, line in enumerate(lines, 1):
        end_time = current_time + seg_duration
        segments.append(
            SubtitleSegment(
                id=idx,
                start=round(current_time, 3),
                end=round(end_time, 3),
                text=line
            )
        )
        current_time = end_time
    return segments


def parse_subtitles(content_or_path: str, format_hint: Optional[str] = None) -> SubtitleData:
    """
    Parser universal que aceita tanto conteúdo textual quanto caminho de arquivo (.srt, .vtt, .json, .txt).
    """
    import os

    content = content_or_path
    detected_format = "srt"

    if os.path.exists(content_or_path):
        ext = os.path.splitext(content_or_path)[1].lower().replace(".", "")
        detected_format = ext or "srt"
        with open(content_or_path, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()

    if format_hint:
        detected_format = format_hint.lower().replace(".", "")

    content_trimmed = content.strip()

    if detected_format == "json" or content_trimmed.startswith(("{", "[")):
        segments = parse_json_subtitles(content_trimmed)
        fmt = "json"
    elif detected_format == "vtt" or content_trimmed.startswith("WEBVTT"):
        segments = parse_vtt(content_trimmed)
        fmt = "vtt"
    elif detected_format == "txt":
        segments = parse_plain_text(content_trimmed)
        fmt = "txt"
    else:
        segments = parse_srt(content_trimmed)
        fmt = "srt"
        if not segments and content_trimmed:
            segments = parse_plain_text(content_trimmed)

    return SubtitleData(
        source="external_platform_service",
        format=fmt,
        segments=segments
    )
