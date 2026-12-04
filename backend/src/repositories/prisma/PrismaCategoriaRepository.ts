import type { Prisma } from '@prisma/client';
import type { Categoria } from '../../domain/entidades.js';
import { type FiltroBusca, PaginatedResult } from '../../domain/PaginatedResult.js';
import type { CategoriaDados, ICategoriaRepository } from '../interfaces/index.js';
import { type DbClient, textoContem } from './cliente.js';

const incluir = { _count: { select: { materiais: { where: { ativo: true } } } } } as const;
type CategoriaDb = Prisma.CategoriaGetPayload<{ include: typeof incluir }>;

function mapear(c: CategoriaDb): Categoria {
  return { id: c.id, nome: c.nome, descricao: c.descricao, totalMateriais: c._count.materiais };
}

export class PrismaCategoriaRepository implements ICategoriaRepository {
  constructor(private readonly db: DbClient) {}

  async listar(filtro: FiltroBusca): Promise<PaginatedResult<Categoria>> {
    const where: Prisma.CategoriaWhereInput = { nome: textoContem(filtro.busca) };
    const [itens, total] = await Promise.all([
      this.db.categoria.findMany({
        where,
        include: incluir,
        orderBy: { nome: 'asc' },
        skip: PaginatedResult.calcularSkip(filtro),
        take: filtro.porPagina,
      }),
      this.db.categoria.count({ where }),
    ]);
    return new PaginatedResult(itens.map(mapear), total, filtro.pagina, filtro.porPagina);
  }

  async buscarPorId(id: number): Promise<Categoria | null> {
    const c = await this.db.categoria.findUnique({ where: { id }, include: incluir });
    return c ? mapear(c) : null;
  }

  async buscarPorNome(nome: string): Promise<Categoria | null> {
    const c = await this.db.categoria.findFirst({
      where: { nome: { equals: nome.trim(), mode: 'insensitive' } },
      include: incluir,
    });
    return c ? mapear(c) : null;
  }

  async criar(dados: CategoriaDados): Promise<Categoria> {
    return mapear(await this.db.categoria.create({ data: dados, include: incluir }));
  }

  async atualizar(id: number, dados: Partial<CategoriaDados>): Promise<Categoria> {
    return mapear(await this.db.categoria.update({ where: { id }, data: dados, include: incluir }));
  }

  async remover(id: number): Promise<void> {
    await this.db.categoria.delete({ where: { id } });
  }
}
