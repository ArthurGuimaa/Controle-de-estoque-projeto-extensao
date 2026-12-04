/**
 * Cria um usuário administrador sem apagar nenhum dado (para o primeiro acesso em produção).
 *
 * Uso:
 *   ADMIN_NOME="Maria" ADMIN_EMAIL="maria@exemplo.com" ADMIN_SENHA="senha-provisoria" npm run criar-admin
 *   (no Docker/produção: node dist/scripts/criarAdmin.js)
 */
import 'dotenv/config';
import { Perfil } from '../domain/tipos.js';
import { BcryptPasswordHasher } from '../infra/seguranca.js';
import { prisma } from '../repositories/prisma/cliente.js';
import { PrismaUsuarioRepository } from '../repositories/prisma/PrismaUsuarioRepository.js';
import { UsuarioService } from '../services/UsuarioService.js';
import { usuarioCriar, validar } from '../validators/esquemas.js';

async function main() {
  const dados = validar(usuarioCriar, {
    nome: process.env.ADMIN_NOME ?? 'Administrador(a)',
    email: process.env.ADMIN_EMAIL,
    senha: process.env.ADMIN_SENHA,
    perfil: Perfil.ADMIN,
  });
  const service = new UsuarioService(
    new PrismaUsuarioRepository(prisma),
    new BcryptPasswordHasher(),
  );
  const admin = await service.criar(dados);
  console.log(`Administrador criado: ${admin.email}. Troque a senha no primeiro acesso.`);
}

main()
  .catch((erro: unknown) => {
    const detalhes = (erro as { detalhes?: unknown }).detalhes;
    console.error(
      'Não foi possível criar o administrador:',
      (erro as Error).message,
      detalhes ?? '',
    );
    console.error('Defina ADMIN_EMAIL e ADMIN_SENHA (mínimo 8 caracteres).');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
