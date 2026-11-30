#!/usr/bin/env python3
"""
Worker Local do Gerador de Cifras - Compositor.top
Conecta-se à API Laravel (local ou produção), busca tarefas de análise harmônica pendentes,
baixa o áudio, processa a detecção de tonalidade, acordes e BPM via CifraEngine,
gera partitura, texto, PDF e MIDI, faz upload dos resultados e finaliza a tarefa.

Uso:
    python3 worker.py --once                 # Processa 1 ciclo da fila e encerra
    python3 worker.py --daemon               # Executa continuamente monitorando a fila
    python3 worker.py --server http://url    # Especifica a URL ou URLs separadas por vírgula
    python3 worker.py --interval 5           # Intervalo de polling em segundos
"""

import os
import sys
import time
import shutil
import json
import argparse
import signal
from pathlib import Path
import requests

os.environ["PYTHONWARNINGS"] = "ignore"

# Configuração de caminhos e inclusão do cifra_engine no sys.path
WORKER_DIR = Path(__file__).resolve().parent
PROJECT_DIR = WORKER_DIR.parent
CIFRA_ENGINE_DIR = PROJECT_DIR / "cifra_engine"

if CIFRA_ENGINE_DIR.exists():
    sys.path.insert(0, str(CIFRA_ENGINE_DIR))
if str(WORKER_DIR) not in sys.path:
    sys.path.insert(0, str(WORKER_DIR))

