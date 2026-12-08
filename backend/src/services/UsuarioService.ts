import type { Usuario } from '../domain/entidades.js';
import { ConflitoError, NaoEncontradoError, RegraDeNegocioError } from '../domain/erros.js';
import type { PaginatedResult } from '../domain/PaginatedResult.js';
import { Perfil, type UsuarioAutenticado } from '../domain/tipos.js';
import type { IPasswordHasher } from '../infra/seguranca.js';
import type {
  FiltroUsuario,
  IUsuarioRepository,
  UsuarioAtualizarDados,
} from '../repositories/interfaces/index.js';

export interface NovoUsuario {
  nome: string;
  email: string;
  telefone?: string | null;
  senha: string;
  perfil: Perfil;
}

/** Como a conta foi excluída: apagada de vez ou arquivada (por ter histórico de estoque). */
export interface ResultadoExclusao {
  modo: 'apagada' | 'arquivada';
  movimentacoes: number;
}

export class UsuarioService {
  constructor(
    private readonly usuarios: IUsuarioRepository,
    private readonly hasher: IPasswordHasher,
  ) {}

  listar(filtro: FiltroUsuario): Promise<PaginatedResult<Usuario>> {
    return this.usuarios.listar(filtro);
  }

  async buscar(id: number): Promise<Usuario> {
    const usuario = await this.usuarios.buscarPorId(id);
    if (!usuario) throw new NaoEncontradoError('Usuário', id);
    return usuario;
  }

  async criar(dados: NovoUsuario): Promise<Usuario> {
    await this.garantirEmailLivre(dados.email);
    const senhaHash = await this.hasher.gerarHash(dados.senha);
    return this.usuarios.criar({
      nome: dados.nome.trim(),
      email: dados.email.trim(),
      telefone: dados.telefone?.trim() || null,
      perfil: dados.perfil,
      senhaHash,
    });
  }

  async atualizar(
    id: number,
    dados: UsuarioAtualizarDados,
    quemAltera: UsuarioAutenticado,
  ): Promise<Usuario> {
    const atual = await this.buscar(id);
    if (dados.email && dados.email.toLowerCase() !== atual.email) {
      await this.garantirEmailLivre(dados.email);
    }
    const perdeAdmin =
      atual.perfil === Perfil.ADMIN &&
      atual.ativo &&
      ((dados.perfil !== undefined && dados.perfil !== Perfil.ADMIN) || dados.ativo === false);
    if (perdeAdmin) {
      if (id === quemAltera.id) {
        throw new RegraDeNegocioError('Você não pode remover o seu próprio acesso de Chefe.');
      }
      await this.garantirOutroAdmin();
    }
    return this.usuarios.atualizar(id, dados);
  }

  async redefinirSenha(id: number, novaSenha: string): Promise<void> {
    await this.buscar(id);
    await this.usuarios.atualizarSenha(id, await this.hasher.gerarHash(novaSenha));
  }

  async desativar(id: number, quemAltera: UsuarioAutenticado): Promise<void> {
    await this.atualizar(id, { ativo: false }, quemAltera);
  }

  /**
   * A Chefe exclui uma conta (ex.: operadora que saiu do ateliê).
   * Sem movimentações, a conta é apagada de vez. Com movimentações, é arquivada:
   * some da lista e não entra mais, mas o histórico do estoque continua mostrando quem fez.
   */
  async excluir(id: number, quemExclui: UsuarioAutenticado): Promise<ResultadoExclusao> {
    const alvo = await this.buscar(id);
    if (id === quemExclui.id) {
      throw new RegraDeNegocioError('Você não pode excluir a sua própria conta.');
    }
    if (alvo.perfil === Perfil.ADMIN && alvo.ativo) await this.garantirOutroAdmin();

    const movimentacoes = await this.usuarios.contarMovimentacoes(id);
    if (movimentacoes === 0) {
      await this.usuarios.remover(id);
      return { modo: 'apagada', movimentacoes };
    }
    await this.usuarios.arquivar(id);
    return { modo: 'arquivada', movimentacoes };
  }

  private async garantirEmailLivre(email: string): Promise<void> {
    if (await this.usuarios.buscarPorEmailComSenha(email.trim())) {
      throw new ConflitoError('Já existe um usuário com este e-mail.');
    }
  }

  private async garantirOutroAdmin(): Promise<void> {
    if ((await this.usuarios.contarAdminsAtivos()) <= 1) {
      throw new RegraDeNegocioError('O sistema precisa ter pelo menos uma conta Chefe ativa.');
    }
  }
}
