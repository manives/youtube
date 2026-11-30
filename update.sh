#!/bin/bash
# ==============================================================================
# Script de Atualização Manual de Produção - Compositor.top
# Uso no terminal da hospedagem (cPanel): ./update.sh ou bash update.sh
# ==============================================================================

set -e

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
cd "$SCRIPT_DIR"

echo -e "${BLUE}====================================================${NC}"
echo -e "${BLUE}   🚀 Atualização de Produção - Compositor.top      ${NC}"
echo -e "${BLUE}====================================================${NC}"

# 1. Configurar URL do Git para SSH na porta 443 (garante conexão mesmo com porta 22 bloqueada)
echo -e "${YELLOW}🔗 1/6 - Verificando configuração do repositório Git...${NC}"
git remote set-url origin ssh://git@ssh.github.com:443/manives/compositortop.git 2>/dev/null || true
echo -e "${GREEN}✅ Repositório configurado via porta 443.${NC}"

# 2. Backup do Banco de Dados
echo -e "${YELLOW}📦 2/6 - Gerando backup do banco de dados...${NC}"
BACKUP_DIR="/home/compositortop/backup/db"
mkdir -p "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/db_$(date +%Y%m%d_%H%M%S).sql.gz"

if which mysqldump >/dev/null 2>&1; then
    mysqldump -u compositortop_user -p'!!Andrewolve101!!' compositortop_db | gzip > "$BACKUP_FILE" 2>/dev/null || true
    if [ -f "$BACKUP_FILE" ]; then
        echo -e "${GREEN}✅ Backup salvo em: $BACKUP_FILE${NC}"
        # Manter apenas backups dos últimos 7 dias
        find "$BACKUP_DIR" -type f -name 'db_*.sql*' -mtime +7 -delete 2>/dev/null || true
    fi
else
    echo -e "${CYAN}ℹ️  mysqldump não disponível no PATH local, prosseguindo...${NC}"
fi

# 3. Puxar atualizações do GitHub
echo -e "${YELLOW}🔄 3/6 - Puxando atualizações do GitHub (main)...${NC}"
git pull origin main
echo -e "${GREEN}✅ Código atualizado com sucesso!${NC}"

# 4. Dependências do Composer
echo -e "${YELLOW}⚙️  4/6 - Verificando dependências do Composer...${NC}"
if which composer >/dev/null 2>&1; then
    composer install --no-dev --optimize-autoloader
else
    echo -e "${CYAN}ℹ️  Composer padrão utilizado via PHP CLI...${NC}"
    php -d memory_limit=-1 /usr/local/bin/composer install --no-dev --optimize-autoloader 2>/dev/null || true
fi
echo -e "${GREEN}✅ Dependências prontas.${NC}"

# 5. Migrações e Seeders
echo -e "${YELLOW}🗄️  5/6 - Executando migrações do banco de dados e seeders...${NC}"
php artisan migrate --force
php artisan db:seed --class=MenuSeeder --force
php artisan db:seed --class=ClassesFechadasSeeder --force
php artisan db:seed --class=LegalDocumentsSeeder --force
echo -e "${GREEN}✅ Banco de dados atualizado com sucesso!${NC}"

# 6. Atualização de versão (Cache Buster) e otimização do Laravel
echo -e "${YELLOW}🧹 6/6 - Atualizando versão e otimizando caches...${NC}"
DEPLOY_VERSION=$(date +%Y.%m.%d.%H%M)
if grep -q 'APP_VERSION=' .env; then
    sed -i "s/APP_VERSION=.*/APP_VERSION=$DEPLOY_VERSION/" .env
else
    echo "APP_VERSION=$DEPLOY_VERSION" >> .env
fi

php artisan optimize:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan optimize
php artisan cache:clear
php artisan queue:restart || true

echo ""
echo -e "${GREEN}====================================================${NC}"
echo -e "${GREEN}   ✅ Atualização concluída com sucesso! (v$DEPLOY_VERSION)${NC}"
echo -e "${GREEN}====================================================${NC}"
echo ""
