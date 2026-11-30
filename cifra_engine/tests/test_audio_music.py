import os
import numpy as np
import soundfile as sf
import pytest
from app.audio.ffmpeg import convert_audio, normalize_audio
from app.audio.metadata import get_audio_metadata
from app.music.key_detection import ChromaKeyDetector
from app.music.bpm_detection import SpectralBPMDetector
from app.music.chord_detection import ChromaChordDetector
from app.pipeline.analyzer import HarmonicAnalyzer


def generate_synthetic_audio(file_path: str, duration: float = 6.0, sr: int = 44100):
    """
    Gera um áudio sintético WAV com progressão clara:
    0-3s: Acorde de Dó Maior (C = 261.63Hz, E = 329.63Hz, G = 392.00Hz)
    3-6s: Acorde de Sol Maior (G = 392.00Hz, B = 493.88Hz, D = 587.33Hz)
    com batida rítmica a cada 0.5s (120 BPM).
    """
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    audio = np.zeros_like(t)

    # 0 a 3 segundos: C major
    mask_c = (t >= 0.0) & (t < 3.0)
    audio[mask_c] = (
        0.3 * np.sin(2 * np.pi * 261.63 * t[mask_c]) +
        0.3 * np.sin(2 * np.pi * 329.63 * t[mask_c]) +
        0.3 * np.sin(2 * np.pi * 392.00 * t[mask_c])
    )

    # 3 a 6 segundos: G major
    mask_g = (t >= 3.0) & (t < 6.0)
    audio[mask_g] = (
        0.3 * np.sin(2 * np.pi * 392.00 * t[mask_g]) +
        0.3 * np.sin(2 * np.pi * 493.88 * t[mask_g]) +
        0.3 * np.sin(2 * np.pi * 587.33 * t[mask_g])
    )

    # Adiciona pulsos rítmicos periódicos (120 BPM = a cada 0.5s)
    beat_interval = 0.5
    for beat_t in np.arange(0, duration, beat_interval):
        idx = int(beat_t * sr)
        pulse_len = min(int(0.05 * sr), len(audio) - idx)
        if pulse_len > 0:
            audio[idx : idx + pulse_len] += 0.4 * np.sin(2 * np.pi * 1000 * np.linspace(0, 0.05, pulse_len))

    # Normaliza pico
    audio = audio / np.max(np.abs(audio) + 1e-6)
    sf.write(file_path, audio, sr)
    return file_path


def test_ffmpeg_and_metadata(tmp_path):
    wav_in = str(tmp_path / "synth.wav")
    generate_synthetic_audio(wav_in, duration=4.0)

    meta = get_audio_metadata(wav_in)
    assert meta.duration >= 3.9
    assert meta.sample_rate == 44100

    wav_norm = str(tmp_path / "norm.wav")
    normalize_audio(wav_in, wav_norm)
    assert os.path.exists(wav_norm)


def test_key_bpm_chord_detection(tmp_path):
    wav_in = str(tmp_path / "synth_music.wav")
    generate_synthetic_audio(wav_in, duration=6.0)

    # Detecção de tonalidade
    key_det = ChromaKeyDetector()
    res_key = key_det.detect(wav_in)
    assert res_key.key in ["C", "G"]  # As duas harmonias presentes

    # Detecção de BPM
    bpm_det = SpectralBPMDetector()
    bpm, bpm_conf = bpm_det.detect(wav_in)
    assert 60 <= bpm <= 180

    # Detecção de acordes
    chord_det = ChromaChordDetector()
    chords = chord_det.detect(wav_in)
    assert len(chords) >= 2
    chord_names = [c.normalized_chord for c in chords]
    assert any("C" in c for c in chord_names)
    assert any("G" in c for c in chord_names)


def test_full_pipeline_end_to_end(tmp_path):
    wav_in = str(tmp_path / "full_song.wav")
    generate_synthetic_audio(wav_in, duration=6.0)

    srt_content = """1
00:00:00,500 --> 00:00:02,800
Primeira frase em Dó

2
00:00:03,200 --> 00:00:05,800
Segunda frase em Sol
"""
    analyzer = HarmonicAnalyzer()
    res = analyzer.process(
        audio_file_path=wav_in,
        subtitle_file_path_or_content=srt_content
    )

    assert res.status.value == "completed"
    assert res.file.duration >= 5.9
    assert len(res.chords) >= 2
    assert res.chord_sheet is not None
    assert "Primeira frase em Dó" in res.chord_sheet.raw_text
    assert "Segunda frase em Sol" in res.chord_sheet.raw_text
