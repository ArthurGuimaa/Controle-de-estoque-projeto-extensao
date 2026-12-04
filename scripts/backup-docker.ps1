# Backup do banco quando o sistema roda no Docker (Windows).
# Agende no "Agendador de Tarefas" do Windows para rodar todo dia.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$usuario = (Get-Content .env.docker | Where-Object { $_ -like 'POSTGRES_USER=*' }) -replace 'POSTGRES_USER=', ''
New-Item -ItemType Directory -Force backups | Out-Null
$arquivo = "backups/backup-$(Get-Date -Format 'yyyy-MM-dd-HHmm').sql"
docker compose --env-file .env.docker exec -T db pg_dump -U $usuario -d estoque_costura --no-owner | Out-File -Encoding utf8 $arquivo
# mantém só os 14 backups mais recentes
Get-ChildItem backups -Filter 'backup-*.sql' | Sort-Object LastWriteTime -Descending | Select-Object -Skip 14 | Remove-Item
Write-Output "Backup salvo em $arquivo"
