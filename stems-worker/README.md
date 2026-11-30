# Worker Local de Separação de Stems - Compositor.top

Worker autônomo e desacoplado para separação de fontes sonoras (Vocais, Bateria, Baixo e Instrumental) utilizando inteligência artificial de estúdio (**Demucs / htdemucs**).

Projetado para processar áudios pesados exclusivamente no computador local (com aceleração por GPU via Apple Silicon / MPS ou CUDA), mantendo a hospedagem compartilhada leve e atuando apenas como orquestradora da fila e armazenamento dos arquivos.

---

## 🏗️ Arquitetura

```text
USUÁRIO
   │
   ▼
INTERFACE REACT (SeparadorStems.jsx)
   │  • Envia áudio por Upload direto ou seleciona música cadastrada
   ▼
LARAVEL API (Orquestrador)
   │  • Salva o áudio original em storage/stems/{user_id}/{job_id}/original/
   │  • Cria o registro na tabela `stem_jobs` com status `pending`
   ▼
FILA DE PROCESSAMENTO
   │
   │  Worker consulta via POST /api/stems/process com X-Worker-Secret
   ▼
WORKER LOCAL (stems-worker)
   │  • Reserva a tarefa atomicamente
   │  • Baixa o áudio original
   │  • Executa o Demucs através de `separation/separator.py`
   │  • Atualiza o progresso em tempo real (heartbeat)
   │  • Gera os 4 stems: Vocals, Drums, Bass e Other (.WAV)
   │  • Cria pacote ZIP compactado com todos os stems
   │  • Envia stems e ZIP via POST /api/stems/upload
   │  • Limpa arquivos temporários locais
   │  • Finaliza tarefa via POST /api/stems/complete
   ▼
LARAVEL API
   │  • Salva os stems em storage/stems/{user_id}/{job_id}/stems/
   │  • Vincula metadados de stems à música (MusicTrack) se aplicável
   │  • Marca status como `completed`
   ▼
INTERFACE REACT
   │  • Mixer multi-stem de 4 canais sincronizados (Solo, Mute, Volume)
   │  • Download individual de cada stem (.WAV)
   │  • Download de todos os stems em arquivo único (.ZIP)
```

---

## 🚀 Como Executar o Worker

### 1. Execução Rápida (Teste de 1 ciclo - Cron)
```bash
./run-worker.sh --once
# ou
python3 worker.py --once
```

### 2. Modo Daemon (Execução Contínua em Segundo Plano)
```bash
./run-worker.sh --daemon
# ou
python3 worker.py --daemon --interval 10
```

### 3. Argumentos Disponíveis
* `--daemon` ou `-d`: Executa continuamente em loop verificando a fila.
* `--once`: Processa uma única verificação na fila e encerra.
* `--interval <segundos>`: Intervalo de polling da fila (padrão: 10s).
* `--server <url>`: URL do servidor Laravel (ex: `http://127.0.0.1:8000` ou `https://compositor.top`).
* `--secret <token>`: Segredo de autenticação configurado em `STEMS_WORKER_SECRET`.

---

## ⚙️ Configuração Automática como Serviço no macOS (LaunchAgent)

Para que o worker inicie automaticamente com o computador e reinicie em caso de falha:

```bash
# Copia o arquivo de configuração para o LaunchAgents do usuário
cp com.compositortop.stems-worker.plist ~/Library/LaunchAgents/

# Carrega o serviço
launchctl load ~/Library/LaunchAgents/com.compositortop.stems-worker.plist

# Para parar o serviço:
launchctl unload ~/Library/LaunchAgents/com.compositortop.stems-worker.plist
```

Os logs do worker em segundo plano são gravados em `/tmp/stems-worker.log`.

---

## 🧩 Desacoplamento do Modelo (`separation/separator.py`)

O módulo `separation/separator.py` encapsula toda a lógica de chamada da rede neural. Caso queira alternar para outro modelo (Spleeter, MDX-Net, etc.), basta alterar a classe `StemSeparator` sem necessidade de modificar o backend Laravel ou a interface React.
