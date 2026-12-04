import type { Prisma } from '@prisma/client';
import type {
  ConsumoMaterial,
  ContagemPorStatus,
  EncomendasNoMes,
  IRelatorioRepository,
  ResumoEstoque,
  ValorPorCategoria,
} from '../interfaces/index.js';
import { type DbClient, paraNumero } from './cliente.js';

const STATUS_ABERTOS = ['RECEBIDA', 'EM_PRODUCAO', 'PRONTA'] as const;

export class PrismaRelatorioRepository implements IRelatorioRepository {
  constructor(private readonly db: DbClient) {}

  async resumo(desde: Date): Promise<ResumoEstoque> {
    const [totalMateriais, materiaisAbaixoDoMinimo, encomendasAbertas, movimentacoes] =
      await Promise.all([
        this.db.material.count({ where: { ativo: true } }),
        this.db.material.count({
          where: { ativo: true, quantidade: { lte: this.db.material.fields.estoqueMinimo } },
        }),
        this.db.encomenda.count({ where: { status: { in: [...STATUS_ABERTOS] } } }),
        this.db.movimentacao.count({ where: { criadoEm: { gte: desde } } }),
      ]);
    return {
      totalMateriais,
      materiaisAbaixoDoMinimo,
      encomendasAbertas,
      movimentacoesUltimos30Dias: movimentacoes,
    };
  }

  /** Quanto dinheiro está parado no estoque, por categoria (SUM de quantidade x custo). */
  async valorEstoquePorCategoria(): Promise<ValorPorCategoria[]> {
    const linhas = await this.db.$queryRaw<
      {
        categoriaId: number;
        categoria: string;
        totalMateriais: bigint;
        quantidadeTotal: Prisma.Decimal | null;
        valorTotal: Prisma.Decimal | null;
      }[]
    >`
      SELECT c.id AS "categoriaId",
             c.nome AS "categoria",
             COUNT(m.id) AS "totalMateriais",
             COALESCE(SUM(m.quantidade), 0) AS "quantidadeTotal",
             COALESCE(SUM(m.quantidade * m."custoUnitario"), 0) AS "valorTotal"
        FROM "Categoria" c
        LEFT JOIN "Material" m ON m."categoriaId" = c.id AND m.ativo = true
       GROUP BY c.id, c.nome
       ORDER BY "valorTotal" DESC, c.nome ASC`;
    return linhas.map((l) => ({
      categoriaId: l.categoriaId,
      categoria: l.categoria,
      totalMateriais: Number(l.totalMateriais),
      quantidadeTotal: paraNumero(l.quantidadeTotal),
      valorTotal: Math.round(paraNumero(l.valorTotal) * 100) / 100,
    }));
  }

  /** Materiais mais usados no período (groupBy nas saídas). */
  async consumoPorMaterial(inicio: Date, fim: Date, limite: number): Promise<ConsumoMaterial[]> {
    const grupos = await this.db.movimentacao.groupBy({
      by: ['materialId'],
      where: { tipo: 'SAIDA', criadoEm: { gte: inicio, lte: fim } },
      _sum: { quantidade: true },
      _count: { _all: true },
      orderBy: { _sum: { quantidade: 'desc' } },
      take: limite,
    });
    const materiais = await this.db.material.findMany({
      where: { id: { in: grupos.map((g) => g.materialId) } },
      select: { id: true, nome: true, unidade: true, custoUnitario: true },
    });
    const porId = new Map(materiais.map((m) => [m.id, m]));
    return grupos.flatMap((g) => {
      const material = porId.get(g.materialId);
      if (!material) return [];
      const quantidadeConsumida = paraNumero(g._sum.quantidade);
      return [
        {
          materialId: g.materialId,
          material: material.nome,
          unidade: material.unidade,
          quantidadeConsumida,
          numeroSaidas: g._count._all,
          custoEstimado:
            Math.round(quantidadeConsumida * paraNumero(material.custoUnitario) * 100) / 100,
        },
      ];
    });
  }

  async encomendasPorStatus(): Promise<ContagemPorStatus[]> {
    const grupos = await this.db.encomenda.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
    return grupos.map((g) => ({ status: g.status, total: g._count._all }));
  }

  /** Pedidos recebidos pela página pública, agrupados por mês (COUNT com GROUP BY). */
  async encomendasPorMes(desde: Date): Promise<EncomendasNoMes[]> {
    const linhas = await this.db.$queryRaw<
      { mes: Date; recebidas: bigint; entregues: bigint; canceladas: bigint }[]
    >`
      SELECT date_trunc('month', "criadoEm") AS "mes",
             COUNT(*) AS "recebidas",
             COUNT(*) FILTER (WHERE status = 'ENTREGUE') AS "entregues",
             COUNT(*) FILTER (WHERE status = 'CANCELADA') AS "canceladas"
        FROM "Encomenda"
       WHERE "criadoEm" >= ${desde}
       GROUP BY 1
       ORDER BY 1`;
    return linhas.map((l) => ({
      mes: l.mes.toISOString().slice(0, 10),
      recebidas: Number(l.recebidas),
      entregues: Number(l.entregues),
      canceladas: Number(l.canceladas),
    }));
  }
}
