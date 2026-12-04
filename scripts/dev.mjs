/**
 * Sobe o sistema inteiro com UM comando, a partir da pasta do projeto:
 *
 *   npm run dev
 *
 * 1. cria os arquivos .env a partir dos exemplos (se ainda não existirem);
 * 2. instala as dependências do back-end e do front-end (se faltarem);
 * 3. liga o PostgreSQL local embutido (se o banco ainda não estiver no ar);
 * 4. aplica as migrations e, se o banco estiver vazio, coloca os dados fictícios (seed);
 * 5. sobe a API (porta 3333) e o site (porta 5173).
 *
 * Pressione Ctrl+C para parar tudo.
 */
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pastaBackend = path.join(raiz, 'backend');
const pastaFrontend = path.join(raiz, 'frontend');

const cor = {
  banco: '\x1b[34m',
  api: '\x1b[32m',
  site: '\x1b[35m',
  dev: '\x1b[36m',
  erro: '\x1b[31m',
  fim: '\x1b[0m',
};

function log(origem, mensagem) {
  console.log(`${cor[origem] ?? ''}[${origem}]${cor.fim} ${mensagem}`);
}

function falhar(mensagem) {
  console.error(`${cor.erro}[erro]${cor.fim} ${mensagem}`);
  pararTudo(1);
}

