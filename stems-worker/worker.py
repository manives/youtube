#!/usr/bin/env python3
"""
Worker Local de Separação de Stems - Compositor.top
Conecta-se à API Laravel (local ou produção), busca tarefas de separação de áudio pendentes na fila,
baixa o arquivo, processa com o modelo de IA (Demucs) de forma desacoplada,
faz upload dos stems e do arquivo ZIP compactado e finaliza a tarefa.

Uso:
    python3 worker.py --once                 # Processa 1 ciclo da fila e encerra
    python3 worker.py --daemon               # Executa continuamente monitorando a fila
    python3 worker.py --server http://url    # Especifica a URL ou URLs separadas por vírgula
    python3 worker.py --interval 10          # Intervalo de polling em segundos
"""

import os
import sys
import time
import shutil
import zipfile
import argparse
import tempfile
from pathlib import Path
import requests

os.environ["PYTHONWARNINGS"] = "ignore"

# Adiciona o diretório do worker ao sys.path para importação de módulos internos
WORKER_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(WORKER_DIR))

from separation.separator import StemSeparator

# Carrega variáveis de ambiente de .env local ou da raiz do projeto
def load_env():
    env_vars = {}
    candidates = [
        WORKER_DIR / '.env',
        WORKER_DIR.parent / '.env',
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

# Configuração de argumentos CLI
parser = argparse.ArgumentParser(description="Worker Local de Separação de Stems de Áudio")
parser.add_argument('--daemon', '-d', action='store_true', help="Executa continuamente em loop (modo daemon)")
parser.add_argument('--once', action='store_true', help="Executa uma única verificação na fila e encerra")
parser.add_argument('--server', default=ENV.get('SERVER_URL', 'http://127.0.0.1:8000,https://compositor.top'), help="URL(s) do servidor Laravel separadas por vírgula")
parser.add_argument('--secret', default=ENV.get('STEMS_WORKER_SECRET', ENV.get('TOPMIDIA_WORKER_SECRET', 'compositortop_worker_secret_2026')), help="Segredo de autenticação do worker")
parser.add_argument('--interval', type=int, default=int(ENV.get('POLL_INTERVAL_SEC', 10)), help="Intervalo de verificação da fila em segundos")
parser.add_argument('--worker-id', default=None, help="Identificador do worker")

args = parser.parse_args()

# Suporta múltiplos servidores (ex: desenvolvimento local e produção)
configured_servers = args.server or ENV.get('SERVER_URL', 'http://127.0.0.1:8000,https://compositor.top')
SERVERS = [s.strip().rstrip('/') for s in configured_servers.split(',') if s.strip()]
if not SERVERS:
    SERVERS = ['http://127.0.0.1:8000', 'https://compositor.top']

WORKER_SECRET = args.secret
POLL_INTERVAL = max(3, args.interval)
IS_DAEMON = args.daemon or (not args.once and not any(arg in sys.argv for arg in ['--once']))

# Identificador exclusivo do worker
hostname = (os.uname().nodename if hasattr(os, 'uname') else 'host').split('.')[0]
WORKER_ID = args.worker_id or f"worker-stems-{hostname}-{os.getpid()}"

TEMP_BASE_DIR = WORKER_DIR / 'temp'
TEMP_BASE_DIR.mkdir(parents=True, exist_ok=True)

LOCKFILE = Path('/tmp/stems-worker.lock')

# Controle de instância única
def setup_lock():
    if LOCKFILE.exists():
        try:
            pid = int(LOCKFILE.read_text().strip())
            os.kill(pid, 0)
            print(f"[Worker] Outra instância do worker já está ativa (PID {pid}). Encerrando.")
            sys.exit(0)
        except (ValueError, OSError):
            pass
    try:
        LOCKFILE.write_text(str(os.getpid()))
    except Exception:
        pass

def cleanup_lock():
    try:
        if LOCKFILE.exists() and LOCKFILE.read_text().strip() == str(os.getpid()):
            LOCKFILE.unlink()
    except Exception:
        pass

import atexit
atexit.register(cleanup_lock)

# Cabeçalhos padrão para requisições à API
API_HEADERS = {
    'Accept': 'application/json',
    'X-Worker-Secret': WORKER_SECRET,
    'User-Agent': f'CompositorTopStemsWorker/1.0 ({WORKER_ID})'
}

def poll_for_job(server_url):
    """Consulta o servidor se há tarefas pendentes na fila"""
    url = f"{server_url}/api/stems/process"
    try:
        res = requests.post(url, headers=API_HEADERS, json={'worker_id': WORKER_ID}, timeout=10)
        if res.status_code == 401:
            print(f"[Poll] ERRO: Segredo de autenticação inválido em {server_url} (HTTP 401).")
            return None
        if not res.ok:
            return None
        data = res.json()
        if data.get('success') and data.get('has_job') and data.get('job'):
            return data['job']
        return None
    except Exception:
        # Servidor inacessível (ex: local server fechado temporariamente)
        return None

def send_heartbeat(server_url, job_id, progress, status_message, status="processing"):
    """Envia o batimento cardíaco e atualização de progresso para a API"""
    url = f"{server_url}/api/stems/heartbeat"
    try:
        requests.post(url, headers=API_HEADERS, json={
            'worker_id': WORKER_ID,
            'job_id': job_id,
            'progress': progress,
            'status_message': status_message,
            'status': status
        }, timeout=15)
    except Exception as e:
        print(f"[Heartbeat] Aviso: Falha ao enviar batimento para {server_url}: {e}")

def report_failure(server_url, job_id, error_message):
    """Notifica o servidor que o processamento do job falhou"""
    url = f"{server_url}/api/stems/fail"
    try:
        requests.post(url, headers=API_HEADERS, json={
            'worker_id': WORKER_ID,
            'job_id': job_id,
            'error': str(error_message)
        }, timeout=20)
    except Exception as e:
        print(f"[Fail] Erro ao reportar falha para {server_url}: {e}")

def download_audio(server_url, job, destination_path):
    """Baixa o arquivo de áudio original para o disco local"""
    raw_urls = [
        job.get('download_url'),
        job.get('public_download_url'),
    ]

    download_urls = []
    for u in filter(None, raw_urls):
        if u.startswith('http://') or u.startswith('https://'):
            download_urls.append(u)
        else:
            download_urls.append(f"{server_url}/{u.lstrip('/')}")
    
    # Endpoint seguro por UUID
    if job.get('uuid'):
        download_urls.append(f"{server_url}/api/stems/download-original/{job['uuid']}")

    for url in download_urls:
        try:
            print(f"[Job #{job['id']}] Baixando áudio original de: {url}")
            res = requests.get(url, headers=API_HEADERS, stream=True, timeout=120)
            if res.ok:
                with open(destination_path, 'wb') as f:
                    for chunk in res.iter_content(chunk_size=65536):
                        if chunk:
                            f.write(chunk)
                if destination_path.exists() and destination_path.stat().st_size > 0:
                    print(f"[Job #{job['id']}] Áudio baixado ({destination_path.stat().st_size / (1024*1024):.2f} MB).")
                    return True
        except Exception as e:
            print(f"[Job #{job['id']}] Falha ao baixar de {url}: {e}")

    raise RuntimeError(f"Não foi possível baixar o áudio original para o Job #{job['id']}.")

def create_zip_archive(stems_dict, base_name, zip_output_path):
    """Cria um pacote ZIP contendo todos os stems com nomes amigáveis"""
    with zipfile.ZipFile(zip_output_path, 'w', compression=zipfile.ZIP_DEFLATED) as zipf:
        for stem_name, stem_path in stems_dict.items():
            path_obj = Path(stem_path)
            if path_obj.exists():
                ext = path_obj.suffix.lstrip('.') or 'wav'
                archive_name = f"{base_name}_{stem_name}.{ext}"
                zipf.write(path_obj, arcname=archive_name)
    return zip_output_path

def upload_stems(server_url, job_id, stems_dict, zip_path):
    """Envia os stems separados e o arquivo ZIP para a API do Laravel individualmente com progresso"""
    url = f"{server_url}/api/stems/upload"
    headers = {k: v for k, v in API_HEADERS.items() if k != 'Content-Type'}

    stem_items = [(k, v) for k, v in stems_dict.items() if Path(v).exists()]
    total_items = len(stem_items) + (1 if zip_path and Path(zip_path).exists() else 0)
    current_item = 0

    stem_labels = {
        'vocals': 'Voz / Vocal',
        'drums': 'Bateria / Percussão',
        'bass': 'Baixo',
        'other': 'Harmonia / Outros'
    }

    # 1. Enviar cada stem individualmente
    for stem_name, stem_path in stem_items:
        current_item += 1
        path_obj = Path(stem_path)
        size_mb = path_obj.stat().st_size / (1024 * 1024)
        label = stem_labels.get(stem_name, stem_name.capitalize())
        progress_pct = 87 + int((current_item / max(total_items, 1)) * 10)  # 88% a 97%
        status_msg = f"Obtendo stem: {label} ({size_mb:.1f} MB)..."

        print(f"[Job #{job_id}] [{current_item}/{total_items}] Obtendo stem '{stem_name}' ({size_mb:.2f} MB)...")
        send_heartbeat(server_url, job_id, progress_pct, status_msg, status="uploading")

        uploaded = False
        last_error = None
        for attempt in range(1, 4):
            try:
                with open(stem_path, 'rb') as f:
                    files = {'file': (path_obj.name, f, 'audio/wav')}
                    data = {
                        'job_id': job_id,
                        'stem_name': stem_name,
                        'progress': progress_pct,
                        'status_message': status_msg
                    }
                    res = requests.post(url, headers=headers, data=data, files=files, timeout=180)
                    if res.ok:
                        uploaded = True
                        print(f"[Job #{job_id}] ✅ Stem '{stem_name}' enviado com sucesso!")
                        break
                    else:
                        last_error = f"HTTP {res.status_code}: {res.text[:150]}"
            except Exception as e:
                last_error = str(e)

            print(f"[Job #{job_id}] ⚠️ Falha na tentativa {attempt}/3 para '{stem_name}': {last_error}. Tentando novamente...")
            time.sleep(2)

        if not uploaded:
            raise RuntimeError(f"Falha ao enviar o stem '{stem_name}' para o servidor: {last_error}")

    # 2. Enviar arquivo ZIP compactado (se existir)
    if zip_path and Path(zip_path).exists():
        current_item += 1
        zip_obj = Path(zip_path)
        zip_size_mb = zip_obj.stat().st_size / (1024 * 1024)
        status_msg = f"Obtendo pacote completo ZIP ({zip_size_mb:.1f} MB)..."

        print(f"[Job #{job_id}] [{current_item}/{total_items}] Obtendo pacote ZIP ({zip_size_mb:.2f} MB)...")
        send_heartbeat(server_url, job_id, 98, status_msg, status="uploading")

        uploaded_zip = False
        last_zip_error = None
        for attempt in range(1, 4):
            try:
                with open(zip_path, 'rb') as zf:
                    files = {'zip': (zip_obj.name, zf, 'application/zip')}
                    data = {
                        'job_id': job_id,
                        'progress': 98,
                        'status_message': status_msg
                    }
                    res = requests.post(url, headers=headers, data=data, files=files, timeout=240)
                    if res.ok:
                        uploaded_zip = True
                        print(f"[Job #{job_id}] ✅ Pacote ZIP enviado com sucesso!")
                        break
                    else:
                        last_zip_error = f"HTTP {res.status_code}: {res.text[:150]}"
            except Exception as e:
                last_zip_error = str(e)

            print(f"[Job #{job_id}] ⚠️ Falha na tentativa {attempt}/3 para o ZIP: {last_zip_error}. Tentando novamente...")
            time.sleep(3)

        if not uploaded_zip:
            print(f"[Job #{job_id}] ⚠️ Aviso: Não foi possível enviar o ZIP ({last_zip_error}). O servidor irá compilar o ZIP automaticamente.")

def complete_job(server_url, job_id):
    """Marca o job como concluído na API do Laravel"""
    url = f"{server_url}/api/stems/complete"
    res = requests.post(url, headers=API_HEADERS, json={'job_id': job_id}, timeout=30)
    if not res.ok:
        raise RuntimeError(f"Erro ao concluir job em {server_url} (HTTP {res.status_code}): {res.text[:200]}")
    return res.json()

def process_single_job(job, server_url):
    """Processa um ciclo completo de separação de stems para uma tarefa"""
    job_id = job['id']
    job_dir = TEMP_BASE_DIR / f"job_{job_id}_{int(time.time())}"
    job_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 65)
    print(f"🚀 INICIANDO PROCESSAMENTO DO JOB #{job_id} ({server_url})")
    print(f"• Arquivo:  {job.get('filename')}")
    print(f"• Modelo:   {job.get('model', 'htdemucs')}")
    print(f"• Pasta:    {job_dir}")
    print("=" * 65)

    try:
        # 1. Download
        send_heartbeat(server_url, job_id, 10, "Baixando áudio original...", status="downloading")
        ext = Path(job.get('filename', 'audio.mp3')).suffix or '.mp3'
        original_audio_path = job_dir / f"input{ext}"
        download_audio(server_url, job, original_audio_path)

        # 2. Separação de Stems via StemSeparator desacoplado
        send_heartbeat(server_url, job_id, 20, "Iniciando algoritmo de separação de stems...", status="processing")
        separator = StemSeparator()
        print(f"[Job #{job_id}] Dispositivo de processamento: {separator.device.upper()}")

        def on_separator_progress(progress_pct, msg):
            print(f"[Job #{job_id}] [{progress_pct}%] {msg}")
            send_heartbeat(server_url, job_id, progress_pct, msg, status="processing")

        stems_output_dir = job_dir / "stems"
        stems = separator.separate(
            input_audio_path=str(original_audio_path),
            output_directory=str(stems_output_dir),
            model=job.get('model', 'htdemucs'),
            progress_callback=on_separator_progress
        )

        # 3. Compactação em ZIP
        send_heartbeat(server_url, job_id, 86, "Criando pacote compactado (ZIP) com todos os stems...", status="processing")
        base_name = Path(job.get('filename', 'musica')).stem
        zip_path = job_dir / f"{base_name}_stems.zip"
        create_zip_archive(stems, base_name, zip_path)
        print(f"[Job #{job_id}] Arquivo ZIP criado: {zip_path.name} ({zip_path.stat().st_size / (1024*1024):.2f} MB)")

        # 4. Upload dos stems e do ZIP
        send_heartbeat(server_url, job_id, 90, "Obtendo stems separados...", status="uploading")
        upload_stems(server_url, job_id, stems, zip_path)

        # 5. Conclusão do Job
        complete_job(server_url, job_id)
        print(f"✅ JOB #{job_id} FINALIZADO COM SUCESSO EM {server_url}!")
        print("=" * 65)

    except Exception as e:
        print(f"❌ ERRO NO PROCESSAMENTO DO JOB #{job_id}: {e}")
        report_failure(server_url, job_id, str(e))
    finally:
        # 6. Limpeza completa dos arquivos temporários locais
        try:
            if job_dir.exists():
                shutil.rmtree(job_dir, ignore_errors=True)
                print(f"[Job #{job_id}] Arquivos temporários locais removidos com sucesso.")
        except Exception:
            pass

def main():
    setup_lock()

    print("=" * 65)
    print("   🎧 COMPOSITOR.TOP - WORKER LOCAL DE STEMS (IA DEMUCS)")
    print("=" * 65)
    print(f"• Servidores: {', '.join(SERVERS)}")
    print(f"• Worker ID:  {WORKER_ID}")
    print(f"• Modo:       {'DAEMON (Contínuo)' if IS_DAEMON else 'ONCE (Uma execução)'}")
    print(f"• Intervalo:  {POLL_INTERVAL} segundos")
    print(f"• Temp Dir:   {TEMP_BASE_DIR}")
    print("=" * 65)

    try:
        while True:
            job_found = False
            for s_url in SERVERS:
                job = poll_for_job(s_url)
                if job:
                    process_single_job(job, s_url)
                    job_found = True
                    break

            if not job_found:
                if not IS_DAEMON:
                    print("[Worker] Nenhuma tarefa pendente. Finalizando modo --once.")
                    break
                time.sleep(POLL_INTERVAL)
    except KeyboardInterrupt:
        print("\n[Worker] Interrompido pelo usuário. Encerrando com segurança.")
    finally:
        cleanup_lock()

if __name__ == '__main__':
    main()
