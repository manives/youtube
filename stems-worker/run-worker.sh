#!/bin/bash
# Script de execução rápida do Worker de Separação de Stems
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
cd "$SCRIPT_DIR"

PYTHON_BIN="/Users/manoelcarvalho/miniforge3/bin/python3"
if [ ! -f "$PYTHON_BIN" ]; then
    PYTHON_BIN="$(which python3)"
fi

export PATH="/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

echo "Iniciando Worker de Separação de Stems..."
"$PYTHON_BIN" worker.py "$@"