/** Lê um arquivo .env simples (CHAVE=valor) e devolve um objeto. */
function lerEnv(arquivo) {
  const valores = {};
  for (const linha of readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) valores[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return valores;
}

/** Cria o .env a partir do .env.example. No back-end, gera um JWT_SECRET aleatório. */
function garantirEnv(pasta, nome) {
  const env = path.join(pasta, '.env');
  if (existsSync(env)) return;
  copyFileSync(path.join(pasta, '.env.example'), env);
  if (pasta === pastaBackend) {
    const segredo = randomBytes(32).toString('hex');
    const texto = readFileSync(env, 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET="${segredo}"`);
    writeFileSync(env, texto);
  }
  log('dev', `Criei ${nome}/.env a partir do .env.example.`);
}

function executar(comando, pasta) {
  const r = spawnSync(comando, { cwd: pasta, stdio: 'inherit', shell: true });
  return r.status === 0;
}

function garantirDependencias(pasta, nome) {
  if (existsSync(path.join(pasta, 'node_modules'))) return;
  log('dev', `Instalando as dependências de ${nome} (só na primeira vez, pode demorar)...`);
  if (!executar('npm install', pasta)) falhar(`Não consegui instalar as dependências de ${nome}.`);
}

/** Diz se tem alguém escutando na porta (testa IPv4 e IPv6). */
function portaEmUso(porta) {
  const testar = (host) =>
    new Promise((resolve) => {
      const socket = net.connect({ host, port: porta });
      socket.setTimeout(800);
      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('timeout', () => {
        socket.destroy();
        resolve(false);
      });
      socket.once('error', () => resolve(false));
    });
  return Promise.all([testar('127.0.0.1'), testar('::1')]).then((r) => r.some(Boolean));
}

const processos = [];
let encerrando = false;

/** Roda um comando em segundo plano, mostrando a saída com um prefixo colorido. */
function iniciar(origem, comando, pasta, aoLerLinha) {
  const filho = spawn(comando, {
    cwd: pasta,
    shell: true,
    env: { ...process.env, FORCE_COLOR: '1' },
  });
  processos.push(filho);
  const repassar = (dados) => {
    for (const linha of dados.toString().split(/\r?\n/)) {
      if (!linha.trim()) continue;
      log(origem, linha);
      aoLerLinha?.(linha);
    }
  };
  filho.stdout.on('data', repassar);
  filho.stderr.on('data', repassar);
  filho.on('exit', (codigo) => {
    if (!encerrando) log(origem, `${cor.erro}parou (código ${codigo ?? '?'}).${cor.fim}`);
  });
  return filho;
}

function pararTudo(codigo = 0) {
  if (encerrando) return;
  encerrando = true;
  const vivos = processos.filter((p) => p.exitCode === null);
  if (vivos.length === 0) process.exit(codigo);
  log('dev', 'Parando tudo... (aguarde o banco desligar)');
  let restantes = vivos.length;
  for (const p of vivos) {
    p.once('exit', () => {
      restantes -= 1;
      if (restantes === 0) process.exit(codigo);
    });
    // no Windows o Ctrl+C já chega aos processos filhos; nos outros casos avisamos aqui
    if (process.platform !== 'win32') p.kill('SIGINT');
  }
  setTimeout(() => {
    for (const p of vivos) {
      if (p.exitCode !== null) continue;
      if (process.platform === 'win32') spawnSync(`taskkill /pid ${p.pid} /T /F`, { shell: true });
      else p.kill('SIGKILL');
    }
    process.exit(codigo);
  }, 15_000).unref();
}

process.on('SIGINT', () => pararTudo(0));
process.on('SIGTERM', () => pararTudo(0));

/** Liga o PostgreSQL local embutido e espera ele avisar que está pronto. */
function ligarBancoLocal() {
  return new Promise((resolve, reject) => {
    const filho = iniciar('banco', 'npm run db:local', pastaBackend, (linha) => {
      if (linha.includes('rodando na porta')) resolve();
    });
    filho.once('exit', () => reject(new Error('O banco local não conseguiu iniciar.')));
    setTimeout(() => reject(new Error('O banco demorou demais para iniciar.')), 120_000).unref();
  });
}

async function main() {
  const [versao] = process.versions.node.split('.').map(Number);
  if (versao < 20) falhar(`É preciso o Node.js 20 ou mais novo (você tem ${process.version}).`);

  garantirEnv(pastaBackend, 'backend');
  garantirEnv(pastaFrontend, 'frontend');
  garantirDependencias(pastaBackend, 'backend');
  garantirDependencias(pastaFrontend, 'frontend');

  const envBackend = lerEnv(path.join(pastaBackend, '.env'));
  const urlBanco = new URL(envBackend.DATABASE_URL ?? '');
  const portaBanco = Number(urlBanco.port || 5432);
  const bancoLocal = ['localhost', '127.0.0.1', '[::1]'].includes(urlBanco.hostname);
  const portaApi = Number(envBackend.PORT || 3333);
  const portaSite = 5173;

  // 1) banco
  if (await portaEmUso(portaBanco)) {
    log('banco', `Banco já está no ar na porta ${portaBanco}.`);
  } else if (bancoLocal) {
    log('banco', `Ligando o PostgreSQL local na porta ${portaBanco}...`);
    await ligarBancoLocal().catch((e) => falhar(e.message));
  } else {
    log('banco', `Usando o banco configurado no DATABASE_URL (${urlBanco.hostname}).`);
  }

  // 2) tabelas e dados de exemplo
  log('dev', 'Conferindo as tabelas do banco (migrations)...');
  if (!executar('npx prisma migrate deploy', pastaBackend))
    return falhar('Não consegui aplicar as migrations. Veja a mensagem acima.');
  if (!executar('npx tsx scripts/preparar-banco.ts', pastaBackend))
    return falhar('Não consegui preparar os dados iniciais. Veja a mensagem acima.');

  // 3) API e site
  if (await portaEmUso(portaApi)) {
    log('api', `Já existe uma API rodando na porta ${portaApi} (deixei como está).`);
  } else {
    iniciar('api', 'npm run dev', pastaBackend);
  }
  if (await portaEmUso(portaSite)) {
    log('site', `Já existe um site rodando na porta ${portaSite} (deixei como está).`);
  } else {
    iniciar('site', 'npm run dev', pastaFrontend);
  }

  console.log(
    `\n${cor.dev}  Tudo pronto! Abra http://localhost:${portaSite} no navegador.\n` +
      `  Área interna: http://localhost:${portaSite}/login  •  Ctrl+C para parar.${cor.fim}\n`,
  );
}

main().catch((e) => falhar(e instanceof Error ? e.message : String(e)));
