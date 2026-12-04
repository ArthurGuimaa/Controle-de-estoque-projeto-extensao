/**
 * Rotina de backup do banco.
 *  - Se o pg_dump estiver disponível (PATH ou variável PG_DUMP_PATH), gera um .sql completo.
 *  - Senão, exporta todas as tabelas para um .json pelo Prisma (restaurável com npm run db:restaurar).
 * Mantém apenas os últimos N backups (BACKUP_MANTER, padrão 14).
 *
 * Uso: npm run db:backup   (agende no Agendador de Tarefas do Windows ou no cron para rodar todo dia)
 */
import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const pasta = path.resolve(process.env.BACKUP_DIR ?? 'backups');
const manter = Number(process.env.BACKUP_MANTER ?? 14);
const carimbo = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);

function urlSemParametros(): string {
  const url = new URL(process.env.DATABASE_URL ?? '');
  url.search = '';
  return url.toString();
}

function tentarPgDump(arquivo: string): boolean {
  const comando = process.env.PG_DUMP_PATH ?? 'pg_dump';
  const r = spawnSync(
    comando,
    ['--no-owner', '--no-privileges', '-f', arquivo, urlSemParametros()],
    {
      stdio: 'inherit',
    },
  );
  return r.status === 0;
}

async function exportarJson(arquivo: string): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const dados = {
      geradoEm: new Date().toISOString(),
      usuarios: await prisma.usuario.findMany(),
      categorias: await prisma.categoria.findMany(),
      fornecedores: await prisma.fornecedor.findMany(),
      materiais: await prisma.material.findMany({
        include: { fornecedores: { select: { id: true } } },
      }),
      produtos: await prisma.produto.findMany(),
      produtoMateriais: await prisma.produtoMaterial.findMany(),
      encomendas: await prisma.encomenda.findMany(),
      movimentacoes: await prisma.movimentacao.findMany(),
    };
    writeFileSync(arquivo, JSON.stringify(dados, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

function limparAntigos(): void {
  const arquivos = readdirSync(pasta)
    .filter((a) => a.startsWith('backup-'))
    .sort()
    .reverse();
  for (const antigo of arquivos.slice(manter)) rmSync(path.join(pasta, antigo));
}

async function main() {
  mkdirSync(pasta, { recursive: true });
  const sql = path.join(pasta, `backup-${carimbo}.sql`);
  if (tentarPgDump(sql)) {
    console.log('Backup gerado com pg_dump:', sql);
  } else {
    rmSync(sql, { force: true });
    const json = path.join(pasta, `backup-${carimbo}.json`);
    await exportarJson(json);
    console.log('pg_dump não encontrado; backup exportado em JSON:', json);
  }
  limparAntigos();
}

main().catch((erro) => {
  console.error('Falha no backup:', erro);
  process.exit(1);
});
