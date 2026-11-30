import os
import pytest
from app.models.schemas import ChordItem, SubtitleData, SubtitleSegment, SubtitleWord, ChordDisplayMode, MusicAnalysis
from app.alignment.chord_lyrics_alignment import align_chords_with_lyrics, build_chord_line
from app.music.chord_sheet import generate_chord_sheet, export_chord_sheet_txt, export_chord_sheet_md, export_chord_sheet_pdf


def test_build_chord_line_exact_positioning():
    # Letra: "Eu estava pensando em você"
    # G no início (offset 0), D em "pensando" (offset 10)
    from app.models.schemas import PositionedChord

    lyrics = "Eu estava pensando em você"
    chords = [
        PositionedChord(chord="G", time=1.0, char_index=0),
        PositionedChord(chord="D", time=3.0, char_index=10)
    ]
    chord_line = build_chord_line(lyrics, chords)
    assert chord_line.startswith("G")
    assert chord_line[10:].startswith("D")


def test_align_chords_with_lyrics_segments():
    chords = [
        ChordItem(start=0.0, end=3.0, duration=3.0, raw_chord="G", normalized_chord="G", confidence=0.9),
        ChordItem(start=3.0, end=6.0, duration=3.0, raw_chord="D", normalized_chord="D", confidence=0.9),
    ]
    sub = SubtitleData(
        segments=[
            SubtitleSegment(id=1, start=0.5, end=5.5, text="Eu estava pensando em você")
        ]
    )

    aligned = align_chords_with_lyrics(chords, sub, ChordDisplayMode.SIMPLE)
    assert len(aligned) == 1
    assert aligned[0].lyrics == "Eu estava pensando em você"
    assert "G" in aligned[0].chord_line
    assert "D" in aligned[0].chord_line


def test_chord_sheet_generation_and_export(tmp_path):
    chords = [
        ChordItem(start=0.0, end=4.0, duration=4.0, raw_chord="G", normalized_chord="G", confidence=0.9),
        ChordItem(start=4.0, end=8.0, duration=4.0, raw_chord="D", normalized_chord="D", confidence=0.9),
        ChordItem(start=8.0, end=12.0, duration=4.0, raw_chord="Em", normalized_chord="Em", confidence=0.9),
        ChordItem(start=12.0, end=16.0, duration=4.0, raw_chord="C", normalized_chord="C", confidence=0.9),
    ]
    music = MusicAnalysis(key="G", mode="major", bpm=92.0)
    sub = SubtitleData(
        segments=[
            SubtitleSegment(id=1, start=4.0, end=8.0, text="Eu estava pensando em você"),
            SubtitleSegment(id=2, start=8.0, end=12.0, text="Mesmo sem saber por quê")
        ]
    )

    sheet = generate_chord_sheet(chords, music, sub, title="Minha Canção", total_duration=16.0)
    assert sheet.key == "G"
    assert sheet.mode == "major"
    assert sheet.bpm == 92.0
    assert len(sheet.sections) >= 1

    txt = export_chord_sheet_txt(sheet)
    assert "TÍTULO: Minha Canção" in txt
    assert "TOM: G Maior" in txt
    assert "BPM: 92" in txt
    assert "Eu estava pensando em você" in txt

    md = export_chord_sheet_md(sheet)
    assert "# Minha Canção" in md
    assert "**Tom:** G Maior" in md

    # PDF Export test
    pdf_file = str(tmp_path / "test_sheet.pdf")
    export_chord_sheet_pdf(sheet, pdf_file)
    assert os.path.exists(pdf_file)
    assert os.path.getsize(pdf_file) > 1000
