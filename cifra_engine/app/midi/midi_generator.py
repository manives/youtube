import os
import struct
import numpy as np
import soundfile as sf
from scipy.signal import stft, medfilt
from typing import List, Tuple, Optional
from ..models.schemas import ChordItem, SubtitleData
from ..music.chord_normalizer import parse_chord_components

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
NOTE_TO_SEMITONE = {
    "C": 0, "B#": 0,
    "C#": 1, "Db": 1,
    "D": 2,
    "D#": 3, "Eb": 3,
    "E": 4, "Fb": 4,
    "F": 5, "E#": 5,
    "F#": 6, "Gb": 6,
    "G": 7,
    "G#": 8, "Ab": 8,
    "A": 9,
    "A#": 10, "Bb": 10,
    "B": 11, "Cb": 11
}

KEY_TO_MIDI_KEY = {
    "C": (0, 0), "Am": (0, 1),
    "G": (1, 0), "Em": (1, 1),
    "D": (2, 0), "Bm": (2, 1),
    "A": (3, 0), "F#m": (3, 1),
    "E": (4, 0), "C#m": (4, 1),
    "B": (5, 0), "G#m": (5, 1),
    "F#": (6, 0), "D#m": (6, 1),
    "C#": (7, 0), "A#m": (7, 1),
    "F": (-1, 0), "Dm": (-1, 1),
    "Bb": (-2, 0), "Gm": (-2, 1),
    "Eb": (-3, 0), "Cm": (-3, 1),
    "Ab": (-4, 0), "Fm": (-4, 1),
    "Db": (-5, 0), "Bbm": (-5, 1),
    "Gb": (-6, 0), "Ebm": (-6, 1),
}


def _write_varlen(val: int) -> bytes:
    """Codifica inteiro em formato MIDI Variable-Length Quantity (VLQ)."""
    val = max(0, int(val))
    buf = [val & 0x7F]
    val >>= 7
    while val > 0:
        buf.append((val & 0x7F) | 0x80)
        val >>= 7
    return bytes(reversed(buf))


def _get_chord_midi_notes(chord_str: str, base_octave: int = 4) -> List[int]:
    """Retorna notas MIDI correspondentes ao acorde com baixo."""
    comp = parse_chord_components(chord_str)
    root = comp["root"]
    if not root or root not in NOTE_TO_SEMITONE:
        return []

    root_semi = NOTE_TO_SEMITONE[root]
    quality = (comp["quality"] or "").lower()
    bass = comp["bass"]

    intervals = [0, 4, 7]
    if "m" in quality and "maj" not in quality and "dim" not in quality:
        if "7" in quality:
            intervals = [0, 3, 7, 10]
        else:
            intervals = [0, 3, 7]
    elif "7" in quality and "maj7" not in quality:
        intervals = [0, 4, 7, 10]
    elif "maj7" in quality:
        intervals = [0, 4, 7, 11]
    elif "dim" in quality or "b5" in quality:
        intervals = [0, 3, 6]
    elif "sus4" in quality:
        intervals = [0, 5, 7]
    elif "sus2" in quality or "add9" in quality:
        intervals = [0, 2, 7]

    root_midi = (base_octave * 12) + root_semi
    chord_notes = [root_midi + iv for iv in intervals]

    if bass and bass in NOTE_TO_SEMITONE:
        bass_semi = NOTE_TO_SEMITONE[bass]
        bass_midi = (2 * 12) + bass_semi
    else:
        bass_midi = (2 * 12) + root_semi

    return [bass_midi] + chord_notes


