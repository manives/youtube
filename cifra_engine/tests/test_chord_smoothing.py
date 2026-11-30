import pytest
from app.models.schemas import ChordItem, ChordDisplayMode
from app.music.chord_normalizer import normalize_chord, parse_chord_components, format_chord_for_display
from app.music.chord_smoother import smooth_chords, adjust_enharmonic
from app.music.progression import calculate_degree


def test_chord_components_parsing():
    c1 = parse_chord_components("Cmaj7/G")
    assert c1["root"] == "C"
    assert c1["quality"] == "maj7"
    assert c1["bass"] == "G"

    c2 = parse_chord_components("Am")
    assert c2["root"] == "A"
    assert c2["quality"] == "m"
    assert c2["bass"] is None

    c3 = parse_chord_components("F#m7")
    assert c3["root"] == "F#"
    assert c3["quality"] == "m7"


def test_chord_display_modes():
    # Modo simple
    assert format_chord_for_display("Cmaj7/G", ChordDisplayMode.SIMPLE) == "C"
    assert format_chord_for_display("Am7", ChordDisplayMode.SIMPLE) == "Am"
    assert format_chord_for_display("G", ChordDisplayMode.SIMPLE) == "G"

    # Modo intermediate
    assert format_chord_for_display("Cmaj7/G", ChordDisplayMode.INTERMEDIATE) == "Cmaj7/G"
    assert format_chord_for_display("Am7", ChordDisplayMode.INTERMEDIATE) == "Am7"

    # Modo advanced
    assert format_chord_for_display("Cmaj7(9)/G", ChordDisplayMode.ADVANCED) == "Cmaj7(9)/G"


def test_smooth_chords_merge_and_filter():
    # 4 acordes repetidos consecutivos -> deve fundir em 1
    raw = [
        ChordItem(start=0.0, end=1.0, duration=1.0, raw_chord="G", normalized_chord="G", confidence=0.9),
        ChordItem(start=1.0, end=2.0, duration=1.0, raw_chord="G", normalized_chord="G", confidence=0.9),
        ChordItem(start=2.0, end=3.0, duration=1.0, raw_chord="G", normalized_chord="G", confidence=0.9),
        ChordItem(start=3.0, end=4.0, duration=1.0, raw_chord="G", normalized_chord="G", confidence=0.9),
        # Segmento curto ruído (< 0.5s)
        ChordItem(start=4.0, end=4.2, duration=0.2, raw_chord="C", normalized_chord="C", confidence=0.4),
        ChordItem(start=4.2, end=6.0, duration=1.8, raw_chord="D", normalized_chord="D", confidence=0.85),
    ]

    smoothed = smooth_chords(raw, key="G", min_chord_duration=0.5)
    assert len(smoothed) == 2
    assert smoothed[0].normalized_chord == "G"
    assert smoothed[0].start == 0.0
    assert smoothed[0].end == 4.2
    assert smoothed[1].normalized_chord == "D"
    assert smoothed[1].start == 4.2
    assert smoothed[1].end == 6.0


def test_harmonic_degrees():
    # Tonalidade G maior
    assert calculate_degree("G", "G", "major") == "I"
    assert calculate_degree("D", "G", "major") == "V"
    assert calculate_degree("Em", "G", "major") == "vi"
    assert calculate_degree("C", "G", "major") == "IV"
    assert calculate_degree("Am", "G", "major") == "ii"

    # Tonalidade A menor
    assert calculate_degree("Am", "Am", "minor") == "i"
    assert calculate_degree("F", "Am", "minor") == "VI"
    assert calculate_degree("C", "Am", "minor") == "III"