# Carrega variáveis de ambiente
def load_env():
    env_vars = {}
    candidates = [
        WORKER_DIR / '.env',
        PROJECT_DIR / '.env',
    ]
    for p in candidates:
        if p.exists():
            with open(p, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith('#'):
                        continue
                    if '=' in line:
                        k, v = line.split('=', 1)
                        k = k.strip()
                        v = v.strip().strip('"').strip("'")
                        if k not in env_vars:
                            env_vars[k] = v
    return env_vars

ENV = load_env()

# CLI Arguments
parser = argparse.ArgumentParser(description="Worker Local de Geração de Cifras e Análise Harmônica")
parser.add_argument('--daemon', '-d', action='store_true', help="Executa continuamente em loop (modo daemon)")
parser.add_argument('--once', action='store_true', help="Executa uma única verificação na fila e encerra")
parser.add_argument('--server', default=ENV.get('SERVER_URL', 'http://127.0.0.1:8000,https://compositor.top'), help="URL(s) do servidor Laravel")
parser.add_argument('--secret', default=ENV.get('CIFRA_WORKER_SECRET', ENV.get('STEMS_WORKER_SECRET', 'compositortop_worker_secret_2026')), help="Segredo de autenticação do worker")
parser.add_argument('--interval', type=int, default=int(ENV.get('POLL_INTERVAL_SEC', 5)), help="Intervalo de verificação da fila em segundos")
parser.add_argument('--worker-id', default=None, help="Identificador exclusivo do worker")

args = parser.parse_args()

configured_servers = args.server or ENV.get('SERVER_URL', 'http://127.0.0.1:8000,https://compositor.top')
SERVERS = [s.strip().rstrip('/') for s in configured_servers.split(',') if s.strip()]
if not SERVERS:
    SERVERS = ['http://127.0.0.1:8000', 'https://compositor.top']

WORKER_SECRET = args.secret
POLL_INTERVAL = max(2, args.interval)
IS_DAEMON = args.daemon or (not args.once and not any(arg in sys.argv for arg in ['--once']))

hostname = (os.uname().nodename if hasattr(os, 'uname') else 'host').split('.')[0]
WORKER_ID = args.worker_id or f"worker-cifra-{hostname}-{os.getpid()}"

TEMP_BASE_DIR = WORKER_DIR / 'temp'
TEMP_BASE_DIR.mkdir(parents=True, exist_ok=True)

LOCKFILE = Path('/tmp/cifra-worker.lock')

API_HEADERS = {
    'X-Worker-Secret': WORKER_SECRET,
    'Accept': 'application/json',
    'User-Agent': f'CompositorTop-CifraWorker/{WORKER_ID}',
}

def setup_lock():
    if LOCKFILE.exists():
        try:
            pid = int(LOCKFILE.read_text().strip())
            os.kill(pid, 0)
            print(f"[Worker] Outra instância do cifra-worker já está ativa (PID {pid}). Encerrando.")
            sys.exit(0)
        except (ValueError, OSError):
            pass
    try:
        LOCKFILE.write_text(str(os.getpid()))
    except Exception:
        pass

def cleanup_lock(*_):
    try:
        if LOCKFILE.exists() and LOCKFILE.read_text().strip() == str(os.getpid()):
            LOCKFILE.unlink(missing_ok=True)
    except Exception:
        pass
    print("\n[Worker] Encerrando serviço de forma segura.")
    sys.exit(0)

signal.signal(signal.SIGINT, cleanup_lock)
signal.signal(signal.SIGTERM, cleanup_lock)

def send_heartbeat(server_url, job_id, progress, status_msg, status="processing"):
    """Envia progresso em tempo real para a API do Laravel"""
    url = f"{server_url}/api/cifra/heartbeat"
    payload = {
        'worker_id': WORKER_ID,
        'job_id': job_id,
        'progress': progress,
        'status_message': status_msg,
        'status': status
    }
    try:
        requests.post(url, headers=API_HEADERS, json=payload, timeout=10)
    except Exception as e:
        print(f"[Heartbeat] Aviso: falha ao enviar batimento para {server_url}: {e}")

def report_failure(server_url, job_id, error_message):
    """Notifica o servidor de falha irrecuperável na tarefa"""
    url = f"{server_url}/api/cifra/fail"
    try:
        requests.post(url, headers=API_HEADERS, json={'job_id': job_id, 'error': str(error_message)}, timeout=15)
    except Exception as e:
        print(f"[Fail] Erro ao reportar falha para {server_url}: {e}")

def download_file(server_url, download_url, dest_path, description="arquivo"):
    """Baixa um arquivo da API de forma segura e com suporte a streaming"""
    print(f"⬇️  Baixando {description}: {download_url}...")
    headers = {**API_HEADERS}
    r = requests.get(download_url, headers=headers, stream=True, timeout=180)
    if not r.ok:
        raise RuntimeError(f"Erro ao baixar {description} (HTTP {r.status_code}): {r.text[:200]}")
    with open(dest_path, 'wb') as f:
        for chunk in r.iter_content(chunk_size=128 * 1024):
            if chunk:
                f.write(chunk)
    size_mb = dest_path.stat().st_size / (1024 * 1024)
    print(f"✅ {description.capitalize()} baixado ({size_mb:.2f} MB): {dest_path.name}")
    return dest_path

def upload_cifra_results(server_url, job_id, outdir, result_data=None, transcription_data=None):
    """Envia todos os arquivos gerados (analysis.json, txt, md, pdf, mid) para o servidor"""
    url = f"{server_url}/api/cifra/upload"
    headers = {k: v for k, v in API_HEADERS.items() if k != 'Content-Type'}

    outdir_path = Path(outdir)
    files = {}
    open_handles = []

    file_mapping = {
        'analysis_json': 'analysis.json',
        'analysis_txt': 'analysis.txt',
        'analysis_md': 'analysis.md',
        'analysis_pdf': 'analysis.pdf',
        'analysis_mid': 'analysis.mid',
        'analysis_harmony_mid': 'analysis_harmony.mid',
        'analysis_melody_mid': 'analysis_melody.mid',
        'subtitle_json': 'subtitle.json',
    }

    try:
        for form_key, filename in file_mapping.items():
            f_path = outdir_path / filename
            if f_path.exists():
                h = open(f_path, 'rb')
                open_handles.append(h)
                files[form_key] = (filename, h, 'application/octet-stream')

        data = {
            'job_id': job_id,
            'progress': 95,
            'status_message': 'Salvando arquivos e dados da cifra no servidor...',
        }

        if result_data:
            data['result_data'] = json.dumps(result_data, ensure_ascii=False) if isinstance(result_data, dict) else result_data

        if transcription_data:
            data['transcription_data'] = json.dumps(transcription_data, ensure_ascii=False) if isinstance(transcription_data, dict) else transcription_data

        res = requests.post(url, headers=headers, data=data, files=files, timeout=180)
        if not res.ok:
            raise RuntimeError(f"Erro ao enviar arquivos da cifra para {server_url} (HTTP {res.status_code}): {res.text[:200]}")
        print(f"[Job #{job_id}] ✅ Arquivos e resultado enviados com sucesso para o servidor!")
    finally:
        for h in open_handles:
            h.close()

def complete_job(server_url, job_id):
    """Marca o job de cifra como concluído no servidor"""
    url = f"{server_url}/api/cifra/complete"
    res = requests.post(url, headers=API_HEADERS, json={'job_id': job_id}, timeout=30)
    if not res.ok:
        raise RuntimeError(f"Erro ao concluir job em {server_url} (HTTP {res.status_code}): {res.text[:200]}")
    return res.json()

def process_single_job(job, server_url):
    """Executa a análise harmônica ou harmonização de uma tarefa"""
    job_id = job['id']
    uuid = job.get('uuid', str(job_id))
    job_type = job.get('job_type', 'analyze')
    job_dir = TEMP_BASE_DIR / f"cifra_{uuid}_{int(time.time())}"
    job_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 65)
    print(f"🎸 INICIANDO PROCESSAMENTO DE CIFRA #{job_id} ({uuid})")
    print(f"• Servidor: {server_url}")
    print(f"• Tipo:     {job_type.upper()}")
    print(f"• Título:   {job.get('title')}")
    print(f"• Arquivo:  {job.get('filename')}")
    print(f"• Modo:     {job.get('mode', 'accurate')} / {job.get('display_mode', 'simple')}")
    print(f"• Tom:      {job.get('forced_key') or 'Auto'}")
    print("=" * 65)

    try:
        if job_type == 'analyze':
            # 1. Download do áudio original
            send_heartbeat(server_url, job_id, 10, "Baixando áudio original...", status="downloading")
            ext = Path(job.get('filename', 'audio.mp3')).suffix or '.mp3'
            audio_path = job_dir / f"audio{ext}"
            download_file(server_url, job['download_url'], audio_path, "áudio original")

            # 2. Download da legenda sincronizada se houver
            subtitle_path = None
            if job.get('subtitle_url'):
                sub_ext = '.json' if '.json' in job.get('subtitle_url', '') else '.srt'
                subtitle_path = job_dir / f"subtitle{sub_ext}"
                try:
                    download_file(server_url, job['subtitle_url'], subtitle_path, "legenda sincronizada")
                except Exception as ex:
                    print(f"⚠️ Aviso: Falha ao baixar legenda: {ex}. Prosseguindo sem legenda prévia.")
                    subtitle_path = None
            elif job.get('subtitle_text'):
                sub_text = job['subtitle_text'].strip()
                if '-->' in sub_text:
                    subtitle_path = job_dir / "subtitle.srt"
                else:
                    subtitle_path = job_dir / "subtitle.txt"
                subtitle_path.write_text(sub_text, encoding='utf-8')

            # 3. Execução do pipeline de Análise Harmônica (HarmonicAnalyzer)
            send_heartbeat(server_url, job_id, 25, "Iniciando motor harmônico e análise de frequências...", status="processing")

            from app.pipeline.analyzer import HarmonicAnalyzer
            from app.models.schemas import AnalysisMode, ChordDisplayMode

            analyzer = HarmonicAnalyzer()

            def on_progress(_st, pct, msg):
                mapped_pct = 25 + int(pct * 0.65)  # 25% a 90%
                print(f"[Job #{job_id}] [{mapped_pct}%] {msg}")
                send_heartbeat(server_url, job_id, mapped_pct, msg, status="processing")

            result = analyzer.process(
                audio_file_path=str(audio_path),
                subtitle_file_path_or_content=str(subtitle_path) if subtitle_path else None,
                mode=AnalysisMode(job.get('mode', 'accurate')),
                display_mode=ChordDisplayMode(job.get('display_mode', 'simple')),
                key=job.get('forced_key'),
                title=job.get('title'),
                progress_callback=on_progress
            )

            # Salva os arquivos de resultado no diretório temporário
            json_out = job_dir / "analysis.json"
            txt_out = job_dir / "analysis.txt"
            md_out = job_dir / "analysis.md"
            pdf_out = job_dir / "analysis.pdf"
            mid_out = job_dir / "analysis.mid"

            with open(json_out, "w", encoding="utf-8") as f:
                f.write(result.model_dump_json(indent=2))

            if result.chord_sheet:
                with open(txt_out, "w", encoding="utf-8") as f:
                    f.write(result.chord_sheet.raw_text)
                with open(md_out, "w", encoding="utf-8") as f:
                    f.write(result.chord_sheet.markdown_text)

                from app.music.chord_sheet import export_chord_sheet_pdf
                try:
                    export_chord_sheet_pdf(result.chord_sheet, str(pdf_out))
                except Exception as pdf_ex:
                    print(f"⚠️ Aviso ao gerar PDF: {pdf_ex}")

            from app.midi.midi_generator import generate_midi_file
            try:
                generate_midi_file(
                    chords=result.chords,
                    bpm=result.music.bpm,
                    key=result.music.key,
                    mode=result.music.mode,
                    subtitle=result.subtitle,
                    audio_path=str(audio_path),
                    output_path=str(mid_out),
                    time_signature=result.music.time_signature,
                    midi_type="all"
                )
            except Exception as midi_ex:
                print(f"⚠️ Aviso ao gerar MIDI: {midi_ex}")

            # 4. Upload dos resultados para o servidor
            send_heartbeat(server_url, job_id, 92, "Obtendo resultados e enviando cifra gerada para o servidor...", status="uploading")
            result_dict = json.loads(result.model_dump_json())
            subtitle_dict = result_dict.get('subtitle')

            upload_cifra_results(server_url, job_id, job_dir, result_data=result_dict, transcription_data=subtitle_dict)

            # 5. Conclusão da tarefa
            complete_job(server_url, job_id)
            print(f"✅ JOB #{job_id} CONCLUÍDO COM SUCESSO EM {server_url}!")

        elif job_type == 'harmonize':
            # Modo de Harmonização de melodia
            send_heartbeat(server_url, job_id, 20, "Harmonizando melodia com novas notas...", status="processing")
            from app.music.melody_harmonizer import harmonize_melody_notes

            melody_notes = job.get('melody_notes') or []
            key = job.get('forced_key', 'A')
            bpm = job.get('bpm', 120.0)

            chords = harmonize_melody_notes(melody_notes, key=key, bpm=bpm)
            # Salva analysis.json atualizado
            json_out = job_dir / "analysis.json"
            analysis_dict = {
                'music': {'key': key, 'bpm': bpm, 'mode': 'major', 'time_signature': '4/4'},
                'chords': chords,
                'melody_notes': melody_notes
            }
            json_out.write_text(json.dumps(analysis_dict, indent=2, ensure_ascii=False), encoding='utf-8')

            send_heartbeat(server_url, job_id, 90, "Enviando harmonia atualizada...", status="uploading")
            upload_cifra_results(server_url, job_id, job_dir, result_data=analysis_dict)
            complete_job(server_url, job_id)
            print(f"✅ JOB DE HARMONIZAÇÃO #{job_id} CONCLUÍDO COM SUCESSO!")

    except Exception as e:
        print(f"❌ ERRO NO PROCESSAMENTO DO JOB #{job_id}: {e}")
        report_failure(server_url, job_id, str(e))
    finally:
        try:
            if job_dir.exists():
                shutil.rmtree(job_dir, ignore_errors=True)
        except Exception:
            pass

