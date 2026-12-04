import type { Prisma } from '@prisma/client';
import type { Material } from '../../domain/entidades.js';
import { PaginatedResult } from '../../domain/PaginatedResult.js';
import type {
  FiltroMaterial,
  IMaterialRepository,
  MaterialCriarDados,
  MaterialDados,
} from '../interfaces/index.js';
import { type DbClient, paraNumero, textoContem } from './cliente.js';

const incluir = {
  categoria: { select: { id: true, nome: true } },
  fornecedores: { select: { id: true, nome: true }, orderBy: { nome: 'asc' } },
} as const satisfies Prisma.MaterialInclude;
type MaterialDb = Prisma.MaterialGetPayload<{ include: typeof incluir }>;

function mapear(m: MaterialDb): Material {
  const quantidade = paraNumero(m.quantidade);
  const estoqueMinimo = paraNumero(m.estoqueMinimo);
  return {
    id: m.id,
    nome: m.nome,
    descricao: m.descricao,
    cor: m.cor,
    unidade: m.unidade,
    quantidade,
    estoqueMinimo,
    custoUnitario: paraNumero(m.custoUnitario),
    ativo: m.ativo,
    categoriaId: m.categoriaId,
    categoria: m.categoria,
    fornecedores: m.fornecedores,
    abaixoDoMinimo: quantidade <= estoqueMinimo,
  };
}

export class PrismaMaterialRepository implements IMaterialRepository {
  constructor(private readonly db: DbClient) {}

  async listar(filtro: FiltroMaterial): Promise<PaginatedResult<Material>> {
    const contem = textoContem(filtro.busca);
    const where: Prisma.MaterialWhereInput = {
      ativo: true,
      categoriaId: filtro.categoriaId,
      ...(contem && { OR: [{ nome: contem }, { cor: contem }, { descricao: contem }] }),
      // compara duas colunas da mesma linha (quantidade <= estoqueMinimo)
      ...(filtro.apenasAbaixoDoMinimo && {
        quantidade: { lte: this.db.material.fields.estoqueMinimo },
      }),
    };
    const [itens, total] = await Promise.all([
      this.db.material.findMany({
        where,
        include: incluir,
        orderBy: { nome: 'asc' },
        skip: PaginatedResult.calcularSkip(filtro),
        take: filtro.porPagina,
      }),
      this.db.material.count({ where }),
    ]);
    return new PaginatedResult(itens.map(mapear), total, filtro.pagina, filtro.porPagina);
  }

  async buscarPorId(id: number): Promise<Material | null> {
    const m = await this.db.material.findUnique({ where: { id }, include: incluir });
    return m ? mapear(m) : null;
  }

  async buscarParaAtualizar(id: number): Promise<Material | null> {
    await this.db.$queryRaw`SELECT id FROM "Material" WHERE id = ${id} FOR UPDATE`;
    return this.buscarPorId(id);
  }

  async criar(dados: MaterialCriarDados): Promise<Material> {
    const { fornecedorIds, quantidadeInicial, ...resto } = dados;
    const m = await this.db.material.create({
      data: {
        ...resto,
        quantidade: quantidadeInicial ?? 0,
        fornecedores: fornecedorIds && { connect: fornecedorIds.map((id) => ({ id })) },
      },
      include: incluir,
    });
    return mapear(m);
  }

  async atualizar(id: number, dados: Partial<MaterialDados>): Promise<Material> {
    const { fornecedorIds, ...resto } = dados;
    const m = await this.db.material.update({
      where: { id },
      data: {
        ...resto,
        fornecedores: fornecedorIds && { set: fornecedorIds.map((fid) => ({ id: fid })) },
      },
      include: incluir,
    });
    return mapear(m);
  }

  async atualizarQuantidade(id: number, quantidade: number): Promise<void> {
    await this.db.material.update({ where: { id }, data: { quantidade } });
  }

  /** O material tem histórico de movimentações, por isso é só desativado. */
  async remover(id: number): Promise<void> {
    await this.db.material.update({ where: { id }, data: { ativo: false } });
  }
}
