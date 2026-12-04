/**
 * Sobe um PostgreSQL local embutido (sem precisar instalar o PostgreSQL nem o Docker).
 * Os dados ficam na pasta backend/.pgdata. Deixe este terminal aberto enquanto usa o sistema.
 *
 * Uso: npm run db:local
 */
import 'dotenv/config';
import { existsSync } from 'node:fs';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const url = new URL(process.env.DATABASE_URL ?? '');
const usuario = decodeURIComponent(url.username);
const senha = decodeURIComponent(url.password);
const porta = Number(url.port || 5432);
const banco = url.pathname.replace('/', '');
const pastaDados = path.resolve('.pgdata');

const pg = new EmbeddedPostgres({
  databaseDir: pastaDados,
  user: usuario,
  password: senha,
  port: porta,
  persistent: true,
  onLog: () => undefined,
});

async function main() {
  if (!existsSync(path.join(pastaDados, 'PG_VERSION'))) {
    console.log('Criando o banco local em', pastaDados);
    await pg.initialise();
  }
  await pg.start();
  await criarBancoUtf8();
  console.log(`PostgreSQL local rodando na porta ${porta}. Pressione Ctrl+C para parar.`);
}

/**
 * Cria o banco da aplicação em UTF-8. (O cluster usa a codificação padrão do Windows
 * porque o initdb falha em pastas com acento, como "extensão", quando forçado para UTF-8.)
 */
async function criarBancoUtf8() {
  const cliente = pg.getPgClient();
  await cliente.connect();
  try {
    const existe = await cliente.query('SELECT 1 FROM pg_database WHERE datname = $1', [banco]);
    if (existe.rowCount === 0) {
      await cliente.query(`CREATE DATABASE "${banco}" ENCODING 'UTF8' TEMPLATE template0`);
      console.log(`Banco "${banco}" criado.`);
    }
  } finally {
    await cliente.end();
  }
}

async function parar() {
  console.log('\nParando o PostgreSQL local...');
  await pg.stop();
  process.exit(0);
}

process.on('SIGINT', parar);
process.on('SIGTERM', parar);

main().catch(async (erro: unknown) => {
  console.error('Não foi possível iniciar o banco local:', erro);
  console.error(
    'Dica: se o banco já estiver rodando em outro terminal (ou ficou aberto depois de fechar a janela), ' +
      'reinicie o computador ou finalize os processos "postgres.exe" no Gerenciador de Tarefas.',
  );
  await pg.stop().catch(() => undefined);
  process.exit(1);
});
