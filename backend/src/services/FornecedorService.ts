import type { Fornecedor } from '../domain/entidades.js';
import { NaoEncontradoError } from '../domain/erros.js';
import type { FiltroBusca, PaginatedResult } from '../domain/PaginatedResult.js';
import type { FornecedorDados, IFornecedorRepository } from '../repositories/interfaces/index.js';

export class FornecedorService {
  constructor(private readonly fornecedores: IFornecedorRepository) {}

  listar(filtro: FiltroBusca): Promise<PaginatedResult<Fornecedor>> {
    return this.fornecedores.listar(filtro);
  }

  async buscar(id: number): Promise<Fornecedor> {
    const fornecedor = await this.fornecedores.buscarPorId(id);
    if (!fornecedor) throw new NaoEncontradoError('Fornecedor', id);
    return fornecedor;
  }

  criar(dados: FornecedorDados): Promise<Fornecedor> {
    return this.fornecedores.criar(dados);
  }

  async atualizar(id: number, dados: Partial<FornecedorDados>): Promise<Fornecedor> {
    await this.buscar(id);
    return this.fornecedores.atualizar(id, dados);
  }

  async remover(id: number): Promise<void> {
    await this.buscar(id);
    await this.fornecedores.remover(id);
  }
}
