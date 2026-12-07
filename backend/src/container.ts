/**
 * Composition root: monta todas as dependências do sistema.
 * Cada classe recebe o que precisa pelo construtor (injeção de dependência).
 */
import { env } from './config/env.js';
import { AuthController } from './controllers/AuthController.js';
import { CategoriaController } from './controllers/CategoriaController.js';
import { EncomendaController } from './controllers/EncomendaController.js';
import { FornecedorController } from './controllers/FornecedorController.js';
import { MaterialController } from './controllers/MaterialController.js';
import { MovimentacaoController } from './controllers/MovimentacaoController.js';
import { ProdutoController } from './controllers/ProdutoController.js';
import { RelatorioController } from './controllers/RelatorioController.js';
import { UsuarioController } from './controllers/UsuarioController.js';
import { BcryptPasswordHasher, JwtTokenService } from './infra/seguranca.js';
import { prisma } from './repositories/prisma/cliente.js';
import { PrismaCategoriaRepository } from './repositories/prisma/PrismaCategoriaRepository.js';
import { PrismaEncomendaRepository } from './repositories/prisma/PrismaEncomendaRepository.js';
import { PrismaFornecedorRepository } from './repositories/prisma/PrismaFornecedorRepository.js';
import { PrismaMaterialRepository } from './repositories/prisma/PrismaMaterialRepository.js';
import { PrismaMovimentacaoRepository } from './repositories/prisma/PrismaMovimentacaoRepository.js';
import { PrismaProdutoRepository } from './repositories/prisma/PrismaProdutoRepository.js';
import { PrismaRelatorioRepository } from './repositories/prisma/PrismaRelatorioRepository.js';
import { PrismaUnitOfWork } from './repositories/prisma/PrismaUnitOfWork.js';
import { PrismaUsuarioRepository } from './repositories/prisma/PrismaUsuarioRepository.js';
import { AuthService } from './services/AuthService.js';
import { CategoriaService } from './services/CategoriaService.js';
import { EncomendaService } from './services/EncomendaService.js';
import { FornecedorService } from './services/FornecedorService.js';
import { MaterialService } from './services/MaterialService.js';
import { MovimentacaoService } from './services/MovimentacaoService.js';
import { ProdutoService } from './services/ProdutoService.js';
import { RelatorioService } from './services/RelatorioService.js';
import { UsuarioService } from './services/UsuarioService.js';

export function criarContainer() {
  // infraestrutura
  const hasher = new BcryptPasswordHasher();
  const tokens = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const unitOfWork = new PrismaUnitOfWork(prisma);

  // repositórios
  const usuarios = new PrismaUsuarioRepository(prisma);
  const categorias = new PrismaCategoriaRepository(prisma);
  const fornecedores = new PrismaFornecedorRepository(prisma);
  const materiais = new PrismaMaterialRepository(prisma);
  const movimentacoes = new PrismaMovimentacaoRepository(prisma);
  const produtos = new PrismaProdutoRepository(prisma);
  const encomendas = new PrismaEncomendaRepository(prisma);
  const relatorios = new PrismaRelatorioRepository(prisma);

  // serviços (regras de negócio)
  const authService = new AuthService(usuarios, hasher, tokens);
  const usuarioService = new UsuarioService(usuarios, hasher);
  const categoriaService = new CategoriaService(categorias);
  const fornecedorService = new FornecedorService(fornecedores);
  const materialService = new MaterialService(materiais, categorias, fornecedores, unitOfWork);
  const movimentacaoService = new MovimentacaoService(movimentacoes, unitOfWork);
  const produtoService = new ProdutoService(produtos, materiais, unitOfWork);
  const encomendaService = new EncomendaService(encomendas, produtos, usuarios);
  const relatorioService = new RelatorioService(relatorios);

  /** Confere se o banco responde (usado pela rota /saude). */
  const verificarBanco = async (): Promise<boolean> => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  };

  return {
    authService,
    verificarBanco,
    controllers: {
      auth: new AuthController(authService, usuarioService),
      usuarios: new UsuarioController(usuarioService),
      categorias: new CategoriaController(categoriaService),
      fornecedores: new FornecedorController(fornecedorService),
      materiais: new MaterialController(materialService),
      movimentacoes: new MovimentacaoController(movimentacaoService),
      produtos: new ProdutoController(produtoService),
      encomendas: new EncomendaController(encomendaService),
      relatorios: new RelatorioController(relatorioService),
    },
  };
}

export type Container = ReturnType<typeof criarContainer>;
