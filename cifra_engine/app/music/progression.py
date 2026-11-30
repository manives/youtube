from typing import Optional
from .chord_normalizer import parse_chord_components

# Índices das notas na escala cromática (0 a 11)
NOTE_TO_INDEX = {
    "C": 0, "B#": 0,
    "C#": 1, "DB": 1, "Db": 1,
    "D": 2,
    "D#": 3, "EB": 3, "Eb": 3,
    "E": 4, "FB": 4,
    "F": 5, "E#": 5,
    "F#": 6, "GB": 6, "Gb": 6,
    "G": 7,
    "G#": 8, "AB": 8, "Ab": 8,
    "A": 9,
    "A#": 10, "BB": 10, "Bb": 10,
    "B": 11, "CB": 11
}

# Graus relativos para Modo Maior por intervalo em semitons (0 a 11)
MAJOR_DEGREES = {
    0: ("I", "i"),
    1: ("bII", "bii"),
    2: ("II", "ii"),
    3: ("bIII", "biii"),
    4: ("III", "iii"),
    5: ("IV", "iv"),
    6: ("#IV", "#iv"),
    7: ("V", "v"),
    8: ("bVI", "bvi"),
    9: ("VI", "vi"),
    10: ("bVII", "bvii"),
    11: ("VII", "vii°")
}

# Graus relativos para Modo Menor por intervalo em semitons
# Tupla: (grau_se_acorde_for_menor, grau_se_acorde_for_maior)
MINOR_DEGREES = {
    0: ("i", "I"),
    1: ("bii", "bII"),
    2: ("ii°", "II"),
    3: ("iii", "III"),
    4: ("#iii", "#III"),
    5: ("iv", "IV"),
    6: ("#iv", "#IV"),
    7: ("v", "V"),
    8: ("vi", "VI"),
    9: ("#vi", "#VI"),
    10: ("vii", "VII"),
    11: ("vii°", "VII")
}


def calculate_degree(chord_str: str, key: str, mode: str = "major") -> str:
    """
    Calcula o grau harmônico em algarismos romanos relativo à tonalidade.
    Ex: G Maior -> G: 'I', D: 'V', Em: 'vi', C: 'IV'
    """
    comp = parse_chord_components(chord_str)
    root = comp["root"]
    if not root or root not in NOTE_TO_INDEX:
        return ""

    key_comp = parse_chord_components(key)
    key_root = key_comp["root"]
    if not key_root or key_root not in NOTE_TO_INDEX:
        return ""

    root_idx = NOTE_TO_INDEX[root]
    key_idx = NOTE_TO_INDEX[key_root]

    semitones = (root_idx - key_idx) % 12

    qual = comp["quality"] or ""
    is_minor = "m" in qual.lower() and not "maj" in qual.lower() and not "dim" in qual.lower()

    if mode.lower() == "minor":
        deg_tuple = MINOR_DEGREES.get(semitones, ("?", "?"))
        degree = deg_tuple[0] if is_minor else deg_tuple[1]
    else:
        deg_tuple = MAJOR_DEGREES.get(semitones, ("?", "?"))
        degree = deg_tuple[1] if is_minor else deg_tuple[0]

    # Preserva 7ma se presente
    if "7" in qual and "°" not in degree:
        degree += "7"

    return degree
