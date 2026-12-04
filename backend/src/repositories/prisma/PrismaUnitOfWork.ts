import type { PrismaClient } from '@prisma/client';
import type { IUnitOfWork, RepositoriosTransacionais } from '../interfaces/index.js';
import { PrismaMaterialRepository } from './PrismaMaterialRepository.js';
import { PrismaMovimentacaoRepository } from './PrismaMovimentacaoRepository.js';

/** Abre uma transação do Prisma e entrega repositórios que usam essa transação. */
export class PrismaUnitOfWork implements IUnitOfWork {
  constructor(private readonly prisma: PrismaClient) {}

  executar<T>(trabalho: (repos: RepositoriosTransacionais) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) =>
      trabalho({
        materiais: new PrismaMaterialRepository(tx),
        movimentacoes: new PrismaMovimentacaoRepository(tx),
      }),
    );
  }
}
