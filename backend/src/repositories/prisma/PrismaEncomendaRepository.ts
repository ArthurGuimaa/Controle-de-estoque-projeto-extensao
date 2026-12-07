import type { Prisma } from '@prisma/client';
import type { Encomenda } from '../../domain/entidades.js';
import { PaginatedResult } from '../../domain/PaginatedResult.js';
import type {
  EncomendaAtualizarDados,
  EncomendaCriarDados,
  FiltroEncomenda,
  IEncomendaRepository,
} from '../interfaces/index.js';
import { type DbClient, textoContem } from './cliente.js';

const incluir = { produto: { select: { id: true, nome: true } } } as const;
type EncomendaDb = Prisma.EncomendaGetPayload<{ include: typeof incluir }>;

function mapear(e: EncomendaDb): Encomenda {
  return {
    id: e.id,
    nomeCliente: e.nomeCliente,
    telefone: e.telefone,
    descricao: e.descricao,
    status: e.status,
    consentimento: e.consentimento,
    observacaoInterna: e.observacaoInterna,
    criadoEm: e.criadoEm,
    produto: e.produto,
    clienteId: e.clienteId,
  };
}

export class PrismaEncomendaRepository implements IEncomendaRepository {
  constructor(private readonly db: DbClient) {}

  async listar(filtro: FiltroEncomenda): Promise<PaginatedResult<Encomenda>> {
    const contem = textoContem(filtro.busca);
    const where: Prisma.EncomendaWhereInput = {
      status: filtro.status,
      clienteId: filtro.clienteId,
      ...(contem && { OR: [{ nomeCliente: contem }, { descricao: contem }] }),
    };
    const [itens, total] = await Promise.all([
      this.db.encomenda.findMany({
        where,
        include: incluir,
        orderBy: { criadoEm: 'desc' },
        skip: PaginatedResult.calcularSkip(filtro),
        take: filtro.porPagina,
      }),
      this.db.encomenda.count({ where }),
    ]);
    return new PaginatedResult(itens.map(mapear), total, filtro.pagina, filtro.porPagina);
  }

  async buscarPorId(id: number): Promise<Encomenda | null> {
    const e = await this.db.encomenda.findUnique({ where: { id }, include: incluir });
    return e ? mapear(e) : null;
  }

  async criar(dados: EncomendaCriarDados): Promise<Encomenda> {
    return mapear(await this.db.encomenda.create({ data: dados, include: incluir }));
  }

  async atualizar(id: number, dados: EncomendaAtualizarDados): Promise<Encomenda> {
    return mapear(await this.db.encomenda.update({ where: { id }, data: dados, include: incluir }));
  }

  async remover(id: number): Promise<void> {
    await this.db.encomenda.delete({ where: { id } });
  }
}
