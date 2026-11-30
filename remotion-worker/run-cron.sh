#!/bin/bash
export PATH="/usr/local/opt/node@22/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
cd "/Users/manoelcarvalho/sesab/compositortop/remotion-worker" || exit 1

LOCKFILE="/tmp/topmidia-worker.lock"

# Se já houver um worker em execução, aguarda a próxima janela do cron
if [ -f "$LOCKFILE" ]; then
    PID=$(cat "$LOCKFILE" 2>/dev/null)
    if [ -n "$PID" ] && kill -0 "$PID" 2>/dev/null; then
        exit 0
    fi
fi

echo $$ > "$LOCKFILE"
trap 'rm -f "$LOCKFILE"' EXIT INT TERM

node worker.mjs --once >> /tmp/topmidia-worker.log 2>&1