def poll_once(server_url):
    """Faz uma única verificação na fila do servidor informado"""
    url = f"{server_url}/api/cifra/poll"
    payload = {'worker_id': WORKER_ID}
    try:
        res = requests.post(url, headers=API_HEADERS, json=payload, timeout=15)
        if res.status_code == 401:
            print(f"❌ [Auth] Erro 401: Segredo do worker inválido em {server_url}!")
            return False
        if not res.ok:
            return False

        data = res.json()
        if data.get('has_job') and data.get('job'):
            job = data['job']
            print(f"\n[Worker] 📥 Nova tarefa recebida de {server_url}: Job #{job['id']} ('{job.get('title')}')")
            process_single_job(job, server_url)
            return True
        return False
    except requests.exceptions.ConnectionError:
        return False
    except Exception as e:
        print(f"[Poll] Erro ao consultar {server_url}: {e}")
        return False

def send_analysis_heartbeat(server_url, uuid, progress, status, current_stage, status_msg, stages_completed=None, extra=None):
    """Envia batimento e progresso de etapas para o Analisador Musical"""
    url = f"{server_url}/api/music-analysis/heartbeat"
    payload = {
        'worker_id': WORKER_ID,
        'uuid': uuid,
        'progress': progress,
        'status': status,
        'current_stage': current_stage,
        'status_message': status_msg,
    }
    if stages_completed is not None:
        payload['stages_completed'] = stages_completed
    if extra and isinstance(extra, dict):
        payload.update(extra)
    try:
        requests.post(url, headers=API_HEADERS, json=payload, timeout=10)
    except Exception as e:
        print(f"[Analysis Heartbeat] Falha ao enviar batimento para {server_url}: {e}")

