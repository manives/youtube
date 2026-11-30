#!/bin/bash
# ==============================================================================
# Instalação do Serviço em Background (LaunchAgent) - Compositor.top Remotion
# Instala o Worker contínuo e o Watchdog de monitoramento contra inatividade.
# Garante inicialização automática no boot/reboot do macOS e reinício em falhas/travamentos.
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
WORKER_PLIST="com.compositortop.remotion-worker.plist"
WATCHDOG_PLIST="com.compositortop.remotion-watchdog.plist"
TARGET_DIR="$HOME/Library/LaunchAgents"

echo "================================================================="
echo "   INSTALADOR DO WORKER & WATCHDOG (macOS LaunchAgents)"
echo "================================================================="

# 1. Checar pré-requisitos
NODE_BIN="/usr/local/opt/node@22/bin/node"
if [ ! -x "$NODE_BIN" ]; then
    NODE_BIN="$(which node || true)"
fi

if [ -z "$NODE_BIN" ] || [ ! -x "$NODE_BIN" ]; then
    echo "❌ Erro: Node.js não encontrado no sistema."
    exit 1
fi

echo "• Node.js:  $NODE_BIN"
echo "• Projeto:  $SCRIPT_DIR"
echo "• Destino:  $TARGET_DIR"

# 2. Criar pasta se não existir
mkdir -p "$TARGET_DIR"

# 3. Descarregar serviços anteriores se estiverem ativos
if launchctl list | grep -q "com.compositortop.remotion-worker"; then
    echo "• Parando worker anterior..."
    launchctl unload -w "$TARGET_DIR/$WORKER_PLIST" 2>/dev/null || true
fi

if launchctl list | grep -q "com.compositortop.remotion-watchdog"; then
    echo "• Parando watchdog anterior..."
    launchctl unload -w "$TARGET_DIR/$WATCHDOG_PLIST" 2>/dev/null || true
fi

sleep 1

# 4. Copiar plists atualizadas
cp -f "$SCRIPT_DIR/$WORKER_PLIST" "$TARGET_DIR/$WORKER_PLIST"
chmod 644 "$TARGET_DIR/$WORKER_PLIST"

cp -f "$SCRIPT_DIR/$WATCHDOG_PLIST" "$TARGET_DIR/$WATCHDOG_PLIST"
chmod 644 "$TARGET_DIR/$WATCHDOG_PLIST"

# 5. Garantir permissões de execução no watchdog
chmod +x "$SCRIPT_DIR/watchdog.sh"

# 6. Carregar no launchd
echo "• Ativando worker no launchd..."
launchctl load -w "$TARGET_DIR/$WORKER_PLIST"

echo "• Ativando watchdog no launchd (checagem de inatividade a cada 30s)..."
launchctl load -w "$TARGET_DIR/$WATCHDOG_PLIST"

# 7. Desativar entrada redundante no crontab caso exista
if crontab -l 2>/dev/null | grep -q "run-cron.sh"; then
    echo "• Removendo entrada redundante do cron..."
    crontab -l | grep -v "run-cron.sh" | crontab - 2>/dev/null || true
fi

sleep 2

# 8. Verificar status
echo "================================================================="
if launchctl list | grep -q "com.compositortop.remotion-worker"; then
    echo "✅ WORKER ATIVADO COM SUCESSO!"
fi
if launchctl list | grep -q "com.compositortop.remotion-watchdog"; then
    echo "✅ WATCHDOG ATIVADO COM SUCESSO!"
fi
echo "• Worker:   tail -f /tmp/topmidia-worker.log"
echo "• Watchdog: tail -f /tmp/topmidia-worker-watchdog.log"
echo "================================================================="
