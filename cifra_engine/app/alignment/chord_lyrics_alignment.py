import re
from typing import List, Tuple
from ..models.schemas import (
    ChordItem,
    SubtitleData,
    SubtitleSegment,
    SubtitleWord,
    ChordLyricsLine,
    PositionedChord,
    ChordDisplayMode,
)
from ..music.chord_normalizer import format_chord_for_display


def split_subtitle_into_poetic_lines(subtitle: SubtitleData) -> List[SubtitleSegment]:
    """
    Agrupa e quebra os segmentos de letra em linhas poéticas estéticas baseadas em caracteres em CAIXA ALTA.
    Segue a rotina e o padrão de transcrição da plataforma para estética visual de cancioneiro/cifra.
    """
    if not subtitle or not subtitle.segments:
        return []

    # Passo 1: Extrai e concatena todas as palavras cronológicas
    all_words: List[SubtitleWord] = []
    for seg in subtitle.segments:
        if seg.words:
            all_words.extend(seg.words)
        else:
            raw_words = seg.text.strip().split()
            tot_len = len(seg.text.strip())
            curr_t = seg.start
            seg_dur = max(0.1, seg.end - seg.start)
            for w in raw_words:
                dur = (len(w) / max(1, tot_len)) * seg_dur
                all_words.append(SubtitleWord(word=w, start=curr_t, end=curr_t + dur))
                curr_t += dur

    if not all_words:
        return subtitle.segments

    # Passo 2: Quebra em nova linha sempre que uma palavra inicia com letra Maiúscula (Caixa Alta)
    poetic_lines: List[SubtitleSegment] = []
    current_line_words: List[SubtitleWord] = []
    MUSIC_NOTES = {"Dó", "Ré", "Mi", "Fá", "Sol", "Lá", "Si", "Do", "Re", "Fa", "La"}

    for i, w in enumerate(all_words):
        w_text = w.word.strip()
        is_upper_start = len(w_text) > 0 and w_text[0].isupper()

        prev_has_punct = len(current_line_words) > 0 and current_line_words[-1].word.strip()[-1] in ".!?,;:"
        is_break = is_upper_start and (len(current_line_words) >= 3 or prev_has_punct) and (w_text not in MUSIC_NOTES)

        if is_break and current_line_words:
            poetic_lines.append(
                SubtitleSegment(
                    id=len(poetic_lines) + 1,
                    start=current_line_words[0].start,
                    end=current_line_words[-1].end,
                    text=" ".join(cw.word.strip() for cw in current_line_words),
                    words=current_line_words
                )
            )
            current_line_words = [w]
        else:
            current_line_words.append(w)

    if current_line_words:
        poetic_lines.append(
            SubtitleSegment(
                id=len(poetic_lines) + 1,
                start=current_line_words[0].start,
                end=current_line_words[-1].end,
                text=" ".join(cw.word.strip() for cw in current_line_words),
                words=current_line_words
            )
        )

    return poetic_lines


def build_chord_line(lyrics: str, positioned_chords: List[PositionedChord]) -> str:
    """
    Constrói a linha de texto com os acordes posicionados nos índices de caracteres correspondentes à letra.
    Garante que acordes consecutivos não se sobreponham visualmente e tenham pelo menos 2 espaços de separação.
    """
    if not positioned_chords:
        return ""

    chord_chars = []
    current_pos = 0

    for pc in positioned_chords:
        target_idx = max(0, min(pc.char_index, len(lyrics) + 20))

        # Espaços necessários antes do acorde
        if target_idx > current_pos:
            chord_chars.append(" " * (target_idx - current_pos))
            current_pos = target_idx
        elif current_pos > 0:
            # Se a posição desejada colidiu com o acorde anterior, insere 2 espaços de separação
            chord_chars.append("  ")
            current_pos += 2

        chord_chars.append(pc.chord)
        current_pos += len(pc.chord)

    return "".join(chord_chars)


def align_chords_with_lyrics(
    chords: List[ChordItem],
    subtitle: SubtitleData,
    display_mode: ChordDisplayMode = ChordDisplayMode.SIMPLE
) -> List[ChordLyricsLine]:
    """
    Realiza o alinhamento temporal entre os acordes detectados e as linhas poéticas da letra.
    Utiliza alinhamento por palavra ou interpolação proporcional na linha.
    """
    lines: List[ChordLyricsLine] = []
    if not subtitle or not subtitle.segments:
        return lines

    poetic_segments = split_subtitle_into_poetic_lines(subtitle)

    for idx, seg in enumerate(poetic_segments):
        seg_start = seg.start
        seg_end = seg.end
        seg_dur = max(0.1, seg_end - seg_start)
        lyrics_text = seg.text.strip()
        text_len = len(lyrics_text)

        # Filtra acordes que tocam durante esta linha poética
        seg_chords = []
        for c in chords:
            if c.start <= seg_end and c.end >= seg_start:
                if c.start < seg_start and (c.end - seg_start) < 0.4:
                    continue  # Cauda residual do verso anterior
                seg_chords.append(c)

        positioned: List[PositionedChord] = []

        if seg.words and len(seg.words) > 0:
            # Modo 1: Alinhamento por palavra exata
            word_char_offsets = []
            curr_search_pos = 0
            for w in seg.words:
                pos = lyrics_text.lower().find(w.word.lower(), curr_search_pos)
                if pos == -1:
                    pos = curr_search_pos
                word_char_offsets.append((w, pos))
                curr_search_pos = pos + len(w.word)

            for c in seg_chords:
                display_chord = format_chord_for_display(c.normalized_chord, display_mode)
                if display_chord == "N.C.":
                    continue

                if c.start <= seg_start + 0.3:
                    best_word = word_char_offsets[0][0].word if word_char_offsets else None
                    best_offset = 0
                else:
                    best_word = None
                    best_offset = 0
                    min_diff = 9999.0
                    for w, offset in word_char_offsets:
                        diff = abs(w.start - c.start)
                        if diff < min_diff:
                            min_diff = diff
                            best_word = w.word
                            best_offset = offset

                positioned.append(
                    PositionedChord(
                        chord=display_chord,
                        time=c.start,
                        char_index=best_offset,
                        word=best_word,
                        position_confidence=0.92
                    )
                )
        else:
            # Modo 2: Interpolação proporcional por tempo
            for c in seg_chords:
                display_chord = format_chord_for_display(c.normalized_chord, display_mode)
                if display_chord == "N.C.":
                    continue

                if c.start <= seg_start:
                    char_idx = 0
                else:
                    ratio = (c.start - seg_start) / seg_dur
                    char_idx = int(round(ratio * text_len))
                    if char_idx < text_len:
                        while char_idx > 0 and lyrics_text[char_idx - 1] != " ":
                            char_idx -= 1

                positioned.append(
                    PositionedChord(
                        chord=display_chord,
                        time=c.start,
                        char_index=char_idx,
                        position_confidence=0.80
                    )
                )

        positioned.sort(key=lambda x: (x.char_index, x.time))

        # Deduplicação de acordes idênticos no mesmo ponto
        dedup_positioned: List[PositionedChord] = []
        for pc in positioned:
            if not dedup_positioned or dedup_positioned[-1].chord != pc.chord or abs(pc.char_index - dedup_positioned[-1].char_index) >= 6:
                dedup_positioned.append(pc)

        chord_line_str = build_chord_line(lyrics_text, dedup_positioned)

        lines.append(
            ChordLyricsLine(
                line_index=idx + 1,
                lyrics=lyrics_text,
                chord_line=chord_line_str,
                chords_positioned=dedup_positioned
            )
        )

    return lines
