import type { Movimentacao } from '../domain/entidades.js';
import { AcessoNegadoError } from '../domain/erros.js';
import { criarOperacaoEstoque } from '../domain/estoque/OperacaoEstoque.js';
import type { PaginatedResult } from '../domain/PaginatedResult.js';
import type { TipoMovimentacao, UsuarioAutenticado } from '../domain/tipos.js';
import type {
  FiltroMovimentacao,
  IMovimentacaoRepository,
  IUnitOfWork,
} from '../repositories/interfaces/index.js';
import { aplicarOperacao } from './aplicarOperacao.js';

export interface NovaMovimentacao {
  materialId: number;
  tipo: TipoMovimentacao;
  quantidade: number;
  motivo?: string;
}

export class MovimentacaoService {
  constructor(
    private readonly movimentacoes: IMovimentacaoRepository,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  listar(filtro: FiltroMovimentacao): Promise<PaginatedResult<Movimentacao>> {
    return this.movimentacoes.listar(filtro);
  }

  async registrar(dados: NovaMovimentacao, usuario: UsuarioAutenticado): Promise<Movimentacao> {
    const operacao = criarOperacaoEstoque(dados.tipo, dados.quantidade, dados.motivo);
    if (!operacao.permitidaPara(usuario.perfil)) {
      throw new AcessoNegadoError('Apenas o administrador pode fazer ajuste de estoque.');
    }
    return this.unitOfWork.executar((repos) =>
      aplicarOperacao(repos, dados.materialId, operacao, usuario.id),
    );
  }
}
