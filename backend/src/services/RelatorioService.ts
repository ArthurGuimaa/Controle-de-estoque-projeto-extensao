import { ValidacaoError } from '../domain/erros.js';
import { StatusEncomenda } from '../domain/tipos.js';
import type { IRelatorioRepository } from '../repositories/interfaces/index.js';

const DIA_EM_MS = 24 * 60 * 60 * 1000;

export class RelatorioService {
  constructor(private readonly relatorios: IRelatorioRepository) {}

  resumo() {
    return this.relatorios.resumo(new Date(Date.now() - 30 * DIA_EM_MS));
  }

  async valorEstoque() {
    const categorias = await this.relatorios.valorEstoquePorCategoria();
    const valorTotal = categorias.reduce((soma, c) => soma + c.valorTotal, 0);
    return { valorTotal: Math.round(valorTotal * 100) / 100, categorias };
  }

  /** Consumo de materiais no período (padrão: últimos 30 dias). */
  async consumo(inicio?: Date, fim?: Date, limite = 10) {
    const ate = fim ?? new Date();
    const de = inicio ?? new Date(ate.getTime() - 30 * DIA_EM_MS);
    if (de > ate) throw new ValidacaoError('A data inicial deve ser anterior à data final.');
    const itens = await this.relatorios.consumoPorMaterial(de, ate, limite);
    return { inicio: de, fim: ate, itens };
  }

  /** Quantidade de encomendas em cada status (inclui os status com zero). */
  async encomendasPorStatus() {
    const contagens = await this.relatorios.encomendasPorStatus();
    return Object.values(StatusEncomenda).map((status) => ({
      status,
      total: contagens.find((c) => c.status === status)?.total ?? 0,
    }));
  }
}
