import re
from typing import Dict, Optional, Tuple
from ..models.schemas import ChordDisplayMode

# Mapeamento de notas enarmônicas padrão
NOTE_STANDARDIZATION = {
    "DB": "C#", "EB": "D#", "GB": "F#", "AB": "G#", "BB": "A#",
    "CB": "B", "E#": "F", "B#": "C", "FB": "E"
}

ROOT_REGEX = r"^([A-Ga-g][#b]?)"


def parse_chord_components(chord_str: str) -> Dict[str, Optional[str]]:
    """
    Decompõe uma string de acorde em: root, quality, bass.
    Exemplo: 'Cmaj7/G' -> { 'root': 'C', 'quality': 'maj7', 'bass': 'G' }
    """
    if not chord_str or chord_str.upper() in ["N", "NONE", "NO CHORD", "N.C.", "SILENCE"]:
        return {"root": None, "quality": None, "bass": None}

    cleaned = chord_str.strip()
    
    # Separa baixo invertido se houver barra '/'
    bass = None
    if "/" in cleaned:
        parts = cleaned.split("/", 1)
        cleaned = parts[0].strip()
        bass = parts[1].strip().capitalize()

    # Extrai tônica
    match = re.match(ROOT_REGEX, cleaned)
    if not match:
        return {"root": cleaned, "quality": "", "bass": bass}

    root_raw = match.group(1)
    # Formata tônica: primeira letra maiúscula e alteração correta
    root = root_raw[0].upper() + (root_raw[1:] if len(root_raw) > 1 else "")
    quality = cleaned[len(root_raw):].strip()

    return {
        "root": root,
        "quality": quality,
        "bass": bass
    }


def normalize_chord(chord_str: str) -> str:
    """
    Normaliza a representação textual do acorde (ex: 'c:min' -> 'Cm', 'A:maj7' -> 'Amaj7', 'N' -> 'N.C.').
    """
    if not chord_str or chord_str.upper() in ["N", "NONE", "NO CHORD", "N.C.", "SILENCE"]:
        return "N.C."

    raw = chord_str.replace(":", "").strip()

    # Mapeamento de formatos comuns de extratores como Chordino / Essentia
    raw = re.sub(r"^([A-Ga-g][#b]?)(?:maj|major)$", r"\1", raw, flags=re.IGNORECASE)
    raw = re.sub(r"^([A-Ga-g][#b]?)(?:min|minor)$", r"\1m", raw, flags=re.IGNORECASE)
    raw = re.sub(r"^([A-Ga-g][#b]?)min7$", r"\1m7", raw, flags=re.IGNORECASE)
    raw = re.sub(r"^([A-Ga-g][#b]?)maj7$", r"\1maj7", raw, flags=re.IGNORECASE)
    raw = re.sub(r"^([A-Ga-g][#b]?)dim$", r"\1dim", raw, flags=re.IGNORECASE)
    raw = re.sub(r"^([A-Ga-g][#b]?)hdim7$", r"\1m7(b5)", raw, flags=re.IGNORECASE)
    raw = re.sub(r"^([A-Ga-g][#b]?)sus4$", r"\1sus4", raw, flags=re.IGNORECASE)

    components = parse_chord_components(raw)
    if not components["root"]:
        return "N.C."

    root = components["root"]
    quality = components["quality"] or ""
    bass = f"/{components['bass']}" if components["bass"] else ""

    # Capitaliza root
    root_formatted = root[0].upper() + root[1:] if root else ""
    return f"{root_formatted}{quality}{bass}"


def format_chord_for_display(chord_str: str, mode: ChordDisplayMode = ChordDisplayMode.SIMPLE) -> str:
    """
    Formata o acorde de acordo com o modo de exibição configurado:
    - simple: C, G, Am, F (tríades puras, sem extensões ou baixos complexos)
    - intermediate: Cmaj7, G/B, Am7 (mantém 7mas, 4tas e baixos invertidos simples)
    - advanced: Cmaj7/G, G6(9), Am7(11) (preserva todas as extensões e alterações)
    """
    norm = normalize_chord(chord_str)
    if norm == "N.C.":
        return norm

    if mode == ChordDisplayMode.ADVANCED:
        return norm

    comp = parse_chord_components(norm)
    root = comp["root"] or ""
    qual = comp["quality"] or ""
    bass = comp["bass"]

    is_minor = "m" in qual.lower() and not "maj" in qual.lower() and not "dim" in qual.lower()
    is_dim = "dim" in qual.lower() or "b5" in qual.lower() or "º" in qual or "o" in qual.lower()

    if mode == ChordDisplayMode.SIMPLE:
        # Modo simples: apenas tríade maior, menor ou diminuta básica
        if is_minor:
            return f"{root}m"
        elif is_dim:
            return f"{root}dim"
        else:
            return root

    if mode == ChordDisplayMode.INTERMEDIATE:
        # Modo intermediário: inclui 7, 7M, m7, sus4 e baixos invertidos
        clean_qual = qual
        # Simplifica extensões avançadas como (9), (11), (#11)
        clean_qual = re.sub(r"\([^\)]+\)", "", clean_qual)
        clean_qual = re.sub(r"add\d+", "", clean_qual)
        bass_str = f"/{bass}" if bass else ""
        return f"{root}{clean_qual}{bass_str}"

    return norm
