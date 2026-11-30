import pytest
from app.music.harmonic_key_filter import get_harmonic_weight


def test_harmonic_weight_major_key():
    # Em Lá Maior (A):
    # A, Bm, C#m, D, E, F#m devem ter pesos altos (>= 1.15)
    assert get_harmonic_weight("A", key="A", mode="major") >= 1.30
    assert get_harmonic_weight("Bm", key="A", mode="major") >= 1.15
    assert get_harmonic_weight("C#m", key="A", mode="major") >= 1.10
    assert get_harmonic_weight("D", key="A", mode="major") >= 1.25
    assert get_harmonic_weight("E", key="A", mode="major") >= 1.30
    assert get_harmonic_weight("F#m", key="A", mode="major") >= 1.20

    # F natural (Fá Maior) em Lá Maior está fora do tom e deve ter penalidade severa (<= 0.55)
    f_weight = get_harmonic_weight("F", key="A", mode="major")
    assert f_weight <= 0.55

    # Bb em Lá Maior está fora do tom
    assert get_harmonic_weight("Bb", key="A", mode="major") <= 0.55


def test_harmonic_weight_minor_key():
    # Em Lá Menor (Am):
    # Am, C, Dm, Em, F, G devem ter pesos altos
    assert get_harmonic_weight("Am", key="Am", mode="minor") >= 1.30
    assert get_harmonic_weight("C", key="Am", mode="minor") >= 1.20
    assert get_harmonic_weight("Dm", key="Am", mode="minor") >= 1.20
    assert get_harmonic_weight("F", key="Am", mode="minor") >= 1.20
    assert get_harmonic_weight("G", key="Am", mode="minor") >= 1.15

    # F# Maior ou D# em Lá Menor devem ter penalidade
    assert get_harmonic_weight("D#", key="Am", mode="minor") <= 0.55
