import type { Categoria } from '../domain/entidades.js';
import { ConflitoError, NaoEncontradoError } from '../domain/erros.js';
import type { FiltroBusca, PaginatedResult } from '../domain/PaginatedResult.js';
import type { CategoriaDados, ICategoriaRepository } from '../repositories/interfaces/index.js';

export class CategoriaService {
  constructor(private readonly categorias: ICategoriaRepository) {}

  listar(filtro: FiltroBusca): Promise<PaginatedResult<Categoria>> {
    return this.categorias.listar(filtro);
  }

  async buscar(id: number): Promise<Categoria> {
    const categoria = await this.categorias.buscarPorId(id);
    if (!categoria) throw new NaoEncontradoError('Categoria', id);
    return categoria;
  }

  async criar(dados: CategoriaDados): Promise<Categoria> {
    await this.garantirNomeLivre(dados.nome);
    return this.categorias.criar({ ...dados, nome: dados.nome.trim() });
  }

  async atualizar(id: number, dados: Partial<CategoriaDados>): Promise<Categoria> {
    await this.buscar(id);
    if (dados.nome) await this.garantirNomeLivre(dados.nome, id);
    return this.categorias.atualizar(id, dados);
  }

  async remover(id: number): Promise<void> {
    const categoria = await this.buscar(id);
    if (categoria.totalMateriais > 0) {
      throw new ConflitoError(
        `A categoria "${categoria.nome}" tem ${categoria.totalMateriais} material(is). Mova-os para outra categoria antes de excluir.`,
      );
    }
    await this.categorias.remover(id);
  }

  private async garantirNomeLivre(nome: string, idAtual?: number): Promise<void> {
    const existente = await this.categorias.buscarPorNome(nome);
    if (existente && existente.id !== idAtual) {
      throw new ConflitoError(`Já existe a categoria "${existente.nome}".`);
    }
  }
}
