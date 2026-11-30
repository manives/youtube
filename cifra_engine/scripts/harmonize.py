import sys
import os
import json
import argparse
import logging
from typing import List, Dict, Any

from app.models.schemas import (
    AnalysisResult,
    ChordItem,
    ChordDisplayMode,
    SubtitleData
)
from app.music.melody_harmonizer import harmonize_melody_notes
from app.alignment.chord_lyrics_alignment import align_chords_with_lyrics
from app.midi.midi_generator import generate_midi_file

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


def main():
    parser = argparse.ArgumentParser(description="Harmoniza notas melódicas e regenera cifra e arquivos de exportação")
    parser.add_argument("--jobdir", required=True, help="Diretório do job")
    parser.add_argument("--notes", required=False, default=None, help="JSON com notas melódicas editadas ou arquivo json")
    parser.add_argument("--key", default=None, help="Tonalidade musical")
    parser.add_argument("--bpm", type=float, default=None, help="Andamento BPM")
    parser.add_argument("--mode", default="major", help="Modo musical (major/minor)")
    parser.add_argument("--display", default="simple", help="Modo de exibição (simple/intermediate/advanced)")

    args = parser.parse_args()
    job_dir = os.path.abspath(args.jobdir)

    analysis_json_path = os.path.join(job_dir, "analysis.json")
    if not os.path.exists(analysis_json_path):
        logger.error(f"Arquivo analysis.json não encontrado em {job_dir}")
        sys.exit(1)

    with open(analysis_json_path, "r", encoding="utf-8") as f:
        analysis_dict = json.load(f)

    # Lê notas melódicas
    melody_notes = []
    if args.notes:
        if os.path.exists(args.notes):
            with open(args.notes, "r", encoding="utf-8") as f:
                melody_notes = json.load(f)
        else:
            try:
                melody_notes = json.loads(args.notes)
            except Exception:
                melody_notes = []

    if not melody_notes and "melody_notes" in analysis_dict:
        melody_notes = analysis_dict["melody_notes"]

    key = args.key or analysis_dict.get("music", {}).get("key", "A")
    mode = args.mode or analysis_dict.get("music", {}).get("mode", "major")
    bpm = args.bpm or analysis_dict.get("music", {}).get("bpm", 120.0)
    time_signature = analysis_dict.get("music", {}).get("time_signature", "4/4")
    display_mode = ChordDisplayMode(args.display.lower()) if args.display else ChordDisplayMode.SIMPLE
    total_duration = analysis_dict.get("file", {}).get("duration", 60.0)
    song_title = analysis_dict.get("chord_sheet", {}).get("title", "Música")

    # Lê legenda se houver
    subtitle_obj = None
    subtitle_json_path = os.path.join(job_dir, "subtitle.json")
    if os.path.exists(subtitle_json_path):
        from app.lyrics.subtitle_parser import parse_subtitles
        try:
            subtitle_obj = parse_subtitles(subtitle_json_path)
        except Exception as e:
            logger.warning(f"Não foi possível ler subtitle.json: {e}")

    # Harmoniza as notas da melodia
    logger.info(f"Harmonizando {len(melody_notes)} notas melódicas no tom {key} {mode} a {bpm} BPM...")
    chords = harmonize_melody_notes(
        melody_notes=melody_notes,
        key=key,
        mode=mode,
        bpm=bpm,
        time_signature=time_signature,
        total_duration=total_duration
    )

    from app.music.chord_sheet import generate_chord_sheet
    from app.models.schemas import MusicAnalysis
    music_obj = MusicAnalysis(
        key=key,
        mode=mode,
        bpm=bpm,
        time_signature=time_signature
    )

    chord_sheet = generate_chord_sheet(
        chords=chords,
        music=music_obj,
        subtitle=subtitle_obj,
        title=song_title,
        display_mode=display_mode,
        total_duration=total_duration
    )

    # Atualiza o dicionário de análise
    analysis_dict["music"]["key"] = key
    analysis_dict["music"]["mode"] = mode
    analysis_dict["music"]["bpm"] = bpm
    analysis_dict["chords"] = [c.model_dump() for c in chords]
    analysis_dict["chord_sheet"] = chord_sheet.model_dump()
    analysis_dict["melody_notes"] = melody_notes

    # Regenera arquivos de exportação TXT, MD, PDF
    txt_out = os.path.join(job_dir, "analysis.txt")
    md_out = os.path.join(job_dir, "analysis.md")
    pdf_out = os.path.join(job_dir, "analysis.pdf")

    with open(txt_out, "w", encoding="utf-8") as f:
        f.write(chord_sheet.raw_text)
    with open(md_out, "w", encoding="utf-8") as f:
        f.write(chord_sheet.markdown_text)

    from app.music.chord_sheet import export_chord_sheet_pdf
    export_chord_sheet_pdf(chord_sheet, pdf_out)

    # Regenera os 3 arquivos MIDI
    audio_path = None
    for ext in ["mp3", "wav", "m4a", "ogg", "flac"]:
        p = os.path.join(job_dir, f"audio.{ext}")
        if os.path.exists(p):
            audio_path = p
            break

    midi_full_path = os.path.join(job_dir, "analysis.mid")
    midi_harmony_path = os.path.join(job_dir, "analysis_harmony.mid")
    midi_melody_path = os.path.join(job_dir, "analysis_melody.mid")

    try:
        generate_midi_file(
            chords=chords,
            bpm=bpm,
            key=key,
            mode=mode,
            subtitle=subtitle_obj,
            audio_path=audio_path,
            output_path=midi_full_path,
            time_signature=time_signature,
            midi_type="all"
        )
        generate_midi_file(
            chords=chords,
            bpm=bpm,
            key=key,
            mode=mode,
            subtitle=subtitle_obj,
            audio_path=audio_path,
            output_path=midi_harmony_path,
            time_signature=time_signature,
            midi_type="harmony"
        )
        generate_midi_file(
            chords=chords,
            bpm=bpm,
            key=key,
            mode=mode,
            subtitle=subtitle_obj,
            audio_path=audio_path,
            output_path=midi_melody_path,
            time_signature=time_signature,
            midi_type="melody"
        )
    except Exception as e:
        logger.warning(f"Erro ao regenerar arquivos MIDI: {e}")

    # Salva analysis.json atualizado
    with open(analysis_json_path, "w", encoding="utf-8") as f:
        json.dump(analysis_dict, f, indent=2, ensure_ascii=False)

    print(json.dumps({
        "success": True,
        "message": "Harmonia gerada com sucesso!",
        "chords_count": len(chords),
        "data": analysis_dict
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
