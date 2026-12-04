import type { Encomenda } from '../domain/entidades.js';
import { NaoEncontradoError, RegraDeNegocioError, ValidacaoError } from '../domain/erros.js';
import type { PaginatedResult } from '../domain/PaginatedResult.js';
import { StatusEncomenda } from '../domain/tipos.js';
import type {
  EncomendaCriarDados,
  FiltroEncomenda,
  IEncomendaRepository,
  IProdutoRepository,
} from '../repositories/interfaces/index.js';

/** Para quais status cada encomenda pode ir a partir do status atual. */
export const TRANSICOES_STATUS: Record<StatusEncomenda, StatusEncomenda[]> = {
  RECEBIDA: [StatusEncomenda.EM_PRODUCAO, StatusEncomenda.CANCELADA],
  EM_PRODUCAO: [StatusEncomenda.PRONTA, StatusEncomenda.CANCELADA],
  PRONTA: [StatusEncomenda.ENTREGUE, StatusEncomenda.EM_PRODUCAO, StatusEncomenda.CANCELADA],
  ENTREGUE: [],
  CANCELADA: [],
};

export class EncomendaService {
  constructor(
    private readonly encomendas: IEncomendaRepository,
    private readonly produtos: IProdutoRepository,
  ) {}

  listar(filtro: FiltroEncomenda): Promise<PaginatedResult<Encomenda>> {
    return this.encomendas.listar(filtro);
  }

  async buscar(id: number): Promise<Encomenda> {
    const encomenda = await this.encomendas.buscarPorId(id);
    if (!encomenda) throw new NaoEncontradoError('Encomenda', id);
    return encomenda;
  }

  /** Pedido feito pela página pública, sem login. Exige o aceite do aviso de privacidade (LGPD). */
  async criarPublica(dados: EncomendaCriarDados): Promise<{ id: number; status: StatusEncomenda }> {
    if (!dados.consentimento) {
      throw new ValidacaoError(
        'É preciso concordar com o aviso de privacidade para enviar o pedido.',
      );
    }
    if (dados.produtoId) {
      const produto = await this.produtos.buscarPorId(dados.produtoId);
      if (!produto || !produto.visivelPublico)
        throw new NaoEncontradoError('Produto', dados.produtoId);
    }
    const encomenda = await this.encomendas.criar(dados);
    // a resposta pública não devolve dados pessoais
    return { id: encomenda.id, status: encomenda.status };
  }

  async atualizarStatus(
    id: number,
    novoStatus: StatusEncomenda,
    observacaoInterna?: string | null,
  ): Promise<Encomenda> {
    const encomenda = await this.buscar(id);
    if (
      novoStatus !== encomenda.status &&
      !TRANSICOES_STATUS[encomenda.status].includes(novoStatus)
    ) {
      throw new RegraDeNegocioError(
        `Não é possível mudar a encomenda de ${encomenda.status} para ${novoStatus}.`,
      );
    }
    return this.encomendas.atualizar(id, { status: novoStatus, observacaoInterna });
  }

  /** Exclui o pedido e os dados pessoais dele (ex.: a pedido do cliente, conforme a LGPD). */
  async remover(id: number): Promise<void> {
    await this.buscar(id);
    await this.encomendas.remover(id);
  }
}
