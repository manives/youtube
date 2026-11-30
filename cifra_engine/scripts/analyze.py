#!/usr/bin/env python3
"""
CLI para Análise Harmônica e Geração de Cifras
Uso:
  python scripts/analyze.py musica.wav --subtitle legenda.srt
  python scripts/analyze.py musica.wav --mode fast --display intermediate
"""

import os
import sys
import argparse
import json

# Adiciona diretório raiz do pacote ao path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.pipeline.analyzer import HarmonicAnalyzer
from app.models.schemas import AnalysisMode, ChordDisplayMode


def format_timestamp(seconds: float) -> str:
    m = int(seconds // 60)
    s = int(seconds % 60)
    return f"{m:02d}:{s:02d}"


def main():
    parser = argparse.ArgumentParser(description="Motor Local de Análise Harmônica e Geração de Cifras")
    parser.add_argument("audio_pos", nargs="?", default=None, help="Caminho para o arquivo de áudio (WAV, MP3, FLAC, M4A, OGG)")
    parser.add_argument("--audio", "-a", default=None, help="Caminho para o arquivo de áudio (alternativa ao posicional)")
    parser.add_argument("--subtitle", "-s", default=None, help="Caminho para o arquivo de legenda sincronizada (SRT, VTT, JSON)")
    parser.add_argument("--key", "-k", default=None, help="Tonalidade guia/forçada da música (ex: A, Am, G, F#m, C)")
    parser.add_argument("--mode", "-m", choices=["accurate", "fast"], default="accurate", help="Modo de processamento")
    parser.add_argument("--display", "-d", choices=["simple", "intermediate", "advanced"], default="simple", help="Modo de exibição dos acordes")
    parser.add_argument("--title", "-t", default=None, help="Título da música")
    parser.add_argument("--tracks", default="vocals,full", help="Trilhas para extração: vocals, bass, harmony, full (separadas por vírgula)")
    parser.add_argument("--outdir", "-o", default=".", help="Diretório de saída para salvar os arquivos gerados")
    parser.add_argument("--output", default=None, help="Caminho ou diretório de saída (alias para outdir)")

    args = parser.parse_args()

    audio_target = args.audio or args.audio_pos
    if not audio_target:
        print("Erro: Arquivo de áudio não especificado.", file=sys.stderr)
        sys.exit(1)

    if not os.path.exists(audio_target):
        print(f"Erro: Arquivo de áudio não encontrado em: {audio_target}", file=sys.stderr)
        sys.exit(1)

    args.audio = audio_target

    if args.output:
        if os.path.isdir(args.output):
            args.outdir = args.output
        elif os.path.splitext(args.output)[1]:
            args.outdir = os.path.dirname(args.output) or "."
        else:
            args.outdir = args.output

    if args.subtitle and not os.path.exists(args.subtitle):
        print(f"Erro: Arquivo de legenda não encontrado em: {args.subtitle}", file=sys.stderr)
        sys.exit(1)

    print(f"\n=======================================================")
    print(f"  CifraEngine - Análise Harmônica em Andamento")
    print(f"  Áudio: {os.path.basename(args.audio)}")
    if args.title:
        print(f"  Título: {args.title}")
    if args.key:
        print(f"  Tonalidade Forçada: {args.key}")
    if args.subtitle:
        print(f"  Legenda: {os.path.basename(args.subtitle)}")
    print(f"  Modo: {args.mode.upper()} | Exibição: {args.display.upper()}")
    print(f"=======================================================\n")

    analyzer = HarmonicAnalyzer()
    
    def on_progress(st, pct, msg):
        print(f"[{pct:3d}%] {msg}")

    try:
        result = analyzer.process(
            audio_file_path=args.audio,
            subtitle_file_path_or_content=args.subtitle,
            mode=AnalysisMode(args.mode),
            display_mode=ChordDisplayMode(args.display),
            key=args.key,
            title=args.title,
            progress_callback=on_progress
        )

        print("\n" + "="*55)
        print("  RESULTADO DA ANÁLISE")
        print("="*55)
        print(f"Tonalidade: {result.music.key} {result.music.mode.capitalize()} (confiança: {int(result.music.key_confidence*100)}%)")
        print(f"BPM: {int(round(result.music.bpm))} (confiança: {int(result.music.bpm_confidence*100)}%)")
        print(f"Confiança Geral: {int(result.quality.overall_confidence*100)}%")
        print(f"Tempo de Processamento: {result.processing.processing_time_seconds}s")
        print("\nAcordes Detectados:")
        for c in result.chords[:12]:
            t_start = format_timestamp(c.start)
            t_end = format_timestamp(c.end)
            deg_str = f"({c.degree})" if c.degree else ""
            print(f"  {t_start} - {t_end}  {c.normalized_chord:<8} {deg_str}")
        if len(result.chords) > 12:
            print(f"  ... e mais {len(result.chords) - 12} acordes.")

        if result.chord_sheet:
            print("\n" + "="*55)
            print("  CIFRA GERADA")
            print("="*55)
            print(result.chord_sheet.raw_text)

        # Extrai notas melódicas para edição interativa com suporte a múltiplas trilhas
        from app.midi.midi_generator import extract_audio_melody_notes, NOTE_NAMES, generate_midi_file
        tracks_list = [t.strip().lower() for t in args.tracks.split(",") if t.strip()] if args.tracks else ["vocals", "full"]
        melody_notes_raw = extract_audio_melody_notes(
            audio_path=args.audio,
            subtitle=result.subtitle,
            key=result.music.key,
            mode=result.music.mode,
            tracks=tracks_list
        )
        formatted_melody_notes = []
        for idx, item in enumerate(melody_notes_raw):
            s, e, p = item[0], item[1], item[2]
            track_name = item[3] if len(item) > 3 else "Melodia"
            octave = (p // 12) - 1
            note_name = f"{NOTE_NAMES[p % 12]}{octave}"
            formatted_melody_notes.append({
                "id": idx + 1,
                "start": round(s, 2),
                "end": round(e, 2),
                "pitch": int(p),
                "note_name": note_name,
                "track": track_name,
                "word": ""
            })
        result.melody_notes = formatted_melody_notes

        # Salva arquivos de saída
        os.makedirs(args.outdir, exist_ok=True)
        json_out = os.path.join(args.outdir, "analysis.json")
        txt_out = os.path.join(args.outdir, "analysis.txt")
        md_out = os.path.join(args.outdir, "analysis.md")
        pdf_out = os.path.join(args.outdir, "analysis.pdf")
        mid_out = os.path.join(args.outdir, "analysis.mid")

        with open(json_out, "w", encoding="utf-8") as f:
            f.write(result.model_dump_json(indent=2))

        if result.chord_sheet:
            with open(txt_out, "w", encoding="utf-8") as f:
                f.write(result.chord_sheet.raw_text)
            with open(md_out, "w", encoding="utf-8") as f:
                f.write(result.chord_sheet.markdown_text)

            from app.music.chord_sheet import export_chord_sheet_pdf
            export_chord_sheet_pdf(result.chord_sheet, pdf_out)

        from app.midi.midi_generator import generate_midi_file
        # 1. MIDI Completo (Harmonia + Melodia)
        generate_midi_file(
            chords=result.chords,
            bpm=result.music.bpm,
            key=result.music.key,
            mode=result.music.mode,
            subtitle=result.subtitle,
            audio_path=args.audio,
            output_path=mid_out,
            time_signature=result.music.time_signature,
            midi_type="all"
        )
        # 2. MIDI Apenas Harmonia
        generate_midi_file(
            chords=result.chords,
            bpm=result.music.bpm,
            key=result.music.key,
            mode=result.music.mode,
            subtitle=result.subtitle,
            audio_path=args.audio,
            output_path=os.path.join(args.outdir, "analysis_harmony.mid"),
            time_signature=result.music.time_signature,
            midi_type="harmony"
        )
        # 3. MIDI Apenas Melodia
        generate_midi_file(
            chords=result.chords,
            bpm=result.music.bpm,
            key=result.music.key,
            mode=result.music.mode,
            subtitle=result.subtitle,
            audio_path=args.audio,
            output_path=os.path.join(args.outdir, "analysis_melody.mid"),
            time_signature=result.music.time_signature,
            midi_type="melody"
        )

        print("\n" + "="*55)
        print("  ARQUIVOS SALVOS COM SUCESSO:")
        print(f"  - JSON: {os.path.abspath(json_out)}")
        print(f"  - TXT:  {os.path.abspath(txt_out)}")
        print(f"  - MD:   {os.path.abspath(md_out)}")
        print(f"  - PDF:  {os.path.abspath(pdf_out)}")
        print(f"  - MIDI Completo: {os.path.abspath(mid_out)}")
        print(f"  - MIDI Harmonia: {os.path.abspath(os.path.join(args.outdir, 'analysis_harmony.mid'))}")
        print(f"  - MIDI Melodia:  {os.path.abspath(os.path.join(args.outdir, 'analysis_melody.mid'))}")
        print("="*55 + "\n")

    except Exception as e:
        print(f"\nErro fatal ao processar áudio: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