def fail_analysis_job(server_url, uuid, error, current_stage="Erro"):
    url = f"{server_url}/api/music-analysis/fail"
    try:
        requests.post(url, headers=API_HEADERS, json={'uuid': uuid, 'error': str(error), 'current_stage': current_stage}, timeout=15)
    except Exception as e:
        print(f"[Analysis Fail] Falha ao reportar erro para {server_url}: {e}")

def download_media_from_url(url, target_dir):
    """
    Baixa áudio a partir de um link do YouTube ou qualquer URL web de mídia.
    Usa yt-dlp com estratégias anti-bloqueio (Android/iOS/Web player clients) para evitar HTTP 403 Forbidden.
    """
    import urllib.parse
    target_dir = Path(target_dir)
    target_dir.mkdir(parents=True, exist_ok=True)
    out_audio = target_dir / "original.mp3"
    extracted_title = None

    # Se a URL for do YouTube com parâmetros extras de playlist, limpa para focar no vídeo individual
    clean_url = url
    try:
        parsed = urllib.parse.urlparse(url)
        if 'youtube.com' in parsed.netloc or 'youtu.be' in parsed.netloc:
            qs = urllib.parse.parse_qs(parsed.query)
            if 'v' in qs:
                clean_url = f"https://www.youtube.com/watch?v={qs['v'][0]}"
    except Exception:
        clean_url = url

    # Se for link direto para arquivo de áudio
    is_direct_audio = any(clean_url.lower().split('?')[0].endswith(ext) for ext in ['.mp3', '.wav', '.flac', '.ogg', '.m4a', '.aac'])
    
    if is_direct_audio:
        try:
            print(f"⬇️  Baixando áudio direto da URL: {clean_url}...")
            r = requests.get(clean_url, stream=True, timeout=120, headers={'User-Agent': 'Mozilla/5.0'})
            if r.ok:
                with open(out_audio, 'wb') as f:
                    for chunk in r.iter_content(chunk_size=128 * 1024):
                        if chunk:
                            f.write(chunk)
                extracted_title = Path(clean_url.split('?')[0]).stem
                print(f"✅ Áudio baixado diretamente da URL ({out_audio.stat().st_size / (1024*1024):.2f} MB): {out_audio.name}")
                return out_audio, extracted_title
        except Exception as e:
            print(f"⚠️ Falha no download direto, tentando yt-dlp: {e}")

    # Usa yt-dlp com estratégias progressivas contra 403 Forbidden
    print(f"🎥 Extraindo áudio via yt-dlp a partir de: {clean_url}...")
    import yt_dlp

    strategies = [
        # Estratégia 1: Clientes móveis (Android/iOS/Web) com m4a/bestaudio (alta taxa de sucesso contra 403)
        {
            'format': 'bestaudio[ext=m4a]/bestaudio/best',
            'extractor_args': {
                'youtube': {
                    'player_client': ['android', 'ios', 'web'],
                }
            },
        },
        # Estratégia 2: Clientes iOS e Android padrão
        {
            'format': 'bestaudio/best',
            'extractor_args': {
                'youtube': {
                    'player_client': ['ios', 'android'],
                }
            },
        },
        # Estratégia 3: Formato 18/best (vídeo leve compatível com áudio integrado)
        {
            'format': '18/best',
            'extractor_args': {
                'youtube': {
                    'player_client': ['android', 'web'],
                }
            },
        },
    ]

    last_error = None
    for idx, strat in enumerate(strategies, 1):
        try:
            print(f"🔄 Tentativa de extração yt-dlp (estratégia {idx}/{len(strategies)})...")
            ydl_opts = {
                'format': strat['format'],
                'outtmpl': str(target_dir / '%(id)s.%(ext)s'),
                'postprocessors': [{
                    'key': 'FFmpegExtractAudio',
                    'preferredcodec': 'mp3',
                    'preferredquality': '192',
                }],
                'quiet': False,
                'no_warnings': True,
                'noplaylist': True,
                'nocheckcertificate': True,
                'prefer_ffmpeg': True,
                'retries': 5,
                'fragment_retries': 5,
                'socket_timeout': 30,
            }
            if 'extractor_args' in strat:
                ydl_opts['extractor_args'] = strat['extractor_args']

            ffmpeg_bin = shutil.which('ffmpeg') or '/usr/local/bin/ffmpeg'
            if Path(ffmpeg_bin).exists():
                ydl_opts['ffmpeg_location'] = str(Path(ffmpeg_bin).parent)

            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(clean_url, download=True)
                extracted_title = info.get('title')
                vid_id = info.get('id', 'audio')
                
                expected_mp3 = target_dir / f"{vid_id}.mp3"
                if expected_mp3.exists():
                    if expected_mp3 != out_audio:
                        shutil.move(expected_mp3, out_audio)
                else:
                    candidates = list(target_dir.glob("*.mp3"))
                    if candidates:
                        shutil.move(candidates[0], out_audio)
                    else:
                        raise RuntimeError("yt-dlp não gerou o arquivo de áudio MP3 esperado.")

            size_mb = out_audio.stat().st_size / (1024 * 1024)
            print(f"✅ Áudio extraído com sucesso pelo yt-dlp: '{extracted_title}' ({size_mb:.2f} MB)")
            return out_audio, extracted_title

        except Exception as err:
            last_error = err
            print(f"⚠️ Falha na estratégia {idx}: {err}")

    raise RuntimeError(f"Não foi possível extrair o áudio da URL após {len(strategies)} tentativas: {last_error}")