def _yin_pitch_tracking(
    audio: np.ndarray,
    sr: int,
    frame_len: int = 2048,
    hop_len: int = 512,
    min_freq: float = 75.0,
    max_freq: float = 880.0,
    threshold: float = 0.18
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Algoritmo YIN vetorizado de alta precisão para rastreamento da frequência fundamental (f0).
    Imune a formantes vocais e ressonâncias de vogais.
    """
    min_period = max(2, int(sr / max_freq))
    max_period = min(frame_len // 2, int(sr / min_freq))

    num_frames = max(1, (len(audio) - frame_len) // hop_len)
    times = np.zeros(num_frames)
    f0_arr = np.zeros(num_frames)
    conf_arr = np.zeros(num_frames)

    w = frame_len // 2

    for i in range(num_frames):
        start = i * hop_len
        times[i] = (start + w) / float(sr)
        frame = audio[start : start + frame_len]

        energy = np.sum(frame ** 2)
        if energy < 1e-4:
            continue

        # 1. Função de Diferença d(tau) usando cross-correlation
        x = frame[:w]
        x_energy = np.sum(x ** 2)

        fft_len = 2 ** int(np.ceil(np.log2(frame_len + w)))
        fx = np.fft.rfft(frame, fft_len)
        fx_conj = np.fft.rfft(x[::-1], fft_len)
        cc = np.fft.irfft(fx * fx_conj, fft_len)[w - 1 : w - 1 + max_period + 1]

        cum_frame_sq = np.cumsum(np.pad(frame ** 2, (1, 0)))
        w_energy = cum_frame_sq[w : w + max_period + 1] - cum_frame_sq[0 : max_period + 1]

        d = x_energy + w_energy - 2.0 * cc[:max_period + 1]
        d = np.maximum(0.0, d)

        # 2. Cumulative Mean Normalized Difference Function d'(tau)
        d_prime = np.ones(len(d))
        cum_d = np.cumsum(d[1:])
        tau_range = np.arange(1, len(d))
        d_prime[1:] = d[1:] * tau_range / (cum_d + 1e-12)

        # 3. Busca pelo primeiro vale abaixo do limiar (Absolute Threshold)
        selected_tau = -1
        for tau in range(min_period, max_period - 1):
            if d_prime[tau] < threshold:
                while tau + 1 < max_period and d_prime[tau + 1] < d_prime[tau]:
                    tau += 1
                selected_tau = tau
                break

        if selected_tau == -1:
            valid_slice = d_prime[min_period:max_period]
            min_idx = np.argmin(valid_slice)
            if valid_slice[min_idx] < 0.35:
                selected_tau = min_period + min_idx

        if selected_tau > 0:
            # 4. Interpolação parabólica sub-amostra para afinação exata
            tau_0 = selected_tau
            alpha = d_prime[tau_0 - 1] if tau_0 > 0 else d_prime[tau_0]
            beta = d_prime[tau_0]
            gamma = d_prime[tau_0 + 1] if tau_0 + 1 < len(d_prime) else d_prime[tau_0]

            denom = 2.0 * (alpha - 2.0 * beta + gamma)
            delta = float(np.clip((alpha - gamma) / denom, -0.5, 0.5)) if abs(denom) > 1e-9 else 0.0

            refined_tau = tau_0 + delta
            f0 = float(sr) / refined_tau
            if min_freq <= f0 <= max_freq:
                f0_arr[i] = f0
                conf_arr[i] = 1.0 - min(1.0, float(beta))

    return times, f0_arr, conf_arr


def _filter_audio_track(data: np.ndarray, sr: int, track_type: str) -> np.ndarray:
    """Filtra o sinal de áudio para focar no espectro da trilha desejada (Vocal, Baixo, Harmonia)."""
    try:
        from scipy.signal import butter, sosfiltfilt
        nyq = sr / 2.0
        if track_type == "vocals":
            low = max(0.01, 120.0 / nyq)
            high = min(0.95, 1600.0 / nyq)
            sos = butter(4, [low, high], btype='bandpass', output='sos')
            return sosfiltfilt(sos, data)
        elif track_type == "bass":
            high = min(0.95, 320.0 / nyq)
            sos = butter(4, high, btype='lowpass', output='sos')
            return sosfiltfilt(sos, data)
        elif track_type == "harmony":
            low = max(0.01, 100.0 / nyq)
            high = min(0.95, 3200.0 / nyq)
            sos = butter(4, [low, high], btype='bandpass', output='sos')
            return sosfiltfilt(sos, data)
    except Exception:
        pass
    return data


def extract_audio_melody_notes(
    audio_path: str,
    subtitle: Optional[SubtitleData] = None,
    key: Optional[str] = None,
    mode: Optional[str] = None,
    max_duration: float = 300.0,
    tracks: Optional[List[str]] = None
) -> List[Tuple[float, float, int, str]]:
    """
    Extrai a melodia e notas musicais aplicando filtros específicos para as trilhas selecionadas (Voz, Baixo, Harmonia, Full).
    """
    if not os.path.exists(audio_path):
        return []

    try:
        raw_data, sr = sf.read(audio_path)
        if raw_data.ndim > 1:
            raw_data = np.mean(raw_data, axis=1)

        max_samples = int(max_duration * sr)
        if len(raw_data) > max_samples:
            raw_data = raw_data[:max_samples]

        # Escala diatônica da tonalidade para quantização consonante
        key_str = key or "A"
        parsed = parse_chord_components(key_str)
        key_root = parsed.get("root") or "A"
        key_quality = parsed.get("quality") or ""
        is_minor_key = ("m" in key_quality and "maj" not in key_quality) or "min" in (mode or "").lower()
        key_mode = "minor" if is_minor_key else (mode or "major")
        root_semi = NOTE_TO_SEMITONE.get(key_root, 0)
        scale_intervals = [0, 2, 3, 5, 7, 8, 10] if is_minor_key else [0, 2, 4, 5, 7, 9, 11]
        valid_pitch_classes = {(root_semi + iv) % 12 for iv in scale_intervals}

        def snap_to_scale(midi_pitch: int) -> int:
            if midi_pitch <= 0:
                return midi_pitch
            pc = midi_pitch % 12
            if pc in valid_pitch_classes:
                return midi_pitch
            for d in [1, -1, 2, -2]:
                if (midi_pitch + d) % 12 in valid_pitch_classes:
                    return midi_pitch + d
            return midi_pitch

        # Trilhas a processar
        target_tracks = tracks if (tracks and len(tracks) > 0) else ["vocals", "full"]
        track_labels = {
            "vocals": "Voz",
            "bass": "Baixo",
            "harmony": "Violão/Harmonia",
            "full": "Melodia",
            "other": "Instrumento"
        }

        all_track_notes: List[Tuple[float, float, int, str]] = []

        # Se houver legenda sincronizada e trilha vocal selecionada, usa estratégia A
        if subtitle and subtitle.segments and ("vocals" in target_tracks or "full" in target_tracks):
            times_v, f0_v, conf_v = _yin_pitch_tracking(raw_data, sr=sr)
            hop_len = 256
            frame_len = 2048
            rms_frames = []
            for i in range(len(times_v)):
                st = i * hop_len
                fr = raw_data[st : st + frame_len]
                rms_frames.append(np.sqrt(np.mean(fr ** 2)) if len(fr) > 0 else 0.0)
            rms_arr = np.array(rms_frames)
            p90_energy = np.percentile(rms_arr, 90) if len(rms_arr) > 0 else 0.05
            energy_gate = max(0.004, float(p90_energy * 0.10))

            vocal_notes = []
            for seg in subtitle.segments:
                word_list = seg.words if seg.words else []
                if not word_list:
                    words_raw = seg.text.strip().split()
                    tot_len = max(1, len(seg.text.strip()))
                    seg_dur = max(0.1, seg.end - seg.start)
                    curr_wt = seg.start
                    for w in words_raw:
                        wdur = (len(w) / tot_len) * seg_dur
                        word_list.append(type('W', (), {'start': curr_wt, 'end': curr_wt + wdur, 'word': w})())
                        curr_wt += wdur

                for w in word_list:
                    w_start, w_end = w.start, w.end
                    mask = (times_v >= w_start) & (times_v <= w_end) & (f0_v > 0) & (conf_v >= 0.45) & (rms_arr >= energy_gate)
                    if np.any(mask):
                        f0_valid = f0_v[mask]
                        midi_vals = 69.0 + 12.0 * np.log2(f0_valid / 440.0)
                        raw_p = int(round(float(np.median(midi_vals))))
                        if 40 <= raw_p <= 88:
                            snapped_p = snap_to_scale(raw_p)
                            dur = max(0.12, (w_end - w_start) - 0.02)
                            vocal_notes.append((round(w_start, 2), round(w_start + dur, 2), snapped_p, "Voz"))

            if vocal_notes:
                for vn in vocal_notes:
                    if all_track_notes and all_track_notes[-1][2] == vn[2] and (vn[0] - all_track_notes[-1][1]) <= 0.10:
                        all_track_notes[-1] = (all_track_notes[-1][0], vn[1], vn[2], vn[3])
                    else:
                        all_track_notes.append(vn)
                return all_track_notes

        # Estratégia B: Extração espectral multi-trilha (Voz, Baixo, Harmonia, Geral)
        for trk in target_tracks:
            trk_key = trk.strip().lower()
            filtered_data = _filter_audio_track(raw_data, sr, trk_key) if trk_key != "full" else raw_data
            times, f0_arr, conf_arr = _yin_pitch_tracking(filtered_data, sr=sr)

            hop_len = 256
            frame_len = 2048
            rms_frames = []
            for i in range(len(times)):
                st = i * hop_len
                fr = filtered_data[st : st + frame_len]
                rms_frames.append(np.sqrt(np.mean(fr ** 2)) if len(fr) > 0 else 0.0)
            rms_arr = np.array(rms_frames)

            p90 = np.percentile(rms_arr, 90) if len(rms_arr) > 0 else 0.05
            min_energy = max(0.003, float(p90 * (0.07 if trk_key == "bass" else 0.10)))
            conf_threshold = 0.48 if trk_key == "bass" else 0.52

            min_midi_p = 28 if trk_key == "bass" else (45 if trk_key == "vocals" else 36)
            max_midi_p = 56 if trk_key == "bass" else (84 if trk_key == "vocals" else 84)

            raw_pitches = np.zeros(len(f0_arr), dtype=np.int32)
            for idx, (f0, conf, nrg) in enumerate(zip(f0_arr, conf_arr, rms_arr)):
                if f0 > 0 and conf >= conf_threshold and nrg >= min_energy:
                    midi_p = int(round(69.0 + 12.0 * np.log2(f0 / 440.0)))
                    if min_midi_p <= midi_p <= max_midi_p:
                        raw_pitches[idx] = snap_to_scale(midi_p)

            smoothed = medfilt(raw_pitches, 7)
            trk_notes: List[Tuple[float, float, int, str]] = []
            curr_pitch = 0
            start_t = 0.0
            label = track_labels.get(trk_key, "Melodia")

            for t, p in zip(times, smoothed):
                if p != curr_pitch:
                    if curr_pitch > 0 and (t - start_t) >= 0.14:
                        trk_notes.append((round(start_t, 2), round(t - 0.02, 2), int(curr_pitch), label))
                    curr_pitch = p
                    start_t = t

            if curr_pitch > 0 and (times[-1] - start_t) >= 0.14:
                trk_notes.append((round(start_t, 2), round(times[-1] - 0.02, 2), int(curr_pitch), label))

            # Merge micro-gaps
            merged_trk: List[Tuple[float, float, int, str]] = []
            for n in trk_notes:
                if merged_trk and merged_trk[-1][2] == n[2] and (n[0] - merged_trk[-1][1]) <= 0.12:
                    merged_trk[-1] = (merged_trk[-1][0], n[1], n[2], n[3])
                else:
                    merged_trk.append(n)

            all_track_notes.extend(merged_trk)

        # Ordena notas por tempo inicial
        all_track_notes.sort(key=lambda x: x[0])
        return all_track_notes
    except Exception as e:
        return []


def generate_midi_file(
    chords: List[ChordItem],
    bpm: float = 120.0,
    key: str = "A",
    mode: str = "major",
    subtitle: Optional[SubtitleData] = None,
    audio_path: Optional[str] = None,
    output_path: str = "analysis.mid",
    time_signature: str = "4/4",
    midi_type: str = "all"
) -> str:
    """
    Gera um arquivo Standard MIDI File (SMF Formato 1) com faixas configuráveis:
    - midi_type="all": Faixa 0 (Metadados), Faixa 1 (Harmonia), Faixa 2 (Melodia)
    - midi_type="harmony": Faixa 0 (Metadados), Faixa 1 (Harmonia)
    - midi_type="melody": Faixa 0 (Metadados), Faixa 1 (Melodia)
    """
    ticks_per_beat = 480
    bpm = max(40.0, min(240.0, bpm))
    tempo_us = int(60_000_000 / bpm)

    # 1. Trilha 0: Metadados globais
    t0_events = bytearray()
    track_name = f"CompositorTop - {key} ({midi_type.upper()})".encode("utf-8")
    t0_events += _write_varlen(0) + b"\xFF\x03" + bytes([len(track_name)]) + track_name
    t0_events += _write_varlen(0) + b"\xFF\x51\x03" + struct.pack(">I", tempo_us)[1:]

    num, denom = 4, 4
    if "/" in time_signature:
        try:
            parts = time_signature.split("/")
            num = int(parts[0])
            denom = int(parts[1])
        except Exception:
            num, denom = 4, 4
    dd_pow = 2 if denom == 4 else (1 if denom == 2 else 3)
    t0_events += _write_varlen(0) + b"\xFF\x58\x04" + bytes([num, dd_pow, 24, 8])

    key_tuple = KEY_TO_MIDI_KEY.get(key, (0, 0 if mode.lower() == "major" else 1))
    sf_byte = key_tuple[0] if key_tuple[0] >= 0 else (256 + key_tuple[0])
    mi_byte = 0 if mode.lower() == "major" else 1
    t0_events += _write_varlen(0) + b"\xFF\x59\x02" + bytes([sf_byte, mi_byte])
    t0_events += _write_varlen(0) + b"\xFF\x2F\x00"
    t0_chunk = b"MTrk" + struct.pack(">I", len(t0_events)) + t0_events

    track_chunks = [t0_chunk]

    # 2. Trilha: Harmonia / Acordes
    if midi_type in ["all", "harmony"]:
        t1_events = bytearray()
        t1_name = "Harmonia (Acordes)".encode("utf-8")
        t1_events += _write_varlen(0) + b"\xFF\x03" + bytes([len(t1_name)]) + t1_name
        t1_events += _write_varlen(0) + bytes([0xC0, 0x00])

        current_tick_t1 = 0
        for item in chords:
            if item.normalized_chord == "N.C.":
                continue
            notes = _get_chord_midi_notes(item.normalized_chord, base_octave=4)
            if not notes:
                continue

            start_tick = int((item.start / 60.0) * bpm * ticks_per_beat)
            end_tick = int((item.end / 60.0) * bpm * ticks_per_beat)
            dur_ticks = max(120, end_tick - start_tick - 15)

            delta_start = max(0, start_tick - current_tick_t1)
            t1_events += _write_varlen(delta_start) + bytes([0x90, notes[0], 0x58])
            for n in notes[1:]:
                t1_events += _write_varlen(0) + bytes([0x90, n, 0x50])
            current_tick_t1 = start_tick

            t1_events += _write_varlen(dur_ticks) + bytes([0x80, notes[0], 0x40])
            for n in notes[1:]:
                t1_events += _write_varlen(0) + bytes([0x80, n, 0x40])
            current_tick_t1 += dur_ticks

        t1_events += _write_varlen(ticks_per_beat) + b"\xFF\x2F\x00"
        t1_chunk = b"MTrk" + struct.pack(">I", len(t1_events)) + t1_events
        track_chunks.append(t1_chunk)

    # 3. Trilha: Melodia Vocal (Rhythm-First Pitch Extraction)
    if midi_type in ["all", "melody"]:
        t2_events = bytearray()
        t2_name = "Melodia Vocal".encode("utf-8")
        t2_events += _write_varlen(0) + b"\xFF\x03" + bytes([len(t2_name)]) + t2_name
        t2_events += _write_varlen(0) + bytes([0xC1, 0x49])  # Flauta / Lead Melódico

        melody_notes: List[Tuple[float, float, int]] = []
        if audio_path and os.path.exists(audio_path):
            melody_notes = extract_audio_melody_notes(
                audio_path=audio_path,
                subtitle=subtitle,
                key=key,
                mode=mode
            )

        current_tick_t2 = 0
        for item in melody_notes:
            start_s, end_s, pitch_num = item[0], item[1], item[2]
            w_start_tick = int((start_s / 60.0) * bpm * ticks_per_beat)
            w_end_tick = int((end_s / 60.0) * bpm * ticks_per_beat)
            w_dur = max(60, w_end_tick - w_start_tick)

            delta = max(0, w_start_tick - current_tick_t2)
            t2_events += _write_varlen(delta) + bytes([0x91, int(pitch_num), 90])
            current_tick_t2 = w_start_tick
            t2_events += _write_varlen(w_dur) + bytes([0x81, int(pitch_num), 0x40])
            current_tick_t2 += w_dur

        t2_events += _write_varlen(ticks_per_beat) + b"\xFF\x2F\x00"
        t2_chunk = b"MTrk" + struct.pack(">I", len(t2_events)) + t2_events
        track_chunks.append(t2_chunk)

    num_tracks = len(track_chunks)
    header = b"MThd" + struct.pack(">IHHH", 6, 1, num_tracks, ticks_per_beat)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    with open(output_path, "wb") as f:
        f.write(header + b"".join(track_chunks))

    return output_path
