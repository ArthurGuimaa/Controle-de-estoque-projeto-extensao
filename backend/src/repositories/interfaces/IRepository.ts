import type { PaginatedResult, ParametrosPaginacao } from '../../domain/PaginatedResult.js';

/** Contrato genérico de repositório com CRUD e listagem paginada. */
export interface IRepository<
  T,
  TCriar,
  TAtualizar = Partial<TCriar>,
  TFiltro extends ParametrosPaginacao = ParametrosPaginacao,
> {
  listar(filtro: TFiltro): Promise<PaginatedResult<T>>;
  buscarPorId(id: number): Promise<T | null>;
  criar(dados: TCriar): Promise<T>;
  atualizar(id: number, dados: TAtualizar): Promise<T>;
  remover(id: number): Promise<void>;
}
