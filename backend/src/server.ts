import { criarApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './repositories/prisma/cliente.js';

const servidor = criarApp().listen(env.PORT, () => {
  console.log(`API rodando em http://localhost:${env.PORT}/api`);
});

async function encerrar() {
  servidor.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
