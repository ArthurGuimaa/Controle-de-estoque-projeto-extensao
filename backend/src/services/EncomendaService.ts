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

/** O que a página pública mostra ao cliente que consulta o próprio pedido. */
export interface ConsultaPublicaEncomenda {
  id: number;
  status: StatusEncomenda;
  criadoEm: Date;
  produto: string | null;
}

/** "(62) 99999-0000" e "62999990000" são o mesmo telefone. */
const somenteDigitos = (telefone: string) => telefone.replace(/\D/g, '');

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

  /**
   * Cliente acompanha o pedido pela página pública usando o número do pedido e o telefone.
   * Só devolve a situação (nada de nome, telefone ou observações internas).
   * Pedido inexistente e telefone errado dão a mesma resposta, para não revelar quais números existem.
   */
  async consultarPublica(id: number, telefone: string): Promise<ConsultaPublicaEncomenda> {
    const encomenda = await this.encomendas.buscarPorId(id);
    if (!encomenda || somenteDigitos(encomenda.telefone) !== somenteDigitos(telefone)) {
      throw new NaoEncontradoError('Pedido', id);
    }
    return {
      id: encomenda.id,
      status: encomenda.status,
      criadoEm: encomenda.criadoEm,
      produto: encomenda.produto?.nome ?? null,
    };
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
