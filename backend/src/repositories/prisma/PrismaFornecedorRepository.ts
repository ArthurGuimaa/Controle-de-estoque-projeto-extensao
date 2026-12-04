import type { Prisma } from '@prisma/client';
import type { Fornecedor } from '../../domain/entidades.js';
import { type FiltroBusca, PaginatedResult } from '../../domain/PaginatedResult.js';
import type { FornecedorDados, IFornecedorRepository } from '../interfaces/index.js';
import { type DbClient, textoContem } from './cliente.js';

export class PrismaFornecedorRepository implements IFornecedorRepository {
  constructor(private readonly db: DbClient) {}

  async listar(filtro: FiltroBusca): Promise<PaginatedResult<Fornecedor>> {
    const where: Prisma.FornecedorWhereInput = { nome: textoContem(filtro.busca) };
    const [itens, total] = await Promise.all([
      this.db.fornecedor.findMany({
        where,
        orderBy: { nome: 'asc' },
        skip: PaginatedResult.calcularSkip(filtro),
        take: filtro.porPagina,
      }),
      this.db.fornecedor.count({ where }),
    ]);
    return new PaginatedResult(itens, total, filtro.pagina, filtro.porPagina);
  }

  buscarPorId(id: number): Promise<Fornecedor | null> {
    return this.db.fornecedor.findUnique({ where: { id } });
  }

  criar(dados: FornecedorDados): Promise<Fornecedor> {
    return this.db.fornecedor.create({ data: dados });
  }

  atualizar(id: number, dados: Partial<FornecedorDados>): Promise<Fornecedor> {
    return this.db.fornecedor.update({ where: { id }, data: dados });
  }

  async remover(id: number): Promise<void> {
    // a ligação N:N com materiais é desfeita automaticamente pela tabela implícita
    await this.db.fornecedor.delete({ where: { id } });
  }
}
