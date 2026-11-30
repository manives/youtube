import io
import os
import logging
import unicodedata
from typing import List, Optional, Dict, Any
from ..models.schemas import (
    ChordSheet,
    ChordSheetSection,
    ChordLyricsLine,
    ChordItem,
    SubtitleData,
    ChordDisplayMode,
    MusicAnalysis,
)
from .sections import detect_sections
from .chord_normalizer import format_chord_for_display

logger = logging.getLogger(__name__)


def generate_chord_sheet(
    chords: List[ChordItem],
    music: MusicAnalysis,
    subtitle: Optional[SubtitleData] = None,
    title: str = "Música",
    display_mode: ChordDisplayMode = ChordDisplayMode.SIMPLE,
    total_duration: float = 0.0
) -> ChordSheet:
    """
    Constrói a estrutura completa da cifra musical com seções, linhas alinhadas e exportações de texto.
    - Introdução é rotulada como [Introdução].
    - Solos/Interlúdios instrumentais entre versos são identificados como [Solo].
    - Marcações explícitas de versos ([Verse 1]) são suprimidas para visualização limpa.
    - Finalização é rotulada como [Finalização].
    """
    from ..alignment.chord_lyrics_alignment import align_chords_with_lyrics
    sections_def = detect_sections(chords, subtitle, total_duration)
    sheet_sections: List[ChordSheetSection] = []

    title_nfc = unicodedata.normalize('NFC', title)

    if subtitle and subtitle.segments:
        from ..alignment.chord_lyrics_alignment import split_subtitle_into_poetic_lines
        poetic_segments = split_subtitle_into_poetic_lines(subtitle)
        aligned_lines = align_chords_with_lyrics(chords, subtitle, display_mode)
        first_lyric_time = poetic_segments[0].start if poetic_segments else subtitle.segments[0].start
        last_lyric_time = poetic_segments[-1].end if poetic_segments else subtitle.segments[-1].end

        # 1. Introdução Instrumental
        if first_lyric_time > 2.5:
            intro_chords = [
                format_chord_for_display(c.normalized_chord, display_mode)
                for c in chords
                if c.start < first_lyric_time and format_chord_for_display(c.normalized_chord, display_mode) != "N.C."
            ]
            dedup_intro = []
            for ch in intro_chords:
                if not dedup_intro or dedup_intro[-1] != ch:
                    dedup_intro.append(ch)
            if dedup_intro:
                sheet_sections.append(
                    ChordSheetSection(
                        section_type="intro",
                        section_name="Introdução",
                        lines=[],
                        chords_only=dedup_intro
                    )
                )

        # 2. Agrupamento das estrofes da letra
        current_lines = []

        for i, line in enumerate(aligned_lines):
            seg = poetic_segments[i] if i < len(poetic_segments) else subtitle.segments[i]
            prev_seg = (poetic_segments[i - 1] if i > 0 else None) if i < len(poetic_segments) else None

            # Detecta pausa instrumental longa (> 3.8 segundos) entre frases da letra
            if prev_seg and (seg.start - prev_seg.end > 3.8):
                if current_lines:
                    sheet_sections.append(
                        ChordSheetSection(
                            section_type="verse",
                            section_name="",  # Sem marcador de verse
                            lines=current_lines
                        )
                    )
                    current_lines = []

                # Verifica se há acordes tocados durante essa pausa (Solo / Interlúdio)
                solo_chords = [
                    format_chord_for_display(c.normalized_chord, display_mode)
                    for c in chords
                    if c.start >= prev_seg.end and c.start < seg.start and format_chord_for_display(c.normalized_chord, display_mode) != "N.C."
                ]
                dedup_solo = []
                for ch in solo_chords:
                    if not dedup_solo or dedup_solo[-1] != ch:
                        dedup_solo.append(ch)

                if dedup_solo:
                    sheet_sections.append(
                        ChordSheetSection(
                            section_type="solo",
                            section_name="Solo",
                            lines=[],
                            chords_only=dedup_solo
                        )
                    )

            current_lines.append(line)

        if current_lines:
            sheet_sections.append(
                ChordSheetSection(
                    section_type="verse",
                    section_name="",  # Sem marcador de verse
                    lines=current_lines
                )
            )

        # 3. Finalização Instrumental (se houver música após a última frase)
        if total_duration > last_lyric_time + 3.0:
            outro_chords = [
                format_chord_for_display(c.normalized_chord, display_mode)
                for c in chords
                if c.start >= last_lyric_time and format_chord_for_display(c.normalized_chord, display_mode) != "N.C."
            ]
            dedup_outro = []
            for ch in outro_chords:
                if not dedup_outro or dedup_outro[-1] != ch:
                    dedup_outro.append(ch)
            if dedup_outro:
                sheet_sections.append(
                    ChordSheetSection(
                        section_type="outro",
                        section_name="Finalização",
                        lines=[],
                        chords_only=dedup_outro
                    )
                )
    else:
        # Sem legenda: gera cifra com progressões harmônicas agrupadas
        for sec in sections_def:
            sec_start = sec["start"]
            sec_end = sec["end"]
            sec_name = sec["name"]
            if sec_name.lower() == "intro": sec_name = "Introdução"
            elif sec_name.lower() == "outro": sec_name = "Finalização"
            elif "verse" in sec_name.lower(): sec_name = ""

            sec_chords = [
                format_chord_for_display(c.normalized_chord, display_mode)
                for c in chords
                if c.start >= sec_start and c.start < sec_end and format_chord_for_display(c.normalized_chord, display_mode) != "N.C."
            ]
            dedup_chords = []
            for ch in sec_chords:
                if not dedup_chords or dedup_chords[-1] != ch:
                    dedup_chords.append(ch)

            sheet_sections.append(
                ChordSheetSection(
                    section_type=sec["type"],
                    section_name=sec_name,
                    lines=[],
                    chords_only=dedup_chords or ["N.C."]
                )
            )

    sheet = ChordSheet(
        title=title_nfc,
        key=music.key,
        mode=music.mode,
        bpm=music.bpm,
        display_mode=display_mode,
        sections=sheet_sections
    )

    sheet.raw_text = export_chord_sheet_txt(sheet)
    sheet.markdown_text = export_chord_sheet_md(sheet)
    return sheet


