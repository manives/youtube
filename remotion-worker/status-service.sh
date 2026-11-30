#!/bin/bash
PLIST_NAME="com.compositortop.remotion-worker.plist"
TARGET_PLIST="$HOME/Library/LaunchAgents/$PLIST_NAME"

echo "================================================================="
echo "   STATUS DO TOPMÍDIA REMOTION WORKER (macOS)"
echo "================================================================="

if [ -f "$TARGET_PLIST" ]; then
    echo "• LaunchAgent: Instalado em $TARGET_PLIST"
else
    echo "• LaunchAgent: NÃO instalado"
fi

STATUS_LINE=$(launchctl list | grep "com.compositortop.remotion-worker" || true)
if [ -n "$STATUS_LINE" ]; then
    PID=$(echo "$STATUS_LINE" | awk '{print $1}')
    EXIT_CODE=$(echo "$STATUS_LINE" | awk '{print $2}')
    echo "• launchctl:   Registrado (PID: $PID, ExitCode: $EXIT_CODE)"
else
    echo "• launchctl:   Não registrado"
fi

RUNNING_NODE=$(ps aux | grep "[n]ode.*worker.mjs" || true)
if [ -n "$RUNNING_NODE" ]; then
    echo "• Processo:    Ativo no sistema"
    echo "$RUNNING_NODE" | awk '{printf "  PID: %s | CPU: %s%% | MEM: %s%%\n", $2, $3, $4}'
else
    echo "• Processo:    Inativo"
fi

echo "-----------------------------------------------------------------"
echo "Últimas linhas do log (/tmp/topmidia-worker.log):"
echo "-----------------------------------------------------------------"
tail -n 12 /tmp/topmidia-worker.log 2>/dev/null || echo "(Log vazio ou inexistente)"
echo "================================================================="
