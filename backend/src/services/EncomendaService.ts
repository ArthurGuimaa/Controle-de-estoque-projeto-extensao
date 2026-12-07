import type { Encomenda, EncomendaDoCliente } from '../domain/entidades.js';
import {
  AcessoNegadoError,
  NaoEncontradoError,
  RegraDeNegocioError,
  ValidacaoError,
} from '../domain/erros.js';
import type { FiltroBusca, PaginatedResult } from '../domain/PaginatedResult.js';
import { Perfil, StatusEncomenda } from '../domain/tipos.js';
import type {
  FiltroEncomenda,
  IEncomendaRepository,
  IProdutoRepository,
  IUsuarioRepository,
} from '../repositories/interfaces/index.js';

/** Para quais status cada encomenda pode ir a partir do status atual. */
export const TRANSICOES_STATUS: Record<StatusEncomenda, StatusEncomenda[]> = {
  RECEBIDA: [StatusEncomenda.EM_PRODUCAO, StatusEncomenda.CANCELADA],
  EM_PRODUCAO: [StatusEncomenda.PRONTA, StatusEncomenda.CANCELADA],
  PRONTA: [StatusEncomenda.ENTREGUE, StatusEncomenda.EM_PRODUCAO, StatusEncomenda.CANCELADA],
  ENTREGUE: [],
  CANCELADA: [],
};

/** O que o cliente informa ao fazer um pedido (nome e telefone vêm da conta dele). */
export interface NovoPedidoCliente {
  descricao: string;
  produtoId?: number | null;
}

/** Tira do pedido o que é só da equipe (telefone, observações internas). */
function paraCliente(e: Encomenda): EncomendaDoCliente {
  return {
    id: e.id,
    descricao: e.descricao,
    status: e.status,
    criadoEm: e.criadoEm,
    produto: e.produto,
  };
}

export class EncomendaService {
  constructor(
    private readonly encomendas: IEncomendaRepository,
    private readonly produtos: IProdutoRepository,
    private readonly usuarios: IUsuarioRepository,
  ) {}

  listar(filtro: FiltroEncomenda): Promise<PaginatedResult<Encomenda>> {
    return this.encomendas.listar(filtro);
  }

  async buscar(id: number): Promise<Encomenda> {
    const encomenda = await this.encomendas.buscarPorId(id);
    if (!encomenda) throw new NaoEncontradoError('Encomenda', id);
    return encomenda;
  }

  /**
   * Pedido feito pelo cliente logado na vitrine. O nome e o telefone vêm da conta,
   * e o aceite do aviso de privacidade (LGPD) foi dado ao criar a conta.
   */
  async criarDoCliente(clienteId: number, dados: NovoPedidoCliente): Promise<EncomendaDoCliente> {
    const cliente = await this.usuarios.buscarPorId(clienteId);
    if (!cliente || !cliente.ativo || cliente.perfil !== Perfil.CLIENTE) {
      throw new AcessoNegadoError('Só clientes podem fazer pedidos pela vitrine.');
    }
    if (!cliente.telefone) {
      throw new ValidacaoError(
        'Cadastre um telefone na sua conta para o ateliê poder falar com você.',
      );
    }
    if (dados.produtoId) {
      const produto = await this.produtos.buscarPorId(dados.produtoId);
      if (!produto || !produto.visivelPublico)
        throw new NaoEncontradoError('Produto', dados.produtoId);
    }
    const encomenda = await this.encomendas.criar({
      nomeCliente: cliente.nome,
      telefone: cliente.telefone,
      descricao: dados.descricao,
      produtoId: dados.produtoId ?? null,
      consentimento: true,
      clienteId: cliente.id,
    });
    return paraCliente(encomenda);
  }

  /** O cliente acompanha só os próprios pedidos, sem os dados internos da equipe. */
  async listarDoCliente(
    clienteId: number,
    filtro: FiltroBusca,
  ): Promise<PaginatedResult<EncomendaDoCliente>> {
    const pagina = await this.encomendas.listar({ ...filtro, clienteId });
    return pagina.map(paraCliente);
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
