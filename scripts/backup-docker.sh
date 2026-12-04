#!/bin/sh
# Backup do banco quando o sistema roda no Docker. Agende no cron, ex.: todo dia às 22h
#   0 22 * * * cd /caminho/do/projeto && ./scripts/backup-docker.sh
set -e
. ./.env.docker
ARQUIVO="backup-$(date +%Y-%m-%d-%H%M).sql"
docker compose --env-file .env.docker exec -T db pg_dump -U "$POSTGRES_USER" -d estoque_costura --no-owner > "backups/$ARQUIVO"
# mantém só os 14 backups mais recentes
ls -1t backups/backup-*.sql | tail -n +15 | xargs -r rm --
echo "Backup salvo em backups/$ARQUIVO"
