import { criarApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './repositories/prisma/cliente.js';

const servidor = criarApp().listen(env.PORT, () => {
  console.log(`API rodando em http://localhost:${env.PORT}/api`);
  // avisa logo na partida se o banco não estiver no ar (senão o site mostra "erro no servidor")
  prisma.$queryRaw`SELECT 1`.catch(() => {
    console.warn(
      '\n⚠️  A API subiu, mas NÃO conseguiu falar com o banco de dados.\n' +
        '   Ligue o banco com "npm run db:local" (pasta backend) ou use "npm run dev" na pasta do\n' +
        '   projeto, que sobe banco, API e site juntos.\n',
    );
  });
});

async function encerrar() {
  servidor.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
