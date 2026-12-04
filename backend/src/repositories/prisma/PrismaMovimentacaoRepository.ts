import type { Prisma } from '@prisma/client';
import type { Movimentacao } from '../../domain/entidades.js';
import { PaginatedResult } from '../../domain/PaginatedResult.js';
import type {
  FiltroMovimentacao,
  IMovimentacaoRepository,
  MovimentacaoDados,
} from '../interfaces/index.js';
import { type DbClient, paraNumero, textoContem } from './cliente.js';

const incluir = {
  material: { select: { id: true, nome: true, unidade: true } },
  usuario: { select: { id: true, nome: true } },
} as const satisfies Prisma.MovimentacaoInclude;
type MovimentacaoDb = Prisma.MovimentacaoGetPayload<{ include: typeof incluir }>;

function mapear(m: MovimentacaoDb): Movimentacao {
  return {
    id: m.id,
    tipo: m.tipo,
    quantidade: paraNumero(m.quantidade),
    saldoAnterior: paraNumero(m.saldoAnterior),
    saldoPosterior: paraNumero(m.saldoPosterior),
    motivo: m.motivo,
    criadoEm: m.criadoEm,
    materialId: m.materialId,
    material: m.material,
    usuarioId: m.usuarioId,
    usuario: m.usuario,
    produtoId: m.produtoId,
  };
}

export class PrismaMovimentacaoRepository implements IMovimentacaoRepository {
  constructor(private readonly db: DbClient) {}

  async criar(dados: MovimentacaoDados): Promise<Movimentacao> {
    return mapear(await this.db.movimentacao.create({ data: dados, include: incluir }));
  }

  async listar(filtro: FiltroMovimentacao): Promise<PaginatedResult<Movimentacao>> {
    const contem = textoContem(filtro.busca);
    const where: Prisma.MovimentacaoWhereInput = {
      materialId: filtro.materialId,
      tipo: filtro.tipo,
      criadoEm: filtro.inicio || filtro.fim ? { gte: filtro.inicio, lte: filtro.fim } : undefined,
      ...(contem && { OR: [{ material: { nome: contem } }, { motivo: contem }] }),
    };
    const [itens, total] = await Promise.all([
      this.db.movimentacao.findMany({
        where,
        include: incluir,
        orderBy: { criadoEm: 'desc' },
        skip: PaginatedResult.calcularSkip(filtro),
        take: filtro.porPagina,
      }),
      this.db.movimentacao.count({ where }),
    ]);
    return new PaginatedResult(itens.map(mapear), total, filtro.pagina, filtro.porPagina);
  }
}
