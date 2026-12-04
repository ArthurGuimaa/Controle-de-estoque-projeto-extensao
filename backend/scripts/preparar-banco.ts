/**
 * Se o banco estiver vazio (nenhum usuário), coloca os dados fictícios de demonstração.
 * Se já tiver dados, não mexe em nada. Usado pelo "npm run dev" da pasta do projeto.
 *
 * Uso: npx tsx scripts/preparar-banco.ts
 */
import 'dotenv/config';
import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const usuarios = await prisma.usuario.count();
  await prisma.$disconnect();
  if (usuarios > 0) {
    console.log(`Banco pronto (${usuarios} usuário(s) cadastrado(s)).`);
    return;
  }
  console.log('Banco vazio: criando os dados de exemplo (fictícios)...');
  execSync('npm run db:seed', { stdio: 'inherit' });
}

main().catch(async (erro: unknown) => {
  console.error('Não consegui acessar o banco:', erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
