import numpy as np
import soundfile as sf
from app.music.hpcp import compute_hpcp_frames
from app.music.beat_sync import pool_beat_synchronous
from app.music.hmm_viterbi import decode_viterbi_chords
from app.music.chord_detection import HMMChordDetector


def test_hpcp_and_viterbi_progression(tmp_path):
    # Gera um áudio sintético com progressão harmônica clássica I - IV - V - I em A Maior:
    # A (2s), D (2s), E (2s), A (2s)
    sr = 44100
    t_sec = 2.0
    t = np.linspace(0, t_sec, int(sr * t_sec), endpoint=False)

    def make_chord(root_f, third_f, fifth_f, bass_f):
        return (
            0.4 * np.sin(2 * np.pi * bass_f * t)
            + 0.3 * np.sin(2 * np.pi * root_f * t)
            + 0.3 * np.sin(2 * np.pi * third_f * t)
            + 0.3 * np.sin(2 * np.pi * fifth_f * t)
        )

    # A Major (A2=110, A3=220, C#4=277.18, E4=329.63)
    a_maj = make_chord(220, 277.18, 329.63, 110)
    # D Major (D2=73.42, D3=146.83, F#3=185, A3=220)
    d_maj = make_chord(146.83, 185.0, 220.0, 73.42)
    # E Major (E2=82.41, E3=164.81, G#3=207.65, B3=246.94)
    e_maj = make_chord(164.81, 207.65, 246.94, 82.41)

    audio = np.concatenate([a_maj, d_maj, e_maj, a_maj])
    wav_file = str(tmp_path / "test_progression.wav")
    sf.write(wav_file, audio, sr)

    detector = HMMChordDetector()
    chords = detector.detect(wav_file, bpm=120, key="A", mode="major")

    assert len(chords) >= 3
    roots = [c.root for c in chords]

    # Verifica se os acordes principais detectados contêm A, D, E
    assert "A" in roots
    assert "D" in roots
    assert "E" in roots
    # Garante que nenhum acorde bizarro como Fá Maior (F) foi detectado em Lá Maior (A)
    assert "F" not in roots
