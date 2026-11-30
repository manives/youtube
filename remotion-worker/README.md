# TopMídia Remotion Local Worker 🎬⚡

Worker autônomo em Node.js com **Remotion** e **FFmpeg** nativo para renderização distribuída de vídeos de divulgação musical do **Compositor.top**.

## 📐 Arquitetura

1. O usuário customiza e enfileira os vídeos na interface web (Preview interativo).
2. O servidor Laravel grava os jobs com status `pending` na tabela `topmidia_video_jobs`.
3. Este Worker local consulta a API remota periodicamente (via **Cron** ou modo **Daemon**).
4. O Worker renderiza o vídeo MP4 em alta definição utilizando Remotion, Chromium Headless e FFmpeg local.
5. O MP4 finalizado é enviado de volta via upload seguro para o servidor e disponibilizado instantaneamente para download na plataforma.

---

## 🚀 Como Usar

### 1. Requisitos
- **Node.js**: v18+ (testado e homologado no Node v22).
- **FFmpeg**: Instalado na máquina local.

### 2. Configuração do Ambiente
Copie o arquivo de exemplo de variáveis:
```bash
cp .env.example .env
```
Edite o `.env` com a URL do seu servidor e o segredo:
```env
SERVER_URL=https://compositor.top
TOPMIDIA_WORKER_SECRET=sua_chave_secreta_aqui
```

---

### 3. Modos de Execução

#### A. Modo Daemon (Execução Contínua em Background)
Mantém o worker rodando em loop e checando a fila a cada X segundos:
```bash
npm start
# ou
node worker.mjs --daemon
```

#### B. Modo Cron (Executa 1 vez e encerra)
Verifica se há jobs pendentes, processa e encerra imediatamente. Perfeito para agendamento no `crontab`:
```bash
node worker.mjs --once
```

**Exemplo de configuração no Crontab (`crontab -e`):**
```cron
# Executa a cada minuto na máquina local
* * * * * cd /caminho/para/compositortop/remotion-worker && /usr/local/bin/node worker.mjs --once >> /tmp/topmidia-worker.log 2>&1
```

#### C. Parâmetros de Linha de Comando (Sobrescrevem o .env)
```bash
node worker.mjs --server https://compositor.top --secret compositortop_worker_secret_2026 --daemon
```

---

### 4. Gerenciamento do Serviço no macOS (LaunchAgent)

- **Reiniciar o Worker (e limpar processos Chromium/FFmpeg pendentes):**
  ```bash
  cd remotion-worker && ./restart-service.sh
  # ou
  npm run restart
  ```

- **Ver status e processo:**
  ```bash
  cd remotion-worker && ./status-service.sh
  # ou
  npm run status
  ```

- **Acompanhar logs em tempo real:**
  ```bash
  tail -f /tmp/topmidia-worker.log
  ```