def process_music_analysis_job(job, server_url):
    uuid = job['uuid']
    job_id = job.get('id', uuid)
    title = job.get('title', 'Música')
    source_url = job.get('source_url')
    source_type = job.get('source_type', 'upload')
    reused_data = job.get('reused_data') or {}
    job_dir = TEMP_BASE_DIR / f"analysis_{uuid}_{int(time.time())}"
    job_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 65)
    print(f"🧠 INICIANDO ANÁLISE MUSICAL IA #{job_id} ({uuid})")
    print(f"• Servidor: {server_url}")
    print(f"• Título:   {title}")
    if source_url:
        print(f"• Origem:   {source_type.upper()} ({source_url})")
    if reused_data:
        print(f"• Reuso:    Cifra={bool(reused_data.get('cifra'))}, Stems={bool(reused_data.get('stems'))}")
    print("=" * 65)

    stages_done = []

    try:
        from modules.audio_analyzer import AudioAnalyzer
        from modules.harmonic_analyzer import HarmonicAnalyzer
        from modules.rhythm_analyzer import RhythmAnalyzer
        from modules.stem_processor import StemProcessor
        from modules.instrument_detector import InstrumentDetector
        from modules.structure_detector import StructureDetector
        from modules.production_analyzer import ProductionAnalyzer
        from modules.mix_analyzer import MixAnalyzer
        from modules.profile_builder import MusicProfileBuilder

        # 1. Download do áudio original ou extração de URL / YouTube
        audio_path = None

        # Se o servidor já disponibiliza o áudio diretamente (ex: reanálise de áudio existente), baixa diretamente
        if job.get('audio_url'):
            send_analysis_heartbeat(server_url, uuid, 8, "downloading", "Preparação", "Baixando áudio original do servidor...", stages_done)
            ext = Path(job.get('original_filename', 'audio.mp3')).suffix or '.mp3'
            audio_path = job_dir / f"original{ext}"
            download_url = job['audio_url']
            try:
                download_file(server_url, download_url, audio_path, "áudio original para análise")
            except Exception as dl_err:
                print(f"⚠️ Aviso: Falha ao baixar de audio_url ({dl_err}), tentando origem alternativa...")
                audio_path = None

        if not audio_path or not audio_path.exists():
            if source_url:
                send_analysis_heartbeat(server_url, uuid, 5, "downloading", "Download de Áudio", f"Obtendo áudio de {source_type.upper()}...", stages_done)
                audio_path, extracted_title = download_media_from_url(source_url, job_dir)
                if extracted_title and (title in ['Música', 'Áudio do YouTube', 'Música da Web'] or not title):
                    title = extracted_title
                    send_analysis_heartbeat(
                        server_url, uuid, 12, "downloading", "Preparação",
                        f"Áudio baixado: '{title}'", stages_done,
                        extra={'title': title, 'original_filename': audio_path.name}
                    )
                else:
                    send_analysis_heartbeat(server_url, uuid, 12, "downloading", "Preparação", "Áudio baixado com sucesso!", stages_done)
            else:
                send_analysis_heartbeat(server_url, uuid, 10, "downloading", "Preparação", "Baixando áudio original...", stages_done)
                ext = Path(job.get('original_filename', 'audio.mp3')).suffix or '.mp3'
                audio_path = job_dir / f"original{ext}"
                download_url = f"{server_url}/api/music-analysis/download-original/{uuid}"
                download_file(server_url, download_url, audio_path, "áudio original para análise")

        stages_done.append("preparacao")

        # 2. Análise de Áudio & Dinâmica (RMS, LUFS, centroid, stereo width)
        send_analysis_heartbeat(server_url, uuid, 25, "analyzing_audio", "Análise de Áudio", "Processando dinâmica, RMS, LUFS e imagem estéreo...", stages_done)
        audio_analyzer = AudioAnalyzer(str(audio_path))
        audio_features = audio_analyzer.analyze()
        stages_done.append("audio")

        # 3. Análise Harmônica (Reuso de CifraJob ou Chroma DSP)
        send_analysis_heartbeat(server_url, uuid, 40, "analyzing_harmony", "Análise Harmônica", "Identificando tonalidade, campo harmônico e acordes...", stages_done)
        harmonic_analyzer = HarmonicAnalyzer(str(audio_path), reused_cifra=reused_data.get('cifra'))
        harmonic_features = harmonic_analyzer.analyze()
        stages_done.append("harmonia")

        # 4. Análise Rítmica (BPM, métrica, kick, snare, subdivisões)
        send_analysis_heartbeat(server_url, uuid, 55, "analyzing_rhythm", "Análise Rítmica", "Calculando BPM, métrica, groove e subdivisão...", stages_done)
        rhythm_analyzer = RhythmAnalyzer(str(audio_path), reused_cifra=reused_data.get('cifra'))
        rhythm_features = rhythm_analyzer.analyze()
        stages_done.append("ritmo")

        # 5. Stems (Reuso ou Demucs local)
        send_analysis_heartbeat(server_url, uuid, 68, "analyzing_stems", "Processamento de Stems", "Processando faixas isoladas (Vocais, Bateria, Baixo, Outros)...", stages_done)
        stem_processor = StemProcessor(str(audio_path), reused_data=reused_data, reused_stem_job=reused_data.get('stems'), work_dir=job_dir)
        stems_dict = stem_processor.process()
        stages_done.append("stems")

        # 6. Detecção de Instrumentos
        send_analysis_heartbeat(server_url, uuid, 78, "analyzing_instruments", "Detecção de Instrumentos", "Identificando instrumentos presentes, timbres e técnicas...", stages_done)
        instrument_detector = InstrumentDetector(
            audio_path=str(audio_path),
            technical_data=audio_features,
            harmonic_data=harmonic_features,
            stems_dict=stems_dict
        )
        instrument_features = instrument_detector.detect()
        stages_done.append("instrumentos")

        # 7. Estrutura e Seções
        send_analysis_heartbeat(server_url, uuid, 85, "analyzing_structure", "Estrutura Musical", "Mapeando seções estruturais (Intro, Verso, Refrão, etc)...", stages_done)
        structure_detector = StructureDetector(
            audio_path=str(audio_path),
            duration=audio_features.get('duration', 0.0),
            audio_features=audio_features,
            harmonic_features=harmonic_features
        )
        structure_features = structure_detector.detect()
        stages_done.append("estrutura")

        # 8. Produção e Mixagem
        send_analysis_heartbeat(server_url, uuid, 90, "analyzing_production", "Produção & Mixagem", "Avaliando ambiência espacial, compressão e balanço tonal...", stages_done)
        prod_analyzer = ProductionAnalyzer(
            technical_data=audio_features,
            stems_dict=stems_dict,
            audio_path=str(audio_path)
        )
        production_features = prod_analyzer.analyze()
        mix_analyzer = MixAnalyzer(
            audio_path=str(audio_path),
            technical_data=audio_features,
            stems_dict=stems_dict
        )
        mix_features = mix_analyzer.analyze()
        stages_done.append("producao")

        # 9. Montagem do Perfil Musical Estruturado v1.0
        send_analysis_heartbeat(server_url, uuid, 94, "building_profile", "Montagem do Perfil", "Consolidando dados técnicos do Perfil Musical v1.0...", stages_done)
        builder = MusicProfileBuilder(
            song_title=title,
            audio_path=str(audio_path),
            audio_features=audio_features,
            harmonic_features=harmonic_features,
            rhythm_features=rhythm_features,
            stems_dict=stems_dict,
            instrument_features=instrument_features,
            structure_features=structure_features,
            production_features=production_features,
            mix_features=mix_features,
            reused_data=reused_data
        )
        profile_data = builder.build()

        profile_json_file = job_dir / "features_profile.json"
        with open(profile_json_file, "w", encoding="utf-8") as f:
            json.dump(profile_data, f, indent=2, ensure_ascii=False)

        # 10. Envia artefato para o servidor e finaliza
        send_analysis_heartbeat(server_url, uuid, 96, "uploading", "Finalização", "Enviando perfil para síntese de IA e geração de prompts...", stages_done)
        
        upload_url = f"{server_url}/api/music-analysis/upload"
        headers_no_ct = {k: v for k, v in API_HEADERS.items() if k != 'Content-Type'}
        
        open_handles = []
        upload_files = {}
        try:
            h_json = open(profile_json_file, 'rb')
            open_handles.append(h_json)
            upload_files['profile_json'] = ('features_profile.json', h_json, 'application/json')

            if source_url and audio_path and audio_path.exists():
                h_audio = open(audio_path, 'rb')
                open_handles.append(h_audio)
                upload_files['audio_file'] = (audio_path.name, h_audio, 'audio/mpeg')

            res_upload = requests.post(upload_url, headers=headers_no_ct, data={'uuid': uuid, 'filename': audio_path.name}, files=upload_files, timeout=180)
            if not res_upload.ok:
                print(f"[Upload Warning] Falha ao enviar profile_json/audio_file: {res_upload.text[:200]}")
        finally:
            for h in open_handles:
                h.close()

        # Chama complete informando o título final
        complete_url = f"{server_url}/api/music-analysis/complete"
        res_comp = requests.post(complete_url, headers=API_HEADERS, json={'uuid': uuid, 'profile': profile_data, 'title': title}, timeout=180)
        if not res_comp.ok:
            raise RuntimeError(f"Erro ao finalizar análise no servidor (HTTP {res_comp.status_code}): {res_comp.text[:200]}")

        stages_done.append("sintese_ia")
        print(f"✅ ANÁLISE MUSICAL IA #{job_id} ({uuid}) CONCLUÍDA COM SUCESSO EM {server_url}!")

    except Exception as e:
        print(f"❌ ERRO NA ANÁLISE MUSICAL #{uuid}: {e}")
        fail_analysis_job(server_url, uuid, str(e), current_stage="Falha no processamento")
    finally:
        try:
            if job_dir.exists():
                shutil.rmtree(job_dir, ignore_errors=True)
        except Exception:
            pass

