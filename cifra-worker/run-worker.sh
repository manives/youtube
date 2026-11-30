#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PYTHON_BIN="$DIR/../cifra_engine/.venv/bin/python"
if [ ! -f "$PYTHON_BIN" ]; then
    PYTHON_BIN="/Users/manoelcarvalho/miniforge3/bin/python3"
fi
cd "$DIR"
exec "$PYTHON_BIN" worker.py "$@"
