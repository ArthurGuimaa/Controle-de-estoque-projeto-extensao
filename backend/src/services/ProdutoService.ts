import type { Movimentacao, Produto } from '../domain/entidades.js';
import { NaoEncontradoError, RegraDeNegocioError, ValidacaoError } from '../domain/erros.js';
import { SaidaEstoque } from '../domain/estoque/OperacaoEstoque.js';
import { arredondar } from '../domain/numeros.js';
import type { PaginatedResult } from '../domain/PaginatedResult.js';
import type { UsuarioAutenticado } from '../domain/tipos.js';
import type {
  FiltroProduto,
  IMaterialRepository,
  IProdutoRepository,
  IUnitOfWork,
  ProdutoDados,
} from '../repositories/interfaces/index.js';
import { aplicarOperacao } from './aplicarOperacao.js';

export class ProdutoService {
  constructor(
    private readonly produtos: IProdutoRepository,
    private readonly materiais: IMaterialRepository,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  listar(filtro: FiltroProduto): Promise<PaginatedResult<Produto>> {
    return this.produtos.listar(filtro);
  }

  /** Catálogo da página pública: só produtos marcados como visíveis e sem a ficha técnica. */
  async listarPublicos(filtro: FiltroProduto) {
    const pagina = await this.produtos.listar({ ...filtro, apenasPublicos: true });
    return pagina.map(({ id, nome, descricao, preco, imagemUrl }) => ({
      id,
      nome,
      descricao,
      preco,
      imagemUrl,
    }));
  }

  async buscar(id: number): Promise<Produto> {
    const produto = await this.produtos.buscarPorId(id);
    if (!produto) throw new NaoEncontradoError('Produto', id);
    return produto;
  }

  async criar(dados: ProdutoDados): Promise<Produto> {
    await this.validarFichaTecnica(dados.materiais);
    return this.produtos.criar(dados);
  }

  async atualizar(id: number, dados: Partial<ProdutoDados>): Promise<Produto> {
    await this.buscar(id);
    if (dados.materiais) await this.validarFichaTecnica(dados.materiais);
    return this.produtos.atualizar(id, dados);
  }

  async remover(id: number): Promise<void> {
    await this.buscar(id);
    await this.produtos.remover(id);
  }

  /**
   * Registra a produção de peças: dá baixa de todos os materiais da ficha
   * técnica numa única transação. Se faltar qualquer material, nada é baixado.
   */
  async registrarProducao(
    produtoId: number,
    quantidadePecas: number,
    usuario: UsuarioAutenticado,
  ): Promise<Movimentacao[]> {
    if (!Number.isInteger(quantidadePecas) || quantidadePecas <= 0) {
      throw new ValidacaoError('Informe uma quantidade inteira de peças maior que zero.');
    }
    const produto = await this.buscar(produtoId);
    if (produto.materiais.length === 0) {
      throw new RegraDeNegocioError(
        `O produto "${produto.nome}" não tem ficha técnica. Cadastre os materiais usados antes.`,
      );
    }
    const motivo = `Produção de ${quantidadePecas}x ${produto.nome}`;
    return this.unitOfWork.executar(async (repos) => {
      const movimentacoes: Movimentacao[] = [];
      for (const item of produto.materiais) {
        const operacao = new SaidaEstoque(arredondar(item.quantidade * quantidadePecas), motivo);
        movimentacoes.push(
          await aplicarOperacao(repos, item.materialId, operacao, usuario.id, produto.id),
        );
      }
      return movimentacoes;
    });
  }

  private async validarFichaTecnica(itens: ProdutoDados['materiais']): Promise<void> {
    const ids = itens.map((i) => i.materialId);
    if (new Set(ids).size !== ids.length) {
      throw new ValidacaoError('Um mesmo material aparece mais de uma vez na ficha técnica.');
    }
    for (const item of itens) {
      if (item.quantidade <= 0) {
        throw new ValidacaoError(
          'A quantidade de cada material na ficha técnica deve ser maior que zero.',
        );
      }
      const material = await this.materiais.buscarPorId(item.materialId);
      if (!material || !material.ativo) throw new NaoEncontradoError('Material', item.materialId);
    }
  }
}
