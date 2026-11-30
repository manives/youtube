#!/bin/bash
set -e

PLIST_NAME="com.compositortop.remotion-worker.plist"
TARGET_PLIST="$HOME/Library/LaunchAgents/$PLIST_NAME"

echo "Desativando serviço Remotion Worker..."
if [ -f "$TARGET_PLIST" ]; then
    launchctl unload -w "$TARGET_PLIST" 2>/dev/null || true
    rm -f "$TARGET_PLIST"
    echo "✅ Serviço removido do LaunchAgents com sucesso."
else
    echo "O serviço não estava instalado em $TARGET_PLIST."
fi
