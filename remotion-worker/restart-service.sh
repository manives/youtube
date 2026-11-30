#!/bin/bash
set -e

WORKER_PLIST="com.compositortop.remotion-worker.plist"
WATCHDOG_PLIST="com.compositortop.remotion-watchdog.plist"
TARGET_DIR="$HOME/Library/LaunchAgents"

echo "================================================================="
echo "   REINICIANDO O TOPMÍDIA REMOTION WORKER & WATCHDOG"
echo "================================================================="

# 1. Limpar processos órfãos do Chromium/FFmpeg e locks
echo "• Limpando processos de renderização pendentes (Chromium/FFmpeg)..."
pkill -9 -f "chrome-headless-shell" 2>/dev/null || true
pkill -9 -f "remotion.*ffmpeg" 2>/dev/null || true

# 2. Reiniciar o worker via launchctl
if [ -f "$TARGET_DIR/$WORKER_PLIST" ]; then
    echo "• Reiniciando Worker LaunchAgent com launchctl..."
    launchctl kickstart -k "gui/$(id -u)/com.compositortop.remotion-worker" 2>/dev/null || {
        launchctl unload -w "$TARGET_DIR/$WORKER_PLIST" 2>/dev/null || true
        sleep 1
        launchctl load -w "$TARGET_DIR/$WORKER_PLIST"
    }
else
    echo "• Worker LaunchAgent não encontrado. Reiniciando processo node..."
    pkill -f "node.*worker.mjs" 2>/dev/null || true
fi

# 3. Reiniciar o watchdog via launchctl
if [ -f "$TARGET_DIR/$WATCHDOG_PLIST" ]; then
    echo "• Reiniciando Watchdog LaunchAgent com launchctl..."
    launchctl kickstart -k "gui/$(id -u)/com.compositortop.remotion-watchdog" 2>/dev/null || {
        launchctl unload -w "$TARGET_DIR/$WATCHDOG_PLIST" 2>/dev/null || true
        sleep 1
        launchctl load -w "$TARGET_DIR/$WATCHDOG_PLIST"
    }
fi

sleep 2

# 4. Exibir status atual
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
if [ -f "$SCRIPT_DIR/status-service.sh" ]; then
    "$SCRIPT_DIR/status-service.sh"
fi
