import type { Prisma } from '@prisma/client';
import type { Produto } from '../../domain/entidades.js';
import { PaginatedResult } from '../../domain/PaginatedResult.js';
import type { FiltroProduto, IProdutoRepository, ProdutoDados } from '../interfaces/index.js';
import { type DbClient, paraNumero, textoContem } from './cliente.js';

const incluir = {
  materiais: {
    include: { material: { select: { nome: true, unidade: true } } },
    orderBy: { material: { nome: 'asc' } },
  },
} as const satisfies Prisma.ProdutoInclude;
type ProdutoDb = Prisma.ProdutoGetPayload<{ include: typeof incluir }>;

function mapear(p: ProdutoDb): Produto {
  return {
    id: p.id,
    nome: p.nome,
    descricao: p.descricao,
    preco: p.preco === null ? null : paraNumero(p.preco),
    imagemUrl: p.imagemUrl,
    visivelPublico: p.visivelPublico,
    materiais: p.materiais.map((item) => ({
      materialId: item.materialId,
      nome: item.material.nome,
      unidade: item.material.unidade,
      quantidade: paraNumero(item.quantidade),
    })),
  };
}

export class PrismaProdutoRepository implements IProdutoRepository {
  constructor(private readonly db: DbClient) {}

  async listar(filtro: FiltroProduto): Promise<PaginatedResult<Produto>> {
    const contem = textoContem(filtro.busca);
    const where: Prisma.ProdutoWhereInput = {
      ...(filtro.apenasPublicos && { visivelPublico: true }),
      ...(contem && { OR: [{ nome: contem }, { descricao: contem }] }),
    };
    const [itens, total] = await Promise.all([
      this.db.produto.findMany({
        where,
        include: incluir,
        orderBy: { nome: 'asc' },
        skip: PaginatedResult.calcularSkip(filtro),
        take: filtro.porPagina,
      }),
      this.db.produto.count({ where }),
    ]);
    return new PaginatedResult(itens.map(mapear), total, filtro.pagina, filtro.porPagina);
  }

  async buscarPorId(id: number): Promise<Produto | null> {
    const p = await this.db.produto.findUnique({ where: { id }, include: incluir });
    return p ? mapear(p) : null;
  }

  async criar(dados: ProdutoDados): Promise<Produto> {
    const { materiais, ...resto } = dados;
    const p = await this.db.produto.create({
      data: { ...resto, materiais: { create: materiais } },
      include: incluir,
    });
    return mapear(p);
  }

  async atualizar(id: number, dados: Partial<ProdutoDados>): Promise<Produto> {
    const { materiais, ...resto } = dados;
    const p = await this.db.produto.update({
      where: { id },
      data: {
        ...resto,
        // a ficha técnica é substituída por inteiro quando enviada
        materiais: materiais && { deleteMany: {}, create: materiais },
      },
      include: incluir,
    });
    return mapear(p);
  }

  async remover(id: number): Promise<void> {
    await this.db.produto.delete({ where: { id } });
  }
}
