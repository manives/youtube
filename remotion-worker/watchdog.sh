#!/bin/bash
# ==============================================================================
# TopMídia Remotion Worker Watchdog (Monitor de S.O. contra Inatividade)
#
# Monitora continuamente o processo do worker de renderização Remotion no macOS.
# Se o processo cair, morrer ou ficar congelado/inativo (sem atualizar heartbeat
# há mais de 90 segundos), o watchdog mata os processos órfãos e reinicia o worker.
# ==============================================================================

set -u

PROJECT_DIR="/Users/manoelcarvalho/sesab/compositortop"
WORKER_DIR="$PROJECT_DIR/remotion-worker"
WATCHDOG_LOG="/tmp/topmidia-worker-watchdog.log"
LOGFILE="/tmp/topmidia-worker-local.log"
MAX_STALLED_SEC=90

# Rotacionar log do watchdog se ultrapassar 2MB
if [ -f "$WATCHDOG_LOG" ]; then
    LOG_SIZE=$(stat -f %z "$WATCHDOG_LOG" 2>/dev/null || echo 0)
    if [ "$LOG_SIZE" -gt 2097152 ]; then
        tail -n 500 "$WATCHDOG_LOG" > "${WATCHDOG_LOG}.tmp" && mv "${WATCHDOG_LOG}.tmp" "$WATCHDOG_LOG"
    fi
fi

log() {
    local now
    now=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$now] $1" >> "$WATCHDOG_LOG"
}

# 1. Localizar binário do Node.js
NODE_BIN="/usr/local/opt/node@22/bin/node"
if [ ! -x "$NODE_BIN" ]; then
    NODE_BIN="$(which node || echo 'node')"
fi

# 2. Descobrir URL do servidor a ser monitorado
SERVER_URL=""
for arg in "$@"; do
    if [ "$arg" == "--server" ]; then
        shift
        SERVER_URL="${1:-}"
        break
    fi
done

if [ -z "$SERVER_URL" ]; then
    # Prioriza APP_URL do .env da aplicação local
    if [ -f "$PROJECT_DIR/.env" ]; then
        SERVER_URL=$(grep -E '^APP_URL=' "$PROJECT_DIR/.env" | head -n 1 | cut -d '=' -f2- | tr -d '"' | tr -d "'" | tr -d '[:space:]')
    fi
fi

if [ -z "$SERVER_URL" ]; then
    if [ -f "$WORKER_DIR/.env" ]; then
        SERVER_URL=$(grep -E '^SERVER_URL=' "$WORKER_DIR/.env" | head -n 1 | cut -d '=' -f2- | tr -d '"' | tr -d "'" | tr -d '[:space:]')
    fi
fi

if [ -z "$SERVER_URL" ]; then
    SERVER_URL="http://compositortop.local:8000"
fi

SERVER_CLEAN=$(echo "$SERVER_URL" | sed 's/[^a-zA-Z0-9]/_/g' | tr '[:upper:]' '[:lower:]')
LOCKFILE="/tmp/topmidia-worker_${SERVER_CLEAN}.lock"
HEARTBEAT_FILE="/tmp/topmidia-worker_${SERVER_CLEAN}_heartbeat.json"

start_worker() {
    log "[WATCHDOG] Limpando processos órfãos anteriores..."
    pkill -9 -f "chrome-headless-shell" 2>/dev/null || true
    pkill -9 -f "remotion.*ffmpeg" 2>/dev/null || true
    rm -f "$LOCKFILE" 2>/dev/null || true

    log "[WATCHDOG] Iniciando worker em background para: $SERVER_URL"
    cd "$WORKER_DIR" || exit 1
    "$NODE_BIN" "$WORKER_DIR/worker.mjs" --daemon --server "$SERVER_URL" >> "$LOGFILE" 2>&1 &
    local new_pid=$!
    log "[WATCHDOG] ✅ Worker reiniciado com sucesso! PID: $new_pid"
}

# 3. Verificar estado do processo pelo Lockfile
IS_RUNNING=0
CURRENT_PID=""