def export_chord_sheet_txt(sheet: ChordSheet) -> str:
    """
    Gera o formato TXT da cifra pronto para impressão ou leitura musical.
    """
    mode_str = "Maior" if sheet.mode.lower() == "major" else "Menor"
    lines = []
    lines.append(f"TÍTULO: {sheet.title}")
    lines.append(f"TOM: {sheet.key} {mode_str}")
    lines.append(f"BPM: {int(round(sheet.bpm))}")
    lines.append("")

    for sec in sheet.sections:
        if sec.section_name and sec.section_name.strip():
            lines.append(f"[{sec.section_name}]")
            lines.append("")

        if sec.chords_only:
            lines.append("        ".join(sec.chords_only))
            lines.append("")
        else:
            for cl in sec.lines:
                if cl.chord_line.strip():
                    lines.append(cl.chord_line)
                lines.append(cl.lyrics)
                lines.append("")

    return "\n".join(lines)


def export_chord_sheet_md(sheet: ChordSheet) -> str:
    """
    Gera a cifra no formato Markdown com blocos de código formatados.
    """
    mode_str = "Maior" if sheet.mode.lower() == "major" else "Menor"
    lines = []
    lines.append(f"# {sheet.title}")
    lines.append(f"**Tom:** {sheet.key} {mode_str} | **BPM:** {int(round(sheet.bpm))}")
    lines.append("")

    for sec in sheet.sections:
        if sec.section_name and sec.section_name.strip():
            lines.append(f"### [{sec.section_name}]")
            lines.append("")

        if sec.chords_only:
            lines.append("```text")
            lines.append("        ".join(sec.chords_only))
            lines.append("```")
            lines.append("")
        else:
            lines.append("```text")
            for cl in sec.lines:
                if cl.chord_line.strip():
                    lines.append(cl.chord_line)
                lines.append(cl.lyrics)
                lines.append("")
            lines.append("```")
            lines.append("")

    return "\n".join(lines)


def export_chord_sheet_pdf(sheet: ChordSheet, output_path_or_buffer: Any) -> Any:
    """
    Gera o PDF da cifra usando ReportLab com tipografia limpa, suporte Unicode NFC e layout profissional.
    """
    from reportlab.lib.pagesizes import letter
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Preformatted

    target = output_path_or_buffer
    doc = SimpleDocTemplate(
        target,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    story = []
    styles = getSampleStyleSheet()

    # Título principal
    title_style = ParagraphStyle(
        'SheetTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#1E293B')
    )
    meta_style = ParagraphStyle(
        'SheetMeta',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#4F46E5')
    )
    sec_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading3'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor('#312E81'),
        spaceBefore=10,
        spaceAfter=4
    )
    code_style = ParagraphStyle(
        'ChordLyricsBlock',
        parent=styles['Normal'],
        fontName='Courier-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor('#0F172A'),
        leftIndent=0,
        firstLineIndent=0,
    )

    title_clean = unicodedata.normalize('NFC', sheet.title)
    mode_str = "Maior" if sheet.mode.lower() == "major" else "Menor"
    story.append(Paragraph(title_clean, title_style))
    story.append(Paragraph(f"Tom: <b>{sheet.key} {mode_str}</b> &nbsp;&nbsp;|&nbsp;&nbsp; BPM: <b>{int(round(sheet.bpm))}</b>", meta_style))
    story.append(Spacer(1, 14))

    for sec in sheet.sections:
        if sec.section_name and sec.section_name.strip():
            sec_clean = unicodedata.normalize('NFC', sec.section_name)
            story.append(Paragraph(f"[{sec_clean}]", sec_style))
        
        block_text_lines = []
        if sec.chords_only:
            block_text_lines.append("        ".join(sec.chords_only))
        else:
            for cl in sec.lines:
                if cl.chord_line.strip():
                    block_text_lines.append(cl.chord_line)
                block_text_lines.append(unicodedata.normalize('NFC', cl.lyrics))
                block_text_lines.append("")

        if block_text_lines:
            pre_text = unicodedata.normalize('NFC', "\n".join(block_text_lines))
            pre = Preformatted(pre_text, code_style)
            story.append(pre)
        story.append(Spacer(1, 8))

    doc.build(story)
    return target