def poll_analysis_once(server_url):
    """Faz uma única verificação na fila do Analisador Musical no servidor informado"""
    url = f"{server_url}/api/music-analysis/poll"
    payload = {'worker_id': WORKER_ID}
    try:
        res = requests.post(url, headers=API_HEADERS, json=payload, timeout=15)
        if res.status_code == 401:
            return False
        if not res.ok:
            return False

        data = res.json()
        if data.get('has_job') and data.get('job'):
            job = data['job']
            print(f"\n[Worker] 🧠 Nova tarefa de ANÁLISE MUSICAL recebida de {server_url}: Job #{job['id']} ('{job.get('title')}')")
            process_music_analysis_job(job, server_url)
            return True
        return False
    except requests.exceptions.ConnectionError:
        return False
    except Exception as e:
        print(f"[Poll Analysis] Erro ao consultar {server_url}: {e}")
        return False

def main():
    setup_lock()
    print("=" * 65)
    print("🎸 WORKER UNIFICADO (CIFRAS + ANÁLISE MUSICAL IA) INICIADO")
    print(f"• ID:         {WORKER_ID}")
    print(f"• Servidores: {', '.join(SERVERS)}")
    print(f"• Intervalo:  {POLL_INTERVAL}s")
    print(f"• Modo:       {'Daemon Contínuo' if IS_DAEMON else 'Ciclo Único (--once)'}")
    print("=" * 65)

    try:
        while True:
            processed_any = False
            for s in SERVERS:
                try:
                    if poll_once(s):
                        processed_any = True
                    if poll_analysis_once(s):
                        processed_any = True
                except Exception as e:
                    print(f"[Worker] Erro no ciclo de {s}: {e}")

            if not IS_DAEMON:
                print("[Worker] Modo ciclo único finalizado.")
                break

            time.sleep(1 if processed_any else POLL_INTERVAL)

    except KeyboardInterrupt:
        cleanup_lock()

if __name__ == '__main__':
    main()
