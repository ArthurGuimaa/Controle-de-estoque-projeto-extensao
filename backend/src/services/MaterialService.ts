import type { Material } from '../domain/entidades.js';
import { NaoEncontradoError, ValidacaoError } from '../domain/erros.js';
import { EntradaEstoque } from '../domain/estoque/OperacaoEstoque.js';
import type { PaginatedResult } from '../domain/PaginatedResult.js';
import type { UsuarioAutenticado } from '../domain/tipos.js';
import type {
  FiltroMaterial,
  ICategoriaRepository,
  IFornecedorRepository,
  IMaterialRepository,
  IUnitOfWork,
  MaterialCriarDados,
  MaterialDados,
} from '../repositories/interfaces/index.js';
import { aplicarOperacao } from './aplicarOperacao.js';

export class MaterialService {
  constructor(
    private readonly materiais: IMaterialRepository,
    private readonly categorias: ICategoriaRepository,
    private readonly fornecedores: IFornecedorRepository,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  listar(filtro: FiltroMaterial): Promise<PaginatedResult<Material>> {
    return this.materiais.listar(filtro);
  }

  async buscar(id: number): Promise<Material> {
    const material = await this.materiais.buscarPorId(id);
    if (!material || !material.ativo) throw new NaoEncontradoError('Material', id);
    return material;
  }

  /**
   * Cadastra o material. Se vier uma quantidade inicial, ela entra como uma
   * movimentação de ENTRADA na mesma transação, para ficar no histórico.
   */
  async criar(dados: MaterialCriarDados, usuario: UsuarioAutenticado): Promise<Material> {
    await this.validarRelacionamentos(dados);
    const { quantidadeInicial = 0, ...resto } = dados;
    if (quantidadeInicial < 0)
      throw new ValidacaoError('A quantidade inicial não pode ser negativa.');

    const id = await this.unitOfWork.executar(async (repos) => {
      const material = await repos.materiais.criar({ ...resto, quantidadeInicial: 0 });
      if (quantidadeInicial > 0) {
        await aplicarOperacao(
          repos,
          material.id,
          new EntradaEstoque(quantidadeInicial, 'Estoque inicial'),
          usuario.id,
        );
      }
      return material.id;
    });
    return this.buscar(id);
  }

  async atualizar(id: number, dados: Partial<MaterialDados>): Promise<Material> {
    await this.buscar(id);
    await this.validarRelacionamentos(dados);
    return this.materiais.atualizar(id, dados);
  }

  async remover(id: number): Promise<void> {
    await this.buscar(id);
    await this.materiais.remover(id);
  }

  private async validarRelacionamentos(dados: Partial<MaterialDados>): Promise<void> {
    if (
      dados.categoriaId !== undefined &&
      !(await this.categorias.buscarPorId(dados.categoriaId))
    ) {
      throw new NaoEncontradoError('Categoria', dados.categoriaId);
    }
    for (const fornecedorId of new Set(dados.fornecedorIds ?? [])) {
      if (!(await this.fornecedores.buscarPorId(fornecedorId))) {
        throw new NaoEncontradoError('Fornecedor', fornecedorId);
      }
    }
  }
}
