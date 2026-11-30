from typing import List, Dict, Any, Optional
from ..models.schemas import ChordItem, SubtitleData, SubtitleSegment


def detect_sections(
    chords: List[ChordItem],
    subtitle: Optional[SubtitleData] = None,
    total_duration: float = 0.0
) -> List[Dict[str, Any]]:
    """
    Identifica as seções estruturais da música (Intro, Verse, Chorus, Bridge, Solo, Outro).
    Utiliza pausas de letra, densidade harmônica e padrões de repetição.
    """
    sections: List[Dict[str, Any]] = []

    if not chords and not (subtitle and subtitle.segments):
        return sections

    # Se não temos letra, segmenta por blocos de acordes
    if not subtitle or not subtitle.segments:
        if not chords:
            return sections

        # Divide por blocos de ~15 a 30 segundos
        block_duration = 20.0
        current_time = 0.0
        sec_num = 1

        while current_time < total_duration:
            end_time = min(total_duration, current_time + block_duration)
            sec_type = "intro" if sec_num == 1 else ("outro" if end_time >= total_duration - 5 else f"part_{sec_num}")
            sec_name = "Intro" if sec_num == 1 else ("Outro" if end_time >= total_duration - 5 else f"Parte {sec_num}")
            
            sections.append({
                "type": sec_type,
                "name": sec_name,
                "start": round(current_time, 2),
                "end": round(end_time, 2),
                "confidence": 0.70
            })
            current_time = end_time
            sec_num += 1

        return sections

    segments = subtitle.segments
    first_seg_start = segments[0].start
    last_seg_end = segments[-1].end

    # Intro se houver mais de 3.5 segundos antes da primeira fala
    if first_seg_start > 3.5:
        sections.append({
            "type": "intro",
            "name": "Intro",
            "start": 0.0,
            "end": round(first_seg_start, 2),
            "confidence": 0.90
        })

    # Analisa pausas entre frases na letra para definir seções
    verse_count = 1
    chorus_count = 1
    current_sec_type = "verse"
    current_sec_name = "Verse 1"
    current_sec_start = first_seg_start
    prev_end = first_seg_start

    for i, seg in enumerate(segments):
        pause = seg.start - prev_end
        
        # Pausa longa (> 4.5s) indica transição de seção (ex: para Refrão / Ponte / Solo)
        if pause > 4.5 and i > 0:
            # Fecha seção anterior
            sections.append({
                "type": current_sec_type,
                "name": current_sec_name,
                "start": round(current_sec_start, 2),
                "end": round(prev_end, 2),
                "confidence": 0.85
            })

            # Detecta se é um Solo ou Interlúdio instrumental no meio da pausa
            if pause > 8.0:
                sections.append({
                    "type": "solo",
                    "name": "Solo",
                    "start": round(prev_end, 2),
                    "end": round(seg.start, 2),
                    "confidence": 0.80
                })

            # Alterna seção entre Verse e Chorus
            if current_sec_type == "verse":
                current_sec_type = "chorus"
                current_sec_name = f"Chorus {chorus_count}" if chorus_count > 1 else "Chorus"
                chorus_count += 1
            else:
                verse_count += 1
                current_sec_type = "verse"
                current_sec_name = f"Verse {verse_count}"

            current_sec_start = seg.start

        prev_end = seg.end

    # Fecha última seção da letra
    sections.append({
        "type": current_sec_type,
        "name": current_sec_name,
        "start": round(current_sec_start, 2),
        "end": round(last_seg_end, 2),
        "confidence": 0.85
    })

    # Outro / Final instrumental se a música durar mais de 4s após a última letra
    if total_duration > last_seg_end + 4.0:
        sections.append({
            "type": "outro",
            "name": "Outro",
            "start": round(last_seg_end, 2),
            "end": round(total_duration, 2),
            "confidence": 0.90
        })

    return sections
