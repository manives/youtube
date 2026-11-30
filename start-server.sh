#!/bin/bash

# Script para iniciar o servidor Laravel com configurações de upload otimizadas
# Uso: ./start-server.sh

echo "🚀 Iniciando servidor Laravel com configurações otimizadas para uploads grandes..."

# Matar qualquer processo existente na porta 8000
pkill -f "artisan serve"

# Iniciar servidor com configurações customizadas (aumentado para 100M para transcrição de áudio)
php -d upload_max_filesize=100M -d post_max_size=100M -d max_execution_time=600 -d memory_limit=1024M artisan serve --host=127.0.0.1 --port=8000

echo "✅ Servidor iniciado com sucesso!"
echo "📁 Limites de upload configurados:"
echo "   - upload_max_filesize: 100M"
echo "   - post_max_size: 100M"
echo "   - memory_limit: 1024M"
echo "   - max_execution_time: 600s"