if [ -f "$LOCKFILE" ]; then
    CURRENT_PID=$(cat "$LOCKFILE" 2>/dev/null | tr -d '[:space:]')
    if [ -n "$CURRENT_PID" ] && kill -0 "$CURRENT_PID" 2>/dev/null; then
        IS_RUNNING=1
    fi
fi

# Fallback: se não estiver no lockfile, checa se há algum processo rodando
if [ "$IS_RUNNING" -eq 0 ]; then
    EXISTING_RUNNING=$(ps aux | grep "[n]ode.*worker\.mjs.*$SERVER_URL" | head -n 1 | awk '{print $2}')
    if [ -n "$EXISTING_RUNNING" ] && kill -0 "$EXISTING_RUNNING" 2>/dev/null; then
        CURRENT_PID="$EXISTING_RUNNING"
        IS_RUNNING=1
        echo "$CURRENT_PID" > "$LOCKFILE"
    fi
fi

NOW_SEC=$(date +%s)

# CASO 1: Processo NÃO está rodando
if [ "$IS_RUNNING" -eq 0 ]; then
    log "[WATCHDOG] ⚠️ Worker NÃO está em execução para $SERVER_URL. Acionando reinício automático..."
    start_worker
    exit 0
fi

# CASO 2: Processo ESTÁ rodando -> Verificar Inatividade (Heartbeat congelado)
if [ -f "$HEARTBEAT_FILE" ]; then
    # Lê timestamp do JSON do heartbeat
    HB_TIMESTAMP=$("$NODE_BIN" -e '
        try {
            const data = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
            console.log(data.timestamp || 0);
        } catch (_) {
            console.log(0);
        }
    ' "$HEARTBEAT_FILE" 2>/dev/null || echo 0)

    # Se falhar a leitura do JSON, usa data de modificação do arquivo no macOS
    if [ -z "$HB_TIMESTAMP" ] || [ "$HB_TIMESTAMP" -eq 0 ]; then
        HB_TIMESTAMP=$(stat -f %m "$HEARTBEAT_FILE" 2>/dev/null || echo "$NOW_SEC")
    fi

    DIFF_SEC=$((NOW_SEC - HB_TIMESTAMP))

    if [ "$DIFF_SEC" -gt "$MAX_STALLED_SEC" ]; then
        log "[WATCHDOG] 🚨 INATIVIDADE DETECTADA! Heartbeat congelado há ${DIFF_SEC}s (limite: ${MAX_STALLED_SEC}s). PID: $CURRENT_PID"
        log "[WATCHDOG] Matando processo congelado e sub-processos..."
        kill -9 "$CURRENT_PID" 2>/dev/null || true
        pkill -9 -f "chrome-headless-shell" 2>/dev/null || true
        pkill -9 -f "remotion.*ffmpeg" 2>/dev/null || true
        rm -f "$LOCKFILE" 2>/dev/null || true

        # Executa recuperação de jobs que possam ter ficado em 'processing'
        if [ -f "$PROJECT_DIR/artisan" ]; then
            php "$PROJECT_DIR/artisan" topmidia:worker-watchdog --recover >> "$WATCHDOG_LOG" 2>&1 || true
        fi

        start_worker
        exit 0
    fi
else
    # Heartbeat ainda não foi gerado, checa tempo de vida do lockfile
    if [ -f "$LOCKFILE" ]; then
        LOCK_TIME=$(stat -f %m "$LOCKFILE" 2>/dev/null || echo "$NOW_SEC")
        LOCK_DIFF=$((NOW_SEC - LOCK_TIME))
        if [ "$LOCK_DIFF" -gt "$MAX_STALLED_SEC" ]; then
            log "[WATCHDOG] 🚨 Heartbeat ausente e Lockfile antigo há ${LOCK_DIFF}s. Reiniciando worker..."
            kill -9 "$CURRENT_PID" 2>/dev/null || true
            start_worker
            exit 0
        fi
    fi
fi

# Worker saudável e ativo
exit 0
